// Garmin import: lib/garmin.js normalization + token handling, the
// garmin-activities resource of api/sync-state.js (auth, validation, error
// codes, no secret leakage), and that gym.html wires the Garmin button.
// No network: global fetch is mocked.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let failed = 0;
function check(name, cond, extra) {
  if (cond) console.log('PASS: ' + name);
  else { failed++; console.log('FAIL: ' + name + (extra ? ' -> ' + extra : '')); }
}

const KEY = 'test-key-SHOULD-NEVER-LEAK';
const JWT = 'aaaa.bbbb.cccc-TOKEN-SHOULD-NEVER-LEAK';

function mockFetch({ tokenStatus = 200, tokenBody = JWT, listStatus = 200, list }) {
  const calls = [];
  const fn = async (url, opts) => {
    calls.push({ url: String(url), opts: opts || {} });
    const u = String(url);
    if (u.includes('/personalapitoken-service/')) {
      return { status: tokenStatus, ok: tokenStatus >= 200 && tokenStatus < 300, text: async () => tokenBody };
    }
    if (u.includes('/activitylist-service/')) {
      return { status: listStatus, ok: listStatus >= 200 && listStatus < 300, json: async () => list };
    }
    throw new Error('unexpected url ' + u);
  };
  fn.calls = calls;
  return fn;
}

const RAW = [
  { activityId: 25189675710, activityType: { typeKey: 'paddelball' }, startTimeLocal: '2026-11-24 16:13:10', duration: 2829.2141, distance: 151.24, averageHR: 140.4 },
  { activityId: 25178947082, activityType: { typeKey: 'strength_training' }, startTimeLocal: '2026-11-23 17:16:28', duration: 4782.79, distance: 0, averageHR: 104 },
  { activityId: 1, activityType: { typeKey: 'lap_swimming' }, startTimeLocal: '2026-11-22 07:00:00', duration: 1800, distance: 1000, averageHR: 120 },
  { activityId: 2, activityType: { typeKey: 'indoor_cycling' }, startTimeLocal: '2026-11-21 07:00:00', duration: 3600, distance: 0, averageHR: 130 },
  { activityId: 3, activityType: { typeKey: 'swimToBikeTransition_v2' }, startTimeLocal: '2026-11-20 07:00:00', duration: 60, distance: 10, averageHR: 150 },
  { activityId: 4, activityType: { typeKey: 'trail_running' }, startTimeLocal: '2026-11-19 07:00:00', duration: 3000, distance: 8000, averageHR: 150 },
];

(async () => {
  const lib = await import(path.join(ROOT, 'lib', 'garmin.js'));

  // ---- names Row's discipline regexes can match ----
  const DISC = { swim: /swim/i, bike: /\b(bike|cycl|ride|spin)/i, run: /\b(run|jog)/i };
  check('trail_running -> a name matching the run regex', DISC.run.test(lib.sportNameForTypeKey('trail_running')));
  check('lap_swimming -> a name matching the swim regex', DISC.swim.test(lib.sportNameForTypeKey('lap_swimming')));
  check('indoor_cycling -> a name matching the bike regex', DISC.bike.test(lib.sportNameForTypeKey('indoor_cycling')));
  check('road_biking -> a name matching the bike regex', DISC.bike.test(lib.sportNameForTypeKey('road_biking')));
  check('paddelball -> Padel', lib.sportNameForTypeKey('paddelball') === 'Padel');
  check('unknown key is humanized (stand_up_paddleboarding_v2)', lib.sportNameForTypeKey('stand_up_paddleboarding_v2') === 'Stand Up Paddleboarding');
  check('empty key -> Workout', lib.sportNameForTypeKey('') === 'Workout');

  // ---- normalization ----
  const n = lib.normalizeActivity(RAW[0]);
  check('normalize: id is a string', n.garminId === '25189675710');
  check('normalize: duration in minutes, 1 decimal', n.durationMin === 47.2, String(n.durationMin));
  check('normalize: distance in meters', n.distanceMeters === 151.2, String(n.distanceMeters));
  check('normalize: heart rate rounded', n.heartRate === 140);
  check('normalize: startLocal kept as-is', n.startLocal === '2026-11-24 16:13:10');
  check('normalize: zero distance -> null', lib.normalizeActivity(RAW[1]).distanceMeters === null);
  check('normalize: transition legs are dropped', lib.normalizeActivity(RAW[4]) === null);
  check('normalize: junk input -> null', lib.normalizeActivity(null) === null && lib.normalizeActivity({}) === null);

  // ---- token exchange ----
  let f = mockFetch({ list: RAW });
  check('token: plain-text JWT accepted', (await lib.getAccessToken(KEY, f)) === JWT);
  check('token: sent as "ApiKey <key>"', f.calls[0].opts.headers.Authorization === 'ApiKey ' + KEY && f.calls[0].opts.method === 'POST');
  f = mockFetch({ tokenBody: JSON.stringify({ access_token: JWT }), list: [] });
  check('token: JSON wrapper accepted', (await lib.getAccessToken(KEY, f)) === JWT);
  f = mockFetch({ tokenStatus: 400, tokenBody: '{"error":"bad"}', list: [] });
  let err; try { await lib.getAccessToken(KEY, f); } catch (e) { err = e; }
  check('token: 400 -> garmin_key_rejected', err && err.code === 'garmin_key_rejected');
  err = null; try { await lib.getAccessToken('', f); } catch (e) { err = e; }
  check('token: missing key -> garmin_not_configured (503)', err && err.code === 'garmin_not_configured' && err.status === 503);
  f = mockFetch({ tokenBody: 'not-a-jwt', list: [] });
  err = null; try { await lib.getAccessToken(KEY, f); } catch (e) { err = e; }
  check('token: garbage body -> garmin_token_unreadable', err && err.code === 'garmin_token_unreadable');

  // ---- listing ----
  f = mockFetch({ list: RAW });
  let acts = await lib.fetchGarminActivities(KEY, '2026-11-17', '2026-11-25', f);
  check('list: 5 usable activities (transition dropped)', acts.length === 5, String(acts.length));
  check('list: bearer token + date window sent', f.calls[1].opts.headers.Authorization === 'Bearer ' + JWT && /startDate=2026-11-17&endDate=2026-11-25/.test(f.calls[1].url));
  f = mockFetch({ list: { activities: RAW } });
  acts = await lib.fetchGarminActivities(KEY, '2026-11-17', '2026-11-25', f);
  check('list: {activities:[...]} wrapper also accepted', acts.length === 5);
  f = mockFetch({ listStatus: 401, list: [] });
  err = null; try { await lib.fetchGarminActivities(KEY, '2026-11-17', '2026-11-25', f); } catch (e) { err = e; }
  check('list: 401 -> garmin_key_rejected', err && err.code === 'garmin_key_rejected');

  // ---- api/sync-state.js: garmin-activities resource ----
  process.env.DASHBOARD_SECRET = 'dash-secret';
  const handler = (await import(path.join(ROOT, 'api', 'sync-state.js'))).default;
  function call({ method = 'GET', query = {}, headers = {} }) {
    return new Promise((resolve) => {
      const res = { headers: {}, statusCode: 200, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.statusCode = c; return this; }, json(b) { resolve({ status: this.statusCode, body: b, headers: this.headers }); return this; }, end() { resolve({ status: this.statusCode, body: null, headers: this.headers }); return this; } };
      Promise.resolve(handler({ method, query, headers, body: null }, res)).catch((e) => resolve({ status: 'THROW', body: String(e) }));
    });
  }
  const goodQ = { resource: 'garmin-activities', from: '2026-11-17', to: '2026-11-25' };

  process.env.GARMIN_PERSONAL_API_KEY = KEY;
  global.fetch = mockFetch({ list: RAW });
  let r = await call({ query: goodQ });
  check('endpoint: no secret -> 401', r.status === 401);
  check('endpoint: wrong secret -> 401', (await call({ query: goodQ, headers: { 'x-dashboard-secret': 'nope' } })).status === 401);
  check('endpoint: POST -> 405', (await call({ method: 'POST', query: goodQ, headers: { 'x-dashboard-secret': 'dash-secret' } })).status === 405);
  check('endpoint: bad date -> 400', (await call({ query: { ...goodQ, from: 'yesterday' }, headers: { 'x-dashboard-secret': 'dash-secret' } })).status === 400);
  check('endpoint: range over 31 days -> 400', (await call({ query: { ...goodQ, from: '2026-01-01' }, headers: { 'x-dashboard-secret': 'dash-secret' } })).status === 400);
  r = await call({ query: goodQ, headers: { 'x-dashboard-secret': 'dash-secret' } });
  check('endpoint: success -> 200 with activities', r.status === 200 && r.body.ok && r.body.activities.length === 5, JSON.stringify(r.body).slice(0, 120));
  const payload = JSON.stringify(r.body) + JSON.stringify(r.headers);
  check('endpoint: neither key nor token appears in the response', !payload.includes('SHOULD-NEVER-LEAK'));
  check('endpoint: response is not cacheable', r.headers['Cache-Control'] === 'no-store');

  delete process.env.GARMIN_PERSONAL_API_KEY;
  r = await call({ query: goodQ, headers: { 'x-dashboard-secret': 'dash-secret' } });
  check('endpoint: missing key -> 503 garmin_not_configured', r.status === 503 && r.body.error === 'garmin_not_configured');
  process.env.GARMIN_PERSONAL_API_KEY = KEY + '-otra00'; // otra clave: no sirve el permiso guardado
  global.fetch = mockFetch({ tokenStatus: 400, tokenBody: '{}', list: [] });
  r = await call({ query: goodQ, headers: { 'x-dashboard-secret': 'dash-secret' } });
  check('endpoint: rejected key -> 502 garmin_key_rejected', r.status === 502 && r.body.error === 'garmin_key_rejected');

  // ---- gym.html wiring ----
  const gym = fs.readFileSync(path.join(ROOT, 'gym.html'), 'utf8');
  check('gym.html: Garmin import button exists', /id="garminImportBtn"/.test(gym) && /id="garminImportStatus"/.test(gym));
  check('gym.html: Garmin button is wired to the import flow', /\$\$\('garminImportBtn'\)\.addEventListener\('click', openGarminImportModal\)/.test(gym));
  check('gym.html: duplicate check also fires for Garmin-sourced entries', /!a\.whoopId && !b\.whoopId && !a\.garminId && !b\.garminId/.test(gym));
  check('gym.html: Garmin call uses the header, not ?secret=', !/garmin-activities[^\n]*secret=/.test(gym) && /'x-dashboard-secret': getSecret\(\)/.test(gym));
  check('gym.html: strength sessions are not imported from Garmin', /typeKey !== 'strength_training'/.test(gym));
  check('lib/ is outside api/ (12-function cap)', !fs.existsSync(path.join(ROOT, 'api', 'garmin.js')) && fs.readdirSync(path.join(ROOT, 'api')).filter((x) => x.endsWith('.js')).length <= 12);

  console.log(failed ? '\n' + failed + ' FAILED' : '\nALL PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL: test crashed -> ' + (e && e.stack || e)); process.exit(1); });
