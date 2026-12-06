// Ajusta el proyecto Android que genera Capacitor (carpeta android/):
// permiso de cámara, íconos, pantalla de inicio, seguridad y firma del APK.
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const app = path.join(raiz, 'android', 'app');
const res = path.join(app, 'src', 'main', 'res');
const rec = path.join(raiz, 'recursos');
if (!fs.existsSync(app)) throw new Error('Primero ejecuta: npx cap add android');

function editar(archivo, fn) {
  const antes = fs.readFileSync(archivo, 'utf8');
  const despues = fn(antes);
  if (despues === antes) throw new Error('No se pudo modificar ' + archivo);
  fs.writeFileSync(archivo, despues);
}

// 1) Manifest: cámara, sin copias de seguridad (protege la sesión), sin tráfico http
editar(path.join(app, 'src', 'main', 'AndroidManifest.xml'), (s) => s
  .replace('<uses-permission android:name="android.permission.INTERNET" />',
    '<uses-permission android:name="android.permission.INTERNET" />\n' +
    '    <uses-permission android:name="android.permission.CAMERA" />\n' +
    '    <uses-feature android:name="android.hardware.camera" android:required="false" />')
  .replace('android:allowBackup="true"', 'android:allowBackup="false"\n        android:fullBackupContent="false"\n        android:usesCleartextTraffic="false"')
  .replace('<activity', '<meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="barcode_ui" />\n\n        <activity')
  .replace('android:launchMode="singleTask"', 'android:launchMode="singleTask"\n            android:screenOrientation="portrait"'));

// 2) Íconos y pantalla de inicio
fs.rmSync(path.join(res, 'mipmap-anydpi-v26'), { recursive: true, force: true });
for (const d of fs.readdirSync(res)) {
  const dir = path.join(res, d);
  if (d.startsWith('mipmap-')) {
    for (const n of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      fs.copyFileSync(path.join(rec, 'icon-512.png'), path.join(dir, n));
    }
  }
  if (d.startsWith('drawable') && fs.existsSync(path.join(dir, 'splash.png'))) {
    fs.copyFileSync(path.join(rec, 'splash.png'), path.join(dir, 'splash.png'));
  }
}

// 3) Versión (sube sola en cada compilación para poder actualizar encima) y firma
const version = parseInt(process.env.GITHUB_RUN_NUMBER || '1', 10);
const props = Object.fromEntries(fs.readFileSync(path.join(rec, 'firma.properties'), 'utf8')
  .split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const clave = process.env.KEYSTORE_PASSWORD || props.KEYSTORE_PASSWORD;
const alias = process.env.KEY_ALIAS || props.KEY_ALIAS || 'voley';
const keystore = path.join(rec, 'voley.keystore').replace(/\\/g, '/');
editar(path.join(app, 'build.gradle'), (s) => s
  .replace(/versionCode \d+/, 'versionCode ' + version)
  .replace(/versionName "[^"]*"/, 'versionName "1.' + version + '"')
  .replace('    buildTypes {',
    '    signingConfigs {\n' +
    '        release {\n' +
    '            storeFile file("' + keystore + '")\n' +
    '            storePassword "' + clave + '"\n' +
    '            keyAlias "' + alias + '"\n' +
    '            keyPassword "' + clave + '"\n' +
    '        }\n' +
    '    }\n' +
    '    buildTypes {')
  .replace(/release \{\n(\s+)minifyEnabled false/, 'release {\n$1signingConfig signingConfigs.release\n$1minifyEnabled false'));

console.log('Proyecto Android listo (versión 1.' + version + ').');
