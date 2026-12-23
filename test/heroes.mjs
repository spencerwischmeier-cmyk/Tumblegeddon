// The socks up close, from several sides, on the menu's hill: node test/heroes.mjs <tag> <tier> <a,b,c> <angles in degrees>
import { open } from './lib.mjs';
const [, , tag = 'now', tier = '3', who = 'tubbs,purl,nick,toeford,cash,fishnet,malone,tabi,jazz,bootie', angles = '35'] = process.argv; const { browser, page, errs } = await open({ w: 640, h: 720, dpr: 1.25, touch: false, test: { manual: true, keep: true, seed: 4242 } });
await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 40000 });
await page.evaluate(t => { __G.Save.data.set.quality = t; __G.Quality.choose(); for (const c of document.getElementById('app').children) if (c.id !== 'gl') c.style.opacity = 0; }, tier);
for (const h of who.split(',')) for (const a of angles.split(',')) {
  const ok = await page.evaluate(([h, a]) => { const { Game, Gfx, Hero, HeroGeo, P } = __G; if (!HeroGeo[h]) return Object.keys(HeroGeo).join(); if (Hero.id !== h) { Game.showHero(h); for (let i = 0; i < 40; i++) Game.update(1 / 60); } const c = Gfx.cam, k = P.size || 1, r = a * Math.PI / 180, d = 4.4 * Math.max(.8, k); c.clearViewOffset(); c.position.set(P.x + Math.sin(r) * d, P.y + 1.75 * k, P.z + Math.cos(r) * d); c.lookAt(P.x, P.y + 1.18 * k, P.z); c.updateMatrixWorld(); Gfx.render(); return ''; }, [h, +a]);
  if (ok) { console.log(ok); break; } await page.screenshot({ path: `shots/hero_${tag}_${h}_${a}.jpg`, type: 'jpeg', quality: 90 });
}
console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 1500)); await browser.close();
