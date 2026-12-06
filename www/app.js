/*
 * Vóley Club (APK) — escáner QR nativo + acceso a la app de Apps Script.
 * En la APK se usa el lector nativo de Google (ML Kit), que dibuja la cámara
 * detrás de la página. Si se abre en un navegador, usa la cámara web + jsQR.
 * No guarda datos de alumnos: todo se consulta en vivo a la web app (/exec).
 * Al compilar, este archivo se ofusca (scripts/construir-web.mjs).
 */
(function () {
  'use strict';
  var RE_URL = /^https:\/\/script\.google\.com\/[^?#\s]+\/exec$/;
  var RE_EN_TEXTO = /https:\/\/script\.google\.com\/[^?#\s]+?\/exec/;

  var cap = window.Capacitor;
  var nativo = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  var Lector = nativo ? cap.registerPlugin('BarcodeScanner') : null;
  var Navegador = nativo ? cap.registerPlugin('Browser') : null;

  var st = {
    url: '', sesion: '', modo: 'verificar', activo: false,
    stream: null, deco: null, timer: null, oyentes: [],
    ocupado: false, ultimo: '', ultimoT: 0, ocultarRes: null, linterna: false
  };

  function $(s) { return document.querySelector(s); }
  function h(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function guardar(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function leer(k) { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }

  st.url = leer('vb_app');
  st.sesion = leer('vb_ext');

  /* ---------- Navegación entre pantallas (el botón Atrás de Android vuelve al inicio) ---------- */
  var VISTAS = ['vInicio', 'vConfig', 'vLogin', 'vScan'];
  var actual = '';
  function mostrar(v, sinHistorial) {
    if (actual === 'vScan' && v !== 'vScan') detener();
    VISTAS.forEach(function (id) { $('#' + id).classList.toggle('oculto', id !== v); });
    $('#bVolver').classList.toggle('oculto', v === 'vInicio' || (v === 'vConfig' && !st.url));
    $('#titulo').textContent = { vInicio: 'Vóley Club', vConfig: 'Conectar', vLogin: 'Ingreso del staff', vScan: st.modo === 'config' ? 'Escanea un carnet' : 'Escáner' }[v];
    if (v === 'vInicio') $('#estadoUrl').textContent = st.url ? '✅ Conectado a tu escuela' : 'Aún no conectado';
    if (!sinHistorial && v !== 'vInicio' && actual === 'vInicio') history.pushState({ v: v }, '');
    actual = v;
  }
  window.addEventListener('popstate', function () { mostrar(st.url ? 'vInicio' : 'vConfig', true); });
  $('#bVolver').onclick = function () { if (history.state && history.state.v) history.back(); else mostrar('vInicio', true); };

  /* ---------- Llamadas a la web app (POST text/plain: sin preflight CORS) ---------- */
  function llamar(datos, url) {
    return fetch(url || st.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos), redirect: 'follow', credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error('La app respondió ' + r.status + '. Revisa la URL.'); return r.json(); })
      .catch(function (e) {
        if (e instanceof SyntaxError) throw new Error('La URL no responde como la app. ¿Es la URL /exec y está implementada para "Cualquier usuario"?');
        if (!navigator.onLine) throw new Error('Sin conexión a internet.');
        throw e;
      })
      .then(function (r) { if (!r.ok) throw new Error(r.error || 'Error'); return r.data; });
  }

  /* ---------- Inicio ---------- */
  $('#irEscanear').onclick = function () {
    if (!st.url) return mostrar('vConfig');
    st.modo = 'verificar';
    if (!st.sesion) return mostrar('vLogin');
    mostrar('vScan'); iniciar();
  };
  $('#irApp').onclick = function () {
    if (!st.url) return mostrar('vConfig');
    // La app completa se abre en una pestaña segura de Chrome dentro de la APK
    if (Navegador) Navegador.open({ url: st.url, toolbarColor: '#0B3D91' }).catch(function () { window.open(st.url, '_blank'); });
    else window.open(st.url, '_blank', 'noopener');
  };
  $('#irConfig').onclick = function (e) { e.preventDefault(); mostrar('vConfig'); };

  /* ---------- Configuración de la URL ---------- */
  function conectar(u) {
    $('#msgConfig').textContent = 'Probando conexión…';
    return llamar({ accion: 'ping' }, u).then(function () {
      if (u !== st.url) { st.sesion = ''; guardar('vb_ext', ''); }
      st.url = u; guardar('vb_app', u);
      $('#msgConfig').textContent = '';
      mostrar('vInicio', true);
    });
  }
  $('#fConfig').onsubmit = function (e) {
    e.preventDefault();
    var u = e.target.url.value.trim().split('?')[0].split('#')[0].replace(/\/+$/, '');
    if (!RE_URL.test(u)) { $('#msgConfig').textContent = 'Debe empezar con https://script.google.com/ y terminar en /exec'; return; }
    conectar(u).catch(function (x) { $('#msgConfig').textContent = x.message; });
  };
  $('#cfgEscanear').onclick = function () { st.modo = 'config'; mostrar('vScan'); iniciar(); };

  /* ---------- Login del staff ---------- */
  $('#fLogin').onsubmit = function (e) {
    e.preventDefault();
    var f = e.target;
    $('#msgLogin').textContent = 'Ingresando…';
    llamar({ accion: 'login', usuario: f.u.value.trim(), clave: f.c.value }).then(function (d) {
      if (d.usuario.rol === 'ALUMNO') throw new Error('Solo el staff puede escanear. Los alumnos usan "Abrir la app completa".');
      st.sesion = d.sesion;
      try { sessionStorage.setItem('vb_ext', d.sesion); } catch (x) {}
      guardar('vb_ext', f.r.checked ? d.sesion : '');
      f.c.value = ''; $('#msgLogin').textContent = '';
      st.modo = 'verificar'; mostrar('vScan'); iniciar();
    }).catch(function (x) { $('#msgLogin').textContent = x.message; });
  };
  $('#bSalir').onclick = function () {
    if (st.modo === 'verificar') { st.sesion = ''; guardar('vb_ext', ''); try { sessionStorage.removeItem('vb_ext'); } catch (e) {} }
    mostrar(st.url ? 'vInicio' : 'vConfig', true);
  };

  /* ---------- Cámara: lector nativo (APK) ---------- */
  function iniciar() {
    $('#iniciar').classList.add('oculto'); $('#aviso').classList.add('oculto'); $('#res').classList.add('oculto');
    $('#fMan').classList.toggle('oculto', st.modo === 'config');
    $('#ayuda').textContent = st.modo === 'config' ? 'Apunta al QR de cualquier carnet de la escuela' : 'Apunta al QR del carnet';
    if (st.activo) return;
    st.activo = true;
    (nativo ? iniciarNativo() : iniciarWeb()).catch(function (e) {
      detener();
      var n = (e && e.name) || '';
      if (n === 'NotAllowedError') aviso('Para escanear, la app necesita permiso de cámara. Toca "Abrir ajustes" → Permisos → Cámara → Permitir.', nativo);
      else if (n === 'NotReadableError') aviso('Otra app está usando la cámara. Ciérrala e inténtalo de nuevo.');
      else if (n === 'NotFoundError') aviso('No se encontró una cámara.');
      else aviso((e && e.message) || String(e));
    });
  }
  function iniciarNativo() {
    return Lector.checkPermissions().then(function (p) {
      return p.camera === 'granted' ? p : Lector.requestPermissions();
    }).then(function (p) {
      if (p.camera !== 'granted') { var err = new Error('Permiso denegado'); err.name = 'NotAllowedError'; throw err; }
      document.documentElement.classList.add('escaneando');
      document.body.classList.add('escaneando');
      return Promise.all([
        Lector.addListener('barcodesScanned', function (ev) {
          var b = ev && ev.barcodes && ev.barcodes[0];
          if (b) recibir(b.rawValue || b.displayValue || '');
        }),
        Lector.addListener('scanError', function (ev) { aviso((ev && ev.message) || 'Error de la cámara'); })
      ]);
    }).then(function (hs) {
      st.oyentes = hs;
      if (!st.activo) return detener(); // el usuario salió mientras se pedía el permiso
      return Lector.startScan({ formats: ['QR_CODE'], lensFacing: 'BACK' });
    }).then(function () {
      return Lector.isTorchAvailable().then(function (r) { $('#bLinterna').classList.toggle('oculto', !(r && r.available)); }, function () {});
    });
  }

  /* ---------- Cámara: navegador (respaldo si no es la APK) ---------- */
  function iniciarWeb() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('Este navegador no permite usar la cámara.'));
    var pedir = function (v) { return navigator.mediaDevices.getUserMedia({ audio: false, video: v }); };
    return pedir({ facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } })
      .catch(function (e) { if (e && e.name === 'OverconstrainedError') return pedir(true); throw e; })
      .then(function (stream) {
        if (!st.activo) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        st.stream = stream;
        var v = $('#video'); v.classList.remove('oculto'); v.srcObject = stream;
        var track = stream.getVideoTracks()[0];
        var caps = track && track.getCapabilities ? track.getCapabilities() : {};
        $('#bLinterna').classList.toggle('oculto', !caps.torch);
        return v.play().then(cicloWeb);
      });
  }
  function cicloWeb() {
    var v = $('#video'), cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
    var paso = function () {
      if (!st.stream) return;
      if (v.readyState >= 2 && v.videoWidth) {
        var lado = Math.min(v.videoWidth, v.videoHeight) * 0.8;
        cv.width = cv.height = Math.min(640, Math.round(lado));
        ctx.drawImage(v, (v.videoWidth - lado) / 2, (v.videoHeight - lado) / 2, lado, lado, 0, 0, cv.width, cv.height);
        var img = ctx.getImageData(0, 0, cv.width, cv.height);
        var r = window.jsQR && window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
        if (r && r.data) recibir(r.data);
      }
      st.timer = setTimeout(paso, 200);
    };
    paso();
  }

  function detener() {
    st.activo = false;
    clearTimeout(st.timer);
    if (st.stream) st.stream.getTracks().forEach(function (t) { t.stop(); });
    st.stream = null; st.linterna = false;
    var v = $('#video'); v.srcObject = null; v.classList.add('oculto');
    $('#bLinterna').classList.add('oculto');
    if (nativo) {
      st.oyentes.forEach(function (o) { try { o.remove(); } catch (e) {} });
      st.oyentes = [];
      Lector.stopScan().catch(function () {});
    }
    document.documentElement.classList.remove('escaneando');
    document.body.classList.remove('escaneando');
  }
  function aviso(txt, conAjustes) {
    $('#aviso').innerHTML = h(txt) + (conAjustes ? '<button class="btn" id="bAjustes" type="button">⚙️ Abrir ajustes</button>' : '');
    $('#aviso').classList.remove('oculto');
    $('#iniciar').classList.remove('oculto');
    var b = $('#bAjustes'); if (b) b.onclick = function () { Lector.openSettings().catch(function () {}); };
  }
  $('#iniciar').onclick = iniciar;
  $('#bLinterna').onclick = function () {
    if (nativo) { Lector.toggleTorch().catch(function () {}); return; }
    var t = st.stream && st.stream.getVideoTracks()[0]; if (!t) return;
    st.linterna = !st.linterna;
    t.applyConstraints({ advanced: [{ torch: st.linterna }] }).catch(function () {});
  };
  // Al bloquear el celular o cambiar de app se apaga la cámara; al volver se enciende sola
  document.addEventListener('visibilitychange', function () {
    if (actual !== 'vScan') return;
    if (document.hidden) detener(); else iniciar();
  });

  /* ---------- Qué hacer con cada QR leído ---------- */
  function recibir(texto) {
    texto = String(texto || '').trim();
    var ahora = Date.now();
    if (!texto || st.ocupado || (texto === st.ultimo && ahora - st.ultimoT < 4000)) return;
    st.ultimo = texto; st.ultimoT = ahora;
    if (st.modo === 'config') return configurarDesdeQR(texto);
    st.ocupado = true;
    verificar(texto).then(function () { st.ocupado = false; }, function () { st.ocupado = false; });
  }
  function configurarDesdeQR(texto) {
    var m = texto.match(RE_EN_TEXTO);
    if (!m) { sonar(false); pintar('ERROR', '<div class="ph">✖</div><div><div class="est">No es un carnet</div><small>Escanea el QR de un carnet de la escuela.</small></div>'); return; }
    st.ocupado = true; $('#spin').classList.remove('oculto');
    llamar({ accion: 'ping' }, m[0]).then(function () {
      sonar(true);
      st.sesion = ''; guardar('vb_ext', '');
      st.url = m[0]; guardar('vb_app', m[0]);
      mostrar('vInicio', true);
    }).catch(function (x) {
      sonar(false); pintar('ERROR', '<div class="ph">✖</div><div><div class="est">No se pudo conectar</div><small>' + h(x.message) + '</small></div>');
    }).then(function () { st.ocupado = false; $('#spin').classList.add('oculto'); });
  }

  function sonar(ok) {
    try {
      var c = sonar.ctx || (sonar.ctx = new (window.AudioContext || window.webkitAudioContext)());
      var o = c.createOscillator(), g = c.createGain();
      o.frequency.value = ok ? 880 : 220; o.type = ok ? 'sine' : 'square'; g.gain.value = 0.2;
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + (ok ? 0.15 : 0.5));
    } catch (e) {}
    if (navigator.vibrate) navigator.vibrate(ok ? 90 : [150, 80, 150]);
  }
  var TXT = { VALIDO: '✅ VÁLIDO', VENCIDO: '⚠️ VENCIDO', SIN_PAGO: '⚠️ SIN PAGO', INACTIVO: '⛔ INACTIVO', INVALIDO: '⛔ NO VÁLIDO', ANULADO: '⛔ ANULADO', ERROR: '⛔ ERROR' };
  function fecha(s) { var p = String(s || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : (s || '—'); }
  function verificar(codigo) {
    $('#spin').classList.remove('oculto');
    return llamar({ accion: 'verificar', sesion: st.sesion, codigo: codigo }).then(function (r) {
      sonar(r.resultado === 'VALIDO');
      var a = r.alumno;
      var foto = a && /^(https:\/\/|data:image\/(png|jpe?g|gif|webp);base64,)/i.test(a.foto || '') ? '<img src="' + h(a.foto) + '" alt="">' : '<div class="ph">🏐</div>';
      pintar(r.resultado, foto +
        '<div><div class="est">' + (TXT[r.resultado] || h(r.resultado)) + '</div>' +
        (a ? '<div class="nom">' + h(a.nombre) + '</div><small>' + h(a.codigo) + (a.nivel ? ' · ' + h(a.nivel) : '') + '</small><small>Vence: <b>' + h(fecha(a.vigente_hasta)) + '</b></small>' +
          (a.observaciones ? '<small>📝 ' + h(a.observaciones) + '</small>' : '') : '<small>' + h(r.detalle) + '</small>') +
        (r.duplicado ? '<small>(ya registrado hace un momento)</small>' : '') + '</div>');
    }).catch(function (x) {
      sonar(false);
      if (/sesi[oó]n/i.test(x.message)) {
        st.sesion = ''; guardar('vb_ext', '');
        mostrar('vLogin', true); $('#msgLogin').textContent = x.message; return;
      }
      pintar('ERROR', '<div class="ph">✖</div><div><div class="est">ERROR</div><small>' + h(x.message) + '</small></div>');
    }).then(function () { $('#spin').classList.add('oculto'); });
  }
  function pintar(clase, html) {
    var r = $('#res');
    r.className = clase; r.innerHTML = html;
    clearTimeout(st.ocultarRes);
    st.ocultarRes = setTimeout(function () { r.classList.add('oculto'); }, 4500);
  }
  $('#res').onclick = function () { $('#res').classList.add('oculto'); };
  $('#fMan').onsubmit = function (e) {
    e.preventDefault();
    var v = $('#txt').value.trim();
    if (v) { $('#txt').value = ''; $('#txt').blur(); st.ultimo = ''; recibir(v); }
  };

  /* ---------- Arranque ---------- */
  // Si se abrió desde un enlace con #app=URL (por ejemplo, el botón de la app), se guarda la URL
  var m = location.hash.match(/app=([^&]+)/);
  if (m) {
    var u = decodeURIComponent(m[1]).split('?')[0];
    if (RE_URL.test(u)) { st.url = u; guardar('vb_app', u); }
    history.replaceState(null, '', location.pathname);
  }
  mostrar(st.url ? 'vInicio' : 'vConfig', true);
})();
