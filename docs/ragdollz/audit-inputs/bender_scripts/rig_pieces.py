import sys; sys.path.append('/home/box/.local/lib/python3.13/site-packages')
import bpy, numpy as np, math, time
from mathutils import Vector
D='/workspace/bender/gboy_hq/'; OUT=D+'pieces/'
bpy.ops.wm.open_mainfile(filepath=OUT+'pieces_geo.blend')
sc=bpy.context.scene; O=bpy.data.objects
def act(o):
    if bpy.context.object and bpy.context.object.mode!='OBJECT': bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=o; o.select_set(True)
# ---------- 1. bake shoes base colour from Tripo HP (only piece whose bake is clean & detailed)
hp=O['HP']; shoes=O['GBOY_shoes']
img=bpy.data.images.new('gboy_shoes_bc',1024,1024,alpha=False)
sm=shoes.data.materials[0]; nt=sm.node_tree
tex=nt.nodes.new('ShaderNodeTexImage'); tex.image=img; nt.nodes.active=tex
hm=hp.data.materials[0]; ht=hm.node_tree
hout=[n for n in ht.nodes if n.type=='OUTPUT_MATERIAL'][0]; hbs=[n for n in ht.nodes if n.type=='BSDF_PRINCIPLED'][0]
ctex=[n for n in ht.nodes if n.type=='TEX_IMAGE' and n.image.name.startswith('Color_')][0]
em=ht.nodes.new('ShaderNodeEmission'); ht.links.new(ctex.outputs[0],em.inputs[0]); ht.links.new(em.outputs[0],hout.inputs[0])
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=1
bk=sc.render.bake; bk.use_selected_to_active=True; bk.cage_extrusion=0.01; bk.max_ray_distance=0.03; bk.margin=24
bpy.ops.object.select_all(action='DESELECT'); hp.select_set(True); shoes.select_set(True); bpy.context.view_layer.objects.active=shoes
t=time.time(); bpy.ops.object.bake(type='EMIT'); print('shoe bake',time.time()-t)
# tint the canvas to the sheet's lavender (#A68BD8), keep whites (sole, toe cap, laces)
px=np.array(img.pixels[:],np.float32).reshape(-1,4); rgb=px[:,:3]
mx=rgb.max(1); mn=rgb.min(1); sat=(mx-mn)/np.maximum(mx,1e-4)
purple=(sat>0.16)&(rgb[:,2]>rgb[:,1])
lum=rgb@np.array([0.3,0.5,0.2]); ml=np.median(lum[purple])
T=np.array([0.651,0.545,0.847])
rgb[purple]=np.clip(T[None,:]*(lum[purple]/ml)[:,None]**0.8,0,1)
light=(~purple)&(lum>0.45); rgb[light]=np.clip(rgb[light]*1.12+0.03,0,1)
px[:,:3]=rgb; img.pixels.foreach_set(px.ravel()); print('tinted px',purple.sum())
img.filepath_raw=OUT+'gboy_shoes_bc.png'; img.file_format='PNG'; img.save()
bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]; nt.links.new(tex.outputs[0],bs.inputs['Base Color'])
bpy.data.objects.remove(hp)
act(shoes); O['SHOEPATCH'].select_set(True); bpy.ops.object.join()
# ---------- 2. armature (same body skeleton as rig/rig_gboy.py) + 7x5 cape chains
arm_d=bpy.data.armatures.new('GBOY_Rig'); arm=bpy.data.objects.new('GBOY_Rig',arm_d); sc.collection.objects.link(arm)
act(arm); bpy.ops.object.mode_set(mode='EDIT'); EB=arm_d.edit_bones
FWD=Vector((0,-1,0)); UP=Vector((0,0,1))
def bone(n,h,t,p=None,roll=FWD,con=False):
    b=EB.new(n); b.head=Vector(h); b.tail=Vector(t); b.align_roll(roll)
    if p: b.parent=EB[p]; b.use_connect=con
    return b
bone('hips',(0,0.01,0.50),(0,0.01,0.42))
bone('spine',(0,0.01,0.50),(0,0.01,0.60),'hips')
bone('chest',(0,0.01,0.60),(0,0.01,0.72),'spine',con=True)
bone('neck',(0,0.01,0.72),(0,0.0,0.82),'chest',con=True)
bone('head',(0,0.0,0.82),(0,0.0,1.25),'neck',con=True)
for s,S in ((1,'L'),(-1,'R')):
    bone('ear.'+S,(s*0.17,0.03,1.23),(s*0.262,0.11,1.365),'head')
    bone('shoulder.'+S,(s*0.04,0.015,0.70),(s*0.165,0.02,0.685),'chest',roll=UP)
    bone('upper_arm.'+S,(s*0.185,0.02,0.675),(s*0.215,-0.01,0.54),'shoulder.'+S)
    bone('forearm.'+S,(s*0.215,-0.01,0.54),(s*0.223,-0.03,0.445),'upper_arm.'+S,con=True)
    bone('hand.'+S,(s*0.223,-0.03,0.445),(s*0.22,-0.025,0.355),'forearm.'+S,con=True)
    bone('thigh.'+S,(s*0.09,0.01,0.45),(s*0.09,0.0,0.28),'hips')
    bone('shin.'+S,(s*0.09,0.0,0.28),(s*0.105,0.01,0.10),'thigh.'+S,con=True)
    bone('foot.'+S,(s*0.105,0.01,0.10),(s*0.11,-0.10,0.035),'shin.'+S,con=True,roll=UP)
    bone('toe.'+S,(s*0.11,-0.10,0.035),(s*0.112,-0.16,0.03),'foot.'+S,con=True,roll=UP)
cape=O['GBOY_cape']; A0,A1,ZT,NU,NV=np.load(OUT+'cape_grid.npy'); NU=int(NU); NV=int(NV)
cv=np.array([v.co[:] for v in cape.data.vertices])
NCH,NSEG=7,5
def gp(k,j):
    i=k*NU//(NCH-1); jj=j*NV//NSEG; return Vector(cv[jj*(NU+1)+i])
for k in range(NCH):
    p='chest'
    for j in range(NSEG+1):
        h=gp(k,j); t=gp(k,j+1) if j<NSEG else h+(gp(k,j)-gp(k,j-1))*0.4
        bone(f'cape_{k}.{j+1}',h,t,p,roll=Vector((0,0,1)) if False else FWD,con=(j>0)); p=f'cape_{k}.{j+1}'
bpy.ops.object.mode_set(mode='OBJECT')
BODYB=[b.name for b in arm_d.bones if not b.name.startswith('cape')]
# ---------- 3. weights
def parent(o):
    o.parent=arm; o.matrix_parent_inverse=arm.matrix_world.inverted()
    m=o.modifiers.new('Armature','ARMATURE'); m.object=arm
def setw(o,fn):
    parent(o); groups={}
    for v in o.data.vertices:
        for n,w in fn(v.co).items():
            if w<=0: continue
            if n not in groups: groups[n]=o.vertex_groups.new(name=n)
            groups[n].add([v.index],float(w),'REPLACE')
body=O['GBOY_body']
for b in arm_d.bones: b.use_deform = b.name in BODYB and not b.name.startswith('ear')
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active=arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for b in arm_d.bones: b.use_deform=True
# clean body weights: no arm weights on legs/torso below armpit, max 4
names=[g.name for g in body.vertex_groups]
for v in body.data.vertices:
    gs=[(body.vertex_groups[g.group].name,g.weight) for g in v.groups]
    side='L' if v.co.x>0 else 'R'
    isarm=abs(v.co.x)>0.165 and v.co.z<0.69
    keep={}
    for n,w in gs:
        armb=any(n.startswith(x) for x in ('upper_arm','forearm','hand','shoulder'))
        if isarm and not armb: continue
        if (not isarm) and armb and v.co.z<0.62: continue
        if n.endswith('.L') and side=='R' or n.endswith('.R') and side=='L': continue
        keep[n]=w
    if not keep: keep={'spine':1.0} if not isarm else {('upper_arm.'+side):1.0}
    top=sorted(keep.items(),key=lambda x:-x[1])[:4]; s=sum(w for _,w in top)
    for g in list(v.groups): body.vertex_groups[g.group].remove([v.index])
    for n,w in top:
        if n not in body.vertex_groups: body.vertex_groups.new(name=n)
        body.vertex_groups[n].add([v.index],w/s,'REPLACE')
side=lambda c: 'L' if c.x>0 else 'R'
setw(O['GBOY_hands'],lambda c:{'hand.'+side(c):1.0})
setw(O['GBOY_head'],lambda c:{'head':1.0})
setw(O['GBOY_eyes'],lambda c:{'head':1.0})
setw(O['GBOY_bow'],lambda c:{'chest':1.0})
def hoodw(c):
    t=min(1,max(0,(c.z-0.80)/0.12))
    w={'head':t,'chest':1-t}
    if c.z>1.21 and abs(c.x)>0.14:
        e=min(1,(c.z-1.21)/0.06); w={'head':1-e,'ear.'+side(c):e}
    return w
setw(O['GBOY_hood'],hoodw)
def shoew(c):
    t=min(1,max(0,(-c.y-0.05)/0.05)); return {'foot.'+side(c):1-t,'toe.'+side(c):t}
setw(shoes,shoew)
for n in ('GBOY_shirt','GBOY_shorts','GBOY_socks'):
    o=O[n]; parent(o)
    for g in body.vertex_groups: o.vertex_groups.new(name=g.name)
    dt=o.modifiers.new('dt','DATA_TRANSFER'); dt.object=body; dt.use_vert_data=True; dt.data_types_verts={'VGROUP_WEIGHTS'}
    dt.vert_mapping='POLYINTERP_NEAREST'; dt.layers_vgroup_select_src='ALL'; dt.layers_vgroup_select_dst='NAME'
    act(o); bpy.ops.object.modifier_move_to_index(modifier='dt',index=0); bpy.ops.object.modifier_apply(modifier='dt')
    # sleeves: kill leg weights; shorts: kill arm weights
    for v in o.data.vertices:
        for g in list(v.groups):
            gn=o.vertex_groups[g.group].name
            if n=='GBOY_shorts' and any(gn.startswith(x) for x in ('upper_arm','forearm','hand','shoulder')): o.vertex_groups[g.group].remove([v.index])
# cape: bilinear chain weights, top row tied to chest
def capew(vi):
    i=vi%(NU+1); j=vi//(NU+1); u=i/NU*(NCH-1); v=j/NV*NSEG
    k0=min(NCH-2,int(u)); tu=u-k0
    w={}
    for k,wk in ((k0,1-tu),(k0+1,tu)):
        for b in range(NSEG):
            wb=max(0,1-abs(v-(b+0.5)))
            if b==0 and v<0.5: wb=1
            if b==NSEG-1 and v>NSEG-0.5: wb=1
            if wb*wk>1e-4: w[f'cape_{k}.{b+1}']=w.get(f'cape_{k}.{b+1}',0)+wb*wk
    if j<=1: w={'chest':1.0}
    s=sum(w.values()); return {n:x/s for n,x in w.items()}
parent(cape); groups={}
for v in cape.data.vertices:
    for n,w in capew(v.index).items():
        if n not in groups: groups[n]=cape.vertex_groups.new(name=n)
        groups[n].add([v.index],w,'REPLACE')
# smooth clothing weights (less crumple at collar / shoulders)
for n in ('GBOY_shirt','GBOY_shorts'):
    o=O[n]; act(o)
    try:
        bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
        bpy.ops.object.vertex_group_smooth(group_select_mode='ALL',factor=0.6,repeat=6)
        bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL',limit=4)
        bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL',lock_active=False)
        bpy.ops.object.mode_set(mode='OBJECT'); print('smoothed',n)
    except Exception as ex: print('smooth fail',n,ex); bpy.ops.object.mode_set(mode='OBJECT')
# the bow is part of the cape (sheet 03)
act(cape); O['GBOY_bow'].select_set(True); bpy.ops.object.join()
bpy.ops.wm.save_as_mainfile(filepath=OUT+'gboy_pieces_rigged.blend')
bpy.ops.export_scene.gltf(filepath=OUT+'gboy_pieces.glb',export_format='GLB',export_yup=True,export_skins=True,export_def_bones=False,
  export_apply=False,export_animations=False,export_image_format='JPEG',export_jpeg_quality=92,export_influence_nb=4,export_all_influences=False)
print('bones',len(arm_d.bones))
for o in O:
    if o.type=='MESH': print(o.name,len(o.data.polygons),[g.name for g in o.vertex_groups][:6])
