import { open } from './lib.mjs'; import fs from 'fs';
const { browser, page, errs } = await open(); await page.waitForFunction(() => window.__G && __G.Game.state === 'menu', null, { timeout: 25000 });
const r = await page.evaluate(async () => {
  const { Snd, SFX, Music, Save } = __G, out = { sfx: {}, music: {} }; Save.data.set.sfx = .8; Save.data.set.music = .55;
  const stat = b => { const d = b.getChannelData(0); let p = 0, s = 0, n = 0, last = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > p) p = a; if (a > .002) { s += d[i] * d[i]; n++; last = i; } } return { peak: +p.toFixed(2), rms: +Math.sqrt(s / Math.max(1, n)).toFixed(3), len: +(last / b.sampleRate).toFixed(2) }; };
  const real = Snd.c;
  for (const k of Object.keys(SFX)) { const c = new OfflineAudioContext(1, 44100 * 2.6, 44100); Snd.c = c; Snd.build(c, c.destination); Snd.levels(); try { SFX[k](1, 1); } catch (e) { out.sfx[k] = 'ERR ' + e.message; continue; } out.sfx[k] = stat(await c.startRendering()); }
  window.wavs = {};
  for (const [name, inten] of [['menu', 1], ['quilt', 1], ['quilt', 4.6], ['denim', 3], ['flannel', 3], ['boss', 1], ['final', 1]]) {
    const secs = 32, c = new OfflineAudioContext(1, 22050 * secs, 22050); Snd.c = c; Snd.build(c, c.destination); Snd.levels(); Music.name = ''; Music.set(name); Music.inten = inten; Music.duck = 1; let t = .05, notes = 0; while (t < secs - 1) { Music.play(t); const s = 60 / Music.tr.bpm / 4, sw = Music.tr.sw || 0; t += s * (Music.step & 1 ? 1 - sw : 1 + sw); Music.step++; notes++; }
    const b = await c.startRendering(); out.music[name + inten] = stat(b); wavs[name + '_' + inten] = Array.from(new Int16Array(Float32Array.from(b.getChannelData(0)).map(v => Math.max(-1, Math.min(1, v)) * 32767)));
  }
  Snd.c = real; return out;
});
for (const [k, v] of Object.entries(r.sfx)) if (typeof v === 'string' || v.peak > .98 || v.peak < .04) console.log('CHECK', k, JSON.stringify(v));
console.log(Object.entries(r.sfx).map(([k, v]) => `${k} ${v.peak}/${v.rms}`).join('  ')); console.log(JSON.stringify(r.music));
for (const k of ['quilt_4.6', 'denim_3', 'flannel_3', 'boss_1']) { const a = Int16Array.from(await page.evaluate(k => wavs[k], k)); const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + a.byteLength, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(22050, 24); h.writeUInt32LE(44100, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(a.byteLength, 40); fs.writeFileSync(`shots/${k}.wav`, Buffer.concat([h, Buffer.from(a.buffer)])); }
console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 1500)); await browser.close();
