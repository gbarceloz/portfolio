"""Prepara as fotos, os certificados e as telas dos trabalhos em WebP. uso: python3 dados/imagens.py ORIGEM"""
import os, sys
from PIL import Image
o, d = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/public/imagens"
def g(nome, saida, corte=None, largura=1400, q=82):
    if "/" in saida: largura, q = (1920, 80) if saida.startswith("grande/") else (900, 78)  # telas do carrossel: deitadas e em pé
    os.makedirs(os.path.dirname(f"{d}/{saida}"), exist_ok=True)
    im = Image.open(f"{o}/{nome}")
    im = im.convert("RGBA" if im.mode == "RGBA" else "RGB")
    if corte: im = im.crop(corte)
    if im.width > largura: im = im.resize((largura, round(im.height * largura / im.width)), Image.LANCZOS)
    im.save(f"{d}/{saida}.webp", quality=q, method=6); print(saida, im.size, os.path.getsize(f"{d}/{saida}.webp") // 1024, "KB")
for l in open(o + "/lista.txt"):
    p = l.split()
    if p: g(p[0], p[1], tuple(map(int, p[2].split(","))) if len(p) > 2 else None)

# máscara da camiseta: onde o nome troca de cor no retrato da abertura
if os.path.exists(o + "/gabriel.png"):
    import numpy as np
    from scipy import ndimage as nd
    a = np.asarray(Image.open(o + "/gabriel.png").convert("RGBA")).astype(float)
    escuro = (a[..., :3] @ [.3, .6, .1] < 82) & (a[..., 3] > 120)
    escuro[: int(a.shape[0] * .407)] = False                       # acima disso é cabelo
    m = nd.binary_opening(nd.binary_closing(escuro, iterations=9), iterations=7)
    r, n = nd.label(m); m = r == 1 + np.argmax(nd.sum(m, r, range(1, n + 1)))
    m = nd.gaussian_filter(nd.binary_fill_holes(m).astype(float), 3.2)
    Image.fromarray((np.clip((m - .35) / .3, 0, 1) * 255).astype("uint8")).resize((370, 420), Image.LANCZOS).save(d + "/gabriel-roupa.webp", quality=90)
