/* ---------- Home-screen widget feed (solo app) ----------
   The app writes a small, ready-to-show summary to mybudget_widget/<key>, where <key> is a long random secret.
   KWGT reads it through /api/mybudget-widget?k=<key>. Anyone with the link can read the summary, nothing else. */
ICONS.widget = '<rect x="4" y="5" width="16" height="10" rx="3"/><path d="M8 19h8"/>';
Object.assign(S, { widgetKey: null, widgetCopied: false });
let widgetLast = '', widgetTimer = null;

function widgetListen(db, fail) {
  db.doc('meta/widget').onSnapshot(s => { S.widgetKey = (s.exists && s.data().key) || null; renderSoft(); queueWidget(); }, fail);
}
const widgetUrl = () => S.widgetKey ? `${location.origin}/api/mybudget-widget?k=${S.widgetKey}` : '';

function widgetSummary() {
  const today = todayISO(), m = monthOf(today), td = +today.slice(8), n = S.months[m] ? monthNumbers(m) : null;
  const left = n ? n.avail - n.spent : 0, pct = n && n.avail > 0 ? Math.max(0, Math.min(100, Math.round(n.spent / n.avail * 100))) : 0;
  let bill = S.months[m] ? billsFor(m).find(b => !b.paid && b.day && b.day >= td) : null, billMonth = m;
  if (!bill) { // nothing left this month: first bill of next month, from its plan or this month's
    const d = new Date(today + 'T12:00'); d.setMonth(d.getMonth() + 1); const nm = d.getFullYear() + '-' + pad(d.getMonth() + 1);
    const src = S.months[nm] ? nm : m; bill = S.months[src] ? billsFor(src).filter(b => b.day)[0] : null; billMonth = nm;
    if (bill && src !== nm) bill = { ...bill, sp: 0 };
  }
  const billDate = bill ? new Date(billMonth + '-' + pad(Math.min(bill.day, daysIn(billMonth))) + 'T12:00') : null;
  const mv = daysUntil(S.move.date);
  return {
    left: n ? fmt0(left) : '--', leftPct: pct, over: left < 0,
    bill: bill ? bill.l.name : 'All paid', billAmt: bill ? fmt0(bill.pl - bill.sp) : '',
    billWhen: billDate ? billDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase() : '',
    move: mv == null ? '--' : String(Math.abs(mv)), moveLabel: mv == null ? 'set move date' : mv > 0 ? 'days to CHA' : mv === 0 ? 'move day' : 'days in CHA',
    tasks: String(S.tasks.filter(t => !t.done).length), inbox: String(S.inbox.length),
    updated: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
  };
}
function queueWidget() { clearTimeout(widgetTimer); widgetTimer = setTimeout(pushWidget, 2500); }
async function pushWidget() {
  if (!S.widgetKey || !S.monthsLoaded) return;
  const d = widgetSummary(), sig = JSON.stringify({ ...d, updated: '' });
  if (sig === widgetLast) return;
  try { await firebase.firestore().doc('mybudget_widget/' + S.widgetKey).set({ ...d, at: Date.now() }); widgetLast = sig; } catch (e) { console.error('widget feed', e); }
}
async function makeWidgetKey() {
  const key = [...crypto.getRandomValues(new Uint8Array(20))].map(b => b.toString(16).padStart(2, '0')).join('');
  const old = S.widgetKey;
  await S.db.doc('meta/widget').set({ key });
  if (old) try { await firebase.firestore().doc('mybudget_widget/' + old).delete(); } catch (e) {}
  widgetLast = ''; toast(old ? 'New link made. Update it in KWGT.' : 'Widget link ready');
}

function widgetHTML() {
  if (!S.widgetKey) return `<div class="card empty"><h3>Home-screen widget</h3>Make a private link that KWGT reads to show your budget, next bill and move countdown on your home screen.<div class="stack"><button class="btn block" data-action="widget-key">Make my widget link</button></div></div>`;
  const d = widgetSummary();
  return `<div class="ghead">Your widget link</div><div class="card">
      <p class="hint" style="margin-top:0">Paste this into KWGT. Anyone with it can see the numbers below, so keep it to yourself.</p>
      <div class="wurl num">${esc(widgetUrl())}</div>
      <div class="stack"><button class="btn block" data-action="widget-copy">${S.widgetCopied ? 'Copied' : 'Copy link'}</button><button class="btn sec block" data-action="widget-new">Make a new link (stops the old one)</button></div></div>
    <div class="ghead">What the widget gets</div><div class="card">
      ${[['Left this month', d.left + ' (' + d.leftPct + '% spent)'], ['Next bill', d.bill + (d.billAmt ? ' · ' + d.billAmt + ' · ' + d.billWhen : '')], ['Move', d.move + ' ' + d.moveLabel], ['Open tasks', d.tasks], ['Bank to file', d.inbox]].map(([k, v]) => `<div class="trow"><span style="flex:1;color:var(--muted)">${k}</span><b class="num" style="text-align:right">${esc(v)}</b></div>`).join('')}
    </div><p class="hint">It refreshes when you open My Budget and whenever these numbers change. KWGT checks the link every 15–30 minutes.</p>`;
}

document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-action]'); if (!t) return;
  const a = t.dataset.action, err = e => handleWriteError(e);
  if (a === 'widget-key') makeWidgetKey().catch(err);
  else if (a === 'widget-new') { if (t.dataset.armed) makeWidgetKey().catch(err); else { t.dataset.armed = '1'; t.textContent = 'Tap again: the old link stops working'; } }
  else if (a === 'widget-copy') navigator.clipboard.writeText(widgetUrl()).then(() => { S.widgetCopied = true; render(); setTimeout(() => { S.widgetCopied = false; renderSoft(); }, 2000); }).catch(() => toast('Couldn’t copy. Long-press the link instead.'));
});
