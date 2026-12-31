// node tools/scores_selftest.mjs
import assert from 'node:assert/strict';
import { norm, teamView, result, top, keep, loadPrefs, sportsDay, ymd, colors, contrast, DEFAULTS, parsePlayer, hot, close, scoreboardPath, schedulePath, playerPath, LEAGUES } from '../site/scores/core.js';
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
assert.deepEqual(loadPrefs('garbage{'), DEFAULTS); assert.equal(loadPrefs('{"order":["nba"]}').order.length, LEAGUES.length); assert.equal(loadPrefs('{"order":["nba"]}').order[0], 'nba');
assert.equal(ymd(sportsDay(new Date(2027, 0, 1, 1, 30))), '20261231'); assert.equal(ymd(sportsDay(new Date(2027, 0, 1, 9))), '20270101');
for (const x of [...DEFAULTS.teams, { color: 'ffcb05', alt: 'ffffff' }, { color: '', alt: '' }, { color: '888888' }]) { const k = colors(x); assert.ok(contrast(k.bg, k.ink) >= 4.5 && contrast(k.bg, k.hi) >= 4.5, x.color); }
assert.equal(parsePlayer({ statistics: { labels: ['YDS', 'TD', 'INT', 'YDS', 'TD'], splits: [{ displayName: 'Regular Season', stats: ['2,075', '9', '8', '100', '1'] }] }, news: [] }).line, '2,075 yds, 9 TD, 8 INT');
assert.deepEqual([parsePlayer({}).line, parsePlayer(null).head], ['', '']);
// backup route accepts every address the app asks for, and nothing else
for (const l of LEAGUES) for (const x of [0, 2, 3]) { assert.ok(target(scoreboardPath(l.id, '20261231'))); assert.ok(target(schedulePath({ lg: l.id, id: '130' }, x))); }
assert.ok(target(playerPath({ id: '4433970' })));
for (const x of ['', '//evil.com', '/apis/site/v2/sports/football/nfl/../../x', '/apis/site/v2/sports/football/nfl/scoreboard?dates=1&limit=300']) assert.equal(target(x), undefined);
console.log('scores ok');
