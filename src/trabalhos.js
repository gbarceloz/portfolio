// Textos e telas dos trabalhos. Os números vêm dos READMEs e relatórios de cada projeto.
export const TRABALHOS = [
  {
    id: 'invest-facil', nome: 'Invest Fácil', fundo: '#15120a', cor: '#ffc914', claro: true, url: 'https://investfacil.site', rotuloUrl: 'investfacil.site',
    linha: 'Plataforma de educação financeira que fundei: site em Next.js e app em React Native sobre uma única API em Spring Boot.',
    telas: ['invest-1', 'invest-2', 'invest-3', 'invest-4'],
    fatos: [['Papel', 'Fundador e desenvolvedor'], ['Back-end', 'Java 21, Spring Boot 3.5, PostgreSQL, Flyway'], ['Site', 'Next.js, React 19, TypeScript, Tailwind CSS'], ['Aplicativo', 'React Native com Expo e núcleo em Rust, Android em teste'], ['Testes e CI', 'JUnit 5, Testcontainers, Vitest, GitHub Actions']],
    quadros: [
      { foto: 'invest-1', titulo: 'Uma API, dois clientes', texto: 'Site e aplicativo consomem a mesma API REST, um monólito modular em Java 21. A conta, o progresso e as operações simuladas ficam no mesmo PostgreSQL.' },
      { foto: 'invest-2', titulo: 'Sessão e isolamento de dados', texto: 'Login com JWT e refresh token rotativo, guardado só como hash SHA-256. Se um token é reutilizado, a sessão inteira é revogada. No banco, Row Level Security restringe o acesso às linhas.' },
      { foto: 'invest-3', titulo: 'Testes em banco real', texto: 'A integração contínua sobe um PostgreSQL com Testcontainers, aplica as migrações do Flyway e confere o contrato entre o site e a API. O front-end passa por Vitest e checagem de tipos.' },
      { foto: 'invest-4', titulo: 'Núcleo em Rust no aplicativo', texto: 'O simulador de juros compostos do app roda em Rust, ligado ao Kotlin e ao Swift por UniFFI. Testes de paridade comparam o resultado com respostas reais da API.' },
    ],
  },
  {
    id: 'fina', nome: 'Fina', fundo: '#2b1a05', cor: '#ff9a1f', claro: true, url: 'https://investfacil.site', rotuloUrl: 'Abrir o site',
    foraDaGaleria: true, // tem um capítulo só dela na página
    telas: [],
    fatos: [['Notas', '1.160'], ['Ligações entre notas', '29.327'], ['Busca', 'Híbrida: texto, pgvector e grafo'], ['Embeddings', 'MiniLM multilíngue em ONNX int8, 384 dimensões'], ['Orquestração', 'Java e Spring Boot, com function calling']],
    quadros: [
      { foto: 'cerebro', titulo: 'RAG com fonte citada', texto: 'A Fina responde dúvidas de finanças com base em 1.160 notas. O trecho recuperado entra no contexto do modelo, e a resposta mostra as fontes consultadas.' },
      { foto: 'conversa', titulo: 'Busca híbrida', texto: 'O embedding é gerado no próprio servidor, em ONNX. A busca combina texto do PostgreSQL, pgvector e um salto no grafo. No máximo quatro fontes e 3.000 caracteres chegam ao modelo.' },
      { foto: 'grafo', titulo: 'Recuperação medida', texto: 'Em 90 perguntas fixas, o Recall@10 foi de 0,79, o MRR de 0,86 e o NDCG@10 de 0,86. As metas foram definidas antes do teste, e a busca só foi publicada depois de cumprir todas.' },
      { foto: 'neuronios', titulo: 'Falha prevista', texto: 'Sem nota aprovada sobre o assunto, ela informa que não encontrou. Se o modelo de embeddings cair, a busca segue por texto e grafo, e um circuit breaker isola o provedor de IA que falha.' },
      { foto: 'duvida', titulo: 'Regressão corrigida', texto: 'Uma versão melhorou a relevância e piorou a clareza. Encurtei as instruções do prompt e, em 256 pares avaliados às cegas por rubrica automática, a clareza subiu de 4,21 para 4,67, em 5.' },
    ],
  },
  {
    id: 'orbita', nome: 'Órbita', fundo: '#0b1238', cor: '#ffb98a', claro: true, url: 'https://orbita-nine-orcin.vercel.app', rotuloUrl: 'Abrir o site',
    linha: 'Globo 3D com satélites reais e previsão das passagens da Estação Espacial, calculada no navegador com SGP4.',
    telas: ['orbita-1', 'orbita-2', 'orbita-3', 'orbita-4'],
    fatos: [['Renderização', 'Three.js e WebGL'], ['Cálculo', '7 módulos em C++, WebAssembly com SIMD'], ['Dados', 'CelesTrak, IBGE, GeoNames, Open-Meteo'], ['Infraestrutura', 'Site estático, sem servidor nem chave de API']],
    quadros: [
      { foto: 'orbita-1', titulo: 'Previsão de passagens', texto: 'A partir da cidade, o site calcula horário, direção e altura da passagem. A conta considera a altura do Sol e a sombra da Terra para saber se a Estação estará visível.' },
      { foto: 'orbita-2', titulo: 'SGP4 em WebAssembly', texto: 'O propagador SGP4 em C++ usa SIMD e processa dois satélites por vez. JavaScript, C++ e placa de vídeo leem a mesma memória. Os testes comparam as passagens com a biblioteca Skyfield.' },
      { foto: 'orbita-3', titulo: 'Modelo gerado por código', texto: 'A Estação é modelada em Python no Blender, e um programa em C++ calcula a luz ambiente de cada vértice. A rolagem controla a montagem, em 36 etapas na ordem histórica.' },
      { foto: 'orbita-4', titulo: 'Tolerância a falhas', texto: 'As órbitas vêm do CelesTrak, com cache de 6 horas. Se a fonte falha, entra um espelho e, depois, a cópia local. Sem WebAssembly, o site segue em JavaScript.' },
    ],
  },
  {
    id: 'rio-voador', nome: 'Rio Voador', fundo: '#5a0d22', cor: '#ff9b4d', claro: true, url: 'https://rio-voador.vercel.app', rotuloUrl: 'Abrir o site',
    linha: 'Reconstrói a trajetória do ar até a sua cidade nos últimos cinco dias, com dados do modelo global GFS, da NOAA.',
    telas: ['rio-3', 'rio-1', 'rio-4', 'rio-5'],
    fatos: [['Dados', 'GFS, da NOAA, atualizado 4 vezes ao dia'], ['Trajetórias', '60 por cidade, com 5 dias de recuo'], ['Física', '6 módulos em C++, com WebAssembly'], ['Diferença numérica', 'Mediana de 19 km em 3 dias, frente ao cálculo de referência']],
    quadros: [
      { foto: 'rio-1', titulo: 'Pipeline de dados', texto: 'Um robô no GitHub Actions roda quatro vezes ao dia. O script em Python baixa só os trechos necessários do GFS e gera um binário de 2,6 MB com vento, umidade e chuva.' },
      { foto: 'rio-2', titulo: 'Trajetórias reversas', texto: 'Sessenta pontos de ar partem da cidade e recuam cinco dias no campo de vento, integrados por Runge-Kutta de 4ª ordem. O cálculo roda em um Web Worker, sem bloquear a interface.' },
      { foto: 'rio-3', titulo: 'Texto condicionado aos dados', texto: 'A narrativa é gerada a partir do resultado. O texto só afirma que o ar estava na Amazônia quando 60% das trajetórias ou mais estavam lá na mesma hora. Abaixo disso, a frase muda.' },
      { foto: 'rio-4', titulo: 'Renderização e física', texto: 'Um compositor em WebGL converte a cena em gravura de duas tintas. A física roda em C++, em passos fixos de 1/120 s, com uma gota deformável de 642 pontos e 20 mil partículas.' },
    ],
  },
  {
    id: 'portal-do-patrocinador', nome: 'Portal do Patrocinador', fundo: '#7a0650', cor: '#ffd400', claro: true, url: 'https://desafio-gc-rbs.vercel.app/login', rotuloUrl: 'Abrir o portal',
    linha: 'Gestão dos patrocínios do Planeta Atlântida, em Angular e Spring Boot. Projeto em equipe para o Grupo RBS.',
    telas: ['portal-1', 'portal-2'],
    fatos: [['Front-end', 'Angular 22, TypeScript, NG-ZORRO'], ['Back-end', 'Java 21, Spring Boot 4.1, Spring Security'], ['Banco e arquivos', 'PostgreSQL 17 e Supabase Storage'], ['IA', 'API do Gemini, em relatórios e no chatbot']],
    quadros: [
      { foto: 'portal-1', titulo: 'Arquitetura', texto: 'SPA em Angular na Vercel e API REST em Spring Boot no Render, com PostgreSQL no Supabase. Desafio do Grupo RBS, feito em equipe pelas trilhas de Java e de IA & Dados.' },
      { foto: 'portal-2', titulo: 'Aprovações por perfil', texto: 'O patrocinador envia contrato, materiais de marca e credenciamentos, e a RBS aprova ou rejeita. O Spring Security separa as rotas por perfil. O relatório da parceria é gerado com o Gemini.' },
      { foto: 'portal-3', titulo: 'Autenticação e arquivos', texto: 'JWT, senhas em BCrypt, segundo fator opcional por TOTP e alerta de login suspeito por geolocalização. Os arquivos ficam em um bucket privado, e o download passa pelo back-end.' },
    ],
  },
];
export const GALERIA = TRABALHOS.filter((t) => !t.foraDaGaleria);
