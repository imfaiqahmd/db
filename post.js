// Picture pipeline: one high-range render, soft glow, then a single final pass with lens, film look and the wet windscreen.
import * as THREE from 'three';
import {U} from './gl.js';
const VS='in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const mk=o=>(fs,u,d={})=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:'precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;'+(o.phone?'vec3 opn(vec3 y){y*=y;return y/max(1.-y,.004);}':'vec3 opn(vec3 y){return y;}')+fs,uniforms:u,defines:d,depthTest:false,depthWrite:false});
export function makePost(R,o={}){const pass=mk(o);
 const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const Q=new THREE.Mesh(tri),S=new THREE.Scene(),C=new THREE.Camera();Q.frustumCulled=false;S.add(Q);const lean=!!o.phone,half=THREE.HalfFloatType,rt=(w,h,x={})=>new THREE.WebGLRenderTarget(w,h,{type:half,depthBuffer:false,generateMipmaps:false,...x});
 const gl=R.getContext(),ms=[...(gl.getInternalformatParameter(gl.RENDERBUFFER,lean?gl.RGB10_A2:gl.RGBA16F,gl.SAMPLES)??[])],main=rt(4,4,{depthBuffer:true,samples:ms.includes(4)?4:ms.includes(2)?2:0,...(lean?{resolveDepthBuffer:false,internalFormat:'RGB10_A2',type:'UNSIGNED_INT_2_10_10_10_REV'}:{})});if(o.motion){main.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType)}const n=lean?4:5,D=Array.from({length:n},()=>rt(4,4)),Up=Array.from({length:n-1},()=>rt(4,4));const run=(m,t)=>{Q.material=m;R.setRenderTarget(t);R.render(S,C)};
 const down=pass(`uniform sampler2D t;uniform vec2 px,sc;uniform float k;vec3 s(vec2 p){vec3 c=texture(t,min(v*sc,sc-px)+p*px).rgb;if(k>.5)c=opn(c);if(any(isnan(c)))c=vec3(0.);return k>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;}void main(){vec3 c=s(vec2(0.))*4.+(s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)));o=vec4(c/8.,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},sc:{value:new THREE.Vector2(1,1)},k:{value:0}});
 const up=pass(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=texture(t,v+vec2(-1.,0.)*px).rgb+texture(t,v+vec2(1.,0.)*px).rgb+texture(t,v+vec2(0.,-1.)*px).rgb+texture(t,v+vec2(0.,1.)*px).rgb;c+=2.*(texture(t,v+px*.6).rgb+texture(t,v-px*.6).rgb+texture(t,v+vec2(.6,-.6)*px).rgb+texture(t,v+vec2(-.6,.6)*px).rgb);o=vec4(mix(texture(b,v).rgb,c/12.,.62),1.);}`,{t:{value:null},b:{value:null},px:{value:new THREE.Vector2()}});
 const fu={t:{value:null},g:{value:null},b1:{value:null},b2:{value:null},dT:{value:null},sc:{value:new THREE.Vector2(1,1)},res:{value:new THREE.Vector2(1,1)},uT:U.uT,uNight:U.uNight,uCab:{value:0},uTan:{value:new THREE.Vector2(1,1)},uCam:{value:new THREE.Matrix3()},uRa:{value:0},uSn:{value:0},uV:U.uV,uWip:{value:new THREE.Vector4()},uSun2:{value:new THREE.Vector3()},uTint:{value:new THREE.Vector3()},uInv:{value:new THREE.Matrix4()},uVP:{value:new THREE.Matrix4()},uSp:{value:new THREE.Vector4()},uEx:{value:1.4}};
 const FIN=`uniform sampler2D t,g,b1,b2;uniform vec2 sc,res,uTan;uniform float uT,uNight,uCab,uRa,uSn,uV;uniform mat3 uCam;uniform vec4 uWip;uniform vec3 uSun2,uTint;uniform float uEx;
#ifdef MOTION
uniform highp sampler2D dT;uniform mat4 uInv,uVP;uniform vec4 uSp;
float bd(float z){float a=min(abs(z),350.);return uSp.z*(a*a+700.*(abs(z)-a));}
vec3 wp(vec2 p){float d=texture(dT,p*sc).r;vec4 q=uInv*vec4(p*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}
bool tr(vec3 w){return abs(w.x-bd(w.z))<1.78&&w.y>.33&&w.y<6.5&&w.z<1.&&w.z>-uSp.y;}
#endif
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
#ifdef CAB
// seconds since the blade last passed this point of the glass; x = blade distance, y = age
vec2 wipe(vec2 p){vec2 q=p-vec2(.04,-.60);float r=length(q),a=atan(q.x,q.y)/1.02;float T=uWip.x,w=1.5,t=mod(uT,T),ang=-cos(min(t/w,1.)*6.2831853);float age=60.;if(abs(a)<1.&&r>.16&&r<1.02){float f=acos(-a)/6.2831853*w,b=w-f;age=min(mod(t-f,T),mod(t-b,T));}float d=abs((a-ang)*1.02*r);return vec2(r>.14&&r<1.04?d:9.,age);}
vec4 drops(vec2 p,float age){vec2 N=vec2(0.);float k=0.,film=0.;
 for(int l=0;l<3;l++){float c=l==0?.052:l==1?.026:.013,n=c*(l==0?.40:.42);vec2 q=p/c+float(l)*17.3,i=floor(q),f=fract(q)-.5;vec3 h=h3(i+floor(uT/9.+h2(i)*1.)*3.1);float born=h.z*(l==0?5.:l==1?3.2:2.)/(.35+uRa);if(h2(i+71.)>(l==0?.62:.85))continue;float gr=smoothstep(born,born+.5,age);if(gr<=0.)continue;
  vec2 d=f-(h.xy-.5)*.55;float an=h.x*6.28;d+=.05*vec2(sin(d.y*14.+an),cos(d.x*12.+an));float r=(.15+.27*h.y*h.y)*mix(.6,1.,gr),e=length(d*vec2(1.,.86));if(e<r){float s=e/r;N+=d/r*pow(s,1.4)*(1.-smoothstep(.92,1.,s)*.2);k=max(k,smoothstep(1.,.86,s));}}
 // runners: gravity pulls them down, the airflow pushes them up and out
 float up=smoothstep(14.,48.,uV);vec2 dir=normalize(vec2(sign(p.x)*.55*up+.05,mix(-1.,.9,up)));vec2 sd=vec2(-dir.y,dir.x);
 for(int l=0;l<2;l++){float w=l==0?.075:.05;vec2 q=vec2(dot(p,sd),dot(p,dir));float col=floor(q.x/w+float(l)*.5),x=fract(q.x/w+float(l)*.5)-.5;vec3 h=h3(vec2(col,float(l)*9.+3.));if(h.x>.35+uRa*.6)continue;float sp=(.10+.22*h.y)*mix(.7,3.2,up),L=.55+h.z*.7,y=q.y/L-(uT*sp+.03*sin(uT*2.3*h.y+h.z*20.))/L+h.z*9.,cy=floor(y),fy=1.-fract(y);
  float wob=(vn(vec2(q.y*9.,col))-.5)*.5+(vn(vec2(q.y*31.,col+5.))-.5)*.16;vec2 d=vec2((x-wob)*w,(fy-.12)*L);float r=.0105+.007*h.y,vis=smoothstep(.35,1.1,age);float e=length(d*vec2(1.,.62));if(e<r&&vis>0.){N+=d/r*vis;k=max(k,smoothstep(r,r*.8,e)*vis);}
  float tw=r*.55*(1.-fy*.8),tl=smoothstep(tw,tw*.5,abs(d.x))*step(.12,fy)*smoothstep(1.,.5,fy)*vis;N+=vec2(d.x/max(tw,1e-4)*.35,0.)*tl;film=max(film,tl);k=max(k,tl*.35);
  vec2 bc=vec2(d.x,(fract(fy*L/.02)-.5)*.02);float br=.004*h2(vec2(floor(fy*L/.02),col))+.0012,be=length(bc);if(be<br&&fy>.14&&fy<.8){N+=bc/br*vis;k=max(k,.9*vis);}}
 return vec4(N,k,film);}
#endif
vec3 aces(vec3 c){c*=uEx;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;return clamp(c,0.,1.);}
vec3 scn(vec2 p){return opn(texture(t,clamp(p,vec2(.002),vec2(.998))*sc).rgb);}
void main(){vec2 uv=v;vec4 c0=texture(t,uv*sc);vec3 c=opn(c0.rgb);vec3 gl=texture(g,uv).rgb;float mask=1.;

#ifdef CAB
 if(uCab>.5){mask=clamp(c0.a,0.,1.);if(uRa+uSn>.02&&mask>.01){vec3 d=uCam*vec3((uv*2.-1.)*uTan,-1.);d.z=max(d.z,.05);vec2 p=d.xy/d.z*.9;p.x=-p.x;vec2 w=wipe(p);float ag=w.y;
   if(uSn>uRa){vec3 h=h3(floor(p/.03));vec2 f=fract(p/.03)-.5-(h.xy-.5)*.5;float r=.02+(.12+.3*h.z)*smoothstep(h.x*5.,h.x*5.+.4,ag),e=length(f)+(vn(p*300.)-.5)*.16,k=smoothstep(r,r*.5,e)*step(.3,h.y)*smoothstep(h.x*5.,h.x*5.+.4,ag);vec3 bl=texture(b2,uv).rgb;c=mix(mix(c,bl,.25*smoothstep(1.,6.,ag)),bl*1.25+.04*(1.-uNight),k*.82);}
   else{vec4 q=drops(p,ag);float fm=smoothstep(.2,5.,ag)*.55*min(1.,uRa*2.);fm=max(fm,.35*exp(-ag*2.2)*vn(vec2(length(p-vec2(.04,-.6))*160.,1.)));vec3 bl=texture(b1,uv).rgb;c=mix(c,bl,fm*(1.-q.w*.8));if(q.z>.001){vec2 n=q.xy;float l=dot(n,n);vec2 u2=uv+n*vec2(-1.,1.)*.0+vec2(n.x,-n.y)*vec2(-.13,.17)*vec2(res.y/res.x*.62,1.);vec3 r=mix(scn(u2),texture(b1,clamp(u2,0.,1.)).rgb,.35);r*=mix(1.12,.42,smoothstep(.45,1.,l));r+=texture(b2,clamp(uv+vec2(0.,.22),0.,1.)).rgb*pow(max(0.,1.-length(n-vec2(.35,-.5)*-1.)*1.9),2.)*1.1;c=mix(c,r,q.z);}}
   float bw=smoothstep(.0105,.006,w.x);c*=1.-bw*.96;c*=1.-.25*smoothstep(.03,.0,w.x);}
  gl*=mix(.6,1.,mask);}
#endif

#ifdef MOTION
 if(uSp.x>.02&&uCab<.5){vec3 w=wp(uv);if(!tr(w)){vec3 q=w;q.z-=uSp.x;q.x+=bd(q.z)-bd(w.z);vec4 s=uVP*vec4(q,1.);if(s.w>.2){vec2 vel=s.xy/s.w*.5+.5-uv;float l=length(vel);vel*=min(1.,.05/max(l,1e-5));if(l>.0012){float j=h2(gl_FragCoord.xy+uT);vec3 a=vec3(0.);float n=0.;for(int i=0;i<9;i++){vec2 p=clamp(uv+vel*((float(i)+j)/9.-.5),vec2(.001),vec2(.999));if(tr(wp(p)))continue;a+=texture(t,p*sc).rgb;n+=1.;}if(n>0.)c=a/n;}}}}
#endif
 c+=(gl-c)*.055*mask+max(gl-.9,0.)*.24;
 if(uSun2.z>.01){vec2 a=vec2(res.x/res.y,1.),d=uv-uSun2.xy;vec3 s=vec3(0.);for(int i=1;i<8;i++){vec2 p=uv-d*float(i)*.11;s+=texture(b2,clamp(p,0.,1.)).rgb;}s=max(s/7.-.7,0.);c+=s*uSun2.z*.32*exp(-dot(d*a,d*a)*2.5);vec2 e=(uv-.5+(uSun2.xy-.5)*.6)*a;c+=uTint*uSun2.z*(smoothstep(.07,.055,length(e))*.016+smoothstep(.03,.02,length((uv-.5+(uSun2.xy-.5)*.25)*a))*.02);}
 c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.05);c+=(1.-smoothstep(0.,.4,l))*mix(vec3(-.0006,.0002,.0014),vec3(-.0006,.0004,.0024),uNight)+smoothstep(.5,1.,l)*vec3(.012,.006,-.010);c=mix(c,c*c*(3.-2.*c),.18);
 vec2 e=uv-.5;c*=1.-dot(e,e)*.34;c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h2(gl_FragCoord.xy+fract(uT)*91.)-.5)*(uNight*.012+.012);o=vec4(c,1.);}`,mo=o.motion?{MOTION:1}:{},fin=pass(FIN,fu,mo),finC=pass(FIN,fu,{...mo,CAB:1});
 let W=4,H=4,s=1;const api={main,fu,down,up,fin,scale:1,
  size(w,h){W=Math.max(8,w|0);H=Math.max(8,h|0);main.setSize(W,H);let a=W>>(lean?2:1),b=H>>(lean?2:1);for(let i=0;i<n;i++){D[i].setSize(Math.max(a,2),Math.max(b,2));Up[i]?.setSize(Math.max(a,2),Math.max(b,2));a>>=1;b>>=1}fu.res.value.set(W,H)},
  begin(k){s=k;const w=Math.round(W*k),h=Math.round(H*k);main.viewport.set(0,0,w,h);main.scissor.set(0,0,w,h);main.scissorTest=k<1;fu.sc.value.set(w/W,h/H);R.setRenderTarget(main)},
  end(){const w=W,h=H;if(api.lite){fu.t.value=main.texture;run(fu.uCab.value>.5?finC:fin,null);return}down.uniforms.t.value=main.texture;down.uniforms.px.value.set((lean?1.6:1)/w,(lean?1.6:1)/h);down.uniforms.sc.value.copy(fu.sc.value);down.uniforms.k.value=1;run(down,D[0]);down.uniforms.sc.value.set(1,1);down.uniforms.k.value=0;for(let i=1;i<n;i++){down.uniforms.t.value=D[i-1].texture;down.uniforms.px.value.set(1/D[i-1].width,1/D[i-1].height);run(down,D[i])}
   for(let i=n-2;i>=0;i--){const q=i===n-2?D[n-1]:Up[i+1];up.uniforms.t.value=q.texture;up.uniforms.b.value=D[i].texture;up.uniforms.px.value.set(1.2/q.width,1.2/q.height);run(up,Up[i])}
   fu.t.value=main.texture;fu.g.value=Up[0].texture;fu.b1.value=Up[lean?0:1].texture;fu.b2.value=Up[lean?1:2].texture;if(o.motion)fu.dT.value=main.depthTexture;run(fu.uCab.value>.5?finC:fin,null)},
  materials:[down,up,fin,finC],Q,S,C};return api}
