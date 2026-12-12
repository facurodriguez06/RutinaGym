# Proposal: Escáner Nutricional IA y Seguimiento Diario de Calorías

## Problem Statement
Los usuarios de VIGOR actualmente registran entrenamientos, hidratación y métricas físicas en la app, pero carecen de un módulo integrado para registrar su alimentación, analizar comidas a partir de fotos con IA y dar seguimiento diario a calorías y macronutrientes.

## Brownfield Context
- **Frontend**: Vanilla JS (`index.html`, `script.js`, `styles.css`), Tailwind CSS offline (`tailwind.min.js`), iconos locales (`lucide.min.js`), Service Worker (`sw.js`).
- **Build**: `build.js` copia assets web estáticos a `www/` para Cloudflare Pages y Capacitor 8 (`ios/` y `android/`).
- **Backend & Sync**: Funciones serverless en `api/` (`api/_supabase.js`, `api/state.js`) y servidor local Node (`server.js`). Persistencia principal en Supabase REST API con fallback local en `localStorage`.
- **Permisos nativos**: `ios/App/App/Info.plist` ya incluye `NSCameraUsageDescription` y `android/app/src/main/AndroidManifest.xml` ya incluye `android.permission.CAMERA`.

## Scope
1. **Backend seguro (`/api/analyze-food`)**: endpoint serverless (`api/analyze-food.js`) y ruta en `server.js` que consume Gemini Flash Vision (`GEMINI_API_KEY`, `GEMINI_MODEL`) con fallback automático a OpenRouter (`OPENROUTER_API_KEY`, default `nvidia/nemotron-3.5-super-vl:free`), devolviendo JSON validado y normalizado.
2. **Módulo de dominio nutricional (`nutrition-core.js`)**: recálculo proporcional de calorías/macros por gramos, agregación diaria por fecha, normalización/validación de respuestas IA y helpers CRUD/repetición para historial local.
3. **Visor de cámara en tiempo real + subida de galería**: `getUserMedia` con cámara trasera preferida, cambio de cámara, fallback a selector de archivos, compresión en `<canvas>` (máx 1024px, JPEG ~0.78) y liberación garantizada de `MediaStream` tracks.
4. **Pantalla interactiva de revisión y ajuste**: edición de gramos con recálculo en vivo, eliminación/agregado manual de ítems, re-análisis con `userNote` y selector de tipo de comida (`Desayuno`, `Almuerzo`, `Merienda`, `Cena`, `Snack`).
5. **Vista de Nutrición & Persistencia Supabase**: pestaña `#view-nutrition` con estética plana de `styles.css` (sin emojis ni degradés), progreso calórico diario configurable, barras de proteínas/carbohidratos/grasas, selector de fecha, historial con detalle/edición/eliminación/"Repetir comida", migración SQL para `nutrition_goals` y `nutrition_meals`, y sincronización en `api/state.js` + `script.js`.
6. **Pruebas TDD**: tests unitarios en `tests/` con `node --test`.

## Out of Scope
- Escaneo de códigos de barras o bases de datos externas de supermercados (OpenFoodFacts).
- Autenticación multi-tenant nueva más allá del modelo actual de perfiles de VIGOR (`Facu` / `Alma`).
- Despliegue automático a App Store / Play Store.

## Rollback Plan
Al aislar la implementación en `feat/escaner-nutricional-ia-y-calorias` y modularizar la lógica en `nutrition-core.js` y `api/analyze-food.js`, el rollback antes del merge consiste en eliminar el worktree; después del merge, revertir el commit de merge y omitir la pestaña de navegación sin afectar tablas existentes de entrenamiento.
