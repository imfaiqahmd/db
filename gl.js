// Shared shading: one light model for everything in the ride (sun, photo sky, lamps, train windows, wet, snow, fog).
import * as THREE from 'three';
const V=(x=0,y=0,z=0,w=0)=>({value:new THREE.Vector4(x,y,z,w)}),V3=(x=0,y=0,z=0)=>({value:new THREE.Vector3(x,y,z)}),F=(v=0)=>({value:v}),T=()=>({value:null});
export const WORLD=7200; // the scenery repeats after this many metres; every tile length divides it
export const U={uB:F(),uD:F(),uT:F(),uV:F(),uTown:F(.1),uWood:F(1),uR:{value:new THREE.Vector2(1e5,0)},uS:{value:new THREE.Vector2(0,1e4)},uWet:F(),uSnow:F(),uNight:F(1),uLit:F(.4),
 uSun:V3(0,1,0),uSunC:V3(),uEu:V3(),uEs:V3(),uEd:V3(),uEg:V3(),uFogC:V3(),uFog:F(.003),uSky:T(),uSky2:T(),uSkyK:F(),uSkyP:V(),uSkyP2:V(),uSkyC:V3(1,1,1),uSkyC2:V3(1,1,1),uSunR:V3(0,1,0),
 uSM:T(),uSV:{value:new THREE.Matrix4()},uPass:F(),uMat:T(),uNor:T(),uTr:V(1.45,3.9,170,1),uLamp:V3(),uLampZ:F(),uSpill:V3(),uBody:V3(.5,.5,.5),uHead:V3(),uSta:V(1e4,0,0,0),uInt:F(1),uInC:V3(1,.8,.55),uSign:T(),uSeason:F(),uRot:F(),uDoor:F(),uRain:F(),uCabM:F(1),uEye:V(),uD0:F(),uNoi:T(),uPx:F(.0005)};
// ------------------------------------------------------------------ vertex helpers
export const HEAD=`precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;
uniform float uB,uD,uD0,uT,uV,uTown,uWood,uWet,uSnow,uNight,uLit,uFog,uSkyK,uPass,uLampZ,uInt,uSeason,uRot,uDoor,uRain,uCabM,uPx;uniform vec2 uR,uS;uniform vec3 uSun,uSunC,uEu,uEs,uEd,uEg,uFogC,uSkyC,uSkyC2,uSunR,uLamp,uSpill,uBody,uHead,uInC;uniform vec4 uEye,uSkyP,uSkyP2,uTr,uSta;uniform mat4 uSV,viewMatrix;uniform vec3 cameraPosition;
float bd(float z){float a=min(abs(z),350.);return uB*(a*a+700.*(abs(z)-a));}
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// nothing tall may stand between the camera and the train: 0 inside that wedge, 1 outside
float clear_(vec3 o,float r){float x=o.x*sign(uEye.x),c=abs(uEye.x);if(uEye.w<=0.||x<5.||x>c+r)return 1.;float t=clamp(1.-x/c,0.,1.),z=mix(uEye.y,uEye.z,t);return smoothstep(0.,3.,abs(o.z-z)-r-uEye.w*t);}
float wat(vec3 p){return (abs(p.z-uR.x)<uR.y||(uS.x!=0.&&p.x*uS.x>uS.y))?1.:0.;}
const float W1=6.2831853/${WORLD}.;
// gentle hills away from the line; s = position along the world
float hill(float x,float s){float a=abs(x-2.2),k=smoothstep(16.,130.,a),f=smoothstep(130.,620.,a),q=s*W1;
 float n=sin(q*23.+x*.012)*.5+sin(q*41.-x*.021+1.7)*.32+sin(q*9.+x*.004+sign(x)*2.)*.7;return k*(n*4.2+1.)*(1.-uTown*.75)+f*(n*15.+26.)-smoothstep(7.5,13.,a)*.55*(1.-k);}
float land(vec3 p){float h=-.62+hill(p.x,p.z+uD);float r=max(0.,uR.y>0.?1.-smoothstep(uR.y,uR.y+26.,abs(p.z-uR.x)):0.),l=uS.x!=0.?smoothstep(uS.y-16.,uS.y+2.,p.x*uS.x):0.;return mix(h,-4.4,max(r,l)*step(7.,abs(p.x-2.2)));}
`;
export const PROJ=`uniform mat4 projectionMatrix;
vec4 proj(vec3 w){w.x+=bd(w.z);if(uPass>.5)return uSV*vec4(w,1.);return projectionMatrix*(viewMatrix*vec4(w,1.));}
`;
// ------------------------------------------------------------------ light
export const LIGHT=`uniform sampler2D uSky,uSky2,uNoi;uniform sampler2DShadow uSM;
#ifdef PHONE
#define RINGS 11.
#define TG(s,u,x,y) texture(s,u)
#else
#define RINGS 16.
#define TG textureGrad
#endif
// soft random pattern, read from one small picture
float vn(vec2 p){return textureLod(uNoi,p*.015625,0.).r;}
vec2 skyUV(vec3 d,vec4 p){float a=atan(-d.x,d.z),e=degrees(asin(clamp(d.y,0.,1.)));return vec2((a-p.x)/6.2831853+p.y,1.-pow(e/90.,.625));}
vec3 dec(vec3 c){return c*c*6.;}
vec3 sky(vec3 d,float l){vec3 c=dec(textureLod(uSky,skyUV(d,uSkyP),l).rgb)*uSkyC;if(uSkyK>0.)c=mix(c,dec(textureLod(uSky2,skyUV(d,uSkyP2),l).rgb)*uSkyC2,uSkyK);return c;}
vec3 amb(vec3 n){vec3 c=mix(uEs,n.y>0.?uEu:uEd,abs(n.y));vec2 s=normalize(uSunR.xz+vec2(1e-4));return c+uEg*max(0.,dot(n.xz,s));}
// what a smooth surface mirrors: photo sky, a dark band of trees on the horizon, the ground below
vec3 mirror(vec3 r,float ro){float w=.015+ro*.45;vec3 g=uEd*1.15,c;if(r.y>-w){c=sky(normalize(vec3(r.x,max(r.y,.004),r.z)),ro*7.);c=mix(mix(uEd*.7,uFogC,.25),c,smoothstep(.02-w,.055+w,r.y+.02*sin(atan(r.x,r.z)*23.)*(1.-ro)));c=mix(g,c,smoothstep(-w,w,r.y));}else c=g;return c;}
// the train itself, seen in puddles, wet stone and window glass beside it
vec3 beside(vec3 p,vec3 r,vec3 c,float ro){float x=abs(p.x)-uTr.x,s=sign(p.x);if(x<.1||r.x*s>-.02)return c;float t=x/(-r.x*s),y=p.y+r.y*t,z=p.z+r.z*t,b=.03+t*(.02+ro*ro*2.4);float in_=smoothstep(uTr.y+.05+b,uTr.y-.25-b,y)*smoothstep(.45-b,.75+b,y)*smoothstep(.02,.16,-r.x*s)*smoothstep(.2,-1.,z)*smoothstep(-uTr.z,-uTr.z+1.,z)*uTr.w;if(in_<=0.)return c;float w=clamp((min(y+b,3.18)-max(y-b,2.15))/(2.*b),0.,1.)*mix(smoothstep(.05,.11,abs(fract(z/1.75)-.5)),.84,smoothstep(.10,.45,b));return mix(c,uBody*uEs*.8+uSpill*uBody*.4+w*(uSpill*3.4+uEs*.05),in_);}
float vog(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float shadow1(vec3 w){if(uSunC.r<.02)return 1.;vec3 q=w;q.x+=bd(w.z);vec4 s=uSV*vec4(q,1.);vec3 c=s.xyz*.5+.5;vec2 e=abs(s.xy);float k=smoothstep(.86,.98,max(e.x,e.y));if(k>=1.||c.z>1.)return 1.;return mix(texture(uSM,vec3(c.xy,c.z-.0012)),1.,k);}
float shadow(vec3 w,vec3 n){if(uSunC.r<.02)return 1.;vec3 q=w;q.x+=bd(w.z);vec4 s=uSV*vec4(q+n*.05,1.);vec3 c=s.xyz*.5+.5;vec2 e=abs(s.xy);float k=smoothstep(.86,.98,max(e.x,e.y));if(k>=1.||c.z>1.)return 1.;
 float a=vog(gl_FragCoord.xy)*6.28318,sh=0.;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 px=SMR;c.z-=.0009;for(int i=0;i<SMN;i++){float f=(float(i)+.5)/float(SMN),t=float(i)*2.39996;sh+=texture(uSM,vec3(c.xy+m*vec2(cos(t),sin(t))*sqrt(f)*px,c.z));}return mix(sh/float(SMN),1.,k);}
float ggx(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(d*d+1e-5);}
// shade from the train standing or moving over the ground
float under(vec3 p,vec3 n){float z=smoothstep(.8,-1.,p.z)*smoothstep(-uTr.z-1.,-uTr.z+1.,p.z)*uTr.w;if(z<=0.)return 1.;float x=abs(p.x),w=uTr.x,h=max(.86-p.y,.08);float o=(atan((x+w)/h)-atan((x-w)/h))/3.14159,d=max(x-w,.02),v=.5*(1.-d/sqrt(d*d+pow(max(uTr.y-p.y,.01),2.)))*step(w,x);float up=clamp(n.y,0.,1.);return 1.-z*clamp(o*.93*step(p.y,1.)+v*.75*mix(.6,1.,up),0.,.96);}
// roofed stations: uSta = z of the middle, half length, kind (1 hall, 2 canopy, 3 shelter), 0
float hall(vec3 p){return uSta.z==1.?smoothstep(uSta.y+5.,uSta.y-7.,abs(p.z-uSta.x))*smoothstep(20.5,18.5,abs(p.x-2.)):0.;}
struct Srf{vec3 p,n,v,al;float ro,me,ao;vec3 em;float coat,dull;};
vec3 lamp(vec3 L,vec3 c,Srf s,float ra){float d2=dot(L,L),d=sqrt(d2);L/=d;float nl=max(dot(s.n,L)*.7+.3,0.),at=1./(1.+d2)*pow(max(0.,1.-pow(d/ra,4.)),2.);vec3 h=normalize(L+s.v);float a=max(s.ro*s.ro,.03);return c*at*nl*(s.al*(1.-s.me)+(1.-s.dull)*mix(vec3(.04),s.al,s.me)*min(ggx(max(dot(s.n,h),0.),a)*.25,12.));}
vec3 shade(Srf s){{vec3 a=dFdx(s.n),b=dFdy(s.n);float k=min(.30,.6*(dot(a,a)+dot(b,b)));s.ro=sqrt(sqrt(min(1.,s.ro*s.ro*s.ro*s.ro+k)));}vec3 f0=mix(vec3(.04),s.al,s.me),r=reflect(-s.v,s.n);float nv=max(dot(s.n,s.v),0.),hh=hall(s.p),un=under(s.p,s.n),ao=s.ao*un;
 float can=uSta.z==2.?smoothstep(uSta.y+2.,uSta.y-3.,abs(s.p.z-uSta.x))*smoothstep(-9.6,-8.6,s.p.x)*smoothstep(-1.9,-2.8,s.p.x)*step(s.p.y,5.1):0.;
 vec3 E=amb(s.n)*mix(1.,.46,hh)*mix(1.,.55+.2*max(0.,-s.n.y),can),c=s.al*(1.-s.me)*E*ao;
 float sh=shadow(s.p,s.n);if(hh>0.){vec3 q=s.p+uSun*(11.-s.p.y)/max(uSun.y,.12);float b=smoothstep(.03,.07,abs(fract((q.z-uSta.x)/1.5)-.5))*smoothstep(.02,.045,abs(fract((q.z-uSta.x)/12.)-.5))*smoothstep(.02,.06,abs(fract(q.x/2.4)-.5));sh*=mix(1.,b*.5,hh);}

#ifdef PHONE
 // stones, soil and grass hardly shine, so a phone can skip their mirror image
 if(s.dull>.5){c+=uSunC*sh*max(dot(s.n,uSun),0.)*s.al;c+=(.04+.5*pow(1.-nv,5.)*(1.-s.ro))*(1.-s.dull)*1.6*uEs*ao;}else{
#else
 {
#endif
 float nl=dot(s.n,uSun),a=max(s.ro*s.ro,.012);vec3 h=normalize(uSun+s.v);float nh=max(dot(s.n,h),0.);vec3 Fs=f0+(1.-f0)*pow(1.-max(dot(h,s.v),0.),5.);
 c+=uSunC*sh*max(nl,0.)*(s.al*(1.-s.me)+(1.-s.dull)*Fs*min(ggx(nh,a)*.25,60.));
 vec3 Fe=f0+(max(vec3(1.-s.ro),f0)-f0)*pow(1.-nv,5.);Fe*=1.-s.dull;float so=clamp(ao*1.4-.2+ao*ao*.3,0.,1.);vec3 mr=(
#ifdef PHONE
 s.coat>.3?amb(r)*1.1:
#endif
 mirror(r,s.ro))*mix(1.,.5,hh);float bs=smoothstep(.62,.28,s.ro)*step(s.dull,.5);if(bs>0.)mr=mix(mr,beside(s.p,r,mr,s.ro),bs);c+=Fe*mr*so;
 if(s.coat>0.){float fc=.04+.96*pow(1.-nv,5.);c=c*(1.-fc*s.coat)+mirror(r,.03)*mix(1.,.5,hh)*fc*s.coat*so+uSunC*sh*step(0.,nl)*min(ggx(nh,.02)*.012,40.)*s.coat;}}
 if(uLamp.r+uSpill.r>.002){Srf q=s;
  if(uLamp.r>.002){vec3 lc=uLamp;if(uSta.z>0.&&abs(s.p.z-uSta.x)<uSta.y+14.){float z0=uSta.x+floor((s.p.z-uSta.x)/12.+.5)*12.;float hx=uSta.z==1.?1.:0.;for(int i=0;i<2;i++){float zz=z0+(i==0?0.:sign(s.p.z-z0)*12.);if(abs(zz-uSta.x)>uSta.y)continue;vec3 lp=hx>.5?vec3(-5.4,6.9,zz):uSta.z==2.?vec3(-4.4,5.05,zz-3.):vec3(-6.9,5.9,zz);c+=lamp(lp-s.p,lc*vec3(1.,1.02,1.05)*(hx>.5?.40:.24),q,30.)*ao;if(hx>.5)c+=lamp(vec3(9.9,6.9,zz)-s.p,lc*.40,q,30.)*ao;}}
   else{float z0=uLampZ+floor((s.p.z-uLampZ)/60.+.5)*60.;c+=lamp(vec3(-6.1,6.2,z0)-s.p,lc*vec3(1.,.8,.55)*1.5,q,40.)*ao;}}
  // warm light falling out of the train's windows
  float d=abs(s.p.x)-uTr.x;if(d>.03&&uTr.w>0.){float z=smoothstep(.5,-3.,s.p.z)*smoothstep(-uTr.z-.5,-uTr.z+3.,s.p.z);vec3 L=normalize(vec3(-sign(s.p.x)*d,2.55-s.p.y,.0));c+=s.al*uSpill*z*max(dot(s.n,L)*.8+.2,0.)*(.75+.25*sin(s.p.z*3.4))/(1.+d*d*.55)*s.ao;}}
 if(uHead.r>.002&&s.p.z>.2){vec3 L=vec3(0.,1.7,.2)-s.p;float d=length(L);L/=d;float sp=smoothstep(.955,.997,dot(-L,normalize(vec3(0.,-.045,1.))));c+=uHead*sp*(s.al*max(dot(s.n,L)*.7+.3,0.)+.02)/(1.+d*d*.0035);}
 return c+s.em;}
// the sky as seen from the train, haze on the horizon included; far hills and trees melt into it
vec3 air(vec3 d,float l){float e=max(d.y,0.),q=max(dot(d,uSunR),0.);vec3 c=sky(normalize(vec3(d.x,max(d.y,.004),d.z)),l),f=uFogC+uSunC*pow(q,6.)*.10;return mix(c,f,exp(-e*mix(13.,1.1,clamp(uFog*60.,0.,1.)))*mix(.86,1.,clamp(uFog*60.,0.,1.)));}
vec3 fog(vec3 c,vec3 w){vec3 d=w-cameraPosition;float l=length(d),h=max(w.y,0.),de=uFog*(1.+.5*exp(-h*.2)),f=1.-exp(-de*de*l*l);f=mix(f,min(f,.35),hall(w)*.8);vec3 v=d/max(l,1e-3);float s=pow(max(dot(v,uSunR),0.),6.);c=mix(c,uFogC+uSunC*s*.10,f);if(l>200.)c=mix(c,air(v,2.),smoothstep(200.,760.,l)*.92);if(uSta.z==1.){float k=hall(cameraPosition)*(1.-exp(-l*.0065));c=mix(c,(uEu*.62+uSunC*.09+uLamp*.0035)*vec3(1.,.97,.92),k*.55);}return c;}
// rain rings on flat wet ground
vec2 rings(vec2 p){vec2 o=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?6.3:9.1)+float(k)*7.3,i=floor(q),f=fract(q)-.5;float s=h2(i),t=fract(uT*1.1+s*7.);vec2 c=(h22(i+3.)-.5)*.5;float d=length(f-c),r=t*.45;o+=normalize(f-c+1e-4)*sin((d-r)*46.)*exp(-abs(d-r)*26.)*(1.-t)*step(d,.48);}return o*uRain;}
void weather(inout Srf s,float flat_){float up=s.n.y;if(uWet>.01){float w=uWet;s.al*=1.-.32*w*(1.-s.me);float pud=smoothstep(.52,.68,vn(s.p.xz*vec2(.45,.33)+vec2(0.,uD*.33))+w*.12-.06)*flat_*smoothstep(.9,.98,up);s.ro=mix(s.ro,mix(.34,.05,pud),w*smoothstep(.2,.9,up));s.n=normalize(mix(s.n,vec3(0.,1.,0.),max(pud*.94,w*.5*smoothstep(.75,.95,up))));if(uRain>.05&&up>.7&&distance(s.p,cameraPosition)<RINGS){vec2 g=rings(s.p.xz+vec2(0.,uD))*w*(.25+.5*pud)*.34*smoothstep(RINGS,RINGS*.3,distance(s.p,cameraPosition));s.n=normalize(s.n+vec3(g.x,0.,g.y));}}
 if(uSnow>.01){float n=vn(s.p.xz*3.+vec2(0.,uD*3.))*.25+vn(s.p.xz*.7+vec2(0.,uD*.7))*.35;float k=smoothstep(.35,.75,up+n*.35-.2+uSnow*.25)*uSnow;s.al=mix(s.al,vec3(.82,.86,.92),k);s.ro=mix(s.ro,.72,k);s.me*=1.-k;s.coat*=1.-k;s.ao=mix(s.ao,max(s.ao,.55),k*.5);}}
`;
export const OUT=`layout(location=0) out vec4 oC;
// phones store the picture in half the memory: brightness is squeezed here and opened again in post.js
#ifdef LDR
vec3 enc(vec3 c){c=clamp(c,0.,40.);return sqrt(c/(1.+c));}
#else
vec3 enc(vec3 c){return clamp(c,0.,40.);}
#endif
void put(vec3 c,float a){oC=vec4(enc(c),a);if(any(isnan(c)))oC=vec4(0.,0.,0.,a);}
`;
export let SM={n:8,px:.0011,defs:{}};
export function material(vs,fs,x={}){const{uniforms={},defines={},...o}=x;return new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...U,...uniforms},defines:{SMN:SM.n,SMR:`vec2(${SM.px})`,...SM.defs,...defines},vertexShader:HEAD+PROJ+vs,fragmentShader:HEAD+LIGHT+OUT+fs,...o})}
// ------------------------------------------------------------------ loading
const base=new URL('./assets/',import.meta.url);
export async function bytes(f){const r=await fetch(new URL(f,base));if(!r.ok)throw Error(f+' '+r.status);let b=new Uint8Array(await r.arrayBuffer());if(b[0]===31&&b[1]===139){if(typeof DecompressionStream==='function')b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());else b=(await import('three/addons/libs/fflate.module.js')).gunzipSync(b)}return b}
/** meshes from a pack file: { name: {geo, meta} } */
export async function pack(f){const b=await bytes(f),n=new DataView(b.buffer,b.byteOffset).getUint32(4,true),h=JSON.parse(new TextDecoder().decode(b.subarray(8,8+n))),o=b.byteOffset+8+n,B=b.buffer,r={};
 for(const k in h){const e=h[k],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Int16Array(B.slice(o+e.p,o+e.p+e.n*8)),4,true));g.setAttribute('aN',new THREE.BufferAttribute(new Int8Array(B.slice(o+e.nr,o+e.nr+e.n*4)),4,false));g.setAttribute('aC',new THREE.BufferAttribute(new Uint8Array(B.slice(o+e.co,o+e.co+e.n*4)),4,true));g.setAttribute('aU',e.uv!==undefined?new THREE.BufferAttribute(new Float32Array(B.slice(o+e.uv,o+e.uv+e.n*8)),2):new THREE.BufferAttribute(new Float32Array(e.n*2),2));g.setIndex(new THREE.BufferAttribute(e.w===2?new Uint16Array(B.slice(o+e.ix,o+e.ix+e.i*2)):new Uint32Array(B.slice(o+e.ix,o+e.ix+e.i*4)),1));g.userData.ps=new THREE.Vector4(...e.c,e.s);r[k]={geo:g,meta:e}}return r}
export async function bitmap(f){const r=await fetch(new URL(f,base));if(!r.ok)throw Error(f+' '+r.status);const b=await r.blob();try{return await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch{return await createImageBitmap(b)}}
export function texture(img,o={}){const t=new THREE.Texture(img);t.flipY=false;t.premultiplyAlpha=false;t.generateMipmaps=o.mips??true;t.minFilter=t.generateMipmaps?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.wrapS=o.s??THREE.RepeatWrapping;t.wrapT=o.t??THREE.RepeatWrapping;t.anisotropy=o.an??4;if(o.srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t}
export function noise(){const n=512,P=64,q=n/P,g=new Float32Array(P*P),d=new Uint8Array(n*n);let s=9301;for(let i=0;i<P*P;i++){s=(s*16807)%2147483647;g[i]=s/2147483647}const f=x=>x*x*(3-2*x);for(let y=0;y<n;y++){const v=y/q,j=v|0,fy=f(v-j),J=(j+1)%P;for(let x=0;x<n;x++){const u=x/q,i=u|0,fx=f(u-i),I=(i+1)%P;const a=g[j*P+i],b=g[j*P+I],c=g[J*P+i],e=g[J*P+I];d[y*n+x]=255*((a+(b-a)*fx)*(1-fy)+(c+(e-c)*fx)*fy)}}const t=new THREE.DataTexture(d,n,n,THREE.RedFormat,THREE.UnsignedByteType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.unpackAlignment=1;t.needsUpdate=true;return t}
/** a tall strip of square pictures becomes one layered texture */
export function layers(img,o={}){const n=img.width,k=Math.round(img.height/n),c=document.createElement('canvas');c.width=n;c.height=img.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);const d=new Uint8Array(g.getImageData(0,0,n,img.height).data.buffer),t=new THREE.DataArrayTexture(d,n,n,k);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;if(o.srgb)t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=o.an??4;t.needsUpdate=true;return t}
