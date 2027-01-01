// /api/scores-entries?s=2&d=20270220 : who's entered in a NASCAR race (s = 1 Cup, 2 O'Reilly, 3 Trucks; d = race day).
// Names and car numbers only, in car order. Nothing here may hint at a result, because the app can have results hidden.
const BASE = 'https://cf.nascar.com/cacher/', HALF = 30 * 60;
const get = async p => { const r = await fetch(BASE + p, { headers: { 'user-agent': 'Mozilla/5.0 (fantasyapp.io)' }, cf: { cacheTtl: HALF, cacheEverything: true } }); if (!r.ok) throw Error('nascar ' + r.status); return r.json(); };
const num = d => Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8));
// The race on that day, or a day either side if weather moved it.
export const raceOn = (list, d) => { const gap = r => Math.abs(num(String(r.race_date).replace(/-/g, '')) - num(d)) / 864e5; return (list || []).filter(r => gap(r) <= 1).sort((a, b) => gap(a) - gap(b))[0]; };
// A Cup regular scores Cup points and has started at least half the races. Drivers who run Cup part time score points elsewhere.
export const regulars = pts => { const most = Math.max(0, ...(pts || []).map(p => p.starts || 0)); return new Set(most ? pts.filter(p => p.points && p.starts >= most / 2).map(p => p.driver_id) : []); };
export const entries = (feed, cup) => (feed?.weekend_race?.[0]?.results || []).filter(x => x.driver_fullname).map(x => ({ n: x.driver_fullname.replace(/\((i|C)\)|[*#]/g, '').trim(), c: String(x.car_number || ''), ...(cup.has(x.driver_id) && { cup: true }) })).sort((a, b) => a.c - b.c || a.c.localeCompare(b.c));
const cupSet = async y => { for (const x of [y, y - 1]) { const s = await get(`${x}/1/final/1-drivers-points.json`).then(regulars, () => new Set()); if (s.size) return s; } throw Error('no standings'); };
export async function onRequestGet({ request }) {
  const q = new URL(request.url).searchParams, s = q.get('s'), d = q.get('d') || '', send = (b, ttl, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttl}` } });
  if (!/^[123]$/.test(s) || !/^20\d{6}$/.test(d)) return send({ error: 'bad_request' }, 0, 400);
  try {
    const y = +d.slice(0, 4), race = raceOn(await get(`${y}/${s}/race_list_basic.json`), d);
    if (!race) return send({ entries: [] }, HALF);
    const [feed, cup] = await Promise.all([get(`${y}/${s}/${race.race_id}/weekend-feed.json`).catch(e => { if (/ (403|404)$/.test(e.message)) return null; throw e; }), s === '1' ? new Set() : cupSet(y)]); // no feed yet = no entry list yet
    return send({ entries: entries(feed, cup) }, HALF);
  } catch { return send({ entries: [], down: true }, 60); }
}
