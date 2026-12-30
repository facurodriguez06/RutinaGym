# Propuesta: Fase 7 — Preparación móvil Capacitor, Android APK debug y sync iOS

## Resumen
Preparar VIGOR para empaquetado móvil Capacitor 8 (Android APK debug local + sync iOS limpio) garantizando que la app nativa resuelva todas las rutas `/api/*` contra `https://vigorgym.pages.dev`, no registre `sw.js` dentro del WebView nativo, mantenga intacto el comportamiento web same-origin y cumpla higiene básica de Play Store (`.gitignore` de firmas, permisos legacy acotados, `signingConfigs.release` condicional y eliminación de ruta hardcodeada de Windows en `android/gradle.properties`).

## Objetivos
- Refactorizar `build.js` para escribir únicamente `www/config.js` (sin tocar `config.js` trackeado en raíz), diferenciar build web vs. build móvil y bloquear cualquier fuga de claves privadas (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`).
- Corregir `fetch("./api/state")` (`seedCloudIfEmpty`) y `cloudAdapter.stateEndpoint()` (`refreshCloudStatus`) en `script.js` para usar `getAuthApiEndpoint("/api/state")`.
- Omitir registro de `sw.js` cuando `window.Capacitor?.isNativePlatform?.()` sea `true`, y bumpear `CACHE_NAME` a `gym-rutina-v40`.
- Corregir scripts `apk:build` e `ios:sync` en `package.json`, documentar pasos de release en `docs/mobile-release.md`.
- Proteger firma release en `.gitignore` y `android/app/build.gradle`, acotar permisos de almacenamiento en `AndroidManifest.xml`, commitear la limpieza de `android/gradle.properties`.
- Ejecutar `npx cap sync android/ios`, compilar `./gradlew assembleDebug` e inspeccionar el APK generado sin filtrar secretos.

## Base de datos
No requiere migraciones SQL ni cambios en Supabase o Cloudflare.

## Fuera de alcance
- Generación de keystore definitivo de release.
- Creación de `/privacy.html` (pendiente email/entidad legal proporcionada por el usuario).
- Modificación de `ios/App/VigorWidgets/`, `ios/App/DynamicIsland/`, `ios/App/App.xcodeproj/project.pbxproj` o los 10 scripts históricos sueltos en raíz.
