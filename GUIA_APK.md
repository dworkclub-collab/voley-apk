# Cómo obtener el APK de Vóley Club (sin instalar nada)

GitHub compila el APK gratis por ti. Solo necesitas una cuenta de GitHub (la misma sirve si ya tienes una) y unos 15 minutos la primera vez.

> Tu app de Apps Script **no cambia**. El APK se conecta a ella con la URL `/exec`, igual que el escáner externo.

---

## Paso 1. Crear un repositorio PRIVADO

1. Entra a <https://github.com/new> (inicia sesión o crea tu cuenta gratis).
2. En **Repository name** escribe `voley-apk`.
3. Marca **Private** (muy importante: el proyecto contiene la llave que firma tu app).
4. Toca **Create repository**.

## Paso 2. Subir los archivos

1. En tu computadora, descomprime `apk-proyecto.zip`. Verás las carpetas `www`, `scripts`, `recursos`, `.github` y varios archivos.
2. En la página del repositorio toca el enlace **"uploading an existing file"**.
3. Abre la carpeta descomprimida, **selecciona todo su contenido** (carpetas y archivos, no la carpeta de afuera) y **arrástralo** al recuadro de GitHub.
4. Abajo toca **Commit changes** y espera a que termine.

### Paso 2b. Revisar que llegó la carpeta `.github`
En la lista de archivos del repositorio debe aparecer `.github`. En Mac (o si no aparece), créala a mano:

1. Toca **Add file → Create new file**.
2. En el nombre escribe exactamente: `.github/workflows/compilar-apk.yml`
3. Abre el archivo `compilar-apk.yml.txt` del zip, copia todo su texto y pégalo en el recuadro grande.
4. Toca **Commit changes…** → **Commit changes**.

## Paso 3. Esperar a que se compile (unos 5–8 minutos)

1. Ve a la pestaña **Actions** del repositorio. Verás **"Compilar APK"** con un círculo amarillo girando.
2. Cuando salga un ✅ verde, ya está listo.
   - Si no arrancó solo, toca **Compilar APK** a la izquierda → **Run workflow** → **Run workflow**.
   - Si sale una ❌ roja, toca la ejecución, haz una captura del error y envíamela.

## Paso 4. Descargar e instalar en el celular

1. En el celular, abre Chrome y entra a tu repositorio en GitHub (inicia sesión).
2. Toca **Releases** (a la derecha o abajo) → la versión más nueva → **VoleyClub.apk**.
3. Abre el archivo descargado. Si Android pregunta, permite **"Instalar apps desconocidas"** para Chrome.
4. Si aparece **Play Protect** ("app desconocida"), toca **Más detalles → Instalar de todas formas**. Es normal en apps que no están en Play Store.

## Paso 5. Primer uso

1. Abre **Vóley Club**.
2. Toca **📷 Escanear un carnet** y apunta al QR de cualquier carnet de la escuela. La app se conecta sola a tu escuela. (O pega la URL `/exec`.)
3. Toca **Permitir** cuando pida la cámara.
4. Para escanear: **📷 Escanear carnets** → entra con tu usuario de **administrador o encargado** → apunta a los carnets. La asistencia se registra sola. **🔦** enciende la linterna.
5. Para pagos, alumnos o el carnet del alumno: **🏐 Abrir la app completa**.

---

## Actualizar la app más adelante
Sube el archivo cambiado al repositorio (**Add file → Upload files**). GitHub compila una versión nueva sola, que se instala **encima** de la anterior sin perder la sesión.

## Seguridad
- El código de la app va **ofuscado** dentro del APK.
- El APK no guarda datos de alumnos; la sesión del staff caduca igual que en la web y no se copia en respaldos del celular.
- Solo funciona con conexión cifrada (https) hacia tu web app.
- **Guarda una copia** de la carpeta `recursos/` (llave de firma). Sin ella no se puede actualizar la app instalada; habría que desinstalar y volver a instalar.

## Preguntas
| Problema | Solución |
|---|---|
| "No es un carnet" al conectar | Escanea un carnet generado por tu app (su QR contiene la URL `/exec`). |
| "La URL no responde como la app" | La implementación de Apps Script debe tener acceso **"Cualquier usuario"**. |
| La cámara no abre | Ajustes del celular → Apps → Vóley Club → Permisos → Cámara → Permitir. |
| ¿iPhone? | Esta guía genera solo Android. En iPhone usa el escáner web (PUBLICAR.md) o la cámara del iPhone, que abre el QR directamente. |
