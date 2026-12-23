#!/usr/bin/env python3
"""Turn the raw ElevenLabs takes (audio/raw, audio/music) into the files the game loads.
   audio/out/sfx-*.webm|mp3      every sound effect in one strip
   audio/out/<track>-*.webms|mp3s   a track as separate eight-bar pieces, one after the other
   src/09_audio_data.js          where everything is
usage: audio.py [sfx] [music]     (none = both)"""
import sys, os, json, subprocess, hashlib, glob, re
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter, sosfilt, sosfiltfilt
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RAW, MUS, OUT = f'{ROOT}/audio/raw', f'{ROOT}/audio/music', f'{ROOT}/audio/out'; SR = 48000
PRE, POST = .045, .09        # spare sound kept either side of every music piece, so they can be cross-faded
os.makedirs(OUT, exist_ok=True); os.makedirs(f'{OUT}/tmp', exist_ok=True); db = lambda v: 10 ** (v / 20)

def load(p, ch): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, ch).astype(np.float64)
def wav(p, x): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-c:a', 'pcm_f32le', p], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)
def opus(src, dst, kb): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'libopus', '-b:a', f'{kb}k', '-vbr', 'on', '-compression_level', '10', '-application', 'audio', '-f', 'webm', dst], check=True); return open(dst, 'rb').read()
def mp3(src, dst, kb, ch): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', '-ar', '44100', '-ac', str(ch), '-write_id3v1', '0', '-id3v2_version', '0', dst], check=True); return open(dst, 'rb').read()
def lufs(p): r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])
def save(stem, ext, data): h = hashlib.sha256(data).hexdigest()[:8]; [os.remove(f) for f in glob.glob(f'{OUT}/{stem}-????????.{ext}')]; n = f'{stem}-{h}.{ext}'; open(f'{OUT}/{n}', 'wb').write(data); return n

# ---------- filters ----------
def peak(x, f, g, q):  # one bell
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * q); c = np.cos(w); b = np.array([1 + a * A, -2 * c, 1 - a * A]); d = np.array([1 + a / A, -2 * c, 1 - a / A]); return sosfilt(np.r_[b / d[0], d / d[0]][None], x, axis=0)
def shelf(x, f, g):  # high shelf
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; c = np.cos(w); s = np.sin(w) / 2 * np.sqrt(2) * 2 * np.sqrt(A) / 1; s = 2 * np.sqrt(A) * (np.sin(w) / 2 * np.sqrt(2))
    b = np.array([A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s)]); d = np.array([(A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s]); return sosfilt(np.r_[b / d[0], d / d[0]][None], x, axis=0)
def hp(x, f): return sosfilt(butter(2, f, 'highpass', fs=SR, output='sos'), x, axis=0)
def lp(x, f): return sosfilt(butter(2, f, 'lowpass', fs=SR, output='sos'), x, axis=0)

# ---------- music ----------
# file, tempo, first beat (s), bars where pieces start, bar of the last hit, cold start, hot start, loudness, touch-ups, what follows
def every(a, b): return [a] + list(range(a + 8, b, 8))
TRACKS = {
  'menu':     dict(f='menu_b', bpm=100.008, ph=.011, cut=every(0, 36), end=36, cold=0, hot=0, lu=-18),
  'quilt':    dict(f='quilt_c', bpm=125.999, ph=.010, cut=every(0, 70), end=70, cold=0, hot=1, lu=-16),
  'quilt2':   dict(f='quilt_b', bpm=126.002, ph=.009, cut=[0] + every(4, 72), end=72, cold=0, hot=2, lu=-16),
  'denim':    dict(f='denim_b', bpm=132.005, ph=.013, cut=every(0, 71), end=71, cold=0, hot=1, lu=-16),
  'denim2':   dict(f='denim_c', bpm=139.997, ph=.010, cut=every(0, 71), end=71, cold=0, hot=1, lu=-16.4, eq=lambda x: shelf(peak(x, 2600, -3.2, .9), 7000, -2)),
  'flannel':  dict(f='flannel_b', bpm=137.995, ph=.009, cut=every(4, 71), end=71, cold=0, hot=1, lu=-16),
  'flannel2': dict(f='flannel_c', bpm=141.998, ph=.010, cut=[9] + every(17, 71), end=71, cold=0, hot=0, lu=-16.2),
  'boss':     dict(f='boss_c', bpm=149.999, ph=.016, cut=every(0, 64), end=64, cold=0, hot=2, lu=-15, flow=1),
  'agitator': dict(f='agitator_a', bpm=144.005, ph=.043, cut=every(0, 64), end=64, cold=0, hot=0, lu=-14.6, flow=1),
  'final':    dict(f='final_b', bpm=171.985, ph=.185, cut=[0] + every(1, 65), end=65, cold=0, hot=1, lu=-14.8, flow=1, eq=lambda x: shelf(x, 7500, -2.5)),
  'final2':   dict(f='final_c', bpm=171.989, ph=.008, cut=every(0, 64), end=64, cold=0, hot=0, lu=-14.8, flow=1),
}
def track(name):
    t = TRACKS[name]; x = load(f"{MUS}/{t['f']}.mp3", 2); x = hp(x, 28); x = t['eq'](x) if 'eq' in t else x; w = f'{OUT}/tmp/{name}.wav'; wav(w, x * .7); x = x * db(t['lu'] - (lufs(w) - 20 * np.log10(.7))); bar = 240 / t['bpm']; pk = np.abs(x).max()
    a = np.abs(x).max(1); last = np.where(a > .004)[0][-1] / SR; at = [t['ph'] + c * bar for c in t['cut']]; end = t['ph'] + t['end'] * bar; ends = at[1:] + [end]; W = []; M = []
    def piece(i):
        s, e = at[i] - PRE, ends[i] + (POST if i < len(at) - 1 else max(POST, min(3.2, last - end + .15))); i0, i1 = round(s * SR), round(e * SR); y = np.zeros((i1 - i0, 2)); a0, a1 = max(0, i0), min(len(x), i1); y[a0 - i0:a1 - i0] = x[a0:a1]
        if i == len(at) - 1: n = int(.5 * SR); y[-n:] *= np.linspace(1, 0, n)[:, None] ** 2
        p = f'{OUT}/tmp/{name}_{i}'; wav(p + '.wav', y); return opus(p + '.wav', p + '.webm', 56), mp3(p + '.wav', p + '.mp3', 96, 2)
    with ThreadPoolExecutor(2) as ex: R = list(ex.map(piece, range(len(at))))
    f = [save(name, 'webms', b''.join(r[0] for r in R)), save(name, 'mp3s', b''.join(r[1] for r in R))]; o = [np.cumsum([0] + [len(r[k]) for r in R]).tolist() for k in (0, 1)]
    print(f"{name:9} {ends[-1]-at[0]:6.1f} s in {len(at)} pieces, peak {20*np.log10(pk):.1f} dB, {o[0][-1]/1024:.0f} KB opus, {o[1][-1]/1024:.0f} KB mp3, tail {last-end:.2f} s", flush=True)
    return name, dict(f=f, o=o, d=[round(b - a, 5) for a, b in zip(at, ends)], cold=t['cold'], hot=t['hot'], bar=round(bar, 5), **({'flow': 1} if t.get('flow') else {}))

# ---------- sound effects ----------
def raw(n, a=None, b=None): x = load(f'{RAW}/{n}.mp3', 1)[:, 0]; return x[int((a or 0) * SR):int(b * SR) if b else None]
def trim(x, floor=-38, pad=.0015):
    pk = np.abs(x).max(); w = int(.002 * SR); e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same')); on = np.argmax(e > e.max() * db(floor + 12)); on = max(0, on - int(pad * SR)); hi = np.where(e > e.max() * db(floor))[0][-1]; return x[on:min(len(x), hi + int(.01 * SR))]
def pitch(x, r): i = np.arange(0, len(x) - 1, r); return np.interp(i, np.arange(len(x)), lp(x[:, None], min(20000, 21000 / max(1, r)))[:, 0])
def fade(x, a=.0008, b=.02): x = x.copy(); n = max(2, int(a * SR)); x[:n] *= np.linspace(0, 1, n); m = min(len(x) - 1, max(2, int(b * SR))); x[-m:] *= np.linspace(1, 0, m) ** 1.6; return x
def cut(x, T, b=.08): return fade(x[:int(T * SR)], b=b) if len(x) > T * SR else x
def mix(*L):  # (sound, delay s, gain dB)
    n = max(int(d * SR) + len(s) for s, d, g in L); y = np.zeros(n)
    for s, d, g in L: y[int(d * SR):int(d * SR) + len(s)] += s / (np.abs(s).max() + 1e-9) * db(g)
    return y
def loud(x): n = int(.1 * SR); y = np.r_[x, np.zeros(n)] if len(x) < n * 2 else x; c = np.cumsum(np.r_[0, y ** 2]); return 10 * np.log10((c[n:] - c[:-n]).max() / n + 1e-12)
def punch(x, k=2): x = x / (np.abs(x).max() + 1e-9); return np.tanh(k * x) / np.tanh(k)  # round off the very tip of a click, so it reads on a phone speaker
def warp(x, r0, r1, T, k=1.6):  # play a noise faster and faster
    t = np.arange(int(T * SR)) / SR; r = r0 + (r1 - r0) * (t / T) ** k; p = np.cumsum(r) % (len(x) - 2); return np.interp(p, np.arange(len(x)), x)
def ring(x, T, X=.35):  # a steady stretch of noise as a seamless loop
    n, m = int(T * SR), int(X * SR); y = x[:n + m].copy(); w = np.sqrt(np.linspace(0, 1, m)); y[:m] = y[:m] * w + x[n:n + m] * np.sqrt(1 - w ** 2); return y[:n]
def cloud(x, T, g=.16, seed=3):  # a steady loop built from overlapping grains of a short, uneven rub
    R = np.random.default_rng(seed); n = int(T * SR); y = np.zeros(n); G = int(g * SR); w = np.hanning(G)
    for s in range(0, n, G // 4): a = R.integers(0, len(x) - G); y[(s + np.arange(G)) % n] += x[a:a + G] / (np.sqrt((x[a:a + G] ** 2).mean()) + 1e-6) * w
    return y / np.abs(y).max()
T_ = lambda n, *a, **k: trim(raw(n, *a), **k)
def sounds():
    L = {}
    L['jump'] = (-24, 1, [cut(T_('jump_1'), .32), cut(T_('jump_2'), .34)]); L['land'] = (-21, .8, [punch(T_('land_2')), punch(T_('land_3'))]); L['slide'] = (-26, 1, [T_('slide_3', floor=-30)]); L['step'] = (-38, 1, [punch(cut(T_(f'step_{k}'), .16, .06), 3) for k in (1, 2, 3)])
    L['hit'] = (-25, .55, [punch(cut(hp(T_(n)[:, None], 90)[:, 0], .16, .07), 1.8) for n in ('hit_4', 'hit_1', 'hit_2')]); L['crit'] = (-22, .55, [punch(cut(T_('crit_2'), .22)), punch(cut(T_('crit_1'), .22), 3)])
    L['kill'] = (-23, .6, [punch(T_(n), k) for n, k in (('kill_3', 2.6), ('kill_1', 2.6), ('kill_2', 4), ('kill_4', 2))]); L['squish'] = (-29, .6, [T_('squish_1'), pitch(T_('squish_1'), .86)]); L['killBig'] = (-15.5, .6, [punch(cut(T_('killBig_2'), .7, .2), 1.8), punch(cut(T_('killBig_1'), .7, .2), 1.8)])
    L['bowl'] = (-20, .8, [punch(T_('bowl_2')), punch(T_('bowl_1'), 1.6)]); L['strike'] = (-17, 1, [cut(T_('strike_1'), .7, .2)]); L['cheer'] = (-25, .7, [cut(T_('cheer_3'), 1.05, .2), cut(T_('cheer_2'), 1.05, .2)]); L['boing'] = (-20, .8, [cut(T_('boing_2'), .7, .2), cut(T_('boing_3'), .7, .2)])
    L['quack'] = (-25, .55, [T_('quack_1'), T_('quack_2')]); L['needle'] = (-27, .4, [cut(T_('needle_1'), .3), cut(T_('needle_2'), .22)]); L['zap'] = (-25, .55, [T_('zap_3'), T_('zap_2')]); L['toss'] = (-26, .5, [T_('toss_4', floor=-30)]); L['whoosh'] = (-25, .5, [cut(T_('whoosh_1'), .4)])
    L['steam'] = (-24, .5, [cut(T_('steam_3'), .55, .25)]); L['roll'] = (-24, .5, [cut(T_('roll_4', floor=-30), 1.1, .2)]); L['squeak'] = (-31, .35, [T_('squeak_3', .3, .52), T_('squeak_2')]); L['catch'] = (-29, .3, [punch(cut(T_('catch_1'), .16))]); L['boom'] = (-17, .55, [punch(cut(T_('boom_4'), .85, .4), 1.8), punch(cut(T_('boom_5'), .95, .45), 1.8)])
    L['pop'] = (-21, .55, [punch(cut(pitch(T_('boom_3'), 1.35), .4, .22)), punch(cut(pitch(T_('boom_4'), 1.6), .4, .22))]); L['pew'] = (-26, .45, [T_('pew_4'), T_('pew_5')]); L['fuse'] = (-26, .6, [cut(T_('fuse_5', floor=-30), .75, .1)]); L['splat'] = (-22, .7, [punch(cut(T_('splat_3'), .34))])
    L['ouch'] = (-15, 1, [mix((T_('ouch_1'), 0, 0), (pitch(T_('squeak_3', .3, .52), .7), .035, -7)), mix((T_('ouch_2'), 0, 0), (pitch(T_('quack_2'), .72), .03, -8))]); L['block'] = (-19, .8, [mix((T_('block_1'), 0, 0), (cut(T_('heal_3'), .5, .3), .03, -12))])
    L['coin'] = (-27, .4, [cut(T_('coin_2'), .28), cut(T_('coin_1'), .26)]); L['xp'] = (-30, .7, [cut(T_('xp_9'), .3, .16)]); L['heal'] = (-22, .8, [cut(T_('heal_3'), 1, .4)]); L['vac'] = (-21, .8, [raw('vac_2', .33, 1.24)]); L['gong'] = (-16.5, .85, [cut(T_('gong_2'), 1.7, .8)]); L['turbo'] = (-21, .8, [cut(T_('turbo_2'), .95, .3)])
    c1, c2 = raw('chest_1', .42, .56), raw('chest_1', 1.62, 2.16); L['chest'] = (-18, .9, [mix((c1, 0, -5), (c2, .16, 0), (cut(T_('rare_2'), 1.0, .6), .62, -9))])
    L['nope'] = (-21, .75, [cut(T_('nope_2'), .5, .06)]); L['level'] = (-17, .9, [cut(T_('level_3'), 1.75, .3), cut(T_('level_1'), 1.5, .25)]); L['card'] = (-20, .9, [punch(T_('card_1'), 2.4)]); L['rare'] = (-20, .9, [cut(T_('rare_3'), 1.3, .6)]); L['shrine'] = (-19, .9, [cut(T_('shrine_3'), 1.4, .6)]); L['portal'] = (-20, .9, [cut(T_('portal_2', floor=-28), 1.7, .5)])
    L['horn'] = (-14.5, 1, [cut(T_('horn_3'), 1.8, .25), cut(T_('horn_1'), 1.4, .25)]); L['slam'] = (-13, 1, [punch(cut(T_('slam_3'), .8, .4), 1.8)]); L['dash'] = (-16, 1, [punch(cut(T_('dash_2', floor=-28), .7, .2), 1.8)]); L['jumpBig'] = (-18, .95, [cut(T_('jumpBig_2'), .8, .3)]); L['brood'] = (-23, .95, [T_('brood_5', floor=-30)])
    L['bossDie'] = (-13, 1, [mix((T_('bossDie_2', floor=-36), 0, 0), (T_('boom_5'), .42, -4), (T_('strike_1'), .95, -10))]); L['alarm'] = (-25, .6, [cut(T_('alarm_1'), .75, .05)])
    f = raw('final_1', .75, 2.1); u = warp(f / np.abs(f).max(), .55, 2.1, 2.3) * np.linspace(.25, 1, int(2.3 * SR)) ** 1.4; L['final'] = (-15, 1, [mix((fade(u, .05, .05), 0, 0), (T_('alarm_1'), 0, -14), (cut(T_('gong_2'), 1.3, .7), 2.22, -1), (T_('slam_3'), 2.22, -3))])
    L['disco'] = (-21, .7, [cut(T_('jingle_disco_1'), 1.3, .3)]); L['revive'] = (-17, .8, [T_('revive_2')]); L['win'] = (-15, 1, [cut(T_('jingle_win_1'), 4.1, 1.4)]); L['over'] = (-19, 1, [cut(T_('jingle_over_1', 1.79), 5.9, .7)]); L['prize'] = (-21, .9, [cut(T_('jingle_level_1'), 3.6, .9)])
    L['click'] = (-24, .8, [punch(T_('click_1'), 2.4)]); L['back'] = (-28, .8, [cut(T_('back_7'), .2, .1)]); L['tick'] = (-25, .8, [punch(T_('tick_3'))]); L['zip'] = (-28, .8, [T_('zip_1', floor=-30)]); L['buy'] = (-19, .95, [cut(T_('buy_3'), 1.1, .3)]); L['die'] = (-16, 1, [cut(T_('die_2'), 2.4, .3)])
    L['sizzle'] = (-31, .4, [cut(hp(raw('sizzle_1', 0, .62)[:, None], 500)[:, 0], .6, .3), cut(hp(raw('sizzle_3', .02, .6)[:, None], 500)[:, 0], .56, .3)]); L['cointoss'] = (-25, .55, [cut(T_('cointoss_1'), .42, .1), cut(T_('cointoss_2'), .42, .1)]); L['swing'] = (-21, .6, [cut(T_('swing_2'), .72, .25), cut(T_('swing_1'), .74, .25)])
    L['star'] = (-26, .5, [cut(T_('star_2'), .36, .18), cut(T_('star_3'), .36, .18)]); L['bass'] = (-19.5, .6, [mix((punch(pitch(T_('bass_3'), 1.45), 5), 0, 0), (cut(T_('hit_4'), .12, .06), 0, -8)), mix((punch(pitch(T_('bass_1'), 1.7), 6), 0, 0), (cut(T_('hit_1'), .12, .06), 0, -8))]); L['blow'] = (-28, .5, [cut(T_('blow_2'), .2, .06), cut(raw('blow_1', .2, .345), .145, .02)])
    L['clang'] = (-17.5, .55, [punch(cut(T_('clang_1'), .5, .25), 1.6), punch(cut(T_('clang_2'), .45, .2), 1.6)]); L['snap'] = (-21, .55, [punch(cut(T_('snap_3'), .16, .06), 1.6)]); L['chomp'] = (-28, .4, [cut(raw('chomp_2', .046, .19), .144, .02), cut(raw('chomp_1', .06, .2), .14, .02), cut(raw('chomp_3', .066, .21), .144, .02)])
    L['punch'] = (-20, .7, [punch(cut(T_('punch_3'), .4, .15), 2), punch(cut(T_('punch_1'), .42, .18), 2)]); L['twister'] = (-24.5, .55, [cut(T_('twister_2'), 1.2, .4)]); L['ring'] = (-21.5, .7, [cut(T_('ring_1'), 1.0, .14)]); L['freeze'] = (-20.5, .7, [cut(T_('freeze_2'), 1.05, .45)]); h3 = raw('hole_3'); L['hole'] = (-17.5, .8, [fade(h3[max(0, len(h3) - int(1.72 * SR)):], .2, .02)])
    h = raw('loop_horde_1'); L['~horde'] = (-33, 1, [ring(hp(h[:, None], 120)[:, 0], 5.0, .5)]); L['~slide'] = (-28, 1, [cloud(raw('slide_3', .2, .46), 1.6)])
    return L
# Sounds that repeat all the time lose some of their edge: (from this pitch up, by this many dB)
SOFT = {'sizzle': (5000, -4), 'cointoss': (6000, -6), 'swing': (4500, -4), 'star': (5000, -5), 'clang': (4500, -2.5), 'snap': (5000, -2.5), 'chomp': (4500, -5), 'punch': (4500, -2), 'twister': (4000, -3), 'ring': (5000, -4), 'freeze': (5500, -4), 'hit': (4000, -2.5), 'crit': (4200, -5.5), 'kill': (4500, -3), 'squish': (4500, -5.5), 'needle': (5000, -8), 'zap': (4500, -5.5), 'coin': (6000, -5.5), 'squeak': (4000, -4), 'steam': (4500, -5), 'slide': (3500, -5), 'pop': (4000, -3), 'boom': (4000, -2.5), 'splat': (4500, -3), 'catch': (5000, -4), 'cheer': (4000, -3), 'tick': (5000, -3), 'card': (5000, -3), 'zip': (5000, -4), 'rare': (6500, -4), 'chest': (6500, -3), 'turbo': (4500, -4), 'vac': (4500, -5), 'gong': (5000, -3), 'buy': (6000, -4), 'alarm': (3500, -4), 'nope': (4000, -4), 'step': (4000, -3), '~horde': (3500, -5), '~slide': (3500, -6)}
def sfx():
    gap = int(.05 * SR); mark = np.zeros(int(.12 * SR)); mark[int(.05 * SR)] = .95; mark[int(.05 * SR) + 1] = -.95; strip = [mark]; pos = len(mark); D = {}; tot = 0
    for n, (T, v, takes) in sounds().items():
        rows = []
        for x in takes:
            loop = n[0] == '~'; x = np.asarray(x, float); x = shelf(x[:, None], *SOFT[n])[:, 0] if n in SOFT else x; x = x if loop else fade(x); p = np.abs(x).max(); x = x / p * .84; g = min(db(T - loud(x)), db(min(-1, T + 17)) / .84) / v; pad = int(.06 * SR)
            if loop: x = np.r_[x[-pad:], x, x[:pad]]; rows.append([round((pos + pad) / SR, 4), round((len(x) - 2 * pad) / SR, 5), round(float(g), 3)])
            else: rows.append([round(pos / SR, 4), round(len(x) / SR, 3), round(float(g), 3)])
            strip += [x, np.zeros(gap)]; pos += len(x) + gap; tot += len(x)
        D[n] = rows
    y = np.concatenate(strip)[:, None]; w = f'{OUT}/tmp/sfx.wav'; wav(w, y); f = [save('sfx', 'webm', opus(w, f'{OUT}/tmp/sfx.webm', 40)), save('sfx', 'mp3', mp3(w, f'{OUT}/tmp/sfx.mp3', 64, 1))]
    print(f'sounds: {len(D)} names, {sum(len(r) for r in D.values())} takes, {len(y)/SR:.1f} s,', ', '.join(f'{os.path.getsize(f"{OUT}/{q}")/1024:.0f} KB' for q in f)); hot = {n: [r[2] for r in rows] for n, rows in D.items() if max(r[2] for r in rows) > 1.6}; print('gains over 1.6:', hot); return dict(f=f, at=D)

if __name__ == '__main__':
    J = f'{OUT}/index.json'; A = json.load(open(J)) if os.path.exists(J) else {}; want = sys.argv[1:] or ['sfx', 'music']
    if 'sfx' in want: A['sfx'] = sfx()
    if 'music' in want or any(t in TRACKS for t in want): A.setdefault('music', {}).update(dict(track(n) for n in TRACKS if 'music' in want or n in want))
    A['pre'] = PRE; t = f'{OUT}/tmp/probe'; wav(t + '.wav', np.sin(np.arange(4800) / 48000 * 2 * np.pi * 440)[:, None] * .5); A['probe'] = __import__('base64').b64encode(opus(t + '.wav', t + '.webm', 24)).decode()
    json.dump(A, open(J, 'w')); A = {k: A[k] for k in ('pre', 'probe', 'sfx', 'music') if k in A}; js = re.sub(r'"([a-zA-Z_]\w*)":', r'\1:', json.dumps(A, separators=(',', ':'))); open(f'{ROOT}/src/09_audio_data.js', 'w').write('/* Written by tools/audio.py: where every recorded sound and tune sits. */\nconst AUDIO = ' + js.replace(',music:{', ',\n  music:{').replace('},sfx:', '},\n  sfx:').replace('sfx:{', 'sfx:{').replace(',at:{', ',\n  at:{') + ';\n')
    print('total', sum(os.path.getsize(f'{OUT}/{m["f"][0]}') for m in A.get('music', {}).values()) // 1024, 'KB of music (opus)')
