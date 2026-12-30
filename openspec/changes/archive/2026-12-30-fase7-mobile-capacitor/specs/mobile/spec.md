# Especificación: Preparación móvil Capacitor (Android / iOS)

## Requisitos

### Generación segura de `www/config.js`
- `build.js` NO DEBE modificar `config.js` trackeado en raíz; solo DEBE escribir `www/config.js`.
- En build web (sin `CLOUD_API_URL`), `www/config.js` NO DEBE definir `window.__CLOUD_API_URL__`.
- En build móvil (`CLOUD_API_URL` definido), `www/config.js` DEBE definir `window.__CLOUD_API_URL__` sin barra final, además de `window.__SUPABASE_URL__`, `window.__SUPABASE_ANON_KEY__` y `window.__AUTH_REQUIRED__`.
- `build.js` DEBE abortar con error si cualquier valor de `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` u `OPENROUTER_API_KEY`, o la cadena `"role":"service_role"`, aparece en el contenido generado.

### Enrutamiento `/api/*` y Service Worker en Capacitor nativo
- Todas las llamadas `fetch` hacia `/api/*` en `script.js` DEBEN resolverse mediante el helper central que antepone `window.__CLOUD_API_URL__` en plataformas nativas.
- No DEBE haber llamadas relativas directas `fetch("./api/...")` ni `fetch("/api/...")` ni referencias a `cloudAdapter.stateEndpoint()`.
- `script.js` NO DEBE registrar `sw.js` cuando `window.Capacitor?.isNativePlatform?.()` es `true`.

### Higiene Android e iOS
- `.gitignore` DEBE ignorar `*.jks`, `*.keystore`, `key.properties`, `android/local.properties`, `*.apk` y `*.aab`.
- `android/gradle.properties` NO DEBE contener rutas hardcodeadas de Windows (`C:\Program Files\...`).
- `AndroidManifest.xml` DEBE declarar `android.hardware.camera` con `android:required="false"` y acotar `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` con `android:maxSdkVersion="32"`.
- `android/app/build.gradle` DEBE cargar `signingConfigs.release` desde `android/key.properties` únicamente si el archivo existe, sin romper builds debug.
- `npx cap sync ios` DEBE actualizar `ios/App/App/public/` sin alterar `ios/App/VigorWidgets/`, `ios/App/DynamicIsland/` ni `ios/App/App.xcodeproj/project.pbxproj`.
