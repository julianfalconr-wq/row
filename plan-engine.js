/* plan-engine.js — arma el detalle de cada sesión (bloques, pulso, ritmo) con reglas.
   Entradas: disciplina, tipo, nota, km, día, y contexto (recuperación WHOOP, comida de hoy,
   sesiones duras de ayer, pádel). Sin IA: todo sale de las reglas del doc "Resumen triatlón" (sección 2.1).
   window.PlanEngine.build(item, ctx) -> { why, rows:[{t,name,detail,pos,hr,cad}], table:bool, tips:[], title, meta } */
(function () {
  'use strict';

  var HARD = { 'run:interval': 1, 'run:pace': 1, 'run:long': 1, 'bike:interval': 1, 'bike:brick': 1, 'swim:pace': 1 };
  function isHard(it) { return !!HARD[it.discipline + ':' + it.kind]; }

  /* nivel de energía del día: verde / amarillo / rojo según recuperación */
  function level(ctx) {
    var r = ctx && ctx.rec;
    if (r == null) return 'g';
    return r >= 67 ? 'g' : r >= 34 ? 'y' : 'r';
  }
  var LV = { g: 'verde', y: 'amarillo', r: 'rojo' };

  function whyLine(it, ctx, extra) {
    var l = level(ctx), bits = [];
    if (ctx && ctx.rec != null) bits.push('Recuperación de hoy ' + ctx.rec + '% (' + LV[l] + ')');
    else bits.push('Sin recuperación de WHOOP para este día: plan base');
    if (ctx && ctx.hardYesterday) bits.push('ayer hubo una sesión dura, así que hoy se cuida el ritmo');
    if (ctx && ctx.padelIntense) bits.push('hay pádel intenso hoy');
    if (extra) bits.push(extra);
    return bits.join(' · ') + '.';
  }

  /* comida / hidratación según lo que ya registró en Cronometer hoy */
  function foodTips(ctx, minutes, hard) {
    var t = [];
    if (ctx && ctx.kcalToday != null && ctx.kcalTarget) {
      var pct = Math.round(ctx.kcalToday / ctx.kcalTarget * 100);
      if (pct < 35) t.push('Llevas ' + pct + '% de tus calorías de hoy: come un plato completo (proteína + carbo + verdura) 2–3 h antes de entrenar, o un carbo ligero si queda menos de 1 h.');
      else t.push('Llevas ' + pct + '% de tus calorías de hoy: la comida de antes ya cuenta, entrena sin comer de más.');
    } else {
      t.push('Come tu comida normal 2–3 h antes. Después, la cena es tu comida de recuperación: plato completo (proteína + carbo + verdura).');
    }
    if (minutes > 60 || hard) t.push('Ánfora de 750 ml con 30 g de azúcar y ~1.5 g de sal (si usas tu electrolito de 1 g de sodio, sin sal). Tragos cada 10–15 min y agua sola aparte.');
    else t.push('Lleva agua y toma cada 15–20 min.');
    return t;
  }

  /* ---------- CORRER ---------- */
  function run(it, ctx) {
    var l = level(ctx), km = it.km || 0, k = it.kind, rows = [], why, mins;
    var easyKm = km ? km + ' km' : 'la distancia del plan';
    if (k === 'interval' || k === 'pace') {
      var reps = l === 'g' ? 8 : l === 'y' ? 6 : 0;
      if (l === 'r' || ctx && ctx.hardYesterday && l !== 'g') {
        why = whyLine(it, ctx, 'se cambia la calidad por trote fácil');
        rows = [
          { t: '0–5', name: 'Calentamiento', detail: 'Caminar y trote muy suave. Movilidad de cadera y tobillo.', hr: '< 135' },
          { t: '5–' + (5 + Math.max(15, Math.round((km || 5) * 6))), name: 'Trote fácil', detail: 'Ritmo 5:50–6:15 /km, que puedas platicar.', hr: '138–150' },
          { t: 'final', name: 'Enfriamiento', detail: '3–5 min caminando y estira.', hr: '< 125' }
        ];
        mins = 40;
      } else if (k === 'interval') {
        why = whyLine(it, ctx, reps + ' repeticiones de 1 min fuerte con 1 min suave');
        rows = [
          { t: '0–12', name: 'Calentamiento', detail: 'Trote suave 5:50–6:15 /km y 3 rectas de 20 s subiendo el ritmo.', hr: '< 150' },
          { t: '12–' + (12 + reps * 2), name: reps + ' × (1 min fuerte + 1 min suave)', detail: 'Fuerte a 3:50–4:05 /km, suave trotando muy lento. Todas parejas, la última igual que la primera.', hr: '165–180 fuerte' },
          { t: 'final', name: 'Enfriamiento', detail: '10 min trote muy suave y caminar 3 min.', hr: '< 135' }
        ];
        mins = 12 + reps * 2 + 10;
      } else {
        var blocks = l === 'g' ? 2 : 1;
        why = whyLine(it, ctx, blocks + ' bloque' + (blocks > 1 ? 's' : '') + ' a ritmo de umbral');
        rows = [
          { t: '0–12', name: 'Calentamiento', detail: 'Trote suave 5:50–6:15 /km y 3 rectas de 20 s.', hr: '< 150' },
          { t: '12–' + (12 + blocks * 10 + (blocks - 1) * 3), name: blocks + ' × 10 min a ritmo sostenido' + (blocks > 1 ? ' (3 min suave entre bloques)' : ''), detail: 'A 4:30–4:45 /km, firme pero controlado: puedes decir frases cortas.', hr: '165–175' },
          { t: 'final', name: 'Enfriamiento', detail: '10 min trote muy suave.', hr: '< 135' }
        ];
        mins = 12 + blocks * 10 + 10;
      }
    } else if (k === 'long') {
      var dur = km ? Math.round(km * 6) : 60;
      why = whyLine(it, ctx, 'largo fácil de ' + easyKm + ', sin ritmo exigente');
      var soft = l === 'g' ? '5:45–6:00' : '6:00–6:20';
      rows = [
        { t: '0–10', name: 'Primeros km suaves', detail: 'Arranca a 6:10–6:25 /km, sin prisa.', hr: '< 145' },
        { t: '10–' + (dur - 10), name: 'Bloque largo cómodo', detail: soft + ' /km. Lleva agua y toma cada 20–25 min.', hr: '140–152' },
        { t: (dur - 10) + '–' + dur, name: 'Cierre', detail: 'Últimos 10 min lo más suave que puedas; si el pulso sube de 160, baja el ritmo.', hr: '< 150' }
      ];
      mins = dur;
    } else {
      var d = km ? Math.round(km * 6.1) : 30;
      why = whyLine(it, ctx, 'trote fácil de ' + easyKm);
      rows = [
        { t: '0–5', name: 'Calentamiento', detail: 'Caminar 1–2 min y trote muy lento. Movilidad de cadera y tobillo.', hr: '< 135' },
        { t: '5–' + (d - 3), name: 'Trote fácil', detail: 'Ritmo 5:50–6:15 /km, que puedas platicar.' + (it.note ? ' Nota del plan: ' + it.note + '.' : ''), hr: '138–150' },
        { t: (d - 3) + '–' + d, name: 'Cierre', detail: 'Últimos 3 min más lento y estira pantorrillas y cadera.', hr: '< 130' }
      ];
      mins = d;
    }
    return { why: why, rows: rows, table: false, tips: foodTips(ctx, mins, isHard(it)), meta: km ? km + ' km' : '' };
  }

  /* ---------- NADAR ---------- */
  function swim(it, ctx) {
    var l = level(ctx), wd = ctx && ctx.weekday, rows, why, meta;
    if (it.kind === 'technique' || wd === 'wednesday') {
      why = whyLine(it, ctx, 'es tu clase con coach, lo importante es seguir sus ejercicios');
      rows = [
        { t: 'Antes', name: 'Llega 15 min antes', detail: 'Calienta hombros con ligas o círculos de brazo y revisa que traes goggles y gorro.' },
        { t: 'Clase', name: 'Sigue al coach', detail: 'Técnica: posición del cuerpo, brazada y respiración. Pide una corrección concreta para practicar el sábado.' },
        { t: 'Después', name: 'Cena fuerte', detail: 'La cena es tu comida de recuperación: plato completo.' }
      ];
      return { why: why, rows: rows, table: false, tips: ['Anota qué te corrigió el coach: ese detalle es lo que repites en tus nados del fin de semana.'], meta: 'clase con coach' };
    }
    if (wd === 'saturday') {
      var r100 = l === 'r' ? 4 : l === 'y' ? 5 : 6;
      why = whyLine(it, ctx, 'nado por tu cuenta con ritmo: 400 m en 8:00 hoy, la meta es 1:41/100 m');
      rows = [
        { t: '0–300 m', name: 'Calentamiento', detail: '200 m libre fácil + 4 × 25 m subiendo el ritmo (15 s de pausa).' },
        { t: '300–500 m', name: 'Técnica', detail: '4 × 50 m con ejercicio del coach (catch-up o puño). 20 s de pausa.' },
        { t: '500–' + (500 + r100 * 100) + ' m', name: r100 + ' × 100 m a ritmo', detail: 'Sal cada 2:20 y nada a 1:55–2:00 /100 m, parejas. Cuenta brazadas y mantenlas iguales.' },
        { t: (500 + r100 * 100) + '–' + (700 + r100 * 100) + ' m', name: 'Patada', detail: '4 × 50 m de patada (con tabla si hay) a tu ritmo, 20 s de pausa.' },
        { t: 'final', name: 'Suave', detail: '200 m muy relajados, respirando cada 3 brazadas.' }
      ];
      meta = (900 + r100 * 100) + ' m · ~' + Math.round((900 + r100 * 100) / 40) + ' min';
      return { why: why, rows: rows, table: false, tips: ['Pausas fijas y cronometradas en el reloj (modo alberca 25 m). Si un 100 sale más lento que 2:05, baja a 5 repeticiones.', 'Si puedes, haz una vez al mes un tramo largo continuo (400–800 m) para practicar el ritmo de carrera.'].concat(foodTips(ctx, 50, false).slice(0, 1)), meta: meta };
    }
    var n = l === 'r' ? 4 : 6;
    why = whyLine(it, ctx, 'nado de recuperación, todo suave');
    rows = [
      { t: '0–200 m', name: 'Calentamiento', detail: '200 m libre muy fácil.' },
      { t: '200–500 m', name: 'Técnica', detail: '6 × 50 m con ejercicio del coach (catch-up o fingertip drag). 15 s de pausa.' },
      { t: '500–' + (500 + n * 100) + ' m', name: n + ' × 100 m suaves', detail: 'A 2:10–2:20 /100 m, respirando cada 3 brazadas. Salida cada 2:40.' },
      { t: 'final', name: 'Suave', detail: '100 m de espalda o libre muy lento.' }
    ];
    meta = (700 + n * 100) + ' m · ~' + Math.round((700 + n * 100) / 40) + ' min';
    return { why: why, rows: rows, table: false, tips: ['Hoy no se busca ritmo: es soltar los hombros y mejorar la técnica.'].concat(foodTips(ctx, 35, false).slice(0, 1)), meta: meta };
  }

  /* ---------- BICI (sección 2.1 del doc) ---------- */
  var ROUTES = {
    monday: 'Desert Pearls (Arabia, 24.2 km / 119 m)',
    tuesday: 'Outer Loop (Hudayriyat, 10.7 km / 9 m)',
    thursday: 'Outer Loop (Hudayriyat) u Octopus Loop (14.0 km / 20 m)',
    friday: 'Desert Pearls (Arabia)',
    saturday: 'Limmat Loop (Suiza, 17.6 km / 37 m)',
    sunday: 'Outer Loop (Hudayriyat) o Lake Lucerne (14.6 km / 33 m)'
  };
  function bike(it, ctx) {
    var l = level(ctx), wd = (ctx && ctx.weekday) || 'monday', k = it.kind, rows, why, total, mode;
    var suave = l === 'r' || (ctx && ctx.padelIntense) || wd === 'sunday';
    if (k === 'brick') mode = 'brick';
    else if (suave) mode = 'suave';
    else if (wd === 'monday' || k === 'interval') mode = 'calidad';
    else mode = 'z2';

    var cum = 0;
    function r(min, name, pos, hr, cad, detail) {
      var a = cum, b = cum + min; cum = b;
      rows.push({ t: pad(a) + '–' + pad(b), name: name, pos: pos, hr: hr, cad: cad, detail: detail || '' });
    }
    function pad(m) { return m + ':00'; }
    rows = [];
    var A = 'Aero', N = 'Normal';

    if (mode === 'calidad') {
      var yellow = l === 'y';
      why = whyLine(it, ctx, yellow ? 'sesión de calidad con un bloque menos (amarillo)' : 'calidad: tempo en aero');
      r(10, 'Calentamiento', N, '< 135', '85–90');
      r(10, 'Tempo 1', A, '155–162', '88–92', 'Bloque firme, tú decides la marcha para mantener el pulso.');
      r(1, 'Descanso', N, '< 140', '85');
      r(10, 'Tempo 2', A, '155–162', '88–92');
      if (!yellow) { r(2, 'Descanso', N, '< 140', '85'); r(8, 'Tempo 3', A, '155–162', '88–92'); }
      r(10, 'Enfriamiento', N, '< 130', '85–90');
      total = cum;
    } else if (mode === 'z2') {
      why = whyLine(it, ctx, 'Z2 larga con aero y cadencia');
      r(10, 'Calentamiento', N, '< 135', '85–90');
      r(10, 'Z2 en aero', A, '138–148', '88–92');
      r(1, 'Posición normal', N, '< 140', '85');
      r(10, 'Z2 en aero', A, '138–148', '88–92');
      r(1, 'Posición normal', N, '< 140', '85');
      r(10, 'Z2 en aero', A, '138–148', '88–92');
      r(13, '4 × (1′ a 100–105 rpm + 2′ normal)', N, '< 155', '100–105 / 85–90', 'La cadencia sale de una marcha más ligera, no de empujar más.');
      r(10, 'Enfriamiento', N, '< 130', '85–90');
      total = cum;
    } else if (mode === 'brick') {
      why = whyLine(it, ctx, 'brick: bici + carrera, termina la bici ya a ritmo de carrera');
      r(10, 'Calentamiento', N, '< 135', '85–90');
      r(10, 'Z2 en aero', A, '138–148', '88–92');
      r(8, 'Tempo', A, '155–162', '88–92');
      r(4, 'Suave', N, '< 140', '85');
      r(8, 'Tempo', A, '155–162', '88–92');
      r(10, 'Z2 en aero', A, '140–148', '88–92');
      r(5, 'Ritmo de carrera', A, '150–158', '90–95', 'Sin enfriar: bájate y corre.');
      rows.push({ t: 'Transición', name: 'Menos de 2 min', pos: '—', hr: '—', cad: '—', detail: 'Zapatos, sin sentarte.' });
      rows.push({ t: 'Correr 0–5', name: 'Asentar', pos: '—', hr: '< 165', cad: '—', detail: '5:15–5:30 /km (la vez pasada el pulso se disparó: arranca más lento).' });
      rows.push({ t: 'Correr 5–20', name: 'Bloque de carrera', pos: '—', hr: '< 180', cad: '—', detail: '4:30–4:40 /km. Si el pulso pasa de 180, para. Lleva agua.' });
      rows.push({ t: 'Correr 20–25', name: 'Suave', pos: '—', hr: '< 150', cad: '—', detail: 'Trote muy suave y camina 5 min.' });
      total = cum;
    } else {
      why = whyLine(it, ctx, l === 'r' ? 'recuperación en rojo: solo Z2 suave' : 'bici suave, sin esfuerzos');
      r(10, 'Calentamiento', N, '< 135', '85–90');
      r(l === 'r' ? 20 : 25, 'Z2 baja', l === 'r' ? N : A + ' suave', '135–145', '88–92', l === 'r' ? 'Todo en posición normal.' : 'Aero suave en bloques de 10 min con 1 min normal.');
      r(5, 'Cadencia ligera', N, '< 150', '95');
      r(5, 'Enfriamiento', N, '< 130', '85–90');
      total = cum;
    }
    var tips = ['Ruta sugerida: ' + (ROUTES[wd] || 'una ruta plana') + '. Cambia respecto a la última.',
      'Marchas: en plano la que deje el pulso en zona a 85–90 rpm; guíate por pulso, no por velocidad.'];
    tips = tips.concat(foodTips(ctx, total, mode === 'calidad' || mode === 'brick'));
    tips.push('Al terminar: manda la foto del resumen de MyWhoosh y registra "Bici indoor" en el Garmin.');
    return { why: why, rows: rows, table: true, tips: tips, meta: total + ' min' };
  }

  /* ---------- FUERZA (Full Body en casa) ---------- */
  var FB = {
    A: ['Peso muerto rumano con barra (40 kg) 3×6–8', 'Sentadilla búlgara con mancuernas (14 kg) 3×8', 'Dominadas 3 series cerca del límite', 'Remo con barra (40 kg) 3×8', 'Press con mancuernas (14 kg) 3×8', 'Pantorrilla a una pierna 3×12', 'Suitcase carry 3×30 m', 'Dead bug 3×8 y plancha lateral 3×30 s', 'Al final: curl de bíceps, tríceps sobre la cabeza y press inclinado con mancuernas (10 kg) 2×12'],
    B: ['Squat jump, salto largo y pogo 3×5 (pliometría primero)', 'Push press con mancuernas (10 kg) 3×6', 'Step-up al banco (10 kg) 3×8', 'Lagartijas con pies en el banco 3×10', 'Aperturas posteriores (4 kg) y rotación externa (2 kg) 2×12', 'Plancha Copenhagen 3×20 s', 'Dead bug 3×8', 'Al final: curl, tríceps y press inclinado (10 kg) 2×12'],
    C: ['Peso muerto a una pierna 3×6', 'Nordic curl asistido 3×5', 'Zancada lateral 3×8', 'Tibial en pared 2×15 y sóleo sentado 2×15', 'Farmer carry 3×30 m', 'Y-T-W 2×8', 'Plancha lateral y dead bug 2×8'],
    S: ['Peso muerto a una pierna 2×6', 'Un ejercicio de pierna unilateral (zancada lateral o step-up) 2×8', 'Hombro: Y-T-W 2×8 y rotación externa 2×12', 'Core: dead bug, plancha lateral y plancha 2 rondas']
  };
  function strength(it, ctx) {
    var l = level(ctx), wd = ctx && ctx.weekday, short = wd === 'wednesday', code, name, why, mins, series = '';
    if (short) { code = 'S'; name = 'Versión corta (tipo FB C)'; mins = 25; }
    else if (l === 'g') { code = 'A'; name = 'FB A · Fuerza'; mins = 60; }
    else if (l === 'y') { code = 'B'; name = 'FB B · Potencia y hombro'; mins = 55; series = 'Quita 1 serie a cada ejercicio.'; }
    else { code = 'C'; name = 'FB C · Durabilidad'; mins = 45; }
    why = whyLine(it, ctx, name + (short ? ' (~25 min, lun y sáb son las largas)' : ''));
    var rows = [{ t: '0–8', name: 'Calentamiento', detail: 'Movilidad de cadera, tobillo y hombro + 2 series ligeras del primer ejercicio.' }];
    FB[code].forEach(function (x, i) { rows.push({ t: String(i + 1), name: x.split(' 3×')[0].split(' 2×')[0], detail: x.indexOf('×') > -1 ? x.slice(x.search(/\d×/)) : '' }); });
    var tips = ['Deja 2 repeticiones en reserva; si completas todo en el tope, sube 2.5 kg la próxima.', 'Técnica primero y sin probar máximos; los pesos son de arranque, ajústalos a cómo te sientes.', 'Separa las pesas al menos 2 h de correr o bici.'];
    if (series) tips.unshift(series);
    return { why: why, rows: rows, table: false, tips: tips, meta: '~' + mins + ' min', title: name };
  }

  window.PlanEngine = {
    build: function (it, ctx) {
      var f = it.discipline === 'run' ? run : it.discipline === 'swim' ? swim : it.discipline === 'bike' ? bike : it.discipline === 'strength' ? strength : null;
      if (!f) return null;
      return f(it, ctx || {});
    },
    isHard: isHard,
    ORDER: ['run', 'swim', 'bike', 'strength']
  };
})();
