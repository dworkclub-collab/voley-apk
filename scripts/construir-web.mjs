// Copia www/ a dist/, agrega las librerías y OFUSCA el código de la app,
// para que no se pueda leer si alguien abre la APK.
import fs from 'node:fs';
import path from 'node:path';
import JavaScriptObfuscator from 'javascript-obfuscator';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const www = path.join(raiz, 'www');
const dist = path.join(raiz, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
for (const f of fs.readdirSync(www)) {
  if (f !== 'app.js') fs.copyFileSync(path.join(www, f), path.join(dist, f));
}
fs.copyFileSync(path.join(raiz, 'node_modules/@capacitor/core/dist/capacitor.js'), path.join(dist, 'capacitor.js'));
fs.copyFileSync(path.join(raiz, 'node_modules/jsqr/dist/jsQR.js'), path.join(dist, 'jsQR.js'));

const fuente = fs.readFileSync(path.join(www, 'app.js'), 'utf8');
const ofuscado = JavaScriptObfuscator.obfuscate(fuente, {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.5,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.2,
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,
  selfDefending: false,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 8,
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 0.9,
  transformObjectKeys: true,
  unicodeEscapeSequence: false
}).getObfuscatedCode();
fs.writeFileSync(path.join(dist, 'app.js'), ofuscado);
console.log('Web lista en dist/ (app.js ofuscado: ' + Math.round(ofuscado.length / 1024) + ' KB)');
