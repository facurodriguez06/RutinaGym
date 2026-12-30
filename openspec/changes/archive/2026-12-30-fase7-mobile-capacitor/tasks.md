# Tareas

- [ ] 1. Refactorizar `build.js` (solo `www/config.js`, web vs. móvil, guard de secretos).
- [ ] 2. Corregir `seedCloudIfEmpty` y `refreshCloudStatus` + omitir `sw.js` en Capacitor nativo en `script.js`.
- [ ] 3. Bumpear `sw.js` a `gym-rutina-v40`, actualizar `package.json` y crear `docs/mobile-release.md`.
- [ ] 4. Actualizar `.gitignore`, `android/gradle.properties`, `android/app/src/main/AndroidManifest.xml` y `android/app/build.gradle`.
- [ ] 5. Agregar tests en `tests/mobile-prep.test.js`, actualizar `smoke.test.js`/`sw-cache.test.js` y extender `e2e/vigor.e2e.mjs` (simulación Capacitor).
- [ ] 6. Correr build móvil, `npx cap sync android/ios`, `./gradlew assembleDebug` e inspeccionar APK generado.
- [ ] 7. Auditar con `worker-ro`, archivar OpenSpec, mergear/pushear a `origin/main`, limpiar worktree y verificar deploy web (`gym-rutina-v40`, `config.js` same-origin, `401` sin JWT).
