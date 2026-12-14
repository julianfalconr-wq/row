// =============================================================
// Server-only storage helpers.
//
// app_state is ALSO read by the browser with the public (publishable)
// Supabase key, so anything secret kept there must be encrypted.
// sealJSON/openJSON use AES-256-GCM with a key derived from the
// ROW_SERVER_KEY env var (any long random string, set only in Vercel),
// so a row like 'whoop_server_v1' is useless to anyone who can read
// the table. Never put ROW_SERVER_KEY, tokens or secrets in a URL or a
// response body.
//
// Env: SUPABASE_URL, SUPABASE_SERVICE_KEY, ROW_SERVER_KEY.
// =============================================================
import crypto from 'node:crypto';

function serverKey() {
  const raw = (process.env.ROW_SERVER_KEY || '').trim();
  if (raw.length < 32) {
    const e = new Error('ROW_SERVER_KEY missing or shorter than 32 characters');
    e.code = 'server_key_missing';
    throw e;
  }
  return crypto.createHash('sha256').update('row-server-store:' + raw).digest();
}

export function hasServerKey() {
  return (process.env.ROW_SERVER_KEY || '').trim().length >= 32;
}

export function sealJSON(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', serverKey(), iv);
  const ct = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return { v: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), ct: ct.toString('base64') };
}

export function openJSON(sealed) {
  if (!sealed || sealed.v !== 1 || !sealed.iv || !sealed.tag || !sealed.ct) return null;
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', serverKey(), Buffer.from(sealed.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(sealed.tag, 'base64'));
    const pt = Buffer.concat([decipher.update(Buffer.from(sealed.ct, 'base64')), decipher.final()]);
    return JSON.parse(pt.toString('utf8'));
  } catch (e) {
    return null;
  }
}

// HMAC helpers for stateless signed blobs (OAuth codes/tokens).
function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s) {
  return Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}
export function signBlob(kind, payload) {
  const body = b64url(JSON.stringify(Object.assign({ k: kind }, payload)));
  const mac = b64url(crypto.createHmac('sha256', serverKey()).update(kind + '.' + body).digest());
  return body + '.' + mac;
}
export function verifyBlob(kind, token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const expect = b64url(crypto.createHmac('sha256', serverKey()).update(kind + '.' + parts[0]).digest());
  const a = Buffer.from(expect);
  const b = Buffer.from(parts[1]);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let payload;
  try { payload = JSON.parse(unb64url(parts[0]).toString('utf8')); } catch (e) { return null; }
  if (!payload || payload.k !== kind) return null;
  if (payload.exp && Date.now() > payload.exp) return null;
  return payload;
}

// ---------- Supabase (service role) ----------
function sbHeaders(extra) {
  const key = process.env.SUPABASE_SERVICE_KEY;
  return Object.assign({ apikey: key, Authorization: 'Bearer ' + key }, extra || {});
}
function sbUrl(path) {
  return String(process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/rest/v1/' + path;
}
export async function readAppState(key, fetchImpl = fetch) {
  const r = await fetchImpl(sbUrl('app_state?select=data,updated_at&key=eq.' + encodeURIComponent(key)), { headers: sbHeaders() });
  if (!r.ok) throw new Error('supabase read ' + key + ' ' + r.status);
  const rows = await r.json();
  return rows && rows[0] ? rows[0] : null;
}
export async function writeAppState(key, data, fetchImpl = fetch) {
  const r = await fetchImpl(sbUrl('app_state?on_conflict=key'), {
    method: 'POST',
    headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify({ key, data, updated_at: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error('supabase write ' + key + ' ' + r.status);
}

export function dashboardSecretOk(req) {
  const expected = process.env.DASHBOARD_SECRET;
  if (!expected) return false;
  const given = (req.headers && req.headers['x-dashboard-secret']) || '';
  if (typeof given !== 'string' || given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
