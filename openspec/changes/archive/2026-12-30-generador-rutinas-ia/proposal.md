# Propuesta: Generador de rutinas con IA

## Resumen
Reemplazar el chat legacy que llamaba directamente a Gemini desde el navegador por un generador de rutinas con IA respaldado por servidor (`POST /api/routines/generate`), compatible con Node (`server.js`), Vercel (`api/`) y Cloudflare Pages (`functions/api/`).

## Objetivos
- Exigir autenticación JWT activa fail-closed y aplicar límite diario de 10 generaciones/refinamientos por usuario en Postgres (`public.ai_routine_generations`).
- Fundamentar cada ejercicio generado exclusivamente contra el catálogo estable (`CatalogCore.BASE_EXERCISES`) y los ejercicios personalizados activos del usuario (`public.custom_exercises`), descartando IDs inventados o ajenos.
- Soportar modos `generate` y `refine` con Gemini como proveedor primario y fallback automático a OpenRouter.
- Integrar la vista `#ai-routine-view` en estética Flat Precision (sin emojis ni gradientes), conectada al constructor `#routine-workbench` de Fase 3 y al guardado con `source: "ai"`.

## Fuera de alcance
- Modificaciones en `android/gradle.properties` o targets nativos de iOS (`VigorWidgets`, `DynamicIsland`).
- Almacenamiento del historial conversacional en `ai_conversations`/`ai_messages`.
