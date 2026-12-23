/* ---------------------------------------------------------------
   AUDIO: every sound is synthesised here, music included
   --------------------------------------------------------------- */
const Snd = {
  c: null, sfx: null, mus: null, noise: null, live: 0,
  /** Must be called from a tap or key press the first time. */
  wake() {
    if (this.c) { if (this.c.state !== 'running' && !document.hidden) this.c.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; let c; try { c = this.c = new AC({ latencyHint: 'interactive' }); } catch (_) { return; }
    this.build(c, c.destination); this.levels(); Music.start(); if (c.state !== 'running') c.resume().catch(() => {});
  },
  build(c, out) {
    const cmp = c.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.knee.value = 14; cmp.ratio.value = 5; cmp.attack.value = .004; cmp.release.value = .16; const master = this.master = c.createGain(); master.gain.value = .9; const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .09; cmp.connect(master); master.connect(lim); lim.connect(out);
    this.sfx = c.createGain(); this.mus = c.createGain(); this.sfx.connect(cmp); this.mus.connect(cmp);
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
    /* wind that rises with your speed */
    const w = c.createBufferSource(); w.buffer = n; w.loop = true; const f = this.windF = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = .8; const g = this.windG = c.createGain(); g.gain.value = 0; w.connect(f); f.connect(g); g.connect(this.sfx); w.start();
  },
  levels() { if (!this.c) return; const s = Save.data.set; this.sfx.gain.value = s.sfx * 2; this.mus.gain.value = s.music * .44; },
  wind(speed, slide, on) { if (!this.c) return; const k = on ? clamp01((speed - 7) / 24) : 0, t = this.c.currentTime; this.windG.gain.setTargetAtTime(k * (slide ? .34 : .16), t, .08); this.windF.frequency.setTargetAtTime(380 + k * 1500, t, .1); },
  tone(o) {
    const c = this.c, t = (o.w || c.currentTime) + (o.at || 0), T0 = o.t || .15, x = c.createOscillator(), g = c.createGain(); x.type = o.k || 'sine'; x.frequency.setValueAtTime(max(20, o.f), t); if (o.f2) x.frequency.exponentialRampToValueAtTime(max(20, o.f2), t + (o.ft || T0));
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vr || 6; lg.gain.value = o.vib; l.connect(lg); lg.connect(x.frequency); l.start(t); l.stop(t + T0 + .05); }
    const v = (o.v ?? .3); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .004)); if (o.h) g.gain.setValueAtTime(v, t + o.h); g.gain.exponentialRampToValueAtTime(.0008, t + T0);
    let e = x; if (o.lp) { const f = c.createBiquadFilter(); f.type = o.ft2 || 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + T0); f.Q.value = o.q || 1; x.connect(f); e = f; }
    e.connect(g); g.connect(o.to || this.sfx); x.start(t); x.stop(t + T0 + .03); this.live++; x.onended = () => { this.live--; };
  },
  hiss(o) {
    const c = this.c, t = (o.w || c.currentTime) + (o.at || 0), T0 = o.t || .15, x = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); x.buffer = this.noise; x.loop = true; f.type = o.k || 'bandpass'; f.frequency.setValueAtTime(o.f || 1500, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + T0); f.Q.value = o.q || 1;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.v ?? .3, t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0008, t + T0); x.connect(f); f.connect(g); g.connect(o.to || this.sfx); x.start(t, Math.random() * .8); x.stop(t + T0 + .03); this.live++; x.onended = () => { this.live--; };
  }
};

/* Each recipe gets (v)olume and (r)ate. */
const SFX = {
  jump(v, r) { Snd.tone({ k: 'square', f: 260 * r, f2: 620 * r, t: .16, v: .13 * v, lp: 2400 }); Snd.tone({ f: 330 * r, f2: 760 * r, t: .14, v: .2 * v }); },
  land(v) { Snd.tone({ f: 150, f2: 50, t: .13, v: .42 * v }); Snd.hiss({ f: 500, f2: 180, t: .1, v: .2 * v }); },
  slide(v) { Snd.hiss({ f: 900, f2: 2600, t: .3, v: .2 * v, q: .7 }); Snd.tone({ k: 'triangle', f: 420, f2: 900, t: .2, v: .12 * v }); },
  hit(v, r) { Snd.tone({ k: 'triangle', f: 210 * r, f2: 90, t: .07, v: .52 * v }); Snd.hiss({ f: 1900 * r, t: .04, v: .24 * v }); },
  crit(v, r) { Snd.tone({ k: 'square', f: 640 * r, f2: 210, t: .11, v: .28 * v, lp: 3200 }); Snd.hiss({ f: 3400, t: .06, v: .4 * v }); },
  kill(v, r) { Snd.tone({ f: 420 * r, f2: 900 * r, t: .07, v: .418 * v }); Snd.hiss({ f: 1200, f2: 400, t: .09, v: .342 * v, q: .6 }); },
  killBig(v) { Snd.tone({ k: 'sawtooth', f: 200, f2: 45, t: .45, v: .3 * v, lp: 1400 }); Snd.hiss({ f: 800, f2: 120, t: .5, v: .4 * v, q: .5 }); Snd.tone({ f: 660, f2: 1320, t: .3, v: .15 * v, at: .06 }); },
  bowl(v, r) { Snd.tone({ k: 'triangle', f: 330 * r, f2: 150 * r, t: .1, v: .4 * v }); Snd.tone({ k: 'square', f: 900 * r, f2: 500 * r, t: .05, v: .1 * v }); Snd.hiss({ f: 2400, t: .06, v: .24 * v }); },
  quack(v, r) { for (const [a, f] of [[0, 470], [.1, 420]]) { Snd.tone({ k: 'sawtooth', f: f * r, f2: f * r * .72, t: .1, v: .5 * v, lp: 1500, lp2: 750, q: 5, at: a, ft2: 'bandpass' }); } },
  squeak(v, r) { Snd.tone({ k: 'sine', f: 1150 * r, f2: 1950 * r, t: .06, v: .2 * v }); Snd.tone({ k: 'sine', f: 1900 * r, f2: 1200 * r, t: .07, v: .14 * v, at: .055 }); },
  needle(v, r) { Snd.hiss({ f: 3800 * r, f2: 7200, t: .09, v: .66 * v, q: 2 }); Snd.tone({ k: 'triangle', f: 1500 * r, f2: 2500 * r, t: .05, v: .176 * v }); },
  zap(v, r) { for (let i = 0; i < 4; i++) Snd.tone({ k: 'sawtooth', f: rnd(500, 1900) * r, f2: rnd(120, 500), t: .05, v: .12 * v, at: i * .028, lp: 5200 }); Snd.hiss({ f: 5200, f2: 1500, t: .16, v: .16 * v }); },
  toss(v, r) { Snd.tone({ k: 'triangle', f: 280 * r, f2: 560 * r, t: .14, v: .2 * v }); Snd.hiss({ f: 700, f2: 1700, t: .15, v: .1 * v }); },
  boom(v, r) { Snd.tone({ f: 150 * r, f2: 34, t: .4, v: .6 * v }); Snd.hiss({ k: 'lowpass', f: 2200, f2: 110, t: .42, v: .5 * v }); },
  pop(v, r) { Snd.tone({ f: 260 * r, f2: 90, t: .15, v: .34 * v }); Snd.hiss({ f: 1500, f2: 350, t: .14, v: .2 * v }); },
  whoosh(v, r) { Snd.hiss({ f: 450 * r, f2: 1900 * r, t: .16, v: .22 * v, q: 1.6 }); Snd.hiss({ f: 1800 * r, f2: 500 * r, t: .16, v: .14 * v, q: 1.6, at: .14 }); },
  catch(v) { Snd.tone({ k: 'square', f: 720, f2: 980, t: .05, v: .26 * v, lp: 2500 }); },
  steam(v) { Snd.hiss({ k: 'highpass', f: 2400, f2: 900, t: .42, v: .24 * v, a: .02 }); Snd.tone({ f: 110, f2: 55, t: .22, v: .28 * v }); },
  roll(v) { Snd.hiss({ k: 'lowpass', f: 320, f2: 150, t: .55, v: .6 * v, a: .06 }); Snd.tone({ k: 'triangle', f: 90, f2: 130, t: .5, v: .2 * v }); },
  pew(v, r) { Snd.tone({ k: 'square', f: 880 * r, f2: 260, t: .15, v: .19 * v, lp: 2600 }); },
  fuse(v) { Snd.hiss({ k: 'highpass', f: 5000, t: .7, v: .12 * v }); for (let i = 0; i < 5; i++) Snd.tone({ k: 'square', f: 900 + i * 180, t: .05, v: .08 * v, at: i * .13, lp: 3000 }); },
  ouch(v) { Snd.tone({ k: 'sawtooth', f: 520, f2: 190, t: .2, v: .24 * v, lp: 1700, q: 4, ft2: 'bandpass' }); Snd.tone({ f: 170, f2: 60, t: .18, v: .5 * v }); },
  block(v) { Snd.tone({ k: 'triangle', f: 880, f2: 1320, t: .22, v: .24 * v }); Snd.tone({ f: 1760, t: .3, v: .14 * v, at: .03 }); },
  coin(v, r) { Snd.tone({ k: 'square', f: 988 * r, t: .05, v: .09 * v, lp: 5000 }); Snd.tone({ k: 'square', f: 1319 * r, t: .16, v: .09 * v, at: .05, lp: 5000 }); },
  xp(v, r) { Snd.tone({ k: 'triangle', f: 660 * r, f2: 690 * r, t: .07, v: .315 * v }); Snd.tone({ f: 1320 * r, t: .05, v: .126 * v }); },
  heal(v) { [523, 659, 784].forEach((f, i) => Snd.tone({ k: 'triangle', f, t: .22, v: .2 * v, at: i * .07 })); },
  vac(v) { Snd.hiss({ f: 300, f2: 2600, t: .5, v: .3 * v, a: .1, q: 2 }); Snd.tone({ k: 'sawtooth', f: 90, f2: 420, t: .5, v: .16 * v, lp: 1200 }); },
  gong(v) { for (const [f, a] of [[196, .3], [293, .2], [410, .16], [620, .1], [911, .07]]) Snd.tone({ f, f2: f * .985, t: 1.3, v: a * v }); Snd.hiss({ f: 2600, f2: 400, t: .4, v: .3 * v }); Snd.tone({ f: 120, f2: 36, t: .5, v: .55 * v }); },
  turbo(v) { Snd.tone({ k: 'sawtooth', f: 180, f2: 920, t: .4, v: .2 * v, lp: 2400 }); Snd.hiss({ f: 800, f2: 4200, t: .4, v: .2 * v }); },
  chest(v) { Snd.tone({ k: 'square', f: 180, f2: 120, t: .08, v: .2 * v, lp: 1200 }); for (let i = 0; i < 7; i++) Snd.tone({ k: 'triangle', f: 130 + i * 24, t: .07, v: .3 * v, at: .05 + i * .055 }); [523, 659, 784, 1047].forEach((f, i) => Snd.tone({ k: 'square', f, t: .16, v: .12 * v, at: .42 + i * .07, lp: 4200 })); },
  nope(v) { Snd.tone({ k: 'square', f: 200, t: .1, v: .14 * v, lp: 1200 }); Snd.tone({ k: 'square', f: 150, t: .16, v: .14 * v, at: .11, lp: 1000 }); },
  level(v) { [392, 523, 659, 784, 1047].forEach((f, i) => { Snd.tone({ k: 'square', f, t: .2, v: .12 * v, at: i * .06, lp: 4500 }); Snd.tone({ k: 'triangle', f: f / 2, t: .22, v: .16 * v, at: i * .06 }); }); },
  card(v, r) { Snd.tone({ k: 'triangle', f: 523 * r, f2: 1047 * r, t: .13, v: .494 * v }); Snd.hiss({ f: 2600, t: .07, v: .266 * v }); },
  rare(v) { [659, 880, 1109, 1319, 1760].forEach((f, i) => Snd.tone({ k: 'triangle', f, t: .4, v: .15 * v, at: i * .055 })); },
  shrine(v) { for (const [f, d] of [[262, 0], [311, .08], [392, .16], [466, .24]]) Snd.tone({ k: 'sine', f, t: .9, v: .16 * v, at: d, vib: 5 }); },
  portal(v) { Snd.tone({ k: 'sawtooth', f: 70, f2: 150, t: 1.1, v: .22 * v, lp: 700, vib: 9, vr: 9 }); [392, 494, 587, 740].forEach((f, i) => Snd.tone({ f, t: .7, v: .13 * v, at: i * .12 })); },
  horn(v, r) { for (const [f, a] of [[98, 0], [147, 0], [104, .42], [156, .42]]) Snd.tone({ k: 'sawtooth', f: f * r, f2: f * r * .97, t: a ? .9 : .4, v: .24 * v, at: a, a: .03, h: (a ? .5 : .25), lp: 1100, lp2: 500 }); },
  slam(v) { Snd.tone({ f: 120, f2: 26, t: .6, v: .9 * v }); Snd.hiss({ k: 'lowpass', f: 1400, f2: 90, t: .5, v: .6 * v }); },
  dash(v, r) { Snd.hiss({ f: 500 * r, f2: 3200 * r, t: .4, v: .4 * v }); Snd.tone({ k: 'sawtooth', f: 110 * r, f2: 330 * r, t: .35, v: .2 * v, lp: 1500 }); },
  jumpBig(v, r) { Snd.tone({ k: 'square', f: 90 * r, f2: 300 * r, t: .4, v: .2 * v, lp: 1200 }); },
  brood(v, r) { for (let i = 0; i < 6; i++) Snd.tone({ k: 'sawtooth', f: rnd(300, 700) * r, f2: rnd(500, 1100) * r, t: .13, v: .1 * v, at: i * .05, lp: 2400 }); },
  splat(v) { Snd.hiss({ k: 'lowpass', f: 1500, f2: 260, t: .2, v: .4 * v }); Snd.tone({ f: 230, f2: 70, t: .16, v: .4 * v }); },
  bossDie(v) { for (let i = 0; i < 8; i++) { Snd.tone({ f: 170 - i * 12, f2: 30, t: .4, v: .5 * v, at: i * .13 }); Snd.hiss({ k: 'lowpass', f: 2400, f2: 120, t: .4, v: .35 * v, at: i * .13 }); } [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => Snd.tone({ k: 'square', f, t: .35, v: .13 * v, at: 1.0 + i * .09, lp: 5000 })); },
  alarm(v) { for (let i = 0; i < 3; i++) { Snd.tone({ k: 'square', f: 740, t: .09, v: .12 * v, at: i * .19, lp: 2600 }); Snd.tone({ k: 'square', f: 587, t: .09, v: .12 * v, at: i * .19 + .095, lp: 2600 }); } },
  final(v) { Snd.tone({ k: 'sawtooth', f: 55, f2: 220, t: 1.9, v: .34 * v, lp: 900, a: .2 }); Snd.hiss({ f: 200, f2: 5000, t: 1.9, v: .3 * v, a: 1.2 }); for (let i = 0; i < 6; i++) Snd.tone({ k: 'square', f: 880, t: .12, v: .12 * v, at: i * .3, lp: 3000 }); },
  cheer(v) { [784, 988, 1175].forEach((f, i) => Snd.tone({ k: 'square', f, t: .2, v: .1 * v, at: i * .06, lp: 4500 })); Snd.hiss({ f: 1800, t: .3, v: .12 * v, a: .08 }); },
  boing(v, r) { Snd.tone({ k: 'triangle', f: 140 * r, f2: 520 * r, t: .4, v: .4 * v, vib: 42, vr: 17 }); },
  disco(v) { [330, 415, 494, 659, 494, 415].forEach((f, i) => { Snd.tone({ k: 'square', f, t: .11, v: .12 * v, at: i * .1, lp: 3000 }); if (!(i & 1)) Snd.tone({ f: 150, f2: 45, t: .12, v: .45 * v, at: i * .1 }); }); },
  click(v) { Snd.tone({ k: 'triangle', f: 620, f2: 880, t: .05, v: .72 * v }); },
  back(v) { Snd.tone({ k: 'triangle', f: 700, f2: 420, t: .07, v: .612 * v }); },
  buy(v) { SFX.coin(v, 1); [523, 659, 784, 1047].forEach((f, i) => Snd.tone({ k: 'square', f, t: .22, v: .12 * v, at: .1 + i * .06, lp: 4500 })); },
  die(v) { [440, 392, 330, 262, 196].forEach((f, i) => Snd.tone({ k: 'sawtooth', f, f2: f * .9, t: .3, v: .18 * v, at: i * .17, lp: 1300, vib: 8 })); },
  tick(v) { Snd.tone({ k: 'square', f: 1200, t: .03, v: .32 * v, lp: 4000 }); }
};
const GAP = { hit: .045, crit: .07, kill: .05, xp: .045, coin: .05, squeak: .06, needle: .05, zap: .07, boom: .07, pop: .06, pew: .09, quack: .12, bowl: .05, steam: .12, whoosh: .1, toss: .08, splat: .06, catch: .08 };
const Sfx = {
  last: {}, xpN: 0, xpT: 0,
  play(n, v = 1, r = 1) { const c = Snd.c; if (!c || c.state !== 'running' || Save.data.set.sfx <= 0 || !SFX[n]) return; const t = c.currentTime, g = GAP[n] || .02; if (t - (this.last[n] || 0) < g || (Snd.live > 46 && GAP[n])) return; this.last[n] = t; SFX[n](v, r); },
  hit(crit) { this.play(crit ? 'crit' : 'hit', .55, rnd(.85, 1.2)); },
  jump(n) { this.play('jump', 1, n ? 1.25 : 1); }, land(f) { this.play('land', clamp01(f / 24)); }, slide() { this.play('slide', 1); },
  /** Pickups climb a scale while you keep collecting. */
  xp() { const t = Clock.t; this.xpN = t - this.xpT < .5 ? min(this.xpN + 1, 24) : 0; this.xpT = t; const s = [0, 2, 4, 7, 9]; this.play('xp', .7, pow(2, (s[this.xpN % 5] + 12 * floor(this.xpN / 5)) / 12) * .75); }
};

/* ---------------------------------------------------------------
   MUSIC: a tiny step sequencer. Notes are scale degrees:
   1-7 this octave, 8 9 a b c above, x y z (5 6 7) below, . rest, - hold
   --------------------------------------------------------------- */
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], PHR = [0, 1, 4, 5, 7, 8, 10];
const TRACKS = {
  menu: { bpm: 104, root: 53, sc: MAJ, sw: .16, lead: 'bell', ch: '14251465', mel: ['5---3-5-8---5---', '6---4-6-8-------', '9---8-6-4---6---', '5-4-2---5-------', '5---3-5-8---a---', '9-8-6---8-------', '6-8-9-8-6-4-2-4-', '5---2---5-------'] },
  quilt: { bpm: 126, root: 48, sc: MAJ, sw: .1, lead: 'kazoo', ch: '1145162141514625', mel: ['5.5.6.5.8---5...', '3.3.4.3.5-----..', '6.6.7.6.9.8.6...', '5.4.2...5.4.2.z.', '5.5.6.5.8---a---', 'a.9.8.6.8-----..', '9.8.6.4.5.7.9.7.', '8---5---8-----..', 'a---9.8.6---8---', '5---3.5.8-----..', '9---8.7.5---7---', 'a---8---5-----..', 'a.a.9.8.6.6.8---', '8.8.a.8.6.6.5---', '9.a.b.a.9.8.6.4.', '5.7.9.b.9-----..'] },
  denim: { bpm: 122, root: 45, sc: MIN, sw: 0, lead: 'twang', ch: '1167145116711571', mel: ['1.135-..5.6.5...', '3.1.z.1-----....', '6.6.6.5.3.5.6...', '7.7.7.6.5---....', '8---7.5.3.1.3...', '4.6.8---6.4.....', '5.5.7.5.2.4.5.7.', '8---5---1-----..', '1.135.8-..7.5...', '3.5.8.a-..9.8...', '6.8.a---9.8.6...', '7.9.b---a.9.7...', '8.a.c---a.8.5...', '5.7.9---7.5.4...', '7.6.5.4.3.2.1.z.', '1---1.1.1-----..'] },
  flannel: { bpm: 132, root: 53, sc: MAJ, sw: .14, lead: 'bell', ch: '1645162116452514', mel: ['5---3.5.8---5---', '6---5.3.1-----..', '4.4.6.4.8.6.4...', '5.4.2---7-----..', 'a---8.a.c---a---', '9.8.6---8-----..', '4.6.9.8.7.5.4.2.', '1---3---1-----..', '8.a.c.a.8.5.3.5.', '6.8.a.8.6.3.1...', '4.6.8.b.a.8.6.4.', '9---7---5-----..', '9.b.9.6.4.6.9...', '9.7.5.7.9.b.9...', 'a.9.8.6.5.3.5.8.', '9---b---9-----..'] },
  boss: { bpm: 142, root: 38, sc: PHR, sw: 0, lead: 'buzz', ch: '11211141', mel: ['8.8.9.8...5.8...', '8.8.9.a...9.8...', '9.9.b.9...6.9...', '8.7.5.4.2.1.2.4.', '8.8.9.8...a.b...', 'c.b.a.9.a.9.8.7.', '8...9...a...b...', 'b.a.9.8.7.5.4.2.'], heavy: 1 },
  final: { bpm: 158, root: 40, sc: PHR, sw: 0, lead: 'buzz', ch: '11224411', mel: ['8.5.8.9.8.5.4.5.', '8.5.8.a.9.8.7.5.', '9.6.9.a.9.6.5.6.', 'a.9.8.9.a.b.a.9.', 'b.8.b.c.b.8.6.8.', 'b.a.9.8.9.8.7.5.', '8.8.8.9.8.8.8.a.', '9.8.7.5.4.2.1.z.'], heavy: 1 }
};
const NOTE = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8, a: 9, b: 10, c: 11, x: -3, y: -2, z: -1 };
const Music = {
  tr: null, name: '', step: 0, next: 0, id: 0, amp: 0, inten: 1, want: 'menu',
  start() { if (this.id) return; this.next = Snd.c.currentTime + .1; this.id = setInterval(() => this.pump(), 55); this.set(this.want); },
  /** menu, run, mini, boss, final */
  mood(m) { this.mode = m; this.set(m === 'run' ? T.level.id : m === 'mini' ? 'boss' : m); },
  set(n) { this.want = n; if (this.name === n) return; this.name = n; this.tr = TRACKS[n]; this.step = 0; if (Snd.c) this.next = max(this.next, Snd.c.currentTime + .06); },
  hz(deg, oct = 0) { const s = this.tr.sc, o = floor(deg / 7), k = s[((deg % 7) + 7) % 7] + 12 * (o + oct) + this.tr.root; return 440 * pow(2, (k - 69) / 12); },
  pump() { const c = Snd.c; if (!c || c.state !== 'running' || !this.tr) return; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05; if (Save.data.set.music <= 0) { this.next = c.currentTime + .1; return; } while (this.next < c.currentTime + .2) { this.play(this.next); const s = 60 / this.tr.bpm / 4, sw = this.tr.sw || 0; this.next += s * (this.step & 1 ? 1 - sw : 1 + sw); this.step++; } },
  play(t) {
    const tr = this.tr, S0 = Snd, bars = tr.mel.length, bar = floor(this.step / 16) % bars, q = this.step % 16, I = this.name === 'menu' ? 1.4 : tr.heavy ? 5 : this.inten, sec = 60 / tr.bpm / 4, to = Snd.mus, cd = +tr.ch[bar % tr.ch.length] - 1, dim = this.duck || 1;
    const N = (o) => S0.tone({ ...o, w: t, to, v: o.v * dim }), H = (o) => S0.hiss({ ...o, w: t, to, v: o.v * dim });
    /* drums */
    if (this.name !== 'menu') {
      if (tr.heavy ? q % 4 === 0 || q === 14 : q % 8 === 0 || (I > 2.4 && q % 4 === 0) || (I > 3.4 && q === 14)) N({ f: 150, f2: 42, t: .17, v: .62 });
      if (q % 8 === 4) { H({ f: 1900, t: .13, v: .3, q: .7 }); N({ k: 'triangle', f: 220, f2: 130, t: .08, v: .2 }); }
      if (I > 1 && (q % 4 === 2 || (I > 3 && q % 2 === 0) || I > 4.4)) H({ k: 'highpass', f: 7600, t: q % 4 === 2 ? .05 : .03, v: .1 });
      if (this.name === 'flannel' && q % 2 === 0) { H({ k: 'highpass', f: 6200, t: .06, v: q % 4 ? .07 : .12 }); N({ f: 4200, t: .05, v: .018 }); }
      if (I > 2 && !tr.heavy && (q === 3 || q === 6 || q === 11)) N({ k: 'square', f: this.name === 'denim' ? 620 : 800, t: .05, v: .05, lp: 2600 });
    } else if (q % 4 === 2) H({ k: 'highpass', f: 7600, t: .04, v: .05 });
    /* bass: oom-pah, or a gallop, or a growl */
    const bo = tr.root > 50 ? -1 : 0; let b = null; if (tr.heavy) b = q % 2 === 0 ? (q % 8 === 6 ? cd + 1 : cd) : (q % 4 === 3 ? cd : null); else if (this.name === 'denim') b = q % 4 === 0 ? (q % 8 ? cd + 4 : cd) : q % 4 === 2 || q % 4 === 3 ? cd : null; else b = q % 8 === 0 ? cd : q % 8 === 4 ? cd - 3 : q === 14 && I > 2 ? cd + 2 : null;
    if (b !== null) { const f = this.hz(b, bo); N({ k: 'triangle', f, t: sec * 2.1, v: .46 }); N({ k: tr.heavy ? 'sawtooth' : 'square', f, t: sec * 1.7, v: tr.heavy ? .17 : .09, lp: tr.heavy ? 900 : 700, lp2: 220 }); }
    /* off-beat chords */
    if ((I > 1.2 || this.name === 'menu') && !tr.heavy && q % 4 === 2) for (const d of [0, 2, 4]) N({ k: 'square', f: this.hz(cd + d, tr.root > 50 ? 0 : 1), t: sec * 1.3, v: .038, lp: 2100 });
    if (tr.heavy && (q === 0 || q === 6 || q === 10)) for (const d of [0, 4, 7]) N({ k: 'sawtooth', f: this.hz(cd + d, 1), t: sec * 1.6, v: .05, lp: 1800, lp2: 500 });
    if (I > 3.6 && !tr.heavy) N({ k: 'triangle', f: this.hz(cd + [0, 2, 4, 7, 4, 2, 4, 7][q % 8], tr.root > 50 ? 1 : 2), t: sec * 1.1, v: .045 });
    /* tune */
    const m = tr.mel[bar], ch = m[q]; if (ch !== '.' && ch !== '-' && (I > 1.8 || this.name === 'menu' || (I > 1.3 && bar % 8 > 3))) {
      let l = 1; while (q + l < 16 && m[q + l] === '-') l++; const f = this.hz(NOTE[ch], tr.root > 50 ? 0 : 1), T0 = sec * (l + .85), L = tr.lead;
      if (L === 'kazoo') { N({ k: 'sawtooth', f, t: T0, h: T0 * .6, v: .075, lp: 1700, q: 3, vib: f * .012, ft2: 'bandpass' }); N({ k: 'square', f, t: T0, h: T0 * .6, v: .05, lp: 2600, vib: f * .012 }); }
      else if (L === 'twang') { N({ k: 'sawtooth', f, f2: f * .995, t: max(.22, T0), v: .13, lp: 4200, lp2: 420, q: 3 }); N({ k: 'triangle', f: f * 2, t: .12, v: .05 }); }
      else if (L === 'bell') { N({ f, t: max(.45, T0 * 1.4), v: .12 }); N({ f: f * 2.76, t: .22, v: .035 }); N({ f: f * 2, t: .4, v: .05 }); }
      else { N({ k: 'sawtooth', f, t: T0, v: .085, lp: 2600, lp2: 900, q: 4 }); N({ k: 'square', f: f * .5, t: T0, v: .06, lp: 1500 }); }
    }
  }
};
