'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Catalog = require('../catalog-core.js');

const root = path.resolve(__dirname, '..');
const base = Catalog.BASE_EXERCISES;

test('catalog exports its CommonJS and browser contracts', () => {
  const browser = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'catalog-core.js'), 'utf8'), browser);
  assert.equal(browser.window.CatalogCore.BASE_EXERCISES[0].id, base[0].id);
});

test('stable IDs and metadata cover every local exercise image exactly once', () => {
  const images = fs.readdirSync(path.join(root, 'assets/exercises'));
  assert.equal(images.length, 38);
  assert.deepEqual(base.map((exercise) => path.basename(exercise.image)).sort(), images.sort());
  assert.equal(new Set(base.map((exercise) => exercise.id)).size, base.length);
  for (const exercise of base) {
    assert.match(exercise.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(exercise.source, 'base');
    assert.ok(exercise.name && exercise.aliases.length);
    assert.ok(Catalog.MUSCLE_GROUPS.includes(exercise.muscleGroup));
    assert.ok(exercise.secondaryMuscles.every((group) => Catalog.MUSCLE_GROUPS.includes(group)));
    assert.ok(Catalog.EQUIPMENT.includes(exercise.equipment));
    assert.ok(Catalog.MOVEMENT_PATTERNS.includes(exercise.movementPattern));
    assert.ok(['principiante', 'intermedio', 'avanzado'].includes(exercise.difficulty));
    assert.match(exercise.image, /^\.\/assets\/exercises\/[a-z_]+\.jpg$/);
    assert.ok(fs.statSync(path.join(root, exercise.image)).isFile());
    assert.ok(Catalog.validateCustomExercise(exercise).ok);
  }
});

test('search combines accent-insensitive unordered prefixes, aliases, groups, equipment and source', () => {
  const custom = { id: 'custom-local', name: 'Curl de bíceps', aliases: [], muscleGroup: 'biceps_antebrazo', equipment: 'mancuernas', source: 'custom' };
  const list = [custom, ...base];
  assert.deepEqual(Catalog.searchExercises(list, {
    query: 'PLANO BÁNC PRE', muscleGroup: 'pecho', equipment: 'barra', source: 'base'
  }).map((exercise) => exercise.id), ['press-banca-barra']);
  assert.deepEqual(Catalog.searchExercises(list, { query: 'ANTEBRAZO', source: 'custom' }), [custom]);
  assert.deepEqual(Catalog.searchExercises(list, { query: 'JAL AGARRE ANCH', equipment: 'polea' }).map((exercise) => exercise.id), ['jalon-pecho-agarre-ancho']);
  assert.deepEqual(Catalog.searchExercises(list, { query: 'no existe' }), []);
});

test('legacy full names resolve deterministically and unknown or empty names remain unknown', () => {
  assert.equal(Catalog.resolveExerciseByLegacyName('  SILLON DE CUÁDRICEPS (LEG EXT.) ').id, 'extension-cuadriceps-maquina');
  assert.equal(Catalog.resolveExerciseByLegacyName('Elevaciones Laterales (Manc)').id, 'elevacion-lateral-mancuernas');
  assert.equal(Catalog.resolveExerciseByLegacyName('Elevaciones Laterales (Polea o Mancuernas)').id, 'elevacion-lateral-polea');
  assert.equal(Catalog.resolveExerciseByLegacyName('Press de banca plano (barra)').id, 'press-banca-barra');
  assert.equal(Catalog.resolveExerciseByLegacyName(''), null);
  assert.equal(Catalog.resolveExerciseByLegacyName('Prescripción personalizada'), null);
});

test('each template contains valid ordered catalog blocks and returns independent clones', () => {
  const templates = Catalog.getRoutineTemplates();
  assert.deepEqual(templates.map(({ name, days }) => [name, days.length]), [
    ['Full Body 3 días', 3], ['Torso / Pierna 4 días', 4], ['Push / Pull / Legs', 3], ['Fuerza e Hipertrofia Inicial', 3],
  ]);
  for (const template of templates) {
    for (const day of template.days) {
      assert.ok(day.name && day.exercises.length > 1);
      for (const [order, block] of day.exercises.entries()) {
        assert.equal(block.order, order);
        assert.equal(block.exerciseName, base.find(({ id }) => id === block.exerciseId).name);
        assert.ok(Catalog.validateRoutineBlock(block).ok);
      }
    }
  }
  templates[0].days[0].exercises[0].notes = 'editado';
  templates[0].days.push({ name: 'agregado' });
  assert.equal(Catalog.getRoutineTemplates()[0].days.length, 3);
  assert.equal(Catalog.getRoutineTemplates()[0].days[0].exercises[0].notes, '');
});

test('custom exercise notes normalize CRLF and CR without admitting unsafe text', () => {
  const exercise = { name: 'Remo', muscleGroup: 'espalda', equipment: 'mancuernas' };
  const validated = Catalog.validateCustomExercise({ ...exercise, notes: ' Primera\r\nSegunda\rTercera\tserie ' });
  assert.equal(validated.ok, true);
  assert.equal(validated.value.notes, 'Primera\nSegunda\nTercera\tserie');

  for (const notes of ['Primera\r\nSegunda\u000bserie', 'Primera\r\n<b>Segunda</b>', 'Primera\rhttps://example.com']) {
    assert.equal(Catalog.validateCustomExercise({ ...exercise, notes }).ok, false);
  }
});

test('custom and routine blocks enforce bounded numeric, textual and optional fields', () => {
  const exercise = { name: '  Curl concentrado ', muscleGroup: 'biceps_antebrazo', equipment: 'mancuernas' };
  assert.deepEqual(Catalog.validateCustomExercise(exercise), {
    ok: true,
    value: { name: 'Curl concentrado', muscleGroup: 'biceps_antebrazo', equipment: 'mancuernas',
      movementPattern: null, notes: '', defaultSets: 3, defaultReps: '8-12', defaultRestSec: 90 },
  });
  for (const invalid of [
    { name: '<img src=x>' }, { notes: 'https://example.test/x' }, { notes: 'x'.repeat(501) },
    { muscleGroup: 'unknown' }, { equipment: 'unknown' }, { defaultSets: 0 }, { defaultSets: 20.5 },
    { defaultReps: '12-8' }, { defaultReps: 'Fallo' }, { defaultReps: '8-1000' }, { defaultRestSec: 601 },
  ]) assert.equal(Catalog.validateCustomExercise({ ...exercise, ...invalid }).ok, false);
  const block = { exerciseName: 'Sentadilla antigua', sets: '20', reps: '8 – 12', restSec: '15',
    targetWeight: '30.5', notes: ' Primera línea\r\nSegunda línea ', order: 0 };
  assert.deepEqual(Catalog.validateRoutineBlock(block), {
    ok: true,
    value: { exerciseId: null, exerciseName: 'Sentadilla antigua', sets: 20, reps: '8-12', restSec: 15,
      targetWeight: 30.5, notes: 'Primera línea\nSegunda línea', order: 0 },
  });
  for (const invalid of [{ order: -1 }, { sets: true }, { reps: 1.5 }, { targetWeight: -1 }, { exerciseId: '__proto__' }]) {
    assert.equal(Catalog.validateRoutineBlock({ ...block, ...invalid }).ok, false);
  }
});
