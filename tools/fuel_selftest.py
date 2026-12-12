"""Smoke test for Fuel, run against the test copy: python3 tools/fuel_selftest.py [shots_dir]
Serves site/ locally, checks the pure helpers, clicks through every tab, and screenshots each."""
import sys, threading, http.server, functools
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent / 'site'
shots = Path(sys.argv[1]) if len(sys.argv) > 1 else None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_port}/fuel-test/'
CHECKS = r"""() => {
  const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(m + ': got ' + JSON.stringify(a) + ' want ' + JSON.stringify(b)); };
  eq(parseAmount('1 1/3 cups dry'), { q: 4/3, u: 'cup', rest: 'dry' }, 'mixed fraction');
  eq(parseAmount('2 eggs'), { q: 2, u: 'each', rest: 'eggs' }, 'count');
  eq(parseAmount('to taste').q, null, 'no qty');
  eq(combineAmounts(['1/2 cup', '1 cup']), '1 1/2 cup', 'sum cups');
  eq(combineAmounts(['12 oz', '2/3 cup']), '12 oz + 2/3 cup', 'mixed units');
  eq(combineAmounts(['1/2', '1/4']), '3/4', 'each');
  eq(combineAmounts(['1 cup', '1/2 cup', '2 tbsp']), '1 2/3 cup', 'cups + tbsp');
  eq(combineAmounts(['1 tbsp', '1 tsp']), '1 1/3 tbsp', 'spoons');
  eq(splitLine('1/2 cup nonfat Greek yogurt'), ['Nonfat Greek yogurt', '1/2 cup'], 'split');
  eq(matches('Large eggs', 'egg'), true, 'eggs'); eq(matches('Liquid egg whites', 'egg'), false, 'whites are not eggs');
  // The estimator should land near the hand-checked macros of the built-in recipes.
  const off = MEALS.map(m => { const e = estimate(m.ing, m.sv); return [m.n, Math.abs(e.m[0] - m.m[0]) / m.m[0], e.miss]; });
  const bad = off.filter(x => x[1] > 0.25 || x[2].length); if (bad.length) throw new Error('estimate off: ' + JSON.stringify(bad));
  eq(runningOut().map(x => x.k).sort(), ['almond milk', 'egg'], 'running out');
  eq(useSoon().map(x => x.bk), ['spinach'], 'use soon');
  return off.map(x => x[0] + ' ' + Math.round(x[1] * 100) + '%').join(', ');
}"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto(url); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(700)
    print('estimates:', pg.evaluate(CHECKS))
    shot = lambda n: shots and pg.screenshot(path=str(shots / f'{n}.png'), full_page=True)
    for sec, tabs in [('budget', ['budget', 'expenses', 'list', 'report']), ('meals', ['meals', 'mplan', 'food', 'list']), ('fit', ['workout', 'routines', 'progress'])]:
        pg.click(f'[data-sec="{sec}"]'); pg.wait_for_timeout(250)
        for t in tabs:
            pg.click(f'#dock [data-tab="{t}"]'); pg.wait_for_timeout(250); shot(f'{sec}_{t}')
    # flows
    pg.click('[data-sec="meals"]'); pg.click('#dock [data-tab="meals"]'); pg.wait_for_timeout(200)
    pg.click('[data-action="meal-open"][data-id="r_demo"]'); pg.wait_for_timeout(400); shot('sheet_recipe')
    pg.click('[data-action="meal-fav"]'); pg.wait_for_timeout(200)
    assert pg.evaluate("S.prefs.fav.r_demo") is True
    pg.click('[data-action="prep-start"]'); pg.wait_for_timeout(300); pg.click('[data-action="prep-step"][data-k="1"]'); pg.wait_for_timeout(200); shot('prep')
    pg.click('[data-action="over-close"]')
    pg.click('#dock [data-tab="mplan"]'); pg.wait_for_timeout(200); pg.click('[data-action="plan-shop"]'); pg.wait_for_timeout(400); shot('shop')
    n0 = pg.evaluate('S.groc.length'); pg.click('[data-action="shop-add"]'); pg.wait_for_timeout(400)
    assert pg.evaluate('S.groc.length') > n0, 'shopping list added nothing'
    pg.click('#dock [data-tab="meals"]'); pg.wait_for_timeout(200); pg.click('[data-action="r-new"]'); pg.wait_for_timeout(300)
    pg.fill('#rName', 'Test bowl'); pg.fill('#rIng', '1 cup nonfat Greek yogurt\n1/2 cup blueberries\n2 tbsp mystery sauce'); pg.click('[data-action="r-est"]'); pg.wait_for_timeout(200); shot('recipe_editor')
    assert pg.evaluate("+$('#rM1').value") >= 25, 'protein estimate'
    pg.click('#rForm button[type="submit"]'); pg.wait_for_timeout(300)
    assert pg.evaluate("S.recipes.some(r => r.n === 'Test bowl')")
    pg.click('[data-sec="fit"]'); pg.click('#dock [data-tab="routines"]'); pg.wait_for_timeout(200)
    pg.click('[data-action="sess-start"]'); pg.wait_for_timeout(300)
    pg.fill('[data-sx="0"][data-sj="0"][data-f="w"]', '45'); pg.click('[data-action="set-done"][data-i="0"][data-j="0"]'); pg.wait_for_timeout(300); shot('session')
    assert pg.evaluate("!!S.timer && S.timer.label === 'Rest'"), 'rest timer'
    pg.click('[data-action="sess-finish"]'); pg.wait_for_timeout(400)
    assert pg.evaluate("(S.days[todayISO()].workouts || []).some(w => w.ex && w.ex[0].sets[0].w === 45)"), 'session saved'
    pg.click('#dock [data-tab="progress"]'); pg.wait_for_timeout(300); shot('progress_after')
    print('errors:', errs or 'none')
    assert not errs
    b.close()
print('fuel selftest passed')
