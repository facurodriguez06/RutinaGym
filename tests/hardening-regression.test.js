'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { EventEmitter } = require('node:events');

const NutritionCore = require('../nutrition-core.js');
const root = path.resolve(__dirname, '..');
const scriptSource = fs.readFileSync(path.join(root, 'script.js'), 'utf8');

function extractFunctionSource(source, fnName) {
  const re = new RegExp(`(?:^|\\n)((?:async\\s+)?function\\s+${fnName}\\s*\\([\\s\\S]*?\\n\\})(?=\\n|$)`);
  const match = re.exec(source);
  if (!match) {
    throw new Error(`Function ${fnName} not found in script.js`);
  }
  return match[1];
}

function createScriptHarness(overrides = {}) {
  const elements = overrides.elements || new Map();
  const documentMock = {
    getElementById(id) {
      return elements.get(id) || null;
    },
    querySelector() {
      return null;
    },
    createElement(tag) {
      if (tag === 'canvas' && overrides.canvasMock) {
        return overrides.canvasMock;
      }
      return { width: 0, height: 0, getContext: () => null, toDataURL: () => '' };
    },
  };

  const context = {
    Math,
    Number,
    String,
    Array,
    Object,
    Map,
    Set,
    Date,
    Error,
    JSON,
    console: { warn() {}, log() {} },
    document: documentMock,
    navigator: overrides.navigator || {},
    nutritionGoals: overrides.nutritionGoals || {
      facu: { calories: 2200, protein: 150, carbs: 240, fat: 70, updatedAt: null },
      alma: { calories: 2200, protein: 150, carbs: 240, fat: 70, updatedAt: null },
    },
    nutritionMeals: overrides.nutritionMeals || [],
    nutritionSelectedDate: overrides.nutritionSelectedDate || '2026-12-12',
    whoTrainsToday: overrides.whoTrainsToday || 'facu',
    currentView: overrides.currentView || 'nutrition',
    expandedNutritionMealIds: new Set(),
    foodCameraStream: null,
    foodCameraDevices: [],
    foodCameraDeviceIndex: 0,
    foodCameraFacingMode: 'environment',
    foodCameraRequestSeq: 0,
    foodScannerState: overrides.foodScannerState || { items: [] },
    getNutritionCoreApi: () => NutritionCore,
    getDefaultNutritionGoalForUser: () => ({ ...NutritionCore.DEFAULT_NUTRITION_GOALS, updatedAt: null }),
    getNutritionCloudUserId: (userKey) => (userKey === 'alma' ? 'alma-id' : 'facu-id'),
    resolveNutritionUserKey: (userId) => (String(userId || '').includes('alma') ? 'alma' : 'facu'),
    getNutritionActiveUser: () => overrides.activeUser || 'facu',
    saveNutritionStateLocal: overrides.saveNutritionStateLocal || (() => {}),
    safeCreateIcons: () => {},
    updateFoodReviewTotalsUI: () => {},
    toggleNutritionMealDetails: overrides.toggleNutritionMealDetails || (() => {}),
    editNutritionMeal: overrides.editNutritionMeal || (() => {}),
    repeatNutritionMeal: overrides.repeatNutritionMeal || (() => {}),
    deleteNutritionMeal: overrides.deleteNutritionMeal || (() => {}),
    localStorage: overrides.localStorage || { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    ...overrides,
  };

  const fnNames = [
    'escapeHTML',
    'toTimestampMs',
    'buildNutritionCloudPayload',
    'applyNutritionCloudState',
    'getConfidenceBadgeClasses',
    'bindNutritionMealsListListener',
    'renderNutritionView',
    'stopFoodCamera',
    'startFoodCamera',
    'compressImageToJpegDataUrl',
    'updateReviewItemMacro',
    'updateStopwatchUI',
    'resetWorkoutSession',
    'closeWorkoutSummaryModal',
    'saveSessionAndCloseSummary',
  ];

  const bundle = fnNames.map((name) => extractFunctionSource(scriptSource, name)).join('\n\n');
  vm.runInNewContext(bundle, context);
  return context;
}

test('server.js blocks dotfiles and server/config files with 404', async () => {
  const serverModule = require('../server.js');
  assert.equal(typeof serverModule.createRequestHandler, 'function');
  const handler = serverModule.createRequestHandler();

  const blockedPaths = [
    '/.env',
    '/.env.example',
    '/.git/HEAD',
    '/%2eenv',
    '/server.js',
    '/build.js',
    '/package.json',
    '/package-lock.json',
    '/api/state.js',
  ];

  for (const urlPath of blockedPaths) {
    const req = new EventEmitter();
    req.method = 'GET';
    req.url = urlPath;
    req.headers = { host: 'localhost:3000' };

    let status = 200;
    let body = '';
    const res = {
      writeHead(code) { status = code; },
      setHeader() {},
      end(chunk = '') { body += String(chunk); },
    };

    handler(req, res);
    assert.equal(status, 404, `Expected 404 for blocked path ${urlPath}, got ${status}`);
  }
});

test('escapeHTML safely coerces null, undefined, numbers, and escapes HTML characters', () => {
  const ctx = createScriptHarness();
  assert.equal(ctx.escapeHTML(null), '');
  assert.equal(ctx.escapeHTML(undefined), '');
  assert.equal(ctx.escapeHTML(42), '42');
  assert.equal(ctx.escapeHTML('<img src="x" onerror=\'y\'>&'), '&lt;img src=&quot;x&quot; onerror=&#039;y&#039;&gt;&amp;');
});

test('buildNutritionCloudPayload sorts newest meals first before slicing 200 and omits untouched default goals', () => {
  const meals = [];
  for (let i = 1; i <= 205; i += 1) {
    const ts = new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString();
    meals.push({
      id: `meal-${i}`,
      userKey: 'facu',
      dateKey: '2026-12-12',
      items: [],
      createdAt: ts,
      updatedAt: ts,
    });
  }
  // Put oldest first in local array to ensure sorting by updatedAt/createdAt desc happens before slice(0, 200)
  const ctx = createScriptHarness({
    nutritionMeals: meals,
    nutritionGoals: {
      facu: { calories: 2200, protein: 150, carbs: 240, fat: 70, updatedAt: null },
      alma: { calories: 1900, protein: 130, carbs: 200, fat: 60, updatedAt: '2026-12-12T10:00:00.000Z' },
    },
  });

  const payload = ctx.buildNutritionCloudPayload();
  assert.equal(payload.nutrition_goals.length, 1);
  assert.equal(payload.nutrition_goals[0].user_id, 'alma-id');
  assert.equal(payload.nutrition_meals.length, 200);
  assert.equal(payload.nutrition_meals[0].id, 'meal-205');
  assert.equal(payload.nutrition_meals[199].id, 'meal-6');
});

test('applyNutritionCloudState merges tombstones by latest updatedAt', () => {
  const ctx = createScriptHarness({
    nutritionMeals: [
      {
        id: 'meal-del',
        userKey: 'facu',
        dateKey: '2026-12-12',
        mealName: 'A borrar',
        items: [{ id: 'i1', name: 'Pan', estimatedGrams: 50, calories: 130, protein: 4, carbs: 25, fat: 1 }],
        totals: { calories: 130, protein: 4, carbs: 25, fat: 1, fiber: 0 },
        deleted: false,
        createdAt: '2026-12-12T10:00:00.000Z',
        updatedAt: '2026-12-12T10:00:00.000Z',
      },
      {
        id: 'meal-keep',
        userKey: 'facu',
        dateKey: '2026-12-12',
        mealName: 'Editada local',
        items: [],
        deleted: false,
        createdAt: '2026-12-12T10:00:00.000Z',
        updatedAt: '2026-12-12T12:00:00.000Z',
      },
    ],
  });

  ctx.applyNutritionCloudState({
    nutrition_meals: [
      {
        id: 'meal-del',
        user_id: 'facu-id',
        date_key: '2026-12-12',
        meal_name: 'A borrar',
        items: [],
        deleted: true,
        created_at: '2026-12-12T10:00:00.000Z',
        updated_at: '2026-12-12T11:00:00.000Z',
      },
      {
        id: 'meal-keep',
        user_id: 'facu-id',
        date_key: '2026-12-12',
        meal_name: 'Vieja nube',
        items: [],
        deleted: true,
        created_at: '2026-12-12T10:00:00.000Z',
        updated_at: '2026-12-12T11:00:00.000Z',
      },
    ],
  });

  const meals = Array.from(ctx.nutritionMeals);
  const delMeal = meals.find((m) => m.id === 'meal-del');
  const keepMeal = meals.find((m) => m.id === 'meal-keep');
  assert.equal(delMeal.deleted, true);
  assert.equal(keepMeal.deleted, false);
  assert.equal(keepMeal.mealName, 'Editada local');

  const summary = NutritionCore.aggregateDailyNutrition(meals, '2026-12-12', 'facu');
  assert.equal(summary.mealCount, 1);
  assert.equal(summary.meals[0].id, 'meal-keep');
});

test('updateReviewItemMacro unconditionally syncs all base* fields including baseFiber when fiber is defined', () => {
  const ctx = createScriptHarness({
    foodScannerState: {
      items: [
        {
          estimatedGrams: 200,
          baseGrams: 100,
          calories: 400,
          baseCalories: 200,
          protein: 40,
          baseProtein: 20,
          carbs: 20,
          baseCarbs: 10,
          fat: 12,
          baseFat: 6,
          fiber: 8,
          baseFiber: 4,
        },
      ],
    },
  });

  ctx.updateReviewItemMacro(0, 'calories', '450');
  const item = ctx.foodScannerState.items[0];
  assert.equal(item.baseGrams, 200);
  assert.equal(item.baseCalories, 450);
  assert.equal(item.baseProtein, 40);
  assert.equal(item.baseCarbs, 20);
  assert.equal(item.baseFat, 12);
  assert.equal(item.baseFiber, 8);
});

test('startFoodCamera stops stale stream tracks when superseded by a newer request', async () => {
  const stoppedTracks = [];
  const makeStream = (label) => ({
    label,
    getTracks: () => [{ stop: () => stoppedTracks.push(label) }],
  });

  let resolveFirst;
  let resolveSecond;
  let callCount = 0;

  const elements = new Map([
    ['food-scanner-modal', { classList: { contains: () => false } }],
    ['food-camera-video', { srcObject: null, play: async () => {} }],
    ['food-camera-fallback', { classList: { add() {}, remove() {} } }],
    ['btn-capture-food', { disabled: false }],
    ['btn-switch-food-camera', { classList: { toggle() {}, add() {} } }],
  ]);

  const ctx = createScriptHarness({
    elements,
    navigator: {
      mediaDevices: {
        getUserMedia() {
          callCount += 1;
          if (callCount === 1) {
            return new Promise((resolve) => { resolveFirst = resolve; });
          }
          return new Promise((resolve) => { resolveSecond = resolve; });
        },
      },
    },
  });

  const p1 = ctx.startFoodCamera('environment');
  const p2 = ctx.startFoodCamera('user');

  resolveSecond(makeStream('second'));
  await p2;

  resolveFirst(makeStream('first'));
  await p1;

  assert.deepEqual(stoppedTracks, ['first']);
  assert.equal(ctx.foodCameraStream.label, 'second');
});

test('compressImageToJpegDataUrl throws when 2d canvas context is unavailable', () => {
  const ctx = createScriptHarness({
    canvasMock: {
      width: 0,
      height: 0,
      getContext: () => null,
    },
  });

  assert.throws(() => ctx.compressImageToJpegDataUrl({}, 100, 100), /Canvas no disponible/);
});

test('renderNutritionView escapes confidence and binds single delegated click listener on #nutrition-meals-list', () => {
  const listeners = new Map();
  const listEl = {
    innerHTML: '',
    dataset: {},
    addEventListener(type, fn) {
      listeners.set(type, (listeners.get(type) || 0) + 1);
      this._clickHandler = fn;
    },
    contains() {
      return true;
    },
  };

  const elements = new Map([['nutrition-meals-list', listEl]]);
  const clicked = [];
  const ctx = createScriptHarness({
    elements,
    nutritionMeals: [
      {
        id: 'm"1',
        userKey: 'facu',
        dateKey: '2026-12-12',
        mealName: '<b>Pollo</b>',
        mealType: 'Almuerzo',
        confidence: '<img src=x>',
        items: [],
        totals: { calories: 300, protein: 30, carbs: 10, fat: 12 },
      },
    ],
    toggleNutritionMealDetails: (id) => clicked.push(['toggle', id]),
    editNutritionMeal: (id) => clicked.push(['edit', id]),
    repeatNutritionMeal: (id) => clicked.push(['repeat', id]),
    deleteNutritionMeal: (id) => clicked.push(['delete', id]),
  });

  ctx.renderNutritionView();
  ctx.renderNutritionView();

  assert.equal(listeners.get('click'), 1);
  assert.equal(listEl.dataset.listenerBound, 'true');
  assert.match(listEl.innerHTML, /Confianza: &lt;img src=x&gt;/);
  assert.match(listEl.innerHTML, /data-action="toggle" data-meal-id="m&quot;1"/);
  assert.equal(/onclick=/.test(listEl.innerHTML), false);

  for (const action of ['toggle', 'edit', 'repeat', 'delete']) {
    const fakeBtn = {
      getAttribute: (attr) => (attr === 'data-action' ? action : attr === 'data-meal-id' ? 'm"1' : null),
    };
    listEl._clickHandler({ target: { closest: () => fakeBtn } });
  }
  assert.deepEqual(clicked, [
    ['toggle', 'm"1'],
    ['edit', 'm"1'],
    ['repeat', 'm"1'],
    ['delete', 'm"1'],
  ]);
});

test('saveSessionAndCloseSummary and resetWorkoutSession execute without ReferenceError on updateStopwatchUI', () => {
  const stopwatchEl = { textContent: '' };
  const summaryModal = { classList: { add() {}, remove() {} } };
  const elements = new Map([
    ['session-stopwatch', stopwatchEl],
    ['workout-summary-modal', summaryModal],
    ['btn-session-play', { classList: { add() {}, remove() {} } }],
    ['btn-session-pause', { classList: { add() {}, remove() {} } }],
  ]);

  let markedWho = null;
  let rendered = false;
  let toastArgs = null;

  const ctx = createScriptHarness({
    elements,
    whoTrainsToday: 'facu',
    activeTab: 0,
    routineData: [{ exercises: [{ sets: '1' }] }],
    completedSets: { '0-0-0': { facu: true, alma: false } },
    trainingHistory: {},
    isSessionTimerRunning: true,
    sessionStartTime: Date.now() - 5000,
    sessionElapsedSeconds: 0,
    getDateKey: () => '2026-12-12',
    getWorkoutSessionDurationSeconds: () => 5,
    getWorkoutSessionDuration: () => '00:00:05',
    markDayCompleted: (who) => { markedWho = who; },
    updateStopwatchControls: () => {},
    updateLiveVolumeUI: () => {},
    hideTimer: () => {},
    renderContent: () => { rendered = true; },
    showToast: (...args) => { toastArgs = args; },
  });

  ctx.saveSessionAndCloseSummary();

  assert.equal(markedWho, 'facu');
  assert.equal(rendered, true);
  assert.equal(stopwatchEl.textContent, '00:00:05');
  assert.ok(toastArgs);
});
