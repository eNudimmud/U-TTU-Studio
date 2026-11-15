"""Bender headless auto-rig for an arbitrary humanoid GLB (image-to-3D style output).
usage: blender -b -P autorig.py -- in.glb outdir [--tris 30000] [--lowpoly remesh|decimate]
        [--tex 2048] [--height 1.0] [--up auto|gltf] [--noproof]
Steps (each timed, peak RSS logged): import, normalise, cleanup, lowpoly(+bake), landmarks,
armature, skin (heat -> proxy-heat -> envelope), animations, export, ragdoll json, proof renders."""
import bpy, bmesh, sys, os, json, math, time, resource, argparse, subprocess
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree

ap = argparse.ArgumentParser()
ap.add_argument('inp'); ap.add_argument('out')
ap.add_argument('--tris', type=int, default=30000)
ap.add_argument('--lowpoly', default='remesh', choices=['remesh', 'decimate'])
ap.add_argument('--tex', type=int, default=2048)
ap.add_argument('--height', type=float, default=1.0, help='target height in m (scale unknown in input)')
ap.add_argument('--up', default='auto', choices=['auto', 'gltf'])
ap.add_argument('--noproof', action='store_true')
A = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
os.makedirs(A.out, exist_ok=True)
REPORT = {'input': os.path.abspath(A.inp), 'args': vars(A), 'steps': [], 'notes': []}
T0 = time.perf_counter(); _t = [T0]

def rss_mb(): return round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024, 1)
def step(name, **kw):
    now = time.perf_counter(); d = {'step': name, 'sec': round(now - _t[0], 2), 'peak_rss_mb': rss_mb()}; d.update(kw)
    REPORT['steps'].append(d); _t[0] = now; print('STEP', json.dumps(d), flush=True)
def note(s): REPORT['notes'].append(s); print('NOTE', s, flush=True)
def tris(ob): return sum(len(p.vertices) - 2 for p in ob.data.polygons)
def sel_only(*obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]
def verts_np(me):
    a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); return a.reshape(-1, 3)

# ---------------------------------------------------------------- 1 import
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A.inp)
meshes = [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons)]
for o in meshes:
    for m in list(o.modifiers): o.modifiers.remove(m)
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
for o in list(bpy.data.objects):
    if o not in meshes: bpy.data.objects.remove(o)
sel_only(*meshes)
if len(meshes) > 1: bpy.ops.object.join()
HI = bpy.context.view_layer.objects.active; HI.name = 'HighPoly'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for vg in list(HI.vertex_groups): HI.vertex_groups.remove(vg)
step('import', tris_in=tris(HI), objects_in=len(meshes), file_mb=round(os.path.getsize(A.inp) / 1e6, 1))

# ---------------------------------------------------------------- 2 normalise (up, facing, scale)
V = verts_np(HI.data).astype(np.float64)
rng = np.random.default_rng(0)
S = V[rng.choice(len(V), min(len(V), 200000), replace=False)]
c0 = S.mean(0); C = np.cov((S - c0).T); ev, evec = np.linalg.eigh(C)   # ascending
e_depth, e2, e1 = evec[:, 0], evec[:, 1], evec[:, 2]

def slice_clusters_x(h, x, lo, hi, nb=150):
    m = (h >= lo) & (h < hi)
    if m.sum() < 30: return 0
    xs = x[m]; span = x.max() - x.min()
    hist, _ = np.histogram(xs, bins=nb, range=(x.min(), x.min() + span))
    occ = hist > max(1, 0.002 * m.sum()); runs = 0; prev = False
    for o in occ:
        if o and not prev: runs += 1
        prev = o
    return runs

def humanoid_score(P, up, lat, dep):
    h = P @ up; h = (h - h.min()) / (np.ptp(h) + 1e-12); x = P @ lat; y = P @ dep
    legs = np.mean([slice_clusters_x(h, x, z, z + 0.02) >= 2 for z in np.arange(0.04, 0.2, 0.02)])
    top1 = np.mean([slice_clusters_x(h, x, z, z + 0.02) == 1 for z in np.arange(0.74, 0.9, 0.02)])
    w = lambda lo, hi: np.ptp(x[(h >= lo) & (h < hi)]) if ((h >= lo) & (h < hi)).sum() > 10 else 0
    return legs + top1 + 0.5 * (w(0.9, 1.0) < w(0.4, 0.8))

cands = []
gltf_up = np.array([0, 0, 1.0])
if A.up == 'gltf':
    cands = [(gltf_up, 9)]
else:
    for u in (e1, -e1, e2, -e2):
        lat = e2 if abs(u @ e1) > 0.5 else e1
        s = humanoid_score(S, u, lat, e_depth) + (0.25 if u @ gltf_up > 0.9 else 0)
        cands.append((u, s))
up, upscore = max(cands, key=lambda t: t[1])
up = up / np.linalg.norm(up)
# depth axis: orthogonalise against up, use PCA depth
dep = e_depth - (e_depth @ up) * up; dep /= np.linalg.norm(dep)
lat = np.cross(dep, up)
h = S @ up; hmin, H0 = h.min(), np.ptp(h); hn = (h - hmin) / H0
y = S @ dep; x = S @ lat
# facing: toes stick out in front of the ankle more than the heel behind
legm = (hn > 0.06) & (hn < 0.12); footm = hn < 0.03
yc_leg = np.median(y[legm]) if legm.sum() > 20 else np.median(y)
front_ext = yc_leg - y[footm].min(); back_ext = y[footm].max() - yc_leg
forward = -dep if front_ext > back_ext else dep      # unit vector the character faces
facing_conf = round(float(abs(front_ext - back_ext) / (front_ext + back_ext + 1e-9)), 3)
back = -forward
X = np.cross(back, up)            # character left = +X, back = +Y, up = +Z (Blender: faces -Y)
R = np.stack([X, back, up])       # rows
scale = A.height / H0
P = (V - c0) @ R.T * scale
P[:, 2] -= P[:, 2].min()
mid = (P[:, 2] > 0.35 * A.height) & (P[:, 2] < 0.6 * A.height)
P[:, 0] -= np.median(P[mid, 0]); P[:, 1] -= np.median(P[mid, 1])
HI.data.vertices.foreach_set('co', P.astype(np.float32).ravel()); HI.data.update()
Hh = A.height
step('normalise', up_score=round(float(upscore), 2), all_up_scores=[round(float(s), 2) for _, s in cands],
     facing_confidence=facing_conf, scale_factor=round(float(scale), 5), src_height=round(float(H0), 5))

# ---------------------------------------------------------------- 3 cleanup
sel_only(HI); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
nv0 = len(HI.data.vertices)
bpy.ops.mesh.remove_doubles(threshold=1e-5 * Hh)
bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.delete_loose(use_verts=True, use_edges=True, use_faces=False)
bpy.ops.object.mode_set(mode='OBJECT')
me = HI.data; nv = len(me.vertices)
E = np.empty(len(me.edges) * 2, np.int64); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2)
lab = np.arange(nv)
for it in range(200):
    a, b = lab[E[:, 0]], lab[E[:, 1]]; m = np.minimum(a, b)
    new = lab.copy(); np.minimum.at(new, a, m); np.minimum.at(new, b, m)
    for _ in range(4): new = new[new]
    if np.array_equal(new, lab): break
    lab = new
uniq, inv, cnt = np.unique(lab, return_inverse=True, return_counts=True)
Pv = verts_np(me)
bbmin = np.full((len(uniq), 3), np.inf); bbmax = np.full((len(uniq), 3), -np.inf)
np.minimum.at(bbmin, inv, Pv); np.maximum.at(bbmax, inv, Pv)
diag = np.linalg.norm(bbmax - bbmin, axis=1)
small = (cnt < 0.0005 * nv) & (diag < 0.015 * Hh)        # floaters: tiny AND few verts
kill = small[inv]
if kill.any():
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(kill)[0]], context='VERTS'); bm.to_mesh(me); bm.free()
me.update()
nonman = None
bm = bmesh.new(); bm.from_mesh(me)
nonman = sum(1 for e in bm.edges if not e.is_manifold); bm.free()
step('cleanup', verts_before=nv0, verts_after=len(me.vertices), islands=int(len(uniq)), islands_removed=int(small.sum()),
     uf_iters=it + 1, nonmanifold_edges=int(nonman), tris=tris(HI))

# ---------------------------------------------------------------- 4 facing check + landmarks (on the high-poly)
def surface_sample(ob, n):
    me = ob.data; me.calc_loop_triangles()
    tri = np.empty(len(me.loop_triangles) * 3, np.int64); me.loop_triangles.foreach_get('vertices', tri); tri = tri.reshape(-1, 3)
    Vv = verts_np(me).astype(np.float64); a, b, c = Vv[tri[:, 0]], Vv[tri[:, 1]], Vv[tri[:, 2]]
    ar = 0.5 * np.linalg.norm(np.cross(b - a, c - a), axis=1); k = rng.choice(len(tri), n, p=ar / ar.sum())
    u, v = rng.random(n), rng.random(n); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]
    return a[k] + u[:, None] * (b[k] - a[k]) + v[:, None] * (c[k] - a[k])
Q = surface_sample(HI, 400000)
Z = Q[:, 2]; CELL = Hh / 110
if os.environ.get('AR_DEBUG'): np.save(os.path.join(A.out, '_Q.npy'), Q)

def comps(z0, dz=Hh / 100):
    """2D connected components of a horizontal slab -> list of dicts (cells of CELL, 1-cell closing)."""
    m = (Z >= z0 - dz / 2) & (Z < z0 + dz / 2); pts = Q[m]
    if len(pts) < 10: return []
    ij = np.floor(pts[:, :2] / CELL).astype(int); mn = ij.min(0); ij -= mn
    W, Hg = ij.max(0) + 3
    g = np.zeros((W, Hg), bool); g[ij[:, 0] + 1, ij[:, 1] + 1] = True
    gd = g  # no dilation: feet/legs of chibi meshes can be only 2 cells apart
    labg = np.zeros_like(gd, int); n = 0
    for s0 in zip(*np.nonzero(gd)):
        if labg[s0]: continue
        n += 1; st = [s0]; labg[s0] = n
        while st:
            i, j = st.pop()
            for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                a2, b2 = i + di, j + dj
                if 0 <= a2 < W and 0 <= b2 < Hg and gd[a2, b2] and not labg[a2, b2]: labg[a2, b2] = n; st.append((a2, b2))
    pl = labg[ij[:, 0] + 1, ij[:, 1] + 1]; out = []
    for k in range(1, n + 1):
        q = pts[pl == k]
        if len(q) < 8: continue
        out.append({'c': q.mean(0), 'xmin': q[:, 0].min(), 'xmax': q[:, 0].max(), 'ymin': q[:, 1].min(), 'ymax': q[:, 1].max(),
                    'n': len(q), 'pts': q, 'cells': set(map(tuple, np.floor(q[:, :2] / CELL).astype(int)))})
    return out

def side_comp(cs, sg):
    cs = [c for c in cs if sg * c['c'][0] > 0 and sg * c['xmin'] > -0.01 * Hh]
    return max(cs, key=lambda c: c['n']) if cs else None

# feet + ankles per side (used for facing and for legs)
def feet():
    out = {}
    for s, sg in (('L', 1), ('R', -1)):
        f0 = side_comp(comps(0.012 * Hh), sg)
        if f0 is None: return None
        Df = f0['ymax'] - f0['ymin']; ank = 0.06 * Hh
        for z in np.arange(0.015, 0.15, 0.004) * Hh:
            c = side_comp(comps(z), sg)
            if c and (c['ymax'] - c['ymin']) < 0.6 * Df: ank = z; break
        # shin centre above the shoe = where the leg really stands (toes stick out in front of it)
        sh = []
        for z in np.arange(ank + 0.04 * Hh, ank + 0.12 * Hh, 0.01 * Hh):
            cs = [c for c in comps(z) if abs(c['c'][0] - f0['c'][0]) < 0.06 * Hh and f0['ymin'] - 0.02 * Hh < c['c'][1] < f0['ymax'] + 0.02 * Hh]
            if cs: sh.append(min(cs, key=lambda c: c['ymax'] - c['ymin'])['c'])
        ca = side_comp(comps(ank + 0.01 * Hh), sg)
        ya = float(np.median([p[1] for p in sh])) if sh else (ca['c'][1] if ca else f0['c'][1])
        out[s] = {'f0': f0, 'ank': ank, 'ya': ya, 'xa': ca['c'][0] if ca else f0['c'][0], 'ya_ankle': ca['c'][1] if ca else ya}
    return out
FT = feet(); flipped = False
if FT:
    fr = sum(ft['ya'] - ft['f0']['ymin'] for ft in FT.values()); bk = sum(ft['f0']['ymax'] - ft['ya'] for ft in FT.values())
    facing_conf2 = round(float(abs(fr - bk) / (fr + bk + 1e-9)), 3)
    if bk > fr:   # toes point to +Y -> character faces +Y: turn 180 deg about Z
        flipped = True
        Pv = verts_np(HI.data); Pv[:, :2] *= -1; HI.data.vertices.foreach_set('co', Pv.ravel()); HI.data.update()
        Q[:, :2] *= -1; FT = feet()
else:
    facing_conf2 = 0; note('feet not separable at floor level -> facing kept from PCA cue')
yb = float(np.mean([ft['ya'] for ft in FT.values()])) if FT else 0.0

def central(cs, yp=None):
    """component that contains the probe (0, yp), else the nearest one to it."""
    if not cs: return None
    yp = yb if yp is None else yp
    cell = (int(np.floor(0 / CELL)), int(np.floor(yp / CELL)))
    for c in cs:
        if cell in c['cells'] or (cell[0] - 1, cell[1]) in c['cells']: return c
    return min(cs, key=lambda c: np.min(np.hypot(c['pts'][:, 0], c['pts'][:, 1] - yp)))

# crotch: vertical rays from the floor between the legs (robust to capes/skirts behind)
bvh_hi = BVHTree.FromObject(HI, bpy.context.evaluated_depsgraph_get())
hits = []
for dy in np.linspace(-0.03, 0.03, 7) * Hh:
    r = bvh_hi.ray_cast(Vector((0.0, yb + dy, -0.01 * Hh)), Vector((0, 0, 1)))
    if r[0] is not None: hits.append(r[0].z)
crotch = float(np.median(hits)) if hits else 0.45 * Hh
if not hits or crotch < 0.08 * Hh or crotch > 0.7 * Hh:
    note(f'crotch ray test implausible ({crotch / Hh:.2f}H) -> fallback 0.45H'); crotch = 0.45 * Hh
def leg_at(z, sg):
    cs = [c for c in comps(z) if sg * c['c'][0] > 0 and abs(c['c'][1] - yb) < 0.08 * Hh]
    return max(cs, key=lambda c: c['n']) if cs else None
seg = Hh - crotch
def cwidth(z):
    c = central(comps(z)); return ((c['xmax'] - c['xmin']) if c else np.inf, c)
def uwidth(z):
    cs = [c for c in comps(z) if c['xmin'] <= 0.01 * Hh and c['xmax'] >= -0.01 * Hh]
    return (max(c['xmax'] for c in cs) - min(c['xmin'] for c in cs)) if cs else np.inf
waist = [cwidth(crotch + f * seg)[0] for f in np.linspace(0.08, 0.3, 8)]
tw = float(np.median([w for w in waist if np.isfinite(w)])) / 2
# neck: narrowest point relative to the widest part above it (head), searched in the upper body
zz = np.arange(crotch + 0.35 * seg, Hh - 0.03 * seg, Hh / 200); ww = np.array([uwidth(z) for z in zz])
ww[~np.isfinite(ww)] = np.nan
best = None
for i, z in enumerate(zz):
    if z > Hh - 0.08 * seg or np.isnan(ww[i]): continue
    above = ww[i + 1:]; above = above[~np.isnan(above)]
    if len(above) < 5: continue
    r = ww[i] / np.max(above)
    if best is None or r < best[1]: best = (z, r)
neck_z = best[0] if best else crotch + 0.8 * seg
yc_at = lambda z: (central(comps(z)) or {'c': np.array([0, yb, z])})['c'][1]
neck_base = neck_z - 0.05 * seg; head_base = neck_z + 0.03 * seg
hip_z = crotch + 0.06 * (neck_base - crotch)
J = {}
J['Hips'] = (0.0, yc_at(hip_z), hip_z)
for nm, f in (('Spine', 0.2), ('Spine1', 0.45), ('Spine2', 0.7)):
    z = hip_z + f * (neck_base - hip_z); J[nm] = (0.0, yc_at(z), z)
J['Neck'] = (0.0, yc_at(neck_base), neck_base); J['Head'] = (0.0, yc_at(head_base), head_base)
J['HeadTop_End'] = (0.0, J['Head'][1], Hh)
for s, sg in (('L', 1), ('R', -1)):
    side = 'Left' if s == 'L' else 'Right'
    cl = leg_at(crotch - 0.03 * Hh, sg); lx = cl['c'][0] if cl else sg * 0.5 * tw
    ft = FT[s] if FT else None
    ank = ft['ank'] if ft else 0.06 * Hh
    ankle = (ft['xa'], 0.5 * (ft['ya'] + ft['ya_ankle']), ank) if ft else (lx, yb, ank)
    hip = (lx, J['Hips'][1], hip_z - 0.01 * Hh)
    kz = 0.5 * (hip[2] + ankle[2]); ck = leg_at(kz, sg)
    knee = (ck['c'][0], ck['c'][1] - 0.005 * Hh, kz) if ck else tuple((np.array(hip) + ankle) / 2)
    toe_y = ft['f0']['ymin'] if ft else ankle[1] - 0.1 * Hh
    J[side + 'UpLeg'] = hip; J[side + 'Leg'] = knee; J[side + 'Foot'] = ankle
    J[side + 'ToeBase'] = (ankle[0], ankle[1] + 0.65 * (toe_y - ankle[1]), 0.25 * ankle[2])
    J[side + 'Toe_End'] = (ankle[0], toe_y, 0.2 * ankle[2])
# arms: lateral components + parts of the central component beyond the torso width, near the body plane
arm_diag = {}
SL = [(z, comps(z)) for z in np.arange(crotch - 0.03 * Hh, neck_z - 0.02 * Hh, Hh / 150)]
for s, sg in (('L', 1), ('R', -1)):
    side = 'Left' if s == 'L' else 'Right'
    parts = []
    for z, cs in SL:
        cc = central(cs)
        for c in cs:
            if c is cc:
                p = c['pts']; parts.append(p[(sg * p[:, 0] > tw * 1.15 + 0.01 * Hh) & (np.abs(p[:, 1] - yb) < 0.08 * Hh)])
            elif sg * c['c'][0] > 0.8 * tw and abs(c['c'][1] - yb) < 0.07 * Hh and (c['ymax'] - c['ymin']) < 0.1 * Hh:
                parts.append(c['pts'])          # thin lateral blob near the body plane: arm / hand (capes are deeper)
    Ap = np.concatenate(parts) if parts else np.zeros((0, 3))
    if len(Ap) < 50:
        note(f'{side} arm: too few lateral points ({len(Ap)}), arms glued to torso? -> proportional fallback')
        Sj = np.array([sg * tw * 0.9, J['Spine2'][1], neck_base - 0.03 * seg]); T = Sj + np.array([0, 0, -0.45 * seg])
    else:
        ca = Ap.mean(0); _, _, vt = np.linalg.svd(Ap - ca, full_matrices=False); d = vt[0]
        if d[2] > 0.9 or sg * d[0] < -0.2: d = -d          # point away from the shoulder (down or outward)
        if sg * d[0] < 0 and d[2] > 0: d = -d
        t = (Ap - ca) @ d; T = Ap[np.argmax(t)]; P0 = Ap[np.argmin(t)]
        sw = tw * 0.9
        tt = abs((P0[0] - sg * sw) / d[0]) if abs(d[0]) > 0.15 else 0.06 * Hh
        tt = float(np.clip(tt, 0, 0.12 * Hh))
        Sj = P0 - d * tt; Sj[2] = min(Sj[2], neck_base - 0.01 * seg); Sj[0] = sg * min(max(sg * Sj[0], 0.6 * tw), 1.2 * tw)
        arm_diag[side] = {'n_pts': int(len(Ap)), 'dir': [round(float(v), 3) for v in d]}
    def along(f):
        p = Sj + f * (T - Sj)
        if len(Ap) >= 50:
            L = np.linalg.norm(T - Sj); dd = (T - Sj) / L; tp = (Ap - Sj) @ dd
            mm = np.abs(tp - f * L) < 0.03 * Hh
            if mm.sum() > 10: p = Ap[mm].mean(0)
        return p
    el = along(0.42); el[1] += 0.01 * Hh; wr = along(0.755)
    J[side + 'Shoulder'] = (sg * 0.15 * tw, J['Spine2'][1], Sj[2] + 0.01 * seg)
    J[side + 'Arm'] = tuple(Sj); J[side + 'ForeArm'] = tuple(el); J[side + 'Hand'] = tuple(wr); J[side + 'Hand_End'] = tuple(T)
J = {k: tuple(float(v) for v in p) for k, p in J.items()}
LANDMARK_DIAG = {'crotch_z': round(float(crotch / Hh), 3), 'neck_z': round(float(neck_z / Hh), 3), 'torso_halfwidth': round(tw / Hh, 3),
                 'facing_flipped': flipped, 'facing_conf_feet': facing_conf2, 'arms': arm_diag}
step('landmarks', **LANDMARK_DIAG)

# ---------------------------------------------------------------- 5 low poly (+ bake)
LO = HI.copy(); LO.data = HI.data.copy(); LO.name = 'Character'; bpy.context.collection.objects.link(LO)
sel_only(LO)
if A.lowpoly == 'remesh':
    md = LO.modifiers.new('rm', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = Hh / 200; md.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier='rm')
    t_vox = tris(LO)
dm = LO.modifiers.new('dec', 'DECIMATE'); dm.ratio = min(1.0, A.tris / max(1, tris(LO))); dm.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='dec')
step('lowpoly_geometry', mode=A.lowpoly, tris=tris(LO), **({'voxel_tris': t_vox} if A.lowpoly == 'remesh' else {}))
if A.lowpoly == 'remesh':
    me = LO.data
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.002)
    bpy.ops.object.mode_set(mode='OBJECT')
    step('uv_unwrap', method='smart_project')
    img = bpy.data.images.new('basecolor', A.tex, A.tex)
    mat = bpy.data.materials.new('CharacterMat')
    nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']; tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img
    nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = 0.8
    nt.nodes.active = tn; me.materials.clear(); me.materials.append(mat)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
    sc.render.threads_mode = 'AUTO'
    sel_only(HI, LO)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_selected_to_active=True,
                        cage_extrusion=0.01 * Hh, max_ray_distance=0.04 * Hh, margin=8)
    img.filepath_raw = os.path.join(A.out, 'basecolor.png'); img.file_format = 'PNG'; img.save()
    img.filepath = img.filepath_raw
    step('bake_basecolor', engine='CYCLES_CPU', tex=A.tex, samples=1, hi_tris=tris(HI))
else:
    note('decimate mode: original UVs/texture kept, no bake')

# ---------------------------------------------------------------- 6 armature (Mixamo names, VRM map)
BONES = [  # name, head joint, tail joint, parent
    ('Hips', 'Hips', 'Spine', None), ('Spine', 'Spine', 'Spine1', 'Hips'), ('Spine1', 'Spine1', 'Spine2', 'Spine'),
    ('Spine2', 'Spine2', 'Neck', 'Spine1'), ('Neck', 'Neck', 'Head', 'Spine2'), ('Head', 'Head', 'HeadTop_End', 'Neck')]
for sd in ('Left', 'Right'):
    BONES += [(sd + 'Shoulder', sd + 'Shoulder', sd + 'Arm', 'Spine2'), (sd + 'Arm', sd + 'Arm', sd + 'ForeArm', sd + 'Shoulder'),
              (sd + 'ForeArm', sd + 'ForeArm', sd + 'Hand', sd + 'Arm'), (sd + 'Hand', sd + 'Hand', sd + 'Hand_End', sd + 'ForeArm'),
              (sd + 'UpLeg', sd + 'UpLeg', sd + 'Leg', 'Hips'), (sd + 'Leg', sd + 'Leg', sd + 'Foot', sd + 'UpLeg'),
              (sd + 'Foot', sd + 'Foot', sd + 'ToeBase', sd + 'Leg'), (sd + 'ToeBase', sd + 'ToeBase', sd + 'Toe_End', sd + 'Foot')]
VRM = {'Hips': 'hips', 'Spine': 'spine', 'Spine1': 'chest', 'Spine2': 'upperChest', 'Neck': 'neck', 'Head': 'head'}
for sd, v in (('Left', 'left'), ('Right', 'right')):
    VRM.update({sd + 'Shoulder': v + 'Shoulder', sd + 'Arm': v + 'UpperArm', sd + 'ForeArm': v + 'LowerArm', sd + 'Hand': v + 'Hand',
                sd + 'UpLeg': v + 'UpperLeg', sd + 'Leg': v + 'LowerLeg', sd + 'Foot': v + 'Foot', sd + 'ToeBase': v + 'Toes'})
ad = bpy.data.armatures.new('Rig'); ARM = bpy.data.objects.new('Armature', ad); bpy.context.collection.objects.link(ARM)
sel_only(ARM); bpy.ops.object.mode_set(mode='EDIT')
for nm, hj, tj, par in BONES:
    eb = ad.edit_bones.new(nm); eb.head = J[hj]; eb.tail = J[tj]
    if (eb.tail - eb.head).length < 1e-4 * Hh: eb.tail = eb.head + Vector((0, 0, 0.02 * Hh))
    v = (eb.tail - eb.head).normalized()
    eb.align_roll(Vector((0, 0, 1)) if abs(v.y) > 0.7 else Vector((0, -1, 0)))
    if par: eb.parent = ad.edit_bones[par]; eb.use_connect = (Vector(J[hj]) - ad.edit_bones[par].tail).length < 1e-6
    eb.use_deform = True
bpy.ops.object.mode_set(mode='OBJECT')
step('armature', bones=len(BONES))

# ---------------------------------------------------------------- 7 skinning (heat -> proxy heat -> envelope)
def zero_weight_frac(ob):
    w = np.zeros(len(ob.data.vertices))
    for v in ob.data.vertices:
        for g in v.groups: w[v.index] += g.weight
    return float((w < 1e-4).mean())
def clear_skin(ob):
    for m in list(ob.modifiers): ob.modifiers.remove(m)
    for vg in list(ob.vertex_groups): ob.vertex_groups.remove(vg)
    ob.parent = None
def heat(ob):
    """Blender bone-heat on a x(10/H) scaled temp copy (heat fails silently on ~1 m meshes), groups copied back by index."""
    k = 10.0 / Hh
    tm = ob.copy(); tm.data = ob.data.copy(); ta = ARM.copy(); ta.data = ARM.data.copy()
    for o in (tm, ta): bpy.context.collection.objects.link(o); o.scale = (k, k, k)
    sel_only(tm, ta); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    sel_only(tm, ta); bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    for vg in list(ob.vertex_groups): ob.vertex_groups.remove(vg)
    for g in tm.vertex_groups: ob.vertex_groups.new(name=g.name)
    for v in tm.data.vertices:
        for g in v.groups:
            if g.weight > 1e-4: ob.vertex_groups[tm.vertex_groups[g.group].name].add([v.index], g.weight, 'REPLACE')
    bpy.data.objects.remove(tm); bpy.data.objects.remove(ta)
    ob.parent = ARM; md = ob.modifiers.new('Armature', 'ARMATURE'); md.object = ARM
    return zero_weight_frac(ob)
method = None
zf = heat(LO); REPORT['skin_attempts'] = [{'method': 'heat', 'zero_weight_frac': round(zf, 4)}]
if zf <= 0.02: method = 'heat'
else:
    clear_skin(LO)
    PX = LO.copy(); PX.data = LO.data.copy(); bpy.context.collection.objects.link(PX)
    sel_only(PX); md = PX.modifiers.new('rm', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = Hh / 120
    bpy.ops.object.modifier_apply(modifier='rm')
    zf2 = heat(PX); REPORT['skin_attempts'].append({'method': 'proxy_voxel_heat', 'zero_weight_frac': round(zf2, 4)})
    if zf2 <= 0.02:
        for b in ad.bones: LO.vertex_groups.new(name=b.name)
        sel_only(LO); dt = LO.modifiers.new('dt', 'DATA_TRANSFER'); dt.object = PX; dt.use_vert_data = True
        dt.data_types_verts = {'VGROUP_WEIGHTS'}; dt.vert_mapping = 'POLYINTERP_NEAREST'
        dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
        bpy.ops.object.modifier_apply(modifier='dt')
        method = 'proxy_voxel_heat'
    else:
        clear_skin(LO)
        # fallback: inverse-distance-to-bone-segment weights (numpy), top-3 bones
        Lv0 = verts_np(LO.data).astype(np.float64); nb = [b.name for b in ad.bones]
        D = np.zeros((len(Lv0), len(nb)))
        for k, n in enumerate(nb):
            h0, t0 = np.array(ad.bones[n].head_local), np.array(ad.bones[n].tail_local); ab = t0 - h0
            r = np.clip(((Lv0 - h0) @ ab) / max(ab @ ab, 1e-12), 0, 1); D[:, k] = np.linalg.norm(Lv0 - (h0 + r[:, None] * ab), axis=1)
        Wt = 1.0 / (D / Hh + 1e-3) ** 4; top = np.argsort(-Wt, axis=1)[:, :3]
        for k, n in enumerate(nb): LO.vertex_groups.new(name=n)
        for vi in range(len(Lv0)):
            ws = Wt[vi, top[vi]]; ws = ws / ws.sum()
            for k, w in zip(top[vi], ws):
                if w > 0.02: LO.vertex_groups[nb[k]].add([vi], float(w), 'REPLACE')
        method = 'inverse_distance'
    bpy.data.objects.remove(PX)
    if LO.parent is None:
        LO.parent = ARM; mdf = LO.modifiers.new('Armature', 'ARMATURE'); mdf.object = ARM
# fill any remaining unweighted verts with nearest bone; limit 4 influences + normalise (game engines)
names = [b.name for b in ad.bones]
segs = [(Vector(ad.bones[n].head_local), Vector(ad.bones[n].tail_local)) for n in names]
from mathutils.geometry import intersect_point_line
filled = 0
for v in LO.data.vertices:
    if sum(g.weight for g in v.groups) < 1e-4:
        best = min(range(len(names)), key=lambda i: (v.co - (lambda r: segs[i][0] + (segs[i][1] - segs[i][0]) * max(0, min(1, r)))(intersect_point_line(v.co, *segs[i])[1])).length)
        LO.vertex_groups[names[best]].add([v.index], 1.0, 'REPLACE'); filled += 1
sel_only(LO); bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
bpy.ops.object.mode_set(mode='OBJECT')
step('skinning', method=method, filled_verts=filled, verts=len(LO.data.vertices))

# ---------------------------------------------------------------- 8 procedural animations
sc = bpy.context.scene; sc.render.fps = 30
ARM.rotation_mode = 'QUATERNION'
for pb in ARM.pose.bones: pb.rotation_mode = 'QUATERNION'
REST = {b.name: b.matrix_local.to_quaternion() for b in ad.bones}
def setw(pb, qw): pb.rotation_quaternion = REST[pb.name].inverted() @ qw @ REST[pb.name]
def axq(ax, deg): return Quaternion(Vector(ax), math.radians(deg))
def bdir(n): b = ad.bones[n]; return (b.tail_local - b.head_local).normalized()
def arm_down(sd):
    sg = 1 if sd == 'Left' else -1
    return bdir(sd + 'Arm').rotation_difference(Vector((sg * 0.28, 0.02, -1)).normalized())
P = ARM.pose.bones
def key_all(f):
    for pb in P:
        pb.keyframe_insert('rotation_quaternion', frame=f)
    P['Hips'].keyframe_insert('location', frame=f)
def reset():
    for pb in P: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
ARM.animation_data_create(); ACTS = {}
def make(name, nfr, fn):
    act = bpy.data.actions.new(name); act.use_fake_user = True; ARM.animation_data.action = act
    for f in range(0, nfr + 1, 2):
        reset(); fn(f / nfr * 2 * math.pi); key_all(f)
    tr = ARM.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act); tr.mute = True
    ARM.animation_data.action = None; ACTS[name] = nfr
def idle(ph):
    setw(P['Spine1'], axq((1, 0, 0), 2 * math.sin(ph))); setw(P['Head'], axq((1, 0, 0), -1.5 * math.sin(ph)))
    for sd in ('Left', 'Right'):
        sg = 1 if sd == 'Left' else -1
        setw(P[sd + 'Arm'], axq((0, 1, 0), sg * -2 * math.sin(ph)) @ arm_down(sd)); setw(P[sd + 'ForeArm'], axq((1, 0, 0), -10))
    P['Hips'].location = (0, 0.004 * Hh * math.sin(ph), 0)
def walk(ph):
    for sd, off in (('Left', 0), ('Right', math.pi)):
        p = ph + off; th = -24 * math.sin(p); kn = 5 + 38 * max(0.0, math.sin(p - 0.9 * math.pi / 2)) ** 1.2 if False else 5 + 40 * max(0.0, -math.cos(p + 0.4))
        setw(P[sd + 'UpLeg'], axq((1, 0, 0), th)); setw(P[sd + 'Leg'], axq((1, 0, 0), kn)); setw(P[sd + 'Foot'], axq((1, 0, 0), -0.4 * (th + kn) + 8 * math.sin(p)))
        setw(P[sd + 'Arm'], axq((1, 0, 0), 20 * math.sin(p)) @ arm_down(sd)); setw(P[sd + 'ForeArm'], axq((1, 0, 0), -15 - 10 * max(0, -math.sin(p))))
    setw(P['Spine'], axq((0, 0, 1), 6 * math.sin(ph))); setw(P['Spine2'], axq((0, 0, 1), -8 * math.sin(ph)) @ axq((1, 0, 0), 4))
    P['Hips'].location = (0, 0.012 * Hh * math.cos(2 * ph), 0)
def wave(ph):
    idle(ph * 0.5)
    up = Vector((-0.55, -0.1, 0.83)).normalized()
    setw(P['RightArm'], bdir('RightArm').rotation_difference(up))
    setw(P['RightForeArm'], axq((0, 1, 0), 35 + 28 * math.sin(2 * ph)))
    setw(P['RightHand'], axq((0, 1, 0), 10 * math.sin(2 * ph)))
make('Idle', 60, idle); make('Walk', 32, walk); make('Wave', 48, wave)
step('animations', actions=ACTS, fps=30)

# ---------------------------------------------------------------- 9 export
sel_only(LO, ARM)
glb = os.path.join(A.out, 'character_rigged.glb'); fbx = os.path.join(A.out, 'character_rigged.fbx')
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_animations=True,
                          export_animation_mode='ACTIONS', export_skins=True, export_image_format='JPEG', export_image_quality=90)
t_glb = time.perf_counter() - _t[0]
bpy.ops.export_scene.fbx(filepath=fbx, use_selection=True, add_leaf_bones=False, bake_anim=True, bake_anim_use_all_actions=True,
                         bake_anim_use_nla_strips=False, path_mode='COPY', embed_textures=True, axis_forward='-Z', axis_up='Y')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(A.out, 'character_rigged.blend'))
step('export', glb_mb=round(os.path.getsize(glb) / 1e6, 2), fbx_mb=round(os.path.getsize(fbx) / 1e6, 2), glb_sec=round(t_glb, 2))

# ---------------------------------------------------------------- 10 ragdoll json (Three.js + Rapier)
dom = {}
gi = {g.index: g.name for g in LO.vertex_groups}
Lv = np.array([v.co[:] for v in LO.data.vertices])
for v in LO.data.vertices:
    if v.groups: g = max(v.groups, key=lambda g: g.weight); dom.setdefault(gi[g.group], []).append(v.index)
BODY = ['Hips', 'Spine1', 'Spine2', 'Head']
for sd in ('Left', 'Right'): BODY += [sd + 'Arm', sd + 'ForeArm', sd + 'Hand', sd + 'UpLeg', sd + 'Leg', sd + 'Foot']
MERGE = {'Spine': 'Hips', 'Neck': 'Head', 'LeftShoulder': 'Spine2', 'RightShoulder': 'Spine2', 'LeftToeBase': 'LeftFoot', 'RightToeBase': 'RightFoot'}
LIM = {'Spine1': ('spherical', 30), 'Spine2': ('spherical', 25), 'Head': ('spherical', 45),
       'Arm': ('spherical', 85), 'ForeArm': ('revolute', (0, 145)), 'Hand': ('spherical', 40),
       'UpLeg': ('spherical', 70), 'Leg': ('revolute', (0, 140)), 'Foot': ('revolute', (-35, 40))}
bodies = []; vol = {}
for n in BODY:
    b = ad.bones[n]; h0, t0 = Vector(b.head_local), Vector(b.tail_local)
    idx = dom.get(n, []) + sum((dom.get(k, []) for k, v in MERGE.items() if v == n), [])
    if idx:
        pts = Lv[idx]; ab = np.array(t0 - h0); L2 = float(ab @ ab) or 1e-9
        r = np.clip(((pts - np.array(h0)) @ ab) / L2, 0, 1)
        dist = np.linalg.norm(pts - (np.array(h0) + r[:, None] * ab), axis=1); rad = float(np.percentile(dist, 60))
    else: rad = 0.03 * Hh
    L = (t0 - h0).length; rad = min(rad, 0.45 * L) if n not in ('Hips', 'Spine1', 'Spine2', 'Head') else rad
    half = max(0.0, L / 2 - rad)
    vol[n] = math.pi * rad * rad * (2 * half) + 4 / 3 * math.pi * rad ** 3
    par = b.parent
    while par and par.name not in BODY: par = par.parent
    key = next((k for k in LIM if n.endswith(k)), None); jt = LIM.get(key) if key else None
    joint = None
    if par is not None and jt:
        joint = {'parent': par.name, 'anchor_world': [round(v, 4) for v in h0], 'type': jt[0]}
        if jt[0] == 'spherical': joint['cone_limit_deg'] = jt[1]
        else:
            ax = (Vector((1, 0, 0)) if 'Leg' in n or 'Foot' in n else bdir(n).cross(Vector((0, -1, 0))).normalized())
            joint['axis_world'] = [round(v, 4) for v in ax]; joint['limits_deg'] = list(jt[1])
    bodies.append({'bone': n, 'vrm': VRM.get(n), 'shape': 'capsule', 'radius': round(rad, 4), 'half_height': round(half, 4),
                   'center_world': [round(v, 4) for v in (h0 + t0) / 2], 'axis_world': [round(v, 4) for v in (t0 - h0).normalized()],
                   'joint': joint})
tv = sum(vol.values())
mass_total = round(60 * (Hh / 1.7) ** 3, 2)
for bd in bodies: bd['mass'] = round(mass_total * vol[bd['bone']] / tv, 3)
RAG = {'units': 'meters', 'up': '+Z (Blender) -> glTF +Y: swap (x,y,z)->(x,z,-y)', 'height': Hh, 'mass_total_kg': mass_total,
       'bodies': bodies, 'merged_into_parent': MERGE,
       'note': 'Rapier: spherical->JointData.spherical, revolute->JointData.revolute(anchor, axis) + setLimits. cone limits need a motor/twist clamp in JS.'}
json.dump(RAG, open(os.path.join(A.out, 'ragdoll.json'), 'w'), indent=1)
json.dump({'joints': J, 'diag': LANDMARK_DIAG, 'bones': [b[0] for b in BONES], 'vrm_map': VRM}, open(os.path.join(A.out, 'skeleton.json'), 'w'), indent=1)
step('ragdoll_json', bodies=len(bodies), mass_total_kg=mass_total)

# ---------------------------------------------------------------- 11 depth + edge pass (BVH raycast, engine-free)
dg = bpy.context.evaluated_depsgraph_get(); ARM.animation_data.action = None; reset(); sc.frame_set(0)
bvh = BVHTree.FromObject(LO, dg)
N = 512; xs = np.linspace(-0.6 * Hh, 0.6 * Hh, N); zs_ = np.linspace(1.1 * Hh, -0.05 * Hh, N)
depth = np.zeros((N, N), np.float32); nrm = np.zeros((N, N, 3), np.float32)
for i, zz in enumerate(zs_):
    for j, xx in enumerate(xs):
        hit = bvh.ray_cast(Vector((xx, -3 * Hh, zz)), Vector((0, 1, 0)))
        if hit[0] is not None: depth[i, j] = hit[3]; nrm[i, j] = hit[1]
mask = depth > 0; dn = np.zeros_like(depth)
if mask.any(): d0, d1 = depth[mask].min(), depth[mask].max(); dn[mask] = 1 - 0.85 * (depth[mask] - d0) / max(1e-9, d1 - d0)
np.save(os.path.join(A.out, '_depth.npy'), dn); np.save(os.path.join(A.out, '_normal.npy'), nrm)
step('depth_normal_pass', res=N)

# ---------------------------------------------------------------- 12 proof renders (Workbench)
HI.hide_render = True; HI.hide_set(True)
if not A.noproof:
    sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading
    sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_cavity = False
    sc.render.resolution_x, sc.render.resolution_y = 420, 560; sc.render.film_transparent = False
    sc.world = bpy.data.worlds.new('w') if not sc.world else sc.world
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.2 * Hh
    def place(az):
        a = math.radians(az); d = 4 * Hh; cam.location = (d * math.sin(a), -d * math.cos(a), 0.52 * Hh)
        cam.rotation_euler = (math.radians(90), 0, a)
    # skeleton gizmo
    jm = bpy.data.materials.new('J'); jm.diffuse_color = (1, 0.1, 0.05, 1)
    giz = []
    for nm, hj, tj, par in BONES:
        hp, tp = Vector(J[hj]), Vector(J[tj]); L = (tp - hp).length
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.016 * Hh, location=hp, segments=12, ring_count=6); o = bpy.context.object; o.data.materials.append(jm); giz.append(o)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.007 * Hh, depth=L, location=(hp + tp) / 2, vertices=8); o = bpy.context.object
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(tp - hp); o.data.materials.append(jm); giz.append(o)
    shots = []
    def shot(tag, az, xray=False, frame=None, act=None, gizmo=False, ctype='TEXTURE'):
        for g in giz: g.hide_render = not gizmo
        sh.show_xray = xray; sh.xray_alpha = 0.35; sh.color_type = ctype
        for tr in ARM.animation_data.nla_tracks: tr.mute = (tr.name != act)
        sc.frame_set(frame if frame is not None else 0)
        if act is None: reset()
        place(az); fp = os.path.join(A.out, f'_shot_{len(shots):02d}_{tag}.png'); sc.render.filepath = fp
        bpy.ops.render.render(write_still=True); shots.append((fp, tag))
    # dominant-bone colour attribute for the weights view
    ca = LO.data.color_attributes.new('bonecol', 'BYTE_COLOR', 'POINT')
    pal = np.random.default_rng(3).uniform(0.15, 1, (len(names), 3))
    vgn = {g.index: names.index(g.name) for g in LO.vertex_groups if g.name in names}
    for v in LO.data.vertices:
        col = np.zeros(3)
        for g in v.groups:
            if g.group in vgn: col += g.weight * pal[vgn[g.group]]
        ca.data[v.index].color = (*col, 1)
    shot('rest_front_skeleton', 0, xray=True, gizmo=True)
    shot('rest_side_skeleton', 90, xray=True, gizmo=True)
    shot('weights_dominant_bone', 0, ctype='VERTEX')
    shot('rest_3q', 35)
    shot('idle', 35, frame=15, act='Idle')
    shot('walk_a', 70, frame=8, act='Walk'); shot('walk_b', 70, frame=24, act='Walk')
    shot('wave', 20, frame=12, act='Wave')
    sc.render.resolution_x = sc.render.resolution_y = 0
    json.dump(shots, open(os.path.join(A.out, '_shots.json'), 'w'))
    step('proof_renders', engine='WORKBENCH', images=len(shots), res='420x560')

REPORT['total_sec'] = round(time.perf_counter() - T0, 2); REPORT['peak_rss_mb'] = rss_mb()
REPORT['skin_method'] = method; REPORT['low_tris'] = tris(LO)
json.dump(REPORT, open(os.path.join(A.out, 'report.json'), 'w'), indent=1)
print('DONE', REPORT['total_sec'], 's peak', REPORT['peak_rss_mb'], 'MB', flush=True)
