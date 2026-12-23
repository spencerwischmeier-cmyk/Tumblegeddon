import { open, shot } from './lib.mjs';
const { browser, page, errs } = await open({ w: 900, h: 900, touch: false });
await page.waitForFunction(() => window.__G && __G.Game.state !== 'boot');
for (const lv of (process.argv[2] || '0,1,2').split(',')) for (const seed of (process.argv[3] || '12345').split(',')) {
  await page.evaluate(([lv, seed]) => { const { T, Gfx, U, P } = __G; T.build(+lv, +seed); P.spawn(0, 0, 0); U.uFog.value.x = .0002; const c = Gfx.cam; c.near = 10; c.far = 1200; c.fov = 40; c.aspect = 1; c.updateProjectionMatrix(); c.position.set(0, 560, .1); c.lookAt(0, 0, 0); c.updateMatrixWorld(); Gfx.render(); }, [lv, seed]);
  await shot(page, `top_${lv}_${seed}`);
}
console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 3000)); await browser.close();
