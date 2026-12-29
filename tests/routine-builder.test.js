'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Builder = require('../routine-builder');

const bench = {
  id: 'press-banca-barra',
  name: 'Press de banca',
  muscleGroup: 'pecho',
  defaultSets: 3,
  defaultReps: '8-12',
  defaultRestSec: 90,
};

test('adds, edits, reorders, replaces and removes blocks without losing the name snapshot', () => {
  const day = Builder.createDay('Lunes');
  const alternate = { ...bench, id: 'custom-demo', name: 'Press convergente' };
  Builder.addExercise(day, bench);
  Builder.addExercise(day, alternate);
  Object.assign(day.exercises[1], { sets: '5', reps: '6-8', restSec: '120', targetWeight: '22.5', notes: 'Pausa abajo' });
  Builder.moveExercise(day, 1, -1);
  assert.equal(day.exercises[0].exerciseName, 'Press convergente');
  const valid = Builder.validateDraft({ name: 'Torso', data: [day] });
  assert.equal(valid.ok, true);
  assert.deepEqual(
    [valid.value.data[0].exercises[0].sets, valid.value.data[0].exercises[0].restSec, valid.value.data[0].exercises[0].targetWeight],
    [5, 120, 22.5],
  );
  assert.equal(valid.value.data[0].exercises[0].notes, 'Pausa abajo');
  assert.equal(Builder.replaceExercise(day, 0, { ...bench, muscleGroup: 'espalda' }, alternate.muscleGroup), false);
  assert.equal(Builder.replaceExercise(day, 0, bench, alternate.muscleGroup), true);
  assert.equal(day.exercises[0].exerciseName, bench.name);
  assert.equal(day.exercises[0].sets, '5');
  Builder.removeExercise(day, 0);
  assert.equal(day.exercises.length, 1);
  assert.equal(day.exercises[0].order, 0);
});

test('duplicating a routine or day preserves legacy fields and isolates nested edits', () => {
  const legacy = {
    name: 'Original',
    data: [{ day: 'Martes', title: 'Bíceps', exercises: [{ name: 'Fondos', reps: 'Fallo', notes: '<b>ejemplo previo</b>', rir: 'RIR 1' }] }],
  };
  const copy = Builder.copyRoutine(legacy);
  assert.equal(copy.name, 'Original (copia)');
  assert.equal(copy.data[0].exercises[0].exerciseId, undefined);
  copy.data[0].exercises[0].sets = 4;
  Builder.duplicateDay(copy.data, 0);
  copy.data[0].exercises[0].notes = 'Pausa';
  assert.equal(copy.data[1].exercises[0].notes, '<b>ejemplo previo</b>');
  assert.deepEqual(legacy.data[0].exercises[0], { name: 'Fondos', reps: 'Fallo', notes: '<b>ejemplo previo</b>', rir: 'RIR 1' });
  assert.equal(Builder.validateDraft(copy).ok, true);
});

test('routine permissions never allow changing a partner or a base routine', () => {
  assert.equal(Builder.ownsRoutine({ userId: 'partner' }, 'self'), false);
  assert.equal(Builder.ownsRoutine({ user_id: 'partner' }, 'self'), false);
  assert.equal(Builder.ownsRoutine({ userId: 'self' }, 'self'), true);
  assert.equal(Builder.ownsRoutine({}, 'self'), true);
  assert.equal(Builder.canEditRoutine({ userId: 'self', isBase: true }, 'self'), false);
  assert.equal(Builder.canEditRoutine({ userId: 'partner' }, 'self'), false);
});

test('remaps live set positions while preserving exercise identity snapshots for history', () => {
  const days = [Builder.createDay('Lunes'), Builder.createDay('Martes')];
  Builder.addExercise(days[0], bench);
  Builder.addExercise(days[0], { ...bench, id: 'custom-demo', name: 'Press convergente' });
  const origins = Builder.capturePositions(days);
  Builder.moveExercise(days[0], 1, -1);
  Builder.duplicateDay(days, 0);
  assert.deepEqual(
    Builder.remapSets({ '0-1-0': { facu: 25 }, '0-1-0_ts': { facu: 123 }, '0-0-0': { facu: 80 } }, days, origins),
    { '0-0-0': { facu: 25 }, '0-0-0_ts': { facu: 123 }, '0-1-0': { facu: 80 } },
  );
  const history = {
    weights: { '0-1-0': { facu: 25 }, '0-0-0': { facu: 80 }, 'a_b': {} },
    exerciseSnapshots: { facu: { '0-1-0': { exerciseId: 'custom-demo', exerciseName: 'Press convergente' }, '0-0-0': { exerciseId: bench.id, exerciseName: bench.name } } },
  };
  assert.deepEqual(Builder.historyKeys(history, 'weights', 'facu', days[0].exercises[0], 0, 0), ['0-1-0']);
  assert.deepEqual(Builder.historyKeys({ weights: history.weights }, 'weights', 'facu', days[0].exercises[0], 0, 0), ['0-0-0']);
});
