/* ---------------------------------------------------------------
   CORE: math helpers, seeded random, noise
   --------------------------------------------------------------- */
const PI = Math.PI, TAU = PI * 2, DEG = PI / 180;
const { sin, cos, abs, min, max, floor, ceil, sqrt, exp, pow, atan2, round, sign } = Math, hypot = (x, y = 0, z = 0) => sqrt(x * x + y * y + z * z);   // Math.hypot is many times slower
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
const wrapAng = a => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };
const dampAng = (a, b, k, dt) => a + wrapAng(b - a) * (1 - exp(-k * dt));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rndi = (a, b) => floor(rnd(a, b + 1));
const pick = a => a[floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
const easeOutBack = t => { const c = 1.70158; return 1 + (c + 1) * pow(t - 1, 3) + c * pow(t - 1, 2); };
const easeOutCubic = t => 1 - pow(1 - t, 3);

/** Small fast seeded generator, so a seed always rebuilds the same map. */
function makeRng(seed) {
  let s = seed >>> 0;
  const f = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (a, b) => a + f() * (b - a);
  f.int = (a, b) => floor(a + f() * (b - a + 1));
  f.pick = a => a[floor(f() * a.length)];
  return f;
}

/** Seeded 2D gradient noise, roughly -1..1. */
function makeNoise(seed) {
  const r = makeRng(seed), p = new Uint8Array(512), gx = new Float32Array(256), gz = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; const a = r() * TAU; gx[i] = cos(a); gz[i] = sin(a); }
  for (let i = 255; i > 0; i--) { const j = floor(r() * (i + 1)), t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const q = t => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const xi = floor(x), yi = floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const u = q(xf), v = q(yf);
    const g = (h, a, b) => gx[h] * a + gz[h] * b;
    const n00 = g(p[p[X] + Y], xf, yf), n10 = g(p[p[X + 1] + Y], xf - 1, yf);
    const n01 = g(p[p[X] + Y + 1], xf, yf - 1), n11 = g(p[p[X + 1] + Y + 1], xf - 1, yf - 1);
    return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v) * 1.5;
  };
}

/** sRGB hex -> linear [r,g,b]. */
function lin(hex) {
  const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : pow((v + .055) / 1.055, 2.4); };
  return [f(hex >> 16 & 255), f(hex >> 8 & 255), f(hex & 255)];
}
const v3 = hex => { const c = lin(hex); return new THREE.Vector3(c[0], c[1], c[2]); };
const mixHex = (a, b, t) => {
  const f = s => round(lerp(a >> s & 255, b >> s & 255, t));
  return f(16) << 16 | f(8) << 8 | f(0);
};
const cssHex = h => '#' + h.toString(16).padStart(6, '0');
const fmt = n => {
  n = floor(n);
  if (n < 1e4) return '' + n;
  if (n < 1e6) return (n / 1e3).toFixed(n < 1e5 ? 1 : 0) + 'K';
  if (n < 1e9) return (n / 1e6).toFixed(n < 1e8 ? 1 : 0) + 'M';
  return (n / 1e9).toFixed(1) + 'B';
};
const mmss = t => { t = max(0, floor(t)); return floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

/** Terrain grid: GN x GN cells of GS metres, centred on the origin. */
const GN = 160, GS = 2.5, GH = GN * GS / 2;

/** Where automated tests plug in. Undefined for players. */
const TEST = window.__TG_TEST || null;

/** A mouse and keyboard, not a touch screen. */
const PC = (() => { try { return matchMedia('(hover:hover) and (pointer:fine)').matches; } catch (_) { return false; } })();
/** iPhones and iPads hide how many cores and how much memory they have, so they are not judged by that. */
const APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
