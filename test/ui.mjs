// node test/ui.mjs <tag> <sizes e.g. pc,ph,pw> [screens] : HUD and menus at real screen sizes
import { open } from './lib.mjs'; import fs from 'fs';
const SZ = { pc: [1920, 1080, 1, 0], qhd: [2560, 1440, 1, 0], uw: [3440, 1440, 1, 0], lap: [1366, 768, 1, 0], p: [390, 844, 2, 1], ps: [360, 640, 2, 1], pl: [430, 932, 2, 1], l: [844, 390, 2, 1], ls: [667, 375, 2, 1], tp: [820, 1180, 1.5, 1], tl: [1180, 820, 1.5, 1] };
const [, , tag = 'now', sizes = 'pc,p,l', only = ''] = process.argv, want = only ? only.split(',') : null;
for (const z of sizes.split(',')) {
  const [w, h, dpr, touch] = SZ[z]; const { browser, page, errs } = await open({ w, h, dpr, touch: !!touch, test: { manual: true, keep: true, seed: 77 } }); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 40000 }); await page.evaluate(fs.readFileSync('test/bot.js', 'utf8'));
  await page.evaluate(q => { __G.Save.data.set.quality = q; __G.Quality.choose(); __G.Save.data.tokens = 180; __G.Save.data.runs = 9; window.tick = (n, dt = 1 / 60) => { const { Game, P, S } = __G; for (let i = 0; i < n; i++) { if (!['play', 'dead', 'menu'].includes(Game.state)) break; if (Game.state === 'play') P.hp = Math.max(P.hp, S.maxHp * .62); Game.update(dt); } }; }, '1');
  const go = async (name, f) => { if (want && !want.includes(name)) { if (f.always) await page.evaluate(f.f); return; } const r = await page.evaluate(f.f || f).catch(e => 'ERR ' + e.message.slice(0, 400)); if (r) console.log(z, name, r); await page.evaluate(() => __G.Gfx.render()); await page.waitForTimeout(450); await page.screenshot({ path: `shots/ui_${tag}_${z}_${name}.jpg`, type: 'jpeg', quality: 88 }); };
  await go('menu', () => { tick(60); });
  await go('setup', () => { __G.UI.setup(); tick(30); });
  await go('shop', () => { __G.UI.shop(); });
  await go('options', () => { __G.UI.options('menu'); });
  await go('hud', { always: 1, f: () => { const { Game, Run, Save, WID, IID, P, S, UI, Boss } = __G; Save.data.weapons = [...WID]; Save.data.items = [...IID]; Game.begin('tubbs', 0); Bot.skill = 1; Bot.gateAt = 9999; const dt = 1 / 30; while (Run.t < 205) { if (Game.state === 'play') { Bot.think(dt); P.hp = Math.max(P.hp, S.maxHp * .45); Game.update(dt); } else if (Game.state === 'level') Game.pick(Bot.choose(UI.offer)); else if (Game.state === 'prize') Game.resume(); else if (Game.state === 'deal') Game.dealt(null); else break; } Run.items = Object.assign({ button: 2, tea: 1, change: 3 }, Run.items); UI.bt = 0; UI.bq = []; UI.e.banner.classList.remove('on'); } });
  await go('level', { always: 1, f: () => { const { Run, Game, UI, Upgrades } = __G; Run.pending = 1; Game.state = 'level'; const o = Upgrades.roll(); if (o[1]) o[1].r = Math.max(o[1].r, 2); if (o[2]) o[2].r = 3; UI.cards(o); } });
  await go('prize', () => { const { Game, Run, UI } = __G; Game.state = 'play'; Run.pending = 0; Game.resume(); Game.openChest({ best: 3, free: true }); });
  await go('deal', () => { const { Game, World } = __G; Game.state = 'play'; Game.resume(); Game.openShrine(World.shrines[0]); });
  await go('pause', () => { const { Game } = __G; Game.state = 'play'; Game.pause(); });
  await go('results', () => { const { Game, Run } = __G; Run.pending = 0; Game.state = 'play'; Game.die(); for (let i = 0; i < 300 && Game.state !== 'over'; i++) Game.update(1 / 60); });
  const e = errs.filter(e => !/ReadPixels/.test(e)); if (e.length) console.log(z, e.slice(0, 4).join('\n').slice(0, 2500)); await browser.close();
}
