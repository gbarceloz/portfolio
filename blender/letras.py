"""Letras do final em 3D, com chanfro. Grava public/modelos/letras.bin: a malha de cada letra e os círculos que a física usa.

uso: python3 blender/letras.py        (precisa de: pip install bpy fonttools brotli numpy scipy)
"""
import json, os, struct, tempfile
import bpy
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from scipy.ndimage import distance_transform_edt

aqui = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRASE = "VAMODALE!"
f = TTFont(aqui + "/node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-standard-normal.woff2")
print([(a.axisTag, a.minValue, a.maxValue) for a in f["fvar"].axes])
f.flavor = None
f = instantiateVariableFont(f, {"wght": 900, "wdth": 118})
ttf = tempfile.mktemp(suffix=".ttf")
f.save(ttf)

bpy.ops.wm.read_factory_settings(use_empty=True)
fonte = bpy.data.fonts.load(ttf)
partes, indice, pos = [], [], 0
for letra in FRASE:
    c = bpy.data.curves.new(letra, "FONT")
    c.body, c.font, c.size = letra, fonte, 2.6
    c.extrude, c.bevel_depth, c.bevel_resolution, c.resolution_u = 0.26, 0.075, 4, 10
    c.offset = -0.05
    o = bpy.data.objects.new(letra, c)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    for p in m.polygons: p.use_smooth = True
    m.set_sharp_from_angle(angle=0.6)
    m.calc_loop_triangles()
    v = np.array([x.co for x in m.vertices])
    meio = (v.max(0) + v.min(0)) / 2
    v = v - meio
    normais = np.array([n.vector for n in m.corner_normals])
    # junta cantos iguais
    vistos, vert, tri = {}, [], []
    for t in m.loop_triangles:
        for l in t.loops:
            k = (m.loops[l].vertex_index, *np.round(normais[l], 2))
            if k not in vistos:
                vistos[k] = len(vert)
                vert.append((*v[m.loops[l].vertex_index], *normais[l]))
            tri.append(vistos[k])
    # silhueta em pixels: a frente da letra
    N, esc = 220, 220 / 3.2
    img = np.zeros((N, N), bool)
    zf = v[:, 2].max()
    for t in m.loop_triangles:
        q = v[list(t.vertices)]
        if q[:, 2].min() < zf - 0.02: continue
        a, b2, c2 = [(p[:2] * esc + N / 2) for p in q]
        x0, x1 = int(min(a[0], b2[0], c2[0])), int(max(a[0], b2[0], c2[0])) + 1
        y0, y1 = int(min(a[1], b2[1], c2[1])), int(max(a[1], b2[1], c2[1])) + 1
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        d = (b2[1] - c2[1]) * (a[0] - c2[0]) + (c2[0] - b2[0]) * (a[1] - c2[1])
        if abs(d) < 1e-9: continue
        l1 = ((b2[1] - c2[1]) * (X - c2[0]) + (c2[0] - b2[0]) * (Y - c2[1])) / d
        l2 = ((c2[1] - a[1]) * (X - c2[0]) + (a[0] - c2[0]) * (Y - c2[1])) / d
        ok = (l1 >= -.01) & (l2 >= -.01) & (l1 + l2 <= 1.01)
        img[Y[ok].clip(0, N - 1), X[ok].clip(0, N - 1)] = True
    dist = distance_transform_edt(img)
    falta, bolas = img.copy(), []
    YY, XX = np.mgrid[0:N, 0:N]
    while falta.sum() > img.sum() * 0.03 and len(bolas) < 40:
        # círculo que cobre mais do que falta, entre os que cabem na letra
        cand = np.argwhere((dist > dist.max() * 0.45) & img)[::7]
        melhor = max(cand, key=lambda p: falta[(YY - p[0]) ** 2 + (XX - p[1]) ** 2 < dist[tuple(p)] ** 2].sum())
        r = dist[tuple(melhor)]
        novo = falta[(YY - melhor[0]) ** 2 + (XX - melhor[1]) ** 2 < r * r].sum()
        if novo < 12: break
        falta[(YY - melhor[0]) ** 2 + (XX - melhor[1]) ** 2 < r * r] = False
        bolas.append(((melhor[1] - N / 2) / esc, (melhor[0] - N / 2) / esc, (r + 0.6) / esc))
    area = img.sum() / esc ** 2
    inercia = float((((XX - N / 2) ** 2 + (YY - N / 2) ** 2)[img]).sum() / esc ** 4)
    vert, tri = np.array(vert, "<f4"), np.array(tri, "<u2")
    dados = vert.tobytes() + np.array(bolas, "<f4").tobytes() + tri.tobytes() + (b"\0\0" if len(tri) % 2 else b"")
    indice.append(dict(letra=letra, v=len(vert), t=len(tri), b=len(bolas), de=pos, massa=round(float(area), 3), inercia=round(inercia, 3), l=round(float(v[:, 0].max() * 2), 3), a=round(float(v[:, 1].max() * 2), 3)))
    partes.append(dados); pos += len(dados)
    print(letra, len(vert), len(tri) // 3, len(bolas))
cab = json.dumps(indice).encode()
cab += b" " * (-len(cab) % 4)
open(aqui + "/public/modelos/letras.bin", "wb").write(struct.pack("<I", len(cab)) + cab + b"".join(partes))
