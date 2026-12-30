const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const swPath = path.resolve(__dirname, "..", "sw.js");

function createSwHarness({ fetchImpl } = {}) {
  const source = fs.readFileSync(swPath, "utf8");
  const listeners = new Map();
  const cachedEntries = new Map();
  const calls = {
    open: [],
    addAll: [],
    put: [],
    match: [],
    fetch: [],
    keys: 0,
    delete: [],
  };

  class MockRequest {
    constructor(url, init = {}) {
      this.url = String(url);
      this.method = (init.method || "GET").toUpperCase();
      this.headers = init.headers || {};
    }
  }

  class MockResponse {
    constructor(body = "", init = {}) {
      this.body = body;
      this.status = init.status ?? 200;
      this.ok = this.status >= 200 && this.status < 300;
      this.headers = init.headers || {};
      this.cloned = false;
    }

    clone() {
      const cloned = new MockResponse(this.body, {
        status: this.status,
        headers: this.headers,
      });
      cloned.cloned = true;
      return cloned;
    }
  }

  const cacheStore = {
    async addAll(urls) {
      calls.addAll.push([...urls]);
    },
    async put(request, response) {
      const key = typeof request === "string" ? request : request.url;
      calls.put.push({ url: key, method: request.method || "GET", response });
      cachedEntries.set(key, response);
    },
  };

  const caches = {
    async open(name) {
      calls.open.push(name);
      return cacheStore;
    },
    async match(request) {
      const key = typeof request === "string" ? request : request.url;
      calls.match.push({ url: key, method: request.method || "GET" });
      return cachedEntries.get(key);
    },
    async keys() {
      calls.keys += 1;
      return [];
    },
    async delete(name) {
      calls.delete.push(name);
      return true;
    },
  };

  const fetch = async (request) => {
    const reqObj = typeof request === "string" ? new MockRequest(request) : request;
    calls.fetch.push({ url: reqObj.url, method: reqObj.method });
    if (fetchImpl) {
      return fetchImpl(reqObj, MockResponse);
    }
    return new MockResponse("ok", { status: 200 });
  };

  const self = {
    location: { origin: "https://rutina.example.com" },
    skipWaitingCalled: false,
    clientsClaimCalled: false,
    addEventListener(type, handler) {
      if (!listeners.has(type)) {
        listeners.set(type, []);
      }
      listeners.get(type).push(handler);
    },
    skipWaiting() {
      this.skipWaitingCalled = true;
      return Promise.resolve();
    },
    clients: {
      claim() {
        self.clientsClaimCalled = true;
        return Promise.resolve();
      },
    },
  };

  const context = {
    self,
    caches,
    fetch,
    Request: MockRequest,
    Response: MockResponse,
    URL,
    Promise,
    console,
  };

  vm.runInNewContext(source, context, { filename: "sw.js" });

  async function dispatchInstall() {
    const handlers = listeners.get("install") || [];
    assert.ok(handlers.length > 0, "Expected sw.js to register an install listener");
    const waitPromises = [];
    for (const handler of handlers) {
      handler({
        waitUntil(p) {
          waitPromises.push(Promise.resolve(p));
        },
      });
    }
    await Promise.all(waitPromises);
  }

  async function dispatchFetch(request) {
    const handlers = listeners.get("fetch") || [];
    assert.ok(handlers.length > 0, "Expected sw.js to register a fetch listener");
    let responsePromise;
    for (const handler of handlers) {
      handler({
        request,
        respondWith(p) {
          responsePromise = Promise.resolve(p);
        },
      });
    }
    assert.ok(responsePromise, "Expected fetch handler to call event.respondWith()");
    try {
      return await responsePromise;
    } finally {
      await new Promise((resolve) => setImmediate(resolve));
    }
  }

  return {
    context,
    calls,
    cachedEntries,
    MockRequest,
    MockResponse,
    dispatchInstall,
    dispatchFetch,
  };
}

test("install precaches auth, admin, duo, catalog, progression and ai-routine modules under CACHE_NAME gym-rutina-v42", async () => {
  const harness = createSwHarness();
  await harness.dispatchInstall();

  assert.deepEqual(harness.calls.open, ["gym-rutina-v42"]);
  assert.equal(harness.calls.addAll.length, 1);
  const precached = harness.calls.addAll[0];
  assert.ok(precached.includes("./privacy.html"), "Expected urlsToCache to include './privacy.html'");
  assert.ok(precached.includes("./auth-core.js"), "Expected urlsToCache to include './auth-core.js'");
  assert.ok(precached.includes("./admin-core.js"), "Expected urlsToCache to include './admin-core.js'");
  assert.ok(precached.includes("./duo-core.js"), "Expected urlsToCache to include './duo-core.js'");
  assert.ok(precached.includes("./catalog-core.js"), "Expected urlsToCache to include './catalog-core.js'");
  assert.ok(precached.includes("./routine-builder.js"), "Expected urlsToCache to include './routine-builder.js'");
  assert.ok(precached.includes("./progression-core.js"), "Expected urlsToCache to include './progression-core.js'");
  assert.ok(precached.includes("./ai-routine-core.js"), "Expected urlsToCache to include './ai-routine-core.js'");
  assert.ok(precached.includes("./index.html"), "Expected urlsToCache to include './index.html'");
  assert.ok(precached.includes("./script.js"), "Expected urlsToCache to include './script.js'");
});

test("exposes shouldBypassCache helper and bypasses non-GET, API, Supabase, and non-http(s) requests", () => {
  const harness = createSwHarness();
  const { shouldBypassCache } = harness.context;
  assert.equal(typeof shouldBypassCache, "function", "Expected sw.js to define shouldBypassCache(request)");

  const { MockRequest } = harness;
  assert.equal(shouldBypassCache(new MockRequest("https://rutina.example.com/index.html", { method: "POST" })), true);
  assert.equal(shouldBypassCache(new MockRequest("https://rutina.example.com/index.html", { method: "PUT" })), true);
  assert.equal(shouldBypassCache(new MockRequest("https://rutina.example.com/index.html", { method: "DELETE" })), true);
  assert.equal(shouldBypassCache(new MockRequest("https://rutina.example.com/api/state", { method: "GET" })), true);
  assert.equal(shouldBypassCache(new MockRequest("https://rutina.example.com/api/duo/status", { method: "GET" })), true);
  assert.equal(shouldBypassCache(new MockRequest("https://rutina.example.com/api/duo/join", { method: "POST" })), true);
  assert.equal(shouldBypassCache(new MockRequest("https://proj.supabase.co/auth/v1/user", { method: "GET" })), true);
  assert.equal(shouldBypassCache(new MockRequest("https://proj.supabase.co/rest/v1/workouts", { method: "GET" })), true);
  assert.equal(shouldBypassCache(new MockRequest("chrome-extension://abc/script.js", { method: "GET" })), true);
  assert.equal(shouldBypassCache(new MockRequest("capacitor://localhost/index.html", { method: "GET" })), true);

  assert.equal(shouldBypassCache(new MockRequest("https://rutina.example.com/index.html", { method: "GET" })), false);
  assert.equal(shouldBypassCache(new MockRequest("https://rutina.example.com/auth-core.js", { method: "GET" })), false);
  assert.equal(shouldBypassCache(new MockRequest("https://rutina.example.com/duo-core.js", { method: "GET" })), false);
});

test("fetch handler NEVER calls cache.put or caches.match for non-GET methods (POST, DELETE, PUT)", async () => {
  for (const method of ["POST", "DELETE", "PUT"]) {
    const harness = createSwHarness();
    const req = new harness.MockRequest("https://rutina.example.com/index.html", { method });
    const res = await harness.dispatchFetch(req);

    assert.equal(res.status, 200);
    assert.equal(harness.calls.fetch.length, 1);
    assert.equal(harness.calls.put.length, 0, `${method} must never write to cache.put`);
    assert.equal(harness.calls.match.length, 0, `${method} must never read from caches.match`);
  }
});

test("fetch handler NEVER calls cache.put or caches.match for /api/* endpoints online or offline", async () => {
  const apiRequests = [
    { path: "/api/state", method: "GET" },
    { path: "/api/analyze-food", method: "GET" },
    { path: "/api/barcode-food", method: "GET" },
    { path: "/api/auth/register-invite", method: "GET" },
    { path: "/api/auth/account", method: "GET" },
    { path: "/api/duo/status", method: "GET" },
    { path: "/api/duo/join", method: "POST" },
  ];

  for (const { path: apiPath, method } of apiRequests) {
    const onlineHarness = createSwHarness();
    const onlineReq = new onlineHarness.MockRequest(`https://rutina.example.com${apiPath}`, { method });
    const onlineRes = await onlineHarness.dispatchFetch(onlineReq);
    assert.equal(onlineRes.status, 200);
    assert.equal(onlineHarness.calls.put.length, 0, `${method} ${apiPath} must never call cache.put`);
    assert.equal(onlineHarness.calls.match.length, 0, `${method} ${apiPath} must never call caches.match`);

    const offlineHarness = createSwHarness({
      fetchImpl: async () => {
        throw new Error("Network offline");
      },
    });
    const offlineReq = new offlineHarness.MockRequest(`https://rutina.example.com${apiPath}`, { method });
    offlineHarness.cachedEntries.set(offlineReq.url, new offlineHarness.MockResponse("stale", { status: 200 }));

    await assert.rejects(() => offlineHarness.dispatchFetch(offlineReq), /Network offline/);
    assert.equal(offlineHarness.calls.match.length, 0, `Offline ${method} ${apiPath} must never fall back to caches.match`);
    assert.equal(offlineHarness.calls.put.length, 0, `Offline ${method} ${apiPath} must never call cache.put`);
  }
});

test("fetch handler NEVER calls cache.put or caches.match for Supabase /auth/v1/* and /rest/v1/* URLs", async () => {
  const supabaseUrls = [
    "https://demo.supabase.co/auth/v1/token?grant_type=password",
    "https://demo.supabase.co/auth/v1/user",
    "https://demo.supabase.co/rest/v1/workouts?select=*",
    "https://demo.supabase.co/rest/v1/nutrition_meals",
  ];

  for (const url of supabaseUrls) {
    const onlineHarness = createSwHarness();
    const req = new onlineHarness.MockRequest(url, { method: "GET" });
    const res = await onlineHarness.dispatchFetch(req);
    assert.equal(res.status, 200);
    assert.equal(onlineHarness.calls.put.length, 0, `${url} must never call cache.put`);
    assert.equal(onlineHarness.calls.match.length, 0, `${url} must never call caches.match`);

    const offlineHarness = createSwHarness({
      fetchImpl: async () => {
        throw new Error("Network offline");
      },
    });
    const offlineReq = new offlineHarness.MockRequest(url, { method: "GET" });
    offlineHarness.cachedEntries.set(url, new offlineHarness.MockResponse("stale", { status: 200 }));

    await assert.rejects(() => offlineHarness.dispatchFetch(offlineReq), /Network offline/);
    assert.equal(offlineHarness.calls.match.length, 0, `Offline ${url} must never call caches.match`);
  }
});

test("fetch handler NEVER calls cache.put or caches.match for non-http(s) schemes", async () => {
  for (const url of ["chrome-extension://ext-id/content.js", "capacitor://localhost/auth-core.js"]) {
    const harness = createSwHarness();
    const req = new harness.MockRequest(url, { method: "GET" });
    const res = await harness.dispatchFetch(req);
    assert.equal(res.status, 200);
    assert.equal(harness.calls.put.length, 0, `${url} must never call cache.put`);
    assert.equal(harness.calls.match.length, 0, `${url} must never call caches.match`);
  }
});

test("fetch handler caches 200 OK static GET requests and falls back to caches.match offline", async () => {
  for (const staticPath of ["/index.html", "/auth-core.js"]) {
    const onlineHarness = createSwHarness();
    const req = new onlineHarness.MockRequest(`https://rutina.example.com${staticPath}`, { method: "GET" });
    const res = await onlineHarness.dispatchFetch(req);

    assert.equal(res.status, 200);
    assert.equal(onlineHarness.calls.put.length, 1, `Expected static GET ${staticPath} to call cache.put`);
    assert.equal(onlineHarness.calls.put[0].url, req.url);
    assert.equal(onlineHarness.calls.put[0].response.cloned, true);
    assert.ok(onlineHarness.calls.open.includes("gym-rutina-v42"));

    const offlineHarness = createSwHarness({
      fetchImpl: async () => {
        throw new Error("Network offline");
      },
    });
    const cachedResponse = new offlineHarness.MockResponse("cached-static", { status: 200 });
    offlineHarness.cachedEntries.set(req.url, cachedResponse);

    const offlineRes = await offlineHarness.dispatchFetch(req);
    assert.equal(offlineHarness.calls.match.length, 1, `Expected offline static GET ${staticPath} to call caches.match`);
    assert.equal(offlineRes, cachedResponse);
  }
});
