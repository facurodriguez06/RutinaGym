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
