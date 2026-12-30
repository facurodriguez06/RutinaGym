# Store Readiness — VIGOR (Google Play & App Store)

Evaluación factual del estado actual del repositorio y del build Android/iOS sobre `main` (sin datos ficticios ni placeholders).

---

## 1. Inventario de datos y terceros (Data Safety / App Privacy)

| Categoría | Datos procesados | Propósito | Tercero / Destino |
| --- | --- | --- | --- |
| **Cuenta / Identidad** | Email, contraseña (gestionada por Supabase Auth), UUID de usuario, `display_name`, `role`, `status` | Autenticación privada por invitación, control de acceso y perfil | **Supabase** (`gyocrhodtttlmgkszpeh.supabase.co`) |
| **Entrenamiento y fitness** | Rutinas, bloques, pesos, repeticiones, historial de sesiones, `exercise_snapshots`, ejercicios personalizados, hidratación (`water_state`), rachas/logros (`gamification`) | Seguimiento de entrenamiento, progresión y modo Solo/Dúo | **Supabase** (con RLS por usuario y vínculo `duo_links`) |
| **Nutrición e imágenes** | Fotos comprimidas (JPEG máx. 1024 px) de platos/etiquetas, notas opcionales de comida, correcciones textuales, registros diarios de calorías y macros | Análisis nutricional con IA bajo demanda e historial diario | **Cloudflare Pages** (`/api/analyze-food`) → **Google Gemini API** (server-side; fallback OpenRouter desactivado en prod) y almacenamiento de registros en **Supabase** |
| **Códigos de barras** | Códigos EAN/UPC escaneados (8–14 dígitos) | Búsqueda de información nutricional sin cuota de IA | **Cloudflare Pages** (`/api/barcode-food`) → **Open Food Facts API** |
| **Generación de rutinas IA** | Objetivo, nivel, días/semana, duración, equipamiento, notas opcionales (sin fotos) | Generación y refinamiento de rutinas estructuradas | **Cloudflare Pages** (`/api/routines/generate`) → **Google Gemini API** (server-side) |
| **Ubicación aproximada (opcional)** | Coordenadas del navegador/dispositivo solo si el usuario concede permiso | Mostrar temperatura actual en el encabezado | **Open-Meteo** (no se persiste en Supabase; la antigua función `wttr.in` en `script.js` queda sombreada por la definición posterior de Open-Meteo) |
| **Fuentes tipográficas web** | Solicitudes estándar de fuentes desde `index.html` | Renderizado tipográfico de la interfaz web principal | **Google Fonts** (`fonts.googleapis.com` / `fonts.gstatic.com`) |
| **Almacenamiento local** | Tokens JWT de sesión, perfil en caché, estado local de rutinas/nutrición/preferencias | Sesión y operación offline | `localStorage` en dispositivo (excluido de Android Auto Backup con `android:allowBackup="false"`) |

- **Sin SDKs publicitarios ni tracking entre apps.**
- **Titular / desarrollador:** `Alfa Digital` — contacto público y borrado manual: `alfa.digital.arg@gmail.com`.
- **Política de Privacidad pública:**
  - URL principal: `https://vigorgym.pages.dev/privacy.html` (enlazada desde `#auth-screen`, `#account-settings-modal` y `#privacy-policy-modal`).
  - URL de eliminación de datos: `https://vigorgym.pages.dev/privacy.html#eliminacion-de-datos`.
  - Página estática autónoma, empaquetada en `build.js` y precacheada en `sw.js` (`gym-rutina-v42`).

---

## 2. Verificación de borrado real de cuenta

- **Flujo implementado:** botón **Eliminar mi cuenta y datos** en **Mi cuenta y tema** → `DELETE /api/auth/account` (`api/auth/account.js` y `functions/api/auth/account.js`) → barrido explícito por `or=(auth_user_id.eq.<uid>,user_id.eq.<uid>)` en las 6 tablas de doble columna (`routines`, `training_history`, `gamification`, `water_state`, `nutrition_goals`, `nutrition_meals`) con `SUPABASE_SERVICE_ROLE_KEY` (si falla algún pre-borrado —error de red o estado distinto de `2xx`/`404`— devuelve `502` sin eliminar `auth.users`) → `DELETE /auth/v1/admin/users/:id` → `clearLocalAccountState()` y limpieza de cachés del navegador/WebView.
- **Protección anti-huérfanos por JWT zombi (`20261231_1_fix_account_delete_orphans.sql`):**
  - Causa raíz detectada tras Fase 8: un JWT todavía vigente tras eliminar un usuario de `auth.users` podía escribir en PostgREST; `public.sync_auth_user_id_from_user_id()` dejaba `NEW.auth_user_id := NULL` en silencio y las políticas `*_insert_own` / `*_update_own` permitían `auth_user_id IS NULL`, generando filas huérfanas que escapaban de `ON DELETE CASCADE`.
  - Corrección aplicada en doble capa: el trigger (`SET search_path = ''`, `EXECUTE` revocado a `PUBLIC, anon, authenticated`) ahora rechaza con `ERRCODE 42501` cualquier escritura autenticada cuyo usuario ya no exista en `auth.users`, y las 12 políticas `*_insert_own` / `*_update_own` exigen `auth_user_id = (select auth.uid())`.
- **Cascada en Postgres (`gyocrhodtttlmgkszpeh`, verificada vía `pg_constraint`):**
  - `ON DELETE CASCADE` (`c`) en: `profiles`, `routines`, `training_history`, `gamification`, `water_state`, `nutrition_goals`, `nutrition_meals`, `custom_exercises`, `ai_routine_generations`, `duo_links` (`user_a`, `user_b`), `duo_invites` (`creator_user_id`), y tablas `auth.*` (`identities`, `sessions`, `mfa_*`, `oauth_*`, `one_time_tokens`, `webauthn_*`).
  - `ON DELETE SET NULL` (`n`) en: `duo_invites.used_by`, `invite_codes.created_by`, `auth.scim_users.user_id`.
- **Conteos de auditoría en solo lectura (sin PII ni modificación de filas legacy):**
  - `profiles` sin par en `auth.users`: `23` (por eso `profiles_id_auth_users_fkey` se mantiene intencionalmente `NOT VALID`).
  - Filas legacy con `auth_user_id IS NULL`: `gamification = 25`, `water_state = 25`, `routines = 2`, `training_history = 1063`, `nutrition_goals = 0`, `nutrition_meals = 3`.
  - Cruce `auth_user_id IS NULL` contra `auth.users.id` (validando formato UUID antes del cast): **`0` coincidencias** y **`0` cuentas activas afectadas** en las 5 tablas (`gamification`: 25/0/0, `water_state`: 25/0/0, `routines`: 2/0/0, `training_history`: 1063/0/0, `nutrition_meals`: 3/0/0) tras el endurecimiento de `0b9d0e5`.
- **Observaciones para Play Store:**
  - `profiles_id_auth_users_fkey` figura con `convalidated = false` (`NOT VALID`) para preservar las 23 filas legacy sin romper datos existentes; el borrado en cascada opera normalmente sobre cuentas válidas y el barrido explícito cubre cualquier fila legacy con `auth_user_id IS NULL`.
  - Cuentas con `status = 'suspended'` reciben `403` si intentan auto-eliminarse desde la app; la sección `https://vigorgym.pages.dev/privacy.html#eliminacion-de-datos` documenta el canal manual por correo a `alfa.digital.arg@gmail.com` (**Alfa Digital**).

---

## 3. Estado Android (Google Play)

- **Identidad y versión:** `applicationId "com.vigor.app"`, `versionCode 1`, `versionName "1.0"`, `minSdk 24`, `compileSdk 36`, `targetSdk 36`.
- **Empaquetado AAB (`bundleDebug`):** verificado con `JAVA_HOME=/home/facu/.jdk21` y `ANDROID_HOME=/home/facu/.android-sdk` → `android/app/build/outputs/bundle/debug/app-debug.aab` (**17 MB**).
- **Iconos y splash screens:** presentes y válidos en `mipmap-{ldpi,mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}`, adaptive icon (`mipmap-anydpi-v26/ic_launcher.xml`, foreground/background PNG) y `drawable-*/splash.png` (día y noche).
- **Seguridad y permisos (`AndroidManifest.xml`):** `android:allowBackup="false"`, `android.hardware.camera` con `android:required="false"`, `READ_EXTERNAL_STORAGE` y `WRITE_EXTERNAL_STORAGE` acotados a `android:maxSdkVersion="32"`. Permiso de cámara en `script.js` muestra fallback claro a galería si `getUserMedia` es denegado o no está disponible.
- **Runtime API 36 (emulador headless `vigor_test_36`):**
  - Arranque en frío OK (`~1.25s`), `0` `FATAL EXCEPTION`, `0` errores CORS/JS/SW, `navigator.serviceWorker.getRegistrations()` vacío (`0`).
  - `SystemBars` de Capacitor 8 ubica `#main-header` y `#mobile-glass-nav` sin superposición respecto de status bar ni barra de navegación de 3 botones; sin overflow horizontal (`412/412`). Se mantiene en `STYLE_DEFAULT` para garantizar contraste de iconos cuando el sistema operativo está en modo claro (`SystemBars.java` deriva el fondo de `android.R.attr.windowBackground`).
  - APIs reales desde WebView (`https://localhost` → `https://vigorgym.pages.dev`): `GET /api/state` → `200`, `GET /api/exercises/custom` → `200`.
  - Botón físico Back de Android manejado vía `OnBackPressedCallback` en `MainActivity.java` + `window.__vigorHandleAndroidBack()` (cierra `<dialog>`, `#sidebar`, modales superiores, minimiza timer y vuelve de vistas secundarias a `routine` antes de salir).
- **R8 / ProGuard:** actualmente `minifyEnabled false` en `android/app/build.gradle` y `proguard-rules.pro` solo tiene comentarios base. Si se activa `minifyEnabled true` en release, agregar reglas `-keep` para `@JavascriptInterface` de Capacitor y probar el `.aab` firmado antes de subir a Play Console.
- **Firma release:** pendiente crear keystore con `keytool` y `android/key.properties` fuera de Git (ver `docs/mobile-release.md`).

---

## 4. Viabilidad iOS (App Store)

- **Remoto Git:** `https://github.com/facurodriguez06/RutinaGym.git` (GitHub). Es viable compilar y firmar el proyecto iOS usando un workflow manual (`workflow_dispatch`) en runner `macos-15` o directamente desde Xcode en macOS.
- **Estado de `ios/`:** `ios/App/App/public/` sincronizado con `www/` (`gym-rutina-v42`), SPM `CapApp-SPM` en Capacitor `8.3.4`, `IPHONEOS_DEPLOYMENT_TARGET = 16.2`, `CFBundleIdentifier = com.vigor.app`.
- **Pendientes en macOS/Xcode:** configurar `DEVELOPMENT_TEAM` y certificados/perfiles de firma, subir `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION` por release, y registrar formalmente `ios/App/VigorWidgets/` y `ios/App/DynamicIsland/` como targets en `project.pbxproj` si se desean Live Activities en el release inicial (hoy existen como carpetas pero solo `App` está declarado en `PBXNativeTarget`).
