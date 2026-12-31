// Camera effects written for this scene: motion blur per object, lens and film character.
import * as THREE from 'three';
import {Effect,EffectAttribute,BlendFunction} from 'postprocessing';
import {env} from './sky.js';
const U=v=>new THREE.Uniform(v);
// The world slides past a train that stays put. So each pixel's speed is known exactly: anything that
// belongs to the train is still, everything else moves backwards along the (curved) track.
export class MotionLens extends Effect{constructor(n){super('MotionLens',`uniform mat4 uInv,uVP;uniform float uSpd,uLen,uBend,uSeed;
float bd(float z){float a=min(abs(z),350.);return uBend*(a*a+700.*(abs(z)-a));}
vec3 wpos(vec2 p,float d){vec4 q=uInv*vec4(p*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}
bool tr(vec3 w){return abs(w.x-bd(w.z))<1.78&&w.y>.13&&w.y<6.3&&w.z<1.&&w.z>-uLen;}
void mainImage(const in vec4 c,const in vec2 uv,const in float depth,out vec4 o){vec2 e=uv-.5,ca=e*dot(e,e)*.0085;vec2 vel=vec2(0.);
if(uSpd>.02&&depth<.99999){vec3 w=wpos(uv,depth);if(!tr(w)){vec3 q=w;q.z-=uSpd;q.x+=bd(q.z)-bd(w.z);vec4 s=uVP*vec4(q,1.);if(s.w>.2){vel=s.xy/s.w*.5+.5-uv;float l=length(vel);vel*=min(1.,.055/max(l,1e-5));}}}
if(dot(vel,vel)<2e-7){o=vec4(texture2D(inputBuffer,uv+ca).r,c.g,texture2D(inputBuffer,uv-ca).b,1.);return;}
float j=fract(sin(dot(uv+uSeed,vec2(12.9898,78.233)))*43758.5);vec3 a=vec3(0.);float n=0.;for(int i=0;i<${n};i++){vec2 p=clamp(uv+vel*((float(i)+j)/float(${n})-.5),vec2(.001),vec2(.999));if(tr(wpos(p,readDepth(p))))continue;a+=vec3(texture2D(inputBuffer,p+ca).r,texture2D(inputBuffer,p).g,texture2D(inputBuffer,p-ca).b);n+=1.;}
o=n>0.?vec4(a/n,1.):c;}`,{attributes:EffectAttribute.DEPTH|EffectAttribute.CONVOLUTION,blendFunction:BlendFunction.SET,uniforms:new Map([['uInv',U(new THREE.Matrix4())],['uVP',U(new THREE.Matrix4())],['uSpd',U(0)],['uLen',U(170)],['uBend',U(0)],['uSeed',U(0)]])})}
 set(cam,v,len){const u=this.uniforms;cam.updateMatrixWorld();u.get('uVP').value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);u.get('uInv').value.copy(u.get('uVP').value).invert();u.get('uSpd').value=v*.0115;u.get('uLen').value=len;u.get('uBend').value=env.uB.value;u.get('uSeed').value=(performance.now()*.0007)%1}}
// After tone mapping: split-tone grade, fine grain, a faint sun flare with dust on the glass, soft corners
export class Film extends Effect{constructor(){super('Film',`uniform vec2 uSun;uniform float uFl,uSeed,uAsp;uniform vec3 uTint;uniform float uN;
float hf(vec2 p){return fract(sin(dot(p,vec2(41.7,289.3)))*45758.5453);}
void mainImage(const in vec4 c,const in vec2 uv,out vec4 o){vec3 v=c.rgb;float l=dot(v,vec3(.2126,.7152,.0722));
v=mix(vec3(l),v,1.09);v+=(1.-smoothstep(0.,.45,l))*mix(vec3(-.004,.002,.012),vec3(-.004,.003,.02),uN)+smoothstep(.5,1.,l)*vec3(.018,.008,-.014);v=mix(v,v*v*(3.-2.*v),.24);
if(uFl>.01){vec2 a=vec2(uAsp,1.),d=(uSun-.5);float f=0.;vec3 g=vec3(0.);for(int i=0;i<4;i++){float k=1.-float(i)*.62;vec2 q=(uv-.5-d*k*(i==0?1.:-.55-.35*float(i)))*a;float r=length(q),s=.035+.028*float(i);g+=(smoothstep(s,s*.72,r)*.045+exp(-r*26.)*(i==0?.35:0.))*mix(vec3(1.,.75,.45),vec3(.45,.7,1.),float(i)*.33);}
vec2 cell=floor(uv*a*34.),fr=fract(uv*a*34.)-.5;float h=hf(cell);float dst=step(.9,h)*smoothstep(.3*h,.05,length(fr+vec2(hf(cell+3.)-.5,hf(cell+7.)-.5)*.5));v+=(g+dst*.1*exp(-length((uv-uSun)*a)*2.6))*uFl*uTint;}
float gr=hf(uv*vec2(1123.,877.)+uSeed)+hf(uv*vec2(713.,991.)-uSeed)-1.;v+=gr*mix(.009,.007,l);vec2 e=uv-.5;v*=1.-dot(e,e)*.42;o=vec4(clamp(v,0.,1.),c.a);}`,{blendFunction:BlendFunction.SET,uniforms:new Map([['uSun',U(new THREE.Vector2())],['uFl',U(0)],['uSeed',U(0)],['uAsp',U(1.6)],['uTint',U(new THREE.Color())],['uN',U(1)]])})}}
