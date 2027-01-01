/* Settings that survive closing the app.
   Browser storage can come back empty when the page is reopened, so every setting is also kept in the viewer's private
   part of the artifact's database (data/users/<id>/settings/items/<name> = { v, at }). Newest change wins, per setting.
   Nothing is written until the database has answered, and only what the user changed is ever stamped as new. */
var Prefs = (function () {
  'use strict';
  var KEY = { planner: 'raglanShirtPlanner.v2', swatch: 'raglanShirtPlanner.swatch.v1', awake: 'raglanShirtPlanner.awake',
    simple: 'rspNext.simpleChart', adv: 'rspNext.adv', ych: 'rspNext.ych', step: 'rspNext.step', mode: 'rspNext.mode' };
  var VIEW = { step: 1, mode: 1 };        /* where you were: only restored on opening, never changed under you */
  var BIG = { planner: 1, swatch: 1 };    /* whole documents: an edit made before the saved copy arrives must not replace it */
  var MAX = 240000, STAMPS = 'rspNext.prefs.at';
  var ids = Object.keys(KEY), byKey = {}, st = {}, handlers = {}, touched = false, answered = false, coll = null, timer = 0;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var stamps = {}; try { stamps = JSON.parse(lsGet(STAMPS) || '{}') || {}; } catch (e) {}
  ids.forEach(function (id) {
    byKey[KEY[id]] = id;
    var v = lsGet(KEY[id]), at = v === null ? 0 : (+stamps[id] || 1);   /* 1 = saved here before settings were synced */
    st[id] = { v: v, at: at, at0: at, remote: 0, busy: false };
  });
  function saveStamps() { var o = {}; ids.forEach(function (id) { if (st[id].at) o[id] = st[id].at; }); lsSet(STAMPS, JSON.stringify(o)); }
  ['pointerdown', 'keydown', 'click', 'input', 'change'].forEach(function (t) { document.addEventListener(t, function () { touched = true; }, { capture: true, passive: true }); });

  function get(k) { var id = byKey[k]; return id ? st[id].v : lsGet(k); }
  function set(k, v) {
    var id = byKey[k]; if (!id) { lsSet(k, v); return; }
    var s = st[id]; v = String(v); if (s.v === v) return;
    s.v = v; lsSet(k, v);
    if (!touched) return;                 /* values the page fills in by itself while opening are not choices */
    s.at = Math.max(Date.now(), s.at + 1); saveStamps();
    clearTimeout(timer); timer = setTimeout(flush, 500);
  }
  function write(id, retry) {
    var s = st[id];
    if (!coll || !answered || s.busy || s.v === null || s.at <= s.remote || s.v.length > MAX) return;
    var at = s.at; s.busy = true;
    coll.doc(id).set({ v: s.v, at: at }).then(function () { s.busy = false; s.remote = Math.max(s.remote, at); write(id); }, function (e) {
      s.busy = false;
      if (!retry && (!e || !e.code || e.code === 'unavailable')) setTimeout(function () { write(id, true); }, 400 + Math.random() * 800);
    });
  }
  function flush() { clearTimeout(timer); ids.forEach(function (id) { write(id); }); }
  function adopt(id, v, at) {
    var s = st[id], old = s.v; s.v = v; s.at = at; lsSet(KEY[id], v); saveStamps();
    if (old !== v && handlers[id]) try { handlers[id](v); } catch (e) { if (window.console) console.error(e); }
  }
  /* saved swatches that only exist on this device join the synced list instead of being replaced by it */
  function joinSwatches(mine, theirs) {
    try {
      var a = JSON.parse(mine), b = JSON.parse(theirs), has = {}; b.lib = b.lib || [];
      b.lib.forEach(function (x) { has[x.name] = 1; });
      var extra = (a.lib || []).filter(function (x) { return !has[x.name]; });
      if (!extra.length) return null;
      b.lib = b.lib.concat(extra); var out = JSON.stringify(b); return out.length > MAX ? null : out;
    } catch (e) { return null; }
  }
  function onRemote(snap) {
    var sure = !(snap.metadata && snap.metadata.fromCache), first = sure && !answered, got = {};
    snap.docs.forEach(function (d) { var x = d.data(); if (st[d.id] && x && typeof x.v === 'string' && +x.at > 0) got[d.id] = { v: x.v, at: +x.at }; });
    if (sure) answered = true;
    ids.forEach(function (id) {
      var r = got[id], s = st[id]; if (!r) return;
      s.remote = Math.max(s.remote, r.at);
      if (VIEW[id]) { if (first && !s.at0 && !touched) adopt(id, r.v, r.at); return; }
      if (r.at > s.at || (first && BIG[id] && s.at0 <= 1 && s.at > 1)) {
        var joined = id === 'swatch' && s.at0 === 1 && s.remote === r.at && s.v ? joinSwatches(s.v, r.v) : null;
        if (id === 'planner' && s.at0 === 1 && s.v && s.v !== r.v) lsSet(KEY[id] + '.beforeSync', s.v);
        s.at0 = r.at;
        adopt(id, joined || r.v, joined ? Math.max(Date.now(), r.at + 1) : r.at);
      }
    });
    if (sure) { flush(); note(true); }
  }
  function note(on) {
    var el = document.getElementById('prefNote'); if (!el) return;
    el.textContent = on ? 'Your settings are saved to your Claude account, so they’re back when you reopen the app. All maths runs locally on this page.'
      : 'Your settings are remembered on this device when your browser allows it. All maths runs locally on this page.';
  }
  function start() {
    var c = window.claude; if (!c || typeof c.use !== 'function') return;
    Promise.all([c.use('db'), c.use('user')]).then(function (a) {
      if (!a[0] || !a[1]) return;
      return Promise.resolve(a[1].id()).then(function (uid) {
        if (!uid) return;
        coll = a[0].collection('data/users/' + uid + '/settings/items');
        coll.onSnapshot(onRemote, function () { coll = null; note(false); });
      });
    }).catch(function () {});
  }
  document.addEventListener('DOMContentLoaded', start);   /* after every part of the page has registered its handler */
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);
  return { get: get, set: set, on: function (id, fn) { handlers[id] = fn; }, touched: function () { return touched; }, fits: function (v) { return v.length <= MAX; } };
})();
