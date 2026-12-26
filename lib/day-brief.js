// =============================================================
// Server-side day brief — everything the morning message needs, read
// with no browser open: WHOOP (lib/whoop-server.js), Garmin
// (lib/garmin.js), Cronometer cache, habits, water, Daily Stack,
// Training state, plan, weekly rhythm and the day's score.
//
// The score is computed by the SAME browser libraries the pages use
// (daylib.js, cronometer-lib.js, score-lib.js), run in a vm sandbox
// with a localStorage built from the app_state mirrors — so the number
// matches main.html's weekly loop for a past day (no WHOOP strain
// override, no auto-threshold habits), never a second implementation.
// =============================================================
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { readAppState, garminStore } from './server-store.js';
import { whoopDays } from './whoop-server.js';
import { fetchGarminActivities } from './garmin.js';

// Modo vacaciones: profile.vacation = { on, from, to, wake, sleep } (YYYY-MM-DD).
// Dentro del rango se ignora el horario de escuela (dayRingSchedule).
// El primer evento con hora del calendario puede adelantar el despertar (evento − 90 min de arreglo/traslado).
function hhmmCdmx(iso) {
  return new Date(iso).toLocaleTimeString('en-GB', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hour12: false });
}
function wakeWithCalendar(base, cal) {
  if (!base || !cal || !cal.events) return base;
  const first = cal.events.filter((e) => !e.allDay && e.start).sort((a, b) => new Date(a.start) - new Date(b.start))[0];
  if (!first) return base;
  const [h, m] = hhmmCdmx(first.start).split(':').map(Number);
  const startMin = h * 60 + m, wakeParts = String(base.wake || '08:00').split(':').map(Number), wakeMin = wakeParts[0] * 60 + (wakeParts[1] || 0);
  const need = startMin - 90;
  if (need >= wakeMin || need < 0) return Object.assign({}, base, { firstEvent: { title: first.title, at: hhmmCdmx(first.start) } });
  const hh = String(Math.floor(need / 60)).padStart(2, '0'), mm = String(need % 60).padStart(2, '0');
  return Object.assign({}, base, { wake: hh + ':' + mm, wakeReason: 'evento temprano: ' + first.title + ' ' + hhmmCdmx(first.start), firstEvent: { title: first.title, at: hhmmCdmx(first.start) } });
}

function isVacation(profile, dateKey) {
  const v = profile && profile.vacation;
  return !!(v && v.on && v.from && v.to && dateKey >= v.from && dateKey <= v.to);
}
function vacationWakeSleep(profile, dateKey) {
  if (!isVacation(profile, dateKey)) return null;
  const v = profile.vacation;
  return { wake: v.wake || '08:00', sleep: v.sleep || '23:30' };
}

export const DEFAULT_TZ = 'America/Mexico_City';
const BROWSER_LIBS = ['daylib.js', 'cronometer-lib.js', 'score-lib.js'];

function libSource(name) {
  const candidates = [path.join(process.cwd(), name), path.join(path.dirname(new URL(import.meta.url).pathname), '..', name)];
  for (const p of candidates) { try { return fs.readFileSync(p, 'utf8'); } catch (e) {} }
  throw new Error('missing ' + name);
}

// localStorage values are JSON strings; app_state mirrors hold parsed values.
export function buildStorage(mirrors) {
  const map = {};
  for (const m of mirrors) {
    if (!m) continue;
    for (const [k, v] of Object.entries(m)) {
      if (k === '_meta') continue;
      map[k] = typeof v === 'string' ? v : JSON.stringify(v);
    }
  }
  return {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null),
    setItem: (k, v) => { map[k] = String(v); },
    removeItem: (k) => { delete map[k]; },
  };
}

export function loadBrowserLibs(storage) {
  const ctx = { localStorage: storage, console, setTimeout, clearTimeout, fetch: async () => { throw new Error('no fetch on server'); } };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of BROWSER_LIBS) vm.runInContext(libSource(f), ctx, { filename: f });
  return { DayLib: ctx.DayLib, CronoLib: ctx.CronoLib, ScoreLib: ctx.ScoreLib };
}

export function addDays(key, n) {
  const d = new Date(key + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function mondayOf(key) {
  const d = new Date(key + 'T12:00:00Z');
  return addDays(key, -((d.getUTCDay() + 6) % 7));
}
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
export function weekdayOf(key) { return WEEKDAYS[new Date(key + 'T12:00:00Z').getUTCDay()]; }
const r1 = (x) => Math.round((Number(x) || 0) * 10) / 10;

// ---------- pure pieces (unit-tested) ----------

// The checkpoint whose canonical Mon-Sun week contains `dateKey`
// (same median-day mapping as main.html / plan.html).
export function checkpointFor(plan, dateKey) {
  const cps = (plan && plan.weeklyCheckpoints) || [];
  const mon = mondayOf(dateKey);
  return cps.find((cp) => cp && cp.weekStartDate && mondayOf(addDays(cp.weekStartDate, 3)) === mon) || null;
}

export function activePlan(plans) {
  const act = (plans || []).filter((p) => p && p.status === 'active');
  act.sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || '')));
  return act[0] || null;
}

const BIKE_TYPES = /cycl|bike|ride|spin/i;
const SWIM_TYPES = /swim/i;
const RUN_TYPES = /^running$|run/i;
export function weekTotals(activities, workoutDone, fromKey, toKey) {
  const out = { runKm: 0, bikeKm: 0, swimSessions: 0, swimMeters: 0, strengthSessions: 0 };
  for (const a of activities || []) {
    if (!a || !a.dateKey || a.dateKey < fromKey || a.dateKey > toKey) continue;
    const t = String(a.activityTypeId || '');
    const km = Number(a.distanceKm) || 0;
    if (SWIM_TYPES.test(t)) { out.swimSessions++; out.swimMeters += Math.round(km * 1000); }
    else if (BIKE_TYPES.test(t)) out.bikeKm += km;
    else if (RUN_TYPES.test(t)) out.runKm += km;
  }
  for (const [k, v] of Object.entries(workoutDone || {})) if (v && k >= fromKey && k <= toKey) out.strengthSessions++;
  out.runKm = r1(out.runKm); out.bikeKm = r1(out.bikeKm);
  return out;
}

export function garminTotals(list, fromKey, toKey) {
  const out = { runKm: 0, bikeKm: 0, swimSessions: 0, swimMeters: 0 };
  for (const a of list || []) {
    const k = String(a.startLocal || '').slice(0, 10);
    if (!k || k < fromKey || k > toKey) continue;
    const km = (Number(a.distanceMeters) || 0) / 1000;
    const t = String(a.typeKey || '');
    if (/swim/.test(t)) { out.swimSessions++; out.swimMeters += Math.round(km * 1000); }
    else if (/cycl|bik|ride/.test(t)) out.bikeKm += km;
    else if (/run/.test(t)) out.runKm += km;
  }
  out.runKm = r1(out.runKm); out.bikeKm = r1(out.bikeKm);
  return out;
}

// Same rule as gym.html's pickRoutineByRecovery.
export function pickStrengthRoutine(routines, dayId, logs, recoveryPct, todayKey) {
  const list = (routines || []).filter((r) => r && (r.linkedDayTypes || []).indexOf(dayId) !== -1);
  if (!list.length) return null;
  const tierOf = (r) => r.recoveryTier || 'green';
  let order = null; let zone = null;
  if (recoveryPct != null) {
    if (recoveryPct >= 67) { order = ['green', 'yellow', 'red']; zone = 'green'; }
    else if (recoveryPct >= 34) { order = ['yellow', 'red']; zone = 'yellow'; }
    else { order = ['red']; zone = 'red'; }
  }
  let candidates = list.slice();
  if (order) {
    const ranked = [];
    order.forEach((t) => list.forEach((r) => { if (tierOf(r) === t) ranked.push(r); }));
    if (ranked.length) candidates = ranked;
  }
  const cutoff = addDays(todayKey, -5);
  const doneRecently = (r) => {
    const ids = new Set((r.exercises || []).map((x) => x.exerciseId));
    return Object.keys(logs || {}).some((exId) => ids.has(exId) && (logs[exId] || []).some((l) => l && l.routineId === r.id && String(l.date || '').slice(0, 10) >= cutoff));
  };
  const fresh = candidates.filter((r) => !doneRecently(r));
  const routine = fresh[0] || candidates[0];
  return { name: routine.name, tier: tierOf(routine), recoveryZone: zone, dropOneSet: zone === 'yellow' && tierOf(routine) !== 'red', exercises: (routine.exercises || []).length };
}

// ---------- the day score (browser libraries) ----------
export function scoreDay(libs, ctx, dk) {
  const { CronoLib, ScoreLib } = libs;
  const weekMonday = mondayOf(dk);
  let nutrition = { available: false };
  let food = null;
  if (ctx.crono && Array.isArray(ctx.crono.rows) && Array.isArray(ctx.crono.headers)) {
    const dates = CronoLib.listAvailableDates(ctx.crono.rows, ctx.crono.headers);
    if (dates.indexOf(dk) !== -1) {
      const targets = CronoLib.loadTargets();
      const totals = CronoLib.sumNutrientsForDate(ctx.crono.rows, ctx.crono.headers, dk, targets);
      const { score } = CronoLib.computeScore(totals, targets);
      food = { kcal: Math.round(totals.energy || 0), proteinG: Math.round(totals.protein || 0), carbsG: Math.round(totals.carbs || 0), fatG: Math.round(totals.fat || 0), sodiumMg: Math.round(totals.sodium || 0), nutritionScore: score };
      if (score != null) nutrition = { available: true, fraction: score / 100, energyKcal: Number(totals.energy) || 0 };
    }
  }
  const manual = ScoreLib.scoreManualHabitsForDate(ctx.habitConfig, ctx.entriesByDate, dk, weekMonday);
  const stack = ScoreLib.computeStackCategory(dk);
  const water = ScoreLib.computeWaterCategory(dk);
  const strength = ScoreLib.computeStrengthCategory(dk);
  const cardio = ScoreLib.computeCardioCategory(dk, weekMonday);
  const training = ScoreLib.combineTrainingFraction(strength, cardio);
  const habits = manual.possible > 0 ? { available: true, fraction: manual.earned / manual.possible } : { available: false };
  const score = ScoreLib.combineWeightedCategories([
    { key: 'habits', c: habits }, { key: 'training', c: training }, { key: 'nutrition', c: nutrition },
    { key: 'water', c: water }, { key: 'dailyStack', c: stack },
  ], ctx.weights);
  const nothingLogged = !ScoreLib.dayHasAnyLog(dk, dk, ctx.entriesByDate, nutrition, stack);
  const pct = (c) => (c && c.available ? Math.round(c.fraction * 100) : null);
  return {
    score: nothingLogged ? null : score,
    nothingLogged,
    categories: { habitsPct: pct(habits), trainingPct: pct(training), nutritionPct: pct(nutrition), waterPct: pct(water), dailyStackPct: pct(stack) },
    food: food && food.kcal > 0 ? food : null,
    water: water.available ? water.detail : null,
    habits: (manual.breakdown || []).map((b) => ({ name: b.label, status: b.status })),
  };
}

// ---------- assembling ----------
async function apiGet(origin, p, fetchImpl) {
  const r = await fetchImpl(origin + p, { headers: { 'x-dashboard-secret': process.env.DASHBOARD_SECRET || '' } });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error(p + ' -> ' + r.status);
  return j;
}

export function todayKeyFor(libs, profile, tz, now) {
  return libs.DayLib.effectiveDateKey(now || new Date(), Object.assign({}, profile || {}, { timezone: tz }));
}

// opts: { origin, date?: 'YYYY-MM-DD' (the day being planned; default today), fetchImpl }
export async function buildDailyBrief(opts) {
  const fetchImpl = opts.fetchImpl || fetch;
  const origin = opts.origin;
  const notes = [];
  const soft = async (label, fn, fallback) => { try { return await fn(); } catch (e) { notes.push(label + ': ' + (e.code || e.message || String(e))); return fallback; } };

  const [settingsJ, health, poCoach, cronoLocal, cronoRow] = await Promise.all([
    soft('general-settings', () => apiGet(origin, '/api/sync-state?resource=general-settings', fetchImpl), { settings: {} }),
    soft('health', () => readAppState('health', fetchImpl), null),
    soft('training', () => readAppState('po-coach', fetchImpl), null),
    soft('cronometer targets', () => readAppState('cronometer-local', fetchImpl), null),
    soft('cronometer', () => readAppState('cronometer', fetchImpl), null),
  ]);
  const profile = (settingsJ && settingsJ.settings) || {};
  const tz = profile.timezone && profile.timezone !== 'auto' ? profile.timezone : DEFAULT_TZ;
  const mirrors = [health && health.data, poCoach && poCoach.data, cronoLocal && cronoLocal.data, { 'dashboard:general_settings': Object.assign({}, profile, { timezone: tz }) }];
  const storage = buildStorage(mirrors);
  const libs = loadBrowserLibs(storage);

  const today = opts.date || todayKeyFor(libs, profile, tz);
  const yesterday = addDays(today, -1);
  const weekMon = mondayOf(today);
  const lastWeekMon = addDays(weekMon, -7);

  // Cronometer: refresh the server cache at most once per ~10 h (Cronometer caps exports ~10/day).
  let crono = cronoRow && cronoRow.data;
  const syncedAt = crono && Date.parse(crono.syncedAt || '');
  if (!crono || !syncedAt || Date.now() - syncedAt > 10 * 3600000) {
    await soft('cronometer sync', async () => { await apiGet(origin, '/api/cronometer-data?type=dailySummary&days=3', fetchImpl); }, null);
    const fresh = await soft('cronometer', () => readAppState('cronometer', fetchImpl), null);
    if (fresh && fresh.data) crono = fresh.data;
  }

  const [habitJ, habitsJ, plansJ, rhythmJ, availJ, restrJ, whoop, garmin] = await Promise.all([
    soft('habit-config', () => apiGet(origin, '/api/sync-state?resource=habit-config', fetchImpl), null),
    soft('daily-habits', () => apiGet(origin, '/api/sync-state?resource=daily-habits&from=' + lastWeekMon + '&to=' + today, fetchImpl), { days: [] }),
    soft('plans', () => apiGet(origin, '/api/sync-state?resource=plans', fetchImpl), { plans: [] }),
    soft('weekly-rhythm', () => apiGet(origin, '/api/sync-state?resource=weekly-rhythm', fetchImpl), {}),
    soft('training-availability', () => apiGet(origin, '/api/sync-state?resource=training-availability', fetchImpl), {}),
    soft('restrictions', () => apiGet(origin, '/api/sync-state?resource=restrictions&asOf=' + today, fetchImpl), {}),
    soft('whoop', () => whoopDays(addDays(today, -7), today, tz, fetchImpl), null),
    soft('garmin', () => (process.env.GARMIN_PERSONAL_API_KEY ? fetchGarminActivities(process.env.GARMIN_PERSONAL_API_KEY, lastWeekMon, today, fetchImpl, fetchImpl === fetch ? garminStore : null) : Promise.reject(new Error('GARMIN_PERSONAL_API_KEY missing'))), []),
  ]);

  const habitConfigRaw = habitJ && habitJ.config && Array.isArray(habitJ.config.habits) && habitJ.config.habits.length ? habitJ.config : libs.ScoreLib.defaultHabitConfig();
  const habitConfig = { habits: habitConfigRaw.habits.map(libs.ScoreLib.normalizeHabit) };
  const entriesByDate = {};
  ((habitsJ && habitsJ.days) || []).forEach((row) => { entriesByDate[row.date] = row.entries; });
  const weights = profile.categoryWeights || libs.DayLib.DEFAULT_PROFILE.categoryWeights;
  const scoreCtx = { crono, habitConfig, entriesByDate, weights };

  const pc = (poCoach && poCoach.data) || {};
  const coach = pc.po_coach_v1 || {};
  const activities = Array.isArray(pc.po_coach_activities) ? pc.po_coach_activities : [];
  const workoutDone = pc.po_coach_workout_done || {};

  const plan = activePlan(plansJ && plansJ.plans);
  const cp = plan ? checkpointFor(plan, today) : null;
  const rhythm = (rhythmJ && rhythmJ.rhythm) || {};
  const template = (availJ && availJ.template) || {};
  const wd = weekdayOf(today);
  const calToday = await soft('calendar', () => apiGet(origin, '/api/sync-state?resource=calendar-day&date=' + today, fetchImpl), null);
  const whoopToday = whoop && whoop[today] ? whoop[today] : null;
  const whoopYesterday = whoop && whoop[yesterday] ? whoop[yesterday] : null;
  const fbDay = (coach.days || []).find((d) => /full\s*body/i.test(d.name || ''));
  const strengthToday = (rhythm[wd] || []).some((e) => e && e.discipline === 'strength');
  const routinePick = strengthToday && fbDay ? pickStrengthRoutine(coach.routines, fbDay.id, coach.logs, whoopToday ? whoopToday.recoveryPct : null, today) : null;

  const garminDay = (k) => (garmin || []).filter((a) => String(a.startLocal || '').slice(0, 10) === k).map((a) => ({
    sport: a.sportName, km: a.distanceMeters ? r1(a.distanceMeters / 1000) : null, minutes: a.durationMin != null ? Math.round(a.durationMin) : null, avgHr: a.heartRate || null, start: String(a.startLocal || '').slice(11, 16),
  }));
  const rowDay = (k) => activities.filter((a) => a && a.dateKey === k).map((a) => ({ type: a.activityTypeId, km: a.distanceKm != null ? r1(a.distanceKm) : null, minutes: a.durationMin != null ? Math.round(a.durationMin) : null }));

  const dayCount = (k) => Math.round((Date.parse(k + 'T12:00:00Z') - Date.parse(today + 'T12:00:00Z')) / 86400000);

  const yScore = scoreDay(libs, scoreCtx, yesterday);
  const activeRestrictions = ((restrJ && restrJ.restrictions) || []).filter((r) => r && !r.endedAt && r.status !== 'ended' && r.status !== 'resolved');

  return {
    generatedAt: new Date().toISOString(),
    timezone: tz,
    today, yesterday, weekday: wd,
    yesterdayReview: {
      whoop: whoopYesterday,
      sleepLastNight: whoopToday ? { hours: whoopToday.sleepHours, performancePct: whoopToday.sleepPerformancePct } : null,
      training: {
        garmin: garminDay(yesterday),
        loggedInRow: rowDay(yesterday),
        strengthDone: !!workoutDone[yesterday],
        planned: rhythm[weekdayOf(yesterday)] || [],
      },
      food: yScore.food,
      water: yScore.water,
      habits: yScore.habits,
      score: yScore.score,
      nothingLogged: yScore.nothingLogged,
      categories: yScore.categories,
    },
    today: {
      whoop: whoopToday,
      planned: rhythm[wd] || [],
      availability: template[wd] || null,
      wakeSleep: wakeWithCalendar(vacationWakeSleep(profile, today) || (profile.dayRingSchedule || {})[wd] || null, calToday),
      calendar: calToday ? calToday.events : null,
      vacation: isVacation(profile, today),
      strength: strengthToday ? { mode: coach.strengthMode || null, suggestedRoutine: routinePick } : null,
      activeRestrictions: activeRestrictions.map((r) => r.text || r.description || r.id),
      habits: habitConfig.habits.map((h) => h.name),
    },
    plan: plan ? {
      title: plan.goalDescription || plan.name || null,
      startDate: plan.startDate, endDate: plan.endDate, raceDate: plan.raceDate || null,
      daysToRace: plan.raceDate ? dayCount(plan.raceDate) : null,
      started: today >= (plan.startDate || ''),
      thisWeek: cp ? { weekNumber: cp.weekNumber, targets: cp.disciplines || null, note: cp.note || null } : null,
    } : null,
    thisWeek: {
      from: weekMon, to: today,
      loggedInRow: weekTotals(activities, workoutDone, weekMon, today),
      garmin: garminTotals(garmin, weekMon, today),
    },
    notes,
  };
}
