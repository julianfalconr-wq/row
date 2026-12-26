// Garmin Connect Personal API client (read-only, single user).
//
// The personal API key lives ONLY in the GARMIN_PERSONAL_API_KEY env var on the
// server. It is exchanged for a 24-hour access token (the API has no refresh
// tokens) that is reused for up to 20 h, sealed at rest; asking for one on every
// call got Row rate-limited. Neither the key nor the token is ever returned to the
// browser, logged, or put in an error message.
//
// Kept outside api/ on purpose: Vercel counts every file in api/ as a function
// and this project is already at the 12-function cap.

export const GARMIN_BASE = 'https://personal.connectapi.garmin.com';

const RUN_KEYS = new Set([
  'running', 'street_running', 'track_running', 'trail_running', 'treadmill_running',
  'indoor_running', 'virtual_run', 'ultra_run', 'obstacle_run', 'canicross',
]);
const SWIM_KEYS = new Set(['lap_swimming', 'open_water_swimming', 'swimming']);
const INDOOR_BIKE_KEYS = new Set(['indoor_cycling', 'virtual_ride']);
const BIKE_KEYS = new Set([
  'cycling', 'road_biking', 'gravel_cycling', 'mountain_biking', 'track_cycling',
  'cyclocross', 'bmx', 'downhill_biking', 'e_bike_fitness', 'e_bike_mountain',
  'e_enduro_mtb', 'enduro_mtb', 'recumbent_cycling', 'hand_cycling',
]);

// Row matches activity types to disciplines by NAME (gym.html DISCIPLINE_NAME_PATTERNS:
// /swim/, /\b(bike|cycl|ride|spin)/, /\b(run|jog)/), so the display names below
// deliberately contain those English words.
export function sportNameForTypeKey(typeKey) {
  const k = String(typeKey || '').toLowerCase();
  if (RUN_KEYS.has(k)) return 'Running';
  if (SWIM_KEYS.has(k)) return 'Swimming';
  if (INDOOR_BIKE_KEYS.has(k)) return 'Indoor Cycling';
  if (BIKE_KEYS.has(k)) return 'Cycling';
  if (k === 'paddelball') return 'Padel';
  if (k === 'strength_training') return 'Strength Training';
  if (!k) return 'Workout';
  return k
    .replace(/_v\d+$/, '')
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ') || 'Workout';
}

// Garmin's own auto-detected "transition" legs of a multisport activity are not
// workouts a person logs on their own.
export function isTransitionTypeKey(typeKey) {
  return /transition/i.test(String(typeKey || ''));
}

export function normalizeActivity(a) {
  if (!a || a.activityId == null) return null;
  const typeKey = (a.activityType && a.activityType.typeKey) || '';
  if (isTransitionTypeKey(typeKey)) return null;
  const durationSec = Number(a.duration);
  const distance = Number(a.distance);
  const hr = Number(a.averageHR);
  return {
    garminId: String(a.activityId),
    typeKey,
    sportName: sportNameForTypeKey(typeKey),
    startLocal: typeof a.startTimeLocal === 'string' ? a.startTimeLocal : null, // 'YYYY-MM-DD HH:MM:SS', watch-local time
    durationMin: Number.isFinite(durationSec) && durationSec > 0 ? Math.round((durationSec / 60) * 10) / 10 : null,
    distanceMeters: Number.isFinite(distance) && distance > 0 ? Math.round(distance * 10) / 10 : null,
    heartRate: Number.isFinite(hr) && hr > 0 ? Math.round(hr) : null,
  };
}

class GarminError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}
export { GarminError };

export async function getAccessToken(apiKey, fetchImpl = fetch) {
  if (!apiKey) throw new GarminError('garmin_not_configured', 503);
  let r;
  try {
    r = await fetchImpl(GARMIN_BASE + '/personalapitoken-service/personal-api/personal-api-key/token', {
      method: 'POST',
      headers: { Authorization: 'ApiKey ' + apiKey },
    });
  } catch (e) {
    throw new GarminError('garmin_unreachable', 502);
  }
  if (r.status === 400 || r.status === 401 || r.status === 403) throw new GarminError('garmin_key_rejected', 502);
  if (r.status === 429) throw new GarminError('garmin_rate_limited', 502);
  if (!r.ok) throw new GarminError('garmin_token_failed_' + r.status, 502);
  const text = (await r.text()).trim();
  // Observed: 200 with the JWT as plain text. Be tolerant of a JSON wrapper too.
  let token = text.replace(/^"|"$/g, '');
  if (text.startsWith('{')) {
    try {
      const j = JSON.parse(text);
      token = j.access_token || j.accessToken || j.token || '';
    } catch (e) { token = ''; }
  }
  if (!token || token.split('.').length !== 3) throw new GarminError('garmin_token_unreadable', 502);
  return token;
}

// from / to: 'YYYY-MM-DD' (inclusive). Returns normalized activities, newest first.
// `store` = { get(): {token, exp, wait}|null, set(v) } (opcional).
const TOKEN_MS = 20 * 3600e3, WAIT_MS = 10 * 60e3;
let mem = null;
async function cachedToken(apiKey, fetchImpl, store, fresh) {
  if (!store) return getAccessToken(apiKey, fetchImpl);
  if (!mem || fresh) { try { mem = (await store.get()) || mem; } catch (e) { /* sin caché */ } }
  const now = Date.now(), tag = String(apiKey || '').slice(-6);
  if (!fresh && mem && mem.tag === tag && mem.token && mem.exp > now) return mem.token;
  if (mem && mem.tag === tag && mem.wait > now) throw new GarminError('garmin_rate_limited', 502); // no insistir
  try {
    const token = await getAccessToken(apiKey, fetchImpl);
    mem = { token, exp: now + TOKEN_MS, tag };
    try { await store.set(mem); } catch (e) { /* se queda en memoria */ }
    return token;
  } catch (e) {
    if (/rate_limited|token_failed/.test(e.code || '')) { mem = { tag, wait: now + WAIT_MS }; try { await store.set(mem); } catch (x) { /* nada */ } }
    throw e;
  }
}
export async function fetchGarminActivities(apiKey, from, to, fetchImpl = fetch, store = null) {
  let token = await cachedToken(apiKey, fetchImpl, store), retried = false;
  const out = [];
  const limit = 50;
  for (let page = 0; page < 3; page++) {
    const url = GARMIN_BASE + '/activitylist-service/activities/search/activities?start=' + (page * limit) +
      '&limit=' + limit + '&startDate=' + encodeURIComponent(from) + '&endDate=' + encodeURIComponent(to);
    let r;
    try {
      r = await fetchImpl(url, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' } });
    } catch (e) {
      throw new GarminError('garmin_unreachable', 502);
    }
    if ((r.status === 401 || r.status === 403) && store && !retried) { retried = true; token = await cachedToken(apiKey, fetchImpl, store, true); page--; continue; }
    if (r.status === 401 || r.status === 403) throw new GarminError('garmin_key_rejected', 502);
    if (r.status === 429) throw new GarminError('garmin_rate_limited', 502);
    if (!r.ok) throw new GarminError('garmin_list_failed', 502);
    let body;
    try { body = await r.json(); } catch (e) { throw new GarminError('garmin_list_unreadable', 502); }
    const list = Array.isArray(body) ? body : (body && (body.activities || body.activityList)) || [];
    for (const a of list) {
      const n = normalizeActivity(a);
      if (n) out.push(n);
    }
    if (list.length < limit) break;
  }
  return out;
}
