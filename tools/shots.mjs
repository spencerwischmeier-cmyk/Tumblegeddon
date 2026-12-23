// Pictures for the install screen, taken from real play by the test bot.
//   node tools/shots.mjs try    small candidate frames for each picture, to choose from (shots/try-*.jpg)
//   node tools/shots.mjs        the chosen ones, full size (art/*.png)
import { open } from '../test/lib.mjs'; import fs from 'fs';
//            name      w     h   dpr world minute hero       card frame
const LIST = [['wide-1', 1280, 720, 1, 0, 5.2, 'tubbs', 0, 0], ['wide-2', 1280, 720, 1, 1, 5.0, 'purl', 0, 0], ['tall-1', 360, 640, 2, 0, 3.3, 'nick', 0, 0], ['tall-2', 360, 640, 2, 2, 3.2, 'toeford', 1, 0]], PICK = fs.existsSync('tools/shots.json') ? JSON.parse(fs.readFileSync('tools/shots.json', 'utf8')) : {};
const trying = process.argv[2] === 'try', only = process.argv.slice(3);
for (const [f, w, h, dpr, level, min, hero, card] of LIST) {
  if (only.length && !only.includes(f)) continue; const { browser, page, errs } = await open({ w, h, dpr: trying ? dpr / 2 : dpr, test: { manual: true, keep: true, seed: 77 }, init: () => { let s = 12345; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; } }); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 60000 }); await page.evaluate(fs.readFileSync('test/bot.js', 'utf8'));
  await page.evaluate(async ({ level, min, hero }) => {
    const { Game, Run, P, S, UI, Save, Quality, WID, IID, Icons } = __G; if (Icons.finish) Icons.finish(); Quality.apply(3); Save.data.weapons = [...WID]; Save.data.items = [...IID]; Save.data.tips = { a: 1 }; Save.data.runs = 9; Game.begin(hero, level); Bot.skill = 1; Bot.gateAt = 1e9;
    window.__step = dt => { if (Game.state === 'play') { Bot.think(dt); P.hp = Math.max(P.hp, S.maxHp * .8); if (Run.t > min * 60 - 3) P.inv = 1; Game.update(dt); } else if (Game.state === 'level') Game.pick(Bot.choose(UI.offer)); else if (Game.state === 'prize') Game.resume(); else Game.dealt(null); }; while (Run.t < min * 60) __step(1 / 30);
  }, { level, min, hero }); await page.waitForTimeout(1200);
  const n = trying ? 12 : (PICK[f] || 0) + 1;
  for (let k = 0; k < n; k++) {
    await page.evaluate(({ card, gap }) => { const { Game, Run, Gfx, Cam, Fx } = __G; for (let i = 0; i < gap; i++) __step(1 / 60); let q = 0; while (Game.state !== 'play' && q++ < 400) __step(1 / 60); if (card) { Run.gainXp(Run.need - Run.xp + .1); for (let i = 0; i < 5 && Game.state === 'play'; i++) Game.update(1 / 60); } for (const id of ['hurt', 'low', 'prompts', 'fps', 'hint', 'banner', 'toast']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; } Gfx.render(); Gfx.render(); }, { card, gap: 110 });
    if (trying || k === n - 1) { await page.waitForTimeout(card ? 1500 : 350); await page.screenshot(trying ? { path: `shots/try-${f}-${k}.jpg`, type: 'jpeg', quality: 80 } : { path: `art/${f}.png` }); } if (card) await page.evaluate(() => { let q = 0; while (__G.Game.state !== 'play' && q++ < 400) __step(1 / 60); });
  }
  console.log(f, errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 300) || 'ok'); await browser.close();
}
