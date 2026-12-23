// node build.mjs [address]   builds build/game.html (one file) and site/ (installable web app).
// The address, such as https://tumblegeddon.onrender.com/, makes link previews work.
import fs from 'fs'; import crypto from 'crypto'; import { execFileSync } from 'child_process';
const files = JSON.parse(fs.readFileSync('src/order.json', 'utf8'));
const js = files.map(f => fs.readFileSync(`src/${f}.js`,'utf8')).join('\n') + `\n/* ten seconds of black silence, used only to keep the screen on */\nconst KEEP_MP4 = '${fs.readFileSync('src/keep.mp4').toString('base64')}';\nconst KEEP_WEBM = '${fs.readFileSync('src/keep.webm').toString('base64')}';`;
fs.mkdirSync('build', { recursive: true }); if (!fs.existsSync('build/three.min.js')) execFileSync('npx', ['esbuild', 'src/three-entry.js', '--bundle', '--minify', '--format=iife', '--global-name=THREE', '--outfile=build/three.min.js'], { stdio: 'inherit' });
const three = fs.readFileSync('build/three.min.js','utf8');
// Every length in the stylesheet is multiplied by --p, the size of one design pixel, which the game sets to suit the screen.
const css = fs.readFileSync('src/style.css','utf8').replace(/(@media\([^)]*\)|env\([^)]*\)|--p:1px|--wide:[^;]*;)|(-?)(\d*\.?\d+)px/g, (m, keep, neg, n) => keep || +n === 0 ? m : `calc(var(--p)*${neg}${n})`);
let html = fs.readFileSync('src/index.html','utf8');
const put = (tag, body) => { if (!html.includes(tag)) throw new Error('missing ' + tag); html = html.split(tag).join('\u0000').replace('\u0000', () => body).split('\u0000').join(''); };
const b64 = f => fs.readFileSync(f).toString('base64');
const fonts = `@font-face{font-family:"Titan One";src:url(data:font/woff2;base64,${b64('node_modules/@fontsource/titan-one/files/titan-one-latin-400-normal.woff2')}) format("woff2");font-weight:400}\n@font-face{font-family:Fredoka;src:url(data:font/woff2;base64,${b64('node_modules/@fontsource/fredoka/files/fredoka-latin-600-normal.woff2')}) format("woff2");font-weight:500 700}`;
put('/*FONTS*/', fonts); put('/*CSS*/', css); put('/*THREE*/', three); put('/*GAME*/', js);
// the recordings: fresh from tools/audio.py, or the ones already in the last site build
const audio = new Map(fs.readFileSync('src/09_audio_data.js', 'utf8').match(/[\w-]+\.(?:webms?|mp3s?)/g).map(f => [f, fs.readFileSync((fs.existsSync('audio/out/' + f) ? 'audio/out/' : 'site/audio/') + f)])), putAudio = d => { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); for (const [f, b] of audio) fs.writeFileSync(d + '/' + f, b); };
fs.writeFileSync('build/game.html', html); putAudio('build/audio');
// the same page for claude.ai, which only takes ordinary sound files beside a page: MP3 only (with no Opus sample to try, the game settles on MP3)
{ const plain = f => f.replace(/\.mp3s$/, '.mp3'), data = fs.readFileSync('src/09_audio_data.js', 'utf8').trimEnd(), probe = data.match(/probe:\s*(['"])[^'"]*\1/); if (!html.includes(data) || !probe) throw new Error('claude build: audio data not found');
  fs.rmSync('build/claude', { recursive: true, force: true }); fs.mkdirSync('build/claude/audio', { recursive: true }); fs.writeFileSync('build/claude/index.html', html.replace(data, () => data.replace(probe[0], "probe: ''").replace(/\.mp3s/g, '.mp3'))); for (const [f, b] of audio) if (/\.mp3s?$/.test(f)) fs.writeFileSync('build/claude/audio/' + plain(f), b); }
console.log('built', (html.length/1024).toFixed(0)+'KB', 'game code', (js.length/1024).toFixed(0)+'KB', js.split('\n').length+' lines');

/* ---------- the version for its own web address: installable, shareable, works offline ---------- */
if (fs.existsSync('art/share-final.png')) {
  const url = (process.argv[2] || process.env.SITE_URL || '').replace(/\/?$/, '/'), abs = f => (url === '/' ? '' : url) + f, about = 'One lost sock against ten minutes of angry laundry. A fast, silly 3D survivor game you play free in your browser, on phone or PC, by touch, keyboard or controller.';
  fs.rmSync('site', { recursive: true, force: true }); for (const d of ['site/icons', 'site/shots']) fs.mkdirSync(d, { recursive: true }); putAudio('site/audio');
  execFileSync('python3', ['tools/images.py']);
  const head = `<meta name="description" content="${about}">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Tumblegeddon">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tumblegeddon">
<meta property="og:title" content="Tumblegeddon">
<meta property="og:description" content="${about}">
${url === '/' ? '' : `<meta property="og:url" content="${url}">\n<link rel="canonical" href="${url}">\n`}<meta property="og:image" content="${abs('share.jpg')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A knitted sock leaps away from a crowd of angry dust bunnies, towels and spools">
<meta name="twitter:card" content="summary_large_image">
`;
  const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('site build: missing ' + a.slice(0, 40)); return s.replace(a, () => b); };
  let web = swap(html, 'const SITE = false;', 'const SITE = true;'); web = swap(web, '<meta name="theme-color"', head + '<meta name="theme-color"'); web = web.replace(/<meta name="claude:search"[^>]*>\n/, ''); web = swap(web, '<html lang="en">', '<!-- Uses three.js (MIT) and the fonts Titan One and Fredoka (SIL Open Font License). Full notices in licenses.txt -->\n<html lang="en">');
  const man = JSON.stringify(JSON.parse(fs.readFileSync('src/site/manifest.json', 'utf8')), null, 2); fs.writeFileSync('site/index.html', web); fs.writeFileSync('site/manifest.webmanifest', man);
  const h = crypto.createHash('sha256').update(web).update(man); for (const f of fs.readdirSync('site/icons').sort()) h.update(fs.readFileSync('site/icons/' + f)); const ver = h.digest('hex').slice(0, 10); fs.writeFileSync('site/sw.js', fs.readFileSync('src/site/sw.js', 'utf8').replace('__VERSION__', ver));
  const lic = (n, f) => `${n}\n${'='.repeat(n.length)}\n\n${fs.readFileSync(f, 'utf8').trim()}\n`; fs.writeFileSync('site/licenses.txt', ['Tumblegeddon is built with the following open source work.\n', lic('three.js', 'node_modules/three/LICENSE'), lic('Titan One', 'node_modules/@fontsource/titan-one/LICENSE'), lic('Fredoka', 'node_modules/@fontsource/fredoka/LICENSE'), 'Music and sound effects\n=======================\n\nMade for Tumblegeddon with ElevenLabs Music and ElevenLabs Sound Effects.\n'].join('\n\n'));
  console.log('site', ver, url === '/' ? '(no address yet)' : url, fs.readdirSync('site').join(' '));
}
