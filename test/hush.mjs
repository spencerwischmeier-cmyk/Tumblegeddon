// After a run ends, the fight has to go quiet: no crowd, no sliding, no wind, on the results screen and in the menu.
import { web } from './web.mjs'; const log = (a, b) => console.log(a.padEnd(34), typeof b === 'string' ? b : JSON.stringify(b));
const { page, errs, close } = await web({ port: 8151 }); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 60000 });
await page.evaluate(() => { const { Snd, Save } = __G; Save.data.set.music = 0; Save.data.tips = { a: 1 }; Snd.wake(); }); await page.waitForFunction(() => __G.Tape.clips, null, { timeout: 30000 });
await page.evaluate(() => { const { Snd } = __G, an = Snd.c.createAnalyser(); an.fftSize = 8192; Snd.out.connect(an); window.level = async () => { const b = new Float32Array(8192); let m = 0; for (let k = 0; k < 8; k++) { await new Promise(r => setTimeout(r, 60)); an.getFloatTimeDomainData(b); let s = 0; for (const v of b) s += v * v; m = Math.max(m, Math.sqrt(s / b.length)); } return +(20 * Math.log10(m + 1e-7)).toFixed(0); };
  window.loops = () => Object.fromEntries(Object.entries(Snd.loops).map(([k, l]) => [k, +l.v.toFixed(2)]));
  window.crowd = () => { const { Game, Director, Run, P, E, S } = __G; Game.begin('tubbs', 0); Run.t = 400; for (let i = 0; i < 190; i++) { const s = Director.spot(8, 22); Director.put(Director.type(), s.x, s.z); } for (let i = 0; i < 60; i++) { P.hp = S.maxHp; Game.update(1 / 60); } return E.alive; }; });
for (const how of ['beaten', 'gave up']) {
  const n = await page.evaluate(() => crowd()); await page.waitForTimeout(900); log(how + ': fighting ' + n, [await page.evaluate(() => loops()), await page.evaluate(() => level()) + ' dB']);
  await page.evaluate(q => { const { Game } = __G; Game.die(q); for (let i = 0; i < 400 && Game.state !== 'over'; i++) Game.update(1 / 60); }, how === 'gave up'); await page.waitForTimeout(6500); // jingle over
  const a = await page.evaluate(() => [__G.Game.state, loops()]), l = await page.evaluate(() => level()); log('  results screen', [...a, l + ' dB', l < -60 && !Object.values(a[1]).some(v => v > 0) ? 'quiet' : 'STILL PLAYING']);
  await page.evaluate(() => { __G.Game.toMenu(); for (let i = 0; i < 30; i++) __G.Game.update(1 / 60); }); await page.waitForTimeout(1200); const m = await page.evaluate(() => level()); log('  menu', [m + ' dB', m < -60 ? 'quiet' : 'STILL PLAYING']);
}
log('errors', errs.length ? errs.slice(0, 3) : 'none'); await close();
