// My Budget home-screen widget feed for KWGT. The phone app writes a small summary to mybudget_widget/<key>
// (key = 40 random hex chars); this returns it as flat JSON so KWGT's $wg(url, json, .field)$ can read it.
// The database rules allow reading one such doc by its exact key, never listing them.
import { json } from '../../lib/us_server.js';
const PROJECT = 'our-budget-josh', API_KEY = 'AIzaSyBgpN52-Dw9DFdE7ZivGkDVx-d9cMmUzms';

export const flatten = fields => Object.fromEntries(Object.entries(fields || {}).map(([k, v]) =>
  [k, 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : null]));

export async function onRequestGet({ request }) {
  const k = new URL(request.url).searchParams.get('k') || '';
  if (!/^[0-9a-f]{40}$/.test(k)) return json({ error: 'bad_key' }, 400);
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/mybudget_widget/${k}?key=${API_KEY}`);
  if (r.status === 404 || r.status === 403) return json({ error: 'unknown_key' }, 404);
  if (!r.ok) return json({ error: 'read_failed' }, 502);
  return json(flatten((await r.json()).fields));
}
