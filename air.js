// Light you can see in the air, and what the wheels throw up. Both are drawn as a few soft cards that always face the
// camera; the glow itself is worked out per pixel (light scattered along the line of sight), so it has no visible edges.
import * as THREE from 'three';
import {U,material} from './gl.js';
const GLOW={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide};
// light that is added on top; phones keep a squeezed picture, where a small linear step looks right
const ADD=`
#ifdef LDR
void lit(vec3 c){oC=vec4(min(c*1.5,vec3(.45)),0.);}
#else
void lit(vec3 c){oC=vec4(c,0.);}
#endif
`;
const card=(n,seed)=>{const g=new THREE.InstancedBufferGeometry(),s=new Float32Array(n*4);g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,1,-1,1,1,-1,1],2));g.setIndex([0,1,2,0,2,3]);for(let i=0;i<n;i++)s.set(seed(i),i*4);g.setAttribute('iS',new THREE.InstancedBufferAttribute(s,4));g.instanceCount=n;return g};
export function makeAir(scene,phone){
 const u={uHaze:{value:0},uSpr:{value:0},uTail:{value:100}},add=(g,vs,fs,order)=>{const o=new THREE.Mesh(g,material(vs,fs,{uniforms:u,...GLOW}));o.frustumCulled=false;o.matrixAutoUpdate=false;o.renderOrder=order;o.visible=false;scene.add(o);return o};
 // lamps beside the line (every 60 m) or along the platform (every 12 m)
 const M=phone?4:6,lamps=add(card(M*2+1,i=>[i-M,0,0,0]),`uniform float uHaze;in vec2 position;in vec4 iS;out vec3 vP;flat out vec3 vL;flat out float vR;
 void main(){vec3 L;float on=1.;if(uSta.z>1.5&&uSta.x<900.){float c=clamp(floor((cameraPosition.z-uSta.x)/12.+.5),-6.,6.);L=vec3(uSta.z==2.?-4.4:-6.9,uSta.z==2.?4.95:5.85,uSta.x+(c+iS.x)*12.-(uSta.z==2.?3.:0.));on=step(abs(L.z-uSta.x),uSta.y);}
  else L=vec3(-6.1,6.15,uLampZ+iS.x*60.);if(uSta.z==1.)on*=step(uSta.y+6.,abs(L.z-uSta.x));L.x+=bd(L.z);
  vec3 d=cameraPosition-L;float l=length(d);d/=l;vec3 x=normalize(cross(vec3(0.,1.,0.),d)),y=cross(d,x);float r=${phone?'3.4':'4.6'};vP=L+(x*position.x+y*position.y)*r;vL=L;vR=r;on*=smoothstep(5.,15.,l)*smoothstep(190.,120.,l);vR*=on;gl_Position=on>0.?projectionMatrix*(viewMatrix*vec4(vP,1.)):vec4(2.,2.,2.,1.);}`,
 ADD+`uniform float uHaze;in vec3 vP;flat in vec3 vL;flat in float vR;
 void main(){vec3 q=vP-vL;float R=${phone?'3.4':'4.6'},h=length(q),e=1.-h/R;if(e<=0.)discard;
  // most of the light goes down: a wide soft cone under the lamp
  float dn=-q.y/max(h,1e-3),k=mix(.16,1.,smoothstep(-.1,.75,dn))*(1./(h+.10)-1./(R+.10));float a=k*e*e*uHaze*(vR/R);lit(uLamp*vec3(1.,.84,.62)*a*.0075);}`,5);
 // the two headlights: long soft beams ahead of the train
 const beams=add(card(2,i=>[i?.78:-.78,0,0,0]),`in vec2 position;in vec4 iS;out vec2 vQ;out float vS;void main(){float t=position.y*.5+.5,z=.35+t*t*46.;vec3 p=vec3(iS.x*(1.+t*1.2),1.22-t*t*1.0,z);p.x+=bd(p.z);vec3 ax=normalize(vec3(iS.x*.03,-.02,1.)),d=cameraPosition-p,x=normalize(cross(ax,d));float w=.28+t*t*46.*.15;p+=x*position.x*w;vQ=vec2(position.x,z);
  // looking straight into the beam a flat card would show its edge
  vS=smoothstep(.12,.45,length(cross(ax,normalize(d))));gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.));}`,
 ADD+`uniform float uHaze;in vec2 vQ;in float vS;void main(){float e=max(0.,1.-vQ.x*vQ.x),z=vQ.y;float a=e*e*uHaze*vS*smoothstep(46.,8.,z)*smoothstep(.3,9.,z)/(1.+z*.16)*(.8+.4*vn(vec2(z*1.6-uT*2.,vQ.x*2.+uT*.7)));lit(uHead*a*.034);}`,5);
 // spray and whirling snow along the wheels and behind the last car
 const N=phone?54:120,rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(4711);const spray=add(card(N,()=>[rnd(),rnd(),rnd(),rnd()]),`uniform float uSpr,uTail;in vec2 position;in vec4 iS;out vec2 vE;out float vA,vZ_;out vec3 vP;
 void main(){float life=fract(iS.x+uT*(.55+.5*iS.y)),tail=step(.82,iS.w),s=iS.z<.4?-1.:1.,near=clamp(cameraPosition.z-bd(0.)*0.,-uTail,0.);
  // half of the puffs stay on the stretch of train in front of the camera
  float z0=mix(-iS.y*uTail,near+(fract(iS.y*7.3)-.5)*60.,step(.5,fract(iS.w*13.1)));z0=min(z0,-3.);z0=tail>.5?-uTail-.5:max(z0,-uTail);vec3 p=vec3(s*(uTr.x+.12+life*(.35+.5*iS.z)),.42+life*(.35+.7*iS.y),z0-life*(2.+uV*.16));if(tail>.5)p=vec3((iS.z-.5)*2.6*(1.+life),.5+life*1.7*iS.y,p.z-life*uV*.3);
  float r=mix(.25,1.25,sqrt(life))*(tail>.5?1.5:1.);vec3 d=cameraPosition-vec3(p.x+bd(p.z),p.yz);float l=length(d);d/=l;vec3 x=normalize(cross(vec3(0.,1.,0.),d)),y=cross(d,x);p.x+=bd(p.z);p+=(x*position.x*1.7+y*position.y)*r;vE=position;vP=p;vZ_=iS.w*31.;
  vA=uSpr*smoothstep(0.,.12,life)*(1.-life)*(1.-life)*smoothstep(3.,8.,l)*smoothstep(130.,70.,l)*(tail>.5?1.5:1.);gl_Position=vA>.004?projectionMatrix*(viewMatrix*vec4(p,1.)):vec4(2.,2.,2.,1.);}`,
 `in vec2 vE;in float vA,vZ_;in vec3 vP;void main(){float d=1.-dot(vE,vE);if(d<=0.)discard;float n=vn(vE*2.3+vec2(vZ_,uT*1.3+vZ_))*.65+vn(vE*5.+vec2(vZ_*3.,uT*2.))*.35;float a=vA*d*smoothstep(.25,.8,n+d*.25)*smoothstep(.12,.55,vP.y);vec3 c=uEs*1.25+uEu*.35+uSpill*.16+uLamp*.0016;a=min(a*.8,.42);oC=vec4(enc(fog(c,vP))*a,a);}`,5.5);
 let hz=0,sp=0;const all=[lamps,beams,spray];
 return{all,update(dt,X,v,len,o){const want=o.off?0:Math.min(1,.10+X.fog*1.25+X.rain*.55+X.snow*.6),ds=o.off?0:Math.min(1,Math.max(0,(v-9)/26))*Math.min(1,Math.max(X.rain*1.5,X.snow*1.1,X.cover*.5));const k=o.first?1:Math.min(1,dt*1.2);hz+=(want-hz)*k;sp+=(ds-sp)*k;u.uHaze.value=hz;u.uSpr.value=sp;u.uTail.value=len;
  lamps.visible=hz>.02&&U.uLamp.value.x>.4;beams.visible=hz>.02&&!o.cab&&U.uHead.value.x>.12;spray.visible=sp>.02}}}
