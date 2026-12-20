/* hoy-hero.js — VO2-style "Hoy" hero for main.html: race countdown,
   readiness ring (WHOOP recovery), today's sessions (weekly rhythm),
   and a post-session "¿cómo te sentiste?" sheet (RPE, stored locally).
   Read-only: never writes to the server. Safe to remove (one <script>). */
(function () {
  'use strict';
  var RACE = { name: 'Ixtapa Sprint', date: '2027-05-15', note: 'Triatlón · Ixtapa-Zihuatanejo' };
  var DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  var DISC = { swim: ['Nado', 'waves'], run: ['Correr', 'footprints'], bike: ['Bici', 'bike'], strength: ['Fuerza', 'dumbbell'], rest: ['Descanso', 'moon'] };
  var KIND = { easy: 'fácil', interval: 'intervalos', long: 'largo', technique: 'técnica', pace: 'ritmo', brick: 'combinado', auto: '', push: 'empuje', pull: 'jalón', legs: 'pierna', explosive: 'explosivo' };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function secret() { try { return localStorage.getItem('dashboard:secret') || ''; } catch (e) { return ''; } }
  function dayKey() { try { return DayLib.effectiveDateKey(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }

  var css = '\n.hoy{display:grid;gap:16px;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);margin:0 0 18px}\n@media(max-width:820px){.hoy{grid-template-columns:1fr}}\n.hoy .g{background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.035));border:1px solid rgba(255,255,255,.09);border-radius:26px;padding:22px;-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px);box-shadow:var(--shadow-card),inset 0 1px 0 rgba(255,255,255,.06)}\n.hoy h3{margin:0 0 12px;font:700 12px var(--font);letter-spacing:.14em;text-transform:uppercase;color:var(--text-secondary)}\n.hoy .race{position:relative;overflow:hidden;min-height:210px;display:flex;flex-direction:column;justify-content:flex-end;background:linear-gradient(180deg,rgba(8,8,10,.25),rgba(8,8,10,.85)),radial-gradient(ellipse at 80% 10%,rgba(242,201,76,.25),transparent 55%),linear-gradient(135deg,#2a2822,#0b0b0d)}\n.hoy .race .tag{font:700 11px var(--font);letter-spacing:.14em;color:var(--accent-cyan);text-transform:uppercase}\n.hoy .race .big{font:800 clamp(30px,5vw,46px)/1.05 var(--font);letter-spacing:-.04em;margin:6px 0 10px}\n.hoy .race .meta{display:flex;gap:10px;flex-wrap:wrap}\n.hoy .pill{font:600 13px var(--font);padding:7px 13px;border-radius:999px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.10)}\n.hoy .pill.gold{background:rgba(242,201,76,.16);color:#F2C94C;border-color:rgba(242,201,76,.25)}\n.hoy .ringbox{display:flex;align-items:center;gap:18px}\n.hoy .ring{--p:0;width:112px;height:112px;border-radius:50%;background:conic-gradient(var(--c,#F2C94C) calc(var(--p)*1%),rgba(255,255,255,.10) 0);display:grid;place-items:center;flex:none}\n.hoy .ring i{width:90px;height:90px;border-radius:50%;background:#101012;display:grid;place-items:center;font:800 34px var(--font);font-style:normal;letter-spacing:-.03em}\n.hoy .ringtxt b{display:block;font:700 16px var(--font)}.hoy .ringtxt span{color:var(--text-secondary);font-size:13px;line-height:1.4}\n.hoy .ses{display:flex;align-items:center;gap:14px;padding:13px 0;border-top:1px solid var(--border-soft)}\n.hoy .ses:first-of-type{border-top:0}\n.hoy .ico{width:42px;height:42px;border-radius:14px;background:rgba(242,201,76,.14);color:#F2C94C;display:grid;place-items:center;flex:none}\n.hoy .ses b{display:block;font:700 16px var(--font)}.hoy .ses span{color:var(--text-secondary);font-size:13px}\n.hoy .ses button{margin-left:auto;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#fff;font:600 13px var(--font);padding:8px 14px;border-radius:999px;cursor:pointer}\n.hoy .ses button.done{background:rgba(123,224,168,.16);color:#7BE0A8;border-color:rgba(123,224,168,.3)}\n.hoy .empty{color:var(--text-tertiary);font-size:14px}\n.rpe-bg{position:fixed;inset:0;z-index:400;background:rgba(0,0,0,.6);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:grid;place-items:center;padding:16px}\n.rpe{width:min(420px,100%);background:#141417;border:1px solid rgba(255,255,255,.12);border-radius:26px;padding:24px;font-family:var(--font);color:#fff}\n.rpe h4{margin:0 0 4px;font:800 20px var(--font)}.rpe p{margin:0 0 14px;color:var(--text-secondary);font-size:14px}\n.rpe .nums{display:grid;grid-template-columns:repeat(10,1fr);gap:5px;margin-bottom:14px}\n.rpe .nums button{aspect-ratio:1;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#fff;font:700 14px var(--font);cursor:pointer}\n.rpe .nums button.on{background:#F2C94C;color:#14110a;border-color:#F2C94C}\n.rpe textarea{width:100%;box-sizing:border-box;min-height:76px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.35);color:#fff;padding:12px;font:500 14px var(--font);resize:vertical}\n.rpe .act{display:flex;gap:10px;margin-top:14px}.rpe .act button{flex:1;border-radius:999px;padding:12px;font:700 14px var(--font);cursor:pointer;border:1px solid rgba(255,255,255,.14);background:transparent;color:#fff}\n.rpe .act .ok{background:linear-gradient(180deg,#FBF3D0,#F2C94C);color:#14110a;border:0}\n';

  function daysLeft() {
    var t = new Date(RACE.date + 'T00:00:00'); var n = new Date(); n.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((t - n) / 86400000));
  }
  function raceLabel() {
    var d = new Date(RACE.date + 'T12:00:00');
    return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  var root;
  function build() {
    var page = document.querySelector('.page'); if (!page || document.getElementById('hoyHero')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('section'); root.id = 'hoyHero'; root.className = 'hoy';
    root.innerHTML =
      '<div class="g race"><div class="tag">Objetivo de temporada</div><div class="big">' + esc(RACE.name) + '</div><div class="meta"><span class="pill">' + esc(raceLabel()) + '</span><span class="pill gold">Faltan ' + daysLeft() + ' días</span><span class="pill">' + esc(RACE.note) + '</span></div></div>' +
      '<div class="g"><h3>Preparación</h3><div class="ringbox"><div class="ring" id="hoyRing" style="--p:0"><i id="hoyRingN">—</i></div><div class="ringtxt"><b id="hoyRingT">Sin datos de WHOOP</b><span id="hoyRingS">Conecta WHOOP o espera a que se calcule tu recuperación.</span></div></div></div>' +
      '<div class="g" style="grid-column:1/-1"><h3>Entrenamiento de hoy</h3><div id="hoySes"><div class="empty">Cargando…</div></div></div>';
    var hdr = page.querySelector('.dash-header');
    if (hdr && hdr.nextSibling) page.insertBefore(root, hdr.nextSibling); else page.insertBefore(root, page.firstChild);
    loadRecovery(); loadSessions();
  }

  function loadRecovery() {
    var t = null; try { t = JSON.parse(localStorage.getItem('whoop_tokens_v1')); } catch (e) {}
    if (!t || !t.access || (t.expires && Date.now() > t.expires)) return;
    fetch('/api/whoop-data?path=' + encodeURIComponent('/recovery') + '&limit=1', { headers: { Authorization: 'Bearer ' + t.access } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var s = j && j.records && j.records[0] && j.records[0].score; if (!s) return;
        var p = Math.round(s.recovery_score || 0);
        var c = p >= 67 ? '#7BE0A8' : p >= 34 ? '#F2C94C' : '#FF6B6B';
        var ring = document.getElementById('hoyRing'); ring.style.setProperty('--p', p); ring.style.setProperty('--c', c);
        document.getElementById('hoyRingN').textContent = p;
        document.getElementById('hoyRingT').textContent = p >= 67 ? 'Listo para entrenar' : p >= 34 ? 'Entrena con cabeza' : 'Día de recuperar';
        var bits = []; if (s.hrv_rmssd_milli) bits.push('HRV ' + Math.round(s.hrv_rmssd_milli) + ' ms'); if (s.resting_heart_rate) bits.push('FC reposo ' + Math.round(s.resting_heart_rate));
        document.getElementById('hoyRingS').textContent = bits.join(' · ') || 'Recuperación de WHOOP';
      }).catch(function () {});
  }

  function done() { try { return JSON.parse(localStorage.getItem('hoy:done:' + dayKey())) || {}; } catch (e) { return {}; } }

  function loadSessions() {
    var el = document.getElementById('hoySes'), sec = secret();
    if (!sec) { el.innerHTML = '<div class="empty">Sin conexión al plan todavía.</div>'; return; }
    fetch('/api/sync-state?secret=' + encodeURIComponent(sec) + '&resource=weekly-rhythm')
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var rh = (j && j.ok && j.rhythm) || {}; var items = rh[DAYS[new Date().getDay()]] || [];
        if (!items.length) { el.innerHTML = '<div class="empty">Hoy no hay sesión planeada.</div>'; return; }
        var d = done();
        el.innerHTML = items.map(function (it, i) {
          var m = DISC[it.discipline] || [it.discipline, 'activity']; var k = KIND[it.kind] || '';
          var sub = [k, it.km ? it.km + ' km' : '', it.note || ''].filter(Boolean).join(' · ');
          return '<div class="ses"><div class="ico"><i data-lucide="' + m[1] + '" style="width:20px;height:20px"></i></div><div><b>' + esc(m[0]) + '</b><span>' + esc(sub) + '</span></div><button data-i="' + i + '" data-n="' + esc(m[0]) + '" class="' + (d[i] ? 'done' : '') + '">' + (d[i] ? 'Hecho ✓' : 'Terminé') + '</button></div>';
        }).join('');
        if (window.lucide && lucide.createIcons) lucide.createIcons();
      }).catch(function () { el.innerHTML = '<div class="empty">No pude leer el plan.</div>'; });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-i]'); if (!b || b.classList.contains('done')) return;
      openRpe(b.dataset.i, b.dataset.n);
    });
  }

  function openRpe(i, name) {
    var bg = document.createElement('div'); bg.className = 'rpe-bg';
    var v = 0, nums = ''; for (var n = 1; n <= 10; n++) nums += '<button data-v="' + n + '">' + n + '</button>';
    bg.innerHTML = '<div class="rpe"><h4>Después del entreno</h4><p>' + esc(name) + ' · ¿qué tan duro se sintió? (1 fácil · 10 al límite)</p><div class="nums">' + nums + '</div><textarea placeholder="Notas: piernas, sueño, molestias…"></textarea><div class="act"><button class="cx">Cancelar</button><button class="ok">Guardar</button></div></div>';
    document.body.appendChild(bg);
    bg.addEventListener('click', function (e) {
      if (e.target === bg || e.target.classList.contains('cx')) return bg.remove();
      if (e.target.dataset.v) { v = +e.target.dataset.v; bg.querySelectorAll('.nums button').forEach(function (x) { x.classList.toggle('on', x === e.target); }); }
      if (e.target.classList.contains('ok')) {
        var k = dayKey(), d = done(); d[i] = true;
        try {
          localStorage.setItem('hoy:done:' + k, JSON.stringify(d));
          var log = JSON.parse(localStorage.getItem('hoy:rpe:' + k) || '[]'); log.push({ i: i, name: name, rpe: v || null, note: bg.querySelector('textarea').value.trim(), at: Date.now() });
          localStorage.setItem('hoy:rpe:' + k, JSON.stringify(log));
        } catch (x) {}
        bg.remove(); loadSessions();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
