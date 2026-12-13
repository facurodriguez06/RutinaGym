'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const NutritionCore = require('../nutrition-core.js');

const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
const food = (overrides = {}) => ({ id: 'i1', name: 'Avena', estimatedGrams: 100, calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9, fiber: 10.6, ...overrides });
const meal = (overrides = {}) => ({ id: 'm1', dateKey: '2026-12-12', userKey: 'u1', mealType: 'Desayuno', items: [food()], createdAt: 'a', updatedAt: 'a', ...overrides });

test('exports stable meal types and default goals', () => {
  assert.deepEqual(NutritionCore.MEAL_TYPES, ['Desayuno', 'Almuerzo', 'Merienda', 'Cena', 'Snack']);
  assert.deepEqual(NutritionCore.DEFAULT_NUTRITION_GOALS, { calories: 2200, protein: 150, carbs: 240, fat: 70 });
});

test('recalculates from immutable base values across repeated edits, including zero', () => {
  let item = NutritionCore.recalculateItemByGrams(food(), 200);
  assert.equal(item.baseGrams, 100);
  assert.equal(item.calories, 778);
  closeTo(item.protein, 33.8);
  closeTo(item.fiber, 21.2);
  item = NutritionCore.recalculateItemByGrams(item, 50);
  assert.equal(item.calories, 195);
  closeTo(item.protein, 8.5);
  item = NutritionCore.recalculateItemByGrams(food(), 0);
  assert.equal(item.calories, 0);
  assert.equal(item.protein, 0);
  item = NutritionCore.recalculateItemByGrams(item, 150);
  assert.equal(item.calories, 584);
  closeTo(item.protein, 25.4);
  assert.equal(item.baseCalories, 389);
});

test('recalculation handles missing, invalid, negative, and zero-base input cleanly', () => {
  const result = NutritionCore.recalculateItemByGrams(food({ fiber: undefined }), 'bad');
  assert.equal(result.estimatedGrams, 0);
  assert.equal(result.calories, 0);
  assert.equal('fiber' in result, false);
  const nanGrams = NutritionCore.recalculateItemByGrams(food(), NaN);
  assert.equal(nanGrams.estimatedGrams, 0);
  const emptyGrams = NutritionCore.recalculateItemByGrams(food(), '');
  assert.equal(emptyGrams.estimatedGrams, 0);
  const preciseGrams = NutritionCore.recalculateItemByGrams(food(), 12.345);
  assert.equal(preciseGrams.estimatedGrams, 12.345);
  const negative = NutritionCore.recalculateItemByGrams(food(), -20);
  assert.equal(negative.estimatedGrams, 0);
  assert.equal(negative.calories, 0);
  const zeroBase = NutritionCore.recalculateItemByGrams(food({ estimatedGrams: 0 }), 50);
  assert.equal(zeroBase.calories, 0);
});

test('meal totals sum known nutrients and tolerate absent or malformed items', () => {
  assert.deepEqual(NutritionCore.calculateMealTotals([food(), food({ calories: 100, protein: 2, carbs: 3, fat: 4, fiber: undefined })]), {
    calories: 489, protein: 18.9, carbs: 69.3, fat: 10.9, fiber: 10.6
  });
  assert.deepEqual(NutritionCore.calculateMealTotals([null, { calories: 'nope' }]), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
});

test('normalizes object, JSON, fenced JSON, and JSON surrounded by prose', () => {
  const raw = { items: [{ name: 'Manzana', estimatedGrams: 150, calories: 78.15, protein: 0.4, carbs: 20.7, fat: 0.3, fiber: 3.6 }], confidence: 'high', briefNote: 'Una manzana.' };
  for (const input of [raw, JSON.stringify(raw), `\`\`\`json\n${JSON.stringify(raw)}\n\`\`\``, `Análisis: ${JSON.stringify(raw)} Fin.`, `${JSON.stringify(raw)} Fin.`]) {
    const result = NutritionCore.normalizeNutritionAnalysis(input);
    assert.equal(result.ok, true);
    assert.equal(result.data.items.length, 1);
    assert.equal(result.data.items[0].name, 'Manzana');
    assert.equal(result.data.items[0].baseGrams, 150);
    assert.equal(result.data.items[0].baseCalories, 78.15);
    assert.equal(result.data.confidence, 'alta');
    assert.equal(result.data.totals.calories, 78);
  }
});

test('normalizes confidence levels, meal name, and missing optional nutrient fields', () => {
  const result = NutritionCore.normalizeNutritionAnalysis({ mealName: 'Colación', confidence: 'medium', items: [{ name: 'Pera', estimatedGrams: 100, calories: 50, protein: 1, carbs: 12, fat: 0.2 }] });
  assert.equal(result.ok, true);
  assert.equal(result.data.mealName, 'Colación');
  assert.equal(result.data.confidence, 'media');
  assert.equal(result.data.items[0].fiber, 0);
  assert.equal(result.data.items[0].estimatedGrams, 100);
  assert.equal(NutritionCore.normalizeNutritionAnalysis({ items: [{ name: 'Pera', estimatedGrams: 100, calories: 50, protein: 1, carbs: 12, fat: 0.2 }], confidence: 'low' }).data.confidence, 'baja');
});

test('returns distinct Spanish errors for no food and malformed responses', () => {
  const noFoodInputs = [{ items: [] }, { items: [], noFood: true }, { isFood: false }, { error: 'NO_FOOD' }];
  for (const input of noFoodInputs) {
    const result = NutritionCore.normalizeNutritionAnalysis(input);
    assert.equal(result.ok, false);
    assert.equal(result.errorCode, 'NO_FOOD_DETECTED');
    assert.match(result.message, /alimento/i);
  }
  for (const input of ['not json', '{broken', { foo: 'bar' }, { items: [{ name: 'x' }] }]) {
    const result = NutritionCore.normalizeNutritionAnalysis(input);
    assert.equal(result.ok, false);
    assert.equal(result.errorCode, 'INVALID_AI_RESPONSE');
    assert.match(result.message, /respuesta/i);
  }
});

test('aggregates only matching active date and optional user meals', () => {
  const meals = [meal(), meal({ id: 'm2', userKey: 'u2' }), meal({ id: 'm3', dateKey: '2026-12-11' }), meal({ id: 'm4', deleted: true })];
  const result = NutritionCore.aggregateDailyNutrition(meals, '2026-12-12', 'u1');
  assert.equal(result.dateKey, '2026-12-12');
  assert.equal(result.mealCount, 1);
  assert.equal(result.meals[0].id, 'm1');
  assert.equal(result.totals.calories, 389);
  assert.equal(NutritionCore.aggregateDailyNutrition(meals, '2026-12-12').mealCount, 2);
});

test('upserts immutably without changing the input array', () => {
  const original = [meal()];
  const updated = NutritionCore.upsertMeal(original, meal({ id: 'm2' }));
  assert.deepEqual(original.map(x => x.id), ['m1']);
  assert.deepEqual(updated.map(x => x.id), ['m1', 'm2']);
  const replaced = NutritionCore.upsertMeal(original, meal({ updatedAt: 'b' }));
  assert.equal(replaced[0].updatedAt, 'b');
  assert.equal(original[0].updatedAt, 'a');
});

test('soft deletes immutably and refreshes update timestamp', () => {
  const original = [meal()];
  const updated = NutritionCore.softDeleteMeal(original, 'm1', 'now');
  assert.equal(updated[0].deleted, true);
  assert.equal(updated[0].updatedAt, 'now');
  assert.equal(original[0].deleted, undefined);
  assert.equal(NutritionCore.softDeleteMeal(original, 'missing', 'now'), original);
});

test('repeats active meal with fresh IDs, target date, timestamps, and cloned items', () => {
  const original = [meal()];
  const result = NutritionCore.repeatMealToDate(original, 'm1', '2026-12-13', 'm2', 'now');
  assert.equal(result.meal.id, 'm2');
  assert.equal(result.meal.dateKey, '2026-12-13');
  assert.equal(result.meal.createdAt, 'now');
  assert.equal(result.meal.updatedAt, 'now');
  assert.notEqual(result.meal.items, original[0].items);
  assert.notEqual(result.meal.items[0], original[0].items[0]);
  assert.equal(result.meal.items[0].id, 'm2-i1');
  assert.equal(result.meals.length, 2);
  assert.equal(original.length, 1);
  assert.deepEqual(NutritionCore.repeatMealToDate(original, 'absent', '2026-12-13', 'm3', 'now'), { meals: original, meal: null });
  const deleted = [meal({ deleted: true })];
  assert.deepEqual(NutritionCore.repeatMealToDate(deleted, 'm1', '2026-12-13', 'm3', 'now'), { meals: deleted, meal: null });
});

test('publishes the same API on the browser global', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../nutrition-core.js'), 'utf8');
  const context = { window: {} };
  vm.runInNewContext(source, context);
  assert.deepEqual(Array.from(context.window.NutritionCore.MEAL_TYPES), NutritionCore.MEAL_TYPES);
  assert.equal(typeof context.window.NutritionCore.normalizeNutritionAnalysis, 'function');
  for (const fn of [
    'validateItemCalories',
    'classifyMealTypeByHour',
    'applyPortionMultiplier',
    'toggleSuggestedAddon',
    'mergeActiveAddons',
    'normalizeOpenFoodFactsProduct'
  ]) {
    assert.equal(typeof context.window.NutritionCore[fn], 'function', `Expected ${fn} on window.NutritionCore`);
  }
});

test('clamps negative AI nutrient values and estimatedGrams to zero in normalizeNutritionAnalysis', () => {
  const result = NutritionCore.normalizeNutritionAnalysis({
    mealName: 'Plato extraño',
    confidence: 'alta',
    items: [
      {
        name: 'Alimento negativo',
        estimatedGrams: -120,
        calories: -350,
        protein: -25,
        carbs: -40,
        fat: -10,
        fiber: -5,
      },
    ],
  });

  assert.equal(result.ok, true);
  const [item] = result.data.items;
  assert.equal(item.estimatedGrams, 0);
  assert.equal(item.baseGrams, 0);
  assert.equal(item.calories, 0);
  assert.equal(item.baseCalories, 0);
  assert.equal(item.protein, 0);
  assert.equal(item.baseProtein, 0);
  assert.equal(item.carbs, 0);
  assert.equal(item.baseCarbs, 0);
  assert.equal(item.fat, 0);
  assert.equal(item.baseFat, 0);
  assert.equal(item.fiber, 0);
  assert.equal(item.baseFiber, 0);
  assert.deepEqual(result.data.totals, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
});

test('validateItemCalories enforces 4P+4C+9G bounds, zero rules, threshold, and preserves fields', () => {
  const coherent = NutritionCore.validateItemCalories({
    id: 'x1',
    name: 'Pollo con arroz',
    estimatedGrams: 200,
    calories: 275,
    protein: 30,
    carbs: 20,
    fat: 10,
    fiber: 2,
    extra: 'keep'
  });
  assert.equal(coherent.calories, 275);
  assert.equal(coherent.extra, 'keep');

  const inflated = NutritionCore.validateItemCalories({
    name: 'Pollo',
    calories: 900,
    protein: 30,
    carbs: 20,
    fat: 10
  });
  assert.equal(inflated.calories, 290);
  assert.equal(inflated.fiber, 0);

  const zeroCals = NutritionCore.validateItemCalories({
    name: 'Pollo',
    calories: 0,
    protein: 30,
    carbs: 20,
    fat: 10
  });
  assert.equal(zeroCals.calories, 290);

  const zeroMacrosHighCals = NutritionCore.validateItemCalories({
    name: 'Agua',
    calories: 100,
    protein: 0,
    carbs: 0,
    fat: 0
  });
  assert.equal(zeroMacrosHighCals.calories, 0);

  const zeroMacrosTraceCals = NutritionCore.validateItemCalories({
    name: 'Gaseosa light',
    calories: 15,
    protein: 0,
    carbs: 0,
    fat: 0
  });
  assert.equal(zeroMacrosTraceCals.calories, 15);

  const strictThreshold = NutritionCore.validateItemCalories({
    name: 'Snack',
    calories: 320,
    protein: 30,
    carbs: 20,
    fat: 10
  }, 0.05);
  assert.equal(strictThreshold.calories, 290);

  const negativeMacros = NutritionCore.validateItemCalories({
    calories: -10,
    protein: -5,
    carbs: 10,
    fat: 2
  });
  assert.equal(negativeMacros.protein, 0);
  assert.equal(negativeMacros.calories, 58);
});

test('normalizeNutritionAnalysis corrects incoherent calories and normalizes suggestedAddons and labelInfo', () => {
  const result = NutritionCore.normalizeNutritionAnalysis({
    mealName: 'Pollo grillado',
    confidence: 'alta',
    items: [
      { name: 'Pechuga', estimatedGrams: 150, calories: 900, protein: 30, carbs: 20, fat: 10, fiber: 0 },
      { name: 'Arroz', estimatedGrams: 100, calories: 0, protein: 2.5, carbs: 28, fat: 0.3, fiber: 0.4 }
    ],
    suggestedAddons: [
      { id: 'oil-1', name: 'Aceite de oliva', estimatedGrams: 10, calories: 250, protein: 0, carbs: 0, fat: 10, enabled: true },
      { name: 'Queso rallado', estimatedGrams: 15, calories: 60, protein: 5, carbs: 0.5, fat: 4.5, fiber: 0 },
      null,
      { name: '   ', calories: 50, protein: 1, carbs: 1, fat: 1 },
      { name: 'Malformado', calories: 'nope', protein: 1, carbs: 1, fat: 1 }
    ],
    labelInfo: {
      servingGrams: 30,
      servingLabel: '1 porción (30 g)',
      per100g: { calories: 999, protein: 20, carbs: 10, fat: 5, fiber: 3 }
    }
  });

  assert.equal(result.ok, true);
  assert.equal(result.data.items[0].calories, 290);
  assert.equal(result.data.items[0].baseCalories, 290);
  assert.equal(result.data.items[1].calories, 125);
  assert.equal(result.data.items[1].baseCalories, 125);
  assert.equal(result.data.totals.calories, 415);

  assert.equal(result.data.suggestedAddons.length, 2);
  assert.deepEqual(result.data.suggestedAddons[0], {
    id: 'oil-1',
    name: 'Aceite de oliva',
    estimatedGrams: 10,
    calories: 90,
    protein: 0,
    carbs: 0,
    fat: 10,
    fiber: 0,
    enabled: true,
    baseGrams: 10,
    baseCalories: 90,
    baseProtein: 0,
    baseCarbs: 0,
    baseFat: 10,
    baseFiber: 0
  });
  assert.equal(result.data.suggestedAddons[1].enabled, false);
  assert.equal(result.data.suggestedAddons[1].calories, 60);

  assert.deepEqual(result.data.labelInfo, {
    servingGrams: 30,
    servingLabel: '1 porción (30 g)',
    per100g: { calories: 165, protein: 20, carbs: 10, fat: 5, fiber: 3 }
  });

  const minimal = NutritionCore.normalizeNutritionAnalysis({
    items: [{ name: 'Huevo', estimatedGrams: 60, calories: 85, protein: 7.5, carbs: 0.6, fat: 6 }]
  });
  assert.deepEqual(minimal.data.suggestedAddons, []);
  assert.equal(minimal.data.labelInfo, null);
});

test('classifyMealTypeByHour maps hours and Dates to expected meal types', () => {
  assert.equal(NutritionCore.classifyMealTypeByHour(5), 'Desayuno');
  assert.equal(NutritionCore.classifyMealTypeByHour(7), 'Desayuno');
  assert.equal(NutritionCore.classifyMealTypeByHour(10), 'Desayuno');
  assert.equal(NutritionCore.classifyMealTypeByHour(11), 'Almuerzo');
  assert.equal(NutritionCore.classifyMealTypeByHour(13), 'Almuerzo');
  assert.equal(NutritionCore.classifyMealTypeByHour(15), 'Almuerzo');
  assert.equal(NutritionCore.classifyMealTypeByHour(16), 'Merienda');
  assert.equal(NutritionCore.classifyMealTypeByHour(17), 'Merienda');
  assert.equal(NutritionCore.classifyMealTypeByHour(19), 'Merienda');
  assert.equal(NutritionCore.classifyMealTypeByHour(20), 'Cena');
  assert.equal(NutritionCore.classifyMealTypeByHour(21), 'Cena');
  assert.equal(NutritionCore.classifyMealTypeByHour(23), 'Cena');
  assert.equal(NutritionCore.classifyMealTypeByHour(0), 'Snack');
  assert.equal(NutritionCore.classifyMealTypeByHour(2), 'Snack');
  assert.equal(NutritionCore.classifyMealTypeByHour(4), 'Snack');
  assert.equal(NutritionCore.classifyMealTypeByHour(new Date(2026, 11, 13, 14, 30)), 'Almuerzo');
  assert.ok(NutritionCore.MEAL_TYPES.includes(NutritionCore.classifyMealTypeByHour()));
});

test('applyPortionMultiplier rescales items immutably from baseGrams and clamps negative multiplier', () => {
  const original = [
    {
      id: 'i1',
      name: 'Avena',
      estimatedGrams: 100,
      calories: 389,
      protein: 16.9,
      carbs: 66.3,
      fat: 6.9,
      fiber: 10.6,
      baseGrams: 100,
      baseCalories: 389,
      baseProtein: 16.9,
      baseCarbs: 66.3,
      baseFat: 6.9,
      baseFiber: 10.6
    }
  ];
  const scaled15 = NutritionCore.applyPortionMultiplier(original, 1.5);
  assert.notEqual(scaled15, original);
  assert.notEqual(scaled15[0], original[0]);
  assert.equal(original[0].estimatedGrams, 100);
  assert.equal(scaled15[0].estimatedGrams, 150);
  assert.equal(scaled15[0].calories, 584);
  closeTo(scaled15[0].protein, 25.4);

  const scaled05 = NutritionCore.applyPortionMultiplier(scaled15, 0.5);
  assert.equal(scaled05[0].estimatedGrams, 50);
  assert.equal(scaled05[0].calories, 195);

  const clampedNeg = NutritionCore.applyPortionMultiplier(original, -2);
  assert.equal(clampedNeg[0].estimatedGrams, 0);
  assert.equal(clampedNeg[0].calories, 0);
});

test('toggleSuggestedAddon flips enabled immutably and mergeActiveAddons appends enabled addons cleanly', () => {
  const items = [food({ id: 'i1', calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9, fiber: 10.6 })];
  const addons = [
    {
      id: 'a1',
      name: 'Aceite de oliva',
      estimatedGrams: 10,
      calories: 90,
      protein: 0,
      carbs: 0,
      fat: 10,
      fiber: 0,
      enabled: false,
      baseGrams: 10,
      baseCalories: 90,
      baseProtein: 0,
      baseCarbs: 0,
      baseFat: 10,
      baseFiber: 0
    },
    {
      id: 'a2',
      name: 'Semillas de chía',
      estimatedGrams: 10,
      calories: 49,
      protein: 1.7,
      carbs: 4.2,
      fat: 3.1,
      fiber: 3.4,
      enabled: false
    }
  ];

  const toggled = NutritionCore.toggleSuggestedAddon(addons, 'a1');
  assert.notEqual(toggled, addons);
  assert.equal(addons[0].enabled, false);
  assert.equal(toggled[0].enabled, true);
  assert.equal(toggled[1].enabled, false);

  const merged = NutritionCore.mergeActiveAddons(items, toggled);
  assert.equal(items.length, 1);
  assert.equal(merged.length, 2);
  assert.equal(merged[1].name, 'Aceite de oliva');
  assert.equal(NutritionCore.calculateMealTotals(merged).calories, 479);
});

test('normalizeOpenFoodFactsProduct validates barcodes, errors, serving parsing, and nutriments', () => {
  for (const badCode of ['', null, undefined, '1234567', '123456789012345', '77900abc1234']) {
    const res = NutritionCore.normalizeOpenFoodFactsProduct({}, badCode);
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'INVALID_BARCODE');
  }

  const upstreamErr = NutritionCore.normalizeOpenFoodFactsProduct(null, '7790040123456');
  assert.equal(upstreamErr.ok, false);
  assert.equal(upstreamErr.errorCode, 'UPSTREAM_ERROR');

  for (const notFoundPayload of [{ status: 0 }, { status: 1, product: null }]) {
    const notFound = NutritionCore.normalizeOpenFoodFactsProduct(notFoundPayload, '7790040123456');
    assert.equal(notFound.ok, false);
    assert.equal(notFound.errorCode, 'PRODUCT_NOT_FOUND');
  }

  const fullHit = NutritionCore.normalizeOpenFoodFactsProduct({
    status: 1,
    product: {
      product_name_es: 'Yogur Proteico Vainilla',
      brands: 'Ser, Danone',
      serving_quantity: 170,
      serving_size: '1 pote (170 g)',
      nutriments: {
        'energy-kcal_serving': 110,
        proteins_serving: 15,
        carbohydrates_serving: 9,
        fat_serving: 1.5,
        fiber_serving: 0
      }
    }
  }, '7790040123456');

  assert.equal(fullHit.ok, true);
  assert.equal(fullHit.data.mealName, 'Yogur Proteico Vainilla (Ser)');
  assert.equal(fullHit.data.brand, 'Ser');
  assert.equal(fullHit.data.barcode, '7790040123456');
  assert.equal(fullHit.data.confidence, 'alta');
  assert.equal(fullHit.data.servingFallback, false);
  assert.equal(fullHit.data.servingText, '1 pote (170 g)');
  assert.deepEqual(fullHit.data.suggestedAddons, []);
  assert.equal(fullHit.data.items[0].estimatedGrams, 170);
  assert.equal(fullHit.data.items[0].calories, 110);
  assert.equal(fullHit.data.items[0].baseCalories, 110);
  assert.equal(fullHit.data.totals.protein, 15);

  const kjAndRegex = NutritionCore.normalizeOpenFoodFactsProduct({
    status: 1,
    product: {
      product_name: 'Barrita Cereal',
      serving_size: '1 unidad 35,5 g',
      nutriments: {
        energy_serving: 627.6,
        proteins_100g: 10,
        carbohydrates_100g: 60,
        fat_100g: 12,
        fiber_100g: 5
      }
    }
  }, '77900401');
  assert.equal(kjAndRegex.ok, true);
  assert.equal(kjAndRegex.data.servingFallback, false);
  assert.equal(kjAndRegex.data.items[0].estimatedGrams, 35.5);
  assert.equal(kjAndRegex.data.items[0].calories, 150);
  closeTo(kjAndRegex.data.items[0].protein, 3.6);
  closeTo(kjAndRegex.data.items[0].carbs, 21.3);
  closeTo(kjAndRegex.data.items[0].fat, 4.3);

  const fallback100g = NutritionCore.normalizeOpenFoodFactsProduct({
    status: 1,
    product: {
      generic_name: 'Avena instantánea',
      nutriments: {
        'energy-kcal_100g': 900,
        proteins_100g: 14,
        carbohydrates_100g: 66,
        fat_100g: 7,
        fiber_100g: 10
      }
    }
  }, '001234567890');
  assert.equal(fallback100g.ok, true);
  assert.equal(fallback100g.data.servingFallback, true);
  assert.equal(fallback100g.data.items[0].estimatedGrams, 100);
  assert.equal(fallback100g.data.items[0].calories, 383);
  assert.equal(fallback100g.data.totals.calories, 383);
});

test('normalizeLabelInfo returns null for empty objects or empty per100g and preserves partial valid labelInfo', () => {
  const baseItem = [{ name: 'Yogur', estimatedGrams: 170, calories: 110, protein: 15, carbs: 9, fat: 1.5 }];

  const emptyLabel = NutritionCore.normalizeNutritionAnalysis({ items: baseItem, labelInfo: {} });
  assert.equal(emptyLabel.ok, true);
  assert.equal(emptyLabel.data.labelInfo, null);

  const emptyPer100 = NutritionCore.normalizeNutritionAnalysis({ items: baseItem, labelInfo: { per100g: {} } });
  assert.equal(emptyPer100.ok, true);
  assert.equal(emptyPer100.data.labelInfo, null);

  const fiberOnlyPer100 = NutritionCore.normalizeNutritionAnalysis({
    items: baseItem,
    labelInfo: { servingGrams: 0, servingLabel: '   ', per100g: { fiber: 2 } }
  });
  assert.equal(fiberOnlyPer100.ok, true);
  assert.equal(fiberOnlyPer100.data.labelInfo, null);

  const servingOnly = NutritionCore.normalizeNutritionAnalysis({
    items: baseItem,
    labelInfo: { servingGrams: 30, per100g: {} }
  });
  assert.equal(servingOnly.ok, true);
  assert.deepEqual(servingOnly.data.labelInfo, {
    servingGrams: 30,
    servingLabel: '',
    per100g: null
  });

  const per100Only = NutritionCore.normalizeNutritionAnalysis({
    items: baseItem,
    labelInfo: { per100g: { calories: 200, protein: 10, carbs: 20, fat: 8 } }
  });
  assert.equal(per100Only.ok, true);
  assert.deepEqual(per100Only.data.labelInfo, {
    servingGrams: 0,
    servingLabel: '',
    per100g: { calories: 200, protein: 10, carbs: 20, fat: 8, fiber: 0 }
  });
});
