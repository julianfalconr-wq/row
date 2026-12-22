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
    if (ctx && ctx.padelIntense) bits.push('hay pádel intenso hoy');
    if (extra) bits.push(extra);
    return bits.join(' · ') + '.';
  }

  /* coach de fueling: antes / durante / después, con números (reglas de Entreno + tu ánfora) */
  function fuel(disc, minutes, hard, ctx) {
    var out = [], pct = null;
    if (ctx && ctx.kcalToday != null && ctx.kcalTarget) pct = Math.round(ctx.kcalToday / ctx.kcalTarget * 100);
    var before;
    if (pct != null && pct < 35) before = 'Llevas ' + pct + '% de tus calorías de hoy: come un plato completo (proteína + carbo + verdura) 2–3 h antes. Si queda menos de 1 h, un carbo ligero de 20–30 g.';
    else if (pct != null) before = 'Llevas ' + pct + '% de tus calorías de hoy: esa comida ya cuenta, no comas de más. Si pasaron más de 2–3 h desde que comiste, 20–30 g de carbos 30–60 min antes.';
    else before = 'Comida normal 2–3 h antes. Si pasaron más de 2–3 h desde que comiste, 20–30 g de carbos 30–60 min antes.';
    out.push({ h: 'Antes', t: before });
    var during;
    if (disc === 'swim') during = 'Agua en la orilla entre series. En alberca la energía va antes, no durante.';
    else if (minutes < 60) during = 'Solo agua, un trago cada 15–20 min. No necesitas bebida con azúcar.';
    else {
      var easy = !hard, per = minutes <= 90 ? (easy ? 30 : 45) : minutes <= 150 ? (easy ? 45 : 60) : 60;
      var total = Math.round(per * minutes / 60), bits = [];
      var n = Math.max(1, Math.ceil(total / 45)), sug = Math.round(total / n);
      bits.push('Meta: ' + per + ' g de carbos por hora (~' + total + ' g en total), todo en bebida casera.');
      bits.push((n === 1 ? 'Una ánfora' : n + ' ánforas') + ' de 750 ml con ' + sug + ' g de azúcar y ~1.5 g de sal (~590 mg de sodio; si usas tu electrolito de 1 g, sin sal), a tragos cada 10–15 min.');
      bits.push(disc === 'bike' ? 'Agua sola aparte.' : 'Llévala en botella o cinturón y toma cada 15–20 min.');
      during = bits.join(' ');
    }
    out.push({ h: 'Durante', t: during });
    out.push({ h: 'Después', t: 'En la primera hora, plato completo: ~70 g de carbos y ~20 g de proteína (con verdura).' });
    return out;
  }

  /* ---------- CORRER ---------- */
  function run(it, ctx) {
    var l = level(ctx), km = it.km || 0, k = it.kind, rows = [], why, mins;
    var easyKm = km ? km + ' km' : 'la distancia del plan';
    if (k === 'interval' || k === 'pace') {
      var reps = l === 'g' ? 8 : l === 'y' ? 6 : 0;
      if (l === 'r') {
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
          { t: '12–' + (12 + reps * 2), name: reps + ' × (1 min fuerte + 1 min suave)', detail: 'Fuerte a 4:00–4:15 /km, suave trotando muy lento. Todas parejas, la última igual que la primera.', hr: '165–180 fuerte' },
          { t: 'final', name: 'Enfriamiento', detail: '10 min trote muy suave y caminar 3 min.', hr: '< 135' }
        ];
        mins = 12 + reps * 2 + 10;
      } else {
        var blocks = l === 'g' ? 2 : 1;
        why = whyLine(it, ctx, blocks + ' bloque' + (blocks > 1 ? 's' : '') + ' a ritmo de umbral');
        rows = [
          { t: '0–12', name: 'Calentamiento', detail: 'Trote suave 5:50–6:15 /km y 3 rectas de 20 s.', hr: '< 150' },
          { t: '12–' + (12 + blocks * 10 + (blocks - 1) * 3), name: blocks + ' × 10 min a ritmo sostenido' + (blocks > 1 ? ' (3 min suave entre bloques)' : ''), detail: 'A 4:40–4:55 /km, firme pero controlado: puedes decir frases cortas.', hr: '165–175' },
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
    return { why: why, rows: rows, table: false, tips: [], fuel: fuel('run', mins, isHard(it), ctx), meta: km ? km + ' km' : '' };
  }

  /* ---------- NADAR ---------- */
  function swim(it, ctx) {
    var l = level(ctx), wd = ctx && ctx.weekday, rows = [], why, meta, m = 0;
    function add(len, name, detail) { rows.push({ t: m + '–' + (m + len) + ' m', name: name + ' · ' + len + ' m', detail: detail }); m += len; }
    var MAT = 'Material: tabla, aletas, pullboy y paletas chicas. Si un hombro molesta, quita las paletas.';
    if (it.kind === 'technique' || wd === 'wednesday') {
      why = whyLine(it, ctx, 'es tu clase con coach, lo importante es seguir sus ejercicios');
      rows = [
        { t: 'Antes', name: 'Llega 15 min antes', detail: 'Calienta hombros con círculos de brazo y revisa que traes goggles y gorro.' },
        { t: 'Clase', name: 'Sigue al coach', detail: 'Técnica: posición del cuerpo, brazada y respiración. Pide una corrección concreta para practicar el sábado.' },
        { t: 'Después', name: 'Cena fuerte', detail: 'La cena es tu comida de recuperación: plato completo.' }
      ];
      return { why: why, rows: rows, table: false, tips: ['Anota qué te corrigió el coach: ese detalle es lo que repites en tus nados del fin de semana.'], fuel: fuel('swim', 0, false, ctx).filter(function (x) { return x.h !== 'Durante'; }), meta: 'clase con coach' };
    }
    var pad = l === 'r' ? '' : ' y paletas chicas';
    if (wd === 'saturday') {
      var pace = l === 'g' ? '1:55–2:00' : l === 'y' ? '2:00–2:05' : '2:10–2:20', out = l === 'g' ? '2:20' : l === 'y' ? '2:25' : '2:40', n = l === 'r' ? 6 : 8;
      why = whyLine(it, ctx, 'nado por tu cuenta con ritmo, mínimo 2 km (hoy 400 m en 8:00, la meta es 1:41 /100 m)');
      add(400, 'Calentamiento', 'Con aletas: 200 libre fácil + 4 × 50 (25 patada de lado + 25 nado), 15 s de pausa.');
      add(300, 'Técnica', '6 × 50 con el ejercicio del coach (catch-up o puño), sin material, 15 s de pausa.');
      add(n * 100, n + ' × 100 ' + (l === 'r' ? 'suaves' : 'a ritmo'), 'Sal cada ' + out + ' y nada a ' + pace + ' /100 m, todas parejas. Cuenta brazadas por largo y mantenlas iguales.');
      add(300, 'Pull', '3 × 100 con pullboy' + pad + ', respirando cada 3 brazadas, 20 s de pausa. Rotación de cadera, sin jalar de más.');
      add(200, 'Patada', '4 × 50 con tabla y aletas, patada angosta y pies cerca de la superficie, 20 s de pausa.');
      add(200, 'Suave', '200 libre muy relajado, soltando hombros.');
      meta = m + ' m · ~' + Math.round(m / 100 * 2.6) + ' min';
      return { why: why, rows: rows, table: false, tips: [MAT, 'Pausas fijas con el reloj en modo alberca 25 m. Si un 100 sale más lento que ' + (l === 'g' ? '2:05' : '2:10') + ', baja el ritmo en vez de pararte.', 'Una vez al mes cambia 4 × 100 por un tramo continuo de 400–800 m para practicar el ritmo de carrera.'], fuel: fuel('swim', m / 100 * 2.6, false, ctx), meta: meta };
    }
    why = whyLine(it, ctx, 'nado de recuperación de 2 km sin coach, todo suave');
    add(400, 'Calentamiento', '200 libre muy fácil + 4 × 50 (25 patada de lado con aletas + 25 nado), 15 s de pausa.');
    add(400, 'Patada y técnica', '4 × 50 patada con tabla y aletas (20 s) + 4 × 50 con ejercicio fingertip drag o catch-up (15 s).');
    add(600, 'Pull', '6 × 100 con pullboy a 2:00–2:10 /100 m, salida cada 2:30, respirando cada 3 brazadas.' + (l === 'r' ? '' : ' Los últimos 3 con paletas chicas si el hombro se siente bien.'));
    add(400, 'Aletas', '8 × 50 libre con aletas alargando la brazada: cuenta brazadas por largo y trata de bajarlas. 15 s de pausa.');
    add(200, 'Suave', '100 espalda + 100 libre muy lento.');
    meta = m + ' m · ~' + Math.round(m / 100 * 2.6) + ' min';
    return { why: why, rows: rows, table: false, tips: [MAT, 'Hoy no se busca ritmo: es soltar los hombros, alargar la brazada y recuperar.'], fuel: fuel('swim', m / 100 * 2.6, false, ctx), meta: meta };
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
    var l = level(ctx), wd = (ctx && ctx.weekday) || 'monday', k = it.kind, rows = [], why, total, mode, cum = 0;
    var suave = l === 'r' || (ctx && ctx.padelIntense) || wd === 'sunday';
    if (k === 'brick') mode = 'brick';
    else if (suave) mode = 'suave';
    else if (wd === 'monday' || k === 'interval') mode = 'calidad';
    else mode = 'z2';
    function pad(m) { return m + ':00'; }
    function r(min, name, pos, hr, cad, detail) { var a = cum; cum += min; rows.push({ t: pad(a) + '–' + pad(cum), name: name, pos: pos, hr: hr, cad: cad, detail: detail || '' }); }
    var A = 'Aero', N = 'Normal';
    function cadSet() { r(12, '4 × (1′ a 100–105 rpm + 2′ normal)', N, '< 155', '100–105 / 85–90', 'La cadencia sale de una marcha más ligera, no de empujar más fuerte.'); }

    if (mode === 'calidad') {
      var yellow = l === 'y';
      why = whyLine(it, ctx, yellow ? 'calidad con un tempo menos (amarillo)' : 'calidad: tres tempos en aero');
      r(10, 'Calentamiento', N, '< 135', '85–90');
      r(10, 'Z2 en aero', A, '138–148', '85–95');
      r(8, 'Tempo 1', A, '155–162', '88–95', 'Firme y parejo. Tú escoges la marcha que deje el pulso en rango.');
      r(4, 'Suave', N, '< 145', '85–90');
      r(8, 'Tempo 2', A, '155–162', '88–95');
      if (yellow) { r(10, 'Z2 en aero', A, '140–148', '85–95'); }
      else { r(4, 'Suave', N, '< 145', '85–90'); r(8, 'Tempo 3', A, '155–162', '88–95'); }
      r(yellow ? 5 : 8, 'Enfriamiento', N, '< 130', '85–90');
    } else if (mode === 'z2') {
      why = whyLine(it, ctx, 'Z2 larga con aero y cadencia');
      r(10, 'Calentamiento', N, '< 135', '85–90');
      r(10, 'Z2 en aero', A, '138–148', '85–95');
      r(1, 'Posición normal', N, '< 140', '85');
      r(10, 'Z2 en aero', A, '138–148', '85–95');
      r(1, 'Posición normal', N, '< 140', '85');
      r(10, 'Z2 en aero', A, '138–148', '85–95');
      cadSet();
      r(10, 'Enfriamiento', N, '< 130', '85–90');
    } else if (mode === 'brick') {
      why = whyLine(it, ctx, 'brick: bici y carrera, la bici termina ya a ritmo de carrera');
      r(10, 'Calentamiento', N, '< 135', '85–90');
      r(10, 'Z2 en aero', A, '138–148', '85–95');
      r(8, 'Tempo 1', A, '155–162', '88–95');
      r(4, 'Suave', N, '< 145', '85–90');
      r(8, 'Tempo 2', A, '155–162', '88–95');
      r(10, 'Z2 en aero', A, '140–148', '85–95');
      r(5, 'Ritmo de carrera', A, '150–158', '90–95', 'Sin enfriar: bájate y corre.');
      rows.push({ t: 'Transición', name: 'Menos de 2 min', pos: '—', hr: '—', cad: '—', detail: 'Zapatos y a correr, sin sentarte.' });
      rows.push({ t: 'Correr 0–5', name: 'Asentar', pos: '—', hr: '< 165', cad: '—', detail: '5:15–5:30 /km. La vez pasada el pulso se disparó: arranca más lento.' });
      rows.push({ t: 'Correr 5–20', name: 'Bloque de carrera', pos: '—', hr: '< 180', cad: '—', detail: '4:30–4:40 /km. Si el pulso pasa de 180, para. Lleva agua.' });
      rows.push({ t: 'Correr 20–25', name: 'Suave', pos: '—', hr: '< 150', cad: '—', detail: 'Trote muy suave y camina 5 min.' });
    } else if (l === 'r') {
      why = whyLine(it, ctx, 'recuperación en rojo: solo Z2 suave, todo en posición normal');
      r(10, 'Calentamiento', N, '< 135', '85–90');
      r(25, 'Z2 suave', N, '135–145', '85–90');
      r(5, 'Enfriamiento', N, '< 130', '85–90');
    } else {
      why = whyLine(it, ctx, 'bici suave de ~50 min: Z2 baja con aero suave y cadencia');
      r(10, 'Calentamiento', N, '< 135', '85–90');
      r(10, 'Z2 baja en aero', A, '135–145', '85–92', 'Aero suave, hombros y cuello sueltos.');
      r(1, 'Posición normal', N, '< 140', '85');
      r(10, 'Z2 baja en aero', A, '135–145', '85–92');
      r(1, 'Posición normal', N, '< 140', '85');
      cadSet();
      r(6, 'Enfriamiento', N, '< 130', '85–90');
    }
    total = cum;
    var tips = ['Ruta: ' + (ROUTES[wd] || 'una ruta plana') + '. Cambia respecto a la última.',
      'Marchas (MyShift, empieza en la 15): en plano ~14–16, la que deje el pulso en rango a 85–90 rpm. Guíate por pulso, no por velocidad.',
      'Aero en bloques de máximo 10 min con 1 min normal. Si molesta el sillín o el cuello, acorta el bloque.',
      'Al terminar: manda la foto del resumen de MyWhoosh y registra "Bici indoor" en el Garmin.'];
    return { why: why, rows: rows, table: true, tips: tips, fuel: fuel('bike', total, mode === 'calidad' || mode === 'brick', ctx), meta: total + ' min' };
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

  /* ---------- AL RELOJ (texto para el calendario de Intervals.icu -> Garmin) ----------
     Intervals no acepta bpm absolutos: los trotes van con ritmo (/km). Solo carrera. */
  var KIND_ES = { easy: 'Trote facil', interval: 'Intervalos', pace: 'Ritmo sostenido', long: 'Largo facil' };
  function P(a, b) { return a + '/km-' + b + '/km Pace'; }
  function watch(it, ctx) {
    if (!it || it.discipline !== 'run') return null;
    var l = level(ctx || {}), k = it.kind, km = it.km || 0, L = [], mins, easy = P('5:50', '6:15'), slow = P('6:30', '7:30');
    if ((k === 'interval' || k === 'pace') && l !== 'r') {
      if (k === 'interval') {
        var reps = l === 'g' ? 8 : 6;
        L.push('- Calentamiento 12m ' + easy, reps + 'x', '- Fuerte 1m ' + P('4:00', '4:15'), '- Suave 1m ' + slow, '- Enfriamiento 10m ' + slow);
        mins = 12 + reps * 2 + 10;
      } else {
        var blocks = l === 'g' ? 2 : 1;
        L.push('- Calentamiento 12m ' + easy);
        if (blocks > 1) L.push(blocks + 'x', '- Bloque 10m ' + P('4:40', '4:55'), '- Suave 3m ' + slow);
        else L.push('- Bloque 10m ' + P('4:40', '4:55'));
        L.push('- Enfriamiento 10m ' + slow);
        mins = 12 + blocks * 10 + (blocks - 1) * 3 + 10;
      }
    } else if (k === 'long') {
      var dur = km ? Math.round(km * 6) : 60;
      L.push('- Inicio 10m ' + P('6:10', '6:25'), '- Largo ' + (dur - 20) + 'm ' + (l === 'g' ? P('5:45', '6:00') : P('6:00', '6:20')), '- Cierre 10m ' + slow);
      mins = dur;
    } else {
      var d = km ? Math.round(km * 6.1) : 30;
      L.push('- Calentamiento 5m ' + slow, '- Trote ' + (d - 8) + 'm ' + easy, '- Enfriamiento 3m ' + slow);
      mins = d;
    }
    var kindName = (l === 'r' && (k === 'interval' || k === 'pace')) ? 'easy' : k;
    return { name: ('Row - ' + (KIND_ES[kindName] || 'Trote') + (km ? ' ' + km + ' km' : '')).slice(0, 80), type: 'Run', text: L.join('\n'), minutes: mins };
  }

  window.PlanEngine = {
    build: function (it, ctx) {
      var f = it.discipline === 'run' ? run : it.discipline === 'swim' ? swim : it.discipline === 'bike' ? bike : it.discipline === 'strength' ? strength : null;
      if (!f) return null;
      return f(it, ctx || {});
    },
    isHard: isHard,
    watch: watch,
    ORDER: ['run', 'swim', 'bike', 'strength']
  };
})();
