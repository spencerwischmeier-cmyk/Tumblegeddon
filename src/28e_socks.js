/* ---------------------------------------------------------------
   SOCKS: the other six. Same skeleton as the first four, very different wardrobes.
   --------------------------------------------------------------- */
/** Eyebrows, for socks with opinions. */
const brows = (m, c, a, y = 2.2, w = .27, up = 0) => { m.push().set({ b: 0, t: 1 }); for (const s of [-1, 1]) m.box(w, .075, .09, { c, p: [s * .2, y + (s > 0 ? up : 0), .33], r: [.1, 0, s * a], bv: .025 }); m.pop(); };
Object.assign(HERO_LOOK, {
  /** Old money: top hat, monocle, waxed moustache. */
  cash: {
    base: 0xb0adcb, patch: 0x6a6394, shoe: 0x241d38, sole: 0xf4f1e6, hand: 0xffffff, limb: 0x9c99ba, mouth: 0x5a1f35, tongue: 0xff8fa0, seg: 16,
    ring: (i, j) => i < 7 ? ((j === 11 || j === 12) && i > 1 ? 0xf7f4ea : 0x49397c) : i === 7 ? 0xf7f4ea : j & 1 ? 0xa4a1c0 : 0xb6b3d2,
    extra(m) {
      m.push([0, 2.08, -.2], [-.36, 0, .1]).set({ b: 0, t: 1 }); m.cyl(.5, .5, .05, 34, { c: 0x2b2340, bv: .02 }); m.cyl(.325, .36, .56, 30, { c: 0x342a4e, p: [0, .29, 0], bv: .03 }); m.cyl(.34, .345, .12, 30, { sm: true, c: 0xffc62b, p: [0, .09, 0], open: true, m: .3 }); m.box(.12, .14, .04, { c: 0xffe88a, p: [.12, .09, .33], m: .4 }); m.pop();
      m.push().set({ b: 0, t: 1 }); m.tor(.2, .026, 34, 8, { sm: true, c: 0xffc62b, p: [.205, 1.985, .455], r: [-.1, .12, 0], m: .45 }); const hang = sockPt(12.3, .06, .014); for (let k = 0; k < 15; k++) m.sph(.0175, 1, { c: 0xffc62b, p: k < 4 ? [.385, 1.89, .455].map((v, i) => lerp(v, hang[i], k / 4)) : sockPt(12.3 - (k - 4) * .37, .06 + (k - 4) * .02, .014), m: .45, sm: true });
      for (const s of [-1, 1]) { m.sph(.11, 2, { sm: true, c: 0xffffff, p: [s * .11, 1.585, .845], s: [1.25, .6, .6], r: [0, s * .3, s * -.2] }); m.sph(.08, 2, { sm: true, c: 0xf2effa, p: [s * .245, 1.6, .77], s: [1.35, .6, .6], r: [0, s * .6, s * .25] }); m.tor(.055, .028, 18, 8, { sm: true, c: 0xf2effa, p: [s * .35, 1.67, .68], arc: PI * 1.5, st: s > 0 ? -PI * .6 : PI * .1 }); } m.pop();
      m.push().set({ b: 0, t: .55 }); for (const s of [-1, 1]) m.prism([[0, 0], [s * .2, .12], [s * .2, -.12]].sort((a, b) => s * (a[1] - b[1]) || 0), .07, { c: 0xff4f93, p: [0, 1.12, .385], cen: [s * .12, 0] }); m.sph(.055, 1, { c: 0xe03278, p: [0, 1.12, .4] }); m.pop();
      m.push().set({ b: 0, t: .2 }); for (const y of [.7, .85, 1.0]) m.sph(.036, 1, { c: 0xffc62b, p: [0, y, .358], m: .45 }); m.tor(.17, .017, 12, 4, { c: 0xffc62b, p: [.17, .86, .315], arc: PI, st: PI, r: [0, .45, 0], m: .45 }); m.pop();
    }
  },
  /** Lost at sea: bicorne, eyepatch, hook. */
  fishnet: {
    base: 0x2f94b8, patch: 0xf2c88e, shoe: 0x5b3a22, sole: 0xffc62b, hand: 0x2f94b8, limb: 0x2782a3, mouth: 0x3a1020, tongue: 0xff7a93, seg: 16,
    ring: (i, j) => i < 4 ? (i & 1 ? 0xffffff : 0xe0463f) : (i + j) % 4 === 0 || (i - j + 64) % 4 === 0 ? 0xf6e7c3 : 0x2f94b8,
    extra(m) {
      const hat = [[-.66, -.02], [-.36, -.1], [0, -.13], [.36, -.1], [.66, -.02], [.55, .2], [.32, .4], [0, .5], [-.32, .4], [-.55, .2]];
      m.push([0, 2.13, -.1], [-.3, 0, .07]).set({ b: 0, t: 1 }); m.prism(hat.map(p => [p[0] * 1.07, p[1] * 1.12]), .2, { c: 0xffc62b, cen: [0, .1], m: .25 }); m.prism(hat, .34, { c: 0x2a2144, cen: [0, .1], bv: .1 }); m.cyl(.15, .15, .05, 28, { c: 0xffffff, m: MAT.plain, p: [0, .16, .18], r: [PI / 2, 0, 0], bv: .015 }); for (const s of [-1, 1]) { m.sph(.035, 0, { c: 0x2a2144, p: [s * .055, .175, .205] }); m.box(.36, .035, .03, { c: 0xe9e4f5, p: [0, .06, .175], r: [0, 0, s * .5] }); } m.pop();
      m.push().set({ b: 0, t: 1 }); m.lathe([64, 50, 36, 22, 10, 0].map(a => [sin(a * DEG) * .197, cos(a * DEG) * .197]), 26, { c: 0x241c3a, m: .08, sm: true, open: true, p: [-.195, 1.985, .27], r: [PI / 2 + .02, 0, 0] }); m.tor(.192, .017, 34, 6, { c: 0x241c3a, m: .08, sm: true, p: [-.195, 1.985, .27], r: [0, PI / 2, .75] }); m.pop(); wrapBand(m, 11.2, 11.5, .018, { c: 0x241c3a, m: .08 });
      m.push().set({ b: 5, t: 1 }); for (let k = 0; k < 7; k++) { const a = PI * (.05 + .9 * k / 6); m.sph(.09 + .035 * sin(a), 1, { c: k & 1 ? 0xe2872e : 0xc96f1f, p: [cos(a) * .28, 1.4 - .12 * sin(a), .42 + sin(a) * .27], bump: .16, seed: k }); } m.sph(.075, 2, { sm: true, c: 0xffc62b, p: [0, 1.17, .7], m: .35 }); m.sph(.07, 1, { c: 0xe2872e, p: [0, 1.08, .7] }); m.pop();
      m.push().set({ b: HB.armL, t: .5 }); m.cyl(.13, .1, .15, 9, { c: 0xffc62b, p: [-.37, .75, .01], m: .4 }); m.tor(.12, .035, 11, 6, { c: 0xe6ecf8, p: [-.37, .55, .05], arc: PI * 1.35, st: PI * .55, r: [0, -PI / 2, 0], m: .46 }); m.pop();
      m.push().set({ b: 0, t: .15 }); m.cyl(.375, .37, .09, 16, { c: 0x5b3a22, p: [0, .74, 0], open: true }); m.box(.2, .16, .05, { c: 0xffc62b, p: [0, .74, .365], bv: .03, m: .4 }); m.box(.1, .07, .06, { c: 0x5b3a22, p: [0, .74, .37] }); m.pop();
    }
  },
  /** Nobody sees this one coming: fedora, trench coat, loose tie. */
  malone: {
    base: 0xeed9b4, patch: 0x8a5d3b, shoe: 0x4a2f22, sole: 0xc9a36a, hand: 0xeed9b4, limb: 0xc49a5e, mouth: 0x4d1f28, tongue: 0xff7a93, seg: 16,
    ring: (i, j) => i < 7 ? ((j === 11 || j === 12) && i > 3 ? 0xffffff : (j === 10 || j === 13) && i > 1 ? 0xa97f48 : 0xc9a066) : i === 7 ? 0xa97f48 : 0xeed9b4,
    extra(m) {
      m.push([0, 2.1, -.22], [-.36, 0, -.13]).set({ b: 0, t: 1 }); m.lathe([[.3, .02], [.55, -.02], [.585, .02], [.55, .045], [.3, .06]], 34, { c: 0x5d4334, open: true, sm: .7 }); m.lathe([[.335, 0], [.345, .16], [.3, .33], [.2, .37], [.1, .31], [0, .29]], 30, { c: 0x6b4d3b, sq: 1.05, sm: .6 }); m.cyl(.352, .347, .1, 30, { sm: true, c: 0x23b3a4, p: [0, .085, 0], open: true }); m.box(.05, .2, .02, { c: 0xffc62b, p: [-.3, .2, .16], r: [0, -1, .3] }); m.pop();
      m.push().set({ b: 0, t: .5 }); for (const s of [-1, 1]) { const q = [[.01, -.25], [.27, -.04], [.21, .03], [.3, .07], [.15, .22]].map(p => [s * p[0], p[1]]); m.prism(s > 0 ? q : q.reverse(), .05, { c: 0xb68a50, p: [0, 1.08, .37], r: [-.05, s * .42, 0], cen: [s * .15, .02] }); } m.pop(); wrapBand(m, 7.15, 8.45, .055, { c: 0xb68a50, win: q => sstep(-.78, -.5, sin(q)), fine: 1 });
      m.push().set({ b: 0, t: .3 }); m.box(.1, .3, .035, { c: 0xf0394f, p: [0, .93, .37], tx: .55, r: [.03, 0, .06] }); m.box(.09, .08, .05, { c: 0xc92540, p: [.005, 1.09, .375] }); m.cyl(.372, .372, .085, 14, { c: 0x8a6238, p: [0, .68, 0], open: true }); m.box(.15, .13, .04, { c: 0xffc62b, p: [.06, .68, .37], bv: .02, m: .4 }); m.pop();
      m.push().set({ b: 0, t: 1 }); m.cyl(.018, .012, .3, 5, { c: 0xfff1cf, p: [.2, 1.5, .82], r: [1.25, 0, -.5] }); m.pop();
    }
  },
  /** Silent but fluffy: split toe, red headband and scarf. */
  tabi: {
    base: 0x35406e, patch: 0x4a589a, shoe: 0x1f2542, sole: 0xffffff, hand: 0x35406e, limb: 0x2c355d, mouth: 0x40122a, tongue: 0xff7a93, seg: 14,
    ring: (i, j) => i < 3 ? 0x1f2542 : (j === 9 && i === 5) || (j === 10 && i === 4) || (j === 11 && i === 5) || (j === 12 && i === 6) || (j === 8 && i === 6) ? 0x8fa0ea : 0x35406e,
    extra(m) {
      wrapBand(m, 10.85, 11.75, .038, { c: 0xf0334d }); for (const s of [0, 1]) wrapBand(m, 10.98, 11.62, .056, { c: 0x9fabc6, m: .36, cols: 96, win: q => { const a = abs(wrapAng(q - (s ? .3 : PI - .3))); return 1 - sstep(.3, .36, a); } });
      m.push().set({ b: 0, t: 1 }); m.sph(.155, 2, { c: 0x4a589a, p: [-.125, 1.645, .82], s: [.85, .85, 1.15], sm: true }); m.sph(.185, 2, { c: 0x4a589a, p: [.09, 1.65, .8], s: [.95, .9, 1.15], sm: true }); m.sph(1, 2, { c: 0x141a33, p: [-.036, 1.652, .8], s: [.012, .124, .163], m: MAT.plain, sm: true }); m.pop();
      m.push().set({ b: 7, t: 1 }); for (const s of [-1, 1]) m.box(.12, .64, .03, { c: s > 0 ? 0xf0334d : 0xc92540, p: [s * .1, 1.61, -.41], r: [.5, 0, s * .22], tx: .5 }); m.sph(.075, 2, { c: 0xc92540, p: [0, 1.885, -.235], s: [1.25, .8, 1], sm: true }); m.pop();
      m.push().set({ b: 0, t: .55 }); m.tor(.35, .085, 28, 9, { c: 0xf0334d, p: [0, 1.17, 0], r: [PI / 2, 0, 0], s: [1.03, 1.03, 1.15], sm: true }); m.tor(.35, .06, 28, 8, { c: 0xc92540, p: [0, 1.06, .01], r: [PI / 2 + .08, 0, 0], sm: true }); m.pop(); m.push().set({ b: 7, t: .7 }); m.box(.2, .55, .05, { c: 0xf0334d, p: [.14, .92, -.42], r: [.3, 0, .16], tx: .7 }); m.pop();
      m.push().set({ b: 0, t: .15 }); m.cyl(.36, .36, .1, 14, { c: 0xf0334d, p: [0, .72, 0], open: true }); m.push([.16, .74, .345], [0, .4, .2], .36); m.prism(starPts(6, .47, .22), .1, { c: 0xe3e9f6, m: .42, cen: [0, 0] }); m.cyl(.2, .2, .16, 9, { c: 0x4b3aa8, r: [PI / 2, 0, 0] }); m.pop(); m.pop();
      brows(m, 0x1f2542, .42, 2.17, .3);
    }
  },
  /** Never left 1984: perm, sweatband, hoops, slouch. */
  jazz: {
    base: 0xff5fa8, patch: 0xffe14d, shoe: 0xffffff, sole: 0x5ff0ff, hand: 0xffc9a3, limb: 0x8f5bff, mouth: 0x6b1040, tongue: 0xff9fb5, seg: 16,
    ring: (i, j) => [0xff5fa8, 0xff5fa8, 0x46e6d6, 0x8f5bff, 0x8f5bff, 0xffe14d][(i + (j % 4 < 2 ? 0 : 1)) % 6],
    extra(m) {
      m.push().set({ b: 0, t: 0 }); m.tor(.4, .085, 30, 9, { c: 0x46e6d6, p: [0, .56, 0], r: [PI / 2 + .05, 0, 0], sm: true }); m.pop(); m.push().set({ b: 0, t: .1 }); m.tor(.375, .075, 30, 9, { c: 0xff5fa8, p: [0, .69, 0], r: [PI / 2 - .06, 0, 0], sm: true }); m.pop(); m.push().set({ b: 0, t: .18 }); m.tor(.36, .065, 30, 9, { c: 0xffe14d, p: [0, .81, 0], r: [PI / 2 + .07, 0, 0], sm: true }); m.pop();
      wrapBand(m, 10.9, 11.8, .044, { c: 0x5ff0c8 });
      m.push().set({ b: 7, t: 1 }); const R = makeRng(21), H = [0xd8501c, 0xb23a12, 0xec6c2a]; for (let k = 0; k < 9; k++) { const a = PI * (-.02 + 1.04 * k / 8); m.sph(.2 + R() * .05, 1, { c: H[k % 3], p: [cos(a) * .47, 1.92 + sin(a) * .32, -.16 - sin(a) * .06], bump: .32, seed: k + 1, m: MAT.fluff }); } for (let k = 0; k < 7; k++) { const a = PI * (.02 + .96 * k / 6); m.sph(.22 + R() * .05, 1, { c: H[(k + 1) % 3], p: [cos(a) * .42, 1.7 + sin(a) * .34, -.36], bump: .32, seed: k + 20, m: MAT.fluff }); } m.sph(.2, 1, { c: H[2], p: [.16, 2.27, .0], bump: .3, seed: 40, m: MAT.fluff });
      for (const s of [-1, 1]) m.tor(.115, .022, 28, 7, { sm: true, c: 0xffd23f, p: [s * .45, 1.52, .02], r: [0, .5 * s, 0], m: .45 }); m.pop();
      m.push().set({ b: 0, t: 1 }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) m.box(.03, .1, .03, { c: 0x2b1b3d, p: [s * (.2 + (k - 1) * .09), 2.17 - abs(k - 1) * .03, .37], r: [.4, 0, s * (k - 1) * -.45] }); m.pop();
      for (const s of [-1, 1]) { m.push().set({ b: s < 0 ? HB.armL : HB.armR, t: .5 }); m.cyl(.1, .1, .09, 8, { c: 0x5ff0c8, p: [s * .37, .88, 0], m: MAT.terry }); m.pop(); }
    }
  },
  /** Small, new, livid: bonnet, dummy, nappy. */
  bootie: {
    base: 0xbfe8ff, patch: 0xffffff, shoe: 0xffffff, sole: 0xffb6d0, hand: 0xbfe8ff, limb: 0xaadcf6, mouth: 0x6b2340, tongue: 0xff9fb5, seg: 14,
    ring: (i, j) => i < 4 ? (j & 1 ? 0xffffff : 0xf3f5fb) : i === 4 ? 0xffb6d0 : i & 1 ? 0xd2f0ff : 0xb2e3fb,
    extra(m) {
      m.push([0, 1.82, -.02], [-PI / 2 + .1, 0, 0]).set({ b: 0, t: 1 }); m.lathe([[.47, -.06], [.5, .08], [.46, .26], [.32, .4], [.14, .46], [0, .47]], 30, { c: (c, n, i) => (i / 30 | 0) & 1 ? 0xffc9de : 0xffb0cd, sm: .8 }); for (let k = 0; k < 15; k++) { const a = k / 15 * TAU; m.sph(.095, 1, { c: k & 1 ? 0xffffff : 0xfff0f6, p: [cos(a) * .5, -.05, sin(a) * .5], bump: .1, seed: k }); } m.pop();
      m.push().set({ b: 0, t: .85 }); for (const s of [-1, 1]) { m.prism([[0, 0], [s * .19, .1], [s * .19, -.1]].sort((a, b) => s * (a[1] - b[1])), .05, { c: 0xff7fae, p: [0, 1.13, .385], cen: [s * .11, 0] }); m.box(.055, .2, .02, { c: 0xff7fae, p: [s * .06, 1.02, .385], r: [0, 0, s * .25] }); } m.sph(.05, 1, { c: 0xe85f93, p: [0, 1.13, .405] }); m.pop();
      m.push().set({ b: HB.jaw, t: 1 }); m.sph(.17, 2, { sm: true, c: 0xffe14d, p: [0, 1.51, .85], s: [1.15, .8, .3], m: .25 }); m.sph(.06, 2, { sm: true, c: 0xff7fae, p: [0, 1.51, .9], m: .3 }); m.tor(.1, .028, 28, 8, { sm: true, c: 0xff7fae, p: [0, 1.41, .96], r: [.35, 0, 0], m: .3 }); m.pop();
      m.push().set({ b: 0, t: .1 }); m.box(.24, .04, .04, { c: 0xffc62b, p: [.12, .66, .39], r: [0, .3, .3], m: .42 }); m.sph(.045, 1, { c: 0x5fb8ff, p: [.22, .69, .36], m: .3 }); m.pop();
      m.push().set({ b: 7, t: 1 }); m.tor(.09, .032, 10, 5, { c: 0xffd98a, p: [0, 2.3, .12], arc: PI * 1.5, st: -.4, r: [0, .4, 0] }); m.pop();
      brows(m, 0x5f8fb5, .52, 2.19, .28);
    }
  }
});
