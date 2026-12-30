(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./catalog-core.js"));
  } else {
    root.AiRoutineCore = factory(root.CatalogCore);
  }
})(typeof window === "object" ? window : globalThis, function (catalog) {
  "use strict";

  const VALID_GOALS = Object.freeze(["hipertrofia", "fuerza", "definicion", "resistencia", "salud_general"]);
  const VALID_LEVELS = Object.freeze(["principiante", "intermedio", "avanzado"]);
  const VALID_MODES = Object.freeze(["generate", "refine"]);

  const GOAL_LABELS = Object.freeze({
    hipertrofia: "Hipertrofia (ganancia muscular)",
    fuerza: "Fuerza",
    definicion: "Definición / pérdida de grasa",
    resistencia: "Resistencia muscular",
    salud_general: "Salud general y acondicionamiento",
  });

  const LEVEL_LABELS = Object.freeze({
    principiante: "Principiante",
    intermedio: "Intermedio",
    avanzado: "Avanzado",
  });

  const MAP_MUSCLE_TO_LEGACY = Object.freeze({
    pierna_gluteo: "quads",
    pecho: "chest",
    espalda: "lats",
    hombros_trapecios: "shoulders",
    biceps_antebrazo: "biceps",
    triceps: "triceps",
    core: "abs",
  });

  const UNSAFE_TEXT_RE = /[<>]|\b(?:[a-z][a-z\d+.-]*:\/\/|(?:javascript|data|vbscript):|www\.)/iu;
  const EXERCISE_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const REPS_RE = /^(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/;
  const MAX_EXERCISES_PER_DAY = 12;
  const SINGLE_LINE_CTRL_RE = /[\p{Cc}\p{Cf}]/u;
  const MULTILINE_CTRL_RE = /[^\P{Cc}\n\t]|\p{Cf}/u;

  function sanitizeReps(value) {
    if (typeof value !== "number" && typeof value !== "string") return null;
    const match = String(value).trim().match(REPS_RE);
    if (!match) return null;
    const from = boundedInt(match[1], 1, 100);
    const to = match[2] === undefined ? from : boundedInt(match[2], 1, 100);
    if (from === null || to === null || to < from) return null;
    return from === to ? String(from) : `${from}-${to}`;
  }

  function sanitizeText(value, maxLen, { allowEmpty = true, multiline = false } = {}) {
    if (value === undefined || value === null) return allowEmpty ? "" : null;
    if (typeof value !== "string") return null;
    const cleaned = (multiline ? value.replace(/\r\n?/g, "\n") : value).trim();
    if (!cleaned && !allowEmpty) return null;
    const ctrl = multiline ? MULTILINE_CTRL_RE : SINGLE_LINE_CTRL_RE;
    if ([...cleaned].length > maxLen || UNSAFE_TEXT_RE.test(cleaned) || ctrl.test(cleaned)) {
      return null;
    }
    return cleaned;
  }

  function boundedInt(value, min, max) {
    if (typeof value !== "number" && (typeof value !== "string" || !/^\d+$/.test(value.trim()))) {
      return null;
    }
    const n = Number(value);
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  }

  function normalizeStringList(rawList, allowedList, defaultList) {
    if (rawList === undefined || rawList === null) return [...defaultList];
    if (!Array.isArray(rawList)) return null;
    const seen = new Set();
    const out = [];
    for (const item of rawList) {
      if (typeof item !== "string" || !allowedList.includes(item)) return null;
      if (!seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
    }
    return out;
  }

  function fail(error, errorCode = "INVALID_REQUEST") {
    return { ok: false, errorCode, error };
  }

  function validateGenerateRequest(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return fail("Solicitud inválida.");
    }

    const mode = body.mode === undefined ? "generate" : body.mode;
    if (typeof mode !== "string" || !VALID_MODES.includes(mode)) {
      return fail("Modo inválido. Usá generate o refine.");
    }

    const includeCustomExercises = body.includeCustomExercises === undefined
      ? true
      : Boolean(body.includeCustomExercises);

    if (mode === "refine") {
      const instruction = sanitizeText(body.instruction, 400, { allowEmpty: false, multiline: true });
      if (!instruction) {
        return fail("Escribí una instrucción válida (máx. 400 caracteres, sin enlaces ni etiquetas).");
      }

      const prev = body.previousRoutine;
      if (!prev || typeof prev !== "object" || Array.isArray(prev)) {
        return fail("Falta la rutina previa para refinar.");
      }

      const prevName = sanitizeText(prev.name || "Rutina IA", 100, { allowEmpty: false });
      const rawDays = Array.isArray(prev.data) ? prev.data : Array.isArray(prev.days) ? prev.days : null;
      if (!prevName || !rawDays || rawDays.length === 0 || rawDays.length > 7) {
        return fail("La rutina previa debe incluir entre 1 y 7 días.");
      }

      const compactDays = [];
      for (const d of rawDays) {
        if (!d || typeof d !== "object" || !Array.isArray(d.exercises) || d.exercises.length === 0) {
          return fail("Cada día de la rutina previa debe tener ejercicios.");
        }
        const dayLabel = sanitizeText(d.day, 100, { allowEmpty: false });
        const dayTitle = sanitizeText(d.title || d.day, 100, { allowEmpty: false });
        if (!dayLabel || !dayTitle) return fail("Los nombres de días previos son inválidos.");

        const exercises = [];
        for (const ex of d.exercises.slice(0, MAX_EXERCISES_PER_DAY)) {
          const rawId = typeof ex?.exerciseId === "string" ? ex.exerciseId.trim() : "";
          if (rawId && (rawId.length > 100 || !EXERCISE_ID_RE.test(rawId))) {
            return fail("Un ejercicio previo tiene un identificador inválido.");
          }
          const name = sanitizeText(ex?.exerciseName || ex?.name || "", 100, { allowEmpty: true });
          if (name === null) return fail("Un ejercicio previo tiene un nombre inválido.");
          const sets = boundedInt(ex?.sets ?? 3, 1, 20) ?? 3;
          const restSec = boundedInt(ex?.restSec ?? 90, 15, 600) ?? 90;
          const reps = sanitizeReps(ex?.reps) || "8-12";
          const notes = sanitizeText(ex?.notes ?? "", 200, { allowEmpty: true, multiline: true });
          if (notes === null) return fail("Una nota previa contiene texto inválido.");
          exercises.push({ exerciseId: rawId || null, exerciseName: name || "", sets, reps, restSec, notes });
        }
        compactDays.push({ day: dayLabel, title: dayTitle, exercises });
      }

      const equipment = normalizeStringList(body.equipment, catalog.EQUIPMENT, catalog.EQUIPMENT);
      if (equipment === null || equipment.length === 0) {
        return fail("Equipamiento inválido.");
      }

      return {
        ok: true,
        value: {
          mode: "refine",
          instruction,
          previousRoutine: { name: prevName, data: compactDays },
          equipment,
          includeCustomExercises,
        },
      };
    }

    const goal = body.goal;
    if (typeof goal !== "string" || !VALID_GOALS.includes(goal)) {
      return fail("Elegí un objetivo válido.");
    }

    const level = body.level;
    if (typeof level !== "string" || !VALID_LEVELS.includes(level)) {
      return fail("Elegí un nivel de experiencia válido.");
    }

    const daysPerWeek = boundedInt(body.daysPerWeek, 2, 6);
    if (daysPerWeek === null) {
      return fail("Elegí entre 2 y 6 días por semana.");
    }

    const sessionMinutes = boundedInt(body.sessionMinutes ?? 60, 20, 120);
    if (sessionMinutes === null) {
      return fail("La duración debe estar entre 20 y 120 minutos.");
    }

    const equipment = normalizeStringList(body.equipment, catalog.EQUIPMENT, catalog.EQUIPMENT);
    if (equipment === null || equipment.length === 0) {
      return fail("Seleccioná al menos un tipo de equipamiento válido.");
    }

    const focusMuscles = normalizeStringList(body.focusMuscles, catalog.MUSCLE_GROUPS, []);
    if (focusMuscles === null) {
      return fail("Grupos musculares de enfoque inválidos.");
    }

    const notes = sanitizeText(body.notes ?? "", 400, { allowEmpty: true, multiline: true });
    if (notes === null) {
      return fail("Las notas o limitaciones no admiten enlaces, etiquetas HTML ni más de 400 caracteres.");
    }

    return {
      ok: true,
      value: {
        mode: "generate",
        goal,
        level,
        daysPerWeek,
        sessionMinutes,
        equipment,
        focusMuscles,
        includeCustomExercises,
        notes,
      },
    };
  }

  function buildCatalogSummaryForPrompt(baseExercises, customExercises = [], options = {}) {
    const baseList = Array.isArray(baseExercises) ? baseExercises : [];
    const customList = Array.isArray(customExercises) ? customExercises : [];
    const includeCustom = options.includeCustomExercises !== false;
    const equipmentFilter = Array.isArray(options.equipment) && options.equipment.length > 0
      ? new Set(options.equipment)
      : null;

    const activeCustom = includeCustom
      ? customList.filter((item) => item && !item.archived && item.id)
      : [];

    const matchesEquipment = (item) => !equipmentFilter || equipmentFilter.has(item.equipment);

    const matchedBase = baseList.filter(matchesEquipment);
    const matchedCustom = activeCustom.filter(matchesEquipment);
    const combinedMatched = [...matchedBase, ...matchedCustom];

    // If equipment filtering leaves too few options, fall back to the full base catalog plus custom exercises.
    const chosen = combinedMatched.length >= 6
      ? combinedMatched
      : [...baseList, ...activeCustom];

    return chosen.map((item) => ({
      id: item.id,
      name: item.name,
      muscleGroup: item.muscleGroup,
      secondaryMuscles: Array.isArray(item.secondaryMuscles) ? [...item.secondaryMuscles] : [],
      equipment: item.equipment,
      movementPattern: item.movementPattern || null,
      difficulty: item.difficulty || "intermedio",
      source: item.source === "custom" ? "custom" : "base",
      notes: typeof item.notes === "string" ? item.notes : "",
      defaultSets: item.defaultSets || 3,
      defaultReps: item.defaultReps || "8-12",
      defaultRestSec: item.defaultRestSec || 90,
    }));
  }

  function buildRoutineGenerationPrompt(request, catalogList) {
    const compactCatalog = (Array.isArray(catalogList) ? catalogList : []).map((e) => ({
      id: e.id,
      name: e.name,
      muscleGroup: e.muscleGroup,
      equipment: e.equipment,
      movementPattern: e.movementPattern,
      defaultSets: e.defaultSets,
      defaultReps: e.defaultReps,
      defaultRestSec: e.defaultRestSec,
    }));

    const schemaLine = '{"name":"Nombre de la rutina","rationale":"Explicación breve en español","days":[{"day":"Día 1","title":"Enfoque","exercises":[{"exerciseId":"id-exacto-del-catalogo","sets":3,"reps":"8-12","restSec":90,"notes":"Tip técnico breve"}]}]}';

    if (request.mode === "refine") {
      return [
        "Sos Coach Vigor, un entrenador personal experto en programación de fuerza e hipertrofia.",
        "Debés modificar la rutina previa siguiendo únicamente la instrucción del usuario.",
        "Reglas estrictas:",
        "- Respondé EXCLUSIVAMENTE con un objeto JSON válido (sin texto extra ni markdown).",
        "- Cada ejercicio DEBE usar un `exerciseId` exacto de la lista `CATALOGO_PERMITIDO`. Prohibido inventar IDs.",
        "- Preservá los días y ejercicios que no requieran cambios.",
        "- `sets`: entero 1-20. `reps`: número o rango ascendente 1-100 (ej. \"8-12\"). `restSec`: entero 15-600.",
        "- Sin HTML, sin URLs, todo en español neutro/profesional.",
        `Esquema exacto: ${schemaLine}`,
        `RUTINA_PREVIA: ${JSON.stringify(request.previousRoutine)}`,
        `INSTRUCCION: ${request.instruction}`,
        `CATALOGO_PERMITIDO: ${JSON.stringify(compactCatalog)}`,
      ].join("\n");
    }

    const lines = [
      "Sos Coach Vigor, un entrenador personal experto en programación de fuerza e hipertrofia.",
      "Diseñá una rutina semanal completa, segura y equilibrada usando EXCLUSIVAMENTE ejercicios del catálogo permitido.",
      "Reglas estrictas:",
      "- Respondé EXCLUSIVAMENTE con un objeto JSON válido (sin texto extra ni markdown).",
      `- Creá exactamente ${request.daysPerWeek} días de entrenamiento coherentes.`,
      "- Cada ejercicio DEBE usar un `exerciseId` exacto de `CATALOGO_PERMITIDO`. Prohibido inventar IDs o nombres fuera de la lista.",
      "- Ajustá el volumen (3 a 6 ejercicios por día) a la duración indicada.",
      "- `sets`: entero 1-20. `reps`: número o rango ascendente 1-100 (ej. \"8-12\"). `restSec`: entero 15-600.",
      "- Sin HTML, sin URLs, todo en español neutro/profesional.",
      `Esquema exacto: ${schemaLine}`,
      `Objetivo: ${GOAL_LABELS[request.goal] || request.goal}`,
      `Nivel: ${LEVEL_LABELS[request.level] || request.level}`,
      `Días por semana: ${request.daysPerWeek}`,
      `Duración por sesión: ${request.sessionMinutes} minutos`,
      `Equipamiento disponible: ${request.equipment.join(", ")}`,
    ];
    if (request.focusMuscles && request.focusMuscles.length > 0) {
      lines.push(`Prioridad muscular: ${request.focusMuscles.join(", ")}`);
    }
    if (request.notes) {
      lines.push(`Limitaciones o preferencias: ${request.notes}`);
    }
    lines.push(`CATALOGO_PERMITIDO: ${JSON.stringify(compactCatalog)}`);
    return lines.join("\n");
  }

  function extractJsonPayload(rawText) {
    if (typeof rawText !== "string") return null;
    const trimmed = rawText.trim();
    if (!trimmed) return null;

    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    const candidate = fenced ? fenced[1].trim() : trimmed;
    try {
      return JSON.parse(candidate);
    } catch (_) {
      const start = candidate.indexOf("{");
      const end = candidate.lastIndexOf("}");
      if (start !== -1 && end > start) {
        try {
          return JSON.parse(candidate.slice(start, end + 1));
        } catch (__) {
          return null;
        }
      }
      return null;
    }
  }

  function buildMusclesObject(exercise) {
    const primary = MAP_MUSCLE_TO_LEGACY[exercise.muscleGroup]
      ? [MAP_MUSCLE_TO_LEGACY[exercise.muscleGroup]]
      : [];
    const secondary = Array.isArray(exercise.secondaryMuscles)
      ? exercise.secondaryMuscles.map((g) => MAP_MUSCLE_TO_LEGACY[g]).filter(Boolean)
      : [];
    return { primary, secondary };
  }

  function normalizeGeneratedRoutine(rawText, allowedExercises) {
    const parsed = extractJsonPayload(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return fail("La IA devolvió una respuesta inválida. Probá de nuevo.", "INVALID_AI_RESPONSE");
    }

    const routineName = sanitizeText(parsed.name, 100, { allowEmpty: false });
    if (!routineName) {
      return fail("El nombre de la rutina generada no es válido.", "INVALID_AI_RESPONSE");
    }

    const rationale = sanitizeText(parsed.rationale ?? "", 600, { allowEmpty: true, multiline: true });
    if (rationale === null) {
      return fail("La explicación de la rutina generada contiene texto inválido.", "INVALID_AI_RESPONSE");
    }

    const rawDays = Array.isArray(parsed.days) ? parsed.days : Array.isArray(parsed.data) ? parsed.data : null;
    if (!rawDays || rawDays.length === 0 || rawDays.length > 7) {
      return fail("La rutina generada no contiene días válidos.", "INVALID_AI_RESPONSE");
    }

    const allowedList = Array.isArray(allowedExercises) ? allowedExercises : [];
    const allowedById = new Map();
    for (const ex of allowedList) {
      if (ex && ex.id) allowedById.set(ex.id, ex);
    }

    const days = [];
    for (let dayIdx = 0; dayIdx < rawDays.length; dayIdx += 1) {
      const rawDay = rawDays[dayIdx];
      if (!rawDay || typeof rawDay !== "object" || !Array.isArray(rawDay.exercises)) {
        return fail("La rutina generada tiene un día inválido.", "INVALID_AI_RESPONSE");
      }
      const dayLabel = sanitizeText(rawDay.day || `Día ${dayIdx + 1}`, 100, { allowEmpty: false });
      const dayTitle = sanitizeText(rawDay.title || dayLabel, 100, { allowEmpty: false });
      if (!dayLabel || !dayTitle) {
        return fail("Los nombres de días generados no son válidos.", "INVALID_AI_RESPONSE");
      }

      const exercises = [];
      for (const rawBlock of rawDay.exercises) {
        if (exercises.length >= MAX_EXERCISES_PER_DAY) break;
        if (!rawBlock || typeof rawBlock !== "object") continue;

        const requestedId = typeof rawBlock.exerciseId === "string" ? rawBlock.exerciseId.trim() : "";
        let matched = requestedId ? allowedById.get(requestedId) : null;

        // Allow legacy name resolution strictly for base catalog exercises when no custom ID was claimed.
        if (!matched && !requestedId.startsWith("custom-")) {
          const requestedName = rawBlock.exerciseName || rawBlock.name || "";
          const resolvedBase = catalog.resolveExerciseByLegacyName(requestedName);
          if (resolvedBase && allowedById.has(resolvedBase.id)) {
            matched = allowedById.get(resolvedBase.id);
          }
        }

        if (!matched) continue;

        const notes = sanitizeText(rawBlock.notes ?? matched.notes ?? "", 500, { allowEmpty: true, multiline: true });
        if (notes === null) continue;

        const sets = boundedInt(rawBlock.sets ?? matched.defaultSets ?? 3, 1, 20) ?? matched.defaultSets ?? 3;
        const restSec = boundedInt(rawBlock.restSec ?? matched.defaultRestSec ?? 90, 15, 600) ?? matched.defaultRestSec ?? 90;

        const candidate = {
          exerciseId: matched.id,
          exerciseName: matched.name,
          sets,
          reps: rawBlock.reps ?? matched.defaultReps ?? "8-12",
          restSec,
          targetWeight: null,
          notes,
          order: exercises.length,
        };

        let validated = catalog.validateRoutineBlock(candidate);
        if (!validated.ok) {
          candidate.reps = matched.defaultReps || "8-12";
          validated = catalog.validateRoutineBlock(candidate);
        }
        if (!validated.ok) continue;

        exercises.push({
          ...validated.value,
          name: validated.value.exerciseName,
          muscleGroup: matched.muscleGroup,
          muscles: buildMusclesObject(matched),
        });
      }

      if (exercises.length === 0) {
        return fail("Un día generado no contiene ejercicios válidos del catálogo.", "INVALID_AI_RESPONSE");
      }

      days.push({
        day: dayLabel,
        title: dayTitle,
        exercises,
      });
    }

    if (days.length === 0) {
      return fail("La rutina generada no contiene ejercicios válidos.", "INVALID_AI_RESPONSE");
    }

    return {
      ok: true,
      data: {
        name: routineName,
        rationale,
        source: "ai",
        days,
      },
    };
  }

  return {
    VALID_GOALS,
    VALID_LEVELS,
    VALID_MODES,
    GOAL_LABELS,
    LEVEL_LABELS,
    validateGenerateRequest,
    buildCatalogSummaryForPrompt,
    buildRoutineGenerationPrompt,
    normalizeGeneratedRoutine,
  };
});
