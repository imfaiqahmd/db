RG=dict(name=(0,0,1024,146),board=(0,150,1024,512),clock=(0,666,256,256),num=(260,666,256,256),led=(0,926,1024,96),poster=(520,666,256,256),screen=(780,666,240,256))
def sgn(w,h,r,c=0xffffff):
    """textured plate facing +z, centred"""
    x,y,a,b=RG[r];m=plate(rect(-w/2,-h/2,w,h),(),c,SIGN);m.U=np.c_[(x+3+(m.P[:,0]/w+.5)*(a-6))/1024,(y+3+(.5-m.P[:,1]/h)*(b-6))/1024];return m
Y0=.9
def plat(w=7.0):
    x1=-1.72-w;L=[box(w-.35,.34,12,(x1-2.07)/2,Y0-.17,0,.004,0xa9a69f,PAVE),box(.42,.2,12,-1.93,Y0-.095,0,.02,0xc9c6bd,CONC),box(.3,1.3,12,-2.12,.15,0,.02,0x77736b,CONC),box(.3,1.4,12,x1+.135,.212,0,.02,0x8b877e,CONC)]
    for i in range(5):L.append(box(.026,.012,12,-2.57-i*.058,Y0+.006,0,0,0xe9d25a,YEL))
    L+=[box(.34,.008,12,-2.69,Y0+.002,0,.001,0xd9c14a,YEL),box(.09,.006,12,-1.79,Y0+.006,0,.001,0xf2f2ec,YEL)]
    for z in range(-6,6,2):L.append(box(.012,.21,.012,-1.72,Y0-.1,z,0,0x3a3834))
    return join(L)
m=subdiv(plat(),3);light(m,scene([m]+strip(m,12)+[box(3.4,.3,40,0,.1,0),box(60,.1,60,0,-.6,0)]),64);PK.add('plat',m)
def canopy():
    L=[];X=-5.6;c=0x3c4a5c
    L+=[box(.24,3.75,.24,X,Y0+1.85,0,.02,c,SATIN),box(.42,.05,.42,X,Y0+.025,0,.005,c,SATIN)]
    for s in(-1,1):
        L+=[bar((X,Y0+3.0,0),(X+s*2.6,Y0+3.95,0),.14,.2,c,SATIN),bar((X,Y0+3.62,0),(X+s*3.35,Y0+4.12,0),.12,.18,c,SATIN)]
        r=box(3.55,.09,12,0,0,0,.01,0xb9bdc0,SATIN).move(s*1.76,0,0).rot('z',s*.148).move(X,Y0+3.85,0);L.append(r)
        for i in range(3):L.append(bar((X+s*(.9+i*1.05),Y0+3.86+(.9+i*1.05)*.149,-6),(X+s*(.9+i*1.05),Y0+3.86+(.9+i*1.05)*.149,6),.08,.12,c,SATIN))
        L.append(box(.1,.32,12,X+s*3.5,Y0+4.4,0,.01,0xe2e5e6,SATIN))
        L+=[box(.16,.06,5.2,X+s*1.45,Y0+3.93,3.1*q,.01,0xffffff,LAMP) for q in(-1,1)]
    L+=[box(.3,.12,12,X,Y0+3.92,0,.01,0x9aa0a4,GALV),cyl(.05,3.7,X+.18,Y0+1.85,.0,8,c=0x9aa0a4,k=GALV)]
    return join(L)
C_=canopy();m=subdiv(C_,4);light(m,scene([m]+strip(m,12)+[box(7,1,40,-5.2,.4,0)]),64);PK.add('canopy',m)
# ---------- the great hall, 12 m piece: lattice arch, purlins, dirty glass, side walls
HX,HR,HB=2.0,17.2,5.2   # centre, half span, springing height
def ha(t,r):return np.array([HX-r*math.cos(t),HB+r*.72*math.sin(t),0])
def hall():
    L=[];c=0x3f5260;n=22;T=np.linspace(0,pi,n+1)
    for z in(0,):
        for a,b in zip(T,T[1:]):
            L+=[bar(ha(a,HR),ha(b,HR),.2,.16,c,SATIN,up=(0,0,1),bv=0),bar(ha(a,HR-1.15),ha(b,HR-1.15),.16,.14,c,SATIN,up=(0,0,1),bv=0)]
        for i,a in enumerate(T):
            if 0<i<n:L.append(bar(ha(a,HR-1.15),ha(a,HR),.07,.07,c,SATIN,up=(0,0,1),bv=0))
            if i<n:L.append(bar(ha(a,HR-1.15),ha(T[i+1],HR),.05,.05,c,SATIN,up=(0,0,1),bv=0) if i%2 else bar(ha(a,HR),ha(T[i+1],HR-1.15),.05,.05,c,SATIN,up=(0,0,1),bv=0))
        for s in(0,pi):
            p=ha(s,HR-.55);L+=[box(1.5,HB+1.6,.95,p[0],HB/2-.6,0,.05,0x8d7f6e,BRICK),box(1.75,.4,1.2,p[0],HB+.25,0,.05,0xb0a693,CONC),box(1.75,.5,1.2,p[0],.95,0,.05,0xb0a693,CONC)]
    for i in range(1,n):
        p=ha(T[i],HR+.05);L.append(bar((p[0],p[1],-6),(p[0],p[1],6),.12,.18,c,SATIN,bv=0))
    for z in np.arange(-6,6,1.5):
        for a,b in zip(T,T[1:]):L.append(bar(ha(a,HR+.16)+[0,0,z],ha(b,HR+.16)+[0,0,z],.045,.05,0x53626d,SATIN,up=(0,0,1),bv=0))
    # side walls: brick with tall arched windows
    for s in(-1,1):
        w=wall(12,HB+.7,[(1.6,1.9,3.6,3.3),(6.8,1.9,3.6,3.3)],0x9c6a4e,k=BRICK,arched=True,depth=.4,div=2)
        w.move(-6,-.4,0).rot('y',-s*pi/2).move(HX+s*(HR+.25),0,0);L.append(w)
        for z0 in(-4.4,.8):
            for q in(1.2,2.4):L.append(box(.08,3.2,.07,HX+s*(HR+.5),3.1,z0+q,.008,0x30383e,SATIN))
            for y in(2.6,3.7):L.append(box(.08,.07,3.6,HX+s*(HR+.5),y,z0+1.8,.008,0x30383e,SATIN))
    # lamps hung from the trusses
    for x in(-5.4,9.9):L+=[cyl(.02,4.2,x,8.9,0,6,c=0x22282d),lathe([(.05,.42),(.12,.3),(.42,0),(.44,-.04)],18,0x2a3238,SATIN).move(x,6.75,0),lathe([(0,.0),(.36,.02)],18,0xffffff,LAMP).flip().move(x,6.74,0)]
    return join(L)
H_=hall();m=subdiv(H_,6);print('hall',len(m.I));S=scene([m]+strip(m,12)+[box(80,.1,80,0,-.6,0)]);light(m,S,48);PK.add('hall',m)
n=22;T=np.linspace(0,pi,n+1);P=[];N=[];I=[]
for a in T:
    p=ha(a,HR+.1);q=np.array([-math.cos(a)*.72,math.sin(a),0]);q/=np.linalg.norm(q)
    for z in(-6,6):P.append((p[0],p[1],z));N.append(q)
for i in range(n):a=2*i;I+=[(a,a+2,a+1),(a+1,a+2,a+3)]
m=M(P,N,None,None,I).paint(0xffffff,GLASS);m.U=np.array([[i/n*46,z] for i in range(n+1) for z in(-6,6)],float);PK.add('hallglass',m,uv=True)
def hallend():
    """glazed screen closing the arch above the trains"""
    L=[];c=0x3f5260;yb=7.2
    f=lambda x:HB+math.sqrt(max(0,1-((x-HX)/HR)**2))*HR*.72
    xs=np.linspace(HX-HR+.4,HX+HR-.4,18)
    for x in xs:
        y=f(x)
        if y>yb+.3:L.append(bar((x,yb,0),(x,y,0),.1,.16,c,SATIN,up=(0,0,1)))
    for y in np.arange(yb,HB+HR*.72,1.55):
        hw=HR*math.sqrt(max(0,1-((y-HB)/(HR*.72))**2))
        if hw>1:L.append(box(2*hw,.1 if y>yb else .42,.14 if y>yb else .34,HX,y,0,.01,c,SATIN))
    for a,b in zip(T,T[1:]):L.append(bar(ha(a,HR),ha(b,HR),.4,.4,c,SATIN,up=(0,0,1)))
    return join(L)
bake('hallend',hallend(),None,None,24)
L=[];xs=np.linspace(-1,1,25);P=[];I=[]
for x in xs:P+=[(HX+x*HR,7.2,0),(HX+x*HR,max(7.2,HB+math.sqrt(max(0,1-x*x))*HR*.72),0)]
for i in range(24):a=2*i;I+=[(a,a+2,a+1),(a+1,a+2,a+3)]
m=M(P,np.tile([0,0,1.],(len(P),1)),None,None,I).paint(0xffffff,GLASS);m.U=m.P[:,:2]*[1,1];PK.add('hallendglass',m,uv=True)
# ---------- furniture
def bench():
    L=[]
    for x in np.arange(-.98,1,.041):L+=[box(.012,.012,.42,x,.45,0,0,0x74808c,GALV),bar((x,.46,-.2),(x,.86,-.3),.012,.012,0x74808c,GALV,bv=0)]
    for q in((.45,.21),(.45,-.2),(.45,0)):L.append(box(2.0,.035,.035,0,q[0]-.01,q[1],.006,0x5d6873,GALV))
    L+=[box(2.0,.04,.04,0,.87,-.3,.006,0x5d6873,GALV)]+[box(.05,.44,.05,x,.22,0,.006,0x4a545e,GALV) for x in(-.8,.8)]+[box(.08,.02,.5,x,.01,0,.004,0x4a545e,GALV) for x in(-.8,.8)]
    for x in(-1.0,0,1.0):L+=[bar((x,.46,.18),(x,.66,.2),.03,.03,0x5d6873,GALV),bar((x,.66,.21),(x,.66,-.24),.035,.03,0x5d6873,GALV)]
    return join(L)
m=bench();S=scene([m,ground(0)]);light(m,S,48);PK.add('bench',m)
def bin_():
    L=[box(1.15,.06,.42,0,.04,0,.01,0x59616a,GALV),box(1.2,.09,.46,0,1.02,0,.02,0x59616a,GALV)]
    for i,c in enumerate((0x3f5e8f,0xc9a634,0x59616a)):
        x=-.38+i*.38;L+=[box(.35,.86,.38,x,.5,0,.03,0x9aa1a7,GALV),box(.24,.11,.02,x,.8,.19,.006,0x111315),box(.24,.09,.012,x,.67,.194,.003,c,SATIN)]
    return join(L)
bake('bin',bin_(),0,None,48)
def ticket():
    L=[box(.92,1.9,.62,0,.98,0,.03,0x2b4a86,SATIN),box(.82,1.72,.02,0,1.0,.315,.01,0xd5d9dc,GALV),sgn(.42,.44,'screen').move(-.12,1.42,.3345),box(.48,.5,.012,-.12,1.42,.322,.004,0x15181c,SATIN),box(.16,.2,.02,.25,1.18,.327,.004,0x1b1f24,SATIN),box(.12,.02,.012,.25,1.42,.33,.002,0x111417),box(.5,.17,.05,-.05,.62,.31,.01,0x14181c),box(.2,.09,.012,.25,.98,.328,.002,0xc7332a,SATIN),box(1.0,.1,.7,0,.05,0,.01,0x3a4048,GALV)]
    return join(L)
m=ticket();light(m,scene([m,ground(0)]),64);PK.add('ticket',m,uv=True)
def clock():
    L=[cyl(.045,1.25,0,.62,0,10,c=0x2f353c,k=SATIN)]
    L+=[lathe([(0,-.11),(.44,-.11),(.48,-.08),(.48,.08),(.44,.11),(0,.11)],36,0x2f353c,SATIN,axis='z')]
    for s in(0,pi):
        d=[(.43*math.cos(t),.43*math.sin(t)) for t in np.linspace(0,2*pi,33)[:-1]];m=plate(np.array(d),(),0xffffff,SIGN);x,y,a,b=RG['clock'];m.U=np.c_[(x+(m.P[:,0]/.86+.5)*a)/1024,(y+(.5-m.P[:,1]/.86)*b)/1024];L.append(m.move(0,0,.113).rot('y',s))
    return join(L)
m=clock();m.A[:]=.9;PK.add('clock',m,uv=True)
def sign():
    L=[box(5.0,.86,.16,0,0,0,.03,0x20262d,SATIN)]+[box(.045,.7,.045,x,.75,0,.005,0x2f353c,SATIN) for x in(-1.9,1.9)]
    for s in(0,pi):L.append(sgn(4.9,.7,'name').move(0,0,.083).rot('y',s))
    return join(L)
m=sign();m.A[:]=.92;PK.add('sign',m,uv=True)
def board():
    L=[box(2.7,1.42,.2,0,0,0,.04,0x1a1f26,SATIN)]+[box(.045,.6,.045,x,.95,0,.005,0x2f353c,SATIN) for x in(-1,1)]
    for s in(0,pi):L.append(sgn(2.54,1.27,'board').move(0,0,.103).rot('y',s))
    return join(L)
m=board();m.A[:]=.92;PK.add('board',m,uv=True)
def post():
    """name sign on posts for small stops, plus a timetable case"""
    L=[box(.09,2.9,.09,x,1.45,0,.008,0x59616a,GALV) for x in(-1.7,1.7)]+[box(3.7,.64,.104,0,2.5,0,.01,0x20262d,SATIN)]
    for s in(0,pi):L.append(sgn(3.62,.52,'name').move(0,2.5,.056).rot('y',s))
    return join(L)
m=post();light(m,scene([m,ground(0)]),32);PK.add('post',m,uv=True)
def case():
    L=[box(.07,2.1,.07,x,1.05,0,.006,0x59616a,GALV) for x in(-.62,.62)]+[box(1.2,1.25,.1,0,1.45,0,.015,0x59616a,GALV)]
    for s in(0,pi):L.append(sgn(1.08,1.12,'poster').move(0,1.45,.053).rot('y',s))
    return join(L)
m=case();light(m,scene([m,ground(0)]),32);PK.add('case',m,uv=True)
def shelter():
    L=[];c=0x4a545e
    for x in(-2,0,2):
        L+=[box(.09,2.5,.09,x,1.25,-.7,.008,c,SATIN),bar((x,2.42,-.8),(x,2.6,.85),.07,.09,c,SATIN)]
    L+=[box(.09,2.55,.09,x,1.27,.6,.008,c,SATIN) for x in(-2,2)]+[box(4.7,.07,1.9,0,2.58,0,.015,0xc3c9cc,SATIN).rot('x',-.0),box(3.4,.03,.12,0,2.52,.1,.006,0xffffff,LAMP)]
    for y in(.3,1.35,2.2):L.append(box(4,.05,.04,0,y,-.7,.005,c,SATIN))
    b=bench().scale(.9).move(0,0,-.25);L.append(b);return join(L)
m=shelter();light(m,scene([m,ground(0)]),48);PK.add('shelter',m)
m=join([plate(rect(-1.95,.3,1.9,1.9)).move(0,0,-.7),plate(rect(.05,.3,1.9,1.9)).move(0,0,-.7),plate(rect(-.62,.3,1.24,1.9)).rot('y',pi/2).move(-2,0,-.05),plate(rect(-.62,.3,1.24,1.9)).rot('y',pi/2).move(2,0,-.05)]).paint(0xffffff,GLASS);m.U=m.P[:,:2]*3;PK.add('shelterglass',m,uv=True)
def kiosk():
    L=[box(3.4,.3,6.6,0,.15,0,.02,0x2a2f35,SATIN),box(3.7,.42,6.9,0,3.0,0,.03,0x23303f,SATIN),box(3.0,.05,6.2,0,2.77,0,.01,0xd8d5cc),box(3.2,.04,6.4,0,.32,0,.01,0x6d5a48,SATIN),box(.08,2.5,6.4,-.1,1.5,0,.01,0xcdb894,SATIN)]
    for x in(-1.62,1.62):
        for z in(-3.2,-1.07,1.07,3.2):L.append(box(.08,2.6,.08,x,1.5,z,.006,0x1b2026,SATIN))
        L.append(box(.02,.3,6.3,x*1.145,3.0,0,.004,0xffb870,SHOP))
    for z in(-3.2,3.2):L.append(box(3.2,2.6,.06,0,1.5,z,.01,0x23303f,SATIN))
    r=np.random.default_rng(5);pal=[0xd8483a,0xe8b93c,0x3f7fc4,0x58a05a,0xf0ece2,0xe07b2d,0x7a4fa0,0x2b2f36]
    for s in(-1,1):
        for y in(.75,1.15,1.55,1.95,2.3):
            L.append(box(.34,.03,6.2,s*.12+s*.2,y,0,.003,0xe4dcc8,SATIN))
            z=-3.0
            while z<2.95:
                w=.07+r.random()*.2;hh=.14+r.random()*.17
                if r.random()<.9:L.append(box(.2,hh,w*.92,s*.36,y+.015+hh/2,z+w/2,0,pal[int(r.integers(8))],SATIN))
                z+=w
        for z in(-2.1,0,2.1):L.append(box(.5,.04,1.7,s*.95,2.72,z,.01,0xffe6c0,LAMP))
        L.append(box(.5,.95,4.2,s*1.15,.8,0,.03,0x8c6a4a,SATIN))
    return join(L)
m=subdiv(kiosk(),3.4);light(m,scene([m,ground(0)]),64);m.A=np.where((np.abs(m.P[:,0])<1.6)&(np.abs(m.P[:,2])<3.2)&(m.P[:,1]>.3)&(m.P[:,1]<2.76),m.A*.5+.25,m.A);PK.add('kiosk',m)
m=join([plate(rect(-3.16,.34,6.32,2.44)).rot('y',pi/2).move(1.6,0,0),plate(rect(-3.16,.34,6.32,2.44)).rot('y',-pi/2).move(-1.6,0,0)]).paint(0xffffff,GLASS);m.U=np.c_[m.P[:,2]*2,m.P[:,1]*2];PK.add('kioskglass',m,uv=True)
# small station building
def gare():
    a=wall(10,4.6,[(1.1,.9,1.5,2.7),(4.0,.35,2.0,3.3),(7.4,.9,1.5,2.7)],0xb5694a,3.4,BRICK,.22,arched=True);b=wall(22,4.6,[(1.6+i*4.15,.9,1.6,2.8) for i in range(5)],0xb5694a,k=BRICK,depth=.22,arched=True)
    L=[four(a,b,10,22),box(10.2,.7,22.2,0,.3,0,.03,0xa39a8a,CONC),box(10.25,.16,22.25,0,3.95,0,.02,0xd9cdb4,CONC)]+gable(10,22,4.6,3.4,0x5c4038)
    for z in(-6,6):L+=[box(.7,1.9,.7,1.6,7.7,z,.03,0x8a4a38,BRICK)]
    return join(L)
bake('gare',gare(),0,5,48,uv=True)
