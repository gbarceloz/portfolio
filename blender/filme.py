"""Filme de 120 quadros: uma linha reta vira cacho e o cacho vira um par de chaves. A rolagem da página escolhe o quadro.

uso: python3 blender/filme.py SAIDA [primeiro] [último]      (precisa de: pip install bpy)
"""
import math, sys
import bpy

saida = sys.argv[1]
de = int(sys.argv[2]) if len(sys.argv) > 2 else 0
ate = int(sys.argv[3]) if len(sys.argv) > 3 else 119
TOTAL, PONTOS = 120, 260

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene


def material(nome, cor, aspero):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*cor, 1)
    b.inputs["Roughness"].default_value = aspero
    b.inputs["Coat Weight"].default_value = 1
    b.inputs["Coat Roughness"].default_value = 0.04
    return m


TINTA = material("tinta", (0.012, 0.016, 0.010), 0.28)
ROSA = material("rosa", (0.80, 0.022, 0.22), 0.30)


def fio(nome, mat):
    c = bpy.data.curves.new(nome, "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = 0.15
    c.bevel_resolution = 10
    c.use_fill_caps = True
    c.twist_mode = "MINIMUM"
    s = c.splines.new("POLY")
    s.points.add(PONTOS - 1)
    c.materials.append(mat)
    o = bpy.data.objects.new(nome, c)
    cena.collection.objects.link(o)
    pontas = []
    for _ in range(3):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.15, segments=40, ring_count=24)
        e = bpy.context.object
        bpy.ops.object.shade_smooth()
        e.data.materials.append(mat)
        pontas.append(e)
    return s, pontas


def suave(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * t * (t * (6 * t - 15) + 10)


# desenho da chave como cadeia de curvas de Bézier, de cima para baixo
def bezier(p, t):
    u = 1 - t
    return tuple(u**3 * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t**3 * p[3][i] for i in range(2))


MEIA = [[(0.78, 1.95), (0.22, 1.98), (0.02, 1.72), (0.02, 1.25)], [(0.02, 1.25), (0.02, 0.62), (0.06, 0.06), (-0.62, 0.0)]]
trilha = [bezier(c, t / 200) for c in MEIA for t in range(200)]
trilha += [(x, -y) for x, y in reversed(trilha)]
acum = [0]
for a, b in zip(trilha, trilha[1:]):
    acum.append(acum[-1] + math.dist(a, b))


def chave(s):
    alvo, i = s * acum[-1], 0
    lo, hi = 0, len(acum) - 1
    while hi - lo > 1:
        m = (lo + hi) // 2
        if acum[m] <= alvo: lo = m
        else: hi = m
    f = (alvo - acum[lo]) / max(1e-9, acum[hi] - acum[lo])
    return tuple(trilha[lo][k] + (trilha[hi][k] - trilha[lo][k]) * f for k in range(2))


def ponto(lado, s, t):
    """lado -1 (chave que abre) ou +1 (que fecha); s ao longo do fio; t de 0 a 1 no filme"""
    enrola = suave(0.10, 0.44, t - 0.07 * s)
    vira = suave(0.50, 0.88, t + 0.06 * abs(s - 0.5))
    # linha: as duas metades se tocam no centro e vibram como corda
    x = lado * (0.16 + 3.2 * s)
    y = 0.10 * math.sin(s * math.pi * 3 + t * 30) * (1 - enrola) * suave(0, 0.08, t) * (1 - suave(0.08, 0.3, t))
    reta = (x, y, 0)
    ang = 2 * math.pi * 4.5 * s + t * 5.0 * lado
    r = 0.62 * enrola
    cacho = (lado * (0.55 + 2.3 * s), r * math.cos(ang), r * math.sin(ang))
    kx, ky = chave(s)
    fim = (lado * (1.55 - kx * 1.0) * 1.0, ky, 0)
    a = [reta[i] + (cacho[i] - reta[i]) * enrola for i in range(3)]
    gira = vira * math.pi / 2 * lado
    # o cacho se levanta antes de desenrolar
    cx = lado * 1.7
    dx, dy = a[0] - cx, a[1]
    a = [cx + dx * math.cos(-gira) - dy * math.sin(-gira), dx * math.sin(-gira) + dy * math.cos(-gira), a[2]]
    return [a[i] + (fim[i] - a[i]) * vira for i in range(3)]


fios = [(-1, *fio("abre", TINTA)), (1, *fio("fecha", ROSA))]


def posar(t):
    for lado, s, pontas in fios:
        for k in range(PONTOS):
            s.points[k].co = (*ponto(lado, k / (PONTOS - 1), t), 1)
        pontas[0].location = ponto(lado, 0, t)
        pontas[1].location = ponto(lado, 1, t)
        pontas[2].location = ponto(lado, 0.5, t)  # arredonda o bico da chave


def luz(pos, tam, forca, cor):
    d = bpy.data.lights.new("luz", "AREA")
    d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", tam[0], tam[1], forca, cor
    o = bpy.data.objects.new("luz", d)
    o.location = pos
    o.rotation_mode = "QUATERNION"
    from mathutils import Vector
    o.rotation_quaternion = (-Vector(pos)).to_track_quat("-Z", "Y")
    cena.collection.objects.link(o)


luz((-3, 5, 5), (5, 1.2), 620, (1, 1, 1))
luz((6, 1, 3), (1, 6), 300, (1, 0.96, 0.9))
luz((-6, -1, 2), (1, 6), 260, (0.72, 1, 0.35))
luz((1, -6, 3), (6, 1), 170, (1, 0.45, 0.75))
luz((0, 0, -6), (8, 8), 160, (1, 1, 1))
w = bpy.data.worlds.new("m")
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.62, 0.5, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.35
cena.world = w

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.lens = 62
cena.collection.objects.link(cam)
cena.camera = cam

cena.render.engine = "CYCLES"
cena.cycles.device = "CPU"
cena.cycles.samples = 14
cena.cycles.use_denoising = True
cena.cycles.max_bounces = 4
cena.render.film_transparent = True
cena.render.resolution_x, cena.render.resolution_y = 1280, 860
cena.render.fps = 120
cena.render.use_persistent_data = True
cena.view_settings.view_transform = "Standard"
cena.render.image_settings.file_format = "PNG"
cena.render.image_settings.color_mode = "RGBA"

from mathutils import Matrix, Vector
for q in range(de, ate + 1):
    t = q / (TOTAL - 1)
    posar(t)
    giro = math.radians(-20 + 20 * suave(0.2, 1, t))
    alto = 0.9 * math.sin(t * math.pi)
    d = 13.4
    cam.location = (d * math.sin(giro), alto, d * math.cos(giro))
    z = cam.location.normalized()
    x = Vector((0, 1, 0)).cross(z).normalized()
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = Matrix((x, z.cross(x), z)).transposed().to_quaternion()
    cena.render.filepath = f"{saida}/{q:03d}.png"
    bpy.ops.render.render(write_still=True)
