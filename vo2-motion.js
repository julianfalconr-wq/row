/* vo2-motion.js — interaction + motion layer (magnetic controls, card tilt with light,
   count-up numbers, word reveal, page transitions, one-time splash).
   Everything respects prefers-reduced-motion. Delete the loader in topbar.js to remove. */
(function () {
  'use strict';
  if (window.__vo2Motion) return; window.__vo2Motion = true;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- nada se anima fuera de pantalla: espera a verse ---- */
  var seeIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
    en.forEach(function (x) { if (!x.isIntersecting) return; seeIO.unobserve(x.target); var f = x.target.__see; x.target.__see = null; if (f) f.forEach(function (g) { g(); }); });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  function whenSeen(el, fn) {
    if (!seeIO) return fn();
    if (el.__see) el.__see.push(fn); else { el.__see = [fn]; seeIO.observe(el); }
  }
  // tarjetas: la entrada (y lo que se dibuja dentro) corre al llegar a ellas
  function cards(root) {
    if (reduce || !seeIO || root.nodeType !== 1) return;
    [root].concat([].slice.call(root.querySelectorAll('.v-card,.rs-sec,.rs-stat,.gm-card,.trend-card'))).forEach(function (c) {
      if (c.__card || !c.matches || !c.matches('.v-card,.rs-sec,.rs-stat,.gm-card,.trend-card') || (c.parentElement && c.parentElement.closest('.v-card,.rs-sec,.gm-card'))) return;
      c.__card = true; c.classList.add('v-wait');
      whenSeen(c, function () { c.classList.remove('v-wait'); });
    });
  }
  // "Cargando…" pasa a ser un bloque que respira
  function skel(root) {
    if (root.nodeType !== 1) return;
    [root].concat([].slice.call(root.querySelectorAll('.v-empty,.empty,.rs-empty'))).forEach(function (n) {
      if (n.classList.contains('v-empty') || n.classList.contains('empty') || n.classList.contains('rs-empty')) n.classList.toggle('v-sk', /^\s*Cargando/.test(n.textContent));
    });
  }

  /* ---- count-up for [data-count] ---- */
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function countUp(el) {
    if (el.__cu) return; el.__cu = true;
    var to = parseFloat(el.getAttribute('data-count')); if (isNaN(to)) return;
    var dec = +(el.getAttribute('data-dec') || 0), suf = el.getAttribute('data-suf') || '';
    if (reduce) { el.textContent = to.toFixed(dec) + suf; return; }
    el.textContent = (0).toFixed(dec) + suf;
    whenSeen(el, function () {
      var t0 = performance.now(), dur = 900;
      (function step(now) {
        var p = Math.min(1, Math.max(0, now - t0) / dur);
        el.textContent = (to * ease(p)).toFixed(dec) + suf;
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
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
  function resetMag(el) { if (!el) return; el.style.transition = 'scale .35s cubic-bezier(.34,1.56,.64,1)'; el.style.scale = ''; el.style.translate = ''; }
  function onMove(e) {
    var m = e.target.closest && e.target.closest(MAG);
    if (m && m.closest(NOMAG)) m = null;
    if (m !== magEl) { resetMag(magEl); magEl = m; }
    if (m) {
      /* sin imán: el control solo crece un poco al pasar el cursor */
      var r = m.getBoundingClientRect(), big = Math.max(r.width, r.height) > 220;
      m.style.transition = 'scale .22s cubic-bezier(.34,1.56,.64,1)'; m.style.scale = big ? '1.015' : '1.08';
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
    var fresh = !sl, L0 = c.__vsLast;
    if (fresh) { sl = document.createElement('i'); sl.className = 'v-slider'; c.insertBefore(sl, c.firstChild); c.classList.add('v-sliding'); }
    var x = a.offsetLeft, y = a.offsetTop, w = a.offsetWidth, h = a.offsetHeight;
    if (fresh) {
      var L = c.__vsLast;
      sl.style.transition = 'none';
      if (L && !reduce) { sl.style.width = L.w + 'px'; sl.style.height = L.h + 'px'; sl.style.transform = 'translate(' + L.x + 'px,' + L.y + 'px)'; void sl.offsetWidth; }
      else { sl.style.width = w + 'px'; sl.style.height = h + 'px'; sl.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }
      sl.style.transition = '';
    }
    sl.style.width = w + 'px'; sl.style.height = h + 'px'; sl.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    if (c.scrollWidth > c.clientWidth + 4 && (!L0 || L0.x !== x)) c.scrollTo({ left: x - (c.clientWidth - w) / 2, behavior: reduce || !L0 ? 'auto' : 'smooth' });
    c.__vsLast = { x: x, y: y, w: w, h: h };
  }
  var segQ = false;
  function segAll() { if (segQ) return; segQ = true; requestAnimationFrame(function () { segQ = false; document.querySelectorAll(SEG).forEach(segSync); }); }

  /* ---- números grandes suben al abrir (cualquier página) ---- */
  var born = performance.now(), NUM = /^\s*(\d{1,5}(?:\.\d{1,2})?)(\s?%)?\s*$/;
  function autoCount(root) {
    if (reduce || !root || root.nodeType !== 1 || performance.now() - born > 20000) return;
    var els = [root].concat([].slice.call(root.querySelectorAll('*')));
    els.forEach(function (el) {
      if (el.__ac || el.__cu || el.hasAttribute('data-count') || /^(INPUT|TEXTAREA|SELECT|OPTION|SCRIPT|STYLE)$/.test(el.tagName) || el.closest('[data-count],.vo2-splash,[contenteditable],.hx,button')) return;
      var node = el.firstChild;
      if (!node || node.nodeType !== 3) return;
      var m = NUM.exec(node.nodeValue);
      if (!m || +m[1] === 0 || parseFloat(getComputedStyle(el).fontSize) < 20) return;
      el.__ac = true;
      var txt = node.nodeValue, to = +m[1], dec = (m[1].split('.')[1] || '').length, suf = m[2] || '';
      var t0 = null, last = (0).toFixed(dec) + suf;
      node.nodeValue = last;
      whenSeen(el, function () { requestAnimationFrame(step); });
      function step(now) {
        if (node.nodeValue !== last) return; // la página lo cambió: no pisar
        if (t0 === null) t0 = now;
        var p = Math.min(1, (now - t0) / 900);
        last = p < 1 ? (to * ease(p)).toFixed(dec) + suf : txt;
        node.nodeValue = last;
        if (p < 1) requestAnimationFrame(step);
      }
    });
  }

  /* ---- botones que se llenan desde donde tocas ---- */
  function fillFrom(e) {
    if (reduce) return;
    var b = e.target.closest && e.target.closest('button,a.btn,.v-btn,.v-tab,.v-day,.v-check,.chip,.rs-go a');
    if (!b || b.disabled || b.closest('.no-mag') || !b.animate) return;
    var r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    var d = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
    var wrap = document.createElement('span'), dot = document.createElement('span');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:fixed;pointer-events:none;overflow:hidden;z-index:2147483000;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-radius:' + getComputedStyle(b).borderRadius;
    dot.style.cssText = 'position:absolute;border-radius:50%;background:rgba(232,195,90,.45);left:' + (x - d / 2) + 'px;top:' + (y - d / 2) + 'px;width:' + d + 'px;height:' + d + 'px';
    wrap.appendChild(dot); document.body.appendChild(wrap);
    dot.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: .65 }, { transform: 'scale(1)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = function () { wrap.remove(); };
  }

  window.vo2Reveal = reveal; window.vo2Pulse = function (el) { if (!el) return; el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); };

  function init() {
    document.body.classList.add('vo2-in');
    scan(document.body); skel(document.body); cards(document.body); autoCount(document.body); document.addEventListener('pointerdown', fillFrom, { passive: true }); revealAll(); segAll(); window.addEventListener('resize', segAll); window.addEventListener('load', segAll);
    new MutationObserver(function (ms) {
      if (revealing) return;
      segAll();
      ms.forEach(function (m) {
        m.addedNodes.forEach(scan);
        m.addedNodes.forEach(function (n) { skel(n); cards(n); });
        m.addedNodes.forEach(function (n) { autoCount(n.nodeType === 3 ? m.target : n); });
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
