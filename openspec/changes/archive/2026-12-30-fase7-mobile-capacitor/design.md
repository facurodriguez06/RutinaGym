# Diseño

## Decisiones clave
- **`build.js` exportable y seguro**: exporta `{ generateConfigContent, buildWebAssets, filesToCopy }` y ejecuta solo si `require.main === module`. Nunca escribe en el archivo trackeado raíz `config.js`. Verifica por valor y por nombre que ninguna clave privada (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, ni claim `"role":"service_role"`) se filtre a `www/config.js`.
- **Web vs. móvil**:
  - Build web (sin `CLOUD_API_URL`): omite `window.__CLOUD_API_URL__` para mantener rutas same-origin en `https://vigorgym.pages.dev`.
  - Build móvil (`CLOUD_API_URL=https://vigorgym.pages.dev`): inyecta `window.__CLOUD_API_URL__`, `window.__SUPABASE_URL__`, `window.__SUPABASE_ANON_KEY__` y `window.__AUTH_REQUIRED__`.
- **Ruteo `/api/*` en WebView**: todas las llamadas `/api/*` en `script.js` usan helpers centrales (`getAuthApiEndpoint`, `getAnalyzeFoodEndpoint`, `getBarcodeFoodEndpoint`, `getDuoApiEndpoint`, `getAdminApiEndpoint`, `getAiRoutineGenerateEndpoint`), incluyendo `seedCloudIfEmpty` y `refreshCloudStatus`.
- **Service Worker nativo**: se omite `navigator.serviceWorker.register("sw.js")` si `window.Capacitor?.isNativePlatform?.()` devuelve `true`.
- **Android Play Store prep**: `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` acotados a `maxSdkVersion="32"`, `android.hardware.camera` marcado `required="false"`, y `signingConfigs.release` condicional sobre `android/key.properties` fuera de Git.
