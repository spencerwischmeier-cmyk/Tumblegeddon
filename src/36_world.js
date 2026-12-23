/* ---------------------------------------------------------------
   WORLD: ruins, ramps, chests, shrines, springs, the portal, scenery
   --------------------------------------------------------------- */
/** A set of still objects drawn from one pool; only those near the hero are submitted. */
class Scatter {
  constructor(name, cap, o = {}) { this.pool = new Pool(PropGeo[name](), cap, objMat({ fade: 1 }), { order: o.order ?? 3, lod: PropFar[name] ? 1 : o.lod, lodGeo: PropFar[name] && PropFar[name](), farAt: o.farAt || 36, cast: o.cast }); this.far = o.far || 105; this.items = []; for (const m of [this.pool.mesh, this.pool.fmesh]) if (m) m.userData.still = true; }
  /** Every copy at once, ignoring distance: used while baking the map's shadows. */
  fillAll() { const p = this.pool, a = p.a; let n = 0; for (const q of this.items) { if (n >= p.cap) break; const i = n++ * 12; a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; a[i + 3] = q[3]; a[i + 4] = q[4]; a[i + 5] = q[5]; a[i + 6] = q[6]; a[i + 7] = q[7]; a[i + 8] = q[8]; a[i + 9] = a[i + 10] = 0; a[i + 11] = q[9]; } p.n = n; p.fn = 0; p.end(); }
  clear() { this.items.length = 0; }
  add(x, y, z, yaw, sx, sy = sx, sz = sx, pitch = 0, tint = 0xffffff) { this.items.push([x, y, z, yaw, sx, sy, sz, pitch, tint, rnd(TAU)]); }
  refresh(px, pz, t) {
    const p = this.pool, D = this.far * Quality.view, D2 = D * D; p.begin();
    for (const q of this.items) { const dx = q[0] - px, dz = q[2] - pz, d2 = dx * dx + dz * dz; if (d2 > D2) continue; const k = clamp01((D - sqrt(d2)) / 14); p.putS(q[0], q[1], q[2], q[3], q[4] * k, q[5] * k, q[6] * k, q[7], q[8], 0, 0, q[9] + t); } p.end();
  }
}
const World = {
  init() {
    const B = this.B = {}; for (const [k, n] of [['towels', 130], ['board', 60], ['column', 90], ['stump', 40], ['beam', 60], ['disc', 14], ['wicker', 60], ['pin', 50], ['thimble', 30]]) B[k] = new Scatter(k, n, { far: 170, lod: { towels: .07, column: .28, beam: .3, stump: .3, wicker: .2, thimble: .34, pin: .05 }[k], farAt: 40 });
    const D = this.D = {}; for (const [k, n, far] of [['cotton', 200, 110], ['cactus', 170, 110], ['pine', 240, 110], ['pom', 200, 70], ['flower', 300, 52], ['bigbutton', 60, 95], ['safety', 40, 110], ['line', 12, 140]]) D[k] = new Scatter(k, n, { far, lod: { cotton: .85, cactus: .42, pine: .8, pom: .34, flower: .16, bigbutton: .42, safety: .4 }[k], farAt: k === 'flower' ? 20 : k === 'pom' ? 24 : 34, cast: k !== 'flower' });
    this.all = [...Object.values(B), ...Object.values(D)];
    this.pChest = new Pool(PropGeo.chest(), 40, objMat(), { order: 2 }); this.pShrine = new Pool(PropGeo.shrine(), 16, objMat(), { order: 3 }); this.pSigil = new Pool(PropGeo.sigil(), 16, objMat(), { order: 3 }); this.pPortal = new Pool(PropGeo.portal(), 1, objMat({ fade: 1 }), { order: 3 }); this.pSpring = new Pool(PropGeo.spring(), 20, objMat(), { order: 3 });
    // light swirling in the dryer door
    this.swirl = new FxPool(...QUAD, 1, `varying vec2 v; varying float k; void main(){ v=position.xy; k=iC.x; float c=cos(iB.w),s=sin(iB.w); vec3 p=iA.xyz+vec3(c*v.x,v.y,-s*v.x)*iA.w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `varying vec2 v; varying float k; uniform float uTime,uDirect; ${GLSL_TONE} void main(){ float r=length(v); if(r>1.) discard; float a=atan(v.y,v.x), w=sin(a*3.+r*9.-uTime*(1.5+k*5.)), u=sin(a*5.-r*14.+uTime*3.); vec3 c=mix(vec3(.10,.05,.28),mix(vec3(.55,.18,1.),vec3(.2,.95,1.),.5+.5*u),smoothstep(-.3,.9,w)*(.35+k*.9)); c+=vec3(1.,.8,1.)*smoothstep(.35,0.,r)*(.4+k*1.6); if(uDirect>.5) c=tone(c); gl_FragColor=vec4(c,1.); }`, { order: 5 });
  },

  /* ---------- choose places and level the ground there ---------- */
  sites(R) {
    const S0 = this.site = []; const kinds = ['temple', 'fort', 'stairs', 'bridge', 'ramps', 'henge', 'thimbles', 'temple', 'stairs', 'bridge']; const rad = { temple: 9.5, fort: 11, stairs: 9, bridge: 13, ramps: 12, henge: 9.5, thimbles: 9, portal: 11 };
    const place = (k, r0, r1) => { for (let t = 0; t < 90; t++) { const a = R() * TAU, r = R.range(r0, r1), x = cos(a) * r, z = sin(a) * r; if (S0.some(s => hypot(s.x - x, s.z - z) < 41 - t * .12)) continue; const n = T.normal(x, z, _n1, 9); if (n.y < .88 - t * .003) continue; const h = T.avgH(x, z, rad[k]); T.flatten(x, z, rad[k], 8, h); S0.push({ k, x, z, y: h, yaw: R() * TAU }); return; } };
    place('portal', 104, 146); kinds.forEach((k, i) => place(k, i < 4 ? 30 : 48, i < 4 ? 82 : 150));
  },

  /* ---------- block helpers: a model plus its collider ---------- */
  towels(x, z, yaw, w, h, d, y) { this.B.towels.add(x, y, z, yaw, w, h, d); T.addBox(x, z, w / 2, d / 2, yaw, y - .6, y + h); },
  board(x, z, yaw, w, len, y0, y1) { this.B.board.add(x, (y0 + y1) / 2, z, yaw, w, 1.4, hypot(len, y1 - y0), -atan2(y1 - y0, len)); T.addBox(x, z, w / 2, len / 2, yaw, min(y0, y1) - 1.2, y0, y1); },
  column(x, z, r, h, y) { this.B.column.add(x, y, z, 0, r, h, r); T.addCyl(x, z, r * .92, y - .5, y + h); },
  stump(x, z, r, y, yaw) { this.B.stump.add(x, y, z, yaw, r); T.addCyl(x, z, r * .85, y - .5, y + r * .82); },
  beam(x, z, yaw, len, y, deep = 1) { this.B.beam.add(x, y + .25, z, yaw, len, 1, deep / .7); T.addBox(x, z, len / 2, deep / 2, yaw, y, y + .5); },
  wicker(x, z, yaw, len, h, y) { this.B.wicker.add(x, y, z, yaw, len, h, 1); T.addBox(x, z, len / 2, .2, yaw, y - .6, y + h); },
  disc(x, z, r, y, yaw) { this.B.disc.add(x, y + .13, z, yaw, r, 1, r); T.addCyl(x, z, r, y - 1, y + .13); },

  prefab: {
    temple(W, s, R) { W.disc(s.x, s.z, 6.9, s.y, s.yaw); const n = 8, top = []; for (let k = 0; k < n; k++) { const a = s.yaw + k / n * TAU, x = s.x + cos(a) * 5.7, z = s.z + sin(a) * 5.7; if (R() < .28) { W.stump(x, z, .8, s.y, a); top.push(0); } else { W.column(x, z, .72, 4.3, s.y); top.push(1); } } for (let k = 0; k < n; k++) if (top[k] && top[(k + 1) % n] && R() < .8) { const a = s.yaw + (k + .5) / n * TAU, r = 5.7 * cos(PI / n); W.beam(s.x + cos(a) * r, s.z + sin(a) * r, -a + PI / 2, 4.9, s.y + 4.3, 1.1); } W.spots.push([s.x, s.y + .13, s.z, s.yaw]); },
    fort(W, s, R) { const L = 7.2, c = cos(s.yaw), n = sin(s.yaw), P0 = (a, b) => [s.x + c * a + n * b, s.z - n * a + c * b]; const H = [3, 4.4, 3, 5.6]; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], k) => { const [x, z] = P0(a * L, b * L); W.towels(x, z, s.yaw, 3.6, H[k], 3.6, s.y); if (k === 3) W.spots.push([x, s.y + H[k], z, s.yaw]); }); for (let k = 0; k < 4; k++) { const a = s.yaw + k * PI / 2; for (const q of [-1, 1]) { const u = q * 3.75, x = s.x + sin(a) * L + cos(a) * u, z = s.z + cos(a) * L - sin(a) * u; W.wicker(x, z, a, 3.3, 2.3, s.y); } } const [rx, rz] = P0(-L + 6.1, -L); W.board(rx, rz, s.yaw - PI / 2, 2.4, 8.6, s.y, s.y + 3); const [bx, bz] = P0(0, -L); const [cx, cz] = P0(L, 0); W.beam(cx, cz, s.yaw + PI / 2, 10.8, s.y + 3.6, 1.6); W.spots.push([s.x, s.y, s.z, s.yaw]); },
    stairs(W, s, R) { let a = s.yaw; const n = 5; for (let k = 0; k < n; k++) { const r = 4.9 - k * .35, w = 4.3 - k * .22; W.towels(s.x + cos(a) * r, s.z + sin(a) * r, -a, w, 1.7 * (k + 1), w, s.y); a += 1.02; } W.towels(s.x, s.z, s.yaw, 3.8, 1.7 * (n + .9), 3.8, s.y); W.spots.push([s.x, s.y + 1.7 * (n + .9), s.z, s.yaw]); },
    bridge(W, s, R) { const c = cos(s.yaw), n = sin(s.yaw); for (const q of [-1, 1]) { const x = s.x + n * q * 7.4, z = s.z + c * q * 7.4; W.towels(x, z, s.yaw, 5, 4.6, 5, s.y); const rx = s.x + n * q * 15.2, rz = s.z + c * q * 15.2, g = T.height(s.x + n * q * 20.4, s.z + c * q * 20.4); W.board(rx, rz, s.yaw + (q > 0 ? PI : 0), 3, 10.6, min(g, s.y + 2), s.y + 4.6); } W.beam(s.x, s.z, s.yaw + PI / 2, 9.9, s.y + 4.12, 2.2); W.spots.push([s.x + n * 7.4, s.y + 4.6, s.z + c * 7.4, s.yaw]); W.spots.push([s.x, s.y, s.z, s.yaw]); },
    ramps(W, s, R) { W.towels(s.x, s.z, s.yaw, 5, 3.2, 5, s.y); for (let k = 0; k < 4; k++) { const a = s.yaw + k * PI / 2; if (k === 2) continue; W.board(s.x - sin(a) * 6.7, s.z - cos(a) * 6.7, a, 3.2, 8.4, s.y, s.y + 3.2 + (k ? .7 : 0)); } W.spots.push([s.x, s.y + 3.2, s.z, s.yaw]); },
    henge(W, s, R) { const n = 9; for (let k = 0; k < n; k++) { const a = s.yaw + k / n * TAU, h = R.range(4.6, 6.6), x = s.x + cos(a) * 7.4, z = s.z + sin(a) * 7.4; W.B.pin.add(x, s.y - .1, z, -a + PI / 2 + R.range(-.2, .2), h * .92, h, h * .92, R.range(-.06, .06)); T.addCyl(x, z, .55, s.y - .5, s.y + h); } W.disc(s.x, s.z, 4, s.y, s.yaw); W.spots.push([s.x, s.y + .13, s.z, s.yaw, 'shrine']); },
    thimbles(W, s, R) { const n = 6; for (let k = 0; k < n; k++) { const a = s.yaw + k / n * TAU + R.range(-.2, .2), r = R.range(4.6, 7.4), q = R.range(1.3, 2.3), x = s.x + cos(a) * r, z = s.z + sin(a) * r; W.B.thimble.add(x, s.y - .05, z, R() * TAU, q, q * 1.05, q); T.addCyl(x, z, q * .86, s.y - .5, s.y + q * 1.3); } W.spots.push([s.x, s.y, s.z, s.yaw]); },
    portal(W, s, R) { W.disc(s.x, s.z, 8.6, s.y, s.yaw); for (let k = 0; k < 6; k++) { const a = s.yaw + (k + .5) / 6 * TAU, x = s.x + cos(a) * 7.6, z = s.z + sin(a) * 7.6; if (k & 1) W.stump(x, z, .9, s.y, a); else W.column(x, z, .7, 5.2, s.y); } const c = cos(s.yaw), n = sin(s.yaw); W.gate = { x: s.x, y: s.y + .13, z: s.z, yaw: s.yaw, used: false, on: 0, seen: false }; for (const q of [-1, 1]) T.addBox(s.x + c * q * 2.6, s.z - n * q * 2.6, .7, .8, s.yaw, s.y - .5, s.y + 5.2); T.addBox(s.x, s.z, 2.5, .4, s.yaw, s.y + 5, s.y + 5.9); }
  },

  build(R) {
    for (const s of this.all) s.clear(); this.spots = []; this.chests = []; this.shrines = []; this.springs = []; this.gate = null;
    for (const s of this.site) this.prefab[s.k](this, s, R);
    const clear = (x, z, r) => hypot(x, z) > 13 && !T.ribbonAt(x, z) && !this.site.some(s => hypot(s.x - x, s.z - z) < 10.5 + r) && T.height(x, z) > T.water + .1;
    const taken = (x, z, r) => this.chests.some(c => hypot(c.x - x, c.z - z) < r) || this.shrines.some(c => hypot(c.x - x, c.z - z) < r) || this.springs.some(c => hypot(c.x - x, c.z - z) < r * .5);
    /* treasure in the ruins first, then scattered around */
    const chest = (x, y, z, yaw) => { this.chests.push({ x, y, z, yaw, open: 0, st: 0, t: 0, sh: 0, free: false }); T.addBox(x, z, .75, .55, yaw, y - .3, y + 1.7); };
    const shrine = (x, y, z, yaw) => { this.shrines.push({ x, y, z, yaw, used: false, away: true, deal: null, seen: false }); T.addCyl(x, z, .95, y - .3, y + 1.7); };
    this.spots.forEach(([x, y, z, yaw, k], i) => k === 'shrine' || (i % 4 === 3) ? shrine(x, y, z, yaw) : chest(x, y, z, yaw));
    for (let t = 0; t < 900 && this.chests.length < 20; t++) { const a = R() * TAU, r = this.chests.length < 11 && t < 200 ? R.range(16, 60) : R.range(24, 168), x = cos(a) * r, z = sin(a) * r; if (clear(x, z, 2) && !taken(x, z, 24) && T.normal(x, z, _n1).y > .93) chest(x, T.height(x, z) - .08, z, R() * TAU); }
    for (let t = 0; t < 900 && this.shrines.length < 10; t++) { const a = R() * TAU, r = R.range(26, 164), x = cos(a) * r, z = sin(a) * r; if (clear(x, z, 3) && !taken(x, z, 30) && T.normal(x, z, _n1, 2).y > .95) shrine(x, T.height(x, z) - .1, z, R() * TAU); }
    /* mattress springs under tall ledges */
    for (let t = 0; t < 2600 && this.springs.length < 13; t++) { const a = R() * TAU, r = R.range(18, 166), x = cos(a) * r, z = sin(a) * r; if (!clear(x, z, 2) || taken(x, z, 16) || T.normal(x, z, _n1, 1.6).y < .95) continue; const h = T.height(x, z); let up = 0; for (let k = 0; k < 8; k++) up = max(up, T.height(x + cos(k * PI / 4) * 6, z + sin(k * PI / 4) * 6) - h); if (up > 4.2 && up < 9 || t > 2200) this.springs.push({ x, y: h, z, sq: 0 }); }
    for (const s of this.springs) T.addCyl(s.x, s.z, .95, s.y - .5, s.y + .9);
    /* scenery */
    const L = T.level.id, put = (k, n, o) => { const D = this.D[k]; for (let i = 0, t = 0; i < n && t < n * 6; t++) { const a = R() * TAU, r = 12 + sqrt(R()) * 176, x = cos(a) * r, z = sin(a) * r, s = R.range(o.s0, o.s1); if (!clear(x, z, o.r || 0) || taken(x, z, 4) || T.normal(x, z, _n1, 1.3).y < (o.ny || .86)) continue; i++; const y = T.height(x, z); D.add(x, y - (o.sink || .08) * s, z, R() * TAU, s, s * R.range(.9, 1.15), s, o.lean ? R.range(-o.lean, o.lean) : 0, o.tint ? R.pick(o.tint) : 0xffffff); if (o.col) T.addCyl(x, z, o.col * s, y - .5, y + o.h * s); } };
    const btn = [0xff6f91, 0x5fb8ff, 0xffd23f, 0x7ad9a0, 0xc79bff];
    if (L === 'quilt') { put('cotton', 165, { s0: .75, s1: 1.45, col: .3, h: 2.6 }); put('pom', 120, { s0: .6, s1: 1.3 }); put('flower', 290, { s0: .8, s1: 1.5, tint: btn }); put('bigbutton', 24, { s0: 1, s1: 2, sink: -.1, tint: btn, lean: .5, col: .9, h: .5 }); put('safety', 14, { s0: .8, s1: 1.4, lean: .35, col: .4, h: 3 }); put('line', 8, { s0: .95, s1: 1.15, ny: .97, sink: .1 }); }
    if (L === 'denim') { put('cactus', 140, { s0: .8, s1: 1.7, col: .55, h: 2.8 }); put('pom', 80, { s0: .5, s1: 1.1, tint: [0xe6c48a, 0xd9ae6c] }); put('flower', 90, { s0: .7, s1: 1.2, tint: [0xffa552, 0xffd98a, 0xff7a5a] }); put('bigbutton', 44, { s0: 1, s1: 2.5, sink: -.1, tint: [0xd98a4a, 0xe8a869, 0xc27a3c], lean: .6, col: .9, h: .5 }); put('safety', 26, { s0: 1, s1: 2, lean: .4, col: .4, h: 3 }); put('line', 6, { s0: .95, s1: 1.15, ny: .97, sink: .1 }); }
    if (L === 'flannel') { put('pine', 225, { s0: .75, s1: 1.7, col: .32, h: 3 }); put('pom', 150, { s0: .6, s1: 1.6, tint: [0xffffff, 0xe9ecff] }); put('flower', 60, { s0: .7, s1: 1.1, tint: [0xff5a5f, 0xffd23f] }); put('bigbutton', 22, { s0: 1, s1: 2, sink: -.1, tint: [0xff5a5f, 0xffd23f, 0x4fae62], lean: .5, col: .9, h: .5 }); put('safety', 10, { s0: .9, s1: 1.4, lean: .3, col: .4, h: 3 }); put('line', 7, { s0: .95, s1: 1.15, ny: .97, sink: .1 }); }
    this.tick = 0;
  },
  cost() { return max(5, floor(16 * pow(1.3, Run.chests) * S.deal)); },

  update(dt) {
    const px = P.x, pz = P.z, t = Clock.t, cost = this.cost();
    if ((this.tick = (this.tick || 0) - 1) <= 0) { this.tick = 5; for (const s of this.all) s.refresh(px, pz, t % 100); }
    /* chests */
    this.pChest.begin();
    for (const c of this.chests) {
      const dx = px - c.x, dz = pz - c.z, d = hypot(dx, dz), dy = P.y - c.y; if (c.st === 2 && c.t > 2.5) continue;
      if (c.st === 0) {
        const can = c.free || Run.coins >= cost; if (d < 24 && Game.run) { Fx.say(c.free ? 'FREE!' : cost + '¢', c.x, c.y + 2.5 + sin(t * 3 + c.x) * .08, c.z, .55, can ? 0xffe14d : 0xffffff, clamp01((24 - d) / 5)); if (can) Fx.mark(5, c.x, c.z, 2.6, 0xffd23f, .6, 0, c.y); }
        if (d < 1.95 && dy > -1.8 && dy < 2.6 && Game.state === 'play') { if (can) { if (!c.free) { Run.coins -= cost; Run.chests++; } c.st = 1; c.t = 0; Sfx.play('chest', .9); vibe(25); } else if (!(c.sh > 0)) { c.sh = 1.4; Fx.label('NEED ' + (cost - floor(Run.coins)) + '¢ MORE', c.x, c.y + 3, c.z, 0xffb0b0, .5); Sfx.play('nope', .5); } }
        if (c.sh > 0) c.sh -= dt;
      } else { c.t += dt; if (c.st === 1) { c.open = easeOutBack(clamp01((c.t - .18) / .3)); if (c.t > .42) { c.st = 2; Fx.burst(c.x, c.y + 1.2, c.z, [0xffe14d, 0xffffff, 0xff5c9e, 0x5ff0c8], 16, 6, .9, 10); Game.openChest(c); } } }
      const wob = c.st === 1 ? sin(c.t * 60) * .05 : 0, s = c.st === 2 ? clamp01((2.5 - c.t) * 3) : 1; if (d < 130 && (d < 24 || Gfx.inView(c.x, c.y, c.z, 2))) this.pChest.put(c.x, c.y, c.z, c.yaw + wob, s * (1 + (c.st === 1 ? sin(c.t * 14) * .08 : 0)), 0xffffff, 0, c.open, 0);
    }
    this.pChest.end();
    /* shrines */
    this.pShrine.begin(); this.pSigil.begin();
    for (const s of this.shrines) {
      const d = hypot(px - s.x, pz - s.z); if (d > 135) continue; if (d < 48) s.seen = true; if (d > 5) s.away = true;
      if (d > 24 && !Gfx.inView(s.x, s.y, s.z, 3)) continue; this.pShrine.put(s.x, s.y, s.z, s.yaw, 1, s.used ? 0x8d86a3 : 0xffffff); if (!s.used) { this.pSigil.put(s.x, s.y + 2.5, s.z, 0, 1, s.tint || 0xe9b8ff, 0, 0, t); Fx.mark(3, s.x, s.z, 2.7, 0xb06bff, .9, 0, s.y); }
      if (!s.used && s.away && d < 2.1 && abs(P.y - s.y) < 2.6 && Game.state === 'play') { s.away = false; Game.openShrine(s); }
    }
    this.pShrine.end(); this.pSigil.end();
    /* springs */
    this.pSpring.begin();
    for (const s of this.springs) {
      s.sq *= 1 - min(1, 7 * dt); const d = hypot(px - s.x, pz - s.z); if (d > 120 || (d > 24 && !Gfx.inView(s.x, s.y, s.z, 2))) continue; const w = sin(t * 24) * s.sq * .3; this.pSpring.putS(s.x, s.y, s.z, s.x, 1, 1 - s.sq * .5 + w, 1);
      if (d < 1.35 && P.y < s.y + 1.25 && P.y > s.y - .3 && P.vy < 9 && P.springT <= 0) { P.springT = .3; P.y = max(P.y, s.y + 1); P.vy = 21.5; P.ground = false; P.jumpCut = false; P.airJ = 0; P.slide = false; s.sq = 1; Hero.squash(8); Hero.tumble = 1; Hero.jawT = 1.2; Sfx.play('boing', 1, .8); vibe(20); Fx.waves.push({ x: s.x, z: s.z, r0: .8, r: 3.2, t: .35, T: .35, hex: 0xffffff, y: s.y + 1 }); }
    }
    this.pSpring.end();
    /* the dryer door */
    const g = this.gate; this.pPortal.begin(); this.swirl.begin();
    if (g) {
      const d = hypot(px - g.x, pz - g.z); g.on = damp(g.on, g.used ? 0 : 1, 2, dt);
      if (d < 170 && (d < 40 || Gfx.inView(g.x, g.y + 3, g.z, 6))) { this.pPortal.put(g.x, g.y, g.z, g.yaw, 1); this.swirl.raw(g.x, g.y + 2.95, g.z, 1.96, 0, 0, 0, g.yaw, g.on, 0, 0, 0); if (!g.used) { Fx.mark(3, g.x, g.z, 5.4, 0x5ff0ff, 1, 0, g.y); if (d < 90 && chance(.35)) Fx.puff(g.x + rnd(-1.6, 1.6), g.y + rnd(1.2, 4.6), g.z + rnd(-1.6, 1.6), 0, rnd(1, 3), 0, pick([0x7fe9ff, 0xc88bff]), .18, .05, .8, .9, 2, .8); } }
      if (!g.seen && d < 46) { g.seen = true; UI.banner('You found the dryer door!', 'Step up to it when you are ready for a fight'); Sfx.play('portal', .8); }
      if (!g.used && d < 2.6 && abs(P.y - g.y) < 3 && g.away !== false && Game.state === 'play') { g.away = false; Game.openGate(g); } if (d > 6) g.away = true;
    }
    this.pPortal.end(); this.swirl.end();
  }
};
