// Injected into the page: plays the game with no rendering.
window.Bot = {
  skill: 1, dir: 0, t: 0, tgt: null,
  think(dt) {
    const { P, E, T, Cam, Input, World, Run, Drops, Boss, FOES } = __G; this.t -= dt; const k = Input.keys; if (this.t > 0) return; this.t = .12;
    const N = 16, score = new Float32Array(N); let tgt = null, bd = 1e9; const cost = World.cost();
    if (Run.coins >= cost) for (const c of World.chests) if (c.st === 0) { const d = Math.hypot(c.x - P.x, c.z - P.z) + Math.abs(c.y - P.y) * 6; if (d < bd) { bd = d; tgt = c; } }
    for (const c of World.chests) if (c.st === 0 && c.free) { tgt = c; bd = 0; }
    if (!tgt || bd > 80) { const g = World.gate; if (g && !g.used && Run.t > (this.gateAt || 400) && Run.t < 640) tgt = g; }
    if (!tgt) { let bs = 0; for (const d of Drops.a) if (d.on && d.k < 2) { const q = Math.hypot(d.x - P.x, d.z - P.z); if (q < 26 && d.v / (q + 3) > bs) { bs = d.v / (q + 3); tgt = d; } } }
    if (!tgt || Math.hypot(P.x, P.z) > 150) { if (!this.roam || Math.hypot(this.roam.x - P.x, this.roam.z - P.z) < 12) { const a = Math.random() * 7, r = 30 + Math.random() * 90; this.roam = { x: Math.cos(a) * r, z: Math.sin(a) * r }; } if (!tgt) tgt = this.roam; }
    const ta = Math.atan2(tgt.x - P.x, tgt.z - P.z), hpk = P.hp / __G.S.maxHp;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; score[i] = 1.3 * Math.cos(a - ta) + .5 * Math.cos(a - Math.atan2(P.vx, P.vz)); const h = T.height(P.x + Math.sin(a) * 4, P.z + Math.cos(a) * 4) - P.y; if (h > 3) score[i] -= 2.5; else score[i] -= h * .12; }
    for (let j = 0; j < E.hi; j++) if (E.st[j] === 1) { const dx = E.x[j] - P.x, dz = E.z[j] - P.z, d = Math.hypot(dx, dz); if (d > 13) continue; const a = Math.atan2(dx, dz), w = (FOES[E.ty[j]].boss ? 9 : 1) * E.dmg[j] / 12 * (13 - d) / 13 * (d < 4 ? 2.4 : 1) * this.skill * (1.5 - hpk * .6); for (let i = 0; i < N; i++) { const c = Math.cos(i / N * Math.PI * 2 - a); if (c > .2) score[i] -= c * w * .45; } }
    for (const b of __G.Bullets.a) if (b.on) { const dx = b.x - P.x, dz = b.z - P.z, d = Math.hypot(dx, dz); if (d < 7) { const a = Math.atan2(dx, dz); for (let i = 0; i < N; i++) { const c = Math.cos(i / N * 6.283 - a); if (c > .5) score[i] -= c * 1.2; } } }
    // dodge telegraphed attacks the way a player who sees the red marks would
    const flee = (x, z, r, w) => { const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d < r + 1.2) { const a = Math.atan2(dx, dz); for (let i = 0; i < N; i++) score[i] += Math.cos(i / N * Math.PI * 2 - a) * w; } };
    if (Math.random() < this.skill) { for (const q of Boss.arcs) flee(q.tx, q.tz, q.r, 5); for (const q of Boss.pools) flee(q.x, q.z, q.r, 4); for (const q of Boss.list) { const bx = E.x[q.i], bz = E.z[q.i]; if (q.st === 'drop' || q.st === 'leap') flee(bx, bz, 5.5, 7); if (q.st === 'hop' && q.tx) flee(q.tx, q.tz, 6, 8); if (q.st === 'spin') flee(bx, bz, 14, 6); if ((q.st === 'charge' || q.st === 'swoop')) { const s = Math.sin(E.yaw[q.i]), c = Math.cos(E.yaw[q.i]), dx = P.x - bx, dz = P.z - bz, al = dx * s + dz * c, si = dx * c - dz * s; if (al > -3 && al < 34 && Math.abs(si) < 4.5) { const a = Math.atan2(c * Math.sign(si || 1), -s * Math.sign(si || 1)); for (let i = 0; i < N; i++) score[i] += Math.cos(i / N * Math.PI * 2 - a) * 9; } } } }
    let b = 0; for (let i = 1; i < N; i++) if (score[i] > score[b]) b = i; this.dir = b / N * Math.PI * 2; Cam.yaw = this.dir; k.clear(); k.add('KeyW');
    const sl = P.y - T.height(P.x + Math.sin(this.dir) * 3, P.z + Math.cos(this.dir) * 3); if ((sl > .35 || P.speed() > 11) && Math.random() < .92) k.add('ShiftLeft'); for (const r of Boss.rings) { const d = Math.abs(Math.hypot(P.x - r.x, P.z - r.z) - r.r); if (d < 3.2 && P.ground && Math.random() < .8 * this.skill) { Input.jumpBuf = .16; k.add('Space'); } } if (Math.random() < .03) Input.jumpBuf = .16;
  },
  choose(o) { const { Run, Arms } = __G; let b = o[0], bs = -1; for (const c of o) { let s = c.r * 1.1 + Math.random() * 1.2; if (c.k === 'wnew') s += Arms.list.length < 3 ? 2.6 : 1.2; if (c.k === 'pnew') s += 1; if (c.id === 'starch' || c.id === 'spin' || c.id === 'pair') s += .8; if (s > bs) { bs = s; b = c; } } return b; },
  run(o) {
    const { Game, Run, P, E, S, Arms, UI, Director, Boss, Save, World } = __G, log = [], dt = 1 / 30; this.skill = o.skill ?? 1; this.gateAt = o.gateAt || 400; this.roam = null; Game.begin(o.hero, o.level || 0); if (o.arm) { Save.data.weapons = [o.arm]; Arms.list = [__G.makeWeapon(o.arm)]; } let nextLog = 60, ld = 0, lk = 0, minHp = 1, stuck = 0, lx = 0, lz = 0, bossLog = [], seen = {}; const t0 = performance.now();
    while (Game.state !== 'over' && Run.t < (o.max || 960)) {
      if (Game.state === 'play') { this.think(dt); if (o.god) P.hp = S.maxHp; Game.update(dt); }
      else if (Game.state === 'dead') Game.update(dt);
      else if (Game.state === 'level') Game.pick(this.choose(UI.offer)); else if (Game.state === 'prize') Game.resume(); else if (Game.state === 'deal') Game.dealt(UI.deals[0].gate ? UI.deals[0] : Math.random() < .55 ? UI.deals[Math.random() * UI.deals.length | 0] : null); else break;
      minHp = Math.min(minHp, P.hp / S.maxHp); for (const b of Boss.list) if (!seen[b.k]) seen[b.k] = Run.t; for (const k in seen) if (seen[k] > 0 && !Boss.list.some(b => b.k === k)) { bossLog.push(k + ' ' + Math.round(Run.t - seen[k]) + 's'); seen[k] = -1; }
      if (!isFinite(P.x + P.y + P.hp + Run.xp)) { log.push('NaN at ' + Run.t); break; }
      if (Run.t >= nextLog) { log.push({ m: nextLog / 60, lv: Run.level, hp: +minHp.toFixed(2), kills: Run.kills - lk, dps: Math.round((Run.dmg - ld) / 60), alive: E.alive, coins: Math.round(Run.coins), ch: Run.chests, w: Arms.list.map(w => w.lv).join('/'), dm: +S.dmg.toFixed(2), hs: +S.haste.toFixed(2), n: S.count, mv: +S.move.toFixed(2) }); ld = Run.dmg; lk = Run.kills; minHp = 1; nextLog += 60; }
    }
    return { hero: o.hero, died: +(Run.t / 60).toFixed(2), lv: Run.level, kills: Run.kills, top: Math.round(P.top), bosses: bossLog, tokens: Save.data.tokens, items: Object.values(Run.items).reduce((a, b) => a + b, 0), sec: +((performance.now() - t0) / 1000).toFixed(1), log, by: Object.entries(Run.hits).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + ' ' + Math.round(v)).join(', '), src: Arms.list.map(w => w.id + ':' + Math.round(w.dealt)).concat('slide:' + Math.round(Run.slideSrc.dealt)).join(' ') };
  }
};
