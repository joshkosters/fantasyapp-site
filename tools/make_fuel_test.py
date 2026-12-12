"""fuelsrc/ is the source of Fuel. This builds site/fuel-test/ from it (fake in-browser database, no sign-in).
Run after any change:  python3 tools/make_fuel_test.py
Ship to T's real app:  python3 tools/make_fuel_test.py --ship   (also copies fuelsrc/ into site/fuel/)"""
import json, re, shutil
from pathlib import Path
root = Path(__file__).resolve().parent.parent
import sys
src, out = root / 'fuelsrc', root / 'site/fuel-test'
if '--ship' in sys.argv:
    for f in src.iterdir(): shutil.copy(f, root / 'site/fuel' / f.name)
    print('shipped fuelsrc -> site/fuel')
out.mkdir(exist_ok=True)
s = (src / 'index.html').read_text()
s, n = re.subn(r'<script src="https://www\.gstatic\.com/firebasejs/[^"]+"></script>\n?', '', s)
assert n == 3, n
shim = (root / 'tools/fuel_test_shim.js').read_text()
def rep(a, b):
    global s
    assert s.count(a) == 1, a
    s = s.replace(a, b)
rep('<title>Fuel</title>', f'<script>\n{shim}\n</script>\n<title>Fuel (test)</title>')
rep('S.canSync = S.isOwner;', 'S.canSync = false; // test: no Gmail/LMCU sync')
rep('<body>', '<body>\n<div style="position:sticky;top:0;z-index:50;background:#ffb547;color:#1d1b3a;font:700 12px/1.3 Outfit,system-ui,sans-serif;text-align:center;padding:calc(env(safe-area-inset-top) + 6px) 10px 6px">TEST COPY · sample data saved on this device only · <a href="#" onclick="if(confirm(\'Reset the test data?\'))fuelTestReset();return false" style="color:inherit">Reset</a></div>')
(out / 'index.html').write_text(s)
for f in [*src.glob('icon-*.png'), src / 'zxing.min.js']: shutil.copy(f, out / f.name)
m = json.loads((src / 'manifest.webmanifest').read_text())
m.update(name='Fuel (test)', short_name='Fuel test', start_url='/fuel-test/', scope='/fuel-test/')
for sc in m.get('shortcuts', []): sc['url'] = sc['url'].replace('/fuel/', '/fuel-test/')
(out / 'manifest.webmanifest').write_text(json.dumps(m, indent=2))
print('built', out)
