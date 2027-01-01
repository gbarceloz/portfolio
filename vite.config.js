import { defineConfig } from 'vite';
// cada publicação ganha um número: assim o navegador nunca mistura arquivos de versões diferentes
const V = Date.now().toString(36);
const versao = { name: 'versao', transformIndexHtml: (h) => h.replace(/(\/imagens\/[\w-]+\.(?:webp|jpg))/g, `$1?v=${V}`) };
export default defineConfig({ define: { __VERSAO__: JSON.stringify(V) }, plugins: [versao], build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
