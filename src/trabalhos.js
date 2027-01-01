// Textos e telas dos trabalhos. Os números vêm dos READMEs e relatórios de cada projeto.
export const TRABALHOS = [
  {
    id: 'invest-facil', nome: 'Invest Fácil', fundo: '#15120a', cor: '#ffc914', claro: true, url: 'https://investfacil.site', rotuloUrl: 'investfacil.site',
    linha: 'Aulas curtas e desafios de finanças, com dinheiro virtual pra treinar. É a plataforma que eu fundei.',
    telas: ['invest-1', 'invest-2', 'invest-3', 'invest-4'],
    fatos: [['Papel', 'Fundador'], ['Back-end', 'Java 21, Spring Boot, PostgreSQL'], ['Site', 'Next.js, na Vercel'], ['Aplicativo', 'React Native, o Android está em teste']],
    quadros: [
      { foto: 'invest-1', titulo: 'Pra treinar antes de investir', texto: 'Aqui dá pra errar com dinheiro virtual antes de arriscar o seu. A conta é a mesma no site e no aplicativo.' },
      { foto: 'invest-2', titulo: 'Uma API só pros dois', texto: 'O site e o aplicativo usam o mesmo back-end em Java, dividido em módulos. O banco é versionado com Flyway, e os testes usam JUnit e Testcontainers.' },
      { foto: 'invest-3', titulo: 'A estrada da Fina', texto: 'Na página inicial, a raposa vai andando por uma estrada enquanto você rola. No caminho tem um mito ou verdade, um simulador e uma conversa pra mexer.' },
      { foto: 'invest-4', titulo: 'Não dá pra pular etapa', texto: 'Pra liberar a próxima parte da trilha, tem que passar no teste de nível. As aulas que você terminou e os seus pontos aparecem no site e no aplicativo.' },
    ],
  },
  {
    id: 'fina', nome: 'Fina', fundo: '#2b1a05', cor: '#ff9a1f', claro: true, url: 'https://investfacil.site', rotuloUrl: 'Abrir o site',
    foraDaGaleria: true, // tem um capítulo só dela na página
    telas: [],
    fatos: [['Notas', '1.160'], ['Ligações entre notas', '29.327'], ['Busca', 'pgvector junto com o grafo'], ['Orquestração', 'Java e Spring Boot']],
    quadros: [
      { foto: 'cerebro', titulo: 'Ela lê antes de responder', texto: 'A Fina tira dúvida de finanças sem falar difícil. Antes de escrever, ela procura em 1.160 notas e mostra de onde tirou a informação.' },
      { foto: 'conversa', titulo: 'Como ela acha a resposta', texto: 'A pergunta vira um vetor, e a busca traz as dez notas mais próximas. O grafo puxa algumas vizinhas que ajudam a explicar, e só as melhores vão pro modelo ler.' },
      { foto: 'grafo', titulo: 'Quanto ela acerta', texto: 'Testei com 90 perguntas fixas. Das notas que deviam aparecer, 79% vieram entre as dez primeiras. O MRR, que olha se a nota certa vem lá em cima, deu 0,86.' },
      { foto: 'neuronios', titulo: 'Quando não sabe, ela avisa', texto: 'Se não tem nota aprovada sobre o assunto, ela diz isso. Perguntei de zoologia quântica e ela respondeu que não achou nada.' },
      { foto: 'duvida', titulo: 'O que ainda não está bom', texto: 'No teste cego, a versão nova empatou com a antiga em naturalidade e ficou um pouco menos clara. É o próximo ponto que eu vou arrumar.' },
    ],
  },
  {
    id: 'orbita', nome: 'Órbita', fundo: '#0b1238', cor: '#ffb98a', claro: true, url: 'https://orbita-nine-orcin.vercel.app', rotuloUrl: 'Abrir o site', codigo: 'https://github.com/gbarceloz/orbita',
    linha: 'Diz quando a Estação Espacial vai passar no céu da sua cidade. Os satélites que aparecem são reais.',
    telas: ['orbita-1', 'orbita-2', 'orbita-3', 'orbita-4'],
    fatos: [['Cena', 'Three.js'], ['Física', '7 camadas em C++, com WebAssembly'], ['Dados', 'CelesTrak, IBGE, GeoNames, Open-Meteo'], ['Servidor', 'Não tem, o site é estático']],
    quadros: [
      { foto: 'orbita-1', titulo: 'Que horas ela passa?', texto: 'Você digita a cidade e o site mostra a hora e pra que lado olhar. É uma cena 3D só, que vai andando conforme você rola.' },
      { foto: 'orbita-2', titulo: 'A conta roda no navegador', texto: 'Quem calcula as órbitas é o SGP4, em C++, de dois em dois satélites. Nos testes, as passagens são comparadas com as do Skyfield.' },
      { foto: 'orbita-3', titulo: 'A Estação, peça por peça', texto: 'O modelo saiu do Blender, feito com código em Python. Rolando a página, a Estação vai sendo montada em 36 chegadas, na mesma ordem da vida real.' },
      { foto: 'orbita-4', titulo: 'E se a fonte sair do ar?', texto: 'Aí entra um espelho com os mesmos dados. Se ele cair junto, o site usa a cópia que já vem com a página.' },
    ],
  },
  {
    id: 'rio-voador', nome: 'Rio Voador', fundo: '#5a0d22', cor: '#ff9b4d', claro: true, url: 'https://rio-voador.vercel.app', rotuloUrl: 'Abrir o site', codigo: 'https://github.com/gbarceloz/rio-voador',
    linha: 'Mostra de onde veio a chuva da sua cidade, seguindo o ar pelos últimos cinco dias.',
    telas: ['rio-3', 'rio-1', 'rio-4', 'rio-5'],
    fatos: [['Vento', 'GFS, da NOAA, quatro vezes por dia'], ['Trajetos', '60 por cidade, cinco dias pra trás'], ['Física', '6 camadas em C++, com WebAssembly'], ['Erro da conta', '19 km de mediana em três dias']],
    quadros: [
      { foto: 'rio-1', titulo: 'De onde veio a sua chuva?', texto: 'Você digita a cidade e vai seguindo uma gota pelo caminho que o ar fez até chegar ali.' },
      { foto: 'rio-2', titulo: 'Cinco dias pra trás', texto: 'Saem 60 pontos de ar da cidade, e eles voltam cinco dias seguindo o vento que foi registrado. Essa conta roda separada, pra página não travar.' },
      { foto: 'rio-3', titulo: 'Quando ele fala em Amazônia', texto: 'O texto só diz que o ar estava na Amazônia quando pelo menos 60% dos caminhos estavam lá na mesma hora. Com menos que isso, a frase muda.' },
      { foto: 'rio-4', titulo: 'Tudo vira gravura', texto: 'A tela é desenhada com duas tintas, igual a uma gravura. Só a água aparece na cor de verdade.' },
    ],
  },
  {
    id: 'portal-do-patrocinador', nome: 'Portal do Patrocinador', fundo: '#7a0650', cor: '#ffd400', claro: true, url: 'https://desafio-gc-rbs.vercel.app/login', rotuloUrl: 'Abrir o portal',
    linha: 'Pra acompanhar os patrocinadores do Planeta Atlântida, do contrato ao relatório. Fiz em equipe, no Geração Caldeira.',
    telas: ['portal-1', 'portal-2'],
    fatos: [['Interface', 'Angular 22 e NG-ZORRO'], ['Back-end', 'Java 21, Spring Boot 4.1'], ['Banco e arquivos', 'PostgreSQL e Supabase Storage'], ['IA', 'Gemini, em relatórios e no atendimento']],
    quadros: [
      { foto: 'portal-1', titulo: 'O desafio da RBS', texto: 'O Grupo RBS passou esse desafio pras trilhas de Java e de IA & Dados. Era pra juntar num lugar só os materiais, as comprovações, as cortesias e as credenciais de cada patrocinador.' },
      { foto: 'portal-2', titulo: 'O que falta de cada lado', texto: 'O patrocinador vê o que ainda precisa enviar, e a equipe da RBS vê o que precisa entregar. Cada um só enxerga a sua parte. O relatório da parceria quem monta é a IA.' },
      { foto: 'portal-3', titulo: 'Senha e mais um código', texto: 'O login usa JWT e pede um código como segundo fator. Os arquivos ficam num espaço privado, e só o back-end entrega, pra quem está logado.' },
    ],
  },
];
export const GALERIA = TRABALHOS.filter((t) => !t.foraDaGaleria);
