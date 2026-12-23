// The four heroes up close, front and three-quarter, on the menu's hill: node test/heroes.mjs <tag> <tier>
import { open } from './lib.mjs';
const [, , tag = 'now', tier = '3'] = process.argv; const { browser, page, errs } = await open({ w: 1280, h: 720, dpr: 1.25, touch: false, test: { manual: true, keep: true, seed: 4242 } });
await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 40000 });
await page.evaluate(t => { __G.Save.data.set.quality = t; __G.Quality.choose(); for (const c of document.getElementById('app').children) if (c.id !== 'gl') c.style.opacity = 0; }, tier);
for (const h of ['tubbs', 'purl', 'nick', 'toeford']) { const ok = await page.evaluate(h => { const { Game, Gfx, Hero, HeroGeo } = __G; if (!HeroGeo[h]) return Object.keys(HeroGeo).join(); Game.showHero(h); Game.menuYaw = 1.2; for (let i = 0; i < 40; i++) Game.update(1 / 60); const c = Gfx.cam; c.clearViewOffset(); Gfx.render(); return ''; }, h); if (ok) { console.log(ok); continue; } await page.screenshot({ path: `shots/hero_${tag}_${h}.jpg`, type: 'jpeg', quality: 90 }); }
console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 1500)); await browser.close();
