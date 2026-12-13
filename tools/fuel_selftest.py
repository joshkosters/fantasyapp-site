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
  eq(splitLine('1 (15 ounce) can black beans, drained and rinsed'), ['Black beans', '1 can, drained and rinsed'], 'site ingredient');
  eq(splitLine('½ cup salsa'), ['Salsa', '1/2 cup'], 'unicode fraction');
  eq(splitLine('1 ½ cups oats'), ['Oats', '1 1/2 cup'.replace('cup', 'cups')], 'mixed unicode');
  eq(splitLine('2-3 cloves garlic, minced'), ['Garlic', '2-3 cloves, minced'], 'range');
  eq(splitLine('Salt and pepper, to taste'), ['Salt and pepper', 'to taste'], 'to taste');
  eq(joinLine(['Black beans', '1 can, drained']), '1 can Black beans, drained', 'join back');
  eq(joinLine(['Salt and pepper', 'to taste']), 'Salt and pepper, to taste', 'join no qty');
  eq(estimate([['Black beans', '1 can, drained'], ['Salt and pepper', 'to taste'], ['Red lentil pasta', '2 oz']], 1).miss, [], 'estimate skips to-taste');
  const pr = parseRecipeText('Spicy Peanut Noodles\nServes 4\nTotal time: 25 minutes\n\nIngredients\n8 oz noodles\n- 2 tbsp powdered peanut butter\n1 cup shelled edamame\n\nInstructions\n1. Boil noodles.\n2) Whisk sauce.\nToss together.');
  eq([pr.n, pr.sv, pr.min, pr.ing, pr.st], ['Spicy Peanut Noodles', 4, 25, ['8 oz noodles', '2 tbsp powdered peanut butter', '1 cup shelled edamame'], ['Boil noodles.', 'Whisk sauce.', 'Toss together.']], 'paste with headings');
  const pr2 = parseRecipeText('Quick Oats\n1/2 cup oats\n1 cup almond milk\nSimmer 5 min, stirring.\nTop with berries.');
  eq([pr2.n, pr2.ing.length, pr2.st.length], ['Quick Oats', 2, 2], 'paste without headings');
  eq(parseRecipeText('X\nIngredients\n2 cups spinach\n½ cup feta').ing, ['2 cups spinach', '1/2 cup feta'], 'fraction keeps line break');
  const sn = '360 Checking...2573 360 Checking card transaction notice The following transaction was made using your 360 Checking card account...2573: Amount: $13.46 Date: December 13, 2026 Description: AMAZON MKTPLACE PMTS';
  const co = parseCapOne('$13.46--AMAZON MKTPLACE PMTS', sn);
  eq([co.amount, co.raw, co.label, co.deposit, co.posted, co.account], [13.46, 'AMAZON MKTPLACE PMTS', 'Amazon Mktplace Pmts', false, true, '360 Checking …2573'], 'capital one alert');
  eq(parseCapOne('$1,204.50--MEIJER # 123', sn).amount, 1204.5, 'capital one thousands');
  eq(parseCapOne('$13.46--AMAZON', 'Earn 2% cash back with Quicksilver'), null, 'capital one marketing ignored');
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
    # budget plan edits must save to the month (regression: a meal-planner function once shadowed savePlan)
    pg.click('[data-sec="budget"]'); pg.click('[data-action="settings"]'); pg.wait_for_timeout(300); pg.click('[data-action="open-plan"]'); pg.wait_for_timeout(400)
    pg.fill('.prow[data-kind="line"] .f-amt >> nth=0', '612'); pg.dispatch_event('.prow[data-kind="line"] .f-amt >> nth=0', 'input'); pg.wait_for_timeout(200)
    pg.click('[data-action="plan-save"]'); pg.wait_for_timeout(400)
    assert pg.evaluate("S.months[S.cur].lines[0].planned") == 612, 'budget plan did not save'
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
    pg.fill('#rImp', 'Peanut Tofu Bowl\nServes 2\nIngredients\n8 oz extra-firm tofu\n1 cup brown rice, cooked\n2 tbsp powdered peanut butter\nDirections\nBake tofu 20 min.\nServe over rice.'); pg.click('[data-action="r-import"]'); pg.wait_for_timeout(200)
    assert pg.evaluate("[$('#rName').value, $('#rSv').value, $('#rIng').value.split('\\n').length, +$('#rM1').value > 10]") == ['Peanut Tofu Bowl', '2', 3, True], 'paste fills the form'
    pg.fill('#rName', 'Test bowl'); pg.fill('#rSv', '1'); pg.fill('#rIng', '1 cup nonfat Greek yogurt\n1/2 cup blueberries\n2 tbsp mystery sauce'); pg.click('[data-action="r-est"]'); pg.wait_for_timeout(200); shot('recipe_editor')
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
