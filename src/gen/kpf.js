/*KPF-START*/
/* Knit pattern file (KPF v1): every row of a top-down raglan, stitch by stitch, for the Knitwear Designer to knit up.
   Stitch strings are run-length coded, in chart order: left to right as seen from the right side.
   Symbols: k knit, p purl, o yarn over, / k2tog (right-leaning), \ ssk (left-leaning), ^ centred double decrease,
   b bobble, m make-one (new stitch), c cast-on stitch, r raglan stitch, u underarm stitch. */
var KPF = (function () {
  'use strict';
  var SYM = { k: 'k', p: 'p', yo: 'o', k2tog: '/', ssk: '\\', cdd: '^', k3tog: '/', sssk: '\\', p2tog: '/', bobble: 'b', tbl: 'k', sl: 'k', m1l: 'm', m1r: 'm' };
  function rle(a) {
    var out = '', i = 0;
    while (i < a.length) { var c = a[i], n = 0; while (i < a.length && a[i] === c) { n++; i++; } out += (n > 1 ? n : '') + c; }
    return out;
  }
  function unrle(s) {
    var out = [], m, re = /(\d*)(\D)/g;
    while ((m = re.exec(s))) { var n = m[1] ? +m[1] : 1; for (var i = 0; i < n; i++) out.push(m[2]); }
    return out;
  }
  /* one planner chart cell → the stitch it leaves on the needle (null = none) */
  function cellSym(c) {
    if (c.t === 'none') return null;
    if (c.t === 'st') { if (c.sym === 'tog') return null; return SYM[c.sym] || 'k'; }
    if (c.t === 'rag') return 'r';
    if (c.t === 'ua') return 'u';
    if (c.t === 'co') return 'c';
    if (c.t === 'm1') return /P$/.test(c.m || '') ? 'p' : 'm';
    return 'k';
  }
  /* the cells of each segment of a planner chart row, in RS working order */
  function segCells(chart, row) {
    return chart.segs.map(function (sg) { var a = []; for (var i = sg.start; i < sg.end; i++) { var s = cellSym(row.cells[i]); if (s) a.push(s); } return a; });
  }
  /* chart order (left → right from the RS) = RS working order reversed */
  function co(a) { return rle(a.slice().reverse()); }

  /* the shirt planner (Calc of the Raglan Shirt Planner) → KPF */
  function fromShirt(Calc, res, opt) {
    opt = opt || {};
    var txt = function (ph, n) { try { var l = Calc.rowLine(res, ph, n); return typeof l === 'string' ? l : (l && l.text) || ''; } catch (e) { return ''; } };
    var i = res.inp, R = res.yoke.rows, g = res.gauge, T = res.table, cast = res.castOn;
    var out = { kpf: 1, name: opt.name || 'Lace raglan shirt', from: 'Raglan Shirt Planner', style: 'cardigan', neckMode: 'front',
      gauge: { sts: g.lst10, rows: g.lrow10 },
      form: { bust: i.bust, underbust: i.shapeOn ? i.underbust : 0, waist: i.shapeOn ? i.waist : 0, hip: i.shapeOn ? i.hip : 0, upperArm: i.upperArm },
      cast: { fR: cast.front, sR: cast.sleeve, back: cast.back, sL: cast.sleeve, fL: cast.front },
      Rn: res.neck && res.neck.on ? res.neck.done : 0, cf: res.neck && res.neck.on ? 2 * res.neck.cf : 0,
      neckCm: res.neckline ? res.neckline.totalCm : i.neck, u: res.body.ua, bandSts: Math.round(i.band * g.st),
      yoke: [], body: [], sleeve: [], shape: [], neckband: null, sleeveDec: [], edge: 'none' };
    for (var n = 1; n <= R; n++) {
      var ch = Calc.pieceChart(res, 'yoke', [n]), sc = segCells(ch, ch.rows[0]), t = T[n - 1];
      // segments: frontR, R1, sleeveR, R2, back, R3, sleeveL, R4, frontL
      out.yoke.push({ r: n, ws: !t.rs, flat: true, neck: !!t.neck, body: !!(t.b || t.f), sleeve: !!(t.sb || t.sf),
        co: t.cfR ? { n: res.neck.cf, side: 'fR' } : t.cfL ? { n: res.neck.cf, side: 'fL' } : null,
        c: { fR: t.frontR, sR: t.sleeve, back: t.back, sL: t.sleeve, fL: t.frontL }, total: t.total,
        k: { fR: co(sc[0]), sR: co(sc[1].concat(sc[2], sc[3])), back: co(sc[4]), sL: co(sc[5].concat(sc[6], sc[7])), fL: co(sc[8]) }, t: txt('yoke', n) });
    }
    var NB = Calc.phaseLength(res, 'body');
    for (n = 1; n <= NB; n++) {
      var cb = Calc.pieceChart(res, 'body', [n]), sb = segCells(cb, cb.rows[0]);
      // segments: frontR, side panel (right), back, side panel (left), frontL
      out.body.push({ r: n, ws: !cb.rows[0].rs, k: { fR: co(sb[0]), uR: co(sb[1]), back: co(sb[2]), uL: co(sb[3]), fL: co(sb[4]) }, total: sb.reduce(function (s, a) { return s + a.length; }, 0), t: txt('body', n) });
    }
    if (res.shape && res.shape.on) res.shape.list.forEach(function (r) { out.shape.push([r, res.shape.rows[r]]); });
    var NS = Calc.phaseLength(res, 'sleeve1');
    for (n = 1; n <= NS; n++) {
      var cs = Calc.pieceChart(res, 'sleeve1', [n]), ss = segCells(cs, cs.rows[0]);
      // segments in working order from the middle of the underarm: underarm half, raglan, sleeve, raglan, underarm half
      var all = [].concat(ss[0], ss[1], ss[2], ss[3], ss[4]);
      out.sleeve.push({ r: n, k: co(all), first: ss[0].length, top: ss[1].length + ss[2].length + ss[3].length, total: all.length, t: txt('sleeve1', n) });
    }
    var col = res.collar;
    if (col) {
      var rows = [];
      for (n = 1; n <= col.rows; n++) { var dn = 0; (col.decRows || []).forEach(function (q, j) { if (q < n) dn += col.perRow[j]; }); rows.push({ r: n, ws: n % 2 === 0, k: (col.pickUp - dn) + 'k', t: (col.decRows || []).indexOf(n) >= 0 ? 'Decrease ' + col.perRow[(col.decRows || []).indexOf(n)] + ' sts evenly.' : '' }); }
      out.neckband = { pick: col.pickUp, rows: rows, name: 'Mandarin collar' };
    }
    return out;
  }


  /* a generated design (Rag + Gen of the next app) → KPF */
  function fromGen(Rag, res, G, opt) {
    opt = opt || {};
    var i = res.inp, P = G.P, card = res.card, u = res.u;
    function cellCh(c) { if (!c || c.s === 'none') return null; var m = { yo: 'o', k2tog: '/', ssk: '\\', cdd: '^', k3tog: '/', sssk: '\\', p2tog: '/', bobble: 'b', m1l: 'm', m1r: 'm', p: 'p' }; return m[c.s] || 'k'; }
    function itemChars(it, ws) {
      if (it.t === 'st') return [it.rag ? 'r' : it.ua ? 'u' : (it.b === 'p' ? 'p' : 'k')];
      if (it.t === 'tile') { var cells = P.doc.rows[it.r].map(cellCh).filter(Boolean); return ws ? cells : cells.slice().reverse(); }
      if (it.t === 'op') {
        if (/^M1/.test(it.s)) return ['m'];
        if (/k2tog|p2tog/.test(it.s)) return ['/'];
        if (/ssk|ssp/.test(it.s)) return ['\\'];
        var n = it.p || 0, a = []; for (var q = 0; q < n; q++) a.push('c'); return a;
      }
      return [];
    }
    function rib(n, row) {
      var a = [], e = i.edge;
      for (var q = 0; q < n; q++) a.push(e === '1x1' ? (q % 2 ? 'p' : 'k') : e === '2x2' ? (q % 4 < 2 ? 'k' : 'p') : e === 'garter' ? (row % 2 ? 'k' : 'p') : 'k');
      return a;
    }
    var out = { kpf: 1, name: opt.name || i.name || 'Raglan', from: 'Raglan Shirt Planner · next', style: card ? 'cardigan' : 'pullover', neckMode: res.mode,
      gauge: { sts: i.stsG, rows: i.rowsG }, edge: i.edge,
      form: { bust: i.bust, hip: i.hip, upperArm: i.upperArm, cuff: i.cuff, underbust: i.underbust || 0, waist: i.waist || 0, shoulderW: i.shoulderW || 0 },
      cast: res.cast, Rn: res.Rn || 0, cf: res.cf || 0, neckCm: res.plan.neckCm, u: u, bandSts: card ? res.bandSts : 0,
      yoke: [], body: [], sleeve: [], shape: res.body.shape.map(function (r) { return [r, res.body.dir]; }), sleeveDec: res.sleeve.dec.slice(), neckband: null };
    var yk = G.phases[0].rows.filter(function (r) { return !r.sr; });
    yk.forEach(function (row, k) {
      var rec = res.rows[k], parts = [[]];
      row.items.forEach(function (it) {
        if (it.t === 'sm') { parts.push([]); return; }
        if (it.t === 'op' && rec.co && rec.co.side === 'join' && /^cast on/.test(it.s)) {
          // the centre-front cast-on closes the neck: its first part belongs to the right front (worked first next round)
          var h = rec.co.half, q;
          for (q = 0; q < rec.co.n - h; q++) parts[parts.length - 1].push('c');
          for (q = 0; q < h; q++) parts[0].unshift('c');
          return;
        }
        parts[parts.length - 1] = parts[parts.length - 1].concat(itemChars(it, row.ws));
      });
      // RS: fR | R1 | sR | R2 | back | R3 | sL | R4 | fL ; WS: the same, worked from fL
      if (row.ws) parts.reverse();
      var ch = function (a) { return row.ws ? a.slice().reverse() : a; };   // parts now in RS order; each in working order
      var seg = parts.map(ch);
      var rev = function (a) { return a.slice().reverse(); };
      out.yoke.push({ r: k + 1, ws: row.ws, flat: rec.flat, neck: !!rec.neck, body: !!rec.body, sleeve: !!rec.sleeve, co: rec.co, c: rec.c, total: rec.total, t: row.label + (row.side ? ' (' + row.side + ')' : '') + ': ' + row.text,
        k: { fR: rle(rev(seg[0])), sR: rle(rev(seg[1].concat(seg[2], seg[3]))), back: rle(rev(seg[4])), sL: rle(rev(seg[5].concat(seg[6], seg[7]))), fL: rle(rev(seg[8])) } });
    });
    var bd = G.phases[1], lastK = null;
    bd.rows.forEach(function (row) {
      var R5 = [[], [], [], [], []];
      if (row.items) {
        var m = 0, seenBack = false, cur = 0;
        var items = row.ws ? row.items.slice().reverse() : row.items;   // RS order
        items.forEach(function (it) {
          if (it.t === 'sm') { m++; return; }
          var reg;
          if (it.t === 'st' && it.ua) reg = m === 0 ? 1 : m === 1 ? (seenBack ? 3 : 1) : 3;
          else if (it.t === 'op') reg = cur;
          else { reg = m === 0 ? 0 : m === 1 ? 2 : 4; if (reg === 2) seenBack = true; }
          cur = reg;
          var c = itemChars(it, false); R5[reg] = R5[reg].concat(c);
        });
        R5 = R5.map(function (a) { return a.slice().reverse(); });
        lastK = R5.map(function (a) { return a.length; });
      } else {
        var tot = row.count, sz = lastK || [1, 0, 1, 0, 1], sum = sz.reduce(function (a, b) { return a + b; }, 0), acc = 0;
        R5 = sz.map(function (n, q) { var take = q === 4 ? tot - acc : Math.round(tot * n / sum); acc += take; return rib(take, row.n); });
      }
      var total = R5.reduce(function (a, b) { return a + b.length; }, 0);
      out.body.push({ r: row.n, ws: !!row.ws, e: !!row.edge, total: total, t: row.label + ': ' + row.text, k: { fR: rle(R5[0]), uR: rle(R5[1]), back: rle(R5[2]), uL: rle(R5[3]), fL: rle(R5[4]) } });
    });
    var sl = G.phases.filter(function (p) { return p.id === 'sleeve1'; })[0], S2 = res.end.sR + 2;
    sl.rows.forEach(function (row) {
      var a = [];
      if (row.items) row.items.forEach(function (it) { a = a.concat(itemChars(it, false)); });
      else a = rib(row.count, row.n);
      var T = a.length, ua = Math.max(0, T - S2), top = T - ua;
      out.sleeve.push({ r: row.n, e: !!row.edge, k: rle(a.slice().reverse()), first: Math.ceil(ua / 2), top: top, total: T, t: row.label + ': ' + row.text });
    });
    var nb = G.phases.filter(function (p) { return p.id === 'neck'; })[0];
    if (nb) out.neckband = { pick: res.neckband.pick, name: 'Neckband', rows: nb.rows.map(function (row) { return { r: row.n, k: rle(rib(res.neckband.pick, row.n)), t: row.text }; }) };
    return out;
  }

  /* check a KPF: every row's stitches against its stated total */
  function check(P) {
    var bad = [];
    P.yoke.forEach(function (row) { var n = 0; for (var s in row.k) n += unrle(row.k[s]).length; if (n !== row.total + 0) bad.push('yoke row ' + row.r + ': ' + n + ' vs ' + row.total); for (var q in row.c) { var w = unrle(row.k[q]).length - (q === 'sR' || q === 'sL' ? 2 : 0); if (w !== row.c[q]) bad.push('yoke row ' + row.r + ' ' + q + ': ' + w + ' vs ' + row.c[q]); } });
    P.body.forEach(function (row) { var n = 0; for (var s in row.k) n += unrle(row.k[s]).length; if (n !== row.total) bad.push('body row ' + row.r); });
    P.sleeve.forEach(function (row) { if (unrle(row.k).length !== row.total) bad.push('sleeve round ' + row.r); });
    return bad;
  }
  return { rle: rle, unrle: unrle, fromShirt: fromShirt, fromGen: fromGen, check: check };
})();
if (typeof module !== 'undefined') module.exports = KPF;
/*KPF-END*/
