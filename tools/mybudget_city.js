/* ---------- City life (solo app): places, people log, car, weekend planner ---------- */
ICONS.pin = '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>';
ICONS.car = '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3zM5 11h14"/><circle cx="7.5" cy="13.5" r=".6"/><circle cx="16.5" cy="13.5" r=".6"/>';
ICONS.user = '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>';
Object.assign(S, { contacts: [], car: {}, carlog: [], cityView: 'places', placeFilter: 'want', placeCat: 'all', peopleQ: '', wx: null });
const PLACE_CATS = ['Food', 'Coffee', 'Drinks', 'Outdoors', 'Climbing', 'Shops', 'Events', 'Other'];
const CHA = { lat: 35.0456, lon: -85.3097 }; // Chattanooga, for the weekend forecast

function cityListen(db, fail) {
  db.collection('contacts').onSnapshot(s => { S.contacts = s.docs.map(d => ({ id: d.id, ...d.data() })); renderSoft(); }, fail);
  db.doc('meta/car').onSnapshot(s => { S.car = s.exists ? s.data() : {}; renderSoft(); }, fail);
  db.collection('carlog').onSnapshot(s => { S.carlog = s.docs.map(d => ({ id: d.id, ...d.data() })); renderSoft(); }, fail);
}
const shortDate = iso => iso ? new Date(iso.slice(0, 10) + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
const stars = n => '★'.repeat(n || 0) + '<span class="muted">' + '★'.repeat(5 - (n || 0)) + '</span>';

/* ----- Places ----- */
function placesHTML() {
  const f = S.placeFilter, c = S.placeCat;
  const list = S.places.filter(p => (p.status || 'want') === f && (c === 'all' || p.cat === c))
    .sort((a, b) => f === 'been' ? (b.rating || 0) - (a.rating || 0) || (b.visitedAt || 0) - (a.visitedAt || 0) : (a.createdAt || 0) - (b.createdAt || 0));
  const cats = [...new Set(S.places.map(p => p.cat).filter(Boolean))];
  let h = `<div class="seg" style="margin-bottom:8px"><button data-action="pl-f" data-v="want" class="${f === 'want' ? 'on' : ''}">Want to try · ${S.places.filter(p => (p.status || 'want') === 'want').length}</button><button data-action="pl-f" data-v="been" class="${f === 'been' ? 'on' : ''}">Been · ${S.places.filter(p => p.status === 'been').length}</button></div>`;
  if (cats.length > 1) h += `<div class="chips" style="margin-bottom:10px"><button data-action="pl-c" data-v="all" class="${c === 'all' ? 'on' : ''}">All</button>${cats.map(x => `<button data-action="pl-c" data-v="${esc(x)}" class="${c === x ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>`;
  h += `<div class="card">${list.map(p => `<button class="brow" data-action="place" data-id="${esc(p.id)}"><span class="pdot ${p.status === 'been' ? 'been' : ''}"></span><span class="bname"><b>${esc(p.name)}</b><small>${[p.cat, p.area, p.planDate ? 'Planned ' + shortDate(p.planDate) : ''].filter(Boolean).map(esc).join(' · ')}</small></span>${p.status === 'been' ? `<span class="stars">${stars(p.rating)}</span>` : ''}</button>`).join('') || `<div class="tempty">${f === 'want' ? 'Nothing saved yet. Type “try Niedlov’s” in quick capture, or add one below.' : 'Mark a place as been to rate it.'}</div>`}</div>`;
  return h + `<button class="btn sec block" data-action="place-new" style="margin-bottom:20px">+ Add place</button>`;
}
function openPlace(p) {
  const been = p?.status === 'been';
  openSheet(`<h2>${p ? esc(p.name) : 'New place'}</h2>
    <label class="field"><span>Name</span><input id="plName" value="${esc(p?.name || '')}" placeholder="Niedlov's Bakery"></label>
    <label class="field"><span>Type</span><select id="plCat"><option value="">Choose</option>${PLACE_CATS.map(c => `<option ${p?.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label class="field"><span>Area or note</span><input id="plArea" value="${esc(p?.area || '')}" placeholder="Southside, get the sourdough"></label>
    <label class="field"><span>Plan it for (optional)</span><input id="plPlan" type="date" value="${esc(p?.planDate || '')}"></label>
    <div class="toggle"><button type="button" data-plst="want" class="${been ? '' : 'on'}">Want to try</button><button type="button" data-plst="been" class="${been ? 'on' : ''}">Been</button></div>
    <div class="field" id="plRateF" ${been ? '' : 'hidden'}><span>Rating</span><div class="rate">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-plrate="${n}" class="${(p?.rating || 0) >= n ? 'on' : ''}">★</button>`).join('')}</div></div>
    <div class="stack"><button class="btn block" data-action="place-save" data-id="${esc(p?.id || '')}">Save</button>${p ? `<button class="btn sec block" data-action="place-del2" data-id="${esc(p.id)}">Delete place</button>` : ''}</div>`);
}
async function savePlace(id) {
  const status = document.querySelector('[data-plst].on')?.dataset.plst || 'want';
  const rating = document.querySelectorAll('[data-plrate].on').length;
  const old = S.places.find(x => x.id === id);
  const d = { name: $('#plName').value.trim(), cat: $('#plCat').value || null, area: $('#plArea').value.trim(), planDate: $('#plPlan').value || null, status, rating: status === 'been' ? rating : 0 };
  if (!d.name) { toast('Give it a name'); return; }
  if (status === 'been' && !(old && old.visitedAt)) d.visitedAt = Date.now();
  if (id) await S.db.doc('places/' + id).set(d, { merge: true }); else await S.db.collection('places').add({ ...d, createdAt: Date.now() });
  closeSheet(); toast('Saved');
}

/* ----- People ----- */
function peopleHTML() {
  const q = S.peopleQ.trim().toLowerCase();
  const list = S.contacts.filter(c => !q || [c.name, c.where, c.note].join(' ').toLowerCase().includes(q)).sort((a, b) => (b.metOn || '').localeCompare(a.metOn || ''));
  let h = S.contacts.length > 4 ? `<div class="search"><input id="peopleQ" placeholder="Search names, places, notes" value="${esc(S.peopleQ)}" aria-label="Search people"></div>` : '';
  h += `<div class="card">${list.map(c => `<button class="brow" data-action="contact" data-id="${esc(c.id)}"><span class="cav" style="background:#151515;color:#ff7a45">${esc((c.name || '?')[0].toUpperCase())}</span><span class="bname"><b>${esc(c.name)}</b><small>${[c.where, shortDate(c.metOn)].filter(Boolean).map(esc).join(' · ')}${c.note ? ' · ' + esc(c.note) : ''}</small></span></button>`).join('') || '<div class="tempty">Log people you meet: their name, where you met, and something to remember them by.</div>'}</div>`;
  return h + `<button class="btn sec block" data-action="contact-new" style="margin-bottom:20px">+ Add person</button>`;
}
function openContact(c) {
  openSheet(`<h2>${c ? esc(c.name) : 'New person'}</h2>
    <label class="field"><span>Name</span><input id="ctName" value="${esc(c?.name || '')}" placeholder="Sam"></label>
    <label class="field"><span>Where you met</span><input id="ctWhere" value="${esc(c?.where || '')}" placeholder="Climbing gym, Tuesday night"></label>
    <label class="field"><span>When</span><input id="ctWhen" type="date" value="${esc(c?.metOn || todayISO())}"></label>
    <label class="field"><span>Remember</span><input id="ctNote" value="${esc(c?.note || '')}" placeholder="Designer at a startup, Vols fan, has a dog named Biscuit"></label>
    <label class="field"><span>Phone or handle (optional)</span><input id="ctReach" value="${esc(c?.reach || '')}" placeholder="@sam"></label>
    <div class="stack"><button class="btn block" data-action="contact-save" data-id="${esc(c?.id || '')}">Save</button>${c ? `<button class="btn sec block" data-action="contact-del" data-id="${esc(c.id)}">Delete</button>` : ''}</div>`);
}
async function saveContact(id) {
  const d = { name: $('#ctName').value.trim(), where: $('#ctWhere').value.trim(), metOn: $('#ctWhen').value || null, note: $('#ctNote').value.trim(), reach: $('#ctReach').value.trim() };
  if (!d.name) { toast('Add a name'); return; }
  if (id) await S.db.doc('contacts/' + id).set(d, { merge: true }); else await S.db.collection('contacts').add({ ...d, createdAt: Date.now() });
  closeSheet(); toast('Saved');
}

/* ----- Car ----- */
function carStatus() {
  const c = S.car, miles = Math.max(Number(c.miles) || 0, ...S.carlog.map(l => Number(l.miles) || 0));
  const lastOil = S.carlog.filter(l => l.kind === 'oil').sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  const every = Number(c.oilEvery) || 5000, oilAt = lastOil && lastOil.miles ? Number(lastOil.miles) + every : null;
  const alerts = [];
  if (oilAt && miles >= oilAt - 500) alerts.push(miles >= oilAt ? `Oil change overdue by ${(miles - oilAt).toLocaleString()} mi` : `Oil change in ${(oilAt - miles).toLocaleString()} mi`);
  for (const [k, l] of [['regDue', 'Registration'], ['insDue', 'Insurance renewal']]) { const d = daysUntil(c[k]); if (d != null && d <= 30) alerts.push(d < 0 ? `${l} overdue` : `${l} due in ${d} day${d === 1 ? '' : 's'}`); }
  return { miles, oilAt, lastOil, alerts };
}
function carHTML() {
  const c = S.car, st = carStatus(), m = monthOf(todayISO());
  const gas = S.allExp.filter(e => e.month === m && /gas|fuel/i.test((lineMap(S.months[e.month])[e.lineId] || {}).name || '')).reduce((a, e) => a + cents(e.amount), 0);
  let h = `<button class="cdown" data-action="car-edit"><span class="cdl">${esc(c.name || 'YOUR CAR')}</span><b class="num">${st.miles ? st.miles.toLocaleString() : '--'}</b><span class="cds">miles${st.oilAt ? ' · next oil ' + st.oilAt.toLocaleString() : ''}</span>${ic('car')}</button>`;
  if (st.alerts.length) h += `<div class="card">${st.alerts.map(a => `<div class="trow"><span class="pdot"></span><span>${esc(a)}</span></div>`).join('')}</div>`;
  h += `<div class="stats"><div class="stat"><div class="k">Registration</div><div class="v num" style="font-size:18px">${c.regDue ? esc(shortDate(c.regDue)) : 'Set'}</div></div><div class="stat"><div class="k">Gas this month</div><div class="v num">${fmt0(gas)}</div></div></div>`;
  const log = S.carlog.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 12);
  h += `<div class="ghead">Log</div><div class="card">${log.map(l => `<button class="brow" data-action="carlog" data-id="${esc(l.id)}"><span class="bday num" style="font-size:11px">${esc(shortDate(l.date).toUpperCase().replace(' ', ' '))}</span><span class="bname"><b>${esc({ oil: 'Oil change', repair: 'Repair', tires: 'Tires', other: 'Note' }[l.kind] || l.kind)}</b><small>${[l.miles ? Number(l.miles).toLocaleString() + ' mi' : '', l.note].filter(Boolean).map(esc).join(' · ')}</small></span>${l.cost ? `<span class="bamt num">${fmt(cents(l.cost))}</span>` : ''}</button>`).join('') || '<div class="tempty">Log oil changes, repairs and tires here.</div>'}</div>`;
  return h + `<div class="stack" style="margin-bottom:20px"><button class="btn sec block" data-action="carlog-new">+ Add to log</button><button class="btn sec block" data-action="car-edit">Car details and due dates</button></div>`;
}
function openCar() {
  const c = S.car;
  openSheet(`<h2>Car</h2>
    <label class="field"><span>Name</span><input id="crName" value="${esc(c.name || '')}" placeholder="2019 Civic"></label>
    <label class="field"><span>Current mileage</span><input id="crMiles" class="num" inputmode="numeric" value="${esc(c.miles || '')}"></label>
    <label class="field"><span>Oil change every (miles)</span><input id="crOil" class="num" inputmode="numeric" value="${esc(c.oilEvery || 5000)}"></label>
    <label class="field"><span>Registration due</span><input id="crReg" type="date" value="${esc(c.regDue || '')}"></label>
    <label class="field"><span>Insurance renews</span><input id="crIns" type="date" value="${esc(c.insDue || '')}"></label>
    <div class="stack"><button class="btn block" data-action="car-save">Save</button></div>`);
}
function openCarLog(l) {
  openSheet(`<h2>${l ? 'Edit entry' : 'Car log'}</h2>
    <div class="chips" style="margin-bottom:12px">${[['oil', 'Oil change'], ['repair', 'Repair'], ['tires', 'Tires'], ['other', 'Note']].map(([k, n]) => `<button type="button" data-clkind="${k}" class="${(l?.kind || 'oil') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <label class="field"><span>Date</span><input id="clDate" type="date" value="${esc(l?.date || todayISO())}"></label>
    <label class="field"><span>Mileage</span><input id="clMiles" class="num" inputmode="numeric" value="${esc(l?.miles || S.car.miles || '')}"></label>
    <label class="field"><span>Cost (optional)</span><input id="clCost" class="num" inputmode="decimal" value="${esc(l?.cost || '')}"></label>
    <label class="field"><span>Note</span><input id="clNote" value="${esc(l?.note || '')}" placeholder="Valvoline, synthetic"></label>
    <div class="stack"><button class="btn block" data-action="carlog-save" data-id="${esc(l?.id || '')}">Save</button>${l ? `<button class="btn sec block" data-action="carlog-del" data-id="${esc(l.id)}">Delete</button>` : ''}</div>`);
}
async function saveCarLog(id) {
  const d = { kind: document.querySelector('[data-clkind].on')?.dataset.clkind || 'oil', date: $('#clDate').value || todayISO(),
    miles: Math.round(Number($('#clMiles').value.replace(/,/g, '')) || 0) || null, cost: Math.round((Number($('#clCost').value.replace(/[$,]/g, '')) || 0) * 100) / 100 || null, note: $('#clNote').value.trim() };
  if (id) await S.db.doc('carlog/' + id).set(d); else await S.db.collection('carlog').add(d);
  if (d.miles && d.miles > (Number(S.car.miles) || 0)) await S.db.doc('meta/car').set({ miles: d.miles }, { merge: true });
  closeSheet(); toast('Saved');
}

/* ----- Weekend ----- */
function nextWeekend() {
  const d = new Date(todayISO() + 'T12:00'), dow = d.getDay();
  const iso = x => x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  const plus = n => { const x = new Date(d); x.setDate(d.getDate() + n); return iso(x); };
  return dow === 0 ? [plus(0), plus(6)] : [plus(6 - dow), plus(7 - dow)]; // on Sunday: today, then next Saturday
}
function loadWeather() {
  if (S.wx) return; S.wx = 'loading';
  fetch(`https://api.open-meteo.com/v1/forecast?latitude=${CHA.lat}&longitude=${CHA.lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=10`)
    .then(r => r.json()).then(j => { S.wx = {}; j.daily.time.forEach((t, i) => S.wx[t] = { hi: Math.round(j.daily.temperature_2m_max[i]), lo: Math.round(j.daily.temperature_2m_min[i]), rain: j.daily.precipitation_probability_max[i] }); if (S.tab === 'city') renderSoft(); })
    .catch(() => { S.wx = {}; });
}
function weekendHTML() {
  loadWeather();
  const days = nextWeekend(), want = S.places.filter(p => (p.status || 'want') === 'want');
  let h = `<div class="wk">${days.map(d => {
    const w = S.wx && S.wx[d], planned = S.places.filter(p => p.planDate === d);
    return `<div class="card wkday"><div class="chead"><h3>${new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h3>${w ? `<span class="meta num">${w.hi}°/${w.lo}°${w.rain >= 30 ? ' · ' + w.rain + '% rain' : ''}</span>` : ''}</div>
      ${planned.map(p => `<div class="trow"><span class="pdot"></span><span>${esc(p.name)}</span><button class="tx" data-action="wk-unplan" data-id="${esc(p.id)}" aria-label="Unplan">${ic('x')}</button></div>`).join('') || '<div class="tempty">Nothing planned.</div>'}</div>`;
  }).join('')}</div><p class="hint">Forecast is for Chattanooga.</p>`;
  const pool = want.filter(p => !days.includes(p.planDate));
  if (pool.length) {
    const outdoorsFirst = S.wx && days.some(d => S.wx[d] && S.wx[d].rain < 30 && S.wx[d].hi >= 50);
    const picks = pool.slice().sort((a, b) => outdoorsFirst ? (b.cat === 'Outdoors' || b.cat === 'Climbing') - (a.cat === 'Outdoors' || a.cat === 'Climbing') : 0).slice(0, 6);
    h += `<div class="ghead">Ideas from your list</div><div class="card">${picks.map(p => `<div class="trow"><span class="bname"><b>${esc(p.name)}</b><small>${esc(p.cat || '')}</small></span>${days.map((d, i) => `<button class="btn sec sm" data-action="wk-plan" data-id="${esc(p.id)}" data-d="${d}">${new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'short' })}</button>`).join('')}</div>`).join('')}</div>`;
  } else h += `<div class="card"><div class="tempty">Save places you want to try and they'll show up here as weekend ideas.</div></div>`;
  return h;
}

function cityHTML() {
  const v = S.cityView, tabs = [['places', 'Places'], ['weekend', 'Weekend'], ['people', 'People'], ['car', 'Car']];
  return `<div class="seg" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button data-action="city-view" data-v="${k}" class="${v === k ? 'on' : ''}">${l}</button>`).join('')}</div>`
    + (v === 'places' ? placesHTML() : v === 'weekend' ? weekendHTML() : v === 'people' ? peopleHTML() : carHTML());
}

document.addEventListener('input', ev => {
  if (ev.target.id !== 'peopleQ') return; S.peopleQ = ev.target.value;
  const pos = ev.target.selectionStart; render(); const i = $('#peopleQ'); if (i) { i.focus(); i.setSelectionRange(pos, pos); }
});
document.addEventListener('click', ev => {
  const st = ev.target.closest('[data-plst]'); if (st) { document.querySelectorAll('[data-plst]').forEach(b => b.classList.toggle('on', b === st)); $('#plRateF').hidden = st.dataset.plst !== 'been'; return; }
  const rt = ev.target.closest('[data-plrate]'); if (rt) { const n = +rt.dataset.plrate; document.querySelectorAll('[data-plrate]').forEach(b => b.classList.toggle('on', +b.dataset.plrate <= n)); return; }
  const ck = ev.target.closest('[data-clkind]'); if (ck) { document.querySelectorAll('[data-clkind]').forEach(b => b.classList.toggle('on', b === ck)); return; }
  const t = ev.target.closest('[data-action]'); if (!t) return;
  const a = t.dataset.action, id = t.dataset.id, err = e => handleWriteError(e);
  const armed = () => { if (t.dataset.armed) return true; t.dataset.armed = '1'; t.textContent = 'Tap again to delete'; return false; };
  if (a === 'city-view') { S.cityView = t.dataset.v; render(); }
  else if (a === 'pl-f') { S.placeFilter = t.dataset.v; render(); }
  else if (a === 'pl-c') { S.placeCat = t.dataset.v; render(); }
  else if (a === 'place') openPlace(S.places.find(p => p.id === id));
  else if (a === 'place-new') openPlace(null);
  else if (a === 'place-save') savePlace(id).catch(err);
  else if (a === 'place-del2') { if (armed()) S.db.doc('places/' + id).delete().then(() => { closeSheet(); toast('Deleted'); }).catch(err); }
  else if (a === 'contact') openContact(S.contacts.find(c => c.id === id));
  else if (a === 'contact-new') openContact(null);
  else if (a === 'contact-save') saveContact(id).catch(err);
  else if (a === 'contact-del') { if (armed()) S.db.doc('contacts/' + id).delete().then(() => { closeSheet(); toast('Deleted'); }).catch(err); }
  else if (a === 'car-edit') openCar();
  else if (a === 'car-save') {
    const n = v => Math.round(Number(String(v).replace(/,/g, '')) || 0) || null;
    S.db.doc('meta/car').set({ name: $('#crName').value.trim(), miles: n($('#crMiles').value), oilEvery: n($('#crOil').value) || 5000, regDue: $('#crReg').value || null, insDue: $('#crIns').value || null }, { merge: true }).then(() => { closeSheet(); toast('Saved'); }).catch(err);
  }
  else if (a === 'carlog') openCarLog(S.carlog.find(l => l.id === id));
  else if (a === 'carlog-new') openCarLog(null);
  else if (a === 'carlog-save') saveCarLog(id).catch(err);
  else if (a === 'carlog-del') { if (armed()) S.db.doc('carlog/' + id).delete().then(() => { closeSheet(); toast('Deleted'); }).catch(err); }
  else if (a === 'wk-plan') S.db.doc('places/' + id).set({ planDate: t.dataset.d }, { merge: true }).catch(err);
  else if (a === 'wk-unplan') S.db.doc('places/' + id).set({ planDate: null }, { merge: true }).catch(err);
});
// The car reminder on Today opens City on the Car tab (runs before the tab switch renders).
document.addEventListener('click', ev => { if (ev.target.closest('[data-car]')) S.cityView = 'car'; }, true);
