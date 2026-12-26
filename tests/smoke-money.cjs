// Finanzas: lógica pura de lib/money.js (datos inventados).
const path = require('path');
(async () => {
  const { applyMoney: A, viewMoney: W } = await import(path.join(__dirname, '../lib/money.js'));
  let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS: ' : 'FAIL: ') + n); if (!c) bad++; };
  const throws = (f) => { try { f(); return false; } catch (e) { return true; } };
  const T = Date.parse('2026-06-15T20:00:00Z'), H = 3600e3;
  let s = A(null, { op: 'balance', accounts: [{ name: 'Disp', amount: 1000 }], at: '2026-05-01' }, T);
  s = A(s, { op: 'balance', accounts: [{ name: 'Disp', amount: 300 }, { name: 'Ahorro', amount: 500, kind: 'saved' }] }, T);
  ok('total = suma de cuentas', W(s, T).total === 800 && W(s, T).history.length === 2);
  s = A(s, { op: 'moves', moves: [{ name: 'Gel', amount: -50.1, cat: 'Triatlón' }] }, T + H);
  ok('lo anotado después del saldo se resta', W(s, T + H).total === 749.9 && W(s, T + H).estimated === 1);
  s = A(s, { op: 'moves', moves: [{ name: 'Viejo', amount: -999, at: '2026-05-20' }] }, T + H);
  ok('lo anterior al saldo no', W(s, T + H).total === 749.9 && W(s, T + H).monthOut === 50.1);
  s = A(s, { op: 'balance', accounts: [{ name: 'Disp', amount: 250 }, { name: 'Ahorro', amount: 500, kind: 'saved' }] }, T + 2 * H);
  ok('un saldo nuevo el mismo día reemplaza', W(s, T + 2 * H).total === 750 && W(s, T + 2 * H).history.length === 2);
  s = A(s, { op: 'put', list: 'goals', item: { name: 'A', target: 400 } }, T); s = A(s, { op: 'put', list: 'goals', item: { name: 'B', target: 1000 } }, T);
  let g = W(s, T).goals; ok('lo guardado no se cuenta dos veces entre metas', g[0].pct === 100 && g[1].have === 100 && g[1].left === 900);
  s = A(s, { op: 'put', list: 'things', item: { name: 'Compu', amount: 9999 } }, T); ok('las cosas no suman', W(s, T + 2 * H).total === 750);
  ok('rechaza basura', throws(() => A(s, { op: 'balance', accounts: [{ name: 'x', amount: 'abc' }] }, T)) && throws(() => A(s, { op: 'moves', moves: [{ name: 'x', amount: 0 }] }, T)) && throws(() => A(s, { op: 'nada' }, T)) && throws(() => A(s, { op: 'balance', accounts: [{ name: 'x', amount: 1 }], at: '2030-01-01' }, T)));
  ok('sin datos', W(null, T).total === 0 && W(null, T).asOf === null);
  process.exit(bad ? 1 : 0);
})();
