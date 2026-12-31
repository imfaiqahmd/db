// The world beside the line: ground, track bed, rails, plants, houses, stations. Everything repeats in the vertex shader
// around a train that stays put, so nothing is moved or rebuilt while riding.
import * as THREE from 'three';
import {U,material,pack,bitmap,texture,layers,noise,WORLD} from './gl.js';
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77041);
const attr=(a,n)=>new THREE.InstancedBufferAttribute(new Float32Array(a),n);
// ---------------------------------------------------------------- objects from the pack files
const KVS=`in vec4 position,aN,aC;in vec2 aU;in vec4 iP,iR;uniform vec4 uPS,uG;uniform vec4 uM;uniform vec3 uTint;
out vec3 vW,vN,vO;out vec4 vC;out vec2 vU;flat out int vK;flat out float vS;
void main(){vec3 p=position.xyz*uPS.w+uPS.xyz,n=normalize(aN.xyz);vK=int(aN.w+.5);vO=p;vC=vec4(pow(aC.rgb,vec3(2.2))*uTint,aC.a);vU=aU;vS=iR.w;
 if(uM.y==1.){float c=cos(uRot),s=sin(uRot);p.yz=mat2(c,s,-s,c)*p.yz;n.yz=mat2(c,s,-s,c)*n.yz;}
 if(uM.y==2.){float t=uT*.9+iR.w*6.,c=cos(t),s=sin(t);p.xy=mat2(c,s,-s,c)*p.xy;n.xy=mat2(c,s,-s,c)*n.xy;p+=vec3(0.,87.4,3.8);}
 float c=cos(iR.x),s=sin(iR.x);p*=iP.w;p.x*=iR.y;n.x*=iR.y;p.xz=vec2(c*p.x+s*p.z,-s*p.x+c*p.z);n.xz=vec2(c*n.x+s*n.z,-s*n.x+c*n.z);
 vec3 o=iP.xyz;float on=1.;
 if(uM.x>0.){o.z=iP.z-(uD-uD0);
  if(uM.z>0.){float g=land(vec3(o.x,0.,o.z));o.y+=g;on*=1.-wat(o);on*=step(.5,clear_(o,uM.x==1440.?6.:9.));on*=1.-step(abs(o.z-uSta.x),uSta.y+14.)*step(.5,uSta.z)*step(abs(o.x-2.),26.);}
  if(uM.z<0.){on=1.-(uM.z==-3.?step(.5,uSta.z)*step(uSta.z,1.5):step(.5,uSta.z))*step(abs(o.z-uSta.x),uSta.y+(uSta.z==1.?27.:12.))*step(o.x,uM.z<-1.5?99.:-1.);}
 }
 vec3 w=o+p+uG.xyz;if(uM.w>0.&&iR.z!=0.)w.x+=sign(iR.y)*(iR.z>9.?0.:.088*min(1.,uDoor*5.));
 if(on<.5)w=vec3(0.,-90.,0.);vW=w;vN=n;gl_Position=proj(w);if(on<.5)gl_Position=vec4(2.,2.,2.,1.);}`;
export const KFS=`uniform sampler2DArray uMat,uNor;uniform sampler2D uSign;uniform vec4 uM;uniform float uTail,uMask;in vec3 vW,vN,vO;in vec4 vC;in vec2 vU;flat in int vK;flat in float vS;
const float LA[32]=float[32](0.,9.,9.,0.,9.,9.,9.,9.,9.,5.,9.,0.,0.,6.,1.,7.,0.,9.,9.,8.,2.,9.,9.,0.,9.,0.,9.,9.,9.,9.,9.,9.);
const float SC[32]=float[32](.4,.8,.8,.6,.8,1.,1.,1.,1.,.7,1.,1.,.33,.42,.36,.4,.3,1.,1.,.33,.6,1.,1.,.5,.5,.4,1.,1.,1.,1.,1.,1.);
const float AM[32]=float[32](.55,.35,.25,.6,0.,0.,0.,0.,0.,1.,0.,.4,.9,1.,1.,1.,.5,0.,0.,1.,1.,0.,0.,.5,.12,.2,0.,0.,.25,0.,0.,0.);
const float RO[32]=float[32](.86,.42,.3,.5,.1,.5,.5,.3,.3,.85,.3,.6,.9,.88,.8,.72,.9,.08,.25,.9,.95,.5,.05,.7,.4,.7,.1,.1,.85,.2,.4,.3);
void main(){if(uPass>.5){oC=vec4(1.);return;}
 int K=vK;vec3 n=normalize(vN),v=normalize(cameraPosition-vW);if(dot(vN,vN)<1e-6)n=vec3(0.,1.,0.);
 vec3 a=abs(n);vec2 uv;vec3 tx,ty;if(a.y>.6){uv=vec2(vO.x,vO.z);tx=vec3(1.,0.,0.);ty=vec3(0.,0.,1.);}else if(a.x>a.z){uv=vec2(vO.z,-vO.y);tx=vec3(0.,0.,1.);ty=vec3(0.,-1.,0.);}else{uv=vec2(vO.x,-vO.y);tx=vec3(1.,0.,0.);ty=vec3(0.,-1.,0.);}
 if(K==15)uv=vec2(uv.y,uv.x);
 vec3 q=vec3(uv*SC[K]+vS*3.7,LA[K]);vec3 t=texture(uMat,q).rgb/.3,no=texture(uNor,q).rgb;float am=AM[K];if(K==15)t=vec3(dot(t,vec3(.3,.6,.1)))*vec3(1.04,1.,.97);
 Srf s;s.p=vW;s.v=v;s.al=vC.rgb*mix(vec3(1.),t,am);s.ro=clamp(RO[K]+(no.b-.6)*.35*am,.04,1.);s.me=K==2?.95:K==3?.5:0.;s.ao=vC.a;s.em=vec3(0.);s.coat=0.;s.dull=0.;
 vec2 b=(no.rg*2.-1.)*am*.9;s.n=normalize(n+tx*b.x-ty*b.y);
 float night=uNight;
 if(K==12||K==13||K==16||K==3||K==1){float g=vn(vO.xz*1.7+vO.y*.6+vS*9.),st=vn(vec2((vO.x+vO.z)*4.,vO.y*.35+vS*5.));float old=(K==12||K==13||K==16)?1.:.45;s.al*=1.-old*(.3*st*st+.22*g*(1.-vC.a));if(uM.x>0.||uM.z>4.){float rs=smoothstep(.66,.86,vn(vO.xy*6.+vO.z*5.)*.6+vn(vO.yz*19.+vO.x*7.)*.45+(1.-vC.a)*.12)*(uM.z>4.?.12:1.);if(K==3||K==1&&uM.z<4.){s.al=mix(s.al,vec3(.13,.07,.04),rs*.75);s.me*=1.-rs;s.ro=mix(s.ro,.9,rs);}}}
#ifdef TRAIN
 if(K==24){ // car paint: panel joints, rivets, brake dust, a wet clear coat
  float jz=abs(mod(vO.z+.6,3.1)-1.55),w=max(fwidth(vO.z),1e-4),sm=(1.-smoothstep(.004,.004+w*1.5,jz))*min(1.,.006/w)*step(.96,vO.y);float low=smoothstep(1.7,.45,vO.y),dt=vn(vec2(vO.z*1.3,vO.y*5.+vO.x))*.6+vn(vec2(vO.z*7.,vO.y*2.2))*.4,sk=vn(vec2(vO.z*11.,vO.y*.5))*
#ifdef PHONE
 .5;
#else
 vn(vec2(vO.z*2.3,7.));
#endif

  s.al*=1.-sm*.7;s.al*=1.-exp(-jz*15.)*.16*step(.96,vO.y);s.al*=1.-sk*.24*smoothstep(4.4,1.,vO.y);s.al=mix(s.al,vec3(.085,.068,.05),clamp(low*(.08+dt*.45),0.,.55));
  s.coat=(1.-low*.55*dt)*(1.-sm);s.ro=.42+dt*.2;
#ifndef PHONE
 vec2 wv=vec2(vn(vO.zy*vec2(1.1,1.7))-.5,vn(vO.zy*vec2(1.6,1.2)+9.)-.5)*.018;s.n=normalize(n+tx*wv.x+ty*wv.y);
#endif

  if(uWet>.05){vec2 g=vO.zy*22.+vec2(0.,floor(vO.z*22.)*.37),c=floor(g),f=fract(g)-.5;float h=h2(c);f+=(h22(c+3.)-.5)*.5;float d=length(f),r=.1+.16*h,k=smoothstep(r,r*.7,d)*step(.4,h)*uWet*smoothstep(16.,5.,distance(vW,cameraPosition));s.n=normalize(s.n+(tx*f.x+ty*f.y)*k*2.2);}}
 else if(K==25||K==28){float in_=uInt*vC.a;s.al=mix(s.al,vC.rgb,.6);{float k=smoothstep(.011,.036,distance(vW,cameraPosition)*uPx);float l=dot(s.al,vec3(.3,.6,.1));s.al*=mix(1.,.40/max(l,.40),k*.75);}vec3 c=s.al*uInC*in_*(K==28?.85:1.);c+=s.al*amb(n)*.10;put(fog(c,vW),uMask);return;}

 else
#endif
 if(K==5){s.em=mix(vec3(1.5),uInC*vec3(4.2),night)*(uM.x>0.?mix(.35,2.2,night):1.)*vC.rgb;}
 else if(K==6||K==31||K==18){float lk=K==31?clamp(max(fwidth(vU.x),fwidth(vU.y))*1024./4.*1.6-.35,0.,1.):0.;vec4 g=texture(uSign,vU,K==31?mix(-1.,.35,lk):0.);vec3 l=g.rgb*g.rgb;
  if(K==31){vec2 d=fract(vU*vec2(1024.,1024.)/4.)-.5;float f=smoothstep(.5,.0,length(d)*1.25),k=lk;l*=mix(f*2.1,1.35,k);s.al=vec3(.012);s.em=l*vec3(3.1)*mix(1.,1.25,night)*1.0;s.ro=.5;}
  else{s.al=l*.75;s.em=l*(uMask<.5?mix(1.5,.75,night):mix(.10,1.3,max(night,hall(vW)*.35)));s.ro=.18;s.ao*=1.;}}
 else if(K==7)s.em=vec3(5.,.12,.06)*step(vS,.55);else if(K==8)s.em=vec3(.1,4.,1.5)*step(.55,vS);

#ifdef TRAIN
 else if(K==26)s.em=uTail>.5?vec3(.03):vec3(9.,8.6,7.4)*mix(.8,1.5,night);else if(K==27)s.em=uTail>.5?vec3(9.,.35,.12):vec3(.05,.004,.002);

 else if(K==29)s.em=vec3(.12,.35,.6)*.8;
#else

 else if(K==21)s.em=vC.rgb*uInC*mix(1.1,2.6,night);
 else if(K==17){float h=h2(floor(vec2(vO.x+vO.z*3.1,vO.y/2.8)*vec2(.42,1.))+vS*77.),on=step(h,uLit*.9)*night;vec3 r=refract(-v,n,.7);float cu=.55+.45*vn(vec2((vO.x+vO.z)*9.,1.));s.al=vec3(.015,.02,.025);s.me=0.;s.ro=.05;s.em=mix(vec3(1.,.62,.3),vec3(1.,.8,.55),fract(h*9.))*on*1.5*cu*(.6+.5*fract(vO.y*.36));s.coat=1.;if(vU.x<3.){vec2 u=vU;float fr=max(max(smoothstep(.07,.05,u.x),smoothstep(.93,.95,u.x)),max(max(smoothstep(.055,.04,u.y),smoothstep(.945,.96,u.y)),smoothstep(.035,.02,abs(u.x-.5))));s.al=mix(s.al,vec3(.72,.70,.66),fr);s.em*=1.-fr;s.coat*=1.-fr;s.ro=mix(s.ro,.5,fr);}}

#endif
 else if(K==4)s.coat=.6;
#ifdef TRAIN
 else if(K==22){float h=h2(floor(vO.zz*vec2(.55,.0)+vO.y)),b=smoothstep(.0,.5,fract(vO.y*1.15+.1));s.al=vec3(.02);s.ro=.06;s.coat=1.;s.em=uInC*uInt*mix(vec3(.10,.10,.11),vec3(.34,.33,.31),b)*(.7+.5*h)*(.75+.25*sin(vO.z*7.));}
#endif
 if(uMask>.5)weather(s,K==14?1.:0.);put(fog(shade(s),vW),uMask);}`;
/** list items: [x,y,z,scale,yaw,mirror,chance or kind,seed]; m = [tile length, spin, mode, door] */
export function kit(src,list,m=[0,0,0,0],g=[0,0,0],x={}){const G=new THREE.InstancedBufferGeometry();G.index=src.geo.index;for(const k in src.geo.attributes)G.setAttribute(k,src.geo.attributes[k]);
 G.setAttribute('iP',attr(list.flatMap(l=>[l[0],l[1],l[2],l[3]??1]),4));G.setAttribute('iR',attr(list.flatMap(l=>[l[4]??0,l[5]??1,l[6]??1,l[7]??rnd()]),4));G.instanceCount=list.length;
 G.attributes.iP.setUsage(THREE.DynamicDrawUsage);G.attributes.iR.setUsage(THREE.DynamicDrawUsage);const M=material(KVS,x.fs??KFS,{uniforms:{uPS:{value:src.geo.userData.ps},uG:{value:new THREE.Vector4(...g,0)},uM:{value:new THREE.Vector4(...m)},uTint:{value:new THREE.Vector3(...(x.tint??[1,1,1]))},uTail:{value:x.tail??0},uMask:{value:x.mask??1},...x.uniforms},side:x.side??THREE.DoubleSide,...(x.train?{defines:{TRAIN:1}}:{}),...x.mat});
 const o=new THREE.Mesh(G,M);o.frustumCulled=false;o.matrixAutoUpdate=false;if(x.cast)o.layers.enable(1);o.renderOrder=x.order??0;o.userData.cull={P:G.attributes.iP.array.slice(),R:G.attributes.iR.array.slice(),n:list.length,L:m[0],mode:m[2],rad:reach(src.geo),near:x.near??1e9,cast:!!x.cast,lo:null,free:!!x.free};return o}
// ---------------------------------------------------------------- only what the camera can see is sent to the graphics chip
const reach=g=>{if(g.userData.reach)return g.userData.reach;const a=g.attributes.position.array,p=g.userData.ps,k=p.w/32767;let m=0;for(let i=0;i<a.length;i+=4){const x=a[i]*k+p.x,y=a[i+1]*k+p.y,z=a[i+2]*k+p.z;m=Math.max(m,x*x+y*y+z*z)}return g.userData.reach=Math.sqrt(m)};
const hash=(a,b)=>{let h=Math.imul(a+77,0x9e3779b1)^Math.imul(b+13,0x85ebca6b);h=Math.imul(h^h>>>15,0xc2b2ae35);h=Math.imul(h^h>>>13,0x27d4eb2d);return((h^h>>>16)>>>0)/4294967296};
export const C={low:false,x:0,y:0,z:0,f:0,sh:0,m:4,D:0,B:0,A:[0,0,0,0],E:[0,0,0,0],N:[0,0,0,0]};
const bz=z=>{const a=Math.min(Math.abs(z),350);return C.B*(a*a+700*(Math.abs(z)-a))};
/** is a ball around this point in view? also true near the train while the sun casts shadows */
export const seen=(x,y,z,r,cast)=>{const X=x+bz(z);if(cast&&C.sh&&Math.abs(z-C.f)<C.sh+r&&Math.abs(x-2)<C.sh+8)return true;const{A,E,N}=C,q=r+C.m+Math.abs(z-C.z)*.012;return A[0]*X+A[1]*y+A[2]*z+A[3]>-q&&E[0]*X+E[1]*y+E[2]*z+E[3]>-q&&N[0]*X+N[1]*y+N[2]*z+N[3]>-q};
const send=(o,n,k)=>{const g=o.geometry;g.instanceCount=n;o.count_=n;for(const a of k){const t=g.attributes[a];t.clearUpdateRanges();t.addUpdateRange(0,Math.max(n,1)*4);t.needsUpdate=true}};
export function fill(o){const c=o.userData.cull,town=U.uTown.value;if(!c||c.slave)return;if(c.plant)return fillPlants(o,c,town);if(!o.visible&&!c.lo?.visible)return;const{P,R,n,L,mode,rad,near,cast,lo,free}=c,p=o.geometry.attributes.iP.array,q=o.geometry.attributes.iR.array,p2=lo?.geometry.attributes.iP.array,q2=lo?.geometry.attributes.iR.array,M=L?WORLD/L:1,g=L?0:o.material.uniforms.uG.value.z;let a=0,b=0;
 for(let i=0;i<n;i++){const j=i*4,x=P[j],s=P[j+3];let z=P[j+2],w=z+g;if(L){const u=z-C.D,k=Math.floor(u/L+.5);z=w=u-k*L;if(mode>0){const t=mode===1?town*R[j+2]:mode===2?(1-town*.8)*R[j+2]:R[j+2];if(hash(((k%M)+M)%M,i*7+(R[j+3]*9973|0))>t)continue}}
  if(!free&&!seen(x,P[j+1]+2,w,rad*s,cast))continue;const far=lo&&Math.hypot(x+bz(w)-C.x,w-C.z)>near,d=far?p2:p,e=far?q2:q,m=(far?b++:a++)*4;d[m]=x;d[m+1]=P[j+1];d[m+2]=z;d[m+3]=s;e[m]=R[j];e[m+1]=R[j+1];e[m+2]=R[j+2];e[m+3]=R[j+3]}
 send(o,a,['iP','iR']);if(lo)send(lo,b,['iP','iR'])}
function fillPlants(o,c,town){const{A,B,S,n,L,kind,far,step}=c,g=o.geometry.attributes,p=g.iP.array,q=g.iC.array,t=g.iS.array,M=WORLD/L;let m=0;
 for(let h=0;h<n;h+=step){const e=Math.min(n,h+step);if(step>1){const i=(h+e)>>1,u=A[i*4+1]-C.D,z=u-Math.floor(u/L+.5)*L,x=A[i*4]>2?15:-11;if(Math.abs(z-C.z)>far+3||!seen(x,1,z,c.r,0))continue}
  for(let i=h;i<e;i++){const j=i*4,u=A[j+1]-C.D,k=Math.floor(u/L+.5),z=u-k*L,lap=((k%M)+M)%M,r=hash(lap,i),thr=S[j+2]*(kind===1?1-town*.55:kind===2?1-town*.4:1);if(r>thr)continue;const r2=hash(lap+907,i);let x=A[j];if(kind<3)x+=(r2-.5)*(kind===2?3:16);if(step===1&&!seen(x,3,z,A[j+2]*.8,kind===1))continue;
   const d=m++*4;p[d]=x;p[d+1]=z;p[d+2]=A[j+2];p[d+3]=r;q[d]=B[j];q[d+1]=B[j+1];q[d+2]=B[j+2];q[d+3]=r2;t[d]=S[j];t[d+1]=S[j+1];t[d+2]=S[j+2];t[d+3]=S[j+3]}}
 send(o,m,['iP','iC','iS'])}
// glass panes: they mirror the sky and let the inside show through
export const GFS=`uniform vec4 uM;uniform float uTail,uMask;in vec3 vW,vN,vO;in vec4 vC;in vec2 vU;flat in int vK;flat in float vS;
void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float back=step(dot(n,v),0.);if(back>.5)n=-n;float nv=max(dot(n,v),0.),f=.045+.955*pow(1.-nv,5.);
 float hh=hall(vW);vec2 wv=vec2(vn(vO.zy*vec2(.9,1.3))-.5,vn(vO.zy*vec2(1.2,.8)+5.)-.5)*.012;vec3 r=reflect(-v,normalize(n+vec3(0.,wv.y,wv.x)));
 vec3 c=mirror(r,.02)*mix(1.,.5,hh);float nh=max(dot(n,normalize(uSun+v)),0.);float gl=min(ggx(nh,.018)*.012,40.);float a=GLASS_A;vec3 col=c*f*1.25+uSunC*gl*(1.-hh);
#ifdef ROOF
 vec2 g=vU;float dirt=vn(g*vec2(.9,.35))*.5+vn(g*3.1)*.3+smoothstep(.36,.5,abs(fract(vU.y/1.5)-.5))*.35,lit=clamp(dot(uEu,vec3(.33)),0.,4.);a=mix(.26,.62,clamp(dirt,0.,1.));vec3 up=(uEu*.95+uSunC*max(uSun.y,0.)*.16);col=mix(col,up*vec3(.92,.98,1.)*(.62-.3*dirt),.7)*a+uLamp*vec3(1.,.9,.7)*.0012;col*=mix(1.,1.25,back);if(uSnow>.3&&vN.y>.4)col*=.6;
#endif
 if(uWet>.05){vec2 g=vO.zy*vec2(26.,26.),i=floor(g),q=fract(g)-.5;float h=h2(i);q+=(h22(i+4.)-.5)*.5;float d=length(q);col+=smoothstep(.2,.05,d)*step(.55,h)*uWet*uEs*.35*smoothstep(14.,4.,distance(vW,cameraPosition));}
 a=clamp(a+f*(1.-a),0.,1.);vec3 q=fog(col/max(a,.05),vW);oC=vec4(enc(q)*a,a*uMask);if(any(isnan(oC)))oC=vec4(0.);}`;
export const pane=(o={})=>({fs:GFS,side:THREE.DoubleSide,order:o.order??3,uniforms:o.uniforms,mat:{transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,defines:{GLASS_A:o.a??'.3',...(o.roof?{ROOF:1}:{})}}});
// ---------------------------------------------------------------- ground
function ground(){const X=[-900,-620,-420,-300,-220,-165,-125,-96,-74,-58,-46,-36,-28,-22,-17,-13,-10,-7.4,-5.6],xs=[...X,...X.map(x=>4.4-x).reverse()],P=[],I=[],nz=150,m=xs.length;
 for(let j=0;j<=nz;j++){const t=j/nz*2-1,z=Math.sign(t)*(Math.abs(t)*190+Math.abs(t)**4*560);for(const x of xs)P.push(x,0,z)}for(let j=0;j<nz;j++)for(let i=0;i<m-1;i++){const a=j*m+i;I.push(a,a+m,a+1,a+1,a+m,a+m+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);
 const M=material(`in vec3 position;out vec3 vW,vN;void main(){vec3 w=position;w.y=land(w);float e=3.;vN=normalize(vec3(hill(w.x-e,w.z+uD)-hill(w.x+e,w.z+uD),2.*e,hill(w.x,w.z+uD-e)-hill(w.x,w.z+uD+e)));vW=w;gl_Position=proj(w);}`,
 `uniform sampler2DArray uMat,uNor;in vec3 vW,vN;
 void main(){if(uPass>.5){oC=vec4(1.);return;}if(wat(vW)>.5)discard;float s=vW.z+uD,a=abs(vW.x-2.2);vec2 g=vec2(vW.x,s);
  vec2 dx=dFdx(vW.xz),dy=dFdy(vW.xz);dx+=vec2(0.);float mo=uV*.0035*mix(1.,.3,smoothstep(5.,16.,a));vec2 ex=dx*.42,ey=dy*.42;ey.y+=mo*.42;
  float big=vn(g*vec2(.021,.02)),mid=vn(g*.11),fine=vn(g*.9);
  vec3 gr=TG(uMat,vec3(g*.42,3.),ex,ey).rgb,dr=TG(uMat,vec3(g*.37,11.),ex,ey).rgb,so=gr;vec3 nr=TG(uNor,vec3(g*.42,3.),ex,ey).rgb;
  float w=uSeason,bare=smoothstep(7.4,4.6,a-1.6+fine*2.6)*.8;if(a>36.||bare>0.)so=TG(uMat,vec3(g*.31,4.),ex,ey).rgb;vec3 lawn=mix(gr*vec3(.42,.40,.34),dr*vec3(.44,.40,.36),mid);lawn=mix(lawn,lawn.ggg*vec3(1.05,.92,.52)*.86,w*(.42+.4*big));{
#ifdef PHONE
 float ct=dot(gr,vec3(.33))/.26*(.72+.56*vn(g*.31));
#else
 vec3 g2=TG(uMat,vec3(g.yx*.17+3.1,3.),ex*.4,ey*.4).rgb;float ct=dot(gr,vec3(.33))/.26*mix(1.,dot(g2,vec3(.33))/.26,.7);
#endif
lawn*=mix(1.,clamp(ct*ct,.25,2.6),.8);}lawn*=(.55+.62*mid)*(.62+.76*fine);
  vec2 c=floor(vec2((vW.x+sign(vW.x-2.2)*8.)/94.,s/180.));float t=h2(c+vec2(sign(vW.x)*31.,0.)),e=smoothstep(40.,52.,a+6.*sin(s*W1*60.))*(1.-uTown);vec2 f=fract(vec2((vW.x+sign(vW.x-2.2)*8.)/94.,s/180.));e*=smoothstep(0.,.03,f.x)*smoothstep(1.,.97,f.x)*smoothstep(0.,.016,f.y)*smoothstep(1.,.984,f.y);
  float rows=.5+.5*sin((t>.5?vW.x:vW.x*.96+s*.25)*3.9),rk=smoothstep(130.,40.,distance(vW,cameraPosition));vec3 fi=lawn;
  if(t<.26)fi=mix(so*vec3(.27,.2,.15),so*vec3(.15,.11,.085),rows*rk*.8);else if(t<.5)fi=mix(lawn*vec3(.6,.95,.45),so*vec3(.3,.23,.16),.18+.45*(1.-rows)*rk);else if(t<.62)fi=dr.ggg*vec3(.78,.62,.34)*(.75+.3*rows*rk);
  vec3 al=mix(lawn,fi,e);al*=.8+.4*big;al=mix(al,so*vec3(.33,.26,.2),bare);float gv=smoothstep(8.4,7.,a+fine*1.4-.4);if(gv>0.)al=mix(al,TG(uMat,vec3(g*.62,2.),ex*1.5,ey*1.5).rgb*vec3(.5,.46,.41),gv);
  if(uTown>.02){float tn=uTown*smoothstep(13.,20.,a);float rd=max(smoothstep(4.2,3.8,abs(abs(vW.x-2.2)-30.)),smoothstep(3.6,3.2,abs(mod(s,90.)-45.)));vec3 as=al;if(rd>0.)as=texture(uMat,vec3(g*.3,8.)).rgb*vec3(.25,.25,.255);al=mix(al,as,tn*rd);}
  float hl=hall(vW);if(hl>0.)al=mix(al,TG(uMat,vec3(g*.62,2.),ex*1.5,ey*1.5).rgb*vec3(.42,.39,.35),hl);
  vec3 n=normalize(vN);vec2 b=(nr.rg*2.-1.)*(1.-mo*.4)*.8;Srf q;q.p=vW;q.v=normalize(cameraPosition-vW);q.n=normalize(n+vec3(b.x,0.,-b.y));q.al=al;q.ro=.95;q.me=0.;q.ao=.8+.2*mid;q.em=vec3(0.);q.coat=0.;q.dull=.8;weather(q,.35);put(fog(shade(q),vW),1.);}`,{side:THREE.DoubleSide});
 const o=new THREE.Mesh(g,M);o.frustumCulled=false;o.matrixAutoUpdate=false;return o}
const sweep=(prof,n,z0,z1)=>{const P=[],N=[],I=[],m=prof.length;for(let j=0;j<=n;j++){const t=j/n*2-1,z=Math.sign(t)*Math.abs(t)**1.5*(t<0?-z0:z1);for(let i=0;i<m-1;i++){const a=prof[i],b=prof[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;P.push(a[0],a[1],z,b[0],b[1],z);N.push(nx,ny,0,nx,ny,0)}}const k=(m-1)*2;for(let j=0;j<n;j++)for(let i=0;i<m-1;i++){const a=j*k+i*2;I.push(a,a+k,a+1,a+1,a+k,a+k+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g};
const SW=`in vec3 position,normal;out vec3 vW,vN;void main(){vW=position;vN=normal;gl_Position=proj(vW);}`;
function track(c,n){const M=material(SW,`uniform sampler2DArray uMat,uNor;uniform sampler2D uC,uN;in vec3 vW,vN;
 void main(){if(uPass>.5){oC=vec4(1.);return;}float s=vW.z+uD;vec2 uv=vec2(vW.x/4.5+.5,s/4.8),dx=dFdx(vW.xz)/vec2(4.5,4.8),dy=dFdy(vW.xz)/vec2(4.5,4.8);float mo=uV*.0045;dy.y+=mo/4.8;
  vec3 c=TG(uC,uv,dx,dy).rgb,n=TG(uN,uv,dx,dy).rgb;vec2 g=vec2(vW.x*(vN.y<.97?1.12:1.),s);float e=smoothstep(-2.3,-2.62,vW.x+.12*sin(s*2.1))+smoothstep(6.8,7.12,vW.x+.12*sin(s*2.6));
  if(e>.001){vec2 ex=dFdx(vW.xz)*.66,ey=dFdy(vW.xz)*.66;ey.y+=mo*.66;vec3 gc=TG(uMat,vec3(g*.66,2.),ex,ey).rgb*vec3(.60,.565,.52),gn=TG(uNor,vec3(g*.66,2.),ex,ey).rgb;c=mix(c,gc,e);n=mix(n,vec3(gn.r,1.-gn.g,.85),e);
   float low=smoothstep(-.02,-.5,vW.y+vn(g*1.3)*.34),m=vn(g*.55);c=mix(c,TG(uMat,vec3(g*.42,3.),ex*.64,ey*.64).rgb*mix(vec3(.36,.36,.24),vec3(.34,.27,.16),uSeason*.7+.2*m),low*.85);}
  c*=.86+.28*vn(vec2(vW.x*.6,s*.13));float k=1.-min(mo*.5,.7);
  Srf q;q.p=vW;q.v=normalize(cameraPosition-vW);q.n=normalize(normalize(vN)+vec3((n.r*2.-1.)*k,0.,(n.g*2.-1.)*k)*1.15);q.al=c;q.ro=.88;q.me=0.;q.ao=n.b;q.em=vec3(0.);q.coat=0.;q.dull=.72;weather(q,0.);put(fog(shade(q),vW),1.);}`,{uniforms:{uC:{value:c},uN:{value:n}},side:THREE.DoubleSide});
 const o=new THREE.Mesh(sweep([[-6.6,-1.1],[-5.2,-.62],[-2.95,.05],[-2.62,.13],[7.12,.13],[7.45,.05],[9.7,-.62],[11.1,-1.1]],110,-420,420),M);o.frustumCulled=false;o.matrixAutoUpdate=false;return o}
function rails(){const pr=[[.075,.14],[.075,.152],[.014,.178],[.0095,.262],[.034,.276],[.0365,.300],[.030,.309],[-.030,.309],[-.0365,.300],[-.034,.276],[-.0095,.262],[-.014,.178],[-.075,.152],[-.075,.14]].map(p=>[-p[0],p[1]]),gs=[-.753,.753,3.747,5.253].map(x=>sweep(pr.map(p=>[p[0]+x,p[1]]),90,-420,420));
 const P=[],N=[],I=[];for(const g of gs){const o=P.length/3;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);I.push(...Array.from(g.index.array,i=>i+o))}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);
 const M=material(SW,`uniform sampler2DArray uMat;in vec3 vW,vN;void main(){if(uPass>.5){oC=vec4(1.);return;}float s=vW.z+uD,px=distance(vW,cameraPosition)*uPx,top=smoothstep(.2985-px*.8,.3055+px*.2,vW.y);vec2 dy=vec2(0.,uV*.011);vec3 r=TG(uMat,vec3(s*.9,vW.y*4.+vW.x,5.),dFdx(vec2(s*.9,vW.y*4.)),dFdy(vec2(s*.9,vW.y*4.))+dy.yx).rgb;r=dot(r,vec3(.3,.6,.1))*vec3(1.18,.86,.66);float rx=min(abs(abs(vW.x)-.753),abs(abs(vW.x-4.5)-.753)),run=mix(smoothstep(.031,.017,rx),.6,smoothstep(.006,.02,px));
 Srf q;q.p=vW;q.v=normalize(cameraPosition-vW);q.n=normalize(vN);q.al=mix(r*vec3(.36,.30,.26),vec3(.60,.61,.63),top*mix(.45,1.,run));q.me=top*.95;q.ro=mix(.8,mix(.42,.16,run),top);q.n=normalize(q.n+vec3((vn(vec2(vW.x*900.,s*.6))-.5)*.10*top*smoothstep(.014,.004,px),0.,0.));q.ao=mix(.62,1.,smoothstep(.14,.29,vW.y));q.em=vec3(0.);q.coat=0.;q.dull=0.;float sn=uSnow;weather(q,0.);if(top>.5){q.al=mix(q.al,vec3(.6),.6);q.me=max(q.me,.8);}put(fog(shade(q),vW),1.);}`,{side:THREE.DoubleSide});
 const o=new THREE.Mesh(g,M);o.frustumCulled=false;o.matrixAutoUpdate=false;o.layers.enable(1);return o}
function water(){const g=new THREE.PlaneGeometry(1800,1500,60,60).rotateX(-Math.PI/2),M=material(`in vec3 position;out vec3 vW;void main(){vW=vec3(position.x,-3.3,position.z);gl_Position=proj(vW);}`,`in vec3 vW;
 vec2 wv(vec2 p,float t){vec2 o=vec2(0.);float a=1.;for(int i=0;i<4;i++){float n=vn(p+t*vec2(.6,.35)),nx=vn(p+vec2(.12,0.)+t*vec2(.6,.35)),ny=vn(p+vec2(0.,.12)+t*vec2(.6,.35));o+=vec2(nx-n,ny-n)*a*8.;p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.55;t*=1.3;}return o;}
 void main(){if(wat(vW)<.5&&abs(vW.x-2.2)<6.)discard;vec3 v=normalize(cameraPosition-vW);float l=distance(cameraPosition,vW);vec2 w=wv(vec2(vW.x,vW.z+uD)*.55,uT)*.05*mix(1.,.25,smoothstep(20.,300.,l));vec3 n=normalize(vec3(w.x,1.,w.y));if(uRain>.05){vec2 g=rings(vW.xz+vec2(0.,uD))*.5;n=normalize(n+vec3(g.x,0.,g.y)*smoothstep(40.,8.,l));}float f=.02+.98*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);r.y=abs(r.y);
 vec3 c=mix(vec3(.018,.04,.042)*(uEu+uSunC*max(uSun.y,0.)*.6),mirror(r,.06),f);float nh=max(dot(n,normalize(uSun+v)),0.);c+=uSunC*min(ggx(nh,.05)*.03,30.);put(fog(c,vW),1.);}`);const o=new THREE.Mesh(g,M);o.frustumCulled=false;o.matrixAutoUpdate=false;return o}
function wires(){const P=[];const L=(a,b)=>P.push(...a,...b);for(let k=-6;k<=6;k++)for(const[x,s]of[[0,-1],[4.5,1]]){const z0=k*60,x0=-.12*(s<0?1:-1)*0+x,y=t=>7.24-1.15*4*t*(1-t);for(let i=0;i<10;i++){const a=i/10,b=(i+1)/10;L([x0,y(a),z0+a*60],[x0,y(b),z0+b*60]);L([x+(k%2?.2:-.2)*(1-2*a),5.74,z0+a*60],[x+(k%2?.2:-.2)*(1-2*b),5.74,z0+b*60])}for(let i=1;i<8;i++){const t=i/8;L([x0,y(t),z0+t*60],[x,5.74,z0+t*60])}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));const M=material(`in vec3 position;out float vA;out vec3 vW;void main(){vec3 w=position;w.z-=mod(uD,60.);vW=w;vA=smoothstep(330.,20.,distance(w,cameraPosition));gl_Position=proj(w);}`,`in float vA;in vec3 vW;void main(){oC=vec4(enc(fog(uEs*.14+uLamp*.0004,vW))*vA*.8,vA*.8);}`,{transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});const o=new THREE.LineSegments(g,M);o.frustumCulled=false;o.matrixAutoUpdate=false;o.renderOrder=2;return o}
// ---------------------------------------------------------------- plants: photographed from eight sides, lit in the shader
const PVS=`in vec2 position;in vec4 iP,iC,iS;uniform vec4 uM;out vec2 vA,vB;out float vM,vH,vTn,vD,vQ;out vec3 vW,vX,vZ;flat out float vG;
void main(){vec3 o=vec3(iP.x,0.,iP.y);float r=iP.w,r2=iC.w;o.z=iP.y-(uD-uD0);
 float grass=step(2.5,iS.w),shrub=step(1.5,iS.w)-grass;float a=abs(o.x-2.2);
 float on=1.;
 float wt=wat(o);if(uR.y>0.)wt=max(wt,step(abs(o.z-uR.x),uR.y+3.));on*=1.-wt;on*=1.-step(.5,uSta.z)*step(abs(o.z-uSta.x),uSta.y+(grass>.5?0.:9.))*step(a,uSta.z==1.?24.:grass>.5&&o.x>0.?0.:16.);
 float h=iP.z*(.78+.44*r2);if(uPass<.5&&grass<.5)h*=smoothstep(6.,12.,distance(o.xz,cameraPosition.xz-vec2(bd(o.z),0.)));if(iS.w<1.5)h*=clear_(o,4.);float w=h*iS.x;vec2 rg=vec2(cameraPosition.x-(o.x+bd(o.z)),cameraPosition.z-o.z);if(uPass>.5)rg=uSun.xz;float az=atan(rg.x,rg.y);vec3 f=normalize(vec3(rg.x,0.,rg.y)+1e-5),x=vec3(f.z,0.,-f.x);
 float n=iS.y,t=fract((az+r*46.)/6.2831853+2.)*n,i=floor(t);float m=smoothstep(.3,.7,t-i);if(n<1.5){i=0.;m=0.;}float j=mod(i+1.,n);
 vec2 uv=vec2(position.x+.5,1.-position.y);float cw=iC.z;vA=vec2((iC.y+i*cw+uv.x*cw)/8.,(iC.x+uv.y)/9.);vB=vec2((iC.y+j*cw+uv.x*cw)/8.,vA.y);vM=m;vH=position.y;vQ=position.x;vTn=r;vG=iS.w;
 float gy=land(o)-.08-(grass>.5?.0:h*.012);if(grass>.5&&a<7.6)gy=max(gy,mix(-.62,.02,smoothstep(7.4,5.2,a)));vec3 p=o+x*position.x*w+vec3(0.,gy+position.y*h,0.);
 float bend=position.y*position.y*h;float gust=sin(uT*1.4+o.x*.31+(o.z+uD)*.17)+.6*sin(uT*3.1+(o.z+uD)*.9);p+=x*bend*gust*(grass>.5?.055:.006);if(grass>.5||shrub>.5){float gd=max(a-3.4,0.),dr=uV*.012*exp(-gd*.3)*smoothstep(6.,-6.,o.z)*smoothstep(-uTr.z-30.,-uTr.z,o.z);p.z-=bend*dr*(1.+.4*sin(uT*15.+o.z));}
 vX=x;vZ=f;vW=p;vD=distance(p,cameraPosition);if(on<.5||(uPass>.5&&iS.w>2.5)){gl_Position=vec4(2.,2.,2.,1.);return;}gl_Position=proj(p);}`;
const PFS=`uniform sampler2D uC,uN;in vec2 vA,vB;in float vM,vH,vTn,vD,vQ;in vec3 vW,vX,vZ;flat in float vG;
void main(){vec3 nm=texture(uN,vA).rgb;vec3 c=texture(uC,vA).rgb;if(vM>.01){nm=mix(nm,texture(uN,vB).rgb,vM);c=mix(c,texture(uC,vB).rgb,vM);}
 vec2 dx=dFdx(vA)*TEX,dy=dFdy(vA)*TEX;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))),al=nm.b*(1.+lod*.28);if(uPass>.5){if(al<.45)discard;oC=vec4(1.);return;}
 if(vG>2.5)al*=smoothstep(-.03,.03,vH-.34*vn(vec2(vA.x*620.,vTn*50.))*vn(vec2(vA.x*90.,3.+vTn*9.)));float e=max(fwidth(al),.06);al=clamp((al-.42)/e+.5,0.,1.);if(al<.04)discard;
 vec3 n2=nm*2.-1.;if(vG<2.5)n2.x=mix(n2.x*.45,vQ*1.7,.72);vec3 n=normalize(vX*n2.x*.8+vec3(0.,1.,0.)*(n2.y+(vG>2.5?1.4:.35))+vZ*max(.25,1.-abs(n2.x)));
 float g=step(2.5,vG);c=mix(c,c.ggg*vec3(1.06,.93,.58),uSeason*mix(.25,.62,g));c*=mix(vec3(.82,.9,.8),vec3(1.16,1.06,.95),vTn);c*=g>.5?2.1:vG>1.5?mix(1.2,.92,uSeason):mix(1.25,1.7,uSeason);
 float ao=mix(g>.5?.5:.55,1.,smoothstep(0.,g>.5?.55:.35,vH));vec3 E=amb(n)*ao*under(vW,vec3(0.,1.,0.));if(uSta.z==2.||uSta.z==1.)E*=1.-.4*hall(vW);float sh=shadow1(vW);float nl=dot(n,uSun),th=pow(max(dot(-normalize(cameraPosition-vW),uSun),0.),3.);
 if(uSnow>.02){float k=smoothstep(.15,.75,n2.y*.8+.35*vn(vA*900.))*uSnow*(g>.5?.75:.6);c=mix(c,vec3(.8,.84,.9),k);}c*=1.-.25*uWet;
 vec3 o=c*E+c*uSunC*sh*(max(nl*.68+.32,0.)*mix(.72,1.,ao)+vec3(1.1,1.15,.4)*th*.5*(vG<1.5?1.:.8));
 if(uLamp.r>.002){float z0=uLampZ+floor((vW.z-uLampZ)/60.+.5)*60.;vec3 L=vec3(-6.1,6.2,z0)-vW;float d2=dot(L,L);o+=c*uLamp*vec3(1.,.8,.55)*1.5*(.35+.65*max(dot(n,normalize(L)),0.))/(1.+d2)*max(0.,1.-d2/1600.);}
 if(uSpill.r>.002){float d=abs(vW.x)-uTr.x;o+=c*uSpill*.5*smoothstep(.5,-3.,vW.z)*smoothstep(-uTr.z-.5,-uTr.z+3.,vW.z)/(1.+d*d*.4);}
 if(uHead.r>.002&&vW.z>.2){vec3 L=vec3(0.,1.7,.2)-vW;float d=length(L);o+=c*uHead*smoothstep(.945,.995,dot(-L/d,normalize(vec3(0.,-.04,1.))))*.55/(1.+d*d*.0035);}
 put(fog(o,vW),al);}`;
function plants(meta,cT,nT,L,list,tex){if(list[0][4]===3)list.sort((a,b)=>(a[0]>2)-(b[0]>2)||a[1]-b[1]);const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,.5,0,.5,1,-.5,1],2));g.setIndex([0,1,2,0,2,3]);const A=[],B=[],Cc=[];
 for(const[x,z,h,n,kind,ch]of list){const key=meta[n]?n:n+meta.season,[mw,mh,v]=meta[key],[r,c]=meta.cells[n],wide=n.startsWith('gr')?2:1;A.push(x,z,h*mh,rnd());B.push(r,c,wide,0);Cc.push(mw/mh,v,ch??1,kind)}
 g.setAttribute('iP',attr(A,4));g.setAttribute('iC',attr(B,4));g.setAttribute('iS',attr(Cc,4));for(const a of['iP','iC','iS'])g.attributes[a].setUsage(THREE.DynamicDrawUsage);g.instanceCount=list.length;
 const M=material(PVS,PFS,{uniforms:{uC:{value:cT},uN:{value:nT},uM:{value:new THREE.Vector4(L,0,0,0)}},defines:{TEX:`vec2(${tex[0]}.,${tex[1]}.)`},side:THREE.DoubleSide});M.alphaToCoverage=true;const o=new THREE.Mesh(g,M),kind=list[0][4];o.userData.cull={plant:1,A:new Float32Array(A),B:new Float32Array(B),S:new Float32Array(Cc),n:list.length,L,kind,step:kind===3?48:1,far:kind===3?(C.low?52:L/2):L/2,r:9+48/list.length*L*2};o.frustumCulled=false;o.matrixAutoUpdate=false;o.renderOrder=1;return o}
// ---------------------------------------------------------------- city blocks with the window grid drawn in the shader
const BFS=KFS.replace('void main(){if(uPass>.5){oC=vec4(1.);return;}',`uniform vec3 uBx;void main(){if(uPass>.5){oC=vec4(1.);return;}`);
export async function world(scene,phone,nap){C.low=phone;
 const mo=new Date().getMonth(),winter=mo>10||mo<3,sea=winter?'w':'s',q=phone?'_s':'',W={};U.uSeason.value=winter?1:mo>8?.55:0;
 const[KIT,meta,mc,mn,tc,tn,vc,vn]=await Promise.all([pack('world.bin'),fetch(new URL('./assets/veg.json',import.meta.url)).then(r=>r.json()),bitmap('mats_c.jpg'),bitmap('mats_n.jpg'),bitmap(`track_c${q}.jpg`),bitmap(`track_n${q}.jpg`),bitmap(`veg_${sea}_c${q}.jpg`),bitmap(`veg_${sea}_n${q}.jpg`)]);await nap();
 meta.season=sea;U.uNoi.value=noise();U.uMat.value=layers(mc,{srgb:1,an:phone?2:8});await nap();U.uNor.value=layers(mn,{an:phone?1:4});await nap();const TC=texture(tc,{srgb:1,an:phone?4:16}),TN=texture(tn,{an:phone?2:8}),E=THREE.ClampToEdgeWrapping,VC=texture(vc,{srgb:1,s:E,t:E,an:2}),VN=texture(vn,{s:E,t:E,an:2});W.tex=[U.uNoi.value,U.uMat.value,U.uNor.value,TC,TN,VC,VN];
 const add=o=>(scene.add(o),o),all=[],K=(n,l,m,g,x={})=>{const o=add(kit(KIT[n],l,m,g,x));if(KIT[n+'l']){const f=add(kit(KIT[n+'l'],l,m,g,x));f.userData.cull.slave=true;o.userData.cull.lo=f;o.userData.cull.near=phone?52:85}return o};W.kit=KIT;
 add(ground());add(track(TC,TN));add(rails());W.water=add(water());add(wires());await nap();
 // beside the line
 const Z=(n,L)=>Array.from({length:n},(_,i)=>i/n*L);
 K('mast',Z(10,600).map(z=>[0,0,z]),[600,0,-2,0],[0,0,0],{cast:1});K('mast',Z(10,600).map(z=>[4.5,0,z,1,0,-1]),[600,0,-3,0],[0,0,0],{cast:1});
 K('lamp',Z(10,600).map(z=>[-7.2,-.55,z]),[600,0,-1,0],[0,0,0]);
 K('signal',[[-2.75,-.05,250,1,Math.PI,1,1,.3],[7.3,-.05,520,1,0,1,1,.8]],[900,0,-2,0]);K('relay',[[-4.7,-.45,246],[-4.7,-.45,480],[9.2,-.45,120]],[600,0,-2,0]);K('kmpost',Z(3,600).map(z=>[-3.3,-.25,z+31,1,Math.PI]),[600,0,-2,0]);
 K('noise',Z(12,144).map(z=>[-11.5,.1,z,1,0,1,1]),[1440,0,1,0],[0,.4,0],{cast:0});
 K('fence',Z(30,360).map(z=>[12.8,.1,z,1,0,1,.9]),[720,0,3,0]);
 const ho=(n,k)=>Array.from({length:n},()=>{const s=rnd()<.62?-1:1,row=rnd()<.6?0:1+rnd()*2.6|0;return[2.2+s*(row?46+row*24+rnd()*12:22+rnd()*5),-.3,rnd()*720,1,(rnd()*4|0)*Math.PI/2+(rnd()-.5)*.12,rnd()<.5?1:-1,.8*k+rnd()*.4]});
 K('houseA',ho(phone?12:18,1),[720,0,1,0],[0,0,0],{});K('houseB',ho(phone?14:20,1),[720,0,1,0],[0,0,0],{tint:[1,.98,.94]});K('houseC',ho(phone?12:18,1.05),[720,0,1,0],[0,0,0],{});await nap();
 K('houseC',ho(phone?12:18,1.05),[900,0,1,0],[0,0,0],{tint:[.86,.95,1.08]});K('barn',[[-86,-.3,300,1,.4,1,.8],[96,-.3,820,1,1.2,1,.8],[-150,-.3,1100,1,2.,1,.8]],[1440,0,2,0]);K('church',[[-128,-.3,500,1,.5,1,.95],[150,-.3,1300,1,2.4,1,.9]],[1800,0,3,0]);
 const mi=[[-420,-2,300],[-500,-2,620],[-390,-2,900],[430,-2,1500],[520,-2,1800]].map((p,i)=>[...p,1,2.4,1,.8,i*.17+.05]);K('mill',mi,[2400,0,3,0]);K('rotor',mi,[2400,2,3,0]);
 // city blocks from the big house, stacked
 K('houseC',Array.from({length:phone?16:26},()=>{const s=rnd()<.55?-1:1;return[2.2+s*(70+rnd()*150),-.3,rnd()*720,1.5+rnd()*.7,(rnd()*4|0)*Math.PI/2,1,rnd()*.9+.2]}),[720,0,1,0],[0,0,0],{tint:[.95,.9,.86]});await nap();
 // plants
 const dec=['oak','oak2','ash','asp2'],ev=['fir0','fir1'],tr=[];const nT=phone?210:420;for(let i=0;i<nT;i++){const s=rnd()<.55?-1:1,r=rnd(),x=2.2+s*(r<.42?16.5+rnd()*13:30+rnd()**1.4*170),cl=Math.floor(i/14)%2;tr.push([x+(r<.42?Math.sign(x-2.2)*2.5:0),(rnd()*.55+cl*.45)*600%600,r<.42?.42+rnd()*.3:.62+rnd()*.5,rnd()<(winter?.36:.24)?ev[rnd()*2|0]:dec[rnd()*4|0],1,r<.42?.62:.85])}
 for(let i=0;i<(phone?130:260);i++){const s=i%2?-1:1;tr.push([2.2+s*(205+rnd()*160),i/(phone?130:260)*600,1.05+rnd()*.5,rnd()<.6?ev[rnd()*2|0]:dec[rnd()*2|0],1,.95])}
 W.trees=add(plants(meta,VC,VN,600,tr,[vc.width,vc.height]));W.trees.layers.enable(1);
 const sh=[],sn=['sl0','sl1','sl2','sb0','sb1','ot0','ot1','s20','sl0','sl1'];for(let i=0;i<(phone?260:560);i++){const s=rnd()<.55?-1:1,r=rnd();sh.push([2.2+s*(11.2+rnd()**1.8*26),rnd()*360,.75+rnd()*.75,sn[rnd()*10|0],2,.8])}W.shrubs=add(plants(meta,VC,VN,360,sh,[vc.width,vc.height]));
 const gr=[],nG=phone?13000:26000;for(let i=0;i<nG;i++){const s=rnd()<.52?-1:1,u=rnd()**1.4,x=2.2+s*(7.6+u*(phone?15:24)),r=rnd();gr.push([x,rnd()*180,(.5+rnd()*.55)*(r>.72?.72:1),r<.5?'gr0':r<.72?'gr1':r<(winter?.97:.85)?'gr2':'gr3',3,.92])}W.grass=add(plants(meta,VC,VN,180,gr,[vc.width,vc.height]));await nap();
 // bridge under the line where the map has a river
 W.bridge=[K('bridge',Array.from({length:40},(_,i)=>[0,0,(i-19.5)*12,1,0,1,1]),[0,0,0,0],[0,0,0],{cast:1}),K('pier',Array.from({length:8},(_,i)=>[0,0,(i-3.5)*48]),[0,0,0,0])];
 // stations: three kinds share the platform
 const S={},grp=(k,l)=>{(S[k]??=[]).push(...l);for(const o of l)o.visible=false;return l},st=[0,0,9,0],N=phone?7:9,seg=n=>Array.from({length:n*2+1},(_,i)=>(i-n)*12),one=(n,l,x={})=>kit(KIT[n],l,st,[0,.2,0],x),glass=(n,l,o)=>kit(KIT[n],l,st,[0,.2,0],pane(o));
 const H=6,hz=seg(H),pz=seg(N);
 grp('hall',[one('plat',hz.concat([-84,-96,84,96]).map(z=>[0,0,z]),{cast:1}),one('plat',hz.map(z=>[4.5,0,z,1,0,-1])),one('hall',hz.map(z=>[0,0,z]),{cast:!phone}),glass('hallglass',hz.map(z=>[0,0,z]),{roof:1,order:2}),one('hallend',[[0,0,-78],[0,0,78]]),glass('hallendglass',[[0,0,-78],[0,0,78]],{roof:1,order:2}),one('kiosk',[[-6.6,.9,60],[-6.8,.9,-8],[11.2,.9,6]]),glass('kioskglass',[[-6.6,.9,60],[-6.8,.9,-8],[11.2,.9,6]],{a:'.12'}),
  one('sign',[[-4.6,4.9,8,1,0],[-4.6,4.9,44,1,0],[-4.6,4.9,-44,1,0],[9,4.9,20,1,0],[9,4.9,-20,1,0]]),one('board',[[-5.2,4.7,20,1,0],[9.6,4.7,-6,1,0]]),one('clock',[[-2.5,5.5,14.2,1,0],[-2.5,5.5,-36,1,0]]),one('bench',[[-5.6,.9,14,1,Math.PI/2],[-5.6,.9,17,1,Math.PI/2],[-5.6,.9,-14,1,Math.PI/2],[-7.3,.9,2,1,Math.PI/2],[10.2,.9,16,1,-Math.PI/2],[10.2,.9,-14,1,-Math.PI/2]]),one('bin',[[-5.2,.9,-20,1,Math.PI/2],[-5.4,.9,39,1,Math.PI/2],[9.6,.9,11,1,-Math.PI/2]]),one('ticket',[[-7.4,.9,-3.2,1,Math.PI/2],[-7.4,.9,-2,1,Math.PI/2]])]);await nap();
 grp('canopy',[one('plat',pz.map(z=>[0,0,z]),{cast:1}),one('canopy',seg(N-2).map(z=>[0,0,z-3]),{cast:1}),one('sign',[[-3.6,4.35,8],[-3.6,4.35,46],[-3.6,4.35,-46]].map(p=>[...p,.8])),one('board',[[-4.3,4.2,21,.78]]),one('clock',[[-2.45,4.1,14.5,.8],[-2.45,4.1,-34,.8]]),one('bench',[[-6.4,.9,14.5,1,Math.PI/2],[-6.4,.9,17.2,1,Math.PI/2],[-6.4,.9,-16,1,Math.PI/2],[-6.4,.9,39,1,Math.PI/2]]),one('bin',[[-6.3,.9,11.5,1,Math.PI/2],[-6.3,.9,-20,1,Math.PI/2]]),one('ticket',[[-6.4,.9,-3.6,1,Math.PI/2],[-6.4,.9,-2.4,1,Math.PI/2]]),one('case',[[-6.3,.9,42,1,Math.PI/2],[-6.3,.9,2,1,Math.PI/2]]),one('gare',[[-19.5,-.6,6]],{cast:1})]);
 grp('shelter',[one('plat',pz.map(z=>[0,0,z]),{cast:1}),one('shelter',[[-6.9,.9,14,1,Math.PI/2],[-6.9,.9,-30,1,Math.PI/2]],{cast:1}),glass('shelterglass',[[-6.9,.9,14,1,Math.PI/2],[-6.9,.9,-30,1,Math.PI/2]],{a:'.12'}),one('post',[[-7.4,.9,22,1,Math.PI/2],[-7.4,.9,-14,1,Math.PI/2],[-7.4,.9,-52,1,Math.PI/2]]),one('case',[[-7.2,.9,9.5,1,Math.PI/2]]),one('ticket',[[-7.3,.9,18.6,1,Math.PI/2]]),one('bin',[[-7.3,.9,6.6,1,Math.PI/2]]),one('lamp',pz.filter((_,i)=>i%2).map(z=>[-8,.8,z,.82,0]))]);
 for(const k in S)for(const o of S[k])scene.add(o);W.stations=S;await nap();scene.traverse(o=>{if(o.userData.cull&&!o.userData.cull.slave)all.push(o)});W.all=all;return W}
