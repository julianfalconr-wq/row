// Row connector (api/mcp.js): OAuth DCR + PKCE + rotating refresh,
// 401 discovery, MCP initialize/tools; server WHOOP chain
// (api/whoop-data.js ?action=refresh); day-brief pure pieces.
// No network: Supabase and WHOOP are mocked.
//   node tests/smoke-row-connector.cjs
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
let failed = 0;
const check = (name, cond, extra) => { if (cond) console.log('PASS: ' + name); else { failed++; console.log('FAIL: ' + name + (extra ? ' -> ' + extra : '')); } };

process.env.ROW_SERVER_KEY = 'test-server-key-0123456789-abcdefghijklmnop';
process.env.DASHBOARD_SECRET = 'dash-secret-123';
process.env.SUPABASE_URL = 'https://sb.test';
process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.WHOOP_CLIENT_ID = 'cid'; process.env.WHOOP_CLIENT_SECRET = 'csec'; process.env.WHOOP_REDIRECT_URI = 'https://row.test/api/whoop-callback';

const appState = {};
let whoopRefreshCalls = [];
global.fetch = async (url, init) => {
  init = init || {};
  const u = new URL(url);
  if (u.host === 'sb.test') {
    if ((init.method || 'GET') === 'GET') {
      const id = u.searchParams.get('id'), key = id ? id.slice(3).replace(/^state:/, '') : null;
      const row = id && id.startsWith('eq.state:') ? appState[key] : null; // app_state (vieja) siempre vacía
      return { ok: true, status: 200, json: async () => (row ? [row] : []) };
    }
    if (init.method === 'DELETE') return { ok: true, status: 204, json: async () => ([]) };
    const b = JSON.parse(init.body);
    appState[String(b.id).replace(/^state:/, '')] = { data: b.data, updated_at: b.updated_at };
    return { ok: true, status: 201, json: async () => ({}) };
  }
  if (u.host === 'api.prod.whoop.com' && u.pathname.endsWith('/token')) {
    const f = new URLSearchParams(init.body);
    whoopRefreshCalls.push(f.get('refresh_token'));
    if (f.get('refresh_token') === 'dead') return { ok: false, status: 400, text: async () => '{"error":"invalid_grant"}' };
    const n = whoopRefreshCalls.length;
    return { ok: true, status: 200, text: async () => JSON.stringify({ access_token: 'acc' + n, refresh_token: 'ref' + n, expires_in: 3600 }) };
  }
  throw new Error('unexpected fetch ' + url);
};

function mockRes() {
  const r = { statusCode: 200, headers: {}, body: undefined, ended: false };
  r.status = (c) => { r.statusCode = c; return r; };
  r.setHeader = (k, v) => { r.headers[k.toLowerCase()] = v; return r; };
  r.json = (b) => { r.body = b; r.ended = true; return r; };
  r.send = (b) => { r.body = b; r.ended = true; return r; };
  r.end = () => { r.ended = true; return r; };
  r.writeHead = (c, h) => { r.statusCode = c; Object.entries(h || {}).forEach(([k, v]) => { r.headers[k.toLowerCase()] = v; }); return r; };
  return r;
}
const req = (method, query, body, headers) => ({ method, query: query || {}, body, headers: Object.assign({ host: 'row.test' }, headers || {}) });

(async () => {
  const mcp = await import(path.join(ROOT, 'api/mcp.js'));
  const handler = mcp.default;

  // discovery
  let res = mockRes(); await handler(req('POST', { route: 'mcp' }, { jsonrpc: '2.0', id: 1, method: 'initialize' }), res);
  check('unauthenticated /mcp -> 401', res.statusCode === 401);
  check('401 points at resource metadata', /resource_metadata="https:\/\/row\.test\/\.well-known\/oauth-protected-resource"/.test(res.headers['www-authenticate'] || ''));
  res = mockRes(); await handler(req('GET', { route: 'prm' }), res);
  check('PRM resource = /mcp, AS = origin', res.body.resource === 'https://row.test/mcp' && res.body.authorization_servers[0] === 'https://row.test');
  res = mockRes(); await handler(req('GET', { route: 'asm' }), res);
  check('AS metadata: DCR + S256 + public client', res.body.registration_endpoint === 'https://row.test/oauth/register' && res.body.code_challenge_methods_supported[0] === 'S256' && res.body.token_endpoint_auth_methods_supported[0] === 'none');

  // DCR
  res = mockRes(); await handler(req('POST', { route: 'register' }, { redirect_uris: ['https://evil.test/cb'] }), res);
  check('DCR rejects foreign redirect', res.statusCode === 400);
  res = mockRes(); await handler(req('POST', { route: 'register' }, { redirect_uris: ['https://claude.ai/api/mcp/auth_callback'], client_name: 'Claude' }), res);
  check('DCR registers Claude', res.statusCode === 201 && res.body.client_id);
  const clientId = res.body.client_id;

  // authorize
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const q = { route: 'authorize', response_type: 'code', client_id: clientId, redirect_uri: 'https://claude.ai/api/mcp/auth_callback', code_challenge: challenge, code_challenge_method: 'S256', state: 'xyz' };
  res = mockRes(); await handler(req('GET', q), res);
  check('authorize GET shows the consent form', res.statusCode === 200 && /dashboard_secret/.test(res.body) && /claude\.ai/.test(res.body));
  res = mockRes(); await handler(req('POST', { route: 'authorize' }, Object.assign({}, q, { dashboard_secret: 'wrong' })), res);
  check('wrong secret -> no code', res.statusCode === 401 && !res.headers.location);
  res = mockRes(); await handler(req('POST', { route: 'authorize' }, Object.assign({}, q, { dashboard_secret: 'dash-secret-123' })), res);
  const loc = new URL(res.headers.location || 'https://x/');
  check('right secret -> redirect with code + state', res.statusCode === 302 && loc.host === 'claude.ai' && loc.searchParams.get('code') && loc.searchParams.get('state') === 'xyz');
  const code = loc.searchParams.get('code');

  // token
  res = mockRes(); await handler(req('POST', { route: 'token' }, 'grant_type=authorization_code&code=' + encodeURIComponent(code) + '&redirect_uri=' + encodeURIComponent(q.redirect_uri) + '&code_verifier=bad&client_id=' + encodeURIComponent(clientId)), res);
  check('bad PKCE verifier -> invalid_grant', res.statusCode === 400 && res.body.error === 'invalid_grant');
  res = mockRes(); await handler(req('POST', { route: 'token' }, 'grant_type=authorization_code&code=' + encodeURIComponent(code) + '&redirect_uri=' + encodeURIComponent(q.redirect_uri) + '&code_verifier=' + verifier + '&client_id=' + encodeURIComponent(clientId)), res);
  check('form-encoded code exchange -> tokens', res.statusCode === 200 && res.body.access_token && res.body.refresh_token && res.body.token_type === 'Bearer');
  const t1 = res.body;
  res = mockRes(); await handler(req('POST', { route: 'token' }, { grant_type: 'refresh_token', refresh_token: t1.refresh_token }), res);
  check('refresh rotates', res.statusCode === 200 && res.body.refresh_token !== t1.refresh_token);
  const t2 = res.body;
  res = mockRes(); await handler(req('POST', { route: 'token' }, { grant_type: 'refresh_token', refresh_token: t1.refresh_token }), res);
  check('old refresh token rejected (invalid_grant)', res.statusCode === 400 && res.body.error === 'invalid_grant');

  // MCP
  const auth = { authorization: 'Bearer ' + t2.access_token };
  res = mockRes(); await handler(req('POST', { route: 'mcp' }, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, auth), res);
  check('initialize', res.statusCode === 200 && res.body.result.serverInfo.name === 'row' && res.body.result.capabilities.tools);
  res = mockRes(); await handler(req('POST', { route: 'mcp' }, { jsonrpc: '2.0', method: 'notifications/initialized' }, auth), res);
  check('notification -> 202', res.statusCode === 202);
  res = mockRes(); await handler(req('POST', { route: 'mcp' }, { jsonrpc: '2.0', id: 2, method: 'tools/list' }, auth), res);
  const names = (res.body.result.tools || []).map((t) => t.name);
  check('tools: two read-only + three narrow writes', names.join(',') === 'get_daily_brief,get_row_data,set_daily_recommendation,set_daily_summary,update_money' && res.body.result.tools.filter((t) => !/^(set|update)_/.test(t.name)).every((t) => t.annotations.readOnlyHint) && res.body.result.tools.filter((t) => /^(set|update)_/.test(t.name)).every((t) => !t.annotations.readOnlyHint));
  res = mockRes(); await handler(req('POST', { route: 'mcp' }, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_row_data', arguments: { resource: 'nope' } } }, auth), res);
  check('bad tool args -> isError, not a crash', res.statusCode === 200 && res.body.result.isError === true);
  res = mockRes(); await handler(req('POST', { route: 'mcp' }, { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'set_daily_recommendation', arguments: { text: 'Hoy: bici suave 20 km.', headline: 'Recuperación alta', date: '2026-12-21' } } }, auth), res);
  check('set_daily_recommendation stores only the recommendation row', res.body.result.isError === false && appState.coach_rec_v1.data.sealed && JSON.stringify(appState).indexOf('bici suave') === -1);
  const sumArgs = { date: '2026-12-21', summary: { title: 'Lunes', stats: [{ l: 'RECUPERACIÓN', v: '35', u: '%' }], timeline: [{ t: '8:00', title: 'Despertar', color: '#aeb3bb' }], habits: [{ name: 'Agua', goal: 1, done: 1, pts: 5 }], ojo: 'Ojo con la cena.' } };
  res = mockRes(); await handler(req('POST', { route: 'mcp' }, { jsonrpc: '2.0', id: 20, method: 'tools/call', params: { name: 'set_daily_summary', arguments: sumArgs } }, auth), res);
  check('set_daily_summary saves, sealed (no plaintext in app_state)', res.body.result.isError === false && appState.coach_summary_v1 && appState.coach_summary_v1.data.sealed && appState.coach_summary_v1.data.date === '2026-12-21' && JSON.stringify(appState.coach_summary_v1).indexOf('Ojo con la cena') === -1);
  const sync = await import(path.join(ROOT, 'api/sync-state.js'));
  res = mockRes(); await sync.default(req('GET', { resource: 'daily-summary' }, undefined, { 'x-dashboard-secret': 'wrong' }), res);
  check('daily-summary needs the dashboard secret', res.statusCode === 401);
  res = mockRes(); await sync.default(req('GET', { resource: 'daily-summary' }, undefined, { 'x-dashboard-secret': 'dash-secret-123' }), res);
  check('daily-summary returns the decrypted summary', res.statusCode === 200 && res.body.summary && res.body.summary.ojo === 'Ojo con la cena.' && res.body.date === '2026-12-21');
  res = mockRes(); await handler(req('POST', { route: 'mcp' }, { jsonrpc: '2.0', id: 21, method: 'tools/call', params: { name: 'set_daily_summary', arguments: { summary: { title: 'x' } } } }, auth), res);
  check('set_daily_summary rejects a summary without stats/timeline', res.body.result.isError === true);
  res = mockRes(); await handler(req('POST', { route: 'mcp' }, { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'set_daily_recommendation', arguments: { text: 'x'.repeat(1300) } } }, auth), res);
  check('set_daily_recommendation rejects long text', res.body.result.isError === true);
  const M = (args, id) => handler(req('POST', { route: 'mcp' }, { jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'update_money', arguments: args } }, auth), res = mockRes());
  const shot = { accounts: [{ name: 'Disponible', amount: 100.5 }, { name: 'Guardado', amount: 900, kind: 'saved', rate: 10 }], movements: [{ name: 'Tienda Prueba', amount: -40, cat: 'Comida' }] };
  await M(shot, 30);
  check('update_money saves sealed and does not subtract the same screenshot twice', res.body.result.isError === false && res.body.result.structuredContent.total === 1000.5 && appState.money_v1.data.sealed && JSON.stringify(appState.money_v1).indexOf('Tienda Prueba') === -1);
  await M(shot, 31);
  res = mockRes(); await sync.default(req('GET', { resource: 'money' }, undefined, { 'x-dashboard-secret': 'dash-secret-123' }), res);
  check('money: same screenshot again does not duplicate', res.statusCode === 200 && res.body.money.moves.length === 1 && res.body.money.total === 1000.5 && res.body.money.history.length === 1);
  res = mockRes(); await sync.default(req('GET', { resource: 'money' }, undefined, { 'x-dashboard-secret': 'wrong' }), res);
  check('money needs the dashboard secret', res.statusCode === 401);
  await M({ accounts: [{ name: 'x', amount: 'mucho' }] }, 32);
  check('update_money rejects a bad amount', res.body.result.isError === true);
  check('no plaintext secrets in app_state', !JSON.stringify(appState).includes('dash-secret-123'));

  // WHOOP server chain
  const wd = (await import(path.join(ROOT, 'api/whoop-data.js'))).default;
  res = mockRes(); await wd(req('POST', { action: 'refresh' }, { refresh_token: 'browserRT' }, { 'x-dashboard-secret': 'dash-secret-123' }), res);
  check('trusted refresh seeds the server chain', res.statusCode === 200 && res.body.access_token === 'acc1' && appState.whoop_server_v1);
  check('server WHOOP tokens are encrypted', !JSON.stringify(appState.whoop_server_v1).includes('ref1'));
  res = mockRes(); await wd(req('POST', { action: 'refresh' }, { refresh_token: 'staleBrowserRT' }, { 'x-dashboard-secret': 'dash-secret-123' }), res);
  check('next trusted refresh uses the STORED chain, not the stale browser token', whoopRefreshCalls[1] === 'ref1' && res.body.access_token === 'acc2');
  res = mockRes(); await wd(req('POST', { action: 'refresh' }, { refresh_token: 'other' }), res);
  check('untrusted refresh does not touch the server chain', whoopRefreshCalls[2] === 'other' && res.statusCode === 200);
  const ws = await import(path.join(ROOT, 'lib/whoop-server.js'));
  const stored = await ws.loadWhoopTokens();
  check('stored chain still the last trusted pair', stored && stored.refresh === 'ref2');

  // day-brief pure pieces
  const db = await import(path.join(ROOT, 'lib/day-brief.js'));
  const routines = [
    { id: 'a', name: 'FB A', recoveryTier: 'green', linkedDayTypes: ['fb'], exercises: [{ exerciseId: 'x1' }] },
    { id: 'b', name: 'FB B', recoveryTier: 'yellow', linkedDayTypes: ['fb'], exercises: [{ exerciseId: 'x2' }] },
    { id: 'c', name: 'FB C', recoveryTier: 'red', linkedDayTypes: ['fb'], exercises: [{ exerciseId: 'x3' }] },
  ];
  check('brief: green -> FB A', db.pickStrengthRoutine(routines, 'fb', {}, 80, '2027-01-04').name === 'FB A');
  check('brief: yellow -> FB B + drop a set', (() => { const p = db.pickStrengthRoutine(routines, 'fb', {}, 50, '2027-01-04'); return p.name === 'FB B' && p.dropOneSet; })());
  check('brief: red -> FB C', db.pickStrengthRoutine(routines, 'fb', {}, 20, '2027-01-04').name === 'FB C');
  check('brief: A done 2 days ago -> B on green', db.pickStrengthRoutine(routines, 'fb', { x1: [{ routineId: 'a', date: '2027-01-02T18:00:00Z' }] }, 80, '2027-01-04').name === 'FB B');
  check('brief: week totals', JSON.stringify(db.weekTotals([{ dateKey: '2027-01-05', activityTypeId: 'running', distanceKm: 6 }, { dateKey: '2027-01-05', activityTypeId: 'indoor_cycling', distanceKm: 20 }, { dateKey: '2027-01-06', activityTypeId: 'whoop_swimming', distanceKm: 1.8 }, { dateKey: '2027-01-02', activityTypeId: 'running', distanceKm: 9 }], { '2027-01-04': true }, '2027-01-04', '2027-01-10')) === JSON.stringify({ runKm: 6, bikeKm: 20, swimSessions: 1, swimMeters: 1800, strengthSessions: 1 }));
  check('brief: checkpoint for a Wednesday', (db.checkpointFor({ weeklyCheckpoints: [{ weekNumber: 1, weekStartDate: '2027-01-04' }, { weekNumber: 2, weekStartDate: '2027-01-11' }] }, '2027-01-13') || {}).weekNumber === 2);
  const libs = db.loadBrowserLibs(db.buildStorage([{ po_water_v1: { logs: { '2026-12-10': 3 }, unit: 'bottle', bottleMl: 500 } }]));
  const sd = db.scoreDay(libs, { crono: null, habitConfig: { habits: [] }, entriesByDate: {}, weights: { habits: 40, training: 25, nutrition: 30, water: 10, dailyStack: 5 } }, '2026-12-10');
  check('brief: day score from the browser libraries', sd.score != null && !sd.nothingLogged && sd.water);
  const sn = db.scoreDay(libs, { crono: null, habitConfig: { habits: [] }, entriesByDate: {}, weights: { habits: 40, training: 25, nutrition: 30, water: 10, dailyStack: 5 } }, '2026-12-09');
  check('brief: nothing logged -> null score', sn.score === null && sn.nothingLogged === true);

  console.log(failed ? '\n' + failed + ' FAILED' : '\nALL PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL: crashed -> ' + (e.stack || e)); process.exit(1); });
