/* ---------------------------------------------------------------
   MODEL BUILDER: every model in the game is assembled from code
   --------------------------------------------------------------- */
const _m1 = new THREE.Matrix4(), _q1 = new THREE.Quaternion(), _e1 = new THREE.Euler(), _s1 = V3(), _p1 = V3();

/** options: c colour (hex or fn(center,normal,faceIndex)), p position, r rotation (radians), s scale,
    m material code (a MAT, or to .5 shiny, above .5 glowing), sm smooth normals (true, or 0..1 to soften the facets), a [anim type,y,z,phase], b bone, t spine */
const MAT = { cloth: 0, wood: 1 / 255, plank: 2 / 255, fluff: 3 / 255, plain: 4 / 255, terry: 5 / 255 };
class MB {
  constructor() { this.P = []; this.N = []; this.C = []; this.X = []; this.K = null; this.M = new THREE.Matrix4(); this.st = []; this.d = {}; }
  push(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    this.st.push([this.M.clone(), this.d]);
    this.M.multiply(this.mat(p, r, s)); this.d = { ...this.d }; return this;
  }
  set(d) { Object.assign(this.d, d); return this; }
  pop() { const [m, d] = this.st.pop(); this.M = m; this.d = d; return this; }
  mat(p, r, s) {
    _e1.set(r[0], r[1], r[2]); _q1.setFromEuler(_e1); _p1.set(p[0], p[1], p[2]);
    if (typeof s === 'number') _s1.set(s, s, s); else _s1.set(s[0], s[1], s[2]);
    return _m1.compose(_p1, _q1, _s1).clone();
  }
  /** verts: [[x,y,z]..], faces: index lists (3 or more, counter-clockwise), norms: optional smooth normals. */
  add(verts, faces, o = {}, norms) {
    o = { c: 0xffffff, p: [0, 0, 0], r: [0, 0, 0], s: 1, m: 0, a: null, b: 0, t: 0, ...this.d, ...o };
    const M = this.M.clone().multiply(this.mat(o.p || [0, 0, 0], o.r || [0, 0, 0], o.s ?? 1)), e = M.elements, det = M.determinant();
    const tx = v => [e[0] * v[0] + e[4] * v[1] + e[8] * v[2] + e[12], e[1] * v[0] + e[5] * v[1] + e[9] * v[2] + e[13], e[2] * v[0] + e[6] * v[1] + e[10] * v[2] + e[14]];
    const W = verts.map(tx); let WN = null;
    if (norms && o.sm) {
      const nm = M.clone().invert().transpose().elements;
      WN = norms.map(v => { const x = nm[0] * v[0] + nm[4] * v[1] + nm[8] * v[2], y = nm[1] * v[0] + nm[5] * v[1] + nm[9] * v[2], z = nm[2] * v[0] + nm[6] * v[1] + nm[10] * v[2], l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; });
    }
    const sm = o.sm === true ? 1 : +o.sm || 0, K = this.K, uv = K && o.uv, flat = [o.kx || 0, 0], kind = uv ? 1 : o.kind || 0;   // K: which way the knitting runs, for socks only
    const near = (i, j) => abs(W[i][0] - W[j][0]) + abs(W[i][1] - W[j][1]) + abs(W[i][2] - W[j][2]) < 1e-5, { P, N, C: Col, X: An } = this, tf = typeof o.t === 'function' ? o.t : null, tri = [0, 0, 0];
    faces.forEach((f, fi) => {
      const last = f.length - 1; if (det < 0) f = [...f].reverse();
      const A = W[f[0]], B = W[f[1]], C = W[f[2]];
      let nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      if (f.length > 3 && nx * nx + ny * ny + nz * nz < 1e-14) { const D = W[f[3]]; nx = (C[1] - A[1]) * (D[2] - A[2]) - (C[2] - A[2]) * (D[1] - A[1]); ny = (C[2] - A[2]) * (D[0] - A[0]) - (C[0] - A[0]) * (D[2] - A[2]); nz = (C[0] - A[0]) * (D[1] - A[1]) - (C[1] - A[1]) * (D[0] - A[0]); }
      const l = hypot(nx, ny, nz); if (l < 1e-9) return;
      nx /= l; ny /= l; nz /= l;
      let col = o.c;
      if (typeof col === 'function') { const c = [0, 0, 0]; for (const i of f) { c[0] += verts[i][0]; c[1] += verts[i][1]; c[2] += verts[i][2]; } col = col([c[0] / f.length, c[1] / f.length, c[2] / f.length], [nx, ny, nz], fi); }
      const mc = round((typeof o.m === 'function' ? o.m(fi) : o.m) * 255), cr = col >> 16 & 255, cg = col >> 8 & 255, cb = col & 255;
      for (let k = 1; k < last; k++) { if (near(f[0], f[k]) || near(f[k], f[k + 1]) || near(f[0], f[k + 1])) continue; tri[1] = k; tri[2] = k + 1; for (let c = 0; c < 3; c++) { const q = tri[c], i = f[q], v = W[i];
        if (K) { const u = uv ? uv(fi, det < 0 ? last - q : q) : flat; K.push(u[0], u[1], kind); } P.push(v[0], v[1], v[2]);
        if (WN) { const w = WN[i], X = nx + (w[0] - nx) * sm, Y = ny + (w[1] - ny) * sm, Z = nz + (w[2] - nz) * sm, e = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); N.push(X * e, Y * e, Z * e); } else N.push(nx, ny, nz);
        Col.push(cr, cg, cb, mc);
        if (o.a) An.push(o.a[0], o.a[1], o.a[2], o.a[3]); else An.push(0, o.b, tf ? tf(verts[i], i) : o.t, 0);
      } }
    });
    return this;
  }
  /** Box with optional chamfer (bv) and top taper (tx,tz). */
  box(w, h, d, o = {}) {
    const x = w / 2, y = h / 2, z = d / 2, b = o.bv ? min(o.bv, x * .98, y * .98, z * .98) : 0, kx = o.tx ?? 1, kz = o.tz ?? 1;
    const T = v => { const k = (v[1] + y) / h; return [v[0] * lerp(1, kx, k), v[1], v[2] * lerp(1, kz, k)]; };
    if (!b) {
      const V = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]].map(T);
      return this.add(V, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [3, 7, 6, 2], [0, 1, 5, 4]], o);
    }
    const V = [], F = [], id = {};
    const at = (sx, sy, sz, ax) => {               // corner vertex pushed in on the two axes that are not ax
      const key = sx + ',' + sy + ',' + sz + ax; if (id[key] !== undefined) return id[key];
      V.push(T([sx * (ax === 'x' ? x : x - b), sy * (ax === 'y' ? y : y - b), sz * (ax === 'z' ? z : z - b)])); return id[key] = V.length - 1;
    };
    const quad = (a, c, e, g, n) => {              // wind the face so it points along n
      const A = V[a], B = V[c], C = V[e];
      const nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      const f = g === undefined ? [a, c, e] : [a, c, e, g];
      F.push(nx * n[0] + ny * n[1] + nz * n[2] < 0 ? f.reverse() : f);
    };
    for (const s of [-1, 1]) {
      quad(at(s, -1, -1, 'x'), at(s, 1, -1, 'x'), at(s, 1, 1, 'x'), at(s, -1, 1, 'x'), [s, 0, 0]);
      quad(at(-1, s, -1, 'y'), at(-1, s, 1, 'y'), at(1, s, 1, 'y'), at(1, s, -1, 'y'), [0, s, 0]);
      quad(at(-1, -1, s, 'z'), at(1, -1, s, 'z'), at(1, 1, s, 'z'), at(-1, 1, s, 'z'), [0, 0, s]);
    }
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      quad(at(-1, a, c, 'y'), at(1, a, c, 'y'), at(1, a, c, 'z'), at(-1, a, c, 'z'), [0, a, c]);
      quad(at(a, -1, c, 'x'), at(a, 1, c, 'x'), at(a, 1, c, 'z'), at(a, -1, c, 'z'), [a, 0, c]);
      quad(at(a, c, -1, 'x'), at(a, c, 1, 'x'), at(a, c, 1, 'y'), at(a, c, -1, 'y'), [a, c, 0]);
      for (const e of [-1, 1]) quad(at(a, c, e, 'x'), at(a, c, e, 'y'), at(a, c, e, 'z'), undefined, [a, c, e]);
    }
    return this.add(V, F, o);
  }
  /** Stack of rings: profile [[radius, y], ...] turned around Y. */
  lathe(prof, seg, o = {}) {
    const V = [], F = [], Nn = [], sq = o.sq || 1;
    prof.forEach(([r, y], j) => {
      const a = prof[max(0, j - 1)], b = prof[min(prof.length - 1, j + 1)], sl = atan2(a[0] - b[0], b[1] - a[1]);
      for (let i = 0; i < seg; i++) { const t = i / seg * TAU + (o.tw || 0); V.push([cos(t) * r, y, sin(t) * r * sq]); Nn.push([cos(t) * cos(sl), sin(sl), sin(t) * cos(sl)]); }
    });
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) {
      const k = (i + 1) % seg, a = j * seg + i, b = j * seg + k, c = a + seg, d = b + seg;
      F.push([a, c, d, b]);
    }
    if (!o.open) {
      if (prof[0][0] > .001) { V.push([0, prof[0][1], 0]); Nn.push([0, -1, 0]); const c = V.length - 1; for (let i = 0; i < seg; i++) F.push([c, i, (i + 1) % seg]); }
      const l = prof.length - 1;
      if (prof[l][0] > .001) { V.push([0, prof[l][1], 0]); Nn.push([0, 1, 0]); const c = V.length - 1; for (let i = 0; i < seg; i++) F.push([c, l * seg + (i + 1) % seg, l * seg + i]); }
    }
    if (this.K && !o.uv) { const L = [0], R = prof.length - 1, n = max(4, round(TAU * max(...prof.map(p => p[0])) * (Array.isArray(o.s) ? o.s[0] : o.s || 1) / COL)); for (let j = 1; j <= R; j++) L.push(L[j - 1] + hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]) / ROW); o = { ...o, uv: (fi, k) => { const j = fi / seg | 0, i = fi % seg; if (j >= R) return k ? [(i + (k === (prof[0][0] > .001 && j === R && !o.open ? 1 : 2) ? 0 : 1)) / seg * n, j === R && prof[0][0] > .001 ? 0 : L[R]] : [(i + .5) / seg * n, j === R && prof[0][0] > .001 ? -prof[0][0] / ROW : L[R] + prof[R][0] / ROW]; const a = j + (k === 1 || k === 2 ? 1 : 0); return [(prof[a][0] < .002 ? i + .5 : i + (k > 1 ? 1 : 0)) / seg * n, L[a]]; } }; }
    return this.add(V, F, o, Nn);
  }
  cyl(r0, r1, h, seg, o = {}) {
    const b = o.bv || 0;
    return this.lathe(b ? [[r0 - b, -h / 2], [r0, -h / 2 + b], [r1, h / 2 - b], [r1 - b, h / 2]] : [[r0, -h / 2], [r1, h / 2]], seg, o);
  }
  /** Low-poly ball. detail 0 = 20 faces, 1 = 80, 2 = 320. bump roughens it. */
  sph(r, det, o = {}) {
    const t = (1 + sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = hypot(...v); return v.map(c => c / l); });
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let d = 0; d < det; d++) {
      const mid = {}, G = [];
      const md = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (mid[k] === undefined) { const m = [0, 1, 2].map(i => V[a][i] + V[b][i]), l = hypot(...m); V.push(m.map(c => c / l)); mid[k] = V.length - 1; } return mid[k]; };
      for (const [a, b, c] of F) { const x = md(a, b), y = md(b, c), z = md(c, a); G.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); }
      F = G;
    }
    const R = o.bump ? makeRng(o.seed || 7) : null, Nn = V.map(v => [...v]);
    if (this.K && !o.uv && !o.kind && det > 1) { const S = Array.isArray(o.s) ? o.s : [o.s || 1, o.s || 1, o.s || 1], n = max(4, round(TAU * r * (S[0] + S[2]) / 2 / COL)), U = Nn, G = F, h = r * (S[1] + (S[0] + S[2]) / 2) / 2 / ROW; o = { ...o, uv: (fi, k) => { const f = G[fi], c = atan2(U[f[0]][2] + U[f[1]][2] + U[f[2]][2], U[f[0]][0] + U[f[1]][0] + U[f[2]][0]), v = U[f[k]]; return [(hypot(v[0], v[2]) < 1e-4 ? c : c + wrapAng(atan2(v[2], v[0]) - c)) / TAU * n, Math.asin(clamp(v[1], -1, 1)) * h]; } }; }
    V = V.map(v => { const k = r * (R ? 1 + (R() - .5) * o.bump : 1); return [v[0] * k, v[1] * k, v[2] * k]; });
    return this.add(V, F, o, Nn);
  }
  tor(R, r, seg, tub, o = {}) {
    const V = [], F = [], Nn = [], arc = o.arc || TAU, full = arc > TAU - .001, n = full ? seg : seg + 1;
    for (let i = 0; i < n; i++) { const a = i / seg * arc + (o.st || 0); for (let j = 0; j < tub; j++) { const b = j / tub * TAU + (o.tw || 0), q = R + cos(b) * r; V.push([cos(a) * q, sin(a) * q, sin(b) * r * (o.fl || 1)]); Nn.push([cos(a) * cos(b), sin(a) * cos(b), sin(b)]); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < tub; j++) { const i2 = (i + 1) % n, j2 = (j + 1) % tub; F.push([i * tub + j, i2 * tub + j, i2 * tub + j2, i * tub + j2]); }
    if (!full) { const cap = []; for (let j = 0; j < tub; j++) cap.push(j); F.push([...cap]); F.push(cap.map(j => (n - 1) * tub + j).reverse()); }
    return this.add(V, F, o, Nn);
  }
  /** Flat outline [[x,y]..] (counter-clockwise, star-shaped round its centre) given a thickness. */
  prism(pts, d, o = {}) {
    const n = pts.length, V = [], F = [], z = d / 2, b = o.bv || 0; let cx = 0, cy = 0;
    for (const p of pts) { cx += p[0] / n; cy += p[1] / n; }
    if (o.cen) [cx, cy] = o.cen;
    const ring = (k, zz) => { const s = V.length; for (const p of pts) V.push([cx + (p[0] - cx) * k, cy + (p[1] - cy) * k, zz]); return s; };
    const R = b ? [ring(1 - b, -z), ring(1, -z * .6), ring(1, z * .6), ring(1 - b, z)] : [ring(1, -z), ring(1, z)];
    for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([R[k] + i, R[k] + j, R[k + 1] + j, R[k + 1] + i]); }
    V.push([cx, cy, -z], [cx, cy, z]); const B = V.length - 2, T = V.length - 1, l = R[R.length - 1];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([B, j, i], [T, l + i, l + j]); }
    return this.add(V, F, o);
  }
  /** Tube along a path in the YZ plane: rings [{y,z,rx,ry,t}], colour fn(ring, segment). Angle 90 deg is the back/top side. */
  sweep(rings, seg, o = {}) {
    const V = [], F = [], K = [], n = rings.length, Nn = [], ts = [];
    rings.forEach((g, i) => {
      const a = rings[max(0, i - 1)], b = rings[min(n - 1, i + 1)]; let ty = b.y - a.y, tz = b.z - a.z; const l = hypot(ty, tz) || 1; ty /= l; tz /= l;
      for (let j = 0; j < seg; j++) { const q = j / seg * TAU, c = cos(q), s = sin(q); V.push([c * g.rx, g.y + s * g.ry * tz, g.z - s * g.ry * ty]); Nn.push([c, s * tz, -s * ty]); ts.push(g.t || 0); }
    });
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; F.push([i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j]); K.push([i, j]); }
    const cap = (i, rev) => { V.push([0, rings[i].y, rings[i].z]); ts.push(rings[i].t || 0); Nn.push([0, 0, 1]); const c = V.length - 1; for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; F.push(rev ? [c, i * seg + k, i * seg + j] : [c, i * seg + j, i * seg + k]); K.push([i, j]); } };
    cap(0, true); cap(n - 1, false);
    const col = o.c;
    return this.add(V, F, { ...o, c: typeof col === 'function' ? (c, nn, fi) => col(K[fi][0], K[fi][1], fi >= (n - 1) * seg) : col, t: (v, i) => ts[i] }, Nn);
  }
  /** Bake soft contact shading into the colours: darker low down and underneath. */
  ao(k = .35, y0 = 0, y1 = 1) {
    for (let i = 0; i < this.P.length / 3; i++) {
      const h = sstep(y0, y1, this.P[i * 3 + 1]), under = max(0, -this.N[i * 3 + 1]);
      const f = (1 - k * (1 - h)) * (1 - k * .5 * under);
      if (this.C[i * 4 + 3] > 129) continue;
      for (let j = 0; j < 3; j++) this.C[i * 4 + j] = round(this.C[i * 4 + j] * f);
    }
    return this;
  }
  /** pivot: height to tumble round. swing: how far legs and wings move. */
  geo(kind = 'inst', pivot = 0, swing = .8) {
    const g = kind === 'inst' ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), n = this.P.length / 3;
    const N = new Int8Array(n * 4), X = this.X.slice(); if (kind === 'inst') for (let i = 0; i < n; i++) if (X[i * 4] === 1 || X[i * 4] === 2) X[i * 4 + 3] = cos(X[i * 4 + 3]) * swing;
    for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) N[i * 4 + j] = round(this.N[i * 3 + j] * 127); N[i * 4 + 3] = round(clamp01(pivot / 3) * 127); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3));
    g.setAttribute('aN', new THREE.BufferAttribute(N, 4, true));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(this.C), 4, true));
    if (kind === 'inst') g.setAttribute('aAnim', new THREE.BufferAttribute(new Float32Array(X), 4));
    else { const B = new Float32Array(n * 2); for (let i = 0; i < n; i++) { B[i * 2] = X[i * 4 + 1]; B[i * 2 + 1] = X[i * 4 + 2]; } g.setAttribute('aBone', new THREE.BufferAttribute(B, 2)); }
    if (this.K) g.setAttribute('aKnit', new THREE.BufferAttribute(new Float32Array(this.K), 3));
    g.boundingSphere = new THREE.Sphere(V3(), 1e5);
    g.userData.tris = n / 3;
    return g;
  }
}

/** A cheaper copy of a model: nearby corners are merged, collapsed faces dropped. For far away things and shadows. */
function simplify(g, cell) {
  const P0 = g.attributes.position.array, C = g.attributes.aCol.array, A = g.attributes.aAnim ? g.attributes.aAnim.array : null, N = g.attributes.aN.array, n = P0.length / 3, id = new Map(), sx = [], cnt = [], of = new Int32Array(n);
  for (let i = 0; i < n; i++) { const part = A ? A[i * 4] * 7 + A[i * 4 + 1] * 13 + A[i * 4 + 2] * 29 + A[i * 4 + 3] * 3 : 0, k = part.toFixed(2) + '|' + (C[i * 4] >> 6) + (C[i * 4 + 1] >> 6) + (C[i * 4 + 2] >> 6) + '|' + round(P0[i * 3] / cell) + ',' + round(P0[i * 3 + 1] / cell) + ',' + round(P0[i * 3 + 2] / cell); let q = id.get(k); if (q === undefined) { q = cnt.length; id.set(k, q); cnt.push(0); sx.push([0, 0, 0]); } of[i] = q; cnt[q]++; for (let j = 0; j < 3; j++) sx[q][j] += P0[i * 3 + j]; }
  sx.forEach((v, q) => { for (let j = 0; j < 3; j++) v[j] /= cnt[q]; }); const m = new MB(), seen = new Set(), keep = [];
  for (let t = 0; t < n / 3; t++) { const a = of[t * 3], b = of[t * 3 + 1], c = of[t * 3 + 2]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(k)) continue; const u = sx[a], v = sx[b], w = sx[c], nx = (v[1] - u[1]) * (w[2] - u[2]) - (v[2] - u[2]) * (w[1] - u[1]), ny = (v[2] - u[2]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[2] - u[2]), nz = (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]), l = hypot(nx, ny, nz); if (l < 1e-7) continue; seen.add(k); keep.push([u, v, w, nx / l, ny / l, nz / l, t]); }
  const q = keep.length, o = new THREE.InstancedBufferGeometry(), p = new Float32Array(q * 9), nn = new Int8Array(q * 12), cc = new Uint8Array(q * 12), aa = new Float32Array(q * 12);
  keep.forEach(([u, v, w, nx, ny, nz, t], i) => { [u, v, w].forEach((e, j) => { const k = i * 3 + j; p.set(e, k * 3); nn[k * 4] = nx * 127; nn[k * 4 + 1] = ny * 127; nn[k * 4 + 2] = nz * 127; nn[k * 4 + 3] = N[t * 12 + 3]; for (let z = 0; z < 4; z++) { cc[k * 4 + z] = C[t * 12 + j * 4 + z]; if (A) aa[k * 4 + z] = A[t * 12 + j * 4 + z]; } }); });
  o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('aN', new THREE.BufferAttribute(nn, 4, true)); o.setAttribute('aCol', new THREE.BufferAttribute(cc, 4, true)); o.setAttribute('aAnim', new THREE.BufferAttribute(aa, 4)); o.boundingSphere = new THREE.Sphere(V3(), 1e5); return o;
}
