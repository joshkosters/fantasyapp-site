/* ---------- Money (solo app): savings goals, subscriptions, net worth + runway, year in review ---------- */
ICONS.coin = '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1.1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5v11"/>';
Object.assign(S, { goals: [], accounts: [], subsIgnore: [], moneyView: 'goals', yrSel: null });

function moneyListen(db, fail) {
  db.collection('goals').onSnapshot(s => { S.goals = s.docs.map(d => ({ id: d.id, ...d.data() })); renderSoft(); }, fail);
  db.collection('accounts').onSnapshot(s => { S.accounts = s.docs.map(d => ({ id: d.id, ...d.data() })); renderSoft(); }, fail);
  db.doc('meta/subs').onSnapshot(s => { S.subsIgnore = (s.exists && s.data().ignore) || []; renderSoft(); }, fail);
}
const isMoveExp = e => /^mov/i.test(((lineMap(S.months[e.month])[e.lineId] || {}).group || '').trim());
function allLineNames() { const m = {}; for (const md of Object.values(S.months)) for (const l of md.lines || []) m[l.id] = l.name; return m; }

/* Goals: saved = starting amount + everything filed to the linked budget line, in any month. */
function goalSaved(g) {
  const linked = g.lineId ? S.allExp.filter(e => e.lineId === g.lineId).reduce((a, e) => a + cents(e.amount), 0) : 0;
  return cents(g.base || 0) + linked;
}
function goalsHTML() {
  let h = '';
  if (!S.goals.length) h += `<div class="card empty"><h3>No savings goals yet</h3>Set a target, like an emergency fund or a furniture fund. Link it to a budget line and every amount you file there counts toward it.</div>`;
  h += S.goals.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)).map(g => {
    const sv = goalSaved(g), tg = cents(g.target), pct = tg ? Math.min(100, Math.round(sv / tg * 100)) : 0;
    return `<button class="card goal" data-action="goal" data-id="${esc(g.id)}"><div class="line-top"><b>${esc(g.name)}</b><span class="num">${pct}%</span></div>
      <div class="lbar"><i style="width:${pct}%"></i></div><div class="line-sub num">${fmt(sv)} of ${fmt(tg)}${g.by ? ' · by ' + esc(new Date(g.by + 'T12:00').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })) : ''}${g.by && sv < tg ? goalPace(g, sv, tg) : ''}</div></button>`;
  }).join('');
  return h + `<button class="btn sec block" data-action="goal-new" style="margin-bottom:20px">+ New goal</button>`;
}
function goalPace(g, sv, tg) {
  const months = Math.max(1, (new Date(g.by + 'T12:00') - new Date()) / (30.44 * 864e5));
  return ` · ${fmt0((tg - sv) / months)}/mo to make it`;
}
function openGoal(g) {
  const names = allLineNames();
  openSheet(`<h2>${g ? 'Edit goal' : 'New goal'}</h2>
    <label class="field"><span>Name</span><input id="gName" value="${esc(g?.name || '')}" placeholder="Moving fund"></label>
    <label class="field"><span>Target</span><input id="gTarget" class="num" inputmode="decimal" value="${g ? esc(g.target) : ''}" placeholder="3000"></label>
    <label class="field"><span>Already saved</span><input id="gBase" class="num" inputmode="decimal" value="${g ? esc(g.base || 0) : ''}" placeholder="0"></label>
    <label class="field"><span>Target date (optional)</span><input id="gBy" type="date" value="${esc(g?.by || '')}"></label>
    <label class="field"><span>Count money filed to this budget line</span><select id="gLine"><option value="">None</option>${Object.entries(names).map(([id, n]) => `<option value="${esc(id)}" ${g?.lineId === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <div class="stack"><button class="btn block" data-action="goal-save" data-id="${esc(g?.id || '')}">Save goal</button>${g ? `<button class="btn sec block" data-action="goal-del" data-id="${esc(g.id)}">Delete goal</button>` : ''}</div>`);
}
async function saveGoal(id) {
  const num = s => Math.round((Number(String(s).replace(/[$,]/g, '')) || 0) * 100) / 100;
  const d = { name: $('#gName').value.trim() || 'Goal', target: num($('#gTarget').value), base: num($('#gBase').value), by: $('#gBy').value || null, lineId: $('#gLine').value || null };
  if (!(d.target > 0)) { toast('Enter a target amount'); return; }
  if (id) await S.db.doc('goals/' + id).set(d, { merge: true }); else await S.db.collection('goals').add({ ...d, createdAt: Date.now() });
  closeSheet(); toast('Goal saved');
}

/* Subscriptions: same merchant charged in 2+ different months at a similar amount. */
const subKey = e => (e.merchant || e.note || '').toLowerCase().replace(/\d+/g, '').replace(/[^a-z]+/g, ' ').trim();
function findSubs(exps = S.allExp) {
  const by = {};
  for (const e of exps) { const k = subKey(e), c = cents(e.amount); if (k.length < 3 || c <= 0) continue; (by[k] ||= []).push({ m: e.month, c, d: e.date || e.month, name: e.merchant || e.note }); }
  const out = [];
  for (const [k, list] of Object.entries(by)) {
    list.sort((a, b) => a.d < b.d ? -1 : 1);
    const months = [...new Set(list.map(x => x.m))]; if (months.length < 2) continue;
    if (list.length > months.length + 1) continue; // several charges a month = regular shopping, not a subscription
    const last = list[list.length - 1], prev = list[list.length - 2];
    const steady = list.slice(-3).every(x => Math.abs(x.c - last.c) <= Math.max(150, last.c * .15) || x === prev);
    if (!steady) continue;
    const first = months[0], recent = months.slice(-1)[0];
    out.push({ key: k, name: last.name, monthly: last.c, months: months.length, firstSeen: first, lastSeen: recent,
      up: prev && last.c > prev.c * 1.02 ? last.c - prev.c : 0, isNew: months.length === 2 && first >= prevMonth(prevMonth(monthOf(todayISO()))) });
  }
  return out.sort((a, b) => b.monthly - a.monthly);
}
function prevMonth(m) { const d = new Date(+m.slice(0, 4), +m.slice(5) - 2, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
function subsHTML() {
  const cur = monthOf(todayISO()), stale = prevMonth(prevMonth(cur));
  const subs = findSubs().filter(s => !S.subsIgnore.includes(s.key));
  const active = subs.filter(s => s.lastSeen >= stale), gone = subs.filter(s => s.lastSeen < stale);
  const total = active.reduce((a, s) => a + s.monthly, 0);
  let h = `<div class="stats"><div class="stat"><div class="k">Per month</div><div class="v num">${fmt0(total)}</div></div><div class="stat"><div class="k">Per year</div><div class="v num">${fmt0(total * 12)}</div></div></div>`;
  if (!subs.length) return h + `<div class="card empty"><h3>Nothing found yet</h3>Repeat charges show up here once the same merchant shows up in two different months.</div>`;
  const row = s => `<div class="trow"><span class="bname"><b>${esc(s.name)}</b><small>${s.months} months${s.lastSeen < stale ? ' · last ' + esc(monthLabel(s.lastSeen)) : ''}</small></span>
    ${s.isNew ? '<i class="tag" style="background:var(--green);color:#fff">NEW</i>' : ''}${s.up ? `<i class="tag" style="background:var(--red);color:#fff">+${fmt(s.up)}</i>` : ''}
    <b class="num">${fmt(s.monthly)}</b><button class="tx" data-action="sub-hide" data-key="${esc(s.key)}" aria-label="Not a subscription">${ic('x')}</button></div>`;
  h += `<div class="ghead">Active</div><div class="card">${active.map(row).join('') || '<div class="tempty">None in the last 2 months.</div>'}</div>`;
  if (gone.length) h += `<div class="ghead">Stopped</div><div class="card">${gone.map(row).join('')}</div>`;
  return h + `<p class="hint">Tap × on anything that isn’t really a subscription.</p>`;
}

/* Net worth + runway */
function avgMonthlySpend() {
  const cur = monthOf(todayISO()), ms = [prevMonth(cur), prevMonth(prevMonth(cur)), prevMonth(prevMonth(prevMonth(cur)))];
  const tot = ms.map(m => S.allExp.filter(e => e.month === m && !isMoveExp(e)).reduce((a, e) => a + cents(e.amount), 0)).filter(x => x > 0);
  if (tot.length) return tot.reduce((a, b) => a + b, 0) / tot.length;
  const md = S.months[cur]; return md ? sumC(md.lines || [], l => l.planned) : 0;
}
function worthHTML() {
  const assets = S.accounts.filter(a => a.kind !== 'debt'), debts = S.accounts.filter(a => a.kind === 'debt');
  const A = assets.reduce((s, a) => s + cents(a.balance), 0), D = debts.reduce((s, a) => s + cents(a.balance), 0);
  const cash = assets.filter(a => a.liquid).reduce((s, a) => s + cents(a.balance), 0), burn = avgMonthlySpend();
  const runway = burn > 0 ? cash / burn : 0;
  let h = `<div class="stats"><div class="stat"><div class="k">Net worth</div><div class="v num ${A - D < 0 ? 'neg' : ''}">${fmt0(A - D)}</div></div>
    <div class="stat"><div class="k">Runway</div><div class="v num">${burn > 0 && cash ? runway.toFixed(1) + ' mo' : '--'}</div></div></div>`;
  h += `<p class="hint">Runway is your cash accounts divided by your average monthly spending (${fmt0(burn)}, last 3 months, moving costs left out).</p>`;
  const sec = (title, list) => list.length ? `<div class="ghead">${title}</div><div class="card">${list.map(a => `<button class="brow" data-action="acct" data-id="${esc(a.id)}"><span class="bname"><b>${esc(a.name)}</b><small>${a.liquid ? 'Cash · ' : ''}Updated ${esc(new Date(a.updatedAt || 0).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))}</small></span><span class="bamt num">${fmt(cents(a.balance))}</span></button>`).join('')}</div>` : '';
  h += sec('Assets', assets) + sec('Debts', debts);
  if (!S.accounts.length) h += `<div class="card empty"><h3>No accounts yet</h3>Add checking, savings, retirement, your car's value, and any loans or cards. You update the balances yourself whenever you like.</div>`;
  return h + `<button class="btn sec block" data-action="acct-new" style="margin-bottom:20px">+ Add account</button>`;
}
function openAcct(a) {
  openSheet(`<h2>${a ? esc(a.name) : 'New account'}</h2>
    <label class="field"><span>Name</span><input id="aName" value="${esc(a?.name || '')}" placeholder="LMCU checking"></label>
    <label class="field"><span>Balance</span><input id="aBal" class="num" inputmode="decimal" value="${a ? esc(a.balance) : ''}" placeholder="0.00"></label>
    <div class="toggle"><button type="button" data-akind="asset" class="${a?.kind !== 'debt' ? 'on' : ''}">Asset</button><button type="button" data-akind="debt" class="${a?.kind === 'debt' ? 'on' : ''}">Debt</button></div>
    <label class="field" style="display:flex;align-items:center;gap:10px"><input id="aLiq" type="checkbox" ${a?.liquid ? 'checked' : ''} style="width:20px;height:20px"><span style="margin:0">Cash I could spend (counts toward runway)</span></label>
    <div class="stack"><button class="btn block" data-action="acct-save" data-id="${esc(a?.id || '')}">Save</button>${a ? `<button class="btn sec block" data-action="acct-del" data-id="${esc(a.id)}">Delete account</button>` : ''}</div>`);
}
async function saveAcct(id) {
  const bal = Math.round((Number($('#aBal').value.replace(/[$,]/g, '')) || 0) * 100) / 100;
  const kind = document.querySelector('[data-akind].on')?.dataset.akind || 'asset';
  const d = { name: $('#aName').value.trim() || 'Account', balance: bal, kind, liquid: kind === 'asset' && $('#aLiq').checked, updatedAt: Date.now() };
  if (id) await S.db.doc('accounts/' + id).set(d, { merge: true }); else await S.db.collection('accounts').add(d);
  closeSheet(); toast('Saved');
}

/* Year in review */
function yearHTML() {
  const years = [...new Set(S.allExp.map(e => e.month.slice(0, 4)))].sort();
  const y = S.yrSel || years[years.length - 1] || String(new Date().getFullYear());
  const ex = S.allExp.filter(e => e.month.startsWith(y));
  const total = ex.reduce((a, e) => a + cents(e.amount), 0);
  const byMonth = Array.from({ length: 12 }, (_, i) => ex.filter(e => +e.month.slice(5) === i + 1).reduce((a, e) => a + cents(e.amount), 0));
  const mx = Math.max(1, ...byMonth), active = byMonth.filter(x => x > 0).length;
  const byGroup = {}; ex.forEach(e => { const g = (lineMap(S.months[e.month])[e.lineId] || {}).group || 'Other'; byGroup[g] = (byGroup[g] || 0) + cents(e.amount); });
  const byM = {}; ex.forEach(e => { const k = subKey(e); if (k) { (byM[k] ||= { n: e.merchant || e.note, c: 0, x: 0 }); byM[k].c += cents(e.amount); byM[k].x++; } });
  const top = Object.values(byM).sort((a, b) => b.c - a.c).slice(0, 5);
  const inc = S.receipts.filter(r => (r.month || '').startsWith(y)).reduce((a, r) => a + cents(r.amount), 0);
  let h = years.length > 1 ? `<div class="seg" style="margin-bottom:12px">${years.map(v => `<button data-action="yr" data-v="${v}" class="${v === y ? 'on' : ''}">${v}</button>`).join('')}</div>` : '';
  h += `<div class="stats"><div class="stat"><div class="k">Spent in ${y}</div><div class="v num">${fmt0(total)}</div></div><div class="stat"><div class="k">${inc ? 'Kept' : 'Avg month'}</div><div class="v num">${inc ? fmt0(inc - total) : fmt0(active ? total / active : 0)}</div></div></div>`;
  h += `<div class="card"><div class="ybars">${byMonth.map((c, i) => `<div class="yb"><i style="height:${Math.round(c / mx * 100)}%" title="${fmt(c)}"></i><span>${'JFMAMJJASOND'[i]}</span></div>`).join('')}</div></div>`;
  h += `<div class="ghead">By group</div><div class="card">${Object.entries(byGroup).sort((a, b) => b[1] - a[1]).map(([g, c]) => `<div class="trow"><span>${esc(g)}</span><span class="num muted">${total ? Math.round(c / total * 100) : 0}%</span><b class="num">${fmt0(c)}</b></div>`).join('') || '<div class="tempty">No spending yet.</div>'}</div>`;
  if (top.length) h += `<div class="ghead">Top merchants</div><div class="card">${top.map((t, i) => `<div class="trow"><span class="bday num" style="width:30px;height:30px;font-size:12px">${i + 1}</span><span class="bname"><b>${esc(t.n)}</b><small>${t.x} time${t.x > 1 ? 's' : ''}</small></span><b class="num">${fmt0(t.c)}</b></div>`).join('')}</div>`;
  return h;
}

function moneyHTML() {
  const v = S.moneyView;
  const tabs = [['goals', 'Goals'], ['subs', 'Subscriptions'], ['worth', 'Net worth'], ['year', 'Year']];
  return `<div class="seg" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button data-action="money-view" data-v="${k}" class="${v === k ? 'on' : ''}">${l}</button>`).join('')}</div>`
    + (v === 'goals' ? goalsHTML() : v === 'subs' ? subsHTML() : v === 'worth' ? worthHTML() : yearHTML());
}

document.addEventListener('click', ev => {
  const k = ev.target.closest('[data-akind]'); if (k) { document.querySelectorAll('[data-akind]').forEach(b => b.classList.toggle('on', b === k)); return; }
  const t = ev.target.closest('[data-action]'); if (!t) return;
  const a = t.dataset.action, id = t.dataset.id, err = e => handleWriteError(e);
  const armed = () => { if (t.dataset.armed) return true; t.dataset.armed = '1'; t.textContent = 'Tap again to delete'; return false; };
  if (a === 'money-view') { S.moneyView = t.dataset.v; render(); }
  else if (a === 'yr') { S.yrSel = t.dataset.v; render(); }
  else if (a === 'goal') openGoal(S.goals.find(g => g.id === id));
  else if (a === 'goal-new') openGoal(null);
  else if (a === 'goal-save') saveGoal(id).catch(err);
  else if (a === 'goal-del') { if (armed()) S.db.doc('goals/' + id).delete().then(() => { closeSheet(); toast('Goal deleted'); }).catch(err); }
  else if (a === 'sub-hide') S.db.doc('meta/subs').set({ ignore: [...S.subsIgnore, t.dataset.key] }, { merge: true }).catch(err);
  else if (a === 'acct') openAcct(S.accounts.find(x => x.id === id));
  else if (a === 'acct-new') openAcct(null);
  else if (a === 'acct-save') saveAcct(id).catch(err);
  else if (a === 'acct-del') { if (armed()) S.db.doc('accounts/' + id).delete().then(() => { closeSheet(); toast('Deleted'); }).catch(err); }
});
