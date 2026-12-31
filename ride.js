// The ride: camera, frame loop, quality control. World in world.js, trains in trains.js, light in gl.js and sky.js.
import * as THREE from 'three';
import {U,WORLD,SM,pack} from './gl.js';
import {world,kit,fill,C} from './world.js';
import {makeSky} from './sky.js';
import {makePost} from './post.js';
import {makeAir} from './air.js';
import {build,dispose,fetchTrain,KIND} from './trains.js';
import {makeSigns,makeDash} from './signs.js';
import * as sound from './sound.js';
export {sound};
const phone=matchMedia('(pointer:coarse)').matches;
let R,scene,cam,post,sky,haze,W,signs,dash,cab,train,el,raf=0,last=0,dist=0,v=0,st={},pv=0,acc=0,door=0,doorT=0,plat=false,first=true,ready=null,hurry=false,onP=null,step_=0,kind='',sz=1e4,name='',sm,smC,noSM,frames=0,kNow=2,opening=0;
const orb={a:.62,e:.12,r:27,ta:.62,te:.12,tr:27,mode:'orbit',focus:-9,tf:-9,k:1.5,user:-1e9,view:'corner'};
// ---- give the page a breath between steps, and wait while someone is moving the map
const STEPS=17,nap=async()=>{step_++;onP?.(Math.min(99,Math.round(step_/STEPS*100)));do await new Promise(r=>setTimeout(r,hurry?0:14));while(!hurry&&globalThis.abfahrtBusy>performance.now())};
// ---- resolution follows the frame rate, without rebuilding anything
const Qs=[1,.88,.77,.66,.56],ql={i:0,t:0,n:0,bad:0,cap:0,calm:0,was:0,flat:0,rest:0,wait:2e4,fixed:false};
function pace(raw){if(ql.fixed||raw>.25||performance.now()<ql.rest)return;ql.t+=raw;ql.n++;if(raw>.026)ql.bad++;if(ql.n<45)return;const avg=ql.t/ql.n;
 if(avg>.0205||ql.bad>9){ql.calm=0;if(ql.was&&avg>ql.was*.94)ql.flat++;else ql.flat=0;
  // fewer pixels did not help: the device itself holds 30 (warm, or low-power mode). Settle in the middle, let it cool, try again,
  // each time after a longer while: every change of sharpness can be seen
  if(ql.flat>1){ql.i=2;ql.was=ql.flat=ql.cap=0;ql.rest=performance.now()+ql.wait;ql.wait*=4}else if(ql.i<Qs.length-1){ql.was=avg;ql.i++;ql.cap=Math.max(ql.cap,ql.i-1)}}
 else{ql.was=0;if(avg<.0175&&++ql.calm>14&&ql.i>ql.cap){ql.i--;ql.calm=0}}ql.t=ql.n=ql.bad=0}
export function quality(i){ql.i=i;ql.fixed=true}
let dprMax=phone?1.75:1.6;
function size(){const w=el.clientWidth,h=el.clientHeight;if(!w||!h||!post)return;const d=Math.min(devicePixelRatio||1,dprMax);R.setSize(Math.round(w*d),Math.round(h*d),false);cam.aspect=w/h;cam.updateProjectionMatrix();post.size(Math.round(w*d),Math.round(h*d))}
export const bend=z=>{const a=Math.min(Math.abs(z),350);return U.uB.value*(a*a+700*(Math.abs(z)-a))};
// ---- what kind of station is it
const BIG=/^(Berlin|Hamburg|München|Köln|Frankfurt|Leipzig|Dresden|Hannover|Stuttgart|Dortmund|Nürnberg|Bremen|Karlsruhe|Mannheim|Düsseldorf|Essen|Mainz|Wiesbaden|Lübeck|Halle|Kiel|Duisburg|Freiburg|Mönchengladbach|Hagen|Aachen|Bonn|Heidelberg|Erfurt|Kassel|Augsburg|Ulm|Braunschweig|Magdeburg|Bielefeld|Münster|Osnabrück|Würzburg|Rostock|Koblenz|Saarbrücken|Regensburg|Potsdam|Chemnitz)/;
const stationKind=n=>/Hbf|Hauptbahnhof/.test(n)&&BIG.test(n)?'hall':/Hbf|Bf\b|Bahnhof|Flughafen|\(/.test(n)||kNow===0||kNow===4||BIG.test(n)&&kNow!==3?'canopy':kNow===1?'canopy':'shelter';
const HL={hall:[1,78],canopy:[2,86],shelter:[3,108]};
function showStation(){for(const k in W.stations)for(const o of W.stations[k])o.visible=k===kind}
const M4=new THREE.Matrix4(),v3=new THREE.Vector3(),v4=new THREE.Vector3(),UPV=new THREE.Vector3(0,1,0);
function shadows(){const d=U.uSun.value,on=U.uSunC.value.x>.02;if(!on){return}const f=orb.mode==='cab'?26:orb.focus+(phone?2:4),h=phone?30:44,c=v3.set(bend(f),1.5,f);smC.left=-h;smC.right=h;smC.top=h;smC.bottom=-h;smC.near=1;smC.far=230;smC.position.copy(c).addScaledVector(d,110);smC.up.copy(Math.abs(d.y)>.98?v4.set(0,0,1):UPV);smC.lookAt(c);smC.updateMatrixWorld();smC.updateProjectionMatrix();
 // whole-texel steps keep the edges from crawling
 M4.multiplyMatrices(smC.projectionMatrix,smC.matrixWorldInverse);const px=2/sm.width,x=M4.elements[12],y=M4.elements[13];M4.elements[12]=Math.round(x/px)*px;M4.elements[13]=Math.round(y/px)*px;U.uSV.value.copy(M4);castPass()}
function castPass(){U.uSM.value=noSM;U.uPass.value=1;R.setRenderTarget(sm);R.clear();R.render(scene,smC);U.uPass.value=0;U.uSM.value=sm.depthTexture}
// ---- pick what is in view; done again after a few metres or when the camera turns
const cd=new THREE.Vector3(),cl={x:0,y:0,z:0,d:new THREE.Vector3(),D:-1,town:-1,key:'',f:0};
function pickSeen(force){const p=cam.position,D=dist,stp=phone?3:4,key=kind+'|'+W.bridge[0].visible+'|'+(U.uSunC.value.x>.02);cam.getWorldDirection(cd);
 if(!force&&D>=cl.D&&D-cl.D<stp&&key===cl.key&&Math.abs(U.uTown.value-cl.town)<.03&&Math.abs(p.x-cl.x)+Math.abs(p.y-cl.y)+Math.abs(p.z-cl.z)<.4&&cd.dot(cl.d)>.99996&&Math.abs(cam.fov-cl.f)<.4)return;
 cl.x=p.x;cl.y=p.y;cl.z=p.z;cl.d.copy(cd);cl.D=D;cl.town=U.uTown.value;cl.key=key;cl.f=cam.fov;U.uD0.value=D;M4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const e=M4.elements,pl=(o,s,i)=>{const a=e[3]+s*e[i],b=e[7]+s*e[i+4],c=e[11]+s*e[i+8],l=Math.hypot(a,b,c);o[0]=a/l;o[1]=b/l;o[2]=c/l;o[3]=(e[15]+s*e[i+12])/l};pl(C.A,1,0);pl(C.E,-1,0);pl(C.N,1,2);
 C.x=p.x;C.y=p.y;C.z=p.z;C.D=D;C.B=U.uB.value;C.m=stp+1.5+U.uV.value*.05;C.f=orb.mode==='cab'?26:orb.focus+(phone?2:4);C.sh=U.uSunC.value.x>.02?(phone?30:44):0;for(const o of W.all)fill(o);train.userData.refill()}
function frame(dt,h){post.begin(Qs[ql.i]);R.clear();R.render(scene,cam);post.end()}
function step(n){raf=requestAnimationFrame(step);const raw=(n-last)/1000,dt=Math.min(raw,.06);last=n;if(++frames>50)pace(raw);draw(n,dt)}
function draw(n,dt){
 U.uT.value=(n*.001)%3600;v=st.v??0;const rate=st.rate??1,mv=v*dt*rate;dist=(dist+mv)%WORLD;U.uD.value=dist;U.uV.value=Math.min(v*rate,90);
 // station
 const near=st.stop||st.rem<1100?st.next:st.gone<620?st.prev:null;if(near&&near!==name){name=near;kind=stationKind(name);showStation();signs.station(name,st.board)}else if(near&&st.board)signs.station(name,st.board);
 if(!near&&kind){kind='';name='';showStation()}sz=!near?1e4:st.stop?-30:st.rem<1100&&near===st.next?st.rem-30:-30-st.gone;const hl=HL[kind];U.uSta.value.set(sz,hl?.[1]??0,near?hl[0]:0,0);if(near)for(const o of W.stations[kind])o.material.uniforms.uG.value.z=sz;
 sound.drive(Math.min(v*rate,70),(v-pv)/Math.max(dt,.001),mv,orb.mode==='cab');acc+=(Math.max(-1,Math.min(1,(v-pv)/Math.max(dt,.001)))-acc)*Math.min(1,dt*1.6);pv=v;
 const q1=Math.min(1,dt*.8),q2=first?1:Math.min(1,dt*.25);U.uB.value+=((st.B??0)-U.uB.value)*(first?1:q1);U.uTown.value+=((st.town??.1)-U.uTown.value)*q2;U.uWood.value=1-U.uTown.value*.62;
 const rv=st.river;U.uR.value.set(rv?rv[0]:1e5,rv?rv[1]:0);for(const b of W.bridge){b.visible=!!rv;if(rv)b.material.uniforms.uG.value.z=rv[0]}const sd=st.side;U.uS.value.x=sd||U.uS.value.y<190?(sd||U.uS.value.x):0;U.uS.value.y+=((sd?(sd>0?30:22):230)-U.uS.value.y)*(first?1:Math.min(1,dt*.35));W.water.visible=!!rv||U.uS.value.x!==0;
 // camera
 if(!!st.doors!==!!doorT){doorT=st.doors?1:0;sound.doors(!!doorT)}door+=Math.max(-dt/1.1,Math.min(dt/1.1,doorT-door));U.uDoor.value=door;
 const pl=!!st.stop||st.rem<25;if(pl!==plat){plat=pl;if(orb.mode==='orbit'&&n-orb.user>5000)plat?platform():(orb.user=-1e9,view(orb.view,1))}
 const ek=Math.min(1,dt*orb.k);orb.a+=(orb.ta-orb.a)*ek;orb.e+=(orb.te-orb.e)*ek;orb.r+=(orb.tr-orb.r)*ek;orb.focus+=(orb.tf-orb.focus)*ek;const f=cam.fov,inCab=orb.mode==='cab',k=Math.min(v/35,1),t=n*.001;
 if(inCab){cam.fov=cam.aspect<1?64:56;const sx=Math.sin(t*2.1)*.004*k+Math.sin(t*5.3)*.0016*k,sy=Math.sin(t*3.3)*.003*k+Math.sin(t*9.7)*.0012*k;cam.position.set(EYE[0]+sx,EYE[1]+sy,EYE[2]);cam.lookAt(EYE[0]+Math.sin(orb.a)*30,EYE[1]-1.6+orb.e*20,EYE[2]+Math.cos(orb.a)*30)}
 else{const tall=cam.aspect<1,fw=plat&&orb.user<0?1:0;fz+=(fw-fz)*Math.min(1,dt*1.5);cam.fov=tall?mix(37,50,fz):mix(32,40,fz);const r=orb.r*(tall?1.27:1),z=orb.focus,x=Math.sin(orb.a)*Math.cos(orb.e)*r;cam.position.set(x+bend(z),Math.max(plat&&x<-1.8?2.2:1.0,2.1+Math.sin(orb.e)*r),z+Math.cos(orb.a)*Math.cos(orb.e)*r);cam.lookAt(bend(z)-(tall?1.7*fz:0),mix(2.35,2.85,fz),z)}
 if(f!==cam.fov)cam.updateProjectionMatrix();cam.updateMatrixWorld();U.uEye.value.set(cam.position.x-bend(cam.position.z),cam.position.z,orb.focus,inCab||cam.position.y>13||Math.abs(cam.position.x)<8?0:Math.tan(cam.fov*Math.PI/360)*Math.max(cam.aspect,.6)*1.15*Math.hypot(cam.position.x,cam.position.z-orb.focus));
 if(cab.visible!==inCab){cab.visible=inCab;for(const o of train.userData.front)o.visible=!inCab}
 // light
 const e=st.sun?.[0]??-20,L=sky.update(first?9:dt,e,st.sun?.[1]??0,st.w,v,cam,el.height),X=sky.W,ni=L.night,lamp=Math.max(ni,X.fog*.55,L.Ls<.25?.6:0);U.uLit.value=st.lit??.4;
 U.uLamp.value.set(44,41,36).multiplyScalar(lamp*(kind==='hall'?1:1)+(kind==='hall'&&near?.35:0));U.uLampZ.value=30-(dist%60);U.uSpill.value.set(1.0,.68,.36).multiplyScalar(ni*(kNow===4?.35:1));const hd=.16+ni*.84;U.uHead.value.set(3.6,3.4,3).multiplyScalar(ni*.9+X.fog*.5);
 U.uInt.value=.42+ni*(kNow===4?.8:2.3);U.uInC.value.set(1,mix(.93,.80,ni),mix(.82,.56,ni));sound.weather(X.rain);
 U.uRot.value=(U.uRot.value+mv/.46)%6.2831853;if(near)signs.clock(...(st.clock??[new Date().getHours(),new Date().getMinutes()]));
 if(inCab){const c=st.clock??[new Date().getHours(),new Date().getMinutes()];dash.draw(v*3.6,KIND[kNow].max,st.next,st.rem??0,String(c[0]).padStart(2,'0')+':'+String(c[1]).padStart(2,'0'),signs.label,true)}
 // lens
 {const u=post.fu,T=Math.tan(cam.fov*Math.PI/360);u.uEx.value=L.ex;u.uTan.value.set(T*cam.aspect,T);u.uCab.value=inCab?1:0;u.uCam.value.setFromMatrix4(cam.matrixWorld);/* the camera looks along -z, the glass lies ahead at +z */u.uRa.value=X.rain>.02?Math.min(1,.25+X.rain):0;u.uSn.value=X.snow>.04?Math.min(1,.3+X.snow):0;const am=Math.max(X.rain,X.snow);u.uWip.value.set(am>.6?2.8:am>.3?4.2:7,0,0,0);
  const p=v3.copy(cam.position).addScaledVector(sky.sunR,500).project(cam),on=p.z<1&&Math.abs(p.x)<1.2&&Math.abs(p.y)<1.2&&e>-1.5?L.sun*(kind==='hall'&&near&&Math.abs(cam.position.z-sz)<78?0:1):0;flr+=(on-flr)*Math.min(1,dt*3);u.uSun2.value.set(p.x*.5+.5,p.y*.5+.5,flr);u.uTint.value.copy(U.uSunC.value).multiplyScalar(.4);
  if(!phone){u.uVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);u.uInv.value.copy(u.uVP.value).invert();u.uSp.value.set(Math.min(v*rate,80)*.0105,train.userData.length,U.uB.value,0)}}
 U.uTr.value.set(train.userData.K.hw,train.userData.K.H+Y0,inCab?train.userData.length:train.userData.length,1);first=first&&!U.uSky.value;
 U.uPx.value=2*Math.tan(cam.fov*Math.PI/360)/(el.height*Qs[ql.i]);haze.update(dt,X,v,train.userData.length,{cab:inCab,first,off:ql.i>3||off_.air});
 pickSeen(first||frames<4);for(let i=0;i<rep;i++){if(!off_.sh)shadows();frame(dt)}}
const off_={};
/** measures this device: each part is switched off in turn, every picture is drawn three times so the limit shows */
export async function bench(show){const L=[],hide=o=>o.filter(q=>q.visible).map(q=>(q.visible=false,q)),env=()=>W.all.filter(o=>o!==W.trees&&o!==W.shrubs&&o!==W.grass).flatMap(o=>[o,o.userData.cull.lo].filter(Boolean)),base=()=>scene.children.filter(o=>o.isMesh&&!o.userData.cull&&o!==sky.dome);
 const T=[['all, 100%',0,()=>[]],['all, 77%',2,()=>[]],['all, 56%',4,()=>[]],['no shadows',0,()=>(off_.sh=1,[])],['no glow',0,()=>(post.lite=1,[])],['no plants',0,()=>hide([W.trees,W.shrubs,W.grass])],['no train',0,()=>hide([train])],['no objects',0,()=>hide(env())],['no ground',0,()=>hide(base())],['only sky',0,()=>(off_.sh=1,hide([W.trees,W.shrubs,W.grass,train,...env(),...base()]))]];
 ql.fixed=true;rep=3;stats();draw(performance.now(),.016);const one=stats();stats();for(const[n,q,f]of T){ql.i=q;const h=f();show([...L,n+' …'].join('\n'));for(let i=0;i<14;i++)await new Promise(requestAnimationFrame);const t=performance.now();for(let i=0;i<40;i++)await new Promise(requestAnimationFrame);L.push(n.padEnd(12)+((performance.now()-t)/120).toFixed(1)+' ms');for(const o of h)o.visible=true;off_.sh=0;post.lite=0}rep=1;ql.i=0;ql.fixed=false;ql.t=ql.n=ql.bad=0;cl.D=1e9;stats();show([...L,Math.round(one.tris/3000)+'k triangles, '+Math.round(one.calls/3)+' draws',el.width+' x '+el.height].join('\n'))}
let rep=1;
const Y0=.29,mix=(a,b,k)=>a+(b-a)*k;let flr=0,fz=0,EYE=[0,2.95,.35];
function platform(){const tall=cam.aspect<1;orb.k=1.5;orb.ta=tall?-.27:-.66;orb.te=.012;orb.tr=tall?10.6:11.2;orb.tf=train.userData.doorZ-(tall?1.6:1);orb.user=-1}
function input(){const P=new Map();let pd=0;el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);pd=0;orb.user=performance.now();orb.k=7};el.onpointermove=e=>{const o=P.get(e.pointerId);if(!o)return;orb.user=performance.now();const dx=e.clientX-o[0],dy=e.clientY-o[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)orb.tr=Math.max(7,Math.min(130,orb.tr*pd/d));pd=d}else{const c=orb.mode==='cab';orb.ta-=dx*(c?-.003:.006);orb.te=Math.max(c?-.25:-.05,Math.min(c?.35:1.35,orb.te+dy*(c?.0022:.005)));if(c)orb.ta=Math.max(-.8,Math.min(.8,orb.ta))}};el.onpointerup=el.onpointercancel=e=>{P.delete(e.pointerId);pd=0};el.onwheel=e=>{e.preventDefault();orb.user=performance.now();orb.k=6;orb.tr=Math.max(7,Math.min(130,orb.tr*Math.exp(e.deltaY*.001)))}}
export function view(m,slow){orb.view=m;orb.mode=m==='cab'?'cab':'orbit';orb.k=slow?1.4:3.2;[orb.ta,orb.te,orb.tr,orb.tf]={corner:[.6,.075,29,-9],side:[1.5,.05,27,-24],above:[.55,.55,64,-34],cab:[0,0,27,-11]}[m];if(m==='corner'&&cam?.aspect<1)[orb.ta,orb.te,orb.tr,orb.tf]=[.5,.07,26,-3.2];if(m==='cab'){orb.a=0;orb.e=0}}
async function setTrain(k){const T=await build(k,phone?46:80);if(train){scene.remove(train);dispose(train)}train=T;kNow=k;for(const o of[...T.children])if(o.isMesh)o.matrixAutoUpdate=false;T.matrixAutoUpdate=false;scene.add(T);EYE=[0,k===1?3.35:k===0?2.75:3.0,.35];U.uBody.value.set(...[[.80,.82,.84],[.62,.17,.03],[.02,.26,.36],[.78,.80,.76],[.03,.04,.14]][k]);cab.material.uniforms.uG.value.set(...EYE,0);cab.visible=orb.mode!=='cab';cl.D=1e9}
// everything is prepared in small steps while the map is idle, so that opening a train feels instant
export function prepare(canvas){return ready??=(async()=>{el=canvas;R=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'});R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;R.autoClear=false;R.setClearColor(0,1);R.setPixelRatio(1);R.info.autoReset=false;
 SM.n=phone?4:9;SM.px=phone?.0016:.0011;scene=new THREE.Scene();{const a=scene.add.bind(scene),S0=new THREE.Sphere();scene.add=(...l)=>{for(const o of l)o.traverse(q=>{if(q.geometry)q.geometry.boundingSphere=S0});return a(...l)}}scene.matrixWorldAutoUpdate=false;cam=new THREE.PerspectiveCamera(32,1,.25,1600);const s=phone?1024:2560;if(phone)SM.defs={PHONE:1,LDR:1};sm=new THREE.WebGLRenderTarget(s,s,{depthBuffer:true,generateMipmaps:false});sm.depthTexture=new THREE.DepthTexture(s,s,THREE.UnsignedIntType);sm.depthTexture.compareFunction=THREE.LessEqualCompare;sm.depthTexture.minFilter=sm.depthTexture.magFilter=THREE.LinearFilter;{const q=new THREE.WebGLRenderTarget(4,4,{depthBuffer:true,generateMipmaps:false});noSM=q.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);noSM.compareFunction=THREE.LessEqualCompare;noSM.minFilter=noSM.magFilter=THREE.LinearFilter;R.setRenderTarget(q);R.clear();R.setRenderTarget(null)}U.uSM.value=sm.depthTexture;smC=new THREE.OrthographicCamera();smC.layers.set(1);
 post=makePost(R,{motion:!phone,phone});signs=makeSigns();dash=makeDash();U.uSign.value=signs.tex;await nap();
 const cabP=pack('cab.bin'),tr=fetchTrain(kNow);W=await world(scene,phone,nap);sky=await makeSky(scene,phone,nap);sky.thunder=()=>sound.thunder();haze=makeAir(scene,phone);await sky.preload(st.sun?.[0]??10,st.w?.cloud??.2,st.w?.fog??0);await nap();
 cab=kit((await cabP).cab,[[0,0,0,1,0]],[0,0,9,0],[0,0,0],{mask:0,tint:[2.1,2.1,2.1],uniforms:{uSign:{value:dash.tex}}});cab.visible=false;scene.add(cab);await tr;await setTrain(kNow);input();await nap();
 // textures first, one per step; then the shaders; then one hidden frame with everything switched on
 for(const t of[...W.tex,signs.tex,dash.tex,U.uSky.value].filter(Boolean)){R.initTexture(t);await nap()}
 st.v??=0;const hid=[];scene.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}});cam.position.set(16,3,12);cam.lookAt(0,2,-9);cam.updateMatrixWorld();post.size(96,64);R.setRenderTarget(post.main);await R.compileAsync(scene,cam);await nap();for(const m of post.materials){post.Q.material=m;await R.compileAsync(post.S,post.C)}R.setRenderTarget(null);await nap();
 sky.update(9,10,0,{},0,cam,600);U.uSky2.value??=U.uSky.value;U.uSV.value.identity();smC.updateMatrixWorld();castPass();await nap();R.setSize(96,64,false);frame(.016);for(const o of hid)o.visible=false;R.info.reset();await nap();new ResizeObserver(size).observe(el);first=true;onP?.(100);
 // the other trains arrive quietly in the background
 (async()=>{for(const k of[1,0,3,4]){await new Promise(r=>setTimeout(r,1500));await fetchTrain(k)}})().catch(()=>{})})()}
export const progress=f=>{onP=f};export const rush=()=>{hurry=true};
export const preload=k=>{if(k!==undefined)fetchTrain(k)};
export async function open(canvas,k,label,to){const me=++opening;hurry=true;fetchTrain(k);if(!ready)kNow=k;await prepare(canvas);if(train.userData.K!==KIND[k])await setTrain(k);if(me!==opening)return;signs.train(label,to);
 view('corner',1);orb.a=2.5;orb.r=120;orb.e=.62;orb.focus=-40;orb.user=-1e9;plat=false;v=0;pv=0;door=0;doorT=0;kind=name='';showStation();cab.visible=false;for(const o of train.userData.front)o.visible=true;first=true;sky.reset();frames=0;ql.t=ql.n=ql.bad=ql.was=ql.flat=0;ql.fixed=false;if(!st.next)st={v:0};size();cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(step)}
export const update=s=>{st=s};export const max=k=>KIND[k].max;export const weather=()=>sky?.W;export const stats=()=>({q:Qs[ql.i],...(()=>{const r={calls:R.info.render.calls,tris:R.info.render.triangles,programs:R.info.programs?.length,tex:R.info.memory.textures};R.info.reset();return r})()});
export function close(){opening++;cancelAnimationFrame(raf);raf=0;sound.stop()}
export const _={U,orb,get cam(){return cam},get sky(){return sky},get W(){return W},draw:(n,dt)=>draw(n,dt),get R(){return R}};
