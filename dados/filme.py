"""Converte os quadros do Blender para WebP com transparência. uso: python3 dados/filme.py PASTA"""
import glob, os, sys
from PIL import Image
d = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/public/filme"
os.makedirs(d, exist_ok=True)
t = 0
for f in sorted(glob.glob(sys.argv[1] + "/*.png")):
    s = f"{d}/{os.path.basename(f)[:-4]}.webp"
    if not os.path.exists(s):
        try: Image.open(f).save(s, quality=80, method=6, alpha_quality=85)
        except OSError: continue
    t += os.path.getsize(s)
print(len(os.listdir(d)), "quadros,", t // 1024, "KB")
