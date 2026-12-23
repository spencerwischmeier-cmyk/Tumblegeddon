/* ---------------------------------------------------------------
   ARSENAL: how the second dozen weapons work
   --------------------------------------------------------------- */
/** Still the same foe, and still standing? */
const standing = (e, u) => e >= 0 && E.st[e] === 1 && E.uid[e] === u;
/** Light enough to be thrown, lifted or sucked in. */
const light = e => { const f = FOES[E.ty[e]]; return !f.boss && !E.el[e] && f.mass < 4; };

Object.assign(Arms, {
  /* ---- burns: a sunbeam that locks on and heats up ---- */
  lens(w, dt) {
    const n = min(7, this.num(w, 'n')), R = 16, cd = this.num(w, 'cd'), dmg = this.num(w, 'dmg'), hot = this.num(w, 'x'), spot = .95 * w.m.area * S.size, L = w.beams || (w.beams = []); let on = 0;
    while (L.length < n) L.push({ e: -1, u: -1, heat: 0, t: 0, look: 0, yaw: P.yaw, pit: .5 }); L.length = n;
    for (let k = 0; k < n; k++) {
      const b = L[k], a = k / n * TAU + Clock.t * .7, q = n > 1 ? .95 : .45, x = P.x + sin(a) * q, z = P.z + cos(a) * q, y = P.y + 3 + sin(Clock.t * 2.3 + k) * .1;
      if (!standing(b.e, b.u) || hypot(E.x[b.e] - P.x, E.z[b.e] - P.z) > R * 1.3) {
        b.e = -1; b.look -= dt;
        if (b.look <= 0) { b.look = .11; const m = Grid.closest(P.x, P.z, R, 24); let best = -1, bs = -1; for (let i = 0; i < m; i++) { const e = Grid.out[i]; if (L.some(o => o !== b && o.e === e)) continue; const s = E.hp[e] * (1.7 - i / 24); if (s > bs) { bs = s; best = e; } } if (best >= 0) { b.e = best; b.u = E.uid[best]; b.heat *= .45; } else b.heat = 0; }
      }
      if (b.e >= 0) {
        on = max(on, .3 + b.heat / hot); const X = E.x[b.e], Z = E.z[b.e], Y = E.y[b.e] + min(2.6, E.h[b.e] * .55), h = hypot(X - x, Z - z), k1 = b.heat / hot, hex = k1 < .35 ? 0xffe27a : k1 < .8 ? 0xffb03a : 0xff7a2a;
        b.yaw = atan2(X - x, Z - z); b.pit = atan2(y - Y, h); b.heat = min(hot, b.heat + hot / 2.1 * dt); Fx.ray(x, y, z, X, Y, Z, hex, .09 + .1 * k1 * w.m.area, .8); Fx.mark(5, X, Z, spot * 1.6, hex, .75);
        if (chance(dt * 16 * Quality.fx)) Fx.puff(X + rnd(-.3, .3), Y, Z + rnd(-.3, .3), rnd(-1, 1), rnd(2, 4), rnd(-1, 1), chance(.5) ? 0xffffff : hex, .1, .4, .35, .7, chance(.4) ? 2 : 0, .4);
        b.t -= dt; if (b.t <= 0) { b.t = max(.05, b.t + cd); const d = dmg * (1 + b.heat), c = Grid.circle(X, Z, spot, E.y[b.e], 2.8); for (let i = 0; i < c; i++) Combat.hit(Grid.out[i], d, w); }
      } else { b.yaw = dampAng(b.yaw, P.yaw, 4, dt); b.pit = damp(b.pit, .35, 4, dt); }
      Shots.pools.lens.put(x, y, z, b.yaw, .8, 0xffffff, b.heat / hot * .25, 0, 0, b.pit);
    }
    if (on && (w.snd = (w.snd || 0) - dt) <= 0) { w.snd = .5; Sfx.play('sizzle', .25 + .3 * on, .92 + .2 * on); }
  },
  /* ---- scatters: a fistful of coins ---- */
  coins(w, dt) {
    if (!this.ready(w, dt)) return; const e = Grid.nearest(P.x, P.z, 10.5); if (e < 0) { w.cd = .1; return; }
    const n = min(34, this.num(w, 'n')), a = atan2(E.x[e] - P.x, E.z[e] - P.z), fan = min(1.9, .5 + n * .055), d = this.num(w, 'dmg') * (1 + min(1.5, Run.coins / 200));
    for (let k = 0; k < n; k++) { const b = a + (n > 1 ? k / (n - 1) - .5 : 0) * fan + rnd(-.05, .05), v = rnd(25, 31), s = Shots.get('coins', w, d); s.x = P.x + sin(b) * .6; s.z = P.z + cos(b) * .6; s.y = P.y + 1.1; s.vx = sin(b) * v; s.vz = cos(b) * v; s.yaw = b; s.rot = rnd(TAU); s.T = .4; s.left = 1 + this.num(w, 'x'); s.r = w.m.area * S.size; } Sfx.play('cointoss', .55, rnd(.94, 1.08));
  },
  /* ---- sweeps: an anchor on a chain ---- */
  anchor(w, dt) {
    const R = this.num(w, 'r'), L = w.sw || (w.sw = []), arc = 4.2, T0 = .4, big = sqrt(w.m.area * S.size);
    if (this.ready(w, dt)) { const e = Grid.nearest(P.x, P.z, R + 2.4); if (e < 0) w.cd = .1; else { const a = atan2(E.x[e] - P.x, E.z[e] - P.z), n = min(6, this.num(w, 'n')); for (let k = 0; k < n; k++) { const d = w.dir = -(w.dir || 1); L.push({ a: a - d * arc / 2, d, t: -k * .24, hit: new Set(), p: null }); } } }
    const dmg = this.num(w, 'dmg'), ease = k => k * k * (3 - 2 * k);
    for (let i = L.length - 1; i >= 0; i--) {
      const s = L[i], was = s.t; s.t += dt; if (s.t <= 0) continue; if (was <= 0) Sfx.play('swing', .6, rnd(.92, 1.08)); const k1 = clamp01(s.t / T0), A0 = s.a + s.d * arc * ease(clamp01(was / T0)), A = s.a + s.d * arc * ease(k1), sx = sin(A), sz = cos(A), X = P.x + sx * R, Z = P.z + sz * R, Y = max(P.y + .9, T.height(X, Z) + .5);
      Shots.pools.anchor.put(X, Y, Z, A, .95 * big); Fx.ray(P.x + sx * .45, P.y + 1.05, P.z + sz * .45, X - sx * .8 * big, Y, Z - sz * .8 * big, 0xaab6d8, .075, .95);
      for (let q = 1; q < 6; q++) { const t = q / 6; if (q & 1) Fx.puffs.raw(lerp(P.x, X, t), lerp(P.y + 1.05, Y, t), lerp(P.z, Z, t), .17, .55, .62, .85, .95, 0, 1, .1, .5); }
      if (s.p) Fx.beam(s.p[0], s.p[1], s.p[2], X, Y, Z, 0xdfeaff, .55 * big, .17, .5); s.p = [X, Y, Z];
      const mid = (A0 + A) / 2, half = abs(A - A0) / 2 + .24, c = Grid.circle(P.x, P.z, R + .8 * big, P.y, 3.4);
      for (let q = 0; q < c; q++) { const e = Grid.out[q], u = E.uid[e]; if (s.hit.has(u)) continue; const dx = E.x[e] - P.x, dz = E.z[e] - P.z, l = hypot(dx, dz) || 1; if (l > 1.3 && abs(wrapAng(atan2(dx, dz) - mid)) > half + E.r[e] / l) continue; s.hit.add(u); Combat.hit(e, dmg, w, (dx / l * .7 + sz * s.d * .8) * 17, (dz / l * .7 - sx * s.d * .8) * 17); }
      if (k1 >= 1) L.splice(i, 1);
    }
  },
  /* ---- homes in ---- */
  star(w, dt) {
    if (!this.ready(w, dt)) return; const m = Grid.closest(P.x, P.z, 19, 14); if (!m) { w.cd = .15; return; } const n = min(28, this.num(w, 'n')), e0 = Grid.out[0], a = atan2(E.x[e0] - P.x, E.z[e0] - P.z);
    for (let k = 0; k < n; k++) { const e = Grid.out[k % m], s = Shots.get('star', w, this.num(w, 'dmg')); s.e = e; s.u = E.uid[e]; s.x = P.x; s.y = P.y + 1.3; s.z = P.z; s.yaw = a + (k & 1 ? 1 : -1) * (.6 + .3 * (k >> 1)); s.v = 15; s.T = 2.3; s.left = 1 + this.num(w, 'x'); s.r = w.m.area * S.size; s.sx = .1; } Sfx.play('star', .5, rnd(.92, 1.12));
  },
  /* ---- sound waves ---- */
  boombox(w, dt) {
    const R = this.num(w, 'r'), L = w.waves || (w.waves = []), dmg = this.num(w, 'dmg'), half = .68; w.beat = max(0, (w.beat || 0) - dt * 4.5);
    if (this.ready(w, dt)) { const e = Grid.nearest(P.x, P.z, R + 1); if (e < 0) w.cd = .1; else { const n = min(8, this.num(w, 'n')); for (let k = 0; k < n; k++) L.push({ t: -k * .17, k, hit: new Set(), x: 0, y: 0, z: 0, a: 0 }); } }
    const bx = P.x + cos(P.yaw) * 1.1, bz = P.z - sin(P.yaw) * 1.1, by = P.y + 1.55 + sin(Clock.t * 3) * .07; if (w.face === undefined) w.face = P.yaw; w.face = dampAng(w.face, w.aim ?? P.yaw, 14, dt); Shots.pools.boombox.putS(bx, by, bz, w.face, .62 * (1 + w.beat * .22), .62 * (1 - w.beat * .12), .62 * (1 + w.beat * .22), 0, 0xffffff, w.beat * .2);
    for (let i = L.length - 1; i >= 0; i--) {
      const s = L[i], was = s.t; s.t += dt; if (s.t < 0) continue;
      if (was <= 0) { const e = Grid.nearest(P.x, P.z, R + 2); s.x = P.x; s.y = P.y; s.z = P.z; s.a = w.aim = e >= 0 ? atan2(E.x[e] - P.x, E.z[e] - P.z) : w.face; w.beat = 1; Sfx.play('bass', .6, 1 + (s.k % 3) * .06); for (let q = 0; q < 3 * Quality.fx; q++) Fx.puff(bx, by + .3, bz, sin(s.a) * 3 + rnd(-2, 2), rnd(2, 4), cos(s.a) * 3 + rnd(-2, 2), pick([0xff5fa8, 0x5ff0ff, 0xffe14d]), .16, .28, .6, .95, 2, .5); }
      const r = .9 + s.t * 17.5, k = clamp01(r / R), hex = s.k & 1 ? 0x5ff0ff : 0xff5fa8; if (r >= R) { L.splice(i, 1); continue; }
      Fx.arc(s.x, s.y, s.z, r, s.a, half, hex, .3, 1 - k * k); Fx.arc(s.x, s.y, s.z, r - .55, s.a, half * .94, 0xffffff, .14, .7 * (1 - k * k)); if (r > 1.6) Fx.arc(s.x, s.y, s.z, r - 1.1, s.a, half * .88, hex, .16, .55 * (1 - k * k));
      const c = Grid.circle(s.x, s.z, r, s.y, 3.6); for (let q = 0; q < c; q++) { const e = Grid.out[q], u = E.uid[e]; if (s.hit.has(u)) continue; const dx = E.x[e] - s.x, dz = E.z[e] - s.z, l = hypot(dx, dz) || 1; if (l < r - 1.9 - E.r[e] || l > 1.2 && abs(wrapAng(atan2(dx, dz) - s.a)) > half + E.r[e] / l) continue; s.hit.add(u); Combat.hit(e, dmg, w, dx / l * 12, dz / l * 12); }
    }
  },
  /* ---- catches foes in bubbles ---- */
  bubble(w, dt) {
    if (!this.ready(w, dt)) return; const m = Grid.closest(P.x, P.z, 15, 24); if (!m) { w.cd = .15; return; } const n = min(14, this.num(w, 'n'));
    for (let k = 0; k < n; k++) { const e = Grid.out[k * 3 % m], s = Shots.get('bubble', w, this.num(w, 'dmg')); s.e = e; s.u = E.uid[e]; s.x = P.x; s.y = P.y + 1.4; s.z = P.z; s.yaw = atan2(E.x[e] - P.x, E.z[e] - P.z) + rnd(-.8, .8); s.v = rnd(10, 13); s.T = 3; s.t = -k * .07; s.r = this.num(w, 'r'); s.sy = this.num(w, 'x'); s.sx = .1; s.rot = rnd(TAU); } Sfx.play('blow', .5, rnd(.9, 1.15));
  },
  /* ---- drops out of the sky ---- */
  flat(w, dt) {
    if (!this.ready(w, dt)) return; const m = Grid.closest(P.x, P.z, 15, 32); if (!m) { w.cd = .15; return; } const n = min(12, this.num(w, 'n')); let top = Grid.out[0]; for (let i = 1; i < m; i++) if (E.hp[Grid.out[i]] > E.hp[top] * 1.4) top = Grid.out[i];
    for (let k = 0; k < n; k++) { const e = k ? Grid.out[rndi(0, m - 1)] : top, s = Shots.get('flat', w, this.num(w, 'dmg')), dx = P.x - E.x[e], dz = P.z - E.z[e], l = hypot(dx, dz) || 1, lead = FOES[E.ty[e]].boss ? 0 : min(1.4, l * .3); s.vx = E.x[e] + dx / l * lead; s.vz = E.z[e] + dz / l * lead; s.vy = T.height(s.vx, s.vz); s.r = this.num(w, 'r'); s.T = .5; s.t = -k * .1; s.yaw = rnd(TAU); }
  },
  /* ---- leaves a trail ---- */
  leak(w, dt) {
    const L = w.pud || (w.pud = []), R = this.num(w, 'r'), cd = this.num(w, 'cd'), dmg = this.num(w, 'dmg'), now = Clock.t; w.gone = (w.gone || 0) + min(3, max(0, P.dist - (w.d0 ?? P.dist))); w.d0 = P.dist; w.idle = (w.idle || 0) + dt;
    if (P.ground && (w.gone > R * 1.15 || w.idle > .8)) {
      w.gone = w.idle = 0; const n = min(5, this.num(w, 'n')), l = P.speed(), ux = l > .5 ? P.vx / l : sin(P.yaw), uz = l > .5 ? P.vz / l : cos(P.yaw); for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * R * 1.3; L.push({ x: P.x + uz * o, z: P.z - ux * o, t: 0, T: this.num(w, 'x'), r: R * rnd(.92, 1.12), a: rnd(TAU), q: rnd(.14) }); } while (L.length > 40) L.shift();
    }
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i]; p.t += dt; if (p.t >= p.T) { L.splice(i, 1); continue; } const g = min(1, p.t * 6) * min(1, (p.T - p.t) * 2.4); Fx.mark(6, p.x, p.z, p.r * 1.2 * g, 0x4fb8ff, .9, p.a); if (chance(dt * .9 * Quality.fx)) Fx.puff(p.x + rnd(-1, 1) * p.r * .6, T.height(p.x, p.z) + .1, p.z + rnd(-1, 1) * p.r * .6, 0, rnd(.8, 1.6), 0, 0xe9fbff, .1, .2, .7, .9, 1, .3);
      p.q -= dt; if (p.q > 0) continue; p.q = .15; const c = Grid.circle(p.x, p.z, p.r * g, T.height(p.x, p.z), 2.2); for (let q = 0; q < c; q++) { const e = Grid.out[q]; if (w.cdm[e] > now) continue; w.cdm[e] = now + cd; E.slow[e] = max(E.slow[e], .8); Combat.hit(e, dmg, w); if (chance(.35)) Fx.puff(E.x[e], E.y[e] + .2, E.z[e], rnd(-1, 1), 2, rnd(-1, 1), 0x8fd8ff, .12, .3, .3, .8); }
    }
  },
  /* ---- lies in wait ---- */
  trap(w, dt) {
    if (!this.ready(w, dt)) return; const e = Grid.nearest(P.x, P.z, 26); if (e < 0) { w.cd = .3; return; } const n = min(9, this.num(w, 'n')), a = atan2(E.x[e] - P.x, E.z[e] - P.z); let out = 0; for (const s of Shots.a) if (s.on && s.k === 'trap') out++;
    for (let k = 0; k < n && out + k < 26; k++) { const b = a + (k ? rnd(-PI, PI) : rnd(-.7, .7)), r = rnd(2.4, 6.5), s = Shots.get('trap', w, this.num(w, 'dmg')); s.sx = P.x; s.sy = P.y + 1.2; s.sz = P.z; s.vx = P.x + sin(b) * r; s.vz = P.z + cos(b) * r; s.vy = T.height(s.vx, s.vz); s.T = .42; s.t = -k * .06; s.r = this.num(w, 'r'); s.yaw = rnd(TAU); s.v = 0; } Sfx.play('toss', .3, 1.2);
  },
  /* ---- runs off by itself ---- */
  teeth(w, dt) {
    const n = min(12, this.num(w, 'n')), L = w.pets || (w.pets = []), cd = this.num(w, 'cd'), dmg = this.num(w, 'dmg'), big = sqrt(w.m.area * S.size), go = 12.5 * min(1.5, pow(w.m.rate * S.haste, .3));
    while (L.length < n) L.push({ x: P.x + rnd(-1, 1), y: P.y, z: P.z + rnd(-1, 1), vx: 0, vz: 0, e: -1, u: -1, cd: 0, look: 0, ph: rnd(TAU), yaw: P.yaw, hop: 0 }); L.length = n;
    for (let k = 0; k < n; k++) {
      const p = L[k]; p.look -= dt; p.cd -= dt; if (hypot(p.x - P.x, p.z - P.z) > 30) { p.x = P.x - sin(P.yaw) * 1.5; p.z = P.z - cos(P.yaw) * 1.5; p.y = P.y; p.vx = p.vz = 0; p.e = -1; Fx.puff(p.x, p.y + .5, p.z, 0, 1, 0, 0xffffff, .4, 1.1, .3, .8); }
      if (!standing(p.e, p.u) || hypot(E.x[p.e] - P.x, E.z[p.e] - P.z) > 21) { p.e = -1; if (p.look <= 0) { p.look = .1; const m = Grid.closest(p.x, p.z, 14, 7); for (let i = 0; i < m; i++) { const e = Grid.out[i]; if (hypot(E.x[e] - P.x, E.z[e] - P.z) > 19 || L.some(o => o !== p && o.e === e)) continue; p.e = e; break; } if (p.e < 0) p.e = Grid.nearest(P.x, P.z, 16); if (p.e >= 0) p.u = E.uid[p.e]; } }
      const on = p.e >= 0, a = k / n * TAU + Clock.t * .5, tx = on ? E.x[p.e] : P.x + sin(a) * 2.2, tz = on ? E.z[p.e] : P.z + cos(a) * 2.2, dx = tx - p.x, dz = tz - p.z, d = hypot(dx, dz) || .01, v = on ? (d > .6 ? go : 2) : min(go, d * 4); p.vx = damp(p.vx, dx / d * v, 9, dt); p.vz = damp(p.vz, dz / d * v, 9, dt); p.x += p.vx * dt; p.z += p.vz * dt; p.y = damp(p.y, T.height(p.x, p.z), 18, dt); p.hop = max(0, p.hop - dt * 4);
      if (on && d < E.r[p.e] + .55 * big && abs(E.y[p.e] - p.y) < 3.2 && p.cd <= 0) { p.cd = cd; p.hop = 1; const c = Grid.circle(tx, tz, 1.25 * w.m.area * S.size, p.y, 2.6); Combat.hit(p.e, dmg, w, dx / d * 3, dz / d * 3); for (let q = 0; q < c; q++) { const e = Grid.out[q]; if (e !== p.e) Combat.hit(e, dmg * .7, w, dx / d * 3, dz / d * 3); } if (standing(p.e, p.u) && light(p.e)) E.slow[p.e] = max(E.slow[p.e], .35); Sfx.at('chomp', p.x, p.z, .4, rnd(.9, 1.2)); if (chance(.4)) p.e = -1; }
      const sp = hypot(p.vx, p.vz); if (sp > .8) p.yaw = dampAng(p.yaw, atan2(p.vx, p.vz), 13, dt); p.ph += dt * (on && d < 2 ? 34 : 9 + sp * 1.7); Shots.pools.teeth.put(p.x, p.y + abs(sin(p.ph * .5)) * .1 + sin(p.hop * PI) * .55, p.z, p.yaw, .72 * big, 0xffffff, 0, 0, p.ph); if (Quality.blobs) Fx.blob(p.x, p.z, .45 * big, .32);
    }
  },
  /* ---- pulls in ---- */
  twist(w, dt) {
    if (!this.ready(w, dt)) return; const e = Grid.nearest(P.x, P.z, 18); if (e < 0) { w.cd = .2; return; } const n = min(6, this.num(w, 'n')), a = atan2(E.x[e] - P.x, E.z[e] - P.z);
    for (let k = 0; k < n; k++) { const b = a + (n > 1 ? (k - (n - 1) / 2) * min(1.1, TAU / n) : 0), s = Shots.get('twist', w, this.num(w, 'dmg')); s.x = P.x + sin(b) * 1.8; s.z = P.z + cos(b) * 1.8; s.y = T.height(s.x, s.z); s.yaw = b; s.r = this.num(w, 'r'); s.T = this.num(w, 'x'); s.v = 5.6; s.sx = 0; s.sz = 0; s.rot = rnd(TAU); } Sfx.play('twister', .55, rnd(.94, 1.08));
  },
  /* ---- launches ---- */
  glove(w, dt) {
    if (!this.ready(w, dt)) return; const n = min(9, this.num(w, 'n')), m = Grid.closest(P.x, P.z, this.num(w, 'r'), n); if (!m) { w.cd = .1; return; }
    for (let k = 0; k < n; k++) { const e = Grid.out[k % m], s = Shots.get('glove', w, this.num(w, 'dmg')); s.e = e; s.u = E.uid[e]; s.vx = E.x[e]; s.vy = E.y[e] + min(2, E.h[e] * .5); s.vz = E.z[e]; s.t = -k * .1; s.T = .36; s.r = sqrt(w.m.area * S.size); s.x = P.x; s.y = P.y + 1; s.z = P.z; }
  },
  /** Foes (and what is left of them) that were sent flying hit whatever is in the way. */
  bowled(dt) {
    for (let i = this.flung.length - 1; i >= 0; i--) {
      const f = this.flung[i]; f.t -= dt; f.x += f.vx * dt; f.z += f.vz * dt; f.y = max(T.height(f.x, f.z), damp(f.y, T.height(f.x, f.z) + .3, 4, dt)); if (f.t <= 0) { this.flung.splice(i, 1); continue; } Fx.beam(f.x - f.vx * dt * 1.6, f.y + .8, f.z - f.vz * dt * 1.6, f.x, f.y + .8, f.z, 0xffffff, .3, .14, .5, 1);
      const c = Grid.circle(f.x, f.z, .75 * f.r, f.y, 2.6); for (let q = 0; q < c; q++) { const e = Grid.out[q], u = E.uid[e]; if (f.seen.includes(u)) continue; f.seen.push(u); const l = hypot(f.vx, f.vz) || 1; Combat.hit(e, f.dmg, f.w, f.vx / l * 13 + rnd(-6, 6), f.vz / l * 13 + rnd(-6, 6)); Fx.pow(E.x[e], E.y[e] + .7, E.z[e], .8, 0xffe14d); Sfx.at('bowl', f.x, f.z, .4, 1 + min(.6, f.seen.length * .07)); }
    }
  }
});

/** Everything these weapons put in the air, one frame at a time. */
const Flight = {
  /** Keep after a foe, or find another. s.sx counts down to the next look round. */
  seek(s, dt, R, turn, skip) {
    if (!standing(s.e, s.u)) { s.e = -1; s.sx -= dt; if (s.sx <= 0) { s.sx = .09; const e = Grid.nearest(s.x, s.z, R, skip); if (e >= 0) { s.e = e; s.u = E.uid[e]; } } }
    if (s.e < 0) return false; const a = atan2(E.x[s.e] - s.x, E.z[s.e] - s.z); s.yaw += clamp(wrapAng(a - s.yaw), -turn * dt, turn * dt); return true;
  },
  coins(s, dt, now, pl) {
    s.t += dt; if (s.t > s.T) { s.on = false; return; } const ox = s.x, oz = s.z; s.x += s.vx * dt; s.z += s.vz * dt; s.y = max(damp(s.y, T.height(s.x, s.z) + .9, 9, dt), T.height(s.x, s.z) + .25); s.rot += 26 * dt; pl.coins.put(s.x, s.y, s.z, s.rot, .72 * s.r * min(1, (s.T - s.t) * 9), 0xffffff, .12); if (Quality.fx > .6) Fx.beam(ox, s.y, oz, s.x, s.y, s.z, 0xffd34d, .1 * s.r, .1, .6, 1);
    const c = Grid.circle((ox + s.x) / 2, (oz + s.z) / 2, .36 * s.r + 14 * dt, s.y, 2.2); for (let q = 0; q < c; q++) { const e = Grid.out[q], u = E.uid[e]; if (s.seen.includes(u)) continue; s.seen.push(u); Combat.hit(e, s.dmg, s.w, s.vx * .22, s.vz * .22); if (--s.left <= 0) { s.on = false; Fx.shard(s.x, s.y, s.z, rnd(-3, 3), 6, rnd(-3, 3), 0xffcf33, .8, .5); break; } }
  },
  star(s, dt, now, pl) {
    s.t += dt; if (s.t > s.T) { s.on = false; Fx.puff(s.x, s.y, s.z, 0, 0, 0, 0xc9c0ff, .2, .5, .2, .7, 2, .5); return; } const on = Flight.seek(s, dt, 14, 7 + s.t * 9, s.seen); s.v = min(27, s.v + 22 * dt); const ox = s.x, oy = s.y, oz = s.z; s.x += sin(s.yaw) * s.v * dt; s.z += cos(s.yaw) * s.v * dt; const g = T.height(s.x, s.z); s.y = max(g + .35, damp(s.y, on ? E.y[s.e] + min(2.4, E.h[s.e] * .55) : g + 1, 9, dt));
    s.rot += 24 * dt; pl.star.put(s.x, s.y, s.z, s.rot, .92 * s.r); Fx.beam(ox, oy, oz, s.x, s.y, s.z, 0xb9a8ff, .13 * s.r, .16, .75, 1);
    const c = Grid.circle(s.x, s.z, .38 * s.r + 6 * dt, s.y, 2.2); for (let q = 0; q < c; q++) { const e = Grid.out[q], u = E.uid[e]; if (s.seen.includes(u)) continue; s.seen.push(u); Combat.hit(e, s.dmg, s.w, sin(s.yaw) * 5, cos(s.yaw) * 5); s.e = -1; s.sx = 0; if (--s.left <= 0) { s.on = false; Fx.shard(s.x, s.y, s.z, rnd(-3, 3), 6, rnd(-3, 3), 0xe9eefb, .8, .5); break; } }
  },
  bubble(s, dt, now) {
    s.t += dt; if (s.t < 0) return; const big = .72 * sqrt(s.r / 2.1);
    const pop = () => { s.on = false; if (s.ret) Arms.held.delete(s.u); Combat.doBlast({ x: s.x, y: max(T.height(s.x, s.z), s.y - 1), z: s.z, r: s.r, dmg: s.dmg * (.76 + .2 * s.sy), hex: 0x9fe9ff, src: s.w, sfx: 'pop' }); for (let k = 0; k < 5 * Quality.fx; k++) Fx.puff(s.x, s.y, s.z, rnd(-5, 5), rnd(-1, 4), rnd(-5, 5), 0xe9fbff, .12, .24, .5, .9, 1, .3); };
    if (!s.ret) {
      const on = Flight.seek(s, dt, 13, 3.6); s.x += sin(s.yaw) * s.v * dt; s.z += cos(s.yaw) * s.v * dt; s.y = damp(s.y, T.height(s.x, s.z) + 1.15 + sin(now * 3.4 + s.rot) * .3, 5, dt); const wob = 1 + sin(now * 11 + s.rot) * .05; Fx.bubble(s.x, s.y, s.z, big * min(1, s.t * 5) * wob, 0xaee9ff);
      const c = Grid.circle(s.x, s.z, big * .8, s.y, 2.4); if (c) { let e = -1; for (let q = 0; q < c; q++) if (light(Grid.out[q]) && !Arms.held.has(E.uid[Grid.out[q]])) { e = Grid.out[q]; break; } if (e < 0) { pop(); return; } s.ret = true; s.e = e; s.u = E.uid[e]; s.t = 0; Arms.held.add(s.u); Sfx.at('blow', s.x, s.z, .3, 1.3); } else if (s.t > s.T) pop(); return;
    }
    const on = standing(s.e, s.u); let R = big;
    if (on) { const e = s.e; E.stun[e] = max(E.stun[e], .12); E.kx[e] = E.kz[e] = 0; E.vy[e] = 0; E.air[e] = 1; E.y[e] = damp(E.y[e], T.height(E.x[e], E.z[e]) + 1.2 + sin(now * 3 + s.rot) * .15, 6, dt); E.sq[e] = sin(now * 8 + s.rot) * .08; s.x = E.x[e]; s.z = E.z[e]; s.y = E.y[e] + E.h[e] * .5; R = max(big, E.h[e] * .72, E.r[e] * 1.5); }
    if (!on || s.t >= s.sy) { pop(); return; } const late = s.sy - s.t < .3 ? 1 + sin(now * 60) * .05 : 1; Fx.bubble(s.x, s.y, s.z, R * late * (1 + sin(now * 9 + s.rot) * .03), 0xbdf0ff);
  },
  flat(s, dt, now, pl) {
    s.t += dt; if (s.t < 0) return; const k = s.t / s.T;
    if (k < 1) { Fx.mark(1, s.vx, s.vz, s.r, 0x7fe0ff, .6, k); pl.flat.put(s.vx, s.vy + 16 * (1 - k * k), s.vz, s.yaw, .52 * s.r, 0xffffff, 0, 0, 0, (1 - k) * .5); return; }
    if (!s.ret) { s.ret = true; Combat.doBlast({ x: s.vx, y: s.vy, z: s.vz, r: s.r, dmg: s.dmg, hex: 0xdff2ff, src: s.w, sfx: 'clang' }); const c = Grid.circle(s.vx, s.vz, s.r, s.vy, 3); for (let q = 0; q < c; q++) E.sq[Grid.out[q]] = -.78; for (let q = 0; q < 6 * Quality.fx; q++) Fx.dust(s.vx + rnd(-1, 1) * s.r * .6, s.vy, s.vz + rnd(-1, 1) * s.r * .6, 0, 0, 1); if (hypot(s.vx - P.x, s.vz - P.z) < 10) Cam.addShake(.09); }
    const q = (s.t - s.T) / .5; if (q >= 1) { s.on = false; return; } pl.flat.put(s.vx, s.vy + abs(sin(q * PI * 1.5)) * .3 * (1 - q), s.vz, s.yaw, .52 * s.r * min(1, (1 - q) * 3), 0xffffff, 0, 0, 0, sin(q * 9) * .06 * (1 - q));
  },
  trap(s, dt, now, pl) {
    s.t += dt; if (s.t < 0) return; const k = s.t / s.T, z = .78 * sqrt(s.r / 2.1);
    if (k < 1) { pl.trap.put(lerp(s.sx, s.vx, k), lerp(s.sy, s.vy, k) + sin(k * PI) * 2.2, lerp(s.sz, s.vz, k), s.yaw + k * 6, z, 0xffffff, 0, 0, 0, k * TAU); return; }
    if (s.t > 11) { s.on = false; Fx.puff(s.vx, s.vy + .2, s.vz, 0, 1, 0, 0xffffff, .3, .8, .3, .7); return; } pl.trap.put(s.vx, s.vy, s.vz, s.yaw, z * min(1, (11 - s.t) * 3), 0xffffff, sin(now * 5 + s.yaw) * .04 + .04); Fx.mark(5, s.vx, s.vz, 1.1, 0xffd23f, .35);
    s.v -= dt; if (s.v > 0) return; s.v = .06; if (Grid.circle(s.vx, s.vz, .7, s.vy, 2.2)) { s.on = false; Combat.doBlast({ x: s.vx, y: s.vy, z: s.vz, r: s.r, dmg: s.dmg, hex: 0xffd23f, src: s.w, sfx: 'snap' }); Fx.burst(s.vx, s.vy + .3, s.vz, [0xf0c284, 0xffd23f, 0xe6ecf8], 7, 6, .9, 9); }
  },
  twist(s, dt, now, pl) {
    s.t += dt; if (s.t > s.T) { s.on = false; Fx.fluff(s.x, s.y + 1, s.z, 0xffffff, 6, s.r * .7); return; } const far = Flight.seek(s, dt, 15, 1.7); s.yaw += sin(now * 1.9 + s.rot) * .9 * dt; s.x += sin(s.yaw) * s.v * dt; s.z += cos(s.yaw) * s.v * dt; if (hypot(s.x, s.z) > EDGE) { s.on = false; return; } s.y = damp(s.y, T.height(s.x, s.z), 14, dt);
    const g = min(1, s.t * 4) * min(1, (s.T - s.t) * 3), w = s.r * .82 * g; pl.twist.putS(s.x, s.y, s.z, now * 11 + s.rot, w, g * (.7 + s.r * .22), w, sin(now * 3 + s.rot) * .1); Fx.mark(5, s.x, s.z, s.r * 1.5 * g, 0xa9e6f2, .5); if (chance(.6 * Quality.fx)) { const a = rnd(TAU); Fx.puff(s.x + sin(a) * s.r, s.y + .3, s.z + cos(a) * s.r, cos(a) * 9, rnd(2, 5), -sin(a) * 9, pick([0xffffff, 0xd6f7ff, 0xf3e3c4]), .16, .5, .4, .6); }
    const R = s.r * 1.9, c = Grid.circle(s.x, s.z, R, s.y, 5); s.sz -= dt; const tick = s.sz <= 0; if (tick) s.sz = .22;
    for (let q = 0; q < c; q++) { const e = Grid.out[q], dx = s.x - E.x[e], dz = s.z - E.z[e], l = hypot(dx, dz) || .1; if (light(e)) { const k = (1.15 - l / (R + 1)) * 95 * dt; E.kx[e] = clamp(E.kx[e] + (dx / l * .85 + dz / l * .75) * k, -15, 15); E.kz[e] = clamp(E.kz[e] + (dz / l * .85 - dx / l * .75) * k, -15, 15); if (l < s.r && !E.air[e]) { E.air[e] = 1; E.vy[e] = 4; } E.yaw[e] += 9 * dt; } if (tick && l < s.r + E.r[e]) Combat.hit(e, s.dmg, s.w); }
  },
  glove(s, dt, now, pl) {
    s.t += dt; if (s.t < 0) return; const out = .12, hx = P.x + sin(P.yaw + .9) * .4, hz = P.z + cos(P.yaw + .9) * .4, hy = P.y + 1.05; if (!s.ret && standing(s.e, s.u)) { s.vx = E.x[s.e]; s.vy = E.y[s.e] + min(2, E.h[s.e] * .5); s.vz = E.z[s.e]; }
    if (s.t >= s.T) { s.on = false; return; } const k = s.t < out ? easeOutCubic(s.t / out) : 1 - pow((s.t - out) / (s.T - out), 1.4), dx = s.vx - hx, dz = s.vz - hz, l = hypot(dx, dz) || 1, x = lerp(hx, s.vx, k), y = lerp(hy, s.vy, k), z = lerp(hz, s.vz, k), a = atan2(dx, dz);
    let px = hx, py = hy, pz = hz; for (let q = 1; q <= 8; q++) { const t = q / 8, o = q < 8 ? (q & 1 ? .17 : -.17) : 0, X = lerp(hx, x, t) + dz / l * o, Y = lerp(hy, y, t) + (q & 2 ? .07 : -.07), Z = lerp(hz, z, t) - dx / l * o; Fx.ray(px, py, pz, X, Y, Z, 0xcfd9ee, .05, .95); px = X; py = Y; pz = Z; }
    pl.glove.put(x, y, z, a, .95 * s.r, 0xffffff, 0, 0, 0, atan2(hy - s.vy, l) * k); if (s.t < out || s.ret) return;
    s.ret = true; Sfx.at('punch', s.vx, s.vz, .7, rnd(.92, 1.1)); Fx.pow(s.vx, s.vy, s.vz, 1.5 * s.r, 0xffe14d, .17); if (l < 8) Cam.addShake(.06); const ux = dx / l, uz = dz / l, g = max(T.height(s.vx, s.vz), s.vy - 1), c = Grid.circle(s.vx, s.vz, .95 * s.r, g, 3); let n = 0; const got = Array.from({ length: c }, (_, q) => Grid.out[q]), ids = got.map(e => E.uid[e]);
    for (const e of got) { Combat.hit(e, s.dmg, s.w, ux * 25, uz * 25); if (light(e)) { E.air[e] = 1; E.vy[e] = 6; if (n++ < 3) Arms.flung.push({ x: E.x[e], y: E.y[e], z: E.z[e], vx: ux * 25, vz: uz * 25, t: .55, dmg: s.dmg * .6, w: s.w, r: s.r, seen: [...ids] }); } }
  }
};
