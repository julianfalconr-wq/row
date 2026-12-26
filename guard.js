// guard.js — se carga primero en cada página.
// 1) Si un dato guardado en el navegador está dañado (texto que no es JSON o
//    de otro tipo), lo aparta en "<clave>:roto" para que la página abra y
//    sync.js vuelva a bajar la copia buena de la nube.
// 2) Ninguna lectura a /api/ se queda "Cargando…" para siempre.
(function () {
  'use strict';
  var ARR = ['po_coach_weights', 'po_coach_photos', 'po_coach_runs', 'po_coach_activities', 'po_coach_skipped_whoop_v1', 'po_coach_skipped_garmin_v1', 'po_coach_dup_decisions_v1',
    'foodscan_history_v1', 'nw:bank', 'nw:stocks', 'nw:crypto', 'nw:other', 'nw:activity', 'nw:history', 'subs', 'wishlist', 'incoming_orders'];
  // clave -> campo que tiene que existir ('' = basta con que sea un objeto)
  var OBJ = { po_coach_v1: '', po_water_v1: '', po_coach_workout_done: '', whoop_tokens_v1: '', po_coach_weekly_plan_v1: '', po_coach_today_recommendation_v1: '', po_coach_plan_cache_v1: 'id' };
  function good(k, v) {
    if (ARR.indexOf(k) !== -1) return Array.isArray(v);
    return !!v && typeof v === 'object' && !Array.isArray(v) && (!OBJ[k] || v[OBJ[k]] != null);
  }
  try {
    var metas = Object.keys(localStorage).filter(function (k) { return k.indexOf('__sync_meta_v1:') === 0; });
    ARR.concat(Object.keys(OBJ)).forEach(function (k) {
      var raw = localStorage.getItem(k), v;
      if (raw == null) return;
      try { v = JSON.parse(raw); } catch (e) { v = undefined; }
      if (good(k, v)) return;
      if (raw !== 'null' && raw.length < 200000) { try { localStorage.setItem(k + ':roto', raw); } catch (e) {} }
      localStorage.removeItem(k);
      // sin marca local, la copia de la nube gana
      metas.forEach(function (m) {
        try { var o = JSON.parse(localStorage.getItem(m)); if (o && o[k]) { delete o[k]; localStorage.setItem(m, JSON.stringify(o)); } } catch (e) {}
      });
    });
  } catch (e) {}

  // 3) Si el servidor no responde, lo dice: un cero en pantalla no es lo mismo
  //    que "no pude leer".
  var bar = null, down = {};
  function show(msg, btn, go, fixed) {
    if (bar || !document.body) return;
    bar = document.createElement('div');
    bar.className = 'row-net'; bar.fixed = !!fixed; bar.setAttribute('role', 'status');
    var t = document.createElement('span'), b = document.createElement('button');
    t.textContent = msg; b.type = 'button'; b.textContent = btn; b.onclick = go;
    bar.appendChild(t); bar.appendChild(b); document.body.appendChild(bar);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (bar) bar.classList.add('on'); }); });
  }
  function hide() { if (bar) { bar.remove(); bar = null; } }
  function reload() { location.reload(); }
  function kind(url) { return (url.match(/resource=([\w-]+)/) || [])[1] || url.replace(/^https?:\/\/[^/]+/, '').split('?')[0]; }
  function mark(url, bad) {
    var k = kind(url);
    if (!bad) { delete down[k]; if (bar && !bar.fixed && !Object.keys(down).length) hide(); return; }
    down[k] = 1;
    // WHOOP, Garmin y calendario avisan en su propia tarjeta
    if (/whoop|garmin|intervals|google|calendar|cronometer/.test(k)) { delete down[k]; return; }
    show(navigator.onLine === false ? 'Sin internet. Lo que ves puede estar incompleto.' : 'El servidor no respondió. Lo que ves puede estar incompleto.', 'Reintentar', reload);
  }
  window.addEventListener('online', function () { var a = document.activeElement; if (bar && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) reload(); });
  document.addEventListener('DOMContentLoaded', function () {
    var st = document.createElement('style');
    st.textContent = '.row-net{position:fixed;left:50%;bottom:calc(76px + env(safe-area-inset-bottom,0px));transform:translate(-50%,24px);opacity:0;z-index:900;display:flex;align-items:center;gap:12px;box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px);padding:10px 10px 10px 16px;border-radius:18px;background:#1d1a14;border:1px solid rgba(243,200,75,.35);color:#f3efe6;font:500 14px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.5);transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .25s}.row-net.on{transform:translate(-50%,0);opacity:1}.row-net button{flex:none;min-height:40px;padding:0 14px;border:0;border-radius:12px;background:#f3c84b;color:#17130a;font:700 14px/1 inherit;font-family:inherit;cursor:pointer}@media(min-width:901px){.row-net{bottom:24px}}@media(prefers-reduced-motion:reduce){.row-net{transition:none}}';
    document.head.appendChild(st);
    var sec = ''; try { sec = localStorage.getItem('dashboard:secret'); } catch (e) {}
    if (!sec && !/cronometer|index|template/.test(location.pathname)) show('Falta la clave de Row en este navegador: no puedo leer tus datos.', 'Ponerla', function () { location.href = 'cronometer.html'; }, true);
  });

  // 4) App que se quedó abierta de un día para otro: sin esto, lo que marques en
  //    la mañana se guardaría en el día de ayer.
  function today() {
    try { if (window.DayLib && DayLib.effectiveDateKey) return DayLib.effectiveDateKey(); } catch (e) {}
    return new Date(Date.now() - 3 * 36e5).toDateString();
  }
  var born = null;
  window.addEventListener('load', function () { born = today(); });
  function checkDay() {
    if (!born || document.hidden || today() === born) return;
    var a = document.activeElement;
    if (a && /INPUT|TEXTAREA/.test(a.tagName) && a.value && a.type !== 'range') return; // está escribiendo
    born = null; location.reload();
  }
  document.addEventListener('visibilitychange', checkDay);
  window.addEventListener('focus', checkDay);
  window.addEventListener('pageshow', checkDay);
  setInterval(checkDay, 30000);

  var real = window.fetch;
  if (typeof real !== 'function' || typeof AbortController !== 'function') return;
  window.addEventListener('pagehide', function () { mark = function () {}; });
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '', m = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    if (m !== 'GET' || (init && init.signal) || !/^(https?:\/\/[^/]+)?\/api\//.test(url)) return real.apply(window, arguments);
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, /cronometer|whoop|garmin|intervals|calendar|google/.test(url) ? 22000 : 13000);
    return real.call(window, input, Object.assign({}, init, { signal: c.signal })).then(function (r) {
      clearTimeout(t); mark(url, r.status >= 500 || (r.ok && !/json/.test(r.headers.get('content-type') || ''))); return r;
    }, function (e) { clearTimeout(t); mark(url, true); throw e; });
  };
})();
