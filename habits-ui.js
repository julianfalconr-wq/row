/* habits-ui.js — tarjeta de hábitos, la misma en Resumen y en la página Hábitos.
   window.HabitsUI.mount(host, { date, tabs, link, onChange }) -> { setDate, setConfig, patch, entries }
   - Responde al instante: pinta primero y guarda después (relee el día y cambia
     solo lo tocado, para no pisar datos de otra pantalla).
   - Los mosaicos no se vuelven a dibujar: solo cambian variables CSS, por eso
     todo (llenado, anillo, palomita, números) se mueve de un estado al otro.
   - La entrada corre cuando la tarjeta se ve, no antes. */
(function () {
  'use strict';
  if (window.HabitsUI) return;
  var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- datos ----------
  function secret() { try { return localStorage.getItem('dashboard:secret') || ''; } catch (e) { return ''; } }
  function api(q, body, keepalive) {
    var o = { headers: { 'x-dashboard-secret': secret() }, cache: 'no-store' };
    if (body) { o.method = 'POST'; o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    if (keepalive) o.keepalive = true;
    return fetch('/api/sync-state?' + q, o).then(function (r) {
      return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error((j && j.error) || 'api'); return j; });
    });
  }
  function addDay(key, n) { var d = new Date(key + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function monday(key) { var w = new Date(key + 'T12:00:00Z').getUTCDay(); return addDay(key, w === 0 ? -6 : 1 - w); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function es(s) { return window.rowEs ? window.rowEs(s) : s; }

  function isAuto(h) { return !!(h.advanced && h.advanced.autoThreshold); }
  function isQuit(h) { return h.buildOrQuit === 'quit' || !!(h.advanced && (h.advanced.zeroTolerance || h.advanced.weeklyCap)); }
  function goalOf(h) { return Math.max(1, Number(h.dailyGoal) || 1); }
  function val(e) { return e && e.na !== true ? Number(e.value) || 0 : 0; }

  // ---------- números que ruedan ----------
  function tween(el, to, ms) {
    var from = el.__v || 0; el.__v = to;
    if (el.__raf) cancelAnimationFrame(el.__raf);
    if (still || from === to) { el.textContent = Math.round(to); return; }
    var t0 = null;
    el.__raf = requestAnimationFrame(function step(now) {
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / ms), k = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(from + (to - from) * k);
      if (p < 1) el.__raf = requestAnimationFrame(step);
    });
  }
  // Cambia un texto corto con un giro vertical (sube si crece, baja si baja).
  function roll(el, txt, up) {
    if (el.__t === txt) return;
    var first = el.__t === undefined; el.__t = txt;
    if (first || still) { el.innerHTML = '<span>' + esc(txt) + '</span>'; return; }
    el.querySelectorAll('.out').forEach(function (o) { o.remove(); });
    var old = el.firstElementChild, neu = document.createElement('span');
    neu.textContent = txt; neu.className = up ? 'inUp' : 'inDown';
    if (old) { old.className = 'out ' + (up ? 'outUp' : 'outDown'); old.addEventListener('animationend', function () { old.remove(); }); }
    el.appendChild(neu);
  }

  var SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle class="tr" cx="16" cy="16" r="13"/><circle class="pr" cx="16" cy="16" r="13" pathLength="1"/><path class="ok" pathLength="1" d="M10.4 16.6l3.9 3.9 7.4-8.3"/><path class="no" pathLength="1" d="M11.5 11.5l9 9M20.5 11.5l-9 9"/></svg>';

  function mount(host, opt) {
    opt = opt || {};
    var cfg = null, days = {}, loaded = {}, sleep = {}, date = opt.date || DayLib.effectiveDateKey();
    var tiles = {}, seen = false, ops = {}, timer = null, saving = null;

    host.classList.add('hx', 'no-mag');
    host.innerHTML =
      '<div class="hx-top"><div class="hx-ttl">Hábitos</div>' +
      (opt.tabs ? '<div class="hx-tabs" role="tablist"><i></i><button type="button" role="tab" data-off="1">Ayer</button><button type="button" role="tab" data-off="0">Hoy</button></div>' : '') +
      '<div class="hx-score"><b class="hx-pts">0</b><span>pts</span></div></div>' +
      '<div class="hx-bar"><i></i></div>' +
      '<div class="hx-meta"><span><b class="hx-done">0</b> de <b class="hx-total">0</b> listos</span><span class="hx-msg" role="status"></span>' + (opt.link ? '<a href="habits.html">Ver constancia</a>' : '') + '</div>' +
      '<div class="hx-body"><div class="hx-grid">' + new Array(13).join('<div class="hx-sk"></div>') + '</div></div>';
    var $ = function (s) { return host.querySelector(s); };

    // ---------- estado de cada hábito ----------
    function autoOf(h) {
      var c = h.advanced.autoThreshold, d = c.source === 'whoop_sleep' ? sleep[date] : null;
      return d == null ? { available: false } : { available: true, value: d };
    }
    function view(h, scored) {
      var e = (days[date] || {})[h.id], v = val(e), g = goalOf(h), s = scored[h.id];
      if (isAuto(h)) {
        var a = autoOf(h), lim = Number(h.advanced.autoThreshold.value) || 0;
        if (!a.available) return { st: 'wait', p: 0, sub: 'esperando a WHOOP', num: '+' + h.points };
        var met = !!(s && s.earnedPts > 0);
        return { st: met ? 'keep' : 'miss', p: Math.min(1, a.value / (lim || 100)), sub: Math.round(a.value) + ' % · meta ' + lim + ' %', num: met ? '+' + h.points : '+0', ok: met };
      }
      if (e && e.na === true) return { st: 'na', p: 0, sub: 'no aplica', num: '', na: true };
      if (isQuit(h)) {
        if (v <= 0) return { st: 'keep', p: 1, sub: 'vas bien', num: '+' + h.points, ok: true };
        var lost = h.points - ((s && s.earnedPts) || 0);
        return { st: 'fail', p: 1, sub: lost > 0 ? 'lo hiciste' : 'permitido esta semana', num: lost > 0 ? '−' + lost : '0' };
      }
      return { st: v >= g ? 'done' : v > 0 ? 'part' : 'pend', p: Math.min(1, v / g), sub: g > 1 || v > 1 ? v + ' de ' + g + (v > g ? ' · extra' : '') : '', num: '+' + h.points, ok: v >= g, v: v, minus: g > 1 && v > 0 };
    }

    function build() {
      var a = [], b = [];
      cfg.habits.forEach(function (h) { (isAuto(h) || isQuit(h) ? b : a).push(h); });
      function tile(h) {
        return '<div class="hx-slot"><button type="button" class="hx-t" data-id="' + esc(h.id) + '"' + (isAuto(h) ? ' data-auto' : '') + '><span class="hx-fill"><i></i></span><span class="hx-ring">' + SVG + '</span>' +
          '<span class="hx-tx"><b><span>' + esc(h.name) + '</span></b><small></small></span><span class="hx-num"></span></button>' +
          (isAuto(h) || isQuit(h) || goalOf(h) < 2 ? '' : '<button type="button" class="hx-minus" data-minus="' + esc(h.id) + '" tabindex="-1">−</button>') + '</div>';
      }
      $('.hx-body').innerHTML =
        (a.length ? '<div class="hx-grid">' + a.map(tile).join('') + '</div>' : '') +
        (b.length ? '<div class="hx-sub"><b>Cuentan solos</b><span>toca un “Sin…” solo si lo hiciste</span></div><div class="hx-grid hx-few">' + b.map(tile).join('') + '</div>' : '') +
        '<div class="hx-tip">Mantén presionado un hábito si ese día no aplica.</div>';
      tiles = {};
      host.querySelectorAll('.hx-slot').forEach(function (n, i) {
        var t = n.querySelector('.hx-t'); n.style.setProperty('--i', i);
        tiles[t.dataset.id] = { el: t, slot: n, sub: n.querySelector('small'), num: n.querySelector('.hx-num') };
      });
    }

    function paint(tapped) {
      if (!cfg || !loaded[date]) return;
      host.querySelectorAll('.hx-tabs button').forEach(function (b) {
        var on = date === addDay(DayLib.effectiveDateKey(), -b.dataset.off);
        b.setAttribute('aria-selected', on);
        if (on) $('.hx-tabs').style.setProperty('--x', b.dataset.off === '1' ? 0 : 1);
      });
      if (!seen) return; // se pinta al entrar en pantalla
      var src = {}; cfg.habits.forEach(function (h) { if (isAuto(h)) src[h.advanced.autoThreshold.source] = autoOf(h); });
      var sc = ScoreLib.scoreManualHabitsForDate(cfg, days, date, monday(date), src), by = {}, pts = 0, done = 0, total = 0;
      sc.breakdown.forEach(function (x) { by[x.id] = x; });
      cfg.habits.forEach(function (h) {
        var w = view(h, by), t = tiles[h.id], q = isQuit(h), old = t.w;
        if (w.st !== 'na' && w.st !== 'wait') { total++; if (w.ok) done++; }
        pts += w.st === 'keep' && q ? h.points : (by[h.id] && by[h.id].earnedPts) || 0;
        t.el.dataset.st = w.st;
        t.el.style.setProperty('--p', w.p);
        t.slot.classList.toggle('minus', !!w.minus);
        var up = !old || (w.v || 0) >= (old.v || 0);
        if (old && old.p !== w.p) { t.el.classList.add('move'); clearTimeout(t.mt); t.mt = setTimeout(function () { t.el.classList.remove('move'); }, 900); }
        roll(t.sub, w.sub, up); roll(t.num, w.num, w.st !== 'fail');
        t.slot.classList.toggle('nosub', !w.sub);
        t.el.setAttribute('aria-label', es(h.name) + (w.sub ? ': ' + w.sub : w.ok ? ': hecho' : ': sin marcar'));
        if (tapped === h.id && old) {
          if (w.ok && !old.ok) { burst(t.el); if (!q) fly(t.el, '+' + h.points); }
          else if (w.st === 'fail') { t.el.classList.remove('shake'); void t.el.offsetWidth; t.el.classList.add('shake'); if (w.num !== '0') fly(t.el, w.num, true); }
        }
        t.w = w;
      });
      tween($('.hx-pts'), Math.round(pts), 900); tween($('.hx-done'), done, 700); $('.hx-total').textContent = total;
      $('.hx-bar').style.setProperty('--p', total ? done / total : 0);
      host.classList.toggle('full', total > 0 && done === total);
    }

    // ---------- detalles al tocar ----------
    function fly(el, txt, bad) {
      if (still) return;
      var n = document.createElement('span'); n.className = 'hx-fly' + (bad ? ' bad' : ''); n.textContent = txt;
      el.parentNode.appendChild(n); n.addEventListener('animationend', function () { n.remove(); });
    }
    function burst(el) {
      if (still) return;
      var r = el.querySelector('.hx-ring'), n = document.createElement('span'), h = ''; n.className = 'hx-burst';
      for (var i = 0; i < 10; i++) h += '<i style="--a:' + (i * 36 + 8) + 'deg;--r:' + (i % 2 ? 26 : 19) + 'px"></i>';
      n.innerHTML = h; r.appendChild(n); setTimeout(function () { n.remove(); }, 750);
    }
    function say(t, bad) { var m = $('.hx-msg'); m.textContent = t; m.classList.toggle('bad', !!bad); m.classList.toggle('on', !!t); clearTimeout(say.t); if (t && !bad) say.t = setTimeout(function () { m.classList.remove('on'); }, 1400); }

    // ---------- guardar en segundo plano ----------
    function put(id, entry) {
      var cur = Object.assign({}, days[date] || {});
      if (entry) cur[id] = entry; else delete cur[id];
      days[date] = cur; (ops[date] = ops[date] || {})[id] = entry || null;
      clearTimeout(timer); timer = setTimeout(flush, 450);
      if (opt.onChange) opt.onChange(date, cur);
    }
    function apply(entries, o) { Object.keys(o).forEach(function (k) { if (o[k]) entries[k] = o[k]; else delete entries[k]; }); return entries; }
    function flush() {
      if (saving) return;
      var key = Object.keys(ops)[0]; if (!key) return;
      var o = ops[key]; delete ops[key];
      function once() {
        return api('resource=daily-habits&date=' + key).then(function (j) {
          var e = apply(j.entries || {}, o);
          return api('resource=daily-habits', { resource: 'daily-habits', date: key, entries: e }).then(function () { return e; });
        });
      }
      saving = o;
      once().catch(function () { return new Promise(function (r) { setTimeout(r, 1200); }).then(once); }).then(function (e) {
        days[key] = apply(Object.assign({}, e), ops[key] || {}); say('Guardado');
      }).catch(function () {
        // no se pudo: vuelve a lo que hay en el servidor y lo dice
        say('No se guardó. Revisa tu conexión y vuelve a tocar.', true);
        return api('resource=daily-habits&date=' + key).then(function (j) { days[key] = apply(j.entries || {}, ops[key] || {}); }).catch(function () {}).then(function () { paint(); if (opt.onChange) opt.onChange(key, days[key] || {}); });
      }).then(function () { saving = null; if (Object.keys(ops).length) flush(); });
    }
    window.addEventListener('pagehide', function () {
      Object.keys(ops).forEach(function (k) { api('resource=daily-habits', { resource: 'daily-habits', date: k, entries: days[k] || {} }, true).catch(function () {}); }); ops = {};
    });

    // ---------- tocar ----------
    function find(id) { return cfg.habits.filter(function (h) { return h.id === id; })[0]; }
    function tap(id, d) {
      var h = find(id); if (!h || isAuto(h) || !loaded[date]) return;
      var e = (days[date] || {})[id], v = val(e), g = goalOf(h), nx;
      if (e && e.na === true) nx = null;
      else if (isQuit(h)) nx = v > 0 ? null : { value: 1 };
      else if (g < 2 && d > 0) nx = v > 0 ? null : { value: 1 };
      else { v = Math.min(g + 9, v + d); nx = v > 0 ? { value: v } : null; }
      put(id, nx); paint(id);
    }
    var hold = null, held = false, px = 0, py = 0;
    host.addEventListener('pointerdown', function (ev) {
      var t = ev.target.closest('.hx-t'); held = false; if (!t || t.hasAttribute('data-auto')) return;
      px = ev.clientX; py = ev.clientY;
      hold = setTimeout(function () {
        held = true; var id = t.dataset.id, e = (days[date] || {})[id];
        put(id, e && e.na === true ? null : { na: true }); paint(id);
      }, 550);
    });
    function drop() { clearTimeout(hold); }
    host.addEventListener('pointermove', function (ev) { if (Math.abs(ev.clientX - px) + Math.abs(ev.clientY - py) > 12) drop(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { host.addEventListener(n, drop); });
    host.addEventListener('contextmenu', function (ev) { if (ev.target.closest('.hx-t')) ev.preventDefault(); });
    host.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b || !cfg) return;
      if (held) { held = false; return; }
      if (b.dataset.off) setDate(addDay(DayLib.effectiveDateKey(), -b.dataset.off));
      else if (b.dataset.minus) tap(b.dataset.minus, -1);
      else if (b.dataset.id) tap(b.dataset.id, 1);
    });

    // ---------- cargar ----------
    function loadDay(key) {
      if (loaded[key]) return Promise.resolve();
      var from = monday(key);
      return api('resource=daily-habits&from=' + from + '&to=' + key).then(function (j) {
        (j.days || []).forEach(function (r) { if (!loaded[r.date]) days[r.date] = r.entries || {}; });
        for (var k = from; k <= key; k = addDay(k, 1)) loaded[k] = true;
      });
    }
    function loadSleep(key) {
      if (sleep[key] !== undefined || !cfg || !cfg.habits.some(isAuto)) return;
      sleep[key] = null;
      api('resource=whoop-days&from=' + addDay(key, -1) + '&to=' + addDay(key, 1)).then(function (j) {
        Object.keys(j.days || {}).forEach(function (k) { var p = j.days[k].sleepPerformancePct; if (p != null) sleep[k] = p; });
        paint();
      }).catch(function () { delete sleep[key]; });
    }
    function fail() { $('.hx-body').innerHTML = '<div class="hx-err">No pude leer tus hábitos. Recarga la página.</div>'; }
    function setDate(key) { date = key; return loadDay(key).then(function () { if (date === key) { paint(); loadSleep(key); } }).catch(fail); }
    function setConfig(c) { cfg = { habits: c.habits.map(ScoreLib.normalizeHabit) }; build(); paint(); loadSleep(date); }

    var first = date;
    Promise.all([opt.config ? Promise.resolve({ config: opt.config }) : api('resource=habit-config'), loadDay(date)]).then(function (r) {
      var c = r[0].config; if (!c || !Array.isArray(c.habits) || !c.habits.length) c = ScoreLib.defaultHabitConfig();
      setConfig(c);
      if (opt.tabs && first !== DayLib.effectiveDateKey()) loadDay(DayLib.effectiveDateKey()).catch(function () {});
    }).catch(fail);

    function enter() { if (seen) return; seen = true; host.classList.add('in'); requestAnimationFrame(function () { requestAnimationFrame(function () { paint(); }); }); }
    if ('IntersectionObserver' in window && !still) {
      var io = new IntersectionObserver(function (en) {
        if (en.some(function (x) { return x.isIntersecting; }) && cfg && loaded[date]) { io.disconnect(); enter(); }
      }, { rootMargin: '0px 0px -18% 0px' });
      // vuelve a observar cuando ya hay datos: si la tarjeta ya se veía, entra entonces
      var wait = setInterval(function () { if (cfg && loaded[date]) { clearInterval(wait); io.observe($('.hx-body')); } }, 60);
    } else enter();

    return {
      setDate: setDate, setConfig: setConfig,
      patch: function (id, v) { put(id, v); },
      entries: function (k) { return days[k || date] || {}; }
    };
  }

  window.HabitsUI = { mount: mount, isQuit: isQuit, isAuto: isAuto };
})();
