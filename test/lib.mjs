import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = (() => { try { return require('playwright'); } catch (_) { return require('/opt/npm-tools/node_modules/playwright'); } })();
import fs from 'fs';
export async function open({ w = 390, h = 844, dpr = 1, test = { manual: true, keep: true }, file = 'build/game.html', touch = true, init } = {}) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text().slice(0, 1500)); else if (process.env.LOG) console.log('LOG', m.text().slice(0, 600)); });
  if (test) await page.addInitScript(t => { window.__TG_TEST = t; }, test);
  if (init) await page.addInitScript(init);
  await page.goto('file://' + process.cwd() + '/' + file);
  return { browser, ctx, page, errs };
}
export async function shot(page, name) { await page.screenshot({ path: `shots/${name}.png` }); }
