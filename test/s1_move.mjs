import { open, shot } from './lib.mjs';
const { browser, ctx, page, errs } = await open();
await page.waitForFunction(() => window.__G && __G.Game.state === 'play');
const r = await page.evaluate(() => {
  const { Game, P, T, Cam, Input, Hero } = __G, out = {};
  const run = (sec, f) => { for (let i = 0; i < sec * 60; i++) { f && f(i / 60); Game.update(1 / 60); } };
  const key = (k, on) => on ? Input.keys.add(k) : Input.keys.delete(k);
  // run forward on flat ground
  key('KeyW', 1); run(.5); out.runSpeed = +P.speed().toFixed(2); out.reach90 = null;
  key('KeyW', 0); run(.4); out.stopSpeed = +P.speed().toFixed(2);
  // jump height
  const y0 = P.y; let top = 0; Input.jumpBuf = .16; key('Space', 1); run(1.2, () => { top = Math.max(top, P.y - y0); }); key('Space', 0); out.jumpHeight = +top.toFixed(2);
  Input.jumpBuf = .16; top = 0; run(1.2, () => { top = Math.max(top, P.y - y0); }); out.shortHop = +top.toFixed(2);
  // slide down each ribbon
  out.ribbons = T.ribbons.map((rb, k) => {
    const [x, z] = rb.pts[1], [x2, z2] = rb.pts[4]; P.spawn(x, z, Math.atan2(x2 - x, z2 - z)); Cam.yaw = P.yaw; Cam.snap();
    key('KeyW', 1); run(.25); key('ShiftLeft', 1); P.top = 0; let air = 0, maxAir = 0, off = 0, t = 0, seg = 1, took = null;
    run(9, s => {
      // steer along the ribbon like a player would
      let b = 1e9; for (let i = 0; i < rb.pts.length; i++) { const d = Math.hypot(rb.pts[i][0] - P.x, rb.pts[i][1] - P.z); if (d < b) { b = d; seg = i; } }
      const q = rb.pts[Math.min(rb.pts.length - 1, seg + 5)]; if (seg < rb.pts.length - 3) Cam.yaw = Math.atan2(q[0] - P.x, q[1] - P.z); else if (took === null) took = s;
      air = P.ground ? 0 : air + 1 / 60; maxAir = Math.max(maxAir, air); if (P.slide) t++;
    });
    key('KeyW', 0); key('ShiftLeft', 0); run(.3);
    return { len: rb.pts.length * 2, drop: +(rb.pr[0] - Math.min(...rb.pr)).toFixed(1), top: +P.top.toFixed(1), maxAir: +maxAir.toFixed(2), endAt: took && +took.toFixed(1) };
  });
  // jump keeps momentum
  const rb = T.ribbons[0]; P.spawn(rb.pts[1][0], rb.pts[1][1], 0); Cam.yaw = Math.atan2(rb.pts[6][0] - P.x, rb.pts[6][1] - P.z); key('KeyW', 1); run(.3); key('ShiftLeft', 1); run(1.6);
  const v0 = P.speed(); Input.jumpBuf = .16; run(.05); const v1 = P.speed(); run(.45); out.jumpMomentum = [v0, v1, P.speed(), P.ground].map(v => typeof v === 'number' ? +v.toFixed(2) : v);
  key('KeyW', 0); key('ShiftLeft', 0);
  // flat slide decay
  P.spawn(0, 0, 0); Cam.yaw = 0; P.vz = 20; key('ShiftLeft', 1); const dec = []; run(3, s => { if (Math.abs((s * 2) % 1) < .01) dec.push(+P.speed().toFixed(1)); }); key('ShiftLeft', 0); out.flatSlide = dec;
  // random walk stress: never fall through, never NaN
  let bad = 0, under = 0, stuck = 0, lx = 0, lz = 0; for (let k = 0; k < 40; k++) { Cam.yaw = Math.random() * 7; ['KeyW', 'KeyA', 'KeyD', 'ShiftLeft', 'Space'].forEach(c => key(c, c === 'KeyW' || Math.random() < .4)); if (Math.random() < .5) Input.jumpBuf = .16;
    lx = P.x; lz = P.z; run(1.5, () => { if (!isFinite(P.x + P.y + P.z + P.vx)) bad++; if (P.y < T.height(P.x, P.z) - .7) under++; }); if (Math.hypot(P.x - lx, P.z - lz) < 1) stuck++; }
  ['KeyW', 'KeyA', 'KeyD', 'ShiftLeft', 'Space'].forEach(c => key(c, 0)); out.stress = { bad, under, stuck, at: [P.x | 0, P.y | 0, P.z | 0] };
  return out;
});
console.log(JSON.stringify(r, null, 1));
// ramps: run up a plank onto a block
console.log(await page.evaluate(() => { const { Game, P, T, Cam, Input, World } = __G, o = []; for (const [x, z, yaw] of World.pads) { const s = Math.sin(yaw), c = Math.cos(yaw), y0 = T.height(x, z); P.spawn(x - s * 13, z - c * 13, yaw); Cam.yaw = yaw; Cam.snap(); Input.keys.add('KeyW'); let m = 0; for (let i = 0; i < 90; i++) { Game.update(1 / 60); m = Math.max(m, P.y - y0); } Input.keys.delete('KeyW'); o.push(+m.toFixed(2)); } return 'ramp top heights ' + o.join(' '); }));
console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 3000)); await browser.close();
