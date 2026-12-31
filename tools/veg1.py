import sys,time,random,math;sys.path.insert(0,'/home/claude/bake');from imp import *
Z='/home/claude/src/zu/polyhaven-models-nature';J=sys.argv[1]
def mdl(n,k):return f'{Z}{n}/{k}/1k/{k}_1k.gltf'
def one(name,path,idx,cw,ch,**k):
    reset();g=load(path);g.sort(key=lambda o:-o.dimensions.z);print(name,[(o.name,round(o.dimensions.z,2),len(o.data.polygons)) for o in g][:6],flush=True)
    for j,i in enumerate(idx):
        for o in g:o.hide_render=(o is not g[i])
        bake(f'{name}{j}',[g[i]],cw,ch,**k)
if J=='grass':
    random.seed(3);reset();A=load(mdl('-2','grass_medium_01'));B=load(mdl('-2','grass_medium_02'));C=load(mdl('-2','grass_bermuda_01'));Dn=load(mdl('','dandelion_01'));W=load(mdl('-5','weed_plant_02'));Nt=load(mdl('-3','nettle_plant'))
    allo=A+B+C+Dn+W+Nt
    for o in allo:o.hide_render=True;print(o.name,[round(x,2) for x in o.dimensions])
    def strip(name,pool,n,L=1.15,dp=.3,smin=1.,smax=1.6,cw=512,ch=256):
        mk_=[]
        for i in range(n):
            s=random.choice(pool);o=s.copy();bpy.context.scene.collection.objects.link(o);o.hide_render=False;o.parent=None;x=(random.random()+random.random()*.35-.5)*L*.86;f=1-.45*abs(x/L*2)**2;k=random.uniform(smin,smax)*f
            o.location=(x,random.uniform(-dp/2,dp/2),-.015);o.rotation_mode='XYZ';o.rotation_euler=(random.uniform(-.12,.12),random.uniform(-.12,.12),random.random()*6.28);o.scale=(k,k,k*random.uniform(.9,1.25));mk_.append(o)
        bake(name,mk_,cw,ch,views=1,sph=.25,elev=8,pad=1.02)
        for o in mk_:bpy.data.objects.remove(o)
    tall=[o for o in A+B if 'tall' in o.name];mid=[o for o in A+B if 'mid' in o.name or 'small' in o.name];lg=[o for o in A+B if 'large' in o.name]
    strip('gr0',mid+lg+tall,95);strip('gr1',tall*3+mid,120,smin=1.3,smax=2.3);strip('gr2',[o for o in B],110,smin=1.1,smax=1.9);strip('gr3',mid+Dn+W,70,smin=1.,smax=1.5)
elif J=='shrub':
    one('sl',mdl('-5','searsia_lucida'),[0,1,2],320,320,views=2);one('sb',mdl('-5','searsia_burchellii'),[0,1],320,320,views=2);one('ot',mdl('-3','othonna_cerarioides'),[0,1],320,320,views=2);one('s2',mdl('-5','shrub_02'),[0,1],320,320,views=2);one('nt',mdl('-3','nettle_plant'),[0,1],320,320,views=2)
elif J=='fir':one('fir',mdl('-2','fir_tree_01'),[0,1],256,512,views=8)
elif J=='pine':one('pin',mdl('-4','pine_tree_01'),[0,1],256,512,views=8)
