/* ---------------------------------------------------------------
   RUN: stats, passives, items, upgrades, drops
   --------------------------------------------------------------- */
const RAR = [
  { name: 'Cotton', col: '#cfd4e6', hex: 0xcfd4e6, k: 1, w: 100, lk: 1e9 },
  { name: 'Denim', col: '#5aa2ff', hex: 0x5aa2ff, k: 1.5, w: 34, lk: 62 },
  { name: 'Velvet', col: '#c86bff', hex: 0xc86bff, k: 2.2, w: 10, lk: 36 },
  { name: 'Gold thread', col: '#ffc62b', hex: 0xffc62b, k: 3.6, w: 2.4, lk: 22 }
];
function rollRarity(bonus = 0) {
  const L = max(0, S.luck + bonus), w = RAR.map((r, i) => i ? r.w * (1 + L / r.lk) : r.w); let q = rnd(w[0] + w[1] + w[2] + w[3]);
  for (let i = 0; i < 4; i++) { q -= w[i]; if (q <= 0) return i; } return 0;
}

/** base: what a sock always has. up: what it gains per level. size: how big it is, for looks and for getting hit. tall: its height, hat included. */
const HEROES = {
  tubbs: { name: 'Tubbs McStripe', role: 'Retired gym sock', weapon: 'duck', hp: 110, price: 0, pass: 'Second Wind', passD: '+1.2% move speed and +4% slide damage per level', up(S, l) { S.move *= 1 + .012 * l; S.slideDmg *= 1 + .04 * l; } },
  purl: { name: 'Nana Purl', role: 'Knitwear, knows karate', weapon: 'needle', hp: 90, price: 100, pass: 'Purl Precision', passD: '+1% crit chance per level', up(S, l) { S.crit += .01 * l; } },
  toeford: { name: 'Prof. Toeford', role: 'Toe sock, five PhDs', weapon: 'zap', hp: 90, price: 250, pass: 'Overclocked', passD: '+1.4% attack speed per level', up(S, l) { S.haste *= 1 + .014 * l; } },
  nick: { name: 'Nick Stuffings', role: 'Works one night a year', weapon: 'gift', hp: 120, price: 400, pass: 'Stocking Stuffer', passD: '+2 luck and +0.8% size per level', up(S, l) { S.luck += 2 * l; S.size *= 1 + .008 * l; } },
  cash: { name: 'Cash Mere', role: 'Cashmere, old money', weapon: 'coins', hp: 95, price: 300, tall: 2.9, pass: 'Compound Interest', passD: '+3% coins and +1% damage per level', up(S, l) { S.gold *= 1 + .03 * l; S.dmg *= 1 + .01 * l; } },
  fishnet: { name: "Cap'n Fishnet", role: 'Fishnet stocking, lost at sea', weapon: 'anchor', hp: 130, price: 350, tall: 2.85, pass: 'Sea Legs', passD: '+1.2 armor and +1% attack size per level', up(S, l) { S.armor += 1.2 * l; S.size *= 1 + .01 * l; } },
  malone: { name: 'Ankles Malone', role: 'No-show sock, private eye', weapon: 'lens', hp: 90, price: 450, size: .84, tall: 2.65, pass: 'Low Profile', passD: 'Harder to hit, and +0.7% dodge chance per level', base(S) { S.dodge = .1; }, up(S, l) { S.dodge += .007 * l; } },
  tabi: { name: 'Tabi Twotoe', role: 'Split-toe ninja, silent but fluffy', weapon: 'star', hp: 85, price: 550, pass: 'Shadow Step', passD: 'One extra jump, +1% move speed and +0.6% crit per level', base(S) { S.jumps = 1; }, up(S, l) { S.move *= 1 + .01 * l; S.crit += .006 * l; } },
  jazz: { name: 'Jazz Legwarmer', role: 'Leg warmer, stuck in 1984', weapon: 'boombox', hp: 100, price: 650, tall: 2.6, pass: 'Feel the Burn', passD: 'Attack speed builds while you keep moving, up to +25% and +0.8% per level', base(S) { S.groove = .25; }, up(S, l) { S.groove += .008 * l; } },
  bootie: { name: 'Baby Bootie', role: 'Three weeks old, already furious', weapon: 'bubble', hp: 70, price: 750, size: .74, tall: 2.6, grow: .011, pass: 'Growth Spurt', passD: 'Grows every level: +2% XP and +2 more max health', up(S, l) { S.xp *= 1 + .02 * l; S.maxHp += 2 * l; } }
};
const PASSIVES = {
  starch: { name: 'Extra Starch', stat: 'Damage', per: .12, f: v => `+${round(v * 100)}% damage`, ap(S, v) { S.dmg += v; } },
  spin: { name: 'Spin Cycle', stat: 'Attack speed', per: .1, f: v => `+${round(v * 100)}% attack speed`, ap(S, v) { S.haste += v; } },
  pair: { name: 'Matching Pair', stat: 'Projectiles', per: 1, count: 1, f: v => `+${v} projectile${v > 1 ? 's' : ''} for every weapon`, ap(S, v) { S.count += v; } },
  stretch: { name: 'Stretch Fabric', stat: 'Size', per: .1, f: v => `+${round(v * 100)}% attack size`, ap(S, v) { S.size += v; } },
  crease: { name: 'Sharp Crease', stat: 'Critical hits', per: .08, f: v => `+${round(v * 100)}% critical chance`, ap(S, v) { S.crit += v; S.critD += v * .8; } },
  penny: { name: 'Pocket Penny', stat: 'Luck', per: 9, f: v => `+${round(v)} luck, for better rarities`, ap(S, v) { S.luck += v; } },
  soles: { name: 'Slick Soles', stat: 'Move speed', per: .075, f: v => `+${round(v * 100)}% move and slide speed`, ap(S, v) { S.move += v; S.slide += v * .5; } },
  lint: { name: 'Lint Trap', stat: 'Magnet', per: .32, f: v => `+${round(v * 100)}% pickup range, +${round(v * 16)}% XP`, ap(S, v) { S.magnet += v; S.xp += v * .16; } }
};
const PID = Object.keys(PASSIVES);

const WPRICE = { gift: 120, trap: 140, hanger: 160, coins: 160, star: 180, steam: 200, anchor: 200, glove: 200, lens: 220, twist: 240, bubble: 240, boombox: 260, roller: 280 };

const Run = {
  t: 0, level: 1, xp: 0, need: 6, coins: 0, kills: 0, dmg: 0, taken: 0, over: true, items: {}, pas: [], chests: 0, deals: [], bosses: 0, boss: 0, final: false, rerolls: 2, slideSrc: { dealt: 0 }, pending: 0, slideAcc: 0,
  reset(hero, level) {
    Object.assign(this, { t: 0, level: 1, xp: 0, need: this.needFor(1), coins: 0, kills: 0, dmg: 0, taken: 0, over: false, items: {}, pas: [], chests: 0, deals: [], dealN: [], bosses: 0, boss: 0, bossTok: 0, final: false, rerolls: 2, slideSrc: { dealt: 0 }, pending: 0, hero, lv: level, tokens: 0, picked: [], found: [], hits: {}, by: '' });
    Combat.dps = Combat.dmg0 = 0; Arms.list = [makeWeapon(HEROES[hero].weapon)]; Items.reset(); this.stats(); P.hp = S.maxHp;
  },
  needFor: l => floor(2 + l * 2.5 + pow(l, 1.95) * .54),
  /** Rebuild every derived stat from hero, passives, items and shrine deals. */
  stats() {
    const h = HEROES[this.hero || 'tubbs'], old = S.maxHp || h.hp;
    Object.assign(S, PLAIN, { maxHp: h.hp }); if (h.base) h.base(S);
    for (const p of this.pas) PASSIVES[p.id].ap(S, p.v); for (const k in this.items) if (this.items[k]) ITEMS[k].ap(S, this.items[k]); for (const d of this.deals) d(S);
    h.up(S, this.level - 1); P.size = min(1.18, (h.size || 1) + (h.grow || 0) * (this.level - 1)); S.maxHp += 3 * (this.level - 1); S.maxHp = max(20, round(S.maxHp)); if (P.hp > 0 && S.maxHp > old && this.t > 0) P.hp += S.maxHp - old; P.hp = min(P.hp, S.maxHp);
  },
  gainXp(v) { this.xp += v * S.xp; while (this.xp >= this.need) { this.xp -= this.need; this.level++; this.need = this.needFor(this.level); this.pending++; this.stats(); Items.levelUp(); } },
  addItem(id) { this.items[id] = (this.items[id] || 0) + 1; if (!this.found.includes(id)) this.found.push(id); this.stats(); if (id === 'button') Combat.heal(25); Items.dirty = true; }
};

/* ---------- things on the ground ---------- */
const Drops = {
  N: 320, a: null, live: 0,
  init() {
    this.a = Array.from({ length: this.N }, () => ({ on: false, k: 0, v: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, pull: 0, ph: 0 }));
    this.pBtn = new Pool(WeaponGeo.button(), this.N, objMat(), { order: 2 }); this.pCoin = new Pool(WeaponGeo.coin(), 160, objMat(), { order: 2 });
    this.pPow = {}; for (const k of ['patch', 'vac', 'bomb', 'turbo']) this.pPow[k] = new Pool(PropGeo['pow_' + k](), 12, objMat(), { order: 2 });
  },
  clear() { for (const d of this.a) d.on = false; this.live = 0; },
  add(k, v, x, y, z, burst = 1) {
    let free = null, same = null, n = 0; for (const d of this.a) { if (!d.on) { free = free || d; } else { n++; if (d.k === k && k < 2 && !d.pull && (!same || Math.random() < .1)) same = d; } }
    if ((n > 250 || !free) && same) { same.v += v; return same; } if (!free) return null;
    const a = rnd(TAU), s = rnd(1.5, 4) * burst; Object.assign(free, { on: true, k, v, x, y: y + .5, z, vx: cos(a) * s, vy: rnd(4, 7), vz: sin(a) * s, t: 0, pull: 0, ph: rnd(TAU) }); return free;
  },
  from(i, f, el) {
    const x = E.x[i], y = E.y[i], z = E.z[i], m = Run.t / 60; this.add(0, f.xp * (el ? 14 : 1), x, y, z);
    if (el) { for (let k = 0; k < 7; k++) this.add(1, 1 + floor(m / 2.5), x, y, z, 1.8); if (chance(.35)) this.add(2, 0, x, y, z); }
    else if (chance(.15 / (1 + m * .45))) this.add(1, 1 + floor(m / 3), x, y, z);
    const lk = 1 + S.luck / 150, r = Math.random() / lk, hurt = 1 + 4 * (1 - P.hp / S.maxHp) * (m < 6 ? 1.5 : 1); if (Math.random() < .0032 * hurt * lk * (m < 3 ? 2 : 1)) this.add(2, 0, x, y, z); else if (r < .0018) this.add(3, 0, x, y, z); else if (r < .0032) this.add(4, 0, x, y, z); else if (r < .0050) this.add(5, 0, x, y, z);
  },
  vacuum() { for (const d of this.a) if (d.on && d.k < 2) d.pull = max(d.pull, .01); },
  update(dt) {
    this.pBtn.begin(); this.pCoin.begin(); for (const k in this.pPow) this.pPow[k].begin(); const R = 4.6 * S.magnet, t = Clock.t, young = Run.level < 4; let live = 0;
    for (const d of this.a) if (d.on) {
      live++; d.t += dt; const dx = P.x - d.x, dz = P.z - d.z, dy = P.y + .8 - d.y, q = dx * dx + dz * dz;
      if (!d.pull && d.t > .25 && q < (d.k > 1 ? 4 : R * R) && abs(dy) < 6) d.pull = .01;
      if (d.pull) { d.pull += dt; const l = sqrt(q + dy * dy) || .01, v = 7 + d.pull * 46 + P.speed(); d.x += dx / l * min(l, v * dt); d.y += dy / l * min(l, v * dt); d.z += dz / l * min(l, v * dt); if (l < .75) { this.take(d); continue; } }
      else if (d.vy !== 0 || d.vx !== 0) { d.vy -= 22 * dt; d.x += d.vx * dt; d.z += d.vz * dt; d.y += d.vy * dt; const g = T.ground(d.x, d.z, d.y + .5, .6) + .45; if (d.y < g) { d.y = g; if (abs(d.vy) < 3) d.vx = d.vy = d.vz = 0; else { d.vy *= -.35; d.vx *= .5; d.vz *= .5; } } }
      else if (d.k < 2 && q < (young ? 900 : 210) && abs(dy) < (young ? 14 : 5)) { const l = sqrt(q), v = (young ? 10 : 1.7) * dt / l; d.x += dx * v; d.z += dz * v; d.y = T.ground(d.x, d.z, d.y + .5, .8) + .45; }   // static cling: loose buttons drift towards you, and hurry over for the first few levels
      const y = d.y + (d.pull ? 0 : sin(t * 3 + d.ph) * .1);
      if (d.k === 0) { const c = d.v < 4 ? 0x5fb8ff : d.v < 16 ? 0x63e06b : d.v < 70 ? 0xff6fae : 0xffd23f; this.pBtn.put(d.x, y, d.z, t * 2.6 + d.ph, d.v < 4 ? .74 : d.v < 16 ? .95 : 1.25, c, .12); }
      else if (d.k === 1) this.pCoin.put(d.x, y, d.z, t * 3.4 + d.ph, .85, 0xffffff, .08);
      else { const n = ['patch', 'vac', 'bomb', 'turbo'][d.k - 2]; this.pPow[n].put(d.x, y + .3, d.z, t * 1.8, 1.15, 0xffffff, .1 + .1 * sin(t * 6)); Fx.mark(5, d.x, d.z, 1.5, [0xff5c7a, 0x5fb8ff, 0xffa03c, 0x5ff0c8][d.k - 2], .7); }
    }
    this.live = live; this.pBtn.end(); this.pCoin.end(); for (const k in this.pPow) this.pPow[k].end();
  },
  take(d) {
    d.on = false;
    if (d.k === 0) { Run.gainXp(d.v); Sfx.xp(); Fx.puff(P.x, P.y + 1, P.z, 0, 1, 0, 0x9fdcff, .2, .7, .2, .5, 2, .8); }
    else if (d.k === 1) { Run.coins += d.v * S.gold; Sfx.play('coin', .4, rnd(.96, 1.08)); }
    else if (d.k === 2) { Combat.heal(S.maxHp * .3); Sfx.play('heal', .8); Fx.label('PATCHED UP!', P.x, P.y + 3, P.z, 0x6bf58a, .6); }
    else if (d.k === 3) { this.vacuum(); Sfx.play('vac', .8); Fx.label('VACUUM!', P.x, P.y + 3, P.z, 0x8fd0ff, .75); }
    else if (d.k === 4) { Sfx.play('gong', .9); Cam.addShake(.5); Fx.label('COLOR BOMB!', P.x, P.y + 3, P.z, 0xffa03c, .8); Fx.boom(P.x, P.y, P.z, 16, 0xff9f43); Fx.burst(P.x, P.y + 1, P.z, [0xff4d5e, 0xffe14d, 0x5fd35f, 0x36b7ff, 0xc86bff], 40, 18, 1.3, 14); for (let i = 0; i < E.hi; i++) if (E.st[i] === 1 && hypot(E.x[i] - P.x, E.z[i] - P.z) < 34) Combat.hit(i, 60 + Run.level * 22, -1, (E.x[i] - P.x) * .8, (E.z[i] - P.z) * .8, { noCrit: 1 }); }
    else { Items.turbo = 7; Sfx.play('turbo', .8); Fx.label('TURBO!', P.x, P.y + 3, P.z, 0x5ff0c8, .8); }
  }
};

/* ---------- level-up choices ---------- */
const Upgrades = {
  /** Three distinct offers, weighted, with a rarity each. */
  roll(n = 3, bonus = 0) {
    const pool = [], own = Arms.list, full = own.length >= 4, pf = Run.pas.length >= 4;
    for (const w of own) pool.push({ k: 'wup', id: w.id, w: 1.25 });
    if (!full) for (const id of WID) if (Save.data.weapons.includes(id) && !own.some(w => w.id === id)) pool.push({ k: 'wnew', id, w: Run.level < 6 ? 1.5 : 1.15 });
    for (const p of Run.pas) pool.push({ k: 'pup', id: p.id, w: p.id === 'pair' ? .42 : 1.05 });
    if (!pf) for (const id of PID) if (!Run.pas.some(p => p.id === id)) pool.push({ k: 'pnew', id, w: id === 'pair' ? .5 : .75 });
    const out = []; while (out.length < n && pool.length) { let s = 0; for (const p of pool) s += p.w; let q = rnd(s), i = 0; while ((q -= pool[i].w) > 0 && i < pool.length - 1) i++; out.push(this.fill(pool.splice(i, 1)[0], bonus)); }
    if (!full && Run.level <= 3 && !out.some(o => o.k === 'wnew')) { const c = WID.filter(id => Save.data.weapons.includes(id) && !own.some(w => w.id === id) && !out.some(o => o.id === id)); if (c.length) out[out.length - 1] = this.fill({ k: 'wnew', id: pick(c) }, bonus); }
    return out;
  },
  fill(o, bonus) {
    let r = o.r = rollRarity(bonus); const k = RAR[r].k;
    if (o.k === 'wnew') { const w = WEAPONS[o.id]; o.r = r = 0; o.name = w.name; o.tag = 'New weapon'; o.lines = [w.desc]; o.kind = w.kind; }
    else if (o.k === 'wup') {
      const w = WEAPONS[o.id], cur = Arms.list.find(a => a.id === o.id), n = [1, 2, 2, 3][r], ch = []; o.name = w.name; o.tag = 'Level ' + cur.lv + ' → ' + (cur.lv + 1); o.kind = w.kind; const bag = Object.keys(w.ups).map(x => [x, w.ups[x] * (r === 0 && x === 'n' ? .35 : 1)]);
      while (ch.length < n && bag.length) { let s = 0; for (const b of bag) s += b[1]; let q = rnd(s), i = 0; while ((q -= bag[i][1]) > 0 && i < bag.length - 1) i++; ch.push(bag.splice(i, 1)[0][0]); }
      o.ch = ch.map(x => [x, x === 'n' ? (r > 2 ? 2 : 1) * (w.ns || 1) : x === 'x' ? (w.xs ? +(w.xs * k).toFixed(2) : ceil(k * .9)) : (x === 'dmg' ? .2 : .12) * k]); o.lines = this.diff(o).map(([a, b, c]) => `${a} ${b} → ${c}`);
    } else {
      const p = PASSIVES[o.id], cur = Run.pas.find(a => a.id === o.id); if (p.count && r < 1) o.r = r = 1; o.v = p.count ? (r > 2 ? 2 : 1) : p.per * RAR[r].k; o.name = p.name; o.tag = cur ? 'Level ' + cur.lv + ' → ' + (cur.lv + 1) : 'New passive'; o.kind = p.stat; o.lines = [p.f(o.v)];
    }
    return o;
  },
  /** What a card changes, as [label, now, after]. */
  diff(o) {
    const pc = v => round(v * 100) + '%';
    if (o.k === 'wup') {
      const w = Arms.list.find(a => a.id === o.id), a = { ...w, m: { ...w.m } }, W = WEAPONS[o.id], xf = W.xf || (v => v), f = (x, q) => Arms.num(q, x), row = (n, x, g = v => v) => [n, g(f(x, w)), g(f(x, a))]; for (const [x, v] of o.ch) a.m[x] += v;
      return o.ch.map(([x]) => x === 'dmg' ? row('Damage', 'dmg', v => round(v * S.dmg)) : x === 'n' ? row(W.many, 'n') : x === 'rate' ? (W.rl ? [W.rl, pc(w.m.rate * S.haste), pc(a.m.rate * S.haste)] : ['Fires every', f('cd', w).toFixed(2), f('cd', a).toFixed(2) + ' s']) : x === 'area' ? row(W.al || 'Size', 'area', pc) : row(W.xl, 'x', xf));
    }
    if (o.k === 'wnew') return [];
    const T1 = { ...S }; PASSIVES[o.id].ap(T1, o.v); const r = { starch: [['Damage', 'dmg']], spin: [['Attack speed', 'haste']], pair: [['Extra projectiles', 'count', v => '+' + v]], stretch: [['Attack size', 'size']], crease: [['Crit chance', 'crit'], ['Crit damage', 'critD']], penny: [['Luck', 'luck', round]], soles: [['Move speed', 'move'], ['Slide speed', 'slide']], lint: [['Pickup range', 'magnet'], ['XP gained', 'xp']] }[o.id];
    return r.map(([n, k, f = pc]) => [n, f(S[k]), f(T1[k])]);
  },
  take(o) {
    if (o.k === 'wnew') Arms.list.push(makeWeapon(o.id));
    else if (o.k === 'wup') { const w = Arms.list.find(a => a.id === o.id); w.lv++; for (const [x, v] of o.ch) w.m[x] += v; }
    else { let p = Run.pas.find(a => a.id === o.id); if (!p) Run.pas.push(p = { id: o.id, lv: 0, v: 0 }); p.lv++; p.v += o.v; }
    Run.stats();
  }
};
