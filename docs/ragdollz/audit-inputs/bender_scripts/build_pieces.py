# Rebuild G*BOY as separate clean pieces (body, eyes, shirt, shorts, socks, shoes, hood, cape).
# Coordinates: Blender, Z up, character faces -Y, 1.37 m, feet at z=0.
import sys; sys.path.append('/home/box/.local/lib/python3.13/site-packages')
import bpy, bmesh, numpy as np, math
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
D='/workspace/bender/gboy_hq/'; OUT=D+'pieces/'
bpy.ops.wm.open_mainfile(filepath=D+'clean/hp.blend')
for o in list(bpy.data.objects):
    if o.name!='HP': bpy.data.objects.remove(o)
hp=bpy.data.objects['HP']
with bpy.data.libraries.load(D+'clean/gboy_clean.blend') as (src,dst): dst.objects=['GBOY_body']
ref=dst.objects[0]; ref.name='REF_clean'; bpy.context.scene.collection.objects.link(ref)
sc=bpy.context.scene
def link(o): sc.collection.objects.link(o); return o
def act(o):
    if bpy.context.object and bpy.context.object.mode!='OBJECT': bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=o; o.select_set(True)
def apply_mods(o):
    act(o)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def mat(name,col,rough=0.8,emit=None):
    old=bpy.data.materials.get(name)
    if old: old.name=name+'_OLD'
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=1.0
    m.diffuse_color=(*col,1)
    return m
s2l=lambda c: tuple(((x+0.055)/1.055)**2.4 if x>0.04045 else x/12.92 for x in c)
# ---------- colour sampler on the Tripo texture
hpm=hp.data; hbm=bmesh.new(); hbm.from_mesh(hpm); hbm.faces.ensure_lookup_table()
huv=hbm.loops.layers.uv.active
bvh=BVHTree.FromBMesh(hbm)
cimg=[i for i in bpy.data.images if i.name.startswith('Color_')][0]
CW,CH=cimg.size; cpx=np.array(cimg.pixels[:],np.float32).reshape(CH,CW,4)[:,:,:3]
def sample(p):
    loc,nrm,fi,d=bvh.find_nearest(p)
    f=hbm.faces[fi]; ls=f.loops
    a,b,c=[l.vert.co for l in ls[:3]]; ua,ub,uc=[Vector((*l[huv].uv,0)) for l in ls[:3]]
    uv=barycentric_transform(loc,a,b,c,ua,ub,uc)
    x=int(min(CW-1,max(0,uv.x*CW))); y=int(min(CH-1,max(0,uv.y*CH)))
    return cpx[y,x],d
# ---------- 1. BODY via skin modifier
V=[];E=[];R=[]
def add(p,r,parent=None):
    V.append(p); R.append(r if isinstance(r,tuple) else (r,r)); i=len(V)-1
    if parent is not None: E.append((parent,i))
    return i
pel=add((0,-0.015,0.44),(0.112,0.082))
wst=add((0,-0.02,0.53),(0.118,0.082),pel)
ch=add((0,-0.02,0.625),(0.128,0.088),wst)
up=add((0,-0.015,0.695),(0.118,0.08),ch)
nk=add((0,-0.005,0.775),0.046,up)
nk2=add((0,0,0.87),0.05,nk)
for s in (1,-1):
    sh=add((s*0.15,-0.002,0.698),0.05,up)
    ua=add((s*0.195,0.004,0.662),0.046,sh)
    el=add((s*0.215,-0.012,0.54),0.037,ua)
    wr=add((s*0.222,-0.028,0.452),0.032,el)
    hip=add((s*0.072,-0.01,0.43),0.062,pel)
    th=add((s*0.085,0.0,0.36),0.05,hip)
    kn=add((s*0.09,0.01,0.28),0.042,th)
    cf=add((s*0.095,0.018,0.2),0.041,kn)
    an=add((s*0.103,0.012,0.105),0.032,cf)
    fb=add((s*0.108,-0.065,0.045),0.032,an)
    add((s*0.11,-0.12,0.04),0.027,fb)
def skin_obj(name,V,E,R,root):
    me=bpy.data.meshes.new(name); me.from_pydata(V,E,[]); o=link(bpy.data.objects.new(name,me))
    act(o); sk=o.modifiers.new('skin','SKIN'); sk.use_smooth_shade=True
    sv=me.skin_vertices[0].data
    for i,r in enumerate(R): sv[i].radius=r
    for rt in root: sv[rt].use_root=True
    sub=o.modifiers.new('sub','SUBSURF'); sub.levels=2; sub.render_levels=2
    apply_mods(o); bpy.ops.object.shade_smooth(); return o
BV,BE,BR=V,E,R
V=[];E=[];R=[]; roots=[]
for s in (1,-1):
    wr=add((s*0.222,-0.028,0.465),0.031); roots.append(wr)
    pa=add((s*0.226,-0.032,0.412),(0.024,0.042),wr)
    for k,dy in enumerate((-0.027,-0.009,0.009,0.027)):
        L=(1.0,1.1,1.0,0.85)[k]
        b0=add((s*0.226,-0.032+dy,0.384),0.0135,pa)
        b1=add((s*0.220,-0.032+dy*1.05,0.384-0.027*L),0.0128,b0)
        add((s*0.207,-0.032+dy*1.08,0.384-0.047*L),0.0118,b1)
    t0=add((s*0.218,-0.066,0.426),0.0145,pa)
    t1=add((s*0.212,-0.082,0.404),0.0135,t0)
    add((s*0.200,-0.088,0.386),0.012,t1)
hands=skin_obj('GBOY_hands',V,E,R,roots)
V,E,R=BV,BE,BR
body=skin_obj('GBOY_body',V,E,R,[pel])
if False:
    me=None
print('body faces',len(body.data.polygons))
# ---------- clothes from body faces
def piece_from(src,name,pred,offset_fn,thick=0.004,smooth=2):
    bm=bmesh.new(); bm.from_mesh(src.data); bm.faces.ensure_lookup_table()
    keep=set(f for f in bm.faces if pred(f.calc_center_median()))
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f not in keep],context='FACES')
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    bm.normal_update()
    bv=set(v for e in bm.edges if e.is_boundary for v in e.verts); seen=set()
    for v0 in bv:
        if v0 in seen: continue
        loop=[];st=[v0];seen.add(v0)
        while st:
            x=st.pop(); loop.append(x)
            for e in x.link_edges:
                if e.is_boundary:
                    y=e.other_vert(x)
                    if y not in seen: seen.add(y); st.append(y)
        mz=sum(x.co.z for x in loop)/len(loop)
        if max(x.co.z for x in loop)-min(x.co.z for x in loop)<0.05:
            for x in loop: x.co.z=mz
    for v in bm.verts: v.co=v.co+v.normal*offset_fn(v.co)
    for _ in range(smooth): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=0.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    m=bpy.data.meshes.new(name); bm.to_mesh(m); bm.free()
    o=link(bpy.data.objects.new(name,m)); return o
def solidify(o,t,mat_off=0):
    s=o.modifiers.new('solid','SOLIDIFY'); s.thickness=t; s.offset=-1; s.use_rim=True; s.use_even_offset=False
    s.material_offset=mat_off; s.material_offset_rim=mat_off
    apply_mods(o)
armx=lambda c: abs(c.x)>0.148 and c.z>0.5
def shirt_pred(c):
    if c.z>0.765: return False
    if abs(c.x)<0.15: return c.z>0.50
    return c.z>0.572 and abs(c.x)<0.26
def shirt_off(p):
    if abs(p.x)>0.15: return 0.017+0.01*max(0,(0.64-p.z)/0.07)
    return 0.016+0.012*max(0,(0.55-p.z)/0.05)
shirt=piece_from(body,'GBOY_shirt',shirt_pred,shirt_off)
def shorts_pred(c): return 0.325<c.z<0.535 and abs(c.x)<0.15 and not (abs(c.x)>0.14 and c.z>0.5)
def shorts_off(p): return 0.019+0.014*max(0,(0.40-p.z)/0.075)
shorts=piece_from(body,'GBOY_shorts',shorts_pred,shorts_off)
# rolled cuffs: extrude the leg openings outward and up
bm=bmesh.new(); bm.from_mesh(shorts.data)
low=[e for e in bm.edges if e.is_boundary and all(v.co.z<0.36 for v in e.verts)]
r=bmesh.ops.extrude_edge_only(bm,edges=low); nv=[g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)]
for v in nv:
    c=Vector((math.copysign(0.09,v.co.x),0.005,v.co.z)); d=(v.co-c); d.z=0; d.normalize(); v.co+=d*0.013; v.co.z-=0.004
ne=[g for g in r['geom'] if isinstance(g,bmesh.types.BMEdge)]
ne=[e for e in ne if all(v in nv for v in e.verts)]
r2=bmesh.ops.extrude_edge_only(bm,edges=ne); nv2=[g for g in r2['geom'] if isinstance(g,bmesh.types.BMVert)]
for v in nv2: v.co.z+=0.046; c=Vector((math.copysign(0.09,v.co.x),0.005,v.co.z)); d=(v.co-c); d.z=0; d.normalize(); v.co-=d*0.002
bm.to_mesh(shorts.data); bm.free()
socks=piece_from(body,'GBOY_socks',lambda c: 0.092<c.z<0.168 and abs(c.x)<0.16,lambda p:0.005,smooth=1)
# ---------- head (ellipsoid) + eyes
bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=1)
head=bpy.context.object; head.name='HEADTMP'; head.scale=(0.184,0.181,0.173); head.location=(0,0.0,1.04)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.object.shade_smooth()
# flatten the face front a little
for v in head.data.vertices:
    if v.co.y<-0.12: v.co.y=-0.12+(v.co.y+0.12)*0.75
eyes=[]
hb=BVHTree.FromObject(head,bpy.context.evaluated_depsgraph_get())
for s in (1,-1):
    bpy.ops.mesh.primitive_circle_add(vertices=40,radius=1,fill_type='TRIFAN',rotation=(math.radians(90),0,0))
    e=bpy.context.object; e.scale=(0.049,0.052,1); e.location=(s*0.071,-0.4,1.035)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    for v in e.data.vertices:
        hit=hb.ray_cast(Vector((v.co.x,-0.4,v.co.z)),Vector((0,1,0)))
        if hit[0]: v.co=hit[0]+hit[1]*0.002
    eyes.append(e)
act(eyes[0]); eyes[1].select_set(True); bpy.ops.object.join(); eyeo=bpy.context.object; eyeo.name='GBOY_eyes'; bpy.ops.object.shade_smooth()
head.name='GBOY_head'
# ---------- hood (+bow) extracted from the clean Tripo-derived mesh, coloured by the Tripo texture
rbm=bmesh.new(); rbm.from_mesh(ref.data); rbm.faces.ensure_lookup_table(); rbm.verts.ensure_lookup_table()
vcol=np.array([sample(v.co)[0] for v in rbm.verts])
isred=(vcol[:,0]>0.30)&(vcol[:,0]>1.7*vcol[:,1])&(vcol[:,0]>1.7*vcol[:,2])
np.save(OUT+'ref_isred.npy',isred)
def hood_face(f):
    if sum(isred[v.index] for v in f.verts)<2: return False
    c=f.calc_center_median()
    if c.z>0.80: return True
    return c.z>0.64 and c.y<-0.06 and abs(c.x)<0.13   # bow + ties
keep=set(f for f in rbm.faces if hood_face(f))
bmesh.ops.delete(rbm,geom=[f for f in rbm.faces if f not in keep],context='FACES')
bmesh.ops.delete(rbm,geom=[v for v in rbm.verts if not v.link_faces],context='VERTS')
# components: keep >=40 faces
rbm.faces.ensure_lookup_table(); seen=set(); comps=[]
for f in rbm.faces:
    if f.index in seen: continue
    st=[f]; seen.add(f.index); c=[]
    while st:
        x=st.pop(); c.append(x)
        for e in x.edges:
            for g in e.link_faces:
                if g.index not in seen: seen.add(g.index); st.append(g)
    comps.append(c)
small=[f for c in comps if len(c)<40 for f in c]
print('hood comps',sorted(len(c) for c in comps)[-6:],'dropped faces',len(small))
bmesh.ops.delete(rbm,geom=small,context='FACES'); bmesh.ops.delete(rbm,geom=[v for v in rbm.verts if not v.link_faces],context='VERTS')
# drop the inner neck clutter under the capelet (inward-facing / near-axis faces low in the hood)
rbm.normal_update()
def inner_low(f):
    c=f.calc_center_median()
    if c.z>0.90: return False
    rv=Vector((c.x,c.y,0)); r=rv.length
    if r<0.155: return True
    return f.normal.dot(rv.normalized())<0.05
bmesh.ops.delete(rbm,geom=[f for f in rbm.faces if inner_low(f)],context='FACES')
bmesh.ops.delete(rbm,geom=[v for v in rbm.verts if not v.link_faces],context='VERTS')
rbm.faces.ensure_lookup_table(); seen=set(); comps=[]
for f in rbm.faces:
    if f.index in seen: continue
    st=[f]; seen.add(f.index); c=[]
    while st:
        x=st.pop(); c.append(x)
        for e in x.edges:
            for g in e.link_faces:
                if g.index not in seen: seen.add(g.index); st.append(g)
    comps.append(c)
big=max(comps,key=len); bmesh.ops.delete(rbm,geom=[f for c in comps if c is not big for f in c],context='FACES')
bmesh.ops.delete(rbm,geom=[v for v in rbm.verts if not v.link_faces],context='VERTS')
# fill small holes (mis-classified texels) - keep only the long loops (face opening, bottom edge)
r=bmesh.ops.holes_fill(rbm,edges=[e for e in rbm.edges if e.is_boundary],sides=24); bmesh.ops.triangulate(rbm,faces=r['faces']); print('hood holes filled',len(r['faces']))
# remove sawtooth triangles on the cut borders
for _ in range(6):
    spikes=[f for f in rbm.faces if sum(1 for e in f.edges if e.is_boundary)>=2 or (sum(1 for e in f.edges if e.is_boundary)==1 and sum(1 for v in f.verts if v.is_boundary)==3)]
    if not spikes: break
    bmesh.ops.delete(rbm,geom=spikes,context='FACES'); bmesh.ops.delete(rbm,geom=[v for v in rbm.verts if not v.link_faces],context='VERTS')
# remove invented back frill (nape) and grainy rims: strong local smoothing
nape=[v for v in rbm.verts if v.co.y>0.02 and 0.78<v.co.z<1.0]
for _ in range(25): bmesh.ops.smooth_vert(rbm,verts=[v for v in nape if not v.is_boundary],factor=0.6,use_axis_x=True,use_axis_y=True,use_axis_z=True)
bnd=set(v for e in rbm.edges if e.is_boundary for v in e.verts)
ring=set(bnd)
for _ in range(3): ring|=set(e.other_vert(v) for v in list(ring) for e in v.link_edges)
for _ in range(10): bmesh.ops.smooth_vert(rbm,verts=list(ring),factor=0.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
bow_bm=rbm.copy()
isbow=lambda c: c.z<0.80 or (c.z<0.86 and c.y<-0.13 and abs(c.x)<0.09)
bmesh.ops.delete(rbm,geom=[f for f in rbm.faces if isbow(f.calc_center_median())],context='FACES')
bmesh.ops.delete(rbm,geom=[v for v in rbm.verts if not v.link_faces],context='VERTS')
bmesh.ops.delete(bow_bm,geom=[f for f in bow_bm.faces if not isbow(f.calc_center_median())],context='FACES')
bmesh.ops.delete(bow_bm,geom=[v for v in bow_bm.verts if not v.link_faces],context='VERTS')
bow_bm.free()
# clean procedural bow: knot + two puffy loops + two ribbon tails (manifold, smooth)
KN=Vector((0,-0.112,0.798)); bparts=[]
shb=BVHTree.FromObject(shirt,bpy.context.evaluated_depsgraph_get())
bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=10,major_radius=0.064,minor_radius=0.0075,location=(0,-0.012,0.79),rotation=(math.radians(-14),0,0))
bparts.append(bpy.context.object)
bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=1,location=KN); kn=bpy.context.object; kn.scale=(0.026,0.019,0.024); bparts.append(kn)
for sx in (1,-1):
    bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=12,major_radius=0.040,minor_radius=0.0165,
        location=(KN.x+sx*0.058,KN.y+0.006,KN.z+0.008),rotation=(math.radians(90),math.radians(sx*-14),0))
    lo_=bpy.context.object; lo_.scale=(1.3,0.8,1.0); bparts.append(lo_)
    bm=bmesh.new(); prev=None
    for i in range(13):
        t=i/12; x=KN.x+sx*(0.010+0.040*t); z=KN.z-0.018-0.16*t
        hit=shb.ray_cast(Vector((x,-0.5,z)),Vector((0,1,0)))
        y=(hit[0].y-0.007) if hit[0] else KN.y-0.02*t
        y=min(y,KN.y+0.01)
        w=0.015+0.010*t
        a_=bm.verts.new((x-w,y,z)); b_=bm.verts.new((x+w,y,z))
        if i==12: a_.co.z+= 0.012*sx; b_.co.z-=0.012*sx
        if prev: bm.faces.new((prev[0],prev[1],b_,a_))
        prev=(a_,b_)
    tm=bpy.data.meshes.new('tail'); bm.to_mesh(tm); bm.free(); to_=link(bpy.data.objects.new('tail',tm))
    sd=to_.modifiers.new('s','SOLIDIFY'); sd.thickness=0.0045; sd.offset=0; apply_mods(to_)
    sb=to_.modifiers.new('sub','SUBSURF'); sb.levels=1; apply_mods(to_); bparts.append(to_)
for o in bparts: act(o); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
act(bparts[0])
for o in bparts[1:]: o.select_set(True)
bpy.ops.object.join(); bow=bpy.context.object; bow.name='GBOY_bow'
for _ in range(40):
    nb={}
    for e in rbm.edges:
        if e.is_boundary:
            a,b=e.verts; nb.setdefault(a,[]).append(b); nb.setdefault(b,[]).append(a)
    newp={v:(v.co*0.5+(ns[0].co+ns[1].co)*0.25) for v,ns in nb.items() if len(ns)==2}
    for v,p in newp.items(): v.co=p
bnd=set(v for e in rbm.edges if e.is_boundary for v in e.verts); ring=set(bnd)
for _ in range(3): ring|=set(e.other_vert(v) for v in list(ring) for e in v.link_edges)
inner_ring=[v for v in ring if v not in bnd]
for _ in range(15): bmesh.ops.smooth_vert(rbm,verts=inner_ring,factor=0.6,use_axis_x=True,use_axis_y=True,use_axis_z=True)
hm=bpy.data.meshes.new('hood'); rbm.to_mesh(hm); rbm.free()
hood=link(bpy.data.objects.new('GBOY_hood',hm))
dm=hood.modifiers.new('dec','DECIMATE'); dm.ratio=0.4; apply_mods(hood)
# ---------- shoes extracted from clean mesh (below ankle), capped
sbm=bmesh.new(); sbm.from_mesh(ref.data)
bmesh.ops.delete(sbm,geom=[f for f in sbm.faces if max(v.co.z for v in f.verts)>0.158],context='FACES')
bmesh.ops.delete(sbm,geom=[v for v in sbm.verts if not v.link_faces],context='VERTS')
bnd=[e for e in sbm.edges if e.is_boundary]
r=bmesh.ops.holes_fill(sbm,edges=bnd,sides=0); bmesh.ops.triangulate(sbm,faces=r['faces'])
shm=bpy.data.meshes.new('shoes'); sbm.to_mesh(shm); sbm.free()
shoes=link(bpy.data.objects.new('GBOY_shoes',shm))
# ---------- cape: single procedural cloth sheet fitted to the Tripo cape
cc=np.load(D+'clean/cape_co.npy')
ang=np.degrees(np.arctan2(cc[:,1]-0.01,cc[:,0])); rad=np.hypot(cc[:,0],cc[:,1]-0.01)
TA=np.arange(-20,201,10.0); TZ=np.arange(0.22,0.87,0.04)
Rg=np.full((len(TA),len(TZ)),np.nan)
for i,a in enumerate(TA):
    for j,z in enumerate(TZ):
        m=(np.abs(((ang-a+180)%360)-180)<10)&(np.abs(cc[:,2]-z)<0.03)
        if m.sum()>=4: Rg[i,j]=np.percentile(rad[m],65)
# fill gaps (front edges) from nearest valid column at same height
for j in range(len(TZ)):
    col=Rg[:,j]; ok=~np.isnan(col)
    if ok.any(): Rg[:,j]=np.interp(np.arange(len(TA)),np.where(ok)[0],col[ok])
for i in range(len(TA)):
    col=Rg[i]; ok=~np.isnan(col); Rg[i]=np.interp(np.arange(len(TZ)),np.where(ok)[0],col[ok])
for _ in range(2): Rg[1:-1]=(Rg[:-2]+2*Rg[1:-1]+Rg[2:])/4
hem=[]
for a in TA:
    m=np.abs(((ang-a+180)%360)-180)<12
    hem.append(np.percentile(cc[m,2],3) if m.sum()>20 else np.nan)
hem=np.array(hem); ok=~np.isnan(hem); hem=np.interp(np.arange(len(TA)),np.where(ok)[0],hem[ok])
hem=np.minimum(hem,0.235+0.03*np.clip((np.abs(TA-90)-80)/20,0,1))
hem=np.convolve(np.pad(hem,2,mode='edge'),np.ones(5)/5,'valid')
print('cape hem',hem.round(3)); print('cape R mid',Rg[:,5].round(3))
def capeR(a,z):
    fi=np.interp(a,TA,np.arange(len(TA))); fj=np.interp(z,TZ,np.arange(len(TZ)))
    i0=int(min(len(TA)-2,fi)); j0=int(min(len(TZ)-2,fj)); u=fi-i0; v=fj-j0
    return (Rg[i0,j0]*(1-u)*(1-v)+Rg[i0+1,j0]*u*(1-v)+Rg[i0,j0+1]*(1-u)*v+Rg[i0+1,j0+1]*u*v)
A0,A1=-14.0,194.0; ZT=0.865; NU,NV=72,45
def hemz(a): return float(np.interp(a,TA,hem))
verts=[];faces=[];uvs=[]
for j in range(NV+1):
    for i in range(NU+1):
        u=i/NU; a=A0+(A1-A0)*u; v=j/NV
        z=ZT+(hemz(a)+0.010*math.sin(math.radians(a)*9.0)-ZT)*v
        rr=capeR(a,z)-0.026*min(1,max(0,(z-0.74)/0.06))   # top tucks well inside the hood capelet
        verts.append((rr*math.cos(math.radians(a)),0.01+rr*math.sin(math.radians(a)),z))
for j in range(NV):
    for i in range(NU):
        k=j*(NU+1)+i; faces.append((k,k+1,k+NU+2,k+NU+1))
cm=bpy.data.meshes.new('cape'); cm.from_pydata(verts,[],faces)
uvl=cm.uv_layers.new(name='UVMap')
for p in cm.polygons:
    for li in p.loop_indices:
        vi=cm.loops[li].vertex_index; i=vi%(NU+1); j=vi//(NU+1); uvl.data[li].uv=(i/NU,1-j/NV)
cape=link(bpy.data.objects.new('GBOY_cape',cm)); act(cape); bpy.ops.object.shade_smooth()
# make normals face outward (away from body axis)
cm.polygons[NV//2*NU+NU//2]
c=cm.polygons[NV//2*NU+NU//2].center; n=cm.polygons[NV//2*NU+NU//2].normal
if n.dot(Vector((c.x,c.y-0.01,0)))<0: bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.flip_normals(); bpy.ops.object.mode_set(mode='OBJECT')
np.save(OUT+'cape_grid.npy',np.array([A0,A1,ZT,NU,NV]))
np.save(OUT+'cape_hem.npy',np.c_[TA,hem]); np.save(OUT+'cape_R.npy',Rg)
# ---------- materials (provisional; baked textures replace these later)
RED=s2l((0.784,0.125,0.165))
cols={'hands':s2l((0.035,0.035,0.04)),'head':s2l((0.03,0.03,0.035)),'bow':RED,'body':s2l((0.035,0.035,0.04)),'shirt':s2l((0.91,0.72,0.23)),'shorts':s2l((0.80,0.72,0.58)),'socks':s2l((0.93,0.90,0.84)),
      'shoes':s2l((0.65,0.545,0.85)),'hood':RED,'cape':RED}
for n,o in [('hands',hands),('head',head),('bow',bow),('body',body),('shirt',shirt),('shorts',shorts),('socks',socks),('shoes',shoes),('hood',hood),('cape',cape)]:
    o.data.materials.clear(); o.data.materials.append(mat('GBOY_'+n,cols[n],0.85 if n not in('body','hands','head') else 0.6))
eyeo.data.materials.clear(); eyeo.data.materials.append(mat('GBOY_eyes',(1,1,1),0.4,emit=(1,1,1)))
hood.data.materials.append(mat('GBOY_hood_inside',s2l((0.62,0.10,0.13)),0.95))
# shorts button
bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=0.009,depth=0.004,rotation=(math.radians(90),0,0))
btn=bpy.context.object
hitb=BVHTree.FromObject(shorts,bpy.context.evaluated_depsgraph_get()).ray_cast(Vector((0,-0.4,0.515)),Vector((0,1,0)))
btn.location=hitb[0]+Vector((0,-0.003,0)) if hitb[0] else Vector((0,-0.12,0.515)); btn.name='BTN'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def boundary_loops(me):
    bm=bmesh.new(); bm.from_mesh(me); loops=[]; used=set()
    for e in bm.edges:
        if not e.is_boundary or e.index in used: continue
        v0=e.verts[0]; cur=e.verts[1]; pts=[v0.co.copy()]; used.add(e.index)
        while cur!=v0:
            pts.append(cur.co.copy())
            nxt=[f for f in cur.link_edges if f.is_boundary and f.index not in used]
            if not nxt: break
            used.add(nxt[0].index); cur=nxt[0].other_vert(cur)
        if len(pts)>6: loops.append(pts)
    bm.free(); return loops
def sweep(name,pts,rw,rh,seg=10,closed=True,shift=0.0,uvrep=None,smooth=4):
    P=[Vector(p) for p in pts]; n=len(P)
    for _ in range(smooth):
        P=[(P[i-1]+P[i]*2+P[(i+1)%n])/4 if (closed or 0<i<n-1) else P[i] for i in range(n)]
    C=sum(P,Vector())/n
    bm=bmesh.new(); rings=[]; L=0
    for i in range(n):
        t=(P[(i+1)%n]-P[i-1]) if closed else (P[min(n-1,i+1)]-P[max(0,i-1)]); t.normalize()
        o=P[i]-C; o=o-t*o.dot(t); o.normalize(); bb=t.cross(o)
        c=P[i]+o*shift
        rings.append([bm.verts.new(c+o*rw*math.cos(2*math.pi*k/seg)+bb*rh*math.sin(2*math.pi*k/seg)) for k in range(seg)])
    faces=[]
    for i in range(n if closed else n-1):
        r0=rings[i]; r1=rings[(i+1)%n]
        for k in range(seg): faces.append((bm.faces.new((r0[k],r0[(k+1)%seg],r1[(k+1)%seg],r1[k])),i,k))
    if not closed:
        for r in (rings[0],rings[-1]): bm.faces.new(r[::-1] if r is rings[0] else r)
    uvl=bm.loops.layers.uv.new('UVMap')
    for f,i,k in faces:
        for l in f.loops:
            ri=[j for j,r in enumerate(rings) if l.vert in r][0]; kk=rings[ri].index(l.vert)
            if ri==0 and i==n-1: ri=n
            l[uvl].uv=((ri/n)*(uvrep or 1),kk/seg)
    m=bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(m); bm.free()
    o_=link(bpy.data.objects.new(name,m)); act(o_); bpy.ops.object.shade_smooth(); return o_
rib=lambda col: mat('GBOY_rib_'+col[0],col[1],0.9)
trims={'shirt':[],'shorts':[],'hood':[],'shoes':[]}
# shirt: ribbed crew collar, sleeve hems, bottom hem
for lp in boundary_loops(shirt.data):
    c=sum(lp,Vector())/len(lp)
    if c.z>0.72: o_=sweep('collar',lp,0.0065,0.010,uvrep=60,shift=0.002); o_.data.materials.append(rib(('shirt',cols['shirt'])))
    elif abs(c.x)>0.15: o_=sweep('sleevehem',lp,0.0055,0.0065,shift=0.003); o_.data.materials.append(shirt.data.materials[0])
    else: o_=sweep('hem',lp,0.005,0.006,shift=0.002); o_.data.materials.append(shirt.data.materials[0])
    trims['shirt'].append(o_)
# shorts: waistband + belt loops, rolled cuff edges, slanted front pockets
sb_=BVHTree.FromObject(shorts,bpy.context.evaluated_depsgraph_get())
for lp in boundary_loops(shorts.data):
    c=sum(lp,Vector())/len(lp)
    if c.z>0.48:
        o_=sweep('waistband',lp,0.0075,0.014,shift=0.003); o_.data.materials.append(shorts.data.materials[0]); trims['shorts'].append(o_)
        for ang in (-150,-100,-60,-30,30,60,100,150):
            a_=math.radians(ang-90)
            best=min(lp,key=lambda p: abs(math.atan2(p.y-c.y,p.x-c.x)-a_) if abs(math.atan2(p.y-c.y,p.x-c.x)-a_)<math.pi else 9)
            d=(best-c); d.z=0; d.normalize()
            bpy.ops.mesh.primitive_cube_add(size=1,location=best+d*0.010+Vector((0,0,-0.008)))
            bl=bpy.context.object; bl.scale=(0.009,0.004,0.022); bl.rotation_euler=(0,0,math.atan2(d.y,d.x)+math.pi/2)
            bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bl.data.materials.append(shorts.data.materials[0]); trims['shorts'].append(bl)
    else:
        o_=sweep('cuffroll',lp,0.006,0.006,shift=0.002); o_.data.materials.append(shorts.data.materials[0]); trims['shorts'].append(o_)
for sx in (1,-1):
    pts=[]
    for i in range(12):
        t=i/11; x=sx*(0.055+0.075*t); z=0.505-0.075*t
        hit=sb_.ray_cast(Vector((x,-0.5,z)),Vector((0,1,0)))
        if not hit[0]:
            hit=sb_.ray_cast(Vector((sx*0.5,-0.02,z)),Vector((-sx,0,0)))
        if hit[0]: pts.append(hit[0]+hit[1]*0.003)
    if len(pts)>4:
        o_=sweep('pocket',pts,0.0028,0.0028,seg=6,closed=False,smooth=2); o_.data.materials.append(shorts.data.materials[0]); trims['shorts'].append(o_)
# hood: thick rolled rim around the face opening + soft hem at the bottom edge (no visible cut rim)
for lp in boundary_loops(hood.data):
    c=sum(lp,Vector())/len(lp)
    if c.y<-0.08 and c.z>0.9: o_=sweep('hoodrim',lp,0.016,0.016,seg=12,shift=-0.004,smooth=8)
    else: o_=sweep('hoodhem',lp,0.0065,0.0065,seg=10,shift=-0.002,smooth=6)
    o_.data.materials.append(hood.data.materials[0]); trims['hood'].append(o_)
# sneakers: small white side patch (decal), joined after the bake
shbv=BVHTree.FromObject(shoes,bpy.context.evaluated_depsgraph_get())
patches=[]
for sx in (1,-1):
    bpy.ops.mesh.primitive_circle_add(vertices=24,radius=1,fill_type='TRIFAN',rotation=(0,math.radians(90),0))
    e=bpy.context.object; e.scale=(0.011,0.019,1); e.location=(sx*0.5,-0.035,0.062)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    for v in e.data.vertices:
        hit=shbv.ray_cast(Vector((sx*0.5,v.co.y,v.co.z)),Vector((-sx,0,0)))
        if hit[0]: v.co=hit[0]+hit[1]*0.0015
    patches.append(e)
act(patches[0]); patches[1].select_set(True); bpy.ops.object.join(); patch=bpy.context.object; patch.name='SHOEPATCH'
patch.data.materials.append(mat('GBOY_shoe_patch',(0.92,0.92,0.9),0.6))
for o in (shirt,shorts,socks): solidify(o,0.004)
btn.data.materials.append(shorts.data.materials[0])
act(shorts); btn.select_set(True); bpy.ops.object.join()

solidify(hood,0.008,mat_off=1)
for key,obj in (('shirt',shirt),('shorts',shorts),('hood',hood)):
    act(obj)
    for t in trims[key]: t.select_set(True)
    bpy.ops.object.join()
for o in (hood,shirt,shorts,socks,bow):
    act(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
for o in (shirt,shorts,socks,hood,shoes,bow): act(o); bpy.ops.object.shade_smooth()
# UVs: smart project everywhere, cylindrical on socks (for ribs)
for o in (body,hands,head,shirt,shorts,hood,shoes,bow,eyeo):
    act(o)
    for f in o.data.polygons: f.select = not o.data.materials[f.material_index].name.startswith('GBOY_rib')
    if o.data.uv_layers: pass
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0.02); bpy.ops.object.mode_set(mode='OBJECT')
uvl=socks.data.uv_layers.new(name='UVMap')
for p in socks.data.polygons:
    for li in p.loop_indices:
        co=socks.data.vertices[socks.data.loops[li].vertex_index].co
        cx=math.copysign(0.10,co.x); a=math.atan2(co.y-0.012,co.x-cx)
        uvl.data[li].uv=((a/(2*math.pi))%1.0,co.z*6)
bpy.data.objects.remove(ref)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'pieces_geo.blend')
for o in bpy.data.objects:
    if o.type=='MESH': print(o.name,'faces',len(o.data.polygons),'verts',len(o.data.vertices))
