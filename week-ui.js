/* week-ui.js — resumen semanal dentro de Resumen. window.WeekUI.mount(host).
   Los datos vienen de /api/sync-state?resource=week-review (sin IA); aquí se
   decide qué decir con reglas simples y a la vista. */
(function () {
  'use strict';
  if (window.WeekUI) return;
  var D = { run: ['Correr', '#f08a3c'], bike: ['Bici', '#F2C94C'], swim: ['Nado', '#5BC8F5'], strength: ['Fuerza', '#C9A7FF'], other: ['Otro', '#8d877b'] };
  var DL = ['L', 'M', 'M', 'J', 'V', 'S', 'D'], DN = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dm(k) { return +k.slice(8) + ' ' + MES[+k.slice(5, 7) - 1]; }
  function h1(m) { return Math.round(m / 6) / 10; }
  function n(v, dec) { return '<span data-count="' + v + '"' + (dec ? ' data-dec="' + dec + '"' : '') + '>' + v + '</span>'; }
  function zone(p) { return p == null ? 'rgba(255,255,255,.2)' : p >= 67 ? '#7BE0A8' : p >= 34 ? '#F2C94C' : '#FF6B6B'; }
  function pl(x, a, b) { return x + ' ' + (x === 1 ? a : b); }

  // ---------- qué decir ----------
  function read(w) {
    var t = w.totals, p = w.prev, past = w.days.filter(function (d) { return !d.future; }), P = w.plan;
    var closed = past.filter(function (d) { return !d.today; }), due = 0, doneDue = 0, all = 0;
    ['run', 'bike', 'swim', 'strength'].forEach(function (k) { all += P[k].sessions; doneDue += P[k].doneSessions; });
    closed.forEach(function (d) { due += d.planned.length; });
    var sick = past.filter(function (d) { return d.sick || (d.recovery != null && d.recovery < 15); });
    var recs = past.filter(function (d) { return d.recovery != null; }), low = recs.slice().sort(function (a, b) { return a.recovery - b.recovery; })[0], last = recs[recs.length - 1];
    var name = function (d) { return DN[w.days.indexOf(d)].toLowerCase(); };
    var garminOk = w.missing.indexOf('garmin') < 0, whoopOk = w.missing.indexOf('whoop') < 0, facts = [], head, next;

    if (!past.length) head = 'La semana apenas empieza';
    else if (sick.length) head = 'Semana de enfermedad: parar era lo correcto';
    else if (!garminOk) head = 'Garmin no respondió: falta tu entreno';
    else if (!due) head = 'La semana apenas empieza';
    else if (t.sessions >= due) head = 'Vas al día con el plan';
    else if (t.sessions >= due * .6) head = 'Cumpliste la mayor parte';
    else if (t.sessions) head = 'Entrenaste menos de lo planeado';
    else head = 'Sin entrenos registrados';

    if (garminOk && sick.length && due > t.sessions) facts.push('Se quedaron ' + pl(due - t.sessions, 'sesión', 'sesiones') + ' sin hacer. No las repongas: el cuerpo no guarda deudas.');
    else if (garminOk && due) facts.push(pl(t.sessions, 'sesión hecha', 'sesiones hechas') + ' de ' + due + ' que tocaban' + (w.partial ? ' hasta ayer' : '') + '.');
    if (low && last && low !== last && last.recovery - low.recovery >= 25) facts.push('Tu recuperación bajó a ' + low.recovery + ' % el ' + name(low) + (w.partial ? ' y ya va en ' : ' y cerró en ') + last.recovery + ' %.');
    else if (low && last && low === last && recs.length > 1) facts.push('Tu recuperación más baja fue la última: ' + low.recovery + ' %.');
    var sl = past.filter(function (d) { return d.sleepH != null; }).sort(function (a, b) { return a.sleepH - b.sleepH; });
    if (sl.length && sl[0].sleepH < 6.5) facts.push('La noche más corta: ' + sl[0].sleepH + ' h, la del ' + name(sl[0]) + '.');
    if (w.habits.loggedDays < past.length) facts.push('Marcaste hábitos ' + pl(w.habits.loggedDays, 'día', 'días') + ' de ' + past.length + '.');

    var recentSick = sick.length && w.days.indexOf(sick[sick.length - 1]) >= past.length - 4;
    if (recentSick) next = ['Vuelve suave', 'Dos o tres días fáciles, a ritmo de plática. Mete intensidad cuando lleves dos mañanas seguidas en verde y sin síntomas.'];
    else if (last && last.recovery < 34) next = ['Descarga', 'Tu última recuperación está en rojo. Cambia lo próximo intenso por algo suave o descanso.'];
    else if (t.sleepH != null && t.sleepH < 7.5) next = ['Duerme más', 'Promedias ' + t.sleepH + ' h y a tu edad se recomiendan de 8 a 10. Acuéstate ' + Math.min(60, Math.ceil((8 - t.sleepH) * 60 / 15) * 15) + ' min antes.'];
    else if (p.km.run >= 8 && t.km.run > p.km.run * 1.3) next = ['No subas más corriendo', 'Pasaste de ' + p.km.run + ' a ' + t.km.run + ' km. Repite el volumen una semana antes de subir otra vez.'];
    else if (garminOk && due >= 3 && t.sessions < due * .6) next = ['Protege tres sesiones', 'Elige una de correr, una de bici y una de nado, y ponles hora. Lo demás es extra.'];
    else if (w.habits.loggedDays < Math.min(4, past.length)) next = ['Marca tus hábitos en la noche', 'Con menos de 4 días no se puede ver qué te funciona.'];
    else if (t.foodDays < Math.min(3, past.length)) next = ['Registra lo que comes', 'Llevas ' + pl(t.foodDays, 'día', 'días') + '. Con 3 ya se ve si te alcanza para entrenar.'];
    else next = ['Repite lo de esta semana', 'Vas constante. No agregues volumen e intensidad a la vez.'];
    return { head: head, facts: facts.slice(0, 3), next: next, due: due, all: all, garminOk: garminOk, whoopOk: whoopOk };
  }

  function delta(cur, prev, unit, dec) {
    if (cur == null || prev == null) return '';
    var d = Math.round((cur - prev) * 10) / 10;
    if (!d) return 'igual que la pasada';
    return (d > 0 ? '+' : '−') + Math.abs(d).toFixed(dec || 0) + (unit || '') + ' vs. la pasada';
  }

  function render(host, w, sel) {
    var t = w.totals, p = w.prev, r = read(w), past = w.days.filter(function (d) { return !d.future; });
    function stat(l, v, u, s) { return '<div class="rs-card rs-stat"><div class="l">' + l + '</div>' + (v == null ? '<div class="rs-none" style="margin-top:14px">' + (s || 'Sin registro') + '</div>' : '<div class="v">' + v + (u ? '<small>' + u + '</small>' : '') + '</div><div class="s">' + (s || '') + '</div>') + '</div>'; }
    var h = '<div class="wk-nav"><button type="button" data-w="-1" aria-label="Semana anterior">‹</button><b>' + dm(w.from) + ' – ' + dm(w.to) + '</b><button type="button" data-w="1" aria-label="Semana siguiente"' + (w.partial || w.today <= w.to ? ' disabled' : '') + '>›</button>' + (w.partial ? '<span>en curso</span>' : '') + '</div>';
    if (w.missing.length) h += '<p class="rs-note warn">No respondió: ' + esc(w.missing.join(', ')) + '. Lo que depende de eso no se muestra o está incompleto.</p>';
    h += '<div class="rs-row wk-lead"><div class="rs-sec"><div class="rs-bar"></div><div class="rs-card"><h2>' + esc(r.head) + '</h2><ul>' + r.facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div></div>' +
      '<div class="rs-ojo wk-next"><small>' + (w.partial ? 'Lo que sigue' : 'Lección para la siguiente') + '</small><b>' + esc(r.next[0]) + '</b><p>' + esc(r.next[1]) + '</p></div></div>';
    h += '<div class="rs-row rs-stats">' +
      stat('Entreno', r.garminOk ? n(h1(t.minutes), 1) : null, 'h', r.garminOk ? delta(h1(t.minutes), h1(p.minutes), ' h', 1) : 'Garmin no respondió') +
      stat('Sesiones', r.garminOk ? n(t.sessions) : null, 'de ' + r.all, r.garminOk ? 'planeadas en la semana' : 'Garmin no respondió') +
      stat('Recuperación', t.recovery == null ? null : n(t.recovery), '%', delta(t.recovery, p.recovery, ' pts')) +
      stat('Sueño', t.sleepH == null ? null : n(t.sleepH, 1), 'h', delta(t.sleepH, p.sleepH, ' h', 1)) +
      (w.habits.loggedDays < 3 ? stat('Hábitos', n(w.habits.loggedDays), 'de ' + past.length, 'días marcados') : stat('Hábitos', n(w.habits.pct), '%', 'en ' + w.habits.loggedDays + ' días marcados')) + '</div>';

    // día por día
    h += '<div class="rs-row"><div class="rs-sec"><div class="rs-bar"></div><div class="rs-card"><div class="rs-h">Día por día <span>recuperación y entreno</span></div><div class="wk-days" role="tablist">' + w.days.map(function (d, i) {
      var c = zone(d.recovery), done = d.done.filter(function (a) { return a.d !== 'other'; }).map(function (a) { return a.d; }), left = done.slice();
      var dots = done.map(function (k) { return '<i style="background:' + D[k][1] + '"></i>'; }).join('') + d.planned.filter(function (q) { var j = left.indexOf(q.d); if (j >= 0) { left.splice(j, 1); return false; } return true; }).map(function (q) { var y = D[q.d] || D.other; return '<i class="o" style="border-color:' + y[1] + '"></i>'; }).join('');
      return '<button type="button" role="tab" data-d="' + i + '" class="' + (d.future ? 'fut' : '') + (d.today ? ' now' : '') + '" aria-label="' + DN[i] + '"><em>' + DL[i] + '</em><span class="wk-ring" style="--p:' + (d.recovery || 0) / 100 + ';--c:' + c + '"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle class="p" cx="24" cy="24" r="20" pathLength="1"/></svg><b>' + (d.recovery != null ? d.recovery : d.future ? '' : '—') + '</b></span><small>' + (d.sleepH != null ? d.sleepH + ' h' : '&nbsp;') + '</small><span class="wk-dots">' + dots + '</span></button>';
    }).join('') + '<u></u></div><div class="wk-detail" aria-live="polite"></div><div class="wk-key"><span><i style="background:#cfcabd"></i>hecho</span><span><i class="o" style="border-color:#cfcabd"></i>planeado</span>' + ['run', 'bike', 'swim', 'strength'].map(function (k) { return '<span style="color:' + D[k][1] + '">' + D[k][0] + '</span>'; }).join('') + '</div></div></div></div>';

    // plan contra hecho + hábitos
    h += '<div class="rs-row wk-two"><div class="rs-sec"><div class="rs-bar"></div><div class="rs-card"><div class="rs-h">Hecho y planeado <span>según tu plan actual</span></div>' + (r.garminOk ? ['run', 'bike', 'swim', 'strength'].map(function (k) {
      var q = w.plan[k], ses = k === 'strength' || !q.km, a = ses ? q.doneSessions : t.km[k], b = ses ? q.sessions : q.km;
      if (!a && !b) return '';
      return '<div class="wk-pl" style="--c:' + D[k][1] + ';--p:' + (b ? Math.min(1, a / b) : 1) + '"><div><b>' + D[k][0] + '</b><span>' + (b ? '<strong>' + a + '</strong> de ' + b : '<strong>' + a + '</strong>') + (ses ? ' ses.' : ' km') + '</span></div><div class="wk-tr"><i></i></div></div>';
    }).join('') || '<div class="rs-none">No hay plan ni entrenos.</div>' : '<div class="rs-none">Garmin no respondió.</div>') + '</div></div>';
    var hl = w.habits.list.filter(function (x) { return x.of; }), rate = function (x) { return x.done / x.of; };
    var top = hl.slice().sort(function (a, b) { return rate(b) - rate(a) || b.done - a.done; }).filter(function (x) { return rate(x) >= .6; }).slice(0, 3), bad = hl.slice().sort(function (a, b) { return rate(a) - rate(b); }).filter(function (x) { return rate(x) < .6 && top.indexOf(x) < 0; }).slice(0, 3);
    function hab(x) { return '<div class="wk-hb"><b>' + esc(x.name) + '</b><span>' + x.cells.map(function (c, i) { return '<i class="' + (c || 'nil') + '" style="--i:' + i + '"></i>'; }).join('') + '</span><em>' + x.done + '/' + x.of + '</em></div>'; }
    h += '<div class="rs-sec"><div class="rs-bar"></div><div class="rs-card"><div class="rs-h">Hábitos <span>' + pl(w.habits.loggedDays, 'día marcado', 'días marcados') + '</span></div>' +
      (w.habits.loggedDays < 3 ? '<div class="rs-none">Con ' + pl(w.habits.loggedDays, 'día marcado', 'días marcados') + ' todavía no se puede decir cuáles van bien. Marca al menos 3.</div>' : (top.length ? '<div class="wk-sub">Más firmes</div>' + top.map(hab).join('') : '') + (bad.length ? '<div class="wk-sub">Se te están cayendo</div>' + bad.map(hab).join('') : '')) +
      '<div class="rs-h" style="margin:18px 0 8px">Comida</div><div class="rs-none">' + (t.foodDays ? 'Registraste ' + pl(t.foodDays, 'día', 'días') + ': en promedio <b>' + t.kcal + ' kcal</b> y <b>' + t.proteinG + ' g</b> de proteína.' : 'Nada registrado en Cronometer esta semana.') + '</div></div></div></div>';
    host.innerHTML = h;

    function pick(i, quiet) {
      var d = w.days[i], b = host.querySelectorAll('.wk-days button'), box = host.querySelector('.wk-detail');
      b.forEach(function (x, j) { x.setAttribute('aria-selected', j === i); });
      host.querySelector('.wk-days').style.setProperty('--x', i);
      var did = d.done.map(function (a) { return D[a.d][0] + (a.km ? ' ' + a.km + ' km' : '') + (a.min ? ' · ' + a.min + ' min' : ''); }), pln = d.planned.map(function (q) { return (D[q.d] || D.other)[0] + (q.km ? ' ' + q.km + ' km' : ''); });
      var rows = [];
      if (!d.future) rows.push(['Hiciste', did.join(', ') || (d.sick ? 'Descanso por enfermedad' : 'Nada registrado')]);
      rows.push([d.future ? 'Toca' : 'Tocaba', pln.join(', ') || 'Descanso']);
      if (d.sleepH != null) rows.push(['Sueño', d.sleepH + ' h' + (d.sleepPct != null ? ' · ' + d.sleepPct + ' %' : '')]);
      if (d.strain != null) rows.push(['Strain', d.strain]);
      if (d.score != null) rows.push(['Calificación', d.score]);
      box.innerHTML = '<div class="' + (quiet ? '' : 'in') + '"><b>' + DN[i] + ' ' + dm(d.date) + '</b>' + rows.map(function (x) { return '<span><small>' + x[0] + '</small>' + esc(x[1]) + '</span>'; }).join('') + '</div>';
    }
    var start = sel != null ? sel : Math.max(0, past.length - 1); pick(start, true);
    host.querySelector('.wk-days').onclick = function (e) { var b = e.target.closest('button[data-d]'); if (b) pick(+b.dataset.d); };
  }

  function mount(host) {
    var week = null, seq = 0;
    function load() {
      var my = ++seq, q = '/api/sync-state?resource=week-review' + (week ? '&week=' + week : '');
      if (!host.firstChild) host.innerHTML = '<div class="rs-card"><div class="rs-empty">Cargando semana…</div></div>';
      host.classList.add('wk-busy');
      V.swr('week-' + (week || 'now-' + V.mondayOf(V.dayKey())), function () {
        return fetch(q, { headers: { 'x-dashboard-secret': V.secret() }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error('week'); if (j.week.missing.length) j.week.failed = true; return j.week; });
      }, function (w) { if (my !== seq) return; host.classList.remove('wk-busy'); render(host, w); host.__w = w; })
        .catch(function () { if (my === seq) { host.classList.remove('wk-busy'); host.innerHTML = '<div class="rs-card"><div class="rs-empty">No pude leer tu semana. Intenta de nuevo en un momento.</div></div>'; } })
        .then(function () { if (my === seq) host.classList.remove('wk-busy'); });
    }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-w]'); if (!b || b.disabled || !host.__w) return;
      week = V.addDays(host.__w.from, 7 * b.dataset.w); if (week >= V.mondayOf(V.dayKey())) week = null;
      load();
    });
    // El lunes la semana nueva está vacía: abre la que acaba de terminar.
    if (V.todayIdx() === 1) week = V.addDays(V.dayKey(), -7);
    load();
  }
  window.WeekUI = { mount: mount, read: read };
})();
