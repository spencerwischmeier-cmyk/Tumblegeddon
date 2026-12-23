/* ---------------------------------------------------------------
   ARSENAL: models for the second dozen weapons. All face +Z.
   --------------------------------------------------------------- */
Object.assign(WeaponGeo, {
  /** Magnifying glass. The lens looks along +Z. */
  lens() {
    const m = new MB(); m.tor(.44, .085, 20, 7, { c: 0xffc83d, m: .44, sm: .7 }); m.cyl(.4, .4, .05, 18, { c: 0x9fe4ff, r: [PI / 2, 0, 0], m: .62 }); m.box(.05, .26, .07, { c: 0xffffff, p: [-.16, .12, .02], r: [0, 0, -.6], m: .9 });
    m.cyl(.07, .07, .14, 8, { c: 0xe39a1c, p: [0, -.56, 0], m: .4 }); m.cyl(.1, .085, .62, 9, { c: (c, n, i) => i & 1 ? 0x7a4a2a : 0x8d5832, p: [0, -.92, 0], m: MAT.wood }); m.sph(.115, 1, { c: 0xffc83d, p: [0, -1.24, 0], m: .42 }); return m.geo();
  },
  /** Ship's anchor: the ring sits towards the hand, the crown points away. */
  anchor() {
    const m = new MB(), S1 = { c: 0x7d8fb8, m: .4 }, D = { c: 0x5d6d94, m: .36 }; m.push([0, 0, 0], [PI / 2, 0, 0]);
    m.box(.2, 1.35, .2, { ...S1, bv: .05 }); m.tor(.19, .06, 11, 6, { c: 0xffc62b, p: [0, -.82, 0], m: .44 }); m.cyl(.075, .075, 1.0, 7, { ...D, p: [0, -.42, 0], r: [0, 0, PI / 2] }); for (const s of [-1, 1]) m.sph(.11, 1, { c: 0xffc62b, p: [s * .5, -.42, 0], m: .42 });
    m.tor(.66, .115, 13, 7, { ...S1, p: [0, .08, 0], arc: PI * .84, st: PI * .08 }); m.sph(.2, 1, { ...S1, p: [0, .74, 0], s: [1.2, .9, 1] });
    for (const s of [-1, 1]) m.prism([[0, .34], [-.27, -.12], [.27, -.12]], .16, { ...D, p: [s * .68, .12, 0], r: [0, 0, s * .28], bv: .04, cen: [0, 0] });
    m.box(.24, .2, .24, { c: 0xff4f6d, p: [0, .02, 0], m: .15 }); m.pop(); return m.geo();
  },
  /** A sewing button with an edge. Lies flat and spins. */
  star() {
    const m = new MB(); m.push([0, 0, 0], [PI / 2, 0, 0]); m.prism(starPts(6, .47, .24), .09, { c: (c, n) => abs(n[2]) > .8 ? 0xe9eefb : 0x9fb0d8, bv: .12, m: .45, cen: [0, 0] }); m.cyl(.25, .25, .17, 12, { c: 0x4b3aa8, r: [PI / 2, 0, 0], bv: .03, m: .28 }); m.tor(.19, .03, 12, 4, { c: 0x8f7bf0, p: [0, 0, .085], m: .3 }); m.tor(.19, .03, 12, 4, { c: 0x8f7bf0, p: [0, 0, -.085], m: .3 });
    for (const [x, y] of [[-.06, .06], [.06, .06], [.06, -.06], [-.06, -.06]]) m.box(.05, .05, .19, { c: 0x17113a, p: [x, y, 0] }); m.pop(); return m.geo();
  },
  boombox() {
    const m = new MB(); m.box(1.5, .84, .42, { c: (c, n) => n[1] > .7 ? 0x6b57b8 : 0x4b3a92, bv: .07, m: .18 }); m.box(1.36, .1, .02, { c: 0xff5fa8, p: [0, .33, .215], m: .5 });
    for (const s of [-1, 1]) { m.cyl(.29, .29, .06, 16, { c: 0x1d1636, p: [s * .44, -.07, .215], r: [PI / 2, 0, 0] }); m.tor(.27, .045, 16, 5, { c: 0x5ff0ff, p: [s * .44, -.07, .25], m: .72 }); m.lathe([[.2, 0], [.09, -.05], [0, .03]], 12, { c: 0xff5fa8, p: [s * .44, -.07, .255], r: [PI / 2, 0, 0], m: .3, open: true }); m.cyl(.05, .05, .14, 6, { c: 0xcfd6e2, p: [s * .58, .47, 0], m: .4 }); }
    m.box(.3, .2, .05, { c: 0x1d1636, p: [0, -.02, .215] }); for (const s of [-1, 1]) m.cyl(.045, .045, .06, 7, { c: 0xffffff, p: [s * .07, -.02, .235], r: [PI / 2, 0, 0] }); for (let k = 0; k < 4; k++) m.box(.07, .055, .05, { c: [0xffe14d, 0x5ff0c8, 0xff5a5f, 0xffffff][k], p: [-.135 + k * .09, -.24, .225], m: .8 });
    m.box(1.24, .09, .12, { c: 0xcfd6e2, p: [0, .56, 0], bv: .03, m: .4 }); m.cyl(.018, .018, .7, 5, { c: 0xcfd6e2, p: [.62, .72, -.1], r: [0, 0, -.45], m: .45 }); m.sph(.045, 0, { c: 0xff5a5f, p: [.77, 1.03, -.1], m: .8 }); return m.geo();
  },
  /** Flat iron, sole plate down, nose to +Z. */
  flat() {
    const m = new MB(), q = [[0, .95], [-.3, .62], [-.5, .1], [-.54, -.72], [.54, -.72], [.5, .1], [.3, .62]], lay = (k, d, y, c, o = {}) => m.prism(q.map(p => [p[0] * k, p[1] * k]), d, { c, p: [0, y, 0], r: [-PI / 2, 0, PI], cen: [0, 0], ...o });
    lay(1, .16, .08, (c, n) => n[1] < -.5 ? 0xffb35a : 0xe3e9f6, { m: .44, bv: .04 }); lay(.93, .34, .32, 0x2fa8d8, { bv: .07, m: .18 }); lay(.74, .24, .58, 0x7fd8f5, { bv: .13, m: .18 });
    m.box(.2, .18, 1.15, { c: 0x2b1b3d, p: [0, 1.08, -.02], bv: .07, m: .2 }); for (const [z, r] of [[.44, .35], [-.46, -.12]]) m.box(.19, .5, .2, { c: 0x2b1b3d, p: [0, .84, z], r: [r, 0, 0], bv: .05, m: .2 }); m.cyl(.17, .17, .08, 10, { c: 0xffc62b, p: [0, .72, 0], m: .42 }); m.sph(.07, 0, { c: 0xff3f55, p: [0, .72, .42], m: .9 }); return m.geo();
  },
  /** Mousetrap with cheese. */
  trap() {
    const m = new MB(); m.box(.72, .1, 1.1, { c: (c, n) => n[1] > .5 ? 0xf0c284 : 0xc98f4e, p: [0, .06, 0], bv: .03, m: MAT.wood }); m.prism([[-.2, -.13], [.24, -.13], [.24, .17]], .26, { c: (c, n) => abs(n[2]) > .5 ? 0xffd23f : 0xffe27a, p: [0, .26, -.26], r: [0, PI / 2, 0], m: .12 }); for (const [x, y, z] of [[.13, .24, -.3], [.13, .19, -.18], [-.13, .25, -.24]]) m.sph(.04, 0, { c: 0xe0a010, p: [x, y, z] });
    m.tor(.3, .032, 10, 5, { c: 0xe6ecf8, p: [0, .13, .14], r: [-PI / 2 + .5, 0, 0], arc: PI, m: .46 }); m.cyl(.06, .06, .66, 7, { c: 0x9fb0d0, p: [0, .15, .12], r: [0, 0, PI / 2], m: .42 }); m.box(.05, .05, .62, { c: 0xe6ecf8, p: [.22, .13, .0], r: [0, .12, 0], m: .42 }); m.box(.36, .02, .16, { c: 0xff3f55, p: [0, .12, .43] }); return m.geo();
  },
  /** Clockwork teeth on feet. The top half chatters. */
  teeth() {
    const m = new MB(), G = 0xff5f86, up = [3, .5, -.32, .62], foot = s => [1, .22, 0, s > 0 ? 0 : PI];
    for (const top of [0, 1]) { const y = top ? .62 : .36, a = top ? up : null; m.lathe([[.44, 0], [.47, .1], [.42, .2], [0, .24]], 12, { c: G, p: [0, top ? y : y, .06], r: [top ? 0 : PI, 0, 0], sq: .95, m: .28, a }); for (let k = 0; k < 7; k++) { const t = PI * (.08 + .84 * k / 6), x = cos(t) * .37, z = sin(t) * .36 + .06, w = k === 3 ? .17 : .14; m.box(w, .17, .1, { c: 0xffffff, p: [x, top ? y - .06 : y + .06, z], r: [0, PI / 2 - t, 0], bv: .025, m: .34, a }); } }
    m.box(.7, .1, .16, { c: 0xe03f68, p: [0, .5, -.3], bv: .03 });
    for (const s of [-1, 1]) { m.cyl(.055, .055, .2, 6, { c: 0xffc62b, p: [s * .2, .12, 0], a: foot(s), m: .3 }); m.box(.2, .09, .34, { c: 0xffc62b, p: [s * .2, .045, .07], bv: .03, a: foot(s), m: .3 }); }
    m.cyl(.035, .035, .22, 6, { c: 0xcfd6e2, p: [0, .5, -.48], r: [PI / 2, 0, 0], m: .42 }); for (const s of [-1, 1]) m.tor(.11, .04, 9, 5, { c: 0xcfd6e2, p: [s * .12, .5, -.6], m: .42 });
    eyes(m, .17, .96, .16, .15, { odd: true, a: up }); return m.geo('inst', 0, .7);
  },
  /** A stack of tilted rings. Spin it and it is a tornado. */
  twist() {
    const m = new MB(), n = 8; for (let k = 0; k < n; k++) { const t = k / (n - 1), r = .16 + pow(t, 1.25) * .86, a = k * 1.3; m.tor(r, .07 + t * .085, 14, 5, { c: k & 1 ? 0xffffff : 0xa9e6f2, p: [cos(a) * .1 * (1 + t), .12 + t * 2.5, sin(a) * .1 * (1 + t)], r: [PI / 2 + cos(a) * .16, sin(a) * .16, 0], sm: .7, m: MAT.fluff }); }
    const R = makeRng(5); for (let k = 0; k < 11; k++) { const t = R.range(.25, 1), r = .3 + pow(t, 1.25) * .86, a = R() * TAU; if (k % 3) m.box(.16, .16, .05, { c: R.pick([0xff6f91, 0xffd23f, 0x7ad9a0, 0x5fb8ff]), p: [cos(a) * r, .12 + t * 2.5, sin(a) * r], r: [R() * 3, R() * 3, 0] }); else m.sph(.1, 0, { c: 0xd8d0ea, p: [cos(a) * r, .12 + t * 2.5, sin(a) * r], m: MAT.fluff }); } return m.geo();
  },
  /** Boxing glove, knuckles to +Z. */
  glove() {
    const m = new MB(), G = 0xf0334d; m.sph(.44, 2, { c: G, p: [0, .02, .12], s: [.98, .92, 1.05], m: .34, sm: .8 }); m.sph(.33, 1, { c: G, p: [0, .12, .3], s: [1.2, .74, .9], m: .34, sm: .8 }); m.sph(.18, 1, { c: 0xd8203c, p: [-.38, .06, .1], s: [.85, .8, 1.45], m: .34, sm: .7 });
    m.cyl(.3, .34, .34, 12, { c: (c, n, i) => i & 1 ? 0xffffff : 0xf3ecdc, p: [0, 0, -.4], r: [PI / 2, 0, 0] }); m.tor(.32, .05, 12, 5, { c: 0xffc62b, p: [0, 0, -.25], m: .4 }); for (const x of [-.13, .13]) m.box(.05, .05, .2, { c: 0xffc62b, p: [x, .31, -.4] }); m.box(.3, .03, .1, { c: 0xffffff, p: [0, .42, .12], m: .8, r: [.1, 0, 0] }); return m.geo();
  },

  /* ---- only for their pictures ---- */
  icCoins() { const m = new MB(), one = (p, r, s) => { m.push(p, r, s); m.cyl(.36, .36, .11, 14, { c: 0xffcf33, r: [PI / 2, 0, 0], bv: .03, m: .42 }); m.tor(.27, .035, 14, 4, { c: 0xffe88a, p: [0, 0, .055], m: .4 }); m.box(.08, .28, .14, { c: 0xe89f00, m: .3 }); m.pop(); }; one([-.42, -.32, 0], [0, .5, .2], .9); one([.02, .02, .1], [.1, .1, -.1], 1); one([.44, .42, 0], [0, -.5, -.3], .86); for (let k = 0; k < 3; k++) m.box(.5 - k * .12, .055, .03, { c: 0xffffff, p: [-.52 + k * .34, .36 - k * .5, -.1], r: [0, 0, .78], m: .8 }); return m.geo(); },
  icBubble() { const m = new MB(); m.push([.22, -.3, 0], [0, 0, -.5]); m.cyl(.06, .07, .9, 8, { c: 0xff6fa8, p: [0, -.36, 0], m: .25 }); m.tor(.3, .06, 16, 6, { c: 0xff6fa8, p: [0, .36, 0], m: .25 }); m.cyl(.27, .27, .02, 14, { c: 0xd9c9ff, p: [0, .36, 0], r: [PI / 2, 0, 0], m: .6 }); m.pop(); for (const [x, y, z, r, c] of [[-.34, .38, .2, .33, 0xaee9ff], [.42, .62, .1, .2, 0xffd0ec], [-.62, -.18, .1, .15, 0xd6f7ff]]) { m.sph(r, 2, { c, p: [x, y, z], m: .58, sm: true }); m.sph(r * .2, 1, { c: 0xffffff, p: [x - r * .35, y + r * .42, z + r * .82], m: 1 }); } return m.geo(); },
  icLeak() { const m = new MB(); m.push([.08, .16, 0], [0, 0, .72]); m.box(.62, .86, .36, { c: 0x2f86e8, bv: .12, tx: .82, m: .24 }); m.box(.44, .4, .38, { c: 0xffffff, p: [0, -.04, 0], bv: .04 }); m.prism(starPts(6, .16, .09), .4, { c: 0xffd23f, p: [0, -.04, 0], cen: [0, 0] }); m.cyl(.15, .15, .2, 9, { c: 0xff6fa8, p: [-.02, .52, 0], m: .25 }); m.tor(.17, .06, 9, 5, { c: 0x2f86e8, p: [.36, .2, 0], m: .24 }); m.pop(); m.lathe([[.1, 0], [.13, .1], [.06, .26], [0, .36]], 9, { c: 0x5fc8ff, p: [-.6, .02, 0], m: .5 }); m.lathe([[.52, 0], [.56, .06], [.38, .13], [0, .15]], 16, { c: 0x5fc8ff, p: [-.34, -.62, 0], m: .5, sq: .8 }); m.sph(.09, 1, { c: 0xe9fbff, p: [-.1, -.47, .24], m: .7 }); return m.geo(); }
});
