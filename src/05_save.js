/* ---------------------------------------------------------------
   SAVE: progress on this device, mirrored to the cloud where the page offers it
   --------------------------------------------------------------- */
const Save = {
  KEY: 'tumblegeddon.save.v1', PEEK: 'LAUNDRYDAY', data: null, cloud: null, timer: 0,
  fresh: () => ({
    v: 1, rev: 0, tokens: 0, earned: 0, hero: 'tubbs', level: 0, heroes: ['tubbs'], weapons: WID.filter(k => !WPRICE[k]),
    items: IID.filter(k => !ITEMS[k].price), beat: [0, 0, 0], best: [null, null, null], runs: 0, kills: 0, wins: 0, tips: {}, pad: null,
    set: { sfx: .8, music: .55, loud: true, sens: 1, assist: 1.1, shake: 1, nums: true, vibe: true, invert: false, swap: false, quality: 'auto', fps: false, cap: true, awake: true, hud: 1, full: !PC && /Android/.test(navigator.userAgent) }
  }),
  merge(a) { const d = this.fresh(); if (!a || typeof a !== 'object') return d; for (const k in d) if (k === 'pad') d.pad = a.pad && Array.isArray(a.pad.x) ? a.pad : null; else if (a[k] !== undefined && typeof a[k] === typeof d[k]) d[k] = k === 'set' ? { ...d.set, ...a.set } : a[k]; for (const k of ['heroes', 'weapons', 'items']) d[k] = [...new Set([...this.fresh()[k], ...(Array.isArray(a[k]) ? a[k] : [])])]; return d; },
  load() { let raw = null; try { raw = JSON.parse(localStorage.getItem(this.KEY)); } catch (_) { /* storage blocked or empty */ } this.data = this.merge(raw); this.link(); },
  write() { this.data.rev++; const s = JSON.stringify(this.data); try { localStorage.setItem(this.KEY, s); } catch (_) { /* storage blocked */ } clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), 900); },
  /** When the page is hosted with a private database, keep a copy there so progress follows the player. */
  async link() {
    try {
      if (!window.claude || !window.claude.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
      const id = await user.id(); if (!id) return; const doc = db.doc('data/users/' + id + '/save'), snap = await doc.get(); const cached = snap.metadata && snap.metadata.fromCache;
      if (snap.exists) { const c = this.merge(JSON.parse(snap.data().json || 'null')); if (c.rev > this.data.rev) { c.set = this.data.rev ? this.data.set : c.set; this.data = c; try { localStorage.setItem(this.KEY, JSON.stringify(c)); } catch (_) { /* storage blocked */ } if (Game.state === 'menu') UI.menu(); } }
      if (snap.exists || !cached) { this.cloud = doc; if (this.data.rev) this.push(); }
    } catch (_) { this.cloud = null; }
  },
  busy: false, again: false,
  async push() { if (!this.cloud) return; if (this.busy) { this.again = true; return; } this.busy = true; try { await this.cloud.set({ json: JSON.stringify(this.data) }); } catch (_) { /* try again on the next save */ } this.busy = false; if (this.again) { this.again = false; this.push(); } },
  /** A short text code players can copy to another device. */
  code() { return 'TG1.' + btoa(unescape(encodeURIComponent(JSON.stringify(this.data)))); },
  fromCode(s) {
    if (s.toUpperCase().includes(this.PEEK)) { const d = this.data; d.heroes = Object.keys(HEROES); d.weapons = [...WID]; d.items = [...IID]; d.beat = d.beat.map(b => b || 1); this.write(); return 'all'; }   // for trying things out
    try { const d = JSON.parse(decodeURIComponent(escape(atob(s.trim().replace(/^TG1\./, ''))))); if (d.v !== 1) return false; const rev = max(this.data.rev, d.rev | 0) + 1; this.data = this.merge(d); this.data.rev = rev; this.write(); return true; } catch (_) { return false; } }
};
