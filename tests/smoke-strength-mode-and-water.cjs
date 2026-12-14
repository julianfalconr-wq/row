// Strength split mode (PPL / Full Body) + the topbar water pill's cloud merge.
//   node tests/smoke-strength-mode-and-water.cjs
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
let failed = 0;
const check = (name, cond, extra) => { if (cond) console.log('PASS: ' + name); else { failed++; console.log('FAIL: ' + name + (extra ? ' -> ' + extra : '')); } };
function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  if (start === -1) throw new Error('missing function ' + name);
  let depth = 0;
  for (let j = src.indexOf('{', start); j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}') { depth--; if (depth === 0) return src.slice(start, j + 1); }
  }
  throw new Error('unterminated ' + name);
}
function extractConst(src, name) {
  const start = src.indexOf('const ' + name + ' =');
  if (start === -1) throw new Error('missing const ' + name);
  return src.slice(start, src.indexOf(';', start) + 1);
}
(async () => {
  const gym = fs.readFileSync(path.join(ROOT, 'gym.html'), 'utf8');
  const sb = {};
  vm.createContext(sb);
  vm.runInContext([
    extractConst(gym, 'STRENGTH_MODE_PPL_KINDS'), extractConst(gym, 'STRENGTH_MODE_WEEKDAYS'),
    extractFn(gym, 'rhythmForStrengthMode'), extractFn(gym, 'resolveRhythmStrengthDayType'),
    'this.r = rhythmForStrengthMode; this.res = resolveRhythmStrengthDayType;',
  ].join('\n'), sb);
  const rhythm = {
    monday: [{ discipline: 'strength', kind: 'auto', note: 'Full body' }, { discipline: 'bike', kind: 'interval', km: 20 }],
    wednesday: [{ discipline: 'run', kind: 'easy' }, { discipline: 'strength', kind: 'auto' }],
    saturday: [{ discipline: 'strength', kind: 'auto' }],
    longRunCapKm: 15,
  };
  const fb = sb.r(rhythm, 'fullbody');
  check('fullbody: every strength entry becomes fullbody', ['monday', 'wednesday', 'saturday'].every((d) => fb[d].find((e) => e.discipline === 'strength').kind === 'fullbody'));
  check('fullbody: cardio entries untouched', fb.monday[1].kind === 'interval' && fb.wednesday[0].kind === 'easy');
  check('fullbody: week-level settings kept', fb.longRunCapKm === 15);
  const ppl = sb.r(fb, 'ppl');
  check('ppl: Mon push, Wed pull, Sat legs', ppl.monday[0].kind === 'push' && ppl.wednesday[1].kind === 'pull' && ppl.saturday[0].kind === 'legs');
  check('ppl: the "Full body" note is dropped', ppl.monday[0].note === undefined);
  check('no change -> null (nothing to save)', sb.r(fb, 'fullbody') === null);
  const days = [{ id: 'push', name: 'Push' }, { id: 'd_fb', name: 'Full Body' }];
  check('kind fullbody resolves to the "Full Body" day', sb.res(days, 'fullbody') === 'Full Body');
  check('kind push still resolves', sb.res(days, 'push') === 'Push');
  check('auto still resolves to null', sb.res(days, 'auto') === null);

  // recovery picker + weekday rotation
  const g2 = {};
  vm.createContext(g2);
  vm.runInContext([
    extractConst(gym, 'STRENGTH_MODE_WEEKDAYS'), extractFn(gym, 'weeklyRotationFromRhythm'), extractFn(gym, 'mondayKeyOf'),
    'let routineRecoveryPct = null; let routineRecoveryRequested = true; const state = { logs: {} };',
    extractFn(gym, 'routineDoneRecently'), extractFn(gym, 'pickRoutineByRecovery'),
    'this.rot = weeklyRotationFromRhythm; this.mon = mondayKeyOf; this.pick = pickRoutineByRecovery; this.setPct = (p) => { routineRecoveryPct = p; }; this.st = state;',
  ].join('\n'), g2);
  const rot = g2.rot(fb);
  check('fullbody rotation follows the rhythm (Mon/Wed/Sat)', JSON.stringify(rot) === JSON.stringify(['Full Body', 'Rest', 'Full Body', 'Rest', 'Rest', 'Full Body', 'Rest']));
  check('mondayKeyOf (Fri 2026-12-11 -> Mon 2026-12-07)', g2.mon('2026-12-11') === '2026-12-07');
  const RA = { id: 'a', name: 'A', recoveryTier: 'green', exercises: [{ exerciseId: 'x1' }] };
  const RB = { id: 'b', name: 'B', recoveryTier: 'yellow', exercises: [{ exerciseId: 'x2' }] };
  const RC = { id: 'c', name: 'C', recoveryTier: 'red', exercises: [{ exerciseId: 'x3' }] };
  g2.setPct(80); check('green recovery -> A', g2.pick([RA, RB, RC]).routine.id === 'a');
  g2.setPct(50); check('yellow recovery -> B + drop-a-set tip', g2.pick([RA, RB, RC]).routine.id === 'b' && /drop 1 set/.test(g2.pick([RA, RB, RC]).tip));
  g2.setPct(20); check('red recovery -> C', g2.pick([RA, RB, RC]).routine.id === 'c');
  g2.st.logs.x1 = [{ routineId: 'a', date: new Date().toISOString(), reps: 5, weight: 40 }];
  g2.setPct(80); check('green but A done this week -> B', g2.pick([RA, RB, RC]).routine.id === 'b');
  g2.setPct(null); check('no WHOOP -> first not done recently', g2.pick([RA, RB, RC]).routine.id === 'b');

  // cloud sync 3-way merge (stale tab must not wipe newer data)
  const msb = {};
  vm.createContext(msb);
  vm.runInContext([extractFn(gym, 'pcIsPlainObject'), extractFn(gym, 'pcSame'), extractFn(gym, 'pcIdArray'), extractFn(gym, 'pcMerge3'), 'this.m = pcMerge3;'].join('\n'), msb);
  const mBase = { po_coach_v1: { currentEx: 'a', strengthMode: null, routines: [{ id: 'r1', name: 'Push' }], splitRotation: ['Push', 'Rest'] } };
  const mRemote = { po_coach_v1: { currentEx: 'a', strengthMode: 'fullbody', routines: [{ id: 'r1', name: 'Push' }, { id: 'fbA', name: 'FB A' }], splitRotation: ['Full Body', 'Rest'] } };
  const staleLocal = { po_coach_v1: { currentEx: 'b', strengthMode: null, routines: [{ id: 'r1', name: 'Push' }], splitRotation: ['Push', 'Rest'] } };
  const mm = msb.m(mBase, staleLocal, mRemote).po_coach_v1;
  check('merge: stale tab keeps the newer Full Body mode', mm.strengthMode === 'fullbody' && mm.splitRotation[0] === 'Full Body');
  check('merge: routines added elsewhere survive', mm.routines.map((r) => r.id).join(',') === 'r1,fbA');
  check('merge: this tab\'s own change survives', mm.currentEx === 'b');
  const both = msb.m({ act: [{ id: 1 }] }, { act: [{ id: 1 }, { id: 2 }] }, { act: [{ id: 1 }, { id: 3 }] });
  check('merge: activities added on both devices are both kept', both.act.map((x) => x.id).sort().join(',') === '1,2,3');
  const del = msb.m({ act: [{ id: 1 }, { id: 2 }] }, { act: [{ id: 1 }] }, { act: [{ id: 1 }, { id: 2 }] });
  check('merge: a delete on this device stays deleted', del.act.length === 1);

  // server + training accept the new kind
  const sync = fs.readFileSync(path.join(ROOT, 'api', 'sync-state.js'), 'utf8');
  check('sync-state accepts fullbody', /STRENGTH_KINDS = \[[^\]]*'fullbody'/.test(sync));
  const training = fs.readFileSync(path.join(ROOT, 'api', 'training.js'), 'utf8');
  check('training accepts fullbody', /RHYTHM_STRENGTH_KIND_VALUES = \[[^\]]*'fullbody'/.test(training));
  const tsb = {};
  vm.createContext(tsb);
  vm.runInContext('const BACKSTOP_DISCIPLINE_PATTERNS = { strength: /strength|full|push|pull|legs/i };\n' + extractFn(training, 'clauseMatchesDescriptor') + '\nthis.m = clauseMatchesDescriptor;', tsb);
  check('a "Full Body strength" clause matches kind fullbody', tsb.m('Full Body strength 45 min', 'strength', 'fullbody'));
  check('a "Push strength" clause does not match fullbody', !tsb.m('Push strength', 'strength', 'fullbody'));
  const main = fs.readFileSync(path.join(ROOT, 'main.html'), 'utf8');
  check('rhythm editor offers Full Body', main.includes("['fullbody', 'Full Body']"));
  check('gym has the split mode toggle', gym.includes('id="strengthModeRow"') && gym.includes('data-mode="fullbody"'));

  // topbar water merge
  const topbar = fs.readFileSync(path.join(ROOT, 'topbar.js'), 'utf8');
  const wsb = {};
  vm.createContext(wsb);
  vm.runInContext(extractFn(topbar, 'mergeWaterStates') + '\nthis.m = mergeWaterStates;', wsb);
  const remote = { unit: 'bottle', profile: { weightKg: 68 }, logs: { '2026-12-11': 3, '2026-12-10': 5 } };
  check('no local copy -> the cloud copy is used', wsb.m(null, remote) === remote);
  const merged = wsb.m({ unit: 'glass', logs: { '2026-12-11': 4 } }, remote);
  check('logs merge by the larger count per day', merged.logs['2026-12-11'] === 4 && merged.logs['2026-12-10'] === 5);
  check('local settings win', merged.unit === 'glass' && merged.profile.weightKg === 68);
  check('pill pulls the cloud copy on boot', /render\(\);\n    pullWaterFromSupabase\(\);/.test(topbar));

  check('topbar bleeds to the screen edges', topbar.includes('function bleedTopbar()') && /injectBackButton\(\);\n    bleedTopbar\(\);/.test(topbar));

  // NULO days (score-lib dayHasAnyLog)
  const store = {};
  const ssb = { window: {}, localStorage: { getItem: (k) => (k in store ? store[k] : null) } };
  vm.createContext(ssb);
  vm.runInContext('const DayLib = {};\n' + fs.readFileSync(path.join(ROOT, 'score-lib.js'), 'utf8'), ssb);
  const has = ssb.window.ScoreLib.dayHasAnyLog;
  const D = '2026-12-11';
  check('nothing logged -> NULO', has(D, D, {}, { available: false }, { available: true, fraction: 0 }) === false);
  check('a habit answer -> logged', has(D, D, { [D]: { h1: { value: 1 } } }, null, null) === true);
  store.po_water_v1 = JSON.stringify({ logs: { [D]: 0 } });
  check('water at 0 is still NULO', has(D, D, {}, null, null) === false);
  store.po_water_v1 = JSON.stringify({ logs: { [D]: 2 } });
  check('water > 0 -> logged', has(D, D, {}, null, null) === true);
  delete store.po_water_v1;
  check('a Daily Stack dose -> logged', has(D, D, {}, null, { available: true, fraction: 0.33 }) === true);
  store.po_coach_activities = JSON.stringify([{ dateKey: D, activityTypeId: 'indoor_cycling' }]);
  check('an activity that day -> logged', has(D, D, {}, null, null) === true);
  delete store.po_coach_activities;
  store.po_coach_workout_done = JSON.stringify({ [D]: true });
  check('workout done -> logged', has(D, D, {}, null, null) === true);
  delete store.po_coach_workout_done;
  check('Cronometer food -> logged', has(D, D, {}, { available: true, fraction: 0.5 }, null) === true);
  check('Cronometer row with 0 kcal (only WHOOP data) -> NULO', has(D, D, {}, { available: true, fraction: 0.1, energyKcal: 0 }, null) === false);
  check('Cronometer 650 kcal -> logged', has(D, D, {}, { available: true, fraction: 0.4, energyKcal: 650 }, null) === true);
  const mainSrc = fs.readFileSync(path.join(ROOT, 'main.html'), 'utf8');
  check('main shows NULO and keeps NULO days out of the week', mainSrc.includes("today.nulo ? '—'") && mainSrc.includes('ScoreLib.dayHasAnyLog(dk, dPlain'));
  const trendsSrc = fs.readFileSync(path.join(ROOT, 'trends.html'), 'utf8');
  check('trends leaves NULO days as gaps', trendsSrc.includes('return { score: null, habitPct, nulo: true }'));

  check('no automatic Plan my day (Row AI off for auto flows)', !mainSrc.includes('maybeAutoPlanDay'));

  console.log(failed ? '\n' + failed + ' FAILED' : '\nALL PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL: crashed -> ' + e.stack); process.exit(1); });
