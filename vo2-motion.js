/* vo2-motion.js — interaction + motion layer (magnetic controls, card tilt with light,
   count-up numbers, word reveal, page transitions, one-time splash).
   Everything respects prefers-reduced-motion. Delete the loader in topbar.js to remove. */
(function () {
  'use strict';
  if (window.__vo2Motion) return; window.__vo2Motion = true;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- count-up for [data-count] ---- */
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function countUp(el) {
    if (el.__cu) return; el.__cu = true;
    var to = parseFloat(el.getAttribute('data-count')); if (isNaN(to)) return;
    var dec = +(el.getAttribute('data-dec') || 0), suf = el.getAttribute('data-suf') || '';
    if (reduce) { el.textContent = to.toFixed(dec) + suf; return; }
    var t0 = performance.now(), dur = 800;
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      el.textContent = (to * ease(p)).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  function scan(root) { if (root.nodeType !== 1) return; if (root.hasAttribute && root.hasAttribute('data-count')) countUp(root); root.querySelectorAll && root.querySelectorAll('[data-count]').forEach(countUp); }

  /* ---- word reveal for .v-title ---- */
  var revealing = false;
  function reveal(el) {
    if (reduce || el.__rv === el.textContent) return;
    var txt = el.textContent; if (!txt.trim()) return;
    revealing = true;
    el.innerHTML = txt.split(/\s+/).map(function (w, i) { return '<span class="vw"><span style="--d:' + (80 + i * 70) + 'ms">' + w.replace(/[&<>]/g, '') + '</span></span>'; }).join(' ');
    el.__rv = el.textContent; revealing = false;
  }
  function revealAll() { document.querySelectorAll('.v-title').forEach(reveal); }

  /* ---- magnetic controls ---- */
  var MAG = 'button,[role="button"],a.btn,.btn,.v-btn,.v-tab,.v-day,.v-check,.chip,.topbar-icon-btn,.bottombar-tab,.chat-fab,input[type="button"],input[type="submit"],select,.tab,.seg button';
  var NOMAG = '.topbar-water-wrap,.no-mag,.v-modal,.vo2-splash,input[type="range"]';
  var magEl = null;
  function resetMag(el) { if (!el) return; el.style.transition = 'translate .45s cubic-bezier(.34,1.56,.64,1)'; el.style.translate = ''; }
  function onMove(e) {
    var m = e.target.closest && e.target.closest(MAG);
    if (m && m.closest(NOMAG)) m = null;
    if (m !== magEl) { resetMag(magEl); magEl = m; }
    if (m) {
      var r = m.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      var big = Math.max(r.width, r.height) > 220, k = big ? 0.06 : 0.22, lim = big ? 4 : 7, mx = Math.max(-lim, Math.min(lim, dx * k)), my = Math.max(-lim, Math.min(lim, dy * k));
      m.style.transition = 'translate .12s ease-out'; m.style.translate = mx + 'px ' + my + 'px';
    }
    var c = e.target.closest && e.target.closest('.v-card');
    if (c) {
      var b = c.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
      c.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); c.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      c.style.setProperty('--ry', ((px - .5) * 5).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - py) * 4).toFixed(2) + 'deg');
      c.__tilt = true;
    }
    if (window.__tiltEl && window.__tiltEl !== c) leaveCard(window.__tiltEl);
    window.__tiltEl = c || null;
  }
  function leaveCard(c) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); c.style.removeProperty('--mx'); c.style.removeProperty('--my'); }

  /* ---- page transitions ---- */
  function onClick(e) {
    if (reduce || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target || a.hasAttribute('download')) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || !/\.html$/.test(u.pathname) || (u.pathname === location.pathname && u.hash)) return;
    e.preventDefault(); document.body.classList.add('vo2-leave');
    setTimeout(function () { location.href = u.href; }, 170);
  }

  /* ---- one-time splash per session ---- */
  function splash() {
    if (reduce) return; try { if (sessionStorage.getItem('vo2:splash')) return; sessionStorage.setItem('vo2:splash', '1'); } catch (e) { return; }
    var s = document.createElement('div'); s.className = 'vo2-splash';
    s.innerHTML = '<div class="vo2-splash-logo">ROW</div><div class="vo2-splash-bar"><i></i></div>';
    document.body.appendChild(s);
    setTimeout(function () { s.classList.add('out'); setTimeout(function () { s.remove(); }, 380); }, 650);
  }


  /* ---- sliding gold pill for segmented controls (7D/30D/90D, Fuerza/Actividades, etc.) ---- */
  var SEG = '.cal-tabs,.po-seg-control,.training-tabs,.v-tabs,.tabs[role="tablist"]';
  var ACT = '.active,.on,[aria-selected="true"]';
  function segSync(c) {
    var a = c.querySelector(ACT); if (!a || !c.offsetWidth) return;
    var cs = getComputedStyle(c); if (cs.position === 'static') c.style.position = 'relative';
    var sl = c.querySelector(':scope > .v-slider');
    var fresh = !sl;
    if (fresh) { sl = document.createElement('i'); sl.className = 'v-slider'; c.insertBefore(sl, c.firstChild); c.classList.add('v-sliding'); }
    var cr = c.getBoundingClientRect(), ar = a.getBoundingClientRect();
    var x = ar.left - cr.left - c.clientLeft, y = ar.top - cr.top - c.clientTop, w = ar.width, h = ar.height;
    if (fresh) {
      var L = c.__vsLast;
      sl.style.transition = 'none';
      if (L && !reduce) { sl.style.width = L.w + 'px'; sl.style.height = L.h + 'px'; sl.style.transform = 'translate(' + L.x + 'px,' + L.y + 'px)'; void sl.offsetWidth; }
      else { sl.style.width = w + 'px'; sl.style.height = h + 'px'; sl.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }
      sl.style.transition = '';
    }
    sl.style.width = w + 'px'; sl.style.height = h + 'px'; sl.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    c.__vsLast = { x: x, y: y, w: w, h: h };
  }
  var segQ = false;
  function segAll() { if (segQ) return; segQ = true; requestAnimationFrame(function () { segQ = false; document.querySelectorAll(SEG).forEach(segSync); }); }

  window.vo2Reveal = reveal; window.vo2Pulse = function (el) { if (!el) return; el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); };

  function init() {
    document.body.classList.add('vo2-in');
    scan(document.body); revealAll(); segAll(); window.addEventListener('resize', segAll); window.addEventListener('load', segAll);
    new MutationObserver(function (ms) {
      if (revealing) return;
      segAll();
      ms.forEach(function (m) {
        m.addedNodes.forEach(scan);
        var t = m.target && m.target.closest && m.target.closest('.v-title');
        if (t && t.__rv !== t.textContent) reveal(t);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'aria-selected'] });
    if (fine && !reduce) { document.addEventListener('pointermove', onMove, { passive: true }); document.addEventListener('pointerleave', function () { resetMag(magEl); if (window.__tiltEl) leaveCard(window.__tiltEl); }, true); }
    if (!(window.CSS && CSS.supports && CSS.supports('selector(::view-transition)'))) document.addEventListener('click', onClick);
    window.addEventListener('pageshow', function (e) { if (e.persisted) document.body.classList.remove('vo2-leave'); });
    splash();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
