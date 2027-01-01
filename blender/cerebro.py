"""Recebe o córtex do C++, calcula a luz ambiente nos sulcos, simplifica a malha para a página e fotografa.

uso: python3 blender/cerebro.py CORTEX.bin [pasta das fotos]      (precisa de: pip install bpy numpy)
grava public/modelos/cerebro.bin: posição, normal, relevo, luz, cor da área e a nota mais próxima, em inteiros curtos
"""
import math, os, struct, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector

aqui = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b = open(sys.argv[1], "rb").read()
n, m = struct.unpack("<II", b[:8])
v = np.frombuffer(b, "<f4", n * 5, 8).reshape(n, 5)
f = np.frombuffer(b, "<u4", m * 3, 8 + n * 20).reshape(m, 3)
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene


def malha(nome, pos, faces, cor=None):
    me = bpy.data.meshes.new(nome)
    me.from_pydata(pos.tolist(), [], faces.tolist())
    me.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
    o = bpy.data.objects.new(nome, me)
    cena.collection.objects.link(o)
    return o


# Blender usa z para cima; a página usa y
def vira(p): return np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)


o = malha("cortex", vira(v[:, :3]), f)
a = o.data.attributes.new("dados", "FLOAT_COLOR", "POINT")
a.data.foreach_set("color", np.stack([v[:, 3], v[:, 4] / 2, v[:, 3] * 0, np.ones(n)], 1).ravel().astype("f4"))

cena.render.engine = "CYCLES"
cena.cycles.device = "CPU"
cena.cycles.use_denoising = True


def material():
    m = bpy.data.materials.new("cortex")
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    at = t.nodes.new("ShaderNodeAttribute"); at.attribute_name = "dados"
    sep = t.nodes.new("ShaderNodeSeparateColor")
    r = t.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].color = (0.16, 0.022, 0.018, 1)
    r.color_ramp.elements[1].color = (0.72, 0.30, 0.20, 1)
    r.color_ramp.elements[0].position = 0.15
    t.links.new(at.outputs["Color"], sep.inputs[0]); t.links.new(sep.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.34
    b.inputs["Subsurface Weight"].default_value = 0.25
    b.inputs["Subsurface Radius"].default_value = (0.12, 0.04, 0.02)
    b.inputs["Coat Weight"].default_value = 0.5
    b.inputs["Coat Roughness"].default_value = 0.12
    return m


o.data.materials.append(material())


def luz(pos, tam, forca, cor):
    d = bpy.data.lights.new("l", "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y = tam; d.energy = forca; d.color = cor
    q = bpy.data.objects.new("l", d); q.location = pos; q.rotation_mode = "QUATERNION"; q.rotation_quaternion = (-Vector(pos)).to_track_quat("-Z", "Y"); cena.collection.objects.link(q)


def fotografar(pasta, vistas, l=900, a=640, amostras=24):
    luz((3, -3, 5), (3, 2), 330, (1, .93, .85)); luz((-5, 2, 2), (1, 4), 240, (1, .55, .2)); luz((1, 5, 1), (4, 2), 160, (.5, .6, 1))
    w = bpy.data.worlds.new("m"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.03, .022, .012, 1); cena.world = w
    c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); c.data.lens = 70; cena.collection.objects.link(c); cena.camera = c
    cena.cycles.samples = amostras; cena.render.resolution_x, cena.render.resolution_y = l, a; cena.view_settings.view_transform = "AgX"
    for nome, p in vistas.items():
        c.location = p; c.rotation_mode = "QUATERNION"; c.rotation_quaternion = (Vector((0, 0, -.08)) - c.location).to_track_quat("-Z", "Y")
        cena.render.filepath = f"{pasta}/{nome}.png"; bpy.ops.render.render(write_still=True)


def assar():
    """luz ambiente em cada vértice, com os sulcos mais escuros"""
    at = o.data.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
    o.data.color_attributes.active_color = at
    w = bpy.data.worlds.new("ao"); w.light_settings.distance = 0.35; cena.world = w
    cena.cycles.samples = 48
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    c = np.empty(n * 4, "f4"); at.data.foreach_get("color", c)
    return c.reshape(n, 4)[:, 0]


def exportar(ao, faces, nome, cores):
    from scipy.spatial import cKDTree
    nn = np.empty(n * 3, "f4"); o.data.vertex_normals.foreach_get("vector", nn); nn = nn.reshape(n, 3)
    mod = o.modifiers.new("d", "DECIMATE"); mod.ratio = faces / m; mod.use_collapse_triangulate = True
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.remove(mod)
    me.calc_loop_triangles()
    p = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", p); p = p.reshape(-1, 3)
    t = np.empty(len(me.loop_triangles) * 3, "i4"); me.loop_triangles.foreach_get("vertices", t)
    _, q = cKDTree(vira(v[:, :3])).query(p)                     # relevo e normal vêm da malha cheia
    desvira = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    g = np.zeros(len(p), np.dtype([("p", "<i2", 3), ("nota", "<u2"), ("n", "i1", 3), ("dobra", "u1"), ("cor", "u1", 3), ("ao", "u1")]))
    g["p"] = np.round(desvira(p) * 16000); g["n"] = np.round(desvira(nn[q]) * 127); g["nota"] = qi[q, 0]; g["dobra"] = np.clip(v[q, 3], 0, 1) * 255; g["ao"] = np.clip(ao[q], 0, 1) * 255; g["cor"] = cores[q]
    assert len(p) < 65536
    with open(f"{aqui}/public/modelos/{nome}.bin", "wb") as s:
        s.write(struct.pack("<II", len(p), len(t))); s.write(g.tobytes()); s.write(t.astype("<u2").tobytes())
    print(nome, len(p), len(t) // 3, os.path.getsize(f"{aqui}/public/modelos/{nome}.bin") // 1024, "KB")


if len(sys.argv) > 2:
    fotografar(sys.argv[2], {"lado": (6.6, -4.6, 1.7)}, 1920, 1080, 40)
    fotografar(sys.argv[2], {"frente": (5.4, -9.4, 2.7)}, 900, 1223, 40)
else:
    # cada ponto do córtex ganha a cor da área das notas vizinhas, como num mapa funcional
    from scipy.spatial import cKDTree
    fb = open(aqui + "/public/modelos/fina.bin", "rb").read(); k = struct.unpack("<I", fb[:4])[0]
    pn = np.frombuffer(fb, "<i2", k * 3, 8).reshape(k, 3) / 10000
    import json
    ar = json.load(open(aqui + "/public/modelos/fina.json"))["areas"]
    AREAS = ["ffd9a0", "ffc81e", "ff8a3c", "ffe27a", "ff6b4a", "f7931a", "7ad7c4", "ff9ec7", "8fb4ff", "b7e36a", "ffb300", "b79bff", "6fd0ff", "d9d2bd", "ff7fb0", "ffd0e4"]
    rgb = np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in AREAS])[np.array(ar) % 16]
    di, qi = cKDTree(pn).query(v[:, :3], 7); w = 1 / (di + .02) ** 2; cores = ((rgb[qi] * w[..., None]).sum(1) / w.sum(1)[:, None]).astype("u1")
    ao = assar(); print("ao", ao.min(), ao.mean(), ao.max())
    exportar(ao, 72000, "cerebro", cores); exportar(ao, 26000, "cerebro-leve", cores)
