// node tools/scores_selftest.mjs
import assert from 'node:assert/strict';
import { norm, teamView, result, top, keep, loadPrefs, sportsDay, ymd, colors, contrast, DEFAULTS, parsePlayer, hot, close, scoreboardPath, schedulePath, playerPath, linesPath, parseLines, parseNews, changes, sift, ranked, LEAGUES , veil, idle, isHidden, playerText, parseLine, canWatch, watchOn, watchNow, roots, alertsFor, normRace, linePath, racePath, standPath, newsPath, LG, clockText, sameDriver, driverIn, nth, leadRace } from '../site/scores/core.js';
import { raceOn, regulars, entries } from '../functions/api/scores-entries.js';
import { okEndpoint, cleanPrefs, leaguesFor, nextLook, settle } from '../functions/api/scores-push.js';
import { face, pick } from '../functions/api/scores-widget.js';
import { target } from '../functions/api/scores.js';
const now = Date.parse('2026-12-31T18:00Z'), H = 3600e3;
const ev = (id, dt, state, h, a, x = {}) => ({ id, date: new Date(now + dt * H).toISOString(), competitions: [{ competitors: [['home', h], ['away', a]].map(([homeAway, [tid, score, rank = 99]]) => ({ homeAway, score, curatedRank: { current: rank }, winner: x.win === tid, team: { id: tid, shortDisplayName: 'T' + tid } })), status: { period: x.per || 0, displayClock: x.clock || '0:00', type: { state, completed: state === 'post' && !x.off, description: x.off, shortDetail: 'x' } }, notes: x.note ? [{ headline: x.note }] : [], broadcasts: x.tv ? [{ media: { shortName: x.tv } }] : [] }] });
const G = (...a) => norm(ev(...a), 'nfl'), t = { lg: 'nfl', id: '19' };
// both feeds: score as string or object
assert.equal(G('1', -50, 'post', ['19', { value: 10, displayValue: '10' }], ['8', '17'], { win: '8' }).h.score, '10');
assert.equal(norm({ id: 1, competitions: [{ competitors: [{ athlete: {} }] }] }, 'nfl'), null);
const old = G('1', -64, 'post', ['8', '17'], ['19', '10'], { win: '8' }), nxt = G('2', 70, 'pre', ['6', '0'], ['19', '0'], { tv: 'FOX' });
assert.equal(teamView([old, nxt], [], t, now).main.id, '2');
assert.deepEqual([result(old, t).wl, result(old, t).score, result(old, t).at], ['L', '10-17', 'at']);
assert.equal(result(G('5', -5, 'post', ['19', '77'], ['8', '52']), t).wl, 'W', 'no winner flag in feed');
const liveNow = G('2', -1, 'in', ['6', '3'], ['19', '7'], { per: 1 });
const v = teamView([old, nxt], [liveNow], t, now); assert.equal(v.main.state, 'in'); assert.equal(v.main.tv, 'FOX');
assert.equal(teamView([G('3', -5, 'post', ['19', '1'], ['8', '0'], { win: '19' }), nxt], [], t, now).main.id, '3', 'recent final stays up');
assert.equal(teamView([old], [], t, now).main.id, '1'); assert.equal(teamView([], [], t, now).main, null);
assert.equal(teamView([G('4', -3, 'post', ['19', '0'], ['8', '0'], { off: 'Canceled' }), nxt], [], t, now).main.id, '2', 'canceled game is skipped');
// betting lines: pregame, never the live one
assert.equal(parseLines({ items: [{ provider: { name: 'DraftKings - Live Odds' }, details: 'FLA -7.5', overUnder: 37.5 }, { provider: { name: 'DraftKings' }, details: 'FLA -1.5', overUnder: 48.5 }] }), 'FLA -1.5, O/U 48.5'); assert.equal(parseLines({ items: [{ provider: { name: 'DraftKings - Live Odds' }, details: 'X' }] }), ''); assert.equal(parseLines(null), '');
{ const o = ev('o', -1, 'in', ['1', '0'], ['2', '0']); o.competitions[0].odds = [{ details: 'LIVE -9' }]; assert.equal(norm(o, 'nfl').odds, ''); }
for (const l of LEAGUES) if (!l.race) assert.ok(target(linesPath({ lg: l.id, id: '401' })), l.id);
// updates: finals, lead changes, overtime; nothing from hidden games
{ const g = (st, h, a, x) => G('c', -3, st, ['1', h], ['2', a], x), k = (o, n) => changes(o, n).map(e => e.text);
  assert.deepEqual(k(g('in', '7', '3', { per: 2 }), g('in', '7', '10', { per: 2 })), ['T2 took the lead: T2 10, T1 7']);
  assert.deepEqual(k(g('in', '7', '3', { per: 2 }), g('in', '14', '3', { per: 2 })), []); assert.deepEqual(k(g('in', '7', '3', {}), g('post', '7', '3', { win: '1' })), ['Final: T2 3, T1 7']);
  assert.deepEqual(k(g('in', '7', '7', { per: 4 }), g('in', '7', '7', { per: 5 })), ['Overtime: T2 7, T1 7']); assert.deepEqual(k(undefined, g('post', '7', '3')), []);
  const hp2 = { ...loadPrefs(null), spoil: ['nfl:1'] }; assert.deepEqual(k(veil(g('in', '7', '3', {}), hp2), veil(g('post', '7', '13', {}), hp2)), []);
  assert.deepEqual(['all', 'live', 'pre', 'ranked', 'mine'].map(f => sift([liveNow, nxt, G('rk', 1, 'pre', ['1', '0', 1], ['2', '0'])], f, g => g === nxt).length), [3, 1, 2, 1, 1]); }
assert.equal(parseNews({ statistics: { names: ['rushingYards', 'rushingTouchdowns', 'receivingYards'], splits: [{ displayName: 'Last 5 Games', stats: ['589', '3', '56'] }] } }).trend, '589 yds, 3 TD'); assert.equal(parseNews({}).trend, '');
// list order
{ const R = (id, st, hr, ar, hrec = '5-5', arec = '5-5', lg = 'mbb', x = {}) => { const g = norm(ev(id, st === 'pre' ? 3 : -2, st, ['h' + id, '1', hr], ['a' + id, '0', ar], x), lg); g.h.rec = hrec; g.a.rec = arec; return g; };
  const gs = [R('fin1', 'post', 1, 2), R('preUn', 'pre', 99, 99), R('liveUn', 'in', 99, 99), R('pre9', 'pre', 9, 99), R('live20', 'in', 20, 99), R('preMine', 'pre', 99, 99), R('liveMine', 'in', 99, 99), R('pre5v6', 'pre', 5, 6)];
  assert.deepEqual(ranked(gs, g => /Mine/.test(g.id)).map(g => g.id), ['liveMine', 'live20', 'liveUn', 'preMine', 'pre5v6', 'pre9', 'preUn', 'fin1']);
  const at = (id, min, rank) => { const g = R(id, 'pre', rank, 99); g.t = Date.parse('2026-12-31T17:00Z') + min * 60e3; return g; };
  assert.deepEqual(ranked([at('late1', 240, 1), at('noonUn', 0, 99), at('1230r5', 30, 5), at('noon20', 0, 20)]).map(g => g.id), ['1230r5', 'noon20', 'noonUn', 'late1']);
  const nf = [R('bad', 'pre', 99, 99, '2-13', '3-12', 'nfl'), R('good', 'pre', 99, 99, '13-2', '12-3', 'nfl'), R('mid', 'pre', 99, 99, '13-2', '3-12', 'nfl'), R('tie', 'pre', 99, 99, '8-6-1', '9-6', 'nfl')];
  assert.deepEqual(ranked(nf).map(g => g.id), ['good', 'tie', 'mid', 'bad']);
  const small = Array.from({ length: 6 }, (_, i) => R('s' + i, 'in', 99, 99)), t5 = top([...small, R('pre9', 'pre', 9, 99), R('zMine', 'pre', 99, 99)], 5, g => g.id === 'zMine').map(g => g.id);
  assert.ok(t5.includes('pre9') && t5.includes('zMine')); assert.deepEqual(t5.slice(-2), ['zMine', 'pre9']); }
// out of season
const D1 = 24, idl = (...gs) => idle(teamView(gs, [], t, now), now), past = d => G('p' + d, -d * D1, 'post', ['19', '1'], ['8', '0'], { win: '19' }), soon = d => G('n' + d, d * D1, 'pre', ['19', '0'], ['8', '0']);
assert.ok(idl(past(33))); assert.ok(!idl(past(20))); assert.ok(idl(past(33), soon(200))); assert.ok(!idl(past(33), soon(20))); assert.ok(!idl()); assert.ok(!idle(teamView([past(33)], [liveNow], t, now), now));
// picks
const c = (id, r, note) => norm(ev(id, 1, 'pre', ['1' + id, '0', r], ['2' + id, '0'], { note }), 'cfb');
assert.deepEqual(top([c('a', 99), c('b', 1), c('d', 99, 'College Football Playoff Quarterfinal'), c('e', 20)], 2).map(g => g.id).sort(), ['b', 'd']);
const live0 = norm(ev('l', -1, 'in', ['7', '9'], ['8', '7'], { per: 1, clock: '15:00' }), 'mbb'), rankd = norm(ev('r', 5, 'pre', ['9', '0'], ['5', '0', 25]), 'mbb');
assert.equal(top([live0, rankd], 1)[0].id, 'r', 'ranked beats a random live game');
const p = loadPrefs(null); assert.ok(keep(c('a', 99), p)); p.rankedOnly = ['cfb']; assert.ok(!keep(c('a', 99), p)); assert.ok(keep(c('b', 1), p));
p.hideTeams = [{ lg: 'cfb', id: '1b' }]; assert.ok(!keep(c('b', 1), p));
assert.ok(close(G('9', -3, 'in', ['1', '20'], ['2', '24'], { per: 4 }))); assert.ok(!close(G('9', -3, 'in', ['1', '0'], ['2', '24'], { per: 4 })));
assert.ok(hot([liveNow], now)); assert.ok(!hot([nxt], now));
// prefs
assert.deepEqual(loadPrefs('garbage{'), DEFAULTS); assert.equal(loadPrefs('{"order":["nba"]}').order.length, LEAGUES.length); 
assert.equal(ymd(sportsDay(new Date(2027, 0, 1, 1, 30))), '20261231'); assert.equal(ymd(sportsDay(new Date(2027, 0, 1, 9))), '20270101');
for (const x of [...DEFAULTS.teams, { color: 'ffcb05', alt: 'ffffff' }, { color: '', alt: '' }, { color: '888888' }]) { const k = colors(x); assert.ok(contrast(k.bg, k.ink) >= 4.5 && contrast(k.bg, k.hi) >= 4.5, x.color); }
// players
const mc = parsePlayer({ athlete: { displayName: 'J.J. McCarthy', position: { abbreviation: 'QB' }, team: { id: '19' }, statsSummary: { statistics: [['YDS', '2,075'], ['TD', '9'], ['INT', '6']].map(([abbreviation, displayValue]) => ({ abbreviation, displayValue })) }, injuries: [{ status: 'Out', details: { type: 'Thumb' }, shortComment: '17-10 loss' }] } });
assert.equal(mc.line, '2,075 yds, 9 TD, 6 INT'); assert.equal(playerText(nxt, mc), 'out, thumb'); assert.equal(playerText(liveNow, { ...mc, out: '' }, '3/4, 20 yds'), '3/4, 20 yds'); assert.equal(parsePlayer({}), null);
const cat = (name, o) => ({ name, stats: Object.entries(o).map(([name, value]) => ({ name, value })) });
assert.equal(parseLine({ splits: { categories: [cat('passing', { completions: 16, passingAttempts: 29, passingYards: 182, passingTouchdowns: 1 }), cat('rushing', { rushingAttempts: 2, rushingYards: 5 })] } }), '16/29, 182 yds, 1 TD');
assert.equal(parseLine({ splits: { categories: [cat('rushing', { rushingAttempts: 19, rushingYards: 107 }), cat('receiving', { receptions: 2, receivingYards: 3 })] } }), '19 car, 107 yds; 2 rec, 3 yds'); assert.equal(parseLine(null), '');

// hidden scores: nothing about the result survives, live or final, and both look identical
const hp = loadPrefs(null); hp.spoil = ['nascar', 'nfl:19'];
const mk = (st, x) => { const e = ev('77', -2, st, ['19', '41'], ['8', '39'], x); Object.assign(e.competitions[0], { situation: { downDistanceText: '3rd & 1', lastPlay: { text: 'TD SECRET' } }, headlines: [{ shortLinkText: 'SECRET win' }] }); e.links = [{ href: 'https://www.espn.com/nfl/recap/SECRET' }]; e.competitions[0].competitors.forEach(c => { c.linescores = [{ value: 41 }]; c.records = [{ type: 'total', summary: '9-6-1' }]; }); return norm(e, 'nfl'); };
const A = JSON.stringify(veil(mk('in', { per: 4, clock: '1:00' }), hp)), B = JSON.stringify(veil(mk('post', { win: '19', per: 4 }), hp));
assert.equal(A, B, 'live and final look the same when hidden'); assert.ok(!/41|39|SECRET|9-6|"win":true/.test(A), A);
assert.equal(veil(nxt, hp).a.rec, ''); assert.equal(veil(nxt, hp).state, 'pre');
hp.seen = ['77']; assert.equal(veil(mk('post', { win: '19' }), hp).h.score, '41', 'reveal works');
hp.seen = []; assert.equal(playerText(veil(mk('in', {}), hp), mc, '20/20'), 'stats hidden');
assert.equal(teamView([veil(G('88', -60, 'post', ['19', '3'], ['8', '0']), hp), nxt], [], t, now).main.id, '88', 'hidden game waits for me');
assert.equal(isHidden(mk('in', {}), loadPrefs(null)), false); assert.ok(isHidden(mk('in', {}), { ...loadPrefs(null), veil: ['77'] }));
const race = (dt, state, lap) => normRace({ id: 'r1', name: 'Daytona 500', date: new Date(now + dt * H).toISOString(), status: { period: lap, type: { state, completed: state === 'post', shortDetail: state === 'post' ? 'Final' : 'x' } }, competitions: [{ competitors: [{ order: 2, athlete: { displayName: 'Bee' } }, { order: 1, winner: true, athlete: { displayName: 'Ay' } }], broadcasts: [{ names: ['FOX'] }] }] });
assert.deepEqual(race(-2, 'in', 90).order.map(x => x.name), ['Ay', 'Bee']);
assert.equal(JSON.stringify(veil(race(-3, 'in', 90), hp)), JSON.stringify(veil(race(-3, 'post', 200), hp))); assert.ok(!/Ay|Bee|90/.test(JSON.stringify(veil(race(-3, 'in', 90), hp)).replace(/"t":\d+/, '')));
assert.ok(loadPrefs('{"order":["mbb","cfb"]}').spoil.includes('nascar')); assert.equal(loadPrefs('{"order":["cfb","nfl","mbb","nba"]}').order[3], 'nascar', 'saved settings get NASCAR in the right spot');

// alerts
const ap = cleanPrefs(loadPrefs(null)), ids = (g, p = ap) => alertsFor([g], p, now).map(a => a.id);
const T = (st, x, h = ['19', '20'], a = ['8', '24'], dt = -3) => G('9', dt, st, h, a, x);
assert.deepEqual(ids(T('in', { per: 4, clock: '3:00' })), ['9:c']); assert.deepEqual(ids(T('post', { win: '8' })), ['9:f']); assert.deepEqual(ids(T('pre', {}, ['19', '0'], ['8', '0'], .1)), ['9:s']); assert.deepEqual(ids(T('pre', {}, ['19', '0'], ['8', '0'], 2)), []);
const sp = { ...ap, spoil: ['nfl:19', 'nascar'] }; assert.deepEqual(ids(T('in', { per: 4, clock: '3:00' }), sp), []); assert.deepEqual(ids(T('post', { win: '8' }), sp), []);
assert.deepEqual(ids(race(.1, 'pre', 0)), ['r1:s']); for (const st of ['in', 'post']) assert.ok(!/Ay|Bee/.test(JSON.stringify(alertsFor([race(-3, st, 9)], { ...ap, spoil: [] }, now))), 'races never alert a result');
assert.deepEqual(ids(norm(ev('u', -2, 'in', ['1', '60', 3], ['2', '70'], { per: 2, clock: '4:00' }), 'mbb')), ['u:u']);
assert.deepEqual(ids(norm(ev('u', -2, 'in', ['1', '60', 3], ['2', '70'], { per: 4, clock: '4:00' }), 'wbb')), [], 'hidden league stays quiet');
const su = { sent: [] }; assert.equal(settle(su, 'nfl', [{ id: 'old' }], now), 0); assert.equal(settle(su, 'nfl', [{ id: 'old' }, { id: 'new' }], now), 1); assert.equal(settle(su, 'nfl', [{ id: 'new' }], now), 0); assert.deepEqual(su.box.map(x => x.id), ['new']);
assert.equal(nextLook([liveNow], now), now + 120e3); assert.equal(nextLook([], now), now + 3600e3); assert.equal(nextLook([G('5', .5, 'pre', ['1', 0], ['2', 0])], now), now + 1200e3);
assert.ok(okEndpoint('https://fcm.googleapis.com/fcm/send/x')); for (const e of ['http://fcm.googleapis.com/x', 'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/', '', null]) assert.ok(!okEndpoint(e));
assert.deepEqual(cleanPrefs({ teams: [{ lg: 'cfb', id: '333', conf: '8' }, { lg: 'cfb', id: '1', conf: 'x&y' }] }).teams, [{ lg: 'cfb', id: '333', conf: '8' }, { lg: 'cfb', id: '1' }]);
{ const e = loadPrefs(JSON.stringify({ teams: [], players: [], spoil: [], svc: [], hideLg: [] })); assert.ok(!e.teams.length && !e.players.length && !e.spoil.length && e.order.length === LEAGUES.length, 'a fresh profile starts empty'); }
assert.deepEqual(leaguesFor([{ p: ap }]), ['cfb', 'nfl', 'mbb', 'nascar', 'oreilly', 'truck', 'wbb']); assert.doesNotThrow(() => cleanPrefs(null));

// watching, rooting, widget
const tv = (...tvs) => ({ tvs }); assert.ok(canWatch(tv('ESPN+'), [])); assert.ok(!canWatch(tv('ESPN+'), ['air'])); assert.ok(canWatch(tv('ABC', 'ESPN'), ['air'])); assert.ok(canWatch(tv('MysteryTV'), ['air'])); assert.ok(!canWatch(tv('Peacock'), ['cable']));
assert.equal(watchNow([T('in', { per: 4, clock: '2:00' }), T('in', { per: 1 }, ['1', '0'], ['2', '30'])], []).why, 'Close game, late'); assert.equal(watchNow([T('in', { per: 2 }, ['1', '0'], ['2', '30'])], []), null); assert.equal(watchNow([veil(T('in', { per: 4 }), sp)], []), null);
const wo = (x, svc = ['yttv', 'prime']) => watchOn({ state: 'in', t: now, ...x }, svc, now)?.name;
assert.equal(wo(tv('ESPN+')), 'YouTube TV'); assert.equal(wo(tv('Prime Video')), 'Prime Video'); assert.equal(wo(tv('Peacock')), undefined); assert.equal(wo(tv('Peacock'), ['peacock']), 'Peacock'); assert.equal(wo(tv('ESPN+'), ['espn']), 'ESPN app'); assert.equal(wo(tv('ESPN'), []), undefined); assert.equal(wo({ ...tv('FOX'), state: 'post' }), undefined);
assert.equal(wo({ ...tv('FOX'), state: 'pre', t: now + H }), undefined); assert.equal(wo({ ...tv('FOX'), state: 'pre', t: now + H / 10 }), 'YouTube TV'); assert.equal(wo({ ...tv('FOX'), state: 'hid' }), 'YouTube TV');
const S = (id, div, w, l, clinch = '') => ({ id, name: 'N' + id, div, w, l, clinch }), rows = [S('8', 'NFC North', 12, 3), S('3', 'NFC North', 12, 3), S('9', 'NFC North', 5, 10, 'e'), S('6', 'NFC East', 11, 4), S('2', 'AFC East', 12, 3)];
const rg = roots(rows, [G('a', 5, 'pre', ['3', 0], ['2', 0]), G('b', 6, 'pre', ['6', 0], ['9', 0]), G('c', 6, 'pre', ['2', 0], ['9', 0]), G('d', 6, 'pre', ['8', 0], ['9', 0])], { lg: 'nfl', id: '8' }, now);
assert.deepEqual(rg.map(x => [x.g.id, x.root.id]), [['a', '2'], ['b', '9']]);
assert.equal(face({ g: liveNow, t }, now).big, '7-3'); assert.equal(face({ g: veil(liveNow, hp), t }, now).big, 'Hidden'); assert.equal(pick([{ g: nxt }, { g: liveNow }]).g, liveNow);
// backup route accepts every address the app asks for, and nothing else
for (const l of LEAGUES) for (const x of [0, 2, 3]) { assert.ok(target(scoreboardPath(l.id, '20261231'))); assert.ok(target(schedulePath({ lg: l.id, id: '130' }, x))); }
assert.ok(target(playerPath({ id: '4433970' })));
for (const x of [newsPath({ id: '1' }), linePath('401873155', '19', '4433970'), racePath('nascar', '202702'), racePath('oreilly', '20270221'), racePath('truck', '202702'), standPath({ lg: 'nfl' }), standPath({ lg: 'mbb', conf: '7' })]) assert.ok(target(x), x);
for (const x of ['', '//evil.com', '/apis/site/v2/sports/football/nfl/../../x', '/apis/site/v2/sports/football/nfl/scoreboard?dates=1&limit=300']) assert.equal(target(x), undefined);
// NASCAR: three series, followed drivers, and Cup regulars in the lower series
{ const old = loadPrefs('{"order":["nascar","cfb"],"spoil":["nascar"]}'); assert.deepEqual(old.spoil, ['nascar', 'oreilly', 'truck']); assert.deepEqual(old.order.slice(old.order.indexOf('nascar'), old.order.indexOf('nascar') + 3), ['nascar', 'oreilly', 'truck']);
  old.spoil = ['nascar']; assert.deepEqual(loadPrefs(JSON.stringify(old)).spoil, ['nascar'], 'showing one series again sticks'); }
assert.equal(normRace({ id: '1', name: "NASCAR O'Reilly Auto Parts Series at Daytona", competitions: [{}] }, 'oreilly').name, "O'Reilly Series at Daytona");
for (const [a, b] of [['Nicholas Sanchez', 'Nick Sanchez'], ['John H. Nemechek', 'John Hunter Nemechek'], ['Daniel Suárez', 'Daniel Suarez'], ['Ricky Stenhouse Jr.', 'Ricky Stenhouse'], ['AJ Allmendinger', 'A.J. Allmendinger'], ['Shane Van Gisbergen', 'Shane van Gisbergen']]) assert.ok(sameDriver(a, b), a);
for (const [a, b] of [['Austin J Hill', 'Austin Hill'], ['Kyle Busch', 'Kurt Busch'], ['Ty Dillon', 'Austin Dillon'], ['Jeb Burton', 'Harrison Burton']]) assert.ok(!sameDriver(a, b), a);
{ const list = entries({ weekend_race: [{ results: [{ driver_fullname: 'Justin Allgaier', driver_id: 34, car_number: '7', finishing_position: 1, points_earned: 69 }, { driver_fullname: 'William Byron', driver_id: 4184, car_number: '88', finishing_position: 13 }, { driver_fullname: 'Austin Hill', driver_id: 4133, car_number: '21' }, { driver_fullname: '* Kyle Larson(i)', driver_id: 4030, car_number: '5' }] }] },
    regulars([{ driver_id: 4184, points: 900, starts: 36 }, { driver_id: 4030, points: 1000, starts: 36 }, { driver_id: 4133, points: 0, starts: 26 }, { driver_id: 454, points: 200, starts: 12 }]));
  assert.deepEqual(list, [{ n: 'Kyle Larson', c: '5', cup: true }, { n: 'Justin Allgaier', c: '7' }, { n: 'Austin Hill', c: '21' }, { n: 'William Byron', c: '88', cup: true }], 'car order, no results, part-time Cup drivers left out');
  const by = { id: 'd1', full: 'William Byron' }; assert.deepEqual(driverIn(race(5, 'pre', 0), by, list), { car: '88', pos: 0 }); assert.equal(driverIn(race(5, 'pre', 0), { id: 'd9', full: 'No One' }, list), undefined);
  const run = { ...race(-1, 'in', 9), order: [{ id: '7', name: 'X' }, { id: '1', name: 'William Byron' }] }; assert.equal(driverIn(run, by, list).pos, 2); assert.equal(driverIn(veil(run, hp), by, list).pos, 0, 'hidden race gives no position'); }
assert.equal(regulars([]).size, 0); assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 30].map(nth), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '30th']);
assert.equal(raceOn([{ race_id: 1, race_date: '2027-02-19T00:00:00' }, { race_id: 2, race_date: '2027-02-20T17:00:00' }], '20270220').race_id, 2); assert.equal(raceOn([{ race_id: 2, race_date: '2027-02-20T17:00:00' }], '20270301'), undefined);
{ const r = (id, h, state) => ({ id, t: now + h * H, state }); assert.equal(leadRace([r('a', -30, 'hid'), r('b', 20, 'pre'), r('c', 5, 'pre')], now).id, 'c'); assert.equal(leadRace([r('a', -2, 'hid'), r('c', 5, 'pre')], now).id, 'a'); assert.equal(leadRace([r('a', -30, 'post')], now).id, 'a'); }
// "2nd" alone could be a quarter, half or period
for (const [d, lg, per, out] of [['3:45 - 2nd', 'mbb', 2, '3:45 · 2nd half'], ['3:45 - 2nd', 'nba', 2, '3:45 · 2nd quarter'], ['3:45 - 4th', 'cfb', 4, '3:45 · 4th quarter'], ['3:45 - 2nd', 'nhl', 2, '3:45 · 2nd period'], ['End of 1st', 'nhl', 1, 'End of 1st period'], ["65'", 'epl', 2, "65' · 2nd half"], ["45'+2'", 'mls', 1, "45'+2' · 1st half"], ['HT', 'epl', 1, 'Halftime'], ['Halftime', 'cfb', 2, 'Halftime'], ['1:10 - OT', 'nfl', 5, '1:10 · OT'], ['Top 5th', 'mlb', 5, 'Top 5th']]) assert.equal(clockText(d, lg, per), out);
assert.ok(alertsFor([T('post', { win: '8' })], ap, now)[0].body.startsWith('NFL'), 'alerts name the sport');
console.log('scores ok');
