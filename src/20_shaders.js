/* ---------------------------------------------------------------
   SHADERS: one small lighting model shared by everything on screen
   --------------------------------------------------------------- */
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Uniforms shared by every material. Changing a value here changes it everywhere. */
const U = {
  uTime: { value: 0 },
  uSunDir: { value: V3(.5, .8, .3).normalize() },
  uSunCol: { value: V3(1, 1, 1) }, uSkyCol: { value: V3(1, 1, 1) }, uGndCol: { value: V3(1, 1, 1) },
  uFogCol: { value: V3(1, 1, 1) }, uFogSun: { value: V3(1, 1, 1) },
  uFog: { value: new THREE.Vector4(.0052, 1.6, 0, 0) },     // density, curve
  uSunVP: { value: new THREE.Matrix4() },
  uShadow: { value: null },
  uShP: { value: new THREE.Vector4(0, 1 / 2048, 1, .06) },  // strength, texel, soft, normal offset
  uDirect: { value: 1 },                                    // 1 = tone-map in the material, 0 = post pass does it
  uGrade: { value: new THREE.Vector4(1.08, 1.04, 1, 0) },   // saturation, contrast, exposure
  uTint: { value: V3(1, 1, 1) },
  uWeave: { value: null }, uKnit: { value: null }, uAO: { value: null }, uNoise: { value: null }, uHeight: { value: null }, uSplat: { value: null },
  uFocus: { value: V3() },
  uCloud: { value: new THREE.Vector4(.35, .006, .004, 0) }, // cloud shadow strength, scroll
  uWater: { value: -999 },
  uDetail: { value: 1 }                                     // fabric micro detail on/off
};

const GLSL_TONE = `
uniform vec4 uGrade; uniform vec3 uTint;
vec3 tone(vec3 c){
  c*=uGrade.z*uTint;
  float x=min(c.r,min(c.g,c.b)), o=x<.08?x-6.25*x*x:.04; c-=o;
  float p=max(c.r,max(c.g,c.b));
  if(p>.76){ float d=.24, np=1.-d*d/(p+d-.76); c*=np/p; c=mix(c,vec3(np),1.-1./(.15*(p-np)+1.)); }
  c=pow(max(c,0.),vec3(.4545));
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,uGrade.x);
  return clamp((c-.5)*uGrade.y+.5,0.,1.);
}`;

const GLSL_HASH = `
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }`;

/** Terrain height on the GPU: matches T.height() triangle for triangle. */
const GLSL_HEIGHT = `
uniform highp sampler2D uHeight;
float gh(ivec2 c){ return texelFetch(uHeight,clamp(c,ivec2(0),ivec2(${GN})),0).r; }
float terrainH(vec2 w){
  vec2 p=clamp((w+${GH.toFixed(1)})/${GS.toFixed(2)},vec2(0.),vec2(${(GN - .001).toFixed(3)})); ivec2 c=ivec2(floor(p)); vec2 f=p-floor(p);
  float a=gh(c),b=gh(c+ivec2(1,0)),d=gh(c+ivec2(0,1)),e=gh(c+ivec2(1,1));
  if(((c.x+c.y)&1)==0) return f.x>f.y ? a+(b-a)*f.x+(e-b)*f.y : a+(e-d)*f.x+(d-a)*f.y;
  return f.x+f.y<1. ? a+(b-a)*f.x+(d-a)*f.y : e+(d-e)*(1.-f.x)+(b-e)*(1.-f.y);
}`;

const GLSL_LIGHT = `
uniform float uTime,uDirect,uDetail; uniform vec3 uSunDir,uSunCol,uSkyCol,uGndCol,uFogCol,uFogSun; uniform vec4 uFog,uShP;
uniform mat4 uSunVP; uniform highp sampler2DShadow uShadow; uniform sampler2D uWeave;
${GLSL_TONE}
float shadowAt(vec3 w, vec3 n){
  if(uShP.x<.01) return 1.;
  vec4 c=uSunVP*vec4(w+n*uShP.w,1.); vec3 s=c.xyz*.5+.5;
  vec2 e=abs(s.xy-.5)*2.; float m=max(e.x,e.y);
  if(m>1.||s.z>1.) return 1.;
  float t=uShP.y, r;
  if(uShP.z>.5){
    r=(texture(uShadow,vec3(s.xy+vec2(-.94,-.4)*t,s.z))+texture(uShadow,vec3(s.xy+vec2(.4,-.94)*t,s.z))
      +texture(uShadow,vec3(s.xy+vec2(.94,.4)*t,s.z))+texture(uShadow,vec3(s.xy+vec2(-.4,.94)*t,s.z)))*.25;
  } else r=texture(uShadow,s);
  return mix(1.,mix(r,1.,smoothstep(.82,1.,m)),uShP.x);
}
vec3 fogged(vec3 c, vec3 w){
  vec3 d=w-cameraPosition; float l=length(d); d/=l;
  float f=1.-exp(-pow(l*uFog.x,uFog.y));
  float s=pow(max(dot(d,uSunDir),0.),6.);
  return mix(c,mix(uFogCol,uFogSun,s),f);
}
vec3 finish(vec3 c){ return uDirect>.5?tone(c):c; }
/** code: 0 = cloth, up to .5 = increasingly shiny, above .5 = glowing */
vec3 lit(vec3 alb, vec3 n, vec3 w, float code, float sh, float ao){
  float gl=code<.505?code*2.:0., em=code>.505?(code-.5)*2.:0.;
  vec3 v=normalize(cameraPosition-w);
  float nl=dot(n,uSunDir), wrap=clamp((nl+.28)/1.28,0.,1.);
  float nv=max(dot(n,v),0.), fr=pow(1.-nv,3.);
  vec3 amb=mix(uGndCol,uSkyCol,n.y*.5+.5)*ao;
  vec3 c=alb*(uSunCol*wrap*mix(1.,sh,step(0.,nl+.28))+amb);
  c+=(alb*.7+.08)*fr*(1.-gl)*(uSkyCol*.55+uSunCol*.35*sh*max(nl,0.))*ao;       // soft fuzz at grazing angles
  if(gl>.01){
    vec3 h=normalize(v+uSunDir); float sp=pow(max(dot(n,h),0.),10.+gl*110.);
    c+=uSunCol*sp*gl*1.6*sh+mix(uGndCol,uSkyCol,clamp(reflect(-v,n).y*.5+.5,0.,1.))*gl*(.06+fr*.8);
  }
  return c+alb*em*2.6;
}`;

/* ---------- vertex programs ---------- */

/** Every instance is 12 floats: [x y z yaw] [sx sy sz pitch] [tint flash param phase]. */
const VS_INST = `
attribute vec4 aN,aCol,aAnim,iA,iB,iC;
vec3 unpackTint(float t){ return vec3(floor(t/65536.),mod(floor(t/256.),256.),mod(t,256.))/255.; }
void rx(inout vec3 p,float a){ float c=cos(a),s=sin(a); p.yz=vec2(c*p.y-s*p.z,s*p.y+c*p.z); }
void ry(inout vec3 p,float a){ float c=cos(a),s=sin(a); p.xz=vec2(c*p.x+s*p.z,c*p.z-s*p.x); }
void rz(inout vec3 p,float a){ float c=cos(a),s=sin(a); p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
void animate(inout vec3 p, inout vec3 n){
  float t=aAnim.x, ph=iC.w, prm=iC.z;
  if(t<.5) return;
  if(t<1.5){ vec3 o=vec3(0.,aAnim.y,aAnim.z); float a=sin(ph)*aAnim.w; p-=o; rx(p,a); rx(n,a); p+=o; }          // leg
  else if(t<2.5){ vec3 o=vec3(aAnim.y,aAnim.z,0.); float a=sin(ph)*aAnim.w*sign(aAnim.y); p-=o; rz(p,a); rz(n,a); p+=o; } // wing
  else if(t<3.5){ vec3 o=vec3(0.,aAnim.y,aAnim.z); float a=-(.5+.5*sin(ph*1.3))*aAnim.w; p-=o; rx(p,a); rx(n,a); p+=o; }  // jaw
  else if(t<4.5){ float k=clamp(aAnim.y-p.z*.55,0.,2.); p.x+=sin(ph+p.z*3.2)*aAnim.z*k; n.x-=cos(ph+p.z*3.2)*aAnim.z*k*n.z; }  // slither
  else if(t<5.5){ float w=sin(ph+p.y*aAnim.y)*aAnim.z; p.xz*=1.+w; p.y*=1.-w*.7; }                                        // jelly
  else if(t<6.5){ vec3 o=vec3(0.,aAnim.y,aAnim.z); p-=o; rx(p,ph*aAnim.w); rx(n,ph*aAnim.w); p+=o; }                      // roll
  else if(t<7.5){ vec3 o=vec3(aAnim.y,0.,aAnim.z); float a=prm*aAnim.w; p-=o; ry(p,a); ry(n,a); p+=o; }                   // hinged door
  else if(t<8.5){ ry(p,ph*aAnim.w); ry(n,ph*aAnim.w); p.y+=sin(ph*1.7+aAnim.y)*aAnim.z; }                                 // float and turn
}
void place(out vec3 w, out vec3 wn){
  vec3 p=position, n=aN.xyz; animate(p,n);
  p*=iB.xyz; n/=max(iB.xyz,vec3(.001));
  if(iB.w!=0.){ float pv=aN.w*3.*iB.y; p.y-=pv; rx(p,iB.w); rx(n,iB.w); p.y+=pv; }
  ry(p,iA.w); ry(n,iA.w);
  w=p+iA.xyz; wn=normalize(n);
}`;

/** Articulated models (heroes and bosses): one rigid bone per vertex, then a floppy spine bend. */
const VS_BONES = `
attribute vec4 aN,aCol; attribute vec2 aBone;
uniform mat4 uBones[BONES]; uniform vec4 uBend; uniform float uFlash;
void place(out vec3 w, out vec3 wn){
  mat4 b=uBones[int(aBone.x+.5)];
  vec3 p=(b*vec4(position,1.)).xyz, n=mat3(b)*aN.xyz; float t=aBone.y*aBone.y;
  p.xz+=uBend.xy*t; p.y-=dot(uBend.xy,uBend.xy)*t*.28;
  w=(modelMatrix*vec4(p,1.)).xyz; wn=normalize(mat3(modelMatrix)*n);
}`;

const GLSL_CLOUD = `uniform vec4 uCloud; uniform sampler2D uNoise; float cloudAt(vec3 w){ return 1.-uCloud.x*smoothstep(.48,.72,textureLod(uNoise,w.xz*.0045+uTime*uCloud.yz,0.).r); }`;
const VS_OBJ_MAIN = `
uniform float uTime; ${GLSL_CLOUD}
varying vec3 vW,vN,vO,vON; varying vec4 vC; varying vec2 vF;
void main(){
  vec3 w,n; place(w,n); vW=w; vN=n; vO=position; vON=aN.xyz;
  vC=vec4(pow(aCol.rgb,vec3(2.2)),aCol.a);
#ifdef BONES
  vF=vec2(uFlash,cloudAt(w));
#else
  vC.rgb*=unpackTint(iC.x)*TINTMUL; vF=vec2(iC.y,cloudAt(w));
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;

const FS_OBJ = `
varying vec3 vW,vN,vO,vON; varying vec4 vC; varying vec2 vF;
${GLSL_LIGHT}
uniform float uOpacity; uniform sampler2D uKnit;
#ifdef FADE
uniform vec3 uFocus;
/** Things between the camera and the hero dissolve through a screen-door pattern. */
void seeThrough(){
  vec3 ab=uFocus+vec3(0.,1.2,0.)-cameraPosition, ap=vW-cameraPosition; float t=clamp(dot(ap,ab)/dot(ab,ab),0.,1.);
  float k=min(smoothstep(.7,2.3,length(ap-ab*t)+step(.9,t)*9.),smoothstep(1.2,3.6,length(ap)));
  if(k<.99){ vec2 p=floor(mod(gl_FragCoord.xy,4.)); float b=mod(p.x*2.+p.y*3.+floor(p.y*.5)*5.+floor(p.x*.5)*7.,16.)/16.; if(k*.85+.02<b+.06) discard; }
}
#endif
void main(){
#ifdef FADE
  seeThrough();
#endif
  vec3 n=normalize(vN), alb=vC.rgb;
  if(uDetail>.5 && vC.a<.02){
    vec3 a=abs(vON); vec2 uv=a.y>max(a.x,a.z)?vO.xz:(a.x>a.z?vO.zy:vO.xy);
#ifdef KNIT
    float k=texture(uKnit,uv*2.1).r; alb*=.62+.62*k;
#else
    vec4 k=texture(uWeave,uv*1.35); alb*=.74+.52*k.g; n=normalize(n+(k.g-.5)*.35*vec3(uv.y-uv.x,.2,uv.x));
#endif
  }
  float sh=shadowAt(vW,n)*vF.y;
  vec3 c=lit(alb,n,vW,vC.a,sh,1.);
  c=mix(c,vec3(1.4),vF.x);
#ifdef BACKDROP
  vec3 d=normalize(vW-cameraPosition); vec3 fc=mix(uFogCol,uFogSun,pow(max(dot(d,uSunDir),0.),6.)); c=mix(c,fc,clamp(.88-vW.y*.0021,.6,.96)); gl_FragColor=vec4(finish(c),1.);
#else
  gl_FragColor=vec4(finish(fogged(c,vW)),uOpacity);
#endif
}`;

const VS_DEPTH_MAIN = `
uniform mat4 uSunVP;
void main(){ vec3 w,n; place(w,n); gl_Position=uSunVP*vec4(w,1.); }`;
const FS_DEPTH = `void main(){ gl_FragColor=vec4(1.); }`;
