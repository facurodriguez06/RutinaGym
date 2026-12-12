(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.NutritionCore = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const MEAL_TYPES = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena', 'Snack'];
  const DEFAULT_NUTRITION_GOALS = { calories: 2200, protein: 150, carbs: 240, fat: 70 };
  const NUTRIENTS = ['calories', 'protein', 'carbs', 'fat', 'fiber'];
  const round = (value, places) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return 0;
    const factor = 10 ** places;
    return (Math.round(number * factor + (number >= 0 ? 1e-10 : -1e-10)) / factor) || 0;
  };
  const finite = value => {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  };
  const nonNegative = value => Math.max(0, finite(value));
  const totalsFor = items => {
    const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    (Array.isArray(items) ? items : []).forEach(item => {
      if (!item || typeof item !== 'object') return;
      NUTRIENTS.forEach(key => { totals[key] += finite(item[key]); });
    });
    totals.calories = round(totals.calories, 0);
    ['protein', 'carbs', 'fat', 'fiber'].forEach(key => { totals[key] = round(totals[key], 1); });
    return totals;
  };

  /** Rescale nutrition from preserved base values to a requested gram amount. */
  function recalculateItemByGrams(item, newGrams) {
    const source = item && typeof item === 'object' ? item : {};
    const base = { ...source };
    const baseGrams = Math.max(0, finite(source.baseGrams !== undefined ? source.baseGrams : source.estimatedGrams));
    ['calories', 'protein', 'carbs', 'fat'].forEach(key => {
      const baseKey = `base${key[0].toUpperCase()}${key.slice(1)}`;
      base[baseKey] = finite(source[baseKey] !== undefined ? source[baseKey] : source[key]);
    });
    if (source.baseFiber !== undefined || source.fiber !== undefined) {
      base.baseFiber = finite(source.baseFiber !== undefined ? source.baseFiber : source.fiber);
    } else { delete base.fiber; delete base.baseFiber; }
    base.baseGrams = baseGrams;
    const grams = Math.max(0, finite(newGrams));
    const ratio = baseGrams > 0 ? grams / baseGrams : 0;
    base.estimatedGrams = grams;
    base.calories = round(base.baseCalories * ratio, 0);
    ['protein', 'carbs', 'fat'].forEach(key => { base[key] = round(base[`base${key[0].toUpperCase()}${key.slice(1)}`] * ratio, 1); });
    if (base.baseFiber !== undefined) base.fiber = round(base.baseFiber * ratio, 1);
    return base;
  }

  /** Sum nutrition fields across meal items, treating absent values as zero. */
  function calculateMealTotals(items) { return totalsFor(items); }

  function parseAnalysis(input) {
    if (input && typeof input === 'object' && !Array.isArray(input)) return input;
    if (typeof input !== 'string') return null;
    const text = input.trim();
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    const cleaned = fenced ? fenced[1].trim() : text;
    try { return JSON.parse(cleaned); } catch (_) {
      if (/^\[/.test(cleaned)) return null;
      const start = cleaned.indexOf('{');
      if (start < 0) return null;
      let depth = 0;
      let quoted = false;
      let escaped = false;
      for (let index = start; index < cleaned.length; index += 1) {
        const char = cleaned[index];
        if (quoted) {
          if (escaped) escaped = false;
          else if (char === '\\') escaped = true;
          else if (char === '"') quoted = false;
        } else if (char === '"') quoted = true;
        else if (char === '{') depth += 1;
        else if (char === '}' && --depth === 0) {
          try { return JSON.parse(cleaned.slice(start, index + 1)); } catch (_) { return null; }
        }
      }
      return null;
    }
  }

  function failure(errorCode) {
    return errorCode === 'NO_FOOD_DETECTED'
      ? { ok: false, errorCode, message: 'No se detectó ningún alimento en el análisis.' }
      : { ok: false, errorCode: 'INVALID_AI_RESPONSE', message: 'La respuesta del análisis no tiene un formato válido.' };
  }

  /** Parse and validate an AI analysis into the app's normalized nutrition shape. */
  function normalizeNutritionAnalysis(rawInput) {
    const raw = parseAnalysis(rawInput);
    if (raw && (raw.noFood === true || raw.isFood === false || raw.error === 'NO_FOOD')) return failure('NO_FOOD_DETECTED');
    if (raw && Array.isArray(raw.items) && raw.items.length === 0) return failure('NO_FOOD_DETECTED');
    const validNumber = value => value !== null && value !== '' && typeof value !== 'boolean' && Number.isFinite(Number(value));
    const validItems = raw && Array.isArray(raw.items) && raw.items.every(item => item && typeof item === 'object' && !Array.isArray(item) && typeof item.name === 'string' && item.name.trim() && validNumber(item.estimatedGrams) && ['calories', 'protein', 'carbs', 'fat'].every(key => validNumber(item[key])));
    if (!validItems) return failure('INVALID_AI_RESPONSE');

    const items = raw.items.map((item, index) => {
      const normalized = {
        id: String(item.id || `item-${index + 1}`),
        name: item.name.trim(),
        estimatedGrams: nonNegative(item.estimatedGrams),
        calories: round(nonNegative(item.calories), 0),
        protein: round(nonNegative(item.protein), 1),
        carbs: round(nonNegative(item.carbs), 1),
        fat: round(nonNegative(item.fat), 1),
        fiber: round(nonNegative(item.fiber), 1)
      };
      normalized.baseGrams = normalized.estimatedGrams;
      NUTRIENTS.forEach(key => { normalized[`base${key[0].toUpperCase()}${key.slice(1)}`] = nonNegative(item[key]); });
      return normalized;
    });
    const confidenceValue = String(raw.confidence || '').toLowerCase();
    const confidence = confidenceValue === 'high' || confidenceValue === 'alta' ? 'alta'
      : confidenceValue === 'medium' || confidenceValue === 'media' ? 'media' : 'baja';
    return {
      ok: true,
      data: {
        mealName: typeof raw.mealName === 'string' ? raw.mealName : '',
        items,
        totals: totalsFor(items),
        confidence,
        briefNote: typeof raw.briefNote === 'string' ? raw.briefNote : ''
      }
    };
  }

  /** Aggregate active meals for a date and, when supplied, user. */
  function aggregateDailyNutrition(meals, dateKey, userKey) {
    const filtered = (Array.isArray(meals) ? meals : []).filter(meal => meal && !meal.deleted && meal.dateKey === dateKey && (userKey === undefined || meal.userKey === userKey));
    const totals = totalsFor(filtered.flatMap(meal => Array.isArray(meal.items) ? meal.items : (meal.totals ? [meal.totals] : [])));
    return { dateKey, mealCount: filtered.length, totals, meals: filtered };
  }

  /** Return a new meal list with the meal inserted or replaced by ID. */
  function upsertMeal(meals, meal) {
    const list = Array.isArray(meals) ? meals : [];
    const index = list.findIndex(entry => entry && meal && entry.id === meal.id);
    if (!meal) return list;
    if (index < 0) return [...list, meal];
    const next = list.slice();
    next[index] = meal;
    return next;
  }

  /** Soft-delete a meal by ID and update its modification timestamp. */
  function softDeleteMeal(meals, mealId, nowTs) {
    if (!Array.isArray(meals)) return meals;
    const index = meals.findIndex(meal => meal && meal.id === mealId);
    if (index < 0) return meals;
    const next = meals.slice();
    next[index] = { ...meals[index], deleted: true, updatedAt: nowTs };
    return next;
  }

  /** Clone an active meal onto another date with fresh IDs and timestamps. */
  function repeatMealToDate(meals, sourceMealId, targetDateKey, newId, nowTs) {
    const list = Array.isArray(meals) ? meals : [];
    const source = list.find(meal => meal && meal.id === sourceMealId && !meal.deleted);
    if (!source) return { meals: list, meal: null };
    const items = (Array.isArray(source.items) ? source.items : []).map((item, index) => ({ ...item, id: `${newId}-i${index + 1}` }));
    const meal = { ...source, id: newId, dateKey: targetDateKey, createdAt: nowTs, updatedAt: nowTs, deleted: false, items };
    if (source.totals && typeof source.totals === 'object') meal.totals = { ...source.totals };
    return { meals: [...list, meal], meal };
  }

  return { MEAL_TYPES, DEFAULT_NUTRITION_GOALS, recalculateItemByGrams, calculateMealTotals, normalizeNutritionAnalysis, aggregateDailyNutrition, upsertMeal, softDeleteMeal, repeatMealToDate };
});
