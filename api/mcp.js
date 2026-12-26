// =============================================================
// Row connector — a remote MCP server (read-only except one narrow write) for Claude, plus the
// small OAuth 2.1 authorization server it needs (DCR + PKCE S256,
// public clients, rotating refresh tokens), all in ONE function to
// stay within Vercel's 12-function cap. vercel.json rewrites:
//   /mcp                                   -> ?route=mcp
//   /.well-known/oauth-protected-resource  -> ?route=prm
//   /.well-known/oauth-authorization-server-> ?route=asm
//   /oauth/register | authorize | token    -> ?route=register|authorize|token
//
// Sign-in: the consent page asks for the dashboard secret, typed by
// Julián in his own browser (Claude never sees it). Codes and tokens
// are HMAC-signed blobs (lib/server-store.js, ROW_SERVER_KEY); the only
// state kept is the current refresh-token id per client, for rotation.
// The ONLY writes are set_daily_recommendation (one short text for today,
// app_state key coach_rec_v1) and set_daily_summary (the visual summary
// shown by resumen.html, stored ENCRYPTED under coach_summary_v1 because
// app_state is readable with the public key), and update_money (Finanzas,
// also encrypted, under money_v1). Nothing else can be written.
//
// Env: ROW_SERVER_KEY, DASHBOARD_SECRET, SUPABASE_URL,
// SUPABASE_SERVICE_KEY, GARMIN_PERSONAL_API_KEY, WHOOP_* (see libs).
// =============================================================
import crypto from 'node:crypto';
import { signBlob, verifyBlob, readAppState, writeAppState, purgeOpen, hasServerKey, sealJSON, openJSON } from '../lib/server-store.js';
import { buildDailyBrief, DEFAULT_TZ, addDays } from '../lib/day-brief.js';
import { whoopDays } from '../lib/whoop-server.js';
import { MONEY_KEY, CATS, applyMoney, viewMoney } from '../lib/money.js';

const ACCESS_TTL_MS = 60 * 60 * 1000;
const REFRESH_TTL_MS = 180 * 24 * 3600 * 1000;
const CODE_TTL_MS = 5 * 60 * 1000;
const OAUTH_STATE_KEY = 'mcp_oauth_v1';
const SCOPE = 'row.read';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function originOf(req) {
  const fixed = (process.env.ROW_PUBLIC_ORIGIN || '').trim().replace(/\/+$/, '');
  if (fixed) return fixed;
  const host = (req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) || 'row-phi-six.vercel.app';
  return 'https://' + String(host).split(',')[0].trim();
}

export function redirectAllowed(uri) {
  let u;
  try { u = new URL(uri); } catch (e) { return false; }
  if (u.protocol === 'https:' && (u.host === 'claude.ai' || u.host === 'claude.com') && u.pathname === '/api/mcp/auth_callback') return true;
  // Claude Code loopback redirect, any port.
  if (u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1') && u.pathname === '/callback') return true;
  return false;
}
function sameRedirect(a, b) {
  try {
    const x = new URL(a); const y = new URL(b);
    if (x.hostname === 'localhost' || x.hostname === '127.0.0.1') return x.protocol === y.protocol && x.hostname === y.hostname && x.pathname === y.pathname;
    return x.href === y.href;
  } catch (e) { return false; }
}

function b64url(buf) { return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export function pkceOk(verifier, challenge) {
  if (!verifier || !challenge) return false;
  return b64url(crypto.createHash('sha256').update(String(verifier)).digest()) === challenge;
}
function secretMatches(given) {
  const expected = process.env.DASHBOARD_SECRET || '';
  if (!expected || typeof given !== 'string' || given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
function clientKey(clientId) { return crypto.createHash('sha256').update(String(clientId)).digest('hex').slice(0, 24); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function parseBody(req) {
  let b = req.body;
  if (typeof b === 'string') {
    try { b = JSON.parse(b); } catch (e) { b = Object.fromEntries(new URLSearchParams(b)); }
  }
  return b && typeof b === 'object' ? b : {};
}
function noStore(res) { res.setHeader('Cache-Control', 'no-store'); res.setHeader('Pragma', 'no-cache'); }

// ---------- metadata ----------
function asMetadata(origin) {
  return {
    issuer: origin,
    authorization_endpoint: origin + '/oauth/authorize',
    token_endpoint: origin + '/oauth/token',
    registration_endpoint: origin + '/oauth/register',
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: [SCOPE],
  };
}
function prMetadata(origin) {
  return { resource: origin + '/mcp', authorization_servers: [origin], scopes_supported: [SCOPE], bearer_methods_supported: ['header'], resource_name: 'Row (solo lectura)' };
}

// ---------- OAuth endpoints ----------
function handleRegister(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  const b = parseBody(req);
  const uris = Array.isArray(b.redirect_uris) ? b.redirect_uris.map(String) : [];
  if (!uris.length || !uris.every(redirectAllowed)) return res.status(400).json({ error: 'invalid_redirect_uri', error_description: 'Only Claude callback URLs are accepted.' });
  const clientId = signBlob('client', { ru: uris, n: crypto.randomBytes(6).toString('hex') });
  noStore(res);
  return res.status(201).json({
    client_id: clientId, client_id_issued_at: Math.floor(Date.now() / 1000), redirect_uris: uris,
    token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'],
    client_name: b.client_name || 'Claude', scope: SCOPE,
  });
}

function consentPage(params, error) {
  let host = '';
  try { host = new URL(params.redirect_uri).host; } catch (e) {}
  const hidden = ['response_type', 'client_id', 'redirect_uri', 'code_challenge', 'code_challenge_method', 'state', 'scope', 'resource']
    .map((k) => '<input type="hidden" name="' + k + '" value="' + esc(params[k] || '') + '">').join('');
  return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Row · dar acceso</title>' +
    '<style>body{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;background:#050506;color:#fafafa;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}' +
    'form{background:#111114;border:1px solid #26262b;border-radius:16px;padding:28px;max-width:360px;width:90%}h1{font-size:20px;margin:0 0 8px}p{color:#a1a1aa;font-size:14px;line-height:1.5}' +
    'input[type=password]{width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #33333a;background:#0a0a0b;color:#fff;font-size:16px;margin:8px 0 16px}' +
    'button{width:100%;padding:12px;border:0;border-radius:10px;background:#17e88f;color:#04130c;font-weight:700;font-size:16px}.err{color:#ff8a8a}</style></head><body>' +
    '<form method="post" action="/oauth/authorize">' + hidden +
    '<h1>Dar acceso de solo lectura a Row</h1>' +
    '<p><b>' + esc(host) + '</b> quiere leer tus datos de Row (plan, entrenamientos, WHOOP, Garmin, comida, hábitos). No puede cambiar nada.</p>' +
    (error ? '<p class="err">' + esc(error) + '</p>' : '') +
    '<p>Escribe tu clave del dashboard (la de Cronometer en Row):</p>' +
    '<input type="password" name="dashboard_secret" autocomplete="current-password" required autofocus>' +
    '<button type="submit">Permitir</button></form></body></html>';
}

function checkAuthorizeParams(p) {
  if (p.response_type !== 'code') return 'response_type must be code';
  const client = verifyBlob('client', p.client_id);
  if (!client) return 'unknown client_id';
  if (!p.redirect_uri || !redirectAllowed(p.redirect_uri) || !(client.ru || []).some((u) => sameRedirect(u, p.redirect_uri))) return 'redirect_uri not registered';
  if (!p.code_challenge || p.code_challenge_method !== 'S256') return 'PKCE S256 required';
  return null;
}

function handleAuthorize(req, res, origin) {
  const p = req.method === 'POST' ? parseBody(req) : (req.query || {});
  const bad = checkAuthorizeParams(p);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  noStore(res);
  if (bad) return res.status(400).send('<p>Solicitud inválida: ' + esc(bad) + '</p>');
  if (req.method !== 'POST') return res.status(200).send(consentPage(p));
  if (!secretMatches(p.dashboard_secret)) return res.status(401).send(consentPage(p, 'Clave incorrecta.'));
  const code = signBlob('code', { cid: p.client_id, ru: p.redirect_uri, cc: p.code_challenge, sc: SCOPE, exp: Date.now() + CODE_TTL_MS, n: crypto.randomBytes(8).toString('hex') });
  const u = new URL(p.redirect_uri);
  u.searchParams.set('code', code);
  if (p.state) u.searchParams.set('state', p.state);
  u.searchParams.set('iss', origin);
  res.writeHead(302, { Location: u.toString() });
  return res.end();
}

async function issueTokens(clientId) {
  const jti = crypto.randomBytes(12).toString('hex');
  const row = await readAppState(OAUTH_STATE_KEY).catch(() => null);
  const data = (row && row.data) || {};
  const clients = Object.assign({}, data.clients || {});
  clients[clientKey(clientId)] = { jti, at: new Date().toISOString() };
  await writeAppState(OAUTH_STATE_KEY, { clients });
  return {
    access_token: signBlob('access', { cid: clientKey(clientId), sc: SCOPE, exp: Date.now() + ACCESS_TTL_MS }),
    token_type: 'Bearer',
    expires_in: Math.floor(ACCESS_TTL_MS / 1000),
    refresh_token: signBlob('refresh', { cid: clientId, jti, exp: Date.now() + REFRESH_TTL_MS }),
    scope: SCOPE,
  };
}

async function handleToken(req, res) {
  noStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'invalid_request' });
  const b = parseBody(req);
  const fail = (error, desc, code) => res.status(code || 400).json({ error, error_description: desc });
  if (b.grant_type === 'authorization_code') {
    const c = verifyBlob('code', b.code);
    if (!c) return fail('invalid_grant', 'code invalid or expired');
    if (b.client_id && b.client_id !== c.cid) return fail('invalid_grant', 'client mismatch');
    if (!b.redirect_uri || !sameRedirect(b.redirect_uri, c.ru)) return fail('invalid_grant', 'redirect_uri mismatch');
    if (!pkceOk(b.code_verifier, c.cc)) return fail('invalid_grant', 'PKCE verification failed');
    return res.status(200).json(await issueTokens(c.cid));
  }
  if (b.grant_type === 'refresh_token') {
    const r = verifyBlob('refresh', b.refresh_token);
    if (!r) return fail('invalid_grant', 'refresh token invalid or expired');
    const row = await readAppState(OAUTH_STATE_KEY).catch(() => null);
    const cur = row && row.data && row.data.clients && row.data.clients[clientKey(r.cid)];
    if (!cur || cur.jti !== r.jti) return fail('invalid_grant', 'refresh token already used');
    return res.status(200).json(await issueTokens(r.cid));
  }
  return fail('unsupported_grant_type', 'use authorization_code or refresh_token');
}

// ---------- MCP ----------
export const TOOLS = [
  {
    name: 'get_daily_brief',
    title: 'Resumen del día (Row)',
    description: 'Everything for Julián\'s morning message, read live from Row: yesterday (WHOOP recovery/HRV/sleep/strain, Garmin activities, what was logged in Row, food from Cronometer, water, habits done/missed, day score or nothingLogged) and today (WHOOP recovery and last night\'s sleep, planned sessions from the weekly rhythm, availability, wake/sleep times, suggested Full Body routine by recovery, active restrictions), the active plan\'s current week targets and note, days to race, and this week\'s totals so far. Times and dates are in his time zone (America/Mexico_City). Read-only.',
    inputSchema: { type: 'object', properties: { date: { type: 'string', description: 'Day being planned, YYYY-MM-DD. Default: today in his time zone. "yesterday" is the day before.' } }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_row_data',
    title: 'Leer datos de Row',
    description: 'Read one kind of Row data (read-only). resource: money (Finanzas: balances, movements, goals) | plans | weekly-rhythm | training-availability | restrictions | race-checklist | activity-types | habit-config | general-settings | daily-habits (from/to) | garmin-activities (from/to, max 31 days) | whoop (from/to: recovery, HRV, sleep, strain per day) | training (Full Body/PPL routines, exercises, logged sets, activities and workouts done in from/to) | health (water and Daily Stack in from/to) | cronometer (daily nutrition rows in from/to).',
    inputSchema: {
      type: 'object',
      properties: {
        resource: { type: 'string', enum: ['money', 'plans', 'weekly-rhythm', 'training-availability', 'restrictions', 'race-checklist', 'activity-types', 'habit-config', 'general-settings', 'daily-habits', 'garmin-activities', 'whoop', 'training', 'health', 'cronometer'] },
        from: { type: 'string', description: 'YYYY-MM-DD (inclusive)' },
        to: { type: 'string', description: 'YYYY-MM-DD (inclusive)' },
      },
      required: ['resource'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'set_daily_recommendation',
    title: 'Escribir la recomendación del día en Row',
    description: 'Writes the coach recommendation that Row shows in the "Recomendación del día" card on Hoy. Only today\'s (or the given day\'s) recommendation text can be written; nothing else in Row is changed. Write in Spanish, direct and short, based on recovery, 7-day trend, sleep, what he did or missed this week, availability and restrictions.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Recommendation, Spanish, max 1200 characters. Plain text; blank lines separate paragraphs.' },
        headline: { type: 'string', description: 'Optional one-line summary (max 90 characters), e.g. "Día de volumen suave, recuperación alta".' },
        date: { type: 'string', description: 'Day it applies to, YYYY-MM-DD. Default: today in his time zone.' },
      },
      required: ['text'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'set_daily_summary',
    title: 'Guardar el resumen visual en Row',
    description: 'Saves the data of the daily visual summary (the same JSON used to draw the "Plan del día" image) so Row can show it on its Resumen screen. Only this summary is written; nothing else in Row changes. Pass the object as it is: date_label, race_label, title, stats[], today_title, today_note, timeline[], ayer{}, comida{}, week{}, habits[], ojo. Max ~20 KB.',
    inputSchema: {
      type: 'object',
      properties: {
        summary: { type: 'object', description: 'The summary object (same keys as the image data).' },
        date: { type: 'string', description: 'Day it describes, YYYY-MM-DD. Default: today in his time zone.' },
      },
      required: ['summary'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'update_money',
    title: 'Actualizar Finanzas en Row',
    description: 'Updates Row\'s Finanzas page from a bank screenshot or what Julián says in chat. accounts = the FULL list of his accounts with their current balance in MXN (it replaces the balance of that day; omit it to leave the balance alone). movements = recent payments (negative = spent, positive = received); repeated ones are skipped. Only use numbers he gave or that are readable in his screenshot; never card or account numbers. It records data; it cannot move money.',
    inputSchema: {
      type: 'object',
      properties: {
        accounts: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, amount: { type: 'number' }, kind: { type: 'string', enum: ['free', 'saved'], description: 'saved = apartados / rendimientos; counts toward goals' }, rate: { type: 'number', description: 'Annual yield % if shown' } }, required: ['name', 'amount'], additionalProperties: false } },
        movements: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, amount: { type: 'number' }, at: { type: 'string', description: 'YYYY-MM-DD or ISO date-time' }, cat: { type: 'string', enum: CATS } }, required: ['name', 'amount'], additionalProperties: false } },
        note: { type: 'string', description: 'Short reason for a big change, in his words.' },
        at: { type: 'string', description: 'When the balance was true. Default now.' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

async function readMoney() {
  if (!hasServerKey()) throw new Error('server key not configured');
  const row = await readAppState(MONEY_KEY), sealed = row && row.data && row.data.sealed;
  const state = sealed ? openJSON(sealed) : null;
  if (sealed && !state) throw new Error('money_unreadable');
  return state;
}
async function updateMoney(args) {
  if (!args.accounts && !args.movements) throw new Error('accounts or movements is required');
  let s = await readMoney();
  if (args.accounts) s = applyMoney(s, { op: 'balance', accounts: args.accounts, note: args.note, at: args.at });
  if (args.movements) s = applyMoney(s, { op: 'moves', dedupe: true, within: !!args.accounts, moves: args.movements });
  delete s._added;
  await writeAppState(MONEY_KEY, { sealed: sealJSON(s), writtenAt: new Date().toISOString() });
  const v = viewMoney(s);
  return { ok: true, total: v.total, asOf: v.asOf, goals: v.goals };
}

async function internalGet(origin, p) {
  const r = await fetch(origin + p, { headers: { 'x-dashboard-secret': process.env.DASHBOARD_SECRET || '' } });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error((j && j.error) || ('HTTP ' + r.status));
  return j;
}

function rangeOf(args, defDays) {
  const to = DATE_RE.test(args.to || '') ? args.to : new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_TZ }).format(new Date());
  const from = DATE_RE.test(args.from || '') ? args.from : addDays(to, -(defDays - 1));
  if (from > to) throw new Error('from must be <= to');
  if ((Date.parse(to) - Date.parse(from)) / 86400000 > 92) throw new Error('range too long (max ~3 months)');
  return { from, to };
}
const inRange = (k, r) => k >= r.from && k <= r.to;

async function readResource(origin, args) {
  const res = args.resource;
  if (res === 'money') return { ok: true, money: viewMoney(await readMoney()) };
  const simple = ['plans', 'weekly-rhythm', 'training-availability', 'restrictions', 'race-checklist', 'activity-types', 'habit-config', 'general-settings'];
  if (res === 'restrictions') { const r = rangeOf(args, 1); return internalGet(origin, '/api/sync-state?resource=restrictions&asOf=' + r.to); }
  if (simple.indexOf(res) !== -1) return internalGet(origin, '/api/sync-state?resource=' + res);
  if (res === 'daily-habits') { const r = rangeOf(args, 7); return internalGet(origin, '/api/sync-state?resource=daily-habits&from=' + r.from + '&to=' + r.to); }
  if (res === 'garmin-activities') { const r = rangeOf(args, 7); return internalGet(origin, '/api/sync-state?resource=garmin-activities&from=' + r.from + '&to=' + r.to); }
  if (res === 'whoop') { const r = rangeOf(args, 7); return { ok: true, days: await whoopDays(r.from, r.to, DEFAULT_TZ) }; }
  if (res === 'training') {
    const r = rangeOf(args, 14);
    const row = await readAppState('po-coach');
    const d = (row && row.data) || {};
    const c = d.po_coach_v1 || {};
    const exName = {};
    (c.exercises || []).forEach((e) => { exName[e.id] = e.name; });
    const sets = [];
    for (const [exId, logs] of Object.entries(c.logs || {})) {
      for (const l of logs || []) {
        const k = String((l && l.date) || '').slice(0, 10);
        if (inRange(k, r)) sets.push({ date: k, exercise: exName[exId] || exId, weightKg: l.weight, reps: l.reps });
      }
    }
    sets.sort((a, b) => a.date.localeCompare(b.date));
    return {
      ok: true, range: r, strengthMode: c.strengthMode || null, splitRotation: c.splitRotation || null,
      days: (c.days || []).map((x) => x.name),
      routines: (c.routines || []).map((rt) => ({ name: rt.name, recoveryTier: rt.recoveryTier || null, days: (rt.linkedDayTypes || []).map((id) => ((c.days || []).find((x) => x.id === id) || {}).name || id), exercises: (rt.exercises || []).map((x) => ({ name: exName[x.exerciseId] || x.exerciseId, sets: (x.plannedSets || []).length, reps: x.plannedSets && x.plannedSets[0] ? x.plannedSets[0].targetReps : null, weightKg: x.plannedSets && x.plannedSets[0] ? x.plannedSets[0].targetWeight : null })) })),
      sets,
      workoutsDone: Object.keys(d.po_coach_workout_done || {}).filter((k) => d.po_coach_workout_done[k] && inRange(k, r)),
      activities: (d.po_coach_activities || []).filter((a) => a && inRange(a.dateKey || '', r)).map((a) => ({ date: a.dateKey, type: a.activityTypeId, km: a.distanceKm, minutes: a.durationMin })),
    };
  }
  if (res === 'health') {
    const r = rangeOf(args, 7);
    const row = await readAppState('health');
    const d = (row && row.data) || {};
    const w = d.po_water_v1 || {};
    const items = d['stack:items'] || [];
    const stack = {};
    for (const [k, v] of Object.entries(d)) {
      if (k.indexOf('stack:taken:') !== 0) continue;
      const day = k.slice('stack:taken:'.length);
      if (inRange(day, r)) stack[day] = items.filter((i) => i && v && v[i.id]).map((i) => i.name || i.id);
    }
    const water = {};
    for (const [k, v] of Object.entries(w.logs || {})) if (inRange(k, r)) water[k] = v;
    return { ok: true, range: r, water: { unit: w.unit || null, bottleMl: w.bottleMl || null, glassMl: w.glassMl || null, logs: water }, dailyStack: { items: items.map((i) => i.name || i.id), taken: stack } };
  }
  if (res === 'cronometer') {
    const r = rangeOf(args, 7);
    const row = await readAppState('cronometer');
    const d = (row && row.data) || {};
    const rows = (d.rows || []).filter((x) => inRange(String(x.Date || x.Day || '').slice(0, 10), r));
    return { ok: true, range: r, syncedAt: d.syncedAt || null, headers: d.headers || [], rows };
  }
  throw new Error('unknown resource');
}

export const REC_KEY = 'coach_rec_v1';
async function setRecommendation(args) {
  const text = String(args.text || '').replace(/\r/g, '').trim();
  if (!text) throw new Error('text is required');
  if (text.length > 1200) throw new Error('text too long (max 1200 characters)');
  const headline = String(args.headline || '').replace(/\s+/g, ' ').trim().slice(0, 90);
  if (args.date && !DATE_RE.test(args.date)) throw new Error('date must be YYYY-MM-DD');
  const date = args.date || new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_TZ }).format(new Date());
  const data = { date, headline, text, writtenAt: new Date().toISOString(), by: 'claude' };
  await writeAppState(REC_KEY, data);
  return { ok: true, date, saved: true };
}

export const SUMMARY_KEY = 'coach_summary_v1';
export const SUMMARY_KEY_NEXT = 'coach_summary_next_v1';
const SUMMARY_MAX_CHARS = 20000;
async function setSummary(args) {
  let s = args.summary;
  if (typeof s === 'string') { try { s = JSON.parse(s); } catch (e) { s = null; } }
  if (!s || typeof s !== 'object' || Array.isArray(s)) throw new Error('summary must be an object');
  if (!Array.isArray(s.stats) || !s.stats.length || s.stats.length > 8) throw new Error('summary.stats must be a list of 1 to 8 cards');
  if (!Array.isArray(s.timeline) || s.timeline.length > 16) throw new Error('summary.timeline must be a list of at most 16 rows');
  if (s.habits != null && (!Array.isArray(s.habits) || s.habits.length > 30)) throw new Error('summary.habits must be a list of at most 30');
  if (typeof s.ojo !== 'string' && s.ojo != null) throw new Error('summary.ojo must be text');
  const json = JSON.stringify(s);
  if (json.length > SUMMARY_MAX_CHARS) throw new Error('summary too long (max ' + SUMMARY_MAX_CHARS + ' characters)');
  if (args.date && !DATE_RE.test(args.date)) throw new Error('date must be YYYY-MM-DD');
  if (!hasServerKey()) throw new Error('server key not configured');
  const date = args.date || new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_TZ }).format(new Date());
  // Un plan de un día futuro ("mañana") no pisa el resumen de hoy.
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_TZ }).format(new Date());
  purgeOpen().catch(() => {});
  await writeAppState(date > today ? SUMMARY_KEY_NEXT : SUMMARY_KEY, { date, writtenAt: new Date().toISOString(), by: 'claude', sealed: sealJSON(JSON.parse(json)) });
  return { ok: true, date, saved: true };
}

async function callTool(origin, name, args) {
  args = args || {};
  if (name === 'get_daily_brief') {
    if (args.date && !DATE_RE.test(args.date)) throw new Error('date must be YYYY-MM-DD');
    return buildDailyBrief({ origin, date: args.date || null });
  }
  if (name === 'get_row_data') return readResource(origin, args);
  if (name === 'set_daily_recommendation') return setRecommendation(args);
  if (name === 'set_daily_summary') return setSummary(args);
  if (name === 'update_money') return updateMoney(args);
  throw new Error('unknown tool ' + name);
}

const INSTRUCTIONS = 'Row is Julián Falcón\'s personal training/health dashboard (triathlete, 16, Mexico City). This connector is read-only except update_money (Finanzas balances and movements), set_daily_recommendation (today\'s coach recommendation shown on Row\'s Hoy page, Spanish, short, direct) and set_daily_summary (the data of the daily visual summary shown on Row\'s Resumen screen). For a morning message call get_daily_brief; use get_row_data for details. Dates are YYYY-MM-DD in America/Mexico_City.';

async function rpc(origin, msg) {
  const id = msg.id;
  const ok = (result) => ({ jsonrpc: '2.0', id, result });
  const err = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return err(-32600, 'Invalid Request');
  if (id === undefined || id === null) return null; // notification
  switch (msg.method) {
    case 'initialize':
      return ok({
        protocolVersion: (msg.params && msg.params.protocolVersion) || '2025-06-18',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'row', title: 'Row', version: '1.0.0' },
        instructions: INSTRUCTIONS,
      });
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: TOOLS });
    case 'tools/call': {
      const p = msg.params || {};
      try {
        const data = await callTool(origin, p.name, p.arguments);
        return ok({ content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data, isError: false });
      } catch (e) {
        return ok({ content: [{ type: 'text', text: 'Error: ' + (e.code || e.message || String(e)) }], isError: true });
      }
    }
    case 'resources/list': return ok({ resources: [] });
    case 'prompts/list': return ok({ prompts: [] });
    default: return err(-32601, 'Method not found: ' + msg.method);
  }
}

async function handleMcp(req, res, origin) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Mcp-Protocol-Version, Mcp-Session-Id');
  res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const auth = String(req.headers.authorization || '');
  const tok = auth.startsWith('Bearer ') ? verifyBlob('access', auth.slice(7).trim()) : null;
  if (!tok) {
    res.setHeader('WWW-Authenticate', 'Bearer resource_metadata="' + origin + '/.well-known/oauth-protected-resource", scope="' + SCOPE + '"');
    return res.status(401).json({ error: 'invalid_token' });
  }
  if (req.method !== 'POST') return res.status(405).setHeader('Allow', 'POST').json({ error: 'method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { return res.status(400).json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); } }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => rpc(origin, m)))).filter(Boolean);
    return out.length ? res.status(200).json(out) : res.status(202).end();
  }
  const one = await rpc(origin, body);
  return one ? res.status(200).json(one) : res.status(202).end();
}

export default async function handler(req, res) {
  const origin = originOf(req);
  const route = (req.query && req.query.route) || 'mcp';
  if (!hasServerKey()) return res.status(500).json({ error: 'server_not_configured', error_description: 'ROW_SERVER_KEY is not set' });
  try {
    if (route === 'asm') return res.status(200).json(asMetadata(origin));
    if (route === 'prm') return res.status(200).json(prMetadata(origin));
    if (route === 'register') return handleRegister(req, res);
    if (route === 'authorize') return handleAuthorize(req, res, origin);
    if (route === 'token') return await handleToken(req, res);
    return await handleMcp(req, res, origin);
  } catch (e) {
    console.error('[mcp] ' + (e.stack || e));
    return res.status(500).json({ error: 'server_error' });
  }
}
