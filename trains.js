// The five trains. Models and their soft shadows are prebuilt (assets/t0.bin … t4.bin); one car type is drawn many times at once.
import * as THREE from 'three';
import {U,pack} from './gl.js';
import {kit,pane} from './world.js';
export const KIND=[{cars:7,len:25,H:3.85,hw:1.45,nose:7.2,max:300},{cars:5,len:25,H:4.63,hw:1.4,nose:1.7,max:160},{cars:3,len:22,H:3.95,hw:1.42,nose:1.7,max:140},{cars:4,len:18.5,H:3.9,hw:1.48,nose:1.5,max:120},{cars:6,len:25,H:4,hw:1.42,nose:1.7,max:200}];
const cache={};let gear=null;const Y=.29;
export const fetchTrain=k=>cache[k]??=pack(`t${k}.bin`);
export async function build(k){const K=KIND[k],[P,G]=await Promise.all([fetchTrain(k),gear??=pack('gear.bin')]),p=K.len+.42,n=K.cars,g=[0,Y,0],m=[0,0,9,0],T=new THREE.Group(),z=i=>-(i+1)*p+.42,add=o=>{T.add(o);return o},pi=Math.PI,lastCab=k!==4;
 const mids=[];for(let i=1;i<n-(lastCab?1:0);i++)mids.push(i);const c=P[`t${k}c`],mi=P[`t${k}m`],car=(i,back)=>back?[0,0,z(i)+K.len,1,pi]:[0,0,z(i)];
 const cut=new THREE.Group();T.add(cut);const head=add(kit(c,[car(0)],m,g,{cast:1}));if(P[`t${k}cg`])add(kit(P[`t${k}cg`],[car(0)],m,g,pane({a:'.24'})));T.userData.front=[head,T.children.at(-1)];
 if(lastCab){add(kit(c,[car(n-1,1)],m,g,{cast:1,tail:1}));add(kit(P[`t${k}cg`],[car(n-1,1)],m,g,pane({a:'.24'})))}
 add(kit(mi,mids.map(i=>car(i)),m,g,{cast:1}));add(kit(P[`t${k}mg`],mids.map(i=>car(i)),m,g,pane({a:'.24'})));
 // doors: iR.z carries the sliding direction on the platform side, 10 keeps a leaf shut
 const D=[],d=P[`t${k}d`],lv=d.meta.lv,lw=d.meta.lw;let doorZ=-12;for(let i=0;i<n;i++){const back=lastCab&&i===n-1,e=(i===0||back)?c.meta:mi.meta;for(const[a,w]of e.D)for(let q=0;q<lv;q++)for(const s of[1,-1]){let zz=a+lw*(q+.5),dir=lv>1?(q?1:-1):1;const wz=back?z(i)+K.len-zz:z(i)+zz;if(back)dir=-dir;D.push([0,0,wz,1,0,s,s<0?dir:10])}}
 const slide=o=>{o.material.vertexShader=o.material.vertexShader.replace('vec3 w=o+p+uG.xyz;','vec3 w=o+p+uG.xyz;if(iR.z<9.&&uM.w>0.){float e=uDoor*uDoor*(3.-2.*uDoor);w.z+=iR.z*uM.w*e;}');return o};
 add(slide(kit(d,D,[0,0,9,lw*.93],g,{cast:1})));add(slide(kit(P[`t${k}dg`],D,[0,0,9,lw*.93],g,pane({a:'.24'}))));
 {const e=(k===4?mi:c).meta.D.at(-1);doorZ=z(k===4?1:0)+e[0]+e[1]/2}
 // running gear
 const B=[],W=[];for(let i=0;i<n;i++){const back=lastCab&&i===n-1,e=(i===0||back)?c.meta:mi.meta;for(const b of e.bz){const zz=back?z(i)+K.len-b:z(i)+b;B.push([0,0,zz]);for(const q of[1.25,-1.25])W.push([0,.48,zz+q])}}
 add(kit(G.bogie,B,m,g));add(kit(G.wheel,W,[0,1,9,0],g));
 const pt=k===0?[1,n-2]:k===4?[0]:[k===1?0:1];add(kit(G[`panto${k}`],pt.map(i=>[0,K.H,z(i)+K.len*.72]),m,g,{cast:1}));
 T.userData={...T.userData,K,doorZ,length:n*p,cut};return T}
export function dispose(T){T.traverse(o=>{if(o.isMesh){o.material.dispose();for(const a of['position','aN','aC','aU'])o.geometry.deleteAttribute(a);o.geometry.index=null;o.geometry.dispose()}})}
