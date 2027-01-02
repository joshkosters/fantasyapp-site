// node tools/lean_selftest.mjs : checks Lean's data and logic (site/lean/core.js)
import fs from 'node:fs'; import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../site/lean/core.js', import.meta.url), 'utf8');
const L = new Function(src + ';return {FOODS,RECIPES,AISLES,EX,TYPES,PLAN,CARDIO,EFF,recipeMacros,fmtQty,amounts,addToList,lastSets,readyToProgress,calorieTarget,weightAvg,mergeState,hasNewer,healthWorkout,applyHealth,removeHealth,TIPS,tipFor,planMonday,planEaten,planRows,planned,shopped,isBeer,beerStatus,periodKeys,progress,STAGES,LADDER,session,freezePast,applyStage,stageStatus,stageSets,trainedInRow,hoursBefore,heartOk}')();
for (const [k, f] of Object.entries(L.FOODS)) {
  assert(!f[1] || L.AISLES.includes(f[1]), k + ' aisle');
  const est = 4 * f[3] + 4 * f[4] + 9 * f[5];
  if (Math.abs(est - f[2]) > Math.max(25, f[2] * .2)) console.log('check macros:', k, f[2], 'vs', Math.round(est));
}
for (const r of L.RECIPES) {
  for (const [k, , u] of r.ing) assert(L.FOODS[k]?.[6][u] && L.FOODS[k][1], r.id + ': ' + k + ' ' + u);
  const m = L.recipeMacros(r); if (process.argv[2]) console.log(r.n.padEnd(36), m.join(' / '));
  assert(r.t === 's' ? m[0] <= 350 && m[1] >= 20 : m[0] <= 560 && m[1] >= 30, r.n + ' ' + m);
}
for (const t of Object.values(L.TYPES)) for (const [e, , lo, hi] of t.ex || []) assert(L.EX[e].v[L.EX[e].s] && lo < hi, e);
const OLD = ['push', 'legs', 'pull', 'cardio', 'lift', 'full', 'rest'];
for (const g of L.STAGES) { // every stage: 7 real types, never more than 3 training days in a row, even across weeks
  assert(g.plan.length === 7 && g.plan.every(t => L.TYPES[t])); let run = 0; for (const t of [...g.plan, ...g.plan]) { run = ['rest', 'stretch'].includes(t) ? 0 : run + 1; assert(run <= 3, g.n); } }
for (const [ty, l] of Object.entries(L.LADDER)) { let p = 0; for (const c of l) { const hard = c.s.reduce((a, [e, m]) => a + (e === 'w' || e === 'r' ? 0 : m), 0); assert(c.s.every(([e, m]) => L.EFF[e] && m > 0) && hard >= p && (!p || ty === 'stretch' || hard <= p * 1.35), c.n + ' ' + hard + ' after ' + p); p = hard; } }
assert(L.session('cardio:0').ty === 'cardio' && L.session('box:2').i === 2 && L.session('incline').n);
for (const c of L.CARDIO) assert(c.s.every(([e, m]) => L.EFF[e] && m > 0));
assert.equal(L.fmtQty(1.5), '1½'); assert.equal(L.fmtQty(.25), '¼'); assert.equal(L.fmtQty(2), '2'); assert.equal(L.fmtQty(2.97), '3'); assert.equal(L.fmtQty(.05), '0.05');
const li = L.addToList({}, [['turkey', 8, 'oz'], ['garlic', 2, 'clove']]); L.addToList(li, [['turkey', 1, 'lb'], ['garlic', 2, 'clove']], 2);
assert.equal(L.amounts(li.turkey.q), '2½ lb'); assert.equal(li.garlic.q.clove, 6);
assert.equal(L.amounts({ can: 1.25 }, 1), '2 cans'); assert.equal(L.amounts({ each: 2 }, 1), '2'); li.garlic.got = 1; assert.equal(L.addToList(li, [['garlic', 1, 'clove']]).garlic.q.clove, 1);
const days = { '2026-12-01': { sets: { push: { v: 1, r: [12, 12, 12, 12] } } }, '2026-12-08': { sets: { push: { v: 2, r: [8] } } } };
const last = L.lastSets(days, 'push', 1, '2026-12-15'); assert(L.readyToProgress(last, 4, 12)); assert(!L.readyToProgress(L.lastSets(days, 'push', 2, '2026-12-15'), 4, 12)); assert.equal(L.lastSets(days, 'push', 1, '2026-12-01'), null);
assert.equal(L.calorieTarget(185, 70, 32), 2100); assert.equal(L.calorieTarget(120, 60, 80), 1800);
assert.equal(L.weightAvg({ '2026-12-20': { wt: 190 }, '2026-12-21': { wt: 186 }, '2026-12-27': { wt: '184' } }, '2026-12-27'), 185);
const a = { t: 5, x: 'a', d: { p: { t: 5, w: 1 }, q: { t: 1 } } }, b = { t: 4, x: 'b', d: { p: { t: 2 }, q: { t: 4, w: 2 }, r: { t: 3 } } }, m = L.mergeState(a, b);
assert(m.x === 'a' && m.d.p.w === 1 && m.d.q.w === 2 && m.d.r && L.hasNewer(m, b) && !L.hasNewer(b, m));
const pt = (id, t, date, sec, mm) => ({ name: 'users/me/dataTypes/exercise/dataPoints/' + id, exercise: { exerciseType: t, displayName: t, activeDuration: sec + 's', interval: { startTime: '2026-12-31T12:00:00Z', endTime: '2026-12-31T13:00:00Z', civilStartTime: { date } }, metricsSummary: { distanceMillimeters: mm } } });
const thu = { year: 2026, month: 12, day: 31 }, run = L.healthWorkout(pt('r', 'RUNNING', thu, 1800, 4828032));
assert.deepEqual(run, { id: 'r', date: '2026-12-31', n: 'RUNNING', min: 30, miles: 3, cardio: true }); assert.equal(L.healthWorkout({}), null);
const H = { plan: OLD, d: { '2026-12-30': { wt: 184 } } }, data = { workouts: [run, { ...run, id: 'w', date: '2026-12-28', n: 'Walk' }, { id: 's', date: '2027-01-01', n: 'Weights', min: 40, miles: 0, cardio: false }], steps: { '2026-12-30': 9000 }, weights: { '2026-12-30': 183, '2026-12-31': 182.6 } };
assert.equal(L.applyHealth(H, data, 9), 4); assert.equal(L.applyHealth(H, data, 10), 0);
assert(H.d['2026-12-31'].done && H.d['2026-12-31'].miles === 3 && H.d['2026-12-31'].wt === 182.6 && H.d['2026-12-30'].wt === 184 && H.d['2026-12-30'].steps === 9000);
assert(!H.d['2026-12-28'].done && H.d['2027-01-01'].done); H.d['2026-12-31'].done = false; H.d['2026-12-31'].min = 25; delete H.d['2026-12-31'].minH; L.applyHealth(H, data, 11); assert(!H.d['2026-12-31'].done && H.d['2026-12-31'].min === 25);
L.applyHealth(H, { workouts: [{ ...run, date: '2027-01-01', id: 'x', cardio: false }] }, 12); H.d['2027-01-01'].done = false; L.applyHealth(H, { workouts: [{ ...run, date: '2027-01-01', id: 'x', cardio: false }, { ...run, date: '2027-01-01', id: 'y', cardio: false }] }, 13); assert(H.d['2027-01-01'].done);
L.removeHealth(H, 14); assert(H.d['2026-12-30'].wt === 184 && !H.d['2026-12-30'].steps && !H.d['2026-12-31'].wt && !H.d['2026-12-31'].miles && H.d['2026-12-31'].min === 25);
const at = h => new Date(2026, 11, 28, h); assert(L.TIPS.meal.includes(L.tipFor(at(12), 'cal')) && L.TIPS.am.includes(L.tipFor(at(7), 'cal')) && L.TIPS.pm.includes(L.tipFor(at(22), 'cal')));
for (const k of ['cal', 'lif', 'car', 'res']) assert.equal(new Set(L.TIPS[k].map((_, i) => L.tipFor(at(15), k, i))).size, L.TIPS[k].length);
assert.notEqual(L.tipFor(at(12), 'cal'), L.tipFor(new Date(2026, 11, 29, 12), 'cal'));
assert.equal(L.planMonday(new Date(2026, 11, 27)), '2026-12-28'); assert.equal(L.planMonday(new Date(2026, 11, 26)), '2026-12-28'); assert.equal(L.planMonday(new Date(2026, 11, 25)), '2026-12-21');
const W = { list: {}, wk: { '2026-12-28': { fajitas: { sv: 4 }, shake: { sv: 2 } } }, d: { '2026-12-27': { food: [{ r: 'fajitas', q: 1 }] }, '2026-12-29': { food: [{ r: 'fajitas', q: 1.5 }, { n: 'x' }] }, '2027-01-04': { food: [{ r: 'fajitas', q: 1 }] } } };
assert.equal(L.planRows(W, '2026-12-28')[0].left, 1.5); assert.equal(L.planned(L.planRows(W, '2026-12-28'), 'm'), 4);
W.wk['2026-12-21'] = { fajitas: { sv: 4 } }; assert.equal(L.planRows(W, '2026-12-28')[0].left, 2.5); assert.equal(L.planRows(W, '2026-12-21')[0].left, 3);
const faj = L.RECIPES.find(r => r.id === 'fajitas'); assert(!L.shopped(W, faj)); L.addToList(W.list, faj.ing.filter(i => L.FOODS[i[0]][1] !== 'Spices & oils')); assert(L.shopped(W, faj));
const B = { beer: { from: '2026-12-28', to: '2027-06-28' }, d: { '2026-12-27': { beer: 1 }, '2026-12-30': { beer: 1 }, '2027-01-02': { food: [{ n: 'Light beer' }] }, '2027-01-03': { food: [{ n: 'Root beer' }] } } };
let bs = L.beerStatus(B, '2026-12-28'); assert(bs.day === 1 && bs.total === 182 && bs.past === 0 && !bs.slips && bs.next.in === 7);
bs = L.beerStatus(B, '2027-03-29'); assert(bs.past === 91 && bs.slips === 2 && bs.next.n === '120 days' && !bs.over); // across the clock change
bs = L.beerStatus(B, '2027-06-27'); assert(bs.day === 182 && !bs.over); assert(L.beerStatus(B, '2027-06-28').over); assert.equal(L.beerStatus(B, '2026-12-27'), null);
assert(!L.isBeer('Non-alcoholic beer') && L.isBeer('Beer'));
assert.equal(L.periodKeys('month', '2027-02-10').length, 28); assert.deepEqual(L.periodKeys('week', '2027-01-03').filter((_, i) => i % 6 === 0), ['2026-12-28', '2027-01-03']);
const f = c => [{ c, p: 1, b: 1, f: 1 }], PS = { plan: OLD, goal: { cal: 2000, water: 75, steps: 8000 }, d: { '2026-12-26': { steps: 9000 }, '2026-12-28': { food: f(2000), water: 80, steps: 9000, done: true }, '2026-12-29': { food: f(900), water: 40, steps: 3000 }, '2026-12-31': { food: f(400), water: 75 } } };
const pr = L.progress(PS, L.periodKeys('week', '2026-12-31'), '2026-12-31');
assert.deepEqual(pr.cal, { soFar: false, avg: 1450, hits: 1, of: 2 }); assert.deepEqual(pr.water, { soFar: false, avg: 60, hits: 2, of: 4 }); assert.deepEqual(pr.steps, { soFar: false, avg: 6000, hits: 1, of: 2 }); assert.deepEqual(pr.work, { hits: 1, of: 3 });
assert.equal(L.progress(PS, ['2026-12-31'], '2026-12-31').cal.avg, 400); assert.equal(L.progress({ ...PS, d: {} }, L.periodKeys('week', '2026-12-31'), '2026-12-31').work.of, 0);
const RS = { plan: [...OLD], d: { '2026-12-28': { food: f(1), done: true }, '2026-12-31': { done: true }, '2027-01-01': { done: true } } };
L.applyStage(RS, 0, '2027-01-02', 9); assert(RS.d['2026-12-28'].type === 'push' && RS.d['2026-12-29'].type === 'legs' && RS.d['2026-12-31'].type === 'cardio' && !RS.d['2027-01-02'] && RS.ramp.from === '2027-01-04');
assert(!L.stageStatus(RS, '2027-01-02').started && L.stageStatus(RS, '2027-01-04').week === 1); assert.equal(L.trainedInRow(RS, '2027-01-02'), 2);
for (let i = 0; i < 28; i++) { const k = new Date(2027, 0, 4 + i), key = '2027-' + String(k.getMonth() + 1).padStart(2, '0') + '-' + String(k.getDate()).padStart(2, '0'); if (i % 7 < 5) RS.d[key] = { done: true }; }
assert(!L.stageStatus(RS, '2027-01-31').ready && L.stageStatus(RS, '2027-02-01').ready && L.stageStatus(RS, '2027-02-01').done === 16); assert(!L.stageStatus({ ...RS, d: {} }, '2027-02-01').ready);
assert.equal(L.stageSets(RS, 4), 3); assert.equal(L.stageSets(RS, 2), 2); assert.equal(L.stageSets({}, 4), 4);
assert.equal(L.hoursBefore('22:30', 3), '7:30 pm'); assert.equal(L.hoursBefore('00:00', 1), '11 pm'); assert.equal(L.hoursBefore('13:00', 1), '12 pm');
const hh = L.RECIPES.filter(L.heartOk).map(r => r.id); assert(hh.includes('salmon') && hh.includes('oats') && !hh.includes('burgerbowl') && !hh.includes('rollups')); if (process.argv[2]) console.log(hh.length, 'heart-healthy:', hh.join(' '));
console.log('lean self-test ok:', L.RECIPES.length, 'recipes,', Object.keys(L.FOODS).length, 'foods');
