import { open, shot } from './lib.mjs';
for (const [w, h] of [[390, 844], [844, 390]]) {
  const { browser, ctx, page, errs } = await open({ w, h });
  await page.waitForFunction(() => window.__G && __G.Game.state === 'play');
  const cdp = await ctx.newCDPSession(page), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const step = n => page.evaluate(n => { for (let i = 0; i < n; i++) __G.Game.update(1 / 60); const { P, Cam, Input } = __G; return { spd: +P.speed().toFixed(1), yaw: +Cam.yaw.toFixed(2), slide: P.slide, y: +P.y.toFixed(2), g: P.ground, joy: [+Input.mx.toFixed(2), +Input.my.toFixed(2)] }; }, n);
  const J = { x: w * .22, y: h * .7, id: 0 }, C = { x: w * .72, y: h * .35, id: 1 };
  const box = async id => { const b = await (await page.$(id)).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  await T('touchStart', [J]); await T('touchMove', [{ ...J, y: J.y - 60 }]); console.log(w, 'joystick up', await step(30));
  const a = { ...J, y: J.y - 60 }; await T('touchStart', [a, C]); await T('touchMove', [a, { ...C, x: C.x + 60 }]); console.log(w, 'camera drag right while moving', await step(5));
  await T('touchMove', [a]); const jb = { ...await box('#btnJump'), id: 2 }; await T('touchStart', [a, jb]); console.log(w, 'jump while moving', await step(8)); await T('touchMove', [a]); await step(70);
  const sb = { ...await box('#btnSlide'), id: 3 }; await T('touchStart', [a, sb]); console.log(w, 'slide while moving', await step(12)); const y0 = (await step(0)).yaw;
  await T('touchMove', [a, { ...sb, x: sb.x + 50 }]); await T('touchMove', [a, { ...sb, x: sb.x + 100 }]); const s = await step(3); console.log(w, 'steer camera with the slide thumb: yaw', y0, '->', s.yaw, 'still sliding', s.slide);
  await T('touchMove', [a]); await T('touchEnd', []); console.log(w, 'released', await step(40));
  console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 2000)); await browser.close();
}
