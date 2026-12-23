/* ---------------------------------------------------------------
   LEVELS: three laundry-pile worlds, rebuilt from a new seed every run
   --------------------------------------------------------------- */
const LEVELS = [
  {
    id: 'quilt', name: 'Quilt Hills', cycle: 'Cold wash', blurb: 'Rolling patchwork, cotton trees, suds ponds. A soft landing.',
    hard: 1, pay: 1, pattern: 'quilt', patch: 9.5, repeat: 1, puff: .5, stitch: 1, flat: .5, fold: [.06, .34, 0], mist: .012, shade: [-.012, .004, .035], glow: [1.03, 1.01, .97],
    A: [0x74c95f, 0x57b873, 0x93cf52, 0x46ad87, 0xbfd04f, 0x62bd97, 0xf7c95a, 0xf5937a],
    B: [0x8ad877, 0x6cc987, 0xa8dc69, 0x5cc09b, 0xd0dd6c, 0x7ccdac, 0xffdb87, 0xffae97],
    cliff: [0xea8f8b, 0xf0c274, 0x7dbcdc, 0xeadfc6, 0xa98fd0, 0x6fbb9b],
    thread: 0xfff6dc, ribA: 0xff3f8e, ribB: 0xff86bb, snow: 0, snowCol: 0xffffff,
    sun: [.52, .62, .36], sunny: .56, sunCol: [2.35, 2.12, 1.72], sky: [.56, .74, 1.02], gnd: [.46, .44, .34],
    fog: 0x86c2ee, fogSun: 0xffe9bd, zenith: 0x2f8fe8, horizon: 0xa5dafb, cloud: 0xffffff, dens: .0033, clouds: .34,
    grade: [1.12, 1.05, .92, .05], tint: [1.0, 1.0, .985], water: true, waterCol: 0x46c9e2, lint: 0xb79ad8, tuft: [0x5fc46a, 0xb8e26a], tuftK: [.62, 1.18, .42, .1],
    height(x, z, a, b, c) {
      let h = a(x / 118, z / 118) * 15 + a(x / 53 + 7, z / 53 - 3) * 5.6 + b(x / 24, z / 24) * 1.3;
      const w = lerp(.035, .6, sstep(-.35, .45, c(x / 44, z / 44)));
      h += 7.6 * sstep(.14, .14 + w, b(x / 60 + 31, z / 60 + 11));
      return h;
    }
  },
  {
    id: 'denim', name: 'Denim Canyon', cycle: 'Warm wash', blurb: 'Copper-riveted mesas, pincushion cacti, long gold slides.',
    hard: 1.4, pay: 1.5, pattern: 'denim', patch: 15, repeat: 2, puff: .22, stitch: 1, flat: .55, fold: [.05, .5, 0], mist: .016, shade: [.02, -.008, .05], glow: [1.05, 1.0, .93],
    A: [0x3f62a0, 0x365793, 0x4a70ae, 0x304f87, 0x5a82bd, 0x3c5e9b, 0x6d94c8, 0xc0803f],
    B: [0x5a80bd, 0x4d72ae, 0x6a90c9, 0x456aa6, 0x7ca3d6, 0x567cb8, 0x92b4de, 0xd79a5a],
    cliff: [0x2b4576, 0x365793, 0x4a70ae, 0x243b68, 0x5a82bd, 0xb5763a],
    thread: 0xf5a53a, ribA: 0xf7b51c, ribB: 0xffe07a, snow: 0, snowCol: 0xffffff,
    sun: [-.62, .42, .3], sunny: .62, sunCol: [2.75, 1.78, 1.02], sky: [.62, .56, .86], gnd: [.52, .38, .32],
    fog: 0xe3a076, fogSun: 0xffcf80, zenith: 0x4059c4, horizon: 0xf9b37c, cloud: 0xffd9c0, dens: .0041, clouds: .2,
    grade: [1.1, 1.06, .99, .015], tint: [1.03, .99, .97], water: false, waterCol: 0x6fd8e8, lint: 0xe58fb0, tuft: [0xffc266, 0xffe3a0], tuftK: [.7, 1.1, .92, .55],
    height(x, z, a, b, c) {
      let h = a(x / 130, z / 130) * 10 + a(x / 48 + 3, z / 48) * 3.6 + b(x / 22, z / 22) * .9;
      const w = lerp(.03, .55, sstep(-.2, .5, c(x / 50, z / 50))), m = b(x / 78 + 5, z / 78 + 19);
      h += 9.5 * sstep(.05, .05 + w, m) + 8.5 * sstep(.34, .34 + w * .6, m);
      h -= 6 * (1 - sstep(0, .17, abs(a(x / 96 + 50, z / 96 + 50))));
      return h;
    }
  },
  {
    id: 'flannel', name: 'Flannel Peaks', cycle: 'Hot wash', blurb: 'Plaid mountains under fresh lint. Everything is downhill from here.',
    hard: 2, pay: 2.2, pattern: 'flannel', patch: 26, repeat: 3, puff: .12, stitch: .6, flat: .5, fold: [.05, .45, .62], mist: .018, shade: [-.006, 0, .05], glow: [1.05, 1.0, .97],
    A: [0xb8303c, 0xa92935, 0xc23a44, 0x2f7254, 0xb8303c, 0x2c5878, 0xa92935, 0xc23a44],
    B: [0x4a1420, 0x43121d, 0x521823, 0x143a2a, 0x4a1420, 0x142c40, 0x43121d, 0x521823],
    cliff: [0x8e2430, 0x6f1b27, 0xb8303c, 0x2f7254, 0x541420, 0xd9c7a8],
    thread: 0xf3e3b4, ribA: 0x2fc6f2, ribB: 0xb5f0ff, snow: 1, snowCol: 0xd3daf2,
    sun: [.35, .38, -.6], sunny: .57, sunCol: [2.3, 1.72, 1.42], sky: [.52, .62, 1.22], gnd: [.4, .36, .58],
    fog: 0xab8fca, fogSun: 0xf7b6c6, zenith: 0x2a2f7d, horizon: 0xe0a2c8, cloud: 0xf3dcf2, dens: .0037, clouds: .22,
    grade: [1.1, 1.06, .92, .05], tint: [1.0, .985, 1.03], water: false, waterCol: 0x9be7ff, lint: 0x8fb4e8, tuft: [0xdfe6ff, 0xffffff], tuftK: [1.0, 1.12, .7, .3],
    height(x, z, a, b, c) {
      const r = 1 - abs(a(x / 92 + 9, z / 92 + 4));
      let h = r * r * 25 - 10 + a(x / 170, z / 170) * 12 + b(x / 40, z / 40) * 3 + c(x / 20, z / 20) * .8;
      h += 7 * sstep(.24, .24 + lerp(.05, .5, sstep(-.3, .4, c(x / 46, z / 46))), b(x / 66 + 8, z / 66));
      return h;
    }
  }
];

/* one place to balance light against the tone curve */
for (const L of LEVELS) { L.sunCol = L.sunCol.map(v => v * L.sunny); L.sky = L.sky.map(v => v * .52); L.gnd = L.gnd.map(v => v * .52); }

/* ---------- patterns: 8 square cloth tiles per level, stored as a texture array ----------
   r = mix between the patch's two colours, g = stitching, b = puffiness, a = fine variation */
const PatTex = {
  cache: {},
  get(kind) { return this.cache[kind] || (this.cache[kind] = this.make(kind)); },
  make(kind) {
    const S = 256, L = 8, d = new Uint8Array(S * S * L * 4), px = 1 / S;
    const aa = v => clamp01(.5 - v / px * .8);                       // signed distance (tile units) -> coverage
    const band = (u, n, w) => { const f = ((u * n) % 1 + 1) % 1; return aa((abs(f - .5) - w / 2) / n); };
    const R = makeRng(kind.length * 77);
    const jig = Float32Array.from({ length: 64 }, () => R());
    const fn = {
      quilt: [
        () => 0,
        (u, v) => (band(u, 5, .5) + band(v, 5, .5)) * .5,
        (u, v) => { const a = (u * 5) % 1 - .5, b = (v * 5) % 1 - .5; return aa((hypot(a, b) - .27) / 5); },
        (u, v) => band(u, 6, .5),
        (u, v) => { const a = abs((u * 4) % 1 - .5), b = abs((v * 4) % 1 - .5); return aa(min(max(a - .28, b - .09), max(a - .09, b - .28)) / 4); },
        (u, v) => { const a = abs((u * 3) % 1 - .5), b = abs((v * 3) % 1 - .5); return aa((a + b - .42) / 3 * .7) * .85; },
        (u, v) => band(v + abs((u * 4) % 1 - .5) * .22, 5, .5),
        (u, v) => { const j = floor(v * 5), a = (u * 5 + (j & 1) * .5) % 1 - .5, b = (v * 5) % 1; return aa((abs(hypot(a, b) - .42) - .1) / 5); }
      ],
      denim: Array.from({ length: 8 }, (_, l) => (u, v) => {
        const tw = .5 + .5 * sin((u + v) * TAU * 32), wear = .5 + .5 * sin((u * (l % 3 + 1) + jig[l]) * TAU) * cos((v * ((l >> 1) % 3 + 1) + jig[l + 8]) * TAU);
        let r = tw * .34 + wear * .42;
        if (l === 5) r = max(r, band(u, 4, .1) * .9);
        if (l === 6) r = max(r * .8, aa(abs(hypot(u - .5, v - .5) - .3) - .02) * .8);
        return clamp01(r);
      }),
      flannel: Array.from({ length: 8 }, (_, l) => (u, v) => {
        const w = .3 + (l % 3) * .06, tw = .5 + .5 * sin((u - v) * TAU * 40), a = band(u, 1, w), b = band(v, 1, w), s = band(u + .5, 1, .07), t = band(v + .5, 1, .07);
        return clamp01((a + b) * .5 * (.82 + .18 * tw) + (s + t) * .22);
      })
    }[kind];
    const tab = (n, f) => Float32Array.from({ length: n }, (_, i) => f(i / S)), W3 = tab(512, t => abs(sin(t * PI * 3))), W3b = W3, W4 = tab(256, t => abs(sin((t + .5 * px) * PI * 4))), W5 = tab(256, t => pow(abs(sin(t * PI * 5)), .6)), W1 = Int16Array.from({ length: 256 }, (_, i) => round(sin(i / S * TAU) * .05 * S)), T32 = tab(512, t => .75 + .25 * sin(t * TAU * 32)), T40 = tab(512, t => .8 + .2 * sin(t * TAU * 40));
    for (let l = 0, k = 0; l < L; l++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, k += 4) {
      const u = (x + .5) * px, v = (y + .5) * px, eu = u < .5 ? u : 1 - u, ev = v < .5 ? v : 1 - v, e = eu < ev ? eu : ev, along = eu < ev ? v : u;
      let g = 0;
      if (kind === 'quilt') { if (e < .075) g = aa(abs(e - .055) - .0085) * aa((abs((along * 13) % 1 - .5) - .3) / 13); }
      else if (kind === 'denim') { if (l % 4 === 1 || l === 6) g = max(aa(abs(e - .06) - .006), aa(abs(e - .095) - .006)) * aa((abs((along * 18) % 1 - .5) - .33) / 18); }
      else g = max(band(u + .27, 1, .022), band(v + .27, 1, .022)) * .8;
      d[k] = 255 * fn[l](u, v); d[k + 1] = 255 * g;
      d[k + 2] = 255 * (kind === 'flannel' ? 1 : sstep(0, .1, e)); const q1 = x + y + 1, q2 = x - y + S; const pf = kind === 'quilt' ? (l % 3 === 0 ? sqrt(W3[q1] * W3b[q2]) : l % 3 === 1 ? sqrt(W4[x] * W4[y]) : W5[(y + W1[x] + S) & 255]) : kind === 'denim' ? T32[q1] : T40[q2]; d[k + 3] = 255 * clamp01(kind === 'quilt' ? pf * sstep(0, .07, e) : pf);
    }
    const t = new THREE.DataArrayTexture(d, S, S, L);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  }
};
