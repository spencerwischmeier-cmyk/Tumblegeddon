/* ---------------------------------------------------------------
   INTERFACE: run display, menus, cards. Everything works by touch, keys or controller.
   --------------------------------------------------------------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** One picture out of the icon sheet. */
const ico = id => { Icons.finish(); const i = Icons.at[id] | 0; return `<i class="ico" style="background-position:${(i % Icons.C / (Icons.C - 1) * 100).toFixed(2)}% ${((i / Icons.C | 0) / (Icons.R - 1) * 100).toFixed(2)}%"></i>`; };
const FULL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>', UNFULL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
const MAPBG = { quilt: 'background:conic-gradient(#57b873 25%,#bfd04f 0 50%,#46ad87 0 75%,#f7c95a 0) 0 0/30px 30px', denim: 'background:repeating-linear-gradient(45deg,#365793 0 5px,#4a70ae 0 10px)', flannel: 'background:repeating-linear-gradient(0deg,#4a142077 0 9px,#0000 0 24px),repeating-linear-gradient(90deg,#4a142077 0 9px,#0000 0 24px),#b8303c' };
const UI = {
  screens: ['boot', 'menu', 'setup', 'shop', 'options', 'level', 'prize', 'deal', 'pause', 'results'], cur: 'boot', back: null, cache: {}, bt: 0, hintT: 0, tab: 'weapons', mt: 0,
  init() {
    this.app = $('app'); this.app.classList.toggle('pc', PC); this.e = {}; for (const id of ['hud', 'xpbar', 'hp', 'lv', 'coins', 'kills', 'slots', 'bag', 'face', 'clock', 'cyc', 'boss', 'spd', 'banner', 'hint', 'hurt', 'low', 'fps', 'map', 'mini', 'speed']) this.e[id] = $(id);
    this.xpI = this.e.xpbar.firstElementChild; this.hpB = this.e.hp.querySelector('b'); this.coB = this.e.coins.querySelector('b'); this.kiB = this.e.kills.querySelector('b'); this.cycI = this.e.cyc.querySelector('i'); this.cycS = [...this.e.cyc.querySelectorAll('s')]; this.spI = this.e.spd.querySelector('i'); this.spB = this.e.spd.querySelector('b'); this.bossB = this.e.boss.querySelector('b'); this.bossI = this.e.boss.querySelectorAll('p i,p u'); this.bossF = this.e.boss.querySelector('span'); this.mc = this.e.mini.getContext('2d');
    $('btnPause').addEventListener('click', () => Game.pause());
    this.app.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; Snd.wake(); const [a, ...r] = b.dataset.do.split(':'); this.act(a, r.join(':'), b); });
    this.app.addEventListener('focusin', e => { const k = e.target.dataset && e.target.dataset.do; if (k && k.startsWith('what:')) this.what(k.slice(5)); });
    for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, () => Snd.wake(), { capture: true, passive: true });
    this.app.classList.toggle('swap', Save.data.set.swap);
  },
  /** One rule for every screen: phones keep their size, tablets, laptops and full-screen monitors scale everything up together. */
  fit(w, h) {
    const s = min(w, h), u = s < 480 ? clamp(s / 390, .84, 1.12) : clamp(s / 640, 1.12, 5), k = Save.data.set.hud || 1; this.k = u; this.app.style.setProperty('--p', u.toFixed(3) + 'px'); this.e.hud.style.setProperty('--p', (u * k).toFixed(3) + 'px'); $('joyBase').style.setProperty('--p', (u * k).toFixed(3) + 'px');
    const c = this.app.classList; c.toggle('land', this.wideHud = w > h); c.toggle('short', h < 480); const n = clamp(round(98 * u * k * (w > h && h >= 480 ? 1.26 : 1) * min(2.5, devicePixelRatio || 1)), 120, 420); if (this.e.mini.width !== n) this.e.mini.width = this.e.mini.height = n; if (this.cur === 'shop' && this.wide !== w) this.shop(); if (this.cur === 'level') this.oneLine(); this.stage(); this.wide = w;
  },
  show(id) {
    for (const s of this.screens) $(s).classList.toggle('hide', s !== id); this.cur = id || 'play'; this.check = false; const live = Game.run && ['play', 'level', 'prize', 'deal', 'pause'].includes(this.cur); this.e.hud.classList.toggle('hide', !live); if (!live) { this.e.low.classList.remove('on'); this.cache.low = false; }      // no red edges once the run is over
    this.app.classList.toggle('cover', !!id); Input.enabled = this.cur === 'play' && Game.state === 'play'; if (!Input.enabled) Input.reset(); this.at = performance.now(); Pad.held = true; Pad.lock = ['level', 'prize', 'deal'].includes(id) ? .6 : .12; if (id) this.focus(id); this.prompts(); this.stage();
  },
  /** The stretch of screen between the top and bottom parts of the menu. That is where the sock stands. */
  gap: null,
  stage() {
    const q = { menu: ['.logo', '.col', 15], setup: ['.top', '.info', 4] }[this.cur]; if (!q) return; const s = $(this.cur), a = s.querySelector(q[0]), b = s.querySelector(q[1]); if (!a || !b) return;
    const y0 = a.getBoundingClientRect().bottom + q[2] * this.k, y1 = b.getBoundingClientRect().top - 6 * this.k; this.gap = [y0 / Gfx.h, max(y1, y0 + 90) / Gfx.h];
  },
  /** Give controllers and keyboards somewhere to start. */
  focus(id) { if (!this.app.classList.contains('pad') && !this.app.classList.contains('kbd')) return; const f = $(id).querySelector('[data-first]') || $(id).querySelector('button:not([disabled])'); if (f) f.focus({ preventScroll: true }); },
  /** What the controller buttons do right now, in a strip along the bottom. */
  prompts() {
    const e = $('prompts'), g = k => Pad.glyph(k), c = this.cur; if (this.check && Pad.on) { e.innerHTML = '<span>Press Options when you are done.</span>'; return; } if (!Pad.on || Pad.wiz || c === 'boot') { e.innerHTML = PC && !Pad.on && c === 'menu' ? '<span>Controller: press any button on it. Keyboard: WASD, Space and Shift.</span>' : ''; return; }
    e.innerHTML = c === 'play' ? '' : c === 'level' ? `${g('x')}Take it ${g('t')}Shuffle` : c === 'prize' ? `${g('x')}Nice` : c === 'shop' ? `${g('x')}Unlock ${g('o')}Back <b>L1 R1</b>Tabs` : c === 'menu' ? `${g('x')}Select` : `${g('x')}Select ${g('o')}${c === 'pause' ? 'Resume' : c === 'deal' ? 'Walk away' : c === 'results' ? 'Menu' : 'Back'}`;
  },
  toast(t, s = 2.6) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), s * 1000); },
  howto() { const [h, l] = App.steps(); $('options').innerHTML = `<div class="top"><button class="btn sm" data-do="menu" data-back data-first>Back</button><h2>Install the game</h2></div><div class="scroll"><div class="wrap"><div class="lab ckc"><b>${h}</b><ol>${l.map(x => `<li>${x}</li>`).join('')}</ol><p>It gets its own icon, fills the screen and plays without a connection.</p></div></div></div>`; this.show('options'); },
  /** Shows live what the browser reports, so a missing controller can explain itself. */
  check: false, ck: '',
  padcheck() { $('options').innerHTML = `<div class="top"><button class="btn sm" data-do="ckback" data-back data-first>Back</button><h2>Controller check</h2></div><div class="scroll"><div class="wrap" id="ck"></div></div>`; this.show('options'); this.check = true; this.ck = null; this.prompts(); this.checkTick(Pad.list()); },
  checkTick(all) {
    const key = Pad.why + '|' + all.map(g => [g.index, g.id, g.mapping, g.buttons.length, g.axes.length, g.index === Pad.idx].join()).join('|');
    if (key !== this.ck) { this.ck = key; $('ck').innerHTML = all.length ? all.map((g, n) => this.padCard(g, n)).join('') : this.padHelp(); }
    all.forEach((g, n) => {
      const c = $('ck').children[n]; if (!c) return; c.querySelectorAll('.lts i').forEach((e, i) => { const b = g.buttons[i]; e.classList.toggle('on', !!b && (b.pressed || b.value > .35)); });
      const L = Pad.layout(g), d = c.querySelectorAll('.stk i'); [[0, 1], [L.rx, L.ry]].forEach(([x, y], i) => { if (d[i]) d[i].style.transform = `translate(${clamp(g.axes[x] || 0, -1, 1) * 17}px,${clamp(g.axes[y] || 0, -1, 1) * 17}px)`; });
    });
  },
  padCard(g) {
    const std = g.mapping === 'standard', nm = std ? [GLY.x, GLY.o, GLY.s, GLY.t, 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'Up', 'Down', 'Left', 'Right', 'PS', 'Pad'] : [];
    return `<div class="lab ckc"><b>${Pad.title(g)}${g.index === Pad.idx ? ', in use' : ''}</b><p>${std ? 'Press the buttons. Each one should light up here.' : 'The browser gives this one its own button order. Press the buttons, and if the game gets them wrong, use Set up in Options.'}</p><div class="lts">${g.buttons.map((_, i) => `<i>${nm[i] || i + 1}</i>`).join('')}</div><div class="stk"><span><i></i></span><span><i></i></span><small>${esc(g.id)}</small></div></div>`;
  },
  padHelp() {
    const [h, t, l] = Pad.why === 'blocked' ? ['This window is blocking controllers', 'The page around the game does not let it read them.', ['Open the game in its own browser tab.', 'Or open the downloaded game file in Chrome or Edge.']]
      : Pad.why === 'old' ? ['This browser cannot read controllers', 'The game needs one that can.', [PC ? 'Open the game in Chrome or Edge.' : 'Open the game in Safari or Chrome.']]
      : ['Your browser reports no controller yet', 'Click the game, then press any button on the controller. Browsers keep it hidden until you do.', PC ? ['Plug it in with a USB-C cable that carries data. Some cables only charge.', 'On Bluetooth, pair it with this PC: hold Create and the PS button until the light bar blinks.', 'Close Steam, DS4Windows and other controller apps. They can take it over.', 'Use an up-to-date Chrome or Edge.'] : ['Pair it in your phone settings: hold Create and the PS button until the light bar blinks.', 'Tap the game once, then press a button.', 'Open the game in Safari or Chrome, not inside another app.']];
    return `<div class="lab ckc"><b>${h}</b><p>${PC ? t : t.replace('Click', 'Tap')}</p><p>${Pad.why ? 'What to do:' : 'Still nothing?'}</p><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
  },
  wizard() { const w = Pad.wiz; $('options').innerHTML = `<div class="top"><h2>Set up controller</h2></div><div class="lab wiz"><p>Step ${w.i + 1} of ${Pad.steps.length}</p><h2>${Pad.steps[w.i][1]}</h2><button class="btn sm" data-do="wizstop">Cancel</button></div>`; this.show('options'); },
  set(k, v, f) { if (this.cache[k] !== v) { this.cache[k] = v; f(v); } },

  /* ---------- screens ---------- */
  tokens() { return `<span class="chip"><i class="tok"></i>${Save.data.tokens}</span>`; },
  /** The full screen button, or on an iPhone the way to get there. */
  fullBtn(c = 'btn sm sq') { return App.canFull ? `<button class="${c}" data-do="full" aria-label="${App.full ? 'Leave full screen' : 'Full screen'}" title="${App.full ? 'Leave full screen' : 'Full screen'}">${App.full ? UNFULL : FULL}</button>` : ''; },
  menu() {
    const k = Resume.kept, d = Save.data, b = d.best.filter(Boolean).sort((a, c) => c.t - a.t)[0];
    $('menu').innerHTML = `<div class="L"><div class="hd">${this.tokens()}${b ? `<span class="best">Best run ${mmss(b.t)}<em>, ${fmt(b.kills)} knockouts</em></span>` : ''}<span class="apps">${SITE && !App.installed ? '<button class="btn sm" data-do="install">Install</button>' : ''}${SITE ? '<button class="btn sm" data-do="share">Share</button>' : ''}${this.fullBtn()}</span></div><div class="logo"><span>Tumble</span><span>geddon</span></div></div>
      <div class="col">${k ? `<button class="btn go" data-do="cont" data-first>Continue<small>${k.t < FINAL ? `${mmss(FINAL - k.t)} left` : 'Final spin'}, level ${k.level}</small></button><button class="btn" data-do="setup">New run</button>` : '<button class="btn go" data-do="setup" data-first>Play</button>'}<div class="row"><button class="btn tl" data-do="shop">Laundromat</button><button class="btn" data-do="options">Options</button></div></div>`; this.show('menu');
  },
  setup() {
    const d = Save.data, h = HEROES[d.hero], own = d.heroes.includes(d.hero), w = WEAPONS[h.weapon], L = LEVELS[d.level], ok = d.level === 0 || d.beat[d.level - 1];
    $('setup').innerHTML = `<div class="top"><button class="btn sm" data-do="menu" data-back>Back</button><h2>Pick a sock</h2>${this.tokens()}</div>
      <div class="lab info"><div class="n">${h.name}</div><div class="t">${h.role}, ${h.hp} health</div><p><b>Starts with ${w.name}.</b> ${w.desc}</p><p><b>${h.pass}:</b> ${h.passD}.</p><p class="m${ok ? '' : ' lk'}">${ok ? `<b>${L.name}:</b> ${L.blurb}` : `<b>${L.name} is locked.</b> Beat The Agitator on ${LEVELS[d.level - 1].name} to open it.`}</p></div>
      <div class="R"><div class="pickr">${Object.entries(HEROES).sort((a, b) => a[1].price - b[1].price).map(([k, v]) => { const has = d.heroes.includes(k); return `<button data-do="hero:${k}" aria-label="${v.name}" class="${k === d.hero ? 'sel ' : ''}${has ? '' : 'lock'}">${ico('h_' + k)}${has ? '' : `<span><i class="tok"></i>${v.price}</span>`}</button>`; }).join('')}</div>
      <div class="maps">${LEVELS.map((l, i) => { const o = i === 0 || d.beat[i - 1]; return `<button data-do="map:${i}" class="${i === d.level ? 'sel ' : ''}${o ? '' : 'lock'}" style="${MAPBG[l.id]}">${l.name}<small>${o ? `${l.cycle}${l.pay > 1 ? `, x${l.pay} tokens` : ''}` : 'Locked'}</small></button>`; }).join('')}</div>
      ${own ? `<button class="btn go" data-do="start" data-first ${ok ? '' : 'disabled'}>Start the cycle</button>` : `<button class="btn pri" data-do="buyhero:${d.hero}" data-first ${d.tokens >= h.price ? '' : 'disabled'}><i class="tok"></i>${d.tokens >= h.price ? `Unlock for ${h.price}` : `Needs ${h.price - d.tokens} more tokens`}</button>`}</div>`;
    this.show('setup');
  },
  shop() {
    const d = Save.data, T1 = this.tab, W = this.app.clientWidth / this.k, H = this.app.clientHeight / this.k, tall = W > 620 && H > 430;
    const card = (ic, f, name, sub, desc, own, price, act) => `<div class="lab good ${own ? 'has' : ''}"><div class="im ${f}">${ico(ic)}</div><div class="tx"><b>${name}</b><small>${sub}</small><p>${desc}</p></div><span class="own"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l5 5L19 7"/></svg><i>Unlocked</i></span>${own ? '' : `<button class="btn sm pri" data-do="${act}" ${d.tokens >= price ? '' : 'disabled'} aria-label="Unlock ${name} for ${price} tokens"><i class="tok"></i>${price}</button>`}</div>`;
    const sets = { socks: Object.entries(HEROES).map(([k, h]) => [h.price, d.heroes.includes(k), () => card('h_' + k, 'f0', h.name, h.role, `${WEAPONS[h.weapon].name}. ${h.passD}.`, d.heroes.includes(k), h.price, 'buyhero:' + k)]), weapons: WID.map(k => [WPRICE[k] || 0, d.weapons.includes(k), () => card('w_' + k, 'f0', WEAPONS[k].name, WEAPONS[k].kind, WEAPONS[k].desc, d.weapons.includes(k), WPRICE[k], 'buyw:' + k)]), items: IID.map(k => [ITEMS[k].price || 0, d.items.includes(k), () => card('i_' + k, 'f' + ITEMS[k].r, ITEMS[k].name, RAR[ITEMS[k].r].name, ITEMS[k].d + '.', d.items.includes(k), ITEMS[k].price, 'buyi:' + k)]) };
    const g = sets[T1], list = [...g.filter(x => !x[1]).sort((a, b) => a[0] - b[0]), ...g.filter(x => x[1])], sc = $('shop').querySelector('.scroll'), y = sc && this.cur === 'shop' && this.lastTab === T1 ? sc.scrollTop : 0; this.lastTab = T1;
    const inner = min(W, H * 2.22) - 32, n = tall ? max(3, T1 === 'items' ? floor(inner / 172) : T1 === 'weapons' ? min(4, floor(inner / 190)) : inner > 1000 ? 5 : inner > 720 ? 4 : 3) : max(1, floor(inner / 330)), im = T1 === 'socks' ? min(190, H - 400) : 116;
    $('shop').innerHTML = `<div class="top"><button class="btn sm" data-do="menu" data-back>Back</button><h2>Laundromat</h2>${this.tokens()}</div><div class="tabs">${[['socks', 'Socks'], ['weapons', 'Weapons'], ['items', 'Items']].map(([k, m]) => `<button class="btn sm ${T1 === k ? 'on' : ''}" data-do="tab:${k}" ${T1 === k ? 'data-first' : ''}>${m}<small>${sets[k].filter(x => x[1]).length} of ${sets[k].length}</small></button>`).join('')}</div><div class="scroll">${T1 === 'items' ? '<p class="tip">Washers hand these out. Extra copies stack.</p>' : ''}<div class="grid ${T1 === 'items' && !tall ? 'mini ' : ''}${tall ? T1 === 'weapons' ? (inner / n < 250 ? 'duo slim' : 'duo') : 'tall' : ''}" style="--n:${n};--im:${round(max(84, im) * this.k)}px;max-width:${tall ? round(n * (T1 === 'items' ? 214 : 268) * this.k) + 'px' : 'none'}">${list.map(x => x[2]()).join('')}</div></div>`;
    this.show('shop'); $('shop').querySelector('.scroll').scrollTop = y;
  },
  options(from) {
    if (from) this.back = from; const s = Save.data.set, seg = (k, o) => `<div class="seg${o.length > 4 ? ' many' : ''}">${o.map(([v, n]) => `<button data-do="opt:${k}:${v}" class="${String(s[k]) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`, row = (n, sub, k, o) => `<div class="lab opt"><label>${n}${sub ? `<small>${sub}</small>` : ''}</label>${seg(k, o)}</div>`, yn = [[true, 'On'], [false, 'Off']], sc = $('options').querySelector('.scroll'), y = sc && this.cur === 'options' ? sc.scrollTop : 0;
    const ctl = `<div class="lab opt"><label>Controller<small>${Pad.seen ? `${Pad.name || 'Controller'} connected.` : Pad.why === 'blocked' ? 'This window blocks controllers.' : 'None seen yet. Press any button on it.'} ${Pad.sony ? 'Cross jumps, Circle or R2 slides, Options pauses, R3 looks ahead.' : 'A jumps, B or RT slides, Menu pauses, RS looks ahead.'}${Save.data.pad ? ' Using your own layout.' : ''}</small></label><button class="btn sm" data-do="ck">Check</button>${Pad.seen ? '<button class="btn sm" data-do="wiz">Set up</button>' : ''}${Save.data.pad ? '<button class="btn sm" data-do="wizclear">Reset</button>' : ''}</div>${row('Keep screen on', 'While you play with a controller', 'awake', yn)}`;
    $('options').innerHTML = `<div class="top"><button class="btn sm" data-do="optback" data-back data-first>Back</button><h2>Options</h2><claude-share hidden><button class="btn sm">Share</button></claude-share></div><div class="scroll"><div class="wrap">
      ${Pad.seen ? ctl : ''}
      ${row('Sound effects', '', 'sfx', [[0, 'Off'], [.4, 'Low'], [.8, 'Mid'], [1.15, 'High']])}${row('Music', '', 'music', [[0, 'Off'], [.3, 'Low'], [.55, 'Mid'], [.9, 'High']])}${APPLE ? row('Sound with ringer off', 'Pauses music from other apps', 'loud', yn) : ''}
      ${row('Camera follow', 'Turns the view as you steer', 'assist', [[0, 'Off'], [1.1, 'Normal'], [1.9, 'Strong']])}${row('Camera speed', '', 'sens', [[.6, 'Slow'], [1, 'Normal'], [1.5, 'Fast'], [2.1, 'Wild']])}${row('Flip camera up and down', '', 'invert', yn)}
      ${row('Left-handed buttons', 'Swaps the stick and the buttons', 'swap', yn)}${row('Screen shake', '', 'shake', [[0, 'Off'], [.5, 'Light'], [1, 'Normal']])}${row('Damage numbers', '', 'nums', yn)}${row('Vibration', '', 'vibe', yn)}
      ${App.canFull ? row('Full screen', PC ? 'Press F any time to switch' : 'Fills the screen while you play', 'full', yn) : SITE && !App.installed ? '<div class="lab opt"><label>Full screen<small>Add the game to your Home Screen and it fills the whole screen</small></label><button class="btn sm" data-do="install">Show me how</button></div>' : ''}${row('Display size', 'Health, map, buttons and numbers', 'hud', [[.85, 'Small'], [1, 'Normal'], [1.2, 'Large']])}
      ${row('Graphics', s.quality === 'auto' ? `Auto adjusts to your device. Right now: ${TIERS[Quality.tier].name}` : 'Auto adjusts to your device', 'quality', [['auto', 'Auto'], ['0', 'Low'], ['1', 'Medium'], ['2', 'High'], ['3', 'Ultra']])}${row('Frame rate', '60 runs cooler on 120 Hz screens', 'cap', [[true, '60'], [false, 'Max']])}${row('Show frame rate', '', 'fps', yn)}
      ${Pad.seen ? '' : ctl}
      <div class="lab opt blk"><label>Move your save<small>Copy this code to another device, or paste one here</small></label><textarea id="codebox" spellcheck="false" aria-label="Save code">${esc(Save.code())}</textarea><div class="row"><button class="btn sm" data-do="copy">Copy</button><button class="btn sm" data-do="paste">Load this code</button><span id="codemsg"></span></div></div></div></div>`; this.show('options'); $('options').querySelector('.scroll').scrollTop = y;
  },
  /** Your four weapons and four passives in a row. mark: { id: colour } puts an arrow on the ones a card would change. */
  strip(mark = {}) {
    const one = (a, p, c) => Array.from({ length: 4 }, (_, i) => { const w = a[i], m = w && mark[p + w.id]; return `<div class="${c}${i || !c ? '' : ' gap'}${w ? ' on' : ''}">${w ? `${ico(p + w.id)}<em>${w.lv}</em>` : ''}${m ? `<u style="--c:${m}"></u>` : ''}</div>`; }).join('');
    return `<div class="strip">${one(Arms.list, 'w_', '')}${one(Run.pas, 'p_', 'pv')}</div>`;
  },
  /** Every line on the cards stays one line: if the longest does not fit, all of them shrink a touch together. */
  oneLine() { const st = $('level').style; st.removeProperty('--dv'); let k = 1; for (const s of $('level').querySelectorAll('.dv span')) { const i = s.firstElementChild; k = min(k, s.clientWidth / (s.scrollWidth + max(0, i.scrollWidth - i.clientWidth))); } if (k < .99) st.setProperty('--dv', max(.8, k).toFixed(3)); },
  /** Level-up: three cards that say exactly what changes. */
  cards(list) {
    this.offer = list; const mark = {}; for (const o of list) if (o.k[1] === 'u') mark[(o.k[0] === 'w' ? 'w_' : 'p_') + o.id] = RAR[o.r].col;
    $('level').innerHTML = `<div class="hd"><h2>Level ${Run.level - Run.pending + 1}!</h2><p>${Run.pending > 1 ? `${Run.pending} upgrades waiting` : 'Pick one'}</p></div><div class="cards">${list.map((o, i) => {
      const fresh = o.k[1] === 'n', dv = Upgrades.diff(o); return `<button class="card" data-do="pick:${i}" ${i === 0 ? 'data-first' : ''}><span class="sw f${o.r}">${ico((o.k[0] === 'w' ? 'w_' : 'p_') + o.id)}<span class="rr">${RAR[o.r].name}</span></span><span class="tx"><b>${o.name}</b><span class="k">${fresh ? '<em>New</em>' : ''}${fresh ? (o.k[0] === 'w' ? 'Weapon' : 'Passive') : o.tag}</span>${o.k === 'wnew' ? `<span class="ds">${o.lines[0]}</span>` : ''}${dv.length ? `<span class="dv">${dv.map(([n, a, b]) => `<span><i>${n}</i><s>${a}</s><q>${b}</q></span>`).join('')}</span>` : ''}</span><kbd>${i + 1}</kbd></button>`;
    }).join('')}</div><div class="ft">${this.strip(mark)}<button class="btn sm" data-do="reroll" ${Run.rerolls > 0 ? '' : 'disabled'}>Shuffle (${Run.rerolls} left)</button></div>`; this.show('level'); this.oneLine();
  },
  prize(id) { const it = ITEMS[id], n = Run.items[id]; $('prize').innerHTML = `<div class="lab"><div class="im f${it.r}">${ico('i_' + id)}<span class="rr">${RAR[it.r].name}</span></div><h2>${it.name}${n > 1 ? ` x${n}` : ''}</h2><p>${it.d}</p><button class="btn go" data-do="keep" data-first>Nice</button></div>`; this.show('prize'); },
  deal(title, sub, opts, no) { this.deals = opts; $('deal').innerHTML = `<div class="lab"><h2>${title}</h2><p class="s">${sub}</p>${opts.map((o, i) => `<button class="dl${opts.length < 2 ? ' solo' : ''}" data-do="deal:${i}" ${i === 0 ? 'data-first' : ''}><b>${o.n}</b><span class="g">${o.g}</span>${o.w ? `<span class="w">${o.w}</span>` : ''}</button>`).join('')}<button class="btn" data-do="deal:-1" data-back>${no}</button></div>`; this.show('deal'); },
  /** Everything you carry, with what each part has done. */
  gear() {
    const tot = max(1, Arms.list.reduce((a, w) => a + w.dealt, 0) + Run.slideSrc.dealt), it = Object.entries(Run.items).filter(x => x[1] > 0), none = (n, w) => n < 4 ? `<div class="no">${4 - n} ${w} free</div>` : '';
    return `<h3>Weapons</h3><div class="wl">${Arms.list.map(w => `<div><span class="im">${ico('w_' + w.id)}<em>${w.lv}</em></span><span><b>${WEAPONS[w.id].name}</b><small>${round(w.dealt / tot * 100)}% of damage</small></span></div>`).join('')}${none(Arms.list.length, Arms.list.length === 3 ? 'slot' : 'slots')}</div>
      <h3>Passives</h3><div class="wl">${Run.pas.map(p => `<div><span class="im pv">${ico('p_' + p.id)}<em>${p.lv}</em></span><span><b>${PASSIVES[p.id].name}</b><small>${PASSIVES[p.id].f(p.v).replace(/ for every weapon|, for better rarities/, '')}</small></span></div>`).join('')}${none(Run.pas.length, Run.pas.length === 3 ? 'slot' : 'slots')}</div>
      ${it.length ? `<h3>Items</h3><div class="its">${it.map(([k, n]) => `<button data-do="what:${k}" title="${ITEMS[k].name}" aria-label="${ITEMS[k].name}${n > 1 ? `, ${n} of them` : ''}" style="--c:${RAR[ITEMS[k].r].col}">${ico('i_' + k)}${n > 1 ? `<em>${n}</em>` : ''}</button>`).join('')}</div><p class="wt" aria-live="polite">${Pad.on ? 'Pick' : PC ? 'Click' : 'Tap'} an item to see what it does.</p>` : ''}`;
  },
  /** Say what an item does, under the row it sits in. */
  what(k) { const s = $(this.cur), e = s && s.querySelector('.wt'), i = ITEMS[k], n = Run.items[k] || 1; if (!e || !i) return; e.innerHTML = `<b>${i.name}${n > 1 ? ` x${n}` : ''}.</b> ${i.d}.`; for (const b of s.querySelectorAll('.its button')) b.classList.toggle('on', b.dataset.do === 'what:' + k); if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); },
  pause() {
    const p = v => round(v * 100) + '%', st = [['Damage', p(S.dmg)], ['Attack speed', p(S.haste)], ['Extra projectiles', '+' + S.count], ['Size', p(S.size)], ['Crit chance', p(S.crit)], ['Crit damage', p(S.critD)], ['Luck', round(S.luck)], ['Move speed', p(S.move)], ['Pickup range', p(S.magnet)], ['Slide damage', p(S.slideDmg)], ['Max health', S.maxHp], ['Armor', round(S.armor)]]; if (S.dodge > 0) st.push(['Dodge chance', p(min(.6, S.dodge))]);
    $('pause').innerHTML = `<div class="lab"><h2>Paused</h2><div class="scroll"><div class="cols"><div>${this.gear()}</div><div><h3>Stats</h3><div class="st">${st.map(([a, b]) => `<span>${a}<b>${b}</b></span>`).join('')}</div></div></div></div><div class="foot"><button class="btn sm" data-do="quit">Give up</button><button class="btn sm" data-do="popt">Options</button><button class="btn go" data-do="resume" data-first data-back>Resume</button></div></div>`; this.show('pause');
  },
  results(r) {
    const src = [...Arms.list.map(w => [WEAPONS[w.id].name, w.dealt]), ['Slide tackles', Run.slideSrc.dealt]].filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), mx = src.length ? src[0][1] : 1;
    $('results').innerHTML = `<div class="lab"><h2>${r.title}</h2>${Run.quit || !Run.by ? '' : `<p class="by">Knocked out by: ${Run.by}</p>`}<div class="scroll"><div class="cols"><div><div class="big"><i class="tok"></i>+${r.tokens}</div><div class="st"><span>Time<b>${mmss(Run.t)}</b></span><span>Level<b>${Run.level}</b></span><span>Knockouts<b>${fmt(Run.kills)}</b></span><span>Damage<b>${fmt(Run.dmg)}</b></span><span>Bosses beaten<b>${Run.bosses}</b></span><span>Top speed<b>${round(P.top * 3.6)} km/h</b></span></div>${r.news.map(n => `<p class="new">${n}</p>`).join('')}${src.length ? '<h3>Damage by weapon</h3>' : ''}${src.map(([n, v]) => `<div class="dmg">${n}, ${fmt(v)}<i style="width:${max(3, v / mx * 100)}%"></i></div>`).join('')}</div><div>${this.gear()}</div></div></div><div class="foot"><button class="btn" data-do="menu" data-back>Menu</button>${SITE ? '<button class="btn" data-do="share:run">Share</button>' : ''}<button class="btn go" data-do="again" data-first>Go again</button></div></div>`; this.show('results');
  },

  act(a, v, el) {
    if (['pick', 'keep', 'deal'].includes(a) && performance.now() - this.at < 280 && !TEST) return;   // ignore a thumb that was still mashing Jump
    const d = Save.data, buy = (price, list, id) => { if (d.tokens < price || d[list].includes(id)) return false; d.tokens -= price; d[list].push(id); Save.write(); Sfx.play('buy', .9); return true; };
    if (!['pick', 'keep', 'buyhero', 'buyw', 'buyi', 'deal'].includes(a)) Sfx.play(/back|menu|resume/.test(a) ? 'back' : 'click', .8);
    switch (a) {
      case 'menu': if (Game.run) Game.toMenu(); else { Game.showHero(d.heroes.includes(d.hero) ? d.hero : (d.hero = 'tubbs')); this.menu(); } break;
      case 'setup': this.setup(); break; case 'shop': this.shop(); break; case 'options': this.options('menu'); break; case 'popt': this.options('pause'); break;
      case 'optback': if (this.back === 'pause') this.pause(); else this.menu(); break;
      case 'tab': this.tab = v; this.shop(); break; case 'what': this.what(v); break;
      case 'hero': d.hero = v; Game.showHero(v); Hero.wave = 1.2; Hero.jawT = .9; this.setup(); this.refocus(`hero:${v}`); break;
      case 'map': { d.level = +v; if (T.levelIdx !== d.level) Game.scene(d.level); this.setup(); this.refocus(`map:${v}`); break; }
      case 'cont': { const k = Resume.kept; if (!k) { this.menu(); break; } App.enter(); Game.begin(k.hero, k.lv, k); break; }
      case 'start': case 'again': App.enter(); Resume.bank(); if (!d.heroes.includes(d.hero)) d.hero = 'tubbs'; if (d.level && !d.beat[d.level - 1]) d.level = 0; Save.write(); Game.begin(d.hero, d.level); break;
      case 'buyhero': if (buy(HEROES[v].price, 'heroes', v)) { const w = HEROES[v].weapon; if (!d.weapons.includes(w)) d.weapons.push(w); d.hero = v; Save.write(); Game.showHero(v); Hero.wave = 2; Hero.jawT = 1.4; } this.cur === 'setup' ? this.setup() : this.shop(); break;
      case 'buyw': buy(WPRICE[v], 'weapons', v); this.shop(); break; case 'buyi': buy(ITEMS[v].price, 'items', v); this.shop(); break;
      case 'pick': Game.pick(this.offer[+v]); break; case 'reroll': if (Run.rerolls > 0) { Run.rerolls--; this.cards(Upgrades.roll()); } break;
      case 'keep': Sfx.play('card', .8); Game.resume(); break; case 'deal': Game.dealt(+v >= 0 ? this.deals[+v] : null); break;
      case 'resume': App.enter(); Game.resume(); break; case 'quit': if (el.dataset.sure) { Game.die(true); break; } el.dataset.sure = 1; el.textContent = 'Really?'; el.classList.add('pri'); setTimeout(() => { if (el.isConnected) { delete el.dataset.sure; el.textContent = 'Give up'; el.classList.remove('pri'); } }, 3000); break;
      case 'opt': { const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1); d.set[k] = x === 'true' ? true : x === 'false' ? false : k === 'quality' ? x : +x; Save.write(); Snd.levels(); this.app.classList.toggle('swap', d.set.swap); if (k === 'quality') Quality.choose(); if (k === 'hud') this.fit(Gfx.w, Gfx.h); if (k === 'full') App.goFull(d.set.full); if (k === 'vibe' && d.set.vibe) vibe(40); this.options(); this.refocus(`opt:${v}`); break; }
      case 'full': App.toggleFull(); break;
      case 'install': App.install(); break; case 'share': App.share(v === 'run' ? `I lasted ${mmss(Run.t)} in Tumblegeddon and knocked out ${fmt(Run.kills)} bits of angry laundry. Beat that:` : ''); break; case 'ck': this.padcheck(); break; case 'ckback': this.options(); break; case 'wiz': if (!Pad.seen) { this.toast('Connect a controller, then press any button on it'); break; } Pad.startWizard(); break; case 'wizstop': Pad.wiz = null; this.options(); break; case 'wizclear': d.pad = null; Save.write(); this.toast('Back to the standard layout'); this.options(); break;
      case 'copy': { const t = $('codebox'), ok = () => { $('codemsg').textContent = 'Copied'; }; t.value = Save.code(); t.select(); const p = navigator.clipboard && navigator.clipboard.writeText(t.value); if (p) p.then(ok, () => { $('codemsg').textContent = 'Select the text and copy it'; }); break; }
      case 'paste': { const ok = Save.fromCode($('codebox').value); if (ok) { this.options(); Snd.levels(); } $('codemsg').textContent = ok === 'all' ? 'Everything is unlocked' : ok ? 'Loaded' : 'That code did not work'; break; }
    }
  },
  refocus(k) { if (!this.app.classList.contains('pad') && !this.app.classList.contains('kbd')) return; const e = this.app.querySelector(`[data-do="${k}"]`); if (e) e.focus({ preventScroll: true }); },
  /** Move focus to the nearest button in a direction. */
  nav(dx, dy) {
    const s = $(this.cur); if (!s) return; const all = [...s.querySelectorAll(Pad.on ? 'button:not([disabled])' : 'button:not([disabled]),textarea')].filter(b => b.offsetParent), c = document.activeElement; if (!all.length) return; if (!s.contains(c) || !all.includes(c)) { this.focus(this.cur); return; }
    const r = c.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; let best = null, bs = 1e9;
    for (const b of all) { if (b === c) continue; const q = b.getBoundingClientRect(), ex = q.x + q.width / 2 - x, ey = q.y + q.height / 2 - y, al = ex * dx + ey * dy; if (al < 5) continue; const gap = dx ? max(0, abs(ey) - (q.height + r.height) / 2) : max(0, abs(ex) - (q.width + r.width) / 2), sc = al + gap * 3 + (dx ? abs(ey) : abs(ex)) * .3; if (sc < bs) { bs = sc; best = b; } }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); Sfx.play('tick', .8); }
  },
  key(e) {
    if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.tagName !== 'TEXTAREA' && App.canFull) { App.toggleFull(); return; }
    if (this.cur === 'play') { if (e.code === 'Escape' || e.code === 'KeyP') Game.pause(); return; }
    const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code]; if (e.target.tagName === 'TEXTAREA') return;
    if (m) { e.preventDefault(); this.app.classList.add('kbd'); this.nav(...m); } else if (/^Digit[123]$/.test(e.code) && this.cur === 'level') { const o = this.offer[+e.code[5] - 1]; if (o) Game.pick(o); } else if (e.code === 'Escape') this.goBack(); else if (e.code === 'KeyR' && this.cur === 'level') this.act('reroll');
  },
  goBack() { const b = $(this.cur) && $(this.cur).querySelector('[data-back]'); if (b) b.click(); },

  /* ---------- run display ---------- */
  hud(dt) {
    if (this.bt > 0) { this.bt -= dt; if (this.bt <= 0) { this.e.banner.classList.remove('on'); if (this.bq && this.bq.length) { const n = this.bq.shift(); this.banner(...n); } } }
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.e.hint.classList.remove('on'); }
    const E1 = this.e, left = FINAL - Run.t; this.set('xp', round(clamp01(Run.xp / Run.need) * 400) / 4, v => { this.xpI.style.transform = `translateX(${v - 100}%)`; });
    this.set('hp', round(clamp01(P.hp / S.maxHp) * 200) / 2, v => { E1.hp.style.setProperty('--k', v + '%'); }); this.set('hpt', ceil(max(0, P.hp)) * 1e6 + S.maxHp, () => { this.hpB.textContent = ceil(max(0, P.hp)) + '/' + S.maxHp; });
    const bump = e => { e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); }; this.set('fa', Hero.id, v => { E1.face.innerHTML = ico('h_' + v); E1.coins.firstElementChild.outerHTML = ico('u_coin'); E1.kills.firstElementChild.outerHTML = ico('u_foe'); });
    this.set('lv', Run.level * (this.wideHud ? 1 : -1), () => { E1.lv.textContent = (this.wideHud ? 'Level ' : 'Lv ') + Run.level; }); this.set('co', floor(Run.coins), v => { this.coB.textContent = v; bump(E1.coins); }); this.set('ki', Run.kills, v => { this.kiB.textContent = fmt(v); });
    this.set('ck', ceil(left), v => { E1.clock.textContent = v > 0 ? mmss(v) : '+' + mmss(-left); }); this.set('ckc', left <= 0 ? 'fin' : left < 31 ? 'hot' : '', v => { E1.clock.className = v; });
    this.set('cy', round(clamp01(Run.t / FINAL) * 100) / 100, v => { this.cycI.style.transform = `scaleX(${v})`; [.3, .6, 1].forEach((q, i) => this.cycS[i].classList.toggle('past', v >= q)); });
    const v = P.speed(), fast = P.slide && v > 11 || v > 16; this.set('spo', fast, x => { E1.spd.classList.toggle('on', x); }); if (fast) { this.set('spv', round(v * 3.6), x => { this.spB.textContent = x + ' km/h'; }); this.set('spk', round(clamp01(v / 38) * 40) / 40, x => { this.spI.style.transform = `scaleX(${x})`; }); }
    this.set('low', P.hp < S.maxHp * .3, v => { E1.low.classList.toggle('on', v); });
    this.mt -= dt; if (this.mt > 0) return; this.mt = .1;      // the rest is fine at ten times a second
    const sig = Arms.list.map(w => w.id + w.lv).join() + '|' + Run.pas.map(p => p.id + p.lv).join(); this.set('sl', sig, () => {
      const was = this.had || {}, now = {}, s = (a, p, c) => Array.from({ length: 4 }, (_, i) => { const w = a[i]; if (!w) return `<div class="${c}"></div>`; now[p + w.id] = w.lv; return `<div class="${c} on${was[p + w.id] === w.lv ? '' : ' fresh'}">${ico(p + w.id)}<em>${w.lv}</em></div>`; }).join(''); E1.slots.innerHTML = s(Arms.list, 'w_', '') + s(Run.pas, 'p_', 'pv'); this.had = now; });
    this.set('bg', Object.entries(Run.items).map(x => x.join('')).join(), () => { const l = Object.entries(Run.items).filter(x => x[1] > 0); E1.bag.innerHTML = l.slice(0, l.length > 20 ? 19 : 20).map(([k, n]) => `<span style="--c:${RAR[ITEMS[k].r].col}">${ico('i_' + k)}${n > 1 ? `<em>${n}</em>` : ''}</span>`).join('') + (l.length > 20 ? `<span class="mo">+${l.length - 19}</span>` : ''); });
    this.minimap();
  },
  banner(a, b = '', t = 2.3) { const e = this.e.banner; if (this.bt > .5 && e.children[0].textContent !== a) { (this.bq = this.bq || []).push([a, b, t]); if (this.bq.length > 2) this.bq.shift(); this.bt = min(this.bt, .6); return; } e.children[0].textContent = a; e.children[1].textContent = b; e.classList.add('on'); this.bt = t; },
  hint(t, s = 4.5) { this.e.hint.textContent = t; this.e.hint.classList.add('on'); this.hintT = s; },
  boss(b, k) { this.set('bv', !!b, v => this.e.boss.classList.toggle('hide', !v)); if (b) { this.set('bn', b.f.name, v => { this.bossB.textContent = v; this.bossF.innerHTML = ico('b_' + b.k); }); this.set('bk', round(clamp01(k) * 200) / 200, v => { for (const e of this.bossI) e.style.transform = `scaleX(${v})`; }); } },
  ouch(d) { const h = this.e.hurt; h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); h.style.filter = d > S.maxHp * .2 ? 'saturate(1.4)' : ''; },
  /** Paint the ground once per map, then only icons each tick. */
  drawMap() {
    const n = 200, c = this.mapC || (this.mapC = document.createElement('canvas')); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), L = T.level, h = k => [k >> 16 & 255, k >> 8 & 255, k & 255], base = L.id === 'flannel' ? h(0xe6e8f7) : h(L.A[0]), rb = h(L.ribA), wt = h(L.waterCol), cl = h(L.cliff[0]);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const X = (i + .5) / n * 400 - 200, Z = (j + .5) / n * 400 - 200, y = T.height(X, Z), nn = T.normal(X, Z, _n1, 2), s = clamp(.86 + (nn.x * .5 + nn.z * .3) + (y - T.hMin) / 90, .45, 1.35); let q = nn.y < .72 ? cl : base; if (T.ribbonAt(X, Z)) q = rb; else if (y < T.water) q = wt; const o = hypot(X, Z) > EDGE + 4 ? .25 : 1; im.data[k] = q[0] * s * o; im.data[k + 1] = q[1] * s * o; im.data[k + 2] = q[2] * s * o; im.data[k + 3] = 255; } x.putImageData(im, 0, 0);
  },
  minimap() {
    const x = this.mc, N = this.e.mini.width, z = N / 184, R = 72, s = N / 2 / R, a = Cam.yaw; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#2b1b3d'; x.fillRect(0, 0, N, N); x.translate(N / 2, N / 2); x.rotate(a + PI); const k = 400 / 200 * s; x.save(); x.scale(k, k); x.imageSmoothingEnabled = true; if (this.mapC) x.drawImage(this.mapC, -(P.x + 200) / 2, -(P.z + 200) / 2); x.restore();
    const dot = (X, Z, c, r, rim) => { let dx = X - P.x, dz = Z - P.z; const d = hypot(dx, dz); if (d > R - 4) { if (!rim) return; dx *= (R - 6) / d; dz *= (R - 6) / d; } x.beginPath(); x.arc(dx * s, dz * s, r * z, 0, TAU); x.fillStyle = c; x.fill(); x.lineWidth = 3 * z; x.strokeStyle = '#2b1b3d'; x.stroke(); };
    for (const c of World.chests) if (c.st === 0) dot(c.x, c.z, c.free ? '#ffffff' : '#ffc62b', c.free ? 9 : 7, c.free); for (const q of World.shrines) if (!q.used) dot(q.x, q.z, '#c86bff', 7); for (const q of World.springs) dot(q.x, q.z, '#ffffff', 4);
    for (let i = 0; i < E.hi; i++) if (E.st[i] === 1 && E.el[i]) dot(E.x[i], E.z[i], '#ff9f43', 6); for (const b of Boss.list) dot(E.x[b.i], E.z[b.i], '#ff2f55', 11, true);
    const g = World.gate; if (g && !g.used && (g.seen || Run.t > 330)) { const on = g.seen || Run.t > 450 || floor(Clock.t * 1.5) & 1; if (on) dot(g.x, g.z, '#3ff0ff', 10, true); }
    x.setTransform(z, 0, 0, z, N / 2, N / 2); x.rotate(a - P.yaw); x.beginPath(); x.moveTo(0, -13); x.lineTo(9, 10); x.lineTo(0, 5); x.lineTo(-9, 10); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 3.5; x.strokeStyle = '#2b1b3d'; x.stroke();
  }
};
