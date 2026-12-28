/*GEN-START*/
/* Raglan generator: lays a balanced Swatch chart over a top-down raglan (from Rag.compute) as an all-over
   repeat and writes every row. Pure (no DOM).
   Frames: every piece has fixed stitch positions x (as seen from the right side, x grows to the right).
   A stitch keeps its x for life, so a repeat's columns never move. Repeats are anchored on each piece's
   centre; a repeat is worked only when all its stitches exist (and are clear of shaping), otherwise the
   stitches are worked in the background stitch of their chart column. RS rows / rounds are worked from
   the right (x descending), WS rows from the left. Chart symbols are RS appearance. */
var Gen = (function () {
  'use strict';
  var Sw = typeof Swatch !== 'undefined' ? Swatch : null, R0 = typeof Rag !== 'undefined' ? Rag : null;
  function use(sw, rag) { if (sw) Sw = sw; if (rag) R0 = rag; }

  /* ---------- the repeat ---------- */
  function sameCells(a, b) { return a.s === b.s && a.y === b.y; }
  function minPeriod(doc) {
    var w = doc.w, h = doc.h, px = w, py = h, p, ok, r, c;
    for (p = 1; p < w; p++) {
      if (w % p) continue; ok = true;
      for (r = 0; r < h && ok; r++) for (c = 0; c < w && ok; c++) {
        var a = doc.rows[r][c], b = doc.rows[r][(c + p) % w];
        if (!sameCells(a, b)) ok = false;
        if (a.s === 'cont' || Sw.isCable(a.s)) { if (c + Sw.widthOf(a.s) > p && Sw.isCable(a.s)) ok = false; }
      }
      if (ok) { px = p; break; }
    }
    for (p = 1; p < h; p++) {
      if (h % p) continue; ok = true;
      for (r = 0; r < h && ok; r++) for (c = 0; c < w && ok; c++) if (!sameCells(doc.rows[r][c], doc.rows[(r + p) % h][c])) ok = false;
      if (ok) { py = p; break; }
    }
    return { x: px, y: py };
  }
  function prep(docIn) {
    if (!docIn) return null;
    var doc = Sw.sanitize(Sw.clone(docIn));
    var mp = minPeriod(doc);
    if (mp.x < doc.w || mp.y < doc.h) {
      doc.rows = doc.rows.slice(0, mp.y).map(function (row) { return row.slice(0, mp.x); });
      doc.w = mp.x; doc.h = mp.y;
    }
    var w = doc.w, h = doc.h, issues = [], multi = false;
    var units = doc.rows.map(function (row, r) {
      var need = Sw.rowNeeds(row), make = Sw.rowMakes(row);
      if (need !== w || make !== w) issues.push({ row: r + 1, need: need, make: make });
      row.forEach(function (x) { if (x.y !== doc.rows[0][0].y) multi = true; });
      return Sw.units(row);
    });
    var bg = [];
    for (var c = 0; c < w; c++) {
      var p = 0, k = 0;
      for (var r = 0; r < h; r++) { var s = doc.rows[r][c].s; if (s === 'p' || s === 'p2tog') p++; else if (s !== 'none') k++; }
      bg.push(p > k ? 'p' : 'k');
    }
    var plain = doc.rows.every(function (row) { return row.every(function (x) { return x.s === 'k' && x.y === doc.rows[0][0].y; }); });
    return { doc: doc, name: doc.name, w: w, h: h, units: units, issues: issues, ok: !issues.length, bg: bg, multi: multi, plain: plain,
      yarns: doc.yarns, reduced: mp.x < docIn.w || mp.y < docIn.h };
  }
  /* one chart row as written text (ws: worked from the left with WS ops) */
  function chartRowText(P, r, ws) {
    var us = P.units[r].slice(), toks = [], cur = null;
    if (!ws) us.reverse();
    function flush() {
      if (!cur) return;
      var t = (cur.op === 'k' || cur.op === 'p') ? cur.op + cur.n : (cur.n > 1 ? cur.op + ' ×' + cur.n : cur.op);
      if (P.multi) t += ' ' + Sw.letter(cur.y);
      toks.push(t); cur = null;
    }
    us.forEach(function (u) {
      if (u.s === 'none') return;
      var op = Sw.isCable(u.s) ? cableShort(u.s) : (ws ? Sw.ST[u.s].ws : Sw.ST[u.s].rs);
      if (cur && cur.op === op && cur.y === u.y && !Sw.isCable(u.s)) cur.n++;
      else { flush(); cur = { op: op, y: u.y, n: 1 }; }
    });
    flush();
    return toks.join(', ');
  }
  function cableShort(s) { return s; }

  /* ---------- helpers ---------- */
  function tilesIn(lo, hi, a, w) {
    var out = [];
    if (!w || hi - lo < w) return out;
    var t0 = Math.ceil((lo - a) / w), t1 = Math.floor((hi - a) / w) - 1;
    for (var t = t0; t <= t1; t++) out.push(a + t * w);
    return out;
  }
  function mod(a, n) { return ((a % n) + n) % n; }
  /* stitches of one piece in working order. lo..hi = stitches that exist; alo..ahi = where whole repeats may go */
  function piece(o) {
    var P = o.P, out = [], w = P ? P.w : 0, tiles = [];
    if (P && o.pat) tiles = tilesIn(Math.max(o.lo, o.alo), Math.min(o.hi, o.ahi), o.a, w);
    var startOf = {}; tiles.forEach(function (s) { startOf[s] = true; });
    function base(x) { return P && o.pat ? P.bg[mod(x - o.a, w)] : 'k'; }
    if (!o.ws) {
      for (var x = o.hi - 1; x >= o.lo; x--) {
        if (startOf[x - w + 1] && w) { out.push({ t: 'tile', r: o.pr, x0: x - w + 1, w: w }); x -= w - 1; }
        else out.push({ t: 'st', b: base(x), x: x });
      }
    } else {
      for (var y = o.lo; y < o.hi; y++) {
        if (startOf[y] && w) { out.push({ t: 'tile', r: o.pr, x0: y, w: w }); y += w - 1; }
        else out.push({ t: 'st', b: base(y), x: y });
      }
    }
    return out;
  }
  var K1 = { t: 'st', b: 'k', rag: true };
  function op(s, c, p) { return { t: 'op', s: s, c: c, p: p }; }
  var SM = { t: 'sm' };

  /* consumed / produced by a list of items */
  function tally(items, P) {
    var c = 0, p = 0;
    items.forEach(function (it) {
      if (it.t === 'st') { c++; p++; }
      else if (it.t === 'tile') { c += P.w; p += P.w; }
      else if (it.t === 'op') { c += it.c; p += it.p; }
    });
    return { c: c, p: p };
  }

  /* text of a row: items in working order */
  function rowText(items, ws, P) {
    var toks = [], i = 0;
    while (i < items.length) {
      var it = items[i];
      if (it.t === 'st') {
        var o = ws ? (it.b === 'k' ? 'p' : 'k') : it.b, n = 0;
        while (i < items.length && items[i].t === 'st' && (ws ? (items[i].b === 'k' ? 'p' : 'k') : items[i].b) === o) { n++; i++; }
        toks.push(o + n);
      } else if (it.t === 'tile') {
        var r = it.r, m = 0;
        while (i < items.length && items[i].t === 'tile' && items[i].r === r) { m++; i++; }
        toks.push('[row ' + (r + 1) + ']' + (m > 1 ? ' ×' + m : ''));
      } else if (it.t === 'sm') { toks.push('sm'); i++; }
      else if (it.t === 'op') { toks.push(it.s); i++; }
      else if (it.t === 'txt') { toks.push(it.s); i++; }
      else i++;
    }
    return toks.join(', ');
  }

  /* ---------- the garment ---------- */
  function build(res, Pin, whereIn) {
    var P = Pin && Pin.ok ? Pin : null, w = P ? P.w : 0, h = P ? P.h : 1;
    var where = whereIn || { yoke: true, body: true, sleeves: true };
    var i = res.inp, card = res.card, R = res.R, u = res.u, e = res.end, rows = res.rows;
    var F = e.fR + e.fL, FR = e.fR, B = e.back, S = e.sR;
    var cF = F / 2, aF = P ? Math.round(cF - w / 2) : 0, aB = P ? Math.round(B / 2 - w / 2) : 0, aS = P ? Math.round(S / 2 - w / 2) : 0;
    var phases = [];
    function prOf(n) { return P ? mod(n - 1, h) : 0; }

    /* ---- yoke ---- */
    var yk = { id: 'yoke', name: 'Yoke', unit: card ? 'Row' : 'Round', rows: [] };
    var remB = [], remS = [], cB = 0, cS = 0;
    for (var q = R; q >= 1; q--) { if (rows[q - 1].body) cB++; if (rows[q - 1].sleeve) cS++; remB[q] = cB; remS[q] = cS; }
    if (res.sr) {
      res.sr.turns.forEach(function (t, j) {
        yk.rows.push({ label: 'Short row ' + (2 * j + 1), side: 'RS', flat: true, ws: false, sr: true, text: (j ? 'DS, ' : '') + 'knit to the third marker past the back (end of the back), sm, k1, sm, k' + t + ', turn.', count: null });
        yk.rows.push({ label: 'Short row ' + (2 * j + 2), side: 'WS', flat: true, ws: true, sr: true, text: 'DS, purl to the end of the back, sm, p1, sm, p' + t + ', turn.', count: null });
      });
      yk.rows.push({ label: card ? 'Next row' : 'Next round', side: card ? 'RS' : '', flat: card, ws: false, sr: true, text: card ? 'DS, knit to end, working each DS as one stitch. Then purl the next (WS) row, working each DS as one.' : 'DS, knit to end of round, working each DS as one. Knit one more round, working the remaining DS as one.', count: res.castOn });
    }
    var useY = !!(P && where.yoke);
    for (var r = 1; r <= R; r++) {
      var rec = rows[r - 1], prev = r === 1 ? res.cast : rows[r - 2].c, ws = rec.ws, pr = prOf(r);
      var nb = remB[r], ns = remS[r], neckRows = res.mode === 'front' && r <= res.Rn;
      // existing stitches at the start of the row
      var fRlo = nb, fRhi = nb + prev.fR, fLhi = F - nb, fLlo = fLhi - prev.fL;
      var pcs = {
        fR: piece({ P: P, pat: useY, ws: ws, lo: fRlo, hi: fRhi, alo: fRlo, ahi: fRhi - (neckRows ? 1 : 0), a: aF, pr: pr }),
        sR: piece({ P: P, pat: useY, ws: ws, lo: ns, hi: S - ns, alo: ns, ahi: S - ns, a: aS, pr: pr }),
        back: piece({ P: P, pat: useY, ws: ws, lo: nb, hi: B - nb, alo: nb, ahi: B - nb, a: aB, pr: pr }),
        sL: piece({ P: P, pat: useY, ws: ws, lo: ns, hi: S - ns, alo: ns, ahi: S - ns, a: aS, pr: pr }),
        fL: piece({ P: P, pat: useY, ws: ws, lo: fLlo, hi: fLhi, alo: fLlo + (neckRows ? 1 : 0), ahi: fLhi, a: aF, pr: pr })
      };
      var inc = function (s) { return s === 'sR' || s === 'sL' ? rec.sleeve : rec.body; };
      var items = [];
      var order = ['fR', 'sR', 'back', 'sL', 'fL'];
      if (!ws) {
        order.forEach(function (s, k) {
          var body = pcs[s].slice();
          if (s === 'fR' && rec.neck) { body.shift(); items.push({ t: 'st', b: 'k' }, op('M1L', 0, 1)); }
          if (k > 0 && inc(s)) items.push(op('M1L', 0, 1));
          var tail = null;
          if (s === 'fL' && rec.neck) tail = body.pop();
          items = items.concat(body);
          if (k < 4 && inc(s)) items.push(op('M1R', 0, 1));
          if (k < 4) items.push(SM, K1, SM);
          if (tail) items.push(op('M1R', 0, 1), { t: 'st', b: 'k' });
        });
      } else {
        order.slice().reverse().forEach(function (s, k) {
          var body = pcs[s].slice();
          if (k > 0 && inc(s)) items.push(op('M1RP', 0, 1));
          items = items.concat(body);
          if (k < 4 && inc(s)) items.push(op('M1LP', 0, 1));
          if (k < 4) items.push(SM, K1, SM);
        });
      }
      if (rec.co) {
        if (rec.co.side === 'join') items.push({ t: 'op', s: 'cast on ' + rec.co.half + ', pm for the beginning of the round, cast on ' + (rec.co.n - rec.co.half) + ', join', c: 0, p: rec.co.n });
        else items.push({ t: 'op', s: 'cast on ' + rec.co.n + ' (' + (rec.co.side === 'fR' ? 'right' : 'left') + ' front neck)', c: 0, p: rec.co.n });
      }
      var tl = tally(items, P);
      var notes = [];
      if (rec.body || rec.sleeve) notes.push((rec.body && rec.sleeve ? 'body and sleeve' : rec.body ? 'body' : 'sleeve') + ' increases');
      if (rec.neck) notes.push('neck increases');
      if (rec.co) notes.push(rec.co.side === 'join' ? 'join in the round' : 'cast on at the neck');
      yk.rows.push({ n: r, label: (rec.flat ? 'Row ' : 'Round ') + r, flat: rec.flat, ws: ws, side: rec.flat ? (ws ? 'WS' : 'RS') : '', items: items,
        text: rowText(items, ws, P), consumed: tl.c, count: tl.p, expect: rec.total, before: r === 1 ? res.castOn : rows[r - 2].total, pr: useY ? pr : null, notes: notes });
    }
    phases.push(yk);

    /* ---- body ---- */
    var bd = res.body, useB = !!(P && where.body), bdy = { id: 'body', name: 'Body', unit: card ? 'Row' : 'Round', rows: [] };
    var shapeSet = {}; bd.shape.forEach(function (n) { shapeSet[n] = true; });
    var done = 0, half = u / 2;
    for (var b = 1; b <= bd.rows; b++) {
      var g = R + b, bws = card && g % 2 === 0, bpr = prOf(g);
      var sB = half + bd.dir * done, eat = Math.max(0, -sB), shp = !!shapeSet[b];
      var mrg = bd.dir < 0 ? Math.max(eat, 3 - sB) : eat;
      if (shp && bd.dir < 0) mrg = Math.max(mrg, 3 - sB);
      var uaN = Math.max(0, sB);
      function ua() { var a = []; for (var k = 0; k < uaN; k++) a.push({ t: 'st', b: 'k', ua: true }); return a; }
      var rf = piece({ P: P, pat: useB, ws: bws, lo: eat, hi: FR, alo: mrg, ahi: FR, a: aF, pr: bpr });
      var lf = piece({ P: P, pat: useB, ws: bws, lo: FR, hi: F - eat, alo: FR, ahi: F - mrg, a: aF, pr: bpr });
      var bk = piece({ P: P, pat: useB, ws: bws, lo: eat, hi: B - eat, alo: mrg, ahi: B - mrg, a: aB, pr: bpr });
      var seq = [].concat(rf, ua(), [{ t: 'side' }], ua(), bk, ua(), [{ t: 'side' }], ua(), lf);
      if (bws) seq = seq.reverse();
      if (shp) seq = shapeAtSides(seq, bd.dir, bws);
      seq = seq.map(function (x) { return x.t === 'side' ? SM : x; });
      var btl = tally(seq, P);
      var last = b === bd.rows, note = [];
      if (shp) note.push(bd.dir > 0 ? 'side increases' : 'side decreases');
      var txt = rowText(seq, bws, P);
      if (last && bd.adj) { txt += '. Then ' + (bd.adj > 0 ? 'increase ' + bd.adj : 'decrease ' + (-bd.adj)) + ' st' + (Math.abs(bd.adj) > 1 ? 's' : '') + ' evenly for the edging'; note.push('set up for the edging'); }
      bdy.rows.push({ n: b, label: (card ? 'Row ' : 'Round ') + b, flat: card, ws: bws, side: card ? (bws ? 'WS' : 'RS') : '', items: seq, text: txt,
        consumed: btl.c, count: btl.p + (last ? bd.adj : 0), adj: last ? bd.adj : 0, pr: useB ? bpr : null, notes: note });
      if (shp) done++;
    }
    for (var k = 1; k <= bd.ribRows; k++) {
      bdy.rows.push({ n: bd.rows + k, label: (card ? 'Row ' : 'Round ') + (bd.rows + k), edge: true, flat: card, ws: card && (R + bd.rows + k) % 2 === 0, side: card ? (((R + bd.rows + k) % 2 === 0) ? 'WS' : 'RS') : '',
        text: R0.EDGE[i.edge].name.charAt(0).toUpperCase() + R0.EDGE[i.edge].name.slice(1) + ' (' + k + ' of ' + bd.ribRows + '). ' + R0.edgeText(i.edge, card), count: bd.ribSts, consumed: bd.ribSts, notes: k === 1 ? ['edging starts — smaller needle'] : (k === bd.ribRows ? ['then bind off in pattern'] : []) });
    }
    phases.push(bdy);

    /* ---- sleeves ---- */
    var sl = res.sleeve, PS = res.sleeveSts, useS = !!(P && where.sleeves), decSet = {}, d = 0;
    sl.dec.forEach(function (n) { decSet[n] = true; });
    var sRows = [], aSl = aS + half + 1;
    for (var s1 = 1; s1 <= sl.rounds; s1++) {
      var g2 = R + s1, spr = prOf(g2), isD = !!decSet[s1], dA = d + (isD ? 1 : 0);
      var it = piece({ P: P, pat: useS, ws: false, lo: d, hi: PS - d, alo: Math.max(dA + 3, half + 1), ahi: Math.min(PS - dA - 3, half + 1 + S), a: aSl, pr: spr });
      if (isD) {
        // k1, k2tog at the start; ssk, k1 at the end
        it = [it[0], op('k2tog', 2, 1)].concat(it.slice(3, it.length - 3), [op('ssk', 2, 1), it[it.length - 1]]);
      }
      var stl = tally(it, P);
      sRows.push({ n: s1, label: 'Round ' + s1, flat: false, ws: false, side: '', items: it, text: rowText(it, false, P), consumed: stl.c, count: stl.p + (s1 === sl.rounds ? sl.adj : 0),
        adj: s1 === sl.rounds ? sl.adj : 0, pr: useS ? spr : null, notes: isD ? ['decrease round'] : [] });
      if (s1 === sl.rounds && sl.adj) { sRows[sRows.length - 1].text += '. Then ' + (sl.adj > 0 ? 'increase ' + sl.adj : 'decrease ' + (-sl.adj)) + ' st' + (Math.abs(sl.adj) > 1 ? 's' : '') + ' evenly for the cuff'; }
      if (isD) d++;
    }
    for (var k2 = 1; k2 <= sl.ribRows; k2++) sRows.push({ n: sl.rounds + k2, label: 'Round ' + (sl.rounds + k2), edge: true, flat: false, ws: false, side: '',
      text: 'Cuff, ' + R0.EDGE[i.edge].name + ' (' + k2 + ' of ' + sl.ribRows + '). ' + R0.edgeText(i.edge, false), count: sl.ribSts, consumed: sl.ribSts, notes: k2 === 1 ? ['cuff starts — smaller needle'] : (k2 === sl.ribRows ? ['then bind off in pattern'] : []) });
    var pick = 'Put the ' + (S + 2) + ' held sts on the needle; starting at the middle of the underarm, pick up and knit ' + half + ', knit the sleeve sts, pick up and knit ' + half + '; pm for the beginning of the round (' + PS + ' sts).';
    phases.push({ id: 'sleeve1', name: 'Sleeve 1', unit: 'Round', start: pick, rows: sRows });
    phases.push({ id: 'sleeve2', name: 'Sleeve 2', unit: 'Round', start: pick, rows: sRows });

    /* ---- neckband and bands ---- */
    var nbk = res.neckband, nbr = [];
    for (var k3 = 1; k3 <= nbk.rows; k3++) nbr.push({ n: k3, label: (card ? 'Row ' : 'Round ') + k3, edge: true, flat: card, ws: card && k3 % 2 === 0, side: card ? (k3 % 2 ? 'RS' : 'WS') : '',
      text: R0.EDGE[i.edge].name.charAt(0).toUpperCase() + R0.EDGE[i.edge].name.slice(1) + '. ' + R0.edgeText(i.edge, card), count: nbk.pick, consumed: nbk.pick, notes: k3 === nbk.rows ? ['then bind off loosely in pattern'] : [] });
    if (nbr.length) phases.push({ id: 'neck', name: 'Neckband', unit: card ? 'Row' : 'Round', start: 'With the smaller needle and RS facing, pick up and knit about ' + nbk.pick + ' sts around the neck (1 in each cast-on st, about 4 for every 5 rows on the curved front edges)' + (card ? ', from the right front edge to the left' : '') + '.', rows: nbr });
    if (card && res.bands && res.bands.rows) {
      var bb = res.bands, b1 = [], b2 = [];
      for (var k4 = 1; k4 <= bb.rows; k4++) {
        var side = k4 % 2 ? 'RS' : 'WS';
        b1.push({ n: k4, label: 'Row ' + k4, edge: true, flat: true, ws: k4 % 2 === 0, side: side, text: R0.EDGE[i.edge].name + '. ' + R0.edgeText(i.edge, true), count: bb.pick, consumed: bb.pick, notes: k4 === bb.rows ? ['then bind off in pattern'] : [] });
        var hole = k4 === bb.holeRow;
        b2.push({ n: k4, label: 'Row ' + k4, edge: true, flat: true, ws: k4 % 2 === 0, side: side, text: hole ? 'Buttonhole row: work in ' + R0.EDGE[i.edge].name + ', making a buttonhole (yo, k2tog) at sts ' + bb.holes.join(', ') + '.' : R0.EDGE[i.edge].name + '. ' + R0.edgeText(i.edge, true), count: bb.pick, consumed: bb.pick, notes: hole ? [bb.buttons + ' buttonholes'] : (k4 === bb.rows ? ['then bind off in pattern'] : []) });
      }
      phases.push({ id: 'band1', name: 'Button band', unit: 'Row', start: 'Left front: with RS facing, pick up and knit ' + bb.pick + ' sts along the front edge, including the neckband.', rows: b1 });
      phases.push({ id: 'band2', name: 'Buttonhole band', unit: 'Row', start: 'Right front: pick up ' + bb.pick + ' sts the same way.', rows: b2 });
    }
    return { phases: phases, P: P, where: where, anchors: { F: aF, B: aB, S: aS } };
  }

  /* side shaping at the two side markers. seq: items in working order with {t:'side'} markers */
  function shapeAtSides(seq, dir, ws) {
    var out = seq.slice();
    for (var j = out.length - 1; j >= 0; j--) {
      if (out[j].t !== 'side') continue;
      if (dir > 0) {
        // ... M1R, k1, sm, k1, M1L ...
        out.splice(j + 2, 0, op(ws ? 'M1LP' : 'M1L', 0, 1));
        out.splice(j - 1, 0, op(ws ? 'M1RP' : 'M1R', 0, 1));
      } else {
        // ... k2tog, k1, sm, k1, ssk ...
        out.splice(j + 2, 2, op(ws ? 'ssp' : 'ssk', 2, 1));
        out.splice(j - 3, 2, op(ws ? 'p2tog' : 'k2tog', 2, 1));
        j -= 2;
      }
    }
    return out;
  }

  /* cells of one row for drawing, in working order: {s, y, w} ; markers {m:1} */
  function rowCells(row, P) {
    var out = [];
    (row.items || []).forEach(function (it) {
      if (it.t === 'st') out.push({ s: it.b === 'p' ? 'p' : 'k', rag: !!it.rag, ua: !!it.ua });
      else if (it.t === 'tile') {
        var cells = P.doc.rows[it.r].slice().reverse();     // working order on RS: from the right
        cells.forEach(function (c) { out.push({ s: c.s, y: c.y, tile: true }); });
      } else if (it.t === 'sm') out.push({ m: 1 });
      else if (it.t === 'op') out.push({ s: it.s, op: true });
    });
    return out;
  }

  function plainText(res, G) {
    var L = [];
    G.phases.forEach(function (ph) {
      L.push(ph.name.toUpperCase());
      if (ph.start) L.push(ph.start);
      ph.rows.forEach(function (r) { L.push(r.label + (r.side ? ' (' + r.side + ')' : '') + ': ' + r.text + (r.count ? ' [' + r.count + ' sts]' : '')); });
      L.push('');
    });
    return L.join('\n');
  }

  return { use: use, prep: prep, minPeriod: minPeriod, chartRowText: chartRowText, build: build, rowText: rowText, rowCells: rowCells, tally: tally, plainText: plainText };
})();
if (typeof module !== 'undefined') module.exports = Gen;
/*GEN-END*/
