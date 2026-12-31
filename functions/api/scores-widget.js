// Home-screen widget feed for KWGT: flat text for the one game that matters most right now.
// /api/scores-widget?t=cfb.130,nfl.8&h=nascar,nfl.8  (t = teams in order, h = leagues or teams whose scores stay hidden)
import { json } from '../../lib/us_server.js';
import { LG, norm, veil, result } from '../../site/scores/core.js';
const TZ = 'America/Detroit';
export const pick = gs => gs.find(x => x.g.state === 'in' || x.g.state === 'hid') || gs.filter(x => x.g.state === 'pre').sort((a, b) => a.g.t - b.g.t)[0] || gs[0];
export const face = ({ g, t }, now) => {
  const r = result(g, t), day = o => new Date(g.t).toLocaleDateString('en-US', { timeZone: TZ, ...o }), hm = new Date(g.t).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
  const same = day({ dateStyle: 'short' }) === new Date(now).toLocaleDateString('en-US', { timeZone: TZ, dateStyle: 'short' }), on = g.state === 'in';
  return { team: r.us.name, league: LG[g.lg].name, opp: `${r.at} ${r.them.name}`, tv: g.tv, live: on ? 1 : 0,
    big: on || g.state === 'post' ? r.score : g.state === 'hid' ? 'Hidden' : same ? hm : day({ weekday: 'short' }).toUpperCase(),
    small: on ? g.det : g.state === 'post' ? 'Final' : g.state === 'hid' ? 'Started ' + hm : same ? 'Today' : hm };
};
export async function onRequestGet({ request }) {
  const q = new URL(request.url).searchParams, ts = (q.get('t') || '').split(',').map(x => x.split('.')).filter(([l, id]) => LG[l] && !LG[l].race && /^\d{1,8}$/.test(id || '')).slice(0, 8).map(([lg, id]) => ({ lg, id }));
  if (!ts.length) return json({ error: 'no_teams' }, 400);
  const p = { spoil: (q.get('h') || '').split(',').map(x => x.replace('.', ':')), veil: [], seen: [] };
  const all = (await Promise.all(ts.map(async t => {
    try { const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${LG[t.lg].path}/teams/${t.id}`, { cf: { cacheTtl: 60, cacheEverything: true } }); const g = r.ok && norm((await r.json()).team?.nextEvent?.[0], t.lg); return g ? { g: veil(g, p), t } : null; } catch { return null; }
  }))).filter(Boolean), now = Date.now(), best = pick(all);
  if (!best) return json({ team: 'Scores', big: '--', small: 'No games', opp: '', tv: '', live: 0, league: '', next: '' });
  const nx = all.filter(x => x !== best && x.g.state === 'pre').sort((a, b) => a.g.t - b.g.t)[0], n = nx && face(nx, now);
  return json({ ...face(best, now), next: n ? `${n.team} ${n.opp}, ${n.big} ${n.small}` : '' });
}
