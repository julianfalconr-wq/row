// lib/week-review.js: semana con enfermedad, semana en curso y comparación justa.
//   node tests/smoke-week-review.cjs
const path = require('path'); const ROOT = path.join(__dirname, '..');
let failed = 0; const check = (n, c, x) => { if (c) console.log('PASS: ' + n); else { failed++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
(async () => {
  process.chdir(ROOT);
  const db = await import(path.join(ROOT, 'lib/day-brief.js')), { computeWeek } = await import(path.join(ROOT, 'lib/week-review.js'));
  const libs = db.loadBrowserLibs(db.buildStorage([]));
  const H = (id, name, goal, quit, adv) => ({ id, name, points: 5, dailyGoal: goal, buildOrQuit: quit ? 'quit' : 'build', advanced: adv || null });
  const g = (d, typeKey, m, min) => ({ startLocal: d + 'T11:00:00', typeKey, distanceMeters: m, durationMin: min });
  const base = () => ({
    monday: '2026-12-21', today: '2026-12-24', libs,
    scoreCtx: { crono: null, weights: { habits: 100 }, habitConfig: { habits: [H('read', 'Read', 1), H('walk', 'Walks', 3), H('np', 'No X', 1, true, { zeroTolerance: true })] },
      entriesByDate: { '2026-12-21': { read: { value: 1 }, walk: { value: 3 }, np: { value: 0 } }, '2026-12-22': { read: { value: 1 }, walk: { value: 1 }, np: { value: 1 } }, '2026-12-23': { read: { na: true }, _pain: {} }, '2026-12-24': { _pain: {} } } },
    whoop: { '2026-12-21': { recoveryPct: 35, sleepHours: 6 }, '2026-12-22': { recoveryPct: 7, sleepHours: 11 }, '2026-12-14': { recoveryPct: 80, sleepHours: 8 }, '2026-12-20': { recoveryPct: 10 } },
    garmin: [g('2026-12-21', 'indoor_cycling', 20000, 45), g('2026-12-15', 'running', 6000, 36), g('2026-12-19', 'running', 10000, 60)],
    rowActivities: [{ dateKey: '2026-12-21', activityTypeId: 'cycling', distanceKm: 20, durationMin: 45 }, { dateKey: '2026-12-22', activityTypeId: 'running', distanceKm: 4, durationMin: 25 }],
    workoutDone: { '2026-12-21': '2026-12-21T20:00:00Z' },
    rhythm: { monday: [{ discipline: 'bike', km: 20 }, { discipline: 'strength' }], tuesday: [{ discipline: 'run', km: 4 }], thursday: [{ discipline: 'rest' }], saturday: [{ discipline: 'run', km: 10 }] },
    sickRanges: [{ from: '2026-12-22', to: '2026-12-23' }],
  });
  const w = computeWeek(base());
  check('7 días, los que faltan van como futuros', w.days.length === 7 && w.days.filter((d) => d.future).length === 3 && w.partial === true);
  check('una bici en Garmin y en Row cuenta una vez', w.totals.km.bike === 20 && w.plan.bike.doneSessions === 1, w.totals);
  check('lo anotado solo en Row también cuenta', w.totals.km.run === 4);
  check('sesiones = bici + fuerza + correr', w.totals.sessions === 3, w.totals.sessions);
  check('plan de la semana y lo que tocaba hasta hoy', w.plan.run.km === 14 && w.plan.run.dueKm === 4, w.plan.run);
  check('descanso no es una sesión planeada', w.days[3].planned.length === 0);
  check('compara contra los mismos días de la semana pasada (sin sáb ni dom)', w.prev.km.run === 6 && w.prev.recovery === 80, w.prev);
  check('promedio de recuperación solo con días que tienen dato', w.totals.recovery === 21, w.totals.recovery);
  check('días de enfermedad marcados', w.days[1].sick && w.days[2].sick && !w.days[0].sick);
  const hb = Object.fromEntries(w.habits.list.map((h) => [h.name, h]));
  check('día con solo dolor no cuenta como día marcado', w.habits.loggedDays === 3, w.habits.loggedDays);
  check('no aplica sale del total', hb.Read.done === 2 && hb.Read.of === 2 && hb.Read.cells[2] === 'na', hb.Read);
  check('a medias no es cumplido', hb.Walks.done === 1 && hb.Walks.cells[1] === 'no', hb.Walks);
  check('evitar: fallado se distingue', hb['No X'].cells[1] === 'fail', hb['No X']);
  const e = computeWeek(Object.assign(base(), { garmin: [], rowActivities: [], workoutDone: {}, whoop: {}, rhythm: null, missing: ['garmin'] }));
  check('sin datos no inventa ceros de recuperación', e.totals.recovery === null && e.totals.sleepH === null && e.missing[0] === 'garmin');
  console.log(failed ? failed + ' FAILURE(S)' : 'ALL PASS'); process.exit(failed ? 1 : 0);
})();
