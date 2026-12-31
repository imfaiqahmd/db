// Train models, built from real geometry: cut-out windows, glass, lit interiors, bogies.
// One illustrative design per train type. Units are metres, +z is forwards, a car runs from z=0 to z=len.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {env} from './sky.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const KIND=[
 {id:'high speed',cars:7,len:25,H:3.85,hw:1.45,wall:[1.0,3.02],nose:7.2,body:0xf1f4f6,low:0xe8473d,lowY:1.36,roof:0xaab2bb,stripe:0x242b36,sy:[1.36,1.43],seat:0x2c4a80,max:300,skirt:.42},
 {id:'double deck',cars:5,len:25,H:4.63,hw:1.4,wall:[.9,3.98],nose:1.5,body:0xf0901e,low:0x343a43,lowY:.98,roof:0x6c737c,stripe:0xffffff,sy:[2.4,2.5],seat:0x365d8f,max:160,skirt:.55},
 {id:'regional',cars:3,len:22,H:3.95,hw:1.42,wall:[1.0,3.12],nose:1.5,body:0x12a0b8,low:0x2c343d,lowY:1.06,roof:0x79828b,stripe:0xffffff,sy:[1.42,1.5],seat:0x25606e,max:140,skirt:.55},
 {id:'s-bahn',cars:4,len:18.5,H:3.9,hw:1.48,wall:[1.0,3.12],nose:1.25,body:0xf0f3ee,low:0x2f9a45,lowY:1.42,roof:0x858d92,stripe:0x2f9a45,sy:[3.02,3.12],seat:0x2c6b3f,max:120,skirt:.55},
 {id:'night',cars:6,len:25,H:4.0,hw:1.42,wall:[1.0,3.14],nose:1.5,body:0x232a63,low:0x131735,lowY:1.1,roof:0x4a5169,stripe:0xb892ff,sy:[1.5,1.56],seat:0x4a3a78,max:200,skirt:.55}];

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const rbox=(w,h,d,x,y,z,r=.04,s=2)=>new RoundedBoxGeometry(w,h,d,s,Math.min(r,w/2.01,h/2.01,d/2.01)).translate(x,y,z);
const flat=g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(!['position','normal'].includes(k))o.deleteAttribute(k);o.clearGroups();return o};
// Triangles that shrink to a point have no direction; give them one, or they light as invalid pixels
const mend=g=>{const n=g.attributes.normal;let c=0;for(let i=0;i<n.count;i++){const l=Math.hypot(n.getX(i),n.getY(i),n.getZ(i));if(!(l>1e-4)){n.setXYZ(i,0,0,1);c++}}g.userData.mended=c;return g};
const merge=a=>mend(mergeGeometries(a.map(flat)));
const tube=(a,b,r)=>{const d=V().subVectors(b,a),l=d.length(),g=new THREE.CylinderGeometry(r,r,l,10);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));return g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)};
const rr=(P,x,y,w,h,r)=>{const p=new P;p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.absarc(x+w-r,y+r,r,-Math.PI/2,0);p.lineTo(x+w,y+h-r);p.absarc(x+w-r,y+h-r,r,0,Math.PI/2);p.lineTo(x+r,y+h);p.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);p.lineTo(x,y+r);p.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return p};
// a drawing in (z,y) placed on the right or left wall, thickness d, outer face at x
function onWall(shape,x,d,side,cs=8){let g=d?new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:cs}):new THREE.ShapeGeometry(shape,cs);g=g.index?g.toNonIndexed():g;const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const z=p.getX(i),y=p.getY(i),w=p.getZ(i);p.setXYZ(i,side*(x-d+w),y,z)}
 if(side>0)for(let i=0;i<p.count;i+=3){const a=V().fromBufferAttribute(p,i+1),b=V().fromBufferAttribute(p,i+2);p.setXYZ(i+1,b.x,b.y,b.z);p.setXYZ(i+2,a.x,a.y,a.z)}
 g.computeVertexNormals();return g}
const inward=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i+=3){const a=V().fromBufferAttribute(p,i+1),b=V().fromBufferAttribute(p,i+2);p.setXYZ(i+1,b.x,b.y,b.z);p.setXYZ(i+2,a.x,a.y,a.z)}g.computeVertexNormals();return g};
// closed body section, from bottom centre up the right side, over the roof and down
function section(K){const [w0,w1]=K.wall,a=[[0,K.skirt],[K.hw*.8,K.skirt],[K.hw-.07,K.skirt+.05]];for(let i=1;i<=6;i++){const u=i/6;a.push([K.hw-.07*(1-u)**2,K.skirt+.05+(w0-K.skirt-.05)*u])}
 for(let i=1;i<=10;i++)a.push([K.hw,w0+(w1-w0)*i/10]);for(let i=1;i<=22;i++){const q=i/22*Math.PI/2,n=2/2.7;a.push([K.hw*Math.cos(q)**n,w1+(K.H-w1)*Math.sin(q)**n])}a[a.length-1][0]=0;
 return a.concat(a.slice(1,-1).reverse().map(p=>[-p[0],p[1]]))}
function loft(rings,closed=true){const n=rings[0].length,P=[],I=[];for(const r of rings)for(const p of r)P.push(...p);for(let i=0;i<rings.length-1;i++)for(let j=0;j<(closed?n:n-1);j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;I.push(a,b,c,b,d,c)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}

// Paint with crisp, resolution-independent stripes, windscreen, seams and lamps
function paint(K,o={}){const m=new THREE.MeshPhysicalMaterial({color:K.body,roughness:.42,metalness:.0,clearcoat:1,clearcoatRoughness:.09,envMapIntensity:1.15});const c=x=>new THREE.Color(x);
 const u={uLow:{value:c(K.low)},uRoof:{value:c(K.roof)},uStr:{value:c(K.stripe)},uY:{value:new THREE.Vector4(K.lowY,K.sy[0],K.sy[1],K.wall[1]+(K.H-K.wall[1])*.62)},uL:{value:K.len},uCab:{value:o.cab?(K.nose>5?1:2):0},uLamp:{value:o.rear?c(0xff1a10).multiplyScalar(5):c(0xfff1d6).multiplyScalar(9)},uFace:{value:new THREE.Vector4(K.id==='double deck'?3.08:2.72,K.id==='double deck'?.92:.83,K.hw*.87,K.nose)}};
 u.uWet=env.uWet;u.uSnow=env.uSnow;u.uT=env.uT;m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;');
 s.fragmentShader=`varying vec3 vL;uniform vec3 uLow,uRoof,uStr,uLamp;uniform vec4 uY,uFace;uniform float uL,uCab,uWet,uSnow,uT;
float cv(float d){float w=max(fwidth(d),1e-4);return 1.-smoothstep(-w*.7,w*.7,d);}
float rbx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float cap(vec2 p,vec2 a,vec2 b,float r){vec2 h=b-a;return length(p-a-h*clamp(dot(p-a,h)/dot(h,h),0.,1.))-r;}
float gGlass,gLamp,gSeam;
float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float strk(){return vn(vec2(vL.z*11.,vL.y*.55))*vn(vec2(vL.z*2.3,7.));}
// height of the surface in metres: panel waviness, seam grooves, rivets, paint texture, rain beads
float hgt(){float px=max(length(fwidth(vL)),1e-5);float h=(vn(vec2(vL.z*1.1,vL.y*1.7+vL.x))-.5)*.0032;h-=gSeam*.0035;
float rv=length(vec2((fract(vL.y*7.)-.5)/7.,abs(mod(vL.z+.6,3.1)-1.55)-.05))-.008;h+=(1.-smoothstep(-.003,.004,rv))*.0016*(1.-smoothstep(.004,.012,px))*(1.-gGlass);
h+=(vn(vL.zy*vec2(95.,95.))-.5)*.00016*(1.-smoothstep(.002,.008,px));
if(uWet>.02){vec2 g=vL.zy*vec2(24.,24.)+vec2(0.,floor(vL.z*24.)*.37),c=floor(g),f=fract(g)-.5;float q=hs(c);f+=(vec2(hs(c+3.),hs(c+9.))-.5)*.5;h+=uWet*step(.45,q)*max(0.,.09*q-dot(f,f))*.02*(1.-smoothstep(.006,.022,px));}return h*(1.-gGlass*.75);}
float dirt(){return vn(vec2(vL.z*1.3,vL.y*5.+vL.x))*.6+vn(vec2(vL.z*7.,vL.y*2.2))*.4;}
void masks(){float zf=uL-vL.z,ax=abs(vL.x);gGlass=0.;gLamp=0.;
 float s=abs(mod(vL.z+.6,3.1)-1.55)-.004;gSeam=cv(s)*step(uY.x*.0+.95,vL.y)*step(uCab<.5?9.:0.,vL.y);
 if(uCab>.5&&uCab<1.5){float k=clamp((zf-1.9)/2.6,0.,1.);gGlass=cv(rbx(vec2(vL.x,zf-3.35),vec2(mix(.66,1.02,k),1.35),.4))*step(1.9,vL.y);
  gGlass=max(gGlass,cv(rbx(vec2(zf-5.75,vL.y-2.5),vec2(.55,.3),.14))*step(1.2,ax));
  gLamp=cv(cap(vec2(ax,vL.y),vec2(.3,1.2),vec2(.74,1.3),.045))*step(zf,2.2);float b=cv(cap(vec2(ax,vL.y),vec2(.26,1.2),vec2(.82,1.32),.115))*step(zf,2.6);gGlass=max(gGlass,b);gSeam*=step(uFace.w-.1,zf);}
 if(uCab>1.5){gGlass=cv(rbx(vec2(vL.x,vL.y-uFace.x),vec2(uFace.z,uFace.y),.3))*step(zf,1.35);gLamp=cv(cap(vec2(ax,vL.y),vec2(.7,1.34),vec2(1.0,1.38),.055))*step(zf,1.);gGlass=max(gGlass,cv(cap(vec2(ax,vL.y),vec2(.66,1.34),vec2(1.08,1.39),.13))*step(zf,1.1));gGlass=max(gGlass,cv(rbx(vec2(zf-2.35,vL.y-uFace.x+.05),vec2(.36,.4),.12))*step(1.2,ax));gSeam*=step(uFace.w-.05,zf);}}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
masks();diffuseColor.rgb=mix(diffuseColor.rgb,uLow,cv(vL.y-uY.x));diffuseColor.rgb=mix(diffuseColor.rgb,uStr,cv(abs(vL.y-(uY.y+uY.z)*.5)-(uY.z-uY.y)*.5));
float rf=cv(uY.w-vL.y)*(uCab>.5?smoothstep(uFace.w>5.?5.4:1.2,uFace.w>5.?6.4:1.35,uL-vL.z):1.);diffuseColor.rgb=mix(diffuseColor.rgb,uRoof,rf);diffuseColor.rgb*=1.-gSeam*.55;{float sm=abs(mod(vL.z+.6,3.1)-1.55),cv_=exp(-sm*16.)*step(.95,vL.y)*(1.-gGlass);diffuseColor.rgb*=1.-cv_*.24*(.5+dirt());float wr=smoothstep(.72,.8,vn(vec2(vL.z*42.,vL.y*42.)))*exp(-abs(vL.y-uY.x)*13.)*.5+smoothstep(.8,.86,vn(vec2(vL.z*60.,vL.y*9.)))*exp(-abs(vL.y-.62)*7.)*.55;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.34,.35),wr*(1.-gGlass));diffuseColor.rgb*=1.-strk()*.3*smoothstep(uY.w+.1,uY.w-1.8,vL.y)*(1.-gGlass);float d=dirt(),b=smoothstep(1.7,.45,vL.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.06,.045),clamp(b*(.12+d*.5)+rf*d*.35,0.,.6));float lv=cv(abs(fract(vL.y*13.)-.5)-.16)*cv(abs(vL.y-.74)-.13)*cv(abs(mod(vL.z,6.2)-3.1)-.85)*step(1.2,abs(vL.x));diffuseColor.rgb*=1.-lv*.75;}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.008,.012),gGlass);`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor+(dirt()-.4)*.22,.14,gGlass);')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float h0=hgt();vec3 vp=-vViewPosition,sx=dFdx(vp),sy=dFdy(vp),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gd=sign(dt)*(dFdx(h0)*r1+dFdy(h0)*r2);vec3 nn=abs(dt)*normal-gd;if(dot(nn,nn)>1e-16)normal=normalize(nn);float un=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz));roughnessFactor=mix(roughnessFactor,.16,uWet*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.94),uSnow*smoothstep(.62,.9,un)*.85);}`)
 .replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>\nclearcoatNormal=normal;')
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uLamp*gLamp;')};
 m.customProgramCacheKey=()=>'train-paint';return m}

function layout(K,cab){ // window and door openings along one car, [z,y,w,h]
 const L=K.len,a=1.0,b=cab?L-K.nose-(K.nose>5?1.0:1.9):L-1.0,W=[],D=[],run=(z0,z1,w,g,y,h)=>{const n=Math.max(0,Math.floor((z1-z0+g)/(w+g))),s=(z1-z0-(n*(w+g)-g))/2;for(let i=0;i<n;i++)W.push([z0+s+i*(w+g),y,w,h])};
 if(K.id==='high speed'){D.push([a,.95],[b-.95,.95]);run(a+1.6,b-1.6,1.62,.2,1.98,.82)}
 if(K.id==='double deck'){D.push([a+1.4,1.35],[b-2.75,1.35]);for(const y of[1.46,3.08])run(a+3.1,b-3.1,1.45,.22,y,.78)}
 if(K.id==='regional'){const d=[4.6,L-7.2];for(const z of d)D.push([z,1.35]);run(a,4.3,1.35,.2,1.85,1.0);run(6.25,L-7.5,1.45,.2,1.85,1.0);run(L-5.55,b+.3,1.3,.2,1.85,1.0)}
 if(K.id==='s-bahn'){const d=[2.5,7.35,12.2];for(const z of d)D.push([z,1.4]);run(.85,2.25,1.2,.2,1.85,1.0);run(4.2,7.05,1.3,.2,1.85,1.0);run(9.05,11.9,1.3,.2,1.85,1.0);run(13.9,b,1.3,.2,1.85,1.0)}
 if(K.id==='night'){if(!cab){D.push([a-.2,.85],[b-.65,.85]);run(a+1.3,b-1.3,1.05,.85,1.95,.85)}}
 return{W,D,a,b}}

const G={}; // geometry cache per type
function carGeo(K,cab){const key=K.id+cab;if(G[key])return G[key];const L=K.len,[w0,w1]=K.wall,sec=section(K),loco=K.id==='night'&&cab,{W,D,b}=layout(K,cab),z1=cab?L-K.nose:L-.04,z0=.04,dt=K.id==='double deck'?2.32+.0:3.0,out={paint:[],black:[],glass:[],liner:[],door:[],seat:[],light:[],floor:[],metal:[],under:[],dark:[],inner:[],curtain:[],...Object.fromEntries([1,-1].flatMap(s=>[1,-1].flatMap(d=>['D','G'].map(n=>[n+s+d,[]]))))};
 const lo=sec.findIndex(p=>p[1]>=w0-1e-6),hi=sec.findIndex(p=>p[1]>=w1-1e-6),N=sec.length;
 const strip=(i0,i1)=>{const r=[];for(let i=i0;i<=i1;i++)r.push(sec[i%N]);return loft([z0,z1].map(z=>r.map(p=>[p[0],p[1],z])),false)};
 out.paint.push(strip(0,lo),strip(hi,N-hi),strip(N-lo,N));
 for(const s of[1,-1]){
  const wall=new THREE.Shape([[z0,w0],[z1,w0],[z1,w1],[z0,w1]].map(p=>new THREE.Vector2(...p))),liner=wall.clone();
  for(const[z,y,w,h]of W){wall.holes.push(rr(THREE.Path,z,y,w,h,.11));liner.holes.push(rr(THREE.Path,z-.03,y-.03,w+.06,h+.06,.12))}
  for(const[z,w]of D){const p=rr(THREE.Path,z,w0+.02,w,dt-w0-.02,.09);wall.holes.push(p);liner.holes.push(p.clone())}
  out.paint.push(onWall(wall,K.hw,.07,s));if(!loco)out.liner.push(inward(onWall(liner,K.hw-.09,0,s)));
  // continuous gloss band around the windows, broken at the doors
  const rows=[...new Set(W.map(w=>w[1]))];for(const y of rows){const ws=W.filter(w=>w[1]===y).sort((p,q)=>p[0]-q[0]),groups=[];for(const w of ws){const g=groups.at(-1),l=g&&g.at(-1);l&&w[0]-(l[0]+l[2])<.35?g.push(w):groups.push([w])}
   if(K.id!=='night')for(const g of groups){const a=g[0][0]-.13,e=g.at(-1),sh=rr(THREE.Shape,a,y-.12,e[0]+e[2]+.13-a,g[0][3]+.24,.17);for(const w of g)sh.holes.push(rr(THREE.Path,w[0],w[1],w[2],w[3],.11));out.black.push(onWall(sh,K.hw+.008,.012,s))}}
  for(const[z,y,w,h]of W){out.glass.push(onWall(rr(THREE.Shape,z-.01,y-.01,w+.02,h+.02,.11),K.hw-.012,0,s));if(K.id!=='night')out.inner.push(inward(onWall(rr(THREE.Shape,z-.05,y-.05,w+.1,h+.1,.11),K.hw-.1,0,s)));if(K.id==='night'){const f=rr(THREE.Shape,z-.05,y-.05,w+.1,h+.1,.14);f.holes.push(rr(THREE.Path,z,y,w,h,.11));out.metal.push(onWall(f,K.hw+.012,.02,s))}
   if(K.id==='night'){const shut=(Math.round(z*7)%3)!==0;out.curtain.push(onWall(rr(THREE.Shape,z-.04,shut?y-.04:y+h*.72,w+.08,shut?h+.08:h*.34,.02),K.hw-.13,0,s))}}
  for(const[z,w]of D){const n=w>1.1?2:1,lw=w/n;for(let i=0;i<n;i++){const d=rr(THREE.Shape,z+i*lw+.012,w0+.03,lw-.024,dt-w0-.05,.07),gw=[z+i*lw+lw*.2,w0+.75,lw*.6,dt-w0-1.0];d.holes.push(rr(THREE.Path,...gw,.09));const dir=n>1?(i?1:-1):1;out['D'+s+dir].push(onWall(d,K.hw-.035,.04,s));out['G'+s+dir].push(onWall(rr(THREE.Shape,gw[0]-.01,gw[1]-.01,gw[2]+.02,gw[3]+.02,.09),K.hw-.05,0,s))}
   out.metal.push(rbox(.16,.05,w+.1,s*(K.hw-.0),w0-.02,z+w/2,.02));out.light.push(rbox(.02,.03,w*.5,s*(K.hw+.004),dt+.05,z+w/2,.005,1));out.metal.push(tube(V(s*(K.hw+.03),w0+.5,z-.1),V(s*(K.hw+.03),dt-.4,z-.1),.014))}
 }
 // interior: floors, ceilings, light strips and empty seats
 const decks=loco?[]:K.id==='double deck'?[[.72,2.28],[2.36,4.02]]:[[1.05,3.35]],i1=cab?z1-.6:L-.3;
 for(const[f,c]of decks){out.floor.push(rbox(K.hw*2-.2,.05,i1-.3,0,f,(i1+.3)/2,.01,1));out.liner.push(new THREE.BoxGeometry(K.hw*2-.24,.04,i1-.3).translate(0,c,(i1+.3)/2));for(const x of[-.62,.62])out.light.push(rbox(.13,.03,i1-1,x,c-.045,(i1+.3)/2,.01,1));
  const lowS=K.id==='double deck'?.8:1;for(const s of[1,-1])for(let z=1.7;z<i1-1.2;z+=1.0){if(D.some(d=>z>d[0]-.5&&z<d[0]+d[1]+.5))continue;for(const x of[.44,.95].map(v=>v*(K.hw/1.45)*s)){const e=(Math.floor(z)%2?1:-1);out.seat.push(rbox(.45,.13,.46,x,f+.45,z,.05,1),rbox(.47,.84*lowS,.13,x,f+.47+.4*lowS,z-e*.23,.06,2))}out.metal.push(rbox(.9*(K.hw/1.45),.04,.3,s*.7*(K.hw/1.45),f+.3,z,.01,1))}}
 // ends, gangway, underfloor
 const cap=new THREE.Shape(sec.slice(0,N).map(p=>new THREE.Vector2(p[0]*.985,K.skirt+(p[1]-K.skirt)*.985)));out.dark.push(new THREE.ShapeGeometry(cap).rotateY(Math.PI).translate(0,0,z0+.03));if(!cab)out.dark.push(new THREE.ShapeGeometry(cap).translate(0,0,z1-.03));
 for(let i=0;i<5;i++)out.dark.push(rbox(2.0-(i%2)*.09,K.H-1.35-(i%2)*.08,.075,0,(K.H+.75)/2,-.36+i*.09,.12,2));
 const bz=[K.len*.16,cab&&K.nose>5?L*.72:L*.84];for(let i=0,z=bz[0]+2.1;z<bz[1]-2.6;i++){const w=[1.7,2.4,1.1,2.0][i%4];out.under.push(rbox(2.3,.5,Math.min(w,bz[1]-1.9-z),0,.62,z+Math.min(w,bz[1]-1.9-z)/2,.05));z+=w+.16}
 // roof equipment
 const rz=cab?(K.nose>5?L*.42:L*.45):L*.5;if(K.id!=='double deck'||cab){out.metal.push(rbox(1.55,.24,3.6,0,K.H+.05,rz,.09,3));for(let i=0;i<4;i++)out.dark.push(rbox(.55,.03,.55,i%2?.36:-.36,K.H+.17,rz-1+Math.floor(i/2)*1.2,.02,1));out.metal.push(rbox(1.3,.2,2.1,0,K.H+.03,rz-4.4,.08,3))}
 out.metal.push(tube(V(.55,K.H-.01,.6),V(.55,K.H-.01,i1-1),.025));
 if(cab){ // sculpted front
  const n=44,rings=[],Lz=K.nose,z=L-Lz;for(let i=0;i<=n;i++){const u=i/n;let sx,q,top,yb,rake=0;
   if(Lz>5){const ph=(1-u)*Math.PI/2;q=1-Math.cos(ph)**(2/2.15);sx=Math.sin(ph)**(2/2.35);const e=THREE.MathUtils.smootherstep(q,.05,1.02),r=Math.sqrt(1-(1-Math.min(q/.1,1))**2);top=(.92+.5*r)*(1-e)+K.H*e;top=Math.min(top+.42*Math.sin(Math.PI*Math.min(q*1.02,1))*1.0,K.H+0);yb=K.skirt+.12*(1-Math.min(q/.2,1))}
   else{const ph=(1-u)*Math.PI/2;q=1-Math.cos(ph)**(2/3.4);sx=Math.sin(ph)**(2/5.2);top=K.H-.42*(1-Math.sqrt(1-(1-Math.min(q/.55,1))**2.4));yb=K.skirt+.1*(1-Math.min(q/.25,1))**2;rake=.62}
   rings.push(sec.map(p=>{const y=yb+(p[1]-K.skirt)/(K.H-K.skirt)*(top-yb);const rk=rake*(1-q)*Math.max(0,(y-1.75)/(K.H-1.75))**1.5;return[p[0]*sx,y,z+Lz*(1-q)-rk]}))}
  out.paint.push(loft(rings));
  if(Lz<5){out.dark.push(rbox(2.2,.34,.3,0,.42,L-.32,.1,3));out.metal.push(rbox(.34,.3,.42,0,.86,L-.02,.05,2));for(const s of[1,-1]){const f=y=>L+.03-.62*(Math.max(0,y-1.75)/(K.H-1.75))**1.5,y0=K.id==='double deck'?2.22:1.96;out.dark.push(tube(V(s*.62,y0,f(y0)),V(s*.12,y0+.85,f(y0+.85)),.013),tube(V(s*.3,y0+.42,f(y0+.42)+.01),V(s*-.02,y0+1.12,f(y0+1.12)+.01),.017));out.metal.push(rbox(.3,.3,.5,s*.78,.88,L-.12,.12,3))}}
  else out.dark.push(rbox(1.7,.2,1.7,0,.36,L-1.75,.09,3))}
 const r={};for(const k in out)if(out[k].length)r[k]=merge(out[k]);r.bz=bz;return G[key]=r}

// bogie frame and wheelset, shared by all types
const bog=merge([...[-1.05,1.05].flatMap(x=>[rbox(.16,.24,2.9,x,.62,0,.06),rbox(.24,.3,.36,x*1.03,.47,1.25,.06),rbox(.24,.3,.36,x*1.03,.47,-1.25,.06),rbox(.3,.36,.62,x,.78,0,.08)]),rbox(2.1,.26,.6,0,.6,0,.06)]);
const spr=merge([-1.1,1.1].flatMap(x=>[-1.0,1.0].flatMap(z=>Array.from({length:5},(_,i)=>new THREE.TorusGeometry(.085,.02,6,14).rotateX(Math.PI/2).translate(x,.62+i*.05,z)))));
const whl=merge([...[-.78,.78].flatMap(x=>[new THREE.CylinderGeometry(.45,.45,.13,48).rotateZ(Math.PI/2).translate(x,0,0),new THREE.CylinderGeometry(.485,.485,.03,48).rotateZ(Math.PI/2).translate(x-Math.sign(x)*.07,0,0),new THREE.CylinderGeometry(.15,.17,.2,20).rotateZ(Math.PI/2).translate(x+Math.sign(x)*.05,0,0),...Array.from({length:6},(_,i)=>new THREE.CylinderGeometry(.03,.03,.15,8).rotateZ(Math.PI/2).translate(x,Math.sin(i*1.047)*.27,Math.cos(i*1.047)*.27))]),new THREE.CylinderGeometry(.08,.08,1.6,16).rotateZ(Math.PI/2)]);
const panto=h=>merge([rbox(1.3,.08,1.5,0,.12,0,.03),...[-.5,.5].flatMap(x=>[-.6,.6].map(z=>new THREE.CylinderGeometry(.05,.07,.16,12).translate(x,.02,z))),tube(V(0,.16,.55),V(0,h*.52,-1.0),.055),tube(V(.09,.16,.35),V(.05,h*.5,-1.0),.02),tube(V(0,h*.52,-1.0),V(-.42,h-.06,.25),.026),tube(V(0,h*.52,-1.0),V(.42,h-.06,.25),.026),rbox(1.5,.035,.05,0,h-.02,.1,.015),rbox(1.5,.035,.05,0,h-.02,.4,.015),tube(V(.74,h-.02,.25),V(.98,h-.2,.25),.02),tube(V(-.74,h-.02,.25),V(-.98,h-.2,.25),.02)]);

function sign(txt,w,h){const c=document.createElement('canvas');c.height=128;c.width=Math.round(128*w/h);const g=c.getContext('2d');g.fillStyle='#060504';g.fillRect(0,0,c.width,128);let f=88;do g.font=`600 ${f}px "Barlow Semi Condensed",sans-serif`;while(g.measureText(txt).width>c.width-30&&(f-=3)>24);g.fillStyle='#ffae2b';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,c.width/2,69);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.9,1.9,1.9)})}

export async function warm(nap,k){for(const K of k===undefined?KIND:[KIND[k]])for(const c of[true,false])if(!G[K.id+c]){carGeo(K,c);await nap()}}
export function build(k,label,to){const K=KIND[k],T=new THREE.Group(),wheels=[],doors=[],S=(c,r,m=0,x={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...x});
 const M={paint:paint(K),inner:new THREE.MeshBasicMaterial({color:0x94683a}),black:new THREE.MeshPhysicalMaterial({color:0x05070a,roughness:.12,clearcoat:1,clearcoatRoughness:.03}),glass:new THREE.MeshPhysicalMaterial({color:0x0c1418,roughness:.03,metalness:0,transparent:true,opacity:.16,envMapIntensity:1.6,specularIntensity:1,depthWrite:false}),liner:S(0xe9dcc6,.8,0,{emissive:0xffc685,emissiveIntensity:k===4?.3:.72}),door:new THREE.MeshPhysicalMaterial({color:k===3?0x2f9a45:k===0?0xf1f4f6:k===4?0x343c80:0xdfe4e8,roughness:.4,clearcoat:1,clearcoatRoughness:.1}),seat:S(K.seat,.85,0,{emissive:new THREE.Color(K.seat).lerp(new THREE.Color(0xc08a50),.3),emissiveIntensity:.42}),light:new THREE.MeshBasicMaterial({color:new THREE.Color(5,4.1,2.9).multiplyScalar(k===4?.6:1)}),floor:S(0x4a4d55,.6,0,{emissive:0x6a5236,emissiveIntensity:.7}),metal:S(0x8b939c,.42,.75),under:S(0x3b4048,.62,.35),dark:S(0x0d0f12,.85,.1),curtain:S(0xa98a5e,.95,0,{emissive:0x9a6a35,emissiveIntensity:.5,side:THREE.DoubleSide})};
 const pf=paint(K,{cab:1}),pr=paint(K,{cab:1,rear:1}),steel=S(0x959da6,.36,.9),lw=k===1?1.5:1.7,ls=sign(`${label}   ${to}`,lw,.2),pitch=K.len+.42;
 for(let i=0;i<K.cars;i++){const front=i===0,rear=i===K.cars-1&&k!==4,cab=front||rear,g=carGeo(K,cab),c=new THREE.Group(),inner=new THREE.Group();c.add(inner);if(rear){inner.rotation.y=Math.PI;inner.position.z=K.len}
  for(const n in g)if(n!=='bz'){const dr=/^[DG]/.test(n);const m=new THREE.Mesh(g[n],dr?(n[0]==='D'?M.door:M.glass):n==='paint'&&cab?(rear?pr:pf):M[n]);m.castShadow=!['glass','light','seat','floor','liner','inner'].includes(n);m.receiveShadow=n!=='glass'&&n!=='light';if(n==='glass'||n[0]==='G')m.renderOrder=3;if(dr){const[,s,d]=n.match(/^.(-?1)(-?1)$/).map(Number);doors.push({m,s,d,plat:(rear?-s:s)<0})}inner.add(m)}
  for(const z of g.bz){const b=new THREE.Mesh(bog,M.under),s=new THREE.Mesh(spr,steel);b.position.z=s.position.z=z;b.castShadow=true;inner.add(b,s);for(const d of[-1.25,1.25]){const w=new THREE.Mesh(whl,steel);w.position.set(0,.47,z+d);w.userData.d=rear?-1:1;w.castShadow=true;inner.add(w);wheels.push(w)}}
  if(!(front&&k===4)){const W=layout(K,cab),z=W.D[0]?W.D.at(-1)[0]-1.35:3;for(const s of[1,-1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(lw,.2),ls);m.position.set(s*(K.hw+.012),k===1?2.68:k===0?2.93:2.99,k===0?z-.1:z+(k===1?-.4:.35));m.rotation.y=s*Math.PI/2;inner.add(m)}}
  if(i===1||(front&&(k===2||k===3||k===4))||(front&&k===1)){const h=5.97-K.H,p=new THREE.Mesh(panto(h),M.metal);p.position.set(0,K.H,k===0?K.len*.8:K.len*.72);p.castShadow=true;c.add(p)}
  c.position.z=-(i+1)*pitch+.42;c.userData={z:c.position.z,len:K.len};T.add(c)}
 if(K.nose<5){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.35,.2),sign(to,1.35,.2)),y=K.H-.62,rk=.62*((y-1.75)/(K.H-1.75))**1.5;m.position.set(0,y,-rk+.02);m.rotation.x=-.42;T.add(m)}
 const bm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{a:{value:0}},vertexShader:'varying vec3 vN,vV;varying float vZ;void main(){vZ=uv.y;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float a;varying vec3 vN,vV;varying float vZ;void main(){float f=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(vec3(1.,.9,.72)*pow(f,2.2)*pow(vZ,2.4)*a*3.2,1.);}'}),bg=new THREE.ConeGeometry(3.4,30,36,1,true).rotateX(-Math.PI/2).translate(0,0,15);for(const s of[1,-1]){const m=new THREE.Mesh(bg,bm);m.position.set(s*(K.nose>5?.52:.85),K.nose>5?1.25:1.36,.05);m.rotation.x=.045;m.renderOrder=4;m.frustumCulled=false;T.add(m)}
 T.userData={K,wheels,beam:a=>{bm.uniforms.a.value=a},door(o){const e=o*o*(3-2*o),w=k===0||k===4?.86:.64;for(const d of doors)if(d.plat)d.m.position.set(d.s*.085*Math.min(1,o*5),0,d.d*w*e)},doorZ:(()=>{const c=k===4?1:0,D=layout(K,c===0).D.at(-1);return D[0]+D[1]/2-(c+1)*pitch+.42})(),length:K.cars*pitch,windows:layout(K,0).W,dispose(){for(const m of[...Object.values(M),pf,pr,steel,ls]){m.map?.dispose();m.dispose()}}};return T}
