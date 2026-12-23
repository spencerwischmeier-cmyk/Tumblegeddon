import { open, shot } from './lib.mjs';
const { browser, page, errs } = await open();
await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 25000 });
await page.evaluate(() => { __G.Game.begin('tubbs', 0); });
const err = () => { const e = errs.filter(e => !/ReadPixels/.test(e)); if (e.length) console.log(e.slice(0, 3).join('\n').slice(0, 1500)); errs.length = 0; };
// every weapon on its own against a crowd
for (const w of ['duck', 'needle', 'zap', 'gift', 'balls', 'hanger', 'steam', 'roller']) {
  const r = await page.evaluate(w => {
    const { Game, P, E, FI, Arms, makeWeapon, Run, Director, Gfx, Cam, S, Combat } = __G; Game.state = 'play'; E.clear(); __G.Shots.clear(); __G.Drops.clear(); P.spawn(0, 0, 0); Cam.yaw = 0; Cam.snap(); P.hp = 1e9; S.maxHp = 1e9; Run.pending = 0; Run.t = 20; Run.xp = -1e9; Arms.list = [makeWeapon(w)]; Run.kills = 0;
    for (let k = 0; k < 40; k++) { const a = Math.random() * 7, r = 6 + Math.random() * 12; E.spawn(FI.peg, Math.sin(a) * r, Math.cos(a) * r, { instant: 1 }); } const up = Director.update; Director.update = () => {};
    let shot = 0; for (let i = 0; i < 6 * 60; i++) { Game.update(1 / 60); P.hp = 1e9; if (i === 150) { Gfx.render(); } } Director.update = up; return { w, dealt: Math.round(Arms.list[0].dealt), kills: Run.kills, alive: E.alive };
  }, w); console.log(JSON.stringify(r)); err();
}
// all together at the 200+ enemy target
const r = await page.evaluate(() => {
  const { Game, P, E, FI, FOES, Arms, makeWeapon, Run, Gfx, Cam, S, WID, Director } = __G; E.clear(); P.spawn(0, 0, 0); Cam.yaw = .4; Cam.snap(); Arms.list = ['duck', 'needle', 'zap', 'balls'].map(makeWeapon); Run.t = 400; Director.update = () => {};
  const ty = Object.keys(FI).filter(k => !FOES[FI[k]].boss); for (let k = 0; k < 230; k++) { const a = Math.random() * 7, r = 5 + Math.random() * 30; E.spawn(FI[ty[k % ty.length]], Math.sin(a) * r, Math.cos(a) * r, { instant: 1, elite: k % 50 === 0 }); }
  for (let i = 0; i < 100; i++) { Game.update(1 / 60); P.hp = 1e9; } Gfx.render(); return { alive: E.alive, calls: Gfx.calls, tris: Gfx.tris };
}); console.log(JSON.stringify(r)); err(); await shot(page, 'combat_p');
// CPU cost of one simulated frame at 230 enemies
console.log(await page.evaluate(() => { const { Game, E, P } = __G; const n0 = E.alive, t = performance.now(); for (let i = 0; i < 120; i++) { Game.update(1 / 60); P.hp = 1e9; } return 'update ms/frame ' + ((performance.now() - t) / 120).toFixed(2) + ' alive ' + n0 + '->' + E.alive; }));
err(); await browser.close();
