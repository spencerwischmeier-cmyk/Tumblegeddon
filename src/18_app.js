/* ---------------------------------------------------------------
   APP: the version on its own web address can be installed, shared and played offline.
   SITE is switched on by the build that makes that version.
   --------------------------------------------------------------- */
const SITE = false;
const App = {
  ask: null, installed: false, ios: false,
  init() {
    for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { if (!this.full && Game.state === 'play') Game.pause(); else if (UI.cur === 'menu') UI.menu(); else if (UI.cur === 'options' && !UI.check && !Pad.wiz) UI.options(); });
    if (!SITE) return; const ua = navigator.userAgent; this.ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    try { this.installed = navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(m => matchMedia(`(display-mode:${m})`).matches); } catch (_) { /* an ordinary tab */ }
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.ask = e; });
    addEventListener('appinstalled', () => { this.ask = null; this.installed = true; UI.toast('Installed. Look for the sock with your other apps', 4); if (UI.cur === 'menu') UI.menu(); });
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (_) { /* the browser decides */ }
  },
  /** Keep a copy of the game on the device. Runs after the menu is up, so it never slows the start. */
  async keep() {
    if (!SITE || !('serviceWorker' in navigator)) return;
    try { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) UI.toast('A new version is ready. It starts next time you open the game', 4); }); const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); let last = Date.now(); const look = () => { last = Date.now(); reg.update().catch(() => {}); }; if (had) look(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 18e5) look(); }); } catch (_) { /* still plays online */ }
  },
  get link() { return location.origin + location.pathname.replace(/index\.html$/, ''); },
  /* ---------- full screen ---------- */
  get canFull() { return !this.installed && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); },
  get full() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  async goFull(on) {
    const d = document, e = d.documentElement; if (!this.canFull || on === this.full) return;
    try {
      if (on) { await (e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : e.webkitRequestFullscreen()); if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {}); }      // Escape then pauses the game instead of leaving full screen
      else await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen());
    } catch (_) { if (on) UI.toast('This window does not allow full screen'); }
  },
  toggleFull() { const on = !this.full, u = navigator.userActivation; if (on && u && !u.isActive) { UI.toast(PC ? 'Press F on the keyboard, or click this button' : 'Tap this button to fill the screen', 3.5); return; }      // a controller press does not count for browsers
    Save.data.set.full = on; Save.write(); this.goFull(on); },
  /** Starting or resuming a run goes back to full screen for anyone who likes it that way. Browsers only allow it right after a tap, click or key. */
  enter() { const u = navigator.userActivation; if (Save.data.set.full && !this.full && this.canFull && (!u || u.isActive)) this.goFull(true); },
  async install() { const a = this.ask; if (!a) { UI.howto(); return; } this.ask = null; try { a.prompt(); await a.userChoice; } catch (_) { UI.howto(); } },
  async share(text) {
    const d = { title: 'Tumblegeddon', text: text || 'You are one lost sock against ten minutes of angry laundry. Free to play in your browser.', url: this.link };
    if (navigator.share) { try { await navigator.share(d); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${d.text} ${d.url}`); UI.toast('Link copied. Paste it anywhere'); } catch (_) { UI.toast(d.url, 8); }
  },
  /** Install steps for browsers that have no install button of their own. */
  steps() {
    const ua = navigator.userAgent; if (this.ios) return ['On iPhone and iPad', ['Open this page in Safari.', 'Tap Share. On newer versions, tap the three dots first.', 'Choose Add to Home Screen, then Add.']];
    if (/Android/.test(ua)) return ['On Android', ['Open your browser menu, usually three dots.', 'Choose Install app or Add to Home screen.']];
    if (/Firefox/.test(ua)) return ['On this computer', ['Open this page in Chrome or Edge.', 'Press Install there.']];
    if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome/.test(ua)) return ['On a Mac', ['In Safari, open the File menu.', 'Choose Add to Dock.']];
    return ['On this computer', ['Look for the install icon at the right end of the address bar.', 'Or open the browser menu and look for Install Tumblegeddon.']];
  }
};
