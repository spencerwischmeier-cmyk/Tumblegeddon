import { open, shot } from './lib.mjs'; import fs from 'fs';
const want = (process.argv[2] || 'p,l').split(','), only = process.argv[3] ? process.argv[3].split(',') : null;
for (const tag of want) {
  const [w, h] = { p: [390, 844], l: [844, 390], s: [360, 640], t: [820, 1180] }[tag];
  const { browser, page, errs } = await open({ w, h }); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 25000 }); await page.evaluate(fs.readFileSync('test/bot.js', 'utf8'));
  const go = async (name, f, arg) => { if (only && !only.includes(name)) return; const r = await page.evaluate(f, arg).catch(e => 'ERR ' + e.message.slice(0, 500)); if (r) console.log(tag, name, r); await page.evaluate(() => __G.Gfx.render()); await page.waitForTimeout(350); await shot(page, `scr_${name}_${tag}`); };
  const tick = `window.tick = (n, dt = 1 / 60) => { const { Game, P, S } = __G; for (let i = 0; i < n; i++) { if (Game.state !== 'play' && Game.state !== 'dead' && Game.state !== 'menu') break; if (window.god && Game.state === 'play') P.hp = S.maxHp; Game.update(dt); } }; window.god = true;`; await page.evaluate(tick);
  await go('menu', () => { tick(60); });
  await go('setup', () => { __G.Save.data.tokens = 180; __G.UI.setup(); tick(30); });
  await go('shop', () => { __G.UI.shop(); });
  await go('items', () => { __G.UI.tab = 'items'; __G.UI.shop(); });
  await go('options', () => { __G.UI.options('menu'); });
  await go('start', () => { __G.Game.begin('tubbs', 0); tick(70); });
  await go('chest', () => { const { World, P, Cam, Run } = __G, c = World.chests[0]; Run.coins = 40; const a = c.yaw; P.spawn(c.x + Math.sin(a) * 5, c.z + Math.cos(a) * 5, a + Math.PI); P.y = Math.max(P.y, c.y); Cam.yaw = a + Math.PI; Cam.snap(); tick(40); });
  await go('level', () => { const { Run, Game, UI, Upgrades, Arms, makeWeapon } = __G; Arms.list.push(makeWeapon('zap')); Run.level = 12; Run.pending = 1; tick(1); const o = Upgrades.roll(); o.forEach((c, i) => { }); UI.cards(o); });
  await go('prize', () => { const { Game, Run, Upgrades, UI } = __G; Game.pick(UI.offer[0]); Run.pending = 0; Game.resume(); Game.openChest({ best: 3, free: true }); });
  await go('shrine', () => { const { Game, World, P, Cam } = __G; Game.resume(); const s = World.shrines[0]; P.spawn(s.x + 6, s.z + 4, 0); Cam.yaw = Math.atan2(-6, -4); Cam.snap(); tick(30); });
  await go('deal', () => { const { Game, World } = __G; Game.openShrine(World.shrines[0]); });
  await go('portal', () => { const { Game, World, P, Cam } = __G; Game.dealt(null); const g = World.gate; P.spawn(g.x + Math.sin(g.yaw) * 13, g.z + Math.cos(g.yaw) * 13, g.yaw + Math.PI); Cam.yaw = g.yaw + Math.PI; Cam.pitch = .25; Cam.snap(); tick(60); });
  await go('press', () => { const { Boss, P, Cam, Run, Director } = __G; Run.t = 181; Director.ev = 3; Boss.start('press'); tick(75); const b = Boss.list[0]; if (b) { b.st = 'charge'; b.t = 0; b.n = 0; Cam.yaw = Math.atan2(__G.E.x[b.i] - P.x, __G.E.z[b.i] - P.z); Cam.snap(); tick(38); } });
  await go('mother', () => { const { Boss, P, Cam, E, Run, Director } = __G; for (const b of [...Boss.list]) E.kill(b.i, 0, 0, -1); tick(30); if (__G.Game.state === 'prize') __G.Game.resume(); Run.pending = 0; Boss.start('mother'); tick(85); const b = Boss.list[0]; if (b) { Cam.yaw = Math.atan2(E.x[b.i] - P.x, E.z[b.i] - P.z); Cam.snap(); tick(4); } });
  await go('agitator', () => { const { Boss, P, Cam, E, Run, Game } = __G; for (const b of [...Boss.list]) E.kill(b.i, 0, 0, -1); tick(20); if (Game.state !== 'play') { Run.pending = 0; Game.after = null; Game.resume(); } Boss.start('agitator'); tick(90); Run.pending = 0; if (Game.state !== 'play') Game.resume(); const b = Boss.list[0]; if (b) { b.st = 'spin'; b.t = .8; Cam.yaw = Math.atan2(E.x[b.i] - P.x, E.z[b.i] - P.z); Cam.snap(); tick(40); Cam.yaw = Math.atan2(E.x[b.i] - P.x, E.z[b.i] - P.z); Cam.snap(); tick(2); } });
  await go('final', () => { const { Boss, E, Run, Game, Director, Arms, WID, makeWeapon, P } = __G; for (const b of [...Boss.list]) E.kill(b.i, 0, 0, -1); tick(5); Run.pending = 0; if (Game.state !== 'play') { Game.after = null; Game.resume(); } Run.xp = -1e9; Arms.list = ['duck', 'roller', 'gift', 'balls'].map(makeWeapon); for (const w of Arms.list) { w.lv = 6; w.m.dmg = 2; w.m.n = 2; } Run.t = 599; tick(560); return 'alive ' + E.alive + ' state ' + Game.state; });
  await go('pause', () => { __G.Game.state = 'play'; __G.Game.pause(); });
  await go('results', () => { const { Game } = __G; window.god = false; Game.state = 'play'; Game.die(); for (let i = 0; i < 200 && Game.state !== 'over'; i++) Game.update(1 / 60); });
  const e = errs.filter(e => !/ReadPixels/.test(e)); if (e.length) console.log(tag, e.slice(0, 4).join('\n').slice(0, 2500)); await browser.close();
}
