// cloud.js — la nube de Row, pasando por nuestro servidor.
// Antes cada página hablaba directo con la base de datos con una llave que
// viene en el código público: cualquiera con esa llave podía leer todo. Esto
// ofrece las mismas funciones que usaban las páginas (window.supabase), pero
// pide y guarda a través de /api/sync-state con la clave de Row, y allá se
// guarda cifrado. Sin clave no lee ni escribe nada: la página sigue en local.
(function () {
  'use strict';
  var API = '/api/sync-state?resource=';
  function key() { try { return localStorage.getItem('dashboard:secret') || ''; } catch (e) { return ''; } }
  function call(q, body, keepalive) {
    var s = key(); if (!s) return Promise.reject(new Error('sin clave'));
    var o = { headers: { 'x-dashboard-secret': s } };
    if (body) { o.method = 'POST'; o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); if (keepalive) o.keepalive = true; }
    return fetch(API + q, o).then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) { var e = new Error((j && j.error) || 'HTTP ' + r.status); e.code = r.status; throw e; } return j; }); });
  }
  var seen = {}; // última versión vista de cada fila
  function getRow(k) { return call('state&key=' + encodeURIComponent(k)).then(function (j) { seen[k] = j.row ? j.row.updated_at : null; return j.row; }); }

  function Query(table) { this.f = {}; this.op = 'select'; if (table !== 'app_state') throw new Error('tabla no permitida'); }
  Query.prototype = {
    select: function () { return this; },
    eq: function (c, v) { this.f[c] = v; return this; },
    maybeSingle: function () { this.one = true; return this; },
    insert: function (row) { this.op = 'insert'; this.row = row; return this; },
    upsert: function (row) { this.op = 'upsert'; this.row = row; return this; },
    update: function (row) { this.op = 'cas'; this.row = row; return this; },
    run: function () {
      var me = this, k = (this.row && this.row.key) || this.f.key;
      var p = this.op === 'select'
        ? getRow(k).then(function (row) { return me.one ? row : (row ? [row] : []); })
        : call('state', { key: k, data: this.row.data, updated_at: this.row.updated_at, mode: this.op, expected: this.f.updated_at }).then(function (j) { if (j.written) seen[k] = me.row.updated_at; return j.written ? [{ key: k }] : []; });
      return p.then(function (d) { return { data: d, error: null }; }, function (e) { return { data: null, error: e }; });
    },
    then: function (a, b) { return this.run().then(a, b); }
  };

  // Avisos de cambios hechos en otro aparato: pregunta al volver a la página y
  // cada minuto mientras está a la vista.
  function Channel() { this.cb = null; this.k = null; }
  Channel.prototype = {
    on: function (_, o, cb) { this.k = String(o.filter || '').replace(/^key=eq\./, ''); this.cb = cb; return this; },
    subscribe: function () {
      var me = this, busy = false, last = 0;
      function look() {
        if (busy || document.hidden || !me.k || !key() || Date.now() - last < 5000) return; busy = true; last = Date.now();
        call('state&key=' + encodeURIComponent(me.k) + (seen[me.k] ? '&since=' + encodeURIComponent(seen[me.k]) : '')).then(function (j) {
          if (j.same || !j.row) return;
          seen[me.k] = j.row.updated_at; me.cb({ new: j.row });
        }).catch(function () {}).then(function () { busy = false; });
      }
      setInterval(look, 60000); document.addEventListener('visibilitychange', look); window.addEventListener('focus', look);
      last = Date.now(); return this;
    }
  };

  // ---- fotos de progreso ----
  var urls = {}, asked = {};
  function photoName(u) { var m = String(u || '').match(/(?:progress-photos\/|row-photo:)([A-Za-z0-9_-]+\.\w+)/); return m ? m[1] : null; }
  window.RowCloud = {
    flush: function (body) { call('state', body, true).then(function (j) { if (j.written) seen[body.key] = body.updated_at; }).catch(function () {}); },
    row: getRow,
    photoName: photoName,
    // enlace temporal de una foto; '' mientras llega y entonces avisa con done()
    photo: function (p, done) {
      var n = photoName(p.url); if (!n) return p.url || p.dataUrl || '';
      if (urls[n]) return urls[n];
      if (!asked[n]) { asked[n] = 1; clearTimeout(this._t); var me = this; this._w = (this._w || []).concat(n); this._t = setTimeout(function () { var w = me._w; me._w = []; call('photos&names=' + w.join(',')).then(function (j) { Object.assign(urls, j.urls || {}); if (done) done(); }).catch(function () { w.forEach(function (x) { delete asked[x]; }); }); }, 30); }
      return '';
    },
    removePhoto: function (p) { var n = photoName(p.url); if (n) call('photos', { remove: n }).catch(function () {}); }
  };
  var storage = { from: function () { return {
    upload: function (name, blob) {
      return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = no; r.readAsDataURL(blob); })
        .then(function (b64) { return call('photos', { name: name, b64: b64 }); }).then(function () { return { error: null }; }, function (e) { return { error: e }; });
    },
    getPublicUrl: function (name) { return { data: { publicUrl: 'row-photo:' + name } }; }
  }; } };

  window.supabase = { createClient: function () { return { from: function (t) { return new Query(t); }, channel: function () { return new Channel(); }, storage: storage }; } };
})();
