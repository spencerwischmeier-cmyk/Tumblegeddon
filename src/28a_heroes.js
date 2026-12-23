/* ---------------------------------------------------------------
   HEROES: lost socks. Bones: 0 body 1/2 legs 3/4 arms 5 jaw 6 spare 7 loose bits 8 eyelids
   --------------------------------------------------------------- */
const HB = { body: 0, legL: 1, legR: 2, armL: 3, armR: 4, jaw: 5, pupil: 6, bit: 7, lid: 8, N: 9 };
const HERO_LOOK = {
  tubbs: {
    base: 0xfbf6e8, patch: 0xe8343f, shoe: 0x2f7be6, sole: 0xffffff, hand: 0xfbf6e8, limb: 0xf1e9d6, mouth: 0x7a1530, tongue: 0xff7a93, seg: 14,
    ring: (i, j) => i === 4 || i === 5 ? 0xe8343f : i === 7 || i === 8 ? 0x2f7be6 : (i < 3 && j & 1) ? 0xe9e0cb : 0xfbf6e8,
    extra(m) {
      m.push().set({ b: 0, t: 1 });
      wrapBand(m, 10.9, 11.75, .036, { c: 0x2f7be6 });                                                                                                          // sweatband
      m.pop();
    }
  },
  purl: {
    base: 0xb79be8, patch: 0x7a4fc4, shoe: 0xff8fb8, sole: 0xfff1e6, hand: 0xb79be8, limb: 0xa78ad9, mouth: 0x5c1a3c, tongue: 0xff8fa8, seg: 16,
    ring: (i, j) => { const k = (j + (i & 1)) % 4; return k === 0 ? 0x9f7fd8 : k === 2 ? 0xcdb6f5 : 0xb79be8; },
    extra(m) {
      m.push().set({ b: 7, t: 1 });
      m.sph(.235, 2, { c: 0xefeaf2, p: [0, 2.1, -.25], s: [1, .88, 1], sm: true });                                                                              // hair bun
      for (const s of [-1, 1]) { m.cyl(.018, .018, .86, 8, { c: 0xffd45e, p: [0, 2.14, -.25], r: [0, 0, s * .95], m: .35, sm: true }); m.sph(.055, 2, { c: s > 0 ? 0xff5d8f : 0x3cc9b0, p: [s * -.35, 2.39, -.25], m: .4, sm: true }); }
      m.pop();
      m.push().set({ b: 0, t: 1 });
      wrapBand(m, 10, 11.85, .075, { c: (i, j) => j & 1 ? 0xe2dae8 : 0xf4f0f6, win: q => sstep(-.24, -.02, sin(q)), fine: 1 });                                      // hair
      for (const s of [-1, 1]) m.tor(.2, .024, 34, 8, { sm: true, c: 0xffc83d, p: [s * .205, 1.99, .47], r: [-.1, s * .12, 0], m: .42 });                                  // glasses
      m.box(.05, .03, .03, { c: 0xffc83d, p: [0, 2.0, .49], m: .42 });
      m.pop();
    }
  },
  toeford: {
    base: 0x35c7b4, patch: 0xffd23f, shoe: 0x3a3550, sole: 0xffd23f, hand: 0x35c7b4, limb: 0x2bb3a2, mouth: 0x3b1440, tongue: 0xff7a93, seg: 14,
    ring: (i, j) => i < 5 ? ((j === 10 || j === 11) ? 0xdfe6ee : 0xffffff) : 0x35c7b4,                                                                         // lab coat
    extra(m) {
      m.push().set({ b: 0, t: 1 });
      const cols = [0xff5a5f, 0xff9f1c, 0xffe14d, 0x5fd35f, 0x7a6bff];                                                                                        // five toes
      for (let k = 0; k < 5; k++) { const a = (k - 2) * .165, big = k === 0 ? 1.35 : 1.05 - k * .06; m.sph(.092 * big, 2, { sm: true, c: cols[k], p: [a, 1.77 - abs(k - 2) * .025, .83 - abs(k - 2) * .035], s: [.95, 1, 1.45] }); }
      for (const s of [-1, 1]) m.tor(.205, .04, 34, 9, { sm: true, c: 0x3a3550, p: [s * .205, 1.99, .43], r: [-.1, s * .12, 0], m: .3 });                                 // goggles
      m.pop();
      m.push().set({ b: 7, t: 1 });
      const R = makeRng(4);                                                                                                                                    // mad hair
      for (let k = 0; k < 13; k++) { const a = PI * (.08 + .84 * k / 12), l = .3 + R() * .22; m.cyl(.085, .008, l, 5, { c: k & 1 ? 0xffffff : 0xe6ecf5, p: [cos(a) * .4, 1.84 + sin(a) * .2, -.2 - sin(a) * .12], r: [-.7 - R() * .3, 0, (PI / 2 - a) * -1.05] }); }
      m.pop();
      m.push().set({ b: 0, t: .25 }); for (const y of [.72, .92]) m.sph(.035, 1, { c: 0x3a3550, p: [0, y, .37], m: .4 }); m.pop();
    }
  },
  nick: {
    base: 0xd92637, patch: 0x1f9d55, shoe: 0x2d2a32, sole: 0xffd23f, hand: 0xffffff, limb: 0xc31f30, mouth: 0x4d0f1c, tongue: 0xff7a93, seg: 14,
    ring: (i, j) => i < 3 ? 0xffffff : (i === 5 || i === 6) ? 0x2d2a32 : 0xd92637,
    extra(m) {
      m.push().set({ b: 0, t: 0 });
      const R = makeRng(9);
      for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; m.sph(.135, 1, { c: k & 1 ? 0xffffff : 0xf0f2f7, p: [cos(a) * .4, .5 + R() * .03, sin(a) * .4], bump: .16, seed: k }); }             // fluffy cuff
      m.pop();
      m.push().set({ b: 0, t: .3 }); m.box(.19, .17, .05, { c: 0xffc83d, p: [0, .985, .37], m: .4, bv: .03 }); m.box(.09, .08, .06, { c: 0x2d2a32, p: [0, .985, .375] }); m.pop();   // belt buckle
      m.push().set({ b: 5, t: 1 });
      for (let k = 0; k < 11; k++) { const a = PI * (.02 + .96 * k / 10); m.sph(.1 + .035 * sin(a), 1, { c: k & 1 ? 0xffffff : 0xeef1f7, p: [cos(a) * .3, 1.41 - .1 * sin(a) - (k & 1) * .03, .4 + sin(a) * .3], bump: .16, seed: k }); }   // beard
      m.pop();
      m.push([0, .98, -.42], [.06, 0, -.55]).set({ b: 0, t: .4 });                                                                                             // candy cane across the back
      const cane = k => k & 1 ? 0xffffff : 0xff3f4f; for (let k = 0; k < 7; k++) m.cyl(.048, .048, .12, 12, { c: cane(k), p: [0, -.42 + k * .12, 0], m: .25, sm: true, open: k > 0 }); m.tor(.13, .048, 24, 10, { c: (c, n, f) => cane(1 + (23 - (f / 10 | 0)) / 4 | 0), p: [.13, .36, 0], arc: PI * 1.1, st: -PI * .1, m: .25, sm: true });
      m.pop();
      m.push().set({ b: 7, t: 1 }); const bell = sockPt(10.5, PI / 2, .1); m.sph(.085, 2, { c: 0xffc83d, p: bell, m: .44, sm: true }); m.tor(.045, .016, 14, 6, { c: 0xe39a1c, p: [0, bell[1] + .1, bell[2] - .02], m: .4, sm: true }); m.pop();
    }
  }
};

/* ---------- the body they all share ---------- */
/** Cuff at the bottom, heel at the back of the head, toe as the nose: [height, forward, half width, half depth, floppiness]. */
const SOCK = [[.44, 0, .385, .385, 0], [.5, 0, .41, .41, .02], [.62, 0, .39, .39, .08], [.72, 0, .352, .352, .14], [.84, 0, .345, .345, .22], [.95, 0, .342, .342, .3], [1.05, 0, .34, .34, .4], [1.15, 0, .342, .345, .5], [1.26, .005, .35, .355, .6], [1.38, .02, .362, .375, .72], [1.51, .06, .376, .405, .84], [1.62, .14, .386, .41, .92], [1.68, .27, .384, .36, 1], [1.69, .42, .372, .3, 1], [1.68, .57, .345, .245, 1], [1.66, .7, .29, .19, 1], [1.645, .79, .185, .115, 1], [1.641, .828, .085, .052, 1]], TIP = SOCK.length - 1;
/** The sock s rings up, curving smoothly from one ring to the next. */
const sockAt = s => { s = clamp(s, 0, TIP); const i = min(TIP - 1, floor(s)), f = s - i, a = SOCK[max(0, i - 1)], c = SOCK[i + 1], d = SOCK[min(TIP, i + 2)]; return SOCK[i].map((b, k) => b + .5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b + 4 * c[k] - d[k] + f * (3 * (b - c[k]) + d[k] - a[k])))); };
/** Which way it runs there, as [up, forward]. */
const sockDir = s => { const a = sockAt(s - .08), b = sockAt(s + .08), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
/** A point on its surface, or off it by some distance. q runs round: a quarter turn is the back of the head. */
const sockPt = (s, q, off = 0) => { const g = sockAt(s), [u, f] = sockDir(s), y = sin(q) * (g[3] + off); return [cos(q) * (g[2] + off), g[0] + y * f, g[1] - y * u]; };
/** Under the snout it folds in on itself: how far to tuck that away, behind the mouth. */
const sockFold = (s, q) => -.075 * sstep(8.5, 9.6, s) * (1 - sstep(11.7, 13, s)) * pow(max(0, -sin(q)), 3);
/** A smooth skin over a grid of points that closes on itself (or not: open). at(i, j): where, c(i, j): colour, k(i, j): knitting, t(i): floppiness, tip and base: points that close the ends. */
function skin(m, rows, cols, at, o) {
  const P = [], N = [], F = [], w = cols + (o.open ? 1 : 0), id = o.open ? (i, j) => i * w + clamp(j, 0, cols) : (i, j) => i * w + (j + w) % w; for (let i = 0; i <= rows; i++) for (let j = 0; j < w; j++) P.push(at(i, j));
  for (let i = 0; i <= rows; i++) { const c = [0, 0, 0]; for (let j = 0; j < w; j++) for (let k = 0; k < 3; k++) c[k] += P[id(i, j)][k] / w; for (let j = 0; j < w; j++) { const p = P[id(i, j)], a = P[id(i, j + 1)], b = P[id(i, j - 1)], u = i < rows ? P[id(i + 1, j)] : o.tip || p, d = i > 0 ? P[id(i - 1, j)] : p, x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2], X = u[0] - d[0], Y = u[1] - d[1], Z = u[2] - d[2]; let n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]; const r = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; if (n[0] * r[0] + n[1] * r[1] + n[2] * r[2] < 0) n = r; if (o.n) n = o.n(i, j); let l = hypot(...n); if (l < 1e-9) { n = r; l = hypot(...n) || 1; } N.push(l < 1e-9 ? [0, 1, 0] : [n[0] / l, n[1] / l, n[2] / l]); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) F.push([id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)]); const n = F.length;
  if (o.tip) { P.push(o.tip); N.push([0, 0, 1]); for (let j = 0; j < w; j++) F.push([P.length - 1, id(rows, j), id(rows, j + 1)]); } if (o.base) { P.push(o.base); N.push([0, -1, 0]); for (let j = 0; j < w; j++) F.push([P.length - 1, id(0, j + 1), id(0, j)]); }
  const top = f => f >= n && o.tip && f < n + w, row = f => f < n ? f / cols | 0 : top(f) ? rows : -1;
  return m.add(P, F, { sm: true, ...o, c: typeof o.c === 'function' ? (c, q, f) => o.c(row(f), f % cols) : o.c, t: o.t ? (v, i) => o.t(min(rows, i / w | 0)) : 0, uv: o.k && ((f, q) => { const i = row(f), j = f % cols; if (f < n) return o.k(i + (q > 1 ? 1 : 0), j + (q === 1 || q === 2 ? 1 : 0)); return top(f) ? q ? o.k(rows, j + q - 1) : o.tk || o.k(rows, j + .5) : q ? o.k(0, j + 2 - q) : o.k(0, j + .5); }) }, N);
}
/** A band that hugs the sock between two places along it, and slips out of sight under the chin. win(q): where round the head it shows. */
function wrapBand(m, s0, s1, th, o = {}) {
  const prof = [[-.05, -.8], [.01, .1], [.08, .7], [.26, 1], [.5, 1.07], [.74, 1], [.92, .7], [.99, .1], [1.05, -.8]], K = o.cols || 40, dive = min(.025, th * .7), win = o.win || (q => sstep(-.52, -.36, sin(q))), fine = o.fine || 1.5;
  return skin(m, prof.length - 1, K, (i, j) => { const q = j / K * TAU, w = win(q), [a, h] = prof[i]; const s = lerp(s0, s1, a); return sockPt(s, q, th * h * w - dive * (1 - w) + sockFold(s, q)); }, { b: 0, t: i => sockAt(lerp(s0, s1, prof[i][0]))[4], k: (i, j) => [j / K * round(36 * fine), prof[clamp(i, 0, 8)][0] * (s1 - s0) * 1.9 * fine], ...o });
}

function heroGeo(id) {
  const L = HERO_LOOK[id], m = new MB(); m.K = [];
  // The sock itself. Colours are picked on a coarse grid, the surface is three times finer.
  const cols = L.seg * 2, rows = TIP * 3, S = i => i / 3, Q = j => j / cols * TAU;
  const vAt = (s, q) => { const i = clamp(s * 3, 0, rows - .001), j = ((q / TAU % 1) + 1) % 1 * cols, a = i | 0, b = j | 0, f = i - a, g = j - b, c = (b + 1) % cols, R = (x, y) => lerp(run[y][x], run[y][x + 1], f); return lerp(lerp(mid[a], mid[a + 1], f), lerp(R(a, b), R(a, c), g), .2) / ROW; };
  const run = [], mid = [0]; for (let j = 0; j < cols; j++) { run.push([0]); for (let i = 1; i <= rows; i++) { const a = sockPt(S(i - 1), Q(j)), b = sockPt(S(i), Q(j)); run[j].push(run[j][i - 1] + hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); } } for (let i = 1; i <= rows; i++) { const a = sockAt(S(i - 1)), b = sockAt(S(i)); mid.push(mid[i - 1] + hypot(b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * .7)); }
  const knit = (i, j) => { const J = (floor(j) + cols) % cols; return [j / cols * 36, lerp(mid[i], run[J][i], .2) / ROW]; }, toe = (i, j) => { const g = sockAt(S(i)), a = atan2(sin(Q(j)) * g[3], cos(Q(j)) * g[2]), J = (floor(j) + cols) % cols, e = sockPt(TIP, Q(J)), d = run[J][rows] - run[J][i] + hypot(e[0], e[1] - 1.641, e[2] - .85); return [cos(a) * d / COL, sin(a) * d / ROW]; };
  m.push().set({ b: 0 });
  const HID = [.4, .72, .84, .9], throat = (i, j) => i > 26 && abs(wrapAng(Q(j + .5) + PI / 2)) + PI / cols < HID[min(3, i - 27)];                                      // the part a closed lip hides is the dark of the mouth
  skin(m, 42, cols, (i, j) => sockPt(S(i), Q(j), sockFold(S(i), Q(j))), { t: i => sockAt(S(i))[4], k: knit, base: [0, .53, 0], c: (i, j) => i < 0 ? mixHex(L.ring(0, j >> 1), 0x000000, .45) : throat(i, j) ? L.mouth : L.ring(i / 3 | 0, j >> 1) });
  const heel = (i, j) => { const a = i / 14; return [10.3 - 1.4 * cos(a * PI), PI / 2 + (j / 14 - .5) * 2.5 * sin(a * PI)]; }; skin(m, 14, 14, (i, j) => { const [a, q] = heel(i, j), e = min(1, 6 * min(i / 14, 1 - i / 14, j / 14, 1 - j / 14)); return sockPt(a, q, .002 + .007 * e); }, { open: true, n: (i, j) => { const [a, q] = heel(i, j), x = sockPt(a, q), y = sockPt(a, q, .05); return [y[0] - x[0], y[1] - x[1], y[2] - x[2]]; }, c: L.patch, t: i => sockAt(heel(i, 7)[0])[4], k: (i, j) => { const [a, q] = heel(clamp(i, 0, 14), clamp(j, 0, 14)); return [q / TAU * 36, vAt(a, q)]; } });
  skin(m, rows - 42, cols, (i, j) => sockPt(S(42 + i), Q(j)), { t: i => sockAt(S(42 + i))[4], c: L.patch, k: (i, j) => toe(42 + i, j), tip: [0, 1.641, .85], tk: [0, 0] });
  m.pop();
  // jaw with a bright mouth
  m.push().set({ b: HB.jaw, t: 1 });
  const lip = [-90, -72, -54, -38, -24, -12, -2, 7, 14, 19], bowl = a => [cos(a * DEG) * .3, sin(a * DEG) * .3]; m.push([0, 1.475, .4], [0, 0, 0], [1.02, .42, 1.12]);
  m.lathe([...lip.map(bowl), [.262, .112], [.24, .108]].map(([x, y]) => [max(0, x), y]), 26, { c: L.base, sm: true, open: true }); m.lathe([[.25, .107], [.12, .08], [0, .07]], 26, { c: L.mouth, sm: true, open: true }); m.pop();
  m.sph(.1, 1, { c: L.mouth, p: [0, 1.52, .36], s: [2.5, .5, 1], sm: true }); m.sph(.15, 2, { c: L.tongue, p: [0, 1.55, .48], s: [1, .32, 1.35], sm: true });
  m.pop();
  m.push().set({ b: 0, t: 1 }); m.sph(.27, 2, { c: L.mouth, p: [0, 1.505, .4], s: [1, .5, 1.02], sm: true }); m.pop();
  // googly eyes. Pupils and glints are painted by the shader.
  for (const s of [-1, 1]) {
    m.push().set({ b: 0, t: 1 }); m.sph(.185, 3, { c: 0xffffff, p: [s * .195, 1.985, .27], sm: true, m: .34, kind: 2, kx: s * -.05 }); m.pop();
    m.push().set({ b: HB.lid, t: 1 }); m.sph(.197, 2, { c: mixHex(L.base, 0x000000, .12), p: [s * .195, 1.985, .27], sm: true }); m.pop();
  }
  // arms with round shoulders, hands, legs, shoes
  for (const s of [-1, 1]) {
    m.push([s * .37, .79, 0], [0, 0, s * .07]).set({ b: s < 0 ? HB.armL : HB.armR, t: .5 });
    m.lathe([[.056, -.03], [.064, .04], [.069, .12], [.077, .21], [.088, .28], [.093, .32], [.091, .355], [.08, .39], [.058, .417], [.03, .432], [0, .436]], 14, { c: L.limb, sm: true }); m.pop();
    m.push().set({ b: s < 0 ? HB.armL : HB.armR, t: .5 }); m.sph(.12, 2, { c: L.hand, p: [s * .37, .755, .01], s: [.92, 1.05, 1], sm: true }); m.sph(.054, 1, { c: L.hand, p: [s * .295, .785, .075], sm: true });
    m.pop();
    m.push().set({ b: s < 0 ? HB.legL : HB.legR, t: 0 });
    m.cyl(.075, .085, .36, 10, { c: L.limb, p: [s * .17, .32, 0], sm: true });
    m.box(.215, .15, .4, { c: L.shoe, p: [s * .17, .125, .06], bv: .055, tz: .82 }); m.box(.235, .06, .43, { c: L.sole, p: [s * .17, .035, .06], bv: .025 }); m.box(.1, .04, .1, { c: 0xffffff, p: [s * .17, .205, .1], r: [.35, 0, 0] });
    m.pop();
  }
  L.extra(m);
  return m.ao(.3, .05, 1.1).geo('bones');
}
const Hero = {
  mesh: null, geos: {}, ph: 0, bx: 0, bz: 0, vbx: 0, vbz: 0, sq: 0, vsq: 0, lean: 0, roll: 0, slideK: 0, airK: 0, jaw: 0, jawT: 0, blink: 3, flash: 0, look: 0, spin: 0, pvx: 0, pvz: 0, tumble: 0, dead: 0, wave: 0, foot: 0,
  init() {
    this.mat = objMat({ bones: HB.N, knit: 1 });
    this.mesh = new THREE.Mesh(this.geo('tubbs'), this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 0; this.mesh.userData.cast = true;
    Gfx.scene.add(this.mesh);
    // A bright x-ray outline wherever a crowd or a hill hides the hero. Drawn just before the hero, against everything solid.
    const gm = new THREE.ShaderMaterial({ defines: { BONES: HB.N }, uniforms: this.mat.uniforms, vertexShader: VS_BONES + `
      varying vec3 vN,vV;
      void main(){ vec3 w,n; place(w,n); vec4 q=viewMatrix*vec4(w,1.); vN=mat3(viewMatrix)*n; vV=q.xyz; gl_Position=projectionMatrix*q; vec4 b=projectionMatrix*vec4(q.xy,q.z+.8,1.); gl_Position.z=b.z/b.w*gl_Position.w; }`, fragmentShader: `
      varying vec3 vN,vV;
      void main(){ float r=1.-abs(dot(normalize(vN),normalize(vV))); gl_FragColor=vec4(vec3(1.05,.98,.8)*(.6+.8*r),.42+.55*r); }`,
      depthFunc: 6 /* three.js GreaterDepth */, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const g = this.ghost = new THREE.Mesh(this.mesh.geometry, gm); g.frustumCulled = false; g.matrixAutoUpdate = false; g.matrix = this.mesh.matrix; g.matrixWorld = this.mesh.matrixWorld; g.renderOrder = 6.4; this.mesh.renderOrder = 6.5; Gfx.scene.add(g);
  },
  geo(id) { return this.geos[id] || (this.geos[id] = heroGeo(id)); },
  set(id) { this.id = id; P.size = HEROES[id].size || 1; this.mesh.geometry = this.ghost.geometry = this.geo(id); },
  bones() { return this.mat.uniforms.uBones.value; },
  part(i, px, py, pz, rx, ry, rz, s = 1, dx = 0, dy = 0, dz = 0) {
    const B = this.bones()[i]; _e1.set(rx, ry, rz); _q1.setFromEuler(_e1); _s1.set(s, s, s); _p1.set(px + dx, py + dy, pz + dz);
    B.compose(_p1, _q1, _s1); _m1.makeTranslation(-px, -py, -pz); B.multiply(_m1).premultiply(this.root);
  },
  root: new THREE.Matrix4(),
  squash(v) { this.vsq += v; },
  update(dt) {
    const spd = hypot(P.vx, P.vz), run = clamp01(spd / 7) * (P.ground ? 1 : 0), t = Clock.t;
    this.ph += dt * (3.2 + spd * 1.32) * (run > .05 ? 1 : 0);
    { const f = floor(this.ph / PI); if (f !== this.foot) { this.foot = f; if (run > .4 && !P.slide && Game.state === 'play') Sfx.play('step', .55 + .45 * clamp01(spd / 14)); } }
    this.slideK = damp(this.slideK, P.slide ? 1 : 0, 13, dt); this.airK = damp(this.airK, P.ground ? 0 : 1, 11, dt);
    // springy floppy body: leans against acceleration
    const ax = (P.vx - this.pvx) / max(dt, .004), az = (P.vz - this.pvz) / max(dt, .004); this.pvx = P.vx; this.pvz = P.vz;
    const s = sin(P.yaw), c = cos(P.yaw), lx = clamp(ax * c - az * s, -60, 60), lz = clamp(ax * s + az * c, -60, 60);
    const tx = -lx * .0085, tz = -lz * .0085 - this.airK * clamp(P.vy * .012, -.2, .2) + (P.slide ? -.1 : 0);
    const st = min(dt, .033);
    this.vbx += ((tx - this.bx) * 170 - this.vbx * 11) * st; this.vbz += ((tz - this.bz) * 170 - this.vbz * 11) * st;
    this.bx = clamp(this.bx + this.vbx * st, -.55, .55); this.bz = clamp(this.bz + this.vbz * st, -.55, .55);
    this.vsq += (-this.sq * 260 - this.vsq * 15) * st; this.sq = clamp(this.sq + this.vsq * st, -.42, .5);
    const turn = wrapAng(P.yaw - (this.py ?? P.yaw)) / max(dt, .004); this.py = P.yaw;
    this.roll = damp(this.roll, clamp(-turn * .05, -.35, .35), 9, dt);
    if (this.tumble > 0) this.tumble = max(0, this.tumble - dt * 1.9);

    const K = this.slideK, A = this.airK * (1 - K), idle = 1 - clamp01(spd / 2) * (1 - this.airK), bob = abs(sin(this.ph)) * .085 * run * (1 - K) + sin(t * 2.6) * .018 * idle;
    const pitch = lerp(.13 * run + A * .08, -1.02, K) - (P.ground ? 0 : clamp(P.vy * .012, -.25, .2)) + easeOutCubic(1 - this.tumble) * TAU * (this.tumble > 0 ? 1 : 0);
    const q = 1 + this.sq, w = 1 / sqrt(max(.4, q)), hip = lerp(.55, .4, K);
    _e1.set(pitch, 0, this.roll * (1 - K * .4)); _q1.setFromEuler(_e1); _s1.set(w, q, w); _p1.set(0, hip * q + bob - K * .1, 0);
    this.root.compose(_p1, _q1, _s1); _m1.makeTranslation(0, -.55, 0); this.root.multiply(_m1);
    // body, face
    const B = this.bones(); B[0].copy(this.root);
    this.jawT = max(this.jawT - dt * 2.4, 0); const open = max(clamp01(this.jawT), K * .85, A * .35, this.dead * .7);
    this.jaw = damp(this.jaw, open, 18, dt);
    this.part(HB.jaw, 0, 1.52, .12, .22 + this.jaw * .55, 0, 0);
    const lk = sin(t * .7) * .5 + sin(t * 1.9) * .2; this.look = damp(this.look, lk * idle, 6, dt);
    this.mat.uniforms.uLook.value.set(this.look * .3 - clamp(this.bx, -.3, .3) * .8, clamp(P.vy * -.012, -.22, .22));
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.6 + rnd(3.4);
    this.part(HB.lid, 0, 1.985, .27, 0, 0, 0, this.blink < 0 || this.dead > .5 ? 1 : .01);
    this.part(HB.bit, 0, 1.7, -.2, clamp(-this.bz * .9 + sin(t * 9) * .05 * run, -.6, .6), 0, clamp(this.bx * .9, -.5, .5));
    // limbs
    const sw = sin(this.ph), cw = cos(this.ph), leg = 1.05 * run * (1 - K);
    this.part(HB.legL, -.17, .48, 0, lerp(-sw * leg - A * .55, -1.12 + sin(t * 17) * .13, K), 0, -K * .22, 1, 0, max(0, cw) * .1 * run * (1 - K), 0);
    this.part(HB.legR, .17, .48, 0, lerp(sw * leg + A * .5, -1.12 + sin(t * 17 + 2) * .13, K), 0, K * .22, 1, 0, max(0, -cw) * .1 * run * (1 - K), 0);
    const fl = sin(t * 21) * .28, wv = this.wave > 0 ? (this.wave -= dt, 1) : 0;
    this.part(HB.armL, -.37, 1.13, 0, lerp(sw * 1.15 * run, -.5 + fl * .4, K), 0, lerp(-.28 - A * (1.75 + fl), -2.35 + fl, K));
    this.part(HB.armR, .37, 1.13, 0, lerp(-sw * 1.15 * run, -.5 - fl * .4, K), 0, lerp(.28 + A * (1.75 - fl), 2.35 + fl, K) + wv * (1.9 + sin(t * 12) * .35));
    const u = this.mat.uniforms; u.uBend.value.set(this.bx, this.bz, 0, 0);
    this.flash = max(0, this.flash - dt * 5); u.uFlash.value = this.flash > 0 ? min(.8, this.flash) : (P.inv > .2 && sin(t * 40) > 0 ? .35 : 0);
    const o = this.mesh; o.position.set(P.x, P.vyis ?? P.y, P.z); o.rotation.set(0, P.yaw, 0); o.scale.setScalar(P.size || 1); o.updateMatrixWorld();
  }
};
