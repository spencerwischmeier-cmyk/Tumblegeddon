/* ---------------------------------------------------------------
   ITEMS: sixty things that turn up in the wash.
   r: rarity, d: what the card says, price: tokens to unlock it (no price: yours from the start),
   ap: what n of them do to your stats. Whatever needs a trigger lives in Items below.
   --------------------------------------------------------------- */
const pct = v => round(v * 100) + '%';
const ITEMS = {
  /* cotton */
  button: { name: 'Spare Button', r: 0, d: '+25 max health, and heals you for 25', ap(S, n) { S.maxHp += 25 * n; } },
  tea: { name: 'Warm Cup of Tea', r: 0, d: 'Heal 0.8 health every second', ap(S, n) { S.regen += .8 * n; } },
  change: { name: 'Loose Change', r: 0, d: '+30% coins', ap(S, n) { S.gold += .3 * n; } },
  pin: { name: 'Safety Pin', r: 0, d: 'Foes that touch you take 40 damage', ap(S, n) { S.thorns += 40 * n; } },
  moth: { name: 'Mothball', r: 0, d: 'Slows foes that get close', ap(S, n) { S.moth += n; } },
  patch: { name: 'Knee Patch', r: 0, price: 40, d: '+10 armor: every hit hurts less', ap(S, n) { S.armor += 10 * n; } },
  band: { name: 'Rubber Band', r: 0, d: '+8% attack speed', ap(S, n) { S.haste += .08 * n; } },
  thread: { name: 'Loose Thread', r: 0, d: '+6% move speed', ap(S, n) { S.move += .06 * n; } },
  clip: { name: 'Paper Clip', r: 0, d: '+6% crit chance', ap(S, n) { S.crit += .06 * n; } },
  swab: { name: 'Cotton Bud', r: 0, d: '+25% pickup range', ap(S, n) { S.magnet += .25 * n; } },
  mint: { name: 'Fresh Mint', r: 0, d: '+10% attack size', ap(S, n) { S.size += .1 * n; } },
  plaster: { name: 'Sticking Plaster', r: 0, d: 'Heals 15% of your health at every level-up', ap(S, n) { S.lvHeal += .15 * n; } },
  sponge: { name: 'Kitchen Sponge', r: 0, d: 'Soaks up 3 damage from every hit', ap(S, n) { S.soak += 3 * n; } },
  stick: { name: 'Cocktail Stick', r: 0, d: '+30% damage to foes at full health', ap(S, n) { S.first += .3 * n; } },
  tag: { name: 'Care Label', r: 0, price: 40, d: '+12 luck, for better rarities', ap(S, n) { S.luck += 12 * n; } },
  beans: { name: 'Jumping Beans', r: 0, price: 40, d: 'Jump 25% higher', ap(S, n) { S.jump += .25 * n; } },
  wellies: { name: 'Rubber Boots', r: 0, price: 40, d: 'Water no longer slows you, and +6 armor', ap(S, n) { S.wade = 1; S.armor += 6 * n; } },
  brush: { name: 'Clothes Brush', r: 0, price: 50, d: '+15% damage to foes close to you', ap(S, n) { S.near += .15 * n; } },
  glasses: { name: 'Opera Glasses', r: 0, price: 50, d: '+15% damage to foes far from you', ap(S, n) { S.far += .15 * n; } },
  coupon: { name: 'Money-Off Coupon', r: 0, price: 60, d: 'Washers cost 12% less', ap(S, n) { S.deal *= pow(.88, n); } },
  /* denim */
  insole: { name: 'Springy Insole', r: 1, d: '+1 extra jump in mid-air', ap(S, n) { S.jumps += n; } },
  sauce: { name: 'Hot Sauce Stain', r: 1, d: '12% chance to set foes on fire', ap(S, n) { S.burnP += .12 * n; } },
  soft: { name: 'Fabric Softener', r: 1, d: 'Blocks one hit every 12 seconds', ap(S, n) { S.soft = max(3, 13.5 - 1.5 * n); } },
  shoes: { name: 'Bowling Shoes', r: 1, d: '+70% slide damage, +10% slide speed', ap(S, n) { S.slideDmg += .7 * n; S.slide += .1 * n; } },
  marbles: { name: 'Bag of Marbles', r: 1, d: 'Landing from a jump knocks foes over', ap(S, n) { S.marble += n; } },
  peas: { name: 'Frozen Peas', r: 1, d: '12% chance to chill foes to half speed', ap(S, n) { S.chillP += .12 * n; } },
  flask: { name: 'Coffee Flask', r: 1, d: '+45% attack speed for 7 s after a level-up', ap(S, n) { S.coffee += .45 * n; } },
  bath: { name: 'Bubble Bath', r: 1, d: 'Heals 3 for every 20 knockouts', ap(S, n) { S.bath += n; } },
  kit: { name: 'Sewing Kit', r: 1, d: 'Mends you quickly when nothing has hit you for 5 s', ap(S, n) { S.mend += .02 * n; } },
  gum: { name: 'Old Chewing Gum', r: 1, price: 60, d: '9% chance to stick foes in place', ap(S, n) { S.stickP += .09 * n; } },
  itch: { name: 'Itching Powder', r: 1, price: 70, d: 'Foes close to you keep taking damage', ap(S, n) { S.itch += n; } },
  skates: { name: 'Roller Skates', r: 1, price: 70, d: '+8% move speed and +22% top slide speed', ap(S, n) { S.move += .08 * n; S.slide += .22 * n; } },
  brolly: { name: 'Pocket Umbrella', r: 1, price: 70, d: '40% chance that flying buttons bounce off', ap(S, n) { S.brolly = 1 - pow(.6, n); } },
  slip: { name: 'Shuffle Slippers', r: 1, price: 80, d: 'Zap 3 foes for every 16 m you move', ap(S, n) { S.shuffle += n; } },
  shin: { name: 'Shin Guards', r: 1, price: 80, d: '10% chance to dodge a hit, and +5 armor', ap(S, n) { S.dodge = 1 - (1 - S.dodge) * pow(.9, n); S.armor += 5 * n; } },
  fan: { name: 'Handheld Fan', r: 1, price: 80, d: 'When you get hit, a gust blows foes away', ap(S, n) { S.gust += n; } },
  pig: { name: 'Piggy Bank', r: 1, price: 90, d: '+1% damage per 10 coins you hold, up to 40%', ap(S, n) { S.rich += n; } },
  popper: { name: 'Party Popper', r: 1, price: 100, d: 'Crits have a 15% chance to go off with a bang', ap(S, n) { S.popP += .15 * n; } },
  /* velvet */
  suds: { name: 'Volatile Suds', r: 2, d: '15% chance foes explode when beaten', ap(S, n) { S.boomP += .15 * n; } },
  thimble: { name: 'Giant Thimble', r: 2, d: '+40% damage to elites and bosses', ap(S, n) { S.giant += .4 * n; } },
  dice: { name: 'Loaded Dice', r: 2, d: '4% chance for a hit to do 6 times the damage', ap(S, n) { S.dice += .04 * n; } },
  cord: { name: 'Frayed Cord', r: 2, d: 'Lightning hits 3 foes near you every 2.5 s', ap(S, n) { S.cord += n; } },
  blanket: { name: 'Weighted Blanket', r: 2, d: '+90 max health, -4% move speed', ap(S, n) { S.maxHp += 90 * n; S.move -= .04 * n; } },
  fang: { name: 'Vampire Button', r: 2, price: 110, d: '3% chance to heal 1 on every hit', ap(S, n) { S.vamp += .03 * n; } },
  lava: { name: 'Lava Lamp', r: 2, price: 110, d: 'Burning foes blow up when beaten. +6% burn chance', ap(S, n) { S.lava += n; S.burnP += .06 * n; } },
  ticket: { name: 'Speeding Ticket', r: 2, price: 120, d: 'The faster you go, the harder you hit', ap(S, n) { S.momentum += .018 * n; } },
  clock: { name: 'Alarm Clock', r: 2, price: 120, d: 'Rings every 20 s and freezes foes near you', ap(S, n) { S.ring += n; } },
  slipper: { name: 'Glass Slipper', r: 2, price: 120, d: '+45% damage, -30 max health', ap(S, n) { S.dmg += .45 * n; S.maxHp -= 30 * n; } },
  globe: { name: 'Snow Globe', r: 2, price: 130, d: 'A cold snap slows and hurts foes every 14 s', ap(S, n) { S.globe += n; } },
  remover: { name: 'Stain Remover', r: 2, price: 130, d: 'Wipes out foes with less than 12% health', ap(S, n) { S.exec = 1 - pow(.88, n); } },
  /* gold thread */
  phoenix: { name: 'Phoenix Thread', r: 3, d: 'Get back up once with 60% health', ap() {} },
  bag: { name: 'Bottomless Bag', r: 3, d: '+2.5% damage for every item you carry', ap(S, n) { let c = 0; for (const k in Run.items) c += Run.items[k]; S.dmg += .025 * c * n; } },
  iron: { name: 'Golden Iron', r: 3, price: 150, d: 'A golden shockwave every 30 knockouts', ap(S, n) { S.gwave += n; } },
  panic: { name: 'Big Red Button', r: 3, price: 150, d: 'Below 30% health it blasts everything away, once every 40 s', ap(S, n) { S.panic += n; } },
  disco: { name: 'Disco Ball', r: 3, price: 160, d: 'Every 14 s, foes near you have to dance', ap(S, n) { S.disco += n; } },
  clover: { name: 'Golden Clover', r: 3, price: 160, d: '+55 luck, for much better rarities', ap(S, n) { S.luck += 55 * n; } },
  mitten: { name: 'Midas Mitten', r: 3, price: 170, d: '7% of the foes you beat burst into coins', ap(S, n) { S.midas += .07 * n; } },
  twin: { name: 'Long-Lost Twin', r: 3, price: 180, d: '+1 projectile for every weapon', ap(S, n) { S.count += n; } },
  carbon: { name: 'Carbon Copy', r: 3, price: 190, d: '15% chance for a weapon to fire twice', ap(S, n) { S.echo += .15 * n; } },
  hole: { name: 'Sock Black Hole', r: 3, price: 200, d: 'Every 14 s it swallows a crowd, then spits it out', ap(S, n) { S.hole += n; } }
};
const IID = Object.keys(ITEMS);
/** What every stat is before anything touches it. */
const PLAIN = {
  move: 1, slide: 1, jumps: 0, jump: 1, dmg: 1, haste: 1, count: 0, size: 1, crit: .05, critD: 1.8, luck: 0, magnet: 1, regen: .5, armor: 0, gold: 1, xp: 1, slideDmg: 1, giant: 1, curse: 1, swarm: 1, deal: 1,
  thorns: 0, moth: 0, burnP: 0, stickP: 0, chillP: 0, soft: 0, shuffle: 0, boomP: 0, vamp: 0, momentum: 0, gwave: 0, disco: 0, dodge: 0, soak: 0, first: 0, near: 0, far: 0, dice: 0, exec: 0, popP: 0, lvHeal: 0, coffee: 0, bath: 0, mend: 0, rich: 0, groove: 0,
  marble: 0, wade: 0, itch: 0, brolly: 0, gust: 0, cord: 0, lava: 0, ring: 0, globe: 0, panic: 0, midas: 0, echo: 0, hole: 0
};

/* ---------- item triggers ---------- */
const Items = {
  danceT: 0, danceCd: 0, softCd: 0, walk: 0, kills: 0, turbo: 0, dirty: false, pow: 1, fast: 1, buzz: 0, calm: 0, beat: 0, bathN: 0, itchT: 0, cordT: 0, ringT: 0, globeT: 0, holeT: 0, panicT: 0, holes: [],   // pow and fast: the part of your strength that changes from moment to moment
  reset() {
    Object.assign(this, { danceT: 0, danceCd: 6, softCd: 0, walk: 0, kills: 0, turbo: 0, lastDist: 0, dirty: true, pow: 1, fast: 1, buzz: 0, calm: 9, beat: 0, bathN: 0, itchT: 0, cordT: 1, ringT: 8, globeT: 6, holeT: 5, panicT: 0 }); this.holes.length = 0;
  },
  update(dt) {
    const L = Run.level;
    this.pow = S.rich ? 1 + min(.4, Run.coins / 1000) * S.rich : 1; if (this.buzz > 0) { this.buzz -= dt; if (chance(dt * 9)) Fx.puff(P.x + rnd(-.4, .4), P.y + 2.2, P.z + rnd(-.4, .4), 0, 1.6, 0, 0xfff1dc, .1, .35, .5, .7); }
    if (S.groove) this.beat = clamp01(this.beat + (P.speed() > 4 ? dt / 6 : -dt / 1.2)); this.fast = 1 + (this.buzz > 0 ? S.coffee : 0) + S.groove * this.beat;
    if (S.disco) { if (this.danceT > 0) { this.danceT -= dt; if (chance(dt * 26)) { const a = rnd(TAU), r = rnd(3, 13), x = P.x + cos(a) * r, z = P.z + sin(a) * r; Fx.puff(x, T.height(x, z) + rnd(.5, 3), z, 0, 1, 0, pick([0xff5c9e, 0x5ff0c8, 0xffe14d, 0x7a8bff]), .3, .8, .5, .8, 2, .8); } } else { this.danceCd -= dt; if (this.danceCd <= 0 && Grid.nearest(P.x, P.z, 12) >= 0) { this.danceT = 2.2 + .5 * S.disco; this.danceCd = max(5, 15 - S.disco); Sfx.play('disco', .7); Fx.label('BOOGIE!', P.x, P.y + 3, P.z, 0xff8ad0, .8); } } }
    if (S.soft && this.softCd > 0) this.softCd -= dt; if (this.turbo > 0) this.turbo -= dt; if (this.panicT > 0) this.panicT -= dt;
    if (S.shuffle) { this.walk += P.dist - this.lastDist; if (this.walk > 16) { this.walk = 0; this.sparks(2 + S.shuffle, 13, 26 + L * 3, .4, .35); } } this.lastDist = P.dist;
    if (S.cord && (this.cordT -= dt) <= 0) { this.cordT = 2.5; if (!this.sparks(2 + S.cord, 14, 20 + L * 3.4, 1.8, .45)) this.cordT = .3; }
    this.calm += dt; if (S.mend && this.calm > 5 && P.hp < S.maxHp && P.hp > 0) { P.hp = min(S.maxHp, P.hp + S.maxHp * S.mend * dt); if (chance(dt * 5)) Fx.puff(P.x + rnd(-.5, .5), P.y + rnd(.4, 1.6), P.z + rnd(-.5, .5), 0, 1.4, 0, 0x6bf58a, .1, .2, .6, .9, 2, .5); }
    if (S.itch && (this.itchT -= dt) <= 0) { this.itchT = .5; const R = 4.3 * sqrt(S.size), n = Grid.circle(P.x, P.z, R, P.y, 3); for (let k = 0; k < n; k++) { const e = Grid.out[k]; Combat.hit(e, (4 + L * .75) * S.itch, -1, 0, 0, { noCrit: 1 }); if (chance(.3)) Fx.puff(E.x[e], E.y[e] + E.h[e] * .6, E.z[e], rnd(-1, 1), 1.5, rnd(-1, 1), 0xc6f26a, .12, .3, .35, .8); } }
    if (S.ring && (this.ringT -= dt) <= 0) { if (Grid.nearest(P.x, P.z, 9) < 0) this.ringT = .3; else { this.ringT = max(8, 22 - 2 * S.ring); const R = 14 + S.ring, n = Grid.circle(P.x, P.z, R); for (let k = 0; k < n; k++) { const e = Grid.out[k]; E.stun[e] = max(E.stun[e], 1.6 + .4 * S.ring); } Sfx.play('ring', .7); Fx.label('WAKE UP!', P.x, P.y + 3, P.z, 0xffe14d, .75); for (const q of [0, .12]) Fx.waves.push({ x: P.x, z: P.z, r0: .5, r: R * (1 - q), t: .5, T: .5, hex: 0xffe14d, y: P.y }); } }
    if (S.globe && (this.globeT -= dt) <= 0) { if (Grid.nearest(P.x, P.z, 10) < 0) this.globeT = .3; else { this.globeT = max(6, 15 - S.globe); const R = 13 * sqrt(S.size), n = Grid.circle(P.x, P.z, R); for (let k = 0; k < n; k++) { const e = Grid.out[k]; E.slow[e] = 4.5; Combat.hit(e, 16 + L * 4 * S.globe, -1); } Sfx.play('freeze', .7); Fx.waves.push({ x: P.x, z: P.z, r0: .5, r: R, t: .55, T: .55, hex: 0xaee9ff, y: P.y }); for (let k = 0; k < 26 * Quality.fx; k++) { const a = rnd(TAU), r = R * sqrt(Math.random()), x = P.x + cos(a) * r, z = P.z + sin(a) * r; Fx.puff(x, T.height(x, z) + rnd(2, 5), z, 0, -3, 0, 0xffffff, .14, .1, 1, .95, 0, .3, .4); } } }
    if (S.hole && (this.holeT -= dt) <= 0) { const m = Grid.closest(P.x, P.z, 15, 40); if (!m) this.holeT = .4; else { this.holeT = max(6, 15 - S.hole); const e = Grid.out[m >> 1]; this.holes.push({ x: E.x[e], z: E.z[e], y: T.height(E.x[e], E.z[e]), t: 0 }); Sfx.play('hole', .8); } }
    for (let i = this.holes.length - 1; i >= 0; i--) {
      const h = this.holes[i]; h.t += dt; const k = h.t / 1.7, R = 7.5; if (k >= 1) { this.holes.splice(i, 1); Combat.blast(h.x, h.y, h.z, 5 * S.size, (50 + L * 11) * (.6 + .4 * S.hole), 0xb06bff, 0, -1, 'gong'); continue; }
      const g = min(1, k * 6); Fx.mark(4, h.x, h.z, 3.6 * g, 0x0a0418, 1, h.t * 5); Fx.mark(3, h.x, h.z, R * g * (1 - k * .5), 0xb06bff, .9, k); for (let q = 0; q < 3; q++) { const a = Clock.t * 9 + q * TAU / 3, r = R * (1 - (Clock.t * 1.7 + q / 3) % 1); Fx.puff(h.x + cos(a) * r, h.y + .5 + r * .1, h.z + sin(a) * r, -cos(a) * 9, 0, -sin(a) * 9, 0xd9a8ff, .2, .08, .22, .9, 2, .7); }
      const n = Grid.circle(h.x, h.z, R, h.y, 5); for (let q = 0; q < n; q++) { const e = Grid.out[q]; if (FOES[E.ty[e]].boss) continue; const dx = h.x - E.x[e], dz = h.z - E.z[e], l = hypot(dx, dz) || .1; E.kx[e] = dx / l * min(15, l * 7); E.kz[e] = dz / l * min(15, l * 7); E.stun[e] = max(E.stun[e], .1); }
    }
  },
  /** Lightning from the sock to the nearest few. */
  sparks(k, R, dmg, y, vol) { const m = Grid.closest(P.x, P.z, R, k), l = []; for (let i = 0; i < m; i++) l.push(Grid.out[i]); for (const e of l) { Arms.bolt(P.x, P.y + y, P.z, E.x[e], E.y[e] + .6, E.z[e], 0xffe14d); Combat.hit(e, dmg, -1); } if (m) Sfx.play('zap', vol, 1.4); return m; },
  /** Blow foes outward. */
  gale(R, push, dmg, hex) { const n = Grid.circle(P.x, P.z, R, P.y, 4); for (let k = 0; k < n; k++) { const e = Grid.out[k], dx = E.x[e] - P.x, dz = E.z[e] - P.z, l = hypot(dx, dz) || 1; Combat.hit(e, dmg, -1, dx / l * push, dz / l * push, { noCrit: 1 }); if (light(e)) { E.air[e] = 1; E.vy[e] = 5; } } Fx.waves.push({ x: P.x, z: P.z, r0: .5, r: R, t: .35, T: .35, hex, y: P.y }); for (let k = 0; k < 12 * Quality.fx; k++) { const a = rnd(TAU); Fx.puff(P.x + cos(a), P.y + rnd(.3, 1.4), P.z + sin(a), cos(a) * R * 2.6, rnd(0, 2), sin(a) * R * 2.6, 0xffffff, .25, .7, .4, .6); } },
  levelUp() { if (S.lvHeal) Combat.heal(S.maxHp * S.lvHeal); if (S.coffee) this.buzz = 7; },
  landed(fall) { if (S.marble && fall > 6) { Combat.blast(P.x, P.y, P.z, 3.2 * S.size, (16 + Run.level * 3) * S.marble, 0xffffff, 0, -1, 'bowl'); Fx.burst(P.x, P.y + .3, P.z, [0xff5c9e, 0x5fb8ff, 0xffe14d, 0x7ad9a0], 8, 8, .8, 6); } },
  onHit(i, d) {
    if (S.burnP && E.burn[i] <= 0 && Math.random() < S.burnP) { E.burn[i] = 3; E.burnD[i] = d * .45 * (1 + S.burnP); }
    if (S.stickP && Math.random() < S.stickP) { E.stun[i] = max(E.stun[i], E.el[i] ? .4 : 1.2); Fx.puff(E.x[i], E.y[i] + .3, E.z[i], 0, .4, 0, 0xff8ad0, .3, .8, .4, .8); }
    if (S.chillP && E.slow[i] < 1 && Math.random() < S.chillP) { E.slow[i] = 2.6; Fx.puff(E.x[i], E.y[i] + E.h[i] * .6, E.z[i], 0, .6, 0, 0xaee9ff, .3, .9, .4, .9, 2, .4); }
    if (S.vamp && Math.random() < S.vamp) Combat.heal(1, false);
  },
  onKill(i, x, y, z) {
    if (S.boomP && Math.random() < S.boomP) Combat.blast(x, y, z, 3.1 * S.size, 24 + Run.level * 4, 0x9ff0ff, rnd(.08, .2), -1, 'pop');
    if (S.lava && E.burn[i] > -.2 && E.burnD[i] > 0) { E.burnD[i] = 0; Combat.later.push({ x, y, z, r: 2.6 * S.size, dmg: (16 + Run.level * 3) * (.7 + .3 * S.lava), hex: 0xff7a1f, t: rnd(.06, .16), src: -1, sfx: 'pop', burn: 1 }); }
    if (S.gwave && ++this.kills >= max(12, 34 - 4 * S.gwave)) { this.kills = 0; Combat.blast(P.x, P.y, P.z, 9 * S.size, 45 + Run.level * 9, 0xffd23f, .02, -1, 'gong'); }
    if (S.bath && ++this.bathN >= 20) { this.bathN = 0; Combat.heal(3 * S.bath); }
    if (S.midas && Math.random() < S.midas) { Fx.burst(x, y + .6, z, [0xffcf33, 0xffe88a], 6, 6, .9, 9); for (let k = 0; k < 3; k++) Drops.add(1, 1 + floor(Run.t / 240), x, y, z, 1.6); Sfx.at('coin', x, z, .5); }
  },
  /** After a hit that got through. */
  onHurt() {
    this.calm = 0; if (S.gust) { this.gale(5.5 + S.gust, 24, 8 + Run.level * 2 * S.gust, 0xe9fbff); Sfx.play('whoosh', .8, .8); }
    if (S.panic && this.panicT <= 0 && P.hp > 0 && P.hp < S.maxHp * .3) { this.panicT = 40; P.inv = 1.6; this.gale(12, 26, (70 + Run.level * 12) * S.panic, 0xff3f55); Fx.boom(P.x, P.y, P.z, 11, 0xff3f55); Cam.addShake(.6); Sfx.play('gong', 1); Fx.label('NOPE!', P.x, P.y + 3, P.z, 0xff5a5f, 1, 1.4); }
  },
  dodge() { if (!S.dodge || Math.random() > min(.6, S.dodge)) return false; P.inv = .35; Fx.label('MISSED!', P.x, P.y + 2.8, P.z, 0xffffff, .55); Fx.puff(P.x, P.y + 1, P.z, 0, 0, 0, 0xffffff, .5, 1.6, .25, .7, 1, .3); Sfx.play('whoosh', .5, 1.5); return true; },
  block() { if (!S.soft || this.softCd > 0) return false; this.softCd = S.soft; Fx.label('BLOCKED!', P.x, P.y + 2.8, P.z, 0x9ff0ff, .65); Fx.puff(P.x, P.y + 1, P.z, 0, 0, 0, 0x9ff0ff, .8, 2.2, .35, .8, 1, .5); Sfx.play('block', .8); return true; },
  revive() { if (!Run.items.phoenix) return false; Run.items.phoenix--; Run.stats(); Sfx.play('revive', .8); P.hp = S.maxHp * .6; P.inv = 2.5; Combat.blast(P.x, P.y, P.z, 11, 200 + Run.level * 20, 0xff9f43, .01, -1, 'gong'); Fx.label('PHOENIX THREAD!', P.x, P.y + 3, P.z, 0xffc62b, .8, 1.8); this.dirty = true; return true; }
};
