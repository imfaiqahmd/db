# Impostor baker: renders a model from N sides as albedo+alpha, camera-space normal, and sky visibility
import bpy,sys,math,os,json,numpy as np
from mathutils import Vector
OUT='/home/claude/bake/out/'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.use_denoising=False;s.render.film_transparent=True;s.render.use_persistent_data=True
    s.cycles.transparent_max_bounces=24;s.cycles.max_bounces=4;s.cycles.diffuse_bounces=3;s.render.threads_mode='AUTO';s.view_settings.view_transform='Standard';s.view_settings.look='None';s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.cycles.filter_width=1.1
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;c=bpy.data.cameras.new('c');c.type='ORTHO';o=bpy.data.objects.new('c',c);s.collection.objects.link(o);s.camera=o;return s
def base_inputs(m):
    """image node + alpha source of a glTF material"""
    img=None;alpha=False;col=(.5,.5,.5,1);mp=None
    if m and m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type=='BSDF_PRINCIPLED':
                l=n.inputs['Base Color'].links;col=n.inputs['Base Color'].default_value[:]
                q=[x.from_node for x in l]
                while q:
                    k=q.pop()
                    if k.type=='TEX_IMAGE':
                        img=k.image
                        for x in k.inputs['Vector'].links:
                            if x.from_node.type=='MAPPING': mp=[x.from_node.inputs[j].default_value[:] for j in('Location','Rotation','Scale')]
                        break
                    for i in k.inputs:q+= [x.from_node for x in i.links]
                alpha=bool(n.inputs['Alpha'].links)
    key=bool(img and 'alpha' in img.name.lower())
    return img,('key' if key else alpha),col,mp
def mk(info,mode,sph=None,tint=1.0):
    img,alpha,col,mp=info;m=bpy.data.materials.new('x');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;L=t.links.new
    out=N('ShaderNodeOutputMaterial');ti=None
    if img: ti=N('ShaderNodeTexImage');ti.image=img;ti.extension='REPEAT'
    if mp:
        uv=N('ShaderNodeUVMap');mm=N('ShaderNodeMapping');L(uv.outputs[0],mm.inputs['Vector']);[setattr(mm.inputs[j],'default_value',v) for j,v in zip(('Location','Rotation','Scale'),mp)];L(mm.outputs[0],ti.inputs['Vector'])
    if mode=='a':
        e=N('ShaderNodeEmission')
        if ti:L(ti.outputs['Color'],e.inputs['Color'])
        else:e.inputs['Color'].default_value=col
        sh=e.outputs[0]
    elif mode=='n':
        g=N('ShaderNodeNewGeometry');nn=g.outputs['Normal']
        if sph is not None:
            s=N('ShaderNodeVectorMath');s.operation='SUBTRACT';L(g.outputs['Position'],s.inputs[0]);s.inputs[1].default_value=sph[0]
            z=N('ShaderNodeVectorMath');z.operation='NORMALIZE';L(s.outputs[0],z.inputs[0]);mx=N('ShaderNodeMix');mx.data_type='VECTOR';mx.inputs[0].default_value=sph[1];L(nn,mx.inputs[4]);L(z.outputs[0],mx.inputs[5]);y=N('ShaderNodeVectorMath');y.operation='NORMALIZE';L(mx.outputs[1],y.inputs[0]);nn=y.outputs[0]
        v=N('ShaderNodeVectorTransform');v.vector_type='NORMAL';v.convert_from='WORLD';v.convert_to='CAMERA';L(nn,v.inputs[0])
        a=N('ShaderNodeVectorMath');a.operation='MULTIPLY_ADD';L(v.outputs[0],a.inputs[0]);a.inputs[1].default_value=(.5,.5,-.5);a.inputs[2].default_value=(.5,.5,.5);e=N('ShaderNodeEmission');L(a.outputs[0],e.inputs['Color']);sh=e.outputs[0]
    else:
        d=N('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(.55,.55,.55,1);sh=d.outputs[0]
        if alpha:
            tr=N('ShaderNodeBsdfTranslucent');tr.inputs[0].default_value=(.55,.55,.55,1);k=N('ShaderNodeMixShader');k.inputs[0].default_value=.35;L(d.outputs[0],k.inputs[1]);L(tr.outputs[0],k.inputs[2]);sh=k.outputs[0]
    if alpha and ti:
        k=N('ShaderNodeMixShader');tp=N('ShaderNodeBsdfTransparent');gt=N('ShaderNodeMath');gt.operation='GREATER_THAN';gt.inputs[1].default_value=.4
        if alpha=='key':
            sp=N('ShaderNodeSeparateColor');mx1=N('ShaderNodeMath');mx1.operation='MAXIMUM';mx2=N('ShaderNodeMath');mx2.operation='MAXIMUM';L(ti.outputs['Color'],sp.inputs[0]);L(sp.outputs[0],mx1.inputs[0]);L(sp.outputs[1],mx1.inputs[1]);L(mx1.outputs[0],mx2.inputs[0]);L(sp.outputs[2],mx2.inputs[1]);L(mx2.outputs[0],gt.inputs[0]);gt.inputs[1].default_value=.011
        else:L(ti.outputs['Alpha'],gt.inputs[0]);L(gt.outputs[0],k.inputs[0]);L(tp.outputs[0],k.inputs[1]);L(sh,k.inputs[2]);sh=k.outputs[0]
    L(sh,out.inputs['Surface']);return m
def bake(name,objs,cw,ch,views=8,sph=.45,elev=4,pad=1.03,wide=None,samples=(20,12,40)):
    s=bpy.context.scene;bpy.context.view_layer.update()
    P=[];
    for o in objs:
        n=len(o.data.vertices);a=np.empty(n*3,np.float32);o.data.vertices.foreach_get('co',a);a=a.reshape(-1,3);M=np.array(o.matrix_world);a=a@M[:3,:3].T+M[:3,3];P.append(a[::max(1,n//200000)])
    P=np.concatenate(P);z0,z1=P[:,2].min(),P[:,2].max();low=P[P[:,2]<z0+(z1-z0)*.06];cx,cy=low[:,0].mean(),low[:,1].mean()
    R=np.percentile(np.hypot(P[:,0]-cx,P[:,1]-cy),99.7);H=(z1-z0)*pad;W=R*2*pad
    if W/H>cw/ch: H=W*ch/cw
    else: W=H*cw/ch
    cam=s.camera;cam.data.ortho_scale=max(W,H);s.render.resolution_x=cw;s.render.resolution_y=ch;s.render.resolution_percentage=100;cam.data.clip_end=1e4
    info={};
    for o in objs:
        for i,sl in enumerate(o.material_slots): info[(o.name,i)]=(sl.material,base_inputs(sl.material))
    c=(cx,cy,z0+(z1-z0)*.5)
    for pi,mode in enumerate('ano'):
        mats={}
        for o in objs:
            for i,sl in enumerate(o.material_slots):
                m0,inf=info[(o.name,i)];k=m0.name if m0 else '-'
                if k not in mats: mats[k]=mk(inf,mode,(c,sph) if inf[1] else (c,.12))
                sl.material=mats[k]
        s.cycles.samples=samples[pi];w=s.world.node_tree.nodes['Background'];w.inputs[0].default_value=(1,1,1,1);w.inputs[1].default_value=1.0 if mode=='o' else 0;s.view_settings.view_transform='Standard' if mode=='a' else 'Raw'
        for v in range(views):
            a=v/views*2*math.pi;e=math.radians(elev);D=max(W,H)*4;d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)));tgt=Vector((cx,cy,z0+H*.5-H*(1-1/pad)*.25));cam.location=tgt+d*D;cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();s.render.filepath=f'{OUT}{name}_{mode}{v}.png';bpy.ops.render.render(write_still=True)
    for o in objs:
        for i,sl in enumerate(o.material_slots): sl.material=info[(o.name,i)][0]
    json.dump(dict(w=float(W),h=float(H),cw=cw,ch=ch,views=views),open(f'{OUT}{name}.json','w'));print('BAKED',name,round(W,2),round(H,2),flush=True)
def load(path):
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=path);return [o for o in bpy.data.objects if o not in b and o.type=='MESH']
