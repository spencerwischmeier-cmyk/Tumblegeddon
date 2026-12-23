/* ---------------------------------------------------------------
   GAME: states, the frame loop, the flow of a run
   --------------------------------------------------------------- */
const DEALS = [
  { n: 'Dirty Laundry', g: '+35% damage for the run', w: 'Foes have 18% more health', s: S => { S.dmg += .35; S.curse *= 1.18; } },
  { n: 'Heavy Soil', g: 'Gain 2 levels now', w: 'Two elites want a word', f: () => { Run.pending += 2; Run.level += 2; Run.need = Run.needFor(Run.level); Run.stats(); for (let k = 0; k < 2; k++) { const s = Director.spot(11, 15); Director.put(Director.type(), s.x, s.z, { elite: 1 }); } } },
  { n: 'Shrink Cycle', g: '+30% attack speed for the run', w: '-20% max health', s: S => { S.haste += .3; S.maxHp *= .8; } },
  { n: 'Double or Nothing', g: 'Half the time: double your coins', w: 'Half the time: lose them all', ok: () => Run.coins >= 12, f: () => { const w = chance(.5); Run.coins = w ? Run.coins * 2 : 0; Fx.label(w ? 'DOUBLED!' : 'ALL GONE!', P.x, P.y + 3, P.z, w ? 0xffe14d : 0xff8a9e, .9, 1.6); Sfx.play(w ? 'buy' : 'nope', 1); } },
  { n: 'Overloaded Drum', g: '+1 projectile for every weapon', w: '30% more foes for the run', s: S => { S.count += 1; S.swarm *= 1.3; } },
  { n: 'Boil Wash', g: 'A free item right now', w: 'Burns half your current health', f: () => { P.hp = max(1, P.hp * .5); UI.ouch(50); Game.after = () => Game.openChest({ best: 0 }); } },
  { n: 'Golden Rinse', g: '+30 luck for the run', w: '-12% damage', s: S => { S.luck += 30; S.dmg -= .12; } },
  { n: 'Slippery When Wet', g: '+22% move speed, +60% slide damage', w: 'Hits hurt more: -12 armor', s: S => { S.move += .22; S.slideDmg += .6; S.armor -= 12; } },
  { n: 'Extra Bubbles', g: '+30% size, +40% pickup range', w: 'Foes hit 20% harder', s: S => { S.size += .3; S.magnet += .4; S.curse *= 1.08; S.armor -= 5; } },
  { n: 'Fluff Tax', g: '+60% XP for the run', w: 'Costs all your coins', ok: () => Run.coins >= 20, f: () => { Run.coins = 0; }, s: S => { S.xp += .6; } }
];
const TIPS = [
  [1.2, 'move', () => Pad.on ? 'Left stick to run. Your weapons fire by themselves.' : PC ? 'WASD to run. Your weapons fire by themselves.' : 'Drag on the left to run. Your weapons fire by themselves.'],
  [9, 'look', () => Pad.on ? 'Right stick turns the camera.' : PC ? 'Drag with the mouse, or use the arrow keys, to turn the camera.' : 'Drag anywhere on the right to turn the camera.'],
  [16, 'slide', () => Pad.on ? 'Hold circle or R2 to slide. Downhill builds speed.' : PC ? 'Hold Shift to slide. Going downhill builds speed.' : 'Hold Slide. Going downhill builds speed.'],
  [25, 'bowl', () => 'Slide into foes to send them flying.'],
  [34, 'ribbon', () => 'Bright satin ribbons are the fastest way down.'],
  [44, 'jump', () => 'Jump at the end of a slide and you keep your speed.'],
  [58, 'chest', () => 'Run into a gold washer to open it when you have the coins.'],
  [84, 'shrine', () => 'Purple shrines trade a risk for a reward.'],
  [140, 'portal', () => 'Somewhere out there is a dryer door. Find it to call the main boss.']
];
const Game = {
  state: 'boot', run: false, frameN: 0, stopT: 0, after: null, deadT: 0, dirty: true, menuYaw: .5,

  async boot() {
    const step = async (k, msg) => { $('load').firstElementChild.style.transform = `scaleX(${k})`; $('loadmsg').textContent = msg; await new Promise(r => TEST ? setTimeout(r, 0) : requestAnimationFrame(() => setTimeout(r, 0))); };
    Save.load(); UI.init(); await step(.08, 'Sorting the socks');
    try { await Promise.race([Promise.all([document.fonts.load('40px "Titan One"', 'A1'), document.fonts.load('600 20px Fredoka', 'A1')]), new Promise(r => setTimeout(r, 1500))]); } catch (_) { /* fall back to system fonts */ }
    Gfx.init(); Quality.choose(); Sky.init(); Hero.init(); Input.init(); Pad.init(); Resume.init(); App.init(); await step(.24, 'Fluffing the bunnies');
    Fx.init(); Combat.init(); E.init(); await step(.42, 'Winding up the spools'); Boss.init(); Bullets.init(); Shots.init(); Drops.init(); World.init(); Nature.init(); await step(.55, 'Threading the needles'); T.mat = T.mat || terrainMat(); await Gfx.compileAll(); await step(.68, 'Ironing the hills');
    this.scene(Save.data.level && (Save.data.level === 0 || Save.data.beat[Save.data.level - 1]) ? Save.data.level : 0); await step(.8, 'Taking portraits'); this.showHero(Save.data.hero); await step(.92, 'Checking the pockets');
    this.warm(); this.menuCam(.016); Quality.probe(); await step(1, 'Ready'); this.state = 'menu'; Clock.last = performance.now(); Icons.start(); UI.menu(); App.keep();
  },
  /** Draw one of everything off to the side, so nothing stutters the first time it appears. */
  warm() { const vis = []; Gfx.aim(); for (const p of Gfx.pools) { vis.push([p, p.mesh.visible, p.g.instanceCount]); p.a.fill(0, 0, 12); p.g.instanceCount = 1; p.mesh.visible = true; p.b.needsUpdate = true; } for (const k in Boss.meshes) Boss.meshes[k].visible = true; Gfx.render(); for (const [p, v, n] of vis) { p.mesh.visible = v; p.g.instanceCount = n; } for (const k in Boss.meshes) Boss.meshes[k].visible = false; World.tick = 0; },
  scene(level, seed) { T.build(level, seed ?? (Math.random() * 1e9 | 0)); UI.drawMap(); E.clear(); Boss.clear(); Drops.clear(); Shots.clear(); Fx.clear(); Combat.later.length = 0; Fx.waves.length = 0; P.spawn(0, 0, 0); Look.doom = 0; World.tick = 0; this.dirty = true; },
  showHero(id) { Hero.set(id); },

  begin(hero, level, from) {
    const go = () => {
      this.scene(level, from ? from.seed : TEST && TEST.seed); this.showHero(hero); Run.reset(hero, level); Director.reset(); this.run = true; this.state = 'play'; this.after = null; this.stopT = 0; Items.danceT = 0; UI.cache = {}; UI.bq = []; UI.bt = 0; UI.e.banner.classList.remove('on'); UI.e.hint.classList.remove('on');
      let a = 0, best = -1e9; for (let k = 0; k < 12; k++) { const t = k / 12 * TAU, s = T.height(0, 0) - T.height(sin(t) * 26, cos(t) * 26) - abs(T.height(sin(t) * 12, cos(t) * 12) - T.height(0, 0)); if (s > best) { best = s; a = t; } } P.spawn(0, 0, a); Cam.yaw = a; Cam.pitch = .46; Gfx.cam.clearViewOffset(); Cam.snap(); Input.reset(); Input.camIdle = 0; Music.inten = 1; Music.duck = 1; Sfx.cut(); Music.mood('run', .25); UI.show(null); if (from) Resume.apply(from); else UI.banner(LEVELS[level].name, LEVELS[level].cycle + ', ten minutes on the clock', 2.6); Clock.last = performance.now(); Quality.settle();
    };
    if (TEST && TEST.manual) go(); else { $('loadmsg').textContent = pick(['Making a fresh pile', 'Losing the other sock', 'Adding too much soap', 'Checking the lint trap']); $('load').firstElementChild.style.transform = 'scaleX(.6)'; UI.show('boot'); this.state = 'boot'; requestAnimationFrame(() => setTimeout(go, 40)); }
  },
  toMenu() { this.run = false; this.state = 'menu'; Run.over = true; Snd.wind(0, 0, false); this.scene(Save.data.level); this.showHero(Save.data.hero); Music.mood('menu'); Music.duck = 1; UI.menu(); },

  pause() { if (this.state !== 'play') return; Resume.save(); this.state = 'pause'; Music.duck = .35; Snd.wind(0, 0, false); Sfx.play('zip', .8); UI.pause(); },
  resume() {
    if (this.after) { const f = this.after; this.after = null; this.state = 'play'; f(); return; } if (Run.pending > 0 && !Run.over) { this.levelUp(); return; }
    this.state = 'play'; Music.duck = 1; P.inv = max(P.inv, .45); UI.show(null); Clock.last = performance.now(); Quality.settle();
  },
  levelUp() { this.state = 'level'; Music.duck = .6; Snd.wind(0, 0, false); Sfx.play('level', .9); const o = Upgrades.roll(); if (!o.length) { Run.pending = 0; Combat.heal(20); this.resume(); return; } UI.cards(o); if (o.some(c => c.r >= 3)) Sfx.play('rare', .8); },
  pick(o) { Upgrades.take(o); Run.pending = max(0, Run.pending - 1); Sfx.play(o.r >= 2 ? 'rare' : 'card', 1, 1 + o.r * .1); vibe(15); this.resume(); if (this.state === 'play') Fx.waves.push({ x: P.x, z: P.z, r0: .5, r: 4, t: .4, T: .4, hex: RAR[o.r].hex, y: P.y }); },
  openChest(c) {
    let r = max(c.best || 0, rollRarity(c.free ? 25 : 6)); const has = q => Save.data.items.filter(i => ITEMS[i] && ITEMS[i].r === q); while (r > 0 && !has(r).length) r--; const id = pick(has(r)); Run.addItem(id); this.state = 'prize'; Music.duck = .6; Snd.wind(0, 0, false); Sfx.play(r >= 3 ? 'prize' : r >= 1 ? 'rare' : 'card', 1); UI.prize(id);
  },
  openShrine(s) {
    s.deal = s.deal || (() => { const p = DEALS.filter(d => !d.ok || d.ok()), o = []; while (o.length < 2) { const d = pick(p); if (!o.includes(d)) o.push(d); } return o; })(); this.shrine = s; this.state = 'deal'; Music.duck = .6; Snd.wind(0, 0, false); Sfx.play('shrine', .9); UI.deal('Soap shrine', 'One deal. No refunds.', s.deal, 'Walk away');
  },
  openGate(g) { this.shrine = null; this.gate = g; this.state = 'deal'; Tape.ready('agitator'); Music.duck = .6; Snd.wind(0, 0, false); Sfx.play('portal', 1); UI.deal('The dryer door', 'Something large is thumping around in there.', [{ n: 'Open it', g: 'Beat The Agitator for epic prizes and tokens', w: 'You have to beat The Agitator', gate: 1 }], 'Not yet'); },
  dealt(o) {
    if (o) { if (o.gate) { const g = this.gate; g.used = true; const s = { x: g.x + sin(g.yaw) * 12, z: g.z + cos(g.yaw) * 12 }; Boss.start('agitator', s.x, s.z); } else { this.shrine.used = true; if (o.f) o.f(); if (o.s) { Run.deals.push(o.s); Run.dealN.push(o.n); } Run.stats(); Sfx.play('gong', .7); Fx.boom(this.shrine.x, this.shrine.y + 1, this.shrine.z, 4, 0xc86bff); } } else Sfx.play('back', .8); this.resume();
  },
  hitStop(t) { this.stopT = max(this.stopT, t); },
  bossWin() { const d = Save.data; d.beat[Run.lv] = (d.beat[Run.lv] || 0) + 1; d.wins++; Save.write(); },
  die(quit) { if (Run.over) return; Run.over = true; Run.quit = !!quit; P.hp = 0; this.state = 'dead'; this.deadT = quit ? .05 : 2.1; Input.enabled = false; Input.reset(); UI.show(null); Input.enabled = false; Snd.wind(0, 0, false); Music.duck = .3; if (!quit) { Sfx.play('die', 1); Hero.dead = 1; Hero.tumble = 1; P.vy = 12; P.ground = false; P.vx *= .4; P.vz *= .4; Cam.addShake(.9); vibe(300); Fx.burst(P.x, P.y + 1, P.z, [HERO_LOOK[Hero.id].base, HERO_LOOK[Hero.id].patch, 0xffffff], 26, 8, 1.1, 11); } },
  /** Pay out a run, finished or abandoned, and note any new best. */
  record(r) {
    const d = Save.data, n = floor((r.t / 60 * 7 + r.kills / 28 + (r.bossTok || 0) + r.level * .6 + max(0, r.t - FINAL) / 3) * LEVELS[r.lv].pay), b = d.best[r.lv], best = !!b && r.t > b.t;
    if (!b || best) d.best[r.lv] = { t: floor(r.t), kills: r.kills, lv: r.level }; d.tokens += n; d.earned += n; d.runs++; d.kills += r.kills; return { n, best };
  },
  finish() {
    const d = Save.data, L = LEVELS[Run.lv], { n, best } = this.record(Run), news = []; if (best) news.push('New best time on ' + L.name + '!'); Resume.drop(); Snd.wind(0, 0, false); Music.duck = 1; if (!Run.quit) Sfx.play(Run.boss ? 'win' : best ? 'prize' : 'over', 1); Music.mood('menu', Run.quit ? .3 : Run.boss || best ? 3.3 : 5.2);
    if (Run.boss && d.beat[Run.lv] === Run.boss && LEVELS[Run.lv + 1]) news.push(LEVELS[Run.lv + 1].name + ' is unlocked!'); const cheap = [...Object.entries(HEROES).filter(([k, h]) => !d.heroes.includes(k)).map(([, h]) => h.price), ...WID.filter(k => !d.weapons.includes(k)).map(k => WPRICE[k]), ...IID.filter(k => !d.items.includes(k)).map(k => ITEMS[k].price)]; if (cheap.some(p => p <= d.tokens)) news.push('You can afford something at the Laundromat.');
    Save.write(); this.state = 'over'; UI.results({ title: Run.quit ? 'You called it a day' : Run.t >= FINAL ? 'You outlasted the cycle!' : Run.boss ? 'Boss beaten, sock retired' : pick(['Lost in the wash', 'Hung out to dry', 'Shrunk to nothing', 'Put through the wringer']), tokens: n, news });
  },

  /* ---------- one frame ---------- */
  update(dt) {
    Clock.t += dt; Clock.dt = dt; this.frameN++; const play = this.state === 'play'; Fx.begin(); Combat.bars.begin();
    if (play || this.state === 'dead') {
      Run.t += play ? dt : 0; Input.read(dt); if (!play) { Input.out.x = Input.out.y = 0; Input.out.slide = false; Input.jumpBuf = 0; }
      if (Items.turbo > 0) { S.move0 = S.move; S.move *= 1.45; } P.update(dt); if (Items.turbo > 0) { S.move = S.move0; if (chance(.6)) Fx.puff(P.x, P.y + .5, P.z, 0, .5, 0, 0x5ff0c8, .5, .1, .3, .7, 0, .6); }
      if (play) Resume.tick(); Grid.build(); E.update(dt); if (play) Director.update(dt); Combat.update(dt); if (play) Arms.update(dt); Boss.update(dt); Bullets.update(dt); Drops.update(dt); Items.update(dt); World.update(dt); E.draw();
      if (P.slide && P.ground && P.speed() > 6) { if (chance(.9 * Quality.fx)) Fx.dust(P.x, P.y, P.z, P.vx, P.vz); if (P.wet) Fx.puff(P.x + rnd(-.4, .4), P.y + .2, P.z + rnd(-.4, .4), P.vx * .2 + rnd(-2, 2), rnd(2, 5), P.vz * .2 + rnd(-2, 2), 0xe9fbff, .2, .7, .5, .8); }
      { const v = P.speed(), k = clamp01((v - 11) / 14), l = v || 1, rx = P.vz / l * .42, rz = -P.vx / l * .42; if (k > 0 && this.tr) for (const q of [-1, 1]) Fx.beam(this.tr[0] + this.tr[3] * q, this.tr[1], this.tr[2] + this.tr[4] * q, P.x + rx * q, P.y + .28, P.z + rz * q, P.rib ? T.level.ribB : q < 0 ? 0xffffff : HERO_LOOK[Hero.id].patch, .13 + .1 * k, .42, .75 * k, 0); this.tr = k > 0 ? [P.x, P.y + .28, P.z, rx, rz] : null; }
      Fx.blob(P.x, P.z, .75, .42, P.ground && P.y > T.height(P.x, P.z) + .3 ? P.y : -999); this.tips(); Snd.wind(P.speed(), P.slide && P.ground, play && this.state === 'play', E.alive); Music.inten = 1 + min(3.6, Run.t / 130) + (E.alive > 150 ? .4 : 0);
      if (play && Run.pending > 0) this.levelUp(); else if (this.state === 'dead') { this.deadT -= dt; if (this.deadT <= 0) this.finish(); } UI.hud(dt);
    } else { World.update(dt); Drops.update(0); E.draw(); Fx.blob(P.x, P.z, .75, .4); }
    if (this.frameN % 60 === 0) Music.plan(); Fx.update(dt); Fx.drawWaves(dt); Fx.end(); Combat.bars.end(); if (this.run) Cam.update(dt); else this.menuCam(dt); Hero.update(dt); Look.tick(); U.uFocus.value.set(P.x, P.y, P.z); Nature.update();
  },
  tips() { const seen = Save.data.tips; if (Save.data.runs > 2) return; for (const [t, id, f] of TIPS) if (!seen[id] && Run.t > t && Run.t < t + 60) { if (UI.hintT > 0) return; seen[id] = 1; UI.hint(f()); return; } },
  menuCam(dt) {
    const port = Gfx.h > Gfx.w, set = UI.cur === 'setup', c = Gfx.cam, W = Gfx.w, H = Gfx.h, g = UI.gap || [.34, .74], k = 1 - Math.exp(-9 * dt); this.menuYaw += dt * .1;
    // upright, the sock fills the space between the logo and the buttons, whatever the screen
    const tall = max(2, (HEROES[Hero.id || 'tubbs'].tall || 2.35) * (P.size || 1)), wd = clamp(1.4 * tall / max(.1, g[1] - g[0]), 5, 19), wy = .5 - (g[0] + g[1]) / 2; if (!this.mz || this.mw !== W * 1e5 + H) { this.mz = wd; this.my = wy; this.mw = W * 1e5 + H; } this.mz += (wd - this.mz) * k; this.my += (wy - this.my) * k;
    const a = sin(this.menuYaw) * .42 + .25, d = port ? this.mz : 2.2 * tall; const y = P.y + .447 * tall; P.yaw = 0; Hero.wave = Hero.wave;
    const x = P.x + sin(a) * d, z = P.z + cos(a) * d; c.position.set(x, max(P.y + 1.7, T.height(x, z) + .6), z); c.lookAt(P.x, y, P.z); if (port) c.setViewOffset(W, H, 0, H * this.my, W, H); else c.setViewOffset(W, H, W * (set ? .24 : .25), set ? 0 : H * -.17, W, H); if (c.fov !== 40) { c.fov = 40; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  },
  frame(now) {
    requestAnimationFrame(t => this.frame(t)); if (Quality.ears) { Quality.hear(now); Clock.last = now; return; } if (Quality.skip(now)) return; let dt = clamp((now - Clock.last) / 1000, .0005, .1); Clock.last = now; Pad.poll(min(dt, .05)); if (this.state === 'boot' || document.hidden) return;
    const live = this.state === 'play' || this.state === 'dead' || this.state === 'menu'; if (live) { if (this.state !== 'menu') Quality.sample(dt); if (this.stopT > 0) { this.stopT -= dt; dt *= .06; } if (this.state === 'dead') dt *= .45; const c = performance.now(); this.update(dt); Quality.cpu = lerp(Quality.cpu, performance.now() - c, .05); Gfx.render(); this.dirty = false; } else if (this.dirty) { Gfx.render(); this.dirty = false; }
  }
};
/** The sky curdles when the final spin starts. */
Look.tick = function () {
  const k = Look.doom, L = T.level; if (Sky.u) Sky.u.uDoom.value = k; if (k <= .001 && !this.was) return; this.was = k > .001; const mixV = (u, hex, t) => u.value.copy(v3(hex)).lerp(_dv.set(.34, .05, .13), t); mixV(U.uFogCol, L.fog, k * .8); mixV(U.uFogSun, L.fogSun, k * .6);
  U.uSunCol.value.set(...L.sunCol).lerp(_dv.set(1.62, .72, .62), k * .7); U.uSkyCol.value.set(...L.sky).lerp(_dv.set(.44, .23, .42), k * .7);
};
const _dv = V3();

document.addEventListener('visibilitychange', () => { if (document.hidden) { Game.pause(); Resume.save(); if (Snd.c) { Snd.c.suspend().catch(() => {}); Snd.route(); } } else { Clock.last = performance.now(); if (Snd.c) { Snd.route(); Snd.c.resume().catch(() => {}); } } });
if (TEST) window.__G = { Resume, Awake, DEALS, Nature, Game, P, T, Cam, Gfx, Input, Hero, U, Clock, S, LEVELS, World, THREE, EnemyGeo, WeaponGeo, PropGeo, BossGeo, objMat, Pool, E, Grid, Run, Arms, Shots, Drops, Items, Upgrades, Director, Boss, Bullets, Combat, Fx, UI, Save, Quality, Icons, Snd, Music, Synth, Tape, AUDIO, SFX, Sfx, FI, FOES, WID, PID, IID, ITEMS, WEAPONS, HEROES, makeWeapon, Pad, Look, Sky, IconGeo: Object.fromEntries(Object.keys(IconGeo).map(k => [k, () => IconGeo[k]().geo()])), HeroGeo: Object.fromEntries(Object.keys(HERO_LOOK).map(k => [k, () => heroGeo(k)])) };
Game.boot().then(() => { if (!TEST || !TEST.manual) requestAnimationFrame(t => { Clock.last = t; Game.frame(t); }); }).catch(e => {
  // Say what is wrong instead of leaving a loading bar that never fills.
  let gl = false; try { gl = !!document.createElement('canvas').getContext('webgl2'); } catch (_) { /* no 3D here */ }
  const [h, l] = gl ? ['The game could not start', ['Reload the page.', 'If it happens again, try another browser.']] : PC ? ['This browser has its 3D graphics turned off', ['In Chrome or Edge, open Settings, then System.', 'Turn on graphics acceleration, then restart the browser.', 'Still stuck? Update your graphics driver, or try another browser.']] : ['This browser cannot draw 3D graphics', ['Update your phone and its browser.', 'Or open the game in Safari or Chrome.']];
  $('load').style.display = 'none'; $('loadmsg').outerHTML = `<div class="lab ckc" id="loadmsg" style="max-width:440px;text-align:left"><b>${h}</b><ol>${l.map(x => `<li>${x}</li>`).join('')}</ol><button class="btn sm" style="margin-top:8px">Try again</button></div>`;
  $('loadmsg').querySelector('button').addEventListener('click', () => location.reload()); console.error(e);
});
