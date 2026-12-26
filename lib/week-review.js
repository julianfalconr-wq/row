// =============================================================
// Resumen semanal, sin IA: junta por día lo que ya hay (WHOOP, Garmin,
// Row, hábitos, comida, plan de la semana) y suma la semana y la anterior.
// computeWeek() es puro (probado en tests/smoke-week-review.cjs); quien lee
// los datos es api/sync-state.js (resource=week-review).
// =============================================================
import { addDays, weekdayOf, scoreDay } from './day-brief.js';

const r1 = (x) => Math.round((Number(x) || 0) * 10) / 10;
const avg = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
export function disciplineOf(a) {
  const t = String(a.typeKey || a.sportName || a.activityTypeId || '').toLowerCase();
  if (/swim|nado/.test(t)) return 'swim';
  if (/cycl|bik|ride|bici/.test(t)) return 'bike';
  if (/run|jog|correr/.test(t)) return 'run';
  if (/strength|fuerza/.test(t)) return 'strength';
  return 'other';
}

function dayOf(key, x) {
  const w = (x.whoop && x.whoop[key]) || {};
  const done = (x.garmin || []).filter((a) => String(a.startLocal || '').slice(0, 10) === key)
    .map((a) => ({ d: disciplineOf(a), km: a.distanceMeters ? r1(a.distanceMeters / 1000) : 0, min: Math.round(a.durationMin || 0) }));
  // Lo registrado a mano en Row solo cuenta si Garmin no trae esa disciplina ese día.
  (x.rowActivities || []).filter((a) => a && a.dateKey === key).forEach((a) => {
    const d = disciplineOf(a);
    if (d !== 'other' && !done.some((y) => y.d === d)) done.push({ d, km: r1(a.distanceKm), min: Math.round(a.durationMin || 0) });
  });
  if (x.workoutDone && x.workoutDone[key] && !done.some((y) => y.d === 'strength')) done.push({ d: 'strength', km: 0, min: 0 });
  const planned = (x.rhythm[weekdayOf(key)] || []).filter((e) => e && e.discipline && e.discipline !== 'rest').map((e) => ({ d: e.discipline, km: Number(e.km) || 0, kind: e.kind || null }));
  const future = key > x.today;
  const s = future ? null : scoreDay(x.libs, x.scoreCtx, key);
  return {
    date: key, future, today: key === x.today,
    recovery: w.recoveryPct ?? null, sleepH: w.sleepHours ?? null, sleepPct: w.sleepPerformancePct ?? null, strain: w.strain ?? null, hrv: w.hrvMs ?? null,
    planned, done: future ? [] : done,
    score: s ? s.score : null, food: s && s.food ? { kcal: s.food.kcal, proteinG: s.food.proteinG } : null,
    sick: (x.sickRanges || []).some((r) => key >= r.from && key <= r.to),
  };
}

function totals(days) {
  const past = days.filter((d) => !d.future), all = [].concat(...past.map((d) => d.done));
  const km = (k) => r1(all.filter((a) => a.d === k).reduce((s, a) => s + a.km, 0));
  const rec = avg(past.map((d) => d.recovery)), sl = avg(past.map((d) => d.sleepH));
  const food = past.map((d) => d.food).filter(Boolean);
  return {
    minutes: all.reduce((s, a) => s + a.min, 0), sessions: all.filter((a) => a.d !== 'other').length,
    km: { run: km('run'), bike: km('bike'), swim: km('swim') }, strength: all.filter((a) => a.d === 'strength').length,
    recovery: rec == null ? null : Math.round(rec), sleepH: sl == null ? null : r1(sl),
    foodDays: food.length, kcal: food.length ? Math.round(avg(food.map((f) => f.kcal))) : null, proteinG: food.length ? Math.round(avg(food.map((f) => f.proteinG))) : null,
  };
}

function habitsOf(days, x) {
  const { ScoreLib } = x.libs, e = x.scoreCtx.entriesByDate;
  const logged = days.filter((d) => !d.future && e[d.date] && Object.keys(e[d.date]).some((k) => k.charAt(0) !== '_'));
  const list = x.scoreCtx.habitConfig.habits.filter((h) => !(h.advanced && h.advanced.autoThreshold)).map((h) => {
    const quit = h.buildOrQuit === 'quit';
    const cells = days.map((d) => {
      if (d.future || !logged.includes(d)) return null;
      const en = e[d.date][h.id];
      if (en && en.na === true) return 'na';
      const b = ScoreLib.scoreManualHabitsForDate({ habits: [h] }, e, d.date, x.monday).breakdown[0];
      if (b && b.earnedPts >= b.points && b.points > 0) return 'ok';
      return quit && en && Number(en.value) > 0 ? 'fail' : 'no';
    });
    const of = cells.filter((c) => c && c !== 'na').length;
    return { name: h.name, quit, cells, done: cells.filter((c) => c === 'ok').length, of };
  });
  const of = list.reduce((s, h) => s + h.of, 0);
  return { loggedDays: logged.length, pct: of ? Math.round(list.reduce((s, h) => s + h.done, 0) / of * 100) : null, list };
}

// x: { monday, today, libs, scoreCtx, whoop, garmin, rowActivities, workoutDone, rhythm, sickRanges, missing }
export function computeWeek(x) {
  x.rhythm = x.rhythm || {};
  const days = [], prev = [];
  for (let i = 0; i < 7; i++) { days.push(dayOf(addDays(x.monday, i), x)); prev.push(dayOf(addDays(x.monday, i - 7), x)); }
  const past = days.filter((d) => !d.future);
  const plan = {};
  ['run', 'bike', 'swim', 'strength'].forEach((k) => {
    const all = [].concat(...days.map((d) => d.planned)).filter((p) => p.d === k), so = [].concat(...past.map((d) => d.planned)).filter((p) => p.d === k);
    const sum = (a) => r1(a.reduce((s, p) => s + p.km, 0));
    plan[k] = { sessions: all.length, km: sum(all), dueSessions: so.length, dueKm: sum(so), doneSessions: [].concat(...past.map((d) => d.done)).filter((a) => a.d === k).length };
  });
  // La semana pasada se compara hasta el mismo día: medio contra medio, no medio contra completa.
  const upTo = Math.max(1, past.length);
  return {
    from: x.monday, to: addDays(x.monday, 6), today: x.today, partial: x.today < addDays(x.monday, 6),
    days, plan, totals: totals(days), prev: totals(prev.slice(0, upTo)), habits: habitsOf(days, x), prevHabitsPct: habitsOf(prev.slice(0, upTo), Object.assign({}, x, { monday: addDays(x.monday, -7) })).pct,
    missing: x.missing || [],
  };
}
