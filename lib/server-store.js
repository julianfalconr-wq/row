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

// Clave aparte para el atajo del iPhone: solo sirve para mandar avisos del
// banco a Row. No lee nada y no abre ninguna otra parte.
export function notifKey() { return 'rn_' + crypto.createHmac('sha256', serverKey()).update('money-notif:1').digest('hex').slice(0, 40); }
export function notifKeyOk(given) {
  const a = Buffer.from(String(given || '')), b = Buffer.from(notifKey());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
// Leer, cambiar y guardar sin pisar lo que otro guardó al mismo tiempo.
export async function modifySealed(key, fn, fetchImpl = fetch) {
  for (let i = 0; i < 6; i++) {
    const row = await readAppState(key, fetchImpl), sealed = row && row.data && row.data.sealed;
    const cur = sealed ? openJSON(sealed) : null;
    if (sealed && !cur) throw new Error('unreadable ' + key);
    const next = fn(cur), ts = new Date().toISOString(), data = { sealed: sealJSON(next), writtenAt: ts };
    if (!row) { await writeAppState(key, data, fetchImpl, ts); return next; }
    if (await casAppState(key, data, row.updated_at, ts, fetchImpl)) return next;
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 120));
  }
  throw new Error('busy');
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
// Todo se guarda en habit_config (id "state:<clave>"), que rechaza a la llave
// pública para leer y para escribir, y además CIFRADO lo personal. Antes vivía
// en app_state, abierta a cualquiera con esa llave; de ahí solo se lee mientras
// no exista la marca de mudanza ("state:_moved"): después, lo que alguien
// ponga en app_state se ignora.
export const SECURE_KEYS = ['health', 'hoy', 'goals', 'po-coach', 'cronometer-local', 'cronometer', 'gym', 'dailystack', 'coach_rec_v1', 'mcp_oauth_v1', 'garmin_token_v1'];
const ALREADY_SEALED = ['coach_summary_v1', 'coach_summary_next_v1', 'whoop_server_v1', 'money_v1', 'intervals_key_v1'];
const MARK = '_moved';
const secure = (key) => SECURE_KEYS.indexOf(key) !== -1;
const T = (key) => 'habit_config?id=eq.' + encodeURIComponent('state:' + key);
const pack = (key, data) => (secure(key) ? { sealed: sealJSON(data) } : data);
function unpack(key, row) {
  if (!row || !secure(key)) return row;
  const data = openJSON(row.data && row.data.sealed);
  if (data == null) throw new Error('unreadable ' + key); // nunca tratar como vacío: se pisaría
  return { data, updated_at: row.updated_at };
}
async function rows(path, fetchImpl, init) {
  const r = await fetchImpl(sbUrl(path), Object.assign({ headers: sbHeaders() }, init || {}));
  if (!r.ok) throw new Error('supabase ' + ((init && init.method) || 'GET') + ' ' + r.status);
  if (init && /minimal/.test(init.headers.Prefer || '')) return [];
  const j = await r.json(); return Array.isArray(j) ? j : [];
}
const readNew = async (key, f) => (await rows(T(key) + '&select=data,updated_at', f))[0] || null;
async function readOld(key, f) {
  const enc = (await rows('app_state?select=data,updated_at&key=eq.' + encodeURIComponent('enc:' + key), f))[0];
  if (secure(key) && enc) return unpack(key, enc);
  return (await rows('app_state?select=data,updated_at&key=eq.' + encodeURIComponent(key), f))[0] || null;
}
export async function readAppState(key, fetchImpl = fetch) {
  const row = await readNew(key, fetchImpl);
  if (row) return unpack(key, row);
  if (await readNew(MARK, fetchImpl)) return null;
  return readOld(key, fetchImpl);
}
export async function writeAppState(key, data, fetchImpl = fetch, updatedAt) {
  await rows('habit_config?on_conflict=id', fetchImpl, {
    method: 'POST', headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify({ id: 'state:' + key, data: pack(key, data), updated_at: updatedAt || new Date().toISOString() }),
  });
}
// Escribe solo si la fila sigue siendo la que se leyó. true = escribió.
export async function casAppState(key, data, expected, updatedAt, fetchImpl = fetch) {
  if (!(await readNew(key, fetchImpl))) {
    const old = await readAppState(key, fetchImpl);
    if (old && Date.parse(old.updated_at) !== Date.parse(expected)) return false;
    await writeAppState(key, data, fetchImpl, updatedAt); return true;
  }
  return (await rows(T(key) + '&updated_at=eq.' + encodeURIComponent(expected), fetchImpl, {
    method: 'PATCH', headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify({ data: pack(key, data), updated_at: updatedAt }),
  })).length > 0;
}
// Muda lo que quede en app_state: copia, lee de vuelta, compara y hasta
// entonces borra. Lo que no coincida se queda donde estaba.
export async function moveState(fetchImpl = fetch) {
  if (!hasServerKey()) throw new Error('server_key_missing');
  const out = {}; let clean = true;
  if (await readNew(MARK, fetchImpl)) out.nota = 'ya mudado';
  else {
    for (const key of SECURE_KEYS.concat(ALREADY_SEALED)) {
      const old = await readOld(key, fetchImpl), now = await readNew(key, fetchImpl);
      if (!old) { out[key] = now ? 'ya' : 'no había'; continue; }
      if (!now) await writeAppState(key, old.data, fetchImpl, old.updated_at);
      const back = unpack(key, await readNew(key, fetchImpl));
      // jsonb puede reordenar las llaves: se compara el contenido
      const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, q) => { o[q] = x[q]; return o; }, {}) : x));
      if (!now && (canon(back.data) !== canon(old.data) || Date.parse(back.updated_at) !== Date.parse(old.updated_at))) { out[key] = 'NO COINCIDE'; clean = false; continue; }
      out[key] = 'mudado';
    }
    if (!clean) return out;
    await writeAppState(MARK, { at: new Date().toISOString() }, fetchImpl);
  }
  await purgeOpen(fetchImpl);
  return out;
}
// Ya nadie lee app_state: se vacía (copias viejas, o lo que suba una pestaña
// que se quedó abierta con la versión anterior). Solo después de la mudanza.
export async function purgeOpen(fetchImpl = fetch) {
  if (!(await readNew(MARK, fetchImpl))) return false;
  await rows('app_state?key=neq.', fetchImpl, { method: 'DELETE', headers: sbHeaders({ Prefer: 'return=minimal' }) });
  return true;
}
// Permiso de Garmin de 24 h, para no pedir uno en cada consulta.
export const garminStore = {
  get: async () => { const r = await readAppState('garmin_token_v1'); return r && r.data; },
  set: (v) => writeAppState('garmin_token_v1', v),
};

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
