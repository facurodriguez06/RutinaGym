'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { EventEmitter } = require('node:events');

const NutritionCore = require('../nutrition-core.js');
const AuthCore = require('../auth-core.js');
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

function createScriptHarness(overrides = {}, extraFns = []) {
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
    foodScannerRequestSeq: 0,
    foodScannerAbortController: null,
    foodBarcodeScanBusy: false,
    AbortController: overrides.AbortController || globalThis.AbortController,
    foodScannerState: overrides.foodScannerState || { items: [] },
    getNutritionCoreApi: () => NutritionCore,
    AuthCore: overrides.AuthCore || AuthCore,
    getAuthCoreApi: () => overrides.AuthCore || AuthCore,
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
    ...extraFns,
  ];

  const uniqueFnNames = Array.from(new Set(fnNames));
  const bundle = uniqueFnNames.map((name) => extractFunctionSource(scriptSource, name)).join('\n\n');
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

test('getBarcodeFoodEndpoint mirrors getAnalyzeFoodEndpoint for /api/barcode-food', () => {
  const ctx = createScriptHarness(
    {
      getCloudApiBaseUrl: () => 'https://api.example.com/',
      window: { location: { protocol: 'https:', origin: 'https://app.example.com' } },
    },
    ['getBarcodeFoodEndpoint'],
  );
  assert.equal(ctx.getBarcodeFoodEndpoint(), 'https://api.example.com/api/barcode-food');

  const ctxOrigin = createScriptHarness(
    {
      getCloudApiBaseUrl: () => '',
      window: { location: { protocol: 'https:', origin: 'https://vigorgym.pages.dev' } },
    },
    ['getBarcodeFoodEndpoint'],
  );
  assert.equal(ctxOrigin.getBarcodeFoodEndpoint(), 'https://vigorgym.pages.dev/api/barcode-food');
});

test('inferDefaultMealTypeByHour delegates to NutritionCore.classifyMealTypeByHour', () => {
  let called = false;
  const ctx = createScriptHarness(
    {
      getNutritionCoreApi: () => ({
        classifyMealTypeByHour: () => {
          called = true;
          return 'Merienda';
        },
      }),
    },
    ['inferDefaultMealTypeByHour'],
  );
  const result = ctx.inferDefaultMealTypeByHour();
  assert.equal(called, true);
  assert.equal(result, 'Merienda');
});

test('applyScannerPortionMultiplier(1.5) rescales items and updates portionMultiplier + totals', () => {
  const calEl = { textContent: '' };
  const proEl = { textContent: '' };
  const carbEl = { textContent: '' };
  const fatEl = { textContent: '' };
  const densityEl = { textContent: '' };

  const ctx = createScriptHarness(
    {
      elements: new Map([
        ['food-total-calories', calEl],
        ['food-total-protein', proEl],
        ['food-total-carbs', carbEl],
        ['food-total-fat', fatEl],
        ['food-review-density-badge', densityEl],
      ]),
      foodScannerState: {
        portionMultiplier: 1,
        suggestedAddons: [],
        items: [
          {
            id: 'i1',
            name: 'Pollo',
            estimatedGrams: 100,
            baseGrams: 100,
            calories: 200,
            baseCalories: 200,
            protein: 30,
            baseProtein: 30,
            carbs: 0,
            baseCarbs: 0,
            fat: 8,
            baseFat: 8,
          },
        ],
      },
      renderFoodReviewItemsList: () => {},
      updatePortionMultiplierUI: () => {},
    },
    ['updateFoodReviewTotalsUI', 'applyScannerPortionMultiplier'],
  );

  ctx.applyScannerPortionMultiplier(1.5);
  assert.equal(ctx.foodScannerState.portionMultiplier, 1.5);
  assert.equal(ctx.foodScannerState.items[0].estimatedGrams, 150);
  assert.equal(ctx.foodScannerState.items[0].calories, 300);
  assert.equal(ctx.foodScannerState.items[0].protein, 45);
  assert.equal(calEl.textContent, '300 kcal');
  assert.equal(proEl.textContent, '45 g');
  assert.match(densityEl.textContent, /15 g prot \/ 100 kcal/);
  assert.match(densityEl.textContent, /60% prot/);
});

test('toggleScannerAddon toggles addon, updates live totals, and saveReviewedMeal merges enabled addons', () => {
  const calEl = { textContent: '' };
  const proEl = { textContent: '' };
  const carbEl = { textContent: '' };
  const fatEl = { textContent: '' };
  const densityEl = { textContent: '' };
  let savedToCloud = false;

  const ctx = createScriptHarness(
    {
      elements: new Map([
        ['food-total-calories', calEl],
        ['food-total-protein', proEl],
        ['food-total-carbs', carbEl],
        ['food-total-fat', fatEl],
        ['food-review-density-badge', densityEl],
        ['food-review-meal-name', { value: 'Ensalada con pollo' }],
        ['food-review-meal-type', { value: 'Almuerzo' }],
      ]),
      foodScannerState: {
        editingMealId: null,
        portionMultiplier: 1,
        confidence: 'alta',
        briefNote: '',
        userNote: '',
        items: [
          {
            id: 'i1',
            name: 'Pollo grillado',
            estimatedGrams: 150,
            baseGrams: 150,
            calories: 240,
            baseCalories: 240,
            protein: 45,
            baseProtein: 45,
            carbs: 0,
            baseCarbs: 0,
            fat: 5,
            baseFat: 5,
          },
        ],
        suggestedAddons: [
          {
            id: 'addon-1',
            name: 'Aceite de oliva (1 cda)',
            estimatedGrams: 10,
            baseGrams: 10,
            calories: 90,
            baseCalories: 90,
            protein: 0,
            baseProtein: 0,
            carbs: 0,
            baseCarbs: 0,
            fat: 10,
            baseFat: 10,
            enabled: false,
          },
        ],
      },
      renderSuggestedAddonsList: () => {},
      closeFoodScannerModal: () => {},
      renderNutritionView: () => {},
      saveToCloud: () => { savedToCloud = true; },
      showToast: () => {},
    },
    ['updateFoodReviewTotalsUI', 'toggleScannerAddon', 'saveReviewedMeal'],
  );

  ctx.toggleScannerAddon('addon-1');
  assert.equal(ctx.foodScannerState.suggestedAddons[0].enabled, true);
  assert.equal(calEl.textContent, '330 kcal');
  assert.equal(fatEl.textContent, '15 g');

  ctx.saveReviewedMeal();
  assert.equal(savedToCloud, true);
  assert.equal(ctx.nutritionMeals.length, 1);
  assert.equal(ctx.nutritionMeals[0].items.length, 2);
  assert.equal(ctx.nutritionMeals[0].totals.calories, 330);
});

test('setFoodCaptureMode safely handles null DOM elements and toggles barcode loop', () => {
  let stoppedLoop = 0;
  let startedLoop = 0;
  const ctx = createScriptHarness(
    {
      foodScannerState: { captureMode: 'plate', items: [] },
      stopBarcodeScanLoop: () => { stoppedLoop += 1; },
      startBarcodeScanLoop: () => { startedLoop += 1; },
      setScannerError: () => {},
    },
    ['setFoodCaptureMode'],
  );

  ctx.setFoodCaptureMode('barcode');
  assert.equal(ctx.foodScannerState.captureMode, 'barcode');
  assert.equal(startedLoop, 1);

  ctx.setFoodCaptureMode('label');
  assert.equal(ctx.foodScannerState.captureMode, 'label');
  assert.ok(stoppedLoop >= 1);
});

test('reanalyzeCurrentFood uses refine mode when items exist and image fallback when items are empty', () => {
  const refineCalls = [];
  const imageCalls = [];

  const ctxRefine = createScriptHarness(
    {
      elements: new Map([['food-review-user-note', { value: 'sin aceite y doble porcion' }]]),
      foodScannerState: {
        mealName: 'Pollo con arroz',
        confidence: 'media',
        briefNote: '',
        suggestedAddons: [],
        compressedImage: '',
        items: [{ name: 'Pollo', estimatedGrams: 150, calories: 250, protein: 40, carbs: 0, fat: 8 }],
      },
      analyzeFoodRefine: (note) => refineCalls.push(note),
      analyzeFoodImage: (...args) => imageCalls.push(args),
      setScannerError: () => {},
    },
    ['reanalyzeCurrentFood'],
  );

  ctxRefine.reanalyzeCurrentFood();
  assert.deepEqual(refineCalls, ['sin aceite y doble porcion']);
  assert.equal(imageCalls.length, 0);

  const ctxFallback = createScriptHarness(
    {
      elements: new Map([['food-review-user-note', { value: 'es yogur griego' }]]),
      foodScannerState: {
        captureMode: 'label',
        compressedImage: 'data:image/jpeg;base64,abc=',
        items: [],
      },
      analyzeFoodRefine: (note) => refineCalls.push(note),
      analyzeFoodImage: (...args) => imageCalls.push(args),
      setScannerError: () => {},
    },
    ['reanalyzeCurrentFood'],
  );

  ctxFallback.reanalyzeCurrentFood();
  assert.equal(imageCalls.length, 1);
  assert.equal(imageCalls[0][0], 'data:image/jpeg;base64,abc=');
  assert.equal(imageCalls[0][1], 'es yogur griego');
  assert.equal(imageCalls[0][2], 'label');
});

test('stale or aborted analyzeFoodImage and lookupFoodBarcode do not clear loading UI, mutate state, or restart camera', async () => {
  let resolveFetch;
  let capturedSignal = null;
  let clearLoadingCalls = 0;
  let startCameraCalls = 0;
  let stepCalls = [];

  const modalEl = { classList: { hidden: false, add() { this.hidden = true; }, remove() { this.hidden = false; }, contains(c) { return c === 'hidden' ? this.hidden : false; }, toggle() {} } };

  const ctx = createScriptHarness(
    {
      elements: new Map([['food-scanner-modal', modalEl]]),
      foodScannerState: {
        mode: 'camera',
        captureMode: 'plate',
        items: [],
        suggestedAddons: [],
        userNote: '',
      },
      getAnalyzeFoodEndpoint: () => 'https://example.test/api/analyze-food',
      getBarcodeFoodEndpoint: () => 'https://example.test/api/barcode-food',
      setScannerError: () => {},
      setFoodScannerStep: (...args) => stepCalls.push(args),
      clearFoodLoadingStages: () => { clearLoadingCalls += 1; },
      stopFoodSpeechInput: () => {},
      stopFoodCamera: () => {},
      stopBarcodeScanLoop: () => {},
      startFoodCamera: () => { startCameraCalls += 1; },
      renderFoodReviewModal: () => {},
      fetch: (_url, opts) => {
        capturedSignal = opts?.signal || null;
        return new Promise((resolve) => { resolveFetch = resolve; });
      },
    },
    ['cancelPendingFoodScannerRequests', 'isFoodScannerRequestStale', 'applyAnalysisResponseToState', 'analyzeFoodImage', 'lookupFoodBarcode', 'closeFoodScannerModal'],
  );

  const pendingImg = ctx.analyzeFoodImage('data:image/jpeg;base64,abc=', 'nota', 'plate');
  assert.ok(capturedSignal, 'Expected AbortSignal passed to analyzeFoodImage fetch');
  assert.equal(capturedSignal.aborted, false);

  ctx.closeFoodScannerModal();
  assert.equal(capturedSignal.aborted, true);

  resolveFetch({
    ok: true,
    status: 200,
    json: async () => ({
      mealName: 'Stale meal',
      items: [{ id: 'i1', name: 'Stale', estimatedGrams: 100, calories: 200, protein: 10, carbs: 20, fat: 5 }],
    }),
  });
  await pendingImg;

  assert.equal(ctx.foodScannerState.items.length, 0);
  assert.equal(startCameraCalls, 0);
  // closeFoodScannerModal called clearFoodLoadingStages once; stale settlement must not call it a second time
  assert.equal(clearLoadingCalls, 1);

  // Also verify lookupFoodBarcode superseded by modal close / newer request
  modalEl.classList.hidden = false;
  clearLoadingCalls = 0;
  let resolveBarcode;
  capturedSignal = null;
  ctx.fetch = (_url, opts) => {
    capturedSignal = opts?.signal || null;
    return new Promise((resolve) => { resolveBarcode = resolve; });
  };

  const pendingBarcode = ctx.lookupFoodBarcode('7790040123456');
  assert.ok(capturedSignal, 'Expected AbortSignal passed to lookupFoodBarcode fetch');
  ctx.cancelPendingFoodScannerRequests();
  assert.equal(capturedSignal.aborted, true);

  resolveBarcode({
    ok: false,
    status: 500,
    json: async () => ({ error: 'boom' }),
  });
  await pendingBarcode;

  assert.equal(clearLoadingCalls, 0);
  assert.equal(stepCalls.filter((s) => s[0] === 'capture').length, 0);
});

test('startFoodCamera keeps reqId valid when video.play throws and skips startBarcodeScanLoop if modal closes during enumerateDevices', async () => {
  const stopped = [];
  const fallbackEl = { classList: { hidden: true, add(c) { if (c === 'hidden') this.hidden = true; }, remove(c) { if (c === 'hidden') this.hidden = false; } } };
  const fallbackTextEl = { textContent: '' };
  const modalEl = { classList: { hidden: false, contains(c) { return c === 'hidden' ? this.hidden : false; } } };
  const videoEl = {
    srcObject: null,
    play: async () => { throw new Error('play failed'); },
  };
  let loopStarts = 0;

  const ctx = createScriptHarness(
    {
      elements: new Map([
        ['food-scanner-modal', modalEl],
        ['food-camera-video', videoEl],
        ['food-camera-fallback', fallbackEl],
        ['food-camera-fallback-text', fallbackTextEl],
        ['btn-capture-food', { disabled: false }],
        ['btn-switch-food-camera', { classList: { toggle() {}, add() {} } }],
      ]),
      foodScannerState: { captureMode: 'barcode', items: [] },
      startBarcodeScanLoop: () => { loopStarts += 1; },
      stopBarcodeScanLoop: () => {},
      navigator: {
        mediaDevices: {
          getUserMedia: async () => ({
            getTracks: () => [{ kind: 'video', stop: () => stopped.push('t1') }],
            getVideoTracks: () => [{ kind: 'video', stop: () => stopped.push('t1') }],
          }),
        },
      },
    },
    ['releaseFoodCameraStreamOnly'],
  );

  await ctx.startFoodCamera('environment');
  assert.equal(fallbackEl.classList.hidden, false, 'Expected fallback shown when video.play() throws on active reqId');
  assert.equal(stopped.length, 1);

  // Now simulate modal closing while enumerateDevices is pending
  fallbackEl.classList.hidden = true;
  stopped.length = 0;
  let resolveEnumerate;
  const ctx2 = createScriptHarness(
    {
      elements: new Map([
        ['food-scanner-modal', modalEl],
        ['food-camera-video', { srcObject: null, play: async () => {} }],
        ['food-camera-fallback', fallbackEl],
        ['btn-capture-food', { disabled: false }],
        ['btn-switch-food-camera', { classList: { toggle() {}, add() {} } }],
      ]),
      foodScannerState: { captureMode: 'barcode', items: [] },
      startBarcodeScanLoop: () => { loopStarts += 1; },
      stopBarcodeScanLoop: () => {},
      navigator: {
        mediaDevices: {
          getUserMedia: async () => ({
            getTracks: () => [{ kind: 'video', stop: () => stopped.push('t2') }],
            getVideoTracks: () => [{ kind: 'video', stop: () => stopped.push('t2') }],
          }),
          enumerateDevices: () => new Promise((resolve) => { resolveEnumerate = resolve; }),
        },
      },
    },
    ['releaseFoodCameraStreamOnly'],
  );

  const camPromise = ctx2.startFoodCamera('environment');
  await new Promise((r) => setTimeout(r, 0));
  modalEl.classList.hidden = true;
  resolveEnumerate([]);
  await camPromise;

  assert.equal(loopStarts, 0);
  assert.ok(stopped.includes('t2'));
});

test('captureFoodFrame in barcode mode stops loop first, guards foodBarcodeScanBusy, and aborts lookup if closed mid-decode', async () => {
  const events = [];
  let resolveScan;
  const modalEl = { classList: { hidden: false, contains(c) { return c === 'hidden' ? this.hidden : false; } } };

  const ctx = createScriptHarness(
    {
      elements: new Map([['food-scanner-modal', modalEl]]),
      foodScannerState: { captureMode: 'barcode', items: [] },
      setScannerError: () => {},
      stopBarcodeScanLoop: () => {
        events.push('stopLoop');
        ctx.foodBarcodeScanBusy = false;
      },
      scanCurrentVideoFrameForBarcode: () => {
        events.push('scanFrame');
        return new Promise((resolve) => { resolveScan = resolve; });
      },
      lookupFoodBarcode: (code) => { events.push(`lookup:${code}`); },
    },
    ['captureFoodFrame'],
  );

  const p1 = ctx.captureFoodFrame();
  assert.equal(events[0], 'stopLoop');
  assert.equal(events[1], 'scanFrame');
  assert.equal(ctx.foodBarcodeScanBusy, true);

  // Concurrent capture while busy must be ignored
  await ctx.captureFoodFrame();
  assert.equal(events.filter((e) => e === 'scanFrame').length, 1);

  modalEl.classList.hidden = true;
  resolveScan('7790040123456');
  await p1;

  assert.equal(ctx.foodBarcodeScanBusy, false);
  assert.equal(events.some((e) => e.startsWith('lookup:')), false);
});

test('updateReviewItemMacro divides edited values by portionMultiplier when syncing base* fields', () => {
  const ctx = createScriptHarness({
    foodScannerState: {
      portionMultiplier: 1.5,
      items: [
        {
          estimatedGrams: 150,
          baseGrams: 100,
          calories: 300,
          baseCalories: 200,
          protein: 30,
          baseProtein: 20,
          carbs: 15,
          baseCarbs: 10,
          fat: 15,
          baseFat: 10,
          fiber: 6,
          baseFiber: 4,
        },
      ],
    },
  });

  ctx.updateReviewItemMacro(0, 'calories', '450');
  const item = ctx.foodScannerState.items[0];
  assert.equal(item.calories, 450);
  assert.equal(item.baseGrams, 100);
  assert.equal(item.baseCalories, 300);
  assert.equal(item.baseProtein, 20);
  assert.equal(item.baseCarbs, 10);
  assert.equal(item.baseFat, 10);
  assert.equal(item.baseFiber, 4);
});

test('saveReviewedMeal normalizes base* fields to saved values so editNutritionMeal starts with clean 1x baseline', () => {
  const ctx = createScriptHarness(
    {
      elements: new Map([
        ['food-review-meal-name', { value: 'Pollo 1.5x' }],
        ['food-review-meal-type', { value: 'Almuerzo' }],
      ]),
      foodScannerState: {
        editingMealId: null,
        portionMultiplier: 1.5,
        confidence: 'alta',
        briefNote: '',
        userNote: '',
        items: [
          {
            id: 'i1',
            name: 'Pollo',
            estimatedGrams: 150,
            baseGrams: 100,
            calories: 300,
            baseCalories: 200,
            protein: 45,
            baseProtein: 30,
            carbs: 0,
            baseCarbs: 0,
            fat: 7.5,
            baseFat: 5,
            fiber: 3,
            baseFiber: 2,
          },
        ],
        suggestedAddons: [],
      },
      closeFoodScannerModal: () => {},
      renderNutritionView: () => {},
      saveToCloud: () => {},
      showToast: () => {},
    },
    ['saveReviewedMeal'],
  );

  ctx.saveReviewedMeal();
  const savedItem = ctx.nutritionMeals[0].items[0];
  assert.equal(savedItem.estimatedGrams, 150);
  assert.equal(savedItem.baseGrams, 150);
  assert.equal(savedItem.baseCalories, 300);
  assert.equal(savedItem.baseProtein, 45);
  assert.equal(savedItem.baseFat, 7.5);
  assert.equal(savedItem.baseFiber, 3);
});

test('analyzeFoodRefine preserves enabled addons retained by AI and clears userNote for next correction', async () => {
  const userNoteInput = { value: 'sacar arroz' };
  const ctx = createScriptHarness(
    {
      elements: new Map([['food-review-user-note', userNoteInput]]),
      foodScannerState: {
        mealName: 'Pollo con arroz',
        confidence: 'alta',
        briefNote: '',
        userNote: 'sacar arroz',
        items: [{ id: 'i1', name: 'Pollo', estimatedGrams: 150, calories: 250, protein: 40, carbs: 0, fat: 8 }],
        suggestedAddons: [
          { id: 'addon-1', name: 'Aceite de oliva', estimatedGrams: 10, calories: 90, protein: 0, carbs: 0, fat: 10, fiber: 0, enabled: true },
        ],
      },
      getAnalyzeFoodEndpoint: () => 'https://example.test/api/analyze-food',
      setScannerError: () => {},
      setFoodScannerStep: () => {},
      clearFoodLoadingStages: () => {},
      renderFoodReviewModal: () => {
        userNoteInput.value = ctx.foodScannerState.userNote || '';
      },
      fetch: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          mealName: 'Pollo solo',
          confidence: 'alta',
          briefNote: 'Actualizado',
          items: [{ id: 'i1', name: 'Pollo', estimatedGrams: 150, calories: 250, protein: 40, carbs: 0, fat: 8 }],
          suggestedAddons: [
            { id: 'addon-1', name: 'Aceite de oliva', estimatedGrams: 10, calories: 90, protein: 0, carbs: 0, fat: 10, fiber: 0 },
          ],
        }),
      }),
    },
    ['cancelPendingFoodScannerRequests', 'isFoodScannerRequestStale', 'applyAnalysisResponseToState', 'analyzeFoodRefine'],
  );

  await ctx.analyzeFoodRefine('sacar arroz');
  assert.equal(ctx.foodScannerState.userNote, '');
  assert.equal(userNoteInput.value, '');
  assert.equal(ctx.foodScannerState.suggestedAddons[0].enabled, true);
});

test('applyLabelScaleMode toggles between serving and per100g and updates items, base* fields, and totals', () => {
  const barEl = { classList: { hidden: true, toggle(c, force) { if (c === 'hidden') this.hidden = Boolean(force); } } };
  const textEl = { textContent: '' };
  const btnServing = { className: '' };
  const btn100g = { className: '' };
  const calEl = { textContent: '' };
  const proEl = { textContent: '' };
  const carbEl = { textContent: '' };
  const fatEl = { textContent: '' };
  const densityEl = { textContent: '' };

  const ctx = createScriptHarness(
    {
      elements: new Map([
        ['food-label-info-bar', barEl],
        ['food-label-info-text', textEl],
        ['btn-label-scale-serving', btnServing],
        ['btn-label-scale-100g', btn100g],
        ['food-total-calories', calEl],
        ['food-total-protein', proEl],
        ['food-total-carbs', carbEl],
        ['food-total-fat', fatEl],
        ['food-review-density-badge', densityEl],
      ]),
      foodScannerState: {
        portionMultiplier: 1,
        labelScaleMode: 'serving',
        labelInfo: {
          servingGrams: 30,
          servingLabel: '30 g (1 scoop)',
          per100g: { calories: 400, protein: 80, carbs: 6.7, fat: 5, fiber: 0 },
        },
        suggestedAddons: [],
        items: [
          {
            id: 'item-1',
            name: 'Whey Protein',
            estimatedGrams: 30,
            baseGrams: 30,
            calories: 120,
            baseCalories: 120,
            protein: 24,
            baseProtein: 24,
            carbs: 2,
            baseCarbs: 2,
            fat: 1.5,
            baseFat: 1.5,
            fiber: 0,
            baseFiber: 0,
          },
        ],
      },
      renderFoodReviewItemsList: () => {},
      updatePortionMultiplierUI: () => {},
    },
    ['updateFoodReviewTotalsUI', 'updateLabelInfoBarUI', 'applyLabelScaleMode'],
  );

  ctx.applyLabelScaleMode('per100g');
  assert.equal(ctx.foodScannerState.labelScaleMode, 'per100g');
  assert.equal(ctx.foodScannerState.items[0].estimatedGrams, 100);
  assert.equal(ctx.foodScannerState.items[0].baseGrams, 100);
  assert.equal(ctx.foodScannerState.items[0].calories, 400);
  assert.equal(ctx.foodScannerState.items[0].baseCalories, 400);
  assert.equal(ctx.foodScannerState.items[0].protein, 80);
  assert.equal(calEl.textContent, '400 kcal');
  assert.equal(barEl.classList.hidden, false);
  assert.match(textEl.textContent, /30 g \(1 scoop\)/);

  ctx.applyLabelScaleMode('serving');
  assert.equal(ctx.foodScannerState.labelScaleMode, 'serving');
  assert.equal(ctx.foodScannerState.items[0].estimatedGrams, 30);
  assert.equal(ctx.foodScannerState.items[0].calories, 120);
  assert.equal(ctx.foodScannerState.items[0].protein, 24);
  assert.equal(calEl.textContent, '120 kcal');
});

test('applyUserThemePreferences applies dark/light class and --accent-vigor / --accent-vigor-hover CSS variables cleanly', () => {
  const htmlClasses = new Set(['dark']);
  const bodyClasses = new Set(['dark']);
  const cssVars = new Map();
  const bodyCssVars = new Map();
  const makeClassList = (set) => ({
    add: (...cls) => cls.forEach((c) => set.add(c)),
    remove: (...cls) => cls.forEach((c) => set.delete(c)),
    contains: (c) => set.has(c),
    toggle: (c, force) => {
      if (force === undefined) {
        if (set.has(c)) { set.delete(c); return false; }
        set.add(c); return true;
      }
      if (force) set.add(c); else set.delete(c);
      return Boolean(force);
    },
  });

  const docEl = {
    classList: makeClassList(htmlClasses),
    style: { setProperty: (k, v) => cssVars.set(k, v) },
  };
  const bodyEl = {
    classList: makeClassList(bodyClasses),
    style: { setProperty: (k, v) => bodyCssVars.set(k, v) },
  };

  const stored = new Map();
  const ctx = createScriptHarness(
    {
      currentTheme: 'dark',
      localStorage: {
        getItem: (k) => (stored.has(k) ? stored.get(k) : null),
        setItem: (k, v) => stored.set(k, String(v)),
        removeItem: (k) => stored.delete(k),
      },
      document: {
        documentElement: docEl,
        body: bodyEl,
        getElementById: () => null,
        querySelector: () => null,
      },
    },
    ['applyUserThemePreferences'],
  );

  const lightApplied = ctx.applyUserThemePreferences({ theme_mode: 'light', accent_color: '#5F7A61' });
  assert.equal(lightApplied.theme_mode, 'light');
  assert.equal(lightApplied.accent_color, '#5F7A61');
  assert.equal(htmlClasses.has('dark'), false);
  assert.equal(bodyClasses.has('light'), true);
  assert.equal(bodyClasses.has('dark'), false);
  assert.equal(cssVars.get('--accent-vigor'), '#5F7A61');
  assert.equal(cssVars.get('--accent-vigor-hover'), '#4b634d');

  const darkApplied = ctx.applyUserThemePreferences({ theme_mode: 'dark', accent_color: '#0ea5e9' });
  assert.equal(darkApplied.theme_mode, 'dark');
  assert.equal(htmlClasses.has('dark'), true);
  assert.equal(bodyClasses.has('dark'), true);
  assert.equal(bodyClasses.has('light'), false);
  assert.equal(cssVars.get('--accent-vigor'), '#0ea5e9');
  assert.equal(cssVars.get('--accent-vigor-hover'), '#0284c7');
});

test('getAuthBearerHeaders returns Authorization Bearer header from stored session and empty object when logged out', () => {
  const futureEpochSec = Math.floor(Date.now() / 1000) + 3600;
  const pastEpochSec = Math.floor(Date.now() / 1000) - 300;
  let storedSession = JSON.stringify({
    access_token: 'jwt-valid-token',
    expires_at: futureEpochSec,
  });

  const ctx = createScriptHarness(
    {
      localStorage: {
        getItem: (k) => (k === 'vigor_auth_session' ? storedSession : null),
        setItem: () => {},
        removeItem: () => {},
      },
    },
    ['getStoredAuthSession', 'getAuthBearerHeaders'],
  );

  assert.deepEqual({ ...ctx.getAuthBearerHeaders() }, { Authorization: 'Bearer jwt-valid-token' });

  storedSession = JSON.stringify({
    access_token: 'jwt-expired-token',
    expires_at: pastEpochSec,
  });
  assert.deepEqual({ ...ctx.getAuthBearerHeaders() }, {});

  storedSession = null;
  assert.deepEqual({ ...ctx.getAuthBearerHeaders() }, {});
});

test('clearLocalAccountState clears timers, resets user globals, and invokes AuthCore.sanitizeSensitiveLocalStorageKeys safely without throwing', () => {
  const sanitizeCalls = [];
  const clearedTimeouts = [];
  const clearedIntervals = [];
  const throwingStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => { throw new Error('storage locked'); },
  };

  const ctx = createScriptHarness(
    {
      authSession: { access_token: 'tok' },
      authUser: { id: 'u1' },
      authProfile: { id: 'u1' },
      _saveToCloudTimer: 101,
      _cloudSyncTimer: 202,
      syncIntervalId: 303,
      routinesList: [{ id: 'r1', name: 'Push' }],
      routineData: [{ day: 'Lunes' }],
      completedSets: { '0-0-0': { facu: true } },
      setWeights: { '0-0-0': { facu: '80' } },
      setReps: { '0-0-0': { facu: '10' } },
      trainingHistory: { '2026-12-15': { facu: true } },
      gamification: { facu: { points: 99, streak: 5, freezes: 2, frozenDays: ['2026-12-10'], achievements: ['a1'] }, alma: { points: 50 } },
      waterState: { facu: 1500, alma: 1000, facuGoal: 3000, almaGoal: 2500 },
      nutritionMeals: [{ id: 'm1', mealName: 'Pollo' }],
      nutritionGoals: { facu: { calories: 3000, protein: 200, carbs: 300, fat: 80, updatedAt: '2026-12-15' }, alma: { calories: 2000 } },
      chatMessages: [{ role: 'user', content: 'hola' }],
      clearTimeout: (id) => clearedTimeouts.push(id),
      clearInterval: (id) => clearedIntervals.push(id),
      localStorage: throwingStorage,
      AuthCore: {
        ...AuthCore,
        sanitizeSensitiveLocalStorageKeys(storage) {
          sanitizeCalls.push(storage);
          return AuthCore.sanitizeSensitiveLocalStorageKeys(storage);
        },
      },
    },
    ['clearLocalAccountState'],
  );

  assert.doesNotThrow(() => ctx.clearLocalAccountState());
  assert.equal(sanitizeCalls.length, 1);
  assert.equal(sanitizeCalls[0], throwingStorage);
  assert.deepEqual(clearedTimeouts, [101, 202]);
  assert.deepEqual(clearedIntervals, [303]);
  assert.equal(ctx._saveToCloudTimer, null);
  assert.equal(ctx._cloudSyncTimer, null);
  assert.equal(ctx.syncIntervalId, null);
  assert.equal(ctx.authSession, null);
  assert.equal(ctx.authUser, null);
  assert.equal(ctx.authProfile, null);
  assert.deepEqual(Array.from(ctx.routinesList), []);
  assert.deepEqual(Array.from(ctx.routineData), []);
  assert.deepEqual({ ...ctx.completedSets }, {});
  assert.deepEqual({ ...ctx.setWeights }, {});
  assert.deepEqual({ ...ctx.setReps }, {});
  assert.deepEqual({ ...ctx.trainingHistory }, {});
  assert.equal(ctx.gamification.facu.points, 0);
  assert.equal(ctx.gamification.alma.points, 0);
  assert.equal(ctx.waterState.facu, 0);
  assert.equal(ctx.waterState.alma, 0);
  assert.deepEqual(Array.from(ctx.nutritionMeals), []);
  assert.equal(ctx.nutritionGoals.facu.updatedAt, null);
  assert.deepEqual(Array.from(ctx.chatMessages), []);
});

test('directSupabaseFetch clears expired session, never attaches service_role fallback, and rejects when __AUTH_REQUIRED__ is true without session', async () => {
  const fetchCalls = [];
  const removedKeys = [];
  const pastSec = Math.floor(Date.now() / 1000) - 120;
  const futureSec = Math.floor(Date.now() / 1000) + 3600;
  let storedSession = JSON.stringify({ access_token: 'expired-jwt', expires_at: pastSec });

  const ctx = createScriptHarness(
    {
      SUPABASE_DEFAULT_URL: 'https://example.supabase.co',
      window: {
        __SUPABASE_URL__: 'https://example.supabase.co',
        __SUPABASE_ANON_KEY__: 'anon-key-123',
        __AUTH_REQUIRED__: false,
      },
      localStorage: {
        getItem: (k) => (k === 'vigor_auth_session' ? storedSession : null),
        setItem: () => {},
        removeItem: (k) => {
          removedKeys.push(k);
          if (k === 'vigor_auth_session') storedSession = null;
        },
      },
      fetch: async (url, opts) => {
        fetchCalls.push({ url, headers: opts?.headers || {} });
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => [] };
      },
    },
    ['getStoredAuthSession', 'getAuthBearerHeaders', 'getApiAuthHeaders', 'getSupabaseConfig', 'directSupabaseFetch'],
  );

  // Expired session -> cleared, not sent as Bearer token
  await ctx.directSupabaseFetch('profiles?select=*');
  assert.ok(removedKeys.includes('vigor_auth_session'));
  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].headers.Authorization, 'Bearer anon-key-123');
  assert.equal(fetchCalls[0].headers.Authorization.includes('expired-jwt'), false);

  // __AUTH_REQUIRED__ = true without valid session -> rejects cleanly without calling fetch
  ctx.window.__AUTH_REQUIRED__ = true;
  await assert.rejects(() => ctx.directSupabaseFetch('profiles?select=*'), /sesi[oó]n|auth/i);
  assert.equal(fetchCalls.length, 1);

  // Valid session -> sends session access_token
  storedSession = JSON.stringify({ access_token: 'fresh-jwt', expires_at: futureSec });
  await ctx.directSupabaseFetch('profiles?select=*');
  assert.equal(fetchCalls.length, 2);
  assert.equal(fetchCalls[1].headers.Authorization, 'Bearer fresh-jwt');
});

test('getAuthApiEndpoint returns null on native Capacitor without CLOUD_API_URL and auth actions report configuration error cleanly', async () => {
  let fetchCalled = false;
  let toastArgs = null;
  const errEl = { textContent: '', classList: { hidden: true, add(c) { if (c === 'hidden') this.hidden = true; }, remove(c) { if (c === 'hidden') this.hidden = false; } } };
  const btnReg = { disabled: false };
  const btnDel = { disabled: false };

  const ctx = createScriptHarness(
    {
      window: {
        Capacitor: { isNativePlatform: () => true },
        location: { protocol: 'capacitor:', origin: 'capacitor://localhost' },
      },
      elements: new Map([
        ['auth-screen-error', errEl],
        ['btn-auth-register-submit', btnReg],
        ['btn-account-delete-confirm', btnDel],
        ['auth-register-name', { value: 'Ana' }],
        ['auth-register-email', { value: 'ana@test.com' }],
        ['auth-register-password', { value: 'password123' }],
        ['auth-register-invite', { value: 'VIP-2026' }],
      ]),
      getCloudApiBaseUrl: () => '',
      getApiAuthHeaders: () => ({ Authorization: 'Bearer jwt' }),
      showToast: (...args) => { toastArgs = args; },
      fetch: async () => {
        fetchCalled = true;
        return { ok: true, json: async () => ({}) };
      },
    },
    ['getAuthApiEndpoint', 'setAuthScreenError', 'submitInviteRegister', 'confirmDeleteAccount'],
  );

  assert.equal(ctx.getAuthApiEndpoint('/api/auth/register-invite'), null);
  await ctx.submitInviteRegister();
  assert.equal(fetchCalled, false);
  assert.equal(btnReg.disabled, false);
  assert.match(errEl.textContent, /CLOUD_API_URL|configur/i);

  await ctx.confirmDeleteAccount();
  assert.equal(fetchCalled, false);
  assert.equal(btnDel.disabled, false);
  assert.ok(toastArgs);
  assert.match(toastArgs[2], /CLOUD_API_URL|configur/i);
});

test('resolveNutritionUserKey and applyCloudState never misclassify arbitrary UUIDs ending in "a" as alma', () => {
  const UUID_ENDING_IN_A = '11111111-1111-4111-8111-11111111111a';
  const PRIMARY_FACU_ID = '197ab9a4-e3e6-40d3-8b61-55b3da6c1085';
  const PRIMARY_ALMA_ID = '197ab9a4-e3e6-40d3-8b61-55b3da6c108a';

  const ctx = createScriptHarness(
    {
      PRIMARY_FACU_ID,
      PRIMARY_ALMA_ID,
      DEFAULT_ROUTINE: [],
      authProfile: null,
      currentTheme: 'dark',
      currentAccentColor: '',
      routinesList: [],
      trainingHistory: {},
      gamification: {
        facu: { points: 0, streak: 0, freezes: 0, frozenDays: [], achievements: [], lastReset: 0, lastRescuePromptDate: null },
        alma: { points: 0, streak: 0, freezes: 0, frozenDays: [], achievements: [], lastReset: 0, lastRescuePromptDate: null },
      },
      waterState: { facu: 0, alma: 0, facuGoal: 2500, almaGoal: 2000, date: '' },
      getStoredAuthSession: () => ({ access_token: 'tok', user: { id: UUID_ENDING_IN_A } }),
      getCloudUserId: () => UUID_ENDING_IN_A,
      getAlmaUserId: () => PRIMARY_ALMA_ID,
      getDateKey: () => '2026-12-15',
      loadActiveRoutineStateFromHistory: () => false,
      applyNutritionCloudState: () => {},
      renderAquaFlow: () => {},
    },
    ['resolveNutritionUserKey', 'applyCloudState'],
  );

  assert.equal(ctx.resolveNutritionUserKey(UUID_ENDING_IN_A), 'facu');
  assert.equal(ctx.resolveNutritionUserKey('alma'), 'alma');
  assert.equal(ctx.resolveNutritionUserKey(PRIMARY_ALMA_ID), 'alma');

  ctx.applyCloudState({
    profiles: [{ id: UUID_ENDING_IN_A, display_name: 'Carlos', status: 'active' }],
    gamification: [{ user_id: UUID_ENDING_IN_A, points: 320, streak: 4 }],
    water_state: [{ user_id: UUID_ENDING_IN_A, current_water_ml: 1800, goal_ml: 2600, last_updated_date: new Date().toDateString() }],
  });

  assert.equal(ctx.gamification.facu.points, 320);
  assert.equal(ctx.gamification.alma.points, 0);
  assert.equal(ctx.waterState.facu, 1800);
  assert.equal(ctx.waterState.alma, 0);
});

test('renderContent, openImageModal, and showExerciseHistory escape untrusted HTML/XSS payloads', async () => {
  const xssName = `Sentadilla' onclick='alert(1) <img src=x onerror=alert(1)>`;
  const xssReps = `10<script>alert(1)</script>`;
  const xssNotes = `Nota <svg onload=alert(1)>`;
  const xssMuscle = `<b>Cuádriceps</b>`;
  const listContainer = { innerHTML: '', children: [], appendChild(node) { this.children.push(node); } };
  const imageModalContent = { innerHTML: '' };
  const imageModal = { classList: { remove() {}, add() {} }, children: [null, { classList: { remove() {}, add() {} } }] };
  const histContent = { innerHTML: '' };
  const histTitle = { textContent: '' };
  const histModal = { classList: { remove() {}, add() {} } };

  const makeEl = () => ({ textContent: '', innerHTML: '', className: '', style: {}, classList: { remove() {}, add() {} } });
  const docElements = new Map([
    ['day-title', makeEl()],
    ['exercise-count', makeEl()],
    ['progress-container', makeEl()],
    ['progress-bar', makeEl()],
    ['progress-text', makeEl()],
    ['completion-message', makeEl()],
    ['exercises-list', listContainer],
    ['image-modal', imageModal],
    ['image-modal-content', imageModalContent],
    ['image-modal-title', makeEl()],
    ['history-details-modal', histModal],
    ['hist-modal-title', histTitle],
    ['hist-modal-content', histContent],
  ]);

  const ctx = createScriptHarness(
    {
      activeTab: 0,
      whoTrainsToday: 'facu',
      routinesList: [{ id: 'routine-1', name: 'R1', data: [] }],
      activeRoutineId: 'routine-1',
      routineData: [
        {
          title: 'Día 1',
          exercises: [
            {
              name: xssName,
              sets: 1,
              reps: xssReps,
              notes: xssNotes,
              muscles: { primary: [xssMuscle] },
              image: './assets/exercises/squat.jpg',
            },
          ],
        },
      ],
      completedSets: {},
      setWeights: { '0-0-0': { facu: `<img src=x onerror=alert(1)>`, alma: `<script>x</script>` } },
      setReps: {},
      trainingHistory: {},
      elements: docElements,
      document: {
        getElementById(id) {
          return docElements.get(id) || null;
        },
        createElement() {
          return { className: '', innerHTML: '', appendChild() {}, querySelectorAll: () => [] };
        },
        querySelector: () => null,
        querySelectorAll: () => [],
      },
      requestAnimationFrame: (fn) => fn(),
      setTimeout: (fn) => { fn(); return 1; },
      parseReps: () => 10,
      parseRestTime: () => 60,
      getLastWeight: () => '',
      getLastReps: () => '',
      renderTimerCard: () => ({ className: '', innerHTML: '' }),
      getExerciseImage: (ex) => ex.image,
      renderTabs: () => {},
      updateTabStyles: () => {},
      updateProgress: () => {},
      updateWeeklyStrip: () => {},
      safeCreateIcons: () => {},
    },
    ['renderContent', 'openImageModal', 'showExerciseHistory'],
  );

  ctx.renderContent(true);
  // children[0] is warmupContainer, children[1] is the exercise card, children[2] is resetBtnContainer
  assert.ok(listContainer.children.length >= 2);
  const cardHtml = listContainer.children[1].innerHTML;
  assert.equal(cardHtml.includes('<img src=x onerror=alert(1)>'), false);
  assert.equal(cardHtml.includes('<script>alert(1)</script>'), false);
  assert.equal(cardHtml.includes('<svg onload=alert(1)>'), false);
  assert.equal(cardHtml.includes('<b>Cuádriceps</b>'), false);
  assert.equal(/showExerciseHistory\s*\(\s*'/.test(cardHtml), false, 'Must not interpolate raw exercise.name into inline JS string');
  assert.match(cardHtml, /data-exercise-name=/);

  ctx.openImageModal('javascript:alert(1)" onerror="alert(2)', '<img src=x onerror=alert(1)>');
  assert.equal(imageModalContent.innerHTML.includes('javascript:'), false);
  assert.equal(imageModalContent.innerHTML.includes('<img src=x'), false);

  ctx.showExerciseHistory(xssName);
  assert.match(histContent.innerHTML, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(histContent.innerHTML, /&lt;script&gt;x&lt;\/script&gt;/);
  assert.equal(histContent.innerHTML.includes('<img src=x onerror=alert(1)>'), false);
  assert.equal(histContent.innerHTML.includes('<script>x</script>'), false);
});

test('initializeRoutines namespaces default routine ID per authenticated user', () => {
  const stored = new Map();
  const ctx = createScriptHarness(
    {
      DEFAULT_ROUTINE: [{ day: 'Día 1', exercises: [] }],
      routinesList: [],
      activeRoutineId: 'routine-1',
      routineData: [],
      migrateLegacyData: () => {},
      getStoredAuthSession: () => ({ access_token: 'tok', user: { id: 'user-uuid-999' } }),
      localStorage: {
        getItem: (k) => (stored.has(k) ? stored.get(k) : null),
        setItem: (k, v) => stored.set(k, String(v)),
        removeItem: (k) => stored.delete(k),
      },
    },
    ['getDefaultBaseRoutineId', 'initializeRoutines'],
  );

  ctx.initializeRoutines();
  assert.equal(ctx.routinesList[0].id, 'routine-user-uuid-999');
  assert.equal(ctx.activeRoutineId, 'routine-user-uuid-999');
});
