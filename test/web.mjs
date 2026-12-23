// Serves build/ on a local address and opens the game there, so recordings can be fetched like on the real site.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = (() => { try { return require('playwright'); } catch (_) { return require('/opt/npm-tools/node_modules/playwright'); } })();
export const net = { log: [], kbps: 0, block: null };
export async function web({ root = 'build', index = 'game.html', w = 844, h = 390, test = { manual: true, keep: true }, port = 8140, init, gesture = true, ua } = {}) {
  const srv = http.createServer(async (q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += index; const f = path.join(root, p); net.log.push(p); if (!fs.existsSync(f) || (net.block && net.block.test(p))) { r.statusCode = 404; r.end(); return; } const b = fs.readFileSync(f); r.setHeader('content-type', p.endsWith('.html') ? 'text/html' : 'application/octet-stream'); r.setHeader('content-length', b.length);
    if (net.kbps && !p.endsWith('.html')) { const n = Math.max(1000, net.kbps * 125 / 10 | 0); for (let i = 0; i < b.length && !r.destroyed; i += n) { r.write(b.subarray(i, i + n)); await new Promise(k => setTimeout(k, 100)); } r.end(); } else r.end(b); });
  await new Promise(k => srv.listen(port, k));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(gesture ? ['--autoplay-policy=no-user-gesture-required'] : [])] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, ...(ua ? { userAgent: ua } : {}) }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'))); page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels/.test(m.text())) errs.push(m.type() + ': ' + m.text().slice(0, 400)); });
  if (test) await page.addInitScript(t => { window.__TG_TEST = t; }, test); if (init) await page.addInitScript(init);
  await page.goto(`http://localhost:${port}/`); return { browser, ctx, page, errs, close: async () => { await browser.close(); srv.close(); } };
}
