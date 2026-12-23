// Every screen with controller prompts showing, late in a run so the panels are full.
import { open, shot } from './lib.mjs';
const mock = `window.__pads=[null];Object.defineProperty(navigator,'getGamepads',{value:()=>window.__pads,configurable:true});window.mkPad=()=>({id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))});`;
for (const [tag, w, h] of [['l', 844, 390], ['p', 390, 844]]) {
  const { browser, page, errs } = await open({ w, h, init: mock }); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 25000 });
  await page.evaluate(() => { __pads[0] = mkPad(); const { Pad, Game, UI, Run, Upgrades, P, S, Save, IID } = __G; window.poll = n => { for (let i = 0; i < n; i++) Pad.poll(1 / 60); }; __pads[0].buttons[13].pressed = true; poll(20); __pads[0].buttons[13].pressed = false; poll(20); document.getElementById('toast').classList.remove('on'); Save.data.tokens = 640; });
  const snap = async (n, f, a) => { const r = await page.evaluate(f, a).catch(e => 'ERR ' + e.message.slice(0, 200)); await page.evaluate(() => { poll(4); __G.Gfx.render(); }); await page.waitForTimeout(700); await shot(page, `ps_${tag}_${n}`); if (r) console.log(tag, n, r); };
  await snap('setup', () => { __G.UI.setup(); for (let i = 0; i < 3; i++) __G.Game.update(1 / 60); }); await snap('options', () => { __G.UI.options('menu'); });
  await page.evaluate(() => { const { Game, Upgrades, Run, IID } = __G; Game.begin('nick', 0); __G.Save.data.weapons = [...__G.WID]; for (let i = 0; i < 40; i++) { const o = Upgrades.roll(); Upgrades.take(o.find(q => q.k.endsWith('new')) || o[0]); } for (const id of IID.slice(0, 13)) Run.addItem(id); Run.addItem(IID[2]); for (let i = 0; i < 60; i++) { Game.update(1 / 60); if (Game.state !== 'play') { Run.pending = 0; Game.after = null; Game.resume(); } } });
  await snap('pause', () => { __G.Game.pause(); }); await page.evaluate(() => __G.Game.resume());
  await snap('level', () => { const { Run, Game } = __G; Run.gainXp(9999); for (let i = 0; i < 4 && Game.state === 'play'; i++) Game.update(1 / 60); return Game.state; }); await page.evaluate(() => { __G.Run.pending = 0; __G.Game.after = null; __G.Game.resume(); });
  await snap('prize', () => { const { Game } = __G; Game.openChest({ free: 1, best: 2 }); return Game.state; }); await page.evaluate(() => { __G.Run.pending = 0; __G.Game.after = null; __G.Game.resume(); });
  await snap('deal', () => { const { Game } = __G; Game.openShrine({ x: 0, y: 0, z: 0 }); return Game.state; });
  await snap('wizard', () => { __G.UI.options('menu'); poll(20); __G.Pad.startWizard(); }); await snap('results', () => { __G.Pad.wiz = null; const { Game, Run } = __G; __G.UI.show(null); Game.state = 'play'; Run.t = 702; Run.kills = 8123; Run.dmg = 2.3e6; Run.by = 'The Mothership'; Game.finish(); return Game.state; });
  console.log(tag, errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 900)); await browser.close();
}
