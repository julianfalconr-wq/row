/* Panel WHOOP completo (Recuperación): conexión + todo lo que entrega la API. */
(function () {
  'use strict';
  var KEY = 'whoop_tokens_v1', CID = '70af207e-d3a3-45a3-9c4a-f57627f047fe';
  var REDIRECT = location.origin + '/api/whoop-callback';
  var SCOPES = 'read:recovery read:sleep read:workout read:cycles read:profile read:body_measurement offline';
  var CD = 'whoop_refresh_cooldown_until';
  var root = document.getElementById('whoopFull'); if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  function ld() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function sv(t) { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {} }
  function cl() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  if (location.hash.indexOf('whoop_access') !== -1) {
    var h = new URLSearchParams(location.hash.slice(1)), a = h.get('whoop_access');
    if (a) { sv({ access: a, refresh: h.get('whoop_refresh'), expires: Number(h.get('whoop_expires')) || Date.now() + 3500000 }); try { localStorage.removeItem(CD); } catch (e) {} history.replaceState(null, '', location.pathname + location.search); }
  }

  async function refresh(t) {
    if (!t || !t.refresh || Date.now() < (Number(localStorage.getItem(CD)) || 0)) return null;
    try {
      var r = await fetch('/api/whoop-refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: t.refresh }) });
      var j = await r.json();
      if (j.access_token) { var n = { access: j.access_token, refresh: j.refresh_token || t.refresh, expires: Date.now() + (j.expires_in || 3500) * 1000 }; sv(n); return n; }
    } catch (e) {}
    try { localStorage.setItem(CD, String(Date.now() + 1200000)); } catch (e) {}
    return null;
  }
  async function get(path, qs, t) {
    var r = await fetch('/api/whoop-data?path=' + encodeURIComponent(path) + (qs ? '&' + qs : ''), { headers: { Authorization: 'Bearer ' + t.access, Accept: 'application/json' } });
    if (r.status === 401) { var n = await refresh(t); if (n) return get(path, qs, n); throw new Error('unauthorized'); }
    if (!r.ok) throw new Error(path + ' ' + r.status);
    return r.json();
  }

  var DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  function dur(ms) { if (ms == null) return '—'; var m = Math.round(ms / 60000); return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; }
  function num(v, d, u) { return v == null || isNaN(v) ? '—' : Number(v).toFixed(d || 0) + (u ? '<small> ' + u + '</small>' : ''); }
  function cell(l, v, s) { return '<div class="wf-c"><span>' + l + '</span><b>' + v + '</b>' + (s ? '<i>' + s + '</i>' : '') + '</div>'; }
  function block(title, cells, note) { return '<div class="wf-b"><h4>' + title + '</h4><div class="wf-g">' + cells.join('') + '</div>' + (note ? '<p class="wf-n">' + note + '</p>' : '') + '</div>'; }
  function dfmt(iso) { var d = new Date(iso); return DAYS[d.getDay()] + ' ' + d.getDate() + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

  function disconnected(msg) {
    root.innerHTML = '<div class="wf-off"><div class="wf-logo">WHOOP</div><p>' + esc(msg || 'Conecta tu cuenta para ver recuperación, sueño, strain y entrenos completos.') + '</p><button class="wf-btn" id="wfConn">Conectar WHOOP</button></div>';
    $('#wfConn').onclick = function () {
      location.href = 'https://api.prod.whoop.com/oauth/oauth2/auth?client_id=' + encodeURIComponent(CID) + '&redirect_uri=' + encodeURIComponent(REDIRECT) + '&response_type=code&scope=' + encodeURIComponent(SCOPES) + '&state=' + Math.random().toString(36).slice(2);
    };
  }

  async function load() {
    var t = ld();
    if (!t || !t.access) return disconnected();
    root.innerHTML = '<div class="v-empty">Cargando datos de WHOOP…</div>';
    if (t.expires && Date.now() > t.expires - 60000) { var n = await refresh(t); if (n) t = n; }
    var bad = false;
    function f(p, q) { return get(p, q, t).catch(function (e) { if (e.message === 'unauthorized') bad = true; return null; }); }
    var res = await Promise.all([f('/recovery', 'limit=1'), f('/activity/sleep', 'limit=3'), f('/cycle', 'limit=1'), f('/activity/workout', 'limit=10'), f('/user/profile/basic'), f('/user/measurement/body')]);
    if (bad) { cl(); return disconnected('La sesión de WHOOP expiró y no se pudo renovar. Reconecta.'); }
    var rec = res[0] && res[0].records && res[0].records[0], sl = ((res[1] && res[1].records) || []).filter(function (s) { return !s.nap; })[0],
        naps = ((res[1] && res[1].records) || []).filter(function (s) { return s.nap; }),
        cy = res[2] && res[2].records && res[2].records[0], wk = (res[3] && res[3].records) || [], pr = res[4], bd = res[5];
    var h = '<div class="wf-head"><div class="wf-logo">WHOOP</div><div class="wf-who">' + (pr ? esc((pr.first_name || '') + ' ' + (pr.last_name || '')) : '') + '</div><div class="wf-act"><button class="wf-ic" id="wfRef" title="Actualizar">↻</button><button class="wf-ic" id="wfOff">Desconectar</button></div></div><div class="wf-bs">';
    var r = rec && rec.score;
    if (r) h += block('Recuperación', [
      cell('Recuperación', num(r.recovery_score, 0, '%'), r.recovery_score >= 67 ? 'alta' : r.recovery_score >= 34 ? 'moderada' : 'baja'),
      cell('HRV', num(r.hrv_rmssd_milli, 0, 'ms')), cell('FC en reposo', num(r.resting_heart_rate, 0, 'lpm')),
      cell('SpO₂', num(r.spo2_percentage, 1, '%')), cell('Temp. de piel', num(r.skin_temp_celsius, 1, '°C'))],
      r.user_calibrating ? 'WHOOP sigue calibrándote.' : '');
    var s = sl && sl.score;
    if (s) {
      var st = s.stage_summary || {}, nd = s.sleep_needed || {}, asleep = (st.total_in_bed_time_milli || 0) - (st.total_awake_time_milli || 0);
      h += block('Sueño · última noche', [
        cell('Rendimiento', num(s.sleep_performance_percentage, 0, '%')), cell('Consistencia', num(s.sleep_consistency_percentage, 0, '%')), cell('Eficiencia', num(s.sleep_efficiency_percentage, 0, '%')),
        cell('Dormido', dur(asleep)), cell('En cama', dur(st.total_in_bed_time_milli)), cell('Despierto', dur(st.total_awake_time_milli)),
        cell('Ligero', dur(st.total_light_sleep_time_milli)), cell('Profundo', dur(st.total_slow_wave_sleep_time_milli)), cell('REM', dur(st.total_rem_sleep_time_milli)),
        cell('Ciclos', num(st.sleep_cycle_count, 0)), cell('Interrupciones', num(st.disturbance_count, 0)), cell('Respiración', num(s.respiratory_rate, 1, 'rpm')),
        cell('Necesidad base', dur(nd.baseline_milli)), cell('Por deuda', dur(nd.need_from_sleep_debt_milli)), cell('Por strain', dur(nd.need_from_recent_strain_milli)), cell('Por siestas', nd.need_from_recent_nap_milli != null ? '−' + dur(Math.abs(nd.need_from_recent_nap_milli)) : '—')],
        'Dormiste de ' + dfmt(sl.start) + ' a ' + dfmt(sl.end) + '.');
    }
    if (naps.length) h += block('Siestas', naps.map(function (n) { var q = n.score && n.score.stage_summary; return cell(dfmt(n.start), q ? dur((q.total_in_bed_time_milli || 0) - (q.total_awake_time_milli || 0)) : '—'); }));
    var c = cy && cy.score;
    if (c) h += block('Ciclo de hoy', [cell('Strain', num(c.strain, 1)), cell('Energía', num(c.kilojoule, 0, 'kJ'), num(c.kilojoule / 4.184, 0) + ' kcal'), cell('FC promedio', num(c.average_heart_rate, 0, 'lpm')), cell('FC máxima', num(c.max_heart_rate, 0, 'lpm'))]);
    if (bd) h += block('Cuerpo', [cell('Estatura', num(bd.height_meter, 2, 'm')), cell('Peso', num(bd.weight_kilogram, 1, 'kg')), cell('FC máx. (WHOOP)', num(bd.max_heart_rate, 0, 'lpm'))]);
    h += '</div>';
    if (wk.length) h += '<div class="wf-b"><h4>Entrenos recientes</h4><div class="v-scroll"><table class="v-t"><thead><tr><th>Cuándo</th><th>Deporte</th><th>Duración</th><th>Strain</th><th>FC prom/máx</th><th>kJ</th><th>Distancia</th><th>Desnivel</th><th>Zonas Z1–Z5 (min)</th></tr></thead><tbody>' + wk.map(function (w) {
      var q = w.score || {}, z = q.zone_durations || {}, zs = ['one', 'two', 'three', 'four', 'five'].map(function (k) { return Math.round((z['zone_' + k + '_milli'] || 0) / 60000); }).join(' · ');
      return '<tr><td>' + dfmt(w.start) + '</td><td>' + esc(w.sport_name || 'Entreno') + '</td><td>' + dur(new Date(w.end) - new Date(w.start)) + '</td><td>' + num(q.strain, 1) + '</td><td>' + num(q.average_heart_rate) + ' / ' + num(q.max_heart_rate) + '</td><td>' + num(q.kilojoule) + '</td><td>' + (q.distance_meter != null ? (q.distance_meter / 1000).toFixed(2) + ' km' : '—') + '</td><td>' + (q.altitude_gain_meter != null ? Math.round(q.altitude_gain_meter) + ' m' : '—') + '</td><td>' + zs + '</td></tr>';
    }).join('') + '</tbody></table></div></div>';
    root.innerHTML = h;
    $('#wfRef').onclick = load;
    $('#wfOff').onclick = function () { cl(); disconnected(); };
  }
  load();
})();
