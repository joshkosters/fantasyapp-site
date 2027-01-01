// Scores alerts. A Cloudflare Worker (workers/scores-cron) calls ?run=1 every minute; it checks one league per call,
// works out what's worth an alert, and sends an EMPTY push. The phone then reads the text back with ?inbox=.
// Everything lives in one Firestore document whose name is derived from a server secret, so nobody can find or read it.
// shortcut: no sign-in, so a stranger could sign their own phone up for score alerts; add sign-in if that ever matters.
import { json, vapidAuth } from '../../lib/us_server.js';
import { LG, DEFAULTS, parse, alertsFor, hot } from '../../site/scores/core.js';
const DB = 'https://firestore.googleapis.com/v1/projects/fantasyapp-io/databases/(default)/documents/scores_push/', KEY = 'AIzaSyDdnswvuiieByPB8mg5NURVt9P5CZDTra8';
const MAX = 25, MIN = 60e3;
const hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const docUrl = async env => `${DB}${await hex('scores|' + JSON.parse(env.VAPID_PRIVATE_JWK).d)}?key=${KEY}`;
const blank = () => ({ subs: [], next: {}, ran: 0, cron: 0 });
async function read(env) {
  const r = await fetch(await docUrl(env));
  if (r.status === 404) return blank();
  if (!r.ok) throw Error('read ' + r.status);
  return { ...blank(), ...JSON.parse((await r.json()).fields?.v?.stringValue || '{}') };
}
async function write(env, st) {
  const r = await fetch(await docUrl(env), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields: { v: { stringValue: JSON.stringify(st) } } }) });
  if (!r.ok) throw Error('write ' + r.status);
}
// Only real push services, so this can't be used to make requests to other sites.
export const okEndpoint = e => { try { const u = new URL(e); return u.protocol === 'https:' && e.length < 800 && /^(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)$/.test(u.hostname); } catch { return false; } };
export const cleanPrefs = p => {
  const ids = (a, n = 60) => (Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && x.length < 30).slice(-n), ts = a => (Array.isArray(a) ? a : []).filter(t => LG[t?.lg] && /^-?\d{1,8}$/.test(t.id)).slice(0, 40).map(t => ({ lg: t.lg, id: t.id, ...(/^\d{1,4}$/.test(t.conf || '') && { conf: t.conf }) }));
  return { teams: ts(p?.teams), hideTeams: ts(p?.hideTeams), hideLg: ids(p?.hideLg), rankedOnly: ids(p?.rankedOnly), spoil: ids(p?.spoil), veil: ids(p?.veil), seen: ids(p?.seen, 150), hideGames: ids((p?.hideGames || []).map?.(g => g?.id)).map(id => ({ id })),
    alerts: Object.fromEntries(Object.keys(DEFAULTS.alerts).map(k => [k, p?.alerts?.[k] !== false])) };
};
export const leaguesFor = subs => ['cfb', 'nfl', 'mbb', 'nascar', 'oreilly', 'truck', 'nba', 'nhl', 'mlb', 'wbb'].filter(l => subs.some(s => s.p.teams.some(t => t.lg === l) || (!s.p.hideLg.includes(l) && ['cfb', 'nfl', 'mbb', 'nascar', 'oreilly', 'truck'].includes(l))));
const etDay = now => { const d = new Date(new Date(now - 4 * 3600e3).toLocaleString('en-US', { timeZone: 'America/New_York' })); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
async function games(lg, day, conf) {
  // No group = ESPN's own short list of ranked games, which keeps this small. A conference adds my unranked teams.
  const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${LG[lg].path}/scoreboard?dates=${day}${conf ? '&groups=' + conf : ''}&limit=100`);
  if (!r.ok) throw Error('espn ' + r.status);
  return parse(await r.json(), lg);
}
// When to look at a league again: soon while something is on, otherwise shortly before its next start.
export const nextLook = (gs, now) => {
  if (hot(gs, now)) return now + 2 * MIN;
  const up = gs.filter(g => g.state === 'pre' && !g.off && !g.tbd && g.t > now).map(g => g.t);
  return Math.min(now + 60 * MIN, up.length ? Math.max(now + MIN, Math.min(...up) - 10 * MIN) : Infinity);
};
// First look at a league for a phone only records what's already true, so signing up doesn't set off old alerts.
export const settle = (sub, lg, found, now) => {
  const first = !sub.primed?.[lg], fresh = found.filter(a => !sub.sent.includes(a.id));
  sub.primed = { ...sub.primed, [lg]: 1 }; sub.sent = [...sub.sent, ...fresh.map(a => a.id)].slice(-250);
  sub.box = [...(sub.box || []).filter(a => now - a.at < 4 * MIN), ...(first ? [] : fresh.map(a => ({ ...a, at: now })))].slice(-8);
  return first ? 0 : fresh.length;
};
async function run(env) {
  const st = await read(env), now = Date.now();
  if (now - (st.cron || 0) > 5 * MIN) { st.cron = now; await write(env, st); } // lets the app know the timer is alive
  if (!st.subs.length) return { subs: 0 };
  if (now - st.ran < 40e3) return { skipped: 'just ran' };
  const lg = leaguesFor(st.subs).filter(l => (st.next[l] || 0) <= now).sort((a, b) => (st.next[a] || 0) - (st.next[b] || 0))[0];
  if (!lg) return { idle: true };
  // shortcut: 3 conferences per check to stay inside the free CPU limit, raise it on a paid plan
  let gs; const confs = LG[lg].ranked ? [...new Set(st.subs.flatMap(s => s.p.teams.filter(t => t.lg === lg && t.conf).map(t => t.conf)))].slice(0, 3) : [];
  try {
    gs = await games(lg, etDay(now));
    for (const c of confs) { const have = new Set(gs.map(g => g.id)); gs.push(...(await games(lg, etDay(now), c)).filter(g => !have.has(g.id))); }
  } catch (e) { st.ran = now; st.next[lg] = now + 3 * MIN; await write(env, st); return { lg, error: String(e.message) }; }
  st.ran = now; st.next[lg] = nextLook(gs, now);
  const due = st.subs.filter(s => settle(s, lg, alertsFor(gs, s.p, now), now) > 0);
  await write(env, st); // saved first, so a failure after this can't repeat an alert
  let sent = 0; const gone = [];
  for (const s of due) try {
    const r = await fetch(s.e, { method: 'POST', headers: { TTL: '900', Urgency: 'high', Authorization: await vapidAuth(s.e, env), 'Content-Length': '0' } });
    if (r.ok) sent++; else if (r.status === 404 || r.status === 410) gone.push(s.e);
  } catch { /* phone unreachable: the alert has expired by the time it's back */ }
  if (gone.length) { const f = await read(env); f.subs = f.subs.filter(s => !gone.includes(s.e)); await write(env, f); }
  return { lg, games: gs.length, sent };
}
export async function onRequestGet({ request, env }) {
  if (!env.VAPID_PUBLIC || !env.VAPID_PRIVATE_JWK) return json({ ready: false }, 200);
  const q = new URL(request.url).searchParams;
  try {
    if (q.get('run')) return json(await run(env));
    const st = await read(env), h = q.get('inbox');
    if (h) { for (const s of st.subs) if ((await hex(s.e)).startsWith(h) && h.length === 32) return json({ alerts: (s.box || []).filter(a => Date.now() - a.at < 4 * MIN).map(({ id, title, body }) => ({ id, title, body })) }); return json({ alerts: [] }); }
    return json({ ready: Date.now() - (st.cron || 0) < 10 * MIN, publicKey: env.VAPID_PUBLIC });
  } catch { return json({ ready: false }, 200); }
}
export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  if (!okEndpoint(b?.endpoint)) return json({ error: 'bad_endpoint' }, 400);
  try {
    const st = await read(env), old = st.subs.find(s => s.e === b.endpoint), rest = st.subs.filter(s => s !== old);
    if (!b.off && !old && rest.length >= MAX) return json({ error: 'full' }, 409);
    st.subs = b.off ? rest : [...rest, { sent: [], ...old, e: b.endpoint, p: cleanPrefs(b.prefs) }]; st.next = {};
    await write(env, st); return json({ ok: true });
  } catch { return json({ error: 'storage' }, 502); }
}
