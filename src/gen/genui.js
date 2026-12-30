/* ===== Generator UI: design library, Design / Pattern / Knit for generated raglans ===== */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var LS = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var KEY = 'rspNext.gen.v1', body = document.body;
  Gen.use(Swatch, Rag);

  /* ---------- store ---------- */
  function uid() { return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var store = null;
  try { store = JSON.parse(LS.get(KEY) || 'null'); } catch (e) { store = null; }
  if (!store || !Array.isArray(store.list)) store = { v: 1, cur: 'shirt', list: [], updatedAt: 0 };
  function cur() { return store.list.filter(function (d) { return d.id === store.cur; })[0] || null; }
  var saveT = null;
  function save(now) {
    store.updatedAt = Date.now();
    var d = cur(); if (d) d.updatedAt = store.updatedAt;
    LS.set(KEY, JSON.stringify(store));
    if (window.__genSync) window.__genSync.push();
  }
  function saveSoon() { clearTimeout(saveT); saveT = setTimeout(save, 400); }
  function newDesign(style) {
    var inp = Rag.defaults();
    inp.style = style; inp.name = style === 'cardigan' ? 'New cardigan' : 'New pullover';
    var d = { id: uid(), name: inp.name, inp: inp, pat: { src: 'none', label: 'Stockinette', doc: null }, where: { yoke: true, body: true, sleeves: true }, ka: { phase: 'yoke', done: {} }, step: 'garment' };
    store.list.unshift(d); store.cur = d.id; save(); return d;
  }

  /* ---------- compute (cached) ---------- */
  var cache = { key: null };
  function model() {
    var d = cur(); if (!d) return null;
    var key = JSON.stringify([d.inp, d.pat.doc, d.where]);
    if (cache.key === key) return cache.m;
    var res = Rag.compute(d.inp), P = d.pat.doc ? Gen.prep(d.pat.doc) : null;
    if (P && P.plain) P = null;
    var G = Gen.build(res, P && P.ok ? P : null, d.where);
    cache = { key: key, m: { d: d, res: res, P: P, G: G } };
    return cache.m;
  }
  function f1(x) { return (Math.round(x * 10) / 10).toString(); }

  /* ---------- library sheet ---------- */
  function openLib(from) {
    var s = $('projSheet'), L = $('projList');
    var items = [{ id: 'shirt', name: 'My lace shirt', sub: 'Your own planner: lace raglan shirt, mandarin collar' }].concat(store.list.map(function (d) {
      var res = Rag.compute(d.inp);
      return { id: d.id, name: d.name, sub: (d.inp.style === 'cardigan' ? 'Cardigan' : 'Pullover') + ' · ' + d.inp.bust + ' cm bust · ' + f1(res.finBust) + ' cm finished · ' + (d.pat.label || 'Stockinette') };
    }));
    L.innerHTML = items.map(function (it) {
      var on = store.cur === it.id;
      return '<li class="proj' + (on ? ' on' : '') + '"><button type="button" class="proj-open" data-id="' + esc(it.id) + '"><b>' + esc(it.name) + '</b><small>' + esc(it.sub) + '</small></button>' +
        (it.id === 'shirt' ? '<span class="proj-tag">Preset</span>' : '<span class="proj-acts"><button type="button" class="btn" data-dup="' + esc(it.id) + '">Duplicate</button><button type="button" class="btn danger" data-del="' + esc(it.id) + '">Delete</button></span>') + '</li>';
    }).join('');
    s.hidden = false; body.classList.add('sheet-open');
    var c = s.querySelector('[data-close]'); if (c) try { c.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeLib() { $('projSheet').hidden = true; if (!document.querySelector('.sheet:not([hidden])')) body.classList.remove('sheet-open'); }
  $('projBtn').addEventListener('click', function () { openLib(this); });
  $('projSheet').addEventListener('click', function (e) {
    var t = e.target;
    if (t === this || t.closest('[data-close]')) { closeLib(); return; }
    var o = t.closest('.proj-open'); if (o) { store.cur = o.getAttribute('data-id'); save(); closeLib(); apply(); return; }
    var dup = t.closest('[data-dup]'); if (dup) {
      var src = store.list.filter(function (d) { return d.id === dup.getAttribute('data-dup'); })[0];
      if (src) { var cp = JSON.parse(JSON.stringify(src)); cp.id = uid(); cp.name = src.name + ' (copy)'; cp.inp.name = cp.name; cp.ka = { phase: 'yoke', done: {} }; store.list.unshift(cp); store.cur = cp.id; save(); openLib(); apply(); }
      return;
    }
    var del = t.closest('[data-del]'); if (del) {
      if (del.getAttribute('data-sure') !== '1') { del.setAttribute('data-sure', '1'); del.textContent = 'Delete for good?'; return; }
      var id = del.getAttribute('data-del');
      store.list = store.list.filter(function (d) { return d.id !== id; });
      if (store.cur === id) store.cur = 'shirt';
      save(); openLib(); apply(); return;
    }
    var nw = t.closest('[data-new]'); if (nw) { newDesign(nw.getAttribute('data-new')); closeLib(); location.hash = '#design'; apply(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('projSheet').hidden) closeLib(); });
  document.addEventListener('click', function (e) { var nw = e.target.closest('[data-newdesign]'); if (nw) { newDesign(nw.getAttribute('data-newdesign')); location.hash = '#design'; apply(); } });

  /* ---------- mode routing ---------- */
  function apply() {
    var d = cur(), on = !!d;
    body.classList.toggle('gen-on', on);
    $('projName').textContent = d ? d.name : 'My lace shirt';
    $('projKind').textContent = d ? (d.inp.style === 'cardigan' ? 'Cardigan' : 'Pullover') : 'Preset';
    var mode = body.getAttribute('data-mode') || 'knit';
    $('genView').hidden = !on || mode === 'swatch';
    ['gKnit', 'gPattern', 'gDesign'].forEach(function (id) { $(id).hidden = true; });
    if (!on) { if (window.__shellPill) window.__shellPill(); return; }
    if (mode === 'knit') { $('gKnit').hidden = false; renderKnit(); }
    else if (mode === 'pattern') { $('gPattern').hidden = false; renderPattern(); }
    else if (mode === 'design') { $('gDesign').hidden = false; renderDesign(); }
    renderPill();
  }
  window.addEventListener('hashchange', function () { setTimeout(apply, 5); });

  /* ---------- Design ---------- */
  var YARN_NAME = { lace: 'Lace', superfine: 'Super fine (fingering, sock)', fine: 'Fine (sport)', light: 'Light (DK)', medium: 'Medium (worsted, aran)', bulky: 'Bulky', superbulky: 'Super bulky', custom: 'My own gauge' };
  var FIT_NAME = { veryclose: 'Very close', close: 'Close', classic: 'Classic', loose: 'Loose', oversized: 'Oversized', custom: 'My own ease' };
  var STEPS = [
    { id: 'garment', t: 'Garment', s: 'Pullover or cardigan' },
    { id: 'yarn', t: 'Yarn & gauge', s: 'Your swatch numbers' },
    { id: 'size', t: 'Measurements', s: 'Body + ease' },
    { id: 'neck', t: 'Neck & yoke', s: 'Opening, depth' },
    { id: 'length', t: 'Lengths & edges', s: 'Body, sleeves, ribs' },
    { id: 'stitch', t: 'Stitch pattern', s: 'Plain, lace, cable…' }
  ];
  function num(k, label, unit, help, opt) {
    opt = opt || {};
    return { k: k, type: 'num', label: label, unit: unit, help: help, step: opt.step || 0.5, auto: opt.auto, show: opt.show };
  }
  var FIELDS = {
    garment: [
      { k: 'name', type: 'text', label: 'Name', help: 'Who it is for, or what it is.' },
      { k: 'style', type: 'seg', label: 'Garment', opts: [['pullover', 'Pullover'], ['cardigan', 'Cardigan']], help: 'Both are knitted top-down in one piece. A cardigan is worked back and forth and gets button bands.' }
    ],
    yarn: [
      { k: 'yarn', type: 'sel', label: 'Yarn weight', opts: Object.keys(YARN_NAME).map(function (k) { return [k, YARN_NAME[k]]; }), help: 'Craft Yarn Council categories set a typical gauge. Your own swatch is always better.' },
      num('stsG', 'Stitches per 10 cm', 'sts', 'Blocked swatch, in the stitch pattern you will use.', { step: 0.5 }),
      num('rowsG', 'Rows per 10 cm', 'rows', '', { step: 0.5 }),
      num('mPerBall', 'Metres per ball', 'm', 'Optional: gives the number of balls.', { step: 5 }),
      num('swSts', 'Swatch stitches', 'sts', 'Optional, for a real yarn estimate: the stitches and rows in your swatch and the yarn it used.', { step: 1 }),
      num('swRows', 'Swatch rows', 'rows', '', { step: 1 }),
      num('swM', 'Yarn the swatch used', 'm', '', { step: 0.5 })
    ],
    size: [
      num('bust', 'Full bust / chest', 'cm', 'Around the fullest part, over the clothes it will be worn over.'),
      num('upperArm', 'Upper arm', 'cm', 'Around the fullest part of the arm.'),
      num('cuff', 'Wrist', 'cm', ''),
      num('hip', 'Hip at the hem', 'cm', '0 = straight body. Otherwise the sides are shaped from the bust to this.', { auto: 'straight' }),
      { k: 'fit', type: 'sel', label: 'Fit', opts: Object.keys(FIT_NAME).map(function (k) { return [k, FIT_NAME[k]]; }), help: 'Chest ease from the Craft Yarn Council fit chart; the arm ease follows at about half.' },
      num('bustEase', 'Chest ease', 'cm', 'Added to the bust (and the hip).'),
      num('armEase', 'Upper-arm ease', 'cm', ''),
      num('cuffEase', 'Cuff ease', 'cm', '')
    ],
    neck: [
      num('neck', 'Neck opening', 'cm', '0 = automatic: 40% of the finished chest (Zimmermann).', { auto: 'auto' }),
      { k: 'neckMode', type: 'seg', label: 'Neckline', opts: [['front', 'Front shaping'], ['shortrows', 'Back short rows'], ['none', 'Straight']], help: 'Front shaping lowers the front neck; back short rows raise the back instead.' },
      num('neckDrop', 'Front neck drop', 'cm', 'How much lower the front neck sits than the back.', { show: function (i) { return i.neckMode === 'front'; } }),
      num('srRaise', 'Back raised by', 'cm', '', { show: function (i) { return i.neckMode === 'shortrows'; } }),
      num('yokeDepth', 'Raglan depth', 'cm', '0 = automatic, from the Craft Yarn Council armhole depth for this bust.', { auto: 'auto' })
    ],
    length: [
      num('bodyLen', 'Body length below the underarm', 'cm', 'Including the hem edging.'),
      num('sleeveLen', 'Sleeve length below the underarm', 'cm', 'Including the cuff.'),
      { k: 'edge', type: 'sel', label: 'Edging', opts: [['1x1', '1×1 rib'], ['2x2', '2×2 rib'], ['garter', 'Garter stitch'], ['rolled', 'Rolled edge']] },
      num('hemCm', 'Hem depth', 'cm', ''),
      num('cuffCm', 'Cuff depth', 'cm', ''),
      num('neckbandCm', 'Neckband depth', 'cm', ''),
      num('bandCm', 'Button band width', 'cm', '', { show: function (i) { return i.style === 'cardigan'; } })
    ]
  };
  var gStep = 'garment';
  function fieldHTML(f, i) {
    if (f.show && !f.show(i)) return '';
    var v = i[f.k], id = 'g-' + f.k, h = '<div class="field">';
    if (f.type === 'text') h += '<label for="' + id + '">' + f.label + '</label><span class="inbox"><input id="' + id + '" data-k="' + f.k + '" type="text" maxlength="60" value="' + esc(v) + '"></span>';
    else if (f.type === 'num') h += '<label for="' + id + '">' + f.label + (f.auto && !(v > 0) ? ' <span class="tag">' + f.auto + '</span>' : '') + '</label><span class="inbox"><input id="' + id + '" data-k="' + f.k + '" type="number" inputmode="decimal" step="' + f.step + '" value="' + esc(v) + '"><span class="u">' + f.unit + '</span></span>';
    else if (f.type === 'sel') h += '<label for="' + id + '">' + f.label + '</label><span class="inbox"><select id="' + id + '" data-k="' + f.k + '">' + f.opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></span>';
    else if (f.type === 'seg') h += '<span class="lbl">' + f.label + '</span><div class="seg wide-seg" role="group" aria-label="' + f.label + '">' + f.opts.map(function (o) { return '<button type="button" data-k="' + f.k + '" data-v="' + o[0] + '" aria-pressed="' + (o[0] === v) + '">' + o[1] + '</button>'; }).join('') + '</div>';
    if (f.help) h += '<div class="help">' + f.help + '</div>';
    return h + '</div>';
  }
  function swatchSources() {
    var out = [['none', 'Stockinette (no repeat)']];
    Swatch.PRESETS.forEach(function (p) { if (p.id !== 'st') out.push(['preset:' + p.id, p.name]); });
    var st = null; try { st = JSON.parse(LS.get('raglanShirtPlanner.swatch.v1') || 'null'); } catch (e) {}
    if (st && st.lib) st.lib.forEach(function (it, k) { out.push(['saved:' + k, 'Saved swatch: ' + (it.name || 'Swatch ' + (k + 1))]); });
    if (st && st.cur) out.push(['open', 'The chart open in the Swatch tab' + (st.cur.name ? ' (' + st.cur.name + ')' : '')]);
    return { list: out, st: st };
  }
  function pickSource(v) {
    var d = cur(), S = swatchSources(), doc = null, label = 'Stockinette';
    if (v.indexOf('preset:') === 0) { var p = Swatch.PRESETS.filter(function (x) { return 'preset:' + x.id === v; })[0]; if (p) { doc = p.build(window.Calc); label = p.name; } }
    else if (v.indexOf('saved:') === 0 && S.st) { var it = S.st.lib[+v.slice(6)]; if (it) { doc = it.doc; label = it.name || 'Saved swatch'; } }
    else if (v === 'open' && S.st && S.st.cur) { doc = S.st.cur; label = S.st.cur.name || 'Swatch'; }
    d.pat = { src: v, label: label, doc: doc ? Swatch.sanitize(JSON.parse(JSON.stringify(doc))) : null };
  }
  function stitchStep(m) {
    var d = m.d, S = swatchSources(), P = m.P, h = '';
    h += '<div class="field"><label for="g-src">Repeat</label><span class="inbox"><select id="g-src">' + S.list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === d.pat.src ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></span>' +
      '<div class="help">Any chart from the Swatch tab: lace, cables, texture or colourwork. It is copied into this design, so later edits in the Swatch tab only arrive when you pick it again. <a href="#swatch">Draw one in the Swatch tab</a>.</div></div>';
    if (d.pat.doc && P) {
      h += '<div class="field"><span class="lbl">Where</span><div class="checks">' + [['yoke', 'Yoke'], ['body', 'Body'], ['sleeves', 'Sleeves']].map(function (z) {
        return '<label class="switch"><input type="checkbox" data-where="' + z[0] + '"' + (d.where[z[0]] ? ' checked' : '') + '> ' + z[1] + '</label>'; }).join('') + '</div></div>';
      h += '<div class="rep-prev">' + chartSVG(P, null, 18) + '</div>';
      h += '<p class="rep-meta"><b>' + P.w + ' stitches × ' + P.h + ' rows</b>' + (P.reduced ? ' (reduced to its smallest repeat)' : '') + '. ' +
        (P.ok ? 'Every row works and makes ' + P.w + ' stitches, so it can repeat across the sweater.' : '') + '</p>';
      if (!P.ok) h += '<div class="callout alert"><b>This chart can’t repeat yet.</b><p>' + P.issues.slice(0, 4).map(function (x) { return 'Row ' + x.row + ' works ' + x.need + ' and makes ' + x.make + ' stitches (needs ' + P.w + ').'; }).join(' ') + ' Every row has to use and make exactly the width of the chart: pair each yarn over with a decrease in the same row.</p></div>';
      if (P.plain) h += '<p class="help">This chart is plain stockinette, so the sweater is worked in stockinette.</p>';
      h += '<p class="help">Repeats are centred on the front, back and each sleeve. A repeat is worked only where all its stitches exist and clear of the raglan and side shaping; the stitches around it are worked in the chart’s background (knit or purl, by column). The chart row follows the row of the sweater, counting from the first yoke row.</p>';
    }
    return h;
  }
  function renderDesign() {
    var m = model(), d = m.d, i = d.inp;
    gStep = d.step || 'garment';
    $('gSteps').innerHTML = STEPS.map(function (s, k) {
      var on = s.id === gStep, past = STEPS.map(function (x) { return x.id; }).indexOf(gStep) > k;
      return '<li><button type="button" data-gstep="' + s.id + '"' + (on ? ' aria-current="step"' : '') + (past ? ' class="past"' : '') + '><span class="n">' + (k + 1) + '</span><span class="t"><b>' + s.t + '</b><small>' + s.s + '</small></span></button></li>';
    }).join('');
    renderForm(m);
  }
  function renderForm(m) {
    m = m || model(); var d = m.d, i = d.inp;
    var st = STEPS.filter(function (s) { return s.id === gStep; })[0];
    var form = '<h2 class="g-step-h">' + st.t + '</h2><div class="g-fields">';
    form += gStep === 'stitch' ? stitchStep(m) : FIELDS[gStep].map(function (f) { return fieldHTML(f, i); }).join('');
    form += '</div>';
    $('gForm').innerHTML = form;
    var k = STEPS.indexOf(st);
    $('gPrev').disabled = k === 0;
    $('gNextStep').textContent = k === STEPS.length - 1 ? 'See the pattern →' : 'Next →';
    renderPreview(m);
  }
  function renderPreview(m) {
    var res = m.res, i = m.d.inp, W = res.warnings;
    var stats = [
      ['Cast on', res.castOn, 'sts'],
      ['Yoke', res.R, (res.card ? 'rows' : 'rounds') + ' · ' + f1(res.yokeCm) + ' cm'],
      ['Body', res.bodySts, 'sts · ' + f1(res.finBust) + ' cm'],
      ['Sleeve', res.sleeveSts, 'sts · ' + f1(res.finArm) + ' cm'],
      ['Length', f1(res.lengthCm + (res.sr ? res.sr.raiseCm : 0)), 'cm from back neck'],
      ['Yarn', res.metres, 'm' + (res.balls ? ' · ' + res.balls + ' balls' : ' (estimate)')]
    ];
    var h = '<div class="gstats">' + stats.map(function (s) { return '<div class="stat"><div class="k">' + s[0] + '</div><div class="v">' + s[1] + '</div><div class="s">' + s[2] + '</div></div>'; }).join('') + '</div>';
    if (m.P && !m.P.ok) W = W.concat([{ t: 'The stitch pattern doesn’t balance, so the sweater is shown in stockinette until it does.' }]);
    if (W.length) h += '<div class="warns">' + W.map(function (w) { return '<div class="callout"><p>' + esc(w.t) + '</p></div>'; }).join('') + '</div>';
    h += '<div class="card gmeas"><h3>Finished measurements</h3><dl class="kv">' + Rag.measurements(res).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + f1(r[1]) + ' cm</dd>'; }).join('') + '</dl></div>';
    $('gPreview').innerHTML = '<p class="rail-k">Live preview</p>' + h;
  }
  $('gSteps').addEventListener('click', function (e) { var b = e.target.closest('[data-gstep]'); if (!b) return; cur().step = b.getAttribute('data-gstep'); saveSoon(); renderDesign(); });
  $('gPrev').addEventListener('click', function () { var k = STEPS.map(function (s) { return s.id; }).indexOf(cur().step || 'garment'); if (k > 0) { cur().step = STEPS[k - 1].id; saveSoon(); renderDesign(); window.scrollTo(0, 0); } });
  $('gNextStep').addEventListener('click', function () { var k = STEPS.map(function (s) { return s.id; }).indexOf(cur().step || 'garment'); if (k < STEPS.length - 1) { cur().step = STEPS[k + 1].id; saveSoon(); renderDesign(); window.scrollTo(0, 0); } else location.hash = '#planner'; });
  function setInp(k, v) {
    var d = cur(), i = d.inp;
    if (k === 'name') { i.name = v; d.name = v || 'Untitled'; $('projName').textContent = d.name; }
    else if (k === 'style' || k === 'neckMode' || k === 'edge') i[k] = v;
    else if (k === 'yarn') { i.yarn = v; if (Rag.YARN[v]) { i.stsG = Rag.YARN[v][0]; i.rowsG = Rag.YARN[v][1]; } }
    else if (k === 'fit') { i.fit = v; if (Rag.FIT[v]) { i.bustEase = Rag.FIT[v][0]; i.armEase = Rag.FIT[v][1]; } }
    else { var n = parseFloat(v); if (!isFinite(n)) return false; i[k] = n; if (k === 'stsG' || k === 'rowsG') i.yarn = 'custom'; if (k === 'bustEase' || k === 'armEase') i.fit = 'custom'; }
    d.inp = Rag.sanitize(i); d.inp.name = i.name; saveSoon(); return true;
  }
  $('gForm').addEventListener('input', function (e) {
    var t = e.target, k = t.getAttribute('data-k');
    if (k && t.tagName === 'INPUT') { if (setInp(k, t.value)) { renderPreview(model()); } }
  });
  $('gForm').addEventListener('change', function (e) {
    var t = e.target, k = t.getAttribute('data-k');
    if (t.id === 'g-src') { pickSource(t.value); saveSoon(); renderForm(); return; }
    if (t.hasAttribute('data-where')) { cur().where[t.getAttribute('data-where')] = t.checked; saveSoon(); renderForm(); return; }
    if (k && t.tagName === 'SELECT') { setInp(k, t.value); renderForm(); }
  });
  $('gForm').addEventListener('click', function (e) { var b = e.target.closest('button[data-k][data-v]'); if (b) { setInp(b.getAttribute('data-k'), b.getAttribute('data-v')); renderForm(); } });

  /* ---------- chart drawing ---------- */
  var GLYPH = { yo: 'o', k2tog: '/', ssk: '\\', cdd: '^', k3tog: '/3', sssk: '\\3', p2tog: '/.', m1l: 'ML', m1r: 'MR', tbl: 'tb', sl: 'V', bobble: '●' };
  function cellSVG(s, x, y, cs, fill) {
    var o = '<rect x="' + x + '" y="' + y + '" width="' + cs + '" height="' + cs + '" fill="' + (fill || 'var(--panel)') + '" stroke="var(--line-2)" stroke-width=".6"/>';
    var cx = x + cs / 2, cy = y + cs / 2;
    if (s === 'p') o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (cs * 0.12) + '" fill="var(--ink)"/>';
    else if (s === 'yo') o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (cs * 0.28) + '" fill="none" stroke="var(--ink)" stroke-width="1.2"/>';
    else if (s === 'none') o += '<rect x="' + x + '" y="' + y + '" width="' + cs + '" height="' + cs + '" fill="var(--line)"/>';
    else if (s === 'k2tog' || s === 'k3tog' || s === 'p2tog') o += '<line x1="' + (x + cs * .2) + '" y1="' + (y + cs * .8) + '" x2="' + (x + cs * .8) + '" y2="' + (y + cs * .2) + '" stroke="var(--ink)" stroke-width="1.4"/>' + (s === 'p2tog' ? '<circle cx="' + (x + cs * .3) + '" cy="' + (y + cs * .32) + '" r="1.2" fill="var(--ink)"/>' : '');
    else if (s === 'ssk' || s === 'sssk') o += '<line x1="' + (x + cs * .2) + '" y1="' + (y + cs * .2) + '" x2="' + (x + cs * .8) + '" y2="' + (y + cs * .8) + '" stroke="var(--ink)" stroke-width="1.4"/>';
    else if (s === 'cdd') o += '<polyline points="' + (x + cs * .2) + ',' + (y + cs * .75) + ' ' + cx + ',' + (y + cs * .25) + ' ' + (x + cs * .8) + ',' + (y + cs * .75) + '" fill="none" stroke="var(--ink)" stroke-width="1.4"/>';
    else if (GLYPH[s] && s !== 'k') o += '<text x="' + cx + '" y="' + (cy + cs * .17) + '" text-anchor="middle" font-size="' + (cs * .42) + '" font-weight="600">' + GLYPH[s] + '</text>';
    return o;
  }
  function yarnFill(P, y) { return P.multi && P.yarns && P.yarns[y] ? P.yarns[y].color : null; }
  function chartSVG(P, hi, cs) {
    cs = cs || 16;
    var w = P.w, h = P.h, W = w * cs + 34, H = h * cs + 8, o = '';
    for (var r = 0; r < h; r++) {
      var y = (h - 1 - r) * cs + 4, row = P.doc.rows[r];
      for (var c = 0; c < w; c++) {
        var cell = row[c];
        if (cell.s === 'cont') continue;
        if (Swatch.isCable(cell.s)) {
          var cw = Swatch.widthOf(cell.s), x0 = c * cs;
          o += '<rect x="' + x0 + '" y="' + y + '" width="' + (cw * cs) + '" height="' + cs + '" fill="' + (yarnFill(P, cell.y) || 'var(--panel)') + '" stroke="var(--ink)" stroke-width="1"/>';
          var cb = Swatch.CABLES[cell.s];
          o += cb.dir === 'R' ? '<line x1="' + x0 + '" y1="' + (y + cs) + '" x2="' + (x0 + cw * cs) + '" y2="' + y + '" stroke="var(--ink)" stroke-width="1.3"/>' : '<line x1="' + x0 + '" y1="' + y + '" x2="' + (x0 + cw * cs) + '" y2="' + (y + cs) + '" stroke="var(--ink)" stroke-width="1.3"/>';
          c += cw - 1; continue;
        }
        o += cellSVG(cell.s, c * cs, y, cs, yarnFill(P, cell.y));
      }
      o += '<text x="' + (w * cs + 6) + '" y="' + (y + cs * .72) + '" font-size="' + Math.min(11, cs * .65) + '" class="t-muted">' + (r + 1) + '</text>';
      if (hi === r) o += '<rect x="0" y="' + y + '" width="' + (w * cs) + '" height="' + cs + '" fill="none" stroke="var(--warm)" stroke-width="2.4"/>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Repeat chart, ' + w + ' stitches by ' + h + ' rows">' + o + '</svg>';
  }
  /* simplified strip: raglan sts, increases beside them and SIDE sts each way; everything else becomes a gap */
  function simpleCells(cells) {
    var keep = [], out = [], any = false;
    cells.forEach(function (c, i) {
      if (!c.rag) return;
      any = keep[i] = true;
      [-1, 1].forEach(function (d) {
        for (var k = i + d, s = 0; k >= 0 && k < cells.length && !cells[k].rag && s < SimpleChart.SIDE; k += d) { keep[k] = true; if (!cells[k].m && !cells[k].op) s++; }
      });
    });
    if (!any) return cells;
    for (var i = 0; i < cells.length; i++) {
      if (keep[i]) { out.push(cells[i]); continue; }
      var a = i; while (i + 1 < cells.length && !keep[i + 1]) i++;
      var run = cells.slice(a, i + 1);
      if (run.filter(function (c) { return !c.m; }).length <= 3) out = out.concat(run);
      else out.push({ gap: true, inc: run.filter(function (c) { return c.op; }).length });
    }
    return out;
  }
  function stripSVG(row, P) {
    var cells = Gen.rowCells(row, P), cs = 14, n = cells.filter(function (c) { return !c.m; }).length;
    if (SimpleChart.on) cells = simpleCells(cells);
    var W = cells.reduce(function (a, c) { return a + (c.m ? 0 : c.gap ? 3 : 1); }, 0) * cs + 4, H = cs + 22, x = W - 2, o = '';
    cells.forEach(function (c) {
      if (c.m) { o += '<line x1="' + x + '" y1="2" x2="' + x + '" y2="' + (cs + 8) + '" stroke="var(--warm)" stroke-width="2"/>'; return; }
      if (c.gap) {
        x -= 3 * cs;
        if (c.inc) o += '<text x="' + (x + 1.5 * cs) + '" y="' + (4 + cs * .72) + '" text-anchor="middle" font-size="9" font-weight="700" class="t-acc">+' + c.inc + '</text>';
        return;
      }
      x -= cs;
      if (c.op) {
        var lab = /^M1/.test(c.s) ? c.s.slice(1, 3).replace('1', 'M') : /tog|ssk|ssp/.test(c.s) ? (/ssk|ssp/.test(c.s) ? '\\' : '/') : '+';
        o += '<rect x="' + x + '" y="4" width="' + cs + '" height="' + cs + '" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width=".8"/><text x="' + (x + cs / 2) + '" y="' + (4 + cs * .72) + '" text-anchor="middle" font-size="8" font-weight="700" class="t-acc">' + esc(/^M1/.test(c.s) ? 'M' : lab) + '</text>';
      } else {
        var fill = c.rag ? 'var(--line-2)' : c.ua ? 'var(--panel-2)' : (c.tile ? (yarnFill(P || {}, c.y) || 'var(--panel)') : 'var(--panel-2)');
        o += cellSVG(c.s, x, 4, cs, fill);
      }
    });
    o += '<text x="' + (W - 4) + '" y="' + (cs + 19) + '" text-anchor="end" font-size="10" class="t-muted">start →</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="This row, ' + n + ' stitches, worked from the right">' + o + '</svg>';
  }

  /* ---------- Pattern ---------- */
  function patched(t, m) {
    if (!m.P || !m.P.ok) return t;
    return t.replace(/ in stockinette, worked/, ' in ' + m.P.name + ', worked')
      .replace(/Gauge: (.*) in stockinette/, 'Gauge: $1 in the stitch pattern')
      .replace(/Work stockinette (back and forth|in the round) for/, 'Work in pattern $1 for')
      .replace(/^Knit (\d+) rounds/, 'Work $1 rounds in pattern');
  }
  function renderPattern() {
    var m = model(), res = m.res, d = m.d, S = Rag.instructions(res), P = m.P && m.P.ok ? m.P : null;
    var h = '<header class="p-hero"><p class="rail-k">' + (res.card ? 'Top-down raglan cardigan' : 'Top-down raglan pullover') + ' · ' + esc(P ? P.name : 'stockinette') + '</p><h1>' + esc(d.name) + '</h1></header>';
    h += '<div class="gstats wide">' + [['Finished chest', f1(res.finBust) + ' cm'], ['Upper arm', f1(res.finArm) + ' cm'], ['Length', f1(res.lengthCm + (res.sr ? res.sr.raiseCm : 0)) + ' cm'], ['Cast on', res.castOn + ' sts'], ['Yarn', res.metres + ' m']].map(function (s) { return '<div class="stat"><div class="k">' + s[0] + '</div><div class="v">' + s[1] + '</div></div>'; }).join('') + '</div>';
    if (res.warnings.length) h += '<div class="warns">' + res.warnings.map(function (w) { return '<div class="callout"><p>' + esc(w.t) + '</p></div>'; }).join('') + '</div>';
    h += '<div class="pg-actions"><button type="button" class="btn primary" id="gCopy">Copy the whole pattern</button><button type="button" class="btn" id="gKpf">Send to Knitwear Designer</button><span class="copy-status" id="gCopySt" role="status"></span></div><textarea id="gCopyFb" class="copy-fb" hidden></textarea>';
    if (P) {
      var flat = res.card || res.mode === 'front';
      h += '<section class="card" id="gpRepeat"><h2>The repeat</h2><p class="sub">' + P.w + ' stitches × ' + P.h + ' rows, read from the right on right-side rows. Worked on the ' + ['yoke', 'body', 'sleeves'].filter(function (z) { return d.where[z]; }).join(', ') + '.</p><div class="rep-prev">' + chartSVG(P, null, 20) + '</div><ol class="rep-rows">' +
        P.doc.rows.map(function (row, r) { return '<li><b>Row ' + (r + 1) + '</b> <span>' + esc(Gen.chartRowText(P, r, false)) + '</span>' + (flat ? '<br><small>Worked from the wrong side: ' + esc(Gen.chartRowText(P, r, true)) + '</small>' : '') + '</li>'; }).join('') + '</ol>' +
        '<p class="help">In the rows below, <b>[row n]</b> means one repeat of chart row n. ' + (flat ? 'On wrong-side rows the repeat is worked from the left with the wrong-side stitches above.' : '') + '</p></section>';
    }
    S.forEach(function (sec) {
      if (sec.h === 'Yoke' && P) { h += '<section class="card"><h2>Yoke</h2><p>' + esc(patched(sec.items[0], m)) + '</p><p>Every row of the yoke is written out in Every row below (and in Knit), with the repeats and the increases.</p></section>'; return; }
      h += '<section class="card"><h2>' + esc(sec.h) + '</h2>' + sec.items.map(function (t) { return '<p>' + esc(patched(t, m)) + '</p>'; }).join('');
      if (sec.groups) h += sec.groups.map(function (g) { return '<div class="grp"><h4>' + esc(g.label) + (g.times > 1 ? ' <span>' + g.times + ' times</span>' : '') + '</h4>' + g.lines.map(function (l) { return '<p>' + (g.times > 1 ? '' : '<b>' + l.unit + ' ' + l.n + (l.side ? ' (' + l.side + ')' : '') + ':</b> ') + esc(l.t) + '</p>'; }).join('') + '<p class="tot">→ ' + g.total + ' sts</p></div>'; }).join('');
      h += '</section>';
    });
    h += '<section class="card"><h2>Every row</h2><p class="sub">All rows with their stitch counts. Tick them off in Knit.</p>' + m.G.phases.filter(function (ph, k) { return ph.id !== 'sleeve2'; }).map(function (ph) {
      return '<details class="every"><summary>' + (ph.id === 'sleeve1' ? 'Sleeves (work both)' : ph.name) + ' <small>' + ph.rows.length + ' ' + ph.unit.toLowerCase() + 's</small></summary>' + (ph.start ? '<p class="help">' + esc(ph.start) + '</p>' : '') +
        '<ol class="every-rows">' + ph.rows.map(function (r) { return '<li><b>' + r.label + (r.side ? ' (' + r.side + ')' : '') + '</b> ' + esc(r.text) + (r.count ? ' <span class="cnt">' + r.count + ' sts</span>' : '') + '</li>'; }).join('') + '</ol></details>';
    }).join('') + '</section>';
    h += '<section class="card"><h2>Where the sizing rules come from</h2><ul class="src">' + Rag.SOURCES.filter(function (s) { return ['HYLC', 'TMP', 'ASTM-D7878'].indexOf(s[0]) < 0; }).map(function (s) { return '<li><a href="' + esc(s[3]) + '">' + esc(s[2]) + '</a> <span>— ' + esc(s[1]) + '</span></li>'; }).join('') + '</ul></section>';
    $('gPatternBody').innerHTML = h;
  }
  $('gPatternBody').addEventListener('click', function (e) {
    if (e.target.id === 'gKpf') { var m0 = model(); sendKpf(function () { return KPF.fromGen(Rag, m0.res, m0.G, { name: m0.d.name }); }, e.target); return; }
    if (e.target.id !== 'gCopy') return;
    var m = model(), txt = Rag.plainText(m.res);
    if (m.P && m.P.ok) txt += '\nTHE REPEAT (' + m.P.w + ' sts × ' + m.P.h + ' rows)\n' + m.P.doc.rows.map(function (row, r) { return 'Row ' + (r + 1) + ': ' + Gen.chartRowText(m.P, r, false); }).join('\n') + '\n';
    txt += '\nEVERY ROW\n\n' + Gen.plainText(m.res, m.G);
    var st = $('gCopySt'), fb = $('gCopyFb');
    function fallback() { fb.hidden = false; fb.value = txt; fb.select(); st.textContent = 'Select all and copy from the box below.'; }
    try { navigator.clipboard.writeText(txt).then(function () { st.textContent = 'Copied.'; }, fallback); } catch (err) { fallback(); }
  });

  /* ---------- Knit ---------- */
  function phaseList(m) { return m.G.phases; }
  function ka(m) { var d = m.d; if (!d.ka) d.ka = { phase: 'yoke', done: {} }; if (!d.ka.done) d.ka.done = {}; return d.ka; }
  function renderKnit() {
    var m = model(), K = ka(m), phs = phaseList(m);
    var ph = phs.filter(function (p) { return p.id === K.phase; })[0] || phs[0]; K.phase = ph.id;
    var done = Math.min(K.done[ph.id] || 0, ph.rows.length), n = ph.rows.length;
    $('gPhases').innerHTML = phs.map(function (p) {
      var dn = Math.min(K.done[p.id] || 0, p.rows.length), fin = dn >= p.rows.length;
      return '<button type="button" role="tab" data-gph="' + p.id + '" aria-selected="' + (p.id === ph.id) + '">' + p.name + '<small>' + (fin ? '✓ done' : dn + ' / ' + p.rows.length) + '</small></button>';
    }).join('');
    var row = ph.rows[Math.min(done, n - 1)], fin = done >= n;
    $('gUnit').textContent = (row && row.label ? row.label.split(' ')[0] : ph.unit) + ' · ' + ph.name;
    $('gRow').textContent = fin ? '✓' : (row.n || done + 1);
    $('gSub').innerHTML = fin ? '<b>' + ph.name + ' finished.</b>' : 'of ' + n + (row.side ? ' · ' + row.side : '') + ' · ' + done + ' done' + (row.count ? ' · <b>' + row.count + ' sts</b> after this ' + ph.unit.toLowerCase() : '');
    $('gBar').style.width = Math.round(100 * done / Math.max(1, n)) + '%';
    var h = '';
    if (fin) {
      var nx = phs[phs.indexOf(ph) + 1];
      h = '<div class="kcard done-card"><h2>' + ph.name + ' finished</h2><p>' + (nx ? 'Next up: ' + nx.name + ' (' + nx.rows.length + ' ' + nx.unit.toLowerCase() + 's).' : 'That was the last part. Weave in the ends and block it.') + '</p>' + (nx ? '<button type="button" class="btn primary" data-gph="' + nx.id + '">Start ' + nx.name.toLowerCase() + '</button>' : '') + '</div>';
      $('gThis').innerHTML = h; $('gStrip').innerHTML = ''; $('gRep').innerHTML = ''; $('gNext').innerHTML = ''; $('gPlus').disabled = true;
      renderPill(); return;
    }
    $('gPlus').disabled = false;
    if (done === 0 && (ph.start || ph.id === 'yoke' || ph.id === 'body')) {
      var pre = ph.start;
      if (ph.id === 'yoke') { var S = Rag.instructions(m.res); pre = S[1].items.join(' '); }
      if (ph.id === 'body') { var S2 = Rag.instructions(m.res).filter(function (s) { return s.h === 'Separate body and sleeves'; })[0]; pre = S2 ? S2.items.join(' ') : ''; }
      if (pre) h += '<div class="before"><b>Before you start</b><p>' + esc(pre) + '</p></div>';
    }
    h += '<p class="g-row-h"><b>' + esc(row.label) + (row.side ? ' (' + row.side + ')' : '') + '</b>' + (row.notes && row.notes.length ? ' · ' + esc(row.notes.join(' · ')) : '') + '</p>';
    h += '<p class="g-row-t">' + esc(row.text).replace(/(sm, k1, sm|sm, p1, sm)/g, '<span class="rg">$1</span>').replace(/(M1[RL]P?|k2tog|ssk|ssp|p2tog)/g, '<span class="sh">$1</span>').replace(/(\[row \d+\](?: ×\d+)?)/g, '<span class="tl">$1</span>') + '</p>';
    if (row.count) h += '<p class="ctr-count">' + (row.consumed ? row.consumed + ' sts on the needle → ' : '') + row.count + ' sts after this ' + ph.unit.toLowerCase() + '.</p>';
    if (m.P && m.P.ok && row.pr != null && row.items && row.items.some(function (x) { return x.t === 'tile'; })) {
      h += '<p class="key-line"><span class="tl">[row ' + (row.pr + 1) + ']</span> = ' + esc(Gen.chartRowText(m.P, row.pr, row.ws)) + ' (' + m.P.w + ' sts)</p>';
    }
    $('gThis').innerHTML = h;
    $('gSimple').hidden = ph.id !== 'yoke';
    $('gStrip').innerHTML = row.items ? '<div class="wide-scroll"><div class="g-strip">' + stripSVG(row, m.P) + '</div></div>' : '';
    var sc = $('gStrip').querySelector('.wide-scroll'); if (sc) sc.scrollLeft = sc.scrollWidth;
    $('gRep').innerHTML = m.P && m.P.ok && row.pr != null ? '<h3>The repeat · row ' + (row.pr + 1) + '</h3><div class="rep-prev">' + chartSVG(m.P, row.pr, 16) + '</div>' : '';
    var up = [];
    for (var k = done + 1; k < n && up.length < 5; k++) { var r2 = ph.rows[k]; if (r2.notes && r2.notes.length) up.push('<li><b>' + esc(r2.label) + '</b> — ' + esc(r2.notes.join(' · ')) + '</li>'); }
    $('gNext').innerHTML = up.length ? up.join('') : '<li>Nothing special in the next rows — keep going.</li>';
    renderPill();
  }
  document.addEventListener('simplechart', function () { if (!$('gKnit').hidden) renderKnit(); });
  function step(dlt) {
    var m = model(), K = ka(m), ph = phaseList(m).filter(function (p) { return p.id === K.phase; })[0];
    K.done[ph.id] = Math.max(0, Math.min(ph.rows.length, (K.done[ph.id] || 0) + dlt));
    save(); renderKnit();
  }
  $('gPlus').addEventListener('click', function () { step(1); });
  $('gMinus').addEventListener('click', function () { step(-1); });
  $('gKnit').addEventListener('click', function (e) { var b = e.target.closest('[data-gph]'); if (b) { ka(model()).phase = b.getAttribute('data-gph'); save(); renderKnit(); window.scrollTo(0, 0); } });
  $('gRowBtn').addEventListener('click', function () { var f = $('gJump'); f.hidden = !f.hidden; if (!f.hidden) $('gJumpIn').focus(); });
  $('gJump').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = parseInt($('gJumpIn').value, 10), m = model(), K = ka(m), ph = phaseList(m).filter(function (p) { return p.id === K.phase; })[0];
    if (isFinite(v)) { var ix = -1; ph.rows.forEach(function (r, j) { if (ix < 0 && r.n === v) ix = j; }); if (ix < 0) ix = v - 1; K.done[ph.id] = Math.max(0, Math.min(ph.rows.length, ix)); save(); }
    $('gJump').hidden = true; renderKnit();
  });
  $('gReset').addEventListener('click', function () {
    if (this.getAttribute('data-sure') !== '1') { this.setAttribute('data-sure', '1'); this.textContent = 'Tap again to reset this part'; return; }
    this.removeAttribute('data-sure'); this.textContent = 'Reset this part';
    var m = model(), K = ka(m); K.done[K.phase] = 0; save(); renderKnit();
  });

  /* ---------- send a pattern file to the Knitwear Designer ---------- */
  function sendKpf(make, btn) {
    var txt, n;
    try { var P = make(); var bad = KPF.check(P); if (bad.length) throw new Error('rows that don\u2019t add up: ' + bad.slice(0, 2).join('; ')); txt = JSON.stringify(P); n = Math.round(txt.length / 1024); }
    catch (err) { showKpf('', 'Couldn\u2019t make the pattern file: ' + err.message); return; }
    var ok = function () { showKpf(null, 'Copied the pattern file (' + n + ' KB). In the Knitwear Designer, press \u201cKnit up a pattern\u2026\u201d, paste it and press \u201cKnit it up\u201d.'); };
    try { navigator.clipboard.writeText(txt).then(ok, function () { showKpf(txt, 'Copy the pattern file below (select all, copy), then paste it into the Knitwear Designer: \u201cKnit up a pattern\u2026\u201d.'); }); }
    catch (err) { showKpf(txt, 'Copy the pattern file below (select all, copy), then paste it into the Knitwear Designer: \u201cKnit up a pattern\u2026\u201d.'); }
  }
  function showKpf(txt, msg) {
    $('kpfMsg').textContent = msg;
    var ta = $('kpfTxt'); ta.hidden = txt == null || txt === ''; if (!ta.hidden) { ta.value = txt; }
    $('kpfSheet').hidden = false; body.classList.add('sheet-open');
    if (!ta.hidden) setTimeout(function () { ta.focus(); ta.select(); }, 50);
  }
  $('kpfSheet').addEventListener('click', function (e) { if (e.target === this || e.target.closest('[data-close]')) { this.hidden = true; if (!document.querySelector('.sheet:not([hidden])')) body.classList.remove('sheet-open'); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('kpfSheet').hidden) { $('kpfSheet').hidden = true; body.classList.remove('sheet-open'); } });
  var ks = $('kpfShirt');
  if (ks) ks.addEventListener('click', function () {
    sendKpf(function () {
      var S = Calc.defaults(), F = Calc.FIELDS;
      try { var o = JSON.parse(LS.get('raglanShirtPlanner.v2') || 'null'); if (o && o.S) for (var k in F) if (Object.prototype.hasOwnProperty.call(o.S, k)) S[k] = o.S[k]; } catch (err) {}
      return KPF.fromShirt(Calc, Calc.compute(S), { name: 'My lace shirt' });
    }, ks);
  });

  /* ---------- pill ---------- */
  function renderPill() {
    var m = model(); if (!m) return;
    var K = ka(m), ph = phaseList(m).filter(function (p) { return p.id === K.phase; })[0] || m.G.phases[0], dn = Math.min(K.done[ph.id] || 0, ph.rows.length), n = ph.rows.length;
    $('pillTxt').innerHTML = dn >= n ? '<b>' + ph.name + '</b> done' : '<b>' + ph.name + '</b> ' + ph.unit.toLowerCase() + ' ' + (dn + 1) + '<span class="of">/' + n + '</span>';
    $('pillRing').style.setProperty('--p', Math.round(100 * dn / Math.max(1, n)));
  }
  window.__genActive = function () { return !!cur(); };

  /* ---------- sync across devices (same database as the row counter) ---------- */
  (function sync() {
    if (!window.claude || !window.claude.use) return;
    var ref = null, busy = false, again = false;
    function push() {
      if (!ref) return;
      if (busy) { again = true; return; }
      busy = true;
      var body0 = { store: JSON.stringify(store), updatedAt: store.updatedAt || Date.now() };
      Promise.resolve(ref.set(body0)).catch(function () {}).then(function () { busy = false; if (again) { again = false; push(); } });
    }
    var pt = null;
    window.__genSync = { push: function () { clearTimeout(pt); pt = setTimeout(push, 800); } };
    Promise.all([window.claude.use('db'), window.claude.use('user')]).then(function (a) {
      var db = a[0], user = a[1]; if (!db || !user) return;
      return user.id().then(function (id) {
        ref = db.collection('data/users/' + id).doc('raglanDesigns');
        ref.onSnapshot(function (snap) {
          if (!snap || !snap.exists) { if (store.list.length) push(); return; }
          var data = snap.data(); if (!data || !data.store) return;
          if ((data.updatedAt || 0) > (store.updatedAt || 0)) {
            try { var s2 = JSON.parse(data.store); if (s2 && Array.isArray(s2.list)) { var keep = store.cur; store = s2; store.cur = (keep === 'shirt' || s2.list.some(function (x) { return x.id === keep; })) ? keep : 'shirt'; LS.set(KEY, JSON.stringify(store)); cache.key = null; apply(); } } catch (e) {}
          } else if ((data.updatedAt || 0) < (store.updatedAt || 0) && !(snap.metadata && snap.metadata.fromCache)) push();
        }, function () {});
      });
    }).catch(function () {});
  })();

  apply();
})();
