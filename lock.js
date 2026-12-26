// =============================================================
// Casual PIN lock for the whole app — a client-side deterrent, like
// a notes app's PIN, NOT real security. Anyone with devtools access
// can bypass this in seconds (e.g. running
// `sessionStorage.setItem('dashboard:unlocked','1')` in the console
// unlocks everything). It exists only to stop a casual glance from
// someone who picked up an already-unlocked phone — completely
// separate from DASHBOARD_SECRET, which is the REAL, server-side
// gate protecting every api/*.js endpoint. DASHBOARD_SECRET is not
// read, written, or modified by this file for anything except an
// optional "forgot PIN" recovery comparison (see recoverWithSecret()
// below) — it still does 100% of the actual security work and must
// never be treated as replaceable by this PIN.
//
// LOAD ORDER — the same class of bug already caught twice in this
// project (daylib.js, RowIcons in topbar.js), but sharper here: the
// whole point of a lock screen is that it must cover the page BEFORE
// any content is visible or interactive, not "shortly after". So
// this is loaded as a plain BLOCKING <script src="lock.js"></script>
// (no defer, no async), placed as the very first script in <head> on
// every page, before even the theme-detection script. Being
// render-blocking at the very top of every page is a deliberate,
// unavoidable cost of that requirement — this file is kept tiny and
// dependency-free so that cost stays small. The very first line that
// runs sets documentElement's visibility to hidden, synchronously,
// before the parser has even reached <body> — nothing on the page
// can render or receive focus/clicks until reveal() below explicitly
// undoes that. The lock overlay itself then opts back in with
// `visibility: visible` (a CSS-legal override of a hidden ancestor),
// so it's the only thing shown while the real page stays invisible
// underneath.
//
// Storage:
//   localStorage['dashboard:lock_pin_hash'] — SHA-256 hex digest of
//     the PIN, never the plaintext, so a casual look at localStorage
//     in devtools doesn't hand over the actual PIN. Device-local, NOT
//     synced across devices — this project's Supabase sync is opt-in
//     per data type and this deliberately isn't one of them; syncing
//     a PIN would need its own real auth story server-side, exactly
//     the complexity this feature is intentionally not taking on.
//     Each device you use Row on needs its own PIN set up once.
//   sessionStorage['dashboard:unlocked'] — presence means "unlocked
//     for this browser/PWA session". sessionStorage is cleared
//     automatically when the tab/app is fully closed, which is what
//     gives "stay unlocked until closed" for free, with no timeout
//     logic to write or maintain. Same-origin iframes (e.g.
//     po-water.html embedded in health.html) share their top-level
//     page's sessionStorage, so an already-unlocked page's embedded
//     iframe never re-prompts.
// =============================================================

(function () {
  'use strict';

  // Never lock inside an iframe — the embedding top-level page (e.g.
  // health.html embedding po-water.html) is the thing a user actually
  // "opens", and it's already responsible for gating access. Locking
  // the iframe too would show a second, redundant lock screen inside
  // it (and could momentarily disagree with the parent's own unlock
  // state, since iframes can start loading before the parent finishes
  // unlocking). Direct, top-level navigation to any page — including
  // po-water.html on its own — still hits the check below normally.
  let embedded = false;
  try { embedded = window.self !== window.top; } catch (e) { embedded = true; }
  if (embedded) return;

  const PIN_LENGTH = 4;
  const HASH_KEY = 'dashboard:lock_pin_hash';
  const UNLOCK_KEY = 'dashboard:unlocked';
  const SECRET_KEY = 'dashboard:secret'; // read-only, for "forgot PIN" recovery — see header comment

  document.documentElement.style.visibility = 'hidden';

  function safely(fn, fallback) { try { return fn(); } catch (e) { return fallback; } }

  // No Web Crypto (very old browser, or a non-secure context) — fail
  // OPEN rather than lock someone out with no way to ever unlock.
  if (!window.crypto || !window.crypto.subtle) {
    document.documentElement.style.visibility = '';
    return;
  }

  async function sha256Hex(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function reveal() { document.documentElement.style.visibility = ''; }
  function getStoredHash() { return safely(() => localStorage.getItem(HASH_KEY), null); }
  function setStoredHash(h) { safely(() => localStorage.setItem(HASH_KEY, h)); }
  function isUnlockedThisSession() { return safely(() => sessionStorage.getItem(UNLOCK_KEY) === '1', false); }
  function markUnlocked() { safely(() => sessionStorage.setItem(UNLOCK_KEY, '1')); }
  function getSecret() { return safely(() => localStorage.getItem(SECRET_KEY) || '', ''); }

  // -------------------------------------------------------------
  // Overlay UI — hand-rolled, no dependency on topbar.js/Lucide/etc,
  // since this must work before ANY of those have loaded. Colors are
  // literal hex values, not var(--something): this project's pages
  // use several different, incompatible CSS-variable naming schemes
  // (see topbar.js's own header comment for the same reasoning), and
  // this one file has to look right on all of them.
  // -------------------------------------------------------------
  let overlayEl = null;
  let digitEls = [];
  let pendingFirstPin = null; // holds the first entry during a create -> confirm step
  let mode = 'unlock'; // 'unlock' | 'create' | 'confirm' | 'forgot'
  let onSuccess = null; // called once, after a successful unlock/change

  function ensureOverlay() {
    if (overlayEl) return overlayEl;
    const style = document.createElement('style');
    style.textContent = `
      #rowLockOverlay {
        position: fixed; inset: 0; z-index: 2147483647;
        visibility: visible;
        background: radial-gradient(60% 45% at 85% 0%, rgba(242,201,76,.16), transparent 70%), radial-gradient(50% 45% at 0% 40%, rgba(150,60,30,.18), transparent 70%), #08080a;
        display: flex; align-items: center; justify-content: center;
        font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
        padding: 20px;
      }
      #rowLockOverlay .row-lock-card {
        width: 100%; max-width: 320px; text-align: center;
        cursor: pointer; -webkit-tap-highlight-color: transparent;
      }
      #rowLockOverlay .row-lock-title {
        color: #FAFAFA; font-size: 22px; font-weight: 800; letter-spacing: -.02em; margin-bottom: 8px;
      }
      #rowLockOverlay .row-lock-sub {
        color: #A5A3A0; font-size: 13px; margin-bottom: 28px; line-height: 1.5;
      }
      #rowLockOverlay .row-lock-dots {
        display: flex; justify-content: center; gap: 16px; margin-bottom: 28px;
      }
      #rowLockOverlay .row-lock-dot {
        width: 16px; height: 16px; border-radius: 50%;
        border: 1.5px solid rgba(255,255,255,0.3);
        background: transparent; transition: background 0.15s, border-color 0.15s, transform 0.4s cubic-bezier(.34,1.8,.5,1), box-shadow 0.3s;
      }
      #rowLockOverlay .row-lock-dot.filled { background: #F2C94C; border-color: #F2C94C; transform: scale(1.25); box-shadow: 0 0 14px rgba(242,201,76,.55); }
      #rowLockOverlay .row-lock-dots.error .row-lock-dot {
        border-color: #FF4D5E; background: #FF4D5E;
        animation: rowLockShake 0.4s ease;
      }
      @keyframes rowLockShake {
        0%, 100% { transform: translateX(0); }
        20% { transform: translateX(-8px); }
        40% { transform: translateX(8px); }
        60% { transform: translateX(-6px); }
        80% { transform: translateX(6px); }
      }
      #rowLockOverlay .row-lock-input {
        position: absolute; opacity: 0; pointer-events: none; width: 1px; height: 1px;
      }
      #rowLockOverlay .row-lock-secret-row {
        display: flex; gap: 8px; margin-bottom: 12px;
      }
      #rowLockOverlay .row-lock-secret-input {
        flex: 1; min-width: 0;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 10px; padding: 10px 12px;
        color: #FAFAFA; font-family: inherit; font-size: 13.5px; outline: none;
      }
      #rowLockOverlay .row-lock-secret-submit {
        flex-shrink: 0; padding: 10px 16px; border: none; border-radius: 10px;
        background: #F2C94C; color: #14110a; font-family: inherit; font-size: 13px; font-weight: 700;
        cursor: pointer;
      }
      #rowLockOverlay .row-lock-error-text {
        color: #FF4D5E; font-size: 12.5px; font-weight: 600; min-height: 16px; margin-bottom: 12px;
      }
      #rowLockOverlay .row-lock-link {
        background: none; border: none; color: #A5A3A0; font-size: 14px;
        font-family: inherit; cursor: pointer; text-decoration: underline;
        padding: 6px; -webkit-tap-highlight-color: transparent;
      }
      #rowLockOverlay .row-lock-link:hover { color: #FAFAFA; }
      #rowLockOverlay .row-lock-logo { font-size: 17px; font-weight: 800; letter-spacing: .34em; padding-left: .34em; color: #F2C94C; margin-bottom: 34px; }
      @media (prefers-reduced-motion: reduce) { #rowLockOverlay * { transition: none !important; animation: none !important; } }
    `;
    const wrap = document.createElement('div');
    wrap.id = 'rowLockOverlay';
    wrap.innerHTML = `
      <div class="row-lock-card">
        <div class="row-lock-logo">ROW</div>
        <div class="row-lock-title" id="rowLockTitle">Escribe tu PIN</div>
        <div class="row-lock-sub" id="rowLockSub"></div>
        <div class="row-lock-dots" id="rowLockDots"></div>
        <div class="row-lock-secret-row" id="rowLockSecretRow" style="display:none">
          <input class="row-lock-secret-input" id="rowLockSecretInput" type="password" autocomplete="off" placeholder="Clave del dashboard">
          <button type="button" class="row-lock-secret-submit" id="rowLockSecretSubmit">Cambiar</button>
        </div>
        <div class="row-lock-error-text" id="rowLockErrorText"></div>
        <input class="row-lock-input" id="rowLockInput" type="tel" inputmode="numeric" pattern="[0-9]*" autocomplete="off">
        <button type="button" class="row-lock-link" id="rowLockForgotBtn">Olvidé mi PIN</button>
      </div>
    `;
    // documentElement is hidden, not <head>/<body> individually — by
    // the time this runs (DOMContentLoaded, see boot() below) body
    // always exists, so appending here is safe.
    document.body.appendChild(style);
    document.body.appendChild(wrap);
    overlayEl = wrap;
    digitEls = Array.from(wrap.querySelectorAll('.row-lock-dot'));
    const input = wrap.querySelector('#rowLockInput');
    input.addEventListener('input', onInput);
    // Guaranteed fallback for iOS Safari's real, well-documented
    // restriction: .focus() only opens the on-screen keyboard when
    // called SYNCHRONOUSLY inside an actual user gesture (a tap/click
    // handler) — never from a setTimeout, and never from code that
    // ultimately traces back to a page-load event like DOMContentLoaded
    // (which is exactly how this overlay's very first appearance was
    // reached, via boot() below). So the FIRST time this screen shows,
    // there is no real user gesture to piggyback on at all — the best
    // any auto-focus attempt can do is a no-op-safe best effort (see
    // focusInput()), and the user needs something obviously tappable
    // that DOES count as a gesture. This whole card is that: a tap
    // anywhere on it (while in a PIN-entry mode, not the "forgot"
    // screen's own already-visible/tappable secret-input row)
    // re-focuses the hidden input synchronously inside this real click
    // handler, which reliably brings up the keyboard even when the
    // earlier automatic attempt silently did nothing.
    wrap.querySelector('.row-lock-card').addEventListener('click', (e) => {
      if (mode === 'forgot') return;
      if (e.target.closest('#rowLockForgotBtn')) return;
      input.focus();
    });
    wrap.querySelector('#rowLockForgotBtn').addEventListener('click', () => {
      if (mode === 'forgot') showUnlock(); else showForgot();
    });
    wrap.querySelector('#rowLockSecretSubmit').addEventListener('click', handleForgotSubmit);
    wrap.querySelector('#rowLockSecretInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleForgotSubmit();
    });
    return wrap;
  }

  function buildDots(container) {
    container.innerHTML = '';
    for (let i = 0; i < PIN_LENGTH; i++) {
      const d = document.createElement('div');
      d.className = 'row-lock-dot';
      container.appendChild(d);
    }
    digitEls = Array.from(container.children);
  }

  function focusInput() {
    const input = overlayEl.querySelector('#rowLockInput');
    input.value = '';
    updateDots('');
    // Synchronous now, not setTimeout-deferred — a deferred call is
    // GUARANTEED to lose whatever user-gesture context it might have
    // had (the .row-lock-card click handler above is the one place
    // that actually has real gesture context for THIS call; boot()'s
    // own initial call has none regardless of timing — see that
    // handler's own comment). Removing the delay costs nothing and
    // fixes the one case (re-entering a PIN after a wrong attempt,
    // triggered by showError()/onInput() below, both themselves
    // already inside the real 'input' event's call stack) where this
    // WAS gesture-backed and the setTimeout was needlessly throwing
    // that away.
    input.focus();
  }

  function updateDots(value) {
    digitEls.forEach((d, i) => d.classList.toggle('filled', i < value.length));
  }

  function showError(msg) {
    overlayEl.querySelector('#rowLockErrorText').textContent = msg;
    const dotsWrap = overlayEl.querySelector('#rowLockDots');
    dotsWrap.classList.add('error');
    setTimeout(() => dotsWrap.classList.remove('error'), 400);
  }

  function setScreen(newMode, title, sub) {
    mode = newMode;
    overlayEl.querySelector('#rowLockTitle').textContent = title;
    overlayEl.querySelector('#rowLockSub').textContent = sub || '';
    overlayEl.querySelector('#rowLockErrorText').textContent = '';
    const isForgot = newMode === 'forgot';
    overlayEl.querySelector('#rowLockDots').style.display = isForgot ? 'none' : 'flex';
    overlayEl.querySelector('#rowLockSecretRow').style.display = isForgot ? 'flex' : 'none';
    const forgotBtn = overlayEl.querySelector('#rowLockForgotBtn');
    forgotBtn.style.display = (newMode === 'unlock' || isForgot) ? 'inline-block' : 'none';
    forgotBtn.textContent = isForgot ? 'Regresar' : 'Olvidé mi PIN';
    if (isForgot) {
      const secretInput = overlayEl.querySelector('#rowLockSecretInput');
      secretInput.value = '';
      // Synchronous, not setTimeout-deferred — setScreen('forgot', ...)
      // is only ever reached via the "Forgot PIN?" button's own click
      // handler, a genuine user gesture, so calling .focus() directly
      // in that same call stack is exactly what iOS requires to
      // reliably bring up the keyboard (unlike focusInput()'s own
      // comment on the unlock/create/confirm screens, this one WAS
      // always gesture-backed — the setTimeout was throwing that away
      // for no benefit). This input is also a normal, visibly-sized,
      // directly-tappable field (unlike the hidden PIN input), so even
      // if focus is somehow lost, the user has an obvious fallback.
      secretInput.focus();
    } else {
      buildDots(overlayEl.querySelector('#rowLockDots'));
      focusInput();
    }
  }

  function showUnlock() { setScreen('unlock', 'Escribe tu PIN', ''); }
  function showCreate() { pendingFirstPin = null; setScreen('create', 'Crea un PIN', 'Elige ' + PIN_LENGTH + ' números para este dispositivo.'); }
  function showConfirm(first) { pendingFirstPin = first; setScreen('confirm', 'Confirma tu PIN', 'Escríbelo otra vez.'); }
  function showForgot() { setScreen('forgot', 'Cambiar PIN', 'Escribe la clave del dashboard para cambiar el PIN de este dispositivo.'); }

  function handleForgotSubmit() {
    const entered = overlayEl.querySelector('#rowLockSecretInput').value;
    const secret = getSecret();
    if (secret && entered === secret) {
      showCreate();
    } else {
      overlayEl.querySelector('#rowLockErrorText').textContent = secret ? 'Esa clave no es correcta' : 'Este dispositivo no tiene la clave guardada, así que no se puede cambiar desde aquí';
      overlayEl.querySelector('#rowLockSecretInput').value = '';
    }
  }

  async function onInput(e) {
    const val = e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH);
    e.target.value = val;
    updateDots(val);
    if (val.length < PIN_LENGTH) return;

    if (mode === 'unlock') {
      const enteredHash = await sha256Hex(val);
      if (enteredHash === getStoredHash()) {
        markUnlocked();
        finish();
      } else {
        showError('PIN incorrecto');
        focusInput();
      }
      return;
    }
    if (mode === 'create') { showConfirm(val); return; }
    if (mode === 'confirm') {
      if (val === pendingFirstPin) {
        setStoredHash(await sha256Hex(val));
        markUnlocked();
        finish();
      } else {
        // Show the mismatch on THIS screen first — calling showCreate()
        // immediately would reset the error text before the shake
        // animation (or the user) ever had a chance to render/read it,
        // since both DOM writes would land in the same paint-less tick.
        showError('No coinciden. Intenta otra vez.');
        setTimeout(showCreate, 700);
      }
      return;
    }
  }

  function finish() {
    reveal();
    overlayEl.remove();
    overlayEl = null;
    if (typeof onSuccess === 'function') { const cb = onSuccess; onSuccess = null; cb(); }
  }

  // ---------- boot: decide what to show ----------
  function boot() {
    if (isUnlockedThisSession()) { reveal(); return; } // common case — skip building the overlay DOM at all
    ensureOverlay();
    if (!getStoredHash()) { showCreate(); return; }
    showUnlock();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  // ---------- public API for General Settings' "Change PIN" ----------
  // Safe to call from any page's own DOMContentLoaded-time code: this
  // whole IIFE (including this assignment) runs as a blocking script
  // at the very top of <head>, so window.RowLock always exists by the
  // time any other script's DOMContentLoaded handler runs — the same
  // load-order guarantee window.RowIcons (topbar.js) already relies on.
  window.RowLock = {
    changePin: function (onDone) {
      ensureOverlay();
      onSuccess = typeof onDone === 'function' ? onDone : null;
      showCreate();
    },
  };
})();
