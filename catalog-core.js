(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CatalogCore = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const MUSCLE_GROUPS = Object.freeze([
    'pierna_gluteo', 'pecho', 'espalda', 'hombros_trapecios', 'biceps_antebrazo', 'triceps', 'core', 'cardio',
  ]);
  const EQUIPMENT = Object.freeze([
    'barra', 'mancuernas', 'maquina', 'polea', 'peso_corporal', 'kettlebell', 'bandas', 'otro',
  ]);
  const MOVEMENT_PATTERNS = Object.freeze([
    'empuje', 'traccion', 'dominante_rodilla', 'dominante_cadera', 'aislamiento', 'core',
  ]);

  const [leg, chest, back, shoulder, biceps, triceps, core] = MUSCLE_GROUPS;
  const [bar, dumbbell, machine, cable, bodyweight] = EQUIPMENT;
  const [push, pull, knee, hip, isolation] = MOVEMENT_PATTERNS;
  const beginner = 'principiante';
  const intermediate = 'intermedio';

  function exercise(id, name, asset, muscleGroup, equipment, movementPattern, difficulty, aliases, secondaryMuscles = []) {
    const singleJoint = movementPattern === isolation;
    const lowerCompound = movementPattern === knee || movementPattern === hip;
    return Object.freeze({
      id, name, aliases: Object.freeze(aliases), muscleGroup, secondaryMuscles: Object.freeze(secondaryMuscles),
      equipment, movementPattern, difficulty, image: `./assets/exercises/${asset}.jpg`,
      source: 'base', defaultSets: 3, defaultReps: singleJoint ? '12-15' : '8-12',
      defaultRestSec: singleJoint ? 60 : lowerCompound ? 120 : 90,
    });
  }

  const BASE_EXERCISES = Object.freeze([
    exercise('sentadilla-libre-barra', 'Sentadilla libre con barra', 'squat', leg, bar, knee, intermediate,
      ['Sentadilla (Barra o Hack)', 'Back squat', 'Sentadilla con barra'], [core]),
    exercise('hip-thrust-barra', 'Hip thrust con barra', 'hip_thrust', leg, bar, hip, intermediate,
      ['Hip Thrust (Máquina o Barra)', 'Empuje de cadera'], [core]),
    exercise('prensa-piernas-maquina', 'Prensa de piernas', 'leg_press', leg, machine, knee, beginner,
      ['Prensa 45 grados', 'Leg press']),
    exercise('aduccion-cadera-maquina', 'Aducción de cadera en máquina', 'adductor', leg, machine, isolation, beginner,
      ['Sillón de Aductores (Máquina)', 'Aductores en máquina']),
    exercise('extension-cuadriceps-maquina', 'Extensión de cuádriceps en máquina', 'leg_extension', leg, machine, isolation, beginner,
      ['Sillón de Cuádriceps (Extensiones)', 'Sillón de Cuádriceps (Leg Ext.)', 'Leg extension']),
    exercise('curl-femoral-maquina', 'Curl femoral en máquina', 'leg_curl', leg, machine, isolation, beginner,
      ['Curl Femoral (Máquina)', 'Leg curl', 'Curl de isquiotibiales']),
    exercise('elevacion-gemelos-maquina', 'Elevación de gemelos en máquina', 'calf_raise', leg, machine, isolation, beginner,
      ['Gemelos en Máquina (Pantorrillas)', 'Elevación de talones', 'Calf raise']),
    exercise('peso-muerto-rumano-barra', 'Peso muerto rumano con barra', 'romanian_deadlift', leg, bar, hip, intermediate,
      ['Peso Muerto Rumano (Manc/Barra)', 'Peso muerto rumano', 'RDL'], [back, core]),
    exercise('patada-gluteo-maquina', 'Patada de glúteo en máquina', 'glute_kickback', leg, machine, isolation, beginner,
      ['Extensión de cadera en máquina', 'Glute kickback']),

    exercise('press-banca-barra', 'Press de banca con barra', 'bench_press', chest, bar, push, intermediate,
      ['Press de Banca Plano (Barra)', 'Banco plano con barra', 'Bench press'], [triceps, shoulder]),
    exercise('press-declinado-barra', 'Press declinado con barra', 'decline_press', chest, bar, push, intermediate,
      ['Press Declinado (Barra o Manc)', 'Banco declinado'], [triceps, shoulder]),
    exercise('press-inclinado-maquina', 'Press inclinado en máquina', 'incline_press', chest, machine, push, beginner,
      ['Press Inclinado (Máquina)', 'Press de pecho inclinado'], [triceps, shoulder]),
    exercise('press-pecho-maquina', 'Press de pecho en máquina', 'machine_chest_press', chest, machine, push, beginner,
      ['Press de Pecho (Máquina)', 'Chest press'], [triceps, shoulder]),
    exercise('press-banca-mancuernas', 'Press de banca con mancuernas', 'dumbbell_bench_press', chest, dumbbell, push, intermediate,
      ['Press Pecho Plano (Mancuernas)', 'Banco plano con mancuernas'], [triceps, shoulder]),
    exercise('apertura-pecho-maquina', 'Aperturas de pecho en máquina', 'chest_fly', chest, machine, isolation, beginner,
      ['Aperturas (Peck Deck)', 'Pec deck', 'Mariposa'], [shoulder]),
    exercise('fondos-paralelas', 'Fondos en paralelas', 'dips', chest, bodyweight, push, 'avanzado',
      ['Fondos (Dips) en Paralelas', 'Dips'], [triceps, shoulder]),

    exercise('extension-triceps-polea', 'Extensión de tríceps en polea', 'tricep_pushdown', triceps, cable, isolation, beginner,
      ['Extensiones Tríceps (Polea)', 'Triceps pushdown']),
    exercise('extension-triceps-unilateral-polea', 'Extensión unilateral de tríceps en polea', 'tricep_single_arm', triceps, cable, isolation, beginner,
      ['Extensión Unilateral (Manc/Polea)', 'Extensión a un brazo']),
    exercise('copa-triceps-mancuerna', 'Copa de tríceps con mancuerna', 'overhead_triceps', triceps, dumbbell, isolation, beginner,
      ['Copa Tríceps (Mancuerna a 2 manos)', 'Extensión sobre la cabeza']),

    exercise('jalon-pecho-agarre-ancho', 'Jalón al pecho con agarre ancho', 'lat_pulldown_wide', back, cable, pull, beginner,
      ['Jalón al Pecho (Agarre Ancho)', 'Jalón de dorsales', 'Lat pulldown'], [biceps]),
    exercise('jalon-pecho-agarre-neutro', 'Jalón al pecho con agarre neutro', 'lat_pulldown_neutral', back, cable, pull, beginner,
      ['Jalón al Pecho (Agarre Neutro)', 'Jalón con triángulo'], [biceps]),
    exercise('remo-barra-t', 'Remo con barra T', 'tbar_row', back, bar, pull, intermediate,
      ['Remo en Máquina (o T-Bar)', 'Remo T-Bar'], [biceps, shoulder]),
    exercise('remo-polea-baja', 'Remo en polea baja', 'seated_cable_row', back, cable, pull, beginner,
      ['Remo sentado', 'Seated cable row'], [biceps, shoulder]),
    exercise('remo-polea-agarre-neutro', 'Remo en polea con agarre neutro', 'back', back, cable, pull, beginner,
      ['Remo sentado con triángulo', 'Remo con agarre cerrado'], [biceps, shoulder]),
    exercise('pullover-polea', 'Pullover en polea alta', 'pullover', back, cable, isolation, intermediate,
      ['Pull-Over en Polea Alta', 'Jalón con brazos rectos']),

    exercise('press-militar-maquina', 'Press militar en máquina', 'military_press', shoulder, machine, push, beginner,
      ['Press Militar (Máquina)', 'Press de hombros en máquina'], [triceps]),
    exercise('elevacion-lateral-mancuernas', 'Elevaciones laterales con mancuernas', 'lateral_raise_db', shoulder, dumbbell, isolation, beginner,
      ['Elevaciones Laterales (Manc)', 'Vuelos laterales']),
    exercise('elevacion-lateral-unilateral-mancuerna', 'Elevación lateral unilateral con mancuerna', 'shoulders', shoulder, dumbbell, isolation, beginner,
      ['Elevación lateral a un brazo']),
    exercise('elevacion-lateral-polea', 'Elevación lateral en polea', 'lateral_raise_cable', shoulder, cable, isolation, beginner,
      ['Elevaciones Laterales (Polea o Mancuernas)', 'Vuelo lateral en polea']),
    exercise('vuelo-posterior-maquina', 'Vuelos posteriores en máquina', 'rear_delt_fly', shoulder, machine, isolation, beginner,
      ['Vuelos Posteriores (Pájaros)', 'Pec deck invertido'], [back]),
    exercise('face-pull-polea', 'Face pull en polea alta', 'face_pull', shoulder, cable, pull, beginner,
      ['Face Pull (Polea Alta)', 'Jalón a la cara'], [back]),
    exercise('encogimientos-mancuernas', 'Encogimientos con mancuernas', 'shrugs', shoulder, dumbbell, isolation, beginner,
      ['Encogimientos (Shrugs) con Mancuernas', 'Shrugs', 'Encogimientos de trapecios']),

    exercise('curl-biceps-barra', 'Curl de bíceps con barra', 'barbell_curl', biceps, bar, isolation, beginner,
      ['Curl de Bíceps con Barra (Z o Recta)', 'Curl con barra Z']),
    exercise('curl-biceps-mancuernas', 'Curl alternado con mancuernas', 'biceps', biceps, dumbbell, isolation, beginner,
      ['Curl de bíceps con mancuernas', 'Curl supino con mancuernas']),
    exercise('curl-predicador-maquina', 'Curl predicador en máquina', 'preacher_curl', biceps, machine, isolation, beginner,
      ['Curl Predicador (Máquina)', 'Curl Scott']),
    exercise('curl-martillo-mancuernas', 'Curl martillo con mancuernas', 'hammer_curl', biceps, dumbbell, isolation, beginner,
      ['Curl Martillo (Mancuernas)', 'Hammer curl']),
    exercise('curl-muneca-barra', 'Curl de muñeca con barra', 'wrist_curl', biceps, bar, isolation, beginner,
      ['Curl de Muñeca (Barra tras espalda)', 'Flexión de muñeca', 'Wrist curl']),
    exercise('curl-concentrado-mancuerna', 'Curl concentrado con mancuerna', 'concentration_curl', biceps, dumbbell, isolation, beginner,
      ['Curl de concentración', 'BONUS A ELECCIÓN (Ver abajo)']),
  ]);

  function normalizeSearch(value) {
    return typeof value === 'string'
      ? value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim()
      : '';
  }

  const byId = new Map(BASE_EXERCISES.map((item) => [item.id, item]));
  const byLegacyName = new Map();
  for (const item of BASE_EXERCISES) {
    for (const name of [item.name, ...item.aliases]) byLegacyName.set(normalizeSearch(name), item);
  }

  function resolveExerciseByLegacyName(name) {
    return byLegacyName.get(normalizeSearch(name)) || null;
  }

  function searchExercises(list, { query, muscleGroup, equipment, source } = {}) {
    const tokens = normalizeSearch(query).split(' ').filter(Boolean);
    return list.filter((item) => {
      if ((muscleGroup && item.muscleGroup !== muscleGroup)
        || (equipment && item.equipment !== equipment)
        || (source && item.source !== source)) return false;

      const words = normalizeSearch([item.name, ...(item.aliases || []), item.muscleGroup].join(' ')).split(' ');
      return tokens.every((token) => words.some((word) => word.startsWith(token)));
    });
  }

  function blockFromCatalog(id, order, sets, reps) {
    const item = byId.get(id);
    return {
      exerciseId: item.id, exerciseName: item.name, sets: sets ?? item.defaultSets,
      reps: reps ?? item.defaultReps, restSec: item.defaultRestSec, targetWeight: null, notes: '', order,
    };
  }

  function day(name, ...prescriptions) {
    return {
      name,
      exercises: prescriptions.map((prescription, index) => {
        const [id, sets, reps] = Array.isArray(prescription) ? prescription : [prescription];
        return blockFromCatalog(id, index, sets, reps);
      }),
    };
  }

  function getRoutineTemplates() {
    return [
      { id: 'full-body-tres-dias', name: 'Full Body 3 días', days: [
        day('Cuerpo completo A', 'sentadilla-libre-barra', 'press-banca-barra', 'remo-polea-baja', 'curl-femoral-maquina'),
        day('Cuerpo completo B', 'peso-muerto-rumano-barra', 'press-militar-maquina', 'jalon-pecho-agarre-ancho', 'prensa-piernas-maquina'),
        day('Cuerpo completo C', 'prensa-piernas-maquina', 'press-inclinado-maquina', 'remo-polea-agarre-neutro', 'hip-thrust-barra'),
      ] },
      { id: 'torso-pierna-cuatro-dias', name: 'Torso / Pierna 4 días', days: [
        day('Torso A', 'press-banca-barra', 'remo-polea-baja', 'press-militar-maquina', 'curl-martillo-mancuernas'),
        day('Pierna A', 'sentadilla-libre-barra', 'curl-femoral-maquina', 'extension-cuadriceps-maquina', 'elevacion-gemelos-maquina'),
        day('Torso B', 'press-inclinado-maquina', 'jalon-pecho-agarre-neutro', 'vuelo-posterior-maquina', 'extension-triceps-polea'),
        day('Pierna B', 'peso-muerto-rumano-barra', 'prensa-piernas-maquina', 'hip-thrust-barra', 'elevacion-gemelos-maquina'),
      ] },
      { id: 'push-pull-legs', name: 'Push / Pull / Legs', days: [
        day('Empuje', 'press-banca-barra', 'press-militar-maquina', 'elevacion-lateral-mancuernas', 'extension-triceps-polea'),
        day('Tracción', 'jalon-pecho-agarre-ancho', 'remo-barra-t', 'face-pull-polea', 'curl-biceps-barra'),
        day('Pierna', 'sentadilla-libre-barra', 'peso-muerto-rumano-barra', 'extension-cuadriceps-maquina', 'elevacion-gemelos-maquina'),
      ] },
      { id: 'fuerza-e-hipertrofia-inicial', name: 'Fuerza e Hipertrofia Inicial', days: [
        day('Rodilla y empuje', ['prensa-piernas-maquina', 3, '6-8'], ['press-pecho-maquina', 3, '6-8'], 'remo-polea-baja', 'curl-femoral-maquina'),
        day('Cadera y tracción', ['hip-thrust-barra', 3, '6-8'], 'jalon-pecho-agarre-neutro', 'press-militar-maquina', 'elevacion-gemelos-maquina'),
        day('Volumen general', 'prensa-piernas-maquina', 'press-inclinado-maquina', 'remo-polea-agarre-neutro', 'extension-triceps-polea'),
      ] },
    ];
  }

  const UNSAFE_TEXT = /[<>]|\b(?:[a-z][a-z\d+.-]*:\/\/|(?:javascript|data|vbscript):|www\.)/iu;
  const NAME_CONTROL = /[\p{Cc}\p{Cf}]/u;
  const NOTE_CONTROL = /[^\P{Cc}\n\t]|\p{Cf}/u;

  function plainText(value, maxLength, multiline = false) {
    if (typeof value !== 'string') return null;
    const cleaned = (multiline ? value.replace(/\r\n?/g, '\n') : value).trim();
    const control = multiline ? NOTE_CONTROL : NAME_CONTROL;
    if ([...cleaned].length > maxLength || UNSAFE_TEXT.test(cleaned) || control.test(cleaned)) return null;
    return cleaned;
  }

  function boundedInteger(value, min, max) {
    if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value.trim()))) return null;
    const number = Number(value);
    return Number.isInteger(number) && number >= min && number <= max ? number : null;
  }

  function normalizeReps(value) {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    const match = String(value).trim().match(/^(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/);
    if (!match) return null;
    const from = boundedInteger(match[1], 1, 100);
    const to = match[2] === undefined ? from : boundedInteger(match[2], 1, 100);
    if (from === null || to === null || to < from) return null;
    return from === to ? String(from) : `${from}-${to}`;
  }

  function invalid(error) {
    return { ok: false, error };
  }

  function validateCustomExercise(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return invalid('Ejercicio inválido.');
    const name = plainText(input.name, 100);
    if (!name) return invalid('Ingresá un nombre válido de hasta 100 caracteres.');
    const { muscleGroup, equipment } = input;
    if (!MUSCLE_GROUPS.includes(muscleGroup)) return invalid('Elegí un grupo muscular válido.');
    if (!EQUIPMENT.includes(equipment)) return invalid('Elegí un equipamiento válido.');
    const movementPattern = input.movementPattern == null || input.movementPattern === '' ? null : input.movementPattern;
    if (movementPattern !== null && !MOVEMENT_PATTERNS.includes(movementPattern)) return invalid('Elegí un patrón de movimiento válido.');
    const notes = plainText(input.notes ?? '', 500, true);
    if (notes === null) return invalid('Ingresá una nota válida de hasta 500 caracteres.');
    const defaultSets = boundedInteger(input.defaultSets ?? 3, 1, 20);
    const defaultReps = normalizeReps(input.defaultReps ?? '8-12');
    const defaultRestSec = boundedInteger(input.defaultRestSec ?? 90, 15, 600);
    if (defaultSets === null) return invalid('Ingresá entre 1 y 20 series.');
    if (defaultReps === null) return invalid('Ingresá repeticiones de 1 a 100 como número o rango ascendente.');
    if (defaultRestSec === null) return invalid('Ingresá un descanso de 15 a 600 segundos.');
    return { ok: true, value: { name, muscleGroup, equipment, movementPattern, notes, defaultSets, defaultReps, defaultRestSec } };
  }

  function validateRoutineBlock(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return invalid('Bloque inválido.');
    const exerciseName = plainText(input.exerciseName ?? input.name, 100);
    if (!exerciseName) return invalid('Ingresá un nombre de ejercicio válido.');
    const exerciseId = input.exerciseId ?? null;
    if (exerciseId !== null && (typeof exerciseId !== 'string' || exerciseId.length > 100
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(exerciseId))) return invalid('ID de ejercicio inválido.');
    const sets = boundedInteger(input.sets, 1, 20);
    const reps = normalizeReps(input.reps);
    const restSec = boundedInteger(input.restSec, 15, 600);
    if (sets === null) return invalid('Ingresá entre 1 y 20 series.');
    if (reps === null) return invalid('Ingresá repeticiones de 1 a 100 como número o rango ascendente.');
    if (restSec === null) return invalid('Ingresá un descanso de 15 a 600 segundos.');
    const notes = plainText(input.notes ?? '', 500, true);
    if (notes === null) return invalid('Ingresá una nota válida de hasta 500 caracteres.');
    const order = boundedInteger(input.order ?? 0, 0, Number.MAX_SAFE_INTEGER);
    if (order === null) return invalid('Posición de ejercicio inválida.');
    const weight = typeof input.targetWeight === 'string' ? input.targetWeight.trim() : input.targetWeight;
    let targetWeight = null;
    if (weight != null && weight !== '') {
      if (typeof weight !== 'number' && (typeof weight !== 'string' || !/^\d+(?:[.,]\d+)?$/.test(weight))) {
        return invalid('Ingresá un peso objetivo de 0 a 2000 kg.');
      }
      targetWeight = typeof weight === 'string' ? Number(weight.replace(',', '.')) : weight;
      if (!Number.isFinite(targetWeight) || targetWeight < 0 || targetWeight > 2000) {
        return invalid('Ingresá un peso objetivo de 0 a 2000 kg.');
      }
    }
    return { ok: true, value: { exerciseId, exerciseName, sets, reps, restSec, targetWeight, notes, order } };
  }

  return {
    BASE_EXERCISES, MUSCLE_GROUPS, EQUIPMENT, MOVEMENT_PATTERNS,
    searchExercises, resolveExerciseByLegacyName, getRoutineTemplates, validateCustomExercise, validateRoutineBlock,
  };
});
