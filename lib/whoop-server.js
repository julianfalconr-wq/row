// =============================================================
// WHOOP on the server — so the morning brief (and anything else
// server-side) can read recovery/sleep/strain with no browser open.
//
// The token pair lives ENCRYPTED in app_state key 'whoop_server_v1'
// (lib/server-store.js). WHOOP rotates refresh tokens on every refresh,
// so there must be ONE chain: every refresh — the server's own and the
// browser's (api/whoop-data.js ?action=refresh, which now sends the
// dashboard secret) — goes through refreshStoredTokens() here and
// saves the new pair. The OAuth callback seeds the chain.
//
// Env: WHOOP_CLIENT_ID, WHOOP_CLIENT_SECRET, WHOOP_REDIRECT_URI,
// ROW_SERVER_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY.
// =============================================================
import { sealJSON, openJSON, readAppState, writeAppState, hasServerKey } from './server-store.js';

export const WHOOP_STORE_KEY = 'whoop_server_v1';
const TOKEN_URL = 'https://api.prod.whoop.com/oauth/oauth2/token';

export class WhoopServerError extends Error {
  constructor(code, detail) { super(code + (detail ? ': ' + detail : '')); this.code = code; }
}

function creds() {
  const clientId = (process.env.WHOOP_CLIENT_ID || '').trim();
  const clientSecret = (process.env.WHOOP_CLIENT_SECRET || '').trim();
  const redirectUri = (process.env.WHOOP_REDIRECT_URI || '').trim();
  if (!clientId || !clientSecret || !redirectUri) throw new WhoopServerError('whoop_not_configured');
  return { clientId, clientSecret, redirectUri };
}

export async function saveWhoopTokens(t, fetchImpl = fetch) {
  if (!hasServerKey() || !t || !t.access || !t.refresh) return false;
  await writeAppState(WHOOP_STORE_KEY, { sealed: sealJSON({ access: t.access, refresh: t.refresh, expires: t.expires || 0 }), savedAt: new Date().toISOString() }, fetchImpl);
  return true;
}

export async function loadWhoopTokens(fetchImpl = fetch) {
  if (!hasServerKey()) return null;
  const row = await readAppState(WHOOP_STORE_KEY, fetchImpl);
  return row && row.data ? openJSON(row.data.sealed) : null;
}

// Raw refresh_token grant. Returns WHOOP's JSON (access_token, refresh_token, expires_in).
export async function refreshGrant(refreshToken, fetchImpl = fetch) {
  const { clientId, clientSecret, redirectUri } = creds();
  const form = new URLSearchParams({
    grant_type: 'refresh_token', refresh_token: refreshToken, redirect_uri: redirectUri,
    client_id: clientId, client_secret: clientSecret, scope: 'offline',
  });
  const r = await fetchImpl(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
  const text = await r.text();
  if (!r.ok) {
    console.error('[whoop-server] refresh returned ' + r.status + ': ' + text);
    throw new WhoopServerError('whoop_refresh_failed', String(r.status));
  }
  try { return JSON.parse(text); } catch (e) { throw new WhoopServerError('whoop_refresh_unreadable'); }
}

function pairFromGrant(j, fallbackRefresh) {
  return { access: j.access_token, refresh: j.refresh_token || fallbackRefresh, expires: Date.now() + (Number(j.expires_in) || 3500) * 1000 };
}

// Refresh the STORED chain and save the new pair. Returns the grant JSON.
export async function refreshStoredTokens(fetchImpl = fetch) {
  const t = await loadWhoopTokens(fetchImpl);
  if (!t || !t.refresh) throw new WhoopServerError('whoop_not_connected');
  const j = await refreshGrant(t.refresh, fetchImpl);
  await saveWhoopTokens(pairFromGrant(j, t.refresh), fetchImpl);
  return j;
}

export async function getWhoopAccessToken(fetchImpl = fetch) {
  const t = await loadWhoopTokens(fetchImpl);
  if (!t || !t.refresh) throw new WhoopServerError('whoop_not_connected');
  if (t.access && t.expires && t.expires - Date.now() > 120000) return t.access;
  const j = await refreshStoredTokens(fetchImpl);
  return j.access_token;
}

export async function whoopGet(path, params, fetchImpl = fetch) {
  const access = await getWhoopAccessToken(fetchImpl);
  const base = path.startsWith('/cycle') ? 'https://api.prod.whoop.com/developer/v1' : 'https://api.prod.whoop.com/developer/v2';
  const qs = new URLSearchParams(params || {}).toString();
  const r = await fetchImpl(base + path + (qs ? '?' + qs : ''), { headers: { Authorization: 'Bearer ' + access, Accept: 'application/json' } });
  if (!r.ok) throw new WhoopServerError('whoop_api_' + r.status);
  return r.json();
}

// Local calendar date (YYYY-MM-DD) of an ISO instant in a time zone.
export function localDateKey(iso, tz) {
  const d = new Date(iso);
  if (isNaN(d)) return null;
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

const r1 = (x) => (x == null || isNaN(x) ? null : Math.round(Number(x) * 10) / 10);

// Per local day: recovery %, HRV, resting HR, day strain, and the
// sleep that ENDED that day (hours, performance %). from/to inclusive.
export async function whoopDays(from, to, tz, fetchImpl = fetch) {
  const start = new Date(Date.parse(from + 'T00:00:00Z') - 36 * 3600000).toISOString();
  const end = new Date(Date.parse(to + 'T00:00:00Z') + 48 * 3600000).toISOString();
  const q = { start, end, limit: '25' };
  await getWhoopAccessToken(fetchImpl); // throws whoop_not_connected / refresh errors up front
  const [cycles, recs, sleeps] = await Promise.all([
    whoopGet('/cycle', q, fetchImpl).catch(() => ({ records: [] })),
    whoopGet('/recovery', q, fetchImpl).catch(() => ({ records: [] })),
    whoopGet('/activity/sleep', q, fetchImpl).catch(() => ({ records: [] })),
  ]);
  const days = {};
  const day = (k) => (days[k] = days[k] || { date: k });
  // A WHOOP cycle starts at sleep onset (often the evening before), so
  // the day it belongs to is the WAKE day: recovery is dated by the end
  // of its sleep, and a cycle by its start + 6 h (22:00 -> next day,
  // 01:00 -> same day).
  const sleepEnd = {};
  for (const sl of (sleeps.records || [])) if (sl && sl.id != null) sleepEnd[sl.id] = sl.end;
  for (const c of (cycles.records || [])) {
    const k = c.start ? localDateKey(new Date(Date.parse(c.start) + 6 * 3600000).toISOString(), tz) : null;
    if (!k) continue;
    if (c.score && c.score.strain != null) day(k).strain = r1(c.score.strain);
  }
  for (const rec of (recs.records || [])) {
    const k = (rec.sleep_id != null && sleepEnd[rec.sleep_id] ? localDateKey(sleepEnd[rec.sleep_id], tz) : null) || localDateKey(rec.created_at, tz);
    if (!k || !rec.score) continue;
    const d = day(k);
    d.recoveryPct = rec.score.recovery_score != null ? Math.round(rec.score.recovery_score) : null;
    d.hrvMs = rec.score.hrv_rmssd_milli != null ? Math.round(rec.score.hrv_rmssd_milli) : null;
    d.restingHr = rec.score.resting_heart_rate != null ? Math.round(rec.score.resting_heart_rate) : null;
    // When WHOOP calculated this recovery (arrives after the strap syncs):
    // lets a reactive morning message fire once, right after the data lands.
    const at = rec.updated_at || rec.created_at;
    if (at) d.recoveryAt = new Date(at).toISOString();
  }
  for (const s of (sleeps.records || [])) {
    if (s.nap) continue;
    const k = localDateKey(s.end, tz);
    if (!k || !s.score) continue;
    const st = s.score.stage_summary || {};
    const asleepMs = (st.total_in_bed_time_milli || 0) - (st.total_awake_time_milli || 0);
    const d = day(k);
    d.sleepHours = asleepMs > 0 ? r1(asleepMs / 3600000) : null;
    d.sleepPerformancePct = s.score.sleep_performance_percentage != null ? Math.round(s.score.sleep_performance_percentage) : null;
    // When the sleep ended (= woke up): lets a reactive morning message
    // fire once, soon after he wakes and WHOOP syncs.
    if (s.end) {
      d.wokeAt = new Date(s.end).toISOString();
      try {
        d.wokeLocal = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(s.end));
      } catch (e) { /* keep wokeAt only */ }
    }
  }
  for (const k of Object.keys(days)) if (k < from || k > to) delete days[k];
  for (const d of Object.values(days)) {
    const p = d.recoveryPct;
    d.recoveryZone = p == null ? null : p >= 67 ? 'green' : p >= 34 ? 'yellow' : 'red';
  }
  return days;
}
