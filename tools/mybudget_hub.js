/* ---------- Hub (solo app only): home screen, quick capture, tasks, bills calendar ---------- */
ICONS.home = '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>';
ICONS.x = '<path d="M6 6l12 12M18 6L6 18"/>';
Object.assign(S, { tasks: [], places: [], billDays: {}, capText: '' });

function hubListen(db, fail) {
  db.collection('tasks').onSnapshot(s => { S.tasks = s.docs.map(d => ({ id: d.id, ...d.data() })); renderSoft(); }, fail);
  db.collection('places').onSnapshot(s => { S.places = s.docs.map(d => ({ id: d.id, ...d.data() })); renderSoft(); }, fail);
  db.doc('meta/bills').onSnapshot(s => { S.billDays = (s.exists && s.data().days) || {}; renderSoft(); }, fail);
}

/* Quick capture: "12.40 Aldi" -> expense, "try Niedlov's" / "place ..." -> place, anything else -> task. */
function parseCapture(raw) {
  const t = String(raw || '').trim(); if (!t) return null;
  const m = t.match(/^\$?\s*(\d+(?:[.,]\d{1,2})?)\s*(.*)$/) || t.match(/^(.*?)\s+\$?(\d+(?:[.,]\d{1,2})?)$/);
  if (m) {
    const [amt, note] = /^\$?\s*\d/.test(t) ? [m[1], m[2]] : [m[2], m[1]];
    const a = Number(amt.replace(',', '.'));
    if (a > 0) return { kind: 'expense', amount: a, note: note.trim() };
  }
  const p = t.match(/^(?:try|place|visit)\s*:?\s+(.+)$/i); if (p) return { kind: 'place', name: p[1].trim() };
  return { kind: 'task', text: t.replace(/^(?:todo|task)\s*:?\s+/i, '') };
}
function guessLine(md, note) {
  const n = (note || '').toLowerCase(); if (!md || !n) return '';
  const words = n.split(/\W+/).filter(w => w.length > 2);
  const hit = (md.lines || []).find(l => words.some(w => (l.name || '').toLowerCase().includes(w)));
  return hit ? hit.id : '';
}
async function doCapture(raw) {
  const c = parseCapture(raw); if (!c) return;
  if (c.kind === 'expense') {
    if (!monthDoc()) { toast('Set up this month first'); return; }
    openExpense(null, guessLine(monthDoc(), c.note));
    const a = $('#fAmt'); if (a) a.value = c.amount.toFixed(2);
    const n = $('#fNote'); if (n) n.value = c.note;
  } else if (c.kind === 'place') {
    await S.db.collection('places').add({ name: c.name, status: 'want', createdAt: Date.now() }); toast('Saved to places');
  } else {
    await S.db.collection('tasks').add({ text: c.text, done: false, createdAt: Date.now() }); toast('Task added');
  }
  S.capText = ''; const i = $('#capIn'); if (i) i.value = '';
}

/* Bills = the "fixed" lines in this month's plan, each with a due day you set once. */
function billsFor(m = S.cur) {
  const n = monthNumbers(m); if (!n) return [];
  return n.md.lines.filter(l => l.fixed && cents(l.planned) > 0).map(l => {
    const sp = n.spentBy[l.id] || 0, pl = cents(l.planned), day = Number(S.billDays[l.id]) || 0;
    return { l, sp, pl, day: Math.min(day, daysIn(m)), paid: sp >= pl * .9 || sp >= pl - 100, part: sp > 0 };
  }).sort((a, b) => (a.day || 99) - (b.day || 99));
}
function billChip(b) {
  return b.paid ? '<span class="chip" style="background:var(--ink);color:#fff">PAID</span>'
    : b.part ? `<span class="chip">${fmt0(b.sp)} PAID</span>` : '<span class="chip" style="background:#cfcfca;color:var(--ink)">DUE</span>';
}
function billsHTML() {
  const md = monthDoc(); if (!md) return noMonthHTML();
  const bills = billsFor(), dim = daysIn(S.cur), first = new Date(S.cur + '-01T12:00').getDay();
  const today = todayISO(), td = monthOf(today) === S.cur ? +today.slice(8) : 0;
  const byDay = {}; bills.forEach(b => { if (b.day) (byDay[b.day] ||= []).push(b); });
  let cal = ['S','M','T','W','T','F','S'].map(d => `<div class="cdh">${d}</div>`).join('') + '<div></div>'.repeat(first);
  for (let d = 1; d <= dim; d++) {
    const bs = byDay[d] || [], cls = bs.length ? (bs.every(b => b.paid) ? 'paid' : 'due') : '';
    cal += `<div class="cd ${cls} ${d === td ? 'today' : ''}">${d}${bs.length ? '<i></i>' : ''}</div>`;
  }
  const left = bills.filter(b => !b.paid).reduce((a, b) => a + Math.max(0, b.pl - b.sp), 0);
  if (!bills.length) return `<div class="card empty"><h3>No bills yet</h3>Bills are the categories marked as bills in your plan, like rent, utilities and insurance.<div class="stack"><button class="btn block" data-action="open-plan">Open plan</button></div></div>`;
  return `<div class="stats"><div class="stat"><div class="k">Still due</div><div class="v num">${fmt0(left)}</div></div><div class="stat"><div class="k">Paid</div><div class="v num">${bills.filter(b => b.paid).length}/${bills.length}</div></div></div>
    <div class="card"><div class="bcal">${cal}</div></div>
    <div class="card">${bills.map(b => `<button class="brow" data-action="bill" data-id="${esc(b.l.id)}">
      <span class="bday num">${b.day ? String(b.day).padStart(2, '0') : '--'}</span>
      <span class="bname"><b>${esc(b.l.name)}</b><small>${b.day ? 'Due the ' + ordinal(b.day) : 'Tap to set due day'}</small></span>
      <span class="bamt num">${fmt(b.pl)}</span>${billChip(b)}</button>`).join('')}</div>`;
}
function openBill(id) {
  const b = billsFor().find(x => x.l.id === id); if (!b) return;
  openSheet(`<h2>${esc(b.l.name)}</h2>
    <div class="lsum num"><div>Amount<b>${fmt(b.pl)}</b></div><div>Paid<b>${fmt(b.sp)}</b></div><div>Status<b>${b.paid ? 'Paid' : 'Due'}</b></div></div>
    <label class="field"><span>Due day of the month</span><input id="bDay" class="num" inputmode="numeric" placeholder="1–31" value="${b.day || ''}"></label>
    <div class="stack"><button class="btn block" data-action="bill-save" data-id="${esc(id)}">Save due day</button>
    ${b.paid ? '' : `<button class="btn sec block" data-action="add" data-line="${esc(id)}">Record payment</button>`}</div>`);
}
async function saveBillDay(id) {
  const d = Math.round(Number($('#bDay').value));
  if (!(d >= 1 && d <= 31)) { toast('Enter a day from 1 to 31'); return; }
  await S.db.doc('meta/bills').set({ days: { [id]: d } }, { merge: true }); closeSheet(); toast('Due day saved');
}

function hubHTML() {
  const md = monthDoc(), n = md ? monthNumbers() : null;
  const today = todayISO(), td = monthOf(today) === S.cur ? +today.slice(8) : 0;
  const soon = md && td ? billsFor().filter(b => !b.paid && b.day && b.day >= td && b.day <= td + 7) : [];
  const late = md && td ? billsFor().filter(b => !b.paid && b.day && b.day < td) : [];
  const open = S.tasks.filter(t => !t.done).sort((a, b) => a.createdAt - b.createdAt);
  const doneToday = S.tasks.filter(t => t.done && t.doneAt && new Date(t.doneAt).toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10));
  const left = n ? n.avail - n.spent : 0;
  let h = `<form class="cap" id="capForm" autocomplete="off"><input id="capIn" placeholder="12.40 Aldi · call EPB · try Niedlov's" value="${esc(S.capText)}" aria-label="Quick capture"><button class="btn" aria-label="Capture">${ic('plus')}</button></form>` + moveCountdownHTML() + pushCardHTML();
  h += `<div class="stats">
    <button class="stat" data-tab="budget"><div class="k">Left this month</div><div class="v num ${left < 0 ? 'neg' : ''}">${md ? fmt0(left) : '--'}</div></button>
    <button class="stat" data-tab="bills"><div class="k">Bills next 7 days</div><div class="v num">${soon.length + late.length ? fmt0([...soon, ...late].reduce((a, b) => a + Math.max(0, b.pl - b.sp), 0)) : '$0'}</div></button></div>`;
  if (S.inbox.length) h += `<button class="notice" data-tab="inbox"><span class="ico">${ic('bank')}</span><span>${S.inbox.length} bank transaction${S.inbox.length > 1 ? 's' : ''}<small>Waiting to be filed</small></span><span class="go">Review</span></button>`;
  if (late.length || soon.length) h += `<div class="ghead">Bills</div><div class="card">${[...late, ...soon].map(b => `<button class="brow" data-action="bill" data-id="${esc(b.l.id)}"><span class="bday num">${String(b.day).padStart(2, '0')}</span><span class="bname"><b>${esc(b.l.name)}</b><small>${b.day < td ? 'Past due' : b.day === td ? 'Due today' : 'Due in ' + (b.day - td) + ' day' + (b.day - td > 1 ? 's' : '')}</small></span><span class="bamt num">${fmt(b.pl - b.sp)}</span></button>`).join('')}</div>`;
  const car = carStatus(); if (car.alerts.length) h += `<button class="notice" data-tab="city" data-car="1"><span class="ico">${ic('car')}</span><span>${esc(car.alerts[0])}<small>${car.alerts.length > 1 ? (car.alerts.length - 1) + ' more car reminder' + (car.alerts.length > 2 ? 's' : '') : esc(S.car.name || 'Car')}</small></span><span class="go">Open</span></button>`;
  h += `<div class="ghead">Tasks <span>${open.length} open${doneToday.length ? ' · ' + doneToday.length + ' done today' : ''}</span></div><div class="card">`;
  h += open.length ? open.map(t => `<div class="trow"><button class="tck" data-action="task-done" data-id="${esc(t.id)}" aria-label="Mark done"></button><span>${esc(t.text)}</span><button class="tx" data-action="task-del" data-id="${esc(t.id)}" aria-label="Delete task">${ic('x')}</button></div>`).join('')
    : '<div class="tempty">Nothing open. Type a task in the box above.</div>';
  h += `</div>`;
  const want = S.places.filter(p => p.status === 'want');
  if (want.length) h += `<button class="ghead linkhead" data-tab="city">Places to try <span>${want.length} ›</span></button><div class="card">${want.slice(0, 5).map(p => `<div class="trow"><span class="pdot"></span><span>${esc(p.name)}</span><button class="tx" data-action="place-del" data-id="${esc(p.id)}" aria-label="Remove place">${ic('x')}</button></div>`).join('')}</div>`;
  h += `<div class="ghead">Modules</div><div class="mods">${[['move', 'Move', 'truck'], ['budget', 'Budget', 'grid'], ['bills', 'Bills', 'cal'], ['money', 'Money', 'coin'], ['city', 'City', 'pin'], ['docs', 'Docs', 'doc'], ['debrief', 'Debrief', 'bolt'], ['expenses', 'Spending', 'receipt'], ['inbox', 'Bank inbox', 'bank'], ['report', 'Report', 'pie'], ['plan', 'Plan', 'sliders'], ['status', 'Status screen', 'flag'], ['widget', 'Widget', 'widget']]
    .map(([k, l, i]) => `<button class="mod" data-tab="${k}">${ic(i)}<span>${l}</span></button>`).join('')}</div>`;
  return h;
}

document.addEventListener('submit', ev => {
  if (ev.target.id !== 'capForm') return; ev.preventDefault();
  doCapture($('#capIn').value).catch(e => handleWriteError(e));
});
document.addEventListener('input', ev => { if (ev.target.id === 'capIn') S.capText = ev.target.value; });
document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-action]'); if (!t) return;
  const a = t.dataset.action, id = t.dataset.id;
  if (a === 'task-done') S.db.doc('tasks/' + id).update({ done: true, doneAt: Date.now() }).catch(e => handleWriteError(e));
  else if (a === 'task-del') S.db.doc('tasks/' + id).delete().catch(e => handleWriteError(e));
  else if (a === 'place-del') S.db.doc('places/' + id).delete().catch(e => handleWriteError(e));
  else if (a === 'bill') openBill(id);
  else if (a === 'bill-save') saveBillDay(id).catch(e => handleWriteError(e));
});

/* Android share sheet and app shortcuts land here as ?text=… / ?do=… */
function hubLaunch() {
  const q = new URLSearchParams(location.search); if (![...q.keys()].length) return;
  const shared = [q.get('title'), q.get('text'), q.get('url')].filter(Boolean).join(' ').trim();
  const act = q.get('do');
  history.replaceState(null, '', location.pathname);
  if (shared) { S.tab = 'home'; S.capText = shared; }
  else if (['bills', 'move', 'money', 'city', 'docs', 'debrief', 'widget'].includes(act)) S.tab = act;
  if (q.get('view') === 'status') S.tab = 'status';
  else if (act === 'expense') setTimeout(() => S.monthsLoaded && monthDoc() && openExpense(null, ''), 1200);
  else if (act === 'task') setTimeout(() => { const i = $('#capIn'); if (i) i.focus(); }, 600);
}
hubLaunch();
