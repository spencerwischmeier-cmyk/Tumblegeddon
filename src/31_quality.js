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
  tier: 2, foes: 300, fx: 1, view: 1, blobs: true, acc: 0, n: 0, wait: 0, bad: 0, good: 0, fps: 60, ceil: 3, calm: 0, capped: false, check: 0, cpu: 2,
  choose() { const q = Save.data.set.quality; this.auto = q === 'auto'; this.apply(this.auto ? this.guess() : +q); },
  guess() { const m = navigator.deviceMemory || 4, c = navigator.hardwareConcurrency || 4; return m <= 2 || c <= 2 ? 1 : 2; },
  apply(t) { this.tier = clamp(t, 0, 3); const q = TIERS[this.tier]; this.foes = q.foes; this.fx = q.fx; this.view = q.view; this.maxDpr = q.maxDpr; this.maxPx = q.px; this.ss = q.ss || 1; this.tuft = q.tuft; U.uDetail.value = q.detail; this.farSh = q.far; U.uFarP.value.z = this.tier > 0 ? 1 : 0; if (Gfx.r) { Gfx.post = !!q.post; Gfx.msaa = q.msaa; Gfx.setShadow(q.sh, q.shR, q.soft); Gfx.shEvery = this.tier > 2 ? 1 : 2; Gfx.resize(); Game.dirty = true; } },
  /** Draw a few frames as fast as the graphics chip can finish them, and pick a starting tier from that. */
  probe() {
    if (!this.auto || (TEST && !TEST.probe)) return; const gl = Gfx.r.getContext(), px = new Uint8Array(4), time = t => { this.apply(t); const one = () => { Gfx.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; one(); const a = performance.now(); one(); one(); one(); return (performance.now() - a) / 3; };
    const hi = time(2); this.ms = hi; if (hi < 4.5) this.apply(3); else if (hi > 9) { const mid = time(1); this.apply(mid < 10.5 ? 1 : 0); }
  },
  /** On fast screens, 60 smooth frames beat 120 hot ones. */
  skip(now) { const d = now - (this.rl || 0); if (d < 60) this.hz = lerp(this.hz || 16, d, .05); this.rl = now; if (!Save.data.set.cap || this.hz > 10.5) return false; if (now - (this.dl || 0) < 13.5) return true; this.dl = now; return false; },
  settle() { this.acc = this.n = 0; this.wait = 1.5; },
  sample(dt) {
    if (this.wait > 0) { this.wait -= dt; return; } this.acc += dt; this.n++; if (this.acc < 1) return; const f = this.fps = this.n / this.acc; this.acc = this.n = 0; UI.set('fp', Save.data.set.fps ? round(f) + ' fps' : '', v => { UI.e.fps.textContent = v; }); if (!this.auto) return;
    // Around 30 can mean the phone is struggling, or that it is holding every page to 30 (battery saver, or no tap yet). Time a real frame to find out.
    if (this.capped && f > 35) { this.capped = false; this.settle(); return; }
    if (!this.capped && f > 25 && f < 33 && performance.now() > this.check) { this.check = performance.now() + 40e3; if (this.cost() + this.cpu < 13.5) { this.capped = true; this.bad = 0; this.settle(); return; } }
    if (this.capped) { if (f < 26) { if (++this.bad >= 2) { this.bad = 0; this.lower(); } } else this.bad = 0; return; }
    if (f < 50) { this.good = 0; if (++this.bad >= 2 || f < 38) { this.bad = 0; this.lower(); } } else { this.bad = 0; if (f > 57 && ++this.good > 14) { this.good = 0; this.raise(); } }
  },
  /** What one picture costs this phone in milliseconds, whatever the screen's own rhythm is. */
  cost() { const gl = Gfx.r.getContext(), px = new Uint8Array(4), one = () => { Gfx.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; one(); const a = performance.now(); one(); one(); return (performance.now() - a) / 2; },
  lower() { if (Gfx.scale > .72) { Gfx.scale = max(.7, Gfx.scale - .15); Gfx.resize(); } else if (this.tier > 0) { this.ceil = min(this.ceil, this.tier - 1); Gfx.scale = .9; this.apply(this.tier - 1); } else if (Gfx.scale > .55) { Gfx.scale -= .08; Gfx.resize(); } this.settle(); },
  raise() { if (Gfx.scale < 1) { Gfx.scale = min(1, Gfx.scale + .1); Gfx.resize(); } else if (this.tier < min(this.ceil, 3)) this.apply(this.tier + 1); else if (this.ceil < 3 && ++this.calm > 5) { this.calm = 0; this.ceil++; } this.settle(); }
});
