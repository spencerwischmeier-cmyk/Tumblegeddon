/* ---------------------------------------------------------------
   QUALITY: four tiers, picked automatically and lowered when frames are late
   --------------------------------------------------------------- */
const TIERS = [
  { name: 'Low', maxDpr: 1, foes: 210, fx: .4, view: .62, detail: 0, sh: 0, shR: 30, soft: 0, post: 0, msaa: 0, tuft: 0, far: 1024, px: 1.1 },
  { name: 'Medium', maxDpr: 1.35, foes: 250, fx: .65, view: .8, detail: 1, sh: 1024, shR: 30, soft: 0, post: 1, msaa: 0, tuft: .45, far: 2048, px: 2.2 },
  { name: 'High', maxDpr: 1.75, foes: 300, fx: .9, view: 1, detail: 2, sh: 1536, shR: 36, soft: 1, post: 1, msaa: 4, tuft: .75, far: 2048, px: 4.2 },
  { name: 'Ultra', maxDpr: 2.25, foes: 340, fx: 1, view: 1.12, detail: 2, sh: 2048, shR: 42, soft: 1, post: 1, msaa: 4, tuft: 1, far: PC ? 4096 : 2048, px: 6.6, ss: 1.4 }
];
Object.assign(Quality, {
  tier: 2, foes: 300, fx: 1, view: 1, blobs: true, acc: 0, n: 0, late: 0, wait: 0, bad: 0, good: 0, fps: 60, ceil: 3, calm: 0, capped: false, check: 0, cpu: 2, ears: 0, gap: 0, tried: -1, patience: 2, KEY: 'tumblegeddon.fit',
  /** Automatic starts from what this device ran well last time, so one slow moment never sticks. */
  choose() {
    const q = Save.data.set.quality; this.auto = q === 'auto'; this.ceil = 3; this.capped = false; this.calm = this.good = this.bad = 0; if (!this.auto) { Gfx.scale = 1; this.apply(+q); return; }
    this.fit = null; try { const f = JSON.parse(localStorage.getItem(this.KEY)); if (Array.isArray(f) && f.length === 2) this.fit = f; } catch (_) { /* storage blocked or empty */ }
    Gfx.scale = this.fit ? clamp(+this.fit[1] || 1, .85, 1) : 1; this.apply(this.fit ? clamp(this.fit[0] | 0, 1, 3) : this.guess());
  },
  guess() { const m = navigator.deviceMemory || 4, c = navigator.hardwareConcurrency || 4; return !APPLE && (m <= 2 || c <= 2) ? 1 : 2; },
  apply(t) { this.tier = clamp(t, 0, 3); const q = TIERS[this.tier]; this.foes = q.foes; this.fx = q.fx; this.view = q.view; this.maxDpr = q.maxDpr; this.maxPx = q.px; this.ss = q.ss || 1; this.tuft = q.tuft; U.uDetail.value = q.detail; this.farSh = q.far; U.uFarP.value.z = this.tier > 0 ? 1 : 0; if (Gfx.r) { Gfx.post = !!q.post; Gfx.msaa = q.msaa; Gfx.setShadow(q.sh, q.shR, q.soft); Gfx.shEvery = this.tier > 2 ? 1 : 2; Gfx.resize(); Game.dirty = true; } },
  /** What a picture costs this device in milliseconds. A chip that has just woken up is slow, so only the quickest pair of frames counts. */
  cost(tries = 7, most = 450) { const gl = Gfx.r.getContext(), px = new Uint8Array(4), one = () => { Gfx.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; let ms = 1e9; one(); const t0 = performance.now(); for (let i = 0; i < tries && performance.now() - t0 < most; i++) { const a = performance.now(); one(); one(); ms = min(ms, (performance.now() - a) / 2); } return ms; },
  /** First visit only: is there power to spare, or is this a really slow device? Everything in between is settled while playing. */
  probe() { if (!this.auto || this.fit || (TEST && !TEST.probe)) return; this.apply(2); const ms = this.ms = this.cost(); if (ms < 4.5) this.apply(3); else if (ms > 26) this.apply(1); },
  /** On fast screens, 60 smooth frames beat 120 hot ones. */
  skip(now) { const d = now - (this.rl || 0); if (d < 60) this.hz = lerp(this.hz || 16, d, .05); this.rl = now; if (!Save.data.set.cap || this.hz > 10.5) return false; if (now - (this.dl || 0) < 13.5) return true; this.dl = now; return false; },
  settle() { this.acc = this.n = this.late = 0; this.wait = 1.5; },
  sample(dt) {
    if (this.wait > 0) { this.wait -= dt; return; } this.acc += dt; this.n++; if (dt > .0198) this.late++; if (this.acc < 1) return; const f = this.fps = this.n / this.acc, slow = f < 50 && this.late > this.n * .25, even = this.late > this.n * .8; this.acc = this.n = this.late = 0; UI.set('fp', Save.data.set.fps ? round(f) + ' fps' : '', v => { UI.e.fps.textContent = v; }); if (!this.auto) return;      // one long hiccup is not a slow second
    if (this.capped) { if (f > 35) { this.capped = false; this.settle(); } else if (f < 26) { if (++this.bad >= 3) { this.bad = 0; this.lower(); } } else this.bad = 0; return; }
    // Around 30 can mean the device is struggling, or that it holds every page to 30 (battery saver, or no tap yet). Stop drawing for five beats and listen to the screen's own rhythm.
    if (even && f > 24 && f < 34 && performance.now() > this.check) { this.check = performance.now() + 25e3; this.ears = 5; return; }
    if (slow) this.tired(); else if (f > 57) { this.bad = 0; if (++this.good === 9) this.keep(); if (this.good > 14) { this.good = 0; this.raise(); } } else this.bad = this.good = 0;
  },
  tired() { this.good = 0; if (++this.bad >= 2) { this.bad = 0; this.lower(); } },
  /** Runs in place of a frame while listening. */
  hear(now) { this.gap = this.ears === 5 ? 1e9 : min(this.gap, now - this.hl); this.hl = now; if (--this.ears) return; if (this.gap > 26) { this.capped = true; this.bad = 0; this.settle(); } else this.tired(); },
  /** Remember what ran well here. */
  keep() { const f = [this.tier, +Gfx.scale.toFixed(2)]; if (this.fit && this.fit[0] === f[0] && this.fit[1] === f[1]) return; this.fit = f; try { localStorage.setItem(this.KEY, JSON.stringify(f)); } catch (_) { /* storage blocked */ } },
  /** Sharpness goes first, then effects. The plainest look is only for devices that still cannot keep up. */
  lower() { if (Gfx.scale > .72) { Gfx.scale = max(.7, Gfx.scale - .15); Gfx.resize(); } else if (this.tier > 1 || (this.tier > 0 && this.fps < 42)) { if (this.tried === this.tier) { this.patience = min(9, this.patience * 2); this.tried = -1; } this.ceil = min(this.ceil, this.tier - 1); Gfx.scale = .9; this.apply(this.tier - 1); } else if (Gfx.scale > .55) { Gfx.scale -= .08; Gfx.resize(); } this.settle(); },
  raise() { if (Gfx.scale < 1) { Gfx.scale = min(1, Gfx.scale + .1); Gfx.resize(); } else if (this.tier < min(this.ceil, 3)) this.apply(this.tier + 1); else if (this.ceil < 3 && ++this.calm > this.patience) { this.calm = 0; this.tried = ++this.ceil; } this.settle(); }      // each failed try waits longer before the next
});
