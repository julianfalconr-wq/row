// lib/money.js — Finanzas de Row (lógica pura, sin red).
// Estado (se guarda CIFRADO en app_state bajo money_v1):
//   snaps  [{at, accounts:[{name,amount,kind:'free'|'saved',rate}], note}]   saldos que él dio
//   moves  [{id, at, name, amount(+entra/-sale), cat}]
//   goals  [{id, name, target, monthly}]
//   things [{id, name, amount}]      lo que costaron; NUNCA suma al total
//   subs   [{id, name, amount, currency, day}]
export const MONEY_KEY = 'money_v1';
export const CATS = ['Triatlón', 'Comida', 'Juegos', 'Trading', 'Escuela', 'Transporte', 'Ingreso', 'Otros'];
const LISTS = { goals: 30, things: 60, subs: 40 };

const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
function num(v, min, max) {
  const n = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
  if (!Number.isFinite(n) || n < min || n > max) throw new Error('monto fuera de rango');
  return Math.round(n * 100) / 100;
}
function iso(v, now) {
  if (v == null || v === '') return new Date(now).toISOString();
  const s = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v + 'T18:00:00Z' : v;
  const t = Date.parse(s);
  if (!Number.isFinite(t) || t > now + 36 * 3600e3 || t < Date.parse('2020-01-01')) throw new Error('fecha inválida');
  return new Date(t).toISOString();
}
let seq = 0;
const newId = (now) => 'm' + now.toString(36) + (seq++ % 1296).toString(36) + Math.floor(Math.random() * 46656).toString(36);
const localDay = (at) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date(at));

export function emptyMoney() { return { v: 1, snaps: [], moves: [], goals: [], things: [], subs: [] }; }
export function normMoney(s) {
  const o = emptyMoney();
  if (s && typeof s === 'object') Object.keys(o).forEach((k) => { if (k !== 'v' && Array.isArray(s[k])) o[k] = s[k]; });
  return o;
}

export function applyMoney(state, op, now = Date.now()) {
  const s = JSON.parse(JSON.stringify(normMoney(state)));
  if (!op || typeof op !== 'object') throw new Error('falta la operación');
  if (op.op === 'balance') {
    if (!Array.isArray(op.accounts) || !op.accounts.length || op.accounts.length > 12) throw new Error('faltan las cuentas');
    const accounts = op.accounts.map((a) => {
      const o = { name: txt(a && a.name, 40), amount: num(a && a.amount, -1e8, 1e8), kind: a && a.kind === 'saved' ? 'saved' : 'free' };
      if (!o.name) throw new Error('falta el nombre de la cuenta');
      if (a.rate != null && a.rate !== '') o.rate = num(a.rate, 0, 100);
      return o;
    });
    const at = iso(op.at, now), snap = { at, accounts };
    if (op.note) snap.note = txt(op.note, 120);
    // un saldo por día: el más nuevo del día gana
    s.snaps = s.snaps.filter((x) => localDay(x.at) !== localDay(at)).concat(snap).sort((a, b) => (a.at < b.at ? -1 : 1)).slice(-400);
  } else if (op.op === 'moves') {
    if (!Array.isArray(op.moves) || !op.moves.length || op.moves.length > 60) throw new Error('faltan los movimientos');
    // "within": vienen en la misma captura que el saldo, o sea que ya están
    // dentro de él; sin este tope se restarían dos veces.
    const cap = op.within && s.snaps.length ? s.snaps[s.snaps.length - 1].at : null;
    let added = 0;
    op.moves.forEach((m) => {
      const o = { id: newId(now), at: iso(m && m.at, now), name: txt(m && m.name, 60), amount: num(m && m.amount, -1e8, 1e8), cat: CATS.indexOf(m && m.cat) !== -1 ? m.cat : (Number(m && m.amount) > 0 ? 'Ingreso' : 'Otros') };
      if (cap && o.at > cap) o.at = cap;
      if (!o.name) throw new Error('falta el nombre');
      if (!o.amount) throw new Error('el monto no puede ser cero');
      // la misma captura dos veces no duplica (los que él anota a mano sí pueden repetirse)
      if (op.dedupe && s.moves.some((x) => localDay(x.at) === localDay(o.at) && x.amount === o.amount && x.name.toLowerCase() === o.name.toLowerCase())) return;
      s.moves.push(o); added++;
    });
    s.moves.sort((a, b) => (a.at < b.at ? 1 : -1)); s.moves = s.moves.slice(0, 1500);
    s._added = added;
  } else if (op.op === 'move-remove') {
    s.moves = s.moves.filter((m) => m.id !== op.id);
  } else if (op.op === 'put' && LISTS[op.list]) {
    const i = op.item || {}, o = { id: txt(i.id, 40) || newId(now), name: txt(i.name, 60) };
    if (!o.name) throw new Error('falta el nombre');
    if (op.list === 'goals') { o.target = num(i.target, 1, 1e8); if (i.monthly != null && i.monthly !== '') o.monthly = num(i.monthly, 0, 1e7); }
    if (op.list === 'things') o.amount = num(i.amount, 0, 1e8);
    if (op.list === 'subs') { o.amount = num(i.amount, 0.01, 1e7); o.currency = ['MXN', 'USD', 'EUR'].indexOf(i.currency) !== -1 ? i.currency : 'MXN'; o.day = num(i.day == null ? 1 : i.day, 1, 31) | 0; }
    const at = s[op.list].findIndex((x) => x.id === o.id);
    if (at === -1) { if (s[op.list].length >= LISTS[op.list]) throw new Error('lista llena'); s[op.list].push(o); } else s[op.list][at] = o;
  } else if (op.op === 'remove' && LISTS[op.list]) {
    s[op.list] = s[op.list].filter((x) => x.id !== op.id);
  } else throw new Error('operación desconocida');
  return s;
}

// Lo que se enseña. "Estimado" = último saldo + lo anotado después de ese saldo.
export function viewMoney(state, now = Date.now()) {
  const s = normMoney(state), last = s.snaps[s.snaps.length - 1] || null;
  const sum = (a) => Math.round(a.reduce((x, y) => x + y, 0) * 100) / 100;
  const accounts = last ? last.accounts : [];
  const base = sum(accounts.map((a) => a.amount));
  const after = last ? s.moves.filter((m) => m.at > last.at) : [];
  const month = localDay(now).slice(0, 7), out = s.moves.filter((m) => m.amount < 0 && localDay(m.at).slice(0, 7) === month), byCat = {};
  out.forEach((m) => { byCat[m.cat] = sum([byCat[m.cat] || 0, -m.amount]); });
  let pool = sum(accounts.filter((a) => a.kind === 'saved').map((a) => a.amount));
  const saved = pool;
  const goals = s.goals.map((g) => { const have = Math.max(0, Math.min(g.target, pool)); pool = Math.max(0, sum([pool, -have])); return Object.assign({}, g, { have, left: sum([g.target, -have]), pct: Math.floor((have / g.target) * 100) }); });
  return {
    total: sum([base].concat(after.map((m) => m.amount))), asOf: last ? last.at : null, ageDays: last ? Math.max(0, Math.round((Date.parse(localDay(now)) - Date.parse(localDay(last.at))) / 864e5)) : null,
    estimated: after.length, accounts, saved, history: s.snaps.map((x) => ({ at: x.at, total: sum(x.accounts.map((a) => a.amount)), note: x.note || '' })),
    monthOut: sum(out.map((m) => -m.amount)), byCat: Object.keys(byCat).map((c) => ({ cat: c, amount: byCat[c] })).sort((a, b) => b.amount - a.amount),
    moves: s.moves.slice(0, 60), goals, things: s.things, subs: s.subs,
  };
}
