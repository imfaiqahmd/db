// 3D ride view. Procedural, illustrative trains: one shape per train type, not exact vehicles.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const KIND=[
 {cars:7,len:26,H:3.9,hw:1.45,nose:7.5,body:'#e6eaee',roof:'#8f98a3',low:'#ff5a4f',stripe:'#2c3440',win:'band',max:300},
 {cars:5,len:26,H:4.65,hw:1.42,nose:2.6,body:'#ef9a2e',roof:'#5b6068',low:'#3a3f47',stripe:'#f3f4f5',win:'double',max:160},
 {cars:3,len:22,H:4.0,hw:1.42,nose:2.2,body:'#1f8fa3',roof:'#6d757e',low:'#30363e',stripe:'#e9eef0',win:'single',max:140},
 {cars:4,len:18,H:3.9,hw:1.48,nose:1.5,body:'#e8ebe6',roof:'#737a80',low:'#2f6f35',stripe:'#4fb64a',win:'doors',max:120},
 {cars:6,len:26,H:4.05,hw:1.42,nose:1.6,body:'#1b2150',roof:'#3c4256',low:'#14182f',stripe:'#b892ff',win:'sleep',max:200}];
const Y0=.55;let R,scene,cam,el,train,wheels=[],tiles=[],station,sign,raf=0,last=0,dist=0,v=0,st={kmh:0,stop:null},sz=-999,tl=60;
const orb={a:.62,e:.12,r:27,ta:.62,te:.12,tr:27,mode:'orbit'};
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(4711);
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const glowT=()=>cv(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(.18,'#ffffffaa');r.addColorStop(.5,'#ffffff22');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,128,128)});
let GT;const glow=(c,s,o=1)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:GT,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}));m.scale.setScalar(s);return m};
function skin(K,cab,loco){ // side elevation painted once, projected on both sides and over the nose
 const W=2048,Hh=320,px=W/K.len,py=y=>Hh-(y-Y0)/(K.H-Y0)*Hh,h=m=>m/(K.H-Y0)*Hh;const wins=[];
 const slots=(y,wh,w,gap,a,b,r=8)=>{for(let x=a;x+w<=b;x+=w+gap)wins.push([x,y,w,wh,r])};
 const a=1.2,b=K.len-(cab?K.nose+1.6:1.2),doors=[];
 if(!loco){if(K.win==='band'){slots(2.95,.85,1.75,.28,a+1.6,b-1.4);doors.push(a,b-1)}
 if(K.win==='double'){slots(4.05,.72,1.5,.3,a+3,b-3);slots(2.0,.72,1.5,.3,a+3,b-3);doors.push(a+.8,b-2.2)}
 if(K.win==='single'){doors.push(5,K.len-7.4);slots(3.05,.95,1.5,.3,a,4.8);slots(3.05,.95,1.5,.3,6.9,K.len-7.6);slots(3.05,.95,1.4,.3,K.len-5.5,b+.6)}
 if(K.win==='doors'){for(const d of[2.6,7,11.4])doors.push(d);slots(3.05,.95,1.25,.2,4.2,6.9);slots(3.05,.95,1.25,.2,8.6,11.3);if(!cab)slots(3.05,.95,1.25,.2,13,16.6)}
 if(K.win==='sleep'){slots(3.15,.8,1,.95,a+1.4,b-1);doors.push(a-.4,b)}}
 const paint=em=>(g)=>{const R=(x,y,w,hh,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x*px,py(y),w*px,h(hh),r);g.fill()};
  g.fillStyle=em?'#000':K.body;g.fillRect(0,0,W,Hh);
  if(!em){g.fillStyle=K.roof;g.fillRect(0,0,W,h(.42));g.fillStyle=K.low;g.fillRect(0,py(K.win==='band'?1.5:1.0),W,Hh);
   if(K.win==='band'){R(0,1.72,K.len,.17,K.stripe);R(a,3.0,b-a,.95,'#1a2029',14)}
   else if(K.win==='double'){R(0,2.95,K.len,.1,K.stripe);R(a+2.6,4.12,b-a-5.2,.86,'#1d222a',12);R(a+2.6,2.07,b-a-5.2,.86,'#1d222a',12)}
   else if(K.win==='sleep'){R(0,1.5,K.len,.09,K.stripe);R(0,1.34,K.len,.04,K.stripe)}
   else{R(0,1.42,K.len,.16,K.stripe);R(0,3.13,K.len,1.1,'#1b2129')}
   g.fillStyle='#0000001c';for(let x=0;x<K.len;x+=3.2)g.fillRect(x*px,h(.42),1.5,Hh);
   if(loco){g.fillStyle='#0003';for(let x=5;x<K.len-7;x+=2.4)for(let j=0;j<9;j++)g.fillRect(x*px,py(3.3)+j*8,1.7*px,3)}}
  for(const d of doors){const w=K.win==='band'||K.win==='sleep'?1:1.4,dy=K.win==='double'?3:3.1;if(!em){R(d,dy,w,dy-.72,K.win==='doors'?K.stripe:K.win==='band'?'#d5dadf':K.stripe,4);g.strokeStyle='#0006';g.lineWidth=2;g.strokeRect(d*px,py(dy),w*px,h(dy-.72));if(w>1)g.strokeRect((d+w/2)*px,py(dy),0,h(dy-.72))}
   for(let i=0;i<(w>1?2:1);i++)R(d+.14+i*w/2,dy-.25,w>1?.42:.7,1.1,em?'#d8b57c':'#ffe2ae',6)}
  for(const[x,y,w,wh,r]of wins){const dark=K.win==='sleep'?rnd()<.55:rnd()<.07,c=K.win==='sleep'?'#b98a55':'#ffdda6';
   const gr=g.createLinearGradient(0,py(y),0,py(y)+h(wh));gr.addColorStop(0,dark?'#141a24':c);gr.addColorStop(1,dark?'#0d1118':em?'#a87f4d':'#d9ad72');R(x,y,w,wh,gr,r);
   if(!dark&&K.win!=='sleep')for(let i=0;i<2;i++)if(rnd()<.5){const cx=(x+w*(.28+.44*i))*px,by=py(y)+h(wh);g.fillStyle=em?'#1a130c':'#3a2c20';g.beginPath();g.ellipse(cx,by-h(.34),.12*px,h(.15),0,0,7);g.fill();g.beginPath();g.roundRect(cx-.23*px,by-h(.2),.46*px,h(.2),6);g.fill()}
   if(!dark&&K.win==='sleep')R(x,y,w*.3,wh,'#5a3f6a')}
  if(cab){const L=K.len,n=K.nose;g.fillStyle=em?'#000':'#0c1118';g.beginPath();
   if(n>5){g.moveTo((L-n*.86)*px,py(3.75));g.lineTo((L-n*.02)*px,py(3.9));g.lineTo((L-n*.02)*px,py(2.75));g.lineTo((L-n*.5)*px,py(2.72));g.lineTo((L-n*.78)*px,py(3.0))}
   else{g.moveTo((L-n*.75)*px,py(K.H-.55));g.lineTo(L*px,py(K.H-.45));g.lineTo(L*px,py(K.win==='double'?2.35:2.1));g.lineTo((L-n*.55)*px,py(K.win==='double'?2.5:2.3))}
   g.closePath();g.fill()}};
 return new THREE.MeshStandardMaterial({map:cv(W,Hh,paint(0)),emissiveMap:cv(W,Hh,paint(1)),emissive:0xffffff,emissiveIntensity:1.25,roughness:.32,metalness:.25,envMapIntensity:1.1})}
function shell(K,cab){const N=48,zs=[];const L=K.len;for(let i=0;i<=6;i++)zs.push(.25+i*(L-(cab?K.nose:.25)-.25)/6);if(cab)for(let i=1;i<=22;i++)zs.push(L-K.nose+K.nose*Math.sin(i/22*Math.PI/2));
 const P=[],U=[],I=[];const ring=(z,hw,yb,yt)=>{for(let j=0;j<=N;j++){const t=-Math.PI/2+j/N*Math.PI*2,c=Math.cos(t),s=Math.sin(t),n=.36,x=hw*Math.sign(c)*Math.abs(c)**n,y=(yb+yt)/2+(yt-yb)/2*Math.sign(s)*Math.abs(s)**n;P.push(x,y,z);U.push(z/L,(y-Y0)/(K.H-Y0))}};
 zs.forEach(z=>{let hw=K.hw,yt=K.H,yb=Y0;if(cab&&z>L-K.nose){const q=Math.max((L-z)/K.nose,0);if(K.nose>5){hw*=.2+.8*Math.sqrt(1-(1-q)**2.3);yt=1.35+(K.H-1.35)*Math.sin(Math.min(q*1.12,1)*Math.PI/2)**.95;yb=Y0-.15*(1-q)}else{const e=Math.sqrt(1-(1-q)**2.6);hw*=.8+.2*e;yt=K.H-.6*(1-e)-.1*(1-q)}}ring(z,hw,yb,yt)});
 const M=N+1;for(let i=0;i<zs.length-1;i++)for(let j=0;j<N;j++){const a=i*M+j,b=a+M;I.push(a,a+1,b,b,a+1,b+1)}
 for(const[i,f]of[[0,0],[zs.length-1,1]]){const o=P.length/3;for(let j=0;j<=N;j++){const k=(i*M+j)*3;P.push(P[k],P[k+1],P[k+2]);U.push(U[(i*M+j)*2],U[(i*M+j)*2+1])}for(let j=1;j<N;j++)f?I.push(o,o+j,o+j+1):I.push(o,o+j+1,o+j)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
const box=(w,h,d,m,x,y,z,p)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o};
const led=(txt,w=512)=>cv(w,72,(g)=>{g.fillStyle='#0a0805';g.fillRect(0,0,w,72);g.fillStyle='#ffb52e';let f=46;do g.font=`600 ${f}px "Barlow Semi Condensed",sans-serif`;while(g.measureText(txt).width>w-20&&(f-=2)>14);g.textBaseline='middle';g.textAlign='center';g.fillText(txt,w/2,39)});
function build(k,label,to){const K=KIND[k],G=new THREE.Group(),dk=new THREE.MeshStandardMaterial({color:0x15181d,roughness:.8,metalness:.3}),st_=new THREE.MeshStandardMaterial({color:0x8d949d,roughness:.35,metalness:.9}),gray=new THREE.MeshStandardMaterial({color:0x596069,roughness:.6,metalness:.3});
 const gm=shell(K,0),gc=shell(K,1),mm=skin(K,0),mc=skin(K,1),lo=k===4?skin(K,1,1):0,wg=new THREE.CylinderGeometry(.44,.44,.13,28);wg.rotateZ(Math.PI/2);wheels=[];
 const lt=led(`${label}  ${to}`),lm=new THREE.MeshBasicMaterial({map:lt});
 for(let i=0;i<K.cars;i++){const c=new THREE.Group(),L=K.len,front=i===0,rear=i===K.cars-1&&k!==4;const cab=front||rear,b=new THREE.Mesh(cab?gc:gm,front&&lo?lo:cab?mc:mm);
  if(rear){b.rotation.y=Math.PI;b.position.z=L}c.add(b);
  const free=front&&K.nose>5?L-K.nose:L-2;
  box(2.3,.42,L*.42,dk,0,.56,L*.5,c);for(const z of[L*.17,L*.81]){box(2.1,.3,3,dk,0,.62,z,c);for(const x of[-1.13,1.13])box(.12,.34,3.1,gray,x,.62,z,c);for(const dz of[-1.1,1.1]){for(const x of[-.78,.78]){const w=new THREE.Mesh(wg,st_);w.position.set(x,.46,z+dz);c.add(w);wheels.push(w)}}}
  if(k!==1||front){box(1.5,.26,4,gray,0,K.H+.06,L*.5,c);box(1.3,.22,2.4,gray,0,K.H+.04,L*.27,c)}
  if(!front)box(1.9,K.H-1.3,.9,dk,0,(K.H+Y0)/2,L+.2,c);
  if(i===1||(front&&k!==0)){const p=new THREE.Group();p.position.set(0,K.H+.1,L*.62);const bar=(a,b,t=.04)=>{const d=new THREE.Vector3().subVectors(b,a),m=new THREE.Mesh(new THREE.CylinderGeometry(t,t,d.length(),6),st_);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());p.add(m)},V=(x,y,z)=>new THREE.Vector3(x,y,z),top=5.95-K.H-.1;box(1.6,.1,1.6,gray,0,.05,0,p);bar(V(0,.1,.6),V(0,top*.5,-.9),.06);for(const x of[-.5,.5])bar(V(0,top*.5,-.9),V(x,top,.2));bar(V(-.8,top,.2),V(.8,top,.2),.05);c.add(p)}
  for(const s of[1,-1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(2.1,.3),lm);m.position.set(s*(K.hw+.012),K.win==='double'?3.22:K.H-.62,front?L-K.nose-3.2:4);m.rotation.y=s*Math.PI/2;if(!(front&&k===4))c.add(m)}
  c.position.z=-(i+1)*(L+.35)+.35;G.add(c)}
 const hl=(s,z,cc,sc)=>{for(const x of[-1,1]){const w=K.nose>5?.42:.92,y=K.nose>5?1.12:1.35,b=new THREE.Mesh(new THREE.SphereGeometry(.1,12,8),new THREE.MeshBasicMaterial({color:cc}));b.position.set(x*w,y,z);G.add(b);const g=glow(cc,sc,.9);g.position.set(x*w,y,z+s*.2);G.add(g)}};
 tl=K.cars*(K.len+.35);hl(1,-(K.nose>5?.08:-.02),0xfff3dc,2.1);hl(-1,-tl+(K.nose>5?.9:.3),0xff2a1c,1.8);
 if(K.nose<5){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.24),new THREE.MeshBasicMaterial({map:led(to,360)}));m.position.set(0,K.H-.88,.035);G.add(m);const g=glow(0xfff3dc,1.6,.8);g.position.set(0,K.H-.3,.15);G.add(g)}
 const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,60),new THREE.MeshBasicMaterial({map:cv(64,256,(g)=>{const r=g.createRadialGradient(32,250,2,32,250,240);r.addColorStop(0,'#ffeecb');r.addColorStop(1,'#000');g.fillStyle=r;g.beginPath();g.moveTo(24,256);g.lineTo(40,256);g.lineTo(64,0);g.lineTo(0,0);g.fill()}),blending:THREE.AdditiveBlending,transparent:true,opacity:.42,depthWrite:false}));beam.rotation.set(-Math.PI/2,0,Math.PI);beam.position.set(0,.3,31);G.add(beam);
 const sp=cv(128,16,(g)=>{const r=g.createLinearGradient(0,0,128,0);r.addColorStop(0,'#000');r.addColorStop(.42,'#ffcf8c');r.addColorStop(.58,'#ffcf8c');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,128,16)}),spill=new THREE.Mesh(new THREE.PlaneGeometry(15,tl-6),new THREE.MeshBasicMaterial({map:sp,blending:THREE.AdditiveBlending,transparent:true,opacity:k===4?.07:.17,depthWrite:false}));spill.rotation.x=-Math.PI/2;spill.position.set(0,.14,-tl/2-3);G.add(spill);
 return G}
function world(){
 scene.fog=new THREE.Fog(0x0b1222,70,430);scene.background=new THREE.Color(0x0b1222);
 const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,20),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,depthWrite:false,map:cv(1024,512,(g,w,h)=>{const r=g.createLinearGradient(0,0,0,h*.53);r.addColorStop(0,'#04060d');r.addColorStop(.6,'#0b1630');r.addColorStop(.9,'#24365c');r.addColorStop(1,'#3c4560');g.fillStyle=r;g.fillRect(0,0,w,h);for(let i=0;i<520;i++){g.fillStyle=`rgba(255,255,255,${.15+rnd()*.7})`;const s=rnd()<.06?1.6:.8;g.fillRect(rnd()*w,rnd()**1.4*h*.42,s,s)}})}));scene.add(sky);
 scene.add(new THREE.HemisphereLight(0x7c98d8,0x2a3340,2.1));const m=new THREE.DirectionalLight(0xb9cdff,1.9);m.position.set(40,60,45);scene.add(m);const w=new THREE.DirectionalLight(0xffb978,.35);w.position.set(-40,12,-30);scene.add(w);
 const e=new THREE.Scene();e.background=new THREE.Color(0x0a1120);box(60,1,60,new THREE.MeshBasicMaterial({color:0x07090d}),0,-8,0,e);box(8,3,60,new THREE.MeshBasicMaterial({color:0x9fb8ee}),24,24,0,e);box(1,10,60,new THREE.MeshBasicMaterial({color:0x3d5386}),-34,6,0,e);box(1,2.5,60,new THREE.MeshBasicMaterial({color:0xcaa06a}),32,2,0,e);const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(e,.03).texture;
 const M=(c,r=.95,me=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:me,envMapIntensity:.4});
 const gr=new THREE.Mesh(new THREE.PlaneGeometry(1600,1600),M(0x2c3a35));gr.rotation.x=-Math.PI/2;gr.position.y=-.55;scene.add(gr);
 const sh=new THREE.Shape([[-4.4,-.55],[-2.6,.06],[7.1,.06],[8.9,-.55]].map(p=>new THREE.Vector2(...p)));const bed=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:900,bevelEnabled:false}),M(0x4a4a4e));bed.position.z=-450;scene.add(bed);
 const rail=new THREE.MeshStandardMaterial({color:0xaab4c2,roughness:.22,metalness:1,envMapIntensity:1.6});for(const x of[-.75,.75,3.75,5.25])box(.08,.16,900,rail,x,.2,0,scene);
 const T=600,I=(geo,mat,list)=>{const o=new THREE.InstancedMesh(geo,mat,list.length),d=new THREE.Object3D();list.forEach((l,i)=>{d.position.set(l[0],l[1],l[2]);d.scale.set(l[3]??1,l[4]??1,l[5]??1);d.rotation.y=l[6]??0;d.updateMatrix();o.setMatrixAt(i,d.matrix);if(l[7]!==undefined)o.setColorAt(i,new THREE.Color(l[7]))});o.frustumCulled=false;return o};
 const sl=[],ma=[],ar=[],tr=[],tk=[],ho=[],ro=[],wi=[],la=[];for(let z=0;z<T;z+=.65){sl.push([0,.09,z],[4.5,.09,z])}for(let z=0;z<T;z+=60){ma.push([-3.3,3.4,z],[7.8,3.4,z]);ar.push([-1.6,6.3,z],[6.1,6.3,z])}
 for(let i=0;i<330;i++){const s=rnd()<.62?-1:1,x=s<0?-(11+rnd()**1.6*120):84+rnd()**1.3*110,h=4+rnd()*7;tr.push([x,h*.55-.5,rnd()*T,h*.27,h*.5,h*.27,rnd()*6,new THREE.Color().setHSL(.38+rnd()*.06,.3,.06+rnd()*.07).getHex()]);tk.push([x,.2,tr.at(-1)[2]])}
 for(let c=0;c<5;c++){const cz=rnd()*T,cx=c%2?-(48+rnd()*50):112+rnd()*40;for(let i=0;i<9;i++){const x=cx+(rnd()-.5)*46,z=cz+(rnd()-.5)*90,h=4+rnd()*3,w=8+rnd()*4;ho.push([x,h/2-.5,z,w,h,w*.9]);ro.push([x,h+1-.5,z,w*.78,2.6,w*.72,Math.PI/4]);for(const s of[-1,1])for(let j=0;j<3;j++)if(rnd()<.6)wi.push([x+s*(w/2+.04),h*.45+(j%2)*1.6-.6,z-w*.28+j*w*.28,.08,1.1,.9]);if(i%3===0)la.push([x+7,4,z])}}
 const ls=la.map(l=>{const g=glow(0xffb765,5,.75);g.position.set(...l);return g});
 for(let k=-1;k<2;k++){const G=new THREE.Group();G.add(I(new THREE.BoxGeometry(2.6,.16,.26),M(0x4a4a4c),sl),I(new THREE.BoxGeometry(.2,7.4,.2),M(0x5b646e,.6,.5),ma),I(new THREE.BoxGeometry(3.4,.09,.09),M(0x5b646e,.6,.5),ar),I(new THREE.IcosahedronGeometry(1,1),Object.assign(M(0xffffff,1),{flatShading:true}),tr),I(new THREE.BoxGeometry(.35,2,.35),M(0x16120f),tk),I(new THREE.BoxGeometry(1,1,1),M(0x2a2f39),ho),I(new THREE.ConeGeometry(.92,1,4),M(0x1d1a1d),ro),I(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffc677}),wi));for(const g of ls)G.add(g.clone());scene.add(G);tiles.push([G,k])}
 const wm=new THREE.MeshBasicMaterial({color:0x55606f});for(const x of[0,4.5]){box(.025,.025,900,wm,x,5.97,0,scene);box(.02,.02,900,wm,x,7,0,scene)}
 // far town lights
 const p=[],c=[];for(let i=0;i<900;i++){const a=rnd()*Math.PI*2,r=380+rnd()*250;p.push(Math.cos(a)*r,-.2+rnd()**3*16,Math.sin(a)*r);const q=rnd();c.push(1,q<.7?.72:.9,q<.7?.4:.85)}const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));pg.setAttribute('color',new THREE.Float32BufferAttribute(c,3));scene.add(new THREE.Points(pg,new THREE.PointsMaterial({size:1.7,sizeAttenuation:false,vertexColors:true,fog:false,transparent:true,opacity:.75})));
 // station, on the far side of the train from the opening camera
 station=new THREE.Group();box(6,1.0,300,M(0x55585e),-4.9,.35,0,station);box(.25,.03,300,new THREE.MeshBasicMaterial({color:0xd9dde2}),-2.7,.87,0,station);box(5,.16,170,M(0x343b46,.6),-5.4,5.1,0,station);for(let z=-80;z<=80;z+=20){box(.22,4.3,.22,M(0x66707c,.5,.4),-5.6,2.9,z,station);box(.24,.06,9,new THREE.MeshBasicMaterial({color:0xfff2d8}),-4.4,4.98,z+5,station);const g=glow(0xffe6bd,8,.3);g.position.set(-4.2,4.6,z+5);station.add(g)}
 sign=[];for(const z of[-62,-22,18,58]){const m=new THREE.Mesh(new THREE.PlaneGeometry(7,1),new THREE.MeshBasicMaterial({color:0xffffff}));m.rotation.y=Math.PI/2;m.position.set(-4.9,4.35,z);station.add(m);sign.push(m)}
 station.visible=false;scene.add(station)}
function name(n){const t=cv(1024,146,(g)=>{g.fillStyle='#14306b';g.fillRect(0,0,1024,146);g.fillStyle='#fff';let f=92;do g.font=`600 ${f}px Barlow,sans-serif`;while(g.measureText(n).width>960&&(f-=4)>20);g.textAlign='center';g.textBaseline='middle';g.fillText(n,512,80)});for(const s of sign){s.material.map?.dispose();s.material.map=t;s.material.needsUpdate=true}}
function size(){const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
function step(n){raf=requestAnimationFrame(step);const dt=Math.min((n-last)/1000,.06);last=n;
 const goal=st.stop?0:st.kmh/3.6;v+=(goal-v)*Math.min(1,dt*(goal<v?1.8:.7));let mv=v*dt;
 if(st.stop){if(!station.visible||station.name!==st.stop){station.visible=true;station.name=st.stop;sz=170;name(st.stop)}const k=(sz+60)*Math.min(1,dt*1.9);sz-=k;mv=k}else if(station.visible){sz-=mv;if(sz<-420)station.visible=false}
 station.position.z=sz;dist+=mv;const T=600,o=dist%T;for(const[G,k]of tiles)G.position.z=k*T-o;for(const w of wheels)w.rotation.x+=mv/.44;
 orb.a+=(orb.ta-orb.a)*Math.min(1,dt*7);orb.e+=(orb.te-orb.e)*Math.min(1,dt*7);orb.r+=(orb.tr-orb.r)*Math.min(1,dt*6);
 const sway=Math.sin(n*.0021)*.012*Math.min(v/30,1);if(train)train.rotation.z=sway*.35;
 if(orb.mode==='cab'){cam.fov=62;cam.position.set(0,2.9+sway,1.2);cam.lookAt(Math.sin(orb.a)*30,2.2+orb.e*20,40)}
 else{cam.fov=36;const r=orb.r*(cam.aspect<1?1.45:1),t=orb.focus??-11;cam.position.set(Math.sin(orb.a)*Math.cos(orb.e)*r,Math.max(.7,2.2+Math.sin(orb.e)*r),t+Math.cos(orb.a)*Math.cos(orb.e)*r);cam.lookAt(0,2.1,t)}
 cam.updateProjectionMatrix();R.render(scene,cam)}
function input(){const P=new Map();let pd=0;el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);pd=0};el.onpointermove=e=>{const o=P.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)orb.tr=Math.max(9,Math.min(130,orb.tr*pd/d));pd=d}else{orb.ta-=dx*.006;orb.te=Math.max(-.06,Math.min(1.35,orb.te+dy*.005));if(orb.mode==='cab')orb.ta=Math.max(-.9,Math.min(.9,orb.ta))}};el.onpointerup=el.onpointercancel=e=>{P.delete(e.pointerId);pd=0};el.onwheel=e=>{e.preventDefault();orb.tr=Math.max(9,Math.min(130,orb.tr*Math.exp(e.deltaY*.001)))}}
export function view(m){orb.mode=m==='cab'?'cab':'orbit';const V={corner:[.62,.12,27,-11],side:[1.5,.06,46,-26],above:[.5,.62,75,-40],cab:[0,0,27,-11]}[m];[orb.ta,orb.te,orb.tr,orb.focus]=V;if(m==='cab'){orb.a=0;orb.e=0}}
export function open(canvas,k,label,to){
 if(!R){el=canvas;R=new THREE.WebGLRenderer({canvas,antialias:true});R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;GT=glowT();scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(36,1,.1,1500);world();input();new ResizeObserver(size).observe(el)}
 if(train){scene.remove(train);train.traverse(o=>{o.geometry?.dispose();for(const t of['map','emissiveMap'])if(o.material?.[t]&&o.material[t]!==GT)o.material[t].dispose();o.material?.dispose()})}
 train=build(k,label,to);scene.add(train);view('corner');orb.a=1.25;orb.r=60;orb.e=.3;station.visible=false;v=0;st={kmh:0,stop:null};size();cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(step)}
export const update=s=>{s.kmh=Math.min(s.kmh,s.max||300);st=s;if(!last)v=s.kmh/3.6};
export const boost=k=>{v=k/3.6};
export const limit=k=>KIND[k].max;
export function close(){cancelAnimationFrame(raf);raf=0}
