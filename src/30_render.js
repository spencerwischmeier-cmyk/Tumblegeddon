/* ---------------------------------------------------------------
   RENDERER: textures, materials, instanced pools, camera, frame
   --------------------------------------------------------------- */
const Gfx = {
  r: null, scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(62, 1, .25, 900),
  w: 1, h: 1, dpr: 1, scale: 1, pools: [], casters: [], calls: 0, tris: 0,

  init() {
    const c = $('gl');
    const r = this.r = new THREE.WebGLRenderer({ canvas: c, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!(TEST && TEST.keep) });
    r.outputColorSpace = THREE.LinearSRGBColorSpace;   // the shaders encode sRGB themselves
    r.toneMapping = THREE.NoToneMapping;
    r.setClearColor(0x88bbee, 1); this.scene.matrixWorldAutoUpdate = false;
    r.info.autoReset = false;
    U.uWeave.value = makeWeaveTex(); U.uNoise.value = makeNoiseTex(); U.uKnit.value = makeKnitTex(); U.uMat.value = makeMatTex(); U.uFold.value = makeFoldTex(); this.initPost();
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); if (Game.state === 'play') Game.pause(); });
    c.addEventListener('webglcontextrestored', () => setTimeout(() => { if (T.mat) { this.bake(); Game.dirty = true; } }, 0));
    new ResizeObserver(() => this.resize()).observe($('app'));
    this.resize();
  },
  /** Hand every shader to the driver at once, so it can build them side by side while the loading bar moves. */
  async compileAll() {
    if (!this.r.extensions.has('KHR_parallel_shader_compile')) return;
    const all = new Set([this.mDown, this.mUp, this.mFin, T.mat, T.mat.userData.depth, T.mat.userData.top]), s = new THREE.Scene(); this.scene.traverse(o => { const m = o.material; if (!m) return; all.add(m); for (const k of ['depth', 'top']) if (m.userData[k]) all.add(m.userData[k]); }); for (const m of all) { const q = new THREE.Mesh(this.fsq.geometry, m); q.matrixAutoUpdate = false; s.add(q); }
    try { await Promise.race([this.r.compileAsync(s, this.cam), new Promise(r => setTimeout(r, 9000))]); } catch (_) { /* they are built one by one instead */ }
  },
  resize() {
    const a = $('app'), w = max(1, a.clientWidth), h = max(1, a.clientHeight);
    this.w = w; this.h = h; if (Game.state !== 'boot') Game.dirty = true;
    this.dpr = min(max(devicePixelRatio || 1, Quality.ss || 1), Quality.maxDpr, sqrt((Quality.maxPx || 4) * 1e6 / (w * h))) * this.scale;      // big monitors get a ceiling on pixels, so full screen stays fast
    this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.sizePost();
    UI.fit(w, h);
  },

  /** Cheap "could this be on screen" test for things beyond viewCut (squared metres). */
  viewCut: 26 * 26, vf: [0, 0, 0, 1],
  inView(x, y, z, s) { const c = this.cam.position, v = this.vf; return (x - c.x) * v[0] + (y - c.y) * v[1] + (z - c.z) * v[2] > v[3] * hypot(x - c.x, y - c.y, z - c.z) - 6 - s * 3; },
  aim() { const e = this.cam.matrixWorld.elements, v = this.vf; v[0] = -e[8]; v[1] = -e[9]; v[2] = -e[10]; const t = Math.tan(this.cam.fov * DEG / 2); v[3] = 1 / sqrt(1 + t * t * (1 + this.cam.aspect * this.cam.aspect)); },

  /* ---------- sun shadows ---------- */
  sunCam: new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 320), shRT: null, shSize: 0, shEvery: 1,
  setShadow(size, range, soft) {
    this.shRange = range; if (size !== this.shSize) { this.shSize = size; if (this.shRT) { this.shRT.depthTexture.dispose(); this.shRT.dispose(); this.shRT = null; U.uShadow.value = null; } if (size) { const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.shRT = new THREE.WebGLRenderTarget(size, size, { depthTexture: d, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); U.uShadow.value = d; const r = this.r; r.setRenderTarget(this.shRT); r.setClearColor(0xffffff, 1); r.clear(); r.setRenderTarget(null); } }
    U.uShP.value.set(size ? .86 : 0, size ? 1 / size : 1, soft ? 1 : 0, range / (size || 1) * 2.6 + .015); this.sunCam.layers.set(1);
  },
  /** Which ground tiles can this camera see? Boxes, not spheres, so far fewer are drawn. */
  tiles(cam, out) {
    const M = _m1.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
    for (const o of T.meshes) {
      const b = o.userData.box; let l = 0, r = 0, d = 0, u = 0, n = 0, f = 0; for (let k = 0; k < 8; k++) { const x = b[k & 1], y = b[2 + (k >> 1 & 1)], z = b[4 + (k >> 2)], X = M[0] * x + M[4] * y + M[8] * z + M[12], Y = M[1] * x + M[5] * y + M[9] * z + M[13], Z = M[2] * x + M[6] * y + M[10] * z + M[14], w = M[3] * x + M[7] * y + M[11] * z + M[15]; if (X < -w) l++; if (X > w) r++; if (Y < -w) d++; if (Y > w) u++; if (Z < -w) n++; if (Z > w) f++; }
      out(o, l < 8 && r < 8 && d < 8 && u < 8 && n < 8 && f < 8);
    }
  },
  shadowPass() {
    const c = this.sunCam, R = this.shRange, s = U.uSunDir.value, sy = sin(Cam.yaw), cy = cos(Cam.yaw), run = Game.run, k = run ? R * .52 : 0; const fx = P.x + sy * k, fz = P.z + cy * k, fy = P.y; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 300; c.updateProjectionMatrix();
    c.position.set(fx + s.x * 150, fy + s.y * 150, fz + s.z * 150); c.lookAt(fx, fy, fz); c.updateMatrixWorld();
    // Snap to whole shadow texels so edges do not crawl while you move.
    const t = 2 * R / this.shSize, m = c.matrixWorldInverse, e = m.elements, ox = e[12] % t, oy = e[13] % t; c.position.x += e[0] * ox + e[1] * oy; c.position.y += e[4] * ox + e[5] * oy; c.position.z += e[8] * ox + e[9] * oy; c.updateMatrixWorld(); U.uSunVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    this.tiles(c, (o, v) => { o.visible = v; });
    const sc = this.scene, L = this.cast || (this.cast = []); L.length = 0; for (const o of sc.children) if (o.visible && o.userData.cast && o.material.userData.depth) { if (!(o.layers.mask & 2)) o.layers.enable(1); L.push(o, o.material, o.geometry); if (o.userData.shGeo) o.geometry = o.userData.shGeo; o.material = o.material.userData.depth; }
    const r = this.r; r.setRenderTarget(this.shRT); r.setClearColor(0xffffff, 1); r.clear(); r.render(sc, c); for (let i = 0; i < L.length; i += 3) { L[i].material = L[i + 1]; L[i].geometry = L[i + 2]; }
  },

  /* ---------- baked once per map: sunlight and ground colour seen from above ---------- */
  farRT: null, farSize: 0, gndRT: null,
  /** Everything that stays put casts into one shadow map covering the whole world, so distant hills and trees are lit properly at almost no cost. */
  bake() {
    const r = this.r, size = Quality.farSh || 1024, s = U.uSunDir.value, sc = this.scene, L = [];
    if (size !== this.farSize || !this.farRT) {
      if (this.farRT) { this.farRT.depthTexture.dispose(); this.farRT.dispose(); } this.farSize = size;
      const d = new THREE.DepthTexture(size, size, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
      this.farRT = new THREE.WebGLRenderTarget(size, size, { depthTexture: d, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    }
    const c = this.farCam, u = V3(0, 0, 1), y0 = T.hMin, y1 = T.hMax; c.up.copy(abs(s.z) > abs(s.x) ? V3(1, 0, 0) : u); c.position.set(s.x * 400, s.y * 400, s.z * 400); c.lookAt(0, 0, 0); c.updateMatrixWorld();
    let a = 1e9, b = -1e9, e = 1e9, f = -1e9, n = 1e9, m = -1e9; const v = V3();
    for (const x of [-GH, GH]) for (const z of [-GH, GH]) for (const y of [y0 - 1, y1 + 4]) { v.set(x, y, z).applyMatrix4(c.matrixWorldInverse); a = min(a, v.x); b = max(b, v.x); e = min(e, v.y); f = max(f, v.y); n = min(n, -v.z); m = max(m, -v.z); }
    c.left = a; c.right = b; c.bottom = e; c.top = f; c.near = n - 2; c.far = m + 2; c.updateProjectionMatrix(); U.uFarVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const keepVP = U.uSunVP.value.clone(); U.uSunVP.value.copy(U.uFarVP.value); U.uFarSh.value = null;
    for (const q of World.all) q.fillAll();
    for (const o of sc.children) { const w = o.visible; L.push([o, w, o.material, o.geometry]); o.visible = !!(o.userData.still && o.userData.cast && o.material.userData.depth); if (o.visible) { if (o.userData.shGeo) o.geometry = o.userData.shGeo; o.material = o.material.userData.depth; } }
    r.setRenderTarget(this.farRT); r.setClearColor(0xffffff, 1); r.autoClear = false; r.clear(); c.layers.enableAll(); r.render(sc, c);
    for (const [o, w, mt, g] of L) { o.visible = w; o.material = mt; o.geometry = g; }
    U.uSunVP.value.copy(keepVP); U.uFarSh.value = this.farRT.depthTexture; const px = max(b - a, f - e) / size; U.uFarP.value.set(1 / size, 1, Quality.tier > 0 ? 1 : 0, px * 1.5 + .12);
    /* the ground's own colour and light, small and blurry: props, foes and grass pick their bounce light up from it */
    if (!this.gndRT) { this.gndRT = new THREE.WebGLRenderTarget(512, 512, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false }); this.gndS = new THREE.Scene(); this.gndS.matrixWorldAutoUpdate = false; }
    const G = this.gndS, gm = T.mat.userData.top; G.children.length = 0; for (const o of T.meshes) { const q = new THREE.Mesh(o.geometry, gm); q.frustumCulled = false; q.matrixAutoUpdate = false; G.children.push(q); }
    r.setRenderTarget(this.gndRT); r.setClearColor(0x000000, 1); r.clear(); r.render(G, this.fsC); r.setRenderTarget(null); U.uGround.value = this.gndRT.texture; for (const q of World.all) q.refresh(P.x, P.z, 0);
  },
  farCam: new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900),

  /* ---------- picture finishing ---------- */
  post: false, msaa: 0, glowAt: 1.3,      // only light above this glows
  initPost() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.fsq = new THREE.Mesh(g); this.fsq.frustumCulled = false; this.fsS = new THREE.Scene(); this.fsS.add(this.fsq); this.fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vs = 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', mk = (fs, un) => new THREE.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false });
    this.mDown = mk(`varying vec2 u; uniform sampler2D tex; uniform vec4 px; void main(){ vec2 d=px.xy; vec3 c=texture(tex,u+d*vec2(-1.,-1.)).rgb+texture(tex,u+d*vec2(1.,-1.)).rgb+texture(tex,u+d*vec2(-1.,1.)).rgb+texture(tex,u+d*vec2(1.,1.)).rgb; c*=.25; if(px.z>0.){ c=min(c,vec3(9.)); float b=max(c.r,max(c.g,c.b)); c*=clamp((b-px.z)/max(b,.001),0.,1.); } gl_FragColor=vec4(c,1.); }`, { tex: { value: null }, px: { value: new THREE.Vector4() } });
    this.mUp = mk(`varying vec2 u; uniform sampler2D tex,lo; uniform vec4 px; void main(){ vec2 d=px.xy; vec3 c=texture(lo,u+d*vec2(-1.,0.)).rgb+texture(lo,u+d*vec2(1.,0.)).rgb+texture(lo,u+d*vec2(0.,1.)).rgb+texture(lo,u+d*vec2(0.,-1.)).rgb+(texture(lo,u+d*vec2(-.7,-.7)).rgb+texture(lo,u+d*vec2(.7,-.7)).rgb+texture(lo,u+d*vec2(-.7,.7)).rgb+texture(lo,u+d*vec2(.7,.7)).rgb); gl_FragColor=vec4(texture(tex,u).rgb+c*.125*px.w,1.); }`, { tex: { value: null }, lo: { value: null }, px: { value: new THREE.Vector4() } });
    this.mFin = mk(`varying vec2 u; uniform sampler2D tex,blm; uniform vec4 fx,px; uniform float aa; ${GLSL_TONE}
      vec3 S(vec2 p){ return texture(tex,p).rgb; } float lum(vec3 c){ return dot(c,vec3(.3,.59,.11))/(1.+dot(c,vec3(.3,.59,.11))); }
      void main(){ vec2 c=u-.5; vec3 o=S(u);
        if(aa>.5){ vec2 d=px.xy; vec3 a=S(u+d*vec2(-1.,-1.)),b=S(u+d*vec2(1.,-1.)),e=S(u+d*vec2(-1.,1.)),f=S(u+d); float A=lum(a),B=lum(b),C=lum(e),D=lum(f),M=lum(o),lo=min(M,min(min(A,B),min(C,D))),hi=max(M,max(max(A,B),max(C,D)));
          vec2 g=vec2(-((A+B)-(C+D)),(A+C)-(B+D)); float r=1./(min(abs(g.x),abs(g.y))+max((A+B+C+D)*.03,.002)); g=clamp(g*r,-6.,6.)*d; vec3 h=.5*(S(u+g*-.167)+S(u+g*.167)), k=h*.5+.25*(S(u-g*.5)+S(u+g*.5)); float K=lum(k); o=K<lo||K>hi?h:k; }
        if(px.z>.01){ vec3 a=S(u+px.xy*vec2(0.,2.)),b=S(u-px.xy*vec2(0.,2.)),e=S(u+px.xy*vec2(2.,0.)),f=S(u-px.xy*vec2(2.,0.)); o=clamp(o+(o*4.-a-b-e-f)*px.z,min(min(a,b),min(min(e,f),o)),max(max(a,b),max(max(e,f),o))); }      // crisp edges when the picture is smaller than the screen
        if(fx.x>.01){ float r=dot(c,c)*fx.x; vec3 s=o; for(int i=1;i<6;i++) s+=S(u-c*r*float(i)*.13); o=s/6.; }
        o+=texture(blm,u).rgb*fx.y; o*=1.-fx.z*smoothstep(.25,1.05,length(c*vec2(1.12,1.))*1.35);
        o=tone(o); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); gl_FragColor=vec4(o+(n-.5)/200.,1.); }`,
      { tex: { value: null }, blm: { value: null }, fx: { value: new THREE.Vector4(0, .32, .3, 0) }, px: { value: new THREE.Vector4() }, aa: { value: 0 }, uGrade: U.uGrade, uTint: U.uTint, uShade: U.uShade, uGlow: U.uGlow });
  },
  sizePost() {
    if (!this.mFin) return; for (const t of this.rts || []) t.dispose(); this.rts = []; if (!this.post) return; const W = max(8, floor(this.w * this.dpr)), H = max(8, floor(this.h * this.dpr)), hdr = this.hdr || (this.hdr = this.pickFormat()), mk = (w, h, o = {}) => { const t = new THREE.WebGLRenderTarget(max(2, w), max(2, h), { ...hdr, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o }); this.rts.push(t); return t; };
    this.main = mk(W, H, { depthBuffer: true, samples: this.msaa }); this.dn = []; let w = W >> 2, h = H >> 2; for (let i = 0; i < 4 && min(w, h) > 5; i++) { this.dn.push([mk(w, h), mk(w, h)]); w >>= 1; h >>= 1; }
  },
  /** Compact HDR if the phone can draw to it, then half float, then plain 8-bit. */
  pickFormat() {
    const r = this.r, gl = r.getContext(), has = e => r.extensions.has(e); has('EXT_color_buffer_float'); has('EXT_color_buffer_half_float');
    for (const f of [{ type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat }, { type: THREE.HalfFloatType, format: THREE.RGBAFormat }, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat }]) { let ok = false; for (const samples of [4, 0]) { const t = new THREE.WebGLRenderTarget(8, 8, { ...f, samples, depthBuffer: true, generateMipmaps: false }); while (gl.getError()) { /* clear old errors */ } r.setRenderTarget(t); r.clear(); ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError(); r.setRenderTarget(null); t.dispose(); if (!ok) break; } if (ok) return f; } return { type: THREE.UnsignedByteType, format: THREE.RGBAFormat };
  },
  quad(m, t) { this.fsq.material = m; this.r.setRenderTarget(t); this.r.render(this.fsS, this.fsC); },
  render() {
    const r = this.r; r.info.reset(); U.uTime.value = Clock.t % 3600; r.autoClear = false;
    if (this.shSize && (this.fr = (this.fr | 0) + 1) % this.shEvery === 0) this.shadowPass(); U.uDirect.value = this.post ? 0 : 1; this.tiles(this.cam, (o, v) => { o.visible = v; });
    r.setRenderTarget(this.post ? this.main : null); r.setClearColor(0x88bbee, 1); r.clear(); r.render(this.scene, this.cam); this.calls = r.info.render.calls; this.tris = r.info.render.triangles; if (!this.post) return;
    const D = this.dn, mD = this.mDown.uniforms, mU = this.mUp.uniforms, F = this.mFin.uniforms; let src = this.main;
    D.forEach(([a], i) => { mD.tex.value = src.texture; mD.px.value.set((i ? .5 : 1) / src.width, (i ? .5 : 1) / src.height, i ? 0 : this.glowAt, 0); this.quad(this.mDown, a); src = a; });
    let lo = D[D.length - 1][0]; for (let i = D.length - 2; i >= 0; i--) { mU.tex.value = D[i][0].texture; mU.lo.value = lo.texture; mU.px.value.set(1 / lo.width, 1 / lo.height, 0, 1.05); this.quad(this.mUp, D[i][1]); lo = D[i][1]; }
    F.tex.value = this.main.texture; F.blm.value = lo.texture; F.px.value.set(.5 / this.main.width, .5 / this.main.height, clamp(((devicePixelRatio || 1) / this.dpr - 1) * .4, 0, .3), 0); F.aa.value = this.msaa ? 0 : 1; F.fx.value.x = Game.run ? sstep(.5, 1, Cam.fovK) * .95 : 0; this.quad(this.mFin, null);
  }
};

/* ---------- small procedural textures ---------- */
function dataTex(d, w, h, o = {}) {
  const t = new THREE.DataTexture(d, w, h, o.f || THREE.RGBAFormat, o.t || THREE.UnsignedByteType);
  t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.magFilter = o.near ? THREE.NearestFilter : THREE.LinearFilter;
  t.minFilter = o.near ? THREE.NearestFilter : o.nomip ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = !o.near && !o.nomip; t.anisotropy = o.aniso || 1; t.needsUpdate = true;
  return t;
}
/** r = woven threads, g = felt fuzz, ba = bumps. Tiles once per metre or so. */
function makeWeaveTex() {
  const S = 128, d = new Uint8Array(S * S * 4), R = makeRng(5), N = new Float32Array(S * S), n = 16;
  for (let i = 0; i < S * S; i++) N[i] = R();
  const H = (x, y) => { x = (x + S) % S; y = (y + S) % S; const u = x / S * n, v = y / S * n, over = (floor(u) + floor(v)) & 1; const a = abs((u % 1) - .5) * 2, b = abs((v % 1) - .5) * 2; return over ? (1 - a * a) * (.75 + .25 * (1 - b)) : (1 - b * b) * (.75 + .25 * (1 - a)); };
  const F = (x, y) => { let s = 0; for (let k = -2; k <= 2; k++) s += N[((y + k + S) % S) * S + (x + k * (y & 1 ? 1 : -1) + S) % S]; return s / 5; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, h = H(x, y), f = F(x, y) * .75 + N[y * S + x] * .25;
    d[i] = 255 * clamp01(h * .82 + f * .22); d[i + 1] = 255 * clamp01(.5 + (f - .5) * 1.7);
    d[i + 2] = 127.5 + 127 * clamp((H(x + 1, y) - H(x - 1, y)) * .5, -1, 1); d[i + 3] = 127.5 + 127 * clamp((H(x, y + 1) - H(x, y - 1)) * .5, -1, 1);
  }
  return dataTex(d, S, S, { aniso: 4 });
}
/** Knitted stitches, six by six of them: rg = how steeply the yarn rises across and along, b = its height. */
function makeKnitTex() {
  const S = 384, n = 6, H = new Float32Array(S * S), d = new Uint8Array(S * S * 4), R = makeRng(8), W = Float32Array.from({ length: n * n }, () => R() - .5), fuzz = tileNoise(61, 48);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const c = x / S * n, e = abs(c % 1 - .5) * 2, v = y / S * n + e * .6, row = floor(v), w = W[row % n * n + floor(c)], k = clamp01((v - row - .5) * (1 + w * .1) + .5), a = abs(k - .5) * 2, r = max(0, 1 - a * a), b = 1 - e;
    H[y * S + x] = clamp01(.05 + pow(r, .75) * (1 - .55 * pow(e, 7)) * (1 - .75 * pow(b, 7)) * (.86 + w * .07 + .055 * sin((e * 2.4 + k * 1.3) * TAU)) + (fuzz(x / S, y / S) - .5) * .07);
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, q = i * 4, X = S / n / 2 / 16, l = y * S + (x + S - 1) % S, r = y * S + (x + 1) % S, u = ((y + S - 1) % S) * S + x, o = ((y + 1) % S) * S + x; d[q] = 255 * clamp01(.5 + (H[r] - H[l]) * X); d[q + 1] = 255 * clamp01(.5 + (H[o] - H[u]) * X); d[q + 2] = 255 * H[i]; d[q + 3] = 255; }
  return dataTex(d, S, S, { aniso: 8 });
}
/** Smooth random values on a grid that repeats every n cells. */
function tileNoise(seed, n) {
  const R = makeRng(seed), g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = R();
  return (u, v) => { u = (u - floor(u)) * n; v = (v - floor(v)) * n; const i = u | 0, j = v | 0, a = u - i, b = v - j, x = a * a * (3 - 2 * a), y = b * b * (3 - 2 * b), i1 = i + 1 === n ? 0 : i + 1, r0 = (j === n ? 0 : j) * n, r1 = (j + 1 >= n ? 0 : j + 1) * n, p = g[r0 + i], q = g[r1 + i]; const l = p + (g[r0 + i1] - p) * x; return l + (q + (g[r1 + i1] - q) * x - l) * y; };
}
/** Surfaces for props and foes: r = felt, g = wood grain running up the texture, b = cotton puffs, a = towel loops. */
function makeMatTex() {
  const S = 128, d = new Uint8Array(S * S * 4), R = makeRng(5), N = Float32Array.from({ length: S * S }, () => R()), W = U.uWeave.value.image.data;
  const w1 = tileNoise(21, 4), w2 = tileNoise(22, 8), fib = tileNoise(23, 64), cell = (n, seed) => { const Q = makeRng(seed), p = Float32Array.from({ length: n * n * 2 }, () => Q()); return (u, v) => { const x = u * n, y = v * n, i = floor(x), j = floor(y); let m = 9; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const k = (((j + b) % n + n) % n * n + ((i + a) % n + n) % n) * 2, dx = i + a + p[k] - x, dy = j + b + p[k + 1] - y, q = dx * dx + dy * dy; if (q < m) m = q; } return sqrt(m); }; }, c1 = cell(5, 31), c2 = cell(11, 32), lp = cell(22, 33);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, u = x / S, v = y / S;
    d[i] = W[i + 1] * .72 + W[i] * .28;
    const bend = (w1(u, v) - .5) * .16 + (w2(u, v * .5) - .5) * .05, ring = abs((((u + bend) * 7) % 1 + 1) % 1 - .5) * 2, line = pow(ring, 5); d[i + 1] = 255 * clamp01(.82 - line * .55 + (fib(u, v * .06) - .5) * .42 + (N[y * S + x] - .5) * .08);
    d[i + 2] = 255 * clamp01((1 - c1(u, v) * .95) * .62 + (1 - c2(u, v)) * .38 + (N[y * S + x] - .5) * .07);
    d[i + 3] = 255 * clamp01(1.12 - lp(u, v) * 1.15 + (N[y * S + x] - .5) * .1);
  }
  return dataTex(d, S, S, { aniso: 2 });
}
/** Long soft drapes for cloth ground: rg = tilt, b = height, a = shading in the hollows. */
function makeFoldTex() {
  const S = 128, h = new Float32Array(S * S), a = tileNoise(41, 3), m = tileNoise(42, 4), e = tileNoise(44, 13), w = tileNoise(45, 4), z = tileNoise(46, 5), d = new Uint8Array(S * S * 4), fold = t => { t = .5 + .5 * sin(t * TAU); return t * t * (1.6 - .6 * t); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, W = w(u, v) * 1.5, Z = z(u, v) * 1.3, k = sstep(.36, .64, m(u, v));
    h[y * S + x] = a(u, v) * .42 + lerp(fold(u * 2 + v * 3 + W) * .36, fold(u * 4 - v * 2 + Z) * .28, k) * (.35 + .9 * a(v, u)) + e(u, v) * .05;
  }
  const at = (X, Y) => h[((Y + S) % S) * S + (X + S) % S];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, nx = at(x - 1, y) - at(x + 1, y), ny = at(x, y - 1) - at(x, y + 1), k = 7; let av = 0; av = (at(x - 7, y) + at(x + 7, y) + at(x, y - 7) + at(x, y + 7) + at(x - 5, y + 5) + at(x + 5, y - 5)) / 6;
    d[i * 4] = 127.5 + 127 * clamp(nx * k, -1, 1); d[i * 4 + 1] = 127.5 + 127 * clamp(ny * k, -1, 1); d[i * 4 + 2] = 255 * clamp01(h[i] * 1.2); d[i * 4 + 3] = 255 * clamp01(.74 + (h[i] - av) * 2.4);
  }
  return dataTex(d, S, S);
}
/** Soft tiling cloud noise in every channel. */
function makeNoiseTex() {
  const S = 128, d = new Uint8Array(S * S * 4), sum = new Float32Array(S * S);
  for (let c = 0; c < 4; c++) { sum.fill(0); let a = .5; for (const n of [4, 8, 16, 32]) { addNoise(sum, S, 90 + c * 7 + n, n, a); a *= .5; } for (let i = 0; i < S * S; i++) d[i * 4 + c] = 255 * clamp01((sum[i] / .9375 - .5) * 1.5 + .5); }
  return dataTex(d, S, S);
}
/** Add one octave of repeating smooth noise to a square picture, row by row. */
function addNoise(out, S, seed, n, amp) {
  const R = makeRng(seed), g = new Float32Array(n * n), k = S / n, w = new Float32Array(k); for (let i = 0; i < n * n; i++) g[i] = R(); for (let i = 0; i < k; i++) { const t = i / k; w[i] = t * t * (3 - 2 * t); }
  for (let y = 0; y < S; y++) { const j = y / k | 0, v = w[y % k], r0 = j * n, r1 = ((j + 1) % n) * n; for (let i = 0; i < n; i++) { const i1 = (i + 1) % n, a = g[r0 + i] + (g[r1 + i] - g[r0 + i]) * v, b = (g[r0 + i1] + (g[r1 + i1] - g[r0 + i1]) * v) - a, o = y * S + i * k; for (let x = 0; x < k; x++) out[o + x] += (a + b * w[x]) * amp; } }
}

/* ---------- materials ---------- */
const DEF_ALL = () => Object.fromEntries(Object.entries(U));
/** Models share materials wherever they can: fewer switches, faster frames. */
const MATS = {};
function objMat(o = {}) {
  const bones = o.bones || 0, key = !bones && !o.fs ? 'm' + (o.fade ? 1 : 0) + (o.back ? 1 : 0) + (o.knit ? 1 : 0) : ''; if (key && MATS[key]) return MATS[key];
  const own = { uOpacity: { value: 1 } }, defs = { TINTMUL: '1.0' }; if (o.fade) defs.FADE = 1; if (o.knit) defs.KNIT = 1; if (o.back) defs.BACKDROP = 1;
  if (bones) { defs.BONES = bones; own.uBones = { value: Array.from({ length: bones }, () => new THREE.Matrix4()) }; own.uBend = { value: new THREE.Vector4() }; own.uFlash = { value: 0 }; if (o.knit) own.uLook = { value: new THREE.Vector2() }; }
  const head = bones ? VS_BONES : VS_INST, m = new THREE.ShaderMaterial({ defines: defs, uniforms: { ...DEF_ALL(), ...own }, vertexShader: head + VS_OBJ_MAIN, fragmentShader: FS_OBJ }), depth = () => new THREE.ShaderMaterial({ defines: bones ? { BONES: bones } : {}, uniforms: bones ? m.uniforms : { uSunVP: U.uSunVP }, vertexShader: head + VS_DEPTH_MAIN, fragmentShader: FS_DEPTH, side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 4 });
  m.userData.depth = bones ? depth() : MATS.depth || (MATS.depth = depth()); if (key) MATS[key] = m; return m;
}

/* ---------- instanced pool: one draw call for many copies of a model ---------- */
class Pool {
  /** o.lod: merge distance for the cheap version used far away and in shadows. o.farAt: switch distance. */
  constructor(geo, cap, mat, o = {}) {
    this.g = geo; this.gt = (geo.index ? geo.index.count : geo.attributes.position.count) / 3; this.cap = cap; this.n = 0; this.fn = 0; this.a = new Float32Array(cap * 12); this.b = this.bind(geo, this.a);
    const m = this.mesh = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = o.order ?? 1; m.matrixAutoUpdate = false; m.userData.cast = o.cast !== false; Gfx.scene.add(m); Gfx.pools.push(this);
    if (o.lod) {
      const lo = o.lodGeo || simplify(geo, o.lod); this.sh = lo; for (const k of ['iA', 'iB', 'iC']) lo.setAttribute(k, geo.attributes[k]); lo.instanceCount = 0; m.userData.shGeo = lo;
      this.farAt = (o.farAt || 24) ** 2; this.fa = new Float32Array(cap * 12); this.fn = 0; const fg = this.fg = lo.clone(); this.fb = this.bind(fg, this.fa); const f = this.fmesh = new THREE.Mesh(fg, mat); f.frustumCulled = false; f.renderOrder = m.renderOrder + .1; f.matrixAutoUpdate = false; f.userData.cast = false; Gfx.scene.add(f);
    }
  }
  bind(g, a) { const b = new THREE.InstancedInterleavedBuffer(a, 12, 1); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.setAttribute('iC', new THREE.InterleavedBufferAttribute(b, 4, 8)); g.instanceCount = 0; return b; }
  begin() { this.n = 0; this.fn = 0; }
  put(x, y, z, yaw, s, tint = 0xffffff, flash = 0, prm = 0, phase = 0, pitch = 0) { this.putS(x, y, z, yaw, s, s, s, pitch, tint, flash, prm, phase); }
  putS(x, y, z, yaw, sx, sy, sz, pitch = 0, tint = 0xffffff, flash = 0, prm = 0, phase = 0) {
    let a = this.a, i; if (this.fg) { const c = Gfx.cam.position, dx = x - c.x, dz = z - c.z, far = dx * dx + dz * dz; if (far > Gfx.viewCut && !Gfx.inView(x, y, z, sy)) return; if (far > this.farAt) { if (this.fn >= this.cap) return; a = this.fa; i = this.fn++ * 12; } }
    if (i === undefined) { if (this.n >= this.cap) return; i = this.n++ * 12; }
    a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = yaw; a[i + 4] = sx; a[i + 5] = sy; a[i + 6] = sz; a[i + 7] = pitch; a[i + 8] = tint; a[i + 9] = flash; a[i + 10] = prm; a[i + 11] = phase;
  }
  end() {
    if (this.fn && this.n && this.fn * this.gt < 2600 && this.n + this.fn <= this.cap) { this.a.set(this.fa.subarray(0, this.fn * 12), this.n * 12); this.n += this.fn; this.fn = 0; }      // a handful of distant copies is not worth a draw call of its own
    this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.b.clearUpdateRanges(); this.b.addUpdateRange(0, this.n * 12); this.b.needsUpdate = true; }
    if (this.fg) { this.sh.instanceCount = this.n; this.fg.instanceCount = this.fn; this.fmesh.visible = this.fn > 0; if (this.fn) { this.fb.clearUpdateRanges(); this.fb.addUpdateRange(0, this.fn * 12); this.fb.needsUpdate = true; } }
  }
}

/* ---------- time ---------- */
const Clock = { t: 0, dt: 0, last: 0, slow: 1, stop: 0 };

/* ---------- automatic quality ---------- */
const Quality = { maxDpr: 2, fx: 1, view: 1 };

/* ---------- camera ---------- */
const Cam = {
  yaw: 0, pitch: .46, dist: 9, zoom: 1, tx: 0, ty: 0, tz: 0, shake: 0, shT: 0, fovK: 0, px: 0, py: 0, pz: 0, kick: 0,
  addShake(v) { this.shake = min(1, this.shake + v * Save.data.set.shake); },
  snap() { this.tx = P.x; this.ty = P.y + 1.5; this.tz = P.z; this.cd = this.wantDist(); this.shake = 0; this.lift = 0; this.vyS = 0; this.crowd = 0; },
  wantDist() { const port = Gfx.h > Gfx.w; return (port ? 11.4 : 9.2) * this.zoom; },
  update(dt) {
    const port = Gfx.h > Gfx.w, spd = hypot(P.vx, P.vz);
    this.yaw = wrapAng(this.yaw + Input.camX); this.pitch = clamp(this.pitch + Input.camY, -.12, 1.25);
    const manual = Input.camIdle < .7; Input.camX = Input.camY = 0;
    if (this.turnTo !== undefined) { const e = wrapAng(this.turnTo - this.yaw); this.yaw = wrapAng(this.yaw + e * min(1, 11 * dt)); if (abs(e) < .03 || manual) this.turnTo = undefined; }
    // Gentle assist: steering left or right slowly brings the camera round with you.
    const as = Save.data.set.assist;
    if (as > 0 && !manual && Input.enabled) {
      const lateral = Input.out.x, back = Input.out.y < -.5 ? .35 : 1;
      this.yaw = wrapAng(this.yaw - lateral * as * back * (P.slide ? 1.35 : .95) * dt * sstep(.7, 1.6, Input.camIdle));
      const want = P.slide ? .36 : .46;
      this.pitch = damp(this.pitch, want, .35 * as * sstep(1.2, 3, Input.camIdle), dt);
    }
    const k = 1 - exp(-14 * dt);
    this.tx += (P.x - this.tx) * k + P.vx * dt * (1 - k) * .55; this.tz += (P.z - this.tz) * k + P.vz * dt * (1 - k) * .55;
    const vy = clamp(P.ground ? P.vyG : P.vy, -26, 16); this.vyS = damp(this.vyS || 0, vy, 10, dt); const ey = P.y + 1.5 - this.ty; this.ty += ey * (1 - exp(-(abs(ey) > 2 ? 14 : 8) * dt)) + this.vyS * dt * .72;
    this.fovK = damp(this.fovK, clamp01((spd - 9) / 24), 3, dt);
    // Ease back and up as the crowd grows, or when something huge turns up.
    this.crowd = damp(this.crowd || 0, max(clamp01((E.alive - 50) / 190), Boss.list.length ? .5 : 0), .5, dt);
    const D = this.wantDist() * (1 + this.fovK * .1 + this.crowd * .2), sy = sin(this.yaw), cy = cos(this.yaw);
    // When the hill behind you is in the way, rise over it. Only solid ruins pull the camera in.
    let need = -9; for (let i = 1; i <= 6; i++) { const q = D * i / 6 * .94, h = T.height(this.tx - sy * q, this.tz - cy * q) + .95; need = max(need, atan2(h - this.ty, q)); }
    this.lift = damp(this.lift || 0, clamp(need - this.pitch, 0, 1.1), need - this.pitch > (this.lift || 0) ? 11 : 3, dt);
    const pit = min(1.35, this.pitch + this.lift + this.crowd * .11), cp = cos(pit), sp = sin(pit); let d = D;
    for (let i = 1; i <= 7; i++) { const q = D * i / 7, x = this.tx - sy * cp * q, z = this.tz - cy * cp * q, y = this.ty + sp * q; if (T.solidTop(x, z, y) > max(y - .3, T.height(x, z) + .01)) { d = max(1.8, D * (i - 1) / 7); break; } }
    this.cd = d < this.cd ? damp(this.cd, d, 18, dt) : damp(this.cd, d, 3.5, dt);
    d = this.cd;
    let x = this.tx - sy * cp * d, z = this.tz - cy * cp * d, y = this.ty + sp * d;
    y = max(y, T.height(x, z) + .55);
    this.shake = max(0, this.shake - dt * 2.4); this.shT += dt * 34;
    const s = this.shake * this.shake * .42;
    x += sin(this.shT * 1.13) * s; y += sin(this.shT * 1.37 + 2) * s; z += sin(this.shT * .97 + 4) * s;
    const c = Gfx.cam; c.position.set(x, y, z);
    // Look slightly above the hero so there is more world ahead than ground below.
    const lift = port ? 1.1 : .55;
    c.lookAt(this.tx + sy * .4, this.ty + lift, this.tz + cy * .4);
    c.rotation.z += sin(this.shT * .8) * s * .05;
    const fov = (port ? 74 : 60) + this.fovK * 15 + this.kick; this.kick = damp(this.kick, 0, 6, dt);
    if (abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld(); Gfx.aim();
  }
};
