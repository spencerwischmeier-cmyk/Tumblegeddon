/* ---------------------------------------------------------------
   ENEMY AND WEAPON MODELS. All face +Z. Anim: 1 leg 2 wing 3 jaw 4 slither 5 jelly 6 roll 7 door 8 float
   --------------------------------------------------------------- */
/** Cheap googly eyes (46 triangles a pair) with optional angry brows. */
function eyes(m, x, y, z, r, o = {}) {
  for (const s of [-1, 1]) {
    const k = o.odd && s > 0 ? .78 : 1, p = [s * x, y + (k < 1 ? r * .12 : 0), z];
    m.lathe([[r * k, 0], [r * .8 * k, r * .44], [0, r * .66]], 6, { c: o.white || 0xffffff, p, r: [PI / 2, 0, 0], m: .3, sm: true, open: true, a: o.a });
    m.lathe([[r * .5 * k, r * .6], [0, r * .86]], 6, { c: o.pupil || 0x1a1420, p: [p[0] - s * r * .12, p[1] - r * .06, p[2]], r: [PI / 2, 0, 0], m: o.glow ? .95 : .3, open: true, a: o.a });
    if (o.brow) m.box(r * 1.9, r * .5, r * .55, { c: o.brow, p: [s * x * .96, y + r * .95, z + r * .3], r: [.15, 0, s * (o.ang ?? .45)], a: o.a });
  }
}
const starPts = (n, R, r, rot = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * TAU + rot, q = i & 1 ? r : R; return [cos(a) * q, sin(a) * q]; });
const discPts = (n, r, kx = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [cos(a) * r * kx, sin(a) * r]; });

const EnemyGeo = {
  bunny(pv, sw) {
    const m = new MB(), f = (c, n) => n[1] > .35 ? 0xf4eefb : n[1] < -.35 ? 0xa99fc0 : 0xd3c8e6;
    m.sph(.5, 1, { c: f, p: [0, .52, 0], s: [1, .92, .98], bump: .22, seed: 3, m: MAT.fluff, sm: .55 });
    for (const s of [-1, 1]) {
      m.push([s * .19, .9, -.06], [-.18, 0, s * -.22]); m.box(.17, .62, .1, { c: 0xe4dbf2, p: [0, .28, 0], tx: .55, m: MAT.fluff }); m.box(.08, .42, .03, { c: 0xffa3c4, p: [0, .26, .055], tx: .5 }); m.pop();
      m.sph(.15, 0, { c: 0xb8add0, m: MAT.fluff, sm: .5, p: [s * .24, .1, .18], s: [1, .6, 1.6], a: [1, .3, 0, s > 0 ? 0 : PI] });
    }
    eyes(m, .19, .66, .38, .16, { brow: 0x6d5f8a, ang: .4 });
    m.box(.17, .14, .05, { c: 0xffffff, p: [0, .4, .5], tx: .85 }); m.sph(.05, 0, { c: 0xff6f9f, p: [0, .52, .5] });
    m.sph(.15, 0, { c: 0xffffff, p: [0, .46, -.52], m: MAT.fluff, sm: .6 });
    return m.ao(.35, 0, .7).geo('inst', pv, sw);
  },
  moth(pv, sw) {
    const m = new MB(), wing = [[0, .02], [.3, -.34], [.72, -.42], [1.02, -.1], [.98, .34], [.62, .52], [.2, .34]];
    m.sph(.27, 1, { c: (c, n) => c[2] > .02 ? 0xf1d3a2 : (c[2] * 9 | 0) & 1 ? 0xb87b4b : 0xdaa66b, p: [0, .3, 0], s: [.95, .9, 1.55], bump: .1, m: MAT.fluff, sm: .5 });
    for (const s of [-1, 1]) {
      m.push([s * .16, .38, 0], [-PI / 2 + .12, 0, 0], [s, 1, 1]);
      m.prism(wing, .05, { c: 0xf6e2bd, m: MAT.plain, a: [2, s * .16, .38, 0], cen: [.5, .05] }); m.pop();
      m.push([s * .16, .41, 0], [-PI / 2 + .12, 0, 0], [s, 1, 1]);
      m.prism(discPts(7, .17).map(p => [p[0] + .66, p[1] + .1]), .05, { c: 0xff7a9c, a: [2, s * .16, .38, 0] }); m.prism(discPts(6, .08).map(p => [p[0] + .66, p[1] + .1]), .08, { c: 0x4a2a4f, a: [2, s * .16, .38, 0] }); m.pop();
      m.cyl(.022, .012, .36, 4, { c: 0x7a4b2e, p: [s * .11, .56, .42], r: [.7, 0, s * -.4] }); m.sph(.05, 0, { c: 0xff7a9c, p: [s * .18, .7, .54] });
    }
    eyes(m, .13, .36, .36, .13, { white: 0xffe9f0, pupil: 0xb3123f });
    return m.ao(.25, 0, .5).geo('inst', pv, sw);
  },
  peg(pv, sw) {
    const m = new MB(), w = [0xe9b06a, 0xd49650, 0xf3c488];
    const slab = (a, z, r) => { m.push([0, .28, z], r); m.box(.42, 1.15, .15, { c: (c, n) => abs(n[2]) > .8 ? w[0] : n[1] > .5 ? w[2] : w[1], p: [0, .5, 0], tz: .8, m: MAT.wood, a }); m.box(.42, .09, .05, { c: 0xa86a30, p: [0, .8, z > 0 ? -.1 : .1], m: MAT.wood, a }); m.pop(); };
    slab(null, .13, [.06, 0, 0]); slab([3, .74, 0, .75], -.13, [-.06, 0, 0]);
    m.tor(.13, .04, 7, 3, { c: 0xcfd6e2, p: [.12, .74, 0], r: [0, PI / 2, 0], m: .4 }); m.tor(.13, .04, 7, 3, { c: 0xcfd6e2, p: [-.12, .74, 0], r: [0, PI / 2, 0], m: .4 });
    for (const s of [-1, 1]) { m.box(.11, .3, .11, { c: 0x8a5526, m: MAT.wood, p: [s * .13, .17, 0], a: [1, .3, 0, s > 0 ? 0 : PI] }); m.box(.15, .08, .26, { c: 0x5f3a1c, p: [s * .13, .04, .05], a: [1, .3, 0, s > 0 ? 0 : PI] }); }
    eyes(m, .11, .98, .235, .115, { brow: 0x7a431a, ang: .55 });
    return m.ao(.3, 0, .8).geo('inst', pv, sw);
  },
  spool(pv, sw) {
    const m = new MB(), a = [6, .55, 0, 1];
    m.cyl(.4, .4, .5, 12, { c: (c, n, i) => i % 3 ? 0x17c3b2 : 0x0f9c90, p: [0, .55, 0], r: [0, 0, PI / 2], a });
    for (let k = 0; k < 3; k++) m.cyl(.435, .435, .055, 12, { c: k & 1 ? 0x0f9c90 : 0x4fe3d3, p: [(k - 1) * .15, .55, 0], r: [0, 0, PI / 2], a, open: true });
    for (const s of [-1, 1]) {
      m.cyl(.56, .56, .13, 12, { c: (c, n, i) => i < 12 ? 0xd99c5b : 0xf0bd7e, m: MAT.wood, p: [s * .32, .55, 0], r: [0, 0, PI / 2], a });
      m.cyl(.13, .13, .02, 6, { c: 0x5b3418, p: [s * .39, .55, 0], r: [0, 0, PI / 2], a });
      m.push([s * .385, .55, 0], [0, s * PI / 2, 0]); for (const q of [-1, 1]) { m.lathe([[.13, 0], [.1, .05], [0, .07]], 7, { c: 0xffffff, p: [q * .22, .12, 0], r: [PI / 2, 0, 0], m: .3, open: true, a }); m.lathe([[.06, .06], [0, .1]], 6, { c: 0x1a1420, p: [q * .2, .1, 0], r: [PI / 2, 0, 0], open: true, a }); }
      m.box(.3, .07, .04, { c: 0x7a2230, p: [0, -.2, .01], a }); m.pop();
    }
    return m.geo('inst', pv, sw);
  },
  stain(pv, sw) {
    const m = new MB(), c1 = 0x9a5a22, c2 = 0xc47a30, a = [5, 5, .11, 0];
    m.lathe([[.72, .02], [.74, .12], [.62, .34], [.44, .6], [.22, .78], [0, .84]], 10, { c: (c, n) => n[1] > .6 ? c2 : n[1] < .15 ? 0x7e4517 : c1, m: .3, a });
    const R = makeRng(8); for (let k = 0; k < 7; k++) { const t = k / 7 * TAU + .3, r = .66 + R() * .16; m.sph(.13 + R() * .08, 0, { c: c1, p: [cos(t) * r, .07, sin(t) * r], s: [1, .6, 1], m: .3, a }); }
    m.sph(.12, 0, { c: 0xe39a4c, p: [.2, .76, -.1], m: .4, a }); m.sph(.08, 0, { c: 0xe39a4c, p: [-.24, .62, -.2], m: .4, a });
    eyes(m, .2, .5, .46, .17, { odd: true, a }); m.box(.3, .1, .06, { c: 0x4a2208, p: [0, .24, .64], a });
    return m.geo('inst', pv, sw);
  },
  shirt(pv, sw) {
    const m = new MB(), st = (c, n) => abs(n[2]) > .5 && (floor((c[0] + 5) * 9) & 1) ? 0xa9c8ff : 0xf3f7ff;
    m.push([0, .55, 0]); m.lathe([[.5, 0], [.46, .2], [.4, .5], [.42, .82], [.3, .98], [.16, 1.02]], 9, { c: (c, n, i) => i % 9 & 1 ? 0xf6f9ff : 0xb4cdfb, sq: .62, a: [5, 3, .05, 0], open: true }); m.pop();
    m.lathe([[.4, 0], [.3, .04], [0, .06]], 9, { c: 0x2a2146, p: [0, .56, 0], sq: .6 });
    for (const s of [-1, 1]) {
      m.push([s * .4, 1.34, 0], [0, 0, s * .5]); m.box(.28, .7, .26, { c: s > 0 ? 0xe4edff : 0xe4edff, p: [s * .06, -.36, 0], a: [2, s * .4, 1.34, 0], tx: .8, tz: .8 }); m.box(.3, .1, .29, { c: 0x7ea5ee, p: [s * .06, -.7, 0], a: [2, s * .4, 1.34, 0] }); m.pop();
      m.push([s * .13, 1.56, .12], [.5, s * -.3, s * -.5]); m.box(.26, .16, .05, { c: 0xffffff }); m.pop();
    }
    m.sph(.2, 1, { c: 0x2a2146, p: [0, 1.66, 0], s: [1.05, 1.1, .95] });
    eyes(m, .1, 1.7, .15, .095, { white: 0xffe14d, pupil: 0xff5a2a, glow: 1 });
    for (let k = 0; k < 3; k++) m.sph(.04, 0, { c: 0xff5c9e, p: [0, .86 + k * .22, .27 + (k === 0 ? .03 : 0)], m: .3 });
    m.tor(.13, .025, 8, 4, { c: 0xcfd6e2, p: [0, 1.98, 0], arc: PI * 1.4, st: -.3, m: .4 }); m.cyl(.025, .025, .14, 5, { c: 0xcfd6e2, p: [0, 1.84, 0], m: .4 });
    return m.geo('inst', pv, sw);
  },
  soap(pv, sw) {
    const m = new MB();
    m.box(.86, .5, .56, { c: (c, n) => n[1] > .6 ? 0xffb0cf : 0xff86b3, p: [0, .5, 0], bv: .13, m: .22 });
    m.box(.5, .02, .3, { c: 0xffd3e4, p: [0, .755, 0] });
    for (const s of [-1, 1]) { m.cyl(.06, .06, .24, 5, { c: 0xd9558a, p: [s * .22, .15, 0], a: [1, .28, 0, s > 0 ? 0 : PI] }); m.box(.17, .09, .26, { c: 0x7a2a55, p: [s * .22, .05, .04], a: [1, .28, 0, s > 0 ? 0 : PI] }); }
    const B = [[-.3, .82, .1, .13], [.28, .84, -.05, .15], [.0, .87, .02, .12]]; for (const [x, y, z, r] of B) m.sph(r, 0, { c: 0xe9fbff, p: [x, y, z], m: .45, sm: true });
    m.cyl(.025, .025, .26, 5, { c: 0x6b4a2f, p: [.05, .98, 0], r: [0, 0, -.35] }); m.sph(.085, 0, { c: 0xffd23f, p: [.1, 1.12, 0], m: 1 });
    eyes(m, .2, .54, .27, .15, { brow: 0x8a1f52, ang: .6 });
    return m.ao(.25, 0, .6).geo('inst', pv, sw);
  },
  towel(pv, sw) {
    const m = new MB(), A = 0x2aa7c9, B = 0xf6f2e4, D = 0x1d86a6;
    m.lathe([[.86, .5], [.95, .7], [.95, 1.0], [.95, 1.2], [.95, 1.5], [.95, 1.7], [.9, 2.1], [.78, 2.24]], 12, { c: (c, n, i) => { const r = i / 12 | 0; return r === 2 || r === 4 ? B : i % 2 ? A : D; }, sq: .86, m: MAT.terry, sm: .35 });
    for (let k = 0; k < 9; k++) { const a = k * .95, r = .68 - k * .068; m.box(.3, .1, .12, { c: k & 1 ? B : A, m: MAT.terry, p: [cos(a) * r, 2.27, sin(a) * r * .86], r: [0, -a + PI / 2, 0] }); }                    // rolled-up swirl
    for (const s of [-1, 1]) {
      m.push([s * 1.0, 1.75, .05]); m.cyl(.2, .27, .95, 7, { c: D, m: MAT.terry, sm: .35, p: [s * .1, -.45, 0], a: [1, 1.75, .05, s > 0 ? 0 : PI] }); m.sph(.36, 0, { c: B, m: MAT.terry, sm: .4, p: [s * .1, -.98, .06], a: [1, 1.75, .05, s > 0 ? 0 : PI], bump: .1 }); m.pop();
      m.cyl(.27, .3, .55, 7, { c: D, m: MAT.terry, sm: .35, p: [s * .42, .3, 0], a: [1, .6, 0, s > 0 ? PI : 0] }); m.box(.5, .2, .66, { c: 0x166a85, p: [s * .42, .1, .08], a: [1, .6, 0, s > 0 ? PI : 0], bv: .06 });
      for (let k = 0; k < 4; k++) m.box(.06, .22, .06, { c: B, p: [s * (.16 + k * .2), .42, .74 - k * .1] });                                                                                    // fringe
    }
    eyes(m, .27, 1.78, .76, .2, { brow: 0x0f4e63, ang: .5 }); m.box(.52, .13, .1, { c: 0x0f3d4f, p: [0, 1.38, .8] }); for (const s of [-1, 1]) m.box(.09, .11, .06, { c: 0xffffff, p: [s * .15, 1.41, .86] });
    return m.ao(.3, 0, 1.6).geo('inst', pv, sw);
  },
  zip(pv, sw) {
    const m = new MB(), a = [4, .35, .2, 0], n = 9;
    for (let k = 0; k < n; k++) {
      const z = .3 - k * .26, w = lerp(.44, .16, pow(k / n, 1.4));
      m.box(w, .15, .27, { c: k & 1 ? 0x3c3f8f : 0x4b50ad, p: [0, .14, z], a, tx: .8 });
      for (const s of [-1, 1]) m.box(.13, .09, .1, { c: 0xffd45e, p: [s * w * .28, .25, z + (s > 0 ? .06 : -.06)], a, m: .42 });
    }
    m.box(.52, .3, .5, { c: 0xffc02e, p: [0, .26, .6], bv: .09, m: .4, tx: .85, a }); m.box(.3, .1, .22, { c: 0x8a1f3a, p: [0, .14, .82], a });
    for (const s of [-1, 1]) m.lathe([[.06, 0], [0, .16]], 4, { c: 0xffffff, p: [s * .13, .2, .86], r: [PI, 0, 0], a });
    m.tor(.15, .04, 9, 4, { c: 0xffc02e, p: [0, .5, .42], r: [-.5, 0, 0], s: [.8, 1.35, 1], m: .42, a });
    eyes(m, .14, .42, .72, .12, { white: 0xeafff2, pupil: 0xc01340, brow: 0xa86a00, ang: .5, a });
    return m.geo('inst', pv, sw);
  }
};

/* ---------- weapons and projectiles ---------- */
const WeaponGeo = {
  ball() { const m = new MB(); m.sph(.34, 1, { c: 0x36b7ff, m: .24, sm: .6 }); const V = []; for (let i = 0; i < 14; i++) { const y = 1 - (i + .5) / 14 * 2, r = sqrt(1 - y * y), a = i * 2.4; V.push([cos(a) * r, y, sin(a) * r]); } for (const v of V) { const p = v.map(c => c * .36); m.push(p, [atan2(hypot(v[0], v[2]), v[1]) * 1, 0, 0]); m.st[m.st.length - 1]; m.pop(); m.sph(.09, 0, { c: 0xbdeaff, m: .3, sm: .5, p: v.map(c => c * .37) }); } return m.geo(); },
  duck() {
    const m = new MB(), Y = 0xffd91f, D = 0xf5b800;
    m.sph(.42, 1, { c: (c, n) => n[1] < -.4 ? D : Y, p: [0, .34, -.04], s: [.92, .78, 1.22], m: .26, sm: .6 }); m.sph(.28, 1, { c: Y, p: [0, .84, .22], m: .26, sm: .6 });
    m.box(.3, .09, .24, { c: 0xff7a1a, p: [0, .78, .5], tz: .8, bv: .03, m: .2 }); m.box(.24, .05, .16, { c: 0xe05f05, p: [0, .71, .47] });
    for (const s of [-1, 1]) { m.sph(.2, 1, { c: D, p: [s * .36, .42, -.1], s: [.4, .75, 1.35], m: .24, sm: .5 }); m.lathe([[.085, 0], [0, .05]], 7, { c: 0x1a1420, p: [s * .15, .92, .42], r: [PI / 2 - .2, 0, s * -.35], open: true, m: .4 }); }
    m.box(.2, .2, .08, { c: Y, p: [0, .56, -.55], r: [-.6, 0, 0], tx: .5 }); return m.geo();
  },
  needle() { const m = new MB(); m.cyl(.055, .055, 1.5, 6, { c: 0xe8edf7, r: [PI / 2, 0, 0], m: .45 }); m.lathe([[.055, 0], [0, .34]], 6, { c: 0xffffff, p: [0, 0, .75], r: [PI / 2, 0, 0], m: .5 }); m.sph(.16, 1, { c: 0xff4f8f, p: [0, 0, -.8], m: .35 }); m.tor(.1, .03, 7, 4, { c: 0xb79be8, p: [0, 0, -.55] }); return m.geo(); },
  gift() { const m = new MB(); m.box(.62, .56, .62, { c: 0xff4d5e, bv: .05 }); m.box(.68, .13, .68, { c: 0xff7580, p: [0, .26, 0], bv: .03 }); m.box(.14, .6, .66, { c: 0xffe14d, p: [0, .02, 0] }); m.box(.66, .6, .14, { c: 0xffe14d, p: [0, .02, 0] }); for (const s of [-1, 1]) m.tor(.14, .05, 8, 4, { c: 0xffe14d, p: [s * .13, .44, 0], r: [0, .3 * s, s * .5], s: [1.15, .8, 1] }); m.sph(.07, 0, { c: 0xffc02e, p: [0, .38, 0] }); return m.geo(); },
  hanger() { const m = new MB(); m.push([0, 0, 0], [PI / 2, 0, 0]); const c = { c: 0xff9f43, m: .25 }; const bar = (x0, y0, x1, y1, r = .055) => m.cyl(r, r, hypot(x1 - x0, y1 - y0) + r, 6, { ...c, p: [(x0 + x1) / 2, (y0 + y1) / 2, 0], r: [0, 0, atan2(y1 - y0, x1 - x0) - PI / 2] }); bar(-.8, -.22, .8, -.22); bar(-.8, -.22, 0, .22); bar(.8, -.22, 0, .22); bar(0, .2, 0, .36, .04); m.tor(.14, .035, 9, 5, { c: 0xdfe6f2, p: [.0, .5, 0], arc: PI * 1.35, st: -.6, m: .45 }); for (const s of [-1, 1]) m.sph(.09, 0, { ...c, p: [s * .8, -.22, 0] }); m.pop(); return m.geo(); },
  roller() { const m = new MB(), a = [6, 0, 0, 1]; m.cyl(1, 1, 2.1, 16, { c: (c, n, i) => i % 4 === 0 ? 0xd9f3ff : 0xffffff, r: [0, 0, PI / 2], m: .12, sm: .5, a }); for (const s of [-1, 1]) { m.cyl(.55, .55, .12, 12, { c: 0x35a7ff, p: [s * 1.1, 0, 0], r: [0, 0, PI / 2], a, m: .2 }); m.box(.07, .13, .9, { c: 0xffffff, p: [s * 1.17, 0, 0], a }); } const R = makeRng(3); for (let k = 0; k < 16; k++) { const t = R() * TAU, x = R.range(-.95, .95); m.sph(.13, 0, { c: R.pick([0xb79ad8, 0x8f7fb8, 0xffa3c4, 0x7fd0c0]), p: [x, cos(t) * 1.0, sin(t) * 1.0], a, bump: .4, seed: k, m: MAT.fluff }); } return m.geo(); },
  button() { const m = new MB(); m.cyl(.3, .3, .12, 10, { c: 0xffffff, r: [PI / 2, 0, 0], bv: .03, m: .25 }); m.tor(.22, .035, 10, 4, { c: 0xf0f0f0, p: [0, 0, .06], m: .25 }); for (const [x, y] of [[-.07, .07], [.07, .07], [.07, -.07], [-.07, -.07]]) m.box(.055, .055, .135, { c: 0x2a2033, p: [x, y, 0] }); return m.geo(); },
  coin() { const m = new MB(); m.cyl(.3, .3, .09, 12, { c: 0xffcf33, r: [PI / 2, 0, 0], bv: .02, m: .42 }); m.tor(.235, .03, 12, 4, { c: 0xffe88a, p: [0, 0, .045], m: .4 }); m.tor(.235, .03, 12, 4, { c: 0xffe88a, p: [0, 0, -.045], m: .4 }); m.box(.07, .24, .115, { c: 0xe89f00, m: .3 }); return m.geo(); },
  shard() { const m = new MB(); m.box(.2, .2, .2, { c: 0xffffff, tx: .5, tz: .5 }); return m.geo(); }
};
