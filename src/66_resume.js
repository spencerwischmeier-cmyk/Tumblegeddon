/* ---------------------------------------------------------------
   RESUME: phones throw a page away when you switch apps. A run in progress is kept, ready to pick up again.
   The map regrows from its seed, so only your build and what you have used up needs storing.
   --------------------------------------------------------------- */
const Resume = {
  KEY: 'tumblegeddon.run.v1', kept: null, next: 0,
  plain: ['hero', 'lv', 't', 'level', 'xp', 'coins', 'kills', 'dmg', 'taken', 'items', 'pas', 'chests', 'bosses', 'boss', 'bossTok', 'final', 'rerolls', 'pending', 'found', 'hits', 'by'],
  pack() {
    if (!Game.run || Run.over || Run.t < 5) return null; const r = v => round(v * 1000) / 1000, o = { v: 1, at: Date.now(), seed: T.seed }; for (const k of this.plain) o[k] = Run[k];
    const idx = (a, f) => a.map((q, i) => f(q) ? i : -1).filter(i => i >= 0);
    return Object.assign(o, {
      slide: r(Run.slideSrc.dealt), deals: Run.dealN, hp: r(P.hp), x: r(P.x), z: r(P.z), yaw: r(P.yaw), ev: Director.ev, el: r(Director.elite), gate: !!(World.gate && World.gate.used), found2: !!(World.gate && World.gate.seen),
      arms: Arms.list.map(w => ({ id: w.id, lv: w.lv, m: w.m, dealt: r(w.dealt) })), foes: Boss.list.map(b => [b.k, r(max(.02, E.hp[b.i] / E.mhp[b.i]))]),
      open: idx(World.chests, c => c.st && !c.free), free: World.chests.filter(c => c.free && !c.st).map(c => [r(c.x), r(c.z), c.best || 0]), used: idx(World.shrines, s => s.used)
    });
  },
  save() { const s = this.pack(); if (!s) return; this.kept = s; try { localStorage.setItem(this.KEY, JSON.stringify(s)); } catch (_) { /* storage blocked: it still lasts while the page is open */ } },
  drop() { this.kept = null; this.next = 0; try { localStorage.removeItem(this.KEY); } catch (_) { /* storage blocked */ } },
  tick() { if (Run.t > this.next || Run.t < this.next - 12) { this.next = Run.t + 8; this.save(); } },
  ok: s => !!s && s.v === 1 && !!HEROES[s.hero] && !!LEVELS[s.lv] && s.t > 0 && Date.now() - s.at < 4 * 864e5 && Array.isArray(s.arms) && s.arms.length > 0 && s.arms.every(a => WEAPONS[a.id]) && Array.isArray(s.pas) && s.pas.every(p => PASSIVES[p.id]),
  init() {
    try { const s = JSON.parse(localStorage.getItem(this.KEY)); if (this.ok(s)) this.kept = s; } catch (_) { /* nothing kept */ }
    addEventListener('pagehide', () => this.save());
    // A newer version of the page can replace this one mid-run. Hand the run over to it.
    try {
      const h = window.claude && window.claude.hot; if (!h) return; if (h.snapshot) h.snapshot(() => this.pack() || {});
      const got = d => { if (this.ok(d) && (!this.kept || d.at >= this.kept.at)) { this.kept = d; if (Game.state === 'menu') UI.menu(); } }; if (h.ready) h.ready(got); else got(h.data);
    } catch (_) { /* not hosted */ }
  },
  /** Put everything back after the map has been rebuilt from its seed. */
  apply(s) {
    for (const k of this.plain) if (s[k] !== undefined) Run[k] = s[k]; Run.items = { ...s.items }; for (const k in Run.items) if (!ITEMS[k]) delete Run.items[k]; Run.pas = s.pas.map(p => ({ ...p })); Run.need = Run.needFor(Run.level); Run.slideSrc = { dealt: s.slide || 0 };
    Run.dealN = []; Run.deals = []; for (const n of s.deals || []) { const d = DEALS.find(q => q.n === n); if (d && d.s) { Run.deals.push(d.s); Run.dealN.push(n); } }
    Arms.list = s.arms.map(a => { const w = makeWeapon(a.id); w.lv = a.lv; Object.assign(w.m, a.m); w.dealt = a.dealt || 0; return w; }); Items.dirty = true; Run.stats(); P.hp = clamp(s.hp, 1, S.maxHp);
    for (const i of s.open || []) if (World.chests[i]) Object.assign(World.chests[i], { st: 2, t: 9, open: 1 }); for (const i of s.used || []) if (World.shrines[i]) World.shrines[i].used = true; if (World.gate) { World.gate.used = !!s.gate; World.gate.seen = !!s.found2; }
    for (const [x, z, best] of s.free || []) World.chests.push({ x, y: T.height(x, z), z, yaw: rnd(TAU), open: 0, st: 0, t: 0, sh: 0, free: true, best });
    P.spawn(s.x, s.z, s.yaw); Cam.yaw = s.yaw; Cam.snap(); P.inv = 2.5; Director.ev = s.ev | 0; Director.elite = s.el || 20; Director.scale(); for (const [k, f] of s.foes || []) if (BOSSES[k]) { const i = Boss.start(k); if (i >= 0) E.hp[i] = E.mhp[i] * f; }
    Run.final = false; this.next = Run.t + 8; UI.bq = []; UI.banner('Back in the wash', s.t < FINAL ? `${mmss(FINAL - s.t)} left on the clock` : 'The final spin is still going', 2.4);
  },
  /** Starting afresh with a run on hold pays that run out first. */
  bank() { const s = this.kept; if (!s) return; const r = Game.record(s); this.drop(); Save.write(); UI.toast(`Your last run paid ${r.n} tokens`); }
};
