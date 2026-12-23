/* ---------------------------------------------------------------
   NATURE: thread grass, suds ponds, drifting air, giant laundry on the horizon.
   All of it is placed and moved on the graphics chip, so it costs the game logic nothing.
   --------------------------------------------------------------- */
const Nature = {
  init() {
    /* ---- thread grass: fine tufts close by, simpler ones further out, both following the hero ---- */
    this.u = { ...DEF_ALL(), uRad: { value: 40 }, uTuA: { value: V3() }, uTuB: { value: V3() }, uTw: { value: new THREE.Vector4(.62, 1.18, .42, .2) }, uEye: { value: V3() }, uNear: { value: V3() }, uCone: { value: new THREE.Vector4() } };
    const mk = (near) => {
      const N = near ? 26 : 74, V = [], I = [], R = makeRng(3), g = new THREE.InstancedBufferGeometry(), B = near ? 6 : 4;
      for (let k = 0; k < B; k++) { const a = k / B * TAU + R() * .7, r = .05 + R() * .16, h = .46 + R() * .42, w = (.06 + R() * .03) * (near ? 1 : 1.45), l = .16 + R() * .26, x = cos(a) * r, z = sin(a) * r, px = -sin(a) * w, pz = cos(a) * w, n = V.length / 3; V.push(x - px, 0, z - pz, x + px, 0, z + pz); if (near) { V.push(x + px * .62 + cos(a) * l * .3, h * .55, z + pz * .62 + sin(a) * l * .3, x - px * .62 + cos(a) * l * .3, h * .55, z - pz * .62 + sin(a) * l * .3, x + cos(a) * l, h, z + sin(a) * l); I.push(n, n + 1, n + 2, n, n + 2, n + 3, n + 3, n + 2, n + 4); } else { V.push(x + cos(a) * l, h, z + sin(a) * l); I.push(n, n + 1, n + 2); } }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setIndex(I); const c = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) c.push([i, j, (i - N / 2) ** 2 + (j - N / 2) ** 2]); c.sort((p, q) => p[2] - q[2]); const C = new Float32Array(N * N * 2); c.forEach((q, i) => { C[i * 2] = q[0]; C[i * 2 + 1] = q[1]; }); g.setAttribute('aCell', new THREE.InstancedBufferAttribute(C, 2)); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(V3(), 1e5);
      const mat = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, defines: near ? { NEAR: 1 } : {},
        vertexShader: `attribute vec2 aCell; uniform vec3 uTuA,uTuB,uFocus,uEye,uNear,uSunDir,uSunCol,uSkyCol,uGndCol; uniform vec4 uTw,uCone; uniform float uTime,uRad; uniform sampler2D uAO,uGround; uniform mat4 uSunVP,uFarVP; uniform vec4 uShP,uFarP; varying vec3 vL,vS,vS1,vS2; ${GLSL_CLOUD}${GLSL_HASH}${GLSL_HEIGHT}${GLSL_FOG}
          void main(){ const float S=1.08; vec2 c=floor(${near ? 'uNear' : 'uEye'}.xz/S)+aCell-${(N / 2).toFixed(1)}, r=h22(c), w=(c+r)*S, vd=w-cameraPosition.xz; gl_Position=vec4(0.,0.,-9.,1.); vL=vS=vS1=vS2=vec3(0.); vec3 vW;
            if(dot(vd,uCone.xy)<uCone.z*length(vd)-uCone.w) return;                       // behind or beside the picture: stop before the costly part
            float dn=length(w-uNear.xz), k=${near ? 'smoothstep(13.,12.,dn)' : 'smoothstep(uRad,uRad*.74,length(w-uEye.xz))*smoothstep(12.,13.,dn)'}; if(k<.06) return;
            vec2 uv=w/${(2 * GH).toFixed(1)}+.5, m=textureLod(uAO,uv,0.).rg; k*=m.g; if(k<.06) return;
            float h=terrainH(w), s=k*(.62+r.y*.75); ${near ? 's*=smoothstep(1.4,4.6,distance(cameraPosition,vec3(w.x,h+.4,w.y)));' : ''} vec3 p=position*s; float a=r.x*6.283, ca=cos(a), sa=sin(a); p.xz=mat2(ca,sa,-sa,ca)*p.xz; float t=position.y*position.y*s, y=clamp(position.y,0.,1.);
            float gu=smoothstep(.46,.78,textureLod(uNoise,w*.011-uTime*vec2(.045,.03),0.).g), wn=sin(uTime*1.7+w.x*.21+w.y*.17)+.5*sin(uTime*3.9+w.x*.6-w.y*.4)+gu*(1.8+sin(uTime*9.+w.x)*.5); p.xz+=vec2(.11,.07)*wn*t; vec2 q=w-uFocus.xz; float pd=length(q), push=smoothstep(1.7,.3,pd)*step(abs(h-uFocus.y),1.6); p.xz+=q/max(pd,.05)*push*t*.9; p.y*=1.-push*.55-gu*.1*y;
            vec3 base=textureLod(uGround,uv,0.).rgb, tip=mix(uTuA,uTuB,r.y); base*=base;
            vec3 col=mix(mix(base,tip,uTw.w)*uTw.x,mix(base*uTw.y,tip,uTw.z),clamp(position.y*1.15,0.,1.))*(.88+.24*r.x); vW=vec3(w.x,h-.03,w.y)+p; vec3 v=normalize(cameraPosition-vW); float back=pow(max(dot(-v,uSunDir),0.),3.);
            vS=col*uSunCol*(clamp(uSunDir.y,.2,1.)*(.86+.34*gu*y)+back*1.15*y)*cloudAt(vW); vL=col*mix(uGndCol,uSkyCol,.8)*(.55+.5*y)*m.r; vec4 fg=fogAt(vW,uSunDir); vS*=1.-fg.a; vL=vL*(1.-fg.a)+fg.rgb*fg.a; vS1=(uSunVP*vec4(vW.x,vW.y+uShP.w,vW.z,1.)).xyz*.5+.5; vS2=(uFarVP*vec4(vW.x,vW.y+uFarP.w,vW.z,1.)).xyz*.5+.5; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
        fragmentShader: `varying vec3 vL,vS,vS1,vS2; ${GLSL_LIGHT.replace('vec3 tilt(vec3 n', 'vec3 tilt(vec3 vW, vec3 n').replace('return tilt(n', 'return tilt(n,n')} void main(){ gl_FragColor=vec4(finish(vS*shadowTap(vS1,vS2)+vL),1.); }` });
      const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = 7; o.matrixAutoUpdate = false; Gfx.scene.add(o); return o;
    };
    this.gNear = mk(true); this.gFar = mk(false); this.max = floor(74 * 74 * .785);

    /* ---- suds ponds ---- */
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-185, 0, -185, 185, 0, -185, 185, 0, 185, -185, 0, 185]), 3)); wg.setIndex([0, 2, 1, 0, 3, 2]);
    this.wu = { ...DEF_ALL(), uCld: Sky.u.uCld, uWat: { value: V3() } };
    this.water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: this.wu, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `uniform float uWater; varying vec3 vW; void main(){ vW=vec3(position.x,uWater,position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: `varying vec3 vW; uniform vec3 uWat,uFocus,uCld; uniform sampler2D uMat; uniform float uWater; ${GLSL_LIGHT}${GLSL_CLOUD}${GLSL_HEIGHT}${GLSL_FOG}
        void main(){ float dp=uWater-terrainH(vW.xz); if(dp<-.02) discard; float dist=length(vW-cameraPosition);
          vec4 n1=texture(uNoise,vW.xz*.09+uTime*vec2(.021,.014)), n2=texture(uNoise,vW.xz*.17-uTime*vec2(.017,.026)), n3=texture(uNoise,vW.xz*.52+uTime*vec2(-.05,.035)); vec2 rp=(n1.rg-.5+n2.gb-.5)*.34+(n3.rg-.5)*.16*(1.-smoothstep(10.,50.,dist));
          float pd=length(vW.xz-uFocus.xz); rp+=(vW.xz-uFocus.xz)/max(pd,.1)*sin(pd*5.-uTime*9.)*.2*smoothstep(5.,.5,pd)*step(abs(uFocus.y-uWater),1.2); vec3 n=normalize(vec3(rp.x,1.,rp.y));
          vec3 v=normalize(cameraPosition-vW), r=reflect(-v,n); r.y=abs(r.y); float fr=.04+.96*pow(1.-max(dot(n,v),0.),4.), sh=shadowAt(vW,vec3(0.,1.,0.))*cloudAt(vW);
          vec3 sky=mix(uHor,uZen,pow(clamp(r.y,0.,1.),.6)); float cl=smoothstep(.5,.68,texture(uNoise,r.xz/(r.y+.22)*.32+uTime*vec2(.0016,.0011)).r); sky=mix(sky,uCld,cl*.45);
          float deep=smoothstep(.02,.6,dp), sp=max(dot(r,uSunDir),0.); vec3 body=uWat*mix(1.35,.62,deep)*(uSunCol*.55*sh+uSkyCol*.8), c=mix(body,sky,fr); float al=mix(.2,.88,deep); al=max(al,fr);
          c+=uSunCol*sh*(pow(sp,220.)*4.+pow(sp,26.)*smoothstep(.6,.9,n3.b*.6+n2.r*.5)*1.6);                                                          // sun glitter
          float f=texture(uNoise,vW.xz*.23+rp*.1+uTime*.012).r, e=dp+(f-.5)*.34+(n3.g-.5)*.08, sud=smoothstep(.17,.03,e)+smoothstep(.045,.0,abs(e-.33-.05*sin(uTime*.8+f*14.)))*.55+smoothstep(.74,.86,f)*.75*smoothstep(.1,.3,dp);
          float bub=texture(uMat,vW.xz*.62).b*.6+texture(uMat,vW.xz*1.7+.4).b*.4; sud=clamp(sud*(.55+bub*.75),0.,1.); vec3 fc=(uSunCol*.6*sh+uSkyCol)*(.78+.34*bub); c=mix(c,fc,sud*.94); al=mix(al,1.,sud*.94); al*=smoothstep(-.02,.05,dp);
          vec4 fg=fogAt(vW,uSunDir); vec3 o=finish(mix(c,fg.rgb,fg.a)); gl_FragColor=vec4(o*al,al); }` }));
    this.water.frustumCulled = false; this.water.renderOrder = 9.5; this.water.matrixAutoUpdate = false; Gfx.scene.add(this.water);

    /* ---- the air: soap bubbles, dust motes or falling lint ---- */
    const A = 150, ag = new THREE.InstancedBufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(QUAD[0]), 3)); ag.setIndex(QUAD[1]); const S0 = new Float32Array(A * 4), Q = makeRng(17); for (let i = 0; i < S0.length; i++) S0[i] = Q(); ag.setAttribute('aS', new THREE.InstancedBufferAttribute(S0, 4)); ag.instanceCount = A; ag.boundingSphere = new THREE.Sphere(V3(), 1e5);
    this.au = { ...DEF_ALL(), uKind: { value: 0 }, uEye: this.u.uEye };
    this.air = new THREE.Mesh(ag, new THREE.ShaderMaterial({ uniforms: this.au, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 aS; uniform vec3 uEye; uniform float uTime,uKind; varying vec2 v; varying vec4 vs; varying vec3 vW; void main(){ v=position.xy; vs=aS; float R=uKind<.5?34.:26., H=uKind<.5?17.:13.; float up=uKind<.5?(.35+aS.w*.5):uKind<1.5?.12:-(1.2+aS.w*1.3); vec3 p=vec3(aS.x*2.*R,aS.y*H,aS.z*2.*R)+vec3(uTime*(.5+aS.w*.5)+sin(uTime*.8+aS.x*30.)*.7,uTime*up,uTime*.35+cos(uTime*.7+aS.z*30.)*.7);
          p.xz=mod(p.xz-uEye.xz,2.*R)-R+uEye.xz; p.y=mod(p.y-uEye.y,H)-H*.28+uEye.y; float s=uKind<.5?.07+aS.w*aS.w*.52:uKind<1.5?.03+aS.w*.03:.045+aS.w*.06; float d=length(p.xz-uEye.xz); s*=smoothstep(R,R*.8,d); vW=p; vec4 q=viewMatrix*vec4(p,1.); s*=smoothstep(.8,3.,-q.z); q.xy+=v*s; gl_Position=projectionMatrix*q; }`,
      fragmentShader: `varying vec2 v; varying vec4 vs; varying vec3 vW; uniform float uKind; ${GLSL_LIGHT} void main(){ float r=length(v); if(r>1.) discard; vec3 c; float a; if(uKind<.5){ float rim=pow(r,5.); vec3 ir=.55+.45*cos(6.283*(r*1.3+vs.x*2.+uTime*.12+vec3(0.,.33,.67))); c=ir*(uSkyCol+uSunCol*.5)*rim*1.35; float hl=smoothstep(.2,.05,length(v-vec2(-.42,.46)))+.6*smoothstep(.12,.03,length(v-vec2(.4,-.45))); c+=hl*uSunCol*1.5; a=rim*.35+hl*.8; } else { a=smoothstep(1.,.2,r)*(uKind<1.5?.5:.85); c=(uKind<1.5?vec3(1.,.8,.5)*uSunCol*1.1:vec3(.96,.97,1.)*(uSunCol*.5+uSkyCol))*a; if(uKind<1.5) a*=.2; } gl_FragColor=vec4(finish(c),a); }` }));
    this.air.frustumCulled = false; this.air.renderOrder = 13; this.air.matrixAutoUpdate = false; Gfx.scene.add(this.air);

    /* ---- giant laundry beyond the rim ---- */
    this.back = { chest: PropGeo.chest(), pin: PropGeo.pin(), line: PropGeo.line(), sauce: IconGeo.sauce().geo(), soft: IconGeo.soft().geo(), column: PropGeo.column() };
    this.far = new Pool(this.back.pin, 1, objMat({ back: 1 }), { order: 8, cast: false });
  },
  /** Bake soft contact shadows round everything solid. */
  bakeAO() {
    const n = 512, px = 2 * GH / n, d = this.ao || (this.ao = new Uint8Array(n * n * 4)); d.fill(255); const S0 = T.sol, k = (x, z, r, a) => { const R = r + 1.9, i0 = clamp(floor((x - R + GH) / px), 0, n - 1), i1 = clamp(ceil((x + R + GH) / px), 0, n - 1), j0 = clamp(floor((z - R + GH) / px), 0, n - 1), j1 = clamp(ceil((z + R + GH) / px), 0, n - 1); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = hypot((i + .5) * px - GH - x, (j + .5) * px - GH - z), v = 1 - a * (1 - sstep(r * .5, R, q)), o = (j * n + i) * 4; d[o] = d[o] * v; } };
    for (let i = 0; i < S0.n; i++) { if (S0.y0[i] > T.height(S0.x[i], S0.z[i]) + 1) continue; if (!S0.type[i]) k(S0.x[i], S0.z[i], max(.5, S0.hx[i]), S0.hx[i] > 3 ? .3 : .52); else { const a = S0.hx[i], b = S0.hz[i], m = max(1, ceil(max(a, b) / min(a, b))), long = a > b; for (let q = 0; q < m; q++) { const t = m > 1 ? (q / (m - 1) * 2 - 1) * (max(a, b) - min(a, b)) : 0, ux = long ? S0.c[i] : S0.s[i], uz = long ? -S0.s[i] : S0.c[i]; k(S0.x[i] + ux * t, S0.z[i] + uz * t, max(.6, min(a, b)), m > 1 ? .38 : .55); } } }
    /* green channel: where thread grass may grow */
    const v = T.splat, wl = T.water + .25; for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) { const x = (i + .5) * px - GH, z = (j + .5) * px - GH, h = T.height(x, z), dx = T.height(x + .9, z) - h, dz = T.height(x, z + .9) - h; let k = sstep(.4, .56, v[o + 3] / 255) * sstep(.42, .72, d[o] / 255); if (dx * dx + dz * dz > .55 || v[o] > 116 || h < wl || x * x + z * z > 38000) k = 0; d[o + 1] = 255 * k; }
    if (!U.uAO.value) U.uAO.value = dataTex(d, n, n, { clamp: true, nomip: true }); else U.uAO.value.needsUpdate = true;
  },
  build(L) {
    this.u.uTuA.value.copy(v3(L.tuft[0])); this.u.uTuB.value.copy(v3(L.tuft[1])); this.u.uTw.value.set(...L.tuftK); this.wu.uWat.value.copy(v3(L.waterCol)); this.water.visible = L.water; this.au.uKind.value = L.id === 'quilt' ? 0 : L.id === 'denim' ? 1 : 2;
    // Giant laundry beyond the rim: placed once, then welded into a single model.
    const R = makeRng(T.seed + 5), V = [], N = [], C = [], v = V3(), n = V3(); const put = (k, count, r0, r1, s0, s1, tint) => { const g = this.back[k], p = g.attributes.position.array, q = g.attributes.aN.array, c = g.attributes.aCol.array; for (let i = 0; i < count; i++) {
      const a = this.ba = (this.ba || 0) + 2.4 + R.range(-.3, .3), r = R.range(r0, r1), s = R.range(s0, s1), tn = tint ? R.pick(tint) : 0xffffff, yaw = atan2(-cos(a), -sin(a)) + R.range(-.35, .35), lean = k === 'pin' ? R.range(-.12, .12) : 0, M = _m1.compose(_p1.set(cos(a) * r, 8 + (k === 'sauce' || k === 'soft' ? s * .6 : 0), sin(a) * r), _q1.setFromEuler(_e1.set(lean, yaw, 0, 'YXZ')), _s1.set(s, s, s)), t = [tn >> 16 & 255, tn >> 8 & 255, tn & 255];
      for (let j = 0; j < p.length / 3; j++) { v.set(p[j * 3], p[j * 3 + 1], p[j * 3 + 2]).applyMatrix4(M); n.set(q[j * 4], q[j * 4 + 1], q[j * 4 + 2]).applyQuaternion(_q1); V.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z, 0); C.push(c[j * 4] * t[0] / 255, c[j * 4 + 1] * t[1] / 255, c[j * 4 + 2] * t[2] / 255, c[j * 4 + 3]); }
    } };
    put('chest', 3, 330, 420, 62, 84, [0xffffff, 0xd7e6ff]); put('pin', 7, 270, 400, 120, 190); put('line', 3, 280, 340, 26, 34); put('sauce', 2, 330, 420, 105, 130); put('soft', 2, 330, 420, 100, 125); put('column', 2, 300, 380, 40, 52);
    const g = new THREE.InstancedBufferGeometry(), old = this.far.mesh.geometry; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setAttribute('aAnim', new THREE.BufferAttribute(new Float32Array(V.length / 3 * 4), 4)); g.boundingSphere = new THREE.Sphere(V3(), 1e5);
    const F = this.far; F.b = F.bind(g, F.a); F.g = F.mesh.geometry = g; old.dispose(); F.begin(); F.put(0, 0, 0, 0, 1); F.end();
  },
  update() {
    const q = Quality.tuft || 0, R = 40 * (.5 + .5 * q), k = Game.run ? 11 : 3, sx = sin(Cam.yaw), cz = cos(Cam.yaw), n = q > 0 ? floor(min(this.max, PI * (R / 1.08) * (R / 1.08)) * 1.02) : 0;
    this.u.uRad.value = R * .96; this.gFar.geometry.instanceCount = n; this.gNear.geometry.instanceCount = q > 0 ? 470 : 0; this.gFar.visible = this.gNear.visible = n > 0; this.u.uEye.value.set(P.x + sx * k, P.y, P.z + cz * k); this.u.uNear.value.set(P.x - sx * 2, P.y, P.z - cz * 2);
    { const e = Gfx.cam.matrixWorld.elements, l = hypot(e[8], e[10]) || 1, a = min(1.5, atan2(Math.tan(Gfx.cam.fov * DEG / 2) * max(1, Gfx.cam.aspect), max(.2, l)) + .12); this.u.uCone.value.set(-e[8] / l, -e[10] / l, cos(a), 3 + abs(e[9]) * 9); }
    this.air.geometry.instanceCount = floor(150 * Quality.fx); this.air.visible = Quality.tier > 0 || this.au.uKind.value > 1.5;
  }
};
