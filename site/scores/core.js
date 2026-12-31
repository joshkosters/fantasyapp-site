// Scores: ESPN feed parsing and picking logic. No DOM here, so tools/scores_selftest.mjs can test it.
const S = '/apis/site/v2/sports/';
export const LEAGUES = [
  { id: 'cfb', name: 'College football', path: 'football/college-football', groups: 80, ranked: true, post: true, ahead: true },
  { id: 'nfl', name: 'NFL', path: 'football/nfl', post: true, ahead: true },
  { id: 'mbb', name: "Men's college basketball", path: 'basketball/mens-college-basketball', groups: 50, ranked: true, post: true },
  { id: 'nba', name: 'NBA', path: 'basketball/nba', post: true },
  { id: 'nhl', name: 'NHL', path: 'hockey/nhl', post: true },
  { id: 'mlb', name: 'MLB', path: 'baseball/mlb', post: true },
  { id: 'epl', name: 'Premier League', path: 'soccer/eng.1' },
  { id: 'ucl', name: 'Champions League', path: 'soccer/uefa.champions' },
  { id: 'mls', name: 'MLS', path: 'soccer/usa.1' },
  { id: 'wbb', name: "Women's college basketball", path: 'basketball/womens-college-basketball', groups: 50, ranked: true, post: true },
  { id: 'wnba', name: 'WNBA', path: 'basketball/wnba', post: true },
];
export const LG = Object.fromEntries(LEAGUES.map(l => [l.id, l]));
const um = { name: 'Michigan', id: '130', color: '00274c', alt: 'ffcb05', logo: 'https://a.espncdn.com/i/teamlogos/ncaa/500-dark/130.png' };
export const DEFAULTS = {
  teams: [
    { ...um, lg: 'cfb', label: 'Football' }, { ...um, lg: 'mbb', label: "Men's basketball" }, { ...um, lg: 'wbb', label: "Women's basketball" },
    { lg: 'nfl', id: '19', name: 'Giants', color: '003c7f', alt: 'ffffff', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500-dark/nyg.png', player: { id: '4433970', name: 'McCarthy' } },
    { lg: 'nfl', id: '8', name: 'Lions', color: '0069a3', alt: 'ffffff', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500-dark/det.png' },
  ],
  order: LEAGUES.map(l => l.id), hideLg: ['wbb', 'wnba'], rankedOnly: [], hideTeams: [], hideGames: [], odds: false,
};
// Settings saved by an older version keep working, and leagues added later still show up.
export const loadPrefs = raw => {
  let p; try { p = JSON.parse(raw); } catch { p = null; }
  p = { ...structuredClone(DEFAULTS), ...(p && typeof p === 'object' ? p : {}) };
  p.order = [...p.order.filter(id => LG[id]), ...LEAGUES.map(l => l.id).filter(id => !p.order.includes(id))];
  p.teams = p.teams.filter(t => LG[t.lg]);
  return p;
};

export const scoreboardPath = (lg, day) => `${S}${LG[lg].path}/scoreboard?dates=${day}&limit=300${LG[lg].groups ? '&groups=' + LG[lg].groups : ''}`;
export const schedulePath = (t, type) => `${S}${LG[t.lg].path}/teams/${t.id}/schedule${type ? '?seasontype=' + type : ''}`;
export const playerPath = p => `/apis/common/v3/sports/football/nfl/athletes/${p.id}/overview`;

const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
// Before 4am still counts as last night, so late games don't vanish at midnight.
export const sportsDay = now => { const d = new Date(now); d.setHours(d.getHours() - 4); d.setHours(12, 0, 0, 0); return d; };

const side = c => {
  const t = c.team || {}, r = c.curatedRank?.current, sc = c.score;
  const recs = c.records || c.record || [];
  const rec = Array.isArray(recs) ? (recs.find(x => x.type === 'total' || x.name === 'overall') || recs[0]) : null;
  return {
    id: String(t.id ?? c.id ?? ''), name: t.shortDisplayName || t.location || t.displayName || 'TBD', full: t.displayName || t.shortDisplayName || 'TBD',
    logo: t.logo || t.logos?.[0]?.href || '', color: t.color || '', alt: t.alternateColor || '',
    rank: r >= 1 && r <= 25 ? r : 0, score: sc == null ? '' : typeof sc === 'object' ? String(sc.displayValue ?? '') : String(sc),
    rec: rec?.summary || rec?.displayValue || '', win: c.winner === true, lines: (c.linescores || []).map(l => String(l.displayValue ?? l.value ?? '')),
  };
};
// One shape for both the scoreboard feed and the team schedule feed. Returns null for anything that isn't team vs team.
export const norm = (ev, lg) => {
  const c = ev?.competitions?.[0], cs = c?.competitors || [];
  const h = cs.find(x => x.homeAway === 'home'), a = cs.find(x => x.homeAway === 'away');
  if (!h || !a) return null;
  const st = c.status || ev.status || {}, ty = st.type || {}, s = c.situation || {}, o = c.odds?.[0];
  const tv = [...new Set([...(c.broadcasts || []).flatMap(b => b.names || [b.media?.shortName]), ...(c.broadcasts?.length ? [] : (c.geoBroadcasts || []).map(b => b.media?.shortName))].filter(Boolean))];
  return {
    id: String(ev.id), lg, t: Date.parse(ev.date || c.date), state: ty.state || 'pre', done: !!ty.completed, off: ty.state === 'post' && !ty.completed ? ty.description || 'Off' : /POSTPONED|CANCELED/.test(ty.name || '') ? ty.description : '',
    tbd: ev.timeValid === false || c.timeValid === false || /TBD/.test(ty.shortDetail || ''), det: ty.shortDetail || ty.detail || '', per: st.period || 0, clock: st.displayClock || '',
    tv: tv.slice(0, 2).join(', '), note: c.notes?.[0]?.headline || '', venue: [c.venue?.fullName, c.venue?.address?.city].filter(Boolean).join(', '), neutral: !!c.neutralSite,
    odds: o ? [o.details, o.overUnder ? 'O/U ' + o.overUnder : ''].filter(Boolean).join(', ') : '',
    sit: s.downDistanceText || s.shortDownDistanceText || '', poss: String(s.possession || ''), red: !!s.isRedZone, last: s.lastPlay?.text || '',
    head: c.headlines?.[0]?.shortLinkText || '', link: (ev.links || []).find(l => /^https:\/\/([a-z]+\.)*espn\.com\//.test(l.href || ''))?.href || '', h: side(h), a: side(a),
  };
};
export const parse = (data, lg) => (data?.events || []).map(e => norm(e, lg)).filter(Boolean);
export const parsePlayer = d => {
  const st = d?.statistics, reg = st?.splits?.find(s => s.displayName === 'Regular Season'), n = (d?.news || [])[0];
  const at = l => { const i = (st?.labels || []).indexOf(l); return i < 0 ? null : reg?.stats?.[i]; }; // first match is passing; rushing labels repeat later
  return { line: at('YDS') ? `${at('YDS')} yds, ${at('TD')} TD, ${at('INT')} INT` : '', head: n?.headline || '', when: Date.parse(n?.published) || 0, link: /^https:\/\/([a-z]+\.)*espn\.com\//.test(n?.links?.web?.href || '') ? n.links.web.href : '' };
};

const FOOT = g => g.lg === 'cfb' || g.lg === 'nfl';
export const close = g => {
  if (g.state !== 'in') return false;
  const diff = Math.abs(+g.h.score - +g.a.score);
  if (FOOT(g)) return g.per >= 4 && diff <= 8;
  if (g.lg === 'mbb') return g.per >= 2 && diff <= 6 && mins(g) <= 8;
  if (g.lg === 'nba' || g.lg === 'wbb' || g.lg === 'wnba') return g.per >= 4 && diff <= 6 && mins(g) <= 6;
  if (g.lg === 'nhl') return g.per >= 3 && diff <= 1;
  if (g.lg === 'mlb') return g.per >= 8 && diff <= 1;
  return g.per >= 2 && diff <= 1 && parseInt(g.clock) >= 75;
};
const mins = g => { const [m, s] = g.clock.split(':'); return s === undefined ? 0 : +m; };
export const weight = g => {
  let w = 0;
  if (/playoff|championship|super bowl|final four/i.test(g.note)) w += 60; else if (g.note && FOOT(g)) w += 12;
  for (const s of [g.h, g.a]) if (s.rank) w += 40 - s.rank;
  if (g.h.rank && g.a.rank) w += 20;
  if (g.state === 'in') w += 14; // below any ranked game, so tiny live games don't crowd them out
  if (close(g)) w += 40;
  if (/ABC|CBS|FOX|NBC|ESPN(?!\+)|TNT|Prime|Netflix|Peacock/i.test(g.tv)) w += 6;
  if (g.off) w -= 60;
  return w;
};
const PHASE = { in: 0, pre: 1, post: 2 };
export const inOrder = gs => [...gs].sort((a, b) => PHASE[a.state] - PHASE[b.state] || a.t - b.t || a.id.localeCompare(b.id));
export const top = (gs, n) => inOrder([...gs].sort((a, b) => weight(b) - weight(a) || a.t - b.t).slice(0, n));

export const has = (g, t) => g.lg === t.lg && (g.h.id === t.id || g.a.id === t.id);
export const keep = (g, p) => !p.hideGames.some(x => x.id === g.id) && !p.hideTeams.some(t => has(g, t)) && !(LG[g.lg].ranked && p.rankedOnly.includes(g.lg) && !g.h.rank && !g.a.rank);
export const live = g => g.state === 'in';
// Should this league refresh fast? Yes while a game is on, or a listed start time has passed.
export const hot = (gs, now) => gs.some(g => !g.off && (live(g) || (g.state === 'pre' && !g.tbd && g.t < now + 120e3 && g.t > now - 6 * 3600e3)));

// What a pinned team should show right now, plus its recent results and what's next.
export const teamView = (sched, board, t, now) => {
  const m = new Map(sched.map(g => [g.id, g]));
  for (const g of board) if (has(g, t)) m.set(g.id, { ...g, tv: g.tv || m.get(g.id)?.tv || '' });
  const all = [...m.values()].sort((a, b) => a.t - b.t);
  const past = all.filter(g => g.done), next = all.filter(g => g.state === 'pre' && !g.off && g.t > now - 6 * 3600e3), on = all.find(live);
  const last = past.at(-1), fresh = last && now - last.t < 18 * 3600e3 && !(next[0] && next[0].t - now < 6 * 3600e3);
  return { main: on || (fresh ? last : next[0]) || last || null, past, next };
};
export const result = (g, t) => {
  const us = g.h.id === t.id ? g.h : g.a, them = us === g.h ? g.a : g.h;
  return { us, them, at: us === g.h ? 'vs' : g.neutral ? 'vs' : 'at', wl: us.win || (!them.win && +us.score > +them.score) ? 'W' : them.win || +us.score < +them.score ? 'L' : 'T', score: `${us.score}-${them.score}` };
};

const lum = hex => { const v = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const colors = t => {
  const ok = c => /^[0-9a-f]{6}$/i.test(c || ''), bg = ok(t.color) ? t.color : '2b3440';
  const ink = contrast(bg, 'ffffff') >= 4.5 ? 'ffffff' : '000000';
  return { bg, ink, hi: ok(t.alt) && contrast(bg, t.alt) >= 4.5 ? t.alt : ink };
};
