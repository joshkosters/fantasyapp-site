/* ---------- Phase 5 (solo app): documents, reminders (push), Sunday debrief, status screen, feel ---------- */
ICONS.doc = '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>';
ICONS.bolt = '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>';
Object.assign(S, { docs: [], pushOn: false, pushBusy: false });

function extrasListen(db, fail) {
  db.collection('docs').onSnapshot(s => { S.docs = s.docs.map(d => ({ id: d.id, ...d.data() })); renderSoft(); scheduleAlerts(); }, fail);
  // Reschedule reminders whenever the data they come from settles.
  setTimeout(scheduleAlerts, 4000);
}

/* ----- Documents ----- */
const DOC_KINDS = ['ID', 'Lease', 'Insurance', 'Car', 'Medical', 'Warranty', 'Other'];
function docsHTML() {
  const list = S.docs.slice().sort((a, b) => (a.expires || '9999').localeCompare(b.expires || '9999'));
  let h = `<p class="hint">Photos are stored in your private database, only readable by your account. Skip anything you’d rather not keep online, like full ID numbers.</p>`;
  h += `<div class="card">${list.map(d => { const left = daysUntil(d.expires);
    return `<button class="brow" data-action="doc" data-id="${esc(d.id)}"><span class="bday">${d.img ? `<img src="${d.img}" alt="">` : ic('doc')}</span><span class="bname"><b>${esc(d.name)}</b><small>${esc(d.kind || '')}${d.expires ? ' · expires ' + esc(shortDate(d.expires)) + ' ' + d.expires.slice(0, 4) : ''}</small></span>${left != null && left <= 30 ? `<i class="tag" style="background:${left < 0 ? 'var(--red)' : 'var(--green)'};color:#fff">${left < 0 ? 'EXPIRED' : left + 'D'}</i>` : ''}</button>`; }).join('') || '<div class="tempty">Add your lease, insurance cards, registration and anything else with a renewal date.</div>'}</div>`;
  return h + `<button class="btn sec block" data-action="doc-new" style="margin-bottom:20px">+ Add document</button>`;
}
function openDoc(d) {
  openSheet(`<h2>${d ? esc(d.name) : 'New document'}</h2>
    ${d?.img ? `<img class="docimg" src="${d.img}" alt="${esc(d.name)}">` : ''}
    <label class="field"><span>Name</span><input id="dcName" value="${esc(d?.name || '')}" placeholder="Renters insurance card"></label>
    <label class="field"><span>Type</span><select id="dcKind">${DOC_KINDS.map(k => `<option ${d?.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <label class="field"><span>Expires or renews (optional)</span><input id="dcExp" type="date" value="${esc(d?.expires || '')}"></label>
    <label class="field"><span>Note</span><input id="dcNote" value="${esc(d?.note || '')}" placeholder="Policy through State Farm, agent Dana"></label>
    <label class="field"><span>${d?.img ? 'Replace photo' : 'Photo (optional)'}</span><input id="dcImg" type="file" accept="image/*"></label>
    <div class="stack"><button class="btn block" data-action="doc-save" data-id="${esc(d?.id || '')}">Save</button>${d ? `<button class="btn sec block" data-action="doc-del" data-id="${esc(d.id)}">Delete</button>` : ''}</div>`);
}
// Shrink a photo so it fits comfortably in one Firestore document (1 MB limit).
async function shrinkImage(file) {
  const img = await createImageBitmap(file), max = 1280, k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  for (const q of [.7, .55, .4, .3]) { const u = c.toDataURL('image/jpeg', q); if (u.length < 700000) return u; }
  throw new Error('Photo too large');
}
async function saveDoc(id) {
  const f = $('#dcImg').files[0], d = { name: $('#dcName').value.trim() || 'Document', kind: $('#dcKind').value, expires: $('#dcExp').value || null, note: $('#dcNote').value.trim() };
  if (f) { toast('Saving photo…'); d.img = await shrinkImage(f); }
  if (id) await S.db.doc('docs/' + id).set(d, { merge: true }); else await S.db.collection('docs').add({ ...d, createdAt: Date.now() });
  closeSheet(); toast('Saved');
}

/* ----- Reminders ----- */
// Alert text never leaves the phone: the app caches it for the service worker, and the server only learns *when*
// to send an empty push (VAPID-signed, so only this app's server can send one).
function at9(iso, minusDays = 0) { const d = new Date(iso + 'T09:00'); d.setDate(d.getDate() - minusDays); return d.getTime(); }
function alertsAhead() {
  const now = Date.now(), horizon = now + 21 * 864e5, out = [];
  const add = (id, at, title, body, go) => { if (at > now - 36e5 && at < horizon) out.push({ id, at, title, body, go }); };
  const months = [S.cur, monthOf(todayISO())].filter((m, i, a) => a.indexOf(m) === i);
  const nm = (() => { const d = new Date(todayISO() + 'T12:00'); d.setMonth(d.getMonth() + 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); })();
  for (const m of [...months, nm]) {
    if (!S.months[m]) continue;
    for (const b of billsFor(m)) if (b.day && !b.paid) {
      const due = m + '-' + pad(Math.min(b.day, daysIn(m)));
      add('bill-' + b.l.id + '-' + m, at9(due, 1), `${b.l.name} due tomorrow`, `${fmt(b.pl - b.sp)} · ${shortDate(due)}`, 'bills');
    }
  }
  for (const [k, l] of [['regDue', 'Car registration'], ['insDue', 'Car insurance renewal']]) if (S.car[k]) for (const n of [7, 1])
    add(`car-${k}-${n}`, at9(S.car[k], n), `${l} in ${n} day${n > 1 ? 's' : ''}`, shortDate(S.car[k]), 'city');
  for (const d of S.docs) if (d.expires) for (const n of [30, 7])
    add(`doc-${d.id}-${n}`, at9(d.expires, n), `${d.name} expires in ${n} days`, shortDate(d.expires), 'docs');
  if (S.move.date) for (const n of [30, 7, 1]) add('move-' + n, at9(S.move.date, n), `${n} day${n > 1 ? 's' : ''} to Chattanooga`, `${S.mtasks.filter(t => !t.done).length} checklist items left`, 'move');
  const d = new Date(todayISO() + 'T09:00'); d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  for (let i = 0; i < 3; i++) { const x = new Date(d); x.setDate(d.getDate() + 7 * i); add('debrief-' + x.toISOString().slice(0, 10), x.getTime(), 'Sunday debrief', 'Your week in review is ready', 'debrief'); }
  return out.sort((a, b) => a.at - b.at);
}
let lastQ = '';
async function scheduleAlerts() {
  if (!S.monthsLoaded || !S.db) return;
  const list = alertsAhead();
  try { const c = await caches.open('mybudget-alerts'); await c.put('/mybudget/alerts.json', new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json' } })); } catch (e) {}
  if (!S.pushOn) return;
  const times = [...new Set(list.map(a => a.at))], key = times.join(',');
  if (key === lastQ) return; lastQ = key;
  try { await firebase.firestore().doc('mybudget_push/josh').set({ times }, { merge: true }); } catch (e) {}
}
const b64uToU8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function pushState() {
  try { const reg = await navigator.serviceWorker.getRegistration('/mybudget/'); const sub = reg && await reg.pushManager.getSubscription(); S.pushOn = !!sub; } catch (e) { S.pushOn = false; }
  renderSoft(); scheduleAlerts();
}
async function enablePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) { toast('This browser can’t do notifications'); return; }
  S.pushBusy = true; render();
  try {
    // Ask first, straight from the tap: Chrome may refuse a prompt that comes after a network wait.
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast(perm === 'denied' ? 'Notifications are blocked for this site in Chrome' : 'Tap Allow when Chrome asks'); return; }
    const { publicKey } = await (await fetch('/api/notify')).json(); if (!publicKey) throw new Error('not configured');
    const reg = await navigator.serviceWorker.register('/mybudget/sw.js', { scope: '/mybudget/' }); await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToU8(publicKey) });
    const ref = firebase.firestore().doc('mybudget_push/josh'), snap = await ref.get(), j = sub.toJSON();
    const subs = ((snap.exists && snap.data().subs) || []).filter(s => s.endpoint !== j.endpoint).concat([{ endpoint: j.endpoint }]);
    await ref.set({ subs }, { merge: true });
    S.pushOn = true; lastQ = ''; await scheduleAlerts(); toast('Reminders on');
  } catch (e) { toast('Couldn’t turn on reminders'); console.error(e); }
  finally { S.pushBusy = false; render(); }
}
function pushCardHTML() {
  if (S.pushOn || !('PushManager' in window) || (window.Notification && Notification.permission === 'denied')) return '';
  return `<button class="notice" data-action="push-on" ${S.pushBusy ? 'disabled' : ''}><span class="ico">${ic('bell')}</span><span>Turn on reminders<small>Bills, car, documents, move and your Sunday debrief</small></span><span class="go">${S.pushBusy ? '…' : 'On'}</span></button>`;
}

/* ----- Sunday debrief ----- */
function debriefHTML() {
  const end = new Date(todayISO() + 'T23:59'), start = new Date(end); start.setDate(end.getDate() - 6); start.setHours(0, 0, 0, 0);
  const pstart = new Date(start); pstart.setDate(start.getDate() - 7);
  const iso = x => x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  const inR = (e, a, b) => (e.date || '') >= iso(a) && (e.date || '') <= iso(b);
  const wk = S.allExp.filter(e => inR(e, start, end)), prevEnd = new Date(start); prevEnd.setDate(start.getDate() - 1);
  const spent = wk.reduce((a, e) => a + cents(e.amount), 0), prev = S.allExp.filter(e => inR(e, pstart, prevEnd)).reduce((a, e) => a + cents(e.amount), 0);
  const byLine = {}; wk.forEach(e => { const n = (lineMap(S.months[e.month])[e.lineId] || {}).name || 'Other'; byLine[n] = (byLine[n] || 0) + cents(e.amount); });
  const done = S.tasks.filter(t => t.done && t.doneAt >= start.getTime()).length;
  const td = +todayISO().slice(8), due = monthDoc() ? billsFor().filter(b => !b.paid && b.day && b.day >= td && b.day <= td + 7) : [];
  const n = monthNumbers(), left = n ? n.avail - n.spent : 0, daysLeft = daysIn(S.cur) - td + 1;
  const idea = S.places.filter(p => (p.status || 'want') === 'want')[0];
  const subsNew = typeof findSubs === 'function' ? findSubs().filter(s => s.isNew || s.up) : [];
  let h = `<div class="cdown" style="cursor:default"><span class="cdl">WEEK OF ${esc(shortDate(iso(start)).toUpperCase())}</span><b class="num">${fmt0(spent)}</b><span class="cds">spent${prev ? ' · ' + (spent <= prev ? fmt0(prev - spent) + ' less' : fmt0(spent - prev) + ' more') + ' than last week' : ''}</span>${ic('pie')}</div>`;
  h += `<div class="stats"><div class="stat"><div class="k">Left this month</div><div class="v num">${fmt0(left)}</div></div><div class="stat"><div class="k">Per day left</div><div class="v num">${fmt0(Math.max(0, left) / Math.max(1, daysLeft))}</div></div></div>`;
  const top = Object.entries(byLine).sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (top.length) h += `<div class="ghead">Where it went</div><div class="card">${top.map(([k, v]) => `<div class="trow"><span>${esc(k)}</span><b class="num">${fmt(v)}</b></div>`).join('')}</div>`;
  h += `<div class="ghead">Coming up</div><div class="card">${due.map(b => `<div class="trow"><span class="bday num" style="width:32px;height:32px;font-size:12px">${pad(b.day)}</span><span>${esc(b.l.name)}</span><b class="num">${fmt(b.pl - b.sp)}</b></div>`).join('') || '<div class="tempty">No bills due in the next 7 days.</div>'}</div>`;
  h += `<div class="ghead">This week</div><div class="card"><div class="trow"><span>Tasks done</span><b class="num">${done}</b></div><div class="trow"><span>Still open</span><b class="num">${S.tasks.filter(t => !t.done).length}</b></div>${S.move.date ? `<div class="trow"><span>Days to the move</span><b class="num">${daysUntil(S.move.date)}</b></div>` : ''}</div>`;
  if (subsNew.length) h += `<div class="ghead">Subscriptions to check</div><div class="card">${subsNew.map(s => `<div class="trow"><span>${esc(s.name)}</span><span class="muted">${s.up ? '+' + fmt(s.up) : 'new'}</span><b class="num">${fmt(s.monthly)}</b></div>`).join('')}</div>`;
  if (idea) h += `<div class="ghead">Try this weekend</div><button class="card brow" data-tab="city" style="padding:14px 16px"><span class="pdot"></span><span class="bname"><b>${esc(idea.name)}</b><small>${esc(idea.cat || '')}</small></span></button>`;
  return h + '<div style="height:20px"></div>';
}

/* ----- Status screen (?view=status), for a wide secondary display ----- */
function statusHTML() {
  const now = new Date(), n = monthNumbers(), left = n ? n.avail - n.spent : 0, td = +todayISO().slice(8);
  const bills = monthDoc() ? billsFor().filter(b => !b.paid && b.day && b.day >= td).slice(0, 3) : [];
  const tasks = S.tasks.filter(t => !t.done).slice(0, 4), mv = daysUntil(S.move.date), car = carStatus().alerts[0], w = S.wx && S.wx[todayISO()];
  loadWeather();
  return `<div class="sts" data-tab="home">
    <div class="sp"><span class="cdl">${esc(now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase())}</span><b class="num">${now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</b>${w ? `<span class="cds">CHATTANOOGA ${w.hi}°/${w.lo}°</span>` : ''}</div>
    <div class="sp"><span class="cdl">LEFT THIS MONTH</span><b class="num ${left < 0 ? 'neg' : ''}">${fmt0(left)}</b>${mv != null ? `<span class="cds">${mv > 0 ? 'T-MINUS ' + mv + ' DAYS' : 'IN CHATTANOOGA'}</span>` : ''}</div>
    <div class="sp sl"><span class="cdl">BILLS</span>${bills.map(b => `<div><span class="num">${pad(b.day)}</span>${esc(b.l.name)}<em class="num">${fmt0(b.pl - b.sp)}</em></div>`).join('') || '<div>All paid</div>'}${car ? `<div class="warn">${esc(car)}</div>` : ''}</div>
    <div class="sp sl"><span class="cdl">TASKS · ${S.tasks.filter(t => !t.done).length}</span>${tasks.map(t => `<div>${esc(t.text)}</div>`).join('') || '<div>Nothing open</div>'}</div></div>`;
}
setInterval(() => { if (S.tab === 'status' && !sheetOpen) render(); }, 30000);

/* ----- Feel: key-press vibration and rolling numbers ----- */
document.addEventListener('click', ev => { if (ev.target.closest('button, .brow') && navigator.vibrate) try { navigator.vibrate(8); } catch (e) {} }, true);
const rollSeen = {};
function rollNumbers() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('#main .stat .v.num, #main .cdown b.num').forEach((el, i) => {
    const key = (S.tab + '|' + (el.closest('.stat')?.querySelector('.k')?.textContent || 'big' + i)), txt = el.textContent;
    const m = txt.match(/-?[\d,]+(\.\d+)?/); if (!m) return;
    const to = parseFloat(m[0].replace(/,/g, '')), from = rollSeen[key]; rollSeen[key] = to;
    if (from === undefined ? to === 0 : from === to) return;
    const start = from === undefined ? 0 : from, dec = (m[1] || '').length - 1, t0 = performance.now(), dur = 450;
    const fmtN = v => (dec > 0 ? v.toFixed(dec) : Math.round(v).toString()).replace(/\B(?=(\d{3})+(?!\d))/g, m[0].includes(',') ? ',' : '');
    const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); if (!el.isConnected) return; el.textContent = txt.replace(m[0], fmtN(start + (to - start) * e)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-action]'); if (!t) return;
  const a = t.dataset.action, id = t.dataset.id, err = e => handleWriteError(e);
  if (a === 'doc') openDoc(S.docs.find(d => d.id === id));
  else if (a === 'doc-new') openDoc(null);
  else if (a === 'doc-save') saveDoc(id).catch(e => { if (e.message === 'Photo too large') toast('That photo is too large'); else err(e); });
  else if (a === 'doc-del') { if (t.dataset.armed) S.db.doc('docs/' + id).delete().then(() => { closeSheet(); toast('Deleted'); }).catch(err); else { t.dataset.armed = '1'; t.textContent = 'Tap again to delete'; } }
  else if (a === 'push-on') enablePush();
});
