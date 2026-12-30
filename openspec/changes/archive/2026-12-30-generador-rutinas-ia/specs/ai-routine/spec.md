# ai-routine Specification

## Purpose

Definir el generador y refinador de rutinas con IA respaldado por servidor, fundamentado en el catálogo de Fase 3, con autenticación fail-closed y límite diario por usuario.

## Requirements

### Requirement: Autenticación fail-closed y cuota diaria persistida
`POST /api/routines/generate` MUST exigir JWT activo (`requireAuth: true`) en Node, Vercel y Cloudflare Pages, rechazar cuentas suspendidas con `403`, y aplicar un límite de 10 generaciones/refinamientos no fallidos cada 24 horas en `public.ai_routine_generations` con RLS y verificación de `profiles.status = 'active'`.

#### Scenario: Petición sin sesión o cuota agotada
- **WHEN** un cliente invoca `POST /api/routines/generate` sin JWT válido o superando el límite diario
- **THEN** el servidor responde `401` (`AUTH_REQUIRED`/`INVALID_TOKEN`) o `429` (`AI_ROUTINE_RATE_LIMIT`) sin invocar proveedores de IA

### Requirement: Grounding estricto contra catálogo y ejercicios propios
Cada bloque devuelto por `normalizeGeneratedRoutine` SHALL pertenecer al catálogo base o a los ejercicios personalizados activos del usuario autenticado obtenidos desde Supabase con su propio JWT, validado con `CatalogCore.validateRoutineBlock` y `RoutineBuilder.validateDraft`.

#### Scenario: Proveedor devuelve un ejercicio inexistente o ajeno
- **WHEN** la respuesta de IA incluye un `exerciseId` desconocido o no permitido
- **THEN** ese bloque se descarta; si un día queda vacío o no quedan días válidos, se falla con `INVALID_AI_RESPONSE` y se reembolsa la cuota

### Requirement: Resiliencia multi-proveedor y reembolso de cuota
El backend MUST usar Gemini como proveedor primario y hacer fallback automático a OpenRouter ante errores HTTP, timeout o JSON inválido/no grounded. Si ambos fallan, MUST marcar la generación como `failed` y devolver `502`.

#### Scenario: Gemini devuelve 429 o timeout
- **WHEN** el proveedor primario falla y `OPENROUTER_API_KEY` está configurado
- **THEN** el backend reintenta con OpenRouter y responde `200` con `provider: "openrouter"` si la salida es válida

### Requirement: Interfaz Flat Precision integrada al Constructor de Fase 3
`#ai-routine-view` MUST ofrecer generación estructurada, vista previa por días, refinamiento (`mode: "refine"`), apertura en el constructor (`openRoutineBuilderDraft`) y guardado directo (`source: "ai"`), sin emojis, sin `bg-gradient` y sin llamadas directas del navegador a Gemini.

#### Scenario: Editar borrador IA en el Constructor
- **WHEN** el usuario presiona "Editar en Constructor" sobre una rutina generada
- **THEN** se abre `#routine-workbench` con el borrador editable listo para guardar y activar
