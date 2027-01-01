"""Recebe os neurônios do C++, alisa, simplifica e grava public/modelos/neuronios.bin. Com uma pasta, também fotografa a cena.

uso: python3 blender/neuronios.py n1.bin n2.bin n3.bin n4.bin [--foto saida.png]
"""
import json, os, struct, sys
import bpy
import numpy as np
from mathutils import Vector

aqui = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
arqs = [a for a in sys.argv[1:] if a.endswith(".bin")]
foto = sys.argv[sys.argv.index("--foto") + 1] if "--foto" in sys.argv else None
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
objs, partes, ind, pos = [], [], [], 0
for a in arqs:
    b = open(a, "rb").read(); n, m = struct.unpack("<II", b[:8])
    v = np.frombuffer(b, "<f4", n * 4, 8).reshape(n, 4); f = np.frombuffer(b, "<u4", m * 3, 8 + n * 16).reshape(m, 3)
    me = bpy.data.meshes.new(a); me.from_pydata(v[:, :3].tolist(), [], f.tolist()); me.polygons.foreach_set('use_smooth', np.ones(m, bool)); o = bpy.data.objects.new(a, me); cena.collection.objects.link(o)
    s = o.modifiers.new("s", "SMOOTH"); s.factor, s.iterations = .5, 2
    objs.append(o)
    if foto: continue
    for alvo in (8000, 2200):
        d = o.modifiers.new("d", "DECIMATE"); d.ratio = alvo / m
        q = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.remove(d); q.calc_loop_triangles()
        from scipy.spatial import cKDTree
        p = np.array([x.co for x in q.vertices]); nn = np.array([x.vector for x in q.vertex_normals]); t = np.array([x.vertices for x in q.loop_triangles]); _, k = cKDTree(v[:, :3]).query(p)
        g = np.zeros(len(p), np.dtype([("p", "<i2", 3), ("c", "<u2"), ("n", "i1", 3), ("x", "u1")])); g["p"] = np.round(p * 12000); g["c"] = np.clip(v[k, 3], 0, 1) * 65535; g["n"] = np.round(nn * 127)
        dados = g.tobytes() + t.astype("<u2").tobytes(); dados += b"\0" * (-len(dados) % 4)
        ind.append(dict(v=len(p), t=len(t) * 3, de=pos)); partes.append(dados); pos += len(dados)
if not foto:
    c = json.dumps(ind).encode(); c += b" " * (-len(c) % 4)
    open(aqui + "/public/modelos/neuronios.bin", "wb").write(struct.pack("<I", len(c)) + c + b"".join(partes)); print(ind, os.path.getsize(aqui + "/public/modelos/neuronios.bin") // 1024, "KB"); sys.exit()
m = bpy.data.materials.new("n"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (.9, .42, .10, 1); b.inputs["Roughness"].default_value = .35; b.inputs["Subsurface Weight"].default_value = .5; b.inputs["Subsurface Radius"].default_value = (.1, .05, .02); b.inputs["Emission Color"].default_value = (1, .35, .05, 1); b.inputs["Emission Strength"].default_value = .12
import random; random.seed(4)
base = list(objs)
for o in base: o.data.materials.append(m)
for i in range(26):
    o = bpy.data.objects.new("i", base[i % 4].data); cena.collection.objects.link(o); s = o.modifiers.new("s", "SMOOTH"); s.factor, s.iterations = .5, 3; o.location = (random.uniform(-3.4, 3.4), random.uniform(.6, 7), random.uniform(-2, 2)); o.rotation_euler = [random.uniform(0, 6.3) for _ in range(3)]; o.scale = [random.uniform(.7, 1.15)] * 3
for o, p in zip(base, ((-.25, 0, -.05), (1.45, 1.1, .35), (-1.7, .9, -.35), (.6, 2.2, -.9))): o.location = p; o.rotation_euler = (1.35, .3 * p[0], .5)
for p, t, e, c in (((-3, -3, 3), 2, 170, (1, .8, .5)), ((3.5, 1, 1), 2, 190, (1, .25, .45)), ((0, 5, -3), 4, 260, (.35, .3, 1))):
    d = bpy.data.lights.new("l", "AREA"); d.size, d.energy, d.color = t, e, c; l = bpy.data.objects.new("l", d); l.location = p; l.rotation_mode = "QUATERNION"; l.rotation_quaternion = (Vector((0, 1, 0)) - l.location).to_track_quat("-Z", "Y"); cena.collection.objects.link(l)
w = bpy.data.worlds.new("m"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.018, .010, .004, 1); cena.world = w
c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); c.data.lens = 42; c.location = (0, -2.7, .35); c.rotation_euler = (1.45, 0, 0); c.data.dof.use_dof = True; c.data.dof.focus_distance = 2.6; c.data.dof.aperture_fstop = .55; cena.collection.objects.link(c); cena.camera = c
cena.render.engine = "CYCLES"; cena.cycles.samples = 56; cena.cycles.use_denoising = True; cena.render.resolution_x, cena.render.resolution_y = 1920, 1080; cena.view_settings.view_transform = "AgX"; cena.view_settings.look = "AgX - Punchy"; cena.render.filepath = foto
bpy.ops.render.render(write_still=True)
