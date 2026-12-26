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
// app_state se puede leer con la llave pública, así que lo personal se guarda
// CIFRADO en la fila "enc:<clave>". Quien use readAppState/writeAppState no
// nota la diferencia. Si aún existe solo la fila vieja sin cifrar, se lee esa.
export const SECURE_KEYS = ['health', 'hoy', 'goals', 'po-coach', 'cronometer-local', 'cronometer', 'gym', 'dailystack', 'coach_rec_v1', 'mcp_oauth_v1'];
const secure = (key) => SECURE_KEYS.indexOf(key) !== -1 && hasServerKey();

async function readRaw(key, fetchImpl) {
  const r = await fetchImpl(sbUrl('app_state?select=data,updated_at&key=eq.' + encodeURIComponent(key)), { headers: sbHeaders() });
  if (!r.ok) throw new Error('supabase read ' + key + ' ' + r.status);
  const rows = await r.json();
  return rows && rows[0] ? rows[0] : null;
}
export async function readAppState(key, fetchImpl = fetch) {
  if (secure(key)) {
    const row = await readRaw('enc:' + key, fetchImpl);
    if (row) {
      const data = openJSON(row.data && row.data.sealed);
      if (data == null) throw new Error('unreadable ' + key); // nunca tratar como vacío: se pisaría
      return { data, updated_at: row.updated_at };
    }
  }
  return readRaw(key, fetchImpl);
}
export async function writeAppState(key, data, fetchImpl = fetch, updatedAt) {
  const enc = secure(key);
  const r = await fetchImpl(sbUrl('app_state?on_conflict=key'), {
    method: 'POST',
    headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify({ key: enc ? 'enc:' + key : key, data: enc ? { sealed: sealJSON(data) } : data, updated_at: updatedAt || new Date().toISOString() }),
  });
  if (!r.ok) throw new Error('supabase write ' + key + ' ' + r.status);
}
// Escribe solo si la fila sigue siendo la que se leyó. true = escribió.
export async function casAppState(key, data, expected, updatedAt, fetchImpl = fetch) {
  const row = secure(key) ? await readRaw('enc:' + key, fetchImpl) : null;
  if (secure(key) && !row) { // primera vez: la fila vieja pasa a cifrada
    const old = await readRaw(key, fetchImpl);
    if (old && Date.parse(old.updated_at) !== Date.parse(expected)) return false;
    await writeAppState(key, data, fetchImpl, updatedAt); return true;
  }
  const r = await fetchImpl(sbUrl('app_state?key=eq.' + encodeURIComponent(secure(key) ? 'enc:' + key : key) + '&updated_at=eq.' + encodeURIComponent(expected)), {
    method: 'PATCH', headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify({ data: secure(key) ? { sealed: sealJSON(data) } : data, updated_at: updatedAt }),
  });
  if (!r.ok) throw new Error('supabase cas ' + key + ' ' + r.status);
  const rows = await r.json();
  return Array.isArray(rows) && rows.length > 0;
}
export async function deleteAppState(rawKey, fetchImpl = fetch) {
  const r = await fetchImpl(sbUrl('app_state?key=eq.' + encodeURIComponent(rawKey)), { method: 'DELETE', headers: sbHeaders({ Prefer: 'return=minimal' }) });
  if (!r.ok) throw new Error('supabase delete ' + rawKey + ' ' + r.status);
}
// Pasa a cifrado lo que siga abierto; borra la fila abierta solo después de
// leer de vuelta la cifrada y comprobar que es idéntica.
export async function sealOpenRows(fetchImpl = fetch) {
  const out = {};
  if (!hasServerKey()) throw new Error('server_key_missing');
  for (const key of SECURE_KEYS) {
    const old = await readRaw(key, fetchImpl);
    if (!old) { out[key] = 'ya'; continue; }
    const enc = await readRaw('enc:' + key, fetchImpl);
    // solo la copia más nueva sobrevive
    if (!enc || Date.parse(old.updated_at) > Date.parse(enc.updated_at)) await writeAppState(key, old.data, fetchImpl, old.updated_at);
    const back = await readAppState(key, fetchImpl);
    if (!enc && JSON.stringify(back.data) !== JSON.stringify(old.data)) { out[key] = 'no coincide, no se borró'; continue; }
    await deleteAppState(key, fetchImpl); out[key] = 'cifrado';
  }
  return out;
}

// ---------- fotos: bucket privado, solo el servidor entra ----------
const PRIV = 'row-private', PUB = 'progress-photos';
const st = (p) => String(process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/storage/v1/' + p;
export const PHOTO_NAME = /^[A-Za-z0-9_-]{1,80}\.(jpg|jpeg|png|webp)$/;
export async function putPhoto(name, buf, type, fetchImpl = fetch) {
  if (!PHOTO_NAME.test(name)) throw new Error('nombre inválido');
  const up = () => fetchImpl(st('object/' + PRIV + '/photos/' + name), { method: 'POST', headers: sbHeaders({ 'Content-Type': type || 'image/jpeg', 'x-upsert': 'true' }), body: buf });
  let r = await up();
  if (!r.ok) {
    await fetchImpl(st('bucket'), { method: 'POST', headers: sbHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ id: PRIV, name: PRIV, public: false }) });
    r = await up();
  }
  if (!r.ok) throw new Error('photo upload ' + r.status);
}
export async function signPhotos(names, fetchImpl = fetch) {
  const out = {};
  await Promise.all(names.filter((n) => PHOTO_NAME.test(n)).slice(0, 60).map(async (n) => {
    const r = await fetchImpl(st('object/sign/' + PRIV + '/photos/' + n), { method: 'POST', headers: sbHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ expiresIn: 3600 }) });
    const j = r.ok ? await r.json().catch(() => null) : null, u = j && (j.signedURL || j.signedUrl);
    if (u) out[n] = st(u.replace(/^\//, ''));
  }));
  return out;
}
export async function deletePhoto(name, fetchImpl = fetch) {
  if (!PHOTO_NAME.test(name)) throw new Error('nombre inválido');
  await fetchImpl(st('object/' + PRIV), { method: 'DELETE', headers: sbHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: ['photos/' + name] }) });
}
// Mueve las fotos del bucket público al privado: copia, compara el tamaño y
// hasta entonces borra la pública.
export async function movePhotos(fetchImpl = fetch) {
  const r = await fetchImpl(st('object/list/' + PUB), { method: 'POST', headers: sbHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ prefix: '', limit: 1000 }) });
  if (!r.ok) return { error: 'list ' + r.status };
  const files = (await r.json()).filter((f) => f && f.name && f.id); let moved = 0; const failed = [];
  for (const f of files) {
    try {
      const g = await fetchImpl(st('object/' + PUB + '/' + encodeURIComponent(f.name)), { headers: sbHeaders() });
      if (!g.ok) throw new Error('get ' + g.status);
      const buf = Buffer.from(await g.arrayBuffer());
      await putPhoto(f.name, buf, g.headers.get('content-type'), fetchImpl);
      const back = await fetchImpl(st('object/' + PRIV + '/photos/' + f.name), { headers: sbHeaders() });
      const b2 = back.ok ? Buffer.from(await back.arrayBuffer()) : null;
      if (!b2 || !b2.equals(buf)) throw new Error('no coincide');
      const d = await fetchImpl(st('object/' + PUB), { method: 'DELETE', headers: sbHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: [f.name] }) });
      if (!d.ok) throw new Error('del ' + d.status);
      moved++;
    } catch (e) { failed.push(e.message); }
  }
  const p = await fetchImpl(st('bucket/' + PUB), { method: 'PUT', headers: sbHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ id: PUB, name: PUB, public: false }) });
  return { total: files.length, moved, failed, bucketPrivate: p.ok };
}

export function dashboardSecretOk(req) {
  const expected = process.env.DASHBOARD_SECRET;
  if (!expected) return false;
  const given = (req.headers && req.headers['x-dashboard-secret']) || '';
  if (typeof given !== 'string' || given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
