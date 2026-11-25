// End-to-end (jsdom) test of the "Import from Garmin" flow on the real gym.html:
// button -> server call (header auth, no secret in URL) -> review modal ->
// duplicate prompt -> confirm -> stored entries. fetch is stubbed; no network.
//
//   node tests/smoke-garmin-import-ui.cjs
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROW_DIR = path.join(__dirname, '..');
let failures = 0;
function fail(msg) { failures++; console.log('FAIL:', msg); }
function ok(msg) { console.log('PASS:', msg); }
function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

function buildHtml() {
  let html = fs.readFileSync(path.join(ROW_DIR, 'gym.html'), 'utf8');
  const esc = (s) => s.replace(/<\/script/gi, '<\\/script');
  html = html.replace('<script src="lock.js"></script>', '<script>' + esc(fs.readFileSync(path.join(ROW_DIR, 'lock.js'), 'utf8')) + '</script>');
  html = html.replace('<script src="daylib.js"></script>', '<script>' + esc(fs.readFileSync(path.join(ROW_DIR, 'daylib.js'), 'utf8')) + '</script>');
  html = html.replace('<script src="topbar.js" defer></script>', '<script>' + esc(fs.readFileSync(path.join(ROW_DIR, 'topbar.js'), 'utf8')) + '</script>');
  html = html.replace(/<script src="https:\/\/unpkg\.com\/lucide[^"]*"[^>]*><\/script>/, '<script>window.lucide = { createIcons: function(){} };</script>');
  const supabaseStub = (
    '<script>window.supabase = { createClient: function() {' +
    'var chain = { select: function(){ return chain; }, eq: function(){ return chain; }, maybeSingle: function(){ return Promise.resolve({ data: null, error: null }); } };' +
    'var channel = { on: function(){ return channel; }, subscribe: function(){ return channel; } };' +
    'return { auth: {}, from: function(){ return chain; }, channel: function(){ return channel; } }; } };</script>'
  );
  html = html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js[^"]*"><\/script>/, supabaseStub);
  return html;
}
function pinClock(win, isoString) {
  const FIXED_NOW = new win.Date(isoString);
  const RealDate = win.Date;
  class FixedDate extends RealDate {
    constructor(...args) { return args.length ? new RealDate(...args) : new RealDate(FIXED_NOW); }
    static now() { return FIXED_NOW.getTime(); }
  }
  win.Date = FixedDate;
}

const GARMIN_ACTIVITIES = [
  { garminId: '111', typeKey: 'paddelball', sportName: 'Padel', startLocal: '2026-10-14 16:13:10', durationMin: 47.2, distanceMeters: 151.2, heartRate: 140 },
  { garminId: '222', typeKey: 'running', sportName: 'Running', startLocal: '2026-10-14 07:00:00', durationMin: 31, distanceMeters: 5100, heartRate: 150 },
  { garminId: '333', typeKey: 'strength_training', sportName: 'Strength Training', startLocal: '2026-10-13 17:00:00', durationMin: 60, distanceMeters: null, heartRate: 104 },
];

async function loadPage(garminResponder) {
  const html = buildHtml();
  const consoleErrors = [];
  const requests = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (e) => consoleErrors.push('JSDOM: ' + (e.stack || e.message)));
  virtualConsole.on('error', (...args) => consoleErrors.push(args.map(String).join(' ')));
  const dom = new JSDOM(html, {
    url: 'https://row.test/gym.html', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole,
    beforeParse(win) {
      pinClock(win, '2026-10-14T20:00:00Z');
      win.localStorage.setItem('dashboard:secret', 'test-secret');
      win.sessionStorage.setItem('dashboard:unlocked', '1');
      win.localStorage.setItem('po_coach_activities', JSON.stringify([
        { id: 'm1', dateKey: '2026-10-14', activityTypeId: 'run1', distanceKm: 5, durationMin: 30, effort: null, notes: '' },
      ]));
      win.fetch = (url, opts) => {
        const u = String(url);
        requests.push({ url: u, opts: opts || {} });
        let status = 200;
        let body = { ok: true };
        if (u.includes('resource=garmin-activities')) { const r = garminResponder(); status = r.status; body = r.body; }
        else if (u.includes('resource=plans')) body = { ok: true, plans: [] };
        else if (u.includes('resource=activity-types')) body = { ok: true, types: [{ id: 'run1', name: 'Running', unit: 'km', unitKind: 'distance', recommendable: true }] };
        else if (u.includes('resource=restrictions')) body = { ok: true, restrictions: [] };
        else if (u.includes('resource=weekly-rhythm')) body = { ok: true, rhythm: {} };
        return Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) });
      };
      win.gatherTodayContext = async () => ({ availability: { configured: false }, calendar: { upcoming: [] } });
    },
  });
  const { window } = dom;
  window.console.warn = () => {};
  window.alert = () => {};
  window.addEventListener('error', (e) => consoleErrors.push('UNCAUGHT: ' + (e.error && (e.error.stack || e.error.message) || e.message)));
  await wait(1200);
  return { window, consoleErrors, requests };
}

(async () => {
  // ---------- happy path ----------
  {
    const { window, consoleErrors, requests } = await loadPage(() => ({ status: 200, body: { ok: true, activities: GARMIN_ACTIVITIES } }));
    const doc = window.document;
    if (consoleErrors.length) fail('page load produced console error(s): ' + consoleErrors.join(' | ')); else ok('page loaded with zero console errors');
    if (!doc.getElementById('garminImportBtn')) { fail('garminImportBtn is missing'); process.exit(1); }

    doc.getElementById('garminImportBtn').click();
    await wait(400);
    const gReq = requests.find((r) => r.url.includes('resource=garmin-activities'));
    if (!gReq) fail('clicking the button did not call the garmin-activities endpoint'); else ok('button calls the garmin-activities endpoint');
    if (gReq && /secret=/.test(gReq.url)) fail('the dashboard secret leaked into the URL'); else ok('the dashboard secret is NOT in the URL');
    if (gReq && gReq.opts.headers && gReq.opts.headers['x-dashboard-secret'] === 'test-secret') ok('the secret is sent in the x-dashboard-secret header'); else fail('x-dashboard-secret header missing');

    const modal = doc.getElementById('whoopImportModalBg');
    if (!modal.classList.contains('show')) fail('review modal did not open'); else ok('review modal opens');
    if (!/Garmin/.test(doc.getElementById('whoopImportTitle').textContent)) fail('modal title does not say Garmin'); else ok('modal title says Garmin');
    const rows = [...doc.querySelectorAll('#whoopImportList .whoop-import-row')];
    if (rows.length !== 2) fail('expected 2 rows (padel + run; strength excluded), got ' + rows.length); else ok('2 rows listed, strength excluded');
    const text = doc.getElementById('whoopImportList').textContent.replace(/\s+/g, ' ');
    if (!/Padel/.test(text) || !/New type/.test(text)) fail('padel row / "New type" badge missing: ' + text); else ok('padel listed as a new type');
    if (!/Looks like you already logged this/.test(text)) fail('the 5 km run did not trigger the duplicate prompt: ' + text); else ok('the run matching the manual entry triggers the duplicate prompt');

    doc.getElementById('whoopImportConfirm').click();
    await wait(400);
    const stored = JSON.parse(window.localStorage.getItem('po_coach_activities'));
    const manual = stored.find((e) => e.id === 'm1');
    const padel = stored.find((e) => e.garminId === '111');
    if (stored.length !== 2) fail('expected 2 stored entries (manual run merged + padel), got ' + stored.length); else ok('2 stored entries: no duplicate run created');
    if (!manual || manual.garminId !== '222') fail('the manual run did not get the garminId merged in'); else ok('Garmin run merged into the manual entry');
    if (manual && (manual.durationMin !== 30 || manual.distanceKm !== 5)) fail('merge overwrote the manual entry values'); else ok('merge keeps the manual entry duration/distance');
    if (manual && manual.garminHeartRate !== 150) fail('garminHeartRate not attached'); else ok('garminHeartRate attached on merge');
    if (!padel || padel.activityTypeId !== 'garmin_padel' || padel.notes !== 'Imported from Garmin') fail('padel entry wrong: ' + JSON.stringify(padel)); else ok('padel stored with a garmin_ type id and "Imported from Garmin"');
    if (padel && (padel.whoopId !== undefined)) fail('a Garmin entry must not carry a whoopId'); else ok('Garmin entry carries no whoopId');
    if (!/Imported 1/.test(doc.getElementById('garminImportStatus').textContent)) fail('status text wrong: ' + doc.getElementById('garminImportStatus').textContent); else ok('Garmin status line reports the import');
    if (!requests.some((r) => r.url.includes('resource=activity-types') && r.opts && r.opts.method === 'POST')) fail('new type was not saved to the server'); else ok('the new Padel type is persisted');

    doc.getElementById('garminImportBtn').click();
    await wait(400);
    if (!/already imported or skipped/.test(doc.getElementById('garminImportStatus').textContent)) fail('re-import should say everything is already imported, got: ' + doc.getElementById('garminImportStatus').textContent); else ok('importing again does not re-offer the same activities');
    if (modal.classList.contains('show')) fail('modal should stay closed when nothing is new'); else ok('modal stays closed when nothing is new');
    if (consoleErrors.length) fail('console errors during the flow: ' + consoleErrors.join(' | ')); else ok('no console errors during the flow');
    window.close();
  }

  // ---------- Skip ----------
  {
    const { window } = await loadPage(() => ({ status: 200, body: { ok: true, activities: GARMIN_ACTIVITIES } }));
    const doc = window.document;
    doc.getElementById('garminImportBtn').click();
    await wait(400);
    const skipBtn = doc.querySelector('#whoopImportList [data-dup-choice="skip"]');
    if (!skipBtn) fail('skip pill not found'); else { skipBtn.click(); }
    doc.getElementById('whoopImportConfirm').click();
    await wait(400);
    const skipped = JSON.parse(window.localStorage.getItem('po_coach_skipped_garmin_v1') || '[]');
    if (skipped.includes('222')) ok('"Skip this one" remembers the Garmin id'); else fail('skipped Garmin id not remembered: ' + JSON.stringify(skipped));
    const stored = JSON.parse(window.localStorage.getItem('po_coach_activities'));
    if (stored.some((e) => e.garminId === '222')) fail('a skipped activity was still stored'); else ok('a skipped activity is not stored');
    window.close();
  }

  // ---------- error paths ----------
  for (const [code, status, re] of [['garmin_key_rejected', 502, /rejected the key/i], ['garmin_not_configured', 503, /not set up/i], ['unauthorized', 401, /Unlock Row/i]]) {
    const { window } = await loadPage(() => ({ status, body: { error: code } }));
    const doc = window.document;
    doc.getElementById('garminImportBtn').click();
    await wait(400);
    const msg = doc.getElementById('garminImportStatus').textContent;
    if (re.test(msg)) ok('error "' + code + '" shows a readable message'); else fail('error "' + code + '" message wrong: ' + msg);
    if (doc.getElementById('whoopImportModalBg').classList.contains('show')) fail('modal opened on error ' + code);
    window.close();
  }

  console.log(failures ? '\n' + failures + ' FAILED' : '\nALL PASS');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.log('FAIL: test crashed -> ' + (e && e.stack || e)); process.exit(1); });
