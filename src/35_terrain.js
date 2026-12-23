/* ---------------------------------------------------------------
   TERRAIN: heightfield, satin slides, solid ruins, ground queries
   --------------------------------------------------------------- */
const RIB_HW = 3.3, EDGE = 190;
const SN = 512;                                   // splat map resolution
const T = {
  h: new Float32Array((GN + 1) * (GN + 1)), rib: new Float32Array(SN * SN), ribS: new Float32Array(SN * SN),
  level: LEVELS[0], seed: 1, ribbons: [], water: -999, meshes: [], flats: [],

  height(x, z) {
    let fx = (x + GH) / GS, fz = (z + GH) / GS;
    fx = fx < 0 ? 0 : fx > GN - .001 ? GN - .001 : fx; fz = fz < 0 ? 0 : fz > GN - .001 ? GN - .001 : fz;
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * (GN + 1) + i, H = this.h;
    const a = H[k], b = H[k + 1], d = H[k + GN + 1], e = H[k + GN + 2];
    if (((i + j) & 1) === 0) return u > v ? a + (b - a) * u + (e - b) * v : a + (e - d) * u + (d - a) * v;
    return u + v < 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
  },
  /** Smoothed ground normal, written into out. */
  normal(x, z, out, e = 1.3) {
    const nx = this.height(x - e, z) - this.height(x + e, z), nz = this.height(x, z - e) - this.height(x, z + e), l = 1 / hypot(nx, 2 * e, nz);
    out.x = nx * l; out.y = 2 * e * l; out.z = nz * l; return out;
  },
  ribbonAt(x, z) {
    const i = (x + GH) / (2 * GH) * SN | 0, j = (z + GH) / (2 * GH) * SN | 0;
    return i >= 0 && j >= 0 && i < SN && j < SN && this.rib[j * SN + i] < RIB_HW;
  },

  /* ---------- solids: cylinders and boxes (boxes may be ramps) ---------- */
  sol: { n: 0, cap: 2600, type: new Uint8Array(2600), x: new Float32Array(2600), z: new Float32Array(2600), y0: new Float32Array(2600), y1: new Float32Array(2600), y2: new Float32Array(2600), hx: new Float32Array(2600), hz: new Float32Array(2600), c: new Float32Array(2600), s: new Float32Array(2600) },
  CS: 5, CN: 80, cStart: new Int32Array(80 * 80 + 1), cList: new Int16Array(1),
  addCyl(x, z, r, y0, y1) { const S = this.sol, i = S.n; if (i >= S.cap) return; S.n++; S.type[i] = 0; S.x[i] = x; S.z[i] = z; S.y0[i] = y0; S.y1[i] = S.y2[i] = y1; S.hx[i] = S.hz[i] = r; S.c[i] = 1; S.s[i] = 0; },
  /** y1 is the top at local -z, y2 the top at local +z (equal for a flat block). */
  addBox(x, z, hx, hz, yaw, y0, y1, y2 = y1) { const S = this.sol, i = S.n; if (i >= S.cap) return; S.n++; S.type[i] = 1; S.x[i] = x; S.z[i] = z; S.y0[i] = y0; S.y1[i] = y1; S.y2[i] = y2; S.hx[i] = hx; S.hz[i] = hz; S.c[i] = cos(yaw); S.s[i] = sin(yaw); },
  buildSolidGrid() {
    const S = this.sol, N = this.CN, cnt = new Int32Array(N * N), B = [];
    for (let i = 0; i < S.n; i++) {
      const r = (S.type[i] ? hypot(S.hx[i], S.hz[i]) : S.hx[i]) + 1.8;
      const a = clamp((S.x[i] - r + GH) / this.CS | 0, 0, N - 1), b = clamp((S.x[i] + r + GH) / this.CS | 0, 0, N - 1), c = clamp((S.z[i] - r + GH) / this.CS | 0, 0, N - 1), d = clamp((S.z[i] + r + GH) / this.CS | 0, 0, N - 1);
      B.push([a, b, c, d]);
      for (let j = c; j <= d; j++) for (let k = a; k <= b; k++) cnt[j * N + k]++;
    }
    let t = 0; for (let i = 0; i < N * N; i++) { this.cStart[i] = t; t += cnt[i]; } this.cStart[N * N] = t;
    this.cList = new Int16Array(max(1, t)); const w = this.cStart.slice();
    B.forEach(([a, b, c, d], i) => { for (let j = c; j <= d; j++) for (let k = a; k <= b; k++) this.cList[w[j * N + k]++] = i; });
  },
  cell(x, z) { const i = (x + GH) / this.CS | 0, j = (z + GH) / this.CS | 0; return i < 0 || j < 0 || i >= this.CN || j >= this.CN ? -1 : j * this.CN + i; },
  /** Top of solid i at (x,z), or -1e9 when the point is outside its footprint (grown by g). */
  topAt(i, x, z, g = 0) {
    const S = this.sol, dx = x - S.x[i], dz = z - S.z[i];
    if (!S.type[i]) return dx * dx + dz * dz < (S.hx[i] + g) * (S.hx[i] + g) ? S.y1[i] : -1e9;
    const lx = dx * S.c[i] - dz * S.s[i], lz = dx * S.s[i] + dz * S.c[i];
    if (abs(lx) > S.hx[i] + g || abs(lz) > S.hz[i] + g) return -1e9;
    return S.y1[i] === S.y2[i] ? S.y1[i] : S.y1[i] + (S.y2[i] - S.y1[i]) * clamp01((lz + S.hz[i]) / (2 * S.hz[i]));
  },
  onSolid: -1,
  /** Highest surface at (x,z) that something with its feet at y can stand on. */
  ground(x, z, y, step) {
    let g = this.height(x, z); this.onSolid = -1;
    const c = this.cell(x, z); if (c < 0) return g;
    for (let q = this.cStart[c], e = this.cStart[c + 1]; q < e; q++) {
      const i = this.cList[q], t = this.topAt(i, x, z, .12);
      if (t > g && t <= y + step) { g = t; this.onSolid = i; }
    }
    return g;
  },
  /** For the camera: is (x,y,z) inside something? Returns the top of whatever contains it, else the terrain height. */
  solidTop(x, z, y) {
    let g = this.height(x, z); const c = this.cell(x, z); if (c < 0) return g;
    const S = this.sol;
    for (let q = this.cStart[c], e = this.cStart[c + 1]; q < e; q++) { const i = this.cList[q]; if (S.hx[i] < .7 && !S.type[i]) continue; const t = this.topAt(i, x, z, .15); if (t > g && y > S.y0[i] - .2 && y < t) g = t; }
    return g;
  },
  hitN: { x: 0, z: 0, i: -1, top: 0 },
  /** Push a circle out of solid sides. pos is mutated. Returns true when something was hit. */
  pushOut(pos, r, hgt, step) {
    const c = this.cell(pos.x, pos.z); if (c < 0) return false;
    const S = this.sol, H = this.hitN; let hit = false;
    for (let q = this.cStart[c], e = this.cStart[c + 1]; q < e; q++) {
      const i = this.cList[q]; if (pos.y + hgt <= S.y0[i]) continue;
      const dx = pos.x - S.x[i], dz = pos.z - S.z[i];
      if (!S.type[i]) {
        if (pos.y + step >= S.y1[i]) continue;
        const R = S.hx[i] + r, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
        const d = sqrt(d2) || .001; pos.x += dx / d * (R - d); pos.z += dz / d * (R - d); H.x = dx / d; H.z = dz / d; H.i = i; H.top = S.y1[i]; hit = true;
      } else {
        const co = S.c[i], si = S.s[i], lx = dx * co - dz * si, lz = dx * si + dz * co, cx = clamp(lx, -S.hx[i], S.hx[i]), cz = clamp(lz, -S.hz[i], S.hz[i]);
        const top = S.y1[i] === S.y2[i] ? S.y1[i] : S.y1[i] + (S.y2[i] - S.y1[i]) * ((cz + S.hz[i]) / (2 * S.hz[i]));
        if (pos.y + step >= top) continue;
        let nx = lx - cx, nz = lz - cz, d = hypot(nx, nz), pen;
        if (d > r) continue;
        if (d > .0001) { nx /= d; nz /= d; pen = r - d; }
        else { const ax = S.hx[i] - abs(lx), az = S.hz[i] - abs(lz); if (ax < az) { nx = sign(lx) || 1; nz = 0; pen = ax + r; } else { nx = 0; nz = sign(lz) || 1; pen = az + r; } }
        const wx = nx * co + nz * si, wz = -nx * si + nz * co; pos.x += wx * pen; pos.z += wz * pen; H.x = wx; H.z = wz; H.i = i; H.top = top; hit = true;
      }
    }
    return hit;
  },
  /** Lowest ceiling above y (arches, lintels). */
  ceiling(x, z, y) {
    let c = 1e9; const k = this.cell(x, z); if (k < 0) return c;
    for (let q = this.cStart[k], e = this.cStart[k + 1]; q < e; q++) { const i = this.cList[q]; if (this.sol.y0[i] > y && this.sol.y0[i] < c && this.topAt(i, x, z) > -1e8) c = this.sol.y0[i]; }
    return c;
  },

  /* ---------- generation ---------- */
  build(levelIdx, seed) {
    const L = this.level = LEVELS[levelIdx], R = this.rng = makeRng(seed); this.seed = seed; this.levelIdx = levelIdx;
    const a = makeNoise(seed + 11), b = makeNoise(seed + 22), c = makeNoise(seed + 33), H = this.h, W = GN + 1;
    this.sol.n = 0; this.flats.length = 0; this.ribbons.length = 0;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = i * GS - GH, z = j * GS - GH, r = hypot(x, z);
      const rim = max(0, (min(r, 214) - 156) / 42);
      H[j * W + i] = L.height(x, z, a, b, c) * (1 - .35 * sstep(150, 190, r)) + rim * rim * 30;
    }
    const h0 = this.avgH(0, 0, 12); this.flatten(0, 0, 9, 13, h0);          // a calm spot to start
    World.sites(R);                                                          // ruins claim flat ground first
    this.makeRibbons(R);
    this.water = -999;
    if (L.water) {
      const s = Float32Array.from(H).filter((_, i) => { const x = i % W * GS - GH, z = (i / W | 0) * GS - GH; return x * x + z * z < 150 * 150; }).sort();
      this.water = min(s[floor(s.length * .075)], h0 - 3.2);
      for (let i = 0; i < H.length; i++) H[i] = max(H[i], this.water - .62);
    }
    U.uWater.value = this.water;
    this.hMin = 1e9; this.hMax = -1e9;
    for (let i = 0; i < H.length; i++) { this.hMin = min(this.hMin, H[i]); this.hMax = max(this.hMax, H[i]); }
    this.makeSplat(a);
    World.build(R);
    this.buildSolidGrid(); Nature.bakeAO();
    this.updateMesh(L); Nature.build(L); Gfx.bake();
  },
  avgH(x, z, r) { let s = 0, n = 0; for (let k = 0; k < 24; k++) { const a = k * 2.4, q = r * sqrt(k / 24); s += this.height(x + cos(a) * q, z + sin(a) * q); n++; } return s / n; },
  flatten(x, z, r, soft, h) {
    const W = GN + 1, a = max(0, floor((x - r - soft + GH) / GS)), b = min(GN, ceil((x + r + soft + GH) / GS)), c = max(0, floor((z - r - soft + GH) / GS)), d = min(GN, ceil((z + r + soft + GH) / GS));
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const q = hypot(i * GS - GH - x, j * GS - GH - z), w = 1 - sstep(r, r + soft, q); if (w > 0) this.h[j * W + i] = lerp(this.h[j * W + i], h, w); }
    this.flats.push({ x, z, r: r + soft * .5 });
  },
  /** Trace satin ribbons from hilltops down the steepest path, then carve them into the ground. */
  makeRibbons(R) {
    const H = this.h, W = GN + 1, all = [], n = { x: 0, y: 1, z: 0 };
    for (let tries = 0; tries < 260 && this.ribbons.length < 7; tries++) {
      const a = R() * TAU, q = 35 + R() * 128; let x = cos(a) * q, z = sin(a) * q;
      if (tries < 200) { let bx = x, bz = z, bh = this.height(x, z); for (let k = 0; k < 9; k++) { const X = x + R.range(-22, 22), Z = z + R.range(-22, 22), h = this.height(X, Z); if (h > bh && hypot(X, Z) < 170) { bh = h; bx = X; bz = Z; } } x = bx; z = bz; }
      this.normal(x, z, n, 6); let dx = n.x, dz = n.z, l = hypot(dx, dz) || 1; dx /= l; dz /= l;
      const pts = [], top = this.height(x, z); let flat = 0;
      for (let s = 0; s < 70; s++) {
        pts.push([x, z, this.height(x, z)]);
        this.normal(x, z, n, 6); const gx = n.x, gz = n.z, gl = hypot(gx, gz); flat = gl < .07 ? flat + 1 : 0; if (flat > 5) break;
        if (gl > .001) { dx = lerp(dx, gx / gl, .12); dz = lerp(dz, gz / gl, .12); l = hypot(dx, dz); dx /= l; dz /= l; }
        x += dx * 2; z += dz * 2; if (hypot(x, z) > 178) break;
        if (this.height(x, z) > pts[pts.length - 1][2] + .9) break;
        let loop = false; for (let k = 0; k < pts.length - 9; k++) if (hypot(pts[k][0] - x, pts[k][1] - z) < 13) { loop = true; break; }
        if (loop) break;                                                     // never curl back over itself
      }
      while (pts.length > 22) { const e = pts[pts.length - 1]; if (hypot(e[0] - pts[0][0], e[1] - pts[0][1]) >= (pts.length - 1) * 2 * .74) break; pts.pop(); }   // keep gentle bends, cut hooks
      if (pts.length < 24 || top - pts[pts.length - 1][2] < 8) continue;
      if (pts.some(p => hypot(p[0], p[1]) < 24 || this.flats.some(f => hypot(p[0] - f.x, p[1] - f.z) < f.r + 5) || all.some(o => hypot(p[0] - o[0], p[1] - o[1]) < 17))) continue;
      // Smooth, always-downhill profile with a kicker ramp at the end.
      const m = pts.length, pr = pts.map(p => p[2]);
      for (let k = 0; k < 6; k++) for (let i = 1; i < m - 1; i++) pr[i] = (pr[i - 1] + pr[i] * 2 + pr[i + 1]) / 4;
      for (let i = 1; i < m; i++) pr[i] = min(pr[i], pr[i - 1] - .12);
      const kick = 5, base = pr[m - kick - 1]; for (let i = m - kick; i < m; i++) { const t = (i - (m - kick - 1)) / kick; pr[i] = base - .3 * t * 2 + t * t * 3.1; }
      this.ribbons.push({ pts, pr }); all.push(...pts);
    }
    const bd = new Float32Array(W * W).fill(1e9), bh = new Float32Array(W * W);
    this.rib.fill(99); this.ribS.fill(0);
    const px = 2 * GH / SN;
    for (const rb of this.ribbons) for (let i = 0; i < rb.pts.length - 1; i++) {
      const A = rb.pts[i], B = rb.pts[i + 1], ex = B[0] - A[0], ez = B[1] - A[1], L2 = ex * ex + ez * ez, last = i === rb.pts.length - 2;
      const raster = (cell, NN, rad, off, f) => {
        const a = clamp(floor((min(A[0], B[0]) - rad + GH) / cell), 0, NN), b = clamp(ceil((max(A[0], B[0]) + rad + GH) / cell), 0, NN), c = clamp(floor((min(A[1], B[1]) - rad + GH) / cell), 0, NN), d = clamp(ceil((max(A[1], B[1]) + rad + GH) / cell), 0, NN);
        for (let j = c; j <= d; j++) for (let k = a; k <= b; k++) {
          const X = (k + off) * cell - GH - A[0], Z = (j + off) * cell - GH - A[1]; let t = (X * ex + Z * ez) / L2; if (last && t > 1.02) continue; t = clamp01(t);
          f(k, j, hypot(X - ex * t, Z - ez * t), t);
        }
      };
      raster(GS, GN, 11, 0, (k, j, d, t) => { const q = j * W + k; if (d < bd[q]) { bd[q] = d; bh[q] = lerp(rb.pr[i], rb.pr[i + 1], t); } });
      raster(px, SN - 1, 8, .5, (k, j, d, t) => { const q = j * SN + k; if (d < this.rib[q]) { this.rib[q] = d; this.ribS[q] = (i + t) * 2; } });
    }
    // Drop the ground away past each kicker so it always launches you.
    for (const rb of this.ribbons) {
      const m = rb.pts.length, e = rb.pts[m - 1], d = rb.pts[m - 3], l = hypot(e[0] - d[0], e[1] - d[1]) || 1, ux = (e[0] - d[0]) / l, uz = (e[1] - d[1]) / l, lip = rb.pr[m - 1]; rb.end = [e[0], e[1], ux, uz];
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
        const X = i * GS - GH - e[0], Z = j * GS - GH - e[1], a = X * ux + Z * uz, b = abs(X * uz - Z * ux); if (a < .6 || a > 19 || b > 9.5) continue;
        const w = (1 - sstep(5, 9.5, b)) * (1 - sstep(11, 19, a)), q = j * W + i; H[q] = min(H[q], lerp(H[q], lip - 2.6 - a * .1, w));
      }
    }
    for (let q = 0; q < W * W; q++) if (bd[q] < 10.5) { const w = 1 - sstep(4.6, 10.5, bd[q]); H[q] = lerp(H[q], bh[q] + .02 * bd[q] * bd[q], w); }
  },
  makeSplat(noise) {
    const d = this.splat || (this.splat = new Uint8Array(SN * SN * 4)), px = 2 * GH / SN;
    for (let j = 0, k = 0; j < SN; j++) for (let i = 0; i < SN; i++, k += 4) {
      const q = j * SN + i, r = this.rib[q], s = this.ribS[q] / 6 * TAU;
      d[k] = 255 * clamp01(.5 + (RIB_HW - r) / 8); d[k + 1] = 127.5 + 127 * cos(s); d[k + 2] = 127.5 + 127 * sin(s);
      d[k + 3] = 255 * clamp01(.5 + .5 * noise((i * px) / 17 + 60, (j * px) / 17 + 60));
    }
    if (!U.uSplat.value) U.uSplat.value = dataTex(d, SN, SN, { clamp: true, nomip: true }); else U.uSplat.value.needsUpdate = true;
    if (!U.uHeight.value) U.uHeight.value = dataTex(this.h, GN + 1, GN + 1, { f: THREE.RedFormat, t: THREE.FloatType, near: true, clamp: true }); else U.uHeight.value.needsUpdate = true;
  },
  updateMesh(L) {
    const W = GN + 1, H = this.h, first = !this.pos;
    if (first) { this.pos = new THREE.BufferAttribute(new Float32Array(W * W * 3), 3); this.nor = new THREE.BufferAttribute(new Int8Array(W * W * 4), 4, true); this.occ = new THREE.BufferAttribute(new Uint8Array(W * W * 4), 4, true); }
    const P0 = this.pos.array, N0 = this.nor.array, O = this.occ.array, at = (i, j) => H[clamp(j, 0, GN) * W + clamp(i, 0, GN)];
    const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    for (let j = 0, k = 0; j < W; j++) for (let i = 0; i < W; i++, k++) {
      const h = H[k]; P0[k * 3] = i * GS - GH; P0[k * 3 + 1] = h; P0[k * 3 + 2] = j * GS - GH;
      const nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1), l = 127 / hypot(nx, 2 * GS, nz);
      N0[k * 4] = nx * l; N0[k * 4 + 1] = 2 * GS * l; N0[k * 4 + 2] = nz * l;
      let o = 0; for (const [dx, dz] of dirs) { const dl = (dx && dz ? 1.414 : 1) * GS; let m = 0; for (const s of [1, 2, 4, 7]) m = max(m, (at(i + dx * s, j + dz * s) - h) / (dl * s)); o += m / sqrt(1 + m * m); }
      O[k * 4] = 255 * clamp(1.04 - o / 8 * .95, .25, 1);
    }
    this.pos.needsUpdate = this.nor.needsUpdate = this.occ.needsUpdate = true;
    if (first) {
      this.mat = this.mat || terrainMat();
      const C = 4, cw = GN / C;
      for (let cj = 0; cj < C; cj++) for (let ci = 0; ci < C; ci++) {
        const idx = new Uint16Array(cw * cw * 6); let q = 0;
        for (let j = cj * cw; j < (cj + 1) * cw; j++) for (let i = ci * cw; i < (ci + 1) * cw; i++) {
          const a = j * W + i, b = a + 1, d = a + W, e = d + 1;
          if (((i + j) & 1) === 0) idx.set([a, e, b, a, d, e], q); else idx.set([a, d, b, b, d, e], q);
          q += 6;
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', this.pos); g.setAttribute('aN', this.nor); g.setAttribute('aOcc', this.occ); g.setIndex(new THREE.BufferAttribute(idx, 1));
        const m = new THREE.Mesh(g, this.mat); m.renderOrder = 6; m.matrixAutoUpdate = false; m.userData.cast = m.userData.still = true;
        m.frustumCulled = false; m.userData.at = [ci * cw, cj * cw, cw]; m.userData.box = [ci * cw * GS - GH, (ci + 1) * cw * GS - GH, 0, 0, cj * cw * GS - GH, (cj + 1) * cw * GS - GH];
        Gfx.scene.add(m); this.meshes.push(m);
      }
    }
    for (const m of this.meshes) { const [a, c, w] = m.userData.at, b = m.userData.box; let lo = 1e9, hi = -1e9; for (let j = c; j <= c + w; j++) for (let i = a; i <= a + w; i++) { const h = H[j * W + i]; if (h < lo) lo = h; if (h > hi) hi = h; } b[2] = lo; b[3] = hi; m.geometry.boundingSphere = this.big || (this.big = new THREE.Sphere(V3(), 1e5)); }
    Look.apply(L);
  }
};

/* ---------- ground material ---------- */
const FS_TERRAIN = `
varying vec3 vW,vN,vQ,vS1,vS2; varying vec2 vO2; varying vec4 vG;
${GLSL_LIGHT}
${GLSL_HASH}
uniform highp sampler2DArray uPat; uniform sampler2D uSplat,uAO,uFold,uNoise;
uniform vec3 uPA[8],uPB[8],uCl[6],uThread,uRibA,uRibB,uSnowCol; uniform vec4 uQ; uniform vec3 uFo; uniform float uSnow,uFlat,uWater,uStrata;
void main(){
  vec3 fn=normalize(cross(dFdx(vW),dFdy(vW))); if(fn.y<0.) fn=-fn;
  vec3 sn=normalize(vN), n=normalize(mix(sn,fn,uFlat));
  vec2 muv=vW.xz/${(2 * GH).toFixed(1)}+.5; vec4 sp=texture(uSplat,muv);
#ifdef TOP
  float dist=60.;
#else
  float dist=length(vW-cameraPosition);
#endif
  float ao=vO2.x*texture(uAO,muv).r, gloss=0., rd=(sp.r-.5)*8., rib=smoothstep(-.06,.06,rd), nearK=1.-smoothstep(40.,120.,dist);
  // big soft creases, two sizes laid over each other up close
  vec4 fo=texture(uFold,vW.xz*uFo.x); vec2 gx=dFdx(vW.xz), gy=dFdy(vW.xz); if(uDetail>.5&&dist<110.){ mat2 m=mat2(.8,.6,-.6,.8)*uFo.x*.31; fo=fo*.6+.4*textureGrad(uFold,m*vW.xz,m*gx,m*gy); } vec2 ft=(fo.rg-.5)*2.;
  // what covers what: cliffs, then snow, then the satin slides. Whatever is hidden underneath is never worked out.
  float cl=smoothstep(.77,.67,fn.y*.55+sn.y*.45+(fo.b-.5)*.12)*(1.-rib), snowK=0.;
  if(uSnow>0.) snowK=smoothstep(0.,.05,fn.y*.3+sn.y*.7-.79+(sp.a-.5)*.26+(textureGrad(uNoise,vW.xz*.043,gx*.043,gy*.043).r-.5)*.34)*uSnow*(1.-rib*.96);
  vec3 alb=uSnowCol, nn=n;
  if(max(cl,max(snowK,rib))<.996){
    // patchwork
    vec2 q=vQ.xy, id=floor(q), f=q-id, dx=mat2(.92,.39,-.39,.92)*gx*uQ.x, dy=mat2(.92,.39,-.39,.92)*gy*uQ.x;
    float r1=h21(id), r2=h21(id+41.7);
    vec4 pt=textureGrad(uPat,vec3(f*uQ.y,floor(r1*7.99)),dx*uQ.y,dy*uQ.y);
    int ci=int(r2*7.99); alb=mix(uPA[ci],uPB[ci],pt.r);
    vec2 e=f*2.-1., e5=e*e*e*e*e; float seam=max(abs(e5.x*e.x),abs(e5.y*e.y)); seam*=seam;
    alb*=(1.-seam*.46*min(1.,uQ.z*3.))*(.78+.3*pt.a);
    alb=mix(alb,uThread*(.8+.2*pt.a),pt.g*uQ.w);
    nn.xz+=e5*mat2(.92,.39,-.39,.92)*uQ.z*nearK+ft*uFo.y*(1.-rib*.8);
    alb*=(.86+.28*sp.a)*(.68+.4*fo.a);
#ifndef TOP
    if(uDetail>1.5&&dist<70.) nn=bump(normalize(nn),pt.a,.3*uQ.z*(1.-dist/70.)*(1.-rib));
#endif
  }
  // cliffs read as stacks of folded laundry
  if(cl>.001){
    float hy=vW.y<uStrata?vW.y*.8:uStrata*.8+(vW.y-uStrata)*.27, y=hy+(sp.a-.5)*1.1+vQ.z, b=floor(y), fy=y-b, fw=clamp(fwidth(y)*2.2-.25,0.,1.), rh=h21(vec2(b,floor(vW.x*.016)+floor(vW.z*.016)*7.));
    vec3 c=uCl[int(rh*5.99)], cm=(uCl[0]+uCl[1]+uCl[2]+uCl[3]+uCl[4])*.2; float hem=smoothstep(.03,.0,abs(abs(fy-.42)-.1)-.03)*step(.62,fract(rh*7.3)); c=mix(c,uThread*.92,hem*(1.-fw)*.85);
    vec2 cu=normalize(vec2(-sn.z,sn.x)+1e-4); vec4 fc=dist<130.?textureGrad(uFold,vec2(dot(vW.xz,cu)*.07,vW.y*.16),vec2(dot(gx,cu)*.07,dFdx(vW.y)*.16),vec2(dot(gy,cu)*.07,dFdy(vW.y)*.16)):vec4(.5,.5,.5,.74); vec3 cn=normalize(mix(fn,sn,.62)); float side=(fc.r-.5)*2.;
    c=mix(c,cm,fw*.7)*mix((.36+.64*smoothstep(0.,.2,fy)*smoothstep(1.02,.86,fy))*(.78+.28*fc.a),.84,fw)*(1.+.22*smoothstep(.5,.78,fy)*(1.-fw));
    float bow=fy*2.-1.; alb=mix(alb,c,cl); nn=mix(nn,normalize(cn+vec3(-cn.z,0.,cn.x)*side*.42*(1.-fw)+vec3(0.,(bow*bow*bow*1.15+.1)*(1.-fw),0.)),cl);
  }
  if(snowK>0.){
    float lip=snowK*(1.-snowK)*4.;
    alb=mix(alb,uSnowCol*(.80+.26*fo.a),snowK)*(1.-lip*.3); nn=normalize(mix(nn,normalize(sn+vec3(ft.x,0.,ft.y)*uFo.z),snowK*.94));
  }
  if(rib>.001){
    float a=atan(sp.b-.5,sp.g-.5)*.15915, cr=${RIB_HW.toFixed(2)}-rd, ch=fract(a-cr*.11-uTime*.55);
    float arrow=smoothstep(.0,.05,ch)*smoothstep(.4,.35,ch)*smoothstep(.35,.6,rd), wv=.5+.5*sin(cr*2.1+1.1*sin(a*6.283-uTime*1.1)+.5*sin(cr*.9+a*12.566));
    vec3 c=mix(uRibA*(.88+.18*wv),uRibB,arrow*.75);
    float hem=smoothstep(.16,.2,rd)*smoothstep(.34,.3,rd); c=mix(c,uThread,hem*.8*step(.35,fract(a*5.)));
    alb=mix(alb,c,rib); gloss=rib*.3; vec3 rn=normalize(mix(sn,fn,uFlat*.4)+vec3(0.,.15,0.));
#ifndef TOP
    if(uDetail>.5&&dist<80.) rn=bump(rn,wv,.13*(1.-dist/80.));
#endif
    nn=normalize(mix(nn,rn,rib));
  }
  // the ponds: wet edges, a line of suds, dancing light on the bottom
  float wd=vW.y-uWater;
  if(wd<1.4){
    float k=smoothstep(.9,.0,wd+(sp.a-.5)*.9)*step(0.,wd); alb*=1.-.36*k; gloss=max(gloss,.2*k); alb=mix(alb,vec3(.95),smoothstep(.22,.05,abs(wd-.1))*.8);
    if(wd<0.){ float a=texture(uNoise,vW.xz*.21+uTime*vec2(.022,.013)).g-texture(uNoise,vW.xz*.29-uTime*vec2(.016,.021)).b, ca=max(0.,1.-abs(a)*4.5); alb*=.9+.75*ca*ca*smoothstep(0.,-.4,wd); alb*=1.-smoothstep(.0,3.3,-wd)*.2; }
  }
#ifdef TOP
  float day=clamp((dot(nn,uSunDir)+.28)/1.28,0.,1.)*mix(1.,uFarP.y>.5?farShade(vW,sn):1.,.88)*dot(uSunCol,vec3(.3333))+dot(uSkyCol,vec3(.3333))*ao;
  gl_FragColor=vec4(sqrt(clamp(alb,0.,1.)),clamp(day*.5,0.,1.));
#else
  if(uDetail>.5&&dist<34.){ vec4 w=texture(uWeave,vW.xz*.85); float k=(1.-smoothstep(10.,34.,dist))*(1.-cl*.6)*(1.-rib*.7); alb*=1.+(w.r-.5)*.36*k; nn.xz+=(w.ba-.5)*.5*k; }
  nn=normalize(nn);
  float sh=shadowTap(vS1,vS2)*vO2.y;
  vec3 c=lit(alb,nn,vW,gloss,sh,ao,uGndCol,snowK>.5?.4:.26,1.);
  if(snowK>.2&&dist<46.){ vec2 g=vW.xz*9., gi=floor(g); float r=h21(gi); c+=step(.985,r)*smoothstep(.42,.05,length(fract(g)-.5))*pow(.5+.5*sin(r*900.+dot(cameraPosition.xz,vec2(2.1,1.7))),6.)*uSunCol*3.6*sh*snowK*(1.-dist/46.); }
  gl_FragColor=vec4(finish(mix(c,vG.rgb,vG.a)),1.);
#endif
}`;
function terrainMat() {
  const arr = n => ({ value: Array.from({ length: n }, () => V3()) });
  const u = { ...DEF_ALL(), uPat: { value: null }, uPA: arr(8), uPB: arr(8), uCl: arr(6), uThread: { value: V3() }, uRibA: { value: V3() }, uRibB: { value: V3() }, uSnowCol: { value: V3() }, uQ: { value: new THREE.Vector4() }, uFo: { value: V3() }, uSnow: { value: 0 }, uFlat: { value: .6 }, uStrata: { value: 12 } };
  const vs = at => `attribute vec4 aOcc,aN; uniform float uTime; uniform vec4 uQ,uShP,uFarP; uniform vec3 uSunDir; uniform mat4 uSunVP,uFarVP; ${GLSL_CLOUD}${GLSL_FOG} varying vec3 vW,vN,vQ,vS1,vS2; varying vec2 vO2; varying vec4 vG;
    void main(){ vW=position; vN=aN.xyz; vO2=vec2(aOcc.x,cloudAt(position)); vec2 q=mat2(.92,.39,-.39,.92)*vW.xz*uQ.x; vQ=vec3(q+.07*vec2(sin(q.y*1.7+1.),cos(q.x*1.9)),sin(vW.x*.11)*.35+sin(vW.z*.13)*.35);
      vec3 n=normalize(vN); vS1=(uSunVP*vec4(vW+n*uShP.w,1.)).xyz*.5+.5; vS2=(uFarVP*vec4(vW+n*uFarP.w,1.)).xyz*.5+.5; vG=fogAt(vW,uSunDir); gl_Position=${at}; }`, m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs('projectionMatrix*viewMatrix*vec4(position,1.)'), fragmentShader: FS_TERRAIN });
  m.userData.top = new THREE.ShaderMaterial({ defines: { TOP: 1 }, uniforms: u, vertexShader: vs(`vec4(position.x/${GH.toFixed(1)},position.z/${GH.toFixed(1)},0.,1.)`), fragmentShader: FS_TERRAIN, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  m.userData.depth = new THREE.ShaderMaterial({ uniforms: { uSunVP: U.uSunVP }, vertexShader: 'uniform mat4 uSunVP; void main(){ gl_Position=uSunVP*vec4(position,1.); }', fragmentShader: FS_DEPTH, side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 6 });
  return m;
}

/* ---------- light, sky and colour for a level ---------- */
const Look = {
  apply(L) {
    const m = T.mat.uniforms; m.uPat.value = PatTex.get(L.pattern);
    L.A.forEach((h, i) => m.uPA.value[i].copy(v3(h))); L.B.forEach((h, i) => m.uPB.value[i].copy(v3(h))); L.cliff.forEach((h, i) => m.uCl.value[i].copy(v3(h)));
    m.uThread.value.copy(v3(L.thread)); m.uRibA.value.copy(v3(L.ribA)); m.uRibB.value.copy(v3(L.ribB)); m.uSnowCol.value.copy(v3(L.snowCol));
    m.uQ.value.set(1 / L.patch, L.repeat, L.puff, L.stitch); m.uSnow.value = L.snow; m.uFlat.value = L.flat; m.uFo.value.set(...L.fold); m.uStrata.value = lerp(T.hMin, min(T.hMax, 30), .42);
    U.uSunDir.value.set(...L.sun).normalize(); U.uSunCol.value.set(...L.sunCol); U.uSkyCol.value.set(...L.sky); U.uGndCol.value.set(...L.gnd);
    U.uFogCol.value.copy(v3(L.fog)); U.uFogSun.value.copy(v3(L.fogSun)); U.uFog.value.x = L.dens; U.uCloud.value.x = L.clouds;
    U.uGrade.value.set(L.grade[0], L.grade[1], L.grade[2], 0); U.uTint.value.set(...L.tint); U.uShade.value.set(...L.shade); U.uGlow.value.set(...L.glow); U.uFog.value.z = lerp(T.hMin, min(T.hMax, 30), .3); U.uFog.value.w = L.mist;
    Sky.apply(L);
  }
};
