// Lo personal se guarda cifrado, se migra sin perder nada y solo con la clave.
const path = require('path'); const ROOT = path.join(__dirname, '..');
process.env.ROW_SERVER_KEY = 'test-server-key-0123456789-abcdefghijklmnop'; process.env.DASHBOARD_SECRET = 's3cret'; process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_KEY = 'svc';
let bad = 0; const ok = (n, c, x) => { console.log((c ? 'PASS: ' : 'FAIL: ') + n + (c ? '' : ' -> ' + JSON.stringify(x))); if (!c) bad++; };
const db = {}, closed = {}, pub = { 'photo_1_a.jpg': Buffer.from([0xff, 0xd8, 1, 2, 3]) }, priv = {}; let bucketPublic = true;
const R = (b, s = 200, h = {}) => ({ ok: s < 300, status: s, json: async () => b, text: async () => JSON.stringify(b), arrayBuffer: async () => b, headers: { get: (k) => h[k] || null } });
global.fetch = async (url, init = {}) => {
  const u = new URL(url), m = init.method || 'GET', p = decodeURIComponent(u.pathname);
  const t = p === '/rest/v1/app_state' ? db : p === '/rest/v1/habit_config' ? closed : null, c = t === db ? 'key' : 'id';
  if (t) {
    const f = u.searchParams.get(c) || '', k = f.replace(/^eq\./, ''), at = (u.searchParams.get('updated_at') || '').replace(/^eq\./, '');
    if (m === 'GET') return R(t[k] ? [t[k]] : []);
    if (m === 'DELETE') { if (f === 'neq.') Object.keys(t).forEach((x) => delete t[x]); else delete t[k]; return R([]); }
    const b = JSON.parse(init.body);
    if (m === 'PATCH') { if (!t[k] || Date.parse(t[k].updated_at) !== Date.parse(at)) return R([]); t[k] = b; return R([b]); }
    if (t === db) throw new Error('nadie debe escribir en app_state');
    // como jsonb: devuelve las llaves en otro orden
    t[b[c]] = { data: b.data, updated_at: b.updated_at }; return R([]);
  }
  if (p === '/storage/v1/object/list/progress-photos') return R(Object.keys(pub).map((name) => ({ name, id: name })));
  if (p === '/storage/v1/bucket/progress-photos') { bucketPublic = JSON.parse(init.body).public; return R({}); }
  if (p === '/storage/v1/object/progress-photos' && m === 'DELETE') { JSON.parse(init.body).prefixes.forEach((n) => delete pub[n]); return R([]); }
  if (p.startsWith('/storage/v1/object/progress-photos/')) return R(pub[p.split('/').pop()], 200, { 'content-type': 'image/jpeg' });
  if (p.startsWith('/storage/v1/object/sign/')) return R({ signedURL: '/object/sign/x?token=t' });
  if (p.startsWith('/storage/v1/object/row-private/')) { const n = p.split('/').pop(); if (m === 'POST') { priv[n] = Buffer.from(init.body); return R({}); } return priv[n] ? R(priv[n]) : R({}, 404); }
  throw new Error('fetch inesperado ' + m + ' ' + url);
};
const res = () => { const r = { statusCode: 200, setHeader() {}, status(c) { r.statusCode = c; return r; }, json(b) { r.body = b; return r; }, end() { return r; } }; return r; };
(async () => {
  const h = (await import(path.join(ROOT, 'api/sync-state.js'))).default;
  const go = async (method, query, body, secret = 's3cret') => { const r = res(); await h({ method, query, body, headers: { 'x-dashboard-secret': secret } }, r); return r; };
  const T0 = '2026-06-01T00:00:00.000Z', T1 = '2026-06-01T01:00:00.000Z', T2 = '2026-06-01T02:00:00.000Z';
  db.health = { data: { agua: 'dato-privado' }, updated_at: T0 }; db.finance = { data: { a: 1 }, updated_at: T0 }; db.whoop_tokens = { data: { access: 'tok' }, updated_at: T0 }; db['po-coach'] = { data: { p: [1] }, updated_at: T0 }; db['enc:goals'] = null; delete db['enc:goals'];
  let r = await go('GET', { resource: 'state', key: 'health' }); ok('lee la fila vieja', r.body.row.data.agua === 'dato-privado', r.body);
  ok('sin clave no', (await go('GET', { resource: 'state', key: 'health' }, null, 'x')).statusCode === 401 && (await go('POST', { resource: 'secure' }, {}, 'x')).statusCode === 401);
  ok('claves no permitidas', (await go('GET', { resource: 'state', key: 'whoop_server_v1' })).statusCode === 400 && (await go('POST', { resource: 'state' }, { key: 'coach_rec_v1', data: {} })).statusCode === 400);
  r = await go('POST', { resource: 'secure' }, {});
  ok('migra y borra lo abierto', r.body.ok && !Object.keys(db).length && closed['state:health'].data.sealed && JSON.stringify(closed).indexOf('dato-privado') === -1, r.body);
  ok('fotos a privado', r.body.photos.moved === 1 && !Object.keys(pub).length && priv['photo_1_a.jpg'].length === 5 && bucketPublic === false, r.body.photos);
  r = await go('GET', { resource: 'state', key: 'health' }); ok('se lee igual ya cifrado', r.body.row.data.agua === 'dato-privado' && r.body.row.updated_at === T0, r.body);
  ok('since = sin cambios', (await go('GET', { resource: 'state', key: 'health', since: T0 })).body.same === true);
  r = await go('POST', { resource: 'state' }, { key: 'health', data: { agua: 2 }, updated_at: T1, mode: 'cas', expected: T0 }); ok('cas escribe', r.body.written === true, r.body);
  r = await go('POST', { resource: 'state' }, { key: 'health', data: { agua: 3 }, updated_at: T2, mode: 'cas', expected: T0 }); ok('cas viejo no pisa', r.body.written === false && (await go('GET', { resource: 'state', key: 'health' })).body.row.data.agua === 2);
  ok('insert no pisa', (await go('POST', { resource: 'state' }, { key: 'health', data: {}, mode: 'insert' })).statusCode === 409);
  r = await go('POST', { resource: 'secure' }, {}); ok('repetirlo no daña', r.body.ok && (await go('GET', { resource: 'state', key: 'health' })).body.row.data.agua === 2);
  db.goals = { data: { malo: 1 }, updated_at: T2 }; ok('lo que metan en la tabla abierta se ignora', (await go('GET', { resource: 'state', key: 'goals' })).body.row === null); await go('POST', { resource: 'secure' }, {}); ok('y se limpia', !Object.keys(db).length);
  closed['state:health'].data.sealed.tag = 'AAAAAAAAAAAAAAAAAAAAAA=='; ok('fila alterada = error, no vacío', (await go('GET', { resource: 'state', key: 'health' })).statusCode === 500);
  r = await go('GET', { resource: 'photos', names: 'photo_1_a.jpg,../x' }); ok('enlaces de fotos firmados', Object.keys(r.body.urls).length === 1);
  process.exit(bad ? 1 : 0);
})();
