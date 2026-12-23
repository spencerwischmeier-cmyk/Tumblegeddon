// Each weapon on its own, start to finish: node test/arms.mjs <weapons or all> <survival runs> <god runs>
import { open } from './lib.mjs'; import fs from 'fs';
const [, , who = 'all', n = '6', g = '2', opt = '{}'] = process.argv, O = JSON.parse(opt); const { browser, page, errs } = await open(); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 60000 }); await page.evaluate(fs.readFileSync('test/bot.js', 'utf8'));
const L = who === 'all' ? await page.evaluate(() => __G.WID) : who.split(',');
for (const id of L) {
  const run = async o => page.evaluate(o => { const r = Bot.run(o); return { died: r.died, lv: r.lv, kills: r.kills, k: r.log.filter(x => x && x.m).map(x => x.kills), d: r.log.filter(x => x && x.m).map(x => x.dps), bad: r.log.find(x => typeof x === 'string'), src: r.src }; }, { hero: 'tubbs', arm: id, skill: 1, ...O, ...o }), A = [], B = [];
  for (let i = 0; i < +n; i++) A.push(await run({})); for (let i = 0; i < +g; i++) B.push(await run({ god: true, max: 600 })); const av = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  console.log(`${id.padEnd(8)} lives ${av(A.map(r => r.died)).toFixed(1)}m (${A.map(r => r.died.toFixed(0)).join(' ')}) | unkillable: kills by minute ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => Math.round(av(B.map(r => r.k[i] || 0)))).join(' ')} | dps ${[1, 3, 5, 7, 9].map(i => Math.round(av(B.map(r => r.d[i] || 0)))).join(' ')} ${[...A, ...B].map(r => r.bad).filter(Boolean).join()}`);
}
const e = errs.filter(e => !/ReadPixels/.test(e)); if (e.length) console.log(e.slice(0, 3).join('\n').slice(0, 1500)); await browser.close();
