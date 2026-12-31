import sys,math,numpy as np;sys.path.insert(0,'/home/claude/bake');from imp import *
T='/home/claude/bake/trees/';E='/home/claude/nm/node_modules/@dgreenheck/ez-tree/src/lib/assets/'
def mesh(name,k,img,tileY):
    r=lambda a,t:np.fromfile(f'{T}{name}_{k}_{a}.bin',t);p=r('position',np.float32).reshape(-1,3);p=np.stack([p[:,0],-p[:,2],p[:,1]],1);uv=r('uv',np.float32).reshape(-1,2);ix=r('index',np.uint32).reshape(-1,3)
    me=bpy.data.meshes.new(name+k);me.from_pydata(p.tolist(),[],ix.tolist());ul=me.uv_layers.new();ul.data.foreach_set('uv',uv[ix.reshape(-1)].reshape(-1));me.shade_smooth()
    m=bpy.data.materials.new(name+k);m.use_nodes=True;t=m.node_tree;b=[n for n in t.nodes if n.type=='BSDF_PRINCIPLED'][0];ti=t.nodes.new('ShaderNodeTexImage');ti.image=bpy.data.images.load(E+img);t.links.new(ti.outputs[0],b.inputs['Base Color'])
    if k=='l':t.links.new(ti.outputs[1],b.inputs['Alpha'])
    me.materials.append(m);o=bpy.data.objects.new(name+k,me);bpy.context.scene.collection.objects.link(o);return o
S=[('oak','oak','oak_color.png'),('oak2','oak','oak_color.png'),('ash','oak','ash_color.png'),('asp2','birch','aspen_color.png')]
for n,bk,lf in S:
    for bare in(0,1):
        reset();o=[mesh(f'{n}{bare}','b',f'bark/{bk}_color_1k.jpg',10)]
        if not bare:o.append(mesh(f'{n}{bare}','l',f'leaves/{lf}',1))
        bake(f'{n}{"b" if bare else "l"}',o,320 if n!='asp2' else 256,384 if n!='asp2' else 512,views=8,sph=.55,samples=(28,16,40))
