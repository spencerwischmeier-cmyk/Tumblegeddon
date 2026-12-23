import { open, shot } from './lib.mjs';
const { browser, page, errs } = await open();
const t0 = Date.now(); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 25000 }).catch(e => console.log('boot failed', e.message.slice(0, 200)));
console.log('boot ms', Date.now() - t0);
await page.evaluate(() => { const { Game, Gfx } = __G; for (let i = 0; i < 40; i++) Game.update(1 / 60); Gfx.render(); }).catch(e => console.log(e.message.slice(0, 600))); await shot(page, 'menu_p');
console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 5000)); await browser.close();
