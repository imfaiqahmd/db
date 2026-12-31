// Quiet train sounds, all synthesised: rolling noise, motor hum, wheel clatter, brakes, door chime.
let C,out,said=new Map(),lastD=0,sleep=0,roll,rollF,hum,hum2,humF,humG,sq,sqG,wind,nb,rainG,gap=0,want=true;
const VOL=.32;
let live=[];
function boot(){C??=new (window.AudioContext||window.webkitAudioContext)();for(const n of live)try{n.stop()}catch{}live=[];out?.disconnect();said.clear();out=C.createGain();out.gain.value=0;const lim=C.createDynamicsCompressor();out.connect(lim).connect(C.destination);
 if(!nb){nb=C.createBuffer(1,C.sampleRate*4,C.sampleRate);const d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.03*w)/1.03;d[i]=b*3.2+w*.03}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[d.length-4000+i]*(1-k)}}
 const src=(f,type,q)=>{const s=C.createBufferSource();s.buffer=nb;s.loop=true;s.loopEnd=4-4000/C.sampleRate;const F=C.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const g=C.createGain();g.gain.value=0;s.connect(F).connect(g).connect(out);s.start();live.push(s);return[g,F]};
 [roll,rollF]=src(200,'lowpass',.4);[wind]=src(1400,'bandpass',.5);[rainG]=src(3800,'highpass',.3);
 humF=C.createBiquadFilter();humF.type='lowpass';humF.frequency.value=420;humG=C.createGain();humG.gain.value=0;hum=C.createOscillator();hum.type='sawtooth';hum2=C.createOscillator();hum2.type='triangle';hum.connect(humF);hum2.connect(humF);humF.connect(humG).connect(out);hum.start();hum2.start();live.push(hum,hum2);
 sq=C.createOscillator();sq.type='triangle';sq.frequency.value=2350;sqG=C.createGain();sqG.gain.value=0;sq.connect(sqG).connect(out);sq.start();live.push(sq)}
// a new target is only set when it really differs: every call is remembered by the browser for as long as the sound lives,
// and thousands of them slow a phone down more with each ride
const to=(p,v,s=.12)=>{const o=said.get(p);if(o!==undefined&&Math.abs(v-o)<=Math.max(Math.abs(o)*.03,.0004))return;said.set(p,v);p.setTargetAtTime(v,C.currentTime,s)};
function hit(f,g,len,at=0){const s=C.createBufferSource();s.buffer=nb;const F=C.createBiquadFilter();F.type='bandpass';F.frequency.value=f;F.Q.value=1.1;const G=C.createGain(),t=C.currentTime+at;G.gain.setValueAtTime(0,t);G.gain.linearRampToValueAtTime(g,t+.006);G.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(F).connect(G).connect(out);s.start(t,Math.random()*3,len+.05)}
function tone(f,at,len,g){const o=C.createOscillator(),G=C.createGain(),t=C.currentTime+at;o.type='sine';o.frequency.value=f;G.gain.setValueAtTime(0,t);G.gain.linearRampToValueAtTime(g,t+.015);G.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(G).connect(out);o.start(t);o.stop(t+len+.05)}
export function start(on=want){want=on;clearTimeout(sleep);try{boot();C.resume();to(out.gain,want?VOL:0,.5)}catch{C=null}}
export function stop(){if(!C)return;to(out.gain,0,.25);clearTimeout(sleep);sleep=setTimeout(()=>C.suspend(),1500)}
export function mute(m){want=!m;if(C)to(out.gain,want?VOL:0,.1)}
export function drive(v,acc,moved,cab){if(!C||C.state!=='running')return;gap-=moved;const tn=C.currentTime;if(tn-lastD>.12||tn<lastD){lastD=tn;const k=Math.min(v/45,1.4);to(roll.gain,.05+k*.75);to(rollF.frequency,130+k*560);to(wind.gain,k*k*(cab?.16:.09));to(hum.frequency,46+v*4.6,.2);to(hum2.frequency,92+v*9.3,.2);to(humG.gain,v<.3?.012:.03+Math.max(0,acc)*.03,.25);to(sqG.gain,acc<-1.2&&v<9&&v>.6?.006:0,.2);to(sq.frequency,2250+v*30)}
 if(gap<=0&&v>2){gap=25.4;const k=Math.min(v/45,1.4),g=.32+Math.min(k,.8)*.4,d=2.5/v;for(const o of[0,Math.min(d,.35)])hit(150,g,.12,o),hit(720,g*.22,.05,o)}}
export function doors(open){if(!C)return;if(open){tone(784,0,.5,.16);tone(659,.22,.7,.16);hit(1900,.12,.9,.5);hit(160,.3,.2,1.35)}else{for(let i=0;i<4;i++)tone(988,i*.2,.13,.1);hit(1700,.1,.9,.9);hit(130,.5,.25,1.75)}}
document.addEventListener('visibilitychange',()=>{if(!C)return;document.hidden?C.suspend():C.resume()});
export function weather(r){if(C)to(rainG.gain,r>.03?.25+r*.9:0,.8)}
export function thunder(){if(!C)return;const d=.6+Math.random()*2;hit(90,1.6,2.6,d);hit(55,1.8,3.6,d+.3)}
