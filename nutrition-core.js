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
  const validNumber = value => value !== null && value !== undefined && value !== '' && typeof value !== 'boolean' && Number.isFinite(Number(value));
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
  const assignBaseFields = (target, source = target) => {
    target.baseGrams = nonNegative(source.baseGrams !== undefined ? source.baseGrams : source.estimatedGrams);
    NUTRIENTS.forEach(key => {
      const baseKey = `base${key[0].toUpperCase()}${key.slice(1)}`;
      target[baseKey] = nonNegative(source[key]);
    });
    return target;
  };

  /** Validate item calories against 4P+4C+9G theoretical energy within a tolerance threshold. */
  function validateItemCalories(item, threshold = 0.25) {
    const source = item && typeof item === 'object' ? item : {};
    const safeThreshold = validNumber(threshold) && Number(threshold) >= 0 ? Number(threshold) : 0.25;
    const protein = round(nonNegative(source.protein), 1);
    const carbs = round(nonNegative(source.carbs), 1);
    const fat = round(nonNegative(source.fat), 1);
    const fiber = round(nonNegative(source.fiber), 1);
    let calories = round(nonNegative(source.calories), 0);
    const theoretical = protein * 4 + carbs * 4 + fat * 9;

    if ((calories <= 0 && theoretical > 0) || (theoretical === 0 && calories > 25)) {
      calories = Math.round(theoretical);
    } else if (theoretical > 0 && Math.abs(calories - theoretical) / theoretical > safeThreshold) {
      calories = Math.round(theoretical);
    }

    return { ...source, calories, protein, carbs, fat, fiber };
  }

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

  function normalizeSuggestedAddons(rawAddons) {
    if (!Array.isArray(rawAddons)) return [];
    const addons = [];
    for (let index = 0; index < rawAddons.length; index += 1) {
      const addon = rawAddons[index];
      const isValid = addon
        && typeof addon === 'object'
        && !Array.isArray(addon)
        && typeof addon.name === 'string'
        && addon.name.trim()
        && ['calories', 'protein', 'carbs', 'fat'].every(key => validNumber(addon[key]));
      if (!isValid) continue;

      const normalized = validateItemCalories({
        id: String(addon.id || `addon-${addons.length + 1}`),
        name: addon.name.trim(),
        estimatedGrams: nonNegative(addon.estimatedGrams),
        calories: round(nonNegative(addon.calories), 0),
        protein: round(nonNegative(addon.protein), 1),
        carbs: round(nonNegative(addon.carbs), 1),
        fat: round(nonNegative(addon.fat), 1),
        fiber: round(nonNegative(addon.fiber), 1),
        enabled: addon.enabled === true
      });
      assignBaseFields(normalized);
      addons.push(normalized);
    }
    return addons;
  }

  function normalizeLabelInfo(rawLabelInfo) {
    if (!rawLabelInfo || typeof rawLabelInfo !== 'object' || Array.isArray(rawLabelInfo)) return null;
    const servingGrams = nonNegative(rawLabelInfo.servingGrams);
    const servingLabel = typeof rawLabelInfo.servingLabel === 'string' ? rawLabelInfo.servingLabel.trim() : '';
    let per100g = null;
    const rawPer100 = rawLabelInfo.per100g;
    if (
      rawPer100
      && typeof rawPer100 === 'object'
      && !Array.isArray(rawPer100)
      && ['calories', 'protein', 'carbs', 'fat'].some(key => validNumber(rawPer100[key]))
    ) {
      const validated = validateItemCalories(rawPer100);
      per100g = {
        calories: validated.calories,
        protein: validated.protein,
        carbs: validated.carbs,
        fat: validated.fat,
        fiber: validated.fiber
      };
    }
    if (!(servingGrams > 0 || servingLabel || per100g)) return null;
    return {
      servingGrams,
      servingLabel,
      per100g
    };
  }

  /** Parse and validate an AI analysis into the app's normalized nutrition shape. */
  function normalizeNutritionAnalysis(rawInput) {
    const raw = parseAnalysis(rawInput);
    if (raw && (raw.noFood === true || raw.isFood === false || raw.error === 'NO_FOOD')) return failure('NO_FOOD_DETECTED');
    if (raw && Array.isArray(raw.items) && raw.items.length === 0) return failure('NO_FOOD_DETECTED');
    const validItems = raw && Array.isArray(raw.items) && raw.items.every(item => item && typeof item === 'object' && !Array.isArray(item) && typeof item.name === 'string' && item.name.trim() && validNumber(item.estimatedGrams) && ['calories', 'protein', 'carbs', 'fat'].every(key => validNumber(item[key])));
    if (!validItems) return failure('INVALID_AI_RESPONSE');

    const items = raw.items.map((item, index) => {
      const preCalories = round(nonNegative(item.calories), 0);
      const normalized = validateItemCalories({
        id: String(item.id || `item-${index + 1}`),
        name: item.name.trim(),
        estimatedGrams: nonNegative(item.estimatedGrams),
        calories: preCalories,
        protein: round(nonNegative(item.protein), 1),
        carbs: round(nonNegative(item.carbs), 1),
        fat: round(nonNegative(item.fat), 1),
        fiber: round(nonNegative(item.fiber), 1)
      });
      assignBaseFields(normalized, {
        estimatedGrams: normalized.estimatedGrams,
        calories: normalized.calories !== preCalories ? normalized.calories : nonNegative(item.calories),
        protein: nonNegative(item.protein),
        carbs: nonNegative(item.carbs),
        fat: nonNegative(item.fat),
        fiber: nonNegative(item.fiber)
      });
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
        briefNote: typeof raw.briefNote === 'string' ? raw.briefNote : '',
        suggestedAddons: normalizeSuggestedAddons(raw.suggestedAddons),
        labelInfo: normalizeLabelInfo(raw.labelInfo)
      }
    };
  }

  /** Classify a meal type based on the hour of day (Date, 0..23 hour, or current time). */
  function classifyMealTypeByHour(dateOrHour) {
    let hour;
    if (dateOrHour instanceof Date && !Number.isNaN(dateOrHour.getTime())) {
      hour = dateOrHour.getHours();
    } else if (typeof dateOrHour === 'number' && Number.isFinite(dateOrHour)) {
      hour = ((Math.floor(dateOrHour) % 24) + 24) % 24;
    } else {
      hour = new Date().getHours();
    }
    if (hour >= 5 && hour <= 10) return 'Desayuno';
    if (hour >= 11 && hour <= 15) return 'Almuerzo';
    if (hour >= 16 && hour <= 19) return 'Merienda';
    if (hour >= 20 && hour <= 23) return 'Cena';
    return 'Snack';
  }

  /** Rescale all meal items immutably from their preserved baseGrams using a multiplier. */
  function applyPortionMultiplier(items, multiplier) {
    if (!Array.isArray(items)) return [];
    const safeMultiplier = nonNegative(multiplier);
    return items.map(item => {
      if (!item || typeof item !== 'object') return item;
      const baseGrams = Math.max(0, finite(item.baseGrams !== undefined ? item.baseGrams : item.estimatedGrams));
      return recalculateItemByGrams(item, round(baseGrams * safeMultiplier, 1));
    });
  }

  /** Flip the enabled flag of a matching suggested addon immutably. */
  function toggleSuggestedAddon(addons, addonId) {
    if (!Array.isArray(addons)) return [];
    return addons.map(addon => (addon && typeof addon === 'object' && addon.id === addonId
      ? { ...addon, enabled: !addon.enabled }
      : addon));
  }

  /** Merge enabled suggested addons as meal items without mutating inputs. */
  function mergeActiveAddons(items, addons) {
    const safeItems = Array.isArray(items) ? items : [];
    const safeAddons = Array.isArray(addons) ? addons : [];
    const enabledAddonsAsItems = safeAddons
      .filter(addon => addon && typeof addon === 'object' && addon.enabled === true)
      .map((addon, index) => {
        const { enabled, ...rest } = addon;
        const normalized = validateItemCalories({
          ...rest,
          id: String(addon.id || `addon-${index + 1}`),
          name: typeof addon.name === 'string' ? addon.name.trim() : '',
          estimatedGrams: nonNegative(addon.estimatedGrams)
        });
        assignBaseFields(normalized, {
          estimatedGrams: addon.baseGrams !== undefined ? addon.baseGrams : normalized.estimatedGrams,
          calories: addon.baseCalories !== undefined ? addon.baseCalories : normalized.calories,
          protein: addon.baseProtein !== undefined ? addon.baseProtein : normalized.protein,
          carbs: addon.baseCarbs !== undefined ? addon.baseCarbs : normalized.carbs,
          fat: addon.baseFat !== undefined ? addon.baseFat : normalized.fat,
          fiber: addon.baseFiber !== undefined ? addon.baseFiber : normalized.fiber
        });
        return normalized;
      });
    return [...safeItems, ...enabledAddonsAsItems];
  }

  /** Normalize an Open Food Facts API v2 product payload into the app's nutrition shape. */
  function normalizeOpenFoodFactsProduct(payload, barcode) {
    const cleanCode = String(barcode || '').trim();
    if (!/^\d{8,14}$/.test(cleanCode)) {
      return { ok: false, errorCode: 'INVALID_BARCODE', message: 'Código de barras inválido.' };
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { ok: false, errorCode: 'UPSTREAM_ERROR', message: 'No se pudo consultar el producto en Open Food Facts.' };
    }
    if (payload.status === 0 || !payload.product || typeof payload.product !== 'object' || Array.isArray(payload.product)) {
      return {
        ok: false,
        errorCode: 'PRODUCT_NOT_FOUND',
        message: 'Producto no encontrado en Open Food Facts. Podés escanear la etiqueta nutricional.'
      };
    }

    const p = payload.product;
    const productName = String(p.product_name_es || p.product_name || p.generic_name || '').trim() || 'Producto empaquetado';
    const brand = String(p.brands || '').split(',')[0].trim();
    const mealName = brand ? `${productName} (${brand})` : productName;

    let servingGrams = 100;
    let servingFallback = true;
    const rawQty = validNumber(p.serving_quantity) ? Number(p.serving_quantity) : NaN;
    if (Number.isFinite(rawQty) && rawQty > 0) {
      servingGrams = rawQty;
      servingFallback = false;
    } else if (typeof p.serving_size === 'string') {
      const match = p.serving_size.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|ml)/i);
      if (match) {
        const parsed = Number(match[1].replace(',', '.'));
        if (Number.isFinite(parsed) && parsed > 0) {
          servingGrams = parsed;
          servingFallback = false;
        }
      }
    }
    const servingText = typeof p.serving_size === 'string' && p.serving_size.trim()
      ? p.serving_size.trim()
      : `${servingGrams} g`;

    const n = p.nutriments && typeof p.nutriments === 'object' ? p.nutriments : {};
    const ratio = servingGrams / 100;
    const pickNutrient = (servingKey, per100gKey) => {
      if (validNumber(n[servingKey])) return nonNegative(n[servingKey]);
      if (validNumber(n[per100gKey])) return nonNegative(n[per100gKey]) * ratio;
      return 0;
    };

    let rawCalories = 0;
    if (validNumber(n['energy-kcal_serving'])) {
      rawCalories = nonNegative(n['energy-kcal_serving']);
    } else if (validNumber(n.energy_serving)) {
      rawCalories = nonNegative(n.energy_serving) / 4.184;
    } else if (validNumber(n['energy-kcal_100g'])) {
      rawCalories = nonNegative(n['energy-kcal_100g']) * ratio;
    } else if (validNumber(n.energy_100g)) {
      rawCalories = (nonNegative(n.energy_100g) / 4.184) * ratio;
    }

    const item = validateItemCalories({
      id: 'item-1',
      name: mealName,
      estimatedGrams: servingGrams,
      calories: round(rawCalories, 0),
      protein: round(pickNutrient('proteins_serving', 'proteins_100g'), 1),
      carbs: round(pickNutrient('carbohydrates_serving', 'carbohydrates_100g'), 1),
      fat: round(pickNutrient('fat_serving', 'fat_100g'), 1),
      fiber: round(pickNutrient('fiber_serving', 'fiber_100g'), 1)
    });
    assignBaseFields(item);

    const items = [item];
    const briefNote = servingFallback
      ? 'Datos oficiales de Open Food Facts (por 100 g; porción no especificada).'
      : `Datos oficiales de Open Food Facts (porción: ${servingText}).`;

    return {
      ok: true,
      data: {
        mealName,
        items,
        totals: totalsFor(items),
        confidence: 'alta',
        suggestedAddons: [],
        barcode: cleanCode,
        brand,
        servingText,
        servingFallback,
        briefNote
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

  return {
    MEAL_TYPES,
    DEFAULT_NUTRITION_GOALS,
    recalculateItemByGrams,
    calculateMealTotals,
    validateItemCalories,
    normalizeNutritionAnalysis,
    classifyMealTypeByHour,
    applyPortionMultiplier,
    toggleSuggestedAddon,
    mergeActiveAddons,
    normalizeOpenFoodFactsProduct,
    aggregateDailyNutrition,
    upsertMeal,
    softDeleteMeal,
    repeatMealToDate
  };
});
