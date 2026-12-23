/* ---------------------------------------------------------------
   EFFECTS: shards, puffs, floating numbers, beams, ground marks
   All pooled, each kind drawn in one call.
   --------------------------------------------------------------- */
/** Generic pooled quad/disc drawer with its own small shader. Same 12-float layout as Pool. */
class FxPool extends Pool {
  constructor(verts, idx, cap, vs, fs, o = {}) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V3(), 1e5);
    const m = new THREE.ShaderMaterial({
      uniforms: { ...DEF_ALL(), ...(o.uniforms || {}) }, vertexShader: 'attribute vec4 iA,iB,iC; uniform float uTime;' + vs, fragmentShader: fs, transparent: true, depthWrite: false, depthTest: o.depthTest !== false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation
    });
    if (o.poly) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
    super(g, cap, m, { order: o.order ?? 14, cast: false });
  }
  raw(a, b, c, d, e, f, g, h, i, j, k, l) {
    if (this.n >= this.cap) return; const A = this.a, q = this.n++ * 12;
    A[q] = a; A[q + 1] = b; A[q + 2] = c; A[q + 3] = d; A[q + 4] = e; A[q + 5] = f; A[q + 6] = g; A[q + 7] = h; A[q + 8] = i; A[q + 9] = j; A[q + 10] = k; A[q + 11] = l;
  }
}
const QUAD = [[-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3]];
const LINC = {};                                   // hex -> linear colour, memoised
const lc = h => LINC[h] || (LINC[h] = lin(h));

const Fx = {
  SH: 360, PF: 260, NU: 140, BM: 220,
  init() {
    /* solid confetti-like shards */
    const n = this.SH; this.s = { i: 0, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), vz: new Float32Array(n), t: new Float32Array(n), T: new Float32Array(n).fill(1), s: new Float32Array(n), r: new Float32Array(n), w: new Float32Array(n), c: new Int32Array(n), g: new Float32Array(n) };
    this.shards = new Pool(WeaponGeo.shard(), n, objMat(), { order: 2 });
    /* soft puffs, rings and sparkles, always facing the camera */
    const p = this.PF; this.p = { i: 0, x: new Float32Array(p), y: new Float32Array(p), z: new Float32Array(p), vx: new Float32Array(p), vy: new Float32Array(p), vz: new Float32Array(p), t: new Float32Array(p), T: new Float32Array(p).fill(1), a: new Float32Array(p), b: new Float32Array(p), al: new Float32Array(p), r: new Float32Array(p), k: new Uint8Array(p), c: new Int32Array(p), add: new Float32Array(p), drag: new Float32Array(p) };
    this.puffs = new FxPool(...QUAD, p + 130, `
      varying vec2 v; varying vec4 vc; varying vec4 k; varying vec3 sl; uniform vec3 uSunDir;
      void main(){ v=position.xy; vc=iB; k=vec4(iC.yz,iC.w,iC.x); float c=cos(iC.x),s=sin(iC.x); vec4 q=viewMatrix*vec4(iA.xyz,1.); float nr=smoothstep(1.6,7.,-q.z); vc.a*=nr; sl=mat3(viewMatrix)*uSunDir; sl.xy=vec2(c*sl.x+s*sl.y,c*sl.y-s*sl.x); q.xy+=vec2(c*v.x-s*v.y,s*v.x+c*v.y)*iA.w*(.35+.65*nr); q.z+=iC.y<.5?iA.w*.35:0.; gl_Position=vc.a<.01?vec4(0.,0.,-9.,1.):projectionMatrix*q; }`, `
      varying vec2 v; varying vec4 vc; varying vec4 k; varying vec3 sl; ${GLSL_TONE} uniform float uDirect; uniform sampler2D uMat; uniform vec3 uSunCol,uSkyCol;
      void main(){ float d=length(v), a; vec3 c=vc.rgb;
        if(k.x<.5){                                                              // a ball of cotton wool: lumpy, lit from the sun's side, wearing away as it ages
          float t=texture(uMat,v*.34+k.w*.37).b, r=d+(.62-t)*.75, z=sqrt(max(0.,1.-d*d)); a=smoothstep(1.,.70,r)*smoothstep(k.z*1.25-.35,k.z*1.25-.05,t*.8+(1.-d)*.35);
          vec3 n=normalize(vec3(v*.9,z+.25)); float l=clamp(dot(n,sl)*.5+.5,0.,1.); vec3 lt=mix(uSkyCol*.8+.34,uSunCol*.62+uSkyCol*.45+.1,l*l)*(.7+.48*t); c*=mix(lt,vec3(1.),clamp(k.y*1.6,0.,1.));
          if(k.y>.3) a=smoothstep(1.,.2,d); }
        else if(k.x<1.5) a=smoothstep(1.,.88,d)*smoothstep(.62,.86,d);
        else if(k.x<2.5){ vec2 q=abs(v); a=smoothstep(.55,0.,q.x*q.y*9.+max(q.x,q.y)*.55); }
        else { float an=atan(v.y,v.x), sp=abs(fract(an*1.2732+.5)-.5)*2.; float e=mix(.42,1.,pow(sp,1.6)); a=smoothstep(e,e-.07,d); c=mix(vec3(1.7,1.65,1.4),c*1.25,smoothstep(e*.45,e*.8,d)); }   // comic impact star
        a*=vc.a; if(a<.004) discard; if(uDirect>.5) c=tone(c);
        gl_FragColor=vec4(c*a,a*(1.-k.y)); }`, { order: 15 });
    /* world-space text */
    this.num = []; for (let i = 0; i < this.NU; i++) this.num.push({ on: false, v: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, t: 0, T: 1, s: 1, c: 0xffffff, txt: null, uid: -1, pop: 0 }); this.ni = 0;
    this.makeFont();
    this.text = new FxPool([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], [0, 1, 2, 0, 2, 3], 700, `
      varying vec2 v; varying vec4 vc; uniform float uAsp;
      void main(){ vec2 g=vec2(mod(iB.z,8.),floor(iB.z/8.)); v=vec2((g.x+position.x)/8.,1.-(g.y+1.-position.y)/8.); vc=vec4(iC.rgb,iB.w);
        vec4 q=viewMatrix*vec4(iA.xyz,1.); float s=iA.w*max(1.,-q.z/15.)*clamp(-q.z/8.5,.32,1.); q.xy+=(iB.xy+position.xy)*s; q.z+=.6; gl_Position=projectionMatrix*q; }`, `
      varying vec2 v; varying vec4 vc; uniform sampler2D uFont;
      void main(){ vec4 t=texture(uFont,v); float a=t.a*vc.a; if(a<.02) discard; vec3 c=mix(vec3(.13,.07,.2),pow(vc.rgb,vec3(.4545)),t.r); gl_FragColor=vec4(c*a,a); }`, { order: 30, depthTest: false, uniforms: { uFont: { value: this.font } } });
    /* lightning, tethers and trails */
    const b = this.BM; this.b = { i: 0, d: new Float32Array(b * 10), t: new Float32Array(b), T: new Float32Array(b).fill(1) };
    this.beams = new FxPool([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], [0, 1, 2, 0, 2, 3], b + 320, `
      varying vec2 v; varying vec4 vc; varying float k;
      void main(){ v=position.xy; vc=vec4(iC.rgb,iB.w); k=iC.w; vec3 d=iB.xyz-iA.xyz, p=iA.xyz+d*position.x; vec3 s=normalize(cross(d,cameraPosition-p)+vec3(1e-5)); p+=s*position.y*iA.w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, `
      varying vec2 v; varying vec4 vc; varying float k; ${GLSL_TONE} uniform float uDirect;
      void main(){ float d=abs(v.y), a=smoothstep(1.,.25,d)*vc.a, core=smoothstep(.45,.0,d); a*=mix(1.,smoothstep(0.,1.,v.x),k); vec3 c=mix(vc.rgb,vec3(1.6),core*.8*(1.-k*.4)); if(uDirect>.5) c=tone(c); gl_FragColor=vec4(c*a,a*.25); }`, { order: 16 });
    /* marks that hug the ground: shadows, warnings, shockwaves */
    const V = [], I = [], rs = [0, .3, .6, .82, .94, 1], sg = 30; for (const r of rs) for (let i = 0; i < sg; i++) V.push(cos(i / sg * TAU) * r, 0, sin(i / sg * TAU) * r);
    for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < sg; i++) { const k = (i + 1) % sg, a = j * sg; I.push(a + i, a + sg + i, a + sg + k, a + i, a + sg + k, a + k); }
    const dvs = lift => `${GLSL_HEIGHT} varying vec2 v; varying vec4 vc; varying vec3 k;
      void main(){ v=position.xz; vc=iB; k=iC.xyz; float c=cos(iA.w),s=sin(iA.w); vec2 q=v*vec2(iC.w>0.?iC.w:iA.z,iA.z); vec2 w=iA.xy+vec2(c*q.x+s*q.y,c*q.y-s*q.x);
        float h=max(terrainH(w),iC.z)+${lift}; gl_Position=projectionMatrix*viewMatrix*vec4(w.x,h,w.y,1.); }`;
    this.decals = new FxPool(V, I, 130, dvs('.07'), `
      varying vec2 v; varying vec4 vc; varying vec3 k; uniform float uTime,uDirect; ${GLSL_TONE}
      void main(){ float r=length(v), a=0.; vec3 c=vc.rgb; float ad=0.;
        if(k.x<1.5){ float rim=smoothstep(.88,.93,r)*smoothstep(1.,.98,r), fill=smoothstep(k.y+.02,k.y-.02,r); a=rim*.95+fill*.42+.16; a*=step(r,1.); }                       // 1 warning circle
        else if(k.x<2.5){ a=smoothstep(.62,.95,r)*smoothstep(1.,.965,r); ad=.55; c*=1.4; }                                                                                   // 2 shockwave
        else if(k.x<3.5){ float an=atan(v.y,v.x); float d=step(.35,fract(an*3.8197+uTime*.4)); a=smoothstep(.9,.93,r)*smoothstep(1.,.985,r)*d+smoothstep(1.,.2,r)*.12+smoothstep(k.y+.01,k.y-.01,r)*.3; } // 3 magic circle
        else if(k.x<4.5){ float an=atan(v.y,v.x)+k.y, w=.72+.12*sin(an*5.)+.08*sin(an*11.+1.7)+.05*sin(an*17.); a=smoothstep(w,w*.35,r)*.62; }                               // 4 scorch
        else if(k.x<5.5) { a=smoothstep(1.,.2,r); ad=.75; }                                                                                                                  // 5 glow
        else { float an=atan(v.y,v.x)+k.y, w=.8+.09*sin(an*3.+uTime*1.6)+.06*sin(an*5.-uTime*2.3); float e=smoothstep(w,w-.05,r); vec2 h=v-vec2(-.26,.3)*w; float s=smoothstep(.17,.1,length(h*vec2(1.,1.9))); a=e*(.5+.4*smoothstep(w-.2,w-.04,r)); c=mix(c,vec3(1.35,1.5,1.6),max(s,.5*smoothstep(w-.13,w-.05,r)*e)); a=max(a,s*e*.95); }   // 6 puddle
        a*=vc.a; if(a<.004) discard; if(uDirect>.5) c=tone(c); gl_FragColor=vec4(c*a,a*(1.-ad)); }`, { order: 10, poly: true });
    const SV = [], SI = []; for (let j = 0; j <= 16; j++) for (let i = 0; i <= 2; i++) SV.push(i - 1, 0, j / 8 - 1); for (let j = 0; j < 16; j++) for (let i = 0; i < 2; i++) { const a = j * 3 + i; SI.push(a, a + 3, a + 4, a, a + 4, a + 1); }
    this.lanes = new FxPool(SV, SI, 14, dvs('.08'), `
      varying vec2 v; varying vec4 vc; varying vec3 k; uniform float uTime,uDirect; ${GLSL_TONE}
      void main(){ float e=max(abs(v.x),0.), y=v.y*.5+.5; float a=smoothstep(.86,.92,e)*.9+step(y,k.y)*.45+.16; float ch=fract(y*7.-abs(v.x)*.5-uTime*2.); a+=step(.6,ch)*.18; a*=vc.a; vec3 c=vc.rgb; if(uDirect>.5) c=tone(c); gl_FragColor=vec4(c*a,a); }`, { order: 10, poly: true });
    const BV = [0, 0, 0], BI = []; for (let i = 0; i < 8; i++) { BV.push(cos(i / 8 * TAU), 0, sin(i / 8 * TAU)); BI.push(0, 1 + i, 1 + (i + 1) % 8); }
    this.blobs = new FxPool(BV, BI, 520, dvs('.05'), `varying vec2 v; varying vec4 vc; varying vec3 k; void main(){ float a=smoothstep(1.,.1,length(v))*vc.a; gl_FragColor=vec4(0.,0.,0.,a); }`, { order: 8, poly: true });
  },
  makeFont() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); this.chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ.!+-x%$?/',:&¢"; this.adv = {};
    x.font = `52px "Titan One",Fredoka,sans-serif`; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    [...this.chars].forEach((ch, i) => {
      const w = x.measureText(ch).width, X = (i % 8) * 64, Y = (i >> 3) * 64, k = min(1, 50 / w); this.adv[ch] = (w * k + 3) / 64;
      x.save(); x.translate(X + 7, Y + 50); x.scale(k, 1); x.strokeStyle = '#000'; x.lineWidth = 11; x.strokeText(ch, 0, 0); x.fillStyle = '#f00'; x.fillText(ch, 0, 0); x.restore();
    });
    this.idx = Object.fromEntries([...this.chars].map((ch, i) => [ch, i])); this.adv[' '] = .3;
    const t = this.font = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.premultiplyAlpha = false; t.anisotropy = 4;
  },
  /** Draw text for this frame only. */
  say(str, x, y, z, size, hex, alpha = 1) {
    let w = 0; for (const ch of str) w += this.adv[ch] ?? .5; let o = -w / 2; const c = lc(hex);
    for (const ch of str) { const i = this.idx[ch]; if (i !== undefined) this.text.raw(x, y, z, size, o - .1, 0, i, alpha, c[0], c[1], c[2], 0); o += this.adv[ch] ?? .5; }
  },
  shard(x, y, z, vx, vy, vz, hex, size = 1, T = .8, g = 24) { const s = this.s, i = s.i = (s.i + 1) % this.SH; s.x[i] = x; s.y[i] = y; s.z[i] = z; s.vx[i] = vx; s.vy[i] = vy; s.vz[i] = vz; s.t[i] = s.T[i] = T; s.s[i] = size; s.r[i] = rnd(TAU); s.w[i] = rnd(-14, 14); s.c[i] = hex; s.g[i] = g; },
  /** kind 0 soft, 1 ring, 2 sparkle. Size goes a -> b over its life. */
  puff(x, y, z, vx, vy, vz, hex, a, b, T, alpha = .8, kind = 0, add = 0, drag = 2.5) { const p = this.p, i = p.i = (p.i + 1) % this.PF; p.x[i] = x; p.y[i] = y; p.z[i] = z; p.vx[i] = vx; p.vy[i] = vy; p.vz[i] = vz; p.t[i] = p.T[i] = T; p.a[i] = a; p.b[i] = b; p.al[i] = alpha; p.r[i] = rnd(TAU); p.k[i] = kind; p.c[i] = hex; p.add[i] = add; p.drag[i] = drag; },
  beam(x0, y0, z0, x1, y1, z1, hex, w, T, alpha = 1, trail = 0) { const b = this.b, i = b.i = (b.i + 1) % this.BM, c = lc(hex), d = b.d, q = i * 10; d[q] = x0; d[q + 1] = y0; d[q + 2] = z0; d[q + 3] = w; d[q + 4] = x1; d[q + 5] = y1; d[q + 6] = z1; d[q + 7] = alpha; d[q + 8] = hex; d[q + 9] = trail; b.t[i] = b.T[i] = T; },
  number(v, x, y, z, crit, uid, hex) {
    if (!Save.data.set.nums) return;
    let n = null; if (uid >= 0) for (let k = 0; k < this.NU; k++) { const q = this.num[k]; if (q.on && q.uid === uid && q.t > q.T - .3) { n = q; break; } }
    if (n) { n.v += v; n.pop = 1; n.crit = max(n.crit, crit); n.T = .75; n.t = max(n.t, .6); }
    else {
      // With the screen full of numbers, only the bigger hits earn a new one.
      this.avg = lerp(this.avg || v, v, .04); if (this.act > 34 && !hex && v < this.avg * (crit ? .8 : 1.25)) return;
      n = this.num[this.ni = (this.ni + 1) % this.NU]; n.on = true; n.v = v; n.crit = crit; n.x = x + rnd(-.3, .3); n.y = y; n.z = z + rnd(-.3, .3); n.vx = rnd(-1, 1); n.vy = 3.6; n.t = n.T = .75; n.uid = uid; n.pop = 1; n.txt = null; n.kind = hex; }
    n.s = (.4 + min(.42, Math.log10(1 + n.v) * .1)) * (1 + n.crit * .22); n.c = hex || (n.crit > 1 ? 0xff4d6d : n.crit ? 0xffc21a : 0xffffff);
  },
  label(txt, x, y, z, hex, size = .6, T = 1.1) { const n = this.num[this.ni = (this.ni + 1) % this.NU]; n.on = true; n.txt = txt; n.x = x; n.y = y; n.z = z; n.vx = 0; n.vy = 2.4; n.t = n.T = T; n.uid = -2; n.s = size; n.c = hex; n.pop = 1; n.crit = 0; },
  /** A beam for this frame only. */
  ray(x0, y0, z0, x1, y1, z1, hex, w, alpha = 1, trail = 0) { const c = lc(hex); this.beams.raw(x0, y0, z0, w, x1, y1, z1, alpha, c[0], c[1], c[2], trail); },
  /** Part of a circle that follows the ground: a wall of sound. */
  arc(x, y, z, r, a, half, hex, w, alpha) { if (r < .4) return; const n = 8; let X, Y, Z; for (let i = 0; i <= n; i++) { const b = a - half + i / n * half * 2, u = x + sin(b) * r, v = z + cos(b) * r, h = max(T.height(u, v) + .75, y - 1.5); if (i) this.ray(X, Y, Z, u, h, v, hex, w * (1 - pow(abs(i - .5 - n / 2) / (n / 2), 3) * .7), alpha); X = u; Y = h; Z = v; } },
  /** A soap bubble, for this frame only. */
  bubble(x, y, z, r, hex) { const c = lc(hex), P0 = this.puffs, t = Clock.t; P0.raw(x, y, z, r * 1.12, c[0], c[1], c[2], .95, 0, 1, .25, .4); P0.raw(x, y, z, r * .98, 1, .72, .93, .5, 0, 1, .4, .4); P0.raw(x, y, z, r * .95, c[0], c[1], c[2], .2, t, 0, .9, .35); P0.raw(x, y + r * .42, z, r * .3, 1, 1, 1, .95, .4, 2, .6, .2); },
  /** Queue a ground mark for this frame. type: 1 warning 2 shock 3 magic 4 scorch 5 glow 6 puddle */
  mark(type, x, z, r, hex, alpha = 1, prog = 0, y = -999, rot = 0) { const c = lc(hex); this.decals.raw(x, z, r, rot, c[0], c[1], c[2], alpha, type, prog, y, 0); },
  lane(x, z, len, wid, yaw, hex, alpha, prog, y = -999) { const c = lc(hex); this.lanes.raw(x + sin(yaw) * len / 2, z + cos(yaw) * len / 2, len / 2, yaw, c[0], c[1], c[2], alpha, 1, prog, y, wid / 2); },
  blob(x, z, r, a, y = -999) { this.blobs.raw(x, z, r, 0, 0, 0, 0, a, 0, 0, y, 0); },

  begin() { this.shards.begin(); this.puffs.begin(); this.text.begin(); this.beams.begin(); this.decals.begin(); this.lanes.begin(); this.blobs.begin(); },
  update(dt) {
    const s = this.s, p = this.p, b = this.b;
    for (let i = 0; i < this.SH; i++) if (s.t[i] > 0) {
      s.t[i] -= dt; s.vy[i] -= s.g[i] * dt; s.x[i] += s.vx[i] * dt; s.y[i] += s.vy[i] * dt; s.z[i] += s.vz[i] * dt; s.r[i] += s.w[i] * dt;
      if (s.vy[i] < 0) { const h = T.height(s.x[i], s.z[i]) + .06; if (s.y[i] < h) { s.y[i] = h; s.vy[i] *= -.42; s.vx[i] *= .6; s.vz[i] *= .6; s.w[i] *= .6; } }
      this.shards.put(s.x[i], s.y[i], s.z[i], s.r[i], s.s[i] * min(1, s.t[i] / s.T[i] * 2.5), s.c[i], 0, 0, 0, s.r[i] * 1.3);
    }
    for (let i = 0; i < this.PF; i++) if (p.t[i] > 0) {
      p.t[i] -= dt; const k = 1 - max(0, p.t[i] / p.T[i]), d = 1 - min(1, p.drag[i] * dt); p.vx[i] *= d; p.vy[i] *= d; p.vz[i] *= d; p.x[i] += p.vx[i] * dt; p.y[i] += p.vy[i] * dt; p.z[i] += p.vz[i] * dt;
      const c = lc(p.c[i]), a = p.al[i] * (p.k[i] ? 1 - k : p.add[i] > .3 ? 1 - k : min(1, (1 - k) * 2.2)) * min(1, k * 12 + .3); this.puffs.raw(p.x[i], p.y[i], p.z[i], lerp(p.a[i], p.b[i], easeOutCubic(k)), c[0], c[1], c[2], a, p.r[i], p.k[i], p.add[i], k);
    }
    this.hot = max(0, this.hot - dt * 6); let act = 0; const calm = 1 - .38 * clamp01(((this.act | 0) - 18) / 30);      // when the screen fills up, plain hits shrink and crits stand out
    for (const n of this.num) if (n.on) {
      act++; n.t -= dt; if (n.t <= 0) { n.on = false; continue; } n.vy *= 1 - 4 * dt; n.x += n.vx * dt; n.y += n.vy * dt; n.pop = max(0, n.pop - dt * 7);
      this.say(n.txt || fmt(max(1, n.v)), n.x, n.y, n.z, n.s * (1 + n.pop * .55) * (n.txt ? 1 : n.crit ? calm * .5 + .5 : calm), n.c, min(1, n.t / n.T * 3));
    }
    this.act = act;
    for (let i = 0; i < this.BM; i++) if (b.t[i] > 0) { b.t[i] -= dt; const q = i * 10, d = b.d, c = lc(d[q + 8]), k = max(0, b.t[i] / b.T[i]); this.beams.raw(d[q], d[q + 1], d[q + 2], d[q + 3] * (.4 + .6 * k), d[q + 4], d[q + 5], d[q + 6], d[q + 7] * k, c[0], c[1], c[2], d[q + 9]); }
  },
  end() { this.shards.end(); this.puffs.end(); this.text.end(); this.beams.end(); this.decals.end(); this.lanes.end(); this.blobs.end(); },
  clear() { this.s.t.fill(0); this.p.t.fill(0); this.b.t.fill(0); for (const n of this.num) n.on = false; this.scars.length = 0; },

  /* ---------- recipes ---------- */
  burst(x, y, z, hexes, n, spd, size = 1, up = 5) { n = ceil(n * Quality.fx); for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.3, 1) * spd; this.shard(x, y, z, cos(a) * v, rnd(.4, 1) * up, sin(a) * v, pick(hexes), rnd(.5, 1.2) * size, rnd(.5, .95)); } },
  fluff(x, y, z, hex, n, r = .7) { n = ceil(n * Quality.fx); for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(1, 4); this.puff(x + cos(a) * r * .4, y + rnd(-.2, .4), z + sin(a) * r * .4, cos(a) * v, rnd(.6, 3), sin(a) * v, hex, r * .45, r * rnd(.8, 1.3), rnd(.3, .6), .75); } },
  /** A quick comic star where something gets walloped. */
  pow(x, y, z, r, hex, T = .13) { this.puff(x, y, z, 0, 0, 0, hex, r * .55, r, T, 1, 3, 0, 0); },
  scars: [],
  scar(x, z, r, hex = 0x2a1836, T = 7, y = -999) { if (Quality.fx < .5) return; const L = this.scars; for (const q of L) if (hypot(q.x - x, q.z - z) < r * .8) { q.t = max(q.t, T * .7); return; } if (L.length > 15) L.shift(); L.push({ x, z, r, hex, t: T, T, y, a: rnd(TAU) }); },
  boom(x, y, z, r, hex) {
    // Overlapping blasts share one budget of light, so a barrage stays readable instead of turning white.
    const k = 1 / (1 + this.hot * .6), low = y - T.height(x, z) < 2.4; this.hot += min(1.4, r / 4);
    this.puff(x, y + .3, z, 0, 0, 0, 0xfff3c4, r * .35, r * .95, .2, .85 * k, 0, .7, 0); if (k > .4) this.pow(x, y + .5, z, r * .85, hex, .15); this.puff(x, y + .3, z, 0, 0, 0, hex, r * .3, r * 1.25, .34, .8 * sqrt(k), 1, .4, 0);
    const n = ceil(8 * Quality.fx * (.35 + .65 * k)); for (let i = 0; i < n; i++) { const a = rnd(TAU), v = r * rnd(1.1, 2.6); this.puff(x + cos(a) * r * .2, y + .4, z + sin(a) * r * .2, cos(a) * v, rnd(1.2, 5), sin(a) * v, i % 3 ? 0xffffff : hex, r * .16, r * rnd(.3, .46), rnd(.34, .6), .42 + .34 * k); }
    const m = floor(6 * Quality.fx * k); for (let i = 0; i < m; i++) { const a = rnd(TAU), u = rnd(.25, 1), q = r * rnd(1.1, 1.7); this.beam(x + cos(a) * r * .35, y + .4 + u * r * .25, z + sin(a) * r * .35, x + cos(a) * q, y + .4 + u * r * .9, z + sin(a) * q, i & 1 ? 0xfff1b0 : hex, .05 + r * .012, rnd(.12, .22), .9, .6); }
    this.waves.push({ x, z, r0: r * .3, r, t: .3, T: .3, hex, y }); if (low && k > .25) this.scar(x, z, r * .62);
  },
  waves: [], hot: 0,
  drawWaves(dt) { for (let i = this.scars.length - 1; i >= 0; i--) { const q = this.scars[i]; q.t -= dt; if (q.t <= 0) { this.scars.splice(i, 1); continue; } this.mark(4, q.x, q.z, q.r, q.hex, min(1, q.t / 2.5) * .8, q.a); } for (let i = this.waves.length - 1; i >= 0; i--) { const w = this.waves[i]; w.t -= dt; if (w.t <= 0) { this.waves.splice(i, 1); continue; } const k = 1 - w.t / w.T; this.mark(2, w.x, w.z, lerp(w.r0, w.r, easeOutCubic(k)), w.hex, 1 - k, 0, w.y > T.height(w.x, w.z) + 1 ? w.y : -999); } },
  dust(x, y, z, vx, vz, n = 1) { const c = T.level.id === 'quilt' ? 0xe9f7d8 : T.level.id === 'denim' ? 0xd9c6a8 : 0xf2f3ff; for (let i = 0; i < n; i++) this.puff(x + rnd(-.25, .25), y + .12, z + rnd(-.25, .25), vx * .12 + rnd(-1, 1), rnd(.5, 1.6), vz * .12 + rnd(-1, 1), c, .16, rnd(.45, .8), rnd(.3, .5), .55); },
  slideStart() { for (let i = 0; i < 7; i++) this.dust(P.x, P.y, P.z, P.vx, P.vz); Sfx.slide(); },
  jump(air) { if (air) { this.waves.push({ x: P.x, z: P.z, r0: .3, r: 1.8, t: .3, T: .3, hex: 0xffffff, y: P.y }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.puff(P.x, P.y + .2, P.z, cos(a) * 4, -1, sin(a) * 4, 0xffffff, .2, .5, .3, .7); } } else this.dust(P.x, P.y, P.z, 0, 0, 5); },
  land(f) { if (f > 6) { this.dust(P.x, P.y, P.z, 0, 0, clamp(f * .6 | 0, 3, 12)); if (f > 15) Cam.addShake(min(.4, f * .012)); } }
};
