/* ---------- Move control (solo app): countdown, phased checklist, moving costs, box inventory ---------- */
ICONS.truck = '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>';
ICONS.box = '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>';
Object.assign(S, { move: {}, mtasks: [], boxes: [], movePhase: 'before', boxQ: '' });

const MOVE_PHASES = [['before', 'Before'], ['week', 'Moving week'], ['after', 'First 30 days']];
const MOVE_STARTER = {
  before: ['Set a moving budget and add a Moving group to the plan', 'Pick a move date', 'Find an apartment and sign the lease', 'Get renters insurance quotes',
    'Book movers or a truck', 'Get boxes, tape and markers', 'Sell or donate what isn’t coming', 'Schedule electric and internet for move-in day',
    'Tell work your new address and state for payroll and taxes', 'Cancel or transfer local memberships'],
  week: ['Set up USPS mail forwarding', 'Pack a first-night bag', 'Defrost the fridge and clean out food', 'Photograph the old place for the deposit',
    'Return keys and get a forwarding address on file for the deposit', 'Confirm the truck or movers'],
  after: ['Get a Tennessee driver’s license (new residents have a deadline, check tn.gov)', 'Register the car in Hamilton County', 'Register to vote at the new address',
    'Update address with LMCU', 'Update address on subscriptions and shopping accounts', 'Update address with insurance (car and renters)',
    'Find a doctor and dentist', 'Photograph the new place at move-in', 'Unpack every box'],
};

function moveListen(db, fail) {
  db.doc('meta/move').onSnapshot(s => { S.move = s.exists ? s.data() : {}; renderSoft(); }, fail);
  db.collection('movetasks').onSnapshot(s => { S.mtasks = s.docs.map(d => ({ id: d.id, ...d.data() })); renderSoft(); }, fail);
  db.collection('boxes').onSnapshot(s => { S.boxes = s.docs.map(d => ({ id: d.id, ...d.data() })); renderSoft(); }, fail);
}
function daysUntil(iso) { if (!iso) return null; return Math.round((new Date(iso + 'T12:00') - new Date(todayISO() + 'T12:00')) / 864e5); }
function moveCountdownHTML() {
  const d = daysUntil(S.move.date), open = S.mtasks.filter(t => !t.done).length;
  const big = d == null ? '--' : Math.abs(d), sub = d == null ? 'Set your move date' : d > 0 ? 'days to Chattanooga' : d === 0 ? 'Move day' : 'days in Chattanooga';
  return `<button class="cdown" data-tab="move"><span class="cdl">${d != null && d > 0 ? 'T-MINUS' : 'MOVE'}</span><b class="num">${big}</b><span class="cds">${sub}${open ? ' · ' + open + ' to do' : ''}</span>${ic('truck')}</button>`;
}

/* Moving costs = every expense filed under a plan group whose name starts with "Mov" (Moving, Move). */
function movingCosts() {
  const byLine = {};
  for (const e of S.allExp) {
    const l = lineMap(S.months[e.month])[e.lineId]; if (!l || !/^mov/i.test((l.group || '').trim())) continue;
    (byLine[l.name] ||= 0); byLine[l.name] += cents(e.amount);
  }
  const rows = Object.entries(byLine).sort((a, b) => b[1] - a[1]);
  return { rows, total: rows.reduce((a, r) => a + r[1], 0) };
}

function moveHTML() {
  const ph = S.movePhase, list = S.mtasks.filter(t => (t.phase || 'before') === ph).sort((a, b) => (a.done - b.done) || (a.order || 0) - (b.order || 0));
  const all = S.mtasks.length, done = S.mtasks.filter(t => t.done).length, mc = movingCosts();
  let h = moveCountdownHTML();
  h += `<div class="stats"><button class="stat" data-action="move-date"><div class="k">Move date</div><div class="v num" style="font-size:18px">${S.move.date ? esc(new Date(S.move.date + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })) : 'Set date'}</div></button>
    <div class="stat"><div class="k">Checklist</div><div class="v num">${all ? Math.round(done / all * 100) + '%' : '--'}</div></div></div>`;
  h += `<div class="ghead">Checklist</div><div class="seg" style="margin-bottom:10px">${MOVE_PHASES.map(([k, l]) => {
    const n = S.mtasks.filter(t => (t.phase || 'before') === k && !t.done).length;
    return `<button data-action="move-phase" data-v="${k}" class="${ph === k ? 'on' : ''}">${l}${n ? ' · ' + n : ''}</button>`; }).join('')}</div><div class="card">`;
  if (!all) h += `<div class="tempty">No checklist yet.</div><button class="btn block" data-action="move-starter" style="margin:8px 0">Load starter checklist (${Object.values(MOVE_STARTER).flat().length} items)</button>`;
  h += list.map(t => `<div class="trow ${t.done ? 'tdone' : ''}"><button class="tck ${t.done ? 'on' : ''}" data-action="mt-toggle" data-id="${esc(t.id)}" aria-label="${t.done ? 'Mark not done' : 'Mark done'}">${t.done ? ic('check') : ''}</button><span>${esc(t.text)}</span><button class="tx" data-action="mt-del" data-id="${esc(t.id)}" aria-label="Delete">${ic('x')}</button></div>`).join('');
  h += `<form class="addrow" id="mtForm" autocomplete="off"><input id="mtIn" placeholder="Add to ${esc(MOVE_PHASES.find(p => p[0] === ph)[1].toLowerCase())}…" aria-label="New checklist item"><button class="btn" aria-label="Add">${ic('plus')}</button></form></div>`;
  h += `<div class="ghead">Moving costs <span>${fmt(mc.total)}</span></div><div class="card">`;
  h += mc.rows.length ? mc.rows.map(([n, c]) => `<div class="trow"><span>${esc(n)}</span><b class="num">${fmt(c)}</b></div>`).join('')
    : `<div class="tempty">Add a group called <b>Moving</b> in your plan (deposit, truck, furniture…). Anything you file there adds up here across every month.</div><button class="btn sec block" data-action="open-plan" style="margin-top:8px">Open plan</button>`;
  h += `</div>` + boxesHTML();
  return h;
}

function boxesHTML() {
  const q = S.boxQ.trim().toLowerCase();
  const bx = S.boxes.filter(b => !q || [b.num, b.room, b.contents].join(' ').toLowerCase().includes(q)).sort((a, b) => (a.num || 0) - (b.num || 0));
  const rooms = {}; bx.forEach(b => (rooms[b.room || 'No room'] ||= []).push(b));
  const unpacked = S.boxes.filter(b => b.unpacked).length;
  let h = `<div class="ghead">Boxes <span>${S.boxes.length}${S.boxes.length ? ' · ' + unpacked + ' unpacked' : ''}</span></div>`;
  if (S.boxes.length > 3) h += `<div class="search"><input id="boxQ" placeholder="Find a box: “HDMI”, “kitchen”, 12" value="${esc(S.boxQ)}" aria-label="Search boxes"></div>`;
  h += Object.entries(rooms).map(([r, list]) => `<div class="card"><div class="chead"><h3>${esc(r)}</h3><span class="meta">${list.length}</span></div>${list.map(b => `<button class="brow" data-action="box" data-id="${esc(b.id)}"><span class="bday num ${b.unpacked ? 'bdone' : ''}">${String(b.num || 0).padStart(2, '0')}</span><span class="bname"><b>${esc(b.contents || 'Empty')}</b><small>${b.unpacked ? 'Unpacked' : b.fragile ? 'Fragile' : ''}</small></span></button>`).join('')}</div>`).join('');
  if (q && !bx.length) h += `<div class="card"><div class="tempty">No box matches “${esc(S.boxQ)}”.</div></div>`;
  return h + `<button class="btn sec block" data-action="box-new" style="margin-bottom:20px">${ic('box')} Add box ${S.boxes.length ? '#' + (Math.max(...S.boxes.map(b => b.num || 0)) + 1) : '#1'}</button>`;
}
function openBox(b) {
  const num = b ? b.num : (S.boxes.length ? Math.max(...S.boxes.map(x => x.num || 0)) + 1 : 1);
  const rooms = [...new Set(['Kitchen', 'Bedroom', 'Living room', 'Office', 'Bathroom', 'Garage', ...S.boxes.map(x => x.room).filter(Boolean)])];
  openSheet(`<h2>Box #${num}</h2>
    <label class="field"><span>Room it goes to</span><input id="bxRoom" list="bxRooms" value="${esc(b?.room || '')}" placeholder="Kitchen"><datalist id="bxRooms">${rooms.map(r => `<option value="${esc(r)}">`).join('')}</datalist></label>
    <label class="field"><span>What's inside</span><input id="bxWhat" value="${esc(b?.contents || '')}" placeholder="Pans, HDMI cables, desk lamp"></label>
    <div class="toggle"><button type="button" data-bxflag="fragile" class="${b?.fragile ? 'on' : ''}">Fragile</button><button type="button" data-bxflag="unpacked" class="${b?.unpacked ? 'on' : ''}">Unpacked</button></div>
    <div class="stack"><button class="btn block" data-action="box-save" data-id="${esc(b?.id || '')}" data-num="${num}">Save box</button>
    ${b ? `<button class="btn sec block" data-action="box-del" data-id="${esc(b.id)}">Delete box</button>` : ''}</div>`);
}
async function saveBox(id, num) {
  const d = { num: +num, room: $('#bxRoom').value.trim(), contents: $('#bxWhat').value.trim(),
    fragile: !!document.querySelector('[data-bxflag="fragile"].on'), unpacked: !!document.querySelector('[data-bxflag="unpacked"].on') };
  if (id) await S.db.doc('boxes/' + id).set(d); else await S.db.collection('boxes').add({ ...d, createdAt: Date.now() });
  closeSheet(); toast('Box #' + num + ' saved');
}
async function loadStarter() {
  const b = S.db.batch(); let i = 0;
  for (const [phase, items] of Object.entries(MOVE_STARTER)) for (const text of items) b.set(S.db.collection('movetasks').doc(), { text, phase, done: false, order: i++ });
  await b.commit(); toast('Checklist loaded');
}
function openMoveDate() {
  openSheet(`<h2>Move date</h2><label class="field"><span>Moving day</span><input id="mvDate" type="date" value="${esc(S.move.date || '')}"></label>
    <div class="stack"><button class="btn block" data-action="move-date-save">Save</button></div>`);
}

document.addEventListener('submit', ev => {
  if (ev.target.id !== 'mtForm') return; ev.preventDefault();
  const v = $('#mtIn').value.trim(); if (!v) return;
  S.db.collection('movetasks').add({ text: v, phase: S.movePhase, done: false, order: Date.now() }).catch(e => handleWriteError(e));
});
document.addEventListener('input', ev => {
  if (ev.target.id !== 'boxQ') return; S.boxQ = ev.target.value;
  const pos = ev.target.selectionStart; render(); const i = $('#boxQ'); if (i) { i.focus(); i.setSelectionRange(pos, pos); }
});
document.addEventListener('click', ev => {
  const f = ev.target.closest('[data-bxflag]'); if (f) { f.classList.toggle('on'); return; }
  const t = ev.target.closest('[data-action]'); if (!t) return;
  const a = t.dataset.action, id = t.dataset.id, err = e => handleWriteError(e);
  if (a === 'move-phase') { S.movePhase = t.dataset.v; render(); }
  else if (a === 'move-starter') loadStarter().catch(err);
  else if (a === 'mt-toggle') { const x = S.mtasks.find(m => m.id === id); if (x) S.db.doc('movetasks/' + id).update({ done: !x.done }).catch(err); }
  else if (a === 'mt-del') S.db.doc('movetasks/' + id).delete().catch(err);
  else if (a === 'move-date') openMoveDate();
  else if (a === 'move-date-save') { const v = $('#mvDate').value; S.db.doc('meta/move').set({ date: v || null }, { merge: true }).then(() => { closeSheet(); toast('Move date saved'); }).catch(err); }
  else if (a === 'box') { const b = S.boxes.find(x => x.id === id); if (b) openBox(b); }
  else if (a === 'box-new') openBox(null);
  else if (a === 'box-save') saveBox(id, t.dataset.num).catch(err);
  else if (a === 'box-del') { if (!t.dataset.armed) { t.dataset.armed = '1'; t.textContent = 'Tap again to delete'; return; } S.db.doc('boxes/' + id).delete().then(() => { closeSheet(); toast('Box deleted'); }).catch(err); }
});
