import test from 'node:test';
import assert from 'node:assert/strict';
import { GET, POST } from '../api/visitas.js';

const pede = (ua, site = 'same-origin') => new Request('https://x/api/visitas', { method: 'POST', headers: { 'user-agent': ua, 'sec-fetch-site': site } });
test('contador: só soma gente de verdade, no site publicado', async (t) => {
  const somas = []; t.mock.method(globalThis, 'fetch', async (_, o) => { somas.push(JSON.parse(o.body).somar); return Response.json(7); });
  process.env.VERCEL_ENV = 'production';
  assert.deepEqual(await (await POST(pede('Mozilla/5.0 Chrome'))).json(), { total: 7 });
  await POST(pede('Googlebot/2.1')); await POST(pede('Mozilla/5.0 Chrome', 'cross-site')); await GET();
  process.env.VERCEL_ENV = 'preview'; await POST(pede('Mozilla/5.0 Chrome'));
  assert.deepEqual(somas, [true, false, false, false, false]);
});
test('contador: banco fora do ar vira 503', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 })); t.mock.method(console, 'error', () => {});
  assert.equal((await GET()).status, 503);
});
