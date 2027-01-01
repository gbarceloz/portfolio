"""Lê as notas do Segundo Cérebro da Fina e grava public/modelos/fina.bin e fina.json.

uso: python3 dados/grafo.py CAMINHO/second-brain-vault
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
pos = [float(x) for x in saida]
grau = [0] * len(notas)
for a, b in ligacoes:
    grau[a] += 1; grau[b] += 1
with open(aqui + "/public/modelos/fina.bin", "wb") as s:
    s.write(struct.pack("<II", len(notas), len(ligacoes)))
    s.write(struct.pack(f"<{len(pos)}h", *[round(x * 10000) for x in pos]))
    s.write(struct.pack(f"<{len(grau)}H", *grau))
    s.write(struct.pack(f"<{len(ligacoes) * 2}H", *[x for l in ligacoes for x in l]))
nomes = ["" if a in INTERNAS else t for a, t, _ in notas.values()]
json.dump({"areas": [a for a, _, _ in notas.values()], "nomes": nomes}, open(aqui + "/public/modelos/fina.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(notas), "notas,", len(ligacoes), "ligações")
