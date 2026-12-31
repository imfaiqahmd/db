import sys,glob,os,json,numpy as np;sys.path.insert(0,'/home/claude/bake')
from hdr import read;from PIL import Image;import cv2
Z='/home/claude/src/zu/polyhaven-hdris-pure-skies/'
import subprocess
S={'night':'kloppenheim_02','dusk':'qwantani_dusk_2','duskc':'qwantani_dusk_1','set':'qwantani_sunrise','setc':'industrial_sunset','setp':'belfast_sunset','low':'syferfontein_6d_clear','lowc':'drackenstein_quarry','mid':'syferfontein_18d_clear','midc':'kloppenheim_06','high':'kloofendal_43d_clear','highc':'kloofendal_48d_partly_cloudy','grey':'overcast_soil','grey2':'kloofendal_overcast'}
P=[f'{v}_puresky/{v}_puresky_2k.hdr' for v in S.values()]
sys.path.insert(0,'/home/claude/src');from pv import get;get('polyhaven-hdris-pure-skies',P)
os.makedirs('sky',exist_ok=True);J={}
for k,v in S.items():
    a=read(f'{Z}{v}_puresky/{v}_puresky_2k.hdr');H,W=a.shape[:2];lum=lambda c:c@np.array([.2126,.7152,.0722],np.float32);u=a[:H//2+6];l=lum(u);med=float(np.median(l))
    q=l>=np.percentile(l,99.97);y,x=np.nonzero(q);w=l[q];an=x/W*2*np.pi;az=float(np.arctan2((np.sin(an)*w).sum(),(np.cos(an)*w).sum()));el=float(90-(y*w).sum()/w.sum()/H*180)
    u=u/med  # median sky = 1
    N=512;ev=(np.arange(N)+.5)/N;elv=(1-ev)**1.6*90;ys=np.clip((90-elv)/180*H-.5,0,H//2+4).astype(np.float32);xs=np.arange(W,dtype=np.float32)
    mp=cv2.remap(np.concatenate([u,u[:,:8]],1),np.tile(xs,(N,1)),np.tile(ys[:,None],(1,W)),cv2.INTER_AREA if 0 else cv2.INTER_LINEAR)
    R=6.0;enc=np.sqrt(np.clip(mp/R,0,1));Image.fromarray((enc*255+.5).astype(np.uint8)).save(f'sky/{k}.jpg',quality=86,subsampling=0)
    b=lambda e0,e1:[round(float(t),4) for t in np.clip(u,0,6)[int((90-e1)/180*H):max(int((90-e0)/180*H),1)].mean((0,1))]
    J[k]=dict(e=round(el,1),az=round(az,3),hor=b(1,7),mid=b(20,45),zen=b(55,90),abs=round(med,4));print(k,J[k],os.path.getsize(f'sky/{k}.jpg')//1024,'KB')
json.dump(J,open('sky/sky.json','w'))
