/* ---------------------------------------------------------------
   COMBAT: damage in both directions, bowling, stomping
   --------------------------------------------------------------- */
const Combat = {
  combo: 0, comboT: 0, later: [], dps: 0, dmg0: 0,
  init() {
    this.bars = new FxPool(...QUAD, 60, `varying vec2 v; varying float k; varying vec4 c; void main(){ v=position.xy; k=iC.x; c=iB; vec4 q=viewMatrix*vec4(iA.xyz,1.); q.xy+=position.xy*vec2(iA.w,.11*sqrt(iA.w)); q.z+=.4; gl_Position=projectionMatrix*q; }`,
      `varying vec2 v; varying float k; varying vec4 c; void main(){ vec3 a=vec3(.13,.07,.2); vec2 e=abs(v); if(e.x<.965&&e.y<.6) a=v.x*.5+.5<k?c.rgb*(1.+v.y*.18):vec3(.32,.22,.42); gl_FragColor=vec4(a,1.); }`, { order: 29, depthTest: false });
  },
  bar(x, y, z, k, w, hex = 0xffc93c) { const r = hex >> 16 & 255, g = hex >> 8 & 255, b = hex & 255; this.bars.raw(x, y, z, w * .55, r / 255, g / 255, b / 255, 1, clamp01(k), 0, 0, 0); },

  /** Hurt a foe. src = weapon object or -1. Never queries the grid, so callers may be walking grid results. */
  hit(i, dmg, src, kx = 0, kz = 0, o = {}) {
    if (E.st[i] !== 1) return false; let crit = 0, six = 0; const base = dmg;
    if (!o.noCrit) { crit = floor(S.crit) + (Math.random() < S.crit % 1 ? 1 : 0); if (crit) dmg *= 1 + (S.critD - 1) * crit; }
    if (S.first && E.hp[i] > E.mhp[i] * .995) dmg *= 1 + S.first; if (S.near || S.far) { const dx = E.x[i] - P.x, dz = E.z[i] - P.z, q = dx * dx + dz * dz; if (q < 25) dmg *= 1 + S.near; else if (q > 64) dmg *= 1 + S.far; }
    if (S.dice && src !== -1 && Math.random() < S.dice) { dmg *= 6; six = 1; }
    dmg *= S.dmg * Items.pow * (E.el[i] || FOES[E.ty[i]].boss ? S.giant : 1) * rnd(.92, 1.08); if (S.momentum) dmg *= 1 + S.momentum * max(0, P.speed() - PH.RUN);
    E.hp[i] -= dmg; if (E.fl[i] <= -1) E.fl[i] = 1; E.sq[i] = -.28; const m = 1 / (FOES[E.ty[i]].mass * (E.el[i] ? 3 : 1)); E.kx[i] = clamp(E.kx[i] + kx * m, -26, 26); E.kz[i] = clamp(E.kz[i] + kz * m, -26, 26);
    if (src !== -1) src.dealt += min(dmg, E.hp[i] + dmg); Run.dmg += dmg;
    Fx.number(dmg, E.x[i], E.y[i] + E.h[i] + .2, E.z[i], crit, E.uid[i]);
    if (crit && chance(Fx.hot > 2 ? .15 : .5)) Fx.pow(E.x[i], E.y[i] + E.h[i] * .6, E.z[i], .75 + E.r[i] * .5, crit > 1 ? 0xff5c7a : 0xffc93c);
    if (six && Clock.t - (this.sixT || 0) > .4) { this.sixT = Clock.t; Fx.label('SIX!', E.x[i], E.y[i] + E.h[i] + .9, E.z[i], 0xffe14d, .6, .8); }
    if (crit && S.popP && src !== -1 && Math.random() < S.popP) { this.blast(E.x[i], E.y[i], E.z[i], 2.4 * S.size, base * .7, 0xff8ad0, .05, -1, 'pop'); Fx.burst(E.x[i], E.y[i] + .8, E.z[i], [0xff5c9e, 0x5fb8ff, 0xffe14d, 0x7ad9a0], 6, 7, .7, 8); }
    if (S.exec && E.hp[i] > 0 && !FOES[E.ty[i]].boss && E.hp[i] < E.mhp[i] * S.exec) { E.hp[i] = 0; Fx.puff(E.x[i], E.y[i] + E.h[i] * .5, E.z[i], 0, 1, 0, 0xffffff, .3, 1.2, .3, .9, 2, .5); }
    Items.onHit(i, dmg); Sfx.hit(crit, E.x[i], E.z[i]);
    if (E.hp[i] <= 0) { E.kill(i, E.kx[i] + kx, E.kz[i] + kz, src); return true; } return false;
  },
  /** Sliding into foes: speed is damage. */
  bowl(i, v) {
    const d = (7 + (v - 8) * 2.6) * S.slideDmg * (1 + Run.level * .09), l = v || 1, ux = P.vx / l, uz = P.vz / l, sx = E.x[i] - P.x, sz = E.z[i] - P.z, q = hypot(sx, sz) || 1;
    this.comboT = 1.1; this.combo++; const heavy = FOES[E.ty[i]].mass > 3 || E.el[i];
    const dead = this.hit(i, d, Run.slideSrc, (ux * .8 + sx / q * .6) * v * 1.1, (uz * .8 + sz / q * .6) * v * 1.1); if (!dead) { E.vy[i] = 6 + v * .15; E.air[i] = 1; }
    if (heavy && !dead) { P.vx *= .82; P.vz *= .82; }
    Fx.pow(E.x[i], E.y[i] + .8, E.z[i], 1.2 + min(1.2, v * .04), pick([0xffe14d, 0xff9f43, 0x7fe9ff]), .17); Cam.addShake(.09); Sfx.play('bowl', min(1, .5 + v * .02), 1 + min(.8, this.combo * .05));
    if (this.combo === 5) this.shout('STRIKE!', 0xffe14d); else if (this.combo === 12) this.shout('DOUBLE STRIKE!', 0xff9f43); else if (this.combo === 25) this.shout('WRECKING BALL!', 0xff5c9e); else if (this.combo > 25 && this.combo % 25 === 0) this.shout(this.combo + ' PINS!', 0x5ff0c8);
  },
  stomp(i) { const d = 14 * S.slideDmg * (1 + Run.level * .07); P.vy = 11.5; P.jumpCut = false; P.airJ = 0; Hero.squash(4); this.hit(i, d, Run.slideSrc, 0, 0); E.sq[i] = -.6; Fx.waves.push({ x: E.x[i], z: E.z[i], r0: .4, r: 2, t: .25, T: .25, hex: 0xffffff, y: E.y[i] }); Sfx.play('boing', .7, rnd(.95, 1.2)); },
  shout(t, c) { Fx.label(t, P.x, P.y + 3.1, P.z, c, .85, 1.2); Sfx.play('strike', 1); Sfx.play('cheer', .7); },

  hurt(d, dx, dz, who, by) {
    if (P.inv > 0 || Run.over || Game.state !== 'play') return;
    if (Items.dodge()) return; if (Items.block()) { P.inv = .5; return; }
    if (P.slide && P.speed() > 10) d *= .55; d = max(1, d * (1 - S.armor / (max(0, S.armor) + 60)) - S.soak);
    P.hp -= d; P.inv = .55; Hero.flash = 1; Hero.squash(-4); Hero.jawT = .8; Run.taken += d; const nm = by || (who >= 0 ? FOES[E.ty[who]].name : 'Bad luck'); Run.by = nm; Run.hits[nm] = (Run.hits[nm] || 0) + d; Cam.addShake(.38); UI.ouch(d); Sfx.play('ouch', 1); vibe(35);
    const l = hypot(dx, dz) || 1; if (P.ground && !P.slide) { P.vx -= dx / l * 5; P.vz -= dz / l * 5; }
    Fx.number(d, P.x, P.y + 2.2, P.z, 1, -1, 0xff5a5f); Fx.burst(P.x, P.y + 1, P.z, [HERO_LOOK[Hero.id].base, 0xffffff], 5, 4, .7);
    if (who >= 0 && S.thorns) this.hit(who, S.thorns, -1, -dx / l * 9, -dz / l * 9);
    if (P.hp <= 0) Items.revive() || Game.die(); else Items.onHurt();
  },
  heal(v, show = true) { if (P.hp <= 0) return; const a = min(v, S.maxHp - P.hp); if (a <= 0) return; P.hp += a; if (show && a >= 1) Fx.number(a, P.x, P.y + 2.3, P.z, 0, -3, 0x6bf58a); },
  /** Delayed blasts, so chains of explosions ripple outward instead of recursing. */
  blast(x, y, z, r, dmg, hex, delay, src = -1, sfx = 'boom') { this.later.push({ x, y, z, r, dmg, hex, t: delay, src, sfx }); },
  doBlast(b) { Fx.boom(b.x, b.y, b.z, b.r, b.hex); Sfx.at(b.sfx, b.x, b.z, .55); const n = Grid.circle(b.x, b.z, b.r, b.y, 4); for (let k = 0; k < n; k++) { const e = Grid.out[k], dx = E.x[e] - b.x, dz = E.z[e] - b.z, l = hypot(dx, dz) || 1; if (b.burn && E.burn[e] <= 0) { E.burn[e] = 3; E.burnD[e] = b.dmg * .4; } this.hit(e, b.dmg, b.src, dx / l * 9, dz / l * 9); } },
  update(dt) {
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    for (let i = this.later.length - 1; i >= 0; i--) { const b = this.later[i]; b.t -= dt; if (b.t <= 0) { this.later.splice(i, 1); this.doBlast(b); } }
    this.dps += ((Run.dmg - this.dmg0) / max(dt, .001) - this.dps) * min(1, dt / 7); this.dmg0 = Run.dmg;
    if (P.hp > 0 && S.regen) { P.hp = min(S.maxHp, P.hp + S.regen * dt); }
  }
};
const vibe = ms => { if (Save.data.set.vibe && navigator.vibrate) try { navigator.vibrate(ms); } catch (_) { /* not allowed here */ } Pad.rumble(ms); };
