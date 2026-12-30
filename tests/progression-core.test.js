"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const CatalogCore = require("../catalog-core");
const ProgressionCore = require("../progression-core");

test("exports UMD API to window.ProgressionCore in browser environments", () => {
  const catalogSrc = fs.readFileSync(path.join(__dirname, "..", "catalog-core.js"), "utf8");
  const progSrc = fs.readFileSync(path.join(__dirname, "..", "progression-core.js"), "utf8");
  const win = {};
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(catalogSrc, win);
  vm.runInNewContext(progSrc, win);
  assert.equal(typeof win.ProgressionCore.estimateOneRepMax, "function");
  assert.equal(typeof win.ProgressionCore.buildProgressionSummary, "function");
});

test("estimateOneRepMax computes exact weight for 1 rep, Epley for 2-12, and rejects unsafe/invalid sets", () => {
  assert.equal(ProgressionCore.estimateOneRepMax(100, 1), 100);
  assert.equal(ProgressionCore.estimateOneRepMax(100, "1"), 100);
  assert.equal(ProgressionCore.estimateOneRepMax(100, 5), 116.7);
  assert.equal(ProgressionCore.estimateOneRepMax(60, 10), 80);
  assert.equal(ProgressionCore.estimateOneRepMax(80, 12), 112);
  assert.equal(ProgressionCore.estimateOneRepMax("82,5", 6), 99);

  // Out of range / invalid / non-numeric / bodyweight / timed
  assert.equal(ProgressionCore.estimateOneRepMax(100, 13), null);
  assert.equal(ProgressionCore.estimateOneRepMax(100, 20), null);
  assert.equal(ProgressionCore.estimateOneRepMax(0, 8), null);
  assert.equal(ProgressionCore.estimateOneRepMax(-10, 5), null);
  assert.equal(ProgressionCore.estimateOneRepMax(100, 0), null);
  assert.equal(ProgressionCore.estimateOneRepMax(100, -3), null);
  assert.equal(ProgressionCore.estimateOneRepMax(NaN, 5), null);
  assert.equal(ProgressionCore.estimateOneRepMax(Infinity, 5), null);
  assert.equal(ProgressionCore.estimateOneRepMax(100, 5.5), null);
  assert.equal(ProgressionCore.estimateOneRepMax(50, "45s"), null);
  assert.equal(ProgressionCore.estimateOneRepMax(50, "1 min"), null);
  assert.equal(ProgressionCore.estimateOneRepMax(50, "30 seg"), null);
  assert.equal(ProgressionCore.estimateOneRepMax(20, 8, { equipment: "peso_corporal" }), null);
  assert.equal(ProgressionCore.estimateOneRepMax(20, 8, { muscleGroup: "cardio" }), null);
});

test("buildProgressionSummary handles empty history and single-session baseline cleanly", () => {
  const empty = ProgressionCore.buildProgressionSummary({}, { slot: "facu", catalogExercises: CatalogCore.BASE_EXERCISES });
  assert.equal(empty.hasData, false);
  assert.deepEqual(empty.exercises, []);

  const single = ProgressionCore.buildProgressionSummary(
    {
      "2026-12-01": {
        facu: true,
        weights: { "0-0-0": { facu: "60" }, "0-0-1": { facu: "60" } },
        reps: { "0-0-0": { facu: "8" }, "0-0-1": { facu: "8" } },
        completed_sets: { "0-0-0": { facu: true }, "0-0-1": { facu: true } },
        exerciseSnapshots: {
          facu: {
            "0-0-0": { exerciseId: "press-banca-barra", exerciseName: "Press de banca con barra", routineId: "r1" },
            "0-0-1": { exerciseId: "press-banca-barra", exerciseName: "Press de banca con barra", routineId: "r1" },
          },
        },
      },
    },
    { slot: "facu", catalogExercises: CatalogCore.BASE_EXERCISES },
  );
  assert.equal(single.hasData, true);
  assert.equal(single.exercises.length, 1);
  const ex = single.exercises[0];
  assert.equal(ex.exerciseId, "press-banca-barra");
  assert.equal(ex.sessions.length, 1);
  assert.equal(ex.hasComparison, false);
  assert.equal(ex.trend.direction, "baseline");
  assert.equal(ex.prs.bestWeight.value, 60);
  assert.equal(ex.prs.bestEstimated1RM.value, 76);
  assert.equal(ex.prs.bestVolume.value, 960);
});

test("buildProgressionSummary computes chronological order, PR tie-breaks, progression/deload deltas, renamed/deleted custom exercises, deleted_at routines, and legacy fallback", () => {
  const customId = "custom-11111111-1111-4111-8111-111111111111";
  const deletedRoutine = {
    id: "r-deleted",
    deleted_at: "2026-12-20T00:00:00Z",
    data: [{ exercises: [{ exerciseId: "sentadilla-libre-barra", exerciseName: "Sentadilla libre con barra", reps: "5" }] }],
  };

  const history = {
    "2026-12-10": {
      facu: true,
      weights: { "0-0-0": { facu: "80" }, "0-1-0": { facu: "40" } },
      reps: { "0-0-0": { facu: "6" }, "0-1-0": { facu: "10" } },
      completed_sets: { "0-0-0": { facu: true }, "0-1-0": { facu: true } },
      exerciseSnapshots: {
        facu: {
          "0-0-0": { exerciseId: "press-banca-barra", exerciseName: "Press de banca con barra", routineId: "r-deleted" },
          "0-1-0": { exerciseId: customId, exerciseName: "Remo viejo", routineId: "r-deleted" },
        },
      },
    },
    "2026-12-03": {
      facu: true,
      weights: { "0-0-0": { facu: "80" }, "0-1-0": { facu: "35" } },
      reps: { "0-0-0": { facu: "6" }, "0-1-0": { facu: "10" } },
      completed_sets: { "0-0-0": { facu: true }, "0-1-0": { facu: true } },
      exerciseSnapshots: {
        facu: {
          "0-0-0": { exerciseId: "press-banca-barra", exerciseName: "Press de banca con barra", routineId: "r-deleted" },
          "0-1-0": { exerciseId: customId, exerciseName: "Remo viejo", routineId: "r-deleted" },
        },
      },
    },
    "2026-12-17": {
      facu: true,
      weights: { "0-0-0": { facu: "70" }, "0-1-0": { facu: "45" } },
      reps: { "0-0-0": { facu: "6" }, "0-1-0": { facu: "10" } },
      completed_sets: { "0-0-0": { facu: true }, "0-1-0": { facu: true } },
      exerciseSnapshots: {
        facu: {
          "0-0-0": { exerciseId: "press-banca-barra", exerciseName: "Press de banca con barra", routineId: "r-deleted" },
          "0-1-0": { exerciseId: customId, exerciseName: "Remo renombrado", routineId: "r-deleted" },
        },
      },
    },
    // Legacy row without snapshots resolved via deletedRoutine + catalog legacy name
    "2026-11-20": {
      facu: true,
      routineId: "r-deleted",
      weights: { "0-0-0": { facu: "100" } },
      reps: { "0-0-0": { facu: "5" } },
      completed_sets: { "0-0-0": { facu: true } },
    },
  };

  // Custom exercise was deleted (not in customExercises list)
  const summary = ProgressionCore.buildProgressionSummary(history, {
    slot: "facu",
    catalogExercises: CatalogCore.BASE_EXERCISES,
    customExercises: [],
    routines: [deletedRoutine],
  });

  assert.equal(summary.hasData, true);
  assert.equal(summary.exercises.length, 3);

  // Press: deload from 80 to 70, PR tie-break chooses earliest date 2026-12-03
  const bench = summary.byId["press-banca-barra"];
  assert.deepEqual(bench.sessions.map((s) => s.date), ["2026-12-03", "2026-12-10", "2026-12-17"]);
  assert.equal(bench.prs.bestWeight.value, 80);
  assert.equal(bench.prs.bestWeight.date, "2026-12-03");
  assert.equal(bench.trend.direction, "down");
  assert.equal(bench.trend.weightDelta, -10);

  // Custom deleted exercise: preserves latest historical name & shows upward progression
  const custom = summary.byId[customId];
  assert.ok(custom);
  assert.equal(custom.name, "Remo renombrado");
  assert.equal(custom.isCustom, true);
  assert.equal(custom.isDeletedCustom, true);
  assert.equal(custom.trend.direction, "up");
  assert.equal(custom.trend.weightDelta, 5);
  assert.equal(custom.prs.bestWeight.value, 45);
  assert.equal(custom.prs.bestWeight.date, "2026-12-17");

  // Legacy row resolved via deleted routine
  const squat = summary.byId["sentadilla-libre-barra"];
  assert.ok(squat);
  assert.equal(squat.sessions.length, 1);
  assert.equal(squat.prs.bestWeight.value, 100);
  assert.equal(squat.sessions[0].isLegacyFallback, true);
});

test("buildProgressionSummary converts lb to kg, ignores empty map reps in favor of snapshot/routine reps, and uses null-prototype byId", () => {
  assert.equal(ProgressionCore.estimateOneRepMax("100 lb", 1), 45.4);
  const summary = ProgressionCore.buildProgressionSummary(
    {
      "2026-12-05": {
        facu: true,
        weights: { "0-0-0": { facu: "100 lb" } },
        reps: { "0-0-0": { facu: "" } },
        completed_sets: { "0-0-0": { facu: true } },
        exerciseSnapshots: {
          facu: {
            "0-0-0": { exerciseId: "press-banca-barra", exerciseName: "Press de banca con barra", reps: "5" },
          },
        },
      },
      "2026-12-06": {
        facu: true,
        routineId: "r-leg",
        weights: { "0-0-0": { facu: "60" } },
        reps: { "0-0-0": { facu: "" } },
        completed_sets: { "0-0-0": { facu: true } },
      },
    },
    {
      slot: "facu",
      catalogExercises: CatalogCore.BASE_EXERCISES,
      routines: [{ id: "r-leg", data: [{ exercises: [{ exerciseId: "prensa-piernas-maquina", exerciseName: "Prensa", reps: "8" }] }] }],
    },
  );
  assert.equal(Object.getPrototypeOf(summary.byId), null);
  assert.equal(summary.byId["press-banca-barra"].prs.bestWeight.value, 45.4);
  assert.equal(summary.byId["press-banca-barra"].prs.bestEstimated1RM.value, 53);
  assert.equal(summary.byId["prensa-piernas-maquina"].prs.bestEstimated1RM.value, 76);
});
