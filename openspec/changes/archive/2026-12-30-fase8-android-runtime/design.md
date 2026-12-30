# Diseño

- `MainActivity.java` registra `OnBackPressedCallback` sobre `getOnBackPressedDispatcher()` e invoca `window.__vigorHandleAndroidBack()` mediante `evaluateJavascript`. Solo si el resultado no es `"\"handled\""`, deshabilita temporalmente el callback y ejecuta el comportamiento Back por defecto.
- `window.__vigorHandleAndroidBack()` cierra en orden: `<dialog open>`, `#sidebar`, modales visibles por prioridad de `z-index` (usando sus helpers de cierre), timer de descanso (minimizar, no destruir) y vistas secundarias (`navigateTo("routine")`), devolviendo `"exit"` únicamente en `routine` sin overlays.
- `sw.js` pasa a `gym-rutina-v41` por el cambio en `script.js`.
