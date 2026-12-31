import sys;sys.path.insert(0,'/home/claude/bake')
from kit import *
PAINT,INT,HEADW,TAILR,SEAT,SCREEN,WHEEL,SIGN,GLASS,LEDP=24,25,26,27,28,29,30,18,22,31
pi=math.pi;PK=Pack()
KIND=[dict(id='high',cars=7,len=25,H=3.85,hw=1.45,wall=(1.0,3.02),nose=7.2,body=0xeef1f3,low=0xeef1f3,skirtc=0x8d959d,lowY=1.36,roof=0x9aa3ab,stripe=0xe03c31,sy=(1.46,1.66),seat=0x2c4a80,skirt=.42,doorc=0xeef1f3,band=1),
 dict(id='dd',cars=5,len=25,H=4.63,hw=1.4,wall=(.9,3.98),nose=1.7,body=0xe8781c,low=0x30363e,skirtc=0x30363e,lowY=1.02,roof=0x595f67,stripe=0xf2f2ee,sy=(2.42,2.5),seat=0x365d8f,skirt=.55,doorc=0xf0f1ee,band=1),
 dict(id='reg',cars=3,len=22,H=3.95,hw=1.42,wall=(1.0,3.12),nose=1.7,body=0x0f93a8,low=0x2a323b,skirtc=0x2a323b,lowY=1.1,roof=0x6c747c,stripe=0xf2f2ee,sy=(1.46,1.54),seat=0x25606e,skirt=.55,doorc=0xf0c23c,band=1),
 dict(id='sbahn',cars=4,len=18.5,H=3.9,hw=1.48,wall=(1.0,3.12),nose=1.5,body=0xeff1ec,low=0x258c3c,skirtc=0x3a4046,lowY=1.42,roof=0x767d82,stripe=0x258c3c,sy=(3.0,3.12),seat=0x2c6b3f,skirt=.55,doorc=0x258c3c,band=1),
 dict(id='night',cars=6,len=25,H=4.0,hw=1.42,wall=(1.0,3.14),nose=1.7,body=0x1f2760,low=0x11142e,skirtc=0x11142e,lowY=1.1,roof=0x454b62,stripe=0xa982f5,sy=(1.5,1.56),seat=0x4a3a78,skirt=.55,doorc=0x2c3576,band=0)]
def layout(K,cab):
    L=K['len'];a=1.0;b=(L-K['nose']-(1.0 if K['nose']>5 else 1.7)) if cab else L-1.0;W=[];D=[]
    def run(z0,z1,w,g,y,h):
        n=max(0,int((z1-z0+g)/(w+g)+1e-6));s=(z1-z0-(n*(w+g)-g))/2
        for i in range(n):W.append((z0+s+i*(w+g),y,w,h))
    i=K['id']
    if i=='high':D+=[(a,.95),(b-.95,.95)];run(a+1.6,b-1.6,1.62,.2,1.98,.82)
    if i=='dd':
        D+=[(a+1.4,1.35),(b-2.75,1.35)]
        for y in(1.46,3.02):run(a+3.1,b-3.1,1.45,.22,y,.8)
    if i=='reg':D+=[(4.6,1.35),(L-7.4,1.35)];run(a,4.3,1.35,.2,1.85,1.0);run(6.25,L-7.7,1.45,.2,1.85,1.0);run(L-5.75,b+.2,1.3,.2,1.85,1.0)
    if i=='sbahn':D+=[(z,1.4) for z in(2.5,7.35,12.2)];run(.85,2.25,1.2,.2,1.85,1.0);run(4.2,7.05,1.3,.2,1.85,1.0);run(9.05,11.9,1.3,.2,1.85,1.0);run(13.9,b,1.3,.2,1.85,1.0)
    if i=='night' and not cab:D+=[(a-.2,.85),(b-.65,.85)];run(a+1.3,b-1.3,1.05,.85,1.95,.85)
    return W,D
def section(K,m=10):
    w0,w1=K['wall'];hw,H,sk=K['hw'],K['H'],K['skirt'];a=[(0,sk),(hw*.8,sk),(hw-.07,sk+.05)]
    for i in range(1,7):u=i/6;a.append((hw-.07*(1-u)**2,sk+.05+(w0-sk-.05)*u))
    for i in range(1,m+1):a.append((hw,w0+(w1-w0)*i/m))
    for i in range(1,23):q=i/22*pi/2;n=2/2.7;a.append((hw*max(math.cos(q),0)**n,w1+(H-w1)*math.sin(q)**n))
    a[-1]=(0,H)
    for y in cuts(K):
        for i in range(2,len(a)-1):
            if a[i][1]<y-1e-6<a[i+1][1]-1e-6:t=(y-a[i][1])/(a[i+1][1]-a[i][1]);a.insert(i+1,(a[i][0]+t*(a[i+1][0]-a[i][0]),y));break
    return np.array(a+[(-x,y) for x,y in a[1:-1][::-1]])
def roofY(K):return K['wall'][1]+(K['H']-K['wall'][1])*.62
def cuts(K):return sorted({.96,K['lowY'],*K['sy'],roofY(K)})
def colour(K,y):
    if y<.96:return K['skirtc']
    if y>roofY(K):return K['roof']
    if K['sy'][0]<y<K['sy'][1]:return K['stripe']
    return K['low'] if y<K['lowY'] else K['body']
def loft(rings,ys,K,closed=True):
    R=np.array(rings);m,n=R.shape[:2];g=np.zeros_like(R);q=n if closed else n-1
    for i in range(m-1):
        for j in range(q):
            a,b,c,d=R[i,j],R[i,(j+1)%n],R[i+1,j],R[i+1,(j+1)%n];f=np.cross(d-a,c-b);
            for u,v in((i,j),(i,(j+1)%n),(i+1,j),(i+1,(j+1)%n)):g[u,v]+=f/(np.linalg.norm(f)+1e-9)
    l=np.linalg.norm(g,axis=2,keepdims=True);g=np.where(l>1e-6,g/np.maximum(l,1e-9),[0,0,1.]);P=[];N=[];C=[];I=[]
    for i in range(m-1):
        for j in range(q):
            o=len(P);J=(j+1)%n;P+=[R[i,j],R[i,J],R[i+1,J],R[i+1,j]];N+=[g[i,j],g[i,J],g[i+1,J],g[i+1,j]];C+=[hexc(colour(K,(ys[j]+ys[J])/2))]*4;I+=[(o,o+1,o+2),(o,o+2,o+3)]
    r=M(P,N,C,None,I);r.K[:]=PAINT;T=r.P[r.I];x=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);ar=np.linalg.norm(x,axis=1);r.I=r.I[ar>1e-9];return r
def clip(m,f):
    """split along f=0 -> (f>0 part, f<0 part, cut segments)"""
    v=f(m.P);P,N,C,K_,U=[list(x) for x in(m.P,m.N,m.C,m.K,m.U)];out=([],[]);seg=[];memo={}
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in memo:
            a,b=k;t=v[a]/(v[a]-v[b]);memo[k]=len(P);P.append(m.P[a]+t*(m.P[b]-m.P[a]));n=m.N[a]+t*(m.N[b]-m.N[a]);N.append(n/(np.linalg.norm(n)+1e-12));C.append(m.C[a]);K_.append(m.K[a]);U.append(m.U[a]+t*(m.U[b]-m.U[a]))
        return memo[k]
    for t in m.I:
        s=v[t]>0;c=int(s.sum())
        if c in(0,3):out[0 if c else 1].append(tuple(t));continue
        i=[j for j in range(3) if (s[j] if c==1 else not s[j])][0];a,b,d=t[i],t[(i+1)%3],t[(i+2)%3];p,q=cut(a,b),cut(a,d);w=0 if c==1 else 1;out[w].append((a,p,q));out[1-w].extend([(p,b,d),(p,d,q)]);seg.append((p,q))
    mk=lambda I:prune(M(P,N,C,K_,I,U));return mk(out[0]),mk(out[1]),[(P[a],P[b],N[a],N[b]) for a,b in seg]
def prune(m):
    u,i=np.unique(m.I.reshape(-1),return_inverse=True)
    if not len(u):return M()
    r=M(m.P[u],m.N[u],m.C[u],m.K[u],i.reshape(-1,3),m.U[u]);r.A=m.A[u];return r
def gasket(seg,d,ctr,c=0x0a0b0d,k=MATTE):
    """walls running inwards from a cut edge, facing the middle of the opening"""
    P=[];N=[];I=[]
    for a,b,n0,n1 in seg:
        o=len(P);P+=[a,b,b-n1*d,a-n0*d];e=b-a;n=np.cross(e,n0);l=np.linalg.norm(n)
        if l<1e-9:n=ctr-a;l=np.linalg.norm(n)
        n/=l
        if n@(ctr-(a+b)/2)<0:n=-n
        N+=[n]*4;g=np.cross(P[o+1]-P[o],P[o+2]-P[o]);I+=[(o,o+1,o+2),(o,o+2,o+3)] if g@n>0 else [(o,o+2,o+1),(o,o+3,o+2)]
    return M(P,N,None,None,I).paint(c,k)
def rbx(px,py,bx,by,r):
    qx=np.abs(px)-bx+r;qy=np.abs(py)-by+r;return np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
def cap(px,py,a,b,r):
    a,b=np.array(a),np.array(b);h=b-a;t=np.clip(((px-a[0])*h[0]+(py-a[1])*h[1])/(h@h),0,1);return np.hypot(px-a[0]-h[0]*t,py-a[1]-h[1]*t)-r
def side(m,s,x):
    """drawing in (z,y), facing +z -> outer face of the wall on side s at distance x"""
    q=m.copy()
    if s>0:q.P=q.P*[-1,1,1];q.N=q.N*[-1,1,1];q.I=q.I[:,[0,2,1]];q.rot('y',pi/2)
    else:q.rot('y',-pi/2)
    return q.move(s*x,0,0)
RG=(0,926,1024,96)
def led(w,h):
    m=plate(np.array([(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]),(),0xffffff,LEDP);x,y,a,b=RG;m.U=np.c_[(x+4+(m.P[:,0]/w+.5)*(a-8))/1024,(y+4+(.5-m.P[:,1]/h)*(b-8))/1024]
    hs=[box(w+.06,.03,.07,0,h/2+.012,.028,.004,0x08090a),box(w+.06,.03,.07,0,-h/2-.012,.028,.004,0x08090a),box(.03,h,.07,w/2+.014,0,.028,.004,0x08090a),box(.03,h,.07,-w/2-.014,0,.028,.004,0x08090a),box(w+.06,h+.06,.05,0,0,-.028,.004,0x08090a)]
    return join([m]+hs)
def car(K,cab,lamps):
    L=K['len'];w0,w1=K['wall'];hw=K['hw'];H=K['H'];sec=section(K);ys=sec[:,1];loco=K['id']=='night' and cab;W,D=layout(K,cab);z1=L-K['nose'] if cab else L-.04;z0=.04;dt=3.0 if K['id']!='dd' else 2.32;B=[];GL=[];IN=[];N=len(sec);R=[]
    lo=next(i for i,p in enumerate(sec) if p[1]>=w0-1e-6);hi=next(i for i,p in enumerate(sec) if p[1]>=w1-1e-6)
    zs=np.linspace(z0,z1,int((z1-z0)/1.6)+2)
    def strip(i0,i1):
        r=[sec[i%N] for i in range(i0,i1+1)];return loft([[(p[0],p[1],z) for p in r] for z in zs],[p[1] for p in r],K,False)
    B+=[strip(0,lo),strip(hi,N-hi),strip(N-lo,N)]
    cw=[(L-2.62,2.2 if K['id']!='dd' else 2.55,.74,.82)] if cab and K['nose']<5 else []
    rows=sorted({w[1] for w in W});G=[]
    for y in rows:
        ws=sorted([w for w in W if w[1]==y]);g=[]
        for w in ws:
            if g and w[0]-(g[-1][-1][0]+g[-1][-1][2])<.35:g[-1].append(w)
            else:g.append([w])
        G+=g
    bands=[(g[0][0]-.13,g[0][1]-.12,g[-1][0]+g[-1][2]+.26-g[0][0],g[0][3]+.24) for g in G] if K['band'] else [(w[0]-.05,w[1]-.05,w[2]+.1,w[3]+.1) for w in W]
    doors=[(z,w0+.02,w,dt-w0-.02) for z,w in D];holes=[rr(*b,.17 if K['band'] else .15) for b in bands]+[rr(*d,.09,4) for d in doors]+[rr(*c,.1) for c in cw]
    sq=np.array([(z0,w0),(z1,w0),(z1,w1),(z0,w1)],float);wl=plate(sq,holes,K['body'],PAINT)
    # crisp paint edges on the wall
    parts=[wl];
    for y in cuts(K):
        if w0<y<w1:parts=[q for m in parts for q in clip(m,lambda P,y=y:P[:,1]-y)[:2] if len(q.I)]
    for m in parts:m.paint(colour(K,m.P[:,1].mean() if len(m.P) else 2));ym=(m.P[:,1].min()+m.P[:,1].max())/2;m.paint(colour(K,ym))
    wl=join(parts)
    drawn=[wl]+[rim(h,-.022 if i<len(bands) else -.07,0,True,0x15171a,SATIN) for i,h in enumerate(holes)]
    lin=[plate(sq,[rr(w[0]-.03,w[1]-.03,w[2]+.06,w[3]+.06,.12) for w in W]+[rr(*d,.09,4) for d in doors]+[rr(*c,.1) for c in cw],0xe9e2d4,INT)] if not loco else []
    gg=G if K['band'] else [[w] for w in W]
    for b,g in zip(bands,gg):drawn+=[plate(rr(*b,.17 if K['band'] else .15),[rr(*w,.11) for w in g],0x050709 if K['band'] else 0x9aa0a6,GLOSS if K['band'] else GALV).move(0,0,-.02)]+[rim(rr(*w,.11),-.08,-.02,True,0x0b0c0e) for w in g]
    glz=[plate(rr(*w,.11),(),0xffffff,GLASS).move(0,0,-.026) for w in W]+[plate(rr(*c,.1),(),0xffffff,GLASS).move(0,0,-.03) for c in cw]
    for d in doors:
        drawn+=[box(d[2]+.12,.05,.1,d[0]+d[2]/2,w0-.03,.03,.01,0x9aa1a8,GALV),box(d[2]*.6,.03,.02,d[0]+d[2]/2,dt+.06,.004,.004,0xfff3dc,LAMP),box(.09,.13,.012,d[0]-.16,w0+1.05,.002,.004,0x1a1d20,SATIN),box(.045,.045,.014,d[0]-.16,w0+1.07,.006,.004,0x46d06c,SATIN),box(.022,.95,.03,d[0]-.05,w0+.95,.03,.008,0xc9ced2,GALV)]
    # number plate and class marks
    if W:
        zc=W[0][0]+W[0][2]/2;drawn.append(box(.62,.055,.002,zc,K['lowY']+.12 if K['id']!='high' else 1.22,.0015,0,0x33383d if K['id'] in('high','sbahn') else 0xe6e8ea,SATIN))
    for s in(1,-1):
        for m in drawn:B.append(side(m,s,hw))
        for m in glz:GL.append(side(m,s,hw))
        for m in lin:IN.append(side(m.copy().flip(),s,hw-.09))
        if W: # destination display inside the window beside the last door
            zd=D[-1][0];c=[w for w in W if w[1]==min(rows) and w[0]+w[2]<zd+.1];c=sorted(c,key=lambda w:w[0]);w=(c[-2] if len(c)>1 and K['id']!='night' else c[-1]) if c else W[0];l=led(min(1.4,w[2]-.06),.19);q=l.copy();q=q.rot('y',s*pi/2).move(s*(hw-.105),w[1]+w[3]-.125,w[0]+w[2]/2);IN.append(q)
    if K['id']=='night':
        for z,y,w,h in W:
            sh=round(z*7)%3!=0
            for s in(1,-1):IN.append(side(plate(np.array([(z-.04,y-.04 if sh else y+h*.7),(z+w+.04,y-.04 if sh else y+h*.7),(z+w+.04,y+h+.04),(z-.04,y+h+.04)]),(),0xb59a6a,INT),s,hw-.12))
    # rooms: floor, ceiling, light, seats, racks
    decks=[] if loco else ([(.72,2.26),(2.34,4.0)] if K['id']=='dd' else [(1.05,3.3)]);i1=z1-1.2 if cab else L-.3
    for f,c in decks:
        ln=i1-.3;zc=(i1+.3)/2;IN+=[box(hw*2-.2,.05,ln,0,f,zc,.004,0x5b5f68,INT),box(hw*2-.24,.04,ln,0,c,zc,.004,0xeeeae0,INT),box(hw*2-.24,c-f,.05,0,(f+c)/2,.34,.004,0xd8d2c4,INT),box(hw*2-.24,c-f,.05,0,(f+c)/2,i1,.004,0xd8d2c4,INT)]
        if cab:IN.append(box(hw*2-.22,c-f+.1,.03,0,(f+c)/2,i1+.05,.002,0x24282d,SATIN))
        for x in(-.6,.6):lamps.append(box(.14,.03,ln-.6,x,c-.045,zc,.004,0xfff0d6,LAMP))
        for s in(1,-1):
            if K['id']!='night':IN+=[bar((s*(hw-.22),c-.42,.6),(s*(hw-.22),c-.42,i1-.3),.02,.02,0xb9bfc4,INT),box(.34,.02,ln-.6,s*(hw-.3),c-.44,zc,.004,0xcfd8dc,INT)]
            z=1.75
            while z<i1-1.2:
                if not any(d[0]-.5<z<d[0]+d[1]+.5 for d in D):
                    e=1 if int(z)%2 else -1
                    if K['id']=='night':
                        if int(z)%2:IN+=[box(.75,.16,1.8,s*.9,f+.5,z+.4,.03,0xe6e2d8,SEAT),box(.75,.16,1.8,s*.9,f+1.35,z+.4,.03,0xe6e2d8,SEAT),box(.8,c-f,.04,s*.95,(c+f)/2,z-.7,.004,0x8a6a48,INT)]
                    else:
                        for x in(.44,.95):
                            x=x*hw/1.45*s;IN+=[box(.45,.13,.46,x,f+.45,z,0,K['seat'],SEAT),box(.45,.6,.12,x,f+.78,z-e*.23,0,K['seat'],SEAT),box(.3,.2,.09,x,f+1.187,z-e*.23,0,0xd9dde0,SEAT)]
                        IN.append(box(.9*hw/1.45,.32,.36,s*.7*hw/1.45,f+.24,z,.01,0x53585f,INT))
                z+=1.0
        for z,w in D:
            for x in(-.5,.5):IN.append(tube((x,f,z+w+.12),(x,c,z+w+.12),.018,6,0xe8c33a,INT))
    # ends, gangway, underfloor
    cp=np.c_[sec[:,0]*.985,K['skirt']+(sec[:,1]-K['skirt'])*.985];e=plate(cp,(),0x14161a);B.append(e.copy().rot('y',pi).move(0,0,z0+.03))
    if not cab:B.append(e.copy().move(0,0,z1-.03))
    for i in range(6):B.append(box(1.94-(i%2)*.09,H-1.4-(i%2)*.09,.055,0,(H+.7)/2,-.355+i*.07,.02,0x17191c))
    for s in(1,-1):B+=[tube((s*1.12,.95,.05),(s*1.12,.8,-.21),.028,6,0x111214),tube((s*1.12,.8,-.21),(s*1.12,.95,-.42),.028,6,0x111214)]
    bz=[L*.16,L*.70 if cab and K['nose']>5 else L*.84];z=bz[0]+2.1;i=0;r=np.random.default_rng(4)
    while z<bz[1]-2.6:
        w=min([1.7,2.4,1.1,2.0][i%4],bz[1]-1.9-z);y=.6;B.append(box(2.36,.52,w,0,y,z+w/2,.04,[0x3b4147,0x33383e,0x41474d][i%3],SATIN))
        for s in(1,-1):
            for q in range(int(w/.16)):
                if i%2:B.append(box(.012,.3,.05,s*1.19,y,z+.12+q*.16,0,0x14171a))
            if not i%2:B+=[box(.014,.34,w*.7,s*1.186,y,z+w/2,.004,0x4a5057,SATIN),box(.02,.05,.09,s*1.195,y+.1,z+w*.5,.003,0x90979d,GALV)]
        z+=w+.16;i+=1
    for s in(1,-1):B+=[tube((s*.95,.36,bz[0]+2),(s*.95,.36,bz[1]-2),.03,6,0x2a2e33,SATIN)]
    # roof
    rz=L*(.42 if K['nose']>5 else .45) if cab else L*.5
    if K['id']!='dd' or cab:
        B+=[box(1.62,.26,3.8,0,H+.05,rz,.07,0x868e95,SATIN),box(1.36,.2,2.2,0,H+.03,rz-4.6,.05,0x7d858c,SATIN)]
        for i in range(2):
            z=rz-.95+i*1.9;B+=[cyl(.52,.05,0,H+.2,z,24,c=0x5d646b,k=SATIN),cyl(.44,.052,0,H+.202,z,24,c=0x0e1012)]+[box(.94,.014,.03,0,H+.232,z,0,0x6d747b,SATIN).move(0,0,-z).rot('y',a).move(0,0,z) for a in np.arange(4)*pi/4]
        for s in(1,-1):
            for q in range(14):B.append(box(.01,.12,.14,s*.815,H+.06,rz-1.6+q*.245,0,0x23272b))
    B.append(tube((.55,H-.02,.6),(.55,H-.02,i1-1),.022,6,0x4d545b,SATIN));
    for z in np.arange(1.5,i1-1,1.6):B.append(box(.09,.05,.05,.55,H-.02,z,0,0x4d545b,SATIN))
    meta=dict(bz=[round(x,3) for x in bz],D=[[round(a,3),b] for a,b in D],W=[[round(w[0],3),w[1],w[2],w[3]] for w in W],dt=dt)
    if cab:nose(K,sec,B,GL,IN,lamps,meta)
    return B,GL,IN,meta
def low(K,cab):
    L=K['len'];w0,w1=K['wall'];hw=K['hw'];H=K['H'];W,D=layout(K,cab);z1=L-K['nose'] if cab else L-.04;dt=3.0 if K['id']!='dd' else 2.32;loco=K['id']=='night' and cab
    f=section(K,3);keep=[i for i,p in enumerate(f) if i%3==0 or any(abs(p[1]-y)<1e-6 for y in cuts(K)) or abs(p[1]-w0)<1e-6 or abs(p[1]-w1)<1e-6 or abs(p[0])<1e-6];sec=f[keep];ys=sec[:,1]
    B=[loft([[(p[0],p[1],z) for p in sec] for z in(.04,z1)],ys,K)];cp=np.c_[sec[:,0]*.985,K['skirt']+(ys-K['skirt'])*.985];e=plate(cp,(),0x14161a);B.append(e.copy().rot('y',pi).move(0,0,.04))
    if not cab:B.append(e.copy().move(0,0,z1))
    d=[]
    for y in sorted({w[1] for w in W}):
        g=[]
        for w in sorted([w for w in W if w[1]==y]):
            if g and w[0]-(g[-1][-1][0]+g[-1][-1][2])<.35:g[-1].append(w)
            else:g.append([w])
        for q in g:
            if K['band']:d.append(plate(rr(q[0][0]-.13,y-.12,q[-1][0]+q[-1][2]+.26-q[0][0],q[0][3]+.24,.17,2),(),0x050709,GLOSS))
            for w in q:d.append(plate(rr(w[0],y,w[2],w[3],.11,1),(),0xffffff,GLASS).move(0,0,.004))
    for z,w in D:d+=[plate(rr(z,w0+.02,w,dt-w0-.02,.09,1),(),K['doorc'],PAINT).move(0,0,.002)]+[plate(rr(z+w*(.12+.5*i) if w>1.1 else z+w*.2,w0+.66,w*.26 if w>1.1 else w*.6,dt-w0-.92,.06,1),(),0xffffff,GLASS).move(0,0,.006) for i in range(2 if w>1.1 else 1)]
    if cab and K['nose']<5:d.append(plate(rr(L-2.62,2.2 if K['id']!='dd' else 2.55,.74,.82,.1,1),(),0x07090c,GLOSS).move(0,0,.004))
    for s in(1,-1):
        for m in d:B.append(side(m,s,hw+.002))
    bz=[L*.16,L*.70 if cab and K['nose']>5 else L*.84];B+=[box(1.9,H-1.4,.4,0,(H+.7)/2,-.18,0,0x17191c),box(2.3,.52,max(bz[1]-bz[0]-4,1),0,.6,(bz[0]+bz[1])/2,0,0x3b4147,SATIN)]+[box(2.16,.62,3.3,0,.52,z,0,0x24282d,SATIN) for z in bz]
    rz=L*(.42 if K['nose']>5 else .45) if cab else L*.5
    if K['id']!='dd' or cab:B+=[box(1.62,.26,3.8,0,H+.05,rz,0,0x868e95,SATIN),box(1.36,.2,2.2,0,H+.03,rz-4.6,0,0x7d858c,SATIN)]
    if cab:
        Lz,sk=K['nose'],K['skirt'];z=L-Lz;hi=Lz>5;ex=2/2.15 if hi else 2/3.2;rings=[]
        for q0 in sorted({round(v,5) for v in list(np.linspace(0,1,14))+[1-max(math.cos((1-i/12)*pi/2),0)**ex for i in range(13)]}):
            u=1-math.acos(min(1,max(0,(1-q0)**(1/ex))))/(pi/2);ph=(1-u)*pi/2;rk=0
            if hi:q=1-max(math.cos(ph),0)**(2/2.15);sx=math.sin(ph)**(2/2.35);e_=sst(.05,1.02,q);r=math.sqrt(1-(1-min(q/.1,1))**2);top=(.92+.5*r)*(1-e_)+H*e_;top=min(top+.42*math.sin(pi*min(q*1.02,1)),H);yb=sk+.12*(1-min(q/.2,1))
            else:q=1-max(math.cos(ph),0)**(2/3.2);sx=math.sin(ph)**(2/5.0);top=H-.46*(1-math.sqrt(1-(1-min(q/.55,1))**2.4));yb=sk+.1*(1-min(q/.25,1))**2;rk=.8
            rings.append([(x*sx,yb+(y-sk)/(H-sk)*(top-yb),z+Lz*(1-q)-rk*(1-q)*max(0,(yb+(y-sk)/(H-sk)*(top-yb)-1.75)/(H-1.75))**1.5) for x,y in sec])
        m=loft(rings,ys,K);T=m.P[m.I];fl=np.einsum('ij,ij->i',np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),m.N[m.I].sum(1))<0;m.I[fl]=m.I[fl][:,[0,2,1]];c=np.array([0,1.9,L-Lz-1])
        if (np.einsum('ij,ij->i',m.N,m.P-c)>0).mean()<.5:m.flip()
        zf=lambda P:L-P[:,2];fy=3.02 if K['id']=='dd' else 2.66;fh=.95 if K['id']=='dd' else .84
        top=np.all(np.isclose(m.C,hexc(K['roof'])),axis=1)&(zf(m.P)<(5.9 if hi else 1.0));m.C[top]=hexc(K['body'] if K['id']!='dd' else 0x14171b)
        ws=(lambda P:np.where(P[:,1]>1.9,rbx(P[:,0],zf(P)-3.45,.66+.36*np.clip((zf(P)-1.9)/2.6,0,1),1.35,.4),9.)) if hi else (lambda P:np.where(zf(P)<1.62,rbx(P[:,0],P[:,1]-fy,hw*.9,fh,.24),9.));m,g,_=clip(m,ws);g.paint(0x07090c,GLOSS);B+=[m,g]
        lx=(.34,.92,1.24,1.44) if hi else (.68,1.06,1.36,1.42);S=scene([m])
        for s in(1,-1):
            for t,k,c_ in((.12,TAILR,0xff2a18),(.6,HEADW,0xffffff)):
                x=s*(lx[0]+(lx[1]-lx[0])*t);y=lx[2]+(lx[3]-lx[2])*t;r=S.run(np.float32([[x,y,L+2]]),np.float32([[0,0,-1]]),output=True)
                if r['primID'][0]>=0:B.append(plate(rr(-.09,-.05,.18,.1,.04,1),(),c_,k).move(x,y,L+2-r['tfar'][0]+.01))
    return subdiv(join(B),6)
def refine(m,near,L):
    """split only the edges that pass close to an outline"""
    m=weld(m)
    for _ in range(7):
        E=np.concatenate([m.I[:,[0,1]],m.I[:,[1,2]],m.I[:,[2,0]]]);l=np.linalg.norm(m.P[E[:,0]]-m.P[E[:,1]],axis=1);mid=(m.P[E[:,0]]+m.P[E[:,1]])/2;b=(l>L)&(near(mid)<l*.8+.02)
        if not b.any():break
        ed={};P=[];N=[];C=[];K_=[];n0=len(m.P)
        for a,c in E[b]:
            q=(min(a,c),max(a,c))
            if q not in ed:
                v=m.N[a]+m.N[c];ed[q]=n0+len(P);P.append((m.P[a]+m.P[c])/2);N.append(v/(np.linalg.norm(v)+1e-12));C.append(m.C[a]);K_.append(m.K[a])
        I=[]
        for t in m.I:
            h=[ed.get((min(t[i],t[(i+1)%3]),max(t[i],t[(i+1)%3]))) for i in range(3)];k=sum(x is not None for x in h)
            if k==0:I.append(tuple(t))
            elif k==1:
                i=[j for j in range(3) if h[j] is not None][0];I+=[(t[i],h[i],t[(i+2)%3]),(h[i],t[(i+1)%3],t[(i+2)%3])]
            elif k==2:
                i=[j for j in range(3) if h[j] is None][0];a,b_,c=t[i],t[(i+1)%3],t[(i+2)%3];p,q=h[(i+1)%3],h[(i+2)%3];I+=[(p,c,q),(a,b_,p),(a,p,q)]
            else:I+=[(t[0],h[0],h[2]),(h[0],t[1],h[1]),(h[2],h[1],t[2]),(h[0],h[1],h[2])]
        m=M(np.r_[m.P,P],np.r_[m.N,N],np.r_[m.C,C],np.r_[m.K,K_],I)
    return m
def sst(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*t*(t*(t*6-15)+10)
def nose(K,sec,B,GL,IN,lamps,meta):
    L,Lz,H,hw,sk=K['len'],K['nose'],K['H'],K['hw'],K['skirt'];sec=section(K,8);rings=[];z=L-Lz;hi=Lz>5;ex=2/2.15 if hi else 2/3.2;qs=sorted({round(v,5) for v in list(np.linspace(0,1,30 if hi else 14))+[1-max(math.cos((1-i/20)*pi/2),0)**ex for i in range(21)]})
    for q0 in qs:
        u=1-math.acos(min(1,max(0,(1-q0)**(1/ex))))/(pi/2);ph=(1-u)*pi/2;rk=0
        if hi:q=1-max(math.cos(ph),0)**(2/2.15);sx=math.sin(ph)**(2/2.35);e=sst(.05,1.02,q);r=math.sqrt(1-(1-min(q/.1,1))**2);top=(.92+.5*r)*(1-e)+H*e;top=min(top+.42*math.sin(pi*min(q*1.02,1)),H);yb=sk+.12*(1-min(q/.2,1))
        else:q=1-max(math.cos(ph),0)**(2/3.2);sx=math.sin(ph)**(2/5.0);top=H-.46*(1-math.sqrt(1-(1-min(q/.55,1))**2.4));yb=sk+.1*(1-min(q/.25,1))**2;rk=.8
        sx=0. if q0==0 else sx;R=[]
        for x,y in sec:
            yy=yb+(y-sk)/(H-sk)*(top-yb);R.append((x*sx,yy,z+Lz*(1-q)-rk*(1-q)*max(0,(yy-1.75)/(H-1.75))**1.5))
        rings.append(R)
    m=loft(rings,sec[:,1],K);T=m.P[m.I];fl=np.einsum('ij,ij->i',np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),m.N[m.I].sum(1))<0;m.I[fl]=m.I[fl][:,[0,2,1]]
    # outward normals everywhere
    c=np.array([0,1.9,L-Lz-1]);w=np.einsum('ij,ij->i',m.N,m.P-c);print('  nose outward',(w>0).mean().round(3))
    if (w>0).mean()<.5:m.flip()
    zf=lambda P:L-P[:,2]
    # roof paint ends in a slant above the cab
    top=np.all(np.isclose(m.C,hexc(K['roof'])),axis=1);ft=top[m.I].all(1);a=prune(M(m.P,m.N,m.C,m.K,m.I[ft],m.U));b=prune(M(m.P,m.N,m.C,m.K,m.I[~ft],m.U));e=(5.9 if hi else 1.0);f,g,_=clip(a,lambda P:zf(P)-e-(H-P[:,1])*1.2);g.paint(K['body'] if K['id']!='dd' else 0x14171b);m=join([b,f,g])
    fy=3.02 if K['id']=='dd' else 2.66;fh=.95 if K['id']=='dd' else .84
    if hi:ws=lambda P:np.where(P[:,1]>1.9,rbx(P[:,0],zf(P)-3.45,.66+.36*np.clip((zf(P)-1.9)/2.6,0,1),1.35,.4),9.)
    else:ws=lambda P:np.where(zf(P)<1.62,rbx(P[:,0],P[:,1]-fy,hw*.9,fh,.24),9.)
    lx=(.34,.92,1.24,1.44) if hi else (.68,1.06,1.36,1.42);lr=.1 if hi else .115
    lf=lambda P:np.where(zf(P)<2.6,cap(np.abs(P[:,0]),P[:,1],(lx[0],lx[2]),(lx[1],lx[3]),lr),9.)
    near=lambda P:np.minimum(np.minimum(np.abs(ws(P)),np.abs(ws(P)+.09)),np.abs(lf(P)) if not hi else np.minimum(np.abs(lf(P)),np.where(np.abs(P[:,0])>1.15,np.abs(rbx(zf(P)-6.0,P[:,1]-2.45,.5,.27,.13)),9.)))
    m=refine(m,near,.075)
    m,g,seg=clip(m,ws);ctr=g.P.mean(0)
    # black surround, then the pane set into it
    fr,pane,s2=clip(g,(lambda P:ws(P)+.09));fr.P-=fr.N*.006;fr.paint(0x060709,GLOSS);B+=[m,fr,gasket(seg,.02,ctr),gasket([(p-n0*.006,q-n1*.006,n0,n1) for p,q,n0,n1 in s2],.05,ctr)];pane.P-=pane.N*.016;pane.paint(0xffffff,GLASS);GL.append(pane)
    body=B[-4]
    if hi:
        sw=lambda P:np.where(np.abs(P[:,0])>1.15,rbx(zf(P)-6.0,P[:,1]-2.45,.5,.27,.13),9.);body,g,seg=clip(body,sw);
        for s in(1,-1):
            q=[t for t in seg if t[0][0]*s>0];B.append(gasket(q,.03,np.mean([t[0] for t in q],0)))
        g.P-=g.N*.016;g.paint(0xffffff,GLASS);GL.append(g)
    lx=(.34,.92,1.24,1.44) if hi else (.68,1.06,1.36,1.42);lr=.1 if hi else .115
    lf=lambda P:np.where(zf(P)<2.6,cap(np.abs(P[:,0]),P[:,1],(lx[0],lx[2]),(lx[1],lx[3]),lr),9.);body,g,seg=clip(body,lf);B[-4 if not hi else -6]=body
    for s in(1,-1):
        q=[t for t in seg if t[0][0]*s>0];B.append(gasket(q,.03,np.mean([t[0] for t in q],0)))
    g.P-=g.N*.03;g.paint(0x08090b,GLOSS);B.append(g);S=scene([g])
    for s in(1,-1):
        for t,k,c in((.12,TAILR,0xff2a18),(.5,HEADW,0xffffff),(.88,HEADW,0xffffff)):
            x=s*(lx[0]+(lx[1]-lx[0])*t);y=lx[2]+(lx[3]-lx[2])*t;r=S.run(np.float32([[x,y,L+2]]),np.float32([[0,0,-1]]),output=True)
            if r['primID'][0]>=0:
                zz=L+2-r['tfar'][0];n_=g.N[g.I[r['primID'][0]][0]];l=join([lathe([(0,.012),(.05,.006),(.056,0)],16,c,k,axis='z'),lathe([(.056,0),(.068,.012),(.074,0)],16,0xb8bec4,STEEL,axis='z')]);l.rot('y',math.atan2(n_[0],n_[2])).move(x,y,zz+.004);B.append(l)
    # cab room
    if hi:
        IN+=[box(1.9,.5,.9,0,1.72,L-3.0,.05,0x1b1e22,SATIN),box(2.2,2.2,.06,0,2.2,L-6.7,.01,0x4a4e55,INT),box(.55,.7,.14,0,2.1,L-5.2,.05,0x23262b,SATIN),box(.55,.14,.5,0,1.75,L-4.95,.05,0x23262b,SATIN)]+[box(.3,.2,.02,x,2.02,L-3.3,.005,0x3f86c8,SCREEN) for x in(-.4,0,.4)]
    else:
        IN+=[box(2.3,.5,.55,0,fy-fh-.12,L-1.0,.05,0x1b1e22,SATIN),box(2.5,2.3,.06,0,fy-.2,L-2.75,.01,0x4a4e55,INT),box(.55,.75,.14,0,fy-.75,L-1.95,.05,0x23262b,SATIN),box(.55,.14,.5,0,fy-1.05,L-1.7,.05,0x23262b,SATIN)]+[box(.3,.2,.02,x,fy-fh+.24,L-1.28,.005,0x3f86c8,SCREEN).copy() for x in(-.5,-.1,.3)]
        y=fy+fh-.27;zt=L-.8*max(0,(y-1.75)/(H-1.75))**1.5-.17;l=led(1.36,.21);l.rot('x',-.42).move(0,y,zt);IN.append(l)
        # wipers on the pane, coupler, steps
        S=scene([pane])
        def on(x,y):
            r=S.run(np.float32([[x,y,L+2]]),np.float32([[0,0,-1]]),output=True);return (x,y,(L+2-r['tfar'][0] if r['primID'][0]>=0 else L-.3)+.03)
        for s in(1,-1):
            a,b=on(s*.74,fy-fh+.13),on(s*.2,fy-fh+.75);c,d=on(s*.5,fy-fh+.42),on(s*-.02,fy-fh+1.12);B+=[tube(a,b,.012,6,0x0c0d0f),tube(c,d,.016,6,0x0c0d0f),cyl(.03,.05,*a,10,'z',0x0c0d0f)]
        B+=[box(2.2,.34,.3,0,.42,L-.36,.05,0x15181b,SATIN),box(.34,.32,.5,0,.88,L-.02,.04,0x6a7178,GALV),cyl(.13,.1,0,.88,L+.26,16,'z',0x868d94,STEEL),box(.1,.5,.1,.24,.62,L+.02,.02,0x15181b)]
        for s in(1,-1):B+=[box(.42,.05,.2,s*.95,.55,L-.12,.01,0x868d94,GALV)]
    if hi:B+=[box(1.7,.22,1.7,0,.34,L-1.75,.06,0x15181b,SATIN)]
def inlight(m,S,lampP,rays=160):
    """light inside a car: share of directions that see a light strip, plus soft bounce"""
    H_=hemi(rays);T,B=basis(m.N);n=len(m.P);O=np.zeros(n)
    for a in range(0,n,20000):
        p,nn,t,b=[x[a:a+20000] for x in(m.P,m.N,T,B)];k=len(p);D=H_[None,:,0,None]*t[:,None]+H_[None,:,1,None]*b[:,None]+H_[None,:,2,None]*nn[:,None];r=S.run(np.repeat(p+nn*.012,rays,0).astype(np.float32),D.reshape(-1,3).astype(np.float32),output=True);h=r['primID'].reshape(k,rays);far=r['tfar'].reshape(k,rays);v=np.where(h<0,.12,np.where(h>=lampP,9.,.42*np.clip(far/.8,.08,1)));O[a:a+20000]=v.mean(1)
    m.A=np.clip(O*.62,0,1);return m
for k,K in enumerate(KIND):
    PK=Pack();pitch=K['len']+.42
    for cab in(0,1):
        lamps=[];B,GL,IN,meta=car(K,cab,lamps);b=subdiv(join(B),2.4);i=subdiv(join(IN),3.2) if IN else M();lp=join(lamps) if lamps else M();g=join(GL)
        gnd=box(30,.1,80,0,.02,12,0);S=scene([b,i,g,gnd,b.copy().move(0,0,-pitch)]+([b.copy().move(0,0,pitch)] if not cab else []));light(b,S,64,.2)
        if len(i.I):
            al=join([i,b,lp]);S2=scene([al]);inlight(i,S2,len(i.I)+len(b.I));dark=np.isin(i.K,[SATIN,MATTE]);i.A[dark]*=.6
            if cab:i.A[(i.P[:,2]>K['len']-K['nose']-1.25)&(i.K!=LEDP)]*=.3
        lp.A[:]=1;full=join([b,i,lp]);PK.add(f't{k}{"c" if cab else "m"}',full,uv=True,body=len(b.I),**meta)
        if len(g.I):PK.add(f't{k}{"c" if cab else "m"}g',g)
        q=low(K,cab);light(q,scene([q,gnd,q.copy().move(0,0,-pitch)]),40,.2);PK.add(f't{k}{"c" if cab else "m"}l',q)
    W,D=layout(K,0);w=D[0][1];n=2 if w>1.1 else 1;lw=w/n;dt=2.32 if K['id']=='dd' else 3.0;w0=K['wall'][0];h=dt-w0-.05
    out=rr(-lw/2+.006,w0+.03,lw-.012,h,.05,4);win=rr(-lw*.29,w0+.62,lw*.58,h-.82,.08,5)
    d=join([plate(out,[win],K['doorc'],PAINT),rim(out,-.045,0,False,0x101214),rim(win,-.03,0,True,0x101214),plate(out,[win],0xd8d2c4,INT).flip().move(0,0,-.045),box(.016,h-.1,.02,lw/2-.004,w0+.03+h/2,-.01,.004,0x0b0c0d),box(.016,h-.1,.02,-lw/2+.004,w0+.03+h/2,-.01,.004,0x0b0c0d)])
    q=side(d,1,K['hw']-.045);S=scene([q]);q=subdiv(q,1.2);light(q,scene([q,box(.2,.1,9,K['hw'],dt+.07,0)]),48);q.A=np.clip(q.A*.8+.1,0,1);PK.add(f't{k}d',q,lv=n,lw=lw);PK.add(f't{k}dg',side(plate(win,(),0xffffff,GLASS).move(0,0,-.02),1,K['hw']-.045));PK.save(f'web/t{k}.bin')
# running gear, shared
PK=Pack()
def bogie():
    L=[box(2.0,.24,.55,0,.62,0,.04,0x3a4046,SATIN)]
    for s in(1,-1):
        x=s*1.06;L+=[box(.17,.22,1.5,x,.66,0,.03,0x3a4046,SATIN),bar((x,.66,.7),(x,.78,1.45),.17,.2,0x3a4046,SATIN),bar((x,.66,-.7),(x,.78,-1.45),.17,.2,0x3a4046,SATIN)]
        prof=[(.0,-.17)]+[(.085+.022*math.cos(t),-.16+.32*t/(8*pi)) for t in np.linspace(0,8*pi,33)]+[(0,.17)]
        for q in(1,-1):L+=[lathe(prof,8,0x70777e,STEEL).move(x,.86-.12,q*.62),box(.26,.32,.38,x*1.02,.48,q*1.25,.05,0x4a5057,SATIN),cyl(.12,.06,x+s*.15,.48,q*1.25,16,'x',0x858c93,STEEL),cyl(.045,.62,x+s*.08,.74,q*.98,10,c=0x23272b,k=SATIN).rot('x',0),box(.09,.16,.34,s*.78,.52,q*.74,.02,0x2a2e33,SATIN)]
        L+=[lathe([(0,-.16),(.24,-.15),(.27,0),(.24,.15),(0,.16)],16,0x15171a).move(x*.92,.92,0),tube((x+s*.1,.55,-.9),(x+s*.1,.75,.9),.035,8,0x6a7178,STEEL),box(.05,.05,2.2,x+s*.02,.36,0,.01,0x2a2e33,SATIN)]
    return join(L)
b=bogie();light(b,scene([b,box(3,.1,30,0,1.18,0),box(20,.1,40,0,.02,0)]),64,.3);PK.add('bogie',b)
def wheel():
    L=[cyl(.085,1.7,0,0,0,14,'x',0x5a5048,RUST)]
    for s in(1,-1):
        pr=[(.09,.09),(.16,.1),(.18,.045),(.36,.03),(.39,.068),(.455,.068),(.462,-.055),(.47,-.066),(.492,-.074),(.49,-.09),(.4,-.075),(.36,-.02),(.18,-.03),(.09,-.09)];w=lathe(pr,26,0x8b9299,STEEL,axis='x')
        if s<0:w.scale(-1,1,1)
        w.move(s*.78,0,0);L.append(w);L+=[cyl(.022,.12,s*.82,.12*math.sin(a),.12*math.cos(a),6,'x',0x3a4046,SATIN) for a in np.arange(6)*pi/3]+[cyl(.27,.09,s*.42,0,0,28,'x',0x9a8a7c,STEEL)]
    return join(L)
b=wheel();b.A[:]=.62;PK.add('wheel',b)
def panto(h):
    c=0x7a2f2a;L=[box(1.3,.07,1.5,0,.14,0,.02,0x5b636b,SATIN)]
    for x in(-.5,.5):
        for z in(-.6,.6):L.append(lathe([(.05,-.1),(.09,-.07),(.05,-.04),(.09,-.01),(.05,.02),(.09,.05),(.05,.08)],12,0x6b3220,GLOSS).move(x,.06,z))
    L+=[tube((0,.17,.55),(0,h*.5,-1.05),.05,10,c,SATIN),tube((.1,.17,.35),(.06,h*.48,-1.05),.018,6,0x5b636b,SATIN),cyl(.07,.2,0,h*.5,-1.05,12,'x',0x5b636b,SATIN)]
    for s in(1,-1):L+=[tube((0,h*.5,-1.05),(s*.42,h-.08,.25),.024,8,c,SATIN),box(1.5,.03,.045,0,h-.02,.25+s*.16,.008,0x24272b,SATIN),tube((s*.74,h-.02,.09),(s*.98,h-.2,.09),.016,6,0x5b636b,SATIN),tube((s*.74,h-.02,.41),(s*.98,h-.2,.41),.016,6,0x5b636b,SATIN)]
    return join(L)
for k,K in enumerate(KIND):
    b=panto(5.97-K['H']);light(b,scene([b,box(3,.1,8,0,0,0)]),32);PK.add(f'panto{k}',b)
PK.save('web/gear.bin')
