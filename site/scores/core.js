// Scores: ESPN feed parsing and picking logic. No DOM here, so tools/scores_selftest.mjs can test it.
const S = '/apis/site/v2/sports/';
export const LEAGUES = [
  { id: 'cfb', name: 'College football', path: 'football/college-football', groups: 80, ranked: true, post: true, ahead: true },
  { id: 'nfl', name: 'NFL', path: 'football/nfl', post: true, ahead: true },
  { id: 'mbb', name: "Men's college basketball", path: 'basketball/mens-college-basketball', groups: 50, ranked: true, post: true },
  { id: 'nascar', name: 'NASCAR Cup', path: 'racing/nascar-premier', race: 1 }, // race = NASCAR's own series number
  { id: 'oreilly', name: "NASCAR O'Reilly", path: 'racing/nascar-secondary', race: 2 },
  { id: 'truck', name: 'NASCAR Trucks', path: 'racing/nascar-truck', race: 3 },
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
const um = { name: 'Michigan', id: '130', conf: '7', color: '00274c', alt: 'ffcb05', logo: 'https://a.espncdn.com/i/teamlogos/ncaa/500-dark/130.png' };
export const DEFAULTS = {
  teams: [
    { ...um, lg: 'cfb', label: 'Football', conf: '5' }, { ...um, lg: 'mbb', label: "Men's basketball" }, { ...um, lg: 'wbb', label: "Women's basketball" },
    { lg: 'nfl', id: '19', name: 'Giants', color: '003c7f', alt: 'ffffff', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500-dark/nyg.png' },
    { lg: 'nfl', id: '8', name: 'Lions', color: '0069a3', alt: 'ffffff', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500-dark/det.png' },
  ],
  order: LEAGUES.map(l => l.id), hideLg: ['wbb', 'wnba'], rankedOnly: [], hideTeams: [], hideGames: [], odds: false,
  players: [{ id: '4433970', name: 'McCarthy' }, { id: '4429096', name: 'Corum' }, { id: '4837248', name: 'Mendoza' }, { id: '14880', name: 'Cousins' }],
  // Hidden scores. spoil: whole leagues ('nascar') or teams ('nfl:8'); veil: single games; seen: games already revealed.
  spoil: ['nascar', 'oreilly', 'truck'], veil: [], seen: [],
  saved: [], folded: [], // games I bookmarked ({ id, lg, t }) and leagues I've collapsed
  svc: ['yttv', 'prime'], theme: 'auto', alerts: { start: true, final: true, close: true, upset: true, race: true },
};
// Settings saved by an older version keep working, and leagues added later still show up.
export const loadPrefs = raw => {
  let p; try { p = JSON.parse(raw); } catch { p = null; }
  p = { ...structuredClone(DEFAULTS), ...(p && typeof p === 'object' ? p : {}) };
  p.order = p.order.filter(id => LG[id]);
  if (p.spoil.includes('nascar')) for (const l of ['oreilly', 'truck']) if (!p.order.includes(l) && !p.spoil.includes(l)) p.spoil.push(l); // hiding Cup results covers the newer series too
  LEAGUES.forEach((l, i) => { if (!p.order.includes(l.id)) p.order.splice(i ? p.order.indexOf(LEAGUES[i - 1].id) + 1 : 0, 0, l.id); }); // a new league lands after its usual neighbor
  p.alerts = { ...DEFAULTS.alerts, ...p.alerts };
  p.teams = p.teams.filter(t => LG[t.lg]).map(t => { const d = DEFAULTS.teams.find(x => x.lg === t.lg && x.id === t.id); return d?.conf && !t.conf ? { ...t, conf: d.conf } : t; });
  return p;
};

export const scoreboardPath = (lg, day) => `${S}${LG[lg].path}/scoreboard?dates=${day}&limit=300${LG[lg].groups ? '&groups=' + LG[lg].groups : ''}`;
export const schedulePath = (t, type) => `${S}${LG[t.lg].path}/teams/${t.id}/schedule${type ? '?seasontype=' + type : ''}`;
export const racePath = (lg, q) => `${S}${LG[lg].path}/scoreboard?dates=${q}`; // YYYYMM or YYYYMMDD
export const playerPath = p => `/apis/common/v3/sports/football/nfl/athletes/${p.id}`;
export const newsPath = p => playerPath(p) + '/overview';
export const linePath = (gid, team, pid) => `/v2/sports/football/leagues/nfl/events/${gid}/competitions/${gid}/competitors/${team}/roster/${pid}/statistics/0`;
export const linesPath = g => { const [sport, league] = LG[g.lg].path.split('/'); return `/v2/sports/${sport}/leagues/${league}/events/${g.id}/competitions/${g.id}/odds`; };
const lineText = o => o ? [o.details, o.overUnder ? 'O/U ' + o.overUnder : ''].filter(Boolean).join(', ') : '';
// The last line before the game started. ESPN lists the moving in-game line as a separate "Live Odds" provider.
export const parseLines = d => lineText((d?.items || []).find(o => !/live/i.test(o.provider?.name || '')));
export const standPath = t => `/apis/v2/sports/${LG[t.lg].path}/standings${t.lg === 'nfl' ? '?level=3' : '?group=' + t.conf}`;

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
    logo: t.logo || t.logos?.[0]?.href || '', color: t.color || '', alt: t.alternateColor || '', conf: String(t.conferenceId || ''),
    rank: r >= 1 && r <= 25 ? r : 0, score: sc == null ? '' : typeof sc === 'object' ? String(sc.displayValue ?? '') : String(sc),
    rec: rec?.summary || rec?.displayValue || '', win: c.winner === true, lines: (c.linescores || []).map(l => String(l.displayValue ?? l.value ?? '')),
  };
};
// ESPN says "2nd" in every sport; spell out what it's the 2nd of. Soccer gives only the minute, so the half comes from the period.
const UNIT = { cfb: 'quarter', nfl: 'quarter', nba: 'quarter', wnba: 'quarter', wbb: 'quarter', mbb: 'half', nhl: 'period' };
export const clockText = (det, lg, per) => det === 'HT' ? 'Halftime' : UNIT[lg] ? det.replace(/\b([1-4](?:st|nd|rd|th))$/, `$1 ${UNIT[lg]}`).replace(' - ', ' \u00b7 ') : LG[lg]?.path.startsWith('soccer') && /^\d+'/.test(det) && (per === 1 || per === 2) ? `${det} \u00b7 ${per === 1 ? '1st' : '2nd'} half` : det;
// One shape for both the scoreboard feed and the team schedule feed. Returns null for anything that isn't team vs team.
export const norm = (ev, lg) => {
  const c = ev?.competitions?.[0], cs = c?.competitors || [];
  const h = cs.find(x => x.homeAway === 'home'), a = cs.find(x => x.homeAway === 'away');
  if (!h || !a) return null;
  const st = c.status || ev.status || {}, ty = st.type || {}, s = c.situation || {}, o = c.odds?.[0];
  const tv = [...new Set([...(c.broadcasts || []).flatMap(b => b.names || [b.media?.shortName]), ...(c.broadcasts?.length ? [] : (c.geoBroadcasts || []).map(b => b.media?.shortName))].filter(Boolean))];
  return {
    id: String(ev.id), lg, t: Date.parse(ev.date || c.date), state: ty.state || 'pre', done: !!ty.completed, off: ty.state === 'post' && !ty.completed ? ty.description || 'Off' : /POSTPONED|CANCELED/.test(ty.name || '') ? ty.description : '',
    tbd: ev.timeValid === false || c.timeValid === false || /TBD/.test(ty.shortDetail || ''), det: ty.state === 'in' ? clockText(ty.shortDetail || ty.detail || '', lg, st.period) : ty.shortDetail || ty.detail || '', per: st.period || 0, clock: st.displayClock || '',
    tv: tv.slice(0, 2).join(', '), tvs: tv, note: c.notes?.[0]?.headline || '', venue: [c.venue?.fullName, c.venue?.address?.city].filter(Boolean).join(', '), neutral: !!c.neutralSite,
    odds: ty.state === 'pre' ? lineText(o) : '',
    sit: s.downDistanceText || s.shortDownDistanceText || '', poss: String(s.possession || ''), red: !!s.isRedZone, last: s.lastPlay?.text || '',
    head: c.headlines?.[0]?.shortLinkText || '', link: (ev.links || []).find(l => /^https:\/\/([a-z]+\.)*espn\.com\//.test(l.href || ''))?.href || '', h: side(h), a: side(a),
  };
};
// A race: one event, many drivers. Same basic fields as a game so sorting and hiding treat it alike.
export const normRace = (ev, lg = 'nascar') => {
  const c = ev?.competitions?.[0]; if (!c) return null;
  const ty = (ev.status || c.status || {}).type || {}, tv = [...new Set((c.broadcasts || ev.broadcasts || []).flatMap(b => b.names || [b.media?.shortName]).filter(Boolean))];
  return {
    id: String(ev.id), lg, race: true, name: (ev.name || LG[lg].name + ' race').replace(/^NASCAR (O.Reilly|Truck)( Auto Parts)? Series/, '$1 Series'), t: Date.parse(ev.date || c.date), state: ty.state || 'pre', done: !!ty.completed,
    off: /POSTPONED|CANCELED/.test(ty.name || '') ? ty.description : '', tbd: c.timeValid === false, det: ty.shortDetail || '', lap: ev.status?.period || c.status?.period || 0, tv: tv.slice(0, 2).join(', '), tvs: tv,
    order: (c.competitors || []).filter(x => x.athlete).sort((a, b) => a.order - b.order).slice(0, 40).map(x => ({ id: String(x.id || ''), name: x.athlete.displayName })),
  };
};
export const parse = (data, lg) => (data?.events || []).map(e => LG[lg].race ? normRace(e, lg) : norm(e, lg)).filter(Boolean);

/* ---------- Hidden scores ----------
   veil() runs before anything is drawn, sorted or sent as an alert. A hidden game keeps only what you'd know before
   it started, so nothing downstream can leak a score, a result, or even whether it has finished. */
export const spoilKey = t => t.lg + ':' + t.id;
export const isHidden = (g, p) => g.state !== 'pre' && !g.off && !p.seen.includes(g.id) && (p.veil.includes(g.id) || p.spoil.includes(g.lg) || (!g.race && [g.h, g.a].some(s => p.spoil.includes(g.lg + ':' + s.id))));
export const veil = (g, p) => {
  // The win-loss record of a hidden team would give the result away, even on its next game.
  const quiet = s => p.spoil.includes(g.lg) || p.spoil.includes(g.lg + ':' + s.id) ? { ...s, rec: '' } : s;
  if (!isHidden(g, p)) return g.race ? g : { ...g, h: quiet(g.h), a: quiet(g.a) };
  const base = { ...g, state: 'hid', done: false, det: '', per: 0, clock: '', sit: '', last: '', head: '', link: '', poss: '', red: false };
  if (g.race) return { ...base, lap: 0, order: [] };
  const bare = s => ({ ...s, score: '', win: false, rec: '', lines: [] });
  return { ...base, h: bare(g.h), a: bare(g.a) };
};

/* ---------- Players ---------- */
export const parsePlayer = d => {
  const a = d?.athlete; if (!a) return null;
  const v = k => a.statsSummary?.statistics?.find(x => x.abbreviation === k)?.displayValue, i = a.injuries?.[0], q = a.position?.abbreviation === 'QB';
  return {
    team: String(a.team?.id || ''), tname: a.team?.name || a.team?.displayName || '', pos: a.position?.abbreviation || '', shot: a.headshot?.href || '', full: a.displayName || '', line: [v('YDS') && v('YDS') + ' yds', v('TD') && v('TD') + ' TD', q && v('INT') && v('INT') + ' INT'].filter(Boolean).join(', '),
    out: i ? (i.status || '').toLowerCase() : '', part: (i?.details?.type || '').toLowerCase(), back: Date.parse(i?.details?.returnDate) || 0, note: i?.shortComment || '',
  };
};
// "Last 5 Games" totals in the same terms as the season line: passing for quarterbacks, otherwise rushing or receiving.
const trend = d => {
  const st = d?.statistics, s5 = st?.splits?.find(s => s.displayName === 'Last 5 Games'), v = k => { const i = (st?.names || []).indexOf(k); return i < 0 ? '' : s5?.stats?.[i] || ''; };
  const num = x => Number(String(x).replace(/,/g, '')) || 0, kind = ['passing', 'rushing', 'receiving'].sort((a, b) => num(v(b + 'Yards')) - num(v(a + 'Yards')))[0];
  if (!s5 || !num(v(kind + 'Yards'))) return '';
  return [v(kind + 'Yards') + ' yds', v(kind + 'Touchdowns') && v(kind + 'Touchdowns') + ' TD', kind === 'passing' && v('interceptions') && v('interceptions') + ' INT'].filter(Boolean).join(', ');
};
export const parseNews = d => { const n = d?.news?.[0], u = n?.links?.web?.href || ''; return { trend: trend(d), head: n?.headline || '', when: Date.parse(n?.published) || 0, link: /^https:\/\/([a-z]+\.)*espn\.com\//.test(u) ? u : '' }; };
export const parseLine = d => {
  const cat = n => { const c = d?.splits?.categories?.find(x => x.name === n); return k => Number(c?.stats?.find(x => x.name === k)?.value) || 0; };
  const p = cat('passing'), r = cat('rushing'), c = cat('receiving'), out = [], td = n => n ? `, ${n} TD` : '';
  if (p('passingAttempts')) out.push(`${p('completions')}/${p('passingAttempts')}, ${p('passingYards')} yds${td(p('passingTouchdowns'))}${p('interceptions') ? `, ${p('interceptions')} INT` : ''}`);
  if (r('rushingAttempts') && (!p('passingAttempts') || r('rushingYards') >= 20 || r('rushingTouchdowns'))) out.push(`${r('rushingAttempts')} car, ${r('rushingYards')} yds${td(r('rushingTouchdowns'))}`);
  if (c('receptions')) out.push(`${c('receptions')} rec, ${c('receivingYards')} yds${td(c('receivingTouchdowns'))}`);
  return out.join('; ');
};
// The line under a game. `stat` is this game's box line: undefined while loading, '' when the player hasn't recorded anything.
export const playerText = (g, pl, stat) => {
  if (!pl) return '';
  if (g.state === 'hid') return 'stats hidden';
  if (g.state !== 'pre' && stat) return stat;
  if (pl.out === 'out' || /reserve|suspen/.test(pl.out)) return `${pl.out === 'out' ? 'out' : pl.out}${pl.part ? ', ' + pl.part : ''}`;
  if (g.state !== 'pre') return stat === undefined ? '' : 'no stats yet';
  return [pl.out && pl.out !== 'active' ? pl.out + (pl.part ? ' (' + pl.part + ')' : '') : '', pl.line && pl.line + ' this season'].filter(Boolean).join(', ');
};

/* ---------- Drivers ----------
   ESPN and NASCAR spell some names differently (Nick and Nicholas Sanchez, John Hunter and John H. Nemechek). Last names
   must match, then the start of the first name. A middle name on one side only means someone else: Austin J Hill isn't Austin Hill. */
const nameOf = s => { const w = String(s).normalize('NFD').replace(/[\u0300-\u036f.'’]/g, '').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b/g, '').trim().split(/\s+/); return [w[0].slice(0, 3), w.slice(1, -1).join(' '), w.at(-1)]; };
export const sameDriver = (a, b) => { const [f, m, l] = nameOf(a), [f2, m2, l2] = nameOf(b); return l === l2 && f === f2 && !m === !m2 && (m.startsWith(m2) || m2.startsWith(m)); };
// A followed driver in one race: undefined if not in it, otherwise car number and, once it's running, position.
export const driverIn = (g, d, list) => { const e = list?.find(x => sameDriver(x.n, d.full)), i = (g.order || []).findIndex(x => 'd' + x.id === d.id); return e || i >= 0 ? { car: e?.c || '', pos: g.state === 'in' || g.state === 'post' ? i + 1 : 0 } : undefined; };
export const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// Which of a driver's races leads their card: on now, then next up, then the last one run. A hidden race counts as on by the clock alone.
export const leadRace = (gs, now) => { const on = g => live(g) || (g.state === 'hid' && now - g.t < 4 * 3600e3); return gs.find(on) || gs.filter(g => g.state === 'pre').sort((a, b) => a.t - b.t)[0] || [...gs].sort((a, b) => b.t - a.t)[0]; };

/* ---------- Where I can watch ---------- */
// [id, label, channels it carries, web address, Android app]. YouTube TV has carried ESPN Unlimited (so ESPN+ games) since Sept 2026.
export const SERVICES = [
  ['yttv', 'YouTube TV', /^(ABC|CBS|FOX|NBC|CW|The CW|ION|ESPN.*|SECN\+?|SEC Network\+?|ACCNX?|ACC Network|BTN|Big Ten Network|FS1|FS2|TNT|TBS|truTV|USA|USA Net|USA Network|CBSSN|CBS Sports Network|NFL Net|NFL Network|NBA TV|NBCSN|GOLF|Golf Channel)$/i, 'https://tv.youtube.com/', 'com.google.android.apps.youtube.unplugged'],
  ['air', 'Antenna or locals (ABC, CBS, FOX, NBC)', /^(ABC|CBS|FOX|NBC|CW|The CW|ION)$/i],
  ['cable', 'Cable or another live TV service', /^(ABC|CBS|FOX|NBC|CW|The CW|ESPN|ESPN2|ESPNU|ESPNEWS|SECN|ACCN|ACC Network|SEC Network|BTN|Big Ten Network|FS1|FS2|TNT|TBS|truTV|USA|USA Net|USA Network|CBSSN|NFL Net|NFL Network|NBA TV|NHL Net|NHL Network|MLB Net|MLBN|NBCSN|GOLF)$/i],
  ['espn', 'ESPN app (ESPN+, Unlimited)', /^(ESPN\+|ESPN\+.*|ESPN Unlimited|ESPN|ESPN2|ESPNU|SECN\+?|ACCNX|ACCN)$/i, 'https://www.espn.com/watch/', 'com.espn.score_center'],
  ['peacock', 'Peacock', /peacock/i, 'https://www.peacocktv.com/', 'com.peacocktv.peacockandroid'], ['paramount', 'Paramount+', /paramount/i, 'https://www.paramountplus.com/', 'com.cbs.app'], ['prime', 'Prime Video', /prime/i, 'https://app.primevideo.com/', 'com.amazon.avod.thirdpartyclient'], ['hbo', 'HBO Max', /max|^tnt$|^tbs$|^trutv$/i, 'https://play.hbomax.com/', 'com.wbd.stream'],
  ['netflix', 'Netflix', /netflix/i, 'https://www.netflix.com/', 'com.netflix.mediaclient'], ['apple', 'Apple TV', /apple/i, 'https://tv.apple.com/'], ['foxone', 'Fox One', /^(fox|fs1|fs2|btn|big ten network|fox one)$/i, 'https://www.fox.com/'], ['flo', 'FloSports', /flo/i, 'https://www.flosports.tv/'], ['b1g', 'B1G+', /b1g/i, 'https://www.bigtenplus.com/'],
];
// false only when I've picked services and every listed channel is outside them. Unknown channels are left alone.
export const canWatch = (g, svc) => !svc.length || !g.tvs?.length || g.tvs.some(n => svc.some(id => SERVICES.find(s => s[0] === id)?.[2].test(n))) || !g.tvs.some(n => SERVICES.some(s => s[2].test(n)));

const FOOT = g => g.lg === 'cfb' || g.lg === 'nfl';
export const close = g => {
  if (g.state !== 'in' || g.race) return false;
  const diff = Math.abs(+g.h.score - +g.a.score);
  if (FOOT(g)) return g.per >= 4 && diff <= 8;
  if (g.lg === 'mbb') return g.per >= 2 && diff <= 6 && mins(g) <= 8;
  if (g.lg === 'nba' || g.lg === 'wbb' || g.lg === 'wnba') return g.per >= 4 && diff <= 6 && mins(g) <= 6;
  if (g.lg === 'nhl') return g.per >= 3 && diff <= 1;
  if (g.lg === 'mlb') return g.per >= 8 && diff <= 1;
  return g.per >= 2 && diff <= 1 && parseInt(g.clock) >= 75;
};
const mins = g => { const [m, s] = g.clock.split(':'); return s === undefined ? 0 : +m; };
// How good the matchup is, ignoring the score: big-game notes, rankings, then both teams' records.
// Records are eased toward .500 so a 1-0 team doesn't outrank a 12-2 one. A hidden record counts as average.
const pct = rec => { const [w, l, t = 0] = String(rec || '').split('-').map(Number); return Number.isFinite(w) && Number.isFinite(l) ? (w + t / 2 + 2) / (w + l + t + 4) : .5; };
export const quality = g => {
  if (g.race) return 50;
  let q = (pct(g.h.rec) + pct(g.a.rec)) * 7;
  if (/playoff|championship|super bowl|final four/i.test(g.note)) q += 60; else if (g.note && FOOT(g)) q += 12;
  for (const s of [g.h, g.a]) if (s.rank) q += 40 - s.rank;
  if (g.h.rank && g.a.rank) q += 20;
  return g.off ? q - 100 : q;
};
// quality plus what's happening now. Used for Watch now and for choosing which games fit in a short list.
export const weight = g => quality(g) + (g.state === 'in' ? 14 : 0) + (close(g) ? 40 : 0) + (/ABC|CBS|FOX|NBC|ESPN(?!\+)|TNT|Prime|Netflix|Peacock/i.test(g.tv) ? 6 : 0);
// A hidden game sorts with live ones whether or not it has ended, so its position says nothing.
const PHASE = { in: 0, hid: 0, pre: 1, post: 2 };
export const inOrder = gs => [...gs].sort((a, b) => PHASE[a.state] - PHASE[b.state] || a.t - b.t || a.id.localeCompare(b.id));
// List order: live, then games I follow, then upcoming before finished. Within each, by the hour they start,
// and games starting in the same hour go best matchup to worst.
const hour = g => Math.floor(g.t / 3600e3);
export const ranked = (gs, mine = () => false) => [...gs].sort((a, b) => !PHASE[b.state] - !PHASE[a.state] || mine(b) - mine(a) || PHASE[a.state] - PHASE[b.state] || hour(a) - hour(b) || quality(b) - quality(a) || a.t - b.t || a.id.localeCompare(b.id));
// A short list keeps the most important games (so small live games can't push a ranked one out), in that same order.
export const top = (gs, n, mine = () => false) => ranked([...gs].sort((a, b) => mine(b) - mine(a) || weight(b) - weight(a) || a.t - b.t).slice(0, n), mine);

export const has = (g, t) => !g.race && g.lg === t.lg && (g.h.id === t.id || g.a.id === t.id);
export const keep = (g, p) => !p.hideGames.some(x => x.id === g.id) && !p.hideTeams.some(t => has(g, t)) && !(LG[g.lg].ranked && p.rankedOnly.includes(g.lg) && !g.h.rank && !g.a.rank);
export const live = g => g.state === 'in';
// Should this league refresh fast? Yes while a game is on, or a listed start time has passed.
export const hot = (gs, now) => gs.some(g => !g.off && (live(g) || (g.state === 'pre' && !g.tbd && g.t < now + 120e3 && g.t > now - 6 * 3600e3)));

// What a pinned team should show right now, plus its recent results and what's next.
// Expects games already passed through veil(). A hidden game stays up for four days, or until its score is shown.
export const teamView = (sched, board, t, now) => {
  const m = new Map(sched.map(g => [g.id, g]));
  for (const g of board) if (has(g, t)) m.set(g.id, { ...g, tv: g.tv || m.get(g.id)?.tv || '' });
  const all = [...m.values()].sort((a, b) => a.t - b.t), hid = all.findLast(g => g.state === 'hid' && now - g.t < 4 * 864e5);
  const past = all.filter(g => g.done || g.state === 'hid'), next = all.filter(g => g.state === 'pre' && !g.off && g.t > now - 6 * 3600e3), on = all.find(live);
  const last = past.filter(g => g.done).at(-1), fresh = last && now - last.t < 18 * 3600e3 && !(next[0] && next[0].t - now < 6 * 3600e3);
  return { main: on || hid || (fresh ? last : next[0]) || last || null, past, next };
};
// Out of season: nothing played in three weeks and nothing coming in the next three. The card leaves the front page.
export const idle = (v, now) => { const w = 21 * 864e5, last = v.past.at(-1), next = v.next[0]; return !!v.main && !live(v.main) && !(last && now - last.t < w) && !(next && next.t - now < w); };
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

// Which of my services has this game, if I can open it from here. Also covers games about to start and hidden ones.
export const watchOn = (g, svc, now) => {
  if (g.off || g.state === 'post' || (g.state === 'pre' && (g.tbd || g.t > now + 15 * 60e3))) return null;
  const s = SERVICES.find(([id, , re, url]) => url && svc.includes(id) && (g.tvs || []).some(n => re.test(n)));
  return s ? { name: s[1].split(' (')[0], url: s[3], app: s[4], on: g.tvs.find(n => s[2].test(n)) } : null;
};
// The one game most worth turning on: live, not hidden, on something I have.
export const late = g => FOOT(g) || g.lg === 'nba' || g.lg === 'wbb' || g.lg === 'wnba' ? g.per >= 4 : g.lg === 'mbb' ? g.per >= 2 && mins(g) <= 10 : g.lg === 'nhl' ? g.per >= 3 : g.lg === 'mlb' ? g.per >= 8 : false;
export const upset = g => {
  if (!live(g) || g.race || !late(g)) return null;
  const [lead, trail] = +g.h.score > +g.a.score ? [g.h, g.a] : [g.a, g.h];
  return +lead.score !== +trail.score && trail.rank && trail.rank <= 15 && (!lead.rank || lead.rank - trail.rank >= 10) ? { lead, trail } : null;
};
export const watchNow = (gs, svc) => {
  const c = gs.filter(g => live(g) && !g.race && canWatch(g, svc)).map(g => {
    const d = Math.abs(+g.h.score - +g.a.score), u = upset(g), rks = [g.h, g.a].filter(s => s.rank).length, blow = d > (FOOT(g) ? 16 : g.lg === 'nhl' || g.lg === 'mlb' ? 3 : 14);
    const why = u ? `Upset watch: ${u.lead.name} leads No. ${u.trail.rank} ${u.trail.name}` : close(g) ? 'Close game, late' : rks === 2 ? 'Two ranked teams' : g.red && d <= 8 ? 'One-score game, team in the red zone' : /playoff|championship/i.test(g.note) ? 'Postseason game' : rks && d <= 8 ? 'Ranked team in a close one' : d <= 8 && FOOT(g) && g.per >= 2 ? 'One-score game' : '';
    return { g, why, v: weight(g) + (u ? 40 : 0) + (g.red ? 5 : 0) - (blow ? 60 : 0) };
  }).filter(x => x.why && x.v > 20).sort((a, b) => b.v - a.v);
  return c[0] || null;
};

// What changed between two looks at the same game. Expects both already passed through veil(), so hidden games say nothing.
const REG = { cfb: 4, nfl: 4, mbb: 2, nba: 4, wbb: 4, wnba: 4, nhl: 3, mlb: 9 }, HOOPS = ['mbb', 'nba', 'wbb', 'wnba'];
export const changes = (o, n) => {
  if (!o || n.race || n.state === 'hid' || o.state === 'hid' || n.off) return [];
  const out = [], sc2 = `${n.a.name} ${n.a.score}, ${n.h.name} ${n.h.score}`, lead = g => Math.sign(+g.h.score - +g.a.score), add = (k, text) => out.push({ k: `${n.id}:${k}`, gid: n.id, text });
  if (n.done && !o.done) add('f', `Final: ${sc2}`);
  if (live(n)) {
    if (REG[n.lg] && n.per > REG[n.lg] && (o.per || 0) <= REG[n.lg]) add('ot', `${n.lg === 'mlb' ? 'Extra innings' : 'Overtime'}: ${sc2}`);
    // Basketball trades the lead constantly, so only late changes count there.
    if (live(o) && lead(n) && lead(n) !== lead(o) && (!HOOPS.includes(n.lg) || late(n))) add('l' + sc2, `${(lead(n) > 0 ? n.h : n.a).name} took the lead: ${sc2}`);
  }
  return out;
};
export const FILTERS = [['all', 'All'], ['live', 'Live'], ['pre', 'Upcoming'], ['ranked', 'Ranked'], ['mine', 'Following']];
export const sift = (gs, f, mine) => gs.filter(g => f === 'all' || (f === 'live' ? live(g) : f === 'pre' ? g.state === 'pre' : f === 'ranked' ? !g.race && !!(g.h.rank || g.a.rank) : mine(g)));

/* ---------- Rooting guide ----------
   Standings only: it looks at teams in the same conference race within two games. It doesn't work out tiebreakers. */
export const parseStand = (d, lg) => {
  const out = [], walk = n => { (n.children || []).forEach(walk); for (const e of n.standings?.entries || []) {
    const st = k => e.stats?.find(x => x.name === k)?.value, rec = k => (e.stats?.find(x => x.name === k || x.type === k)), conf = rec('vs. Conf.');
    const nums = String(conf?.displayValue ?? conf?.summary ?? '').split('-').map(Number);
    out.push({ id: String(e.team?.id), name: e.team?.shortDisplayName || '', div: n.name || '', w: lg === 'nfl' ? st('wins') || 0 : nums[0] || 0, l: lg === 'nfl' ? st('losses') || 0 : nums[1] || 0, clinch: e.stats?.find(x => x.name === 'clincher')?.displayValue || '' });
  } }; if (d) walk(d); return out;
};
export const roots = (rows, games, t, now) => {
  const me = rows.find(r => r.id === t.id); if (!me || me.clinch === 'e') return [];
  const conf = r => r.div.slice(0, 3), n = x => x === 1 ? '1 game' : `${x} games`;
  const near = id => { const r = rows.find(x => x.id === id); if (!r || r === me || r.clinch === 'e' || (t.lg === 'nfl' && conf(r) !== conf(me))) return null; const gb = ((me.w - r.w) + (r.l - me.l)) / 2; return Math.abs(gb) <= 2 ? { r, gb, div: t.lg === 'nfl' && r.div === me.div, k: Math.abs(gb) - (t.lg === 'nfl' && r.div === me.div ? 3 : 0) } : null; };
  return games.filter(g => !g.race && g.lg === t.lg && !has(g, t) && (g.state === 'pre' || g.state === 'in') && !g.off && g.t < now + 7 * 864e5).map(g => {
    const [a, h] = [near(g.a.id), near(g.h.id)]; if (!a && !h || (a && h && a.k === h.k)) return null;
    const bad = !h || (a && a.k < h.k) ? { ...a, for: g.h } : { ...h, for: g.a };
    return { g, root: bad.for, k: bad.k, why: `${bad.r.name} ${t.lg === 'nfl' ? 'are' : 'is'} ${bad.gb === 0 ? 'level with you' : `${n(Math.abs(bad.gb))} ${bad.gb > 0 ? 'behind' : 'ahead of'} you`}${bad.div ? ' in the ' + me.div : ''}` };
  }).filter(Boolean).sort((a, b) => a.k - b.k || a.g.t - b.g.t).slice(0, 5);
};

/* ---------- Alerts ---------- (worked out on the server in functions/api/scores-push.js) */
const vs = g => `${g.a.rank ? g.a.rank + ' ' : ''}${g.a.name} at ${g.h.rank ? g.h.rank + ' ' : ''}${g.h.name}`, sc = g => `${g.a.name} ${g.a.score}, ${g.h.name} ${g.h.score}`;
export const alertsFor = (raw, p, now) => {
  const out = [], on = p.alerts, add = (g, k, title, body) => out.push({ id: `${g.id}:${k}`, title, body: [!g.race && LG[g.lg].name, body, g.tv && 'On ' + g.tv].filter(Boolean).join('. ') });
  for (const r of raw) {
    const mine = p.teams.some(t => has(r, t)); if (r.off || (!mine && (p.hideLg.includes(r.lg) || (!r.race && !keep(r, p))))) continue;
    const soon = !r.tbd && r.t - now < 11 * 60e3 && now - r.t < 6 * 60e3;
    if (r.race) { if (on.race && soon) add(r, 's', r.name, 'Starting now'); continue; } // never a result
    if (mine && on.start && soon) add(r, 's', vs(r), 'Starting now');
    const g = veil(r, p); if (g.state === 'hid') continue;
    if (mine && on.final && g.done && now - g.t < 6 * 3600e3) add(g, 'f', 'Final: ' + sc(g), '');
    const u = on.upset && upset(g);
    if (u) add(g, 'u', `Upset watch: ${u.lead.name} leads No. ${u.trail.rank} ${u.trail.name}`, `${sc(g)}. ${g.det}`);
    else if (on.close && close(g) && (mine || g.lg === 'nfl' || g.h.rank || g.a.rank)) add(g, 'c', 'Close late: ' + sc(g), g.det);
  }
  return out;
};
