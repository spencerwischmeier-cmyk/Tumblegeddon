// Does the automatic graphics level do the right thing? Slow devices, battery savers, hiccups, and what it remembers.
import { open } from './lib.mjs';
const { browser, page, errs } = await open({ test: { manual: true, probe: true } }); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 60000 });
console.log(await page.evaluate(() => { const { Quality: Q, Gfx, Game, Save } = __G, log = [], N = ['Low', 'Medium', 'High', 'Ultra']; const st = () => `${N[Q.tier]}@${Gfx.scale.toFixed(2)}`; log.push('first visit picked ' + st() + ' from ' + Q.ms.toFixed(0) + ' ms/frame (software drawing)');
  let tt = 1000; const feed = (fps, sec, beat = 16.7, hiccup = 0) => { for (let i = 0; i < fps * sec; i++) { Q.sample(hiccup && i % (fps * 3) === fps ? hiccup : 1 / fps); while (Q.ears) { tt += beat; Q.hear(tt); } } }, reset = (t = 2) => { Q.auto = true; Q.apply(t); Q.ceil = 3; Gfx.scale = 1; Q.capped = false; Q.check = 0; Q.bad = Q.good = Q.calm = 0; Q.tried = -1; Q.patience = 2; Q.settle(); Q.wait = 0; };
  localStorage.removeItem(Q.KEY); Q.fit = null; reset(2); Game.begin('tubbs', 0); Q.wait = 0;
  for (let k = 0; k < 7; k++) { feed(31, 4); log.push('struggling at 31 fps: ' + st()); } for (let k = 0; k < 5; k++) { feed(60, 17); log.push('fine again at 60 fps: ' + st()); }
  reset(3); feed(47, 14); log.push('a little slow, 47 fps for 14 s: ' + st()); feed(47, 40); log.push('and 40 s more: ' + st());
  reset(3); feed(60, 60, 16.7, .5); log.push('60 fps with a half-second hiccup every 3 s stays ' + st());
  reset(2); feed(30, 60, 33.4); log.push('battery saver, 30 fps for a minute: ' + st() + ' capped=' + Q.capped); feed(60, 4); log.push('saver off: ' + st() + ' capped=' + Q.capped);
  reset(2); feed(30, 6, 33.4); feed(21, 14, 33.4); log.push('battery saver and still too slow, 21 fps: ' + st());
  reset(3); feed(60, 12); log.push('remembered after running well: ' + localStorage.getItem(Q.KEY)); Save.data.set.quality = 'auto'; Q.apply(0); Gfx.scale = .7; Q.choose(); log.push('next start: ' + st());
  localStorage.setItem(Q.KEY, '[0,0.7]'); Q.choose(); log.push('next start after a bad day on Low: ' + st()); feed(60, 100); log.push('100 s later at 60 fps: ' + st()); localStorage.setItem(Q.KEY, 'junk'); Q.choose(); log.push('with a broken note: ' + st()); localStorage.removeItem(Q.KEY);
  Gfx.scale = .7; Save.data.set.quality = '3'; Q.choose(); feed(20, 10); log.push('fixed Ultra stays ' + st());
  for (const hz of [60, 90, 120, 144]) { Q.hz = 0; Q.rl = 0; Q.dl = 0; let n = 0, t = 1000; for (let i = 0; i < hz * 3; i++) { t += 1000 / hz; const s = Q.skip(t); if (i >= hz * 2 && !s) n++; } log.push(hz + 'Hz screen draws ' + n + '/s'); } return log.join('\n'); }));
console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 1500) || 'no errors'); await browser.close();
