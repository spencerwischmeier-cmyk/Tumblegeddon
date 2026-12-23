/* ---------------------------------------------------------------
   ENEMIES: slots in flat arrays, a spatial grid, simple behaviours
   --------------------------------------------------------------- */
const EM = 440;
/** hp, dmg, spd, r (radius), h (height), xp, mass, ai, plus when it starts showing up. */
const FOES = [
  { id: 'bunny', name: 'Dust Bunny', hp: 10, dmg: 6, spd: 4.3, r: .5, h: 1.1, xp: 1, mass: 1, ai: 'hop', c: [0xd3c8e6, 0xf4eefb], size: 1 },
  { id: 'moth', name: 'Nibbler Moth', hp: 7, dmg: 5, spd: 6.2, r: .45, h: .8, xp: 1, mass: .6, ai: 'fly', c: [0xf1d3a2, 0xff7a9c], size: 1, hover: 1.1 },
  { id: 'peg', name: 'Snap Peg', hp: 19, dmg: 7, spd: 4.6, r: .5, h: 1.5, xp: 2, mass: 1.2, ai: 'lunge', c: [0xe9b06a, 0xf3c488], size: 1 },
  { id: 'spool', name: 'Runaway Spool', hp: 24, dmg: 9, spd: 10.5, r: .62, h: 1.1, xp: 2, mass: 1.6, ai: 'roll', c: [0x17c3b2, 0xd99c5b], size: 1 },
  { id: 'stain', name: 'Gravy Stain', hp: 34, dmg: 8, spd: 3.6, r: .75, h: .9, xp: 2, mass: 1.8, ai: 'walk', c: [0x9a5a22, 0xc47a30], size: 1.1, split: 1 },
  { id: 'shirt', name: 'Boo-tton-Up', hp: 26, dmg: 7, spd: 4.6, r: .55, h: 2, xp: 3, mass: 1, ai: 'shoot', c: [0xf3f7ff, 0xa9c8ff], size: 1, hover: .45 },
  { id: 'soap', name: 'Soap Bomb', hp: 22, dmg: 17, spd: 6.6, r: .5, h: 1, xp: 3, mass: 1, ai: 'bomb', c: [0xff86b3, 0xe9fbff], size: 1 },
  { id: 'towel', name: 'Towelossus', hp: 170, dmg: 14, spd: 3.1, r: 1.1, h: 2.4, xp: 9, mass: 5, ai: 'walk', c: [0x2aa7c9, 0xf6f2e4], size: 1 },
  { id: 'zip', name: 'Zipperwurm', hp: 55, dmg: 11, spd: 8.2, r: .65, h: .7, xp: 5, mass: 1.6, ai: 'weave', c: [0x4b50ad, 0xffd45e], size: 1 },
  { id: 'drip', name: 'Gravy Dribble', geo: 'stain', hp: 9, dmg: 5, spd: 5.6, r: .4, h: .5, xp: 1, mass: .7, ai: 'walk', c: [0x9a5a22, 0xe39a4c], size: .55 }
];
const FI = Object.fromEntries(FOES.map((f, i) => [f.id, i]));
const f32 = n => new Float32Array(n);
const E = {
  n: 0, alive: 0, hi: 0, uidN: 1,
  st: new Uint8Array(EM), ty: new Uint8Array(EM), uid: new Int32Array(EM), el: new Uint8Array(EM), bl: new Uint8Array(EM),
  x: f32(EM), y: f32(EM), z: f32(EM), vx: f32(EM), vy: f32(EM), vz: f32(EM), kx: f32(EM), kz: f32(EM), yaw: f32(EM), sz: f32(EM), r: f32(EM), h: f32(EM),
  hp: f32(EM), mhp: f32(EM), dmg: f32(EM), spd: f32(EM), fl: f32(EM), ph: f32(EM), tm: f32(EM), md: new Uint8Array(EM), atk: f32(EM), slow: f32(EM), stun: f32(EM), burn: f32(EM), burnD: f32(EM), sq: f32(EM), px: f32(EM), pz: f32(EM), rot: f32(EM), air: new Uint8Array(EM), slam: f32(EM),

  init() {
    this.pools = FOES.map(f => f.geo || f.boss ? null : new Pool(EnemyGeo[f.id](f.h / 2, f.id === 'moth' ? .95 : f.id === 'shirt' ? .35 : f.id === 'towel' ? .55 : .8), f.id === 'bunny' ? EM : 260, objMat(), { order: 2, lod: f.id === 'towel' ? .3 : f.id === 'zip' ? .12 : .17, farAt: f.id === 'towel' ? 28 : 20 }));
    this.pools[FI.drip] = this.pools[FI.stain]; this.poolSet = [...new Set(this.pools.filter(Boolean))];
  },
  clear() { this.st.fill(0); this.alive = 0; this.hi = 0; Bullets.clear(); },

  /** Put a foe in a free slot. Returns the slot, or -1 when full. */
  spawn(type, x, z, o = {}) {
    let i = 0; while (i < EM && this.st[i]) i++; if (i >= EM) return -1;
    const f = FOES[type], M = Director.mul, el = o.elite ? 1 : 0, s = f.size * (el ? 1.75 : rnd(.92, 1.1)) * (o.size || 1);
    this.hi = max(this.hi, i + 1); this.st[i] = 3; this.tm[i] = o.instant ? .01 : .45; this.ty[i] = type; this.uid[i] = this.uidN++; this.el[i] = el; this.bl[i] = o.bleach ? 1 : 0;
    this.x[i] = x; this.z[i] = z; this.y[i] = o.y ?? T.height(x, z); this.vx[i] = this.vy[i] = this.vz[i] = this.kx[i] = this.kz[i] = 0; this.yaw[i] = atan2(P.x - x, P.z - z);
    this.sz[i] = s; this.r[i] = f.r * s / f.size * (f.size < 1 ? .8 : 1); this.h[i] = f.h * s;
    this.mhp[i] = this.hp[i] = f.hp * M.hp * (el ? 11 : 1) * (o.bleach ? 1.3 : 1); this.dmg[i] = f.dmg * M.dmg * (el ? 1.5 : 1); this.spd[i] = f.spd * M.spd * rnd(.9, 1.1) * (el ? .92 : 1) * (o.bleach ? 1.12 : 1);
    this.fl[i] = -1; this.slow[i] = this.stun[i] = this.burn[i] = this.sq[i] = this.px[i] = this.pz[i] = this.rot[i] = this.atk[i] = this.slam[i] = 0; this.ph[i] = rnd(TAU); this.md[i] = 0; this.air[i] = 0;
    this.alive++; return i;
  },

  update(dt) {
    const G = Grid; let alive = 0, hi = 0; const px = P.x, py = P.y, pz = P.z, fr = Game.frameN, slowR = S.moth > 0 ? 7 + S.moth : 0, slowK = 1 - min(.6, .18 + S.moth * .1), pv = P.speed();
    const water = T.water, dance = Items.danceT > 0;
    for (let i = 0; i < this.hi; i++) {
      const st = this.st[i]; if (!st) continue; hi = i + 1; const f = FOES[this.ty[i]];
      if (st === 2) { this.dying(i, dt); continue; }
      alive++;
      if (st === 3) { this.tm[i] -= dt; if (this.tm[i] <= 0) { this.st[i] = 1; } continue; }
      if (this.fl[i] > -1) this.fl[i] -= dt * 7;   // one to nought is the flash, nought to minus one a rest before the next
      if (this.atk[i] > 0) this.atk[i] -= dt; if (this.slam[i] > 0) this.slam[i] -= dt; this.sq[i] *= 1 - min(1, 9 * dt);
      if (this.burn[i] > 0) { this.burn[i] -= dt; this.hp[i] -= this.burnD[i] * dt; if ((fr + i & 7) === 0) { Fx.puff(this.x[i], this.y[i] + this.h[i] * .7, this.z[i], rnd(-.5, .5), 2.4, rnd(-.5, .5), chance(.5) ? 0xff8a1f : 0xffd23f, .22, .05, .4, .9, 0, .6); Fx.number(this.burnD[i] * dt * 8, this.x[i], this.y[i] + this.h[i], this.z[i], 0, this.uid[i], 0xff9a3c); } if (this.hp[i] <= 0) { this.kill(i, 0, 0, -1); continue; } }
      if (f.boss) { Boss.think(i, dt); continue; }
      const dx = px - this.x[i], dz = pz - this.z[i], d2 = dx * dx + dz * dz, d = sqrt(d2) || .001;
      if (d > 74 && !this.el[i]) { Director.relocate(i); continue; }
      let sp = this.spd[i], wx = dx / d, wz = dz / d;
      if (this.slow[i] > 0) { this.slow[i] -= dt; sp *= .55; }
      if (slowR && d < slowR) sp *= slowK;
      const stuck = this.stun[i] > 0 || (dance && d < 16); if (this.stun[i] > 0) this.stun[i] -= dt;
      const fly = f.hover !== undefined;

      /* --- keep a little personal space (every other frame, cheap) --- */
      if ((i + fr & 1) === 0) {
        let sx = 0, sz = 0, c = 0; const R = this.r[i], ci = G.idx(this.x[i], this.z[i]);
        if (ci >= 0) for (let oy = -1; oy <= 1 && c < 9; oy++) for (let ox = -1; ox <= 1 && c < 9; ox++) {
          for (let j = G.head[ci + ox + oy * G.N]; j >= 0 && c < 9; j = G.next[j]) { if (j === i) continue; const ex = this.x[i] - this.x[j], ez = this.z[i] - this.z[j], q = R + this.r[j], e2 = ex * ex + ez * ez; if (e2 < q * q && e2 > 1e-6) { const e = sqrt(e2), k = (q - e) / e; sx += ex * k; sz += ez * k; c++; } }
        }
        this.px[i] = clamp(sx * 7, -5, 5); this.pz[i] = clamp(sz * 7, -5, 5);
      }

      let mvx = 0, mvz = 0, hop = 0;
      if (!stuck) switch (f.ai) {
        case 'hop': { this.ph[i] += dt * (5 + sp * .9); const k = max(0, sin(this.ph[i])); mvx = wx * sp * (.55 + k * .9); mvz = wz * sp * (.55 + k * .9); break; }
        case 'fly': { this.ph[i] += dt * 26; const w = sin(Clock.t * 2.2 + i * 1.7) * .75; mvx = (wx - wz * w) * sp; mvz = (wz + wx * w) * sp; break; }
        case 'walk': this.ph[i] += dt * sp * 2.1; mvx = wx * sp; mvz = wz * sp; break;
        case 'weave': { this.ph[i] += dt * 13; const w = sin(Clock.t * 3 + i) * .9; mvx = (wx - wz * w) * sp; mvz = (wz + wx * w) * sp; break; }
        case 'lunge':
          if (this.md[i] === 0) { this.ph[i] += dt * sp * 2.4; mvx = wx * sp; mvz = wz * sp; if (d < 6 && this.tm[i] <= 0) { this.md[i] = 1; this.tm[i] = .38; } else this.tm[i] -= dt; }
          else if (this.md[i] === 1) { this.tm[i] -= dt; this.sq[i] = -.3; this.ph[i] += dt * 40; if (this.tm[i] <= 0) { this.md[i] = 2; this.tm[i] = .55; this.vy[i] = 7.5; this.air[i] = 1; this.kx[i] = wx * 13; this.kz[i] = wz * 13; } }
          else { this.tm[i] -= dt; this.ph[i] += dt * 30; if (this.tm[i] <= 0) { this.md[i] = 0; this.tm[i] = 1.3; } }
          break;
        case 'roll': {                                      // picks a heading and struggles to turn
          const a = atan2(this.vx[i], this.vz[i]), w = atan2(dx, dz), v = hypot(this.vx[i], this.vz[i]), t = d > 9 ? 2.6 : 1.15, na = v < .5 ? w : a + clamp(wrapAng(w - a), -t * dt, t * dt);
          const n = T.normal(this.x[i], this.z[i], _n1, 1.3), down = n.x * sin(na) + n.z * cos(na), nv = min(sp * (1 + clamp(down, -.35, .8)), v + 9 * dt);
          mvx = sin(na) * nv; mvz = cos(na) * nv; this.ph[i] += nv * dt / (.55 * this.sz[i]); break;
        }
        case 'shoot': {
          this.ph[i] += dt * 7; const want = 11, k = d > want + 2 ? 1 : d < want - 2 ? -.8 : 0, w = (i & 1 ? 1 : -1) * .5; mvx = (wx * k - wz * w) * sp; mvz = (wz * k + wx * w) * sp;
          this.tm[i] -= dt; if (this.tm[i] <= 0 && d < 22) { this.tm[i] = rnd(3, 4.6); this.sq[i] = .3; Bullets.fire(this.x[i], this.y[i] + 1.1 * this.sz[i], this.z[i], wx, wz, 10.5, this.dmg[i]); Sfx.at('pew', this.x[i], this.z[i], .5); } break;
        }
        case 'bomb':
          if (this.md[i] === 0) { this.ph[i] += dt * sp * 2.6; mvx = wx * sp; mvz = wz * sp; if (d < 2.6 && abs(py - this.y[i]) < 3) { this.md[i] = 1; this.tm[i] = .75; Sfx.at('fuse', this.x[i], this.z[i], .6); } }
          else { this.tm[i] -= dt; this.fl[i] = sin(this.tm[i] * 38) > 0 ? .8 : 0; this.sq[i] = .25 + sin(this.tm[i] * 30) * .12; Fx.mark(1, this.x[i], this.z[i], 3.7 * this.sz[i], 0xff3355, .8, 1 - this.tm[i] / .75); if (this.tm[i] <= 0) { this.explode(i, 3.7 * this.sz[i], this.dmg[i]); continue; } }
          break;
      }
      if (dance && d < 16) { this.ph[i] += dt * 16; this.yaw[i] += dt * 7; this.sq[i] = sin(Clock.t * 15 + i) * .22; }

      /* --- integrate, climb, fall --- */
      const kd = 1 - min(1, (this.air[i] ? 1.4 : 6) * dt); this.kx[i] *= kd; this.kz[i] *= kd;
      if (f.ai === 'roll') { this.vx[i] = mvx; this.vz[i] = mvz; }
      const ox = this.x[i], oz = this.z[i]; let nx = ox + (mvx + this.kx[i] + this.px[i]) * dt, nz = oz + (mvz + this.kz[i] + this.pz[i]) * dt; const wade = T.height(ox, oz) < water && !fly; if (wade) { nx = ox + (nx - ox) * .72; nz = oz + (nz - oz) * .72; }
      const R2 = nx * nx + nz * nz; if (R2 > EDGE * EDGE) { const q = EDGE / sqrt(R2); nx *= q; nz *= q; }
      if (fly) {
        const g = T.ground(nx, nz, this.y[i], 3), ty = max(g + f.hover * this.sz[i], min(py + .5, g + 7)) + sin(Clock.t * 3 + i) * .25; this.y[i] += clamp(ty - this.y[i], -7 * dt, 7 * dt); this.x[i] = nx; this.z[i] = nz; if (this.y[i] < g + .1) this.y[i] = g + .1;
      } else {
        _p2.x = nx; _p2.y = this.y[i]; _p2.z = nz; let climb = false;
        if (T.pushOut(_p2, this.r[i] * .8, this.h[i], .9)) { nx = _p2.x; nz = _p2.z; if (T.hitN.top - this.y[i] < 14) { climb = true; this.y[i] += (3.4 + sp * .55) * dt; this.vy[i] = 0; } }
        let g = T.ground(nx, nz, this.y[i], 1); const rise = g - this.y[i];
        if (rise > 0) {                                      // steep ground slows the climb but never stops it
          const lim = (sp * 1.15 + 2.6) * dt; if (rise > lim && rise > .05) { const q = lim / rise; nx = ox + (nx - ox) * q; nz = oz + (nz - oz) * q; g = max(this.y[i], T.ground(nx, nz, this.y[i], 1)); }
          this.y[i] = g; if (this.air[i] && this.vy[i] <= 0) { this.air[i] = 0; this.sq[i] = -.25; } this.vy[i] = max(0, this.vy[i]);
        } else if (!climb) {
          if (rise < -.55 || this.air[i]) { this.air[i] = 1; this.vy[i] -= 26 * dt; this.y[i] += this.vy[i] * dt; if (this.y[i] <= g && this.vy[i] <= 0) { this.y[i] = g; this.vy[i] = 0; this.air[i] = 0; this.sq[i] = -.25; } }
          else this.y[i] = g;
        }
        this.x[i] = nx; this.z[i] = nz;
      }
      if (!stuck) { const w = f.ai === 'roll' ? atan2(this.vx[i], this.vz[i]) : atan2(dx, dz); this.yaw[i] = dampAng(this.yaw[i], w, 9, dt); }

      /* --- touch the hero --- */
      const rr = this.r[i] + .5 * P.size, vd = P.y - this.y[i];
      if (d2 < rr * rr && vd < this.h[i] + .1 && vd > -1.7) {
        if (P.slide && pv > 9.5 && this.slam[i] <= 0) { this.slam[i] = .4; Combat.bowl(i, pv); }
        else if (vd > this.h[i] * .55 && P.vy < -3) { this.slam[i] = .4; Combat.stomp(i); }
        else if (this.atk[i] <= 0 && this.slam[i] <= 0 && f.ai !== 'bomb' && !stuck) { this.atk[i] = .9; this.sq[i] = .3; Combat.hurt(this.dmg[i], -wx, -wz, i); if (f.ai === 'roll') { P.vx += wx * 6; P.vz += wz * 6; } }
      }
    }
    this.hi = hi; this.alive = alive;
  },

  explode(i, r, dmg) {
    const x = this.x[i], y = this.y[i], z = this.z[i]; this.release(i); Fx.boom(x, y, z, r, 0xff86b3); for (let k = 0; k < 6 * Quality.fx; k++) Fx.puff(x, y + .5, z, rnd(-6, 6), rnd(1, 5), rnd(-6, 6), 0xe9fbff, .2, rnd(.3, .6), .8, .8, 1, .3);
    Sfx.at('boom', x, z, .8); if (hypot(P.x - x, P.z - z) < r + .3 && abs(P.y - y) < 3.4) Combat.hurt(dmg, x - P.x, z - P.z, -1, 'Soap Bomb');
    const n = Grid.circle(x, z, r); for (let k = 0; k < n; k++) Combat.hit(Grid.out[k], dmg * 2.2, -1, (this.x[Grid.out[k]] - x) * 3, (this.z[Grid.out[k]] - z) * 3, { noCrit: 1 });
  },
  kill(i, kx, kz, src) {
    if (this.st[i] !== 1 && this.st[i] !== 3) return; const f = FOES[this.ty[i]], x = this.x[i], y = this.y[i], z = this.z[i], el = this.el[i]; if (f.boss) { Run.kills++; Boss.dead(i); return; }
    this.st[i] = 2; this.tm[i] = rnd(.5, .75); const l = hypot(kx, kz) || 1, pow1 = clamp(l, 5, 26); this.vx[i] = kx / l * pow1 + rnd(-2, 2); this.vz[i] = kz / l * pow1 + rnd(-2, 2); this.vy[i] = rnd(6, 11) + pow1 * .18; this.md[i] = chance(.5) ? 1 : 2; this.fl[i] = 1;
    Fx.fluff(x, y + this.h[i] * .5, z, f.c[1], 3, this.r[i] * 1.5); Fx.burst(x, y + this.h[i] * .5, z, f.c, 4, 6, .9 * this.sz[i]);
    Run.kills++; Drops.from(i, f, el); Items.onKill(i, x, y, z);
    if (f.split) for (let k = 0; k < 2 + el * 2; k++) { const a = rnd(TAU), j = this.spawn(FI.drip, x + cos(a) * .6, z + sin(a) * .6, { instant: 1, y, bleach: this.bl[i] }); if (j >= 0) { this.kx[j] = cos(a) * 7; this.kz[j] = sin(a) * 7; this.vy[j] = 5; this.air[j] = 1; } }
    Sfx.at(el ? 'killBig' : Math.random() < .15 ? 'squish' : 'kill', x, z, .6); if (el) { Fx.boom(x, y, z, 3, 0xffd23f); Cam.addShake(.25); Game.hitStop(.05); }
  },
  /** Beaten foes go flying before they pop. */
  dying(i, dt) {
    this.tm[i] -= dt; this.vy[i] -= 30 * dt; this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt; this.z[i] += this.vz[i] * dt; this.rot[i] += dt * (this.md[i] === 1 ? 15 : -15); this.yaw[i] += dt * 5; this.fl[i] = max(0, this.fl[i] - dt * 7);
    const g = T.height(this.x[i], this.z[i]); if (this.y[i] < g && this.vy[i] < 0) { this.y[i] = g; this.vy[i] *= -.5; this.vx[i] *= .7; this.vz[i] *= .7; }
    if (this.tm[i] <= 0) { const f = FOES[this.ty[i]]; Fx.puff(this.x[i], this.y[i] + .5, this.z[i], 0, 1, 0, f.c[1], .3 * this.sz[i], 1.1 * this.sz[i], .28, .8); this.st[i] = 0; }
  },
  release(i) { this.st[i] = 0; },

  draw() {
    const fk = .85 - .5 * clamp01((this.alive - 40) / 130);      // in a crowd, softer hit flashes keep the picture readable
    for (const p of this.poolSet) p.begin(); const bliss = Look.doom > 0;
    for (let i = 0; i < this.hi; i++) {
      const st = this.st[i]; if (!st) continue; const f = FOES[this.ty[i]]; if (f.boss) { Boss.draw(i); continue; } const p = this.pools[this.ty[i]]; let s = this.sz[i], y = this.y[i], ph = this.ph[i], pitch = 0, q = this.sq[i];
      if (st === 3) { const k = 1 - this.tm[i] / .45; s *= easeOutBack(clamp01(k)); y -= (1 - k) * .4; }
      else if (st === 2) { pitch = this.rot[i]; s *= min(1, this.tm[i] * 5); }
      else if (f.ai === 'hop') { const k = max(0, sin(ph)); y += k * .75 * s; q += (k > 0 ? .16 : -.2 * abs(sin(ph))) * 1; }
      if (this.air[i] && st === 1 && f.ai !== 'roll') pitch = clamp(this.vy[i] * -.03, -.4, .5);
      const tint = this.bl[i] ? 0xff9d9d : this.el[i] ? 0xffe08a : this.slow[i] > 1 ? 0xb4deff : f.id === 'bunny' ? T.level.lintTint || 0xffffff : 0xffffff, w = 1 - q * .55;
      p.putS(this.x[i], y, this.z[i], this.yaw[i], s * w, s * (1 + q), s * w, pitch, tint, clamp01(this.fl[i]) * fk + (this.bl[i] ? .13 : 0), 0, ph);
      if (st === 1) { if (Quality.blobs) Fx.blob(this.x[i], this.z[i], this.r[i] * 1.35, .34, f.hover ? -999 : this.y[i] > T.height(this.x[i], this.z[i]) + .6 && !this.air[i] ? this.y[i] : -999); if (this.el[i]) { Fx.mark(5, this.x[i], this.z[i], this.r[i] * 2.4, 0xffc93c, .55, 0, this.y[i] - .3); const k = this.hp[i] / this.mhp[i]; Combat.bar(this.x[i], this.y[i] + this.h[i] + .5, this.z[i], k, 1.5); } }
    }
    for (const p of this.poolSet) p.end();
  }
};

/* ---------- spatial grid ---------- */
const Grid = {
  C: 4, N: 104, head: new Int16Array(104 * 104).fill(-1), next: new Int16Array(EM), out: new Int16Array(EM), maxR: 1.4, dd: f32(EM),
  idx(x, z) { const i = floor((x + 208) / 4), j = floor((z + 208) / 4); return i < 1 || j < 1 || i > 102 || j > 102 ? -1 : j * 104 + i; },
  build() { this.head.fill(-1); const E1 = E; let mr = .8; for (let i = 0; i < E1.hi; i++) if (E1.st[i] === 1) { const c = this.idx(E1.x[i], E1.z[i]); if (c < 0) continue; this.next[i] = this.head[c]; this.head[c] = i; if (E1.r[i] > mr) mr = E1.r[i]; } this.maxR = mr; },
  /** Fill this.out with live foes touching the circle; returns how many. y limits height difference when given. */
  circle(x, z, r, y, hy = 3) {
    const R = r + this.maxR, a = max(1, floor((x - R + 208) / 4)), b = min(102, floor((x + R + 208) / 4)), c = max(1, floor((z - R + 208) / 4)), d = min(102, floor((z + R + 208) / 4)); let n = 0;
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) for (let k = this.head[j * 104 + i]; k >= 0; k = this.next[k]) { if (E.st[k] !== 1) continue; const dx = E.x[k] - x, dz = E.z[k] - z, q = r + E.r[k]; if (dx * dx + dz * dz <= q * q && (y === undefined || (E.y[k] < y + hy && E.y[k] + E.h[k] > y - hy))) this.out[n++] = k; }
    return n;
  },
  nearest(x, z, r, skip) {
    let best = -1, bd = r * r; const n = this.circle(x, z, r);
    for (let k = 0; k < n; k++) { const i = this.out[k]; if (skip && skip.includes(E.uid[i])) continue; const dx = E.x[i] - x, dz = E.z[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } } return best;
  },
  /** The k closest foes, nearest first, in this.out. */
  closest(x, z, r, k) {
    const n = this.circle(x, z, r), o = this.out, D = this.dd; for (let i = 0; i < n; i++) { const e = o[i], dx = E.x[e] - x, dz = E.z[e] - z; D[e] = dx * dx + dz * dz; }
    const m = min(k, n); for (let i = 0; i < m; i++) { let b = i; for (let j = i + 1; j < n; j++) if (D[o[j]] < D[o[b]]) b = j; const t = o[i]; o[i] = o[b]; o[b] = t; } return m;
  }
};

/* ---------- enemy projectiles ---------- */
const Bullets = {
  N: 110, a: null, i: 0,
  init() { this.a = Array.from({ length: this.N }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, d: 0, r: 0, c: 0, hug: true })); this.pool = new Pool(WeaponGeo.button(), this.N, objMat(), { order: 2 }); },
  clear() { for (const b of this.a) b.on = false; },
  fire(x, y, z, dx, dz, v, d, o = {}) { const b = this.a[this.i = (this.i + 1) % this.N]; b.on = true; b.x = x; b.y = y; b.z = z; b.vx = dx * v; b.vz = dz * v; b.vy = o.vy || 0; b.t = o.t || 3.4; b.d = d; b.r = o.r || .32; b.c = o.c || 0xff4f8f; b.hug = o.hug !== false; b.by = o.by; return b; },
  update(dt) {
    this.pool.begin();
    for (const b of this.a) if (b.on) {
      b.t -= dt; b.x += b.vx * dt; b.z += b.vz * dt; const g = T.height(b.x, b.z);
      if (b.hug) b.y = damp(b.y, g + .95, 6, dt); else { b.vy -= 14 * dt; b.y += b.vy * dt; }
      if (b.t <= 0 || b.y < g - .1) { b.on = false; Fx.puff(b.x, b.y, b.z, 0, 1, 0, b.c, .2, .6, .25, .7); continue; }
      const dx = P.x - b.x, dy = P.y + .9 - b.y, dz = P.z - b.z, R = b.r + .45 * P.size; if (dx * dx + dz * dz < R * R && abs(dy) < 1.15) { b.on = false; if (S.brolly && Math.random() < S.brolly) { Fx.puff(b.x, b.y, b.z, 0, 1, 0, 0x9ff0ff, .4, 1.3, .25, .9, 1, .5); Fx.shard(b.x, b.y, b.z, -b.vx * .5, 7, -b.vz * .5, b.c, 1.2, .7); Sfx.play('block', .4, 1.4); continue; } Combat.hurt(b.d, -b.vx, -b.vz, -1, b.by || 'Boo-tton-Up'); continue; }
      this.pool.put(b.x, b.y, b.z, Clock.t * 7, b.r * 2.9, b.c, .25); Fx.mark(5, b.x, b.z, b.r * 3, b.c, .4);
    }
    this.pool.end();
  }
};
