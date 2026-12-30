# Guía de Release Móvil — VIGOR (Android & iOS)

## 1. Build móvil y sincronización Capacitor

Nunca incluyas `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` ni `OPENROUTER_API_KEY` en el build móvil. `build.js` genera únicamente `www/config.js` con claves públicas de cliente y aborta si detecta algún secreto de servidor.

```bash
export CLOUD_API_URL=https://vigorgym.pages.dev
export SUPABASE_URL=https://gyocrhodtttlmgkszpeh.supabase.co
export SUPABASE_ANON_KEY="<TU_SUPABASE_ANON_KEY_PUBLICA>"
export AUTH_REQUIRED=true
export ANDROID_HOME=/home/facu/.android-sdk
export JAVA_HOME=/home/facu/.jdk21
export PATH="$JAVA_HOME/bin:$PATH"

npm run build
npx cap sync android
npx cap sync ios
```

> En builds **web** (Cloudflare Pages), dejá `CLOUD_API_URL` sin definir para preservar rutas same-origin en `https://vigorgym.pages.dev`.

---

## 2. Android — Debug APK y Release AAB (Google Play)

### Debug APK (sin keystore de release)
```bash
cd android && ./gradlew assembleDebug
# Salida: android/app/build/outputs/apk/debug/app-debug.apk
```

### Keystore y firma de Release (fuera de Git)
1. Generá un keystore fuera del repositorio (o en `android/vigor-release.jks`, ya ignorado por `.gitignore`):
   ```bash
   keytool -genkey -v -keystore android/vigor-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias vigor
   ```
2. Creá `android/key.properties` (ignorado por `.gitignore`):
   ```properties
   storeFile=../vigor-release.jks
   storePassword=TU_STORE_PASSWORD
   keyAlias=vigor
   keyPassword=TU_KEY_PASSWORD
   ```
3. `android/app/build.gradle` detecta automáticamente `android/key.properties` cuando existe. Generá el AAB de Play Store con:
   ```bash
   cd android && ./gradlew bundleRelease
   # Salida: android/app/build/outputs/bundle/release/app-release.aab
   ```
4. Subí `versionCode` y `versionName` en `android/app/build.gradle` en cada release posterior.

---

## 3. Política de Privacidad (Google Play / App Store)

Pendiente: publicar una URL pública HTTPS (por ejemplo `https://vigorgym.pages.dev/privacy.html`) con el **email de contacto y nombre/entidad responsable reales**, cubriendo cámara (`getUserMedia`), datos de entrenamiento/nutrición y eliminación de cuenta (`DELETE /api/auth/account`).

---

## 4. iOS — Build final en macOS / Xcode o CI

`ios/App/App/public/` se sincroniza con `npm run ios:sync` desde Linux/macOS. Para generar el IPA o probar en dispositivo:
1. Abrir `ios/App/App.xcodeproj` en Xcode (macOS) con SPM (`CapApp-SPM`).
2. Configurar `DEVELOPMENT_TEAM` y perfiles de firma para `com.vigor.app`.
3. Revisar si corresponde registrar formalmente `ios/App/VigorWidgets/` y `ios/App/DynamicIsland/` como targets en `project.pbxproj` (con su Bundle ID `com.vigor.app.VigorWidgets` y firma correspondiente).
4. Actualizar `MARKETING_VERSION` y `CURRENT_PROJECT_VERSION` antes de archivar (`Product → Archive`).
