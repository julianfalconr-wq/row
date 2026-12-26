// news-btn.js — botón "Noticias": abre tu periódico en otra pestaña.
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
      a.setAttribute('href', h);
      if (url) { a.target = '_blank'; a.rel = 'noopener'; } else a.removeAttribute('target');
    });
  }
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
