# Vóley Club — APK Android con escáner QR

App Android de la escuela. Hace dos cosas:

1. **📷 Escanear carnets** con el lector nativo de Google (ML Kit): cámara en vivo, rápida, con linterna. Muestra ✅ VÁLIDO / ⚠️ VENCIDO / ⛔ NO VÁLIDO con foto y registra la asistencia, igual que la app.
2. **🏐 Abrir la app completa** (pagos, alumnos, mi carnet) en una pestaña segura de Chrome dentro de la APK.

No guarda datos de alumnos: todo se consulta en vivo a tu web app de Apps Script (`/exec`) con el mismo login y las mismas reglas. La primera vez se conecta escaneando el QR de cualquier carnet.

## Carpetas
- `www/` pantallas de la app (HTML, CSS, JS). El JS se **ofusca** al compilar.
- `scripts/` preparan la web y el proyecto Android.
- `recursos/` ícono, pantalla de inicio y **llave de firma** (`voley.keystore` + `firma.properties`).
- `.github/workflows/compilar-apk.yml` compila el APK gratis en GitHub.

## Compilar
Ver `GUIA_APK.md` (sin instalar nada, con GitHub Actions).

Con Android Studio y Node 22 instalados: `npm install`, `npm run build`, `npx cap add android`, `npx cap sync android`, `npm run android`, y luego `cd android && ./gradlew assembleRelease`.

> ⚠️ El repositorio debe ser **privado**: contiene la llave con la que se firma la app. Guarda una copia de `recursos/` en un lugar seguro: sin esa llave no se puede actualizar la app encima de la instalada.
