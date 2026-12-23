// Socks in motion, up close: node test/poses.mjs <tag> <socks> <poses> <angles> [quality]   poses: jump slide wave shout blink run dead
import { open } from './lib.mjs';
const [, , tag = 'now', who = 'tubbs', poses = 'jump,slide,wave,shout,blink,run', angles = '25,160', tier = '3'] = process.argv; const { browser, page, errs } = await open({ w: 393, h: 420, dpr: 2, touch: false, test: { manual: true, keep: true, seed: 4242 } });
await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 60000 }); await page.evaluate(t => { __G.Save.data.set.quality = t; __G.Quality.choose(); for (const c of document.getElementById('app').children) if (c.id !== 'gl') c.style.opacity = 0; }, tier);
for (const h of who.split(',')) for (const pose of poses.split(',')) for (const a of angles.split(',')) {
  await page.evaluate(([h, pose, a]) => { const { Game, Gfx, Hero, P } = __G; if (Hero.id !== h) { Game.showHero(h); for (let i = 0; i < 40; i++) Game.update(1 / 60); }
    const keep = { ground: P.ground, slide: P.slide, vx: P.vx, vz: P.vz, vy: P.vy, dead: Hero.dead }; Hero.wave = 0; Hero.jawT = 0; Hero.slideK = Hero.airK = Hero.bx = Hero.bz = Hero.vbx = Hero.vbz = Hero.sq = Hero.vsq = Hero.tumble = Hero.roll = 0;
    P.ground = pose !== 'jump'; P.slide = pose === 'slide' ? 1 : 0; P.vy = pose === 'jump' ? 3 : 0; const v = pose === 'run' ? 9 : pose === 'slide' ? 12 : 0; P.vx = Math.sin(P.yaw) * v; P.vz = Math.cos(P.yaw) * v; Hero.pvx = P.vx; Hero.pvz = P.vz; if (pose === 'wave') Hero.wave = 9; if (pose === 'dead') Hero.dead = 1;
    for (let i = 0; i < 50; i++) { if (pose === 'shout') Hero.jawT = 1; Hero.blink = pose === 'blink' ? -.01 : 2; __G.Clock.t += 1 / 60; Hero.update(1 / 60); }
    const c = Gfx.cam, k = P.size || 1, r = P.yaw + a * Math.PI / 180, far = pose === 'jump' || pose === 'slide' || pose === 'run' ? 3.9 : 3.1, y = pose === 'slide' ? .75 : 1.35; c.clearViewOffset(); c.position.set(P.x + Math.sin(r) * far * k, P.y + (y + .35) * k, P.z + Math.cos(r) * far * k); c.lookAt(P.x, P.y + y * k, P.z); c.updateMatrixWorld(); Gfx.render(); Object.assign(P, keep); Hero.dead = keep.dead; }, [h, pose, +a]);
  await page.screenshot({ path: `shots/face_${tag}_${h}_${a}_${pose}.png` }); }
console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 1500) || 'no errors'); await browser.close();
