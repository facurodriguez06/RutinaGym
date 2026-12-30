# progression Specification

## Purpose

Definir el cálculo determinista y la visualización Flat Precision de progresión, PRs y 1RM estimado por `exerciseId`, junto con la validación E2E y el rechazo de perfiles no activos.

## Requirements

### Requirement: Analítica determinista por `exerciseId`
`progression-core.js` MUST agrupar sesiones por `exerciseId` usando `training_history.exercise_snapshots`, preservar el nombre histórico cuando un ejercicio personalizado se renombra o elimina o su rutina tiene `deleted_at`, y ofrecer fallback seguro para filas legacy sin snapshots.

#### Scenario: Ejercicio personalizado eliminado o rutina dada de baja
- **WHEN** el historial contiene snapshots de un `custom-*` eliminado o de una rutina con `deleted_at`
- **THEN** la progresión sigue mostrando el ejercicio, su nombre guardado, sus PRs y su serie temporal sin errores

### Requirement: 1RM estimado seguro y PRs con desempate determinista
El cálculo de 1RM estimado MUST usar el peso exacto en `1 rep` y la fórmula de Epley (`peso * (1 + reps / 30)`) únicamente para `2–12 reps`, descartando `peso <= 0`, `reps <= 0`, `reps > 12`, valores no finitos, ejercicios `peso_corporal` y series por tiempo. Los PRs (peso, 1RM estimado y volumen por sesión) SHALL desempatar por fecha más antigua y la UI MUST etiquetar el 1RM como *estimado*.

#### Scenario: Series fuera de rango o de peso corporal
- **WHEN** una sesión contiene peso `0`, `15 reps`, `"45s"` o `equipment = 'peso_corporal'`
- **THEN** el 1RM estimado devuelve `null` y no genera PRs falsos

### Requirement: Rechazo fail-closed de perfiles no activos
`api/_auth.js` y `functions/api/_auth.js` MUST rechazar con HTTP `403` cualquier perfil con `status !== 'active'` (`ACCOUNT_SUSPENDED` para `suspended`, `ACCOUNT_INACTIVE` para `pending` u otros).

#### Scenario: Usuario con perfil `pending`
- **WHEN** un JWT válido corresponde a un perfil con `status = 'pending'`
- **THEN** todos los endpoints protegidos responden `403` (`ACCOUNT_INACTIVE`)

### Requirement: Limpieza al cerrar sesión y calidad móvil E2E
`#progression-analytics-panel` MUST renderizarse dentro de `#view-stats` en estilo Flat Precision (sin emojis ni `bg-gradient`, claro/oscuro, sin overflow horizontal en `390x844`), limpiar su selección/estado en `clearLocalAccountState()`, y pasar la suite `npm run test:e2e`.

#### Scenario: Cierre de sesión
- **WHEN** se ejecuta `clearLocalAccountState()`
- **THEN** se limpian `aiRoutineDraft`, `selectedProgressionExerciseId`, el selector y el detalle visible de progresión
