// Real sky photos chosen by the sun's height and the clouds, plus rain, snow and the light they give.
import * as THREE from 'three';
import {U,material,bitmap,texture} from './gl.js';
const C=(r,g,b)=>new THREE.Vector3(r,g,b),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},lum=v=>v.x*.2126+v.y*.7152+v.z*.0722;
const curve=(e,p)=>{let i=0;while(i<p.length-2&&e>p[i+1][0])i++;const a=p[i],b=p[i+1],k=Math.max(0,Math.min(1,(e-a[0])/(b[0]-a[0])));return a.slice(1).map((v,j)=>mix(v,b[j+1],k))};
// sun height: brightness of the sky, sunlight colour and strength (already exposed for the picture)
const LV=[[-16,.055,0,0,0],[-9,.072,0,0,0],[-5,.12,0,0,0],[-2,.21,0,0,0],[0,.3,.5,.17,.05],[2.5,.36,1.35,.56,.2],[6,.40,2.05,1.13,.56],[12,.43,2.5,1.75,1.1],[25,.45,2.75,2.3,1.75],[50,.46,2.9,2.6,2.15]];
export function pick(e,c,fog){if(e<-10)return'night';if(c>.72||fog>.45)return e<-7?'night':e<-3?'duskc':fog>.3||c>.93?'grey':'grey2';if(c>.38)return e<-3?'duskc':e<4?(c>.55?'setc':'setp'):e<9?'lowc':e<27?'midc':'highc';return e<-3?'dusk':e<4?'set':e<10?'low':e<29?'mid':'high'}
export async function makeSky(scene,phone,nap){
 const J=await fetch(new URL('./assets/sky/sky.json',import.meta.url)).then(r=>r.json()),cache=new Map();let cur=null,next=null,k=0,busy=false;
 let snapT=0;const load=async n=>{if(cache.has(n))return cache.get(n);const t=texture(await bitmap(`sky/${n}.jpg`),{t:THREE.ClampToEdgeWrapping,an:1});t.minFilter=THREE.LinearMipmapLinearFilter;t.userData.n=n;cache.set(n,t);if(cache.size>4){for(const[m,q]of cache)if(q!==cur&&q!==next&&q!==t){q.dispose();cache.delete(m);break}}return t};
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const M=material(`uniform mat4 uIV;in vec3 position;out vec3 vD;void main(){vec4 a=uIV*vec4(position.xy,1.,1.);vD=a.xyz/a.w-cameraPosition;gl_Position=vec4(position.xy,1.,1.);}`,
 `in vec3 vD;uniform float uFlash,uCl;uniform vec3 uDisc;void main(){vec3 d=normalize(vD);vec3 c=air(d,0.);
  float e=max(d.y,0.),n=vn(d.xz/(e+.12)*5.+uT*.01)*.6+vn(d.xz/(e+.12)*13.-uT*.01)*.4;c*=1.+(n-.5)*.16*uCl*smoothstep(0.,.1,e);
  float q=dot(d,uSunR);c+=uDisc*(smoothstep(.99990,.99997,q)*22.+pow(max(q,0.),900.)*2.2+pow(max(q,0.),60.)*.16);
  if(uNight>.4){vec3 g=d*330.,gi=floor(g),gf=fract(g)-.5;float st=h2(gi.xy+gi.z*17.3);c+=step(.994,st)*smoothstep(.3,0.,length(gf))*(.12+pow(h2(gi.yz),4.)*1.3)*(uNight-.4)*(1.-uCl)*smoothstep(.02,.25,d.y)*.8;}
  c+=uFlash*vec3(.5,.55,.8);put(c,1.);}`,{uniforms:{uIV:{value:new THREE.Matrix4()},uFlash:{value:0},uCl:{value:0},uDisc:{value:C(0,0,0)}},depthWrite:false,depthFunc:THREE.LessEqualDepth,side:THREE.DoubleSide});
 const dome=new THREE.Mesh(g,M);dome.frustumCulled=false;dome.matrixAutoUpdate=false;dome.renderOrder=1.5;scene.add(dome);
 // drops and flakes live in a box around the camera
 const N=phone?3200:7000,P=new Float32Array(N*4*3),S=new Float32Array(N*4*2),I=[];for(let i=0;i<N;i++){const x=Math.random()*36,y=Math.random()*20,z=Math.random()*36;for(let j=0;j<4;j++){P.set([x,y,z],(i*4+j)*3);S.set([j&1?1:-1,j>>1],(i*4+j)*2)}I.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2)}
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(P,3));rg.setAttribute('e',new THREE.BufferAttribute(S,2));rg.setIndex(I);const pu={off:{value:C(0,0,0)},vel:{value:C(0,0,0)},uSn:{value:0},uA:{value:0},uC2:{value:C(1,1,1)}};
 const PM=material(`uniform vec3 off,vel;uniform float uSn;in vec3 position;in vec2 e;out float vA;out vec2 vE;out vec3 vW;void main(){vec3 b=vec3(36.,20.,36.),p=cameraPosition+mod(position+off-cameraPosition,b)-b*.5+vec3(0.,2.,0.);vE=e;vec3 d=cameraPosition-p;float l=length(d);d/=l;
  if(uSn>.5){p+=vec3(sin(uT*.9+position.x*3.),0.,cos(uT*.8+position.z*2.))*.35;vec3 x=normalize(cross(d,vec3(0.,1.,0.))),y=cross(x,d);float r=.011+.016*fract(position.x*7.);vec3 q=vel*.012;p+=x*e.x*r+y*(e.y*2.-1.)*r-q*e.y;}
  else{vec3 t=vel*mix(.020,.034,fract(position.x*5.)),x=normalize(cross(d,normalize(vel+1e-4)))*(.0022+l*.00042);p+=x*e.x-t*e.y;}
  vA=smoothstep(.8,3.,l)*(1.-smoothstep(12.,18.,l));vW=p;gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.));}`,`in float vA;in vec2 vE;in vec3 vW;uniform float uSn,uA;uniform vec3 uC2;void main(){float can=uSta.z==2.||uSta.z==3.?step(abs(vW.z-uSta.x),uSta.y-20.)*step(-9.3,vW.x)*step(vW.x,-2.)*step(vW.y,5.):0.;float a=vA*uA*(1.-hall(vW))*(1.-can*step(1.5,uSta.z)*step(uSta.z,2.5));a*=step(uTr.x+.05,abs(vW.x))+step(uTr.y,vW.y)+step(.2,vW.z);a*=uSn>.5?smoothstep(1.,.35,length(vec2(vE.x,vE.y*2.-1.))):(1.-vE.x*vE.x)*(1.-vE.y*.85);
  vec3 c=uC2;if(uLamp.r>.002){float z0=uLampZ+floor((vW.z-uLampZ)/60.+.5)*60.;vec3 L=vec3(-6.1,6.2,z0)-vW;c+=uLamp*vec3(1.,.8,.55)*.7/(1.+dot(L,L));}if(uHead.r>.002&&vW.z>.2)c+=uHead*.25*smoothstep(.95,.995,dot(normalize(vW-vec3(0.,1.7,.2)),vec3(0.,-.045,1.)))/(1.+vW.z*vW.z*.01);a=min(a*1.25,1.);oC=vec4(enc(c)*a,a);}`,{uniforms:pu,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide});
 const parts=new THREE.Mesh(rg,PM);parts.frustumCulled=false;parts.matrixAutoUpdate=false;parts.renderOrder=6;parts.visible=false;scene.add(parts);
 const W={cloud:.14,rain:0,snow:0,fog:0,wind:2,cover:0,storm:0};let flash=0,nextF=4,first=true,snap=true;const iv=new THREE.Matrix4(),IV=M.uniforms.uIV.value,sunR=C(0,1,0),L={};
 const param=(n,cv,pv,Ls,a,tint)=>{const j=J[n],l=.5*lum(C(...j.mid))+.3*lum(C(...j.hor))+.2*lum(C(...j.zen)),s=Ls/l;cv.set(s*tint[0],s*tint[1],s*tint[2]);pv.set(a,j.az/6.2831853,0,0);return[C(...j.hor).multiply(cv),C(...j.mid).multiply(cv),C(...j.zen).multiply(cv)]};
 const api={W,parts,L,dome,sunR,preload:async(e,c,f)=>{const t=await load(pick(e,c,f));cur??=t;return t},
  update(dt,e,rel,w={},v,cam,h){if(first){Object.assign(W,{cloud:.14,rain:0,snow:0,fog:0,wind:2,cover:0,storm:0},w);for(const q in W)if(!(W[q]>=0))W[q]=0}const ease=Math.min(1,dt*.35);for(const q in W)W[q]+=((w[q]??(q==='cloud'?.14:q==='wind'?2:0))-W[q])*ease;
   if(snap&&(cur?.userData.n===pick(e,W.cloud,W.fog)||next))snap=false;const want=pick(e,W.cloud,W.fog);if(!cur){if(!busy){busy=true;load(want).then(t=>{cur=t;busy=false})}}else if(!next&&!busy&&cur.userData.n!==want){busy=true;load(want).then(t=>{if(snap||!cur){cur=t;next=null}else next=t;k=0;busy=false}).catch(()=>{busy=false})}
   if(next){k+=dt/(first?.01:2.5);if(k>=1){cur=next;next=null;k=0}}first=first&&!cur;
   const[Ls0,sr,sg,sb]=curve(e,LV),cl=W.cloud,ov=ss(.35,1,cl),night=1-ss(-7.5,1,e);U.uNight.value=night;
   const Ls=Ls0*mix(1,mix(1.12,.8,W.storm),ov)*(1-W.rain*.16)*(1-W.fog*.05),sun=(1-ss(.3,.92,cl))*(1-W.fog*.8)*(1-W.rain*.7),town=U.uTown.value;
   const dark=ss(-3,-11,e),tint=[mix(1,.8+.25*ov*town,dark),mix(1,.88+.05*ov*town,dark),mix(1,1.08-.2*ov*town,dark)];
   const A=param((cur?.userData.n)??'mid',U.uSkyC.value,U.uSkyP.value,Ls,rel,tint);U.uSky.value=cur;let B=A;if(next){B=param(next.userData.n,U.uSkyC2.value,U.uSkyP2.value,Ls,rel,tint);U.uSky2.value=next}else U.uSky2.value??=cur;U.uSkyK.value=next?ss(0,1,k):0;const kk=U.uSkyK.value,[hor,mid,zen]=A.map((c,i)=>c.lerp(B[i],kk));
   const r=e*Math.PI/180;sunR.set(-Math.sin(rel)*Math.cos(r),Math.sin(r),Math.cos(rel)*Math.cos(r));U.uSunR.value.copy(sunR);const day=e>-1.2;
   if(day){U.uSun.value.copy(sunR);if(U.uSun.value.y<.035)U.uSun.value.y=.035;U.uSun.value.normalize();U.uSunC.value.set(sr,sg,sb).multiplyScalar(sun*Math.min(1,(e+1.2)/2))}else{const j=J.night,a=rel;U.uSun.value.set(.45,.62,.5).normalize();U.uSunC.value.set(.10,.125,.18).multiplyScalar(night*(1-cl*.75)*Math.min(1,(-1.2-e)/4))}
   const Eu=hor.clone().multiplyScalar(.28).addScaledVector(mid,.42).addScaledVector(zen,.3),alb=C(.17,.17,.12).lerp(C(.7,.72,.76),W.cover),gnd=Eu.clone().addScaledVector(U.uSunC.value,Math.max(0,U.uSun.value.y)).multiply(alb);
   U.uEu.value.copy(Eu);U.uEd.value.copy(gnd);U.uEs.value.copy(hor).multiplyScalar(.3).addScaledVector(mid,.2).addScaledVector(gnd,.5);U.uEg.value.copy(hor).multiplyScalar(day?.28*(1-ov):0);
   const f=U.uFogC.value.copy(hor).lerp(mid,.35);{const l=lum(f);f.lerp(C(l*.96,l,l*1.05),.35+.4*ov)}f.addScaledVector(C(.020,.012,.006),night*town*(1+ov));f.multiplyScalar(1+W.fog*.8*(1-night));
   U.uFog.value=.00125+night*.0006+cl*.0003+W.fog*.017+W.rain*.0024+W.snow*.0045;U.uWet.value+=(Math.min(1,W.rain*2.4)-U.uWet.value)*Math.min(1,dt*.6+(dt>1?1:0));U.uRain.value=Math.min(1,W.rain*1.6);U.uSnow.value=W.cover;
   if(W.storm>.4&&(nextF-=dt)<0){flash=1;nextF=5+Math.random()*12;this.thunder?.()}flash*=Math.exp(-dt*7);M.uniforms.uFlash.value=flash;if(flash>.01)U.uEu.value.addScalar(flash*.9);M.uniforms.uCl.value=cl;M.uniforms.uDisc.value.copy(day?U.uSunC.value:C(0,0,0)).multiplyScalar(e>-1?1:0);
   IV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).invert();
   const sn=W.snow>W.rain,am=sn?W.snow:W.rain,wx=W.wind*.35,fall=sn?1.5:9;parts.visible=am>.03;pu.vel.value.set(wx,-fall,-Math.min(v,sn?30:48));const o=pu.off.value;o.x+=wx*dt;o.y-=fall*dt;o.z-=v*dt;o.x%=3600;o.y%=2000;o.z%=3600;pu.uSn.value=sn?1:0;pu.uA.value=sn?.85:.14+am*.16;pu.uC2.value.copy(hor).multiplyScalar(sn?1.25:.85);rg.setDrawRange(0,Math.round(N*Math.min(1,.2+am))*6);
   Object.assign(L,{ex:curve(e,[[-14,2.9],[-5,2.3],[2,1.85],[12,1.5],[45,1.32]])[0]*(1+ov*(.12+.72*ss(-3,8,e))+W.rain*.25*ss(-3,8,e)),e,night,day,sun,Ls,hor,mid,zen,fog:W.fog});return L}};api.reset=()=>{first=true;snap=true;next=null;U.uWet.value=0};return api}
