/* ---------------------------------------------------------------
   SKY: gradient dome, sun, drifting cotton clouds
   --------------------------------------------------------------- */
const Sky = {
  init() {
    const g = new THREE.BufferGeometry(), P0 = [], I = [], n = 24, m = 12;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, e = lerp(-.5, PI / 2, j / m); P0.push(cos(a) * cos(e), sin(e), sin(a) * cos(e)); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P0), 3)); g.setIndex(I);
    this.u = { ...DEF_ALL(), uCld: { value: V3() }, uStar: { value: 0 }, uDoom: { value: 0 } };
    const mat = this.mat = new THREE.ShaderMaterial({
      uniforms: this.u, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 vD; uniform vec3 uZen,uHor,uCld,uSunDir,uSunCol,uFogCol,uFogSun; uniform float uTime,uDirect,uStar,uDoom; uniform sampler2D uNoise,uMat;
        ${GLSL_TONE}${GLSL_HASH}
        /** Heaps of cotton wool: a slow large shape with two sizes of puff on its edges. */
        float heap(vec2 q){ return texture(uNoise,q).r*.70+texture(uMat,q*1.7).b*.24+texture(uMat,q*4.1+.3).b*.13; }
        void main(){
          vec3 d=normalize(vD); float h=clamp(d.y,0.,1.), s=max(dot(d,uSunDir),0.);
          vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.75,h),.62));
          c=mix(c,mix(uFogCol,uFogSun,pow(s,6.)),exp(-h*11.));
          c+=uFogSun*(pow(s,24.)*.30+pow(s,5.)*.10); c+=uSunCol*(smoothstep(.9982,.9990,s)*4.+pow(s,420.)*1.3);
          vec2 q=d.xz/(d.y+.24)*.30+uTime*vec2(.0016,.0011); float hz=smoothstep(.02,.22,d.y);
          float wisp=texture(uNoise,vec2(q.x*.35+q.y*.2,q.y*1.5)+uTime*.0007).g; c=mix(c,mix(uCld,uHor,.35),smoothstep(.55,.95,wisp)*.30*hz);        // thin high streaks
          float n=heap(q), k=smoothstep(.60,.70,n)*hz;
          if(k>.003){ vec2 o=normalize(uSunDir.xz+1e-4)*.022; float l=heap(q+o), li=clamp((n-l)*5.5+.52,0.,1.), thick=smoothstep(.60,.95,n); vec3 cc=mix(mix(uZen,uCld,.62)*.86,uCld*1.14,li*(1.-thick*.35)); cc+=uSunCol*pow(s,9.)*(1.-smoothstep(.0,.6,thick))*.5; c=mix(c,cc,k*.95); }
          if(uStar>0.){ vec2 g=d.xz/(d.y+.35)*46.; vec2 id=floor(g); float r=h21(id); vec2 o=fract(g)-.5; float tw=.6+.4*sin(uTime*2.+r*40.);
            c+=uStar*step(.965,r)*smoothstep(.16,.0,length(o))*tw*smoothstep(.12,.5,d.y)*(1.-k);
            float a=texture(uNoise,vec2(d.x*.7+uTime*.006,d.z*.35)).b, b=smoothstep(.12,.0,abs(d.y-.42-(a-.5)*.5)-.02); c+=uStar*vec3(.12,.85,.62)*b*(.35+.65*texture(uNoise,vec2(d.x*4.+uTime*.02,.3)).r)*.55; }
          c=mix(c,vec3(.55,.05,.16)*(.35+.9*h)+vec3(1.,.25,.2)*k*.5,uDoom*.72);
          gl_FragColor=vec4(uDirect>.5?tone(c):c,1.);
        }`
    });
    const o = this.mesh = new THREE.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = 9; o.matrixAutoUpdate = false; Gfx.scene.add(o);
  },
  apply(L) {
    U.uZen.value.copy(v3(L.zenith)); U.uHor.value.copy(v3(L.horizon)); this.u.uCld.value.copy(v3(L.cloud)); this.u.uStar.value = L.id === 'flannel' ? 1 : 0;
  }
};
