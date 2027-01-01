# Portfólio de Gabriel Barcelos

Site em uma página, com cenas 3D guiadas pela rolagem e uma página para cada trabalho. Three.js desenha; a física roda em C++, compilada para WebAssembly.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # confere a física em C++ e a montagem do letreiro
npm run build    # gera dist/, um site estático
```

## Os capítulos

| Capítulo | O que acontece | Arquivo |
| --- | --- | --- |
| Início | Cortina de cachos que o cursor penteia, com o retrato e o nome no meio | `src/cenas/cachos.js` |
| Sobre | Um cacho comprido que a rolagem desenha pela página | `src/cenas/fita.js` |
| Ofício | Filme de 120 quadros: a linha vira cacho, o cacho vira um par de chaves | `src/filme.js` |
| Trabalhos | As telas giram em volta de um cacho gigante, em caracol | `src/cenas/helice.js` |
| Fina | O grafo verdadeiro da IA: 1.160 notas e 29.327 ligações | `src/cenas/cerebro.js` |
| Trajetória | 35 mil pontos, um por inscrição; sobram 200, depois um | `src/cenas/multidao.js` |
| Certificados | Maço em 3D que inclina com o cursor | `src/certificados.js` |
| Contato | As letras de VAMO DALE! caem e podem ser jogadas | `src/cenas/letras.js` |

`src/palco.js` desenha a cena de cada capítulo e junta duas na divisa com uma linha ondulada. Textos e dados dos trabalhos ficam em `src/trabalhos.js`.

## As camadas em C++

A pasta `nucleo/` vira `public/nucleo/nucleo.wasm`. A física anda em passos fixos de 1/120 s, seja qual for a tela.

| Arquivo | O que calcula |
| --- | --- |
| `cachos.cpp` | os fios da cortina: cadeias de pontos elásticos que cedem ao pente e voltam |
| `multidao.cpp` | os 35 mil pontos |
| `sinais.cpp` | o caminho do pulso no grafo (Dijkstra) e a nota mais perto do cursor |
| `letras.cpp` | corpos rígidos em 2D: cada letra é um conjunto de círculos |
| `fluido.cpp` | o rastro do cursor, que entorta a imagem final |

O `.wasm` já vai no repositório. Se mudar o C++, rode `sh nucleo/compilar.sh` (precisa de clang com wasm-ld).

## Desempenho

Um laço só, no ritmo da tela. Se a média passar de 18 ms por quadro, `Palco.vigiar` baixa a nitidez das cenas até voltar a 60 quadros por segundo. Só o capítulo que está na tela é calculado. Celulares começam com malhas menores. Quem pede menos movimento no sistema vê a página parada, e quem não tem WebGL vê a página inteira com cores chapadas.

## Refazer os arquivos prontos

```bash
pip install bpy fonttools brotli numpy scipy pillow
python3 blender/filme.py /tmp/filme && python3 dados/filme.py /tmp/filme   # os 120 quadros
python3 blender/letras.py                                                  # as letras em 3D
python3 dados/grafo.py CAMINHO/second-brain-vault                          # o grafo da Fina
```

O grafo publica só os nomes de conceitos de finanças, dados e IA. Das áreas internas da Invest Fácil sai apenas a posição dos pontos.

Fonte: Mona Sans (OFL).
