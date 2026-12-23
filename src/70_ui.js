/* ---------------------------------------------------------------
   INTERFACE: run display, menus, cards. Everything works by touch, keys or controller.
   --------------------------------------------------------------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bg = id => `background-image:url(${Icons.url[id]})`;
const MAPBG = { quilt: 'background:conic-gradient(#57b873 25%,#bfd04f 0 50%,#46ad87 0 75%,#f7c95a 0) 0 0/30px 30px', denim: 'background:repeating-linear-gradient(45deg,#365793 0 5px,#4a70ae 0 10px)', flannel: 'background:repeating-linear-gradient(0deg,#4a142077 0 9px,#0000 0 24px),repeating-linear-gradient(90deg,#4a142077 0 9px,#0000 0 24px),#b8303c' };
const UI = {
  screens: ['boot', 'menu', 'setup', 'shop', 'options', 'level', 'prize', 'deal', 'pause', 'results'], cur: 'boot', back: null, cache: {}, bt: 0, hintT: 0, tab: 'weapons', mt: 0,
  init() {
    this.app = $('app'); this.app.classList.toggle('pc', PC); this.e = {}; for (const id of ['hud', 'xpbar', 'hp', 'lv', 'coins', 'kills', 'slots', 'clock', 'boss', 'banner', 'hint', 'hurt', 'low', 'fps', 'map', 'mini', 'speed']) this.e[id] = $(id);
    this.xpI = this.e.xpbar.firstElementChild; this.hpI = this.e.hp.children[0]; this.hpB = this.e.hp.children[1]; this.bossB = this.e.boss.children[0]; this.bossI = this.e.boss.querySelector('i'); this.mc = this.e.mini.getContext('2d');
    $('btnPause').addEventListener('click', () => Game.pause());
    this.app.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; Snd.wake(); const [a, ...r] = b.dataset.do.split(':'); this.act(a, r.join(':'), b); });
    for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, () => Snd.wake(), { capture: true, passive: true });
    this.app.classList.toggle('swap', Save.data.set.swap);
  },
  show(id) {
    for (const s of this.screens) $(s).classList.toggle('hide', s !== id); this.cur = id || 'play'; this.check = false; this.e.hud.classList.toggle('hide', !(Game.run && ['play', 'level', 'prize', 'deal', 'pause'].includes(this.cur)));
    this.app.classList.toggle('cover', !!id); Input.enabled = this.cur === 'play' && Game.state === 'play'; if (!Input.enabled) Input.reset(); this.at = performance.now(); Pad.held = true; Pad.lock = ['level', 'prize', 'deal'].includes(id) ? .6 : .12; if (id) this.focus(id); this.prompts();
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
  wizard() { const w = Pad.wiz; $('options').innerHTML = `<div class="top"><h2>Set up controller</h2></div><div class="lab" style="margin:auto;padding:26px 22px;text-align:center;max-width:420px;width:100%"><p style="font-size:15px;color:#7a4aa8">Step ${w.i + 1} of ${Pad.steps.length}</p><h2 style="margin:10px 0 18px">${Pad.steps[w.i][1]}</h2><button class="btn sm" data-do="wizstop">Cancel</button></div>`; this.show('options'); },
  set(k, v, f) { if (this.cache[k] !== v) { this.cache[k] = v; f(v); } },

  /* ---------- screens ---------- */
  tokens() { return `<span class="chip"><i class="tok"></i>${Save.data.tokens}</span>`; },
  menu() {
    const k = Resume.kept, d = Save.data, b = d.best.filter(Boolean).sort((a, c) => c.t - a.t)[0];
    $('menu').innerHTML = `<div class="L"><div class="hd">${this.tokens()}${b ? `<span class="best">Best run ${mmss(b.t)}<em>, ${fmt(b.kills)} knockouts</em></span>` : ''}${SITE ? `<span class="apps">${App.installed ? '' : '<button class="btn sm" data-do="install">Install</button>'}<button class="btn sm" data-do="share">Share</button></span>` : ''}</div><div class="logo"><span>Tumble</span><span>geddon</span></div></div>
      <div class="col">${k ? `<button class="btn go" data-do="cont" data-first>Continue<small>${k.t < FINAL ? `${mmss(FINAL - k.t)} left` : 'Final spin'}, level ${k.level}</small></button><button class="btn" data-do="setup">New run</button>` : '<button class="btn go" data-do="setup" data-first>Play</button>'}<div class="row"><button class="btn tl" data-do="shop">Laundromat</button><button class="btn" data-do="options">Options</button></div></div>`; this.show('menu');
  },
  setup() {
    const d = Save.data, h = HEROES[d.hero], own = d.heroes.includes(d.hero), w = WEAPONS[h.weapon], L = LEVELS[d.level], ok = d.level === 0 || d.beat[d.level - 1];
    $('setup').innerHTML = `<div class="top"><button class="btn sm" data-do="menu" data-back>Back</button><h2>Pick a sock</h2>${this.tokens()}</div>
      <div class="lab info"><div class="n">${h.name}</div><div class="t">${h.role}, ${h.hp} health</div><p><b>Starts with ${w.name}.</b> ${w.desc}</p><p><b>${h.pass}:</b> ${h.passD}.</p><p style="margin-top:6px;color:#7a4aa8">${ok ? `<b>${L.name}:</b> ${L.blurb}` : `<b>${L.name} is locked.</b> Beat The Agitator on ${LEVELS[d.level - 1].name} to open it.`}</p></div>
      <div class="R"><div class="pickr">${Object.entries(HEROES).map(([k, v]) => { const has = d.heroes.includes(k); return `<button data-do="hero:${k}" aria-label="${v.name}" class="${k === d.hero ? 'sel ' : ''}${has ? '' : 'lock'}" style="${bg('h_' + k)}">${has ? '' : `<i><span class="tok"></span>${v.price}</i>`}</button>`; }).join('')}</div>
      <div class="maps">${LEVELS.map((l, i) => { const o = i === 0 || d.beat[i - 1]; return `<button data-do="map:${i}" class="${i === d.level ? 'sel ' : ''}${o ? '' : 'lock'}" style="${MAPBG[l.id]}">${l.name}<small>${o ? `${l.cycle}${l.pay > 1 ? `, x${l.pay} tokens` : ''}` : 'Locked'}</small></button>`; }).join('')}</div>
      ${own ? `<button class="btn go" style="width:100%;min-height:66px;font-size:26px" data-do="start" data-first ${ok ? '' : 'disabled'}>Start the cycle</button>` : `<button class="btn pri" style="width:100%;min-height:66px" data-do="buyhero:${d.hero}" data-first ${d.tokens >= h.price ? '' : 'disabled'}><i class="tok"></i>${d.tokens >= h.price ? `Unlock for ${h.price}` : `Needs ${h.price - d.tokens} more tokens`}</button>`}</div>`;
    this.show('setup');
  },
  shop() {
    const d = Save.data, T1 = this.tab, card = (ic, name, sub, desc, own, price, act) => `<div class="lab good ${own ? 'own' : ''}"><div class="ic" style="${bg(ic)}"></div><div class="tx"><b>${name}</b><small>${sub}</small><p>${desc}</p></div>${own ? '' : `<button class="btn sm pri" data-do="${act}" ${d.tokens >= price ? '' : 'disabled'} aria-label="Unlock ${name} for ${price} tokens"><i class="tok"></i>${price}</button>`}</div>`;
    const by = (a, b) => a[0] - b[0], g = { socks: () => Object.entries(HEROES).map(([k, h]) => [h.price, card('h_' + k, h.name, h.role, `${WEAPONS[h.weapon].name}. ${h.passD}.`, d.heroes.includes(k), h.price, 'buyhero:' + k)]), weapons: () => WID.map(k => [WPRICE[k] || 0, card('w_' + k, WEAPONS[k].name, WEAPONS[k].kind, WEAPONS[k].desc, d.weapons.includes(k), WPRICE[k], 'buyw:' + k)]), items: () => IID.map(k => [ITEMS[k].price || 0, card('i_' + k, ITEMS[k].name, RAR[ITEMS[k].r].name, ITEMS[k].d + '. Stacks.', d.items.includes(k), ITEMS[k].price, 'buyi:' + k)]) }[T1]();
    const locked = g.filter(x => !/ own"/.test(x[1])).sort(by), owned = g.filter(x => / own"/.test(x[1])), sc = $('shop').querySelector('.scroll'), y = sc && this.cur === 'shop' && this.lastTab === T1 ? sc.scrollTop : 0; this.lastTab = T1;
    $('shop').innerHTML = `<div class="top"><button class="btn sm" data-do="menu" data-back>Back</button><h2>Laundromat</h2>${this.tokens()}</div><div class="tabs">${[['socks', 'Socks'], ['weapons', 'Weapons'], ['items', 'Items']].map(([k, n]) => `<button class="btn sm ${T1 === k ? 'on' : ''}" data-do="tab:${k}" ${T1 === k ? 'data-first' : ''}>${n}</button>`).join('')}</div><div class="scroll"><div class="grid">${locked.map(x => x[1]).join('')}${owned.map(x => x[1]).join('')}</div></div>`;
    this.show('shop'); $('shop').querySelector('.scroll').scrollTop = y;
  },
  options(from) {
    if (from) this.back = from; const s = Save.data.set, seg = (k, o) => `<div class="seg">${o.map(([v, n]) => `<button data-do="opt:${k}:${v}" class="${String(s[k]) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`, row = (n, sub, k, o) => `<div class="lab opt"><label>${n}${sub ? `<small>${sub}</small>` : ''}</label>${seg(k, o)}</div>`, yn = [[true, 'On'], [false, 'Off']], sc = $('options').querySelector('.scroll'), y = sc && this.cur === 'options' ? sc.scrollTop : 0;
    const ctl = `<div class="lab opt"><label>Controller<small>${Pad.seen ? `${Pad.name || 'Controller'} connected.` : Pad.why === 'blocked' ? 'This window blocks controllers.' : 'None seen yet. Press any button on it.'} ${Pad.sony ? 'Cross jumps, Circle or R2 slides, Options pauses, R3 looks ahead.' : 'A jumps, B or RT slides, Menu pauses, RS looks ahead.'}${Save.data.pad ? ' Using your own layout.' : ''}</small></label><button class="btn sm" data-do="ck">Check</button>${Pad.seen ? '<button class="btn sm" data-do="wiz">Set up</button>' : ''}${Save.data.pad ? '<button class="btn sm" data-do="wizclear">Reset</button>' : ''}</div>${row('Keep screen on', 'While you play with a controller', 'awake', yn)}`;
    $('options').innerHTML = `<div class="top"><button class="btn sm" data-do="optback" data-back data-first>Back</button><h2>Options</h2><claude-share hidden><button class="btn sm">Share</button></claude-share></div><div class="scroll"><div class="wrap">
      ${Pad.seen ? ctl : ''}
      ${row('Sound effects', '', 'sfx', [[0, 'Off'], [.4, 'Low'], [.8, 'Mid'], [1.15, 'High']])}${row('Music', '', 'music', [[0, 'Off'], [.3, 'Low'], [.55, 'Mid'], [.9, 'High']])}
      ${row('Camera follow', 'Turns the view as you steer', 'assist', [[0, 'Off'], [1.1, 'Normal'], [1.9, 'Strong']])}${row('Camera speed', '', 'sens', [[.6, 'Slow'], [1, 'Normal'], [1.5, 'Fast'], [2.1, 'Wild']])}${row('Flip camera up and down', '', 'invert', yn)}
      ${row('Left-handed buttons', 'Swaps the stick and the buttons', 'swap', yn)}${row('Screen shake', '', 'shake', [[0, 'Off'], [.5, 'Light'], [1, 'Normal']])}${row('Damage numbers', '', 'nums', yn)}${row('Vibration', '', 'vibe', yn)}
      ${row('Graphics', 'Auto lowers detail if the frame rate drops', 'quality', [['auto', 'Auto'], ['0', 'Low'], ['1', 'Medium'], ['2', 'High'], ['3', 'Ultra']])}${row('Frame rate', '60 runs cooler on 120 Hz screens', 'cap', [[true, '60'], [false, 'Max']])}${row('Show frame rate', '', 'fps', yn)}
      ${Pad.seen ? '' : ctl}
      ${document.fullscreenEnabled ? `<div class="lab opt"><label>Full screen</label><button class="btn sm" data-do="full">Toggle</button></div>` : ''}
      <div class="lab opt" style="display:block"><label>Move your save<small>Copy this code to another device, or paste one here</small></label><textarea id="codebox" spellcheck="false" aria-label="Save code" style="margin:8px 0">${esc(Save.code())}</textarea><div class="row"><button class="btn sm" data-do="copy">Copy</button><button class="btn sm" data-do="paste">Load this code</button><span id="codemsg" style="font-size:14px"></span></div></div></div></div>`; this.show('options'); $('options').querySelector('.scroll').scrollTop = y;
  },
  /** Level-up: three cards. */
  cards(list) {
    this.offer = list; $('level').innerHTML = `<div class="hd"><h2>Level ${Run.level - Run.pending + 1}!</h2><p>${Run.pending > 1 ? `${Run.pending} upgrades waiting` : 'Pick one'}</p></div><div class="cards">${list.map((o, i) => `<button class="card" data-do="pick:${i}" ${i === 0 ? 'data-first' : ''} style="--c:${RAR[o.r].col}"><div class="ic" style="${bg((o.k[0] === 'w' ? 'w_' : 'p_') + o.id)}"></div><div class="tx"><b>${o.name}</b><div style="margin-top:4px"><span class="r">${RAR[o.r].name}</span><span class="k">${o.tag}</span></div><p>${o.lines.join('<br>')}</p></div></button>`).join('')}</div><button class="btn sm" data-do="reroll" ${Run.rerolls > 0 ? '' : 'disabled'}>Shuffle (${Run.rerolls} left)</button>`; this.show('level');
  },
  prize(id) { const it = ITEMS[id], n = Run.items[id]; $('prize').innerHTML = `<div class="lab" style="--c:${RAR[it.r].col}"><span class="r">${RAR[it.r].name}</span><div class="ic" style="${bg('i_' + id)}"></div><h2>${it.name}${n > 1 ? ` x${n}` : ''}</h2><p>${it.d}</p><button class="btn go" data-do="keep" data-first>Nice</button></div>`; this.show('prize'); },
  deal(title, sub, opts, no) { this.deals = opts; $('deal').innerHTML = `<div class="lab"><h2>${title}</h2><p class="s">${sub}</p>${opts.map((o, i) => `<button class="dl${opts.length < 2 ? ' solo' : ''}" data-do="deal:${i}" ${i === 0 ? 'data-first' : ''}><b>${o.n}</b><span class="g">${o.g}</span>${o.w ? `<span class="w">${o.w}</span>` : ''}</button>`).join('')}<button class="btn" style="width:100%" data-do="deal:-1" data-back>${no}</button></div>`; this.show('deal'); },
  buildHtml(big) {
    const slot = (a, p, n) => Array.from({ length: 4 }, (_, i) => a[i] ? `<div style="${bg(p + a[i].id)}"><em>${a[i].lv}</em></div>` : '<div class="e"></div>').join(''), it = Object.entries(Run.items).filter(x => x[1] > 0);
    return `<div class="bc"><div><h3>Weapons</h3><div class="build">${slot(Arms.list, 'w_')}</div></div><div><h3>Passives</h3><div class="build">${slot(Run.pas, 'p_')}</div></div></div>${it.length ? `<h3>Items</h3><div class="its">${it.map(([k, n]) => `<div title="${ITEMS[k].name}" style="--c:${RAR[ITEMS[k].r].col};${bg('i_' + k)}">${n > 1 ? `<em>${n}</em>` : ''}</div>`).join('')}</div>` : ''}`;
  },
  pause() {
    const p = v => round(v * 100) + '%', st = [['Damage', p(S.dmg)], ['Attack speed', p(S.haste)], ['Extra projectiles', '+' + S.count], ['Size', p(S.size)], ['Critical chance', p(S.crit)], ['Critical damage', p(S.critD)], ['Luck', round(S.luck)], ['Move speed', p(S.move)], ['Pickup range', p(S.magnet)], ['Slide damage', p(S.slideDmg)], ['Max health', S.maxHp], ['Armor', S.armor]];
    $('pause').innerHTML = `<div class="lab"><h2>Paused</h2><div class="scroll">${this.buildHtml()}<h3>Stats</h3><div class="st">${st.map(([a, b]) => `<span>${a}<b>${b}</b></span>`).join('')}</div></div><div class="foot"><button class="btn sm" data-do="quit">Give up</button><button class="btn sm" data-do="popt">Options</button><button class="btn go" data-do="resume" data-first data-back>Resume</button></div></div>`; this.show('pause');
  },
  results(r) {
    const src = [...Arms.list.map(w => [WEAPONS[w.id].name, w.dealt]), ['Slide tackles', Run.slideSrc.dealt]].filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), mx = src.length ? src[0][1] : 1;
    $('results').innerHTML = `<div class="lab"><h2>${r.title}</h2>${Run.quit || !Run.by ? '' : `<p style="text-align:center;font-size:15px;margin:-6px 0 4px">Knocked out by: ${Run.by}</p>`}<div class="scroll"><div class="big"><i class="tok"></i>+${r.tokens}</div><div class="st"><span>Time<b>${mmss(Run.t)}</b></span><span>Level<b>${Run.level}</b></span><span>Knockouts<b>${fmt(Run.kills)}</b></span><span>Damage<b>${fmt(Run.dmg)}</b></span><span>Bosses beaten<b>${Run.bosses}</b></span><span>Top speed<b>${round(P.top * 3.6)} km/h</b></span></div>${r.news.map(n => `<p class="new" style="margin-top:8px;text-align:center">${n}</p>`).join('')}${src.length ? '<h3 style="margin-top:12px">Damage by weapon</h3>' : ''}${src.map(([n, v]) => `<div class="dmg">${n}, ${fmt(v)}<i style="width:${max(3, v / mx * 100)}%"></i></div>`).join('')}${this.buildHtml()}</div><div class="foot"><button class="btn" data-do="menu" data-back>Menu</button>${SITE ? '<button class="btn" data-do="share:run">Share</button>' : ''}<button class="btn go" data-do="again" data-first>Go again</button></div></div>`; this.show('results');
  },

  act(a, v, el) {
    if (['pick', 'keep', 'deal'].includes(a) && performance.now() - this.at < 280 && !TEST) return;   // ignore a thumb that was still mashing Jump
    const d = Save.data, buy = (price, list, id) => { if (d.tokens < price || d[list].includes(id)) return false; d.tokens -= price; d[list].push(id); Save.write(); Sfx.play('buy', .9); return true; };
    if (!['pick', 'keep', 'buyhero', 'buyw', 'buyi', 'deal'].includes(a)) Sfx.play(/back|menu|resume/.test(a) ? 'back' : 'click', .8);
    switch (a) {
      case 'menu': if (Game.run) Game.toMenu(); else { Game.showHero(d.heroes.includes(d.hero) ? d.hero : (d.hero = 'tubbs')); this.menu(); } break;
      case 'setup': this.setup(); break; case 'shop': this.shop(); break; case 'options': this.options('menu'); break; case 'popt': this.options('pause'); break;
      case 'optback': if (this.back === 'pause') this.pause(); else this.menu(); break;
      case 'tab': this.tab = v; this.shop(); break;
      case 'hero': d.hero = v; Game.showHero(v); Hero.wave = 1.2; Hero.jawT = .9; this.setup(); this.refocus(`hero:${v}`); break;
      case 'map': { d.level = +v; if (T.levelIdx !== d.level) Game.scene(d.level); this.setup(); this.refocus(`map:${v}`); break; }
      case 'cont': { const k = Resume.kept; if (!k) { this.menu(); break; } Game.begin(k.hero, k.lv, k); break; }
      case 'start': case 'again': Resume.bank(); if (!d.heroes.includes(d.hero)) d.hero = 'tubbs'; if (d.level && !d.beat[d.level - 1]) d.level = 0; Save.write(); Game.begin(d.hero, d.level); break;
      case 'buyhero': if (buy(HEROES[v].price, 'heroes', v)) { const w = HEROES[v].weapon; if (!d.weapons.includes(w)) d.weapons.push(w); d.hero = v; Save.write(); Game.showHero(v); Hero.wave = 2; Hero.jawT = 1.4; } this.cur === 'setup' ? this.setup() : this.shop(); break;
      case 'buyw': buy(WPRICE[v], 'weapons', v); this.shop(); break; case 'buyi': buy(ITEMS[v].price, 'items', v); this.shop(); break;
      case 'pick': Game.pick(this.offer[+v]); break; case 'reroll': if (Run.rerolls > 0) { Run.rerolls--; this.cards(Upgrades.roll()); } break;
      case 'keep': Sfx.play('card', .8); Game.resume(); break; case 'deal': Game.dealt(+v >= 0 ? this.deals[+v] : null); break;
      case 'resume': Game.resume(); break; case 'quit': if (el.dataset.sure) { Game.die(true); break; } el.dataset.sure = 1; el.textContent = 'Really?'; el.classList.add('pri'); setTimeout(() => { if (el.isConnected) { delete el.dataset.sure; el.textContent = 'Give up'; el.classList.remove('pri'); } }, 3000); break;
      case 'opt': { const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1); d.set[k] = x === 'true' ? true : x === 'false' ? false : k === 'quality' ? x : +x; Save.write(); Snd.levels(); this.app.classList.toggle('swap', d.set.swap); if (k === 'quality') Quality.choose(); if (k === 'vibe' && d.set.vibe) vibe(40); this.options(); this.refocus(`opt:${v}`); break; }
      case 'full': { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); break; }
      case 'install': App.install(); break; case 'share': App.share(v === 'run' ? `I lasted ${mmss(Run.t)} in Tumblegeddon and knocked out ${fmt(Run.kills)} bits of angry laundry. Beat that:` : ''); break; case 'ck': this.padcheck(); break; case 'ckback': this.options(); break; case 'wiz': if (!Pad.seen) { this.toast('Connect a controller, then press any button on it'); break; } Pad.startWizard(); break; case 'wizstop': Pad.wiz = null; this.options(); break; case 'wizclear': d.pad = null; Save.write(); this.toast('Back to the standard layout'); this.options(); break;
      case 'copy': { const t = $('codebox'), ok = () => { $('codemsg').textContent = 'Copied'; }; t.value = Save.code(); t.select(); const p = navigator.clipboard && navigator.clipboard.writeText(t.value); if (p) p.then(ok, () => { $('codemsg').textContent = 'Select the text and copy it'; }); break; }
      case 'paste': { const ok = Save.fromCode($('codebox').value); if (ok) { this.options(); Snd.levels(); } $('codemsg').textContent = ok ? 'Loaded' : 'That code did not work'; break; }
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
    if (this.cur === 'play') { if (e.code === 'Escape' || e.code === 'KeyP') Game.pause(); return; }
    const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code]; if (e.target.tagName === 'TEXTAREA') return;
    if (m) { e.preventDefault(); this.app.classList.add('kbd'); this.nav(...m); } else if (/^Digit[123]$/.test(e.code) && this.cur === 'level') { const o = this.offer[+e.code[5] - 1]; if (o) Game.pick(o); } else if (e.code === 'Escape') this.goBack(); else if (e.code === 'KeyR' && this.cur === 'level') this.act('reroll');
  },
  goBack() { const b = $(this.cur) && $(this.cur).querySelector('[data-back]'); if (b) b.click(); },

  /* ---------- run display ---------- */
  hud(dt) {
    const E1 = this.e, left = FINAL - Run.t; this.set('xp', round(clamp01(Run.xp / Run.need) * 200) / 200, v => { this.xpI.style.transform = `scaleX(${v})`; });
    this.set('hp', round(clamp01(P.hp / S.maxHp) * 200) / 200, v => { this.hpI.style.transform = `scaleX(${v})`; }); this.set('hpt', ceil(max(0, P.hp)) + '/' + S.maxHp, v => { this.hpB.textContent = v; });
    this.set('lv', Run.level, v => { E1.lv.textContent = 'Lv ' + v; }); this.set('co', floor(Run.coins), v => { E1.coins.textContent = v + '¢'; }); this.set('ki', Run.kills, v => { E1.kills.textContent = fmt(v); });
    this.set('ck', left > 0 ? mmss(ceil(left)) : '+' + mmss(-left), v => { E1.clock.textContent = v; }); this.set('ckc', left <= 0 ? 'fin' : left < 31 ? 'hot' : '', v => { E1.clock.className = v; });
    this.set('low', P.hp < S.maxHp * .3, v => { E1.low.classList.toggle('on', v); });
    const sig = Arms.list.map(w => w.id + w.lv).join() + '|' + Run.pas.map(p => p.id + p.lv).join(); this.set('sl', sig, () => { const s = (a, p, c) => a.map(w => `<div class="${c}" style="${bg(p + w.id)}"><em>${w.lv}</em></div>`).join(''); E1.slots.innerHTML = s(Arms.list, 'w_', '') + (Arms.list.length < 4 ? Array(4 - Arms.list.length).fill('<div></div>').join('') : '') + s(Run.pas, 'p_', 'pv') + Array(4 - Run.pas.length).fill('<div class="pv"></div>').join(''); });
    if (this.bt > 0) { this.bt -= dt; if (this.bt <= 0) { E1.banner.classList.remove('on'); if (this.bq && this.bq.length) { const n = this.bq.shift(); this.banner(...n); } } }
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) E1.hint.classList.remove('on'); }
    this.mt -= dt; if (this.mt <= 0) { this.mt = .1; this.minimap(); }
  },
  banner(a, b = '', t = 2.3) { const e = this.e.banner; if (this.bt > .5 && e.children[0].textContent !== a) { (this.bq = this.bq || []).push([a, b, t]); if (this.bq.length > 2) this.bq.shift(); this.bt = min(this.bt, .6); return; } e.children[0].textContent = a; e.children[1].textContent = b; e.classList.add('on'); this.bt = t; },
  hint(t, s = 4.5) { this.e.hint.textContent = t; this.e.hint.classList.add('on'); this.hintT = s; },
  boss(b, k) { this.set('bv', !!b, v => this.e.boss.classList.toggle('hide', !v)); if (b) { this.set('bn', b.f.name, v => { this.bossB.textContent = v; }); this.set('bk', round(clamp01(k) * 200) / 200, v => { this.bossI.style.transform = `scaleX(${v})`; }); } },
  ouch(d) { const h = this.e.hurt; h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); h.style.filter = d > S.maxHp * .2 ? 'saturate(1.4)' : ''; },
  /** Paint the ground once per map, then only icons each tick. */
  drawMap() {
    const n = 200, c = this.mapC || (this.mapC = document.createElement('canvas')); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), L = T.level, h = k => [k >> 16 & 255, k >> 8 & 255, k & 255], base = L.id === 'flannel' ? h(0xe6e8f7) : h(L.A[0]), rb = h(L.ribA), wt = h(L.waterCol), cl = h(L.cliff[0]);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const X = (i + .5) / n * 400 - 200, Z = (j + .5) / n * 400 - 200, y = T.height(X, Z), nn = T.normal(X, Z, _n1, 2), s = clamp(.86 + (nn.x * .5 + nn.z * .3) + (y - T.hMin) / 90, .45, 1.35); let q = nn.y < .72 ? cl : base; if (T.ribbonAt(X, Z)) q = rb; else if (y < T.water) q = wt; const o = hypot(X, Z) > EDGE + 4 ? .25 : 1; im.data[k] = q[0] * s * o; im.data[k + 1] = q[1] * s * o; im.data[k + 2] = q[2] * s * o; im.data[k + 3] = 255; } x.putImageData(im, 0, 0);
  },
  minimap() {
    const x = this.mc, N = 184, R = 72, s = N / 2 / R, a = Cam.yaw; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#2b1b3d'; x.fillRect(0, 0, N, N); x.translate(N / 2, N / 2); x.rotate(a + PI); const k = 400 / 200 * s; x.save(); x.scale(k, k); x.imageSmoothingEnabled = true; if (this.mapC) x.drawImage(this.mapC, -(P.x + 200) / 2, -(P.z + 200) / 2); x.restore();
    const dot = (X, Z, c, r, rim) => { let dx = X - P.x, dz = Z - P.z; const d = hypot(dx, dz); if (d > R - 4) { if (!rim) return; dx *= (R - 6) / d; dz *= (R - 6) / d; } x.beginPath(); x.arc(dx * s, dz * s, r, 0, TAU); x.fillStyle = c; x.fill(); x.lineWidth = 3; x.strokeStyle = '#2b1b3d'; x.stroke(); };
    for (const c of World.chests) if (c.st === 0) dot(c.x, c.z, c.free ? '#ffffff' : '#ffc62b', c.free ? 9 : 7, c.free); for (const q of World.shrines) if (!q.used) dot(q.x, q.z, '#c86bff', 7); for (const q of World.springs) dot(q.x, q.z, '#ffffff', 4);
    for (let i = 0; i < E.hi; i++) if (E.st[i] === 1 && E.el[i]) dot(E.x[i], E.z[i], '#ff9f43', 6); for (const b of Boss.list) dot(E.x[b.i], E.z[b.i], '#ff2f55', 11, true);
    const g = World.gate; if (g && !g.used && (g.seen || Run.t > 330)) { const on = g.seen || Run.t > 450 || floor(Clock.t * 1.5) & 1; if (on) dot(g.x, g.z, '#3ff0ff', 10, true); }
    x.setTransform(1, 0, 0, 1, N / 2, N / 2); x.rotate(a - P.yaw); x.beginPath(); x.moveTo(0, -13); x.lineTo(9, 10); x.lineTo(0, 5); x.lineTo(-9, 10); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 3.5; x.strokeStyle = '#2b1b3d'; x.stroke();
  }
};
