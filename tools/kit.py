# Tiny mesh kit: numpy meshes with colour, material code and ray-traced ambient light. Units metres, y up.
import numpy as np, json, math, mapbox_earcut as ec
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
MATTE,SATIN,STEEL,GALV,GLOSS,LAMP,LED,RED,GREEN,RUST,FRONT,WOOD,CONC,BRICK=range(14)
def hexc(h):
    return np.array([(h>>16)&255,(h>>8)&255,h&255],float)/255
class M:
    def __init__(s,P=None,N=None,C=None,K=None,I=None,U=None):
        z=np.zeros;s.P=z((0,3)) if P is None else np.asarray(P,float);n=len(s.P);s.N=z((n,3)) if N is None else np.asarray(N,float);s.C=np.ones((n,3)) if C is None else np.asarray(C,float);s.K=z(n,int) if K is None else np.asarray(K,int);s.I=z((0,3),int) if I is None else np.asarray(I,int).reshape(-1,3);s.U=z((n,2)) if U is None else np.asarray(U,float);s.A=np.ones(n)
    def copy(s):
        m=M(s.P.copy(),s.N.copy(),s.C.copy(),s.K.copy(),s.I.copy(),s.U.copy());m.A=s.A.copy();return m
    def paint(s,c,k=None):
        s.C[:]=hexc(c) if isinstance(c,int) else c
        if k is not None:s.K[:]=k
        return s
    def move(s,x=0,y=0,z=0): s.P=s.P+[x,y,z];return s
    def scale(s,x,y=None,z=None):
        y=x if y is None else y;z=x if z is None else z;s.P=s.P*[x,y,z];s.N=s.N/[x,y,z];s.N/=np.linalg.norm(s.N,axis=1,keepdims=True)+1e-12
        if x*y*z<0:s.I=s.I[:,[0,2,1]]
        return s
    def rot(s,ax,a):
        c,q=math.cos(a),math.sin(a);R={'x':[[1,0,0],[0,c,-q],[0,q,c]],'y':[[c,0,q],[0,1,0],[-q,0,c]],'z':[[c,-q,0],[q,c,0],[0,0,1]]}[ax];R=np.array(R);s.P=s.P@R.T;s.N=s.N@R.T;return s
    def flip(s): s.N=-s.N;s.I=s.I[:,[0,2,1]];return s
def join(L):
    L=[m for m in L if m is not None and len(m.P)];
    if not L:return M()
    o=np.cumsum([0]+[len(m.P) for m in L[:-1]]);r=M(np.concatenate([m.P for m in L]),np.concatenate([m.N for m in L]),np.concatenate([m.C for m in L]),np.concatenate([m.K for m in L]),np.concatenate([m.I+q for m,q in zip(L,o)]),np.concatenate([m.U for m in L]));r.A=np.concatenate([m.A for m in L]);return r
def box(w,h,d,x=0,y=0,z=0,b=.012,c=0x888888,k=MATTE,skip=''):
    """chamfered box with face-weighted normals; skip faces e.g. '-y'"""
    H=np.array([w,h,d])/2;b=min(b,*(H*.49));P=[];N=[];I=[];idx={}
    for ax in range(3):
        for sg in(-1,1):
            for a in(-1,1):
                for e in(-1,1):
                    u=(ax+1)%3;v=(ax+2)%3;p=np.zeros(3);p[ax]=sg*H[ax];p[u]=a*(H[u]-b);p[v]=e*(H[v]-b);n=np.zeros(3);n[ax]=sg;idx[ax,sg,a,e]=len(P);P.append(p);N.append(n)
    sk={(dict(x=0,y=1,z=2)[t[1]],1 if t[0]=='+' else -1) for t in skip.split()}
    def quad(a,b_,c_,d_):
        n=np.cross(P[b_]-P[a],P[c_]-P[a]);m=N[a]+N[b_]+N[c_]+N[d_]
        I.extend([(a,b_,c_),(a,c_,d_)] if n@m>0 else [(a,c_,b_),(a,d_,c_)])
    for ax in range(3):
        for sg in(-1,1):
            if (ax,sg) not in sk: quad(*[idx[ax,sg,a,e] for a,e in((-1,-1),(1,-1),(1,1),(-1,1))])
    if b>.0005:
        for ax in range(3):
            u=(ax+1)%3;v=(ax+2)%3
            for su in(-1,1):
                for sv in(-1,1):
                    if (u,su) in sk or (v,sv) in sk: continue
                    quad(idx[u,su,sv,-1],idx[u,su,sv,1],idx[v,sv,1,su],idx[v,sv,-1,su])
        if len(sk)==0:
            for sx in(-1,1):
                for sy in(-1,1):
                    for sz in(-1,1):
                        a,b_,c_=idx[0,sx,sy,sz],idx[1,sy,sz,sx],idx[2,sz,sx,sy];n=np.cross(P[b_]-P[a],P[c_]-P[a]);I.append((a,b_,c_) if n@(N[a]+N[b_]+N[c_])>0 else (a,c_,b_))
    m=M(np.array(P)+[x,y,z],N,None,None,I);return m.paint(c,k)
def lathe(prof,n=16,c=0x888888,k=MATTE,axis='y',smooth=True,cap=True):
    """prof: list of (r,h)"""
    prof=np.array(prof,float);t=np.linspace(0,2*np.pi,n+1);P=[];N=[];I=[]
    for i in range(len(prof)-1):
        (r0,h0),(r1,h1)=prof[i],prof[i+1];nr,nh=h1-h0,r0-r1;l=math.hypot(nr,nh) or 1;nr/=l;nh/=l;o=len(P)
        for a in t:
            ca,sa=math.cos(a),math.sin(a);P+= [(r0*ca,h0,r0*sa),(r1*ca,h1,r1*sa)];N+=[(nr*ca,nh,nr*sa)]*2
        for j in range(n):
            a=o+2*j;I+=[(a,a+1,a+2),(a+1,a+3,a+2)]
    m=M(P,N,None,None,I)
    d=np.einsum('ij,ij->i',np.cross(m.P[m.I[:,1]]-m.P[m.I[:,0]],m.P[m.I[:,2]]-m.P[m.I[:,0]]),m.N[m.I[:,0]]);b=d<0;m.I[b]=m.I[b][:,[0,2,1]];m.I=m.I[np.abs(d)>1e-14]
    if axis=='x':m.rot('z',-math.pi/2)
    if axis=='z':m.rot('x',math.pi/2)
    return m.paint(c,k)
def cyl(r,h,x=0,y=0,z=0,n=14,axis='y',c=0x888888,k=MATTE,ch=None):
    ch=min(r,h/2)*.18 if ch is None else ch;return lathe([(0,-h/2),(r-ch,-h/2),(r,-h/2+ch),(r,h/2-ch),(r-ch,h/2),(0,h/2)],n,c,k,axis).move(x,y,z)
def tube(a,b,r,n=8,c=0x888888,k=MATTE,cap=False):
    a=np.array(a,float);b=np.array(b,float);d=b-a;L=np.linalg.norm(d);d/=L;m=lathe([(0,0),(r,0),(r,L),(0,L)] if cap else [(r,0),(r,L)],n,c,k);u=np.cross([0,1,0],d);s=np.linalg.norm(u);
    if s>1e-6:
        u/=s;ca=d[1];K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]);R=np.eye(3)+K*s+K@K*(1-ca);m.P=m.P@R.T;m.N=m.N@R.T
    elif d[1]<0:m.rot('x',math.pi)
    return m.move(*a)
def bar(a,b,w,h,c=0x888888,k=MATTE,up=(0,1,0),bv=.004):
    """rectangular beam from a to b"""
    a=np.array(a,float);b=np.array(b,float);d=b-a;L=np.linalg.norm(d);d/=L;m=box(w,h,L,0,0,L/2,bv,c,k);u=np.array(up,float);x=np.cross(u,d);n=np.linalg.norm(x);x=x/n if n>1e-6 else np.array([1.,0,0]);y=np.cross(d,x);R=np.stack([x,y,d],1);m.P=m.P@R.T;m.N=m.N@R.T;return m.move(*a)
def rr(x,y,w,h,r,n=6):
    """rounded rectangle outline, ccw"""
    o=[]
    for cx,cy,a in((x+w-r,y+r,-90),(x+w-r,y+h-r,0),(x+r,y+h-r,90),(x+r,y+r,180)):
        for i in range(n+1):
            t=math.radians(a+90*i/n);o.append((cx+r*math.cos(t),cy+r*math.sin(t)))
    return np.array(o)
def poly(outer,holes=()):
    V=np.concatenate([outer]+list(holes)).astype(np.float64);e=np.cumsum([len(outer)]+[len(h) for h in holes]).astype(np.uint32);return V,np.array(ec.triangulate_float64(V,e)).reshape(-1,3).astype(int)
def plate(outer,holes=(),c=0xffffff,k=MATTE):
    """flat plate in xy, facing +z"""
    V,I=poly(outer,holes);P=np.c_[V,np.zeros(len(V))];a=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])[:,2]<0;I[a]=I[a][:,[0,2,1]];return M(P,np.tile([0,0,1.],(len(P),1)),None,None,I,V.copy()).paint(c,k)
def rim(loop,d0,d1,inward,c=0x111111,k=MATTE,sm=True):
    """side walls along a closed outline, between z=d0 and d1; inward=normals face the inside of the loop"""
    n=len(loop);nx=np.roll(loop,-1,0);e=nx-loop;nn=np.c_[e[:,1],-e[:,0]];nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12;a=np.sum(loop[:,0]*nx[:,1]-nx[:,0]*loop[:,1])
    if a<0:nn=-nn
    if inward:nn=-nn
    P=[];N=[];I=[]
    for i in range(n):
        j=(i+1)%n
        n0=nn[i]+nn[i-1];n1=nn[i]+nn[j]
        f=lambda q:q/ (np.linalg.norm(q)+1e-12)
        n0=f(n0) if sm and nn[i]@nn[i-1]>.8 else nn[i];n1=f(n1) if sm and nn[i]@nn[j]>.8 else nn[i];o=len(P)
        P+=[(*loop[i],d0),(*loop[j],d0),(*loop[j],d1),(*loop[i],d1)];N+=[(*n0,0),(*n1,0),(*n1,0),(*n0,0)];g=np.cross(np.subtract(P[o+1],P[o]),np.subtract(P[o+2],P[o]));I+=[(o,o+1,o+2),(o,o+2,o+3)] if g@np.array(N[o])>0 else [(o,o+2,o+1),(o,o+3,o+2)]
    return M(P,N,None,None,I).paint(c,k)
def slab(outer,holes,d,c,k=MATTE,edge=None):
    """plate with thickness d behind the face (z from -d to 0) and visible edges"""
    return join([plate(outer,holes,c,k)]+[rim(h,-d,0,True,edge if edge is not None else c,k) for h in holes]+[rim(outer,-d,0,False,edge if edge is not None else c,k)])
# ---------- light
def scene(L):
    s=rs.EmbreeScene()
    for m in L:
        if len(m.I):TriangleMesh(s,m.P[m.I].astype(np.float32))
    return s
_r=np.random.default_rng(7)
def hemi(n):
    i=np.arange(n)+.5;r=np.sqrt(i/n);t=i*2.39996323;return np.c_[r*np.cos(t),r*np.sin(t),np.sqrt(1-r*r)]
def basis(N):
    s=np.where(N[:,2:3]>=0,1.,-1.);a=-1/(s+N[:,2:3]);b=N[:,0:1]*N[:,1:2]*a;return np.c_[1+s*N[:,0:1]**2*a,s*b,-s*N[:,0:1]],np.c_[b,s+N[:,1:2]**2*a,-N[:,1:2]]
def visib(S,P,N,rays=128,ground=0.,gal=.22,up=True,lat=None):
    """light from an even sky, plus some bounce from the ground below; 1 = open sky above a flat face"""
    H=hemi(rays);T,B=basis(N);O=np.zeros(len(P))
    for a in range(0,len(P),40000):
        p,n,t,b=[x[a:a+40000] for x in(P,N,T,B)];m=len(p);an=_r.random(m)*6.283;ca,sa=np.cos(an)[:,None],np.sin(an)[:,None];x=H[None,:,0]*ca-H[None,:,1]*sa;y=H[None,:,0]*sa+H[None,:,1]*ca
        D=x[...,None]*t[:,None]+y[...,None]*b[:,None]+H[None,:,2,None]*n[:,None];o=np.repeat(p+n*.004,rays,0);d=D.reshape(-1,3).astype(np.float32);h=S.run(o.astype(np.float32),d,query='OCCLUDED')
        miss=np.asarray(h).reshape(m,rays)<0;w=np.where(D[...,1]>0,1.,gal);O[a:a+40000]=(miss*w).mean(1)
    return O
def light(m,S,rays=128,gal=.22):
    """per-vertex sky light, sampled a little inside each triangle so corners do not leak"""
    I=m.I;acc=np.zeros(len(m.P));wt=np.zeros(len(m.P));T=m.P[I];Nn=m.N[I];ar=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1)+1e-9
    for c in range(3):
        w=np.full(3,.13);w[c]=.74;p=(T*w[None,:,None]).sum(1);n=Nn[:,c];v=visib(S,p,n,rays,gal=gal);np.add.at(acc,I[:,c],v*ar);np.add.at(wt,I[:,c],ar)
    m.A=acc/np.maximum(wt,1e-12);return m
def subdiv(m,L):
    """split long edges so that shadows can vary along large faces"""
    while True:
        T=m.P[m.I];e=np.stack([np.linalg.norm(T[:,(i+1)%3]-T[:,i],axis=1) for i in range(3)],1);w=e.argmax(1);b=e.max(1)>L
        if not b.any():return m
        ed={};P=[];N=[];C=[];K=[];U=[];I=[];n0=len(m.P)
        E=[]
        for t in range(len(m.I)):
            if b[t]:
                a,c=m.I[t,w[t]],m.I[t,(w[t]+1)%3];E.append((min(a,c),max(a,c)))
        for q in set(E):
            a,c=q;ed[q]=n0+len(P);P.append((m.P[a]+m.P[c])/2);v=m.N[a]+m.N[c];N.append(v/(np.linalg.norm(v)+1e-12));C.append((m.C[a]+m.C[c])/2);K.append(m.K[a]);U.append((m.U[a]+m.U[c])/2)
        for t in m.I:
            h=[ed.get((min(t[i],t[(i+1)%3]),max(t[i],t[(i+1)%3]))) for i in range(3)];k=sum(x is not None for x in h)
            if k==0:I.append(t)
            elif k==1:
                i=[j for j in range(3) if h[j] is not None][0];I+=[(t[i],h[i],t[(i+2)%3]),(h[i],t[(i+1)%3],t[(i+2)%3])]
            elif k==2:
                i=[j for j in range(3) if h[j] is None][0];a,b_,c=t[i],t[(i+1)%3],t[(i+2)%3];p,q=h[(i+1)%3],h[(i+2)%3];I+=[(p,c,q),(a,b_,p),(a,p,q)]
            else:I+=[(t[0],h[0],h[2]),(h[0],t[1],h[1]),(h[2],h[1],t[2]),(h[0],h[1],h[2])]
        m=M(np.r_[m.P,P],np.r_[m.N,N],np.r_[m.C,C],np.r_[m.K,K],I,np.r_[m.U,U])
def weld(m):
    q=np.round(np.c_[m.P*2000,m.N*60,m.C*255,m.K[:,None],m.U*4000,m.A[:,None]*127]).astype(np.int64);_,f,i=np.unique(q,axis=0,return_index=True,return_inverse=True);i=i.reshape(-1);r=M(m.P[f],m.N[f],m.C[f],m.K[f],i[m.I],m.U[f]);r.A=m.A[f];g=(r.I[:,0]!=r.I[:,1])&(r.I[:,1]!=r.I[:,2])&(r.I[:,0]!=r.I[:,2]);r.I=r.I[g];r.keep=g;return r
class Pack:
    """binary container read by assets.js"""
    def __init__(s): s.h={};s.b=bytearray()
    def add(s,name,m,uv=False,body=0,**meta):
        m=weld(m);meta=dict(meta,**({'body':int(m.keep[:body].sum())*3} if body else {}));n=len(m.P);lo=m.P.min(0);hi=m.P.max(0);sc=float(max((hi-lo).max()/2,1e-6));ce=(lo+hi)/2;q=np.zeros((n,4),'<i2');q[:,:3]=np.round((m.P-ce)/sc*32767);nn=np.zeros((n,4),'i1');nn[:,:3]=np.round(m.N/(np.linalg.norm(m.N,axis=1,keepdims=True)+1e-9)*127);nn[:,3]=m.K;c=np.zeros((n,4),'u1');c[:,:3]=np.round(np.clip(m.C,0,1)*255);c[:,3]=np.round(np.clip(m.A,0,1)*255);ix=m.I.reshape(-1).astype('<u2' if n<65536 else '<u4')
        def put(a):
            while len(s.b)%4:s.b.append(0)
            o=len(s.b);s.b.extend(a.tobytes());return o
        e=dict(n=n,i=len(ix),c=[round(float(x),5) for x in ce],s=round(sc,6),p=put(q),nr=put(nn),co=put(c),ix=put(ix),w=ix.dtype.itemsize,**meta)
        if uv:e['uv']=put(m.U.astype('<f4'))
        s.h[name]=e;print(f'  {name}: {n} verts {len(ix)//3} tris')
    def save(s,f):
        import gzip
        h=json.dumps(s.h,separators=(',',':')).encode();h+=b' '*((-len(h)-8)%4);d=b'ABF1'+len(h).to_bytes(4,'little')+h+bytes(s.b);g=gzip.compress(d,9);open(f,'wb').write(g);print(f,len(d)//1024,'KB, compressed',len(g)//1024,'KB')
