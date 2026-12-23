import { open, shot } from './lib.mjs';
for (const [w, h, tag] of [[390, 844, 'p'], [844, 390, 'l']]) {
  const { browser, ctx, page, errs } = await open({ w, h });
  await page.waitForFunction(() => window.__G && __G.Game.state === 'play');
  const ride = k => page.evaluate(k => {
    const { Game, P, T, Cam, Input, Gfx } = __G, rb = T.ribbons[k], [x, z] = rb.pts[1];
    P.spawn(x, z, 0); Cam.yaw = Math.atan2(rb.pts[5][0] - x, rb.pts[5][1] - z); Cam.snap(); Input.keys.add('KeyW'); for (let i = 0; i < 20; i++) Game.update(1 / 60); Input.keys.add('ShiftLeft');
    window.ride = n => { for (let i = 0; i < n; i++) { let b = 1e9, s = 0; rb.pts.forEach((p, j) => { const d = Math.hypot(p[0] - P.x, p[1] - P.z); if (d < b) { b = d; s = j; } }); const q = rb.pts[Math.min(rb.pts.length - 1, s + 5)]; if (s < rb.pts.length - 3) { let a = Math.atan2(q[0] - P.x, q[1] - P.z) - Cam.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); Cam.yaw += a * .15; } Game.update(1 / 60); } Gfx.render(); return [P.speed().toFixed(1), P.ground, P.slide]; };
  }, k);
  await ride(2); console.log(await page.evaluate(() => ride(75))); await shot(page, `s1_slide_${tag}`);
  console.log(await page.evaluate(() => { let r; for (let i = 0; i < 40; i++) { r = ride(5); if (!__G.P.ground) { r = ride(14); break; } } return r; })); await shot(page, `s1_air_${tag}`);
  console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 2000)); await browser.close();
}
