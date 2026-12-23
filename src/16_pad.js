/* ---------------------------------------------------------------
   CONTROLLER: built around the PS5 DualSense, happy with any standard pad
   Cross or L1 jumps. Circle, Square, L2, R1 or R2 slides. Options pauses. R3 looks forward.
   --------------------------------------------------------------- */
const GLY = {
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#8fb7ff"/></svg>', o: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6.6" stroke="#ff7d8c"/></svg>',
  s: '<svg viewBox="0 0 24 24"><path d="M6 6h12v12H6z" stroke="#ff9fe0"/></svg>', t: '<svg viewBox="0 0 24 24"><path d="M12 5l7 13H5z" stroke="#6fe6c0"/></svg>'
};
const Pad = {
  on: false, name: '', sony: true, idx: -1, lx: 0, ly: 0, rx: 0, ry: 0, was: [], b: [], lock: 0, held: false, last: 0, rep: 0, dir: '', seen: 0, wiz: null, lastR: 0,
  /** Everything the browser admits to. `why` records what stood in the way: '' nothing, 'old' browser, or a 'blocked' window. */
  list() { try { if (!navigator.getGamepads) { this.why = 'old'; return []; } this.why = ''; return [...navigator.getGamepads()].filter(g => g && g.connected !== false && g.buttons.length > 3); } catch (_) { this.why = 'blocked'; return []; } },
  rest: {}, restB: {}, why: '',
  /** Is this one really in use? A button down, or a stick away from where it was resting. PCs often list gadgets that only look like controllers, some with a stuck axis. */
busy(g) {
    const n = g.index, r = this.rest[n] || (this.rest[n] = [...g.axes]), rb = this.restB[n] || (this.restB[n] = g.mapping === 'standard' || this.isSony(g) ? [] : g.buttons.map(b => b.pressed)); let m = false;
    g.buttons.forEach((b, i) => { if (!b.pressed) rb[i] = false; else if (!rb[i]) m = true; }); g.axes.forEach((v, i) => { if (abs(v) < .2) r[i] = 0; else if (i < 4 && abs(v) > .5 && abs(v - (r[i] || 0)) > .3) m = true; }); return m;
  },
  /** Whichever is in use, a PlayStation one first. */
  choose(all) {
    const live = all.filter(q => this.busy(q)), std = q => q.mapping === 'standard'; let g = all.find(q => q.index === this.idx); const sony = live.find(this.isSony);
    if (sony && !(g && live.includes(g) && this.isSony(g))) g = sony; else if (live.length && !live.includes(g)) g = live.find(std) || live[0]; return g || all.find(this.isSony) || all.find(std) || all[0];
  },
  title: g => /dualsense|0ce6|0df2/i.test(g.id) ? 'PS5 controller' : /wireless controller|054c|playstation|dualshock/i.test(g.id) ? 'PlayStation controller' : /xbox|xinput|045e/i.test(g.id) ? 'Xbox-style controller' : 'Controller',
  isSony: g => /054c|dualsense|dualshock|sony|playstation|^wireless controller/i.test(g.id),
  init() {
    try { addEventListener('gamepadconnected', e => { const g = e.gamepad; delete this.rest[g.index]; delete this.restB[g.index]; if (this.idx < 0 || this.isSony(g)) this.meet(g); }); addEventListener('gamepaddisconnected', e => { delete this.rest[e.gamepad.index]; if (e.gamepad.index === this.idx) this.lost(); }); } catch (_) { /* no controller support here */ }
    addEventListener('pointerdown', e => { Awake.arm(); if (e.pointerType !== 'mouse') this.use(false); try { window.focus(); } catch (_) { /* fine */ } }, { capture: true, passive: true });
  },
  meet(g) { this.idx = g.index; this.sony = !/xbox|045e|xinput|8bitdo|nintendo|057e/i.test(g.id); this.name = this.title(g); UI.toast(`${this.name} connected`); },
  lost() { this.idx = -1; if (!this.on) return; this.use(false); UI.toast('Controller disconnected'); Game.pause(); },
  use(v) { if (this.on === v) return; this.on = v; UI.app.classList.toggle('pad', v); if (v) { UI.app.classList.remove('kbd'); UI.app.classList.toggle('sony', this.sony); setTimeout(() => { if (!this.on) return; const q = Save.data.set.sfx + Save.data.set.music > 0 && (!Snd.c || Snd.c.state !== 'running'), z = Save.data.set.awake && Awake.blocked; if (q || z) UI.toast(PC ? 'Click the game once ' + (q ? 'to turn on sound' : 'to keep the display awake') : 'Tap the screen once ' + (q ? 'for sound and smooth play' : 'to keep it from locking'), 5); }, 1200); if (UI.cur !== 'play') UI.focus(UI.cur); } else if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); UI.prompts(); },
  glyph(k) { return `<i class="gly">${this.sony ? GLY[k] : { x: 'A', o: 'B', s: 'X', t: 'Y' }[k]}</i>`; },

  /** Button numbers and stick axes for this pad: your own setup, the web standard, or a raw Sony layout. */
  layout(g) {
    const c = Save.data.pad; if (c) return c; const std = { x: [0], o: [1], s: [2], t: [3], l1: [4], r1: [5], l2: [6], r2: [7], opt: [9], r3: [11], up: [12], down: [13], left: [14], right: [15], rx: 2, ry: 3, sx: 1, sy: 1 };
    if (g.mapping === 'standard' || !this.isSony(g) || /android/i.test(navigator.userAgent)) return std;
    if (g.axes.length === 8) return { ...std, t: [2], s: [3], r3: [12], up: [], down: [], left: [], right: [], rx: 3, ry: 4, hat: [6, 7] };      // how Linux numbers it
    const d = g.axes.length < 10 && g.buttons.length > 16 ? g.buttons.length - 4 : 99;                                                          // straight from the USB report: Square comes first, D-pad last or on a tenth axis
    return { ...std, s: [0], x: [1], o: [2], t: [3], rx: 2, ry: 5, hat1: 9, up: [d], down: [d + 1], left: [d + 2], right: [d + 3] };
  },
  poll(dt) {
    Awake.hold(this.on && Save.data.set.awake && !document.hidden && performance.now() - this.last < 15e4); const all = this.list(); this.seen = all.length; if (UI.check) UI.checkTick(all); if (!all.length) { this.lx = this.ly = this.rx = this.ry = 0; if (this.idx >= 0 && this.on) this.lost(); return; }
    const g = this.choose(all); if (g.index !== this.idx) this.meet(g); this.g = g; const rest = this.rest[g.index] || [];
    const L = this.layout(g), ax = i => { const v = g.axes[i]; return typeof v !== 'number' || !isFinite(v) || (abs(rest[i] || 0) > .4 && abs(v - rest[i]) < .12) ? 0 : v; }, stick = (x, y, z) => { const m = hypot(x, y); if (m < z) return [0, 0]; const k = min(1, (m - z) / (.96 - z)) / m; return [x * k, y * k]; }, stuck = this.restB[g.index] || [], raw = i => { const b = g.buttons[i]; return !!b && !stuck[i] && (b.pressed || b.value > .35); };
    [this.lx, this.ly] = stick(ax(0), -ax(1), .13); [this.rx, this.ry] = stick(ax(L.rx) * (L.sx || 1), ax(L.ry) * (L.sy || 1), .11);
    const B = {}; for (const k of ['x', 'o', 's', 't', 'l1', 'r1', 'l2', 'r2', 'opt', 'r3', 'up', 'down', 'left', 'right']) B[k] = (L[k] || []).some(raw);
    if (L.hat) { const x = ax(L.hat[0]), y = ax(L.hat[1]); if (x < -.5) B.left = true; if (x > .5) B.right = true; if (y < -.5) B.up = true; if (y > .5) B.down = true; }
    if (L.hat1 !== undefined && g.axes.length > L.hat1) { const h = ax(L.hat1); if (h <= 1.01) { const a = round((h + 1) * 3.5); if ([7, 0, 1].includes(a)) B.up = true; if ([1, 2, 3].includes(a)) B.right = true; if ([3, 4, 5].includes(a)) B.down = true; if ([5, 6, 7].includes(a)) B.left = true; } }
    const any = this.lx || this.ly || abs(this.rx) + abs(this.ry) > .3 || Object.values(B).some(Boolean) || g.buttons.some((b, i) => b.pressed && !stuck[i]); if (any) this.last = performance.now(); if (any && !this.on) { this.use(true); this.lock = .15; Snd.wake(); }
    if (B.left || B.right || B.up || B.down) if (UI.cur === 'play') { const x = (B.right ? 1 : 0) - (B.left ? 1 : 0), y = (B.up ? 1 : 0) - (B.down ? 1 : 0), l = hypot(x, y) || 1; if (!this.lx && !this.ly) { this.lx = x / l; this.ly = y / l; } }
    const p = this.b, hit = k => B[k] && !p[k]; this.b = B; if (this.wiz) { this.wizard(g, p); return; } if (UI.check) { if (hit('opt')) UI.options(); return; } if (this.lock > 0) { this.lock -= dt; return; } if (!this.on) return;
    if (UI.cur === 'play') {
      if (hit('x') || hit('l1')) Input.jumpBuf = .16; if (hit('opt')) { Game.pause(); return; } if (hit('r3')) { Cam.turnTo = P.yaw; Input.camIdle = 9; }
    } else if (UI.cur !== 'boot') {
      const st = abs(this.lx) > .55 || abs(this.ly) > .55 ? (abs(this.lx) > abs(this.ly) ? (this.lx > 0 ? 'right' : 'left') : (this.ly > 0 ? 'up' : 'down')) : '', d = B.up ? 'up' : B.down ? 'down' : B.left ? 'left' : B.right ? 'right' : st;
      if (this.held && d) { /* still holding the stick from play: wait until it centres */ } else if (!d) { this.dir = ''; this.rep = 0; this.held = false; } else { if (d !== this.dir) { this.dir = d; this.rep = .36; this.go(d); } else if ((this.rep -= dt) <= 0) { this.rep = .13; this.go(d); } }
      if (abs(this.ry) > .15) { const s = $(UI.cur).querySelector('.scroll'); if (s) s.scrollTop += this.ry * 900 * dt; }
      if (hit('x')) { const f = document.activeElement, s = $(UI.cur); if (f && s.contains(f) && f.tagName === 'BUTTON' && !f.disabled) f.click(); else UI.focus(UI.cur); }
      else if (hit('o')) UI.goBack(); else if (hit('t') && UI.cur === 'level') UI.act('reroll'); else if (hit('opt') && UI.cur === 'pause') Game.resume(); else if ((hit('l1') || hit('r1')) && UI.cur === 'shop') { const t = ['socks', 'weapons', 'items']; UI.tab = t[(t.indexOf(UI.tab) + (B.r1 ? 1 : 2)) % 3]; UI.shop(); }
    }
  },
  go(d) { UI.nav(d === 'right' ? 1 : d === 'left' ? -1 : 0, d === 'down' ? 1 : d === 'up' ? -1 : 0); },
  get slide() { const b = this.b; return this.on && !!(b.o || b.s || b.l2 || b.r1 || b.r2); }, get jump() { const b = this.b; return this.on && !!(b.x || b.l1); },
  rumble(ms) { if (!this.on || !Save.data.set.vibe || !this.g) return; const t = performance.now(); if (t - this.lastR < 45 && ms < 100) return; this.lastR = t; try { const a = this.g.vibrationActuator || (this.g.hapticActuators && this.g.hapticActuators[0]); if (!a) return; const k = clamp01(ms / 130), p = a.playEffect ? a.playEffect('dual-rumble', { startDelay: 0, duration: 60 + ms * 1.4, weakMagnitude: .25 + k * .7, strongMagnitude: k }) : a.pulse && a.pulse(.25 + k * .75, 60 + ms * 1.4); if (p && p.catch) p.catch(() => {}); } catch (_) { /* rumble is a bonus */ } },

  /* ---------- teach the game an unusual layout ---------- */
  steps: [['x', 'Press the button you want for Jump'], ['o', 'Press the button you want for Slide'], ['opt', 'Press the button you want for Pause'], ['rx', 'Push the right stick to the RIGHT and hold it'], ['ry', 'Push the right stick DOWN and hold it']],
  startWizard() { this.wiz = { i: 0, c: { x: [], o: [], s: [], t: [], l1: [], r1: [], l2: [], r2: [], opt: [], r3: [], up: [12], down: [13], left: [14], right: [15], rx: 2, ry: 3, sx: 1, sy: 1 }, wait: true, base: this.g ? [...this.g.axes] : [] }; UI.wizard(); },
  wizard(g) {
    const w = this.wiz, k = this.steps[w.i][0], hot = g.buttons.findIndex(b => b.pressed || b.value > .5), far = g.axes.findIndex((v, i) => i > 1 && abs(v - (w.base[i] || 0)) > .6 && abs(v) <= 1.01);
    if (w.wait) { if (hot < 0 && far < 0 && !g.axes.some((v, i) => i > 1 && abs(v - (w.base[i] || 0)) > .3)) w.wait = false; return; }
    if (k === 'rx' || k === 'ry') { if (far < 0 || (k === 'ry' && far === w.c.rx)) return; w.c[k] = far; w.c[k === 'rx' ? 'sx' : 'sy'] = sign(g.axes[far] - (w.base[far] || 0)); } else { if (hot < 0) return; if (Object.values(w.c).some(v => Array.isArray(v) && v.length === 1 && v[0] === hot && v !== w.c.up && v !== w.c.down && v !== w.c.left && v !== w.c.right)) return; w.c[k] = [hot]; for (const q of ['up', 'down', 'left', 'right']) if (w.c[q][0] === hot) w.c[q] = []; }
    Sfx.play('card', .8); this.rumble(40); w.i++; w.wait = true; if (w.i >= this.steps.length) { Save.data.pad = w.c; Save.write(); this.wiz = null; this.lock = .4; UI.toast('Controller saved'); UI.options(); } else UI.wizard();
  }
};
