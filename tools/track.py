import sys,os;sys.path[:0]=['/home/claude/bake','/home/claude/src']
from kit import *;from tex import one,lin,srgb,Z;import cv2;from PIL import Image
n=2048;TX,TZ=4.5,4.8;rng=np.random.default_rng(3)
# --- one fastening: ribbed plate, rail clip, bolts, one each side of the rail
def fast():
    L=[box(.36,.028,.17,0,.014,0,.006,0x4a4a48,SATIN),box(.17,.012,.16,0,.032,0,.003,0x1c1d1f)]
    for s in(-1,1):
        L+=[cyl(.021,.05,s*.135,.05,0,14,c=0x5a3a28,k=RUST),cyl(.034,.012,s*.135,.034,0,16,c=0x55483e),box(.05,.03,.12,s*.155,.03,0,.01,0x3b3f44)]
        for q in(-1,1):
            p=[(s*.135,.05,0),(s*.12,.056,q*.045),(s*.155,.052,q*.062),(s*.165,.04,q*.03)];L+=[tube(a,b,.0085,8,0x5d4636,cap=True) for a,b in zip(p,p[1:])];L.append(tube((s*.12,.056,q*.045),(s*.075,.05,q*.03),.0085,8,0x5d4636,cap=True))
    return join(L)
def sleeper():
    # B70 shape: slightly narrower in the middle, sloped edges
    P=[];xs=[-1.3,-1.26,-.95,-.5,-.25,.25,.5,.95,1.26,1.3];hw=[.12,.135,.15,.14,.112,.112,.14,.15,.135,.12];ht=[-.06,-.004,.0,.0,-.03,-.03,.0,.0,-.004,-.06];prof=lambda w,h:[(-w-.05,h-.2),(-w-.012,h-.02),(-w+.012,h),(w-.012,h),(w+.012,h-.02),(w+.05,h-.2)]
    I=[]
    for x,w,h in zip(xs,hw,ht):P+=[(x,y,z) for z,y in prof(w,h)]
    m=6
    for i in range(len(xs)-1):
        for j in range(m-1):a=i*m+j;I+=[(a,a+1,a+m),(a+1,a+m+1,a+m)]
    return M(P,np.tile([0,1.,0],(len(P),1)),None,None,I).paint(0xa8a49a,CONC)
s0=sleeper();f0=fast();L=[]
for i in range(-1,10):
    z=(i+.5)*.6-TZ/2+ (rng.random()-.5)*.012*(1 if 0<=i<8 else 0);L.append(s0.copy().move(0,.015,z))
    for x in(-.78,.78):L.append(f0.copy().move(x,.012,z))
G=join(L);S=scene([G])
u=(np.arange(n)+.5)/n;X,Zz=np.meshgrid((u-.5)*TX,(u-.5)*TZ)
o=np.c_[X.ravel(),np.full(n*n,1.),Zz.ravel()].astype(np.float32);d=np.tile(np.float32([0,-1,0]),(n*n,1));r=S.run(o,d,output=True);hit=r['primID']>=0;h=np.where(hit,1-r['tfar'],-1).reshape(n,n);T=G.P[G.I];fn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;fn[fn[:,1]<0]*=-1
pid=np.where(hit,r['primID'],0);tn=fn[pid].reshape(n,n,3);tc=G.C[G.I[:,0]][pid].reshape(n,n,3);tk=G.K[G.I[:,0]][pid].reshape(n,n)
# --- gravel photo, 1.5 m tile (x: 3 per 4.5 m, z: 3.2 -> use 1.5/1.6)
g='ambientcg-materials-gravel-2/Gravel022/1K-JPG';px=n//3
def rep(k):
    a=one(Z+g,k,1024);b=cv2.resize(a,(px+1,int(round(n/3))+1),interpolation=cv2.INTER_AREA);
    b=cv2.resize(a,(n//3+(n%3>0),n//3+(n%3>0)),interpolation=cv2.INTER_AREA);return cv2.resize(np.tile(b,(3,3,1)),(n,n),interpolation=cv2.INTER_AREA)
gc=lin(rep('Color'));ga=rep('AmbientOcclusion')[...,:1]/255;gn=rep('NormalGL')/127.5-1;gh=rep('Displacement')[...,0]/255
def nz(cx,cy,o=4):
    a=np.zeros((n,n),np.float32)
    for k in range(o):
        q=rng.random((cy*2**k,cx*2**k)).astype(np.float32);q=np.pad(q,2,mode='wrap');s=n/(cx*2**k);yy=(np.arange(n)+.5)/n*cy*2**k-.5+2;xx=(np.arange(n)+.5)/n*cx*2**k-.5+2;a+=cv2.remap(q,np.tile(xx.astype(np.float32),(n,1)),np.tile(yy.astype(np.float32)[:,None],(1,n)),cv2.INTER_CUBIC)/2**k
    return (a-a.min())/(a.max()-a.min())
blob=nz(5,5);hg=(gh-gh.mean())*.075-.012+(blob-.5)*.05+.018*np.clip((np.abs(X)-1.0)/.4,0,1)
top=h>hg;H=np.where(top,h,hg);
# stones lit by photo relief
l=gc@np.array([.2126,.7152,.0722]);gcol=(gc*.45+l[...,None]*.55);gcol*=.17/gcol.mean();ax=np.abs(np.abs(X)-.78);rust=np.exp(-(ax/.24)**2)*(.35+.75*nz(9,9));oil=np.exp(-(X/.3)**2)*.25*nz(6,6)
gcol=gcol*(1-rust[...,None]*.62)+np.array([.105,.058,.034])*(gcol/.17)*rust[...,None]*.62;gcol*=1-oil[...,None]
con=lin(cv2.resize(cv2.imread('/home/claude/src/zu/ambientcg-materials-concrete/Concrete014/1K-JPG/Concrete014_1K-JPG_Color.jpg')[...,::-1].astype(np.float32),(n,n)));con/=con.mean()
sc=lin(tc*255)*(.55+.45*con)*np.where(tk==CONC,.78,1)[...,None];sr=(np.exp(-(ax/.17)**2)*(.3+.8*nz(12,12)))[...,None]*(tk==CONC)[...,None];sc=sc*(1-sr*.6)+np.array([.13,.068,.036])*sr*.6;sc*=(.72+.4*nz(16,16))[...,None]
col=np.where(top[...,None],sc,gcol)
# occlusion from the height field: small and medium radius
def pad(a,p):return np.pad(a,p,mode='wrap')
def blur(a,s):p=int(s*3)+1;return cv2.GaussianBlur(pad(a,p).astype(np.float32),(0,0),s)[p:-p,p:-p]
ppm=n/TX;ao=np.ones((n,n))
for r_,k in((.012,9),(.035,5.5),(.09,2.6)):ao*=1/(1+np.clip(blur(H,r_*ppm)-H,0,None)*k*3.2/ (r_/.035)**.35)
ao=np.clip(ao*np.where(top,1,ga[...,0]**1.15),0,1)
# normals: geometry on sleepers/clips, photo + large relief on gravel
e=blur(H,1.2);dx=(np.roll(e,-1,1)-np.roll(e,1,1))/(2*TX/n);dz=(np.roll(e,-1,0)-np.roll(e,1,0))/(2*TZ/n)
Nx=np.where(top,tn[...,0]-dx*.35,gn[...,0]*1.1-dx*.35);Nz=np.where(top,tn[...,2]-dz*.35,-gn[...,1]*1.1-dz*.35);cx=(con[...,0]-1);Nx+=np.where(top,cx*.12,0)
q=np.sqrt(np.clip(1+Nx**2+Nz**2,1,9));Nx,Nz=Nx/q,Nz/q
C_=np.clip(srgb(col*(.35+.65*ao[...,None])),0,255);N_=np.dstack([Nx*127.5+127.5,Nz*127.5+127.5,ao*255]).clip(0,255)
for s,t in((2048,''),(1024,'_s')):
    f=lambda a:Image.fromarray(cv2.resize(a.astype(np.float32),(s,s),interpolation=cv2.INTER_AREA).round().astype(np.uint8))
    f(C_).save(f'web/track_c{t}.jpg',quality=80 if s>1024 else 84,subsampling=0);f(N_).save(f'web/track_n{t}.jpg',quality=78 if s>1024 else 82,subsampling=0);print(s,os.path.getsize(f'web/track_c{t}.jpg')//1024,os.path.getsize(f'web/track_n{t}.jpg')//1024,'KB')
sh=np.clip(.45+.75*(Nx*.5+Nz*.35+np.sqrt(np.clip(1-Nx**2-Nz**2,0,1))*.55),0,1.6)
P=np.concatenate([C_,np.clip(srgb(col*sh[...,None]*1.6*ao[...,None]),0,255)],1);Image.fromarray(P.astype(np.uint8)).resize((1800,900)).save('/tmp/track.png')
