// news-btn.js — botón "Noticias": abre tu periódico en esta misma ventana.
// (Antes pedía otra pestaña; con Row instalada como app esa pestaña puede no
// abrir, o abrir detrás, y parece que el botón no hace nada.)
// El enlace vive en los ajustes de Row (newsUrl), nunca en este código.
// Uso: <a data-news class="news-btn">Noticias</a>
(function () {
  'use strict';
  function good(u) { try { return new URL(u).protocol === 'https:' ? u : ''; } catch (e) { return ''; } }
  function saved() { try { return good(DayLib.loadProfile().newsUrl || ''); } catch (e) { return ''; } }
  var url = saved();
  function paint() {
    document.querySelectorAll('a[data-news]').forEach(function (a) {
      var h = url || 'main.html#ajustes'; // sin enlace: lleva a donde se pone
      if (a.getAttribute('href') === h) return;
      a.setAttribute('href', h); a.removeAttribute('target');
    });
  }
  // Si a los 4 s seguimos aquí, no abrió: se ofrece copiar el enlace.
  var timer = null;
  function stuck() {
    if (document.hidden || document.querySelector('.news-stuck')) return;
    var d = document.createElement('div'), b = document.createElement('button');
    d.className = 'news-stuck'; d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:890;display:flex;align-items:center;gap:12px;box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px);padding:10px 10px 10px 16px;border-radius:18px;background:#1d1a14;border:1px solid rgba(243,200,75,.35);color:#f3efe6;font:500 14px/1.35 Inter,sans-serif';
    d.appendChild(document.createTextNode('¿No abrió Noticias?'));
    b.type = 'button'; b.textContent = 'Copiar enlace';
    b.style.cssText = 'flex:none;min-height:40px;padding:0 14px;border:0;border-radius:12px;background:#f3c84b;color:#17130a;font:700 14px Inter,sans-serif;cursor:pointer';
    b.onclick = function () { Promise.resolve().then(function () { return navigator.clipboard.writeText(url); }).then(function () { b.textContent = 'Copiado: pégalo en Safari o Chrome'; }, function () { b.textContent = 'No se pudo copiar'; }); };
    d.appendChild(b); document.body.appendChild(d); setTimeout(function () { d.remove(); }, 12000);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-news]');
    if (!a || !url || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    clearTimeout(timer); timer = setTimeout(stuck, 4000);
  });
  window.addEventListener('pagehide', function () { clearTimeout(timer); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) clearTimeout(timer); });
  document.addEventListener('DOMContentLoaded', function () {
    paint();
    new MutationObserver(paint).observe(document.body, { childList: true, subtree: true });
    var s = ''; try { s = localStorage.getItem('dashboard:secret') || ''; } catch (e) {}
    if (!s) return;
    fetch('/api/sync-state?resource=general-settings', { headers: { 'x-dashboard-secret': s } }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.settings) return;
      var n = good(j.settings.newsUrl || '');
      if (n === url) return;
      url = n; paint();
      try { DayLib.saveProfile(Object.assign({}, DayLib.loadProfile(), { newsUrl: n })); } catch (e) {}
    }).catch(function () {});
  });
})();
