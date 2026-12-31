import sys;sys.path.insert(0,'/home/claude/bake')
from kit import *
import kit
PAVE,TILE,PLAST,WIN,SIGN,ASPH,GRAV,SHOP,GLASS,YEL=14,15,16,17,18,19,20,21,22,23
PK=Pack();pi=math.pi
def rect(x,y,w,h):return np.array([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],float)
def arch(x,y,w,h,n=10):
    r=w/2;return np.array([(x,y),(x+w,y)]+[(x+r+r*math.cos(t),y+h-r+r*math.sin(t)) for t in np.linspace(0,pi,n+1)],float)
def ground(L,y=0,s=60):return box(s,.1,s,0,y-.05,0,0)
def bake(name,m,grd=0.,sub=None,rays=96,extra=(),gal=.25,**kw):
    if sub:m=subdiv(m,sub)
    S=scene([m]+([ground(0,grd)] if grd is not None else [])+list(extra));light(m,S,rays,gal);PK.add(name,m,**kw);return m
def strip(m,z,n=1): return [m.copy().move(0,0,i*z) for i in range(-n,n+1) if i]
G=0x8d9499;DK=0x2f343a
# ---------- overhead line
def lattice(h,w0,w1,d=.18,c=0x8f968f):
    L=[];
    for s in(-1,1):L.append(bar((s*w0/2,0,0),(s*w1/2,h,0),.05,d,c,GALV,up=(0,0,1),bv=.006))
    n=13;y=lambda i:.25+(h-.5)*i/n;w=lambda yy:(w0+(w1-w0)*yy/h)/2-.02
    for i in range(n):
        a,b=y(i),y(i+1);s=1 if i%2 else -1
        for zz in(-d*.42,d*.42):L.append(bar((s*w(a),a,zz),(-s*w(b),b,zz),.035,.012,c,GALV,up=(0,0,1),bv=0))
    return join(L)
def mast():
    X=-3.75;L=[lattice(8.6,.52,.26).move(X,0,0),box(.95,.7,.75,X,.05,0,.05,0x9a968c,CONC),box(.5,.05,.4,X,.42,0,.005,G,GALV)]
    ins=lambda a,b,n=6:[tube(a,b,.035,8,0x5b2a1a,GLOSS)]+[cyl(.075,.025,*(np.array(a)+(np.array(b)-a)*(i+.5)/n),10,axis='x',c=0x6b3220,k=GLOSS) for i in range(n)]
    x0=X+.2;L+=ins((x0,5.55,0),(x0+.6,5.6,0))+ins((x0,7.35,0),(x0+.6,7.33,0))
    L+=[tube((x0+.6,5.6,0),(-.12,7.2,0),.028,8,G,GALV),tube((x0+.6,7.33,0),(-.12,7.28,0),.022,8,G,GALV),tube((x0+1.15,6.0,0),(-.55,5.98,0),.02,6,G,GALV),tube((-.55,5.98,0),(.32,5.74,0),.014,6,G,GALV),tube((-1.35,6.65,0),(-1.3,5.99,0),.014,6,G,GALV),box(.05,.16,.05,-.02,7.24,0,.01,DK),box(.34,.22,.012,X+.02,2.4,.12,.002,0xf2f2ee,SATIN)]
    return join(L)
bake('mast',mast(),.35)
# signal: main signal on a slim mast
def signal():
    L=[box(.55,.5,.55,0,.1,0,.04,0x9a968c,CONC),cyl(.075,4.6,0,2.4,0,14,c=G,k=GALV),box(.72,1.35,.1,0,4.55,.1,.05,0x14161a,SATIN),box(.68,1.3,.02,0,4.55,.04,.01,0xdfe2e4,SATIN),box(.42,.42,.09,0,5.55,.1,.04,0x14161a,SATIN),box(.16,.62,.012,0,3.35,.09,.002,0xf4f4f0,SATIN)]
    for s in(-1,1):L.append(box(.16,.2,.012,0,3.35+s*.21,.092,.002,0xc4231c,SATIN))
    for y,k in((4.95,GREEN),(4.55,MATTE),(4.18,RED)):
        L+=[lathe([(.105,-.02),(.115,.13),(.125,.13),(.115,-.02)],16,0x0c0d0f,axis='z').move(0,y,.17),lathe([(0,.012),(.09,0)],16,0x222222 if k==MATTE else (0x35ff9a if k==GREEN else 0xff3020),k,axis='z').move(0,y,.17)]
    L+=[bar((-.26,.3,-.12),(-.26,5.2,-.12),.03,.03,G,GALV),bar((.26,.3,-.12),(.26,5.2,-.12),.03,.03,G,GALV)]+[bar((-.26,.6+i*.32,-.12),(.26,.6+i*.32,-.12),.022,.022,G,GALV) for i in range(14)]+[box(.8,.04,.5,0,3.0,-.3,.004,G,GALV)]
    return join(L)
bake('signal',signal(),0)
bake('relay',join([box(1.1,1.25,.45,0,.75,0,.02,0xa9aca4,SATIN),box(1.2,.05,.55,0,1.4,0,.01,0x8b8f88,SATIN),box(1.2,.25,.6,0,.08,0,.02,0x9a968c,CONC),box(.01,1.0,.012,0,.72,.228,.001,0x33363a),box(.03,.14,.03,.08,.75,.235,.005,DK,STEEL)]),0)
bake('kmpost',join([box(.09,1.5,.09,0,.75,0,.01,G,GALV),box(.42,.52,.02,0,1.45,.055,.004,0xf4f4f0,SATIN),box(.05,.14,.004,-.07,1.56,.067,.001,0x16181b),box(.13,.03,.004,.06,1.62,.067,.001,0x16181b),box(.13,.03,.004,.06,1.5,.067,.001,0x16181b),box(.05,.16,.004,0,1.33,.067,.001,0x16181b)]),0)
bake('lamp',join([box(.42,.3,.42,0,.05,0,.03,0x9a968c,CONC),lathe([(.075,.1),(.075,1.2),(.055,1.25),(.04,6.0)],12,0x7c8389,GALV),bar((0,5.95,0),(.95,6.12,0),.05,.05,0x7c8389,GALV),box(.62,.07,.26,1.12,6.14,0,.02,0x3b4046,SATIN),box(.5,.012,.19,1.12,6.098,0,.002,0xffffff,LAMP)]),0)
# ---------- fences and walls (12 m pieces)
def noise():
    L=[]
    for i in range(3):
        z=-6+i*4;L.append(box(.16,3.3,.16,0,1.5,z,.01,0x7f868b,GALV))
        for j in range(5):L.append(box(.1,.56,3.86,0,.35+j*.58,z+2,0,[0x7d8f86,0x74877e][j%2],CONC))
        L.append(box(.14,.1,3.9,0,3.18,z+2,.02,0x8a9790,SATIN))
    return join(L)
bake('noise',noise(),0,4)
def fence():
    L=[]
    for i in range(5):L.append(box(.055,1.75,.055,0,.8,-6+i*2.5+.5,.006,0x51685a,SATIN))
    for y in(.12,.62,1.12,1.6):L.append(box(.012,.03,12,0,y,0,.002,0x51685a,SATIN))
    for i in range(80):L.append(box(.007,1.62,.007,0,.85,-6+i*.15,0,0x51685a,SATIN,'+y -y'))
    return join(L)
m=fence();m.A[:]=.85;PK.add('fence',m)
# ---------- houses
def wall(w,h,wins,c,gable=0,k=PLAST,depth=.14,frame=0xeceae4,sill=0xb9b4aa,arched=False,div=1):
    out=np.array([(0,0),(w,0),(w,h)]+([(w/2,h+gable)] if gable else [])+[(0,h)],float);H=[(arch if arched else rect)(*q) for q in wins];L=[plate(out,H,c,k)]
    for q,l in zip(wins,H):
        x,y,ww,hh=q;g=plate(l,(),0x0a0d11,WIN);g.U=np.c_[(g.P[:,0]-x)/ww,(g.P[:,1]-y)/hh]+[0 if not arched else 4,0];L+=[rim(l,-depth,0,True,c,k),g.move(0,0,-depth)]
        if not arched:
            for a in[] and([(x,y,.06,hh),(x+ww-.06,y,.06,hh),(x,y,ww,.06),(x,y+hh-.06,ww,.06)]+[(x+ww*(i+1)/(div+1)-.03,y,.06,hh) for i in range(div)]):L.append(box(a[2],a[3],.05,a[0]+a[2]/2,a[1]+a[3]/2,-depth+.025,0,frame,SATIN,"-z"))
            L.append(box(ww+.16,.05,.16,x+ww/2,y-.02,.03,0,sill,CONC,"-z"))
    return join(L)
FAR=False
_wall=wall
def wall(w,h,wins,c,gable=0,k=PLAST,depth=.14,frame=0xeceae4,sill=0xb9b4aa,arched=False,div=1):
    if not FAR:return _wall(w,h,wins,c,gable,k,depth,frame,sill,arched,div)
    out=np.array([(0,0),(w,0),(w,h)]+([(w/2,h+gable)] if gable else [])+[(0,h)],float);L=[plate(out,(),c,k)]
    for x,y,ww,hh in wins:
        g=plate(rect(x,y,ww,hh),(),0x0a0d11,WIN);g.U=np.c_[(g.P[:,0]-x)/ww,(g.P[:,1]-y)/hh]+[0 if not arched else 4,0];L.append(g.move(0,0,.015))
    return join(L)
def four(a,b,w,d):
    """front/back (a) and side (b) walls around a w x d plan centred on the origin"""
    return join([a.copy().move(-w/2,0,0).move(0,0,d/2),a.copy().move(-w/2,0,0).rot('y',pi).move(0,0,-d/2),b.copy().move(-d/2,0,0).rot('y',pi/2).move(w/2,0,0),b.copy().move(-d/2,0,0).rot('y',-pi/2).move(-w/2,0,0)])
def gable(w,d,h,g,c,o=.45,k=TILE,t=.14):
    """roof along z; ridge at h+g"""
    L=[];a=math.atan2(g,w/2);l=math.hypot(w/2,g)+o
    for s in(-1,1):L.append(box(l,t,d+2*o,0,0,0,.02,c,k).move(-l/2,0,0).rot('z',s*0).copy().rot('z',a) if s>0 else box(l,t,d+2*o,0,0,0,.02,c,k).move(l/2,0,0).rot('z',-a))
    for i,m in enumerate(L):m.move(0,h+g+.05,0)
    L.append(cyl(.13,d+2*o,0,h+g+.1,0,10,'z',c,k))
    for s in(-1,1):L.append(cyl(.07,d+2*o,s*(w/2+o*.86),h-g/(w/2)*o*.8,0,8,'z',0x8a8f92,GALV))
    return L
def house(w,d,fl,g,wc,rc,seed,shut=None,dorm=False):
    if FAR:shut=None
    r=np.random.default_rng(seed);h=fl*2.8+.35;L=[];n=max(2,int(w/2.6));m=max(2,int(d/2.8));F=[];S_=[]
    for f in range(fl):
        for i in range(n):F.append((w*(i+.5)/n-.55,f*2.8+1.15,1.1,1.35))
        for i in range(m):S_.append((d*(i+.5)/m-.6,f*2.8+1.15,1.2,1.35))
    F2=list(F)+[(w/2-.5,h+.55,1.0,1.2)]
    if shut:
        for x,y,a,b in F+[]:
            for q in(x-.32,x+a+.32):L+=[box(.56,b+.06,.05,q-w/2,y+b/2,s*(d/2+.03),.008,shut,SATIN) for s in(1,-1)]
    L+=[four(wall(w,h,F2,wc,g),wall(d,h,S_,wc),w,d),box(w+.1,.5,d+.1,0,.2,0,.02,0x8f8a80,CONC)]+gable(w,d,h,g,rc)
    L+=[box(.55,1.7,.55,w*.22,h+g*.75,d*.18,.02,0x7c4a38,BRICK),box(.68,.08,.68,w*.22,h+g*.75+.87,d*.18,.01,0x6d6a66,CONC),box(1.1,2.1,.07,-w/2+1.7,1.35,d/2+.034,.01,0x5a4632,SATIN),box(1.6,.16,.9,-w/2+1.7,.32,d/2+.45,.02,0x9a958b,CONC),box(1.8,.07,1.0,-w/2+1.7,2.65,d/2+.5,.02,rc,SATIN)]
    if dorm:
        for z in(-d*.22,d*.22):
            y=h+g*.28;x=w/2*.62;L+=[wall(1.7,1.35,[(.35,.25,1.0,.95)],0x6d675f,k=SATIN).move(-.85,0,0).rot('y',pi/2).move(x+.55,y,z),box(2.2,.1,2.1,x-.35,y+1.42,z,.02,0x5a5f64,SATIN)]
            for s in(-1,1):L.append(box(1.9,1.35,.06,x-.4,y+.68,z+s*.83,.005,0x6d675f,SATIN))
    return join(L)
bake('houseA',house(9,11,2,4.2,0xddd8cb,0x6e4c42,1),0,5,64,uv=True)
bake('houseB',house(8.4,9.6,1,4.6,0xf0ece2,0x4b4d52,2,0x4f6b52,True),0,5,64,uv=True)
bake('houseC',house(11,14,3,4.0,0xcfc0a6,0x64463c,3,None,True),0,5,64,uv=True)
FAR=True;_b=box
def box(*a,**k):
    a=list(a)
    if len(a)>6:a[6]=0
    k.pop('b',None);return _b(*a,**k) if len(a)>6 else _b(*a,b=0,**k)
_c=cyl
def cyl(r,h,x=0,y=0,z=0,n=14,axis='y',c=0x888888,k=MATTE,ch=None):return tube((x,y-h/2,z),(x,y+h/2,z),r,4,c,k) if axis=='y' else tube((x,y,z-h/2),(x,y,z+h/2),r,4,c,k)
bake('houseAl',house(9,11,2,4.2,0xddd8cb,0x6e4c42,1),0,None,32,uv=True)
bake('houseBl',house(8.4,9.6,1,4.6,0xf0ece2,0x4b4d52,2),0,None,32,uv=True)
bake('houseCl',house(11,14,3,4.0,0xcfc0a6,0x64463c,3,None,True),0,None,32,uv=True)
FAR=False;box=_b;cyl=_c
bake('barn',join([four(wall(10,4.2,[(3.4,.05,3.2,3.4)],0x7a5a40,3.6,SATIN),wall(18,4.2,[(2+i*4.2,2.2,1.4,.8) for i in range(4)],0x7a5a40,k=SATIN),10,18),box(10.1,.9,18.1,0,.4,0,.02,0x8f8a80,BRICK)]+gable(10,18,4.2,3.6,0x6d4236)),0,5,48,uv=True)
def church():
    L=[four(wall(9,8,[(3.6,2.6,1.8,4)],0xe9e2d2,5,arched=True),wall(18,8,[(1.6+i*4.1,2.2,1.5,4.2) for i in range(4)],0xe9e2d2,arched=True),9,18)]+gable(9,18,8,5,0x8a3f2c)
    t=four(wall(5.4,20,[(1.9,15.5,1.6,2.8),(2.1,8,1.1,2.2)],0xe9e2d2,arched=True),wall(5.4,20,[(1.9,15.5,1.6,2.8)],0xe9e2d2,arched=True),5.4,5.4);L.append(t.move(0,0,-11));L+=[box(5.9,.4,5.9,0,20.1,-11,.05,0xc9c1b1,CONC),lathe([(3.7,20.3),(2.5,21.6),(1.1,26),(.12,34),(0,34.1)],8,0x3d5a55,TILE).rot('y',pi/8).move(0,0,-11),cyl(.05,2.2,0,35,-11,6,c=0xd8b050,k=STEEL),cyl(.05,.9,0,35.4,-11,6,'x',0xd8b050,STEEL)]
    for s in(-1,1):L+=[lathe([(0,.02),(.9,0),(.95,-.05)],24,0xf4f1e6,SATIN,axis='z').rot('y',0 if s>0 else pi).move(0,13.4,-11+s*2.75)]
    return join(L)
bake('church',church(),0,5,48,uv=True)
# wind turbine
m=join([lathe([(2.1,0),(1.9,8),(1.25,86)],20,0xe9ebeb,SATIN),box(3.4,3.4,10,0,87.4,-1.5,.6,0xe9ebeb,SATIN)]);bake('mill',m,0,None,32)
def rotor():
    L=[lathe([(0,2.4),(1.0,2.0),(1.6,.8),(1.7,-.6)],14,0xe9ebeb,SATIN,axis='z')]
    for i in range(3):
        P=[];I=[]
        for j in range(9):
            y=1.2+j*5.6;q=j/8;c=(1.1+2.4*min(1,q*6)*(1-q)**.8+.25);tw=.35*(1-q);P+=[(-c*.35*math.cos(tw),y,c*.35*math.sin(tw)),(c*.65*math.cos(tw),y,-c*.65*math.sin(tw))]
        for j in range(8):a=2*j;I+=[(a,a+1,a+2),(a+1,a+3,a+2)]
        b=M(P,np.tile([0,0,1.],(len(P),1)),None,None,I).paint(0xe9ebeb,SATIN);f=b.copy().flip().move(0,0,-.08);L.append(join([b,f]).rot('z',i*2*pi/3))
    return join(L)
m=rotor();PK.add('rotor',m)
# ---------- bridge, 12 m piece
def bridge():
    L=[box(14.6,.7,12,2.25,-.95,0,.02,0x565c5e,SATIN)]
    for x in(-5.4,9.9):
        L+=[box(.34,1.3,12,x,-.1,0,.02,0x3d5a4f,SATIN),box(.42,.08,12,x,.58,0,.01,0x3d5a4f,SATIN),box(.34,.34,12,x,4.9,0,.02,0x3d5a4f,SATIN)]
        for z in(-6,0):L.append(box(.26,4.6,.26,x,2.6,z,.015,0x3d5a4f,SATIN))
        for z,s in((-6,1),(0,-1)):L.append(bar((x,.6 if s>0 else 4.8,z),(x,4.8 if s>0 else .6,z+6),.2,.24,0x3d5a4f,SATIN,up=(1,0,0),bv=0))
        for z in np.arange(-6,6,1.5):L.append(box(.05,.05,.05,x+(.18 if x<0 else -.18),.35,z,0,0x33493f,SATIN))
    return join(L)
m=bridge();m=subdiv(m,4);light(m,scene([m]+strip(m,12)),64);PK.add('bridge',m)
bake('pier',join([box(13.5,9,2.6,2.25,-6,0,.3,0x8f8a80,BRICK),box(15,.8,3.4,2.25,-1.7,0,.08,0xa39e94,CONC)]),None,2.5,48)
exec(open('station.py').read())
PK.save('web/world.bin')
