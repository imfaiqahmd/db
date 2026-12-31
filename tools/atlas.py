import json,os,sys,numpy as np,cv2
from PIL import Image
R=[('oak',8),('oak2',8),('ash',8),('asp2',8),('fir0',8),('fir1',8)]
S_=[[('sl0',2),('sl1',2),('sl2',2),('sb0',2)],[('sb1',2),('ot0',2),('ot1',2),('s20',1),('nt0',1)]]
H={'oak':15,'oak2':12.5,'ash':13.5,'asp2':17,'fir0':19,'fir1':18}
def rd(f):return np.asarray(Image.open(f)).astype(np.float32)
def load(n,v):
    a=rd(f'out/{n}_a{v}.png');no=rd(f'out/{n}_n{v}.png')[...,:3];o=rd(f'out/{n}_o{v}.png');o=o[...,0] if o.ndim==3 else o;al=a[...,3]/255;c=a[...,:3]
    if n[:2] in('gr','nt','sb'):
        k=np.clip((c.max(2)-20)/16,0,1);k=cv2.GaussianBlur(k,(0,0),.6);al=al*np.clip(k*1.6-.2,0,1)
    return c,no,o/255,al
def fill(c,al):
    """spread colour outwards so that small mip levels keep clean edges"""
    w=(al>.35).astype(np.float32)*al+1e-6;C=c*w[...,None];W=w.copy();out=c.copy();done=al>.35
    for s in(1.5,4,10,30):
        b=cv2.GaussianBlur(C,(0,0),s);q=cv2.GaussianBlur(W,(0,0),s);m=(~done)&(q>1e-3);out[m]=(b/np.maximum(q,1e-9)[...,None])[m];done|=m
    out[~done]=(C.reshape(-1,C.shape[-1]).sum(0)/W.sum());return out
def species(n,views,meta,cw,ch,tag=None,h=None):
    D=[load(n,v) for v in range(views)];hh,ww=D[0][3].shape;al=np.max([d[3] for d in D],0);ys,xs=np.nonzero(al>.2);y0=max(ys.min()-3,0);y1=min(ys.max()+2,hh);hw=int(max(abs(xs-ww/2).max()+3,8));hw=min(hw,ww//2);j=json.load(open(f'out/{n}.json'));mx=j['w']/ww;my=j['h']/hh
    W,Hh=2*hw*mx,(y1-y0)*my;base=(hh-y1)*my;s=(h/Hh) if h else 1;meta[tag or n]=[round(W*s,3),round(Hh*s,3),views];out=[]
    for c,no,o,a in D:
        x0=ww//2-hw;q=[x[y0:y1,x0:x0+2*hw] for x in(c,no,o,a)];pw,ph=cw-4,ch-4
        q=[cv2.resize(x,(pw,ph),interpolation=cv2.INTER_AREA if x.shape[1]>pw else cv2.INTER_LINEAR) for x in q];c,no,o,a=q
        lit=c*(.42+.58*np.clip(o,0,1)[...,None]**.8)
        if n.startswith('asp2l'):lit=lit*np.array([.52,.86,.75])
        if n[:2]=='sb':lit=np.clip(lit*np.array([2.1,2.35,1.75])+np.array([6,9,3]),0,255)
        col=fill(lit,a);nn=fill(no,a);C=np.zeros((ch,cw,3),np.float32);N=np.zeros((ch,cw,3),np.float32);p=lambda x:cv2.copyMakeBorder(x,2,2,2,2,cv2.BORDER_REPLICATE);C[:]=p(col);nb=p(nn);N[...,0]=nb[...,0];N[...,1]=nb[...,1];N[...,2]=cv2.copyMakeBorder(a,2,2,2,2,cv2.BORDER_CONSTANT,value=0)*255;out.append((C,N))
    return out
J={}
for season in('s','w'):
    for u,t in((384,''),(256,'_s')):
        A=np.zeros((9*u,8*u,3),np.float32);B=A.copy();cells={}
        def put(r,c,L,w=1):
            for i,(C,N) in enumerate(L):A[r*u:(r+1)*u,(c+i*w)*u:(c+i*w+w)*u]=C;B[r*u:(r+1)*u,(c+i*w)*u:(c+i*w+w)*u]=N
        for r,(n,v) in enumerate(R):
            f=n if n[:3]=='fir' else n+('l' if season=='s' else 'b');put(r,0,species(f,v,J,u,u,n+('' if n[:3]=='fir' else season),H[n]));cells[n]=(r,0)
        for r,row in enumerate(S_):
            c=0
            for n,v in row:put(6+r,c,species(n,v,J,u,u));cells[n]=(6+r,c);c+=v
        for i in range(4):put(8,i*2,species(f'gr{i}',1,J,u*2,u),2);cells[f'gr{i}']=(8,i*2)
        f=lambda a:Image.fromarray(a.clip(0,255).round().astype(np.uint8));f(A).save(f'web/veg_{season}_c{t}.jpg',quality=80,subsampling=0);f(B).save(f'web/veg_{season}_n{t}.jpg',quality=76,subsampling=0);print(season,u,A.shape,os.path.getsize(f'web/veg_{season}_c{t}.jpg')//1024,os.path.getsize(f'web/veg_{season}_n{t}.jpg')//1024,'KB')
        J['cells']=cells
json.dump(J,open('web/veg.json','w'),separators=(',',':'));print(J)
a=Image.open('web/veg_w_c_s.jpg');b=Image.open('web/veg_w_n_s.jpg');m=b.split()[2];bg=Image.new('RGB',a.size,(150,165,185));bg.paste(a,(0,0),m);bg.resize((1024,1152)).save('/tmp/atlas.png')
