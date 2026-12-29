# Catálogo y constructor de rutinas

## Migraciones en Supabase

1. Confirmá que estén aplicadas [las tablas de nutrición](../supabase/migrations/20261212_nutrition_tables.sql) y [la migración de autenticación y RLS](../supabase/migrations/20261214_multiusuario_auth_rls.sql).
2. Si Fase 2 sigue pendiente, ejecutá [Modo Solo y Dúo](../supabase/migrations/20261215_modo_solo_y_duo.sql) en el SQL Editor. Consultá [la guía de configuración de Dúo](duo-setup.md) para verificarla.
3. Ejecutá [Catálogo y Constructor](../supabase/migrations/20261229_catalogo_y_constructor.sql). Se puede volver a ejecutar y depende de la base de autenticación, sin requerir las tablas de Dúo.
4. Con una cuenta activa, creá un ejercicio y agregalo a una rutina. Después eliminá el ejercicio y comprobá que la rutina conserve su nombre. Verificá con una segunda cuenta que el catálogo personalizado siga siendo privado.

Mantené la clave de servicio exclusivamente en el backend. Configurá `SUPABASE_URL` y `SUPABASE_ANON_KEY` para conectar los endpoints. El backend usa el token de la sesión para operar sobre el catálogo y la clave de servicio para verificar el alcance de `/api/state`. Si compilás para Capacitor, pasá `CLOUD_API_URL` a `npm run build` con la URL del servidor que aloja `/api`.

El borrado de la cuenta elimina sus ejercicios personalizados por cascada. Las rutinas guardan el nombre del ejercicio como texto, independiente de la fila que originó ese bloque. Las sesiones nuevas guardan nombres e IDs en `training_history.exercise_snapshots`. Al eliminar una rutina sincronizada, `routines.deleted_at` registra la baja para que una sincronización atrasada no la reactive.

## Contrato para el generador de Fase 4

[`catalog-core.js`](../catalog-core.js) exporta la misma API en Node (`require`) y en el navegador (`window.CatalogCore`). Consumí `BASE_EXERCISES` como catálogo de solo lectura.

| Campo | Tipo y uso |
| --- | --- |
| `id` | Slug estable y único. Usalo como referencia persistente aunque cambie el nombre visible. |
| `name`, `aliases` | Nombre en español y variantes para búsqueda y resolución de datos anteriores. |
| `muscleGroup`, `secondaryMuscles` | Grupo principal y lista opcional de grupos secundarios. |
| `equipment`, `movementPattern` | Códigos normalizados para filtrar y elegir reemplazos. |
| `difficulty` | `principiante`, `intermedio` o `avanzado`. |
| `image` | Ruta relativa a un archivo local en `assets/exercises/`. |
| `defaultSets`, `defaultReps`, `defaultRestSec` | Series iniciales, repeticiones y descanso en segundos. |
| `source` | `base` para el catálogo local y `custom` para ejercicios del usuario. |

Las 38 imágenes locales se incluyen en el build. Algunas son ilustraciones del archivo histórico y no muestran la técnica exacta indicada por el nombre del archivo (por ejemplo, `dumbbell_bench_press.jpg`, `face_pull.jpg`, `glute_kickback.jpg`, `tricep_pushdown.jpg` y `wrist_curl.jpg`). Para el generador, usá el ID y los metadatos del ejercicio.

Usá los códigos exportados en `MUSCLE_GROUPS`, `EQUIPMENT` y `MOVEMENT_PATTERNS`. `searchExercises(list, filters)` admite texto, grupo, equipamiento y origen. `resolveExerciseByLegacyName(name)` permite buscar una referencia para rutinas antiguas. `getRoutineTemplates()` entrega copias independientes de las plantillas.

Cada bloque persistido en `routines.data` puede incluir `exerciseId`, `exerciseName`, `sets`, `reps`, `restSec`, `targetWeight`, `notes` y `order`. Guardá `exerciseName` al seleccionar el ejercicio. Las series admiten 1 a 20, las repeticiones un entero o rango ascendente entre 1 y 100 y el descanso 15 a 600 segundos. `targetWeight` admite un número de 0 a 2000 kg o `null`. `notes` admite hasta 500 caracteres y `order` empieza en 0. Usá `validateRoutineBlock` y `validateCustomExercise` para verificar los datos antes de guardarlos. Conservá los campos previos al editar una rutina existente.

## API de ejercicios personalizados

Todos los endpoints requieren una sesión activa con token Bearer. Los campos de la API usan camelCase. El límite es de 200 ejercicios por usuario. Dúo conserva los permisos de lectura de rutinas existentes y cada catálogo personalizado pertenece a su dueño.

| Método | Ruta | Resultado |
| --- | --- | --- |
| GET | `/api/exercises/custom` | `{exercises}` con ejercicios activos. `?includeArchived=true` incluye archivados. |
| POST | `/api/exercises/custom` | Crea y devuelve `{exercise}`. |
| PATCH | `/api/exercises/custom/:id` | Actualiza los campos enviados y devuelve `{exercise}`. |
| DELETE | `/api/exercises/custom/:id` | Elimina el ejercicio y devuelve `{exercise}`. Las rutinas existentes conservan sus nombres. |
