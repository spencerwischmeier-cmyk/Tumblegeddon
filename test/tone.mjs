// How bright and how pale is the picture, whichever way you look? node test/tone.mjs <tag> [worlds] [spots] [turns] [file] [extra js]
import { open } from './lib.mjs'; import fs from 'fs';
const [, , tag = 'now', worlds = '0,1,2', spots = '3', turns = '12', file = 'build/game.html', js = ''] = process.argv; fs.mkdirSync('shots/tone', { recursive: true });
const { browser, page, errs } = await open({ w: 300, h: 650, dpr: 1, file, test: { manual: true, keep: true, seed: 4242 } }); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 60000 });
await page.evaluate(() => { const { Quality, Save } = __G; Save.data.runs = 9; Save.data.tips = { a: 1 }; Save.data.set.quality = '3'; Quality.choose(); });
for (const L of worlds.split(',').map(Number)) {
  const at = await page.evaluate(([L, n, js]) => { const { Game, Director, Arms, T, P, Cam, World } = __G; Game.begin('tubbs', L); Director.update = () => {}; Arms.list = []; if (js) (0, eval)(js); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [[0, 0]]; while (out.length < n) { const a = R() * 6.283, r = 25 + R() * 95, x = Math.cos(a) * r, z = Math.sin(a) * r, h = T.height(x, z); if (T.water && h < T.water + .4) continue; if (T.solidTop(x, z, h + 3) > h + .1) continue; if (Math.abs(T.height(x + 3, z) - h) > 1.2 || Math.abs(T.height(x, z + 3) - h) > 1.2) continue; out.push([x, z]); }
    let bs = null, bv = 0; const U = __G.U.uSunDir.value; for (let i = 0; i < 6000; i++) { const x = (R() - .5) * 200, z = (R() - .5) * 200, h = T.height(x, z); if (T.water && h < T.water + .4) continue; const gx = (T.height(x + 4, z) - T.height(x - 4, z)) / 8, gz = (T.height(x, z + 4) - T.height(x, z - 4)) / 8, l = Math.sqrt(gx * gx + gz * gz + 1); if (l > 1.25) continue; const v = (-gx * U.x + U.y - gz * U.z) / l; if (v > bv) { bv = v; bs = [x, z]; } } out.push(bs);      // the last spot is the slope that catches the most sun
    return out; }, [L, +spots, js]);
  for (let i = 0; i < at.length; i++) for (let k = 0; k < +turns; k++) {
    const u = await page.evaluate(([p, k, n, i]) => { const { Game, P, Cam, Gfx, S } = __G, a = k / n * Math.PI * 2; P.spawn(p[0], p[1], a); Cam.yaw = a; Cam.pitch = [.46, .3, .2][i % 3]; Cam.snap(); for (let q = 0; q < 8; q++) { P.hp = S.maxHp; P.vx = P.vz = 0; Cam.yaw = a; Game.update(1 / 60); } Gfx.render(); return document.getElementById('gl').toDataURL('image/jpeg', .93); }, [at[i], k, +turns, i]);
    fs.writeFileSync(`shots/tone/${tag}_${L}_${i}_${String(k).padStart(2, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
}
console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 800) || 'no errors'); await browser.close();
