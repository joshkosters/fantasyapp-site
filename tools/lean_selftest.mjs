// node tools/lean_selftest.mjs : checks Lean's data and logic (site/lean/core.js)
import fs from 'node:fs'; import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../site/lean/core.js', import.meta.url), 'utf8');
const L = new Function(src + ';return {FOODS,RECIPES,AISLES,EX,TYPES,PLAN,CARDIO,EFF,recipeMacros,fmtQty,amounts,addToList,lastSets,readyToProgress,calorieTarget,weightAvg,mergeState,hasNewer}')();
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
const kinds = L.PLAN.map(p => L.TYPES[p].k); assert.deepEqual([4, 1, 1, 1], ['cal', 'car', 'lif', 'res'].map(x => kinds.filter(y => y === x).length));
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
console.log('lean self-test ok:', L.RECIPES.length, 'recipes,', Object.keys(L.FOODS).length, 'foods');
