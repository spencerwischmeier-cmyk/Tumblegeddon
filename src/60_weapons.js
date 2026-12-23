/* ---------------------------------------------------------------
   WEAPONS: twenty of them, each with its own way of hitting things
   base: dmg, cd (seconds), n (how many), r (reach or radius), x (its special number)
   ups: what an upgrade may raise, and how often. many, xl, rl, al: what the cards call n, x, rate and area
   xs: how much x grows per step (a whole number of its own if missing), xf: how x is written, ns: how many "one more" means
   --------------------------------------------------------------- */
const secs = v => +v.toFixed(1) + ' s';
const WEAPONS = {
  duck: { name: 'Ricochet Ducky', kind: 'Bounces', desc: 'A rubber duck that bounces from foe to foe.', col: 0xffd91f, base: { dmg: 11, cd: 1.35, n: 1, r: 1, x: 3 }, many: 'Ducks', xl: 'Bounces', ups: { dmg: 3, n: 1.3, rate: 2, x: 2.4 } },
  needle: { name: 'Knitting Needles', kind: 'Pierces', desc: 'Fast needles that go straight through a crowd.', col: 0xff4f8f, base: { dmg: 12, cd: 1.0, n: 1, r: 1, x: 3 }, many: 'Needles', xl: 'Pierces', ups: { dmg: 3, n: 1.6, rate: 2.2, x: 2 } },
  zap: { name: 'Static Cling', kind: 'Chains', desc: 'Lightning that jumps between nearby foes.', col: 0x8fe9ff, base: { dmg: 13, cd: 1.25, n: 1, r: 1, x: 3 }, many: 'Bolts', xl: 'Chain links', ups: { dmg: 3, n: 1, rate: 2.2, x: 2.4, area: .9 } },
  gift: { name: 'Gift Bombs', kind: 'Explodes', desc: 'Lobs presents that go off with a bang.', col: 0xff4d5e, base: { dmg: 20, cd: 2.1, n: 1, r: 3.1, x: 0 }, many: 'Gifts', ups: { dmg: 3, n: 1.4, rate: 2, area: 2.4 } },
  balls: { name: 'Dryer Balls', kind: 'Orbits', desc: 'Spiky balls circle you and clobber anything close.', col: 0x36b7ff, base: { dmg: 15, cd: .5, n: 3, r: 3.5, x: 0 }, many: 'Balls', rl: 'Spin speed', ups: { dmg: 3, n: 1.7, rate: 1.8, area: 2 } },
  hanger: { name: 'Boomerang Hanger', kind: 'Returns', desc: 'Flies out, turns round, hits everything twice.', col: 0xff9f43, base: { dmg: 13, cd: 1.75, n: 1, r: 12, x: 0 }, many: 'Hangers', al: 'Range', ups: { dmg: 3, n: 1.4, rate: 2, area: 2 } },
  steam: { name: 'Steam Blast', kind: 'Shockwave', desc: 'A ring of steam bursts out and shoves foes back.', col: 0xe9fbff, base: { dmg: 13, cd: 2.3, n: 1, r: 5.6, x: 0 }, many: 'Blasts', ups: { dmg: 3, n: 1, rate: 2.2, area: 2.6 } },
  roller: { name: 'Lint Roller', kind: 'Rolls', desc: 'A giant roller that speeds up downhill and grows with every hit.', col: 0x35a7ff, base: { dmg: 16, cd: 3.1, n: 1, r: .95, x: 3.2 }, many: 'Rollers', xl: 'Rolls for', xs: .5, xf: secs, ups: { dmg: 3, n: 1, rate: 2, area: 2.2, x: 1 } },
  /* ---- the second dozen: 61_arsenal.js ---- */
  flat: { name: 'Flat Iron', kind: 'Drops in', desc: 'Falls out of a clear blue sky. Foes come out very flat.', col: 0x2fa8d8, base: { dmg: 34, cd: 2.0, n: 1, r: 2.5, x: 0 }, many: 'Irons', ups: { dmg: 3, n: 1.3, rate: 2, area: 2.3 } },
  teeth: { name: 'Wind-up Teeth', kind: 'Pets', desc: 'Chattering teeth that run off by themselves and bite ankles.', col: 0xff5f86, base: { dmg: 12, cd: .5, n: 2, r: 1, x: 0 }, many: 'Sets of teeth', rl: 'Bite speed', al: 'Bite size', ups: { dmg: 3, n: 1.7, rate: 2, area: 1.2 } },
  leak: { name: 'Leaky Detergent', kind: 'Trail', desc: 'Leaves slippery blue puddles behind you. Foes slow down and sting.', col: 0x4fb8ff, base: { dmg: 6, cd: .45, n: 1, r: 1.3, x: 3.2 }, many: 'Drips', rl: 'Sting speed', al: 'Puddle size', xl: 'Lasts', xs: .6, xf: secs, ups: { dmg: 3, n: .9, rate: 1.7, area: 2.3, x: 1.7 } },
  trap: { name: 'Mousetraps', kind: 'Traps', desc: 'Tosses cheese-baited traps all around you. Snap!', col: 0xffd23f, base: { dmg: 26, cd: 1.55, n: 1, r: 2.1, x: 0 }, many: 'Traps', ups: { dmg: 3, n: 1.6, rate: 2, area: 2.2 } },
  glove: { name: 'Spring Glove', kind: 'Launches', desc: 'Punches a foe so hard that it flies off and bowls over the rest.', col: 0xf0334d, base: { dmg: 24, cd: 1.45, n: 1, r: 7.5, x: 0 }, many: 'Punches', al: 'Reach and size', ups: { dmg: 3, n: 1.4, rate: 2.1, area: 1.8 } },
  twist: { name: 'Tumble Twister', kind: 'Pulls in', desc: 'A small, confused tornado that sucks foes in and spins them silly.', col: 0xa9e6f2, base: { dmg: 6, cd: 3.6, n: 1, r: 2.4, x: 3 }, many: 'Twisters', xl: 'Lasts', xs: .5, xf: secs, ups: { dmg: 3, n: 1.1, rate: 2, area: 2.3, x: 1.4 } },
  /* the ones the new socks start with */
  lens: { name: 'Magnifying Glass', kind: 'Burns', desc: 'A sunbeam locks onto the toughest foe and gets hotter and hotter.', col: 0xffb02e, base: { dmg: 3.4, cd: .2, n: 1, r: 16, x: 2 }, many: 'Beams', rl: 'Burn speed', al: 'Hot spot', xl: 'Full heat', xs: .5, xf: v => round(v * 100 + 100) + '%', ups: { dmg: 3, n: 1.1, rate: 2, area: 1.6, x: 2 } },
  coins: { name: 'Coin Toss', kind: 'Scatters', desc: 'A fistful of coins, point blank. The richer you are, the harder they hit.', col: 0xffcf33, base: { dmg: 7, cd: 1.15, n: 5, r: 1, x: 2 }, many: 'Coins', ns: 2, xl: 'Pierces', ups: { dmg: 3, n: 1.8, rate: 2.2, x: 1.2, area: .8 } },
  anchor: { name: "Ship's Anchor", kind: 'Sweeps', desc: 'Swings round on its chain and sends everything flying.', col: 0x7d8fb8, base: { dmg: 27, cd: 1.7, n: 1, r: 4.5, x: 0 }, many: 'Swings', ups: { dmg: 3, n: 1.1, rate: 2.1, area: 2.4 } },
  star: { name: 'Ninja Buttons', kind: 'Homes in', desc: 'Razor-edged buttons that curve through the air to find a foe.', col: 0x8f7bf0, base: { dmg: 11, cd: 1.3, n: 2, r: 1, x: 1 }, many: 'Buttons', xl: 'Foes each', xf: v => v + 1, ups: { dmg: 3, n: 1.7, rate: 2.1, x: 1.7 } },
  boombox: { name: 'Boombox', kind: 'Sound waves', desc: 'Drops the bass. Every beat rolls a wall of sound through the crowd.', col: 0xff5fa8, base: { dmg: 13, cd: 1.6, n: 1, r: 9.5, x: 0 }, many: 'Beats', al: 'Range', ups: { dmg: 3, n: 1.3, rate: 2.1, area: 2.2 } },
  bubble: { name: 'Bubble Wand', kind: 'Catches', desc: 'Wobbly bubbles that catch a foe. The longer they hold it, the bigger the pop.', col: 0xaee9ff, base: { dmg: 19, cd: 1.7, n: 2, r: 2.5, x: 1.2 }, many: 'Bubbles', al: 'Pop size', xl: 'Holds for', xs: .3, xf: secs, ups: { dmg: 3, n: 1.6, rate: 2, area: 2.1, x: .9 } }
};
const WID = Object.keys(WEAPONS);
const makeWeapon = id => ({ id, lv: 1, m: { dmg: 1, n: 0, rate: 1, area: 1, x: 0 }, cd: .3, dealt: 0, cdm: f32(EM), ang: 0, pulses: [], q: 0, qt: 0 });

const Shots = {
  N: 300, a: null, i: 0,
  init() {
    this.a = Array.from({ length: this.N }, () => ({ on: false, k: '', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, sz: 0, t: 0, T: 1, w: null, dmg: 0, left: 0, seen: [], e: -1, u: -1, yaw: 0, rot: 0, r: 1, ret: false, v: 0 }));
    this.pools = {}; for (const [k, cap] of [['ball', 40], ['duck', 60], ['needle', 90], ['gift', 60], ['hanger', 50], ['roller', 24], ['lens', 8], ['coins', 120], ['anchor', 8], ['star', 70], ['boombox', 1], ['flat', 24], ['trap', 40], ['teeth', 16], ['twist', 10], ['glove', 14]]) this.pools[k] = new Pool((WeaponGeo[k] || WeaponGeo.coin)(), cap, objMat(k === 'roller' || k === 'twist' ? { fade: 1 } : {}), { order: 1 });
  },
  clear() { for (const s of this.a) s.on = false; Arms.flung.length = 0; Arms.held.clear(); },
  get(k, w, dmg) { const s = this.a[this.i = (this.i + 1) % this.N]; s.on = true; s.k = k; s.w = w; s.dmg = dmg; s.seen.length = 0; s.e = s.u = -1; s.rot = 0; s.t = 0; s.ret = false; return s; }
};

const Arms = {
  list: [], flung: [], held: new Set(),   // flung: foes knocked into others. held: the ones inside a bubble
  num(w, k) {
    const b = WEAPONS[w.id].base;
    if (k === 'n') return b.n + w.m.n + S.count * (WEAPONS[w.id].ns || 1); if (k === 'dmg') return b.dmg * w.m.dmg; if (k === 'cd') return b.cd / (w.m.rate * S.haste * Items.fast); if (k === 'area') return w.m.area * S.size; if (k === 'r') return b.r * w.m.area * S.size; return b.x + w.m.x;
  },
  update(dt) {
    for (const p of Object.values(Shots.pools)) p.begin();
    for (const w of this.list) this[w.id](w, dt, WEAPONS[w.id]);
    this.shots(dt); this.bowled(dt);
    for (const p of Object.values(Shots.pools)) p.end();
  },
  ready(w, dt) { w.cd -= dt; if (w.cd > 0) return false; w.cd = max(.06, this.num(w, 'cd')); if (S.echo && !w.echo && Math.random() < S.echo) { w.echo = true; w.cd = min(w.cd, .14); } else w.echo = false; return true; },

  /* ---- orbit ---- */
  balls(w, dt) {
    const n = this.num(w, 'n'), R = this.num(w, 'r') + min(1.6, n * .1), a0 = w.m.area * S.size, rate = w.m.rate * S.haste * Items.fast, now = Clock.t, gap = .36 / pow(rate, .7), dmg = this.num(w, 'dmg'); w.ang += 2.9 * pow(rate, .6) * dt;
    for (let k = 0; k < n; k++) {
      const a = w.ang + k / n * TAU, x = P.x + sin(a) * R, z = P.z + cos(a) * R, y = max(P.y + .8, T.height(x, z) + .55) + sin(a * 2 + now * 3) * .12; Shots.pools.ball.put(x, y, z, a * 3, .95 * a0, 0xffffff, 0, 0, 0, now * 6);
      if (Quality.fx > .5 && (Game.frameN + k) % 3 === 0) Fx.puff(x, y, z, 0, 0, 0, 0x7fd8ff, .28 * a0, .08, .22, .35, 0, .5);
      const c = Grid.circle(x, z, .72 * a0, y, 2.6); for (let q = 0; q < c; q++) { const e = Grid.out[q]; if (w.cdm[e] > now) continue; w.cdm[e] = now + gap; const dx = E.x[e] - P.x, dz = E.z[e] - P.z, l = hypot(dx, dz) || 1; Combat.hit(e, dmg, w, dx / l * 8, dz / l * 8); }
    }
  },
  /* ---- bounce ---- */
  duck(w, dt) {
    if (!this.ready(w, dt)) return; const n = Grid.closest(P.x, P.z, 18, 24); if (!n) { w.cd = .15; return; } const c = this.num(w, 'n');
    for (let k = 0; k < c; k++) { const e = Grid.out[k % n], s = Shots.get('duck', w, this.num(w, 'dmg')); s.left = this.num(w, 'x') + 1; s.x = P.x; s.y = P.y + 1.2; s.z = P.z; s.r = w.m.area * S.size; this.duckTo(s, e, k * .045); } Sfx.play('quack', .55, rnd(.95, 1.15));
  },
  duckTo(s, e, wait = 0) { s.e = e; s.u = E.uid[e]; s.sx = s.x; s.sy = s.y; s.sz = s.z; const d = hypot(E.x[e] - s.x, E.z[e] - s.z); s.T = clamp(d / 21, .13, .75); s.t = -wait; s.v = .7 + d * .11; },
  /* ---- pierce ---- */
  needle(w, dt) {
    if (w.q > 0) { w.qt -= dt; while (w.q > 0 && w.qt <= 0) { w.qt += .055; w.q--; const m = Grid.closest(P.x, P.z, 22, 5), e = m ? Grid.out[w.q % m] : -1; if (e < 0) { w.q = 0; break; } const dx = E.x[e] - P.x, dz = E.z[e] - P.z, a = atan2(dx, dz) + rnd(-.03, .03), s = Shots.get('needle', w, this.num(w, 'dmg')); s.x = P.x + sin(a) * .6; s.z = P.z + cos(a) * .6; s.y = P.y + 1.1; s.vx = sin(a) * 38; s.vz = cos(a) * 38; s.yaw = a; s.T = .95; s.left = 1 + this.num(w, 'x'); s.r = w.m.area * S.size; Sfx.play('needle', .4, rnd(.9, 1.2)); } }
    if (this.ready(w, dt)) { if (Grid.nearest(P.x, P.z, 22) < 0) w.cd = .15; else { w.q = this.num(w, 'n'); w.qt = 0; } }
  },
  /* ---- chain ---- */
  zap(w, dt) {
    if (!this.ready(w, dt)) return; const n = this.num(w, 'n'), R = 15, J = 8.5 * w.m.area * S.size, m = Grid.closest(P.x, P.z, R, n), starts = []; if (!m) { w.cd = .12; return; } for (let k = 0; k < m; k++) starts.push(Grid.out[k]);
    for (const s of starts) {
      let x = P.x, y = P.y + 1.7, z = P.z, e = s, dmg = this.num(w, 'dmg'); const seen = []; let left = this.num(w, 'x') + 1;
      while (e >= 0 && left-- > 0) { const X = E.x[e], Y = E.y[e] + E.h[e] * .55, Z = E.z[e]; this.bolt(x, y, z, X, Y, Z); seen.push(E.uid[e]); E.stun[e] = max(E.stun[e], .12); Combat.hit(e, dmg, w, 0, 0); dmg *= .92; x = X; y = Y; z = Z; e = left > 0 ? Grid.nearest(x, z, J, seen) : -1; }
    } Sfx.play('zap', .55, rnd(.9, 1.15));
  },
  bolt(x0, y0, z0, x1, y1, z1, hex = 0x7fe3ff) { const n = 4, d = hypot(x1 - x0, z1 - z0) * .11 + .12; let a = x0, b = y0, c = z0; for (let i = 1; i <= n; i++) { const t = i / n, k = i < n ? d : 0, X = lerp(x0, x1, t) + rnd(-k, k), Y = lerp(y0, y1, t) + rnd(-k, k), Z = lerp(z0, z1, t) + rnd(-k, k); Fx.beam(a, b, c, X, Y, Z, hex, .16, .17); a = X; b = Y; c = Z; } Fx.puff(x1, y1, z1, 0, 0, 0, 0xcff6ff, .7, 1, .15, .9, 2, .6); },
  /* ---- lobbed explosions ---- */
  gift(w, dt) {
    if (!this.ready(w, dt)) return; const m = Grid.closest(P.x, P.z, 17, 40); if (!m) { w.cd = .15; return; } const n = this.num(w, 'n');
    for (let k = 0; k < n; k++) { const e = Grid.out[k === 0 ? 0 : rndi(0, m - 1)], s = Shots.get('gift', w, this.num(w, 'dmg')); s.r = this.num(w, 'r'); s.sx = P.x; s.sy = P.y + 1.4; s.sz = P.z; s.T = rnd(.6, .78); s.t = -k * .05; s.vx = E.x[e] + E.vx[e] * .3; s.vz = E.z[e] + E.vz[e] * .3; s.vy = T.height(s.vx, s.vz) + .3; s.x = s.sx; s.y = s.sy; s.z = s.sz; s.yaw = rnd(TAU); } Sfx.play('toss', .5);
  },
  /* ---- out and back ---- */
  hanger(w, dt) {
    if (!this.ready(w, dt)) return; const e = Grid.nearest(P.x, P.z, 18); if (e < 0) { w.cd = .15; return; } const n = this.num(w, 'n'), a = atan2(E.x[e] - P.x, E.z[e] - P.z);
    for (let k = 0; k < n; k++) { const s = Shots.get('hanger', w, this.num(w, 'dmg')), b = a + (n > 1 ? (k - (n - 1) / 2) * min(.42, TAU / n) : 0); s.x = P.x; s.y = P.y + 1; s.z = P.z; s.vx = sin(b); s.vz = cos(b); s.r = w.m.area * S.size; s.v = 15 + this.num(w, 'r') * .75; s.T = 4; } Sfx.play('whoosh', .5);
  },
  /* ---- expanding ring ---- */
  steam(w, dt) {
    if (this.ready(w, dt)) { if (Grid.circle(P.x, P.z, this.num(w, 'r') * .95) < 1) w.cd = .12; else { const n = this.num(w, 'n'); for (let k = 0; k < n; k++) w.pulses.push({ t: -k * .22, x: P.x, z: P.z, y: P.y, hit: new Set() }); } }
    const R = this.num(w, 'r'), dmg = this.num(w, 'dmg');
    for (let i = w.pulses.length - 1; i >= 0; i--) {
      const p = w.pulses[i], t0 = p.t; p.t += dt; if (p.t < 0) { continue; } if (t0 <= 0) { Sfx.play('steam', .5); const m = ceil(12 * Quality.fx); for (let k = 0; k < m; k++) { const a = k / m * TAU + rnd(.3); Fx.puff(P.x + sin(a) * .6, P.y + .7, P.z + cos(a) * .6, sin(a) * R * 3.1, rnd(.3, 1.4), cos(a) * R * 3.1, 0xffffff, .5, R * .2, .5, .5, 0, .1, 2.6); } }
      p.x = P.x; p.z = P.z; p.y = P.y; const k = p.t / .42; if (k >= 1) { w.pulses.splice(i, 1); continue; } const r = R * easeOutCubic(k); Fx.mark(2, p.x, p.z, r, 0xdff6ff, (1 - k) * 1.1, 0, P.ground ? -999 : p.y - 1);
      const c = Grid.circle(p.x, p.z, r, p.y, 3.2); for (let q = 0; q < c; q++) { const e = Grid.out[q]; if (p.hit.has(E.uid[e])) continue; p.hit.add(E.uid[e]); const dx = E.x[e] - p.x, dz = E.z[e] - p.z, l = hypot(dx, dz) || 1; Combat.hit(e, dmg, w, dx / l * 15, dz / l * 15); }
    }
  },
  /* ---- rolls along the ground ---- */
  roller(w, dt) {
    if (!this.ready(w, dt)) return; const e = Grid.nearest(P.x, P.z, 19); if (e < 0) { w.cd = .15; return; } const n = this.num(w, 'n'), a = P.speed() > 4 && chance(.35) ? atan2(P.vx, P.vz) : atan2(E.x[e] - P.x, E.z[e] - P.z);
    for (let k = 0; k < n; k++) { const s = Shots.get('roller', w, this.num(w, 'dmg')), b = a + (n > 1 ? (k - (n - 1) / 2) * min(.6, TAU / n) : 0); s.r = min(1.9, this.num(w, 'r')); s.x = P.x + sin(b) * 1.4; s.z = P.z + cos(b) * 1.4; s.y = T.height(s.x, s.z) + s.r; s.yaw = b; s.v = 11; s.T = this.num(w, 'x'); s.left = min(s.r * 1.6, 2.4); s.dmg *= max(1, this.num(w, 'r') / 1.9); } Sfx.play('roll', .5);
  },

  shots(dt) {
    const now = Clock.t, pl = Shots.pools;
    for (const s of Shots.a) if (s.on) if (Flight[s.k]) Flight[s.k](s, dt, now, pl); else switch (s.k) {
      case 'duck': {
        s.t += dt; if (s.t < 0) break; const live = s.e >= 0 && E.st[s.e] === 1 && E.uid[s.e] === s.u, k = clamp01(s.t / s.T); if (live) { s.vx = E.x[s.e]; s.vy = E.y[s.e] + E.h[s.e] * .7; s.vz = E.z[s.e]; }
        s.x = lerp(s.sx, s.vx, k); s.z = lerp(s.sz, s.vz, k); s.y = max(lerp(s.sy, s.vy, k) + sin(k * PI) * s.v, T.height(s.x, s.z) + .1); s.yaw = atan2(s.vx - s.sx, s.vz - s.sz);
        pl.duck.put(s.x, s.y - .3, s.z, s.yaw, .8 * s.r, 0xffffff, 0, 0, 0, k * TAU * (s.v > 1.4 ? 1 : 0));
        if (k >= 1) {
          if (live) { s.seen.push(s.u); if (s.seen.length > 5) s.seen.shift(); const dx = s.vx - s.sx, dz = s.vz - s.sz, l = hypot(dx, dz) || 1; Combat.hit(s.e, s.dmg, s.w, dx / l * 6, dz / l * 6); Sfx.play('squeak', .35, rnd(.85, 1.35)); Fx.puff(s.x, s.y, s.z, 0, 0, 0, 0xfff3a8, .3, .8, .16, .9, 2, .4); }
          s.left--; const e = s.left > 0 ? Grid.nearest(s.x, s.z, 13 * sqrt(s.r), s.seen) : -1; if (e >= 0) Arms.duckTo(s, e); else { s.on = false; Fx.fluff(s.x, s.y, s.z, 0xffe14d, 3, .5); }
        } break;
      }
      case 'needle': {
        s.t += dt; if (s.t > s.T) { s.on = false; break; } const ox = s.x, oz = s.z; s.x += s.vx * dt; s.z += s.vz * dt; s.y = lerp(s.y, T.height(s.x, s.z) + 1, min(1, 13 * dt)); pl.needle.put(s.x, s.y, s.z, s.yaw, s.r);
        if (Quality.fx > .4) Fx.beam(s.x - s.vx * .035, s.y, s.z - s.vz * .035, s.x, s.y, s.z, 0xff9fc6, .1 * s.r, .1, .7, 1);
        const c = Grid.circle((ox + s.x) / 2, (oz + s.z) / 2, .42 * s.r + 19 * dt, s.y, 2); for (let q = 0; q < c; q++) { const e = Grid.out[q], u = E.uid[e]; if (s.seen.includes(u)) continue; s.seen.push(u); Combat.hit(e, s.dmg, s.w, s.vx * .16, s.vz * .16); if (--s.left <= 0) { s.on = false; break; } } break;
      }
      case 'gift': {
        s.t += dt; if (s.t < 0) break; const k = s.t / s.T; if (k >= 1) { s.on = false; Fx.burst(s.vx, s.vy + .4, s.vz, [0xff4d5e, 0xffe14d, 0x5fd35f, 0x36b7ff, 0xffffff], 10, 8, 1, 9); Combat.doBlast({ x: s.vx, y: s.vy, z: s.vz, r: s.r, dmg: s.dmg, hex: 0xffb05a, src: s.w, sfx: 'boom' }); if (hypot(s.vx - P.x, s.vz - P.z) < 9) Cam.addShake(.08); break; }
        s.x = lerp(s.sx, s.vx, k); s.z = lerp(s.sz, s.vz, k); s.y = lerp(s.sy, s.vy, k) + sin(k * PI) * 4.2; pl.gift.put(s.x, s.y, s.z, s.yaw + k * 5, .9 * (1 + sin(k * PI) * .25), 0xffffff, 0, 0, 0, k * 7); Fx.mark(1, s.vx, s.vz, s.r, 0xffd23f, .32, k); break;
      }
      case 'hanger': {
        s.t += dt; if (s.t > s.T) { s.on = false; break; } s.v -= 34 * dt; if (s.v < 0 && !s.ret) s.ret = true;
        if (s.ret) { const dx = P.x - s.x, dz = P.z - s.z, l = hypot(dx, dz) || 1, v = min(34, -s.v + 5); if (l < 1.3) { s.on = false; Sfx.play('catch', .3); break; } s.x += dx / l * v * dt; s.z += dz / l * v * dt; } else { s.x += s.vx * s.v * dt; s.z += s.vz * s.v * dt; }
        s.y = lerp(s.y, max(T.height(s.x, s.z) + 1, s.ret ? P.y + .8 : -1e9), min(1, 11 * dt)); s.rot += 19 * dt; pl.hanger.put(s.x, s.y, s.z, s.rot, 1.25 * s.r);
        const c = Grid.circle(s.x, s.z, .85 * s.r, s.y, 2.2); for (let q = 0; q < c; q++) { const e = Grid.out[q]; if (s.w.cdm[e] > now) continue; s.w.cdm[e] = now + .3; Combat.hit(e, s.dmg, s.w, (E.x[e] - s.x) * 5, (E.z[e] - s.z) * 5); } break;
      }
      case 'roller': {
        s.t += dt; if (s.t > s.T) { s.on = false; Fx.fluff(s.x, s.y, s.z, 0xffffff, 6, s.r * 1.4); break; } const n = T.normal(s.x, s.z, _n1, 1.6), dn = n.x * sin(s.yaw) + n.z * cos(s.yaw); s.v = clamp(s.v + dn * 34 * dt, 6, 30);
        s.x += sin(s.yaw) * s.v * dt; s.z += cos(s.yaw) * s.v * dt; if (hypot(s.x, s.z) > EDGE) { s.on = false; break; } s.y = damp(s.y, T.height(s.x, s.z) + s.r, 16, dt); s.rot += s.v * dt / s.r; const g = min(1, (s.T - s.t) * 4) * min(1, s.t * 6 + .3); pl.roller.put(s.x, s.y, s.z, s.yaw, s.r * g, 0xffffff, 0, 0, s.rot);
        if (Quality.blobs) Fx.blob(s.x, s.z, s.r * 1.3, .35); if (chance(.4 * Quality.fx)) Fx.dust(s.x, s.y - s.r, s.z, 0, 0, 1);
        const c = Grid.circle(s.x, s.z, s.r * 1.12, s.y, 2.4 + s.r); for (let q = 0; q < c; q++) { const e = Grid.out[q]; if (s.w.cdm[e] > now) continue; s.w.cdm[e] = now + .3; E.sq[e] = -.6; s.dmg *= 1.015; Combat.hit(e, s.dmg * (.7 + s.v * .03), s.w, sin(s.yaw) * s.v * .5, cos(s.yaw) * s.v * .5); s.r = min(s.r + .03, s.left); } break;
      }
    }
  }
};
