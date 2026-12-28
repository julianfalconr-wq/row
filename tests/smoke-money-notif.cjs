// Avisos del banco: textos como los manda Revolut, con montos inventados.
const path = require('path');
(async () => {
  const { applyMoney: A, applyNotif: N, parseNotif: P, viewMoney: W } = await import(path.join(__dirname, '../lib/money.js'));
  let bad = 0; const ok = (n, c, x) => { console.log((c ? 'PASS: ' : 'FAIL: ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
  const T = Date.parse('2026-06-15T20:00:00Z'), H = 3600e3;
  let p = P('Tienda 💳', 'Pago de $1,046.30 en Tienda Suc Centro\nSaldo: $3,000.50'); ok('pago', p.amount === -1046.3 && p.name === 'Tienda Suc Centro' && p.balance === 3000.5, p);
  p = P('Tienda', 'Pago de $10 en Tienda Suc Centro Saldo: $30'); ok('pago en una sola línea', p.amount === -10 && p.name === 'Tienda Suc Centro' && p.balance === 30, p);
  p = P('ana prueba', 'Te ha enviado M$2,172'); ok('recibido', p.amount === 2172 && p.name === 'De ana prueba' && p.balance === null, p);
  p = P('Reembolso', 'Reembolso de $50 de Tienda\nSaldo: $80'); ok('reembolso suma', p.amount === 50, p);
  ok('lo que no es dinero se ignora', !P('Revolut', 'Gana 10 % con tus amigos') && !P('Tienda', 'Pago rechazado de $500 en Tienda') && !P('Revolut', 'Tu código es 123456') && !P('ana', 'Te ha solicitado $300'));
  let s = A(null, { op: 'balance', note: 'nota', accounts: [{ name: 'Principal', amount: 1000 }, { name: 'Ahorro', amount: 500, kind: 'saved', rate: 5 }] }, T);
  let r = N(s, { title: 'Tienda 💳', body: 'Pago de $100 en Tienda\nSaldo: $897.50' }, T + H); s = r.state;
  ok('el saldo del banco manda y no se resta dos veces', W(s, T + H).total === 1397.5 && W(s, T + H).estimated === 0 && s.moves.length === 1 && s.snaps[0].note === 'nota', W(s, T + H));
  r = N(s, { title: 'Tienda 💳', body: 'Pago de $100 en Tienda\nSaldo: $897.50' }, T + 2 * H); ok('repetido no cuenta', r.result === 'repetido' && r.state.moves.length === 1);
  s = N(s, { title: 'ana', body: 'Te ha enviado M$200' }, T + 3 * H).state; ok('recibido suma al estimado', W(s, T + 3 * H).total === 1597.5, W(s, T + 3 * H).total);
  s = N(s, { title: 'Shop', body: 'Pago de 7 US$ en Shop\nSaldo: $970' }, T + 4 * H).state; ok('otra moneda: lo saca del saldo', s.moves[0].amount === -127.5 && W(s, T + 4 * H).total === 1470, s.moves[0]);
  r = N(s, { title: 'Revolut', body: 'Conoce las novedades' }, T + 5 * H); ok('publicidad no toca nada', r.result === 'ignorado' && W(r.state, T + 5 * H).total === 1470 && W(r.state, T + 5 * H).notif.recent[0].ok === false);
  ok('vacío', N(s, {}, T).result === 'vacio');
  // ---- la entrada real, con una base de mentira ----
  process.env.ROW_SERVER_KEY = 'test-server-key-0123456789-abcdefghijklmnop'; process.env.DASHBOARD_SECRET = 's3cret'; process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_KEY = 'svc';
  const t = {}, R = (b, st = 200) => ({ ok: st < 300, status: st, json: async () => b, text: async () => JSON.stringify(b), headers: { get: () => null } });
  global.fetch = async (url, init = {}) => {
    const u = new URL(url), m = init.method || 'GET', open = u.pathname.endsWith('/app_state'); await new Promise((r) => setTimeout(r, 5));
    if (open) return R([]);
    const k = (u.searchParams.get('id') || '').replace(/^eq\./, ''), at = (u.searchParams.get('updated_at') || '').replace(/^eq\./, '');
    if (m === 'GET') return R(t[k] ? [t[k]] : []);
    const b = JSON.parse(init.body);
    if (m === 'PATCH') { if (!t[k] || Date.parse(t[k].updated_at) !== Date.parse(at)) return R([]); t[k] = b; return R([b]); }
    t[b.id] = { data: b.data, updated_at: b.updated_at }; return R([]);
  };
  const h = (await import(path.join(__dirname, '../api/sync-state.js'))).default;
  const go = async (method, query, body, secret) => { const r = { statusCode: 200, setHeader() {}, status(c) { r.statusCode = c; return r; }, json(b) { r.body = b; return r; }, end() { return r; } }; await h({ method, query, body, headers: secret ? { 'x-dashboard-secret': secret } : {} }, r); return r; };
  await go('POST', { resource: 'money' }, { op: 'balance', accounts: [{ name: 'Principal', amount: 1000 }] }, 's3cret');
  ok('la clave del aviso solo se da con la de Row', (await go('GET', { resource: 'money', key: '1' })).statusCode === 401);
  const clave = (await go('GET', { resource: 'money', key: '1' }, null, 's3cret')).body.key;
  ok('sin clave o con otra: no entra', (await go('POST', { resource: 'aviso' }, { clave: 'x', texto: 'hola' })).statusCode === 401 && (await go('POST', { resource: 'aviso' }, null)).statusCode === 401 && (await go('POST', { resource: 'aviso' }, { clave: 's3cret', texto: 'x' })).statusCode === 401);
  ok('esa clave no abre Row', (await go('GET', { resource: 'money' }, null, clave)).statusCode === 401);
  r = await go('POST', { resource: 'aviso' }, { clave, titulo: 'ana', texto: 'Te ha enviado M$50' });
  ok('contesta sin datos', JSON.stringify(r.body) === '{"ok":true,"result":"anotado"}', r.body);
  await Promise.all([10, 20, 30].map((n) => go('POST', { resource: 'aviso' }, { clave, titulo: 'T' + n, texto: 'Pago de $' + n + ' en T' + n })));
  r = await go('GET', { resource: 'money' }, null, 's3cret'); ok('tres avisos al mismo tiempo: no se pierde ninguno', r.body.money.total === 990, r.body.money.total);
  ok('guardado cifrado', JSON.stringify(t).indexOf('Te ha enviado') === -1);
  process.exit(bad ? 1 : 0);
})();
