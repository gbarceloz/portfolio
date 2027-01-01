"""Prepara as fotos, os certificados e as telas dos trabalhos em WebP. uso: python3 dados/imagens.py ORIGEM"""
import os, sys
from PIL import Image
o, d = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/public/imagens"
def g(nome, saida, corte=None, largura=1400, q=82):
    im = Image.open(f"{o}/{nome}")
    im = im.convert("RGBA" if im.mode == "RGBA" else "RGB")
    if corte: im = im.crop(corte)
    if im.width > largura: im = im.resize((largura, round(im.height * largura / im.width)), Image.LANCZOS)
    im.save(f"{d}/{saida}.webp", quality=q, method=6); print(saida, im.size, os.path.getsize(f"{d}/{saida}.webp") // 1024, "KB")
for l in open(o + "/lista.txt"):
    p = l.split()
    if p: g(p[0], p[1], tuple(map(int, p[2].split(","))) if len(p) > 2 else None)
