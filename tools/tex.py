import sys,os,glob,json,numpy as np;sys.path[:0]=['/home/claude/bake','/home/claude/src']
from PIL import Image;from pv import get as get_,files
def get(r,p):
    f=set(files(r));get_(r,[x for x in p if x in f])
import cv2
Z='/home/claude/src/zu/';L_='/home/claude/src/l_fps-buildings-env-kit/environment/ground-textures/ambientcg/'
get('ambientcg-materials-concrete',[f'Concrete014/1K-JPG/Concrete014_1K-JPG_{k}.jpg' for k in('Color','NormalGL','Roughness','AmbientOcclusion')])
get('ambientcg-materials-ground',[f'Ground015/1K-JPG/Ground015_1K-JPG_{k}.jpg' for k in('Color','NormalGL','Roughness','AmbientOcclusion')])
for q in('Facade018B','Facade020B','Facade018A','Facade020A'):get('ambientcg-materials-facade',[f'{q}/1K-JPG/{q}_1K-JPG_{k}.jpg' for k in('Color','NormalGL','Roughness','Emission')])
def lin(a):a=a/255.;return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def srgb(a):a=np.clip(a,0,1);return np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)*255
def one(d,k,n,gray=False):
    p=[f for f in glob.glob(d+'/*_'+k+'.jpg')]
    if not p:return None
    a=cv2.imread(p[0],cv2.IMREAD_COLOR)[...,::-1].astype(np.float32);return cv2.resize(a,(n,n),interpolation=cv2.INTER_AREA)
D=dict(concrete=(Z+'ambientcg-materials-concrete/Concrete014/1K-JPG',1),paving=(Z+'ambientcg-materials-paving-stones-5/PavingStones108/1K-JPG',.55),gravel=(Z+'ambientcg-materials-gravel-2/Gravel022/1K-JPG',.55),grass=(Z+'ambientcg-materials-grass/Grass001/1K-JPG',0),soil=(Z+'ambientcg-materials-ground/Ground015/1K-JPG',0),rust=(Z+'ambientcg-materials-rust/Rust004/1K-JPG',0),brick=(L_+'Bricks066_2K-JPG',.2),roof=(Z+'ambientcg-materials-roofing-tiles/RoofingTiles014A/1K-JPG',.8),asphalt=(L_+'Asphalt021_2K-JPG',1),metal=(L_+'Metal063_2K-JPG',1),snow=(Z+'ambientcg-materials-snow/Snow006/1K-JPG',1),dry=(Z+'ambientcg-materials-grass/Grass003/1K-JPG',0))
def layer(d,des,n):
    c=lin(one(d,'Color',n));ao=one(d,'AmbientOcclusion',n);c=c*(ao[...,:1]/255 if ao is not None else 1);l=c@np.array([.2126,.7152,.0722]);c=c*(1-des)+l[...,None]*des;c*=.3/l.mean();no=one(d,'NormalGL',n);r=one(d,'Roughness',n);nr=np.dstack([no[...,0],no[...,1],r[...,0] if r is not None else np.full((n,n),200.)]);return srgb(c),nr
if __name__=='__main__':
    n=512;C=[];N=[]
    for k,(d,des) in D.items():
        c,nr=layer(d,des,n);C.append(c);N.append(nr);print(k,c.mean((0,1)).round(),nr[...,2].mean().round())
    Image.fromarray(np.concatenate(C).round().astype(np.uint8)).save('web/mats_c.jpg',quality=80);Image.fromarray(np.concatenate(N).round().clip(0,255).astype(np.uint8)).save('web/mats_n.jpg',quality=74,subsampling=0)
    for f in('mats_c','mats_n'):print(f,os.path.getsize(f'web/{f}.jpg')//1024,'KB')
    Image.fromarray(np.concatenate([np.concatenate(C[i:i+6],1) for i in(0,6)]).astype(np.uint8)).resize((1536,512)).save('/tmp/mats.png')
