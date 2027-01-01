// Textos e telas dos trabalhos. Os números vêm dos READMEs e relatórios de cada projeto.
export const TRABALHOS = [
  {
    id: 'invest-facil', nome: 'Invest Fácil', fundo: '#15120a', cor: '#ffc914', claro: true, url: 'https://investfacil.site', rotuloUrl: 'investfacil.site',
    linha: 'Educação financeira com aulas curtas, desafios e simulação com dinheiro virtual. Sou o fundador.',
    telas: ['invest-1', 'invest-2', 'invest-3', 'invest-4'],
    fatos: [['Papel', 'Fundador'], ['Back-end', 'Java 21, Spring Boot, PostgreSQL'], ['Site', 'Next.js, na Vercel'], ['Aplicativo', 'React Native, com Android em teste']],
    quadros: [
      { foto: 'invest-1', titulo: 'Aprender antes de arriscar', texto: 'Uma plataforma para aprender a investir antes de colocar dinheiro em risco. A conta é a mesma no site e no aplicativo.' },
      { foto: 'invest-2', titulo: 'Uma API para tudo', texto: 'O site e o aplicativo conversam com o mesmo back-end em Java, separado por módulos. As mudanças do banco são versionadas com Flyway, e os testes usam JUnit e Testcontainers.' },
      { foto: 'invest-3', titulo: 'A estrada da Fina', texto: 'A página inicial é uma estrada que a raposa percorre conforme a pessoa rola. Cada parada tem uma coisa para mexer: um mito ou verdade, um simulador, uma conversa.' },
      { foto: 'invest-4', titulo: 'Progresso de verdade', texto: 'A trilha só libera a próxima etapa para quem passou no teste de nível. Aulas concluídas e pontos aparecem nos dois lugares.' },
    ],
  },
  {
    id: 'fina', nome: 'Fina', fundo: '#2b1a05', cor: '#ff9a1f', claro: true, url: 'https://investfacil.site', rotuloUrl: 'Ver na Invest Fácil',
    foraDaGaleria: true, // tem um capítulo só dela na página
    telas: [],
    fatos: [['Notas', '1.160'], ['Ligações entre notas', '29.327'], ['Busca', 'Vetorial, com pgvector, somada ao grafo'], ['Orquestração', 'Java e Spring Boot']],
    quadros: [
      { foto: 'cerebro', titulo: 'Uma IA que consulta antes de falar', texto: 'Fina responde dúvidas de finanças em português simples. Antes de escrever, ela consulta um segundo cérebro com 1.160 notas e mostra de onde tirou a informação.' },
      { foto: 'conversa', titulo: 'Procurar antes de responder', texto: 'Cada pergunta vira um vetor. A busca traz as dez notas mais próximas, e o grafo completa com vizinhas que ajudam a explicar. Só as melhores entram no texto que o modelo lê.' },
      { foto: 'grafo', titulo: 'Medido, não sentido', texto: 'Num conjunto fixo de 90 perguntas, a busca encontrou 79% das notas esperadas entre os dez primeiros resultados. O MRR, que mede se a nota certa vem no topo, ficou em 0,86.' },
      { foto: 'neuronios', titulo: 'Saber dizer não sei', texto: 'Quando nenhuma nota aprovada sustenta a resposta, ela avisa. Perguntada sobre zoologia quântica, disse que não achou nada sobre o assunto.' },
      { foto: 'duvida', titulo: 'O que ainda falta', texto: 'No teste cego de conversa, a versão nova empatou com a anterior em naturalidade e perdeu um pouco de clareza. É o próximo ponto a melhorar.' },
    ],
  },
  {
    id: 'orbita', nome: 'Órbita', fundo: '#0b1238', cor: '#ffb98a', claro: true, url: 'https://orbita-nine-orcin.vercel.app', rotuloUrl: 'Abrir o Órbita', codigo: 'https://github.com/gbarceloz/orbita',
    linha: 'Mostra quando a Estação Espacial vai passar no céu da sua cidade, com satélites reais em movimento.',
    telas: ['orbita-1', 'orbita-2', 'orbita-3', 'orbita-4'],
    fatos: [['Cena', 'Three.js'], ['Física', '7 camadas em C++, com WebAssembly'], ['Dados', 'CelesTrak, IBGE, GeoNames, Open-Meteo'], ['Servidor', 'Nenhum: o site é estático']],
    quadros: [
      { foto: 'orbita-1', titulo: 'Quando olhar para cima', texto: 'Uma cena 3D contínua, dirigida pela rolagem. A pessoa digita a cidade e descobre a hora e a direção para olhar.' },
      { foto: 'orbita-2', titulo: 'Órbitas calculadas no navegador', texto: 'O modelo SGP4 roda em C++, dois satélites por vez. O cálculo das passagens é conferido contra o Skyfield nos testes.' },
      { foto: 'orbita-3', titulo: 'A Estação, peça por peça', texto: 'O modelo foi feito no Blender por código em Python. A rolagem monta a Estação em 36 chegadas, na ordem em que elas aconteceram.' },
      { foto: 'orbita-4', titulo: 'Nunca fica sem dados', texto: 'Se a fonte principal cai, o site usa um espelho. Se o espelho também cai, usa a cópia que veio com a página.' },
    ],
  },
  {
    id: 'rio-voador', nome: 'Rio Voador', fundo: '#5a0d22', cor: '#ff9b4d', claro: true, url: 'https://rio-voador.vercel.app', rotuloUrl: 'Abrir o Rio Voador', codigo: 'https://github.com/gbarceloz/rio-voador',
    linha: 'De onde veio a chuva da sua cidade: o caminho real do ar nos últimos cinco dias.',
    telas: ['rio-3', 'rio-1', 'rio-4', 'rio-5'],
    fatos: [['Vento', 'GFS, da NOAA, quatro vezes por dia'], ['Trajetos', '60 por cidade, cinco dias para trás'], ['Física', '6 camadas em C++, com WebAssembly'], ['Erro da conta', '19 km de mediana em três dias']],
    quadros: [
      { foto: 'rio-1', titulo: 'De onde veio a sua chuva', texto: 'A pessoa digita a cidade e acompanha uma gota pelo caminho que o ar fez até chegar ali, numa história em duas tintas.' },
      { foto: 'rio-2', titulo: 'Andar para trás no tempo', texto: 'Sessenta pontos de ar saem da cidade e voltam cinco dias pelo vento registrado. A conta roda fora da tela para a página não travar.' },
      { foto: 'rio-3', titulo: 'Frases que não exageram', texto: 'O texto só diz que o ar estava na Amazônia quando 60% dos caminhos ou mais estavam lá na mesma hora. Senão, muda o verbo.' },
      { foto: 'rio-4', titulo: 'Gravura ao vivo', texto: 'Cada quadro vira uma gravura de duas tintas. Só a água mostra a cor real.' },
    ],
  },
  {
    id: 'portal-do-patrocinador', nome: 'Portal do Patrocinador', fundo: '#7a0650', cor: '#ffd400', claro: true, url: 'https://desafio-gc-rbs.vercel.app/login', rotuloUrl: 'Abrir o portal',
    linha: 'O acompanhamento das parcerias do Planeta Atlântida, do contrato ao relatório. Feito em equipe no Geração Caldeira.',
    telas: ['portal-1', 'portal-2'],
    fatos: [['Interface', 'Angular 22 e NG-ZORRO'], ['Back-end', 'Java 21, Spring Boot 4.1'], ['Banco e arquivos', 'PostgreSQL e Supabase Storage'], ['IA', 'Gemini, em relatórios e no atendimento']],
    quadros: [
      { foto: 'portal-1', titulo: 'As parcerias do Planeta num lugar só', texto: 'Desafio do Grupo RBS para as trilhas de Java e de IA & Dados: reunir os materiais, comprovações, cortesias e credenciais de cada patrocinador.' },
      { foto: 'portal-2', titulo: 'Do contrato ao pós-evento', texto: 'O patrocinador vê o que falta enviar e a equipe da RBS vê o que falta entregar. Cada perfil enxerga só o que é seu, e a inteligência artificial monta o relatório da parceria.' },
      { foto: 'portal-3', titulo: 'Entrada protegida', texto: 'O acesso usa JWT e segundo fator por código. Os arquivos ficam num espaço privado e só saem pelo back-end autenticado.' },
    ],
  },
];
export const GALERIA = TRABALHOS.filter((t) => !t.foraDaGaleria);
