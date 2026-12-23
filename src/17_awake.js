/* ---------------------------------------------------------------
   AWAKE: with a controller nobody touches the screen, so the phone would dim and lock in the middle of a run.
   Asks the phone properly first. Where that is refused, a tiny silent video does the same job.
   --------------------------------------------------------------- */
const Awake = {
  want: false, api: undefined, lock: null, vid: null, busy: false,
  get blocked() { return this.api === false && !this.vid; },
  async ask() {
    if (this.busy || this.lock) return; this.busy = true;
    try { if (!navigator.wakeLock) throw 0; const l = await navigator.wakeLock.request('screen'); this.api = true; if (!this.want) l.release().catch(() => {}); else { this.lock = l; l.addEventListener('release', () => { if (this.lock === l) this.lock = null; }); } }
    catch (e) { if (!document.hidden) this.api = false; }
    this.busy = false;
  },
  /** Called every frame. On while a controller is in use, off a couple of minutes after the last press. */
  hold(on) {
    if (on && this.api !== false && !this.lock && !this.busy && !document.hidden && performance.now() > (this.again || 0)) { this.again = performance.now() + 3000; this.want = true; this.ask(); }
    if (on === this.on) return; this.on = this.want = on; if (!on && this.lock) { this.lock.release().catch(() => {}); this.lock = null; } if (this.vid) on ? this.vid.play().catch(() => {}) : this.vid.pause();
  },
  /** Called from a real tap, the only moment a phone lets a page start a video. */
  arm() {
    if (this.vid || this.api !== false || !Pad.seen || !Save.data.set.awake) return;
    try {
      const v = document.createElement('video'); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.style.cssText = 'position:absolute;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none';
      for (const [t, d] of [['video/mp4', KEEP_MP4], ['video/webm', KEEP_WEBM]]) { const s = document.createElement('source'); s.type = t; s.src = `data:${t};base64,` + d; v.appendChild(s); }
      v.addEventListener('timeupdate', () => { if (v.currentTime > 7) v.currentTime = .5; }); UI.app.appendChild(v); this.vid = v; const p = v.play(); if (p) p.then(() => { if (!this.on) v.pause(); }, () => { v.remove(); this.vid = null; });
    } catch (_) { this.vid = null; }
  }
};
