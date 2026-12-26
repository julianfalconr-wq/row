// Row reutiliza el permiso de Garmin y no insiste cuando lo frenan.
const path = require('path');
(async () => {
  let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS: ' : 'FAIL: ') + n); if (!c) bad++; };
  const run = async (tokenStatus, listStatuses) => {
    const { fetchGarminActivities: F } = await import(path.join(__dirname, '../lib/garmin.js') + '?x=' + Math.random());
    let tokens = 0, saved = null; const ls = (listStatuses || []).slice();
    const f = async (u) => { if (/personal-api-key\/token/.test(u)) { tokens++; return { ok: tokenStatus < 300, status: tokenStatus, text: async () => 'a.b.c' + tokens }; } const s = ls.length ? ls.shift() : 200; return { ok: s < 300, status: s, json: async () => [] }; };
    const store = { get: async () => saved, set: async (v) => { saved = v; } };
    return { go: () => F('clave-123456', '2026-01-01', '2026-01-02', f, store).then(() => 'ok', (e) => e.code), n: () => tokens };
  };
  let r = await run(200); await r.go(); await r.go(); await r.go(); ok('3 consultas = 1 permiso', r.n() === 1);
  r = await run(429); const a = await r.go(), b = await r.go(); ok('frenado: avisa y no insiste', a === 'garmin_rate_limited' && b === 'garmin_rate_limited' && r.n() === 1);
  r = await run(200, [401]); ok('permiso vencido: pide otro una vez', (await r.go()) === 'ok' && r.n() === 2);
  r = await run(200, [401, 401]); ok('clave mala: se detiene', (await r.go()) === 'garmin_key_rejected' && r.n() === 2);
  process.exit(bad ? 1 : 0);
})();
