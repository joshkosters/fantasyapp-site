// Apple Watch → Fuel. An iPhone Shortcut calls this with Health totals for a day.
// No secrets here: the write goes to Firestore unauthenticated, and the database rules only
// accept it when `key` matches the private key T generated in the app (fuel/t/meta/watch).
const PROJECT = 'our-budget-josh', API_KEY = 'AIzaSyBgpN52-Dw9DFdE7ZivGkDVx-d9cMmUzms';
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
// Shortcuts may send "5,234" or "142.3 lb"; keep the number only.
export const num = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '').replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) && n >= 0 && n < 1e6 ? n : null; };
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Detroit' });

async function handle(request) {
  const u = new URL(request.url), q = Object.fromEntries(u.searchParams);
  if (request.method === 'POST' && (request.headers.get('content-type') || '').includes('json')) { try { Object.assign(q, await request.json()); } catch (e) {} }
  const key = String(q.k || q.key || '');
  if (!/^[0-9a-f]{36}$/.test(key)) return json({ ok: false, error: 'bad_key' }, 400);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.d || '') ? q.d : today();
  const fields = { key: { stringValue: key }, date: { stringValue: date }, at: { integerValue: String(Date.now()) } };
  for (const [f, src] of [['steps', 'steps'], ['activeKcal', 'kcal'], ['exerciseMin', 'ex'], ['weight', 'lb']]) {
    const n = num(q[src]); if (n !== null) fields[f] = { doubleValue: Math.round(n * 10) / 10 };
  }
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/fuel/t/watch?key=${API_KEY}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields }),
  });
  if (r.status === 403) return json({ ok: false, error: 'This link was replaced. Copy the new one from Fuel.' }, 403);
  if (!r.ok) return json({ ok: false, error: 'save_failed', status: r.status }, 502);
  return json({ ok: true, date });
}
export const onRequestPost = ({ request }) => handle(request);
export const onRequestGet = ({ request }) => handle(request);
