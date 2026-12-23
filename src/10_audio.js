/* ---------------------------------------------------------------
   AUDIO: recorded sounds and music, made with ElevenLabs.
   Behind them sits a small synthesiser that can play every sound and
   every tune by itself. It covers for a recording that is still on its
   way, or that cannot be fetched at all.
   --------------------------------------------------------------- */
const nap = ms => new Promise(r => setTimeout(r, ms));
const Snd = {
  c: null, sfx: null, mus: null, noise: null, blank: null, live: 0,
  /**
   * An iPhone treats the sound of a web page like a ringtone, so the ringer switch turns it off. Saying that this page
   * plays the way a music app does gets it past the switch. The price is that music from other apps stops, as it does for a music app.
   */
  route() {
    if (!APPLE) return; const s = Save.data.set, on = s.loud && s.sfx + s.music > 0, type = on ? 'playback' : 'ambient'; let told = false;
    try { const a = navigator.audioSession; if (a) { if (a.type !== type) a.type = type; told = a.type === type; } } catch (_) { /* not allowed here */ }
    if (told || !on || document.hidden) { if (this.blank) this.blank.pause(); return; }
    // Older iPhones, and a game shown inside another page, have no say in it. There an open player with nothing on it has the same effect.
    if (!this.blank) {
      const n = 88200, v = new DataView(new ArrayBuffer(44 + n * 2)), w = (at, t) => { for (let i = 0; i < 4; i++) v.setUint8(at + i, t.charCodeAt(i)); }; w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      const a = this.blank = new Audio(URL.createObjectURL(new Blob([v], { type: 'audio/wav' }))); a.loop = true; a.title = 'Tumblegeddon'; a.disableRemotePlayback = true; a.setAttribute('x-webkit-airplay', 'deny');
    }
    if (this.blank.paused) { const p = this.blank.play(); if (p) p.catch(() => {}); }
  },
  /** Must be called from a tap or key press the first time. */
  wake() {
    this.route();
    if (this.c) { if (this.c.state !== 'running' && !document.hidden) this.c.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; let c; try { c = new AC({ latencyHint: 'interactive' }); if (c.sampleRate > 50000) { c.close(); c = new AC({ latencyHint: 'interactive', sampleRate: 48000 }); } this.c = c; } catch (_) { return; }
    // a call, an alarm or a voice assistant takes the sound away for a moment: ask for it back
    const back = () => { if (c.state === 'running' || document.hidden) return; c.resume().catch(() => {}); setTimeout(back, 1500); }; c.addEventListener('statechange', () => { if (c.state === 'interrupted') setTimeout(back, 400); });
    this.build(c, c.destination); this.levels(); Tape.open(); Music.start(); if (c.state !== 'running') c.resume().catch(() => {});
  },
  build(c, out) {
    /* sounds are squeezed together a little; music has its own way through, so a busy fight cannot pump it */
    const G = v => { const g = c.createGain(); g.gain.value = v; return g; }, D = (t, k, r, a, l) => { const d = c.createDynamicsCompressor(); d.threshold.value = t; d.knee.value = k; d.ratio.value = r; d.attack.value = a; d.release.value = l; return d; };
    const cmp = D(-20, 12, 3.5, .003, .14), lim = D(-2.5, 0, 20, .001, .09), master = this.master = G(1); this.sfx = G(1); this.sfx.connect(cmp); cmp.connect(G(.66)).connect(master); master.connect(lim); lim.connect(out); this.out = lim;
    this.syn = G(2.7); this.syn.connect(this.sfx);
    /* music: level, then a dip under big moments, then the muffled sound of a paused game */
    this.mus = G(0); this.dip = G(1); this.hushG = G(1); const f = this.hushF = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = min(20000, c.sampleRate * .45); f.Q.value = .4; this.deck = G(1); this.synM = G(.62); this.synM.connect(f); this.deck.connect(f); f.connect(this.hushG); this.hushG.connect(this.dip); this.dip.connect(this.mus); this.mus.connect(master);
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
    /* wind that rises with your speed */
    const w = c.createBufferSource(); w.buffer = n; w.loop = true; const wf = this.windF = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = .8; const g = this.windG = G(0); w.connect(wf); wf.connect(g); g.connect(this.sfx); w.start(); this.loops = {};
  },
  levels() { if (!this.c) return; this.route(); const s = Save.data.set, t = this.c.currentTime; this.sfx.gain.setTargetAtTime(s.sfx * 1.25 * MIX.sfx, t, .02); this.mus.gain.setTargetAtTime(s.music / .55 * MIX.music, t, .05); if (s.music > 0) Music.start(); else Music.stop(); Tape.strip(); },
  /** The steady sounds: air rushing past, cloth rubbing along, and the mutter of a crowd. */
  wind(speed, slide, on, crowd = 0) {
    if (!this.c) return; const t = this.c.currentTime, k = on ? clamp01((speed - 7) / 24) : 0; this.windG.gain.setTargetAtTime(k * (slide ? .17 : .12), t, .08); this.windF.frequency.setTargetAtTime(380 + k * 1500, t, .1);
    const q = on && slide ? clamp01((speed - 3) / 15) : 0; this.loop('~slide', q, .75 + .5 * clamp01(speed / 34), .05); this.loop('~horde', on ? pow(clamp01((crowd - 12) / 150), .7) : 0, 1, .5);
  },
  loop(n, v, r, soft) {
    if (!Tape.clips) return; const c = this.c, t = c.currentTime; let l = this.loops[n]; if (!l) { if (v <= 0) return; const [a, T0, g] = AUDIO.sfx.at[n][0], s = c.createBufferSource(), G = c.createGain(); s.buffer = Tape.clips; s.loop = true; s.loopStart = a + Tape.shift; s.loopEnd = s.loopStart + T0; G.gain.value = 0; s.connect(G); G.connect(this.sfx); s.start(t, s.loopStart); l = this.loops[n] = { s, G, g, v: 0, r: 1 }; }
    if (abs(l.v - v) > .01 || (v <= 0 && l.v)) { l.v = v; l.G.gain.setTargetAtTime(v * l.g, t, soft); } if (v > 0 && abs(l.r - r) > .01) { l.r = r; l.s.playbackRate.setTargetAtTime(r, t, .1); }
  },
  /** One recorded sound: where it sits in the strip, volume, speed, left or right. */
  clip([at, len, g], v, r, pan) {
    const c = this.c, t = c.currentTime, s = c.createBufferSource(), G = c.createGain(); s.buffer = Tape.clips; s.playbackRate.value = r; G.gain.value = v * g; s.connect(G);
    if (abs(pan) > .05 && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); G.connect(p); p.connect(this.sfx); } else G.connect(this.sfx);
    s.start(t, at + Tape.shift, len); this.live++; s.onended = () => { this.live--; }; return G;
  },
  tone(o) {
    const c = this.c, t = (o.w || c.currentTime) + (o.at || 0), T0 = o.t || .15, x = c.createOscillator(), g = c.createGain(); x.type = o.k || 'sine'; x.frequency.setValueAtTime(max(20, o.f), t); if (o.f2) x.frequency.exponentialRampToValueAtTime(max(20, o.f2), t + (o.ft || T0));
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vr || 6; lg.gain.value = o.vib; l.connect(lg); lg.connect(x.frequency); l.start(t); l.stop(t + T0 + .05); }
    const v = (o.v ?? .3); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .004)); if (o.h) g.gain.setValueAtTime(v, t + o.h); g.gain.exponentialRampToValueAtTime(.0008, t + T0);
    let e = x; if (o.lp) { const f = c.createBiquadFilter(); f.type = o.ft2 || 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + T0); f.Q.value = o.q || 1; x.connect(f); e = f; }
    e.connect(g); g.connect(o.to || this.syn); x.start(t); x.stop(t + T0 + .03); this.live++; x.onended = () => { this.live--; };
  },
  hiss(o) {
    const c = this.c, t = (o.w || c.currentTime) + (o.at || 0), T0 = o.t || .15, x = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); x.buffer = this.noise; x.loop = true; f.type = o.k || 'bandpass'; f.frequency.setValueAtTime(o.f || 1500, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + T0); f.Q.value = o.q || 1;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.v ?? .3, t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0008, t + T0); x.connect(f); f.connect(g); g.connect(o.to || this.syn); x.start(t, Math.random() * .8); x.stop(t + T0 + .03); this.live++; x.onended = () => { this.live--; };
  }
};

/* ---------------------------------------------------------------
   TAPE: fetches the recordings. The sounds arrive as one strip. A tune
   is a row of eight-bar pieces, so it can start as soon as the first one
   is here, and only a few seconds of it are unpacked at any time.
   --------------------------------------------------------------- */
const MIX = { sfx: .8, music: .57 };
const Tape = {
  clips: null, shift: 0, fmt: -1, busy: false, reels: {}, store: 'tumblegeddon.audio', dir: 'audio/',
  /** First find out which of the two file formats this browser can unpack. */
  open() { if (!this.kind) { this.kind = this.decode(this.un(AUDIO.probe).buffer).then(() => 0, () => 1).then(k => { this.fmt = k; }); this.kind.then(() => this.strip()).catch(() => {}); } return this.kind; },
  un(s) { return Uint8Array.from(atob(s), c => c.charCodeAt(0)); },
  async strip() {
    if (this.busy || this.fmt < 0 || Save.data.set.sfx <= 0) return; this.busy = true;
    for (let k = 0; !this.clips && k < 4; k++) { const r = this.pull(AUDIO.sfx.f[this.fmt]); await r.all; if (!r.bad) { const b = await this.decode(r.a.buffer).catch(() => null); if (b) { this.shift = this.mark(b); this.clips = b; } else if (!this.fmt) this.fmt = 1; } if (!this.clips) await nap(4000 * (k + 1)); } this.tidy(); if (!this.clips) { this.busy = false; addEventListener('online', () => this.strip(), { once: true }); }
  },
  /** Decoders disagree about how much silence to put in front, so the strip opens with a click at .05 s. */
  mark(b) { const d = b.getChannelData(0), n = b.sampleRate * .11 | 0; let p = 0, m = 0; for (let i = 0; i < n; i++) if (abs(d[i]) > m) { m = abs(d[i]); p = i; } return m > .2 ? p / b.sampleRate - .05 : 0; },
  decode(buf) { return new Promise((ok, no) => { const p = Snd.c.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); }); },
  /** Read a file bit by bit, from this device if it is already here. */
  pull(f) {
    const r = { a: new Uint8Array(0), n: 0, end: false, bad: false, bell: null }; r.next = new Promise(k => { r.bell = k; });
    const ring = () => { const b = r.bell; r.next = new Promise(k => { r.bell = k; }); b(); }, add = v => { if (r.n + v.length > r.a.length) { const a = new Uint8Array(max(r.n + v.length, r.a.length * 2, 65536)); a.set(r.a.subarray(0, r.n)); r.a = a; } r.a.set(v, r.n); r.n += v.length; ring(); };
    const go = async () => {
      if (AUDIO.data && AUDIO.data[f]) { add(this.un(AUDIO.data[f])); return; }
      if (location.protocol === 'file:') throw new Error('opened from disk'); const u = new URL(this.dir + f, document.baseURI).href, key = location.origin + '/audio/' + f, shelf = await this.shelf(), had = shelf && await shelf.match(key).catch(() => null); if (had) { add(new Uint8Array(await had.arrayBuffer())); return; }
      if (navigator.onLine === false) throw new Error('offline'); const q = await fetch(u); if (!q.ok) throw new Error(q.status); const size = +q.headers.get('content-length') || 0; if (size && !q.headers.get('content-encoding')) r.a = new Uint8Array(size);
      if (q.body && q.body.getReader) { const rd = q.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; add(value); } } else add(new Uint8Array(await q.arrayBuffer())); if (size && r.n < size) throw new Error('cut short');
      if (shelf) shelf.put(key, new Response(r.a.slice(0, r.n), { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {});
    };
    r.all = go().then(() => { r.a = r.a.subarray(0, r.n); if (r.a.byteLength !== r.a.buffer.byteLength) r.a = r.a.slice(); }, () => { r.bad = true; }).then(() => { r.end = true; ring(); }); return r;
  },
  reel(song) { const r = this.reels[song]; return r && !r.bad ? r : (this.reels[song] = this.pull(AUDIO.music[song].f[this.fmt])); },
  /** The i-th piece of a tune, unpacked. Waits for just enough of the file. */
  async piece(song, i) { await this.open(); const o = AUDIO.music[song].o[this.fmt], r = this.reel(song); while (r.n < o[i + 1]) { if (r.end) throw new Error('missing ' + song); await r.next; } return this.decode(r.a.slice(o[i], o[i + 1]).buffer); },
  /** Fetch a tune early, quietly. */
  async ready(song) { if (!Music.on || Music.thrift()) return; await this.open(); await this.reel(song).all; },
  /** The place on this device where recordings are kept, if the browser gives us one. Merely asking can throw. */
  async shelf() { try { return await window.caches.open(this.store); } catch (_) { return null; } },
  /** Throw out recordings from older versions. */
  async tidy() { try { const s = await this.shelf(), keep = new Set([...AUDIO.sfx.f, ...Object.values(AUDIO.music).flatMap(m => m.f)]); for (const q of await s.keys()) if (!keep.has(q.url.split('/').pop())) s.delete(q); } catch (_) { /* no store here */ } }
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
  tick(v) { Snd.tone({ k: 'square', f: 1200, t: .03, v: .32 * v, lp: 4000 }); },
  sizzle(v) { Snd.hiss({ k: 'highpass', f: 4200, t: .45, v: .16 * v }); },
  cointoss(v, r) { for (let i = 0; i < 4; i++) Snd.tone({ k: 'square', f: rnd(1700, 2900) * r, t: .07, v: .07 * v, at: i * .035, lp: 7000 }); Snd.hiss({ f: 5200, t: .12, v: .12 * v }); },
  swing(v, r) { Snd.hiss({ f: 260 * r, f2: 900 * r, t: .3, v: .4 * v, q: 1.4 }); Snd.hiss({ f: 900 * r, f2: 240 * r, t: .3, v: .3 * v, q: 1.4, at: .24 }); },
  star(v, r) { Snd.hiss({ f: 3200 * r, f2: 6800, t: .12, v: .3 * v, q: 3 }); Snd.tone({ k: 'triangle', f: 2400 * r, f2: 2900 * r, t: .12, v: .08 * v }); },
  bass(v, r) { Snd.tone({ f: 165 * r, f2: 48, t: .26, v: .8 * v }); Snd.tone({ k: 'square', f: 110 * r, f2: 60, t: .12, v: .16 * v, lp: 900 }); },
  blow(v, r) { Snd.tone({ f: 340 * r, f2: 900 * r, t: .11, v: .26 * v }); },
  clang(v, r) { for (const [f, a] of [[520, .2], [811, .14], [1240, .1]]) Snd.tone({ k: 'triangle', f: f * r, t: .3, v: a * v }); Snd.tone({ f: 140, f2: 40, t: .22, v: .5 * v }); },
  snap(v, r) { Snd.hiss({ f: 3000 * r, t: .05, v: .5 * v }); Snd.tone({ k: 'square', f: 1100 * r, f2: 300, t: .06, v: .2 * v, lp: 3600 }); },
  chomp(v, r) { for (const a of [0, .08]) Snd.tone({ k: 'square', f: 900 * r, f2: 420 * r, t: .03, v: .16 * v, at: a, lp: 3200 }); },
  punch(v, r) { Snd.tone({ k: 'triangle', f: 300 * r, f2: 640 * r, t: .1, v: .14 * v, vib: 40, vr: 14 }); Snd.tone({ f: 190 * r, f2: 60, t: .16, v: .6 * v }); Snd.hiss({ f: 1600, t: .07, v: .34 * v }); },
  twister(v) { Snd.hiss({ f: 380, f2: 1500, t: .9, v: .3 * v, a: .25, q: 2.4 }); },
  ring(v) { for (let i = 0; i < 14; i++) Snd.tone({ k: 'square', f: i & 1 ? 2093 : 1760, t: .05, v: .1 * v, at: i * .062, lp: 6000 }); },
  freeze(v) { [2637, 2093, 1760, 1319].forEach((f, i) => Snd.tone({ k: 'triangle', f, t: .4, v: .1 * v, at: i * .05 })); Snd.hiss({ k: 'highpass', f: 5200, t: .5, v: .14 * v }); },
  hole(v) { Snd.tone({ f: 40, f2: 190, t: 1.6, v: .4 * v, a: 1.2, vib: 7, vr: 10 }); Snd.hiss({ f: 160, f2: 900, t: 1.6, v: .26 * v, a: 1.3, q: 1.4 }); }
};

/* Shortest time between two of the same, and how far the music steps back for a big moment (to what level, for how long). */
const GAP = { sizzle: .3, cointoss: .12, swing: .2, star: .08, bass: .1, blow: .07, clang: .08, snap: .07, chomp: .07, punch: .07, twister: .2, hit: .05, crit: .1, kill: .04, squish: .12, killBig: .08, xp: .045, coin: .05, squeak: .09, needle: .05, zap: .07, boom: .07, pop: .06, pew: .09, quack: .1, bowl: .05, steam: .12, whoosh: .1, toss: .08, splat: .06, catch: .08, step: .09 };
const DIP = { horn: [.35, 1.5], bossDie: [.3, 1.7], final: [.25, 2.1], win: [.12, 3.4], over: [.1, 5], prize: [.2, 2.6], level: [.6, 1.1], gong: [.55, .7], slam: [.7, .3], die: [.2, 2.2], revive: [.45, 1] };
const ALT = { squish: 'kill', strike: 'bowl', revive: 'heal', win: 'level', over: 'die', prize: 'rare', zip: 'click' };   // which stand-in covers for sounds that only exist as recordings
const Sfx = {
  last: {}, turn: {}, xpN: 0, xpT: 0, tail: null, heat: 0, heatT: 0,   // heat: how busy the last second was. A crowd of small sounds thins itself out, so the music stays clear
  /** End a long jingle early, because the player has moved on. */
  cut() { if (this.tail) { this.tail.gain.setTargetAtTime(0, Snd.c.currentTime, .05); this.tail = null; } },
  play(n, v = 1, r = 1, pan = 0) {
    const c = Snd.c; if (!c || c.state !== 'running' || Save.data.set.sfx <= 0) return; const t = c.currentTime, g = GAP[n]; let k0 = 0;
    if (g) { const h = this.heat * exp((this.heatT - t) / .8); k0 = clamp01((h - 5) / 14); if (t - (this.last[n] || 0) < g * (1 + 3 * k0) || Snd.live > 40) return; this.heat = h + 1; this.heatT = t; v *= 1 - .3 * k0; } else if (t - (this.last[n] || 0) < .02) return; this.last[n] = t;
    const d = DIP[n]; if (d) Music.dipTo(d[0], d[1]); const k = Tape.clips && AUDIO.sfx.at[n]; if (!k) { const q = SFX[n] || SFX[ALT[n]]; if (q) q(v, r); return; }
    let i = 0; if (k.length > 1) { i = Math.random() * (k.length - 1) | 0; if (i >= (this.turn[n] ?? -1)) i++; i %= k.length; this.turn[n] = i; } const h = Snd.clip(k[i], v, r * (GAP[n] && n !== 'xp' ? rnd(.96, 1.04) : 1), pan); if (k[i][1] > 2.5) this.tail = h;
  },
  /** The same, heard from where it happens: quieter far away, and from the left or the right. */
  at(n, x, z, v = 1, r = 1) { const dx = x - P.x, dz = z - P.z, d = hypot(dx, dz); this.play(n, v * clamp(1.15 - d / 48, .3, 1), r, d < 1.5 ? 0 : (dz * sin(Cam.yaw) - dx * cos(Cam.yaw)) / (d + 6)); },
  hit(crit, x, z) { this.at(crit ? 'crit' : 'hit', x, z, .55, rnd(.88, 1.15)); },
  jump(n) { this.play('jump', 1, n ? 1.25 : 1); }, land(f) { this.play('land', clamp01(f / 24)); }, slide() { this.play('slide', 1); },
  /** Pickups climb a scale while you keep collecting. */
  xp() { const t = Clock.t; this.xpN = t - this.xpT < .5 ? min(this.xpN + 1, 14) : 0; this.xpT = t; const s = [0, 2, 4, 7, 9]; this.play('xp', .7, pow(2, (s[this.xpN % 5] + 12 * floor(this.xpN / 5)) / 12) * .8); }
};

/* ---------------------------------------------------------------
   STAND-IN MUSIC: a tiny step sequencer. Notes are scale degrees:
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
/** The stand-in: plays the tunes above, note by note. */
const Synth = {
  tr: null, name: '', step: 0, next: 0, id: 0,
  set(n) { if (this.name === n) return; this.name = n; this.tr = TRACKS[n]; this.step = 0; this.next = Snd.c.currentTime + .1; if (!this.id) this.id = setInterval(() => this.pump(), 55); },
  stop() { this.name = ''; this.tr = null; clearInterval(this.id); this.id = 0; },
  hz(deg, oct = 0) { const s = this.tr.sc, o = floor(deg / 7), k = s[((deg % 7) + 7) % 7] + 12 * (o + oct) + this.tr.root; return 440 * pow(2, (k - 69) / 12); },
  pump() { const c = Snd.c; if (!c || c.state !== 'running' || !this.tr) return; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05; if (Save.data.set.music <= 0) { this.next = c.currentTime + .1; return; } while (this.next < c.currentTime + .2) { this.play(this.next); const s = 60 / this.tr.bpm / 4, sw = this.tr.sw || 0; this.next += s * (this.step & 1 ? 1 - sw : 1 + sw); this.step++; } },
  play(t) {
    const tr = this.tr, S0 = Snd, bars = tr.mel.length, bar = floor(this.step / 16) % bars, q = this.step % 16, I = this.name === 'menu' ? 1.4 : tr.heavy ? 5 : Music.inten, sec = 60 / tr.bpm / 4, to = Snd.synM, cd = +tr.ch[bar % tr.ch.length] - 1;
    const N = (o) => S0.tone({ ...o, w: t, to, v: o.v }), H = (o) => S0.hiss({ ...o, w: t, to, v: o.v });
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

/* ---------------------------------------------------------------
   MUSIC: which tune plays when. Every world has two that take turns.
   --------------------------------------------------------------- */
const SETS = { menu: ['menu'], quilt: ['quilt', 'quilt2'], denim: ['denim', 'denim2'], flannel: ['flannel', 'flannel2'], mini: ['boss'], boss: ['agitator'], final: ['final', 'final2'] };
const Music = {
  name: '', want: 'menu', wait: 0, inten: 1, run: 0, turn: {}, on: false, song: '', level: 1,
  start() { if (this.on || !Snd.c || Save.data.set.music <= 0) return; this.on = true; const w = this.want; this.name = ''; this.set(w, this.wait); },
  stop() { if (!this.on) return; this.on = false; this.run++; this.name = ''; Synth.stop(); Snd.deck.disconnect(); },
  /** menu, run, mini, boss, final. A wait lets a big sound finish first. */
  mood(m, wait = 0) { if (m === 'run' && !Run.t) this.turn = {}; this.mode = m; this.set(m === 'run' ? T.level.id : m, wait); },
  /** Data saver on: do not spend megabytes on tunes, let the synthesiser play them. */
  thrift() { return !!(navigator.connection && navigator.connection.saveData); },
  set(n, wait = 0) {
    this.want = n; this.wait = wait; if (this.name === n || !this.on) return; const c = Snd.c, t = c.currentTime, old = Snd.deck, cold = !this.turn[n]; this.name = n; const id = ++this.run;
    old.gain.setTargetAtTime(0, t, .16 + wait * .25); setTimeout(() => old.disconnect(), 1500 + wait * 2500); Snd.deck = c.createGain(); Snd.deck.connect(Snd.hushF); if (Synth.name) { const g = Snd.synM; g.gain.setTargetAtTime(0, t, .12); Synth.stop(); }
    this.reel(id, n, cold, t + .12 + wait).catch(() => { if (id === this.run) this.fall(id, n); });
  },
  /** Lay the pieces of one tune after another, then the next tune of the set, for as long as nobody asks for something else. */
  async reel(id, n, cold, at) {
    if (this.thrift()) throw 0; const c = Snd.c, L = SETS[n], alive = () => id === this.run; let k = this.turn[n] || 0, T1 = at, late = setTimeout(() => { if (alive()) this.fall(id, n, true); }, 4500);
    for (let first = true; ; first = false) {
      const song = L[k++ % L.length], m = AUDIO.music[song]; this.turn[n] = k; let i = first && cold ? m.cold : m.hot;
      for (; i < m.d.length; i++) {
        const b = await Tape.piece(song, i); if (!alive()) return; if (late) { clearTimeout(late); late = 0; if (Synth.name) { Snd.synM.gain.setTargetAtTime(0, c.currentTime, .2); setTimeout(() => alive() && Synth.stop(), 900); } }
        this.song = song; if (T1 < c.currentTime + .07) T1 = c.currentTime + .1; const end = i === m.d.length - 1, r = T.level && n === T.level.id ? 1 + min(.05, (this.inten - 1) * .0125) : 1, E = T1 + m.d[i] / r; this.lay(b, T1, E, r, end && !m.flow); T1 = end && !m.flow ? E + m.bar / r : E;
        while (c.currentTime < T1 - 2.2) { await nap(160); if (!alive()) return; }
      }
    }
  },
  /** One piece from T0 to T1. Neighbours swap over in the last instant before the beat, so the join cannot be heard. */
  lay(b, T0, T1, r, ring) {
    const c = Snd.c, s = c.createBufferSource(), g = c.createGain(), pre = AUDIO.pre / r, a = max(T0 - pre, c.currentTime); s.buffer = b; s.playbackRate.value = r; s.connect(g); g.connect(Snd.deck); g.gain.setValueAtTime(0, a); g.gain.setValueAtTime(0, max(a, T0 - .034)); g.gain.linearRampToValueAtTime(1, T0 - .008);
    s.start(a, max(0, a - (T0 - pre)) * r); if (!ring) { g.gain.setValueAtTime(1, T1 - .034); g.gain.linearRampToValueAtTime(0, T1 - .008); s.stop(T1); }
  },
  /** No recording to be had: the synthesiser plays its own version, and every so often we look again. */
  async fall(id, n, soon) { Snd.synM.gain.cancelScheduledValues(0); Snd.synM.gain.setTargetAtTime(.62, Snd.c.currentTime, .05); Synth.set(n === 'mini' || n === 'boss' ? 'boss' : n); if (soon) return; while (id === this.run) { await nap(20000); if (id === this.run && navigator.onLine !== false && !this.thrift()) { const s = SETS[n][(this.turn[n] || 0) % SETS[n].length]; await Tape.ready(s); if (id === this.run && Tape.reels[s] && !Tape.reels[s].bad) { this.reel(id, n, false, Snd.c.currentTime + .1).catch(() => this.fall(id, n)); return; } } } },
  /** 1 is normal; less is quieter and muffled, for a paused game or an open menu. */
  set duck(v) { if (v === this.level) return; this.level = v; if (!Snd.c) return; const t = Snd.c.currentTime, on = v < 1; Snd.hushF.frequency.setTargetAtTime(on ? 500 + 2400 * v * v : min(20000, Snd.c.sampleRate * .45), t, on ? .05 : .09); Snd.hushG.gain.setTargetAtTime(on ? .38 + .55 * v : 1, t, .07); }, get duck() { return this.level; },
  dipTo(k, hold) { if (!Snd.c) return; const g = Snd.dip.gain, t = Snd.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .04); g.setTargetAtTime(1, t + hold, .35); },
  /** Called about once a second: fetch what the run will want next. */
  plan() {
    if (!this.on) return; const f = (s) => { if (!this.asked[s]) { this.asked[s] = 1; Tape.ready(s); } }; if (Game.state === 'menu') { if (Tape.reels.menu && Tape.reels.menu.end && !Tape.reels.menu.bad && ++this.idle > 5) f(SETS[LEVELS[Save.data.level || 0].id][0]); return; } if (!Game.run) return;
    const t = Run.t, L = SETS[T.level.id]; if (t > 25) f(L[0]); if (t > 70) f(L[1]); if (t > 125) f('boss'); if (t > FINAL - 75) f('final'); if (t > FINAL + 25) f('final2');
  }, asked: {}, idle: 0
};
