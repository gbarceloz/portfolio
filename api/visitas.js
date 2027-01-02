// Contador de acessos. GET lê o total, POST soma um. Só guarda o número: nada sobre quem visitou
const BANCO = 'https://rhytypohgzxszghmcwpc.supabase.co/rest/v1/rpc/visitas';
const CHAVE = 'sb_publishable_4goF5UkRAW1OoeXtOWQCUQ_sePUisrE'; // chave pública: só consegue chamar essa função
const ROBO = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp/i;

async function contar(somar) {
  try {
    const r = await fetch(BANCO, { method: 'POST', headers: { apikey: CHAVE, 'content-type': 'application/json' }, body: JSON.stringify({ somar }), signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`banco respondeu ${r.status}`);
    return Response.json({ total: Number(await r.json()) }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('visitas:', e.message);
    return Response.json({ erro: 'contador fora do ar' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}

export const GET = () => contar(false);
export const POST = (req) => contar(
  process.env.VERCEL_ENV === 'production'
  && req.headers.get('sec-fetch-site') === 'same-origin'
  && !ROBO.test(req.headers.get('user-agent') || ''),
);
