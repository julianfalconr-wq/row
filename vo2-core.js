/* vo2-core.js — shared data helpers for the redesigned pages (Hoy, Plan, Rendimiento, Recuperación).
   Read-only: only GETs. Secret / WHOOP token come from this origin's localStorage (never logged). */
(function () {
  'use strict';
  var TZ = 'America/Mexico_City';
  var V = window.V = {};
  V.RACE = { name: 'AsTri Ixtapa-Zihuatanejo', date: '2027-05-15', note: 'Triatlón sprint' };
  V.DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  V.DAYS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  V.DISC = { swim: ['Nado', 'waves', '#5BC8F5'], bike: ['Bici', 'bike', '#F2C94C'], run: ['Correr', 'footprints', '#7BE0A8'], strength: ['Fuerza', 'dumbbell', '#C9A7FF'], rest: ['Descanso', 'moon', '#8A8A93'] };
  V.KIND = { easy: 'fácil', interval: 'intervalos', long: 'largo', technique: 'técnica', pace: 'ritmo', brick: 'combinado', fullbody: 'full body', auto: '', push: 'push', pull: 'pull', legs: 'legs', explosive: 'explosive' };

  V.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  V.secret = function () { try { return localStorage.getItem('dashboard:secret') || ''; } catch (e) { return ''; } };
  V.dayKey = function (d) { return (d || new Date()).toLocaleDateString('en-CA', { timeZone: TZ }); };
  V.todayIdx = function () { return new Date(new Date().toLocaleString('en-US', { timeZone: TZ })).getDay(); };
  V.addDays = function (key, n) { var d = new Date(key + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  V.mondayOf = function (key) { var d = new Date(key + 'T12:00:00Z'), w = d.getUTCDay(); return V.addDays(key, w === 0 ? -6 : 1 - w); };
  V.daysToRace = function () { var n = new Date(V.dayKey() + 'T00:00:00Z'), t = new Date(V.RACE.date + 'T00:00:00Z'); return Math.max(0, Math.round((t - n) / 86400000)); };
  V.fmtH = function (min) { min = Math.round(min || 0); return Math.floor(min / 60) + '<small> h </small>' + String(min % 60).padStart(2, '0') + '<small> min</small>'; };
  V.greeting = function () { var h = +new Date().toLocaleString('en-US', { timeZone: TZ, hour: 'numeric', hour12: false }); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; };

  var _rh;
  V.rhythm = function () {
    if (_rh) return _rh;
    var s = V.secret();
    _rh = !s ? Promise.resolve(null) : fetch('/api/sync-state?resource=weekly-rhythm', { headers: { 'x-dashboard-secret': s } })
      .then(function (r) { return r.json(); }).then(function (j) { return (j && j.ok && j.rhythm) || null; }).catch(function () { return null; });
    return _rh;
  };

  // Pinta al instante lo último que se guardó en este navegador y vuelve a
  // pintar solo si lo nuevo cambió. Una lectura fallida no borra lo guardado.
  V.swr = function (key, get, paint) {
    var k = 'row:cache:' + key, old = null, had = false;
    try { old = localStorage.getItem(k); } catch (e) {}
    if (old) { try { paint(JSON.parse(old)); had = true; } catch (e) { old = null; had = false; } }
    return get().then(function (d) {
      if (had && (d == null || d.failed)) return;
      var s = JSON.stringify(d);
      if (had && s === old) return;
      paint(d);
      if (d != null && !d.failed) try { localStorage.setItem(k, s); } catch (e) {}
    }, function (e) { if (!had) throw e; });
  };

  V.garmin = function (from, to) {
    var s = V.secret(); if (!s) return Promise.resolve(null);
    var chunks = [], a = from;
    while (a <= to) { var b = V.addDays(a, 30); if (b > to) b = to; chunks.push([a, b]); a = V.addDays(b, 1); }
    return Promise.all(chunks.map(function (c) {
      return fetch('/api/sync-state?resource=garmin-activities&from=' + c[0] + '&to=' + c[1], { headers: { 'x-dashboard-secret': s } })
        .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return j && j.activities ? j.activities : null; }).catch(function () { return null; });
    })).then(function (parts) { var out = [].concat.apply([], parts.filter(Boolean)); if (parts.some(function (p) { return !p; })) out.failed = true; return out; });
  };
  V.discOf = function (a) {
    var k = String(a.typeKey || a.sportName || '').toLowerCase();
    if (/swim/.test(k)) return 'swim'; if (/cycl|bik|ride/.test(k)) return 'bike'; if (/run|jog/.test(k)) return 'run'; if (/strength/.test(k)) return 'strength'; return 'other';
  };

  function tok() { try { var t = JSON.parse(localStorage.getItem('whoop_tokens_v1')); return t && t.access && (!t.expires || Date.now() < t.expires) ? t : null; } catch (e) { return null; } }
  // Si el token de WHOOP venció, lo renueva con el refresh token (mismo flujo que el panel de Recuperación).
  function rawTok() { try { return JSON.parse(localStorage.getItem('whoop_tokens_v1')); } catch (e) { return null; } }
  async function whoopToken() {
    var t = tok(); if (t) return t;
    var r = rawTok();
    if (!r || !r.refresh || Date.now() < (Number(localStorage.getItem('whoop_refresh_cooldown_until')) || 0)) return null;
    try {
      var res = await fetch('/api/whoop-refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: r.refresh }) });
      var j = await res.json();
      if (j.access_token) { var n = { access: j.access_token, refresh: j.refresh_token || r.refresh, expires: Date.now() + (j.expires_in || 3500) * 1000 }; localStorage.setItem('whoop_tokens_v1', JSON.stringify(n)); return n; }
    } catch (e) {}
    try { localStorage.setItem('whoop_refresh_cooldown_until', String(Date.now() + 1200000)); } catch (e) {}
    return null;
  }
  function wget(path, n, t) { return fetch('/api/whoop-data?path=' + encodeURIComponent(path) + '&limit=' + n, { headers: { Authorization: 'Bearer ' + t.access } }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  V.whoopConnected = function () { var r = rawTok(); return !!(r && r.access); };
  // Sin WHOOP conectado en este navegador, usa la conexión del servidor.
  function serverWhoop(n) {
    var s = V.secret(); if (!s) return Promise.resolve(null);
    var to = V.dayKey();
    return fetch('/api/sync-state?resource=whoop-days&from=' + V.addDays(to, -(Math.min(31, n) - 1)) + '&to=' + to, { headers: { 'x-dashboard-secret': s } })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (j) {
        if (!j || !j.days) return null;
        return Object.keys(j.days).sort().reverse().map(function (k) { var d = j.days[k]; return { date: k, sleepH: d.sleepHours, sleepPerf: d.sleepPerformancePct, rec: d.recoveryPct, hrv: d.hrvMs, rhr: d.restingHr }; });
      });
  }
  V.whoopDays = function (n) {
    return whoopToken().then(function (t) { if (!t) return serverWhoop(n); return Promise.all([wget('/recovery', n, t), wget('/activity/sleep', n, t)]).then(function (res) {
      var rec = (res[0] && res[0].records) || [], sl = (res[1] && res[1].records) || [], out = {};
      sl.forEach(function (s) {
        if (!s.score || s.nap) return;
        var d = V.dayKey(new Date(s.end)), st = s.score.stage_summary || {};
        var asleep = ((st.total_in_bed_time_milli || 0) - (st.total_awake_time_milli || 0)) / 3600000;
        out[d] = out[d] || { date: d }; out[d].sleepH = Math.round(asleep * 10) / 10; out[d].sleepPerf = s.score.sleep_performance_percentage;
      });
      rec.forEach(function (r) {
        if (!r.score) return; var d = V.dayKey(new Date(r.created_at));
        out[d] = out[d] || { date: d }; out[d].rec = Math.round(r.score.recovery_score); out[d].hrv = Math.round(r.score.hrv_rmssd_milli); out[d].rhr = Math.round(r.score.resting_heart_rate);
      });
      return Object.keys(out).sort().reverse().map(function (k) { return out[k]; });
    }); });
  };
  V.whoopStrain = function () {
    return whoopToken().then(function (t) { if (!t) return null; return wget('/cycle', 1, t).then(function (j) { var r = j && j.records && j.records[0]; return r && r.score && r.score.strain != null ? Math.round(r.score.strain * 10) / 10 : null; }); });
  };
  V.zone = function (p) { return p == null ? null : p >= 67 ? { c: '#7BE0A8', t: 'Listo para entrenar' } : p >= 34 ? { c: '#F2C94C', t: 'Entrena con cabeza' } : { c: '#FF6B6B', t: 'Día de recuperar' }; };

  V.ring = function (pct, size, color, label) {
    var r = size / 2 - 9, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct || 0));
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="9"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="9" stroke-linecap="round" class="rfg" style="--len:' + c + '" stroke-dasharray="' + (c * v / 100) + ' ' + c + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>' +
      '<text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-family="Inter,sans-serif" font-weight="800" font-size="' + size * 0.32 + '"' + (label == null ? ' data-count="' + v + '"' : '') + '>' + (label == null ? v : label) + '</text></svg>';
  };

  /* RPE sheet (stored locally only) */
  V.openRpe = function (name, onSave) {
    var bg = document.createElement('div'); bg.className = 'v-modal-bg';
    var nums = ''; for (var n = 1; n <= 10; n++) nums += '<button data-v="' + n + '">' + n + '</button>';
    bg.innerHTML = '<div class="v-modal"><h4>Después del entreno</h4><p>' + V.esc(name) + ' · ¿qué tan duro se sintió? 1 fácil · 10 al límite</p><div class="v-nums">' + nums + '</div><label class="v-chk"><input type="checkbox" id="vPain"> Dolor o malestar</label><textarea placeholder="Notas: piernas, sueño, molestias…"></textarea><div class="v-act"><button class="cx">Cancelar</button><button class="ok">Guardar</button></div></div>';
    document.body.appendChild(bg); var v = 0;
    bg.addEventListener('click', function (e) {
      var t = e.target;
      if (t === bg || t.classList.contains('cx')) return bg.remove();
      if (t.dataset && t.dataset.v) { v = +t.dataset.v; bg.querySelectorAll('.v-nums button').forEach(function (x) { x.classList.toggle('on', x === t); }); }
      if (t.classList.contains('ok')) { onSave({ rpe: v || null, pain: bg.querySelector('#vPain').checked, note: bg.querySelector('textarea').value.trim() }); bg.remove(); }
    });
  };
  V.icons = function () { if (window.lucide && lucide.createIcons) lucide.createIcons(); };
  V.whenReady = function (fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); };

  // ---- Google Calendar (mismos tokens que usa main.html: google_tokens_v1) ----
  var GK = 'google_tokens_v1', GCD = 'google_refresh_cooldown_until';
  function gtok() { try { return JSON.parse(localStorage.getItem(GK)); } catch (e) { return null; } }
  V.calConnected = function () { var t = gtok(); return !!(t && t.access); };
  async function grefresh(t) {
    if (!t || !t.refresh || Date.now() < (Number(localStorage.getItem(GCD)) || 0)) return null;
    try {
      var r = await fetch('/api/google-callback?action=refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: t.refresh }) });
      var j = await r.json();
      if (j.access_token) { var n = { access: j.access_token, refresh: t.refresh, expires: Date.now() + (j.expires_in || 3500) * 1000 }; localStorage.setItem(GK, JSON.stringify(n)); return n; }
    } catch (e) {}
    try { localStorage.setItem(GCD, String(Date.now() + 1200000)); } catch (e) {}
    return null;
  }
  // Eventos de un día (YYYY-MM-DD, hora CDMX). Devuelve null si no hay conexión; [] si no hay eventos.
  V.calEvents = async function (dateKey) {
    var t = gtok(); if (!t || !t.access) return null;
    if (t.expires && Date.now() > t.expires - 60000) { var n = await grefresh(t); if (n) t = n; }
    // CDMX = UTC-6 todo el año (sin horario de verano)
    var min = dateKey + 'T00:00:00-06:00', max = dateKey + 'T23:59:59-06:00';
    async function call(tt) { return fetch('/api/google-callback?action=list&timeMin=' + encodeURIComponent(min) + '&timeMax=' + encodeURIComponent(max), { headers: { Authorization: 'Bearer ' + tt.access } }); }
    try {
      var r = await call(t);
      if (r.status === 401) { var n2 = await grefresh(t); if (!n2) return null; r = await call(n2); }
      if (!r.ok) return null;
      var j = await r.json();
      return (j.items || j.events || []).filter(function (e) { return e.status !== 'cancelled'; }).map(function (e) {
        var s = e.start || {}, en = e.end || {};
        return { id: e.id, title: e.summary || '(sin título)', allDay: !!s.date, start: s.dateTime || s.date, end: en.dateTime || en.date };
      });
    } catch (e) { return null; }
  };
  V.hhmm = function (iso) { return new Date(iso).toLocaleTimeString('es-MX', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }); };

  // Hash de vuelta del OAuth de Google (api/google-callback redirige a /hoy.html#google_access=...)
  try {
    if (location.hash.indexOf('google_access') !== -1) {
      var gh = new URLSearchParams(location.hash.slice(1)), ga = gh.get('google_access');
      if (ga) { localStorage.setItem('google_tokens_v1', JSON.stringify({ access: ga, refresh: gh.get('google_refresh'), expires: Number(gh.get('google_expires')) || Date.now() + 3500000 })); localStorage.removeItem('google_refresh_cooldown_until'); history.replaceState(null, '', location.pathname + location.search); }
    }
  } catch (e) {}
  V.googleConnect = async function () {
    var s = V.secret(); if (!s) { alert('Falta el secret de Row en este navegador.'); return; }
    var r = await fetch('/api/google-callback?action=client-id&secret=' + encodeURIComponent(s)), j = await r.json();
    if (!j.clientId) { alert('Google Calendar no está configurado en el servidor.'); return; }
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=' + encodeURIComponent(j.clientId) + '&redirect_uri=' + encodeURIComponent(location.origin + '/api/google-callback') + '&response_type=code&scope=' + encodeURIComponent('https://www.googleapis.com/auth/calendar.events') + '&access_type=offline&prompt=consent&state=' + Math.random().toString(36).slice(2);
  };
})();
