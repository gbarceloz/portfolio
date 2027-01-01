// Onde cada letra de VAMO DALE! nasce: uma linha em tela larga, duas em tela estreita.
export function montarLetreiro(indice, meia, chao, parado) {
  const soma = (xs, s, vao) => xs.reduce((x, d) => x + d.l * s, 0) + vao * (xs.length - 1);
  const um = [indice], dois = [indice.slice(0, 4), indice.slice(4)];
  const cabe = (ls, folga) => Math.min(1, ...ls.map((l) => (meia * 2 * folga) / soma(l, 1, .2)));
  let s = cabe(um, .86), linhas = um; if (s < .6) { const d = cabe(dois, .88); if (d > s * 1.25) { s = d; linhas = dois; } }
  const vaoPadrao = .2 * s, entrePalavras = linhas === um ? .9 * s : 0, saida = []; let n = 0;
  linhas.forEach((l, k) => {
    const vao = vaoPadrao;
    let x = -(soma(l, s, vao) + entrePalavras) / 2; const debaixo = linhas.length - 1 - k;
    l.forEach((d, j) => { if (linhas === um && j === 4) x += entrePalavras; saida.push({ i: n++, piso: debaixo * d.a * s * 1.08, x: x + d.l * s / 2, y: parado ? chao + d.a * s / 2 + debaixo * d.a * s * 1.08 : 6.4 + debaixo * 4.5 + ((j * 3) % 5) * .5 * s, a: parado ? 0 : ((j % 2) * 2 - 1) * (.03 + (j % 3) * .03) }); x += d.l * s + vao; });
  });
  return { s, letras: saida };
}
