/* ---------------------------------------------------------------
   HEROES: four lost socks. Bones: 0 body 1/2 legs 3/4 arms 5 jaw 6 pupils 7 loose bits
   --------------------------------------------------------------- */
const HB = { body: 0, legL: 1, legR: 2, armL: 3, armR: 4, jaw: 5, pupil: 6, bit: 7, lid: 8, N: 9 };
const HERO_LOOK = {
  tubbs: {
    base: 0xfbf6e8, patch: 0xe8343f, shoe: 0x2f7be6, sole: 0xffffff, hand: 0xfbf6e8, limb: 0xf1e9d6, mouth: 0x7a1530, tongue: 0xff7a93, seg: 14,
    ring: (i, j) => i === 4 || i === 5 ? 0xe8343f : i === 7 || i === 8 ? 0x2f7be6 : (i < 3 && j & 1) ? 0xe9e0cb : 0xfbf6e8,
    extra(m) {
      m.push().set({ b: 0, t: 1 });
      m.lathe([[.405, -.05], [.425, -.03], [.425, .05], [.405, .07]], 14, { c: 0xe8343f, p: [0, 1.79, .1], r: [.42, 0, 0], s: [1, 1, .98], open: true });     // sweatband
      m.box(.2, .1, .03, { c: 0xffffff, p: [0, 1.985, -.29], r: [.42, 0, 0], bv: .02 });
      m.pop();
      m.push().set({ b: 7, t: .95 }); for (const s of [-1, 1]) m.box(.09, .3, .03, { c: 0xe8343f, p: [s * .07, 1.62, -.37], r: [-.25, 0, s * .28], tx: .7 }); m.pop();
    }
  },
  purl: {
    base: 0xb79be8, patch: 0x7a4fc4, shoe: 0xff8fb8, sole: 0xfff1e6, hand: 0xb79be8, limb: 0xa78ad9, mouth: 0x5c1a3c, tongue: 0xff8fa8, seg: 16,
    ring: (i, j) => { const k = (j + (i & 1)) % 4; return k === 0 ? 0x9f7fd8 : k === 2 ? 0xcdb6f5 : 0xb79be8; },
    extra(m) {
      m.push().set({ b: 7, t: 1 });
      m.sph(.24, 1, { c: (c, n) => n[1] > .3 ? 0xf2eef4 : 0xd8d0de, p: [0, 2.16, -.2], s: [1, .86, 1], bump: .1 });                                          // hair bun
      for (const s of [-1, 1]) { m.cyl(.018, .018, .86, 6, { c: 0xffd45e, p: [0, 2.2, -.2], r: [0, 0, s * .95], m: .35 }); m.sph(.055, 1, { c: s > 0 ? 0xff5d8f : 0x3cc9b0, p: [s * -.35, 2.45, -.2], m: .4 }); }
      m.pop();
      m.push().set({ b: 0, t: 1 });
      m.lathe([[.42, -.02], [.44, .06], [.36, .14], [.2, .2], [0, .22]], 12, { c: (c, n, i) => i & 1 ? 0xe4dde9 : 0xf2eef4, p: [0, 1.79, -.09], r: [-.12, 0, 0] });  // hair
      for (const s of [-1, 1]) m.tor(.2, .024, 14, 5, { c: 0xffc83d, p: [s * .205, 1.99, .47], r: [-.1, s * .12, 0], m: .42 });                                  // glasses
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
      for (let k = 0; k < 5; k++) { const a = (k - 2) * .165, big = k === 0 ? 1.35 : 1.05 - k * .06; m.sph(.092 * big, 1, { c: cols[k], p: [a, 1.77 - abs(k - 2) * .025, .83 - abs(k - 2) * .035], s: [.95, 1, 1.45] }); }
      for (const s of [-1, 1]) m.tor(.205, .04, 14, 6, { c: 0x3a3550, p: [s * .205, 1.99, .43], r: [-.1, s * .12, 0], m: .3 });                                 // goggles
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
      for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; m.sph(.135, 0, { c: k & 1 ? 0xffffff : 0xf0f2f7, p: [cos(a) * .4, .5 + R() * .03, sin(a) * .4], bump: .25, seed: k }); }             // fluffy cuff
      m.pop();
      m.push().set({ b: 0, t: .3 }); m.box(.19, .17, .05, { c: 0xffc83d, p: [0, .985, .37], m: .4, bv: .03 }); m.box(.09, .08, .06, { c: 0x2d2a32, p: [0, .985, .375] }); m.pop();   // belt buckle
      m.push().set({ b: 5, t: 1 });
      for (let k = 0; k < 9; k++) { const a = PI * (.02 + .96 * k / 8); m.sph(.1 + .03 * sin(a), 0, { c: k & 1 ? 0xffffff : 0xeef1f7, p: [cos(a) * .3, 1.42 - .1 * sin(a), .4 + sin(a) * .3], bump: .2, seed: k }); }   // beard
      m.pop();
      m.push().set({ b: 7, t: .85 });                                                                                                                          // candy cane on the back
      for (let k = 0; k < 7; k++) m.cyl(.05, .05, .13, 8, { c: k & 1 ? 0xffffff : 0xff3f4f, p: [.2, .95 + k * .13, -.42], m: .25 });
      for (let k = 0; k < 6; k++) { const a = PI - k / 5 * PI * .95; m.sph(.062, 0, { c: k & 1 ? 0xff3f4f : 0xffffff, p: [.2 + .15 + cos(a) * .15, 1.83 + sin(a) * .15, -.42], m: .25 }); }
      m.pop();
      m.push().set({ b: 7, t: 1 }); m.sph(.09, 1, { c: 0xffc83d, p: [0, 1.93, -.4], m: .45 }); m.pop();
    }
  }
};

function heroGeo(id) {
  const L = HERO_LOOK[id], m = new MB();
  // The sock itself: cuff at the bottom, heel at the back of the head, toe as the nose.
  const rings = [
    { y: .44, z: 0, rx: .385, ry: .385, t: 0 }, { y: .5, z: 0, rx: .41, ry: .41, t: .02 }, { y: .62, z: 0, rx: .39, ry: .39, t: .08 }, { y: .72, z: 0, rx: .352, ry: .352, t: .14 },
    { y: .84, z: 0, rx: .345, ry: .345, t: .22 }, { y: .95, z: 0, rx: .342, ry: .342, t: .3 }, { y: 1.05, z: 0, rx: .34, ry: .34, t: .4 }, { y: 1.15, z: 0, rx: .342, ry: .345, t: .5 },
    { y: 1.26, z: .005, rx: .35, ry: .355, t: .6 }, { y: 1.38, z: .02, rx: .362, ry: .375, t: .72 }, { y: 1.51, z: .06, rx: .376, ry: .405, t: .84 }, { y: 1.62, z: .14, rx: .386, ry: .41, t: .92 },
    { y: 1.68, z: .27, rx: .384, ry: .36, t: 1 }, { y: 1.69, z: .42, rx: .372, ry: .3, t: 1 }, { y: 1.68, z: .57, rx: .345, ry: .245, t: 1 }, { y: 1.66, z: .7, rx: .29, ry: .19, t: 1 }, { y: 1.645, z: .79, rx: .185, ry: .115, t: 1 }
  ];
  const seg = L.seg, back = j => { const a = j / seg * TAU + PI / seg; return sin(a); };
  m.push().set({ b: 0 });
  m.sweep(rings, seg, { c: (i, j) => {
    if (i >= 14) return L.patch;
    if (i >= 9 && i <= 12 && back(j) > (i === 9 ? .72 : i === 12 ? .55 : .3)) return L.patch;
    return L.ring(i, j);
  } });
  m.pop();
  // jaw with a bright mouth
  m.push().set({ b: HB.jaw, t: 1 });
  m.sph(.3, 1, { c: (c, n) => c[1] > .13 ? L.mouth : L.base, p: [0, 1.475, .4], s: [1.02, .42, 1.12] });
  m.sph(.15, 1, { c: L.tongue, p: [0, 1.55, .48], s: [1, .32, 1.35] });
  m.pop();
  m.push().set({ b: 0, t: 1 }); m.sph(.27, 1, { c: L.mouth, p: [0, 1.56, .42], s: [1, .3, 1.1] }); m.pop();
  // googly eyes
  for (const s of [-1, 1]) {
    m.push().set({ b: 0, t: 1 }); m.sph(.185, 2, { c: 0xffffff, p: [s * .195, 1.985, .27], sm: true, m: .34 }); m.pop();
    m.push().set({ b: HB.pupil, t: 1 }); m.sph(.092, 2, { c: 0x17131c, p: [s * .195, 1.995, .4], s: [1, 1, .72], sm: true, m: .45 }); m.sph(.028, 1, { c: 0xffffff, p: [s * .195 + .035, 2.035, .463], m: .9 }); m.pop();
    m.push().set({ b: HB.lid, t: 1 }); m.sph(.195, 1, { c: mixHex(L.base, 0x000000, .12), p: [s * .195, 1.985, .27] }); m.pop();
  }
  // arms, hands, legs, shoes
  for (const s of [-1, 1]) {
    m.push().set({ b: s < 0 ? HB.armL : HB.armR, t: .5 });
    m.cyl(.062, .072, .36, 7, { c: L.limb, p: [s * .37, .97, 0] }); m.sph(.12, 1, { c: L.hand, p: [s * .37, .755, .01], s: [.92, 1.05, 1] }); m.sph(.052, 0, { c: L.hand, p: [s * .3, .78, .08] });
    m.pop();
    m.push().set({ b: s < 0 ? HB.legL : HB.legR, t: 0 });
    m.cyl(.075, .085, .36, 7, { c: L.limb, p: [s * .17, .32, 0] });
    m.box(.215, .15, .4, { c: L.shoe, p: [s * .17, .125, .06], bv: .055, tz: .82 }); m.box(.235, .06, .43, { c: L.sole, p: [s * .17, .035, .06], bv: .025 }); m.box(.1, .04, .1, { c: 0xffffff, p: [s * .17, .205, .1], r: [.35, 0, 0] });
    m.pop();
  }
  L.extra(m);
  return m.ao(.3, .05, 1.1).geo('bones');
}

/** The hero on screen: one mesh, posed every frame from the player's motion. */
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
    this.part(HB.jaw, 0, 1.52, .12, .12 + this.jaw * .62, 0, 0);
    const lk = sin(t * .7) * .5 + sin(t * 1.9) * .2; this.look = damp(this.look, lk * idle, 6, dt);
    this.part(HB.pupil, 0, 0, 0, 0, 0, 0, 1, this.look * .05 + clamp(this.bx, -.3, .3) * -.14, clamp(P.vy * -.002, -.04, .04) - .01, 0);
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
