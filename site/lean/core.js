/* Lean: food, recipe and workout data plus the pure logic. No DOM here, so tools/lean_selftest.mjs can run it in Node. */

/* ---------- foods: [name, aisle, cal, protein, carbs, fat (per 100 g), {unit: grams}] ----------
   Approximate USDA-style values. First unit is the default when logging. Aisle '' = log only, never on the shopping list. */
const AISLES = ['Produce', 'Meat & seafood', 'Dairy & eggs', 'Bakery', 'Pantry', 'Frozen', 'Spices & oils', 'Other'];
const FOODS = {
  // meat & seafood (raw unless it says cooked)
  chxbreast: ['Chicken breast, raw', 'Meat & seafood', 120, 22.5, 0, 2.6, { lb: 453.6, oz: 28.35 }],
  chxthigh: ['Chicken thighs, boneless skinless, raw', 'Meat & seafood', 121, 19.7, 0, 4.1, { lb: 453.6, oz: 28.35 }],
  rotis: ['Rotisserie chicken breast, no skin', 'Meat & seafood', 148, 28, 0, 3.4, { oz: 28.35, cup: 140, lb: 453.6 }],
  turkey: ['Ground turkey, 93% lean, raw', 'Meat & seafood', 150, 18.7, 0, 8.3, { lb: 453.6, oz: 28.35 }],
  beef: ['Ground beef, 93% lean, raw', 'Meat & seafood', 152, 20.9, 0, 7, { lb: 453.6, oz: 28.35 }],
  sirloin: ['Top sirloin steak, trimmed, raw', 'Meat & seafood', 135, 22, 0, 4.7, { lb: 453.6, oz: 28.35 }],
  flank: ['Flank steak, raw', 'Meat & seafood', 155, 21.2, 0, 7.2, { lb: 453.6, oz: 28.35 }],
  pork: ['Pork tenderloin, raw', 'Meat & seafood', 109, 21, 0, 2.2, { lb: 453.6, oz: 28.35 }],
  salmon: ['Salmon fillet, raw', 'Meat & seafood', 208, 20.4, 0, 13.4, { oz: 28.35, lb: 453.6 }],
  shrimp: ['Shrimp, peeled, raw', 'Meat & seafood', 85, 20, 0, 0.5, { lb: 453.6, oz: 28.35 }],
  chxsaus: ['Chicken sausage, cooked', 'Meat & seafood', 165, 17, 3, 9, { link: 85, oz: 28.35 }],
  delituk: ['Deli turkey breast', 'Meat & seafood', 104, 17.5, 4, 1.8, { oz: 28.35, slice: 28 }],
  ham: ['Deli ham, lean', 'Meat & seafood', 107, 17, 3, 3, { oz: 28.35, slice: 28 }],
  jerky: ['Beef jerky', 'Pantry', 290, 35, 21, 6, { oz: 28.35 }],
  tuna: ['Tuna in water, drained', 'Pantry', 105, 23.5, 0, 0.9, { can: 113, oz: 28.35 }],
  // dairy & eggs
  egg: ['Eggs, large', 'Dairy & eggs', 143, 12.6, 0.7, 9.5, { each: 50 }],
  eggwhite: ['Liquid egg whites', 'Dairy & eggs', 52, 10.9, 0.7, 0.2, { cup: 243, tbsp: 15 }],
  yogurt: ['Plain nonfat Greek yogurt', 'Dairy & eggs', 59, 10.2, 3.6, 0.4, { cup: 227, tbsp: 15 }],
  cottage: ['Low-fat cottage cheese, 2%', 'Dairy & eggs', 82, 11, 4.3, 2.3, { cup: 226, tbsp: 14 }],
  cheddar: ['Shredded reduced-fat cheddar', 'Dairy & eggs', 290, 27, 4, 19, { cup: 113, tbsp: 7, oz: 28.35 }],
  mozz: ['Shredded part-skim mozzarella', 'Dairy & eggs', 280, 25, 5, 18, { cup: 113, tbsp: 7, oz: 28.35 }],
  feta: ['Crumbled feta', 'Dairy & eggs', 265, 14.2, 3.9, 21.5, { tbsp: 9, cup: 150, oz: 28.35 }],
  parm: ['Grated parmesan', 'Dairy & eggs', 420, 29, 14, 28, { tbsp: 5, cup: 80 }],
  milk: ['2% milk', 'Dairy & eggs', 50, 3.4, 4.8, 2, { cup: 244, tbsp: 15 }],
  almondmilk: ['Unsweetened almond milk', 'Dairy & eggs', 15, 0.6, 0.6, 1.2, { cup: 240 }],
  stringch: ['Light string cheese', 'Dairy & eggs', 214, 28, 3.5, 10, { stick: 24 }],
  // produce
  onion: ['Yellow onion', 'Produce', 40, 1.1, 9.3, 0.1, { each: 150, cup: 160 }],
  greenon: ['Green onions', 'Produce', 32, 1.8, 7.3, 0.2, { each: 15, cup: 100 }],
  pepper: ['Bell peppers', 'Produce', 28, 0.9, 6.4, 0.2, { each: 150, cup: 150 }],
  spinach: ['Baby spinach', 'Produce', 23, 2.9, 3.6, 0.4, { cup: 30, oz: 28.35 }],
  romaine: ['Romaine lettuce', 'Produce', 17, 1.2, 3.3, 0.3, { cup: 47, head: 600 }],
  tomato: ['Cherry tomatoes', 'Produce', 18, 0.9, 3.9, 0.2, { cup: 149 }],
  cucumber: ['Cucumber', 'Produce', 15, 0.7, 3.6, 0.1, { each: 300, cup: 119 }],
  broccoli: ['Broccoli florets', 'Produce', 34, 2.8, 6.6, 0.4, { cup: 91, lb: 453.6 }],
  asparagus: ['Asparagus', 'Produce', 20, 2.2, 3.9, 0.1, { lb: 453.6, oz: 28.35 }],
  greenbean: ['Green beans', 'Produce', 31, 1.8, 7, 0.2, { lb: 453.6, cup: 100 }],
  zucchini: ['Zucchini', 'Produce', 17, 1.2, 3.1, 0.3, { each: 200, cup: 124 }],
  potato: ['Baby potatoes', 'Produce', 77, 2, 17.5, 0.1, { lb: 453.6, oz: 28.35 }],
  sweetpot: ['Sweet potatoes', 'Produce', 86, 1.6, 20, 0.1, { each: 200, lb: 453.6 }],
  coleslaw: ['Coleslaw mix, 14 oz bag', 'Produce', 27, 1.3, 6, 0.1, { bag: 397, cup: 70 }],
  carrot: ['Carrots', 'Produce', 41, 0.9, 9.6, 0.2, { cup: 122, each: 61 }],
  celery: ['Celery', 'Produce', 14, 0.7, 3, 0.2, { stalk: 40, cup: 101 }],
  garlic: ['Garlic', 'Produce', 149, 6.4, 33, 0.5, { clove: 3 }],
  ginger: ['Fresh ginger', 'Produce', 80, 1.8, 18, 0.8, { tbsp: 6 }],
  lemon: ['Lemons', 'Produce', 29, 1.1, 9.3, 0.3, { each: 58 }],
  lime: ['Limes', 'Produce', 30, 0.7, 10.5, 0.2, { each: 67 }],
  avocado: ['Avocado', 'Produce', 160, 2, 8.5, 14.7, { each: 150, tbsp: 15 }],
  berries: ['Mixed berries', 'Produce', 50, 0.9, 12, 0.4, { cup: 145 }],
  banana: ['Bananas', 'Produce', 89, 1.1, 22.8, 0.3, { each: 118 }],
  apple: ['Apples', 'Produce', 52, 0.3, 13.8, 0.2, { each: 182 }],
  // bakery
  tortlow: ['High-fiber low-carb tortillas, 8 in', 'Bakery', 156, 11, 38, 5, { each: 45 }],
  corntort: ['Corn tortillas, 6 in', 'Bakery', 218, 5.7, 44.6, 2.9, { each: 26 }],
  bread: ['Whole wheat bread', 'Bakery', 247, 13, 41, 3.4, { slice: 38 }],
  naan: ['Naan flatbread', 'Bakery', 290, 9.6, 50, 5.7, { each: 90 }],
  // pantry
  brice: ['Brown rice, dry', 'Pantry', 367, 7.5, 76, 3.2, { cup: 185 }],
  rice: ['Jasmine rice, dry', 'Pantry', 360, 7, 79, 0.7, { cup: 185 }],
  pasta: ['Protein pasta, dry', 'Pantry', 357, 17.9, 67, 3, { oz: 28.35, box: 411 }],
  blackbean: ['Black beans, 15 oz can', 'Pantry', 91, 6, 16.6, 0.3, { can: 255, cup: 172 }],
  kidney: ['Kidney beans, 15 oz can', 'Pantry', 84, 5.2, 15, 0.6, { can: 255, cup: 177 }],
  dicedtom: ['Diced tomatoes, 14.5 oz can', 'Pantry', 20, 0.9, 4.5, 0.1, { can: 411 }],
  crushtom: ['Crushed tomatoes, 28 oz can', 'Pantry', 32, 1.6, 7.3, 0.3, { can: 794 }],
  marinara: ['Low-sugar marinara', 'Pantry', 50, 1.5, 7, 2, { cup: 250 }],
  salsa: ['Salsa', 'Pantry', 29, 1.5, 6.6, 0.2, { cup: 260, tbsp: 16 }],
  broth: ['Low-sodium chicken broth', 'Pantry', 6, 1, 0.4, 0.1, { cup: 240 }],
  panko: ['Panko breadcrumbs', 'Pantry', 375, 12, 73, 3, { cup: 60, tbsp: 4 }],
  oats: ['Rolled oats', 'Pantry', 379, 13.2, 67.7, 6.5, { cup: 80 }],
  granola: ['Granola', 'Pantry', 450, 10, 65, 17, { cup: 110, tbsp: 7 }],
  whey: ['Whey protein powder', 'Pantry', 390, 78, 9, 5, { scoop: 31 }],
  buffalo: ['Buffalo sauce', 'Pantry', 15, 0.5, 2, 0.5, { tbsp: 15, cup: 240 }],
  bbq: ['Reduced-sugar BBQ sauce', 'Pantry', 70, 0.5, 17, 0.2, { tbsp: 17, cup: 272 }],
  soy: ['Low-sodium soy sauce', 'Pantry', 55, 8, 6, 0.1, { tbsp: 16, cup: 255 }],
  honey: ['Honey', 'Pantry', 304, 0.3, 82, 0, { tbsp: 21, tsp: 7 }],
  dijon: ['Dijon mustard', 'Pantry', 66, 4, 6, 3.5, { tbsp: 15, tsp: 5 }],
  pickle: ['Dill pickles', 'Pantry', 12, 0.5, 2.4, 0.3, { spear: 35, cup: 143 }],
  almonds: ['Almonds', 'Pantry', 579, 21, 21.6, 50, { oz: 28.35 }],
  pb: ['Peanut butter', 'Pantry', 588, 25, 20, 50, { tbsp: 16 }],
  cornstarch: ['Cornstarch', 'Pantry', 381, 0.3, 91, 0.1, { tbsp: 8 }],
  // frozen
  frozberry: ['Frozen berries', 'Frozen', 50, 0.7, 12, 0.4, { cup: 140 }],
  frozcorn: ['Frozen corn', 'Frozen', 88, 3, 20.7, 0.8, { cup: 136 }],
  // spices & oils (unticked by default when adding a recipe to the list)
  oil: ['Olive oil', 'Spices & oils', 884, 0, 0, 100, { tbsp: 13.5, tsp: 4.5 }],
  sesame: ['Toasted sesame oil', 'Spices & oils', 884, 0, 0, 100, { tsp: 4.5, tbsp: 13.5 }],
  spray: ['Cooking spray', 'Spices & oils', 0, 0, 0, 0, { spray: 1 }],
  taco: ['Taco seasoning', 'Spices & oils', 300, 7, 60, 4, { tbsp: 8 }],
  chilip: ['Chili powder', 'Spices & oils', 282, 13, 50, 14, { tbsp: 8, tsp: 2.7 }],
  cumin: ['Ground cumin', 'Spices & oils', 375, 18, 44, 22, { tsp: 2.1, tbsp: 6 }],
  paprika: ['Smoked paprika', 'Spices & oils', 282, 14, 54, 13, { tsp: 2.3, tbsp: 7 }],
  garlicp: ['Garlic powder', 'Spices & oils', 331, 17, 73, 0.7, { tsp: 3.1 }],
  oregano: ['Dried oregano', 'Spices & oils', 265, 9, 69, 4, { tsp: 1, tbsp: 3 }],
  italian: ['Italian seasoning', 'Spices & oils', 265, 9, 65, 4, { tsp: 1, tbsp: 3 }],
  ranch: ['Dry ranch seasoning', 'Spices & oils', 300, 5, 65, 1, { tsp: 3, tbsp: 9 }],
  redpep: ['Red pepper flakes', 'Spices & oils', 318, 12, 57, 17, { tsp: 1.8 }],
  saltpep: ['Salt and pepper', 'Spices & oils', 0, 0, 0, 0, { pinch: 1 }],
  // log-only: cooked, eating out, drinks
  l_chx: ['Chicken breast, cooked', '', 165, 31, 0, 3.6, { oz: 28.35, cup: 140 }],
  l_beef: ['Lean ground beef, cooked', '', 195, 27, 0, 9, { oz: 28.35 }],
  l_steak: ['Steak, cooked', '', 212, 29, 0, 10, { oz: 28.35 }],
  l_bacon: ['Bacon, cooked', '', 541, 37, 1.4, 42, { slice: 8 }],
  l_rice: ['White rice, cooked', '', 130, 2.7, 28, 0.3, { cup: 158 }],
  l_pasta: ['Pasta, cooked', '', 158, 5.8, 31, 0.9, { cup: 140 }],
  l_oat: ['Oatmeal, cooked in water', '', 71, 2.5, 12, 1.5, { cup: 234 }],
  l_mash: ['Mashed potatoes', '', 113, 1.9, 17, 4.2, { cup: 210 }],
  l_bagel: ['Bagel', '', 264, 10.5, 52, 1.5, { each: 105 }],
  l_creamch: ['Cream cheese', '', 350, 6, 5.5, 34, { tbsp: 14.5 }],
  l_butter: ['Butter', '', 717, 0.9, 0.1, 81, { tbsp: 14.2 }],
  l_mayo: ['Mayonnaise', '', 680, 1, 0.6, 75, { tbsp: 13.8 }],
  l_ranch: ['Ranch dressing', '', 430, 1.3, 6, 44.5, { tbsp: 15 }],
  l_cereal: ['Cereal, sweetened', '', 380, 5, 85, 4, { cup: 35 }],
  l_pizza: ['Pepperoni pizza', '', 282, 11.7, 31, 12.2, { slice: 111 }],
  l_burger: ['Fast-food cheeseburger', '', 263, 13, 28, 11, { each: 114 }],
  l_dblburger: ['Double cheeseburger, large', '', 265, 14.5, 18, 15, { each: 230 }],
  l_fries: ['French fries', '', 312, 3.4, 41, 15, { small: 80, medium: 115, large: 155 }],
  l_nugget: ['Chicken nuggets', '', 296, 15, 15, 19, { piece: 16 }],
  l_wings: ['Chicken wings, fried, plain', '', 320, 26, 2.5, 22, { piece: 32 }],
  l_burrito: ['Restaurant chicken burrito', '', 185, 9.5, 21, 7, { each: 550, half: 275 }],
  l_sub: ['Turkey sub, 6 in', '', 125, 8, 18, 2, { each: 225 }],
  l_chinese: ['Takeout chicken and fried rice', '', 175, 9, 20, 6.5, { cup: 200 }],
  l_hotdog: ['Hot dog with bun', '', 290, 10.5, 22, 17.5, { each: 100 }],
  l_mac: ['Mac and cheese', '', 164, 6.5, 20, 6.5, { cup: 200 }],
  l_chips: ['Potato chips', '', 536, 7, 53, 35, { oz: 28.35 }],
  l_tchips: ['Tortilla chips', '', 497, 7, 65, 23, { oz: 28.35 }],
  l_pretz: ['Pretzels', '', 380, 10, 80, 2.6, { oz: 28.35 }],
  l_popcorn: ['Popcorn, buttered', '', 535, 9, 55, 32, { cup: 11 }],
  l_cookie: ['Chocolate chip cookie', '', 488, 5, 64, 24, { each: 30 }],
  l_donut: ['Glazed donut', '', 421, 5, 49, 23, { each: 60 }],
  l_icecream: ['Ice cream', '', 207, 3.5, 24, 11, { cup: 132 }],
  l_choc: ['Milk chocolate bar', '', 535, 7.7, 59, 30, { bar: 43, oz: 28.35 }],
  l_pbar: ['Protein bar', '', 350, 33, 38, 13, { bar: 60 }],
  l_shake: ['Ready-to-drink protein shake', '', 49, 9.2, 1.2, 0.9, { bottle: 325 }],
  l_beer: ['Beer', '', 43, 0.5, 3.6, 0, { can: 356 }],
  l_lbeer: ['Light beer', '', 29, 0.2, 1.6, 0, { can: 354 }],
  l_wine: ['Wine', '', 84, 0.1, 3, 0, { glass: 148 }],
  l_soda: ['Soda', '', 41, 0, 10.6, 0, { can: 368 }],
  l_oj: ['Orange juice', '', 45, 0.7, 10.4, 0.2, { cup: 248 }],
  l_latte: ['Latte, 2% milk', '', 42, 2.8, 4.2, 1.5, { '12 oz': 340, '16 oz': 450 }],
  l_sports: ['Sports drink', '', 26, 0, 6.5, 0, { bottle: 591 }],
};

/* ---------- recipes: t = b breakfast, m lunch/dinner, s snack. ing = [food, amount, unit, note] for the whole recipe ---------- */
const RECIPES = [
  { id: 'scramble', n: 'Turkey taco scramble', t: 'b', sv: 2, min: 15, ing: [['turkey', 8, 'oz'], ['egg', 3, 'each'], ['eggwhite', .5, 'cup'], ['pepper', 1, 'each'], ['spinach', 2, 'cup'], ['salsa', .25, 'cup'], ['taco', 1, 'tbsp']], st: ['Brown the turkey with the taco seasoning over medium-high heat, breaking it up, about 6 minutes (165°F).', 'Add the diced pepper and cook 3 minutes, then stir in the spinach until it wilts.', 'Turn the heat to medium-low, pour in the beaten eggs and whites, and fold gently until just set.', 'Top with salsa.'] },
  { id: 'eggbites', n: 'Ham and cheddar egg bites', t: 'b', sv: 4, min: 35, batch: 1, ing: [['egg', 6, 'each'], ['eggwhite', 1, 'cup'], ['cottage', 1, 'cup'], ['ham', 6, 'oz'], ['cheddar', .5, 'cup'], ['greenon', 3, 'each'], ['spray', 1, 'spray']], st: ['Heat the oven to 325°F and coat a 12-cup muffin tin with cooking spray.', 'Blend the eggs, whites and cottage cheese until smooth.', 'Divide the diced ham, cheddar and green onions between the cups, then pour the egg over.', 'Bake 22 to 25 minutes, until the centers are set. A serving is 3 bites.', 'Keeps 4 days in the fridge. Reheat 45 seconds.'] },
  { id: 'steaktacos', n: 'Steak and egg breakfast tacos', t: 'b', sv: 2, min: 20, ing: [['sirloin', 8, 'oz'], ['egg', 3, 'each'], ['corntort', 4, 'each'], ['tomato', .5, 'cup'], ['avocado', .5, 'each'], ['lime', .5, 'each'], ['oil', 1, 'tsp'], ['saltpep', 1, 'pinch']], st: ['Season the steak and sear in the oil 3 to 4 minutes a side (145°F). Rest 5 minutes, then slice thin.', 'Scramble the eggs in the same pan.', 'Warm the tortillas, then fill with egg, steak, tomatoes and avocado. Finish with lime.'] },
  { id: 'burritos', n: 'Freezer breakfast burritos', t: 'b', sv: 6, min: 35, batch: 1, ing: [['chxsaus', 5, 'link'], ['egg', 8, 'each'], ['eggwhite', 1, 'cup'], ['pepper', 2, 'each'], ['onion', 1, 'each'], ['cheddar', .75, 'cup'], ['tortlow', 6, 'each'], ['oil', 1, 'tsp']], st: ['Brown the sliced sausage in the oil, then add the diced pepper and onion and cook until soft, 6 minutes.', 'Pour in the beaten eggs and whites and scramble until just set. Let it cool 10 minutes so the burritos do not go soggy.', 'Divide between the tortillas with the cheddar and roll up tight.', 'Wrap in foil and freeze up to 2 months. Unwrap and microwave 2 to 3 minutes, turning once.'] },
  { id: 'yogbowl', n: 'Loaded protein yogurt bowl', t: 'b', sv: 1, min: 5, ing: [['yogurt', 1, 'cup'], ['whey', .5, 'scoop'], ['berries', .75, 'cup'], ['granola', 3, 'tbsp'], ['honey', 1, 'tsp']], st: ['Stir the protein powder into the yogurt until smooth.', 'Top with the berries, granola and honey.'] },

  { id: 'oats', n: 'Overnight protein oats', t: 'b', sv: 1, min: 5, ing: [['oats', .5, 'cup'], ['whey', 1, 'scoop'], ['yogurt', .5, 'cup'], ['almondmilk', .5, 'cup'], ['berries', .5, 'cup'], ['almonds', .5, 'oz']], st: ['Stir the oats, protein powder, yogurt and almond milk together in a jar.', 'Chill overnight, or at least 4 hours.', 'Top with the berries and chopped almonds.'] },
  { id: 'avotoast', n: 'Tuna avocado toast', t: 'm', sv: 1, min: 10, ing: [['bread', 2, 'slice'], ['tuna', 1, 'can'], ['avocado', .5, 'each'], ['tomato', .5, 'cup'], ['lemon', .5, 'each'], ['redpep', .25, 'tsp']], st: ['Toast the bread and mash the avocado onto it with half the lemon.', 'Mix the drained tuna with the rest of the lemon and pile it on.', 'Top with the halved tomatoes and pepper flakes.'] },
  { id: 'grainbowl', n: 'Chicken, avocado and brown rice bowls', t: 'm', sv: 4, min: 45, batch: 1, ing: [['chxbreast', 1.5, 'lb'], ['brice', .75, 'cup'], ['blackbean', 1, 'can'], ['avocado', 1, 'each'], ['tomato', 1, 'cup'], ['cucumber', 1, 'each'], ['lemon', 1, 'each'], ['oil', 1, 'tbsp'], ['cumin', 2, 'tsp'], ['saltpep', 1, 'pinch']], st: ['Cook the brown rice, about 40 minutes.', 'Rub the chicken with the cumin, salt and pepper. Sear in the oil 6 minutes a side, to 165°F. Rest, then slice.', 'Warm the drained beans.', 'Divide the rice, beans, chicken, cucumber and tomatoes between 4 bowls. Add the avocado and lemon when you eat.'] },

  { id: 'fajitas', n: 'Sheet-pan chicken fajitas', t: 'm', sv: 4, min: 30, ing: [['chxbreast', 1.5, 'lb'], ['pepper', 3, 'each'], ['onion', 1, 'each'], ['tortlow', 8, 'each'], ['yogurt', .5, 'cup'], ['salsa', .5, 'cup'], ['lime', 1, 'each'], ['oil', 1.5, 'tbsp'], ['chilip', 1, 'tbsp'], ['cumin', 2, 'tsp'], ['garlicp', 1, 'tsp']], st: ['Heat the oven to 425°F.', 'Toss the sliced chicken, peppers and onion with the oil and spices on a sheet pan.', 'Roast 18 to 20 minutes, until the chicken hits 165°F.', 'Squeeze lime over the pan and serve in the tortillas, two each, with salsa and Greek yogurt in place of sour cream.'] },
  { id: 'tacoskillet', n: 'Turkey taco skillet', t: 'm', sv: 4, min: 25, ing: [['turkey', 1.25, 'lb'], ['blackbean', 1, 'can'], ['dicedtom', 1, 'can'], ['frozcorn', 1, 'cup'], ['zucchini', 1, 'each'], ['cheddar', .75, 'cup'], ['taco', 2, 'tbsp']], st: ['Brown the turkey with the taco seasoning, 7 minutes (165°F).', 'Add the diced zucchini and cook 3 minutes.', 'Stir in the drained beans, tomatoes and corn. Simmer 8 minutes until thick.', 'Top with the cheddar and cover until it melts.'] },
  { id: 'burgerbowl', n: 'Big burger bowls', t: 'm', sv: 4, min: 30, ing: [['beef', 1.5, 'lb'], ['potato', 1.25, 'lb'], ['romaine', 8, 'cup'], ['tomato', 1.5, 'cup'], ['pickle', 4, 'spear'], ['cheddar', .5, 'cup'], ['yogurt', .5, 'cup'], ['dijon', 1, 'tbsp'], ['oil', 1, 'tbsp'], ['paprika', 1, 'tsp'], ['saltpep', 1, 'pinch']], st: ['Heat the oven to 425°F. Toss the halved potatoes with the oil and paprika and roast 25 minutes.', 'Brown the beef with salt and pepper, 7 minutes (160°F), and drain.', 'Stir the yogurt and mustard with a splash of pickle brine for the burger sauce.', 'Build bowls: romaine, potatoes, beef, tomatoes, chopped pickles, cheddar and sauce.'] },
  { id: 'burritobowl', n: 'Chicken burrito bowls', t: 'm', sv: 4, min: 35, batch: 1, ing: [['chxthigh', 1.5, 'lb'], ['rice', .75, 'cup'], ['blackbean', 1, 'can'], ['salsa', 1, 'cup'], ['romaine', 4, 'cup'], ['cheddar', .5, 'cup'], ['lime', 1, 'each'], ['oil', 1, 'tsp'], ['chilip', 1, 'tbsp'], ['cumin', 2, 'tsp'], ['garlicp', 1, 'tsp']], st: ['Cook the rice, then stir in the lime juice.', 'Rub the chicken with the spices and sear in the oil 5 to 6 minutes a side, to 165°F. Rest, then chop.', 'Warm the drained beans.', 'Divide the rice, beans, chicken, salsa and cheddar between 4 containers. Add the romaine when you eat.'] },
  { id: 'tenders', n: 'Air-fryer chicken tenders', t: 'm', sv: 3, min: 25, ing: [['chxbreast', 1.25, 'lb'], ['egg', 1, 'each'], ['panko', .75, 'cup'], ['parm', 3, 'tbsp'], ['yogurt', .5, 'cup'], ['ranch', 2, 'tsp'], ['carrot', 2, 'cup'], ['paprika', 1, 'tsp'], ['garlicp', 1, 'tsp'], ['spray', 1, 'spray']], st: ['Cut the chicken into strips. Mix the panko, parmesan, paprika and garlic powder.', 'Dip each strip in beaten egg, then press into the crumbs.', 'Coat with cooking spray and air-fry at 400°F for 10 to 12 minutes, turning once, to 165°F. In an oven: 425°F for 18 minutes.', 'Stir the ranch seasoning into the yogurt for dipping. Serve with the carrots.'] },
  { id: 'beefbroc', n: 'Beef and broccoli', t: 'm', sv: 4, min: 25, ing: [['flank', 1.5, 'lb'], ['broccoli', 6, 'cup'], ['rice', .75, 'cup'], ['soy', .33, 'cup'], ['honey', 1, 'tbsp'], ['garlic', 4, 'clove'], ['ginger', 1, 'tbsp'], ['cornstarch', 1, 'tbsp'], ['sesame', 2, 'tsp']], st: ['Cook the rice.', 'Whisk the soy sauce, honey, garlic, ginger, cornstarch and ½ cup water.', 'Slice the steak thin against the grain and sear in the sesame oil in two batches, 2 minutes each. Set aside.', 'Steam the broccoli in the same pan with a splash of water, covered, 3 minutes.', 'Return the beef, pour in the sauce and simmer until glossy, 2 minutes. Serve over the rice.'] },
  { id: 'buffwrap', n: 'Buffalo chicken wraps', t: 'm', sv: 4, min: 10, ing: [['rotis', 1.25, 'lb'], ['yogurt', .5, 'cup'], ['buffalo', 5, 'tbsp'], ['celery', 2, 'stalk'], ['romaine', 3, 'cup'], ['cheddar', .5, 'cup'], ['tortlow', 4, 'each'], ['ranch', 1, 'tsp']], st: ['Shred the chicken and mix with the yogurt, buffalo sauce, ranch seasoning and diced celery.', 'Pile onto the tortillas with the romaine and cheddar, then roll up.', 'Optional: crisp the wraps seam-side down in a dry pan, 2 minutes a side.', 'The filling keeps 3 days in the fridge.'] },
  { id: 'chili', n: 'Turkey chili', t: 'm', sv: 6, min: 50, batch: 1, ing: [['turkey', 2, 'lb'], ['kidney', 1, 'can'], ['blackbean', 1, 'can'], ['crushtom', 1, 'can'], ['pepper', 2, 'each'], ['onion', 1, 'each'], ['garlic', 4, 'clove'], ['broth', 1, 'cup'], ['chilip', 3, 'tbsp'], ['cumin', 1, 'tbsp'], ['paprika', 1, 'tsp'], ['yogurt', .75, 'cup']], st: ['Brown the turkey in a large pot, 8 minutes (165°F).', 'Add the diced onion, peppers and garlic and cook 5 minutes. Stir in the spices for 1 minute.', 'Add the tomatoes, drained beans and broth. Simmer 25 minutes.', 'Serve with a spoonful of Greek yogurt. Freezes well for 3 months.'] },
  { id: 'greekchx', n: 'Greek chicken and potatoes', t: 'm', sv: 4, min: 45, ing: [['chxbreast', 1.5, 'lb'], ['potato', 1.25, 'lb'], ['tomato', 2, 'cup'], ['cucumber', 1, 'each'], ['feta', 6, 'tbsp'], ['yogurt', .75, 'cup'], ['lemon', 1, 'each'], ['garlic', 4, 'clove'], ['oil', 2, 'tbsp'], ['oregano', 1, 'tbsp'], ['saltpep', 1, 'pinch']], st: ['Heat the oven to 425°F. Toss the halved potatoes with half the oil, garlic and oregano and roast 15 minutes.', 'Coat the chicken with the rest of the oil, garlic and oregano plus half the lemon. Add to the pan with the tomatoes.', 'Roast 20 minutes more, until the chicken hits 165°F.', 'Grate half the cucumber into the yogurt with the rest of the lemon for a quick tzatziki. Slice the rest.', 'Serve topped with the feta.'] },
  { id: 'porktend', n: 'Honey Dijon pork tenderloin', t: 'm', sv: 4, min: 40, ing: [['pork', 1.75, 'lb'], ['potato', 1.25, 'lb'], ['greenbean', 1, 'lb'], ['dijon', 3, 'tbsp'], ['honey', 1.5, 'tbsp'], ['garlic', 3, 'clove'], ['oil', 1.5, 'tbsp'], ['saltpep', 1, 'pinch']], st: ['Heat the oven to 425°F. Toss the halved potatoes with half the oil and roast 10 minutes.', 'Mix the mustard, honey and garlic. Brush most of it over the pork.', 'Add the pork to the pan and roast 15 minutes. Add the green beans with the rest of the oil and roast 10 more.', 'Pull the pork at 145°F, rest at least 3 minutes, slice, and brush with the rest of the glaze.'] },
  { id: 'shrimprice', n: 'Garlic shrimp rice bowls', t: 'm', sv: 3, min: 20, ing: [['shrimp', 1.5, 'lb'], ['rice', .75, 'cup'], ['broccoli', 4, 'cup'], ['garlic', 5, 'clove'], ['soy', 3, 'tbsp'], ['honey', 1, 'tbsp'], ['oil', 1, 'tbsp'], ['redpep', .5, 'tsp'], ['greenon', 3, 'each']], st: ['Cook the rice. Steam the broccoli until just tender.', 'Heat the oil, then cook the garlic and pepper flakes 30 seconds.', 'Add the shrimp and cook 2 minutes a side, until pink and opaque.', 'Stir in the soy sauce and honey for 1 minute. Serve over the rice and broccoli with green onions.'] },
  { id: 'salmon', n: 'Sheet-pan salmon and asparagus', t: 'm', sv: 2, min: 25, ing: [['salmon', 12, 'oz'], ['asparagus', 1, 'lb'], ['potato', 10, 'oz'], ['lemon', 1, 'each'], ['garlic', 2, 'clove'], ['oil', 1, 'tsp'], ['saltpep', 1, 'pinch']], st: ['Heat the oven to 425°F. Toss the quartered potatoes with the oil and roast 12 minutes.', 'Add the asparagus and salmon. Top with the garlic, lemon slices, salt and pepper.', 'Roast 10 to 12 minutes, until the salmon flakes (145°F).'] },
  { id: 'eggroll', n: 'Egg roll in a bowl', t: 'm', sv: 4, min: 20, ing: [['turkey', 1.5, 'lb'], ['coleslaw', 2, 'bag'], ['egg', 2, 'each'], ['soy', .25, 'cup'], ['garlic', 4, 'clove'], ['ginger', 1, 'tbsp'], ['sesame', 2, 'tsp'], ['greenon', 4, 'each'], ['redpep', .5, 'tsp']], st: ['Brown the turkey with the garlic and ginger, 7 minutes (165°F).', 'Add the coleslaw mix and soy sauce. Cook 5 minutes, until wilted but still crunchy.', 'Push it aside, scramble the eggs in the gap, then stir together.', 'Finish with the sesame oil, green onions and pepper flakes.'] },
  { id: 'alfredo', n: 'High-protein chicken alfredo', t: 'm', sv: 4, min: 25, ing: [['chxbreast', 1.25, 'lb'], ['pasta', 7, 'oz'], ['cottage', 1.25, 'cup'], ['milk', .5, 'cup'], ['parm', .33, 'cup'], ['garlic', 3, 'clove'], ['broccoli', 4, 'cup'], ['oil', 2, 'tsp'], ['italian', 2, 'tsp'], ['saltpep', 1, 'pinch']], st: ['Boil the pasta, adding the broccoli for the last 3 minutes. Save ½ cup of the water.', 'Season the chicken with the Italian seasoning and sear in the oil 6 minutes a side, to 165°F. Slice.', 'Blend the cottage cheese, milk, parmesan and garlic until completely smooth.', 'Toss the pasta with the sauce off the heat, loosening with pasta water. High heat makes the sauce grainy.', 'Top with the chicken.'] },
  { id: 'meatballs', n: 'Turkey meatballs and pasta', t: 'm', sv: 4, min: 35, batch: 1, ing: [['turkey', 1.25, 'lb'], ['egg', 1, 'each'], ['panko', .33, 'cup'], ['parm', 3, 'tbsp'], ['garlic', 3, 'clove'], ['marinara', 1.5, 'cup'], ['pasta', 5, 'oz'], ['zucchini', 2, 'each'], ['italian', 1, 'tbsp']], st: ['Heat the oven to 425°F. Mix the turkey, egg, panko, parmesan, garlic and seasoning, then roll 20 balls.', 'Bake 15 minutes, to 165°F.', 'Boil the pasta, adding thin ribbons of zucchini for the last minute.', 'Simmer the meatballs in the marinara 5 minutes and spoon over the pasta.'] },
  { id: 'bbqpizza', n: 'BBQ chicken naan pizza', t: 'm', sv: 2, min: 15, ing: [['naan', 2, 'each'], ['rotis', 8, 'oz'], ['bbq', 4, 'tbsp'], ['mozz', .5, 'cup'], ['onion', .25, 'each'], ['greenon', 2, 'each']], st: ['Heat the oven to 425°F.', 'Spread half the BBQ sauce on the naan. Toss the shredded chicken in the rest.', 'Top with the chicken, mozzarella and thin-sliced onion.', 'Bake 9 to 11 minutes, until the edges are crisp. Finish with green onions.'] },
  { id: 'tuna', n: 'Tuna crunch sandwich', t: 'm', sv: 2, min: 10, ing: [['tuna', 3, 'can'], ['yogurt', .25, 'cup'], ['dijon', 2, 'tsp'], ['celery', 2, 'stalk'], ['pickle', 2, 'spear'], ['bread', 4, 'slice'], ['romaine', 1, 'cup'], ['apple', 1, 'each'], ['saltpep', 1, 'pinch']], st: ['Mix the drained tuna, yogurt, mustard, diced celery and chopped pickles.', 'Toast the bread and build the sandwiches with the romaine.', 'Serve with half an apple each.'] },
  { id: 'steakdin', n: 'Steak and sweet potato', t: 'm', sv: 2, min: 30, ing: [['sirloin', 14, 'oz'], ['sweetpot', 2, 'each'], ['greenbean', .5, 'lb'], ['yogurt', .25, 'cup'], ['garlic', 2, 'clove'], ['oil', 2, 'tsp'], ['saltpep', 1, 'pinch']], st: ['Pierce the sweet potatoes and microwave 8 to 10 minutes, turning once, until soft.', 'Pat the steak dry, season well, and sear in half the oil 4 to 5 minutes a side (145°F). Rest 5 minutes.', 'Cook the green beans and garlic in the same pan with the rest of the oil, 5 minutes.', 'Top the potatoes with the Greek yogurt.'] },

  { id: 'rollups', n: 'Turkey and cheese roll-ups', t: 's', sv: 1, min: 5, ing: [['delituk', 4, 'oz'], ['stringch', 2, 'stick'], ['pickle', 2, 'spear'], ['dijon', 1, 'tsp']], st: ['Spread the turkey with mustard.', 'Wrap around the string cheese and pickle spears.'] },
  { id: 'ranchdip', n: 'Cottage cheese ranch dip and veg', t: 's', sv: 1, min: 5, ing: [['cottage', 1, 'cup'], ['ranch', 1, 'tsp'], ['pepper', 1, 'each'], ['cucumber', .5, 'each']], st: ['Blend the cottage cheese with the ranch seasoning until smooth.', 'Slice the vegetables and dip.'] },
  { id: 'shake', n: 'Chocolate berry shake', t: 's', sv: 1, min: 3, ing: [['whey', 1, 'scoop'], ['almondmilk', 1, 'cup'], ['yogurt', .5, 'cup'], ['frozberry', .75, 'cup']], st: ['Blend everything until smooth. Add ice to make it thicker.'] },
  { id: 'snackbox', n: 'Jerky snack box', t: 's', sv: 1, min: 3, ing: [['jerky', 1.5, 'oz'], ['stringch', 1, 'stick'], ['apple', 1, 'each']], st: ['Pack it all in a container for the car or your desk.'] },
];

/* ---------- workouts ----------
   EX: v = versions, easiest first (for weights: swaps), s = starting version, u = 'reps' | 'sec', side = count each side, lb = asks for weight */
const EX = {
  push: { v: ['Incline push-up', 'Push-up', 'Decline push-up', 'Archer push-up'], s: 1, cue: 'Body in one straight line, elbows about 45° from your sides.' },
  pike: { v: ['Pike push-up', 'Feet-raised pike push-up', 'Wall handstand push-up'], s: 0, cue: 'Hips high. Lower the top of your head toward the floor in front of your hands.' },
  tri: { v: ['Diamond push-up on knees', 'Diamond push-up', 'Parallel bar dip'], s: 0, cue: 'Keep your elbows tucked close to your ribs.' },
  plank: { v: ['Plank', 'Long-lever plank', 'Hollow hold'], s: 0, u: 'sec', cue: 'Squeeze your glutes and brace. Stop when your lower back sags.' },
  squat: { v: ['Bodyweight squat', 'Split squat (each side)', 'Bulgarian split squat (each side)', 'Pistol squat to a chair (each side)'], s: 0, cue: 'Three seconds down, drive up through your whole foot.' },
  lunge: { v: ['Reverse lunge (each side)', 'Walking lunge (each side)', 'Jump lunge (each side)'], s: 0, cue: 'Back knee just above the floor, chest tall.' },
  bridge: { v: ['Glute bridge', 'Single-leg glute bridge (each side)', 'Single-leg hip thrust (each side)'], s: 0, cue: 'Pause for a second at the top.' },
  calf: { v: ['Calf raise', 'Single-leg calf raise (each side)'], s: 0, cue: 'Use a step for full range. Slow on the way down.' },
  legraise: { v: ['Lying knee raise', 'Lying leg raise', 'Hanging knee raise', 'Hanging leg raise'], s: 0, cue: 'Curl your hips up and lower without swinging.' },
  pull: { v: ['Slow-lowering pull-up', 'Chin-up', 'Pull-up', 'Chest-to-bar pull-up'], s: 0, cue: 'Start from a full hang and pull your elbows to your ribs. For slow-lowering reps, step up and take 5 seconds down.' },
  row: { v: ['Bodyweight row, knees bent', 'Bodyweight row, legs straight', 'Bodyweight row, feet raised'], s: 0, cue: 'Use a low bar or a sturdy table. Squeeze your shoulder blades at the top.' },
  superman: { v: ['Superman', 'Superman pull-down', 'Lying Y raise'], s: 0, cue: 'Lift your chest and arms, hold one second.' },
  hang: { v: ['Dead hang', 'Active hang', 'Tucked L-hang'], s: 0, u: 'sec', cue: 'Great for grip and shoulders. Step down before you slip.' },
  climber: { v: ['Mountain climber', 'Cross-body mountain climber'], s: 0, u: 'sec', cue: 'Hips low, quick steady feet.' },
  burpee: { v: ['Squat thrust', 'Burpee', 'Burpee with push-up'], s: 0, cue: 'Pick a pace you can hold for every round.' },
  deadbug: { v: ['Dead bug (each side)', 'Straight-leg dead bug (each side)'], s: 0, cue: 'Press your lower back into the floor the whole time.' },
  sideplank: { v: ['Side plank on knees (each side)', 'Side plank (each side)', 'Star side plank (each side)'], s: 0, u: 'sec', cue: 'Hips high, elbow right under your shoulder.' },
  bicycle: { v: ['Heel taps (each side)', 'Bicycle crunch (each side)'], s: 0, cue: 'Slow and controlled. Do not pull on your neck.' },
  wsquat: { lb: 1, v: ['Goblet squat', 'Barbell back squat', 'Leg press'], s: 0, cue: 'Sit down between your hips. Leave 2 reps in the tank.' },
  bench: { lb: 1, v: ['Dumbbell bench press', 'Barbell bench press', 'Machine chest press'], s: 0, cue: 'Shoulder blades pinned, lower under control. Use safeties or a spotter with a barbell.' },
  rdl: { lb: 1, v: ['Dumbbell Romanian deadlift', 'Barbell Romanian deadlift'], s: 0, cue: 'Push your hips back with a flat back until your hamstrings stretch.' },
  wrow: { lb: 1, v: ['One-arm dumbbell row (each side)', 'Seated cable row', 'Lat pulldown'], s: 0, cue: 'Lead with your elbow, no twisting.' },
  ohp: { lb: 1, v: ['Dumbbell shoulder press', 'Barbell overhead press', 'Machine shoulder press'], s: 0, cue: 'Ribs down, glutes tight. Do not lean back.' },
  carry: { lb: 1, v: ['Farmer carry', 'Suitcase carry (each side)'], s: 0, u: 'sec', cue: 'Walk tall with heavy weights. Log the weight in each hand.' },
};
// TYPES: k = kind (color), ex = [exercise, sets, low, high, rest seconds]
const TYPES = {
  push: { n: 'Push', k: 'cal', sub: 'Chest, shoulders, triceps', ex: [['push', 4, 8, 12, 90], ['pike', 3, 6, 10, 90], ['tri', 3, 8, 12, 60], ['plank', 3, 30, 60, 45]] },
  legs: { n: 'Legs and core', k: 'cal', sub: 'Quads, glutes, abs', ex: [['squat', 4, 10, 15, 75], ['lunge', 3, 8, 12, 60], ['bridge', 3, 12, 15, 60], ['calf', 3, 12, 20, 45], ['legraise', 3, 8, 12, 60]] },
  pull: { n: 'Pull', k: 'cal', sub: 'Back, biceps, grip', ex: [['pull', 4, 4, 8, 120], ['row', 4, 8, 12, 90], ['superman', 3, 10, 15, 45], ['hang', 3, 20, 45, 60]] },
  full: { n: 'Full-body circuit', k: 'cal', sub: 'One set of each, then repeat for 4 rounds', ex: [['push', 4, 8, 12, 20], ['squat', 4, 10, 15, 20], ['row', 4, 8, 12, 20], ['climber', 4, 20, 40, 20], ['burpee', 4, 6, 10, 75]] },
  cardio: { n: 'Cardio', k: 'car', sub: 'Pick a session, follow the timer' },
  abs: { n: 'Abs', k: 'cal', sub: 'Core strength that protects your back', ex: [['deadbug', 3, 8, 12, 45], ['legraise', 3, 8, 12, 45], ['sideplank', 3, 20, 40, 45], ['bicycle', 3, 12, 20, 45]] },
  wlegs: { n: 'Legs with weights', k: 'lif', sub: 'Your lifting day', ex: [['wsquat', 3, 8, 10, 120], ['rdl', 3, 8, 10, 120], ['lunge', 3, 8, 12, 60], ['calf', 3, 12, 20, 45], ['carry', 3, 30, 45, 60]] },
  box: { n: 'Boxing and abs', k: 'car', sub: 'Shadowboxing rounds, then a short core finisher', ex: [['deadbug', 2, 8, 12, 45], ['legraise', 2, 8, 12, 45], ['sideplank', 2, 20, 40, 45]] },
  stretch: { n: 'Stretch', k: 'str', sub: 'Hips, hamstrings and lower back. Counts as recovery' },
  lift: { n: 'Lifting', k: 'lif', sub: 'Full body with weights', ex: [['wsquat', 3, 8, 10, 120], ['bench', 3, 8, 10, 120], ['rdl', 3, 8, 10, 120], ['wrow', 3, 10, 12, 90], ['ohp', 3, 8, 10, 90], ['carry', 3, 30, 45, 60]] },
  rest: { n: 'Rest day', k: 'res', sub: 'Recover. An easy walk is fine' },
};
// the ramp: four stages of about 4 weeks. Never more than 3 training days in a row (stretch days are recovery). plan = Monday first
const STAGES = [
  { n: 'Build the habit', d: '3 short strength days, 1 run-walk, 1 stretch. One set fewer per exercise.', plan: ['push', 'stretch', 'legs', 'rest', 'pull', 'cardio', 'rest'], less: 1, sleep: 7, hab: ['caf'] },
  { n: 'Add a core day', d: 'Full sets, plus an abs day.', plan: ['push', 'legs', 'stretch', 'pull', 'abs', 'cardio', 'rest'], sleep: 7.5, hab: ['caf', 'eat'] },
  { n: 'Add weights and boxing', d: 'Leg day moves to weights, and boxing rounds join the abs day.', plan: ['push', 'wlegs', 'stretch', 'pull', 'box', 'cardio', 'rest'], sleep: 8, hab: ['caf', 'eat', 'scr'] },
  { n: 'Full routine', d: 'The same week with a second stretch on Sunday, while your runs build toward 10K.', plan: ['push', 'wlegs', 'stretch', 'pull', 'box', 'cardio', 'stretch'], sleep: 8, hab: ['caf', 'eat', 'scr'] },
];
const PLAN = STAGES[0].plan;
const EFF = { w: ['Walk', 'Brisk walk, recover your breath'], e: ['Easy', 'You could hold a conversation'], h: ['Push', 'Hard, about 8 out of 10'], i: ['Incline walk', 'Treadmill at 8 to 12% incline, about 3 mph'],
  b: ['Round', 'Shadowbox: jab, cross, keep your feet moving and your hands up'], r: ['Rest', 'Shake your arms out and breathe'],
  s1: ['Cat-cow', 'On hands and knees, slowly arch and round your back'], s2: ['Child\'s pose', 'Hips to heels, arms long, breathe into your lower back'],
  s3: ['Hip flexor, left', 'Left knee down, tuck your hips and lean forward gently'], s4: ['Hip flexor, right', 'Right knee down, tuck your hips and lean forward gently'],
  s5: ['Hamstring, left', 'Left leg long, hinge at the hips with a flat back'], s6: ['Hamstring, right', 'Right leg long, hinge at the hips with a flat back'],
  s7: ['Figure four, left', 'On your back, left ankle on right knee, pull the leg in'], s8: ['Figure four, right', 'On your back, right ankle on left knee, pull the leg in'],
  s9: ['Quad, left', 'Hold your left foot behind you, knees together'], s10: ['Quad, right', 'Hold your right foot behind you, knees together'],
  s11: ['Spinal twist, left', 'On your back, let your knees fall to the left'], s12: ['Spinal twist, right', 'On your back, let your knees fall to the right'] };
const times = (x, ...p) => Array.from({ length: x }, () => p).flat();
const CARDIO = [
  { id: 'incline', n: 'Incline walk', d: 'Easy on the joints', s: [['w', 3], ['i', 30], ['w', 2]] },
  { id: 'intervals', n: 'Speed intervals', d: 'Once easy runs feel comfortable', s: [['w', 5], ['e', 3], ...times(8, ['h', 1], ['w', 1.5]), ['w', 5]] },
];
// ladders: finish a session and the next one unlocks, so each grows at his pace, not the calendar's
const runStep = ([r, w, x]) => ({ n: w ? `Run ${r}, walk ${w}` : `Run ${r} minutes`, d: w ? `${x} rounds` : r >= 65 ? 'About 10K' : r >= 30 && r < 35 ? 'About 5K' : 'Easy pace, no stops', s: [['w', 5], ...(w ? times(x, ['e', r], ['w', w]) : [['e', r]]), ['w', 3]] });
const POSES = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12'];
const LADDER = {
  cardio: [[1, 2, 7], [1.5, 2, 6], [2, 1.5, 6], [3, 1.5, 5], [4, 1.5, 4], [5, 1, 4], [7, 1, 3], [8, 1, 3], [12, 1, 2], [25], [28], [31], [35], [39], [43], [47], [52], [57], [62], [67]].map(runStep),
  box: [[4, 2], [5, 2], [6, 2], [6, 2.5], [6, 3], [8, 3]].map(([x, m]) => ({ n: `${x} rounds of ${m} min`, d: 'No gear needed. Gloves and a bag are optional', s: [['w', 3], ...times(x, ['b', m], ['r', 1]).slice(0, -1), ['w', 2]] })),
  stretch: [1, 1.5, 2, 2.5].map(m => ({ n: `${12 * m}-minute stretch`, d: `12 stretches, ${m === 1 ? '1 minute' : m + ' minutes'} each`, s: POSES.map(p => [p, m]) })),
};
const session = id => { const [ty, i] = id.split(':'); return i ? { ...LADDER[ty][i], ty, i: +i } : { ...CARDIO.find(x => x.id === id), ty: 'cardio' }; };

/* ---------- logic ---------- */
const num = v => +v || 0;
const dateKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const parseKey = s => { const [y, m, d] = s.split('-'); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const wdi = d => (d.getDay() + 6) % 7;
const monday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return addDays(x, -wdi(x)); };

// macros are always [calories, protein, carbs, fat]
const foodMacros = (key, qty, unit) => { const f = FOODS[key], g = f[6][unit] * qty / 100; return [f[2] * g, f[3] * g, f[4] * g, f[5] * g]; };
const sumM = list => list.reduce((a, x) => a.map((v, i) => v + num(x[i])), [0, 0, 0, 0]);
const recipeMacros = r => sumM(r.ing.map(([k, q, u]) => foodMacros(k, q, u))).map(v => Math.round(v / r.sv));
const entryMacros = e => [e.c, e.p, e.b, e.f];

const FR = [[0, ''], [.25, '¼'], [.33, '⅓'], [.5, '½'], [.67, '⅔'], [.75, '¾'], [1, '']];
function fmtQty(q) {
  if (q >= 10) return String(Math.round(q));
  const w = Math.floor(q), near = FR.reduce((a, b) => Math.abs(b[0] - (q - w)) < Math.abs(a[0] - (q - w)) ? b : a);
  if (near[0] === 1) return String(w + 1);
  return (w || !near[1] ? (w || +q.toFixed(2)) : '') + near[1];
}
const PLURAL = { cup: 'cups', link: 'links', can: 'cans', slice: 'slices', clove: 'cloves', bag: 'bags', stalk: 'stalks', spear: 'spears', stick: 'sticks', scoop: 'scoops', box: 'boxes', head: 'heads' };
const amount = (q, u) => u === 'spray' || u === 'pinch' ? '' : u === 'each' ? fmtQty(q) : fmtQty(q) + ' ' + (q > 1 ? PLURAL[u] || u : u);
// weights merge into pounds; other units stay side by side ("1 cup + 2 tbsp")
// up = round up things you can only buy whole
const WHOLE = ['each', 'can', 'bag', 'box', 'head', 'link', 'clove'];
function amounts(q, up) {
  const m = { ...q };
  if (m.oz && m.lb) { m.lb += m.oz / 16; delete m.oz; }
  return Object.entries(m).map(([u, v]) => amount(up && WHOLE.includes(u) ? Math.ceil(v - .01) : v, u)).filter(Boolean).join(' + ');
}
// add ingredients to the shopping list, summing with what is already there; a ticked-off item starts over
function addToList(list, ings, mult = 1) {
  for (const [k, q, u] of ings) {
    const old = list[k] && !list[k].got ? list[k] : { n: FOODS[k][0].replace(/, (raw|cooked)$/, ''), a: FOODS[k][1], q: {} };
    old.q[u] = num(old.q[u]) + q * mult; list[k] = old;
  }
  return list;
}

// last time this exercise version was trained before a date
function lastSets(days, ex, ver, before) {
  for (const k of Object.keys(days).filter(k => k < before).sort().reverse()) { const s = days[k].sets?.[ex]; if (s && s.v === ver && s.r?.some(Boolean)) return s; }
  return null;
}
// every set at the top of the range last time: time to progress
const readyToProgress = (last, sets, hi) => !!last && last.r.filter(x => x >= hi).length >= sets;

// Mifflin-St Jeor for men, moderately active, minus 500 a day (about 1 lb a week); never below 1,800
const calorieTarget = (lb, inches, age) => Math.max(1800, Math.round(((10 * lb * .4536 + 6.25 * inches * 2.54 - 5 * age + 5) * 1.45 - 500) / 50) * 50);

// average of the weigh-ins in the 7 days ending on a date, so one salty dinner does not move it
function weightAvg(days, key) {
  const from = dateKey(addDays(parseKey(key), -6)), w = Object.entries(days).filter(([k, d]) => k >= from && k <= key && d.wt).map(([, d]) => +d.wt);
  return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null;
}

// two devices: settings and list come from the newest save, each day from whichever copy touched that day last
function mergeState(a, b) {
  const base = num(b.t) > num(a.t) ? b : a, d = { ...a.d };
  for (const [k, v] of Object.entries(b.d || {})) if (!d[k] || num(v.t) > num(d[k].t)) d[k] = v;
  return { ...base, d };
}
const hasNewer = (mine, theirs) => num(mine.t) > num(theirs.t) || Object.entries(mine.d).some(([k, v]) => num(v.t) > num(theirs.d?.[k]?.t));

/* ---------- Google Health (read only) ---------- */
// one watch workout -> {id, date, n, min, miles, cardio}; null if the shape is not what we expect
const HL_CARDIO = /RUN|WALK|TREADMILL|HIK|BIK|CYCL|SPIN|ELLIPTICAL|ROW|SWIM|STAIR|HIIT|CARDIO|INTERVAL|BOX|MARTIAL/;
function healthWorkout(pt) {
  const e = pt.exercise, iv = e?.interval, d = iv?.civilStartTime?.date;
  if (!pt.name || !iv?.startTime || !iv.endTime) return null;
  const min = Math.round((parseFloat(e.activeDuration) || (new Date(iv.endTime) - new Date(iv.startTime)) / 1000) / 60);
  if (!min) return null;
  return { id: pt.name.split('/').pop(), date: d ? civilKey(d) : dateKey(new Date(iv.startTime)), n: String(e.displayName || 'Workout').slice(0, 40), min, miles: Math.round(num(e.metricsSummary?.distanceMillimeters) / 16093.44) / 100, cardio: HL_CARDIO.test(e.exerciseType || '') };
}
const civilKey = d => d.year + '-' + String(d.month).padStart(2, '0') + '-' + String(d.day).padStart(2, '0');
// fold synced data into the days; typed-in values win, and running it twice changes nothing. Returns how many days changed.
function applyHealth(S, { workouts = [], steps = {}, weights = {} }, now) {
  const by = {};
  for (const w of workouts) if (w) (by[w.date] ||= []).push(w);
  let n = 0;
  for (const k of new Set([...Object.keys(by), ...Object.keys(steps), ...Object.keys(weights)])) {
    const old = S.d[k] || {}, d = { ...old }, ws = by[k];
    if (steps[k]) d.steps = steps[k];
    if (weights[k] && (!old.wt || old.wtH)) { d.wt = weights[k]; d.wtH = 1; }
    if (ws) {
      d.hw = ws.map(({ id, n, min, miles }) => ({ id, n, min, miles }));
      const kind = TYPES[old.type || S.plan[wdi(parseKey(k))]].k, unseen = ws.filter(w => !old.hw?.some(o => o.id === w.id));
      const car = ws.filter(w => w.cardio), tot = f => Math.round(car.reduce((a, w) => a + w[f], 0) * 100) / 100;
      if (kind === 'car' && car.length) { if (!old.min || old.minH) { d.min = tot('min'); d.minH = 1; } if (tot('miles') && (!old.miles || old.milesH)) { d.miles = tot('miles'); d.milesH = 1; } }
      // only a workout we have not seen can tick the day, so un-ticking it by hand sticks; a walk does not count as lifting or calisthenics
      if (!old.done && ['cal', 'lif', 'car'].includes(kind) && unseen.some(w => w.cardio === (kind === 'car'))) d.done = true;
    }
    if (JSON.stringify(d) !== JSON.stringify(old)) { S.d[k] = { ...d, t: now }; n++; }
  }
  return n;
}
// undo everything a sync added
function removeHealth(S, now) {
  for (const [k, d] of Object.entries(S.d)) if (d.hw || d.steps || d.wtH || d.minH || d.milesH) {
    const { hw, steps, wtH, minH, milesH, ...rest } = d;
    if (wtH) delete rest.wt; if (minH) delete rest.min; if (milesH) delete rest.miles;
    S.d[k] = { ...rest, t: now };
  }
}

/* ---------- tips: the pool depends on the time of day and the kind of workout day ---------- */
const TIPS = {
  meal: ['Drink a glass of water before you eat. It can help you feel full sooner.', 'Eat the protein and vegetables first, then the carbs.', 'Slow down. Fullness takes about 20 minutes to catch up with your fork.', 'Fill half your plate with vegetables. It adds a lot of food for few calories.', 'Aim for a palm or two of protein with this meal, about 35 to 50 g.', 'Eating out? Check the menu before you go and pick your meal while you are not hungry.', 'Ask for sauce and dressing on the side. They can add 100 to 300 calories.'],
  am: ['Weigh in after the bathroom and before breakfast, so the numbers compare fairly.', 'Start with protein. A breakfast with 30 g or more helps hold off snacking later.', 'Have a glass of water before your coffee.', 'Pick tonight\'s dinner now. Deciding while you are full is easier than deciding while you are hungry.', 'Coffee is fine now. Make your last one before 2 pm so it is out of the way by bedtime.', 'Oats, nuts, avocado and whole grains are good for your heart. Recipes has a Heart-healthy filter.', 'One high weigh-in is usually salt, carbs or water. Trust the 7-day average.'],
  pm: ['Aim for 7 or more hours of sleep. Being short on sleep makes you hungrier the next day.', 'Want a snack? Go for protein first, like Greek yogurt or string cheese.', 'Log tomorrow\'s breakfast idea now, or pull something out of the freezer.', 'Went over today? One day will not undo your week. Eat normally tomorrow and carry on.', 'Want something in your hand at a party? Non-alcoholic beer or soda water with lime works.', 'Kitchen closed. Finishing food a few hours before bed can help you sleep.', 'Put the phone down an hour before bed and read something instead.', 'Same bedtime tonight as last night. A steady schedule makes falling asleep easier.'],
  cal: ['Slow reps count for more. Take about 3 seconds on the way down.', 'Stop each set with 1 or 2 good reps left. Clean reps beat grinding.', 'If you hit the top number on every set, move up to the harder version next time.', 'Lifting and calisthenics help you keep muscle while you lose fat, so protect these days.', 'Short on time? Do the first two exercises. A short workout beats a skipped one.'],
  lif: ['Do a couple of lighter warm-up sets before your first working weight.', 'Add 5 lb once you hit the top reps on every set.', 'Rest a full 2 minutes on the big lifts. You will lift more on the next set.', 'Write down your weights. Beating last time is what builds muscle.'],
  car: ['Easy cardio should let you talk in full sentences. If you cannot, slow down.', 'Drink an extra 12 to 24 oz today, more if you sweat a lot.', 'No need to eat back the calories your watch says you burned. It often guesses high.', 'New to running? Repeat the run-walk until it feels easy, then move up.'],
  str: ['Ease into each stretch and breathe out. It should pull, never pinch.', 'Regular stretching helps your knees and lower back feel better. Short and often beats rare and long.', 'Stretch after a warm shower or a short walk. Warm muscles give more.', 'Put on a show and stretch on the floor. It still counts.'],
  res: ['Rest days are when you recover and get stronger. A walk is plenty.', 'Feeling flat or cranky for a few days? That is often a sign you need more rest, not more work.', 'Good day to cook a batch. Recipes has a Meal prep filter.', 'Keep protein up on rest days too. Your muscles are still rebuilding.', 'Hunger can feel different on rest days. Stick with your usual meals.'],
};
const tipPool = (hour, kind) => hour < 10 ? TIPS.am : (hour >= 11 && hour < 13) || (hour >= 17 && hour < 19) ? TIPS.meal : hour >= 20 ? TIPS.pm : TIPS[kind];
// a new one each day; skip steps through the rest of the pool
const tipFor = (date, kind, skip = 0) => { const p = tipPool(date.getHours(), kind); return p[(Math.floor(parseKey(dateKey(date)) / 864e5) + skip) % p.length]; };

/* ---------- meal plan: S.wk[monday] = {recipeId: {sv: servings planned, shop: on the shopping list}} ---------- */
// on a weekend you are planning the week ahead
const planMonday = date => dateKey(addDays(monday(date), wdi(date) > 4 ? 7 : 0));
// servings of a recipe logged against a week. Eating it the weekend before counts too, unless that week had it planned
function planEaten(S, mon, id) {
  const m = parseKey(mon), from = S.wk[dateKey(addDays(m, -7))]?.[id] ? mon : dateKey(addDays(m, -2)), to = dateKey(addDays(m, 6));
  let n = 0;
  for (const [k, d] of Object.entries(S.d)) if (k >= from && k <= to) for (const e of d.food || []) if (e.r === id) n += num(e.q) || 1;
  return n;
}
const planRows = (S, mon) => Object.entries(S.wk[mon] || {}).map(([id, x]) => { const r = RECIPES.find(r => r.id === id); return r && { r, ...x, left: Math.max(0, Math.round((x.sv - planEaten(S, mon, id)) * 100) / 100) }; }).filter(Boolean);
const planned = (rows, t) => rows.filter(x => x.r.t === t).reduce((a, x) => a + x.sv, 0);
const shopped = (S, r) => r.ing.every(([k]) => FOODS[k][1] === 'Spices & oils' || S.list[k]);

/* ---------- no-beer stretch: S.beer = {from, to}, "to" is the day it is finished. Slips are counted, never reset ---------- */
const isBeer = n => /\bbeers?\b/i.test(n) && !/root|ginger|non.?alc|alcohol.?free/i.test(n);
const beerDay = d => !!d && (!!d.beer || (d.food || []).some(e => isBeer(e.n)));
const MILES = [[7, '1 week'], [14, '2 weeks'], [30, '30 days'], [60, '60 days'], [91, 'Halfway'], [120, '120 days'], [150, '150 days']];
function beerStatus(S, today) {
  const { from, to } = S.beer || {}, gap = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 864e5);
  if (!from || !to || to <= from || today < from) return null;
  const total = gap(from, to), past = Math.min(total, gap(from, today)), over = today >= to;
  const slips = Object.keys(S.d).filter(k => k >= from && k < to && k <= today && beerDay(S.d[k])).length;
  const next = [...MILES.filter(m => m[0] < total), [total, 'The finish']].find(m => m[0] > past);
  return { total, past, day: Math.min(total, past + 1), over, slips, next: next && { n: next[1], in: next[0] - past } };
}

/* ---------- progress ---------- */
// days shown for a period around a date: 1, Monday to Sunday, or the calendar month
function periodKeys(mode, key) {
  const d = parseKey(key);
  if (mode === 'day') return [key];
  if (mode === 'week') return Array.from({ length: 7 }, (_, i) => dateKey(addDays(monday(d), i)));
  return Array.from({ length: new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() }, (_, i) => dateKey(new Date(d.getFullYear(), d.getMonth(), i + 1)));
}
// calories are on target from 80% to 105% of the goal, so eating far too little does not count as a win
const calHit = (c, goal) => c >= goal * .8 && c <= goal * 1.05;
// per day values, plus avg, hits and "of" for each measure. Today is unfinished: it never lowers a score and stays out of averages once there are other days
function progress(S, keys, today) {
  const g = S.goal, start = Object.keys(S.d).filter(k => S.d[k].food?.length || S.d[k].water).sort()[0] || today;
  const days = keys.map(k => { const d = S.d[k] || {}, type = d.type || S.plan[wdi(parseKey(k))]; return { k, type, cal: sumM((d.food || []).map(entryMacros))[0], p: sumM((d.food || []).map(entryMacros))[1], water: num(d.water), steps: num(d.steps), done: !!d.done, rest: type === 'rest', past: k < today, live: k >= start }; });
  const sum = (f, hit, counts, todayCounts) => {
    const seen = days.filter(d => d.k <= today && d[f] > 0), full = seen.filter(d => d.past), a = full.length ? full : seen, of = days.filter(d => d.past ? counts(d) : d.k === today && todayCounts && hit(d[f]));
    return { soFar: !full.length && !!seen.length, avg: a.length ? a.reduce((n, d) => n + d[f], 0) / a.length : 0, hits: of.filter(d => hit(d[f])).length, of: of.length };
  };
  const wk = days.filter(d => d.done || (d.past && d.live && !d.rest));
  return { days, cal: sum('cal', v => calHit(v, g.cal), d => d.cal > 0, false), p: sum('p', v => v >= g.p, d => d.cal > 0, true), water: sum('water', v => v >= g.water, d => d.live, true), steps: sum('steps', v => v >= g.steps, d => d.steps > 0, true), work: { hits: wk.filter(d => d.done).length, of: wk.length } };
}

/* ---------- the ramp and recovery ---------- */
// past days keep the workout they were planned with when the weekly plan changes. Today keeps its own once started
function freezePast(S, today, now) {
  const start = Object.keys(S.d).filter(k => S.d[k].food?.length || S.d[k].water || S.d[k].sets || S.d[k].done).sort()[0];
  if (start) for (let k = start; k <= today; k = dateKey(addDays(parseKey(k), 1))) {
    const d = S.d[k] || {};
    if (!d.type && (k < today || d.done || d.sets || d.min)) S.d[k] = { ...d, type: S.plan[wdi(parseKey(k))], t: now };
  }
}
function applyStage(S, i, today, now) {
  freezePast(S, today, now);
  S.plan = [...STAGES[i].plan]; S.ramp = { s: i, from: planMonday(parseKey(today)) };
}
// ready after 4 weeks with at least 70% of the sessions done
function stageStatus(S, today) {
  const days = Math.round((parseKey(today) - parseKey(S.ramp.from)) / 864e5), per = S.plan.filter(t => t !== 'rest').length;
  const done = Object.entries(S.d).filter(([k, d]) => k >= S.ramp.from && k <= today && d.done && (d.type || S.plan[wdi(parseKey(k))]) !== 'rest').length, need = Math.round(per * 4 * .7);
  return { week: Math.floor(days / 7) + 1, started: days >= 0, done, need, last: S.ramp.s >= STAGES.length - 1, timeUp: days >= 28, ready: days >= 28 && done >= need };
}
const stageSets = (S, n) => S.ramp && STAGES[S.ramp.s].less ? Math.max(2, n - 1) : n;
// training days finished in a row right before this one; stretch and rest break the run
function trainedInRow(S, key) {
  let n = 0;
  for (let k = dateKey(addDays(parseKey(key), -1)); S.d[k]?.done && !['rest', 'stretch'].includes(S.d[k].type || S.plan[wdi(parseKey(k))]); k = dateKey(addDays(parseKey(k), -1))) n++;
  return n;
}
// "22:30" and 3 -> "7:30 pm"
function hoursBefore(bed, h) {
  const [H, M] = bed.split(':').map(Number), t = (H * 60 + M - h * 60 + 1440) % 1440, hh = Math.floor(t / 60);
  return (hh % 12 || 12) + (t % 60 ? ':' + String(t % 60).padStart(2, '0') : '') + (hh < 12 ? ' am' : ' pm');
}
// heart-healthy: no red or processed meat, and only a little cheese
const NOT_HEART = ['beef', 'sirloin', 'flank', 'pork', 'ham', 'jerky', 'chxsaus', 'delituk'], CHEESE = ['cheddar', 'mozz', 'feta', 'parm', 'stringch'];
const heartOk = r => !r.ing.some(([k]) => NOT_HEART.includes(k)) && r.ing.reduce((a, [k, q, u]) => a + (CHEESE.includes(k) ? q * FOODS[k][6][u] : 0), 0) / r.sv <= 15;
