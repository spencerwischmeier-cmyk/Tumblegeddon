/* ---------------------------------------------------------------
   DIRECTOR: who shows up, when, and how angry they are
   --------------------------------------------------------------- */
const FINAL = 600;
const Director = {
  mul: { hp: 1, dmg: 1, spd: 1 }, acc: 0, elite: 0, ev: 0, fin: 0,
  /** [seconds, type, weight at start, weight later] */
  mix: [[0, 'bunny', 10, 2.5], [35, 'moth', 5, 4], [80, 'peg', 4, 4], [130, 'spool', 3, 4], [185, 'stain', 3, 3], [230, 'shirt', 1.3, 1.7], [285, 'soap', 2, 3], [335, 'towel', .8, 2], [415, 'zip', 2, 5]],
  crowd: [[0, 6], [30, 11], [60, 18], [120, 34], [180, 52], [240, 76], [300, 104], [360, 134], [420, 170], [480, 210], [540, 248], [600, 285]],
  /** Most foes that may arrive per second, so a strong build thins the crowd before it refills. */
  rate: [[0, .9], [60, 1.9], [120, 3.2], [180, 5], [300, 10], [420, 17], [540, 24], [600, 32]], budget: 0,
  events: [
    [60, 'Bunny stampede!', d => d.ring('bunny', 14, 24)], [115, 'Moth rush!', d => d.side('moth', 20)], [180, null, () => Boss.start('press')], [245, 'Spool stampede!', d => d.side('spool', 14)],
    [300, 'Peg parade!', d => d.ring('peg', 24, 22)], [360, null, () => Boss.start('mother')], [420, 'Bubble trouble!', d => d.ring('soap', 16, 26)], [480, 'The towels have unionized!', d => { d.ring('towel', 7, 26); d.side('moth', 26); }], [540, 'Zipper storm!', d => d.ring('zip', 20, 28)], [570, '30 seconds to the final spin!', () => {}]
  ],
  at(c, t) { let i = 0; while (i < c.length - 2 && c[i + 1][0] < t) i++; return lerp(c[i][1], c[i + 1][1], clamp01((t - c[i][0]) / (c[i + 1][0] - c[i][0]))); },
  reset() { this.acc = 0; this.budget = 3; this.elite = 75; this.ev = 0; this.fin = 0; this.scale(); },
  scale() {
    const t = Run.t, m = min(t, FINAL) / 60, o = max(0, t - FINAL), L = 1 + ((T.level.hard || 1) - 1) * (.25 + .75 * min(1, m / 6)), c = S.curse || 1;
    const late = max(0, o - 240);      // past fourteen minutes the drum really speeds up
    this.mul.hp = (1 + .24 * m + .1 * m * m + (m > 6 ? (m - 6) * (m - 6) * .45 : 0)) * L * c * pow(1 + o / 24, 2.35) * pow(1.012, late);
    this.mul.dmg = (1 + .1 * m) * (1 + (L - 1) * .55) * (.5 + c * .5) * (1 + o / 34) * pow(1.007, late); this.mul.spd = (1 + .022 * m) * (1 + min(.65, o / 210));
  },
  want() { return Run.t >= FINAL ? Quality.foes : min(Quality.foes, this.at(this.crowd, Run.t) * S.swarm); },
  type() { const t = Run.t; let s = 0; const w = this.mix.map(m => { if (t < m[0]) return 0; const v = lerp(m[2], m[3], clamp01((t - m[0]) / 200)); s += v; return v; }); let q = rnd(s); for (let i = 0; i < w.length; i++) { q -= w[i]; if (q <= 0) return FI[this.mix[i][1]]; } return 0; },
  /** A spot on the ring round the player, biased towards where they are heading. */
  spot(r0 = 25, r1 = 37, ang) {
    const v = P.speed(), h = atan2(P.vx, P.vz);
    for (let k = 0; k < 9; k++) { const a = ang !== undefined ? ang + rnd(-.1, .1) * k : v > 5 && chance(.62) ? h + rnd(-1.5, 1.5) : rnd(TAU), r = rnd(r0, r1) + (v > 12 ? v * .5 : 0), x = P.x + sin(a) * r, z = P.z + cos(a) * r; if (hypot(x, z) < EDGE - 4) { _sp.x = x; _sp.z = z; return _sp; } }
    const a = atan2(-P.x, -P.z) + rnd(-1, 1); _sp.x = P.x + sin(a) * r0; _sp.z = P.z + cos(a) * r0; return _sp;
  },
  put(type, x, z, o = {}) { if (E.alive >= Quality.foes + 24) return -1; if (Run.final) o.bleach = 1; return E.spawn(type, x, z, o); },
  ring(id, n, r) { for (let k = 0; k < n; k++) { const a = k / n * TAU, x = P.x + sin(a) * r, z = P.z + cos(a) * r; if (hypot(x, z) < EDGE - 2) this.put(FI[id], x, z); } },
  side(id, n) { const a = rnd(TAU); for (let k = 0; k < n; k++) { const s = this.spot(24, 38, a + rnd(-.45, .45)); this.put(FI[id], s.x, s.z); } },
  relocate(i) { const s = this.spot(); E.x[i] = s.x; E.z[i] = s.z; E.y[i] = T.height(s.x, s.z); E.vy[i] = 0; E.air[i] = 0; E.st[i] = 3; E.tm[i] = .45; },
  update(dt) {
    this.scale(); const t = Run.t;
    while (this.ev < this.events.length && t >= this.events[this.ev][0]) { const e = this.events[this.ev++]; if (e[1]) { UI.banner(e[1]); Sfx.play('alarm', .6); } e[2](this); }
    this.budget = min(this.budget + this.at(this.rate, t) * S.swarm * dt, 16); this.acc += dt;
    if (this.acc >= .22) { this.acc = 0; let n = min(floor(this.budget), ceil(this.want() - E.alive)); while (n-- > 0) { this.budget--; const s = this.spot(); this.put(this.type(), s.x, s.z); } }
    this.elite -= dt; if (this.elite <= 0) { this.elite = max(14, 48 - t / 20) * rnd(.85, 1.15); const s = this.spot(); this.put(this.type(), s.x, s.z, { elite: 1 }); }
    if (t >= FINAL) {
      if (!Run.final) { Run.final = true; UI.banner('FINAL SPIN', 'It only gets worse from here', 4); Sfx.play('final', 1); Music.mood('final', 2.1); Cam.addShake(.8); }
      Look.doom = damp(Look.doom, 1, .8, dt); this.fin -= dt; if (this.fin <= 0) { this.fin = max(6, 22 - (t - FINAL) / 14); if (t > FINAL + 12) for (let k = 0; k < 1 + floor((t - FINAL) / 40); k++) { const s = this.spot(); this.put(this.type(), s.x, s.z, { elite: 1 }); } }
    }
  }
};
const _sp = { x: 0, z: 0 };
Look.doom = 0;
