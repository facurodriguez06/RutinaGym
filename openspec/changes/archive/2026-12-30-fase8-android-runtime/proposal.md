# Propuesta: Fase 8 — Validación runtime Android API 36 + Store Readiness

## Resumen
Validar `app-debug.apk` en emulador Android API 36 real, auditar readiness para Google Play y App Store (iconos/splash, `bundleDebug`, *edge-to-edge*, R8, borrado real de cuenta e inventario de datos/terceros), corregir el bug P1 del botón físico Back de Android y documentar todo en `docs/store-readiness.md`.

## Objetivos
- Implementar `OnBackPressedCallback` en `MainActivity.java` y `window.__vigorHandleAndroidBack()` en `script.js` para cerrar `<dialog>`, `#sidebar`, modales superiores, minimizar timer y regresar a `routine` antes de salir.
- Verificar `bundleDebug` (`.aab`), *edge-to-edge* (`targetSdk 36`), borrado real en cascada de cuenta y llamadas reales desde WebView hacia `https://vigorgym.pages.dev`.
- Documentar estado factual y checklist en `docs/store-readiness.md`.
- Bumpear `sw.js` a `gym-rutina-v41` y cubrir el Back handler en tests unitarios y E2E.
