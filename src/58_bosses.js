/* ---------------------------------------------------------------
   BOSSES: two mini-bosses and THE AGITATOR
   They live in normal foe slots, so every weapon can hit them.
   --------------------------------------------------------------- */
const BossGeo = {
  /** Baron Von Press: a clothes iron with a monocle. */
  press() {
    const m = new MB(), out = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * PI; out.push([1.35 * pow(sin(t), .62) * (cos(t) > 0 ? pow(1 - cos(t), .28) : 1), 2.5 * cos(t) * -1]); }
    const full = [...out, ...out.slice(1, -1).reverse().map(p => [-p[0], p[1]])].map(p => [p[0], -p[1]]); const pts = full; const lay = (k, d, y, c, o = {}) => m.prism(pts.map(p => [p[0] * k, p[1] * k]), d, { c, p: [0, y, 0], r: [-PI / 2, 0, PI], cen: [0, 0], ...o });
    lay(1, .3, .22, (c, n) => n[1] < -.5 ? 0xffa24d : 0xdfe6f4, { m: .44, bv: .05 }); lay(.93, .62, .68, (c, n) => n[1] > .5 ? 0xb5253c : 0xd9304a, { bv: .06, m: .16 }); lay(.76, .5, 1.2, 0xfff0dc, { bv: .12, m: .12 });
    m.box(.34, .34, 2.6, { c: 0x3a2358, p: [0, 2.5, .25], bv: .12, m: .2 }); m.box(.34, 1.1, .4, { c: 0x3a2358, p: [0, 1.98, -.95], r: [-.2, 0, 0], bv: .1, m: .2 }); m.box(.34, 1.0, .36, { c: 0x3a2358, p: [0, 2.0, 1.3], r: [.42, 0, 0], bv: .1, m: .2 });
    m.cyl(.42, .42, .16, 12, { c: 0xffc62b, p: [0, 1.52, -.2], m: .4 }); m.box(.08, .06, .5, { c: 0x3a2358, p: [0, 1.62, -.1] });
    for (const s of [-1, 1]) { m.sph(.36, 2, { c: 0xffffff, p: [s * .44, 1.62, 1.38], sm: true, m: .34 }); m.sph(.17, 1, { c: 0x1a1420, p: [s * .4, 1.62, 1.66], sm: true, m: .45 }); m.box(.62, .17, .2, { c: 0x5c1226, p: [s * .46, 2.02, 1.52], r: [0, 0, s * .42] }); }
    m.tor(.42, .055, 16, 5, { c: 0xffc62b, p: [.44, 1.62, 1.5], m: .45 }); m.cyl(.02, .02, 1.1, 4, { c: 0xffc62b, p: [.86, 1.1, 1.4], r: [0, 0, .12], m: .45 });
    for (const s of [-1, 1]) { m.tor(.3, .1, 9, 5, { c: 0x5c1226, p: [s * .34, 1.12, 1.92], arc: PI * .9, st: PI + .15 }); m.sph(.1, 0, { c: 0x5c1226, p: [s * .66, 1.18, 1.9] }); }
    for (let k = 0; k < 9; k++) m.push().set({ b: 1 }).sph(.12, 0, { c: k & 1 ? 0xffffff : 0x3a2358, p: [sin(k * .8) * .3, 1.1 + sin(k * .5) * .3, -1.9 - k * .24] }).pop();
    return m.ao(.25, 0, 1.2).geo('bones');
  },
  /** The Mothership. */
  mother() {
    const m = new MB(), F = (c, n) => c[2] > .4 ? 0xf6d9ae : (floor((c[2] + 4) * 2.4) & 1) ? 0xa8693f : 0xd99f68;
    m.sph(1.05, 2, { c: F, p: [0, 0, 0], s: [1, .95, 1.75], bump: .07 }); m.sph(.86, 1, { c: 0xf6d9ae, p: [0, .35, 1.65], bump: .08 }); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; m.sph(.36, 0, { c: 0xfff1d8, p: [cos(a) * .72, .2 + sin(a) * .6, 1.05], bump: .2, seed: k }); }
    for (const s of [-1, 1]) {
      m.sph(.42, 2, { c: 0xff2f63, p: [s * .5, .62, 2.12], sm: true, m: .42 }); for (let k = 0; k < 3; k++) m.sph(.06, 0, { c: 0xffd0dc, p: [s * (.42 + k * .12), .78 - k * .1, 2.5], m: .9 });
      m.cyl(.05, .03, 1.5, 5, { c: 0x6d4128, p: [s * .5, 1.55, 1.9], r: [.5, 0, s * -.45] }); for (let k = 0; k < 4; k++) m.box(.4, .05, .05, { c: 0x6d4128, p: [s * (.62 + k * .1), 1.4 + k * .27, 2.0 + k * .13], r: [0, 0, s * .3] }); m.sph(.15, 0, { c: 0xff7a9c, p: [s * .84, 2.25, 2.28], m: .8 });
      const W1 = [[0, .25], [.9, -1.3], [2.6, -2.2], [4.3, -1.5], [4.6, .2], [3.4, 1.3], [1.4, 1.1]], W2 = [[0, -.2], [1.4, -.2], [3.1, .5], [3.2, 1.8], [2.0, 2.6], [.7, 1.8]];
      m.push([s * .55, .45, .2], [-PI / 2, 0, 0], [s, 1, 1]).set({ b: s < 0 ? 1 : 2 }); m.prism(W1, .1, { c: 0xf8e6c4, cen: [2.3, -.3] }); m.prism(discPts(12, .78).map(p => [p[0] + 3.1, p[1] - .5]), .16, { c: 0xff7a9c }); m.prism(discPts(10, .46).map(p => [p[0] + 3.1, p[1] - .5]), .22, { c: 0xffe14d, m: .7 }); m.prism(discPts(8, .22).map(p => [p[0] + 3.1, p[1] - .5]), .28, { c: 0x3a1a4a }); for (let k = 0; k < 5; k++) m.prism(discPts(6, .16).map(p => [p[0] + 1.2 + k * .62, p[1] + .75 - abs(k - 2) * .16]), .16, { c: 0xc78350 }); m.pop();
      m.push([s * .5, .3, -.5], [-PI / 2, 0, 0], [s, 1, 1]).set({ b: s < 0 ? 1 : 2 }); m.prism(W2, .08, { c: 0xe8bb84, cen: [1.8, 1.1] }); m.prism(discPts(9, .42).map(p => [p[0] + 2.1, p[1] + 1.3]), .14, { c: 0xff7a9c }); m.pop();
      for (let k = 0; k < 3; k++) m.cyl(.07, .04, 1, 5, { c: 0x6d4128, p: [s * .7, -.95, .8 - k * .65], r: [0, 0, s * .5] });
    }
    return m.geo('bones');
  },
  /** The Agitator: a washing machine having the worst day of its life. */
  agitator() {
    const m = new MB(), W = 0xf4f6ff, D = 0xcfd6ea, V = 0x5a2d82;
    m.box(4.2, 4.6, 3.6, { c: (c, n) => abs(n[0]) > .6 ? D : W, p: [0, 3, 0], bv: .28, m: .2 }); m.box(4.0, .95, .3, { c: V, p: [0, 4.75, 1.72], bv: .08 }); m.box(4.3, .3, 3.7, { c: V, p: [0, .72, 0], bv: .08 });
    m.push([0, 5.35, -1.7]).set({ b: 4 }); m.box(4.1, .34, 3.5, { c: D, p: [0, .1, 1.75], bv: .12, m: .2 }); m.box(1.2, .16, .2, { c: V, p: [0, .1, 3.5] }); m.pop(); m.cyl(1.4, 1.4, .1, 14, { c: 0x241a3a, p: [0, 5.28, 0] });
    for (const s of [-1, 1]) { m.cyl(.36, .36, .2, 12, { c: 0xffffff, p: [s * 1.25, 4.78, 1.88], r: [PI / 2, 0, 0], m: .3 }); m.cyl(.19, .19, .3, 9, { c: 0xff2f4f, p: [s * 1.18, 4.75, 1.92], r: [PI / 2, 0, 0], m: .95 }); m.box(1.15, .24, .26, { c: 0x2a1440, p: [s * 1.2, 5.22, 1.92], r: [0, 0, s * .36] }); }
    for (let k = 0; k < 3; k++) m.box(.22, .12, .1, { c: [0x5ff0c8, 0xffe14d, 0xff5c9e][k], p: [-.32 + k * .32, 4.78, 1.88], m: .9 });
    m.cyl(1.36, 1.36, .14, 20, { c: 0x241a3a, p: [0, 2.75, 1.8], r: [PI / 2, 0, 0] }); m.push([0, 2.75, 1.74]).set({ b: 5 }); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; m.box(.36, 1.0, .3, { c: 0xffc62b, p: [cos(a) * .72, sin(a) * .72, .12], r: [0, 0, a - PI / 2], tx: .5, m: .6 }); } m.sph(.36, 1, { c: 0xffc62b, p: [0, 0, .16], m: .6 }); const R = makeRng(2); for (let k = 0; k < 7; k++) { const a = R() * TAU; m.sph(.26, 0, { c: R.pick([0xff5c9e, 0x5fb8ff, 0x7ad9a0, 0xffffff]), p: [cos(a) * 1.0, sin(a) * 1.0, .1], bump: .4, seed: k }); } m.pop();
    m.push([-1.45, 2.75, 1.95]).set({ b: 1 }); m.tor(1.36, .24, 20, 7, { c: 0xdfe6f6, p: [1.45, 0, .1], m: .42 }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; m.lathe([[.17, 0], [0, .42]], 4, { c: 0xffffff, p: [1.45 + cos(a) * 1.16, sin(a) * 1.16, .16], r: [0, 0, a + PI / 2], m: .3 }); } m.box(.3, .7, .26, { c: V, p: [2.95, 0, .2], bv: .06 }); m.pop();
    for (const s of [-1, 1]) { m.push([s * 2.1, 3.7, 0]).set({ b: s < 0 ? 2 : 3 }); for (let k = 0; k < 7; k++) m.cyl(.36, .36, .28, 9, { c: k & 1 ? 0x4a5170 : 0x6c7599, p: [s * (.3 + k * .3), -k * .26 - (k > 3 ? (k - 3) * .12 : 0), 0], r: [0, 0, s * (PI / 2 - .7)] }); m.sph(.62, 1, { c: 0xff5c9e, p: [s * 2.55, -2.25, 0], bump: .08 }); m.box(.3, .32, .3, { c: 0xff5c9e, p: [s * 2.2, -2.0, .5] }); m.pop(); for (const z of [-1.1, 1.1]) m.cyl(.36, .46, .62, 9, { c: 0x4a5170, p: [s * 1.5, .3, z] }); }
    m.push().set({ b: 6 }); const R2 = makeRng(7); for (let k = 0; k < 16; k++) m.sph(.28 + R2() * .3, 1, { c: 0xf2fbff, p: [R2.range(-1.5, 1.5), 5.4 + R2() * .4, R2.range(-1.2, 1.4)], m: .3, sm: true }); m.pop();
    return m.ao(.25, .2, 2.4).geo('bones');
  }
};
const BOSSES = {
  press: { name: 'Baron Von Press', sub: 'He will not be creased', hp: 430, dmg: 16, spd: 5.2, r: 2, h: 2.9, mass: 45, c: [0xd9304a, 0xfff0dc], tok: 15, size: .95, gem: 130, at: 2.6, secs: 13 },
  mother: { name: 'The Mothership', sub: 'She ate a whole wardrobe', hp: 3400, dmg: 18, spd: 7, r: 2.1, h: 3, mass: 40, c: [0xf6d9ae, 0xff7a9c], tok: 25, size: 1, hover: 1.7, gem: 420, at: 6, secs: 11 },
  agitator: { name: 'THE AGITATOR', sub: 'Heavy duty. Zero chill.', hp: 5200, dmg: 23, spd: 5.4, r: 2.7, h: 5.6, mass: 120, c: [0xf4f6ff, 0x5a2d82], tok: 90, size: 1, gem: 1400, at: 2.4, secs: 17 }
};
for (const k in BOSSES) { FI[k] = FOES.length; FOES.push({ id: k, boss: 1, xp: 0, ai: 'boss', ...BOSSES[k] }); }

const Boss = {
  list: [], rings: [], pools: [], arcs: [], meshes: {},
  init() { for (const k in BOSSES) { const mat = objMat({ bones: 8 }), o = new THREE.Mesh(BossGeo[k](), mat); o.frustumCulled = false; o.visible = false; o.renderOrder = 1; o.userData.cast = true; Gfx.scene.add(o); this.meshes[k] = o; } },
  clear() { this.list.length = this.rings.length = this.pools.length = this.arcs.length = 0; for (const k in this.meshes) this.meshes[k].visible = false; UI.boss(null); },
  start(k, x, z) {
    const f = BOSSES[k]; if (x === undefined) { const s = Director.spot(20, 24); x = s.x; z = s.z; } const i = E.spawn(FI[k], x, z, { instant: 1 }); if (i < 0) return -1;
    const late = Run.final ? 1.6 : 1; E.sz[i] = f.size; E.r[i] = f.r; E.h[i] = f.h; /* tough enough for the clock, and never a pushover for a strong build */ E.hp[i] = E.mhp[i] = max(f.hp * Director.mul.hp / f.at, Combat.dps * f.secs) * late; E.dmg[i] = f.dmg * sqrt(Director.mul.dmg); E.spd[i] = f.spd; E.y[i] = T.height(x, z) + 14;
    const b = { i, k, f, st: 'drop', t: 0, n: 0, cd: 1.2, yaw: 0, tx: x, tz: z, wing: 0, spin: 0, tilt: 0, rage: false, ex: 0, sq: 0, last: '', yv: 0 }; this.list.push(b); UI.banner(f.name, f.sub, 3); Sfx.play('horn', 1); Music.mood(k === 'agitator' ? 'boss' : 'mini', .5); Cam.addShake(.6); return i;
  },
  ring(x, z, y, max, v, dmg, hex) { this.rings.push({ x, z, y, r: 1.4, max, v, dmg, hex, hit: false }); },
  lob(x, y, z, tx, tz, T0, r, dmg, hex, w = 0) { this.arcs.push({ x, y, z, tx, tz, ty: T.height(tx, tz), t: -w, T: T0, r, dmg, hex }); },
  dist(b) { return hypot(P.x - E.x[b.i], P.z - E.z[b.i]); },
  face(b, dt, k = 5) { const w = atan2(P.x - E.x[b.i], P.z - E.z[b.i]); E.yaw[b.i] = dampAng(E.yaw[b.i], w, k, dt); },
  walk(b, dt, v) { const i = b.i; this.face(b, dt); E.x[i] += sin(E.yaw[i]) * v * dt; E.z[i] += cos(E.yaw[i]) * v * dt; },
  settle(b, dt) { const i = b.i, g = T.height(E.x[i], E.z[i]) + (b.f.hover ? b.f.hover + sin(Clock.t * 2) * .3 : 0); E.y[i] = damp(E.y[i], g, b.f.hover ? 4 : 16, dt); const R = hypot(E.x[i], E.z[i]); if (R > EDGE - 5) { E.x[i] *= (EDGE - 5) / R; E.z[i] *= (EDGE - 5) / R; } },
  touch(b, k = 1) { const i = b.i, d = this.dist(b); if (d < E.r[i] + .5 && P.y < E.y[i] + E.h[i] && P.y > E.y[i] - 2) { Combat.hurt(E.dmg[i] * k, E.x[i] - P.x, E.z[i] - P.z, -1, b.f.name); if (d > .1) { const u = (P.x - E.x[i]) / d, w = (P.z - E.z[i]) / d; const v = P.vx * u + P.vz * w; if (v < 13) { P.vx += u * (13 - v); P.vz += w * (13 - v); } } } },
  slam(b, r, big) { const i = b.i, x = E.x[i], y = E.y[i], z = E.z[i]; Fx.boom(x, y, z, r, b.f.c[0]); Cam.addShake(big ? .8 : .55); Sfx.at('slam', E.x[i], E.z[i], 1); vibe(60); for (let k = 0; k < 14; k++) Fx.dust(x + rnd(-r, r) * .6, y, z + rnd(-r, r) * .6, 0, 0, 1); if (hypot(P.x - x, P.z - z) < r && P.y < y + 2.4) Combat.hurt(E.dmg[i] * 1.25, x - P.x, z - P.z, -1, b.f.name); },
  next(b, opts) { let k; do k = pick(opts); while (opts.length > 1 && k === b.last && chance(.75)); b.last = k; b.st = k; b.t = 0; b.n = 0; },

  think(i, dt) {
    const b = this.list.find(q => q.i === i); if (!b) { E.st[i] = 0; return; } b.t += dt; const f = b.f, q = b.rage ? 1.35 : 1; b.sq = damp(b.sq, 0, 9, dt); if (E.stun[i] > 0) E.stun[i] = 0; E.kx[i] = E.kz[i] = 0;
    if (b.st === 'drop') { b.yv -= 34 * dt; E.y[i] += b.yv * dt; const g = T.height(E.x[i], E.z[i]) + (f.hover || 0); Fx.mark(1, E.x[i], E.z[i], f.r + 2, 0xff3355, .9, clamp01(b.t)); if (E.y[i] <= g) { E.y[i] = g; b.sq = -.4; this.slam(b, f.r + 2, true); b.st = 'walk'; b.t = 0; } return; }
    if (this.dist(b) > 48 && b.st === 'walk') { const s = Director.spot(13, 17); E.x[i] = s.x; E.z[i] = s.z; E.y[i] = T.height(s.x, s.z) + 15; b.yv = 0; b.st = 'drop'; b.t = 0; return; }   // no running away from a boss
    this[b.k](b, dt, i, q); this.settleY = 0; this.touch(b); const dead = E.st[i] !== 1; if (!dead) UI.boss(b, E.hp[i] / E.mhp[i]);
  },

  press(b, dt, i, q) {
    if (b.st === 'walk') { this.walk(b, dt, 5.2); this.settle(b, dt); b.tilt = damp(b.tilt, .06, 5, dt); if (b.t > b.cd) this.next(b, this.dist(b) > 9 ? ['charge', 'charge', 'puff'] : ['leap', 'puff', 'charge']); }
    else if (b.st === 'charge') { const wait = .95; if (b.t < wait) { this.face(b, dt, 7); this.settle(b, dt); b.tilt = damp(b.tilt, -.3, 7, dt); Fx.lane(E.x[i], E.z[i], 25, 4.2, E.yaw[i], 0xff3355, .85, b.t / wait); if (chance(.5)) Fx.puff(E.x[i], E.y[i] + 2, E.z[i], rnd(-2, 2), 4, rnd(-2, 2), 0xffffff, .3, 1, .5, .6); } else { if (!b.n) { b.n = 1; Sfx.at('dash', E.x[i], E.z[i], 1); } b.tilt = damp(b.tilt, .2, 9, dt); const v = 29; E.x[i] += sin(E.yaw[i]) * v * dt; E.z[i] += cos(E.yaw[i]) * v * dt; this.settle(b, dt); b.ex -= dt; if (b.ex <= 0) { b.ex = .09; this.pools.push({ x: E.x[i], z: E.z[i], r: 2, t: 3.6, dmg: 9 }); } if (b.t > wait + .85) { b.st = 'rest'; b.t = 0; } } }
    else if (b.st === 'leap') { if (!b.n) { b.n = 1; b.yv = 17; Sfx.at('jumpBig', E.x[i], E.z[i], .9); b.y0 = E.y[i]; } b.yv -= 20 * dt; E.y[i] += b.yv * dt; const g = T.height(E.x[i], E.z[i]); if (b.t < 1.25) { const k = min(1, 3.2 * dt); E.x[i] += (P.x - E.x[i]) * k; E.z[i] += (P.z - E.z[i]) * k; } Fx.mark(1, E.x[i], E.z[i], 4.6, 0xff3355, .9, clamp01(b.t / 1.65)); if (b.yv < 0 && E.y[i] <= g) { E.y[i] = g; b.sq = -.45; this.slam(b, 4.6); this.ring(E.x[i], E.z[i], g, 17, 13, E.dmg[i] * .8, 0xffb05a); b.st = 'rest'; b.t = 0; } }
    else if (b.st === 'puff') { this.settle(b, dt); this.face(b, dt); b.tilt = damp(b.tilt, 0, 6, dt); if (b.t > .45 + b.n * .42) { const n = 12; for (let k = 0; k < n; k++) { const a = (k + b.n * .5) / n * TAU; Bullets.fire(E.x[i], E.y[i] + 1.2, E.z[i], sin(a), cos(a), 9, E.dmg[i] * .55, { c: 0xfff0d0, r: .42, by: 'Baron Von Press' }); } b.sq = .25; Sfx.at('steam', E.x[i], E.z[i], .8); if (++b.n > 2) { b.st = 'rest'; b.t = 0; } } }
    else { this.settle(b, dt); b.tilt = damp(b.tilt, 0, 4, dt); if (chance(.3)) Fx.puff(E.x[i] + rnd(-1, 1), E.y[i] + 2.4, E.z[i] + rnd(-1, 1), 0, 2.5, 0, 0xffffff, .2, .7, .6, .5); if (b.t > 1.15) { b.st = 'walk'; b.t = 0; b.cd = rnd(.9, 1.7); } }
  },
  mother(b, dt, i) {
    b.wing += dt * (b.st === 'swoop' && b.t > 1 ? 24 : 9);
    if (b.st === 'walk') { const d = this.dist(b); this.face(b, dt); const w = E.yaw[i] + (d < 9 ? PI * .75 : .7); E.x[i] += sin(w) * 7 * dt; E.z[i] += cos(w) * 7 * dt; this.settle(b, dt); b.tilt = damp(b.tilt, 0, 4, dt); if (b.t > b.cd) this.next(b, E.alive > Quality.foes ? ['swoop', 'spiral'] : ['swoop', 'swoop', 'brood', 'spiral']); }
    else if (b.st === 'swoop') { const w = 1; if (b.t < w) { this.face(b, dt, 7); E.y[i] = damp(E.y[i], T.height(E.x[i], E.z[i]) + 4.5, 4, dt); b.tilt = damp(b.tilt, -.4, 5, dt); Fx.lane(E.x[i], E.z[i], 32, 5, E.yaw[i], 0xff3355, .85, b.t / w); } else { if (!b.n) { b.n = 1; Sfx.at('dash', E.x[i], E.z[i], 1, .8); } b.tilt = damp(b.tilt, .35, 9, dt); E.x[i] += sin(E.yaw[i]) * 28 * dt; E.z[i] += cos(E.yaw[i]) * 28 * dt; E.y[i] = damp(E.y[i], T.height(E.x[i], E.z[i]) + .7, 9, dt); if (b.t > w + 1.15) { b.ex = (b.ex | 0) + 1; if (b.ex < 2) { b.t = 0; b.n = 0; } else { b.ex = 0; b.st = 'walk'; b.t = 0; b.cd = rnd(1.2, 2); } } } }
    else if (b.st === 'brood') { this.settle(b, dt); this.face(b, dt); if (b.t > .5 && !b.n) { b.n = 1; b.sq = .3; Sfx.at('brood', E.x[i], E.z[i], .9); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; const j = Director.put(FI.moth, E.x[i] + cos(a) * 2.4, E.z[i] + sin(a) * 2.4, { instant: 1, y: E.y[i] + 1 }); if (j >= 0) { E.kx[j] = cos(a) * 14; E.kz[j] = sin(a) * 14; } } } if (b.t > 1.3) { b.st = 'walk'; b.t = 0; b.cd = rnd(1, 1.8); } }
    else { this.settle(b, dt); E.yaw[i] += dt * 4; b.ex -= dt; if (b.t > .4 && b.ex <= 0) { b.ex = .085; for (let k = 0; k < 3; k++) { const a = b.t * 2.3 + k * TAU / 3; Bullets.fire(E.x[i], E.y[i], E.z[i], sin(a), cos(a), 9.5, E.dmg[i] * .5, { c: 0xffb3cc, r: .36, by: 'The Mothership' }); } if (chance(.3)) Sfx.at('pew', E.x[i], E.z[i], .4); } if (b.t > 3.1) { b.ex = 0; b.st = 'walk'; b.t = 0; b.cd = rnd(1.2, 2); } }
  },
  agitator(b, dt, i, q) {
    if (!b.rage && E.hp[i] < E.mhp[i] * .5) { b.rage = true; b.st = 'roar'; b.t = 0; b.n = 0; UI.banner('HEAVY DUTY MODE', 'It found the setting', 2.4); Sfx.play('horn', 1, 1.2); }
    b.tilt = damp(b.tilt, 0, 5, dt); b.door = damp(b.door || 0, b.st === 'cannon' || b.st === 'roar' || b.st === 'load' ? 1 : .08 + .08 * sin(Clock.t * 9), 8, dt);
    if (b.st === 'walk') { this.walk(b, dt, 5.4 * q); this.settle(b, dt); b.wob = 1; if (b.t > b.cd) this.next(b, ['hop', 'spin', 'cannon', this.dist(b) > 16 ? 'hop' : 'spin', 'load']); }
    else if (b.st === 'roar') { this.settle(b, dt); b.wob = 3; if (chance(.6)) Fx.puff(E.x[i] + rnd(-2, 2), E.y[i] + 5.5, E.z[i] + rnd(-2, 2), 0, 5, 0, 0xff6a5a, .5, 1.4, .6, .7); if (b.t > .6 && !b.n) { b.n = 1; Cam.addShake(.9); this.ring(E.x[i], E.z[i], E.y[i], 26, 15, E.dmg[i] * .7, 0xff5a5f); } if (b.t > 1.5) { b.st = 'walk'; b.t = 0; b.cd = .5; } }
    else if (b.st === 'hop') { const T0 = 1.02 / q; if (b.t < .3) { b.sq = -.28; this.face(b, dt, 8); this.settle(b, dt); b.x0 = E.x[i]; b.z0 = E.z[i]; b.y0 = E.y[i]; const d = min(this.dist(b), 17), a = E.yaw[i]; b.tx = b.x0 + sin(a) * d + P.vx * .25; b.tz = b.z0 + cos(a) * d + P.vz * .25; } else { const k = clamp01((b.t - .3) / T0), g = T.height(b.tx, b.tz); if (b.t - dt < .3) Sfx.at('jumpBig', E.x[i], E.z[i], 1, .7); E.x[i] = lerp(b.x0, b.tx, k); E.z[i] = lerp(b.z0, b.tz, k); E.y[i] = lerp(b.y0, g, k) + sin(k * PI) * 7.5; b.tilt = sin(k * PI) * .3; Fx.mark(1, b.tx, b.tz, 5.4, 0xff3355, .95, k); if (k >= 1) { b.sq = -.42; this.slam(b, 5.4, true); this.ring(E.x[i], E.z[i], E.y[i], 23, 14 * q, E.dmg[i] * .75, 0x7fdcff); if (++b.n >= (b.rage ? 4 : 3)) { b.st = 'rest'; b.t = 0; } else b.t = .05; } } }
    else if (b.st === 'spin') { const w = .8; b.wob = 2; if (b.t < w) { this.settle(b, dt); b.sq = sin(b.t * 40) * .06; Fx.mark(1, E.x[i], E.z[i], 12.5, 0x36b7ff, .5, b.t / w); b.jet = E.yaw[i]; } else { b.spin += dt * 9; b.jet += dt * 1.75 * q; const a = atan2(P.x - E.x[i], P.z - E.z[i]); E.x[i] += sin(a) * 4.6 * q * dt; E.z[i] += cos(a) * 4.6 * q * dt; this.settle(b, dt); E.yaw[i] = b.spin; const n = b.rage ? 4 : 3, L = 12.5; for (let k = 0; k < n; k++) { const j = b.jet + k / n * TAU, sx = sin(j), sz = cos(j), x0 = E.x[i] + sx * 2.2, z0 = E.z[i] + sz * 2.2, x1 = E.x[i] + sx * L, z1 = E.z[i] + sz * L; const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, ym = T.height(xm, zm) + .7, y0 = T.height(x0, z0) + 1, y1 = T.height(x1, z1) + .5; const c = lc(0x66d9ff); Fx.beams.raw(x0, y0, z0, .5, xm, ym, zm, .95, c[0], c[1], c[2], 0); Fx.beams.raw(xm, ym, zm, .5, x1, y1, z1, .95, c[0], c[1], c[2], 0); if (chance(.7)) { const u = rnd(.2, 1), x = lerp(x0, x1, u), z = lerp(z0, z1, u); Fx.puff(x, T.height(x, z) + .5, z, rnd(-1, 1), rnd(1, 3), rnd(-1, 1), 0xdff6ff, .2, .7, .4, .7); } const dx = P.x - E.x[i], dz = P.z - E.z[i], al = dx * sx + dz * sz, si = abs(dx * sz - dz * sx); if (al > 2 && al < L && si < .85 && P.y < T.height(P.x, P.z) + 1.05) Combat.hurt(E.dmg[i] * .7, -sz, sx, -1, b.f.name); } if (chance(.15)) Sfx.at('steam', E.x[i], E.z[i], .3); if (b.t > w + 4.2) { b.st = 'rest'; b.t = 0; } } }
    else if (b.st === 'cannon') { this.settle(b, dt); this.face(b, dt); const n = b.rage ? 15 : 9; if (b.t > .55 + b.n * .13 && b.n < n) { b.n++; b.sq = .12; const a = rnd(TAU), r = b.n % 3 === 0 ? 0 : rnd(2, 8); this.lob(E.x[i] + sin(E.yaw[i]) * 2.2, E.y[i] + 3, E.z[i] + cos(E.yaw[i]) * 2.2, P.x + P.vx * .7 + cos(a) * r, P.z + P.vz * .7 + sin(a) * r, 1.05, 3.1, E.dmg[i] * .8, pick([0xff5c9e, 0x5fb8ff, 0x7ad9a0, 0xffd23f])); Sfx.play('toss', .8, .7); } if (b.t > .7 + n * .13 + .5) { b.st = 'rest'; b.t = 0; } }
    else if (b.st === 'load') { this.settle(b, dt); this.face(b, dt); if (b.t > .5 && !b.n) { b.n = 1; Sfx.at('brood', E.x[i], E.z[i], 1, .7); const ty = pick(['soap', 'drip', 'bunny', 'peg']); for (let k = 0; k < (b.rage ? 13 : 9); k++) { const a = E.yaw[i] + rnd(-1.1, 1.1), j = Director.put(FI[ty], E.x[i] + sin(a) * 3, E.z[i] + cos(a) * 3, { instant: 1, y: E.y[i] + 2 }); if (j >= 0) { E.kx[j] = sin(a) * rnd(8, 18); E.kz[j] = cos(a) * rnd(8, 18); E.vy[j] = rnd(5, 9); E.air[j] = 1; } } } if (b.t > 1.2) { b.st = 'walk'; b.t = 0; b.cd = .8; } }
    else { b.wob = .3; this.settle(b, dt); if (b.t > 1.25 / q) { b.st = 'walk'; b.t = 0; b.cd = rnd(.6, 1.3) / q; } }
  },

  update(dt) {
    for (let k = this.rings.length - 1; k >= 0; k--) { const r = this.rings[k]; r.r += r.v * dt; const a = 1 - sstep(r.max * .7, r.max, r.r); Fx.mark(2, r.x, r.z, r.r, r.hex, 1.5 * a); Fx.mark(2, r.x, r.z, r.r * .97, 0xffffff, .9 * a); if (chance(.8)) { const t = rnd(TAU), x = r.x + cos(t) * r.r, z = r.z + sin(t) * r.r; Fx.puff(x, T.height(x, z) + .4, z, 0, 1.6, 0, r.hex, .3, .7, .3, .6 * a); } const d = hypot(P.x - r.x, P.z - r.z); if (!r.hit && a > .15 && abs(d - r.r) < .75 && P.y < T.height(P.x, P.z) + .75) { r.hit = true; Combat.hurt(r.dmg, r.x - P.x, r.z - P.z, -1, 'A shockwave'); } if (r.r > r.max) this.rings.splice(k, 1); }
    for (let k = this.pools.length - 1; k >= 0; k--) { const p = this.pools[k]; p.t -= dt; Fx.mark(4, p.x, p.z, p.r * 1.25, 0x5a1a10, min(1, p.t) * .9); Fx.mark(5, p.x, p.z, p.r * (.9 + .1 * sin(Clock.t * 9 + p.x)), 0xff7a1f, min(1, p.t) * .9); if (chance(.18)) Fx.puff(p.x + rnd(-p.r, p.r) * .6, T.height(p.x, p.z) + .2, p.z + rnd(-p.r, p.r) * .6, 0, 2.6, 0, 0xffb03a, .25, .05, .5, .9, 0, .7); if (P.ground && hypot(P.x - p.x, P.z - p.z) < p.r * .9) Combat.hurt(p.dmg, 0, 0, -1, 'Hot scorch marks'); if (p.t <= 0) this.pools.splice(k, 1); }
    for (let k = this.arcs.length - 1; k >= 0; k--) { const a = this.arcs[k]; a.t += dt; if (a.t < 0) continue; const u = a.t / a.T; Fx.mark(1, a.tx, a.tz, a.r, 0xff3355, .8, clamp01(u)); if (u >= 1) { this.arcs.splice(k, 1); Fx.boom(a.tx, a.ty, a.tz, a.r, a.hex); Fx.burst(a.tx, a.ty + .3, a.tz, [a.hex, 0xffffff], 7, 6, 1.1, 8); Sfx.at('splat', a.tx, a.tz, .7); if (hypot(P.x - a.tx, P.z - a.tz) < a.r + .2 && P.y < a.ty + 2.6) Combat.hurt(a.dmg, a.tx - P.x, a.tz - P.z, -1, 'Flying laundry'); continue; } const x = lerp(a.x, a.tx, u), z = lerp(a.z, a.tz, u), y = lerp(a.y, a.ty, u) + sin(u * PI) * 7; Bullets.pool.put(x, y, z, a.t * 8, 2.3, a.hex, .1, 0, 0, a.t * 9); }
  },
  draw(i) {
    const b = this.list.find(q => q.i === i); if (!b) return; const o = this.meshes[b.k], u = o.material.uniforms, t = Clock.t; o.visible = true; const w = 1 - b.sq * .5, wob = b.wob ? sin(t * 34) * .018 * b.wob : 0;
    o.position.set(E.x[i], E.y[i] + (b.k === 'mother' ? 1.2 : 0), E.z[i]); o.rotation.set(b.tilt, E.yaw[i], wob, 'YXZ'); o.scale.set(E.sz[i] * w, E.sz[i] * (1 + b.sq), E.sz[i] * w); o.updateMatrixWorld(); u.uFlash.value = clamp01(E.fl[i]) * .55 + (b.rage ? .06 + .05 * sin(t * 12) : 0);
    const B = u.uBones.value, set = (n, px, py, pz, rx, ry, rz, s = 1) => { _e1.set(rx, ry, rz); _q1.setFromEuler(_e1); _s1.set(s, s, s); _p1.set(px, py, pz); B[n].compose(_p1, _q1, _s1); _m1.makeTranslation(-px, -py, -pz); B[n].multiply(_m1); };
    if (b.k === 'press') set(1, 0, 1.2, -1.8, sin(t * 7) * .15, sin(t * 5) * .3, 0);
    if (b.k === 'mother') { const a = sin(b.wing) * .62 + .15; set(1, -.55, .4, 0, 0, 0, -a); set(2, .55, .4, 0, 0, 0, a); }
    if (b.k === 'agitator') { set(1, -1.45, 2.75, 1.95, 0, -(b.door || 0) * 1.25, 0); const arm = b.st === 'spin' && b.t > .8 ? 1.05 : sin(t * 6) * .18; set(2, -2.1, 3.7, 0, sin(t * 6) * .3, 0, -arm); set(3, 2.1, 3.7, 0, -sin(t * 6) * .3, 0, arm); set(4, 0, 5.35, -1.7, -(b.door || 0) * .5 - abs(sin(t * 10)) * .06, 0, 0); set(5, 0, 2.75, 1.74, 0, 0, t * (b.st === 'spin' ? 16 : 3)); set(6, 0, 5.3, 0, 0, t * .4, 0, 1 + sin(t * 4) * .05); }
    if (Quality.blobs) Fx.blob(E.x[i], E.z[i], E.r[i] * 1.6, .4);
  },
  /** Called when a boss runs out of health. */
  dead(i) {
    const b = this.list.find(q => q.i === i); if (!b) return; const x = E.x[i], y = E.y[i], z = E.z[i], f = b.f; this.list.splice(this.list.indexOf(b), 1); this.meshes[b.k].visible = false; E.st[i] = 0; UI.boss(null); this.pools.length = this.arcs.length = this.rings.length = 0;
    Game.hitStop(.14); Cam.addShake(1); vibe(200); Sfx.play('bossDie', 1); for (let k = 0; k < 4; k++) Combat.blast(x + rnd(-2, 2), y + rnd(0, 2), z + rnd(-2, 2), 5, 30, pick(f.c), .08 + k * .12); Fx.burst(x, y + 2, z, [...f.c, 0xffe14d, 0xffffff], 44, 14, 1.8, 15);
    for (let k = 0; k < 12; k++) Drops.add(0, f.gem / 12, x, y + 1, z, 2.6); for (let k = 0; k < 14; k++) Drops.add(1, 1 + floor(Run.t / 130), x, y + 1, z, 2.8); Drops.add(2, 0, x, y, z, 1.4); Run.bosses++; Run.bossTok = (Run.bossTok || 0) + f.tok;
    for (const q of Bullets.a) q.on = false; const big = b.k === 'agitator'; if (big) setTimeout(() => { if (Game.run && Game.state !== 'pause') Sfx.play('win', 1); }, 1300); if (!this.list.length) Music.mood(Run.final ? 'final' : 'run', big ? 4.6 : 1.4); if (big) { Run.boss++; Game.bossWin(); UI.banner('THE AGITATOR IS BROKEN', 'Out of warranty, too', 4); } else UI.banner(f.name + ' is down!', 'Grab the prize', 2.6);
    const n = b.k === 'agitator' ? 2 : 1; for (let k = 0; k < n; k++) { const a = rnd(TAU), X = x + cos(a) * (k * 3.2), Z = z + sin(a) * (k * 3.2); World.chests.push({ x: X, y: T.height(X, Z), z: Z, yaw: rnd(TAU), open: 0, st: 0, t: 0, sh: 0, free: true, best: b.k === 'agitator' ? 2 : 1 }); }
  }
};
