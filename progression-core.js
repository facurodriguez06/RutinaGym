(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./catalog-core.js"));
  } else {
    root.ProgressionCore = factory(root.CatalogCore);
  }
})(typeof window === "object" ? window : globalThis, function (catalog) {
  "use strict";

  const EPLEY_MAX_REPS = 12;
  const TIMED_REPS_RE = /(seg|sec|min|hora|hr|\d\s*s\b|\d\s*m\b)/i;

  function round1(value) {
    return Math.round(value * 10) / 10;
  }

  function parsePositiveWeight(value) {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "number") {
      return Number.isFinite(value) && value > 0 && value <= 2000 ? value : null;
    }
    if (typeof value !== "string") return null;
    const match = value.trim().replace(",", ".").match(/^(\d+(?:\.\d+)?)\s*(kg|lb|lbs)?$/i);
    if (!match) return null;
    let n = Number(match[1]);
    const unit = (match[2] || "kg").toLowerCase();
    if (unit === "lb" || unit === "lbs") n = round1(n * 0.453592);
    return Number.isFinite(n) && n > 0 && n <= 2000 ? n : null;
  }

  function parseStrictReps(value) {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "number") {
      return Number.isInteger(value) && value >= 1 && value <= 100 ? value : null;
    }
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!trimmed || TIMED_REPS_RE.test(trimmed)) return null;
    if (!/^\d{1,3}$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return Number.isInteger(n) && n >= 1 && n <= 100 ? n : null;
  }

  /**
   * Estimate 1RM using exact weight for 1 rep and Epley formula for 2-12 reps.
   * Returns null for out-of-range, non-finite, timed, bodyweight, or cardio sets.
   */
  function estimateOneRepMax(weight, reps, options = {}) {
    if (options && (options.equipment === "peso_corporal" || options.muscleGroup === "cardio")) {
      return null;
    }
    const w = parsePositiveWeight(weight);
    const r = parseStrictReps(reps);
    if (w === null || r === null || r > EPLEY_MAX_REPS) return null;
    if (r === 1) return round1(w);
    return round1(w * (1 + r / 30));
  }

  function normalizeHistoryRows(trainingHistory) {
    if (!trainingHistory) return [];
    if (Array.isArray(trainingHistory)) {
      return trainingHistory
        .filter((row) => row && typeof row === "object" && !row.deleted && row.date_key && row.date_key !== "weightsState")
        .map((row) => ({ dateKey: String(row.date_key), record: row }));
    }
    if (typeof trainingHistory === "object") {
      return Object.entries(trainingHistory)
        .filter(([key, row]) => key && key !== "weightsState" && row && typeof row === "object" && !row.deleted)
        .map(([dateKey, record]) => ({ dateKey: String(dateKey), record }));
    }
    return [];
  }

  function sortDatesAsc(a, b) {
    const isoA = /^\d{4}-\d{2}-\d{2}$/.test(a.dateKey);
    const isoB = /^\d{4}-\d{2}-\d{2}$/.test(b.dateKey);
    if (isoA && isoB) return a.dateKey.localeCompare(b.dateKey);
    const ta = Date.parse(a.dateKey);
    const tb = Date.parse(b.dateKey);
    if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return ta - tb;
    return a.dateKey.localeCompare(b.dateKey);
  }

  function readSlotValue(mapObj, key, slot) {
    if (!mapObj || typeof mapObj !== "object") return undefined;
    const raw = mapObj[key];
    if (raw === null || raw === undefined) return undefined;
    if (typeof raw === "object" && !Array.isArray(raw)) {
      return raw[slot];
    }
    return raw;
  }

  function normalizeIdFallback(name) {
    const slug = String(name || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return slug ? `legacy-${slug}` : null;
  }

  function resolveRoutineExercise(routinesById, routineData, routineId, key) {
    const parts = String(key).split("-");
    const dayIdx = Number(parts[0]);
    const exIdx = Number(parts[1]);
    if (!Number.isInteger(dayIdx) || !Number.isInteger(exIdx) || dayIdx < 0 || exIdx < 0) return null;

    if (routineId && routinesById.has(routineId)) {
      const r = routinesById.get(routineId);
      const found = r?.data?.[dayIdx]?.exercises?.[exIdx];
      if (found) return found;
    }
    if (Array.isArray(routineData)) {
      return routineData[dayIdx]?.exercises?.[exIdx] || null;
    }
    return null;
  }

  function buildProgressionSummary(trainingHistory, options = {}) {
    const slot = options.slot === "alma" ? "alma" : "facu";
    const catalogList = Array.isArray(options.catalogExercises)
      ? options.catalogExercises
      : (catalog && Array.isArray(catalog.BASE_EXERCISES) ? catalog.BASE_EXERCISES : []);
    const customList = Array.isArray(options.customExercises) ? options.customExercises : [];
    const routines = Array.isArray(options.routines) ? options.routines : [];
    const routineData = Array.isArray(options.routineData) ? options.routineData : null;

    const catalogById = new Map();
    for (const item of catalogList) {
      if (item && item.id) catalogById.set(item.id, item);
    }
    const customById = new Map();
    for (const item of customList) {
      if (item && item.id) customById.set(item.id, item);
    }
    const routinesById = new Map();
    for (const r of routines) {
      if (r && r.id) routinesById.set(String(r.id), r);
    }

    const entries = normalizeHistoryRows(trainingHistory).sort(sortDatesAsc);
    const grouped = new Map();

    for (const { dateKey, record } of entries) {
      const weightsMap = record.weights || {};
      const repsMap = record.reps || {};
      const completedMap = record.completed_sets || record.completedSets || {};
      const snapshotsRoot = record.exerciseSnapshots || record.exercise_snapshots || null;
      const slotSnapshots = snapshotsRoot && typeof snapshotsRoot === "object"
        ? (snapshotsRoot[slot] && typeof snapshotsRoot[slot] === "object" ? snapshotsRoot[slot] : null)
        : null;

      const setKeys = new Set();
      for (const map of [weightsMap, completedMap, slotSnapshots || {}]) {
        for (const k of Object.keys(map)) {
          if (!k.endsWith("_ts") && /^\d+-\d+-\d+$/.test(k)) setKeys.add(k);
        }
      }

      const dayBuckets = new Map();

      for (const key of [...setKeys].sort()) {
        const weightRaw = readSlotValue(weightsMap, key, slot);
        const weight = parsePositiveWeight(weightRaw);
        if (weight === null) continue;

        const completedRaw = readSlotValue(completedMap, key, slot);
        if (completedRaw === false) continue;

        const snap = slotSnapshots ? slotSnapshots[key] : null;
        const routineId = snap?.routineId || record.routineId || record.routine_id || null;
        const fallbackEx = !snap ? resolveRoutineExercise(routinesById, routineData, routineId, key) : null;

        let exerciseId = snap?.exerciseId || fallbackEx?.exerciseId || null;
        let exerciseName = snap?.exerciseName || fallbackEx?.exerciseName || fallbackEx?.name || "";
        const isLegacyFallback = !snap;

        if (!exerciseId && exerciseName && catalog && typeof catalog.resolveExerciseByLegacyName === "function") {
          const resolved = catalog.resolveExerciseByLegacyName(exerciseName);
          if (resolved) exerciseId = resolved.id;
        }
        if (!exerciseId && exerciseName) {
          exerciseId = normalizeIdFallback(exerciseName);
        }
        if (!exerciseId) continue;

        const knownBase = catalogById.get(exerciseId) || null;
        const knownCustom = customById.get(exerciseId) || null;
        const equipment = snap?.equipment || knownCustom?.equipment || knownBase?.equipment || fallbackEx?.equipment || null;
        const muscleGroup = knownCustom?.muscleGroup || knownBase?.muscleGroup || fallbackEx?.muscleGroup || null;
        const displayName = exerciseName || knownCustom?.name || knownBase?.name || exerciseId;

        const rawMapReps = readSlotValue(repsMap, key, slot);
        const nonEmptyMapReps = rawMapReps !== undefined && rawMapReps !== null && String(rawMapReps).trim() !== ""
          ? rawMapReps
          : null;
        const nonEmptySnapReps = snap?.reps !== undefined && snap?.reps !== null && String(snap.reps).trim() !== ""
          ? snap.reps
          : null;
        const repsRaw = nonEmptyMapReps ?? nonEmptySnapReps ?? fallbackEx?.reps ?? fallbackEx?.defaultReps ?? null;
        const parsedReps = parseStrictReps(repsRaw);
        const estimated1RM = estimateOneRepMax(weight, repsRaw, { equipment, muscleGroup });
        const volume = parsedReps !== null ? round1(weight * parsedReps) : 0;

        if (!dayBuckets.has(exerciseId)) {
          dayBuckets.set(exerciseId, {
            exerciseId,
            displayName,
            equipment,
            muscleGroup,
            isLegacyFallback,
            sets: [],
          });
        }
        dayBuckets.get(exerciseId).sets.push({
          key,
          weight,
          reps: parsedReps,
          estimated1RM,
          volume,
        });
      }

      for (const [exerciseId, bucket] of dayBuckets.entries()) {
        const knownBase = catalogById.get(exerciseId) || null;
        const knownCustom = customById.get(exerciseId) || null;
        const isCustom = String(exerciseId).startsWith("custom-");

        if (!grouped.has(exerciseId)) {
          grouped.set(exerciseId, {
            exerciseId,
            name: bucket.displayName,
            muscleGroup: bucket.muscleGroup,
            equipment: bucket.equipment,
            isCustom,
            isDeletedCustom: isCustom && !knownCustom,
            isBase: Boolean(knownBase),
            sessions: [],
          });
        }

        const recordGroup = grouped.get(exerciseId);
        // Preserve latest recorded snapshot name so renamed custom exercises display their most recent name.
        if (bucket.displayName) recordGroup.name = bucket.displayName;
        if (!recordGroup.equipment && bucket.equipment) recordGroup.equipment = bucket.equipment;
        if (!recordGroup.muscleGroup && bucket.muscleGroup) recordGroup.muscleGroup = bucket.muscleGroup;

        let bestWeight = 0;
        let bestE1rm = null;
        let totalVolume = 0;
        for (const s of bucket.sets) {
          if (s.weight > bestWeight) bestWeight = s.weight;
          if (s.estimated1RM !== null && (bestE1rm === null || s.estimated1RM > bestE1rm)) {
            bestE1rm = s.estimated1RM;
          }
          totalVolume += s.volume;
        }

        recordGroup.sessions.push({
          date: dateKey,
          setCount: bucket.sets.length,
          bestWeight: round1(bestWeight),
          bestEstimated1RM: bestE1rm === null ? null : round1(bestE1rm),
          totalVolume: round1(totalVolume),
          isLegacyFallback: bucket.isLegacyFallback,
          sets: bucket.sets,
        });
      }
    }

    const exercises = [];
    const byId = Object.create(null);

    for (const item of grouped.values()) {
      const sessions = item.sessions.sort((a, b) => sortDatesAsc({ dateKey: a.date }, { dateKey: b.date }));

      let prWeight = null;
      let prEstimated1RM = null;
      let prVolume = null;

      for (const s of sessions) {
        if (!prWeight || s.bestWeight > prWeight.value) {
          prWeight = { value: s.bestWeight, date: s.date };
        }
        if (s.bestEstimated1RM !== null && (!prEstimated1RM || s.bestEstimated1RM > prEstimated1RM.value)) {
          prEstimated1RM = { value: s.bestEstimated1RM, date: s.date };
        }
        if (s.totalVolume > 0 && (!prVolume || s.totalVolume > prVolume.value)) {
          prVolume = { value: s.totalVolume, date: s.date };
        }
      }

      const hasComparison = sessions.length >= 2;
      const latest = sessions[sessions.length - 1];
      const prev = hasComparison ? sessions[sessions.length - 2] : null;
      const weightDelta = prev ? round1(latest.bestWeight - prev.bestWeight) : 0;
      const e1rmDelta =
        prev && latest.bestEstimated1RM !== null && prev.bestEstimated1RM !== null
          ? round1(latest.bestEstimated1RM - prev.bestEstimated1RM)
          : null;
      const volumeDelta = prev ? round1(latest.totalVolume - prev.totalVolume) : 0;

      let direction = "baseline";
      if (hasComparison) {
        const primaryDelta = e1rmDelta !== null ? e1rmDelta : weightDelta;
        if (primaryDelta > 0) direction = "up";
        else if (primaryDelta < 0) direction = "down";
        else direction = "flat";
      }

      const enriched = {
        ...item,
        sessions,
        hasComparison,
        prs: {
          bestWeight: prWeight,
          bestEstimated1RM: prEstimated1RM,
          bestVolume: prVolume,
        },
        trend: {
          direction,
          weightDelta,
          e1rmDelta,
          volumeDelta,
        },
      };

      exercises.push(enriched);
      byId[enriched.exerciseId] = enriched;
    }

    exercises.sort((a, b) => a.name.localeCompare(b.name, "es"));

    return {
      hasData: exercises.length > 0,
      exercises,
      byId,
    };
  }

  return {
    EPLEY_MAX_REPS,
    estimateOneRepMax,
    buildProgressionSummary,
  };
});
