(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./catalog-core.js"));
  } else {
    root.RoutineBuilder = factory(root.CatalogCore);
  }
})(typeof window === "object" ? window : globalThis, function (catalog) {
  "use strict";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function cleanName(value) {
    const name = String(value ?? "").trim();
    return name && name.length <= 100 && !/[<>\x00-\x1f\x7f]/.test(name) ? name : null;
  }

  function ownsRoutine(routine, userId) {
    if (!routine) return false;
    const owner = routine.userId || routine.user_id;
    return !owner || String(owner) === String(userId);
  }

  function canEditRoutine(routine, userId) {
    return ownsRoutine(routine, userId) && !routine.isBase;
  }

  function createDay(name) {
    return { day: name, title: name, exercises: [] };
  }

  function copyRoutine(routine) {
    return {
      name: `${routine.name.slice(0, 92)} (copia)`,
      data: clone(routine.data),
      source: "manual",
    };
  }

  function duplicateDay(days, index) {
    const copy = clone(days[index]);
    copy.day = `${copy.day.slice(0, 92)} (copia)`;
    days.splice(index + 1, 0, copy);
    return index + 1;
  }

  const mapGroups = {
    pierna_gluteo: "quads",
    pecho: "chest",
    espalda: "lats",
    hombros_trapecios: "shoulders",
    biceps_antebrazo: "biceps",
    triceps: "triceps",
    core: "abs",
  };

  function exerciseIdentity(exercise) {
    return {
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      muscles: {
        primary: [mapGroups[exercise.muscleGroup]].filter(Boolean),
        secondary: (exercise.secondaryMuscles ?? []).map((group) => mapGroups[group]).filter(Boolean),
      },
    };
  }

  function addExercise(day, exercise) {
    day.exercises.push({
      ...exerciseIdentity(exercise),
      sets: exercise.defaultSets,
      reps: exercise.defaultReps,
      restSec: exercise.defaultRestSec,
      targetWeight: null,
      notes: exercise.notes ?? "",
      order: day.exercises.length,
    });
  }

  function replaceExercise(day, index, exercise, muscleGroup) {
    if (!day.exercises[index] || exercise.muscleGroup !== muscleGroup) return false;
    const block = day.exercises[index];
    const candidate = {
      ...block,
      ...exerciseIdentity(exercise),
      restSec: block.restSec ?? exercise.defaultRestSec,
      targetWeight: null,
      order: index,
    };
    const validated = catalog.validateRoutineBlock(candidate);
    if (!validated.ok) {
      candidate.reps = exercise.defaultReps;
      if (!catalog.validateRoutineBlock(candidate).ok) return false;
    }
    delete candidate.image;
    day.exercises[index] = candidate;
    return true;
  }

  function updateOrder(day) {
    day.exercises.forEach((exercise, index) => { exercise.order = index; });
  }

  function moveExercise(day, index, offset) {
    const target = index + offset;
    if (target < 0 || target >= day.exercises.length) return;
    const [exercise] = day.exercises.splice(index, 1);
    day.exercises.splice(target, 0, exercise);
    updateOrder(day);
  }

  function removeExercise(day, index) {
    day.exercises.splice(index, 1);
    updateOrder(day);
  }

  function changePrescription(block, key, value) {
    const candidate = {
      exerciseId: block.exerciseId,
      exerciseName: block.exerciseName || block.name,
      sets: 3,
      reps: "8-12",
      restSec: 90,
      targetWeight: null,
      notes: "",
      [key]: value,
    };
    const result = catalog.validateRoutineBlock(candidate);
    if (result.ok) block[key] = result.value[key];
    return result;
  }

  function fromTemplate(template) {
    const data = template.days.map((sourceDay) => {
      const day = createDay(sourceDay.name);
      for (const block of sourceDay.exercises) {
        const exercise = catalog.BASE_EXERCISES.find(({ id }) => id === block.exerciseId);
        addExercise(day, exercise);
        Object.assign(day.exercises.at(-1), clone(block));
      }
      return day;
    });
    return { name: template.name, source: "template", data };
  }

  function capturePositions(days) {
    const positions = new WeakMap();
    days.forEach((day, i) => day.exercises.forEach((exercise, j) => positions.set(exercise, i + "-" + j)));
    return positions;
  }

  function remapSets(values, days, origins) {
    const targets = new Map();
    days.forEach((day, i) => day.exercises.forEach((exercise, j) => {
      if (origins.has(exercise)) targets.set(origins.get(exercise), { prefix: i + "-" + j, sets: Number(exercise.sets) || 3 });
    }));
    const remapped = {};
    for (const [key, value] of Object.entries(values)) {
      const match = key.match(/^(\d+-\d+)-(\d+)(_ts)?$/);
      if (!match) continue;
      const target = targets.get(match[1]);
      if (target && Number(match[2]) < target.sets) remapped[target.prefix + "-" + match[2] + (match[3] || "")] = value;
    }
    return remapped;
  }

  function matchesSnapshot(snapshot, exercise) {
    if (!snapshot || !exercise) return false;
    const legacy = snapshot.exerciseName;
    const name = exercise.exerciseName || exercise.name;
    const oldId = snapshot.exerciseId || catalog.resolveExerciseByLegacyName(legacy)?.id;
    const currentId = exercise.exerciseId || catalog.resolveExerciseByLegacyName(name)?.id;
    if (oldId && currentId) return oldId === currentId;
    if (String(oldId || currentId || "").startsWith("custom-")) return false;
    return legacy === name;
  }

  function historyKeys(record, field, slot, exercise, dayIndex, exerciseIndex) {
    const known = record.exerciseSnapshots?.[slot];
    return Object.keys(record[field] || {}).filter((key) => /^\d+-\d+-\d+$/.test(key) && (known
      ? matchesSnapshot(known[key], exercise)
      : key.startsWith(dayIndex + "-" + exerciseIndex + "-")));
  }

  function validateDraft(draft) {
    const name = cleanName(draft.name);
    if (!name) return { ok: false, error: "Ingresá un nombre válido de hasta 100 caracteres." };
    if (!draft.data.length) return { ok: false, error: "Agregá al menos un día." };

    const data = clone(draft.data);
    for (const day of data) {
      day.day = cleanName(day.day);
      day.title = cleanName(day.title);
      if (!day.day || !day.title) return { ok: false, error: "Completá el nombre y el título de cada día." };
      updateOrder(day);
      for (const block of day.exercises) {
        if (!block.exerciseId) continue;
        const result = catalog.validateRoutineBlock(block);
        if (!result.ok) return result;
        Object.assign(block, result.value, { name: result.value.exerciseName });
      }
    }

    return { ok: true, value: { ...draft, name, data } };
  }

  return {
    ownsRoutine, canEditRoutine, createDay, copyRoutine, duplicateDay, addExercise, replaceExercise,
    moveExercise, removeExercise, changePrescription, fromTemplate, validateDraft,
    capturePositions, remapSets, matchesSnapshot, historyKeys,
  };
});
