// The title screen from every side: node test/tonemenu.mjs <tag> [turns] [world] [file] [extra js]
import { open } from './lib.mjs'; import fs from 'fs';
const [, , tag = 'now', turns = '10', world = '0', file = 'build/game.html', js = ''] = process.argv; fs.mkdirSync('shots/tone', { recursive: true });
const { browser, page, errs } = await open({ w: 300, h: 650, dpr: 1, file, test: { manual: true, keep: true, seed: 4242 } }); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 60000 });
await page.evaluate(([w, js]) => { const { Quality, Save, Game, UI } = __G; Save.data.set.quality = '3'; Quality.choose(); if (+w) { Save.data.beat = [true, true, true]; Save.data.level = +w; Game.scene(+w); UI.menu(); } if (js) (0, eval)(js); }, [world, js]);
for (let k = 0; k < +turns; k++) { const u = await page.evaluate(([k, n]) => { const { Game, Gfx } = __G; Game.menuYaw = k / n * Math.PI * 2; for (let i = 0; i < 40; i++) Game.update(1 / 60); Gfx.render(); return document.getElementById('gl').toDataURL('image/jpeg', .93); }, [k, +turns]); fs.writeFileSync(`shots/tone/${tag}_m${world}_${k}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 800) || 'no errors'); await browser.close();
