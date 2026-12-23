/* ---------------------------------------------------------------
   PLAYER: run, jump, slide. Speed gained is speed kept.
   --------------------------------------------------------------- */
const PH = { RUN: 8.6, G: 27, JUMP: 11.8, STEP: .55, R: .42, H: 1.9 };
const P = {
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, ground: true, slide: false, lock: false, coyote: 0, air: 0, airJ: 0, slideCd: 0, slideT: 0, top: 0,
  n: { x: 0, y: 1, z: 0 }, vyG: 0, rib: false, wet: false, inv: 0, size: 1, dist: 0, jumpCut: false, springT: 0,

  spawn(x, z, yaw = 0) {
    this.x = x; this.z = z; this.y = this.vyis = T.ground(x, z, 999, 999); this.vx = this.vy = this.vz = 0; this.yaw = yaw; this.ground = true; this.slide = this.lock = false;
    this.coyote = this.air = this.airJ = this.slideCd = this.slideT = this.inv = this.dist = 0; this.top = 0; this.vyG = 0; Hero.dead = 0; Hero.tumble = 0;
  },
  speed() { return hypot(this.vx, this.vz); },

  update(dt) {
    const n = clamp(ceil(dt / .0125), 1, 5), h = dt / n;
    for (let i = 0; i < n; i++) this.step(h);
    this.top = max(this.top, this.speed()); this.inv = max(0, this.inv - dt);
  },

  step(dt) {
    const I = Input.out, sy = sin(Cam.yaw), cy = cos(Cam.yaw), wx = sy * I.y - cy * I.x, wz = cy * I.y + sy * I.x, wl = min(1, hypot(wx, wz));
    const run = PH.RUN * S.move * (this.wet && !this.slide && !S.wade ? .8 : 1), n = this.n; let spd = this.speed();
    this.slideCd = max(0, this.slideCd - dt); this.springT = max(0, this.springT - dt);
    if (!I.slide) this.lock = false;
    T.normal(this.x, this.z, n); if (T.onSolidAt >= 0) this.solidNormal(n);
    const slope = sqrt(max(0, 1 - n.y * n.y)), slip = this.ground && n.y < .64;

    /* --- start and stop sliding --- */
    if (I.slide && !this.lock && !this.slide && this.ground && (spd > 4 || slope > .14)) {
      this.slide = true; this.slideT = 0;
      if (this.slideCd <= 0 && spd > .5) { const b = min(4.2, max(0, run * 1.75 - spd)); this.vx += this.vx / spd * b; this.vz += this.vz / spd * b; this.slideCd = 1.1; spd += b; Hero.squash(-3); Fx.slideStart(); }
    }
    if (this.slide) {
      this.slideT += dt;
      if (!I.slide && !slip) this.slide = false;
      else if (this.ground && spd < 3 && slope < .13) { this.slide = false; this.lock = true; }
    }

    if (this.ground) {
      if (this.slide || slip) {
        const k = this.rib ? 1.4 : 1; this.vx += n.x * n.y * PH.G * k * dt; this.vz += n.z * n.y * PH.G * k * dt; spd = this.speed();
        if (spd > .01) {
          const fr = (this.rib ? .1 : this.wet ? .5 : 1.2) + (this.rib ? .0055 : .0105) * spd * spd, ns = min(max(0, spd - fr * dt), 40 * S.slide), q = ns / spd; this.vx *= q; this.vz *= q; spd = ns;
          if (wl > .1) {                                   // steer by swinging the velocity round, never by braking
            const a = atan2(this.vx, this.vz), b = atan2(wx, wz), rate = lerp(3.6, 1.9, clamp01(spd / 30)) * wl, d = clamp(wrapAng(b - a), -rate * dt, rate * dt);
            this.vx = sin(a + d) * spd; this.vz = cos(a + d) * spd;
            if (spd < run) { this.vx += wx * 7 * dt; this.vz += wz * 7 * dt; }
          }
        }
      } else {
        const up = -(n.x * wx + n.z * wz), v = run * clamp(1 - up * .5, .62, 1.22), tx = wx * v, tz = wz * v, dx = tx - this.vx, dz = tz - this.vz, l = hypot(dx, dz);
        const over = spd > run * 1.12, al = spd > .1 && wl > .1 ? (this.vx * wx + this.vz * wz) / (spd * wl) : 0;
        const acc = over ? lerp(62, 11, clamp01(al)) : 78; if (l > acc * dt) { this.vx += dx / l * acc * dt; this.vz += dz / l * acc * dt; } else { this.vx = tx; this.vz = tz; }
      }
      this.coyote = .12; this.air = 0; this.airJ = 0;
    } else {
      // In the air you can steer, but you never lose the speed you took off with.
      if (wl > .05) { const lim = max(spd, run), a = 30; let ax = this.vx + wx * a * dt, az = this.vz + wz * a * dt; const l = hypot(ax, az); if (l > lim) { ax *= lim / l; az *= lim / l; } this.vx = ax; this.vz = az; }
      const g = this.vy > 0 && !I.jumpHeld && this.jumpCut ? PH.G * 1.9 : this.vy < 0 ? PH.G * 1.12 : PH.G; this.vy = max(-46, this.vy - g * dt); this.coyote -= dt; this.air += dt;
    }

    /* --- jump --- */
    if (Input.jumpBuf > 0) {
      const first = this.ground || this.coyote > 0;
      if (first || this.airJ < S.jumps) {
        Input.jumpBuf = 0; if (!first) { this.airJ++; Hero.tumble = 1; }
        this.vy = PH.JUMP * sqrt(S.jump) * (first ? 1 : .96) + max(0, first ? this.vyG : 0) * .85; this.ground = false; this.coyote = 0; this.jumpCut = true;
        if (first && this.speed() > 17) Hero.tumble = 1;
        Hero.squash(5.5); Hero.jawT = .5; Fx.jump(!first); Sfx.jump(this.airJ);
      }
    }

    /* --- move, with hills and walls in the way --- */
    let nx = this.x + this.vx * dt, nz = this.z + this.vz * dt; const mv = hypot(this.vx, this.vz) * dt;
    const h1 = T.height(nx, nz), rise = h1 - this.y;
    if (rise > max(.34, mv * 1.45) && T.onSolidAt < 0 || (T.onSolidAt >= 0 && rise > .5)) {
      const m = T.normal(nx, nz, _n1, .9), l = hypot(m.x, m.z) || 1, ux = m.x / l, uz = m.z / l, vn = this.vx * ux + this.vz * uz;
      if (vn < 0) { this.vx -= vn * ux * 1.02; this.vz -= vn * uz * 1.02; if (this.ground && vn < -9) { this.vy = min(15, -vn * .55); this.ground = false; } }
      nx = this.x + this.vx * dt; nz = this.z + this.vz * dt;
      if (T.height(nx, nz) - this.y > .34) { nx = this.x + ux * .02; nz = this.z + uz * .02; }
    }
    _p2.x = nx; _p2.y = this.y; _p2.z = nz;
    if (T.pushOut(_p2, PH.R, PH.H, this.ground ? PH.STEP : .3)) {
      const H = T.hitN, vn = this.vx * H.x + this.vz * H.z;
      if (vn < 0) { this.vx -= vn * H.x; this.vz -= vn * H.z; }
      if (H.top - this.y < 1.35 && vn < -.5 && this.vy > -9) { this.vy = max(this.vy, sqrt(2 * PH.G * max(.1, H.top - this.y + .3))); this.ground = false; this.jumpCut = false; }   // hop up onto low ledges
    }
    this.x = _p2.x; this.z = _p2.z; { const v = this.speed(), m = 42 * S.slide; if (v > m) { this.vx *= m / v; this.vz *= m / v; } }
    const r = hypot(this.x, this.z); if (r > EDGE) { const q = EDGE / r; this.x *= q; this.z *= q; const ux = this.x / EDGE, uz = this.z / EDGE, vn = this.vx * ux + this.vz * uz; if (vn > 0) { this.vx -= vn * ux * 1.4; this.vz -= vn * uz * 1.4; } }
    this.dist += mv;

    /* --- up and down --- */
    let g = T.ground(this.x, this.z, this.y, this.ground ? PH.STEP : .12 + max(0, -this.vy * dt)); T.onSolidAt = T.onSolid;
    const skim = this.slide && this.speed() > 9 && g < T.water - .08; if (skim) g = T.water - .08;
    this.wet = g < T.water - .02;
    if (this.ground) {
      const bal = this.y + this.vyG * dt - PH.G * dt * dt * .5, snap = this.slide ? .035 + (1 - clamp01(this.speed() / 14)) * .3 : this.speed() > run * 1.5 ? .1 : .4;
      if (g < bal - snap) { this.ground = false; this.vy = clamp(this.vyG, -20, 24); this.jumpCut = false; this.y += this.vy * dt; }
      else { const v = (g - this.y) / dt; this.vyG = T.onSolidAt >= 0 && abs(v) > 30 ? 0 : lerp(this.vyG, clamp(v, -30, 26), .5); this.y = g; this.vy = 0; }
    } else {
      const c = this.vy > 0 ? T.ceiling(this.x, this.z, this.y + 1) : 1e9; this.y += this.vy * dt;
      if (this.y + PH.H > c) { this.y = c - PH.H; this.vy = min(0, this.vy); }
      if (this.y <= g && this.vy <= (g - this.y) / dt) this.land(g, I.slide);
    }
    this.rib = this.ground && T.onSolidAt < 0 && T.ribbonAt(this.x, this.z);
    const vs = this.speed(), face = vs > 1.2 ? atan2(this.vx, this.vz) : null;
    if (face !== null) this.yaw = dampAng(this.yaw, face, this.slide ? 16 : 13, dt);
    this.vyis = this.vyis === undefined || !this.ground ? this.y : damp(this.vyis, this.y, 34, dt); if (abs(this.vyis - this.y) > .5) this.vyis = this.y;
  },
  land(g, wantSlide) {
    const fall = -this.vy, n = this.n; this.y = g; this.ground = true; this.vyG = 0;
    if (T.onSolidAt < 0) T.normal(this.x, this.z, n); else this.solidNormal(n);
    if (wantSlide || n.y < .64) {                          // landing on a downslope turns the fall into speed
      const d = this.vx * n.x + this.vy * n.y + this.vz * n.z; this.vx -= d * n.x; this.vz -= d * n.z;
      if (wantSlide && !this.lock && this.speed() > 3) { this.slide = true; this.slideT = 0; }
      this.vyG = clamp(-(n.x * this.vx + n.z * this.vz) / n.y, -20, 20);
    }
    this.vy = 0; Hero.squash(-clamp(fall * .32, 1.2, 7)); Fx.land(fall); if (fall > 7) Sfx.land(fall); Items.landed(fall);
  },
  solidNormal(n) {
    const i = T.onSolidAt, S0 = T.sol, dy = S0.y2[i] - S0.y1[i];
    if (!S0.type[i] || abs(dy) < .01) { n.x = n.z = 0; n.y = 1; return; }
    const g = dy / (2 * S0.hz[i]), l = 1 / sqrt(1 + g * g); n.x = -g * S0.s[i] * l; n.z = -g * S0.c[i] * l; n.y = l;
  }
};
const _n1 = { x: 0, y: 1, z: 0 }, _p2 = { x: 0, y: 0, z: 0 };
T.onSolidAt = -1;

/** Everything that upgrades can change. Recomputed whenever the build changes. */
const S = { move: 1, slide: 1, jumps: 0, jump: 1 };
