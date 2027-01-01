"""Lê as notas do Segundo Cérebro da Fina e grava public/modelos/fina.bin e fina.json.

uso: python3 dados/grafo.py CAMINHO/second-brain-vault CORTEX.bin
Só saem nomes de conceitos de finanças, dados e IA. Das áreas internas (produto, engenharia, humanização) sai apenas a posição.
"""
import glob, json, os, re, struct, subprocess, sys

raiz = sys.argv[1]
aqui = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INTERNAS = {0, 10, 13, 14, 15}
notas = {}
for f in sorted(glob.glob(raiz + "/**/*.md", recursive=True)):
    area = f[len(raiz):].strip("/").split("/")[0]
    if not area[:2].isdigit():
        continue
    texto = open(f, encoding="utf-8").read()
    t = re.search(r'^title:\s*"?(.+?)"?\s*$', texto, re.M)
    notas[os.path.basename(f)[:-3]] = (int(area[:2]), t.group(1) if t else os.path.basename(f)[:-3], texto)
ordem = {k: i for i, k in enumerate(notas)}
ligacoes = set()
for k, (_, _, texto) in notas.items():
    for alvo in re.findall(r"\[\[([^\]|#]+)", texto):
        alvo = alvo.strip().rstrip("\\").split("/")[-1].removesuffix(".md")
        if alvo in ordem and alvo != k:
            ligacoes.add(tuple(sorted((ordem[k], ordem[alvo]))))
ligacoes = sorted(ligacoes)
entrada = f"{len(notas)} {len(ligacoes)}\n" + "\n".join(str(a) for a, _, _ in notas.values()) + "\n" + "\n".join(f"{a} {b}" for a, b in ligacoes)
prog = "/tmp/arrumar-grafo"
subprocess.run(["g++", "-O3", "-march=native", "-o", prog, aqui + "/ferramentas/arrumar-grafo.cpp"], check=True)
saida = subprocess.run([prog], input=entrada, text=True, capture_output=True, check=True).stdout.split()
import numpy as np
from scipy.spatial import cKDTree
# cada nota vira um neurônio: vai para o alto do giro livre mais próximo de onde o grafo a colocou, um pouco abaixo da superfície, na massa cinzenta
b = open(sys.argv[2], "rb").read(); nv, nf = struct.unpack("<II", b[:8])
cv = np.frombuffer(b, "<f4", nv * 5, 8).reshape(nv, 5); cf = np.frombuffer(b, "<u4", nf * 3, 8 + nv * 20).reshape(nf, 3)
cn = np.zeros((nv, 3)); fn = np.cross(cv[cf[:, 1], :3] - cv[cf[:, 0], :3], cv[cf[:, 2], :3] - cv[cf[:, 0], :3])
for e in range(3): np.add.at(cn, cf[:, e], fn)
cn /= np.linalg.norm(cn, axis=1)[:, None] + 1e-9
quero = np.array([float(x) for x in saida]).reshape(-1, 3) * [.78, .86, .98]
bons = np.where((cv[:, 4] < 2) & (cv[:, 3] > .86) & (np.abs(cv[:, 0]) > .06))[0]; arv = cKDTree(cv[bons, :3]); usado = np.zeros(len(bons), bool); lugar = np.zeros(len(quero), int)
for i in np.argsort(-np.linalg.norm(quero, axis=1)):
    for k in (400, 4000, len(bons)):
        q = [x for x in arv.query(quero[i], k)[1] if not usado[x]]
        if q: break
    lugar[i] = bons[q[0]]; usado[arv.query_ball_point(cv[bons[q[0]], :3], .052)] = True
nor = cn[lugar]; pos = (cv[lugar, :3] - nor * .085).ravel().tolist()
grau = [0] * len(notas)
for a, b in ligacoes:
    grau[a] += 1; grau[b] += 1
with open(aqui + "/public/modelos/fina.bin", "wb") as s:
    s.write(struct.pack("<II", len(notas), len(ligacoes)))
    s.write(struct.pack(f"<{len(pos)}h", *[round(x * 10000) for x in pos]))
    s.write(struct.pack(f"<{len(grau)}H", *grau))
    s.write(np.round(nor * 127).astype("i1").tobytes()); s.write(b"\0" * (-len(nor) * 3 % 4))
    s.write(struct.pack(f"<{len(ligacoes) * 2}H", *[x for l in ligacoes for x in l]))
nomes = ["" if a in INTERNAS else t for a, t, _ in notas.values()]
json.dump({"areas": [a for a, _, _ in notas.values()], "nomes": nomes}, open(aqui + "/public/modelos/fina.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(notas), "notas,", len(ligacoes), "ligações")
