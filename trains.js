// The five trains. Models and their soft shadows are prebuilt (assets/t0.bin … t4.bin). Cars near the camera are drawn in
// full, with seats and running gear; cars further away use a simple version that looks the same from there.
import * as THREE from 'three';
import {U,pack} from './gl.js';
import {kit,pane,seen,C} from './world.js';
export const KIND=[{cars:7,len:25,H:3.85,hw:1.45,nose:7.2,max:300},{cars:5,len:25,H:4.63,hw:1.4,nose:1.7,max:160},{cars:3,len:22,H:3.95,hw:1.42,nose:1.7,max:140},{cars:4,len:18.5,H:3.9,hw:1.48,nose:1.5,max:120},{cars:6,len:25,H:4,hw:1.42,nose:1.7,max:200}];
const cache={};let gear=null;const Y=.29;
export const fetchTrain=k=>cache[k]??=pack(`t${k}.bin`);
export async function build(k,near=34){const K=KIND[k],[P,G]=await Promise.all([fetchTrain(k),gear??=pack('gear.bin')]),p=K.len+.42,n=K.cars,g=[0,Y,0],m=[0,0,9,0],T=new THREE.Group(),z=i=>-(i+1)*p+.42,pi=Math.PI,lastCab=k!==4,sets=[];
 // every item is [car number, placement…]; a set is drawn for the cars that are near ('hi'), far ('lo') or either
 const add=(src,items,want,x={},mm=m)=>{if(!src||!items.length)return null;const o=kit(src,items.map(i=>i.slice(1)),mm,g,{train:!x.fs,...x}),c=o.userData.cull;sets.push({o,want,car:items.map(i=>i[0]),P:c.P,R:c.R,last:''});T.add(o);return o},shade=o=>{if(o)o.layers.set(1);return o};
 const mids=[];for(let i=1;i<n-(lastCab?1:0);i++)mids.push(i);const c=P[`t${k}c`],mi=P[`t${k}m`],car=(i,back)=>back?[i,0,0,z(i)+K.len,1,pi]:[i,0,0,z(i)],L=n-1,gl=pane({a:'.24'});
 T.userData.front=[add(c,[car(0)],'hi'),add(P[`t${k}cg`],[car(0)],'hi',gl),add(P[`t${k}cl`],[car(0)],'lo')].filter(Boolean);
 if(lastCab){add(c,[car(L,1)],'hi',{tail:1});add(P[`t${k}cg`],[car(L,1)],'hi',gl);add(P[`t${k}cl`],[car(L,1)],'lo',{tail:1})}
 add(mi,mids.map(i=>car(i)),'hi');add(P[`t${k}mg`],mids.map(i=>car(i)),'hi',gl);add(P[`t${k}ml`],mids.map(i=>car(i)),'lo');
 // shadows are cast by the simple cars only
 shade(add(P[`t${k}cl`],lastCab?[car(0),car(L,1)]:[car(0)],'cast'));shade(add(P[`t${k}ml`],mids.map(i=>car(i)),'cast'));
 // doors: iR.z carries the sliding direction on the platform side, 10 keeps a leaf shut
 const D=[],d=P[`t${k}d`],lv=d.meta.lv,lw=d.meta.lw;let doorZ=-12;for(let i=0;i<n;i++){const back=lastCab&&i===L,e=(i===0||back)?c.meta:mi.meta;for(const[a,w]of e.D)for(let q=0;q<lv;q++)for(const s of[1,-1]){let zz=a+lw*(q+.5),dir=lv>1?(q?1:-1):1;const wz=back?z(i)+K.len-zz:z(i)+zz;if(back)dir=-dir;D.push([i,0,0,wz,1,0,s,s<0?dir:10])}}
 const slide=o=>{o.material.vertexShader=o.material.vertexShader.replace('vec3 w=o+p+uG.xyz;','vec3 w=o+p+uG.xyz;if(iR.z<9.&&uM.w>0.){float e=uDoor*uDoor*(3.-2.*uDoor);w.z+=iR.z*uM.w*e;}')};
 slide(add(d,D,'hi',{},[0,0,9,lw*.93]));slide(add(P[`t${k}dg`],D,'hi',gl,[0,0,9,lw*.93]));
 {const e=(k===4?mi:c).meta.D.at(-1);doorZ=z(k===4?1:0)+e[0]+e[1]/2}
 const B=[],W=[];for(let i=0;i<n;i++){const back=lastCab&&i===L,e=(i===0||back)?c.meta:mi.meta;for(const b of e.bz){const zz=back?z(i)+K.len-b:z(i)+b;B.push([i,0,0,zz]);for(const q of[1.25,-1.25])W.push([i,0,.48,zz+q])}}
 add(G.bogie,B,'hi');add(G.wheel,W,'hi',{},[0,1,9,0]);
 const pt=k===0?[1,n-2]:k===4?[0]:[k===1?0:1];add(G[`panto${k}`],pt.map(i=>[i,0,K.H,z(i)+K.len*.72]),'any');
 const is=new Array(n).fill('');
 T.userData={...T.userData,K,doorZ,length:n*p,refill(){for(let i=0;i<n;i++){const cz=z(i)+K.len/2;if(!seen(0,2.4,cz,K.len/2+2,0)){is[i]='';continue}const d=Math.hypot(C.x,C.y-2,Math.max(0,Math.abs(C.z-cz)-K.len/2));is[i]=d<(is[i]==='hi'?near+3:near)?'hi':'lo'}
  for(const s of sets){if(s.want==='cast')continue;const key=s.car.map(i=>s.want==='any'?!!is[i]:is[i]===s.want).join();if(key===s.last)continue;s.last=key;const a=s.o.geometry.attributes,p=a.iP.array,r=a.iR.array;let m=0;s.car.forEach((i,j)=>{if(s.want==='any'?!is[i]:is[i]!==s.want)return;for(let q=0;q<4;q++){p[m*4+q]=s.P[j*4+q];r[m*4+q]=s.R[j*4+q]}m++});s.o.geometry.instanceCount=m;a.iP.needsUpdate=a.iR.needsUpdate=true}}};return T}
export function dispose(T){T.traverse(o=>{if(o.isMesh){o.material.dispose();for(const a of['position','aN','aC','aU'])o.geometry.deleteAttribute(a);o.geometry.index=null;o.geometry.dispose()}})}
