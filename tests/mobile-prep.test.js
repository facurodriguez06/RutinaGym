const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const build = require("../build.js");
const root = path.resolve(__dirname, "..");

function readFile(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

test("build.js generates same-origin web config without __CLOUD_API_URL__", () => {
  const content = build.generateConfigContent({
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_ANON_KEY: "public-anon-123",
    AUTH_REQUIRED: "true",
  });
  assert.match(content, /window\.__SUPABASE_URL__\s*=\s*"https:\/\/example\.supabase\.co"/);
  assert.match(content, /window\.__SUPABASE_ANON_KEY__\s*=\s*"public-anon-123"/);
  assert.match(content, /window\.__AUTH_REQUIRED__\s*=\s*true/);
  assert.equal(/window\.__CLOUD_API_URL__/.test(content), false);
});

test("build.js generates mobile config with normalized __CLOUD_API_URL__", () => {
  const content = build.generateConfigContent({
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_ANON_KEY: "public-anon-123",
    CLOUD_API_URL: "https://vigorgym.pages.dev///",
    AUTH_REQUIRED: "true",
  });
  assert.match(content, /window\.__CLOUD_API_URL__\s*=\s*"https:\/\/vigorgym\.pages\.dev"/);
  assert.match(content, /window\.__SUPABASE_URL__\s*=\s*"https:\/\/example\.supabase\.co"/);
  assert.match(content, /window\.__SUPABASE_ANON_KEY__\s*=\s*"public-anon-123"/);
  assert.match(content, /window\.__AUTH_REQUIRED__\s*=\s*true/);
});

test("build.js blocks private secret values and never overwrites root config.js", () => {
  assert.throws(
    () => build.generateConfigContent({
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_ANON_KEY: "SUPER_SECRET_SERVICE_KEY_VALUE",
      SUPABASE_SERVICE_ROLE_KEY: "SUPER_SECRET_SERVICE_KEY_VALUE",
    }),
    /SUPABASE_SERVICE_ROLE_KEY/,
  );

  assert.throws(
    () => build.assertNoPrivateSecrets('window.__X__ = "AIza-fake-gemini";', { GEMINI_API_KEY: "AIza-fake-gemini" }),
    /GEMINI_API_KEY/,
  );

  assert.throws(
    () => build.assertNoPrivateSecrets('window.__X__ = "sk-or-fake";', { OPENROUTER_API_KEY: "sk-or-fake" }),
    /OPENROUTER_API_KEY/,
  );

  const serviceJwt = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url")}.sig`;
  assert.throws(
    () => build.assertNoPrivateSecrets(`window.__SUPABASE_ANON_KEY__ = "${serviceJwt}";`, {}),
    /server role|service_role/,
  );

  // Confirm buildWebAssets writes ONLY www/config.js and leaves root config.js untouched
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vigor-build-test-"));
  try {
    fs.writeFileSync(path.join(tmpDir, "config.js"), "SENTINEL_ROOT_CONFIG\n");
    fs.writeFileSync(path.join(tmpDir, "index.html"), "<html></html>");
    build.buildWebAssets({
      rootDir: tmpDir,
      env: {
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_ANON_KEY: "pub-anon",
        CLOUD_API_URL: "https://vigorgym.pages.dev",
        AUTH_REQUIRED: "true",
      },
      logger: { log() {}, warn() {} },
    });
    assert.equal(fs.readFileSync(path.join(tmpDir, "config.js"), "utf8"), "SENTINEL_ROOT_CONFIG\n");
    const wwwCfg = fs.readFileSync(path.join(tmpDir, "www/config.js"), "utf8");
    assert.match(wwwCfg, /__CLOUD_API_URL__/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("script.js has zero direct relative fetch calls to /api/ and guards SW registration on native Capacitor", () => {
  const scriptJs = readFile("script.js");
  assert.equal(/fetch\(\s*["'`]\.?\/api\//.test(scriptJs), false, "script.js must not call fetch('./api/...') or fetch('/api/...') directly");
  assert.equal(/cloudAdapter\.stateEndpoint\s*\(/.test(scriptJs), false, "script.js must not call undefined cloudAdapter.stateEndpoint()");
  assert.match(scriptJs, /isNativeCapacitorRuntime[\s\S]*?"serviceWorker"\s+in\s+navigator\s*&&\s*!isNativeCapacitorRuntime\(\)/);
});

test("Android hygiene, .gitignore, and package.json mobile scripts are configured", () => {
  const gitignore = readFile(".gitignore");
  for (const entry of ["*.jks", "*.keystore", "key.properties", "android/local.properties", "*.apk", "*.aab"]) {
    assert.ok(gitignore.split(/\r?\n/).includes(entry), `.gitignore must include ${entry}`);
  }

  const gradleProps = readFile("android/gradle.properties");
  assert.equal(/Program Files/i.test(gradleProps), false, "android/gradle.properties must not hardcode Windows Java path");

  const manifest = readFile("android/app/src/main/AndroidManifest.xml");
  assert.match(manifest, /android\.hardware\.camera"[^>]*android:required="false"/);
  assert.match(manifest, /READ_EXTERNAL_STORAGE"[^>]*android:maxSdkVersion="32"/);
  assert.match(manifest, /WRITE_EXTERNAL_STORAGE"[^>]*android:maxSdkVersion="32"/);

  const buildGradle = readFile("android/app/build.gradle");
  assert.match(buildGradle, /key\.properties/);
  assert.match(buildGradle, /if\s*\(\s*keystorePropertiesFile\.exists\(\)\s*\)/);

  const pkg = JSON.parse(readFile("package.json"));
  assert.equal(pkg.scripts["apk:build"].includes("./gradlew"), true);
  assert.equal(/\bset\s+CLOUD_API_URL=/i.test(pkg.scripts["ios:sync"]), false);

  const mainActivity = readFile("android/app/src/main/java/com/vigor/app/MainActivity.java");
  assert.match(mainActivity, /OnBackPressedCallback/);
  assert.match(mainActivity, /__vigorHandleAndroidBack/);

  const scriptJs = readFile("script.js");
  assert.match(scriptJs, /window\.__vigorHandleAndroidBack\s*=/);
});
