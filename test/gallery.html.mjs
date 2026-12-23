// Renders every model on a contact sheet: node test/gallery.html.mjs <group> [cols]
import { open, shot } from './lib.mjs';
const [, , group = 'EnemyGeo', only = '', size = '230', yawArg = '0.55'] = process.argv;
const { browser, page, errs } = await open({ w: 1150, h: 720, touch: false });
await page.waitForFunction(() => window.__G && __G.Game.state !== 'boot');
const names = await page.evaluate(([group, only, size, yaw0]) => {
  const { Gfx, THREE, U, Quality } = __G, src = __G[group]; const { r } = Gfx; size = +size;
  document.querySelectorAll('#app>*:not(canvas)').forEach(e => e.style.display = 'none');
  const W = 1150, cols = Math.floor(W / size); const names = Object.keys(src).filter(k => !only || only.split(',').includes(k));
  U.uFog.value.x = 0; U.uCloud.value.x = 0; r.setPixelRatio(1); r.setSize(W, 720, false); r.setClearColor(0x8fb8a0, 1); r.setRenderTarget(null); r.clear(); r.autoClear = false; r.setScissorTest(true);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 100), out = [];
  names.forEach((k, i) => {
    const sc = new THREE.Scene(); let g = src[k]; g = typeof g === 'function' ? g.call(src) : g; const bones = !!g.attributes.aBone;
    const mat = __G.objMat(bones ? { bones: 24 } : {}); let mesh;
    if (bones) { mesh = new THREE.Mesh(g, mat); } else { const P = new __G.Pool(g, 1, mat); P.begin(); P.put(0, 0, 0, +yaw0, 1); P.end(); mesh = P.mesh; Gfx.scene.remove(mesh); Gfx.pools.pop(); }
    if (bones) { mesh.rotation.y = +yaw0; mesh.updateMatrixWorld(); } mesh.frustumCulled = false; sc.add(mesh);
    const p = g.attributes.position.array; let y0 = 1e9, y1 = -1e9, m = 0; for (let j = 0; j < p.length; j += 3) { y0 = Math.min(y0, p[j + 1]); y1 = Math.max(y1, p[j + 1]); m = Math.max(m, Math.hypot(p[j], p[j + 2])); }
    const cy = (y0 + y1) / 2, rad = Math.max((y1 - y0) / 2, m * .85) * 1.1; cam.position.set(0, cy + rad * 1.5, rad * 4.1); cam.lookAt(0, cy, 0); cam.updateMatrixWorld();
    const x = (i % cols) * size, y = 720 - size - Math.floor(i / cols) * size; r.setViewport(x, y, size, size); r.setScissor(x, y, size, size); r.setClearColor(i & 1 ? 0x7fae90 : 0x8fb8a0, 1); r.clear(); r.render(sc, cam); out.push(k + ':' + Math.round(g.attributes.position.count / 3));
  });
  return out;
}, [group, only, size, yawArg]);
await shot(page, 'gallery'); console.log(names.join('  ')); console.log(errs.filter(e => !/ReadPixels/.test(e)).join('\n').slice(0, 2500)); await browser.close();
