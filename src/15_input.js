/* ---------------------------------------------------------------
   INPUT: floating joystick, camera drag, buttons, keyboard, gamepad
   --------------------------------------------------------------- */
const Input = {
  mx: 0, my: 0,            // move stick, -1..1 (my is forward)
  camX: 0, camY: 0,        // camera drag since last frame, in radians
  camIdle: 9,              // seconds since the player last turned the camera
  jumpHeld: false, slideHeld: false,
  jumpBuf: 0,              // seconds left in which a jump press still counts
  enabled: false,
  keys: new Set(),
  joy: { id: -1, bx: 0, by: 0 },
  cam: { id: -1, x: 0, y: 0 },
  btn: new Map(),          // pointerId -> {el, x, y, moved}

  init() {
    const pad = $('touch'), base = $('joyBase'), knob = $('joyKnob');
    this.base = base; this.knob = knob;
    const opt = { passive: false };
    pad.addEventListener('pointerdown', e => {
      if (!this.enabled) return;
      e.preventDefault();
      try { pad.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ }
      const leftSide = Save.data.set.swap ? e.clientX > innerWidth * .5 : e.clientX < innerWidth * .5;
      const mouse = e.pointerType === 'mouse';
      if (leftSide && !mouse && this.joy.id < 0) this.joyStart(e);
      else if (this.cam.id < 0) { this.cam.id = e.pointerId; this.cam.x = e.clientX; this.cam.y = e.clientY; }
    }, opt);
    pad.addEventListener('pointermove', e => {
      if (e.pointerId === this.joy.id) this.joyMove(e);
      else if (e.pointerId === this.cam.id) {
        this.drag(e.clientX - this.cam.x, e.clientY - this.cam.y);
        this.cam.x = e.clientX; this.cam.y = e.clientY;
      }
    }, opt);
    const up = e => {
      if (e.pointerId === this.joy.id) this.joyEnd();
      if (e.pointerId === this.cam.id) this.cam.id = -1;
    };
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    pad.addEventListener('lostpointercapture', up);

    // The action buttons double as camera pads, so one thumb can slide and steer at once.
    const button = (el, down, release) => {
      el.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        if (!this.enabled) return;
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ }
        this.btn.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false });
        el.classList.add('on'); down();
      }, opt);
      el.addEventListener('pointermove', e => {
        const b = this.btn.get(e.pointerId); if (!b) return;
        if (!b.moved && hypot(e.clientX - b.sx, e.clientY - b.sy) > 14) { b.moved = true; b.x = e.clientX; b.y = e.clientY; }
        if (b.moved) { this.drag(e.clientX - b.x, e.clientY - b.y); b.x = e.clientX; b.y = e.clientY; }
      }, opt);
      const end = e => { if (this.btn.delete(e.pointerId)) { el.classList.remove('on'); release(); } };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('lostpointercapture', end);
    };
    button($('btnJump'), () => { this.jumpBuf = .16; this.jumpHeld = true; }, () => { this.jumpHeld = false; });
    button($('btnSlide'), () => { this.slideHeld = true; }, () => { this.slideHeld = false; });

    addEventListener('keydown', e => {
      if (Pad.on && performance.now() - Pad.last < 400) return;      // Steam and friends can turn controller presses into key presses too
      if (e.repeat) { if (this.enabled && /^(Space|Arrow)/.test(e.code)) e.preventDefault(); return; }
      this.keys.add(e.code);
      if (this.enabled) {
        if (e.code === 'Space') { this.jumpBuf = .16; e.preventDefault(); }
        if (/^Arrow/.test(e.code)) e.preventDefault();
      }
      UI.key(e);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.reset());

    // Keep the browser from scrolling, zooming or opening menus over the game.
    const root = $('app');
    root.addEventListener('touchmove', e => { if (!e.target.closest('.scroll')) e.preventDefault(); }, opt);
    root.addEventListener('touchstart', e => { if (e.target.id === 'touch' || e.target.closest('.act')) e.preventDefault(); }, opt);
    for (const g of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick'])
      root.addEventListener(g, e => e.preventDefault(), opt);
    pad.addEventListener('wheel', e => { Cam.zoom = clamp(Cam.zoom + sign(e.deltaY) * .08, .7, 1.5); }, { passive: true });
  },

  drag(dx, dy) {
    const s = .0056 * Save.data.set.sens;
    this.camX -= dx * s;
    this.camY += dy * s * .8 * (Save.data.set.invert ? -1 : 1);
    if (abs(dx) + abs(dy) > .5) this.camIdle = 0;
  },
  joyStart(e) {
    const j = this.joy; j.id = e.pointerId; j.bx = e.clientX; j.by = e.clientY;
    this.base.style.transform = `translate(${j.bx}px,${j.by}px)`;
    this.knob.style.transform = 'translate(0,0)';
    this.base.classList.add('on');
    this.mx = this.my = 0;
  },
  joyMove(e) {
    const j = this.joy, R = 52 * UI.k * (Save.data.set.hud || 1);
    let dx = e.clientX - j.bx, dy = e.clientY - j.by, d = hypot(dx, dy);
    if (d > R * 1.35) {                       // the base follows a thumb that wanders off
      const k = (d - R * 1.35) / d; j.bx += dx * k; j.by += dy * k;
      dx = e.clientX - j.bx; dy = e.clientY - j.by; d = hypot(dx, dy);
      this.base.style.transform = `translate(${j.bx}px,${j.by}px)`;
    }
    const m = clamp01((d / R - .12) / .72), k = d > 0 ? m / d : 0;
    this.mx = dx * k; this.my = -dy * k;
    const kk = d > R ? R / d : 1;
    this.knob.style.transform = `translate(${dx * kk}px,${dy * kk}px)`;
  },
  joyEnd() { this.joy.id = -1; this.mx = this.my = 0; this.base.classList.remove('on'); },
  reset() {
    this.joyEnd(); this.cam.id = -1; this.keys.clear(); this.btn.clear();
    this.jumpHeld = this.slideHeld = false; this.jumpBuf = 0; this.camX = this.camY = 0;
    for (const b of document.querySelectorAll('.act.on')) b.classList.remove('on');
  },

  /** Merge touch, keyboard and gamepad into one stick reading. */
  read(dt) {
    const k = this.keys, o = this.out;
    let x = this.mx, y = this.my, slide = this.slideHeld, jumpHeld = this.jumpHeld;
    const kx = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0), ky = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);
    if (kx || ky) { const l = hypot(kx, ky); x = kx / l; y = ky / l; }
    const ax = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0), ay = (k.has('ArrowDown') ? 1 : 0) - (k.has('ArrowUp') ? 1 : 0);
    if (ax || ay) { this.camX -= ax * 2.6 * dt; this.camY += ay * 1.4 * dt; this.camIdle = 0; }
    if (k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyC')) slide = true;
    if (k.has('Space')) jumpHeld = true;
    if (Pad.on) {
      if (Pad.lx || Pad.ly) { x = Pad.lx; y = Pad.ly; }
      const c = v => sign(v) * pow(abs(v), 1.55), q = Save.data.set.sens; if (Pad.rx || Pad.ry) { this.camX -= c(Pad.rx) * 3.3 * q * dt; this.camY += c(Pad.ry) * 1.9 * q * dt * (Save.data.set.invert ? -1 : 1); this.camIdle = 0; }
      if (Pad.slide) slide = true; if (Pad.jump) jumpHeld = true;
    }
    o.x = x; o.y = y; o.slide = slide; o.jumpHeld = jumpHeld;
    this.jumpBuf = max(0, this.jumpBuf - dt); this.camIdle += dt;
    return o;
  },
  out: { x: 0, y: 0, slide: false, jumpHeld: false }
};
