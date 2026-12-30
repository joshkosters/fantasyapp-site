"""Builds site/mybudget/ (Josh's solo budget, NASA-core look) from site/budget/index.html.
Rerun after changing the shared budget app so both stay in sync: python3 tools/make_mybudget.py"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'site'
src = (ROOT / 'budget/index.html').read_text()
out_dir = ROOT / 'mybudget'
out_dir.mkdir(exist_ok=True)


def sub(old, new, s, count=1):
    assert old in s, f'not found: {old[:60]}'
    return s.replace(old, new) if count == 0 else s.replace(old, new, count)


h = src
# Misc auto top-up keeps "Not budgeted" at $0, so that tile only shows when the plan is off.
h = sub("  h += statCard(ltb >= 0 ? 'Not budgeted'", "  if (ltb) h += statCard(ltb >= 0 ? 'Not budgeted'", h)
# --- solo: own data subtree, only Josh, no grocery list, no "who is it for" ---
h = sub("const ALLOWED = { 'joshkosters@gmail.com': 'Josh', 'tlturner9@gmail.com': 'T' };",
        "const ALLOWED = { 'joshkosters@gmail.com': 'Josh' };", h)
h = sub("const FOR_OPTS = () => [['shared', 'Shared'], ...Object.keys(ALLOWED).map(em => [em, firstName(em)])];",
        "const FOR_OPTS = () => [];", h)
h = sub("<div class=\"field\"><span>Who is it for?</span>${forChips(exp ? forOf(exp) : 'shared', 'data-for')}</div>", "", h)
h = sub("${forChips((S.ibFor || {})[it.id] || 'shared', 'data-ibfor')}", "", h)
h = sub("${esc(e.note ? ln + ' \\u00b7 ' + p.name : p.name)}", "${esc(e.note ? ln : '')}", h)
h = sub("${S.isOwner ? `<button class=\"btn ${src ? 'sec' : ''} block\" data-action=\"settings\">Import from the claude.ai version</button>` : ''}", "", h)
h = h.replace("${S.isOwner ? `<div style=\"margin-top:14px;padding:14px;background:var(--bg);border-radius:16px\"><b style=\"color:var(--ink)\">Import from claude.ai</b>", "${false ? `<div><b>Import from claude.ai</b>", 1)
h = sub(", ['list', 'List', 'cart']", "", h)
h = sub("  if (location.hash === '#list') S.tab = 'list';\n", "", h)
h = re.sub(r"  db\.collection\('grocery'\)\.onSnapshot.*\n  db\.doc\('meta/grocery'\)\.onSnapshot.*\n", "", h)
# Every read/write goes under mybudget/josh/ so it never mixes with the shared budget.
h = sub("const db = firebase.firestore(); S.db = db;",
        "const rawDb = firebase.firestore(); const P = 'mybudget/josh/';\n"
        "  const db = { collection: c => rawDb.collection(P + c), doc: p => rawDb.doc(P + p), batch: () => rawDb.batch() }; S.db = db;", h)
h = sub("db.enablePersistence && db.enablePersistence(", "rawDb.enablePersistence && rawDb.enablePersistence(", h)
# Solo-only rule: income that isn't budgeted lands in the Misc > Misc line automatically.
# S.months gets the topped-up plan (what every screen reads); the plan editor and
# "copy last month" read S.rawMonths so the top-up is never saved into the plan itself.
h = sub("    S.months = next; S.monthsLoaded = true;",
        "    S.rawMonths = next; S.months = Object.fromEntries(Object.entries(next).map(([k, v]) => [k, withMisc(v)])); S.monthsLoaded = true;", h)
h = sub("function monthNumbers(", """const isMisc = l => (l.group || '').trim().toLowerCase() === 'misc' && (l.name || '').trim().toLowerCase() === 'misc';
const MISC_LINE = () => ({ id: 'misc', group: 'Misc', name: 'Misc', planned: 0 });
function withMisc(md) {
  const lines = (md.lines || []).map(l => ({ ...l }));
  let misc = lines.find(isMisc); if (!misc) lines.push(misc = MISC_LINE());
  const left = sumC(md.income || [], x => x.planned) - sumC(lines, x => x.planned);
  if (left > 0) { misc.planned = (cents(misc.planned) + left) / 100; misc.autoAdd = left / 100; }
  return { ...md, lines };
}
function monthNumbers(""", h)
h = sub("if (!S.draft) { S.draft = { income: clone(md.income || []), lines: clone(md.lines || []) };",
        "if (!S.draft) { const raw = S.rawMonths[S.cur] || md; S.draft = { income: clone(raw.income || []), lines: clone(raw.lines || []) }; if (!S.draft.lines.some(isMisc)) S.draft.lines.push(MISC_LINE());", h)
h = sub("const src = from ? S.months[from] : null;", "const src = from ? S.rawMonths[from] : null;", h)
h = sub("const S = {\n", "const S = {\n  rawMonths: {},\n", h)
h = sub("${l.fixed ? '<i class=\"tag\" style=\"background:#eef1ea;color:var(--muted)\">BILL</i>' : ''}",
        "${l.fixed ? '<i class=\"tag\" style=\"background:#eef1ea;color:var(--muted)\">BILL</i>' : ''}${l.autoAdd ? `<i class=\"tag\" style=\"background:var(--green)\">+${fmt0(l.autoAdd * 100)} AUTO</i>` : ''}", h)
# --- Hub (phase 1): home screen + quick capture + tasks + bills calendar ---
h = sub("const TABS = [['budget', 'Budget', 'grid'],", "const TABS = [['home', 'Hub', 'home'], ['budget', 'Budget', 'grid'],", h)
h = sub("const TITLES = { budget: 'Budget',", "const TITLES = { home: 'Today', bills: 'Bills', move: 'Move', money: 'Money', city: 'City', docs: 'Documents', debrief: 'Sunday debrief', status: 'Status', widget: 'Widget', budget: 'Budget',", h)
h = sub("  tab: 'budget', draft:", "  tab: 'home', draft:", h)
h = sub("  if (S.tab === 'inbox') { main.innerHTML = inboxHTML(); return; }",
        "  if (S.tab === 'inbox') { main.innerHTML = inboxHTML(); return; }\n  if (S.tab === 'home') { main.innerHTML = hubHTML(); return; }\n  if (S.tab === 'bills') { main.innerHTML = billsHTML(); return; }\n  if (S.tab === 'move') { main.innerHTML = moveHTML(); return; }\n  if (S.tab === 'money') { main.innerHTML = moneyHTML(); return; }\n  if (S.tab === 'city') { main.innerHTML = cityHTML(); return; }\n  if (S.tab === 'docs') { main.innerHTML = docsHTML(); return; }\n  if (S.tab === 'debrief') { main.innerHTML = debriefHTML(); return; }\n  if (S.tab === 'status') { main.innerHTML = statusHTML(); return; }\n  if (S.tab === 'widget') { main.innerHTML = widgetHTML(); return; }", h)
h = sub("  renderBanner(); renderMain(); renderChrome();\n}", "  renderBanner(); renderMain(); renderChrome();\n  document.body.classList.toggle('status-mode', S.tab === 'status'); rollNumbers(); queueWidget();\n}", h)
h = sub("  db.doc('meta/rules').onSnapshot(", "  hubListen(db, fail); moveListen(db, fail); moneyListen(db, fail); cityListen(db, fail); extrasListen(db, fail); widgetListen(db, fail); pushState();\n  db.doc('meta/rules').onSnapshot(", h)
HUB = (pathlib.Path(__file__).parent / 'mybudget_hub.js').read_text() + '\n' + (pathlib.Path(__file__).parent / 'mybudget_move.js').read_text() + '\n' + (pathlib.Path(__file__).parent / 'mybudget_money.js').read_text() + '\n' + (pathlib.Path(__file__).parent / 'mybudget_city.js').read_text() + '\n' + (pathlib.Path(__file__).parent / 'mybudget_extras.js').read_text() + '\n' + (pathlib.Path(__file__).parent / 'mybudget_widget.js').read_text()
h = sub("\ninit();\n</script>", "\n" + HUB + "\ninit();\n</script>", h)
h = h.replace('Our Budget', 'My Budget')
h = sub('<meta name="apple-mobile-web-app-title" content="Budget">', '<meta name="apple-mobile-web-app-title" content="My Budget">', h)

# --- NASA-core palette for colors hard-coded in JS/SVG ---
COLORS = {
    '#1f4d22': '#151515', '#163817': '#141414', '#2e6b2f': '#ff4f12', '#5fa463': '#ff4f12',
    '#a8e063': '#8c8c86', '#eef8e0': '#e6e6e2', '#eaf7d8': '#ffe2d4', '#e4e9e0': '#cfcfca',
    '#eef1ea': '#e2e2de', '#edf1ea': '#e2e2de', '#d6dfd0': '#bdbdb7', '#c9d3c4': '#bdbdb7',
    '#6f7d71': '#77776f', '#e5484d': '#d7261e', '#5b4bd6': '#141414', '#e5e1ff': '#dcdcd7',
    '#f2b84b': '#ffb000', '#c47f00': '#b87800', '#fdecc8': '#f6e7c4',
}
css_end = h.index('</style>')
js = h[css_end:]
for a, b in COLORS.items():
    js = js.replace(a, b)
js = re.sub(r"const PAL = \[.*?\];",
            "const PAL = ['#ff4f12','#1a1a1a','#9a9a94','#ff9a5c','#4a4a46','#c9c9c3','#3b6fd6','#ffb000',"
            "'#6b6b66','#c9401a','#7a8b99','#b5b5ae','#333330','#ffc7a8','#5c5c57'];", js, count=1)
h = h[:css_end] + js
h = sub('content="#1f4d22"', 'content="#151515"', h)

# --- fonts + theme layer on top of the original stylesheet ---
h = re.sub(r'<link href="https://fonts.googleapis.com/css2\?family=Plus\+Jakarta\+Sans[^"]*" rel="stylesheet">',
           '<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700'
           '&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">', h)
THEME = (pathlib.Path(__file__).parent / 'mybudget_theme.css').read_text()
h = sub('</style>', THEME + '\n</style>', h)

(out_dir / 'index.html').write_text(h)

man = json.loads((ROOT / 'budget/manifest.webmanifest').read_text())
man.update(name='My Budget', short_name='My Budget', start_url='/mybudget/', scope='/mybudget/',
           background_color='#151515', theme_color='#151515')
man['shortcuts'] = [
    {'name': 'Add expense', 'url': '/mybudget/?do=expense', 'icons': [{'src': 'icon-192.png', 'sizes': '192x192'}]},
    {'name': 'Add task', 'url': '/mybudget/?do=task', 'icons': [{'src': 'icon-192.png', 'sizes': '192x192'}]},
    {'name': 'Move', 'url': '/mybudget/?do=move', 'icons': [{'src': 'icon-192.png', 'sizes': '192x192'}]},
    {'name': 'Debrief', 'url': '/mybudget/?do=debrief', 'icons': [{'src': 'icon-192.png', 'sizes': '192x192'}]},
    {'name': 'Bills', 'url': '/mybudget/?do=bills', 'icons': [{'src': 'icon-192.png', 'sizes': '192x192'}]}]
man['share_target'] = {'action': '/mybudget/', 'method': 'GET', 'params': {'title': 'title', 'text': 'text', 'url': 'url'}}
(out_dir / 'manifest.webmanifest').write_text(json.dumps(man, indent=2))

# self-check: nothing left that reaches the shared budget's data or the partner account
assert 'tlturner9' not in h.split('async function importData')[0]
assert "firebase.firestore();" in h and "rawDb.collection(P + c)" in h
assert not re.search(r"\brawDb\.(collection|doc)\('", h)
print('wrote', out_dir / 'index.html', len(h))
