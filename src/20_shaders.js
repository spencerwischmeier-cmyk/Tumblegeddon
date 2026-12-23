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
  uFog: { value: new THREE.Vector4(.0052, 1.6, 0, .02) },   // density, curve, height where it is thickest, how fast it thins
  uSunVP: { value: new THREE.Matrix4() },
  uShadow: { value: null },
  uShP: { value: new THREE.Vector4(0, 1 / 2048, 1, .06) },  // strength, texel, soft, normal offset
  uDirect: { value: 1 },                                    // 1 = tone-map in the material, 0 = post pass does it
  uGrade: { value: new THREE.Vector4(1.08, 1.04, 1, 0) },   // saturation, contrast, exposure, depth (richer middle tones)
  uTint: { value: V3(1, 1, 1) }, uShade: { value: V3() }, uGlow: { value: V3(1, 1, 1) },   // overall tint, colour of the darks, colour of the lights
  uZen: { value: V3(.05, .35, .85) }, uHor: { value: V3(.6, .84, 1) },                     // sky colours, also seen in reflections
  uWeave: { value: null }, uKnit: { value: null }, uMat: { value: null }, uFold: { value: null }, uAO: { value: null }, uNoise: { value: null }, uHeight: { value: null }, uSplat: { value: null },
  uFarSh: { value: null }, uFarVP: { value: new THREE.Matrix4() }, uFarP: { value: new THREE.Vector4(1 / 2048, 0, 1, .4) },   // whole-map sun shadow: texel, on, soft, normal offset
  uGround: { value: null },                                 // the map seen from above: colour (rgb) and how brightly it is lit (a)
  uFocus: { value: V3() },
  uCloud: { value: new THREE.Vector4(.35, .006, .004, 0) }, // cloud shadow strength, scroll
  uWater: { value: -999 },
  uDetail: { value: 1 }                                     // 0 plain, 1 fabric texture, 2 fabric relief as well
};

const GLSL_TONE = `
uniform vec4 uGrade; uniform vec3 uTint,uShade,uGlow;
vec3 tone(vec3 c){
  c*=uGrade.z*uTint;
  float x=min(c.r,min(c.g,c.b)), o=x<.08?x-6.25*x*x:.04; c-=o;
  float p=max(c.r,max(c.g,c.b));
  if(p>.76){ float d=.24, np=1.-d*d/(p+d-.76); c*=np/p; c=mix(c,vec3(np),1.-1./(.15*(p-np)+1.)); }
  c=pow(max(c,0.),vec3(.4545+uGrade.w));
  float l=dot(c,vec3(.299,.587,.114));
  c=(mix(vec3(l),c,uGrade.x)-.5)*uGrade.y+.5;
  c=c*mix(vec3(1.),uGlow,l)+uShade*(1.-l)*(1.-l);
  return clamp(c,0.,1.);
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

/** Haze: colour in rgb, thickness in a. Worked out per corner and blended across, which looks the same and costs a fraction. */
const GLSL_FOG = `
uniform vec3 uFogCol,uFogSun; uniform vec4 uFog;
vec4 fogAt(vec3 w, vec3 sun){
  vec3 d=w-cameraPosition; float l=length(d); d/=l;
  float f=1.-exp(-pow(l*uFog.x*clamp(1.12-(w.y-uFog.z)*uFog.w,.62,1.5),uFog.y)), s=max(dot(d,sun),0.); s*=s; s=s*s*s;       // haze gathers in the valleys
  return vec4(mix(uFogCol,uFogSun,s),f);
}`;

const GLSL_LIGHT = `
uniform float uTime,uDirect,uDetail; uniform vec3 uSunDir,uSunCol,uSkyCol,uGndCol,uZen,uHor; uniform vec4 uShP,uFarP;
uniform mat4 uSunVP,uFarVP; uniform highp sampler2DShadow uShadow,uFarSh; uniform sampler2D uWeave;
${GLSL_TONE}
/** Shadows of everything that never moves, baked once for the whole map. */
float farTap(vec3 s){
  vec2 e=abs(s.xy-.5); if(max(e.x,e.y)>.499) return 1.;
  float t=uFarP.x; if(uFarP.z<.5) return texture(uFarSh,s);
  return (texture(uFarSh,vec3(s.xy+vec2(-.94,-.4)*t,s.z))+texture(uFarSh,vec3(s.xy+vec2(.4,-.94)*t,s.z))+texture(uFarSh,vec3(s.xy+vec2(.94,.4)*t,s.z))+texture(uFarSh,vec3(s.xy+vec2(-.4,.94)*t,s.z)))*.25;
}
float farShade(vec3 w, vec3 n){ return farTap((uFarVP*vec4(w+n*uFarP.w,1.)).xyz*.5+.5); }
/** Live shadows near the hero. Returns the light in x and how close the edge of the live area is in y. */
vec2 nearTap(vec3 s){
  vec2 e=abs(s.xy-.5)*2.; float m=s.z>1.?2.:max(e.x,e.y), r=1.; if(m>=1.) return vec2(1.,2.);
  float t=uShP.y; if(uShP.z>.5) r=(texture(uShadow,vec3(s.xy+vec2(-.94,-.4)*t,s.z))+texture(uShadow,vec3(s.xy+vec2(.4,-.94)*t,s.z))+texture(uShadow,vec3(s.xy+vec2(.94,.4)*t,s.z))+texture(uShadow,vec3(s.xy+vec2(-.4,.94)*t,s.z)))*.25; else r=texture(uShadow,s);
  return vec2(r,m);
}
/** Both together, from positions already worked out. */
float shadowTap(vec3 a, vec3 b){ vec2 r=uShP.x>.01?nearTap(a):vec2(1.,2.); if(r.y>.8) r.x=mix(r.x,uFarP.y>.5?farTap(b):1.,smoothstep(.8,1.,r.y)); return mix(1.,r.x,.88); }
float shadowAt(vec3 w, vec3 n){ vec2 r=uShP.x>.01?nearTap((uSunVP*vec4(w+n*uShP.w,1.)).xyz*.5+.5):vec2(1.,2.); if(r.y>.8) r.x=mix(r.x,uFarP.y>.5?farShade(w,n):1.,smoothstep(.8,1.,r.y)); return mix(1.,r.x,.88); }
vec3 finish(vec3 c){ return uDirect>.5?tone(c):c; }
/** Tilt a normal by a height map, whatever the surface's own layout. */
vec3 tilt(vec3 n, vec2 d, float amt){
  vec3 px=dFdx(vW), py=dFdy(vW), r1=cross(py,n), r2=cross(n,px); float det=dot(px,r1);
  return normalize(abs(det)*n-sign(det)*amt*(d.x*r1+d.y*r2));
}
vec3 bump(vec3 n, float h, float amt){ return tilt(n,vec2(dFdx(h),dFdy(h)),amt); }
/** code: 0 = cloth, up to .5 = increasingly shiny, above .5 = glowing. gnd: light coming up off the ground.
    soft: how far light wraps round. fuzz: how much the edges catch the sky. */
vec3 lit(vec3 alb, vec3 n, vec3 w, float code, float sh, float ao, vec3 gnd, float soft, float fuzz){
  float gl=code<.505?code*2.:0., em=code>.505?(code-.5)*2.:0.;
  vec3 v=normalize(cameraPosition-w);
  float nl=dot(n,uSunDir), wrap=clamp((nl+soft)/(1.+soft),0.,1.);
  float nv=max(dot(n,v),0.), fr=1.-nv; fr*=fr*fr;
  float sw=max(sh,(soft-.3)*1.1*smoothstep(.25,-.1,nl));                       // soft things let light bleed past their own shadow line
  vec3 amb=mix(gnd,uSkyCol,n.y*.5+.5)*ao, c=alb*(uSunCol*wrap*sw+amb);
  c+=(alb*.75+.04)*fr*fuzz*(1.-gl)*(uSkyCol*.55+uSunCol*.35*sh*max(nl,0.))*ao;    // fuzz at grazing angles
  float back=max(dot(-v,uSunDir),0.); back*=back; c+=alb*uSunCol*back*back*fr*fuzz*.55*ao;     // rim of light when the sun is behind
  if(gl>.01){
    vec3 h=normalize(v+uSunDir), r=reflect(-v,n); float sp=pow(max(dot(n,h),0.),10.+gl*150.);
    vec3 env=mix(gnd*.8,mix(uHor,uZen,sqrt(clamp(r.y,0.,1.)))*.8,smoothstep(-.12,.16,r.y))+smoothstep(.84,.92,r.y)*.7;
    c+=uSunCol*sp*gl*(1.5+gl)*sh+env*gl*(.09+fr*.9)*ao;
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
const GLSL_BOUNCE = `uniform sampler2D uGround; vec3 bounceAt(vec2 w, float lod){ vec4 g=textureLod(uGround,w/${(2 * GH).toFixed(1)}+.5,lod); return g.rgb*g.rgb*g.a; }`;
/** One knitted stitch, in metres. */
const COL = .0595, ROW = .0794;
const VS_OBJ_MAIN = `
#ifdef KNIT
attribute vec3 aKnit; varying vec3 vK;
#endif
uniform float uTime; uniform vec3 uGndCol,uSunDir; ${GLSL_CLOUD}${GLSL_BOUNCE}${GLSL_FOG}
varying vec3 vW,vN,vB; varying vec4 vO,vON,vC,vG;
void main(){
  vec3 w,n; place(w,n); vW=w; vN=n;
#ifdef KNIT
  vK=aKnit;
#endif
  vC=vec4(pow(aCol.rgb,vec3(2.2)),aCol.a);
#ifdef BONES
  vO=vec4(position,uFlash);
#else
  vO=vec4(position*iB.xyz,iC.y); vC.rgb*=unpackTint(iC.x)*TINTMUL;
#endif
  vON=vec4(aN.xyz,cloudAt(w)); vB=uGndCol*.42+bounceAt(w.xz,2.6)*.62; vG=fogAt(w,uSunDir);
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;

const FS_OBJ = `
varying vec3 vW,vN,vB; varying vec4 vO,vON,vC,vG;
${GLSL_LIGHT}
uniform float uOpacity; uniform sampler2D uKnit,uMat;
#ifdef KNIT
varying vec3 vK; uniform vec2 uLook;
#endif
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
  vec3 n=normalize(vN), alb=vC.rgb; float soft=.16, fuzz=.5, air=1., code=vC.a;
#ifdef KNIT
  float shine=0.;
  if(vK.z>1.5){                        // an eyeball: pupil and glint are drawn on it, so they are always round
    vec3 d=normalize(vON.xyz), g=normalize(vec3(uLook.x+vK.x,uLook.y+.04,1.)); float q=distance(d,g), w=fwidth(q)*.8+.004, pu=1.-smoothstep(.51-w,.51+w,q);
    alb=mix(alb*mix(.78,1.,smoothstep(-.7,.1,d.y)),mix(vec3(.006,.005,.009),vec3(.05,.045,.075),smoothstep(.1,.5,q)*(.5-.5*d.y)),pu); code=mix(.3,.07,pu);
    float a=distance(d,normalize(g+vec3(.2,.27,0.))), b=distance(d,normalize(g+vec3(-.2,-.25,0.))); shine=(1.-smoothstep(.15-w,.15+w,a))+.4*(1.-smoothstep(.065-w,.065+w,b));
  }
#endif
  if(vC.a<.022){                       // 0 cloth, 1 wood (grain up), 2 wood (grain across), 3 fluff, 4 plain, 5 towelling
    int id=int(vC.a*255.+.5); float h=.5, amt=0.;
    soft=id==3?.7:id==0||id==5?.3:.16; air=id==3?1.42:1.; fuzz=id==3?1.9:id==5?1.35:id==0?1.:.4;
#ifdef KNIT
    if(id!=4){
#else
    if(uDetail>.5&&id!=4){
#endif
      vec3 a=abs(vON.xyz); vec2 uv=a.y>max(a.x,a.z)?vO.xz:(a.x>a.z?vO.zy:vO.xy);
#ifdef KNIT
      vec2 st=vK.z>.5?vK.xy:uv/vec2(${COL},${ROW}); vec4 k=texture(uKnit,st/6.); h=k.b; alb*=.52+.72*h;
      { vec2 g=(k.rg-.5)*16.; float d=length(vW-cameraPosition); if(d<28.) n=tilt(n,vec2(dot(g,dFdx(st)),dot(g,dFdy(st))),.02*(1.-d/28.)); }
#else
      if(id==2) uv=uv.yx;
      vec4 k=texture(uMat,uv*(id==3?.42:id==0||id==5?1.35:.75));
      if(id==0){ h=k.r; alb*=.76+.48*h; amt=.022; } else if(id==3){ h=k.b; alb*=.86+.2*h; amt=.16; } else if(id==5){ h=k.a; alb*=.74+.42*h; amt=.035; } else { h=k.g; alb*=.66+.5*h; amt=.016; }
#endif
#ifndef KNIT
      if(uDetail>1.5){ float d=length(vW-cameraPosition); if(d<28.) n=bump(n,h,amt*(1.-d/28.)); }
#endif
    }
  }
  float sh=shadowAt(vW,n)*vON.w;
  vec3 c=lit(alb,n,vW,code,sh,air,vB,soft,fuzz);
#ifdef KNIT
  c=mix(c,vec3(1.35),min(shine,1.));
#endif
  if(vO.w>.003){ float e=1.-max(dot(n,normalize(cameraPosition-vW)),0.); c=mix(c,vec3(.72)+.5*max(dot(n,uSunDir),0.)+.7*e*e+alb*.3,vO.w); }     // a hit flash that keeps some shape
#ifdef BACKDROP
  c=mix(c,vG.rgb,clamp(.88-vW.y*.0021,.6,.96)); gl_FragColor=vec4(finish(c),1.);
#else
  gl_FragColor=vec4(finish(mix(c,vG.rgb,vG.a)),uOpacity);
#endif
}`;

const VS_DEPTH_MAIN = `
uniform mat4 uSunVP;
void main(){ vec3 w,n; place(w,n); gl_Position=uSunVP*vec4(w,1.); }`;
const FS_DEPTH = `void main(){ gl_FragColor=vec4(1.); }`;
