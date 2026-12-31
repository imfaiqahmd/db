import sys;sys.path.insert(0,'/home/claude/bake')
from kit import *
SIGN=18;PK=Pack();D=0x23262a;L=[]
def scr(w,h,u0,v0,u1,v1):
    m=plate(np.array([(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]),(),0xffffff,SIGN);m.U=np.c_[u0+(m.P[:,0]/w+.5)*(u1-u0),v0+(.5-m.P[:,1]/h)*(v1-v0)];return m
face=lambda m,x,y,z,t=.5:m.rot('y',pi).rot('x',-t).move(x,y,z)   # towards the driver, tilted up
pi=math.pi
# desk: curved edge, padded front
for i in range(18):
    a=-1.35+i*.15;L.append(box(.152,.05,.62,a+.075,-.56-.03*abs(a+.075),.62,.006,0x2b2f34,SATIN).rot('x',.0))
L+=[box(2.9,.5,.1,0,-.83,.36,.03,0x1c1f23),cyl(.03,2.8,0,-.56,.315,14,'x',0x15171a),box(2.9,.16,.12,0,-.50,.95,.02,0x1c1f23),box(3.2,.6,.1,0,-.83,1.02,.02,0x1c1f23)]
# hood with three displays
for x,w,r in((-.36,.33,(.5,0,1,.5)),(0,.33,(0,0,.5,.5)),(.36,.33,(0,.5,.5,1))):
    L.append(face(join([box(w+.03,.27,.05,0,0,-.03,.012,0x121417,SATIN),scr(w-.03,.215,*r)]),x,-.40,.80,.42))
    for i in range(6):L.append(face(box(.028,.014,.01,-.12+i*.048,-.122,.0,.003,0x4a5057,SATIN),x,-.40,.80,.42))
L.append(box(1.24,.022,.16,0,-.262,.79,.008,0x15171a).rot('x',.0))
# levers, radio, buttons
L+=[tube((.62,-.53,.55),(.62,-.40,.50),.012,10,0x9aa1a8,STEEL),lathe([(0,.03),(.026,.018),(.028,-.015),(0,-.03)],16,0x111214,SATIN).move(.62,-.385,.495),box(.12,.03,.2,.62,-.53,.55,.008,0x15171a,SATIN),tube((-.62,-.53,.55),(-.62,-.42,.52),.012,10,0x9aa1a8,STEEL),lathe([(0,.026),(.03,.015),(.03,-.015),(0,-.026)],16,0xb3261e,SATIN).move(-.62,-.405,.515),box(.12,.03,.2,-.62,-.53,.55,.008,0x15171a,SATIN),box(.07,.05,.2,-.88,-.52,.6,.02,0x111214),box(.055,.03,.05,-.88,-.49,.52,.012,0x111214),box(.055,.03,.05,-.88,-.49,.68,.012,0x111214)]
r=np.random.default_rng(2)
for i in range(7):
    for j in range(2):L.append(cyl(.0095,.014,-.3+i*.05+(0 if j==0 else .02),-.528,.47+j*.045,12,c=[0x2f8f4e,0xc7a22c,0x9aa1a8,0xb3261e][int(r.integers(4))],k=SATIN))
L+=[box(.2,.004,.28,.2,-.532,.45,.001,0xe9e6da)]
# window frame
X=1.06;T=.43;B=-.44;z=.98
for s in(1,-1):L+=[bar((s*X,B-.1,z),(s*(X-.08),T+.12,z-.16),.15,.16,D,SATIN,up=(0,0,1),bv=.03),bar((s*(X-.085),B,z-.02),(s*(X-.165),T,z-.17),.022,.03,0x08090a,up=(0,0,1)),box(.05,1.7,.9,s*(X+.12),-.1,.5,.02,0x3a3e44,SATIN)]
L+=[box(2.4,.16,.2,0,T+.07,.80,.03,D,SATIN),box(2.1,.03,.03,0,T-.015,.82,.008,0x08090a),box(2.4,.05,1.2,0,T+.17,.3,.02,0x3a3e44,SATIN),box(1.5,.10,.006,0,T-.055,.74,.002,0x17191c),cyl(.009,1.55,0,T-.107,.74,8,'x',0x6a7178,GALV)]
m=subdiv(join(L),.34);sh=join([box(4,3,.05,0,0,-.9,0),box(.05,3,2,1.4,0,0,0),box(.05,3,2,-1.4,0,0,0),box(4,.05,2,0,.75,0,0),box(4,.05,2,0,-1.2,0,0)]);S=scene([m,sh]);m.A=np.clip(visib(S,m.P,m.N,200,gal=1.)*2.4+.10,0,1);PK.add('cab',m,uv=True);PK.save('web/cab.bin')
