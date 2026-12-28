/*RAG-START*/
var Rag = (function () {
  'use strict';
  // [sts, rows] per 10 cm. Stitches: midpoint of the Craft Yarn Council knit gauge range for the category [CYC-W].
  // Rows: stitches x 1.35, the typical stockinette row/stitch ratio of published gauges [ROWS].
  var YARN = { lace: [36, 49], superfine: [30, 40], fine: [24, 32], light: [22, 30], medium: [18, 24], bulky: [13, 18], superbulky: [9, 12] };
  var YARN_OLD = { fingering: 'superfine', sport: 'fine', dk: 'light', worsted: 'medium', aran: 'medium' };
  // [chest ease, upper-arm ease] cm. Chest: Craft Yarn Council fit chart [CYC-E] (very close -5 to -10, close 0,
  // classic +5 to +10, loose +10 to +15, oversized +15 and up; midpoints used). Arm: about 5 cm for a classic fit
  // [SM-EASE], scaling with the chest ease at roughly half of it [ALMA].
  var FIT = { veryclose: [-5, 0], close: [0, 2.5], classic: [7.5, 5], loose: [12.5, 6.5], oversized: [20, 10] };
  var FIT_OLD = { relaxed: 'loose' };
  // Craft Yarn Council women's chart: bust midpoint (cm) -> armhole depth midpoint (cm) [CYC-W-SIZE]
  var CYC_ARM = [[73.5, 16], [83.5, 17], [94, 18.25], [104, 19.75], [114.25, 21], [124.5, 22.25], [134.5, 23.5], [144.5, 24.75], [155, 26]];
  function cycArmhole(bust) {
    var t = CYC_ARM, j;
    if (bust <= t[0][0]) return t[0][1] + (bust - t[0][0]) * (t[1][1] - t[0][1]) / (t[1][0] - t[0][0]);
    for (j = 1; j < t.length; j++) if (bust <= t[j][0]) return t[j - 1][1] + (bust - t[j - 1][0]) * (t[j][1] - t[j - 1][1]) / (t[j][0] - t[j - 1][0]);
    j = t.length - 1; return t[j][1] + (bust - t[j][0]) * (t[j][1] - t[j - 1][1]) / (t[j][0] - t[j - 1][0]);
  }
  var EDGE = {
    '1x1': { m: 2, name: '1×1 rib' },
    '2x2': { m: 4, name: '2×2 rib' },
    garter: { m: 1, name: 'garter stitch' },
    rolled: { m: 1, name: 'rolled stockinette' }
  };

  // Sources behind the rules above; BIBLIOGRAPHY.md has the full entries.
  var SOURCES = [
    ['CYC-E', 'Ease presets', 'Craft Yarn Council, Standard Body Measurements/Sizing: fit and ease chart', 'https://craftyarncouncil.com/standards/body-sizing'],
    ['CYC-W-SIZE', 'Automatic raglan depth (armhole part)', 'Craft Yarn Council, Woman Size Charts', 'https://craftyarncouncil.com/standards/woman-size'],
    ['CYC-W', 'Yarn-weight gauges', 'Craft Yarn Council, Standard Yarn Weight System', 'https://craftyarncouncil.com/standards/yarn-weight-system'],
    ['EPS', 'Neck 40%, underarm 8%, arm 33%, wrist 20% of chest sts', 'Elizabeth Zimmermann\'s Percentage System, as summarised by Knit Picks and KnitCalcs', 'https://tutorials.knitpicks.com/percentage-system/'],
    ['TENDYKE', 'Underarm range, 7–10 in raglan depth, fast increases at the neck', 'Kristen TenDyke, How I design a top-down raglan pullover (2013)', 'https://kristentendyke.blogspot.com/2013/06/how-i-design-top-down-raglan-pullover.html'],
    ['AIMEE', 'Raglan depth = armhole + shoulder drop + ease; half the sleeve top counts', 'Aimee Sher, Raglan depth vs armhole depth', 'https://aimeeshermakes.com/blogs/craft/raglan-lengths-fit-knitting'],
    ['SM-NECK', 'Half the sleeve top adds to the front neck depth', 'Sister Mountain, How to Shape Top-Down Necklines', 'https://clare-mountain-lphc.squarespace.com/blog/top-down-necklines'],
    ['SM-EASE', 'About 5 cm upper-arm ease', 'Sister Mountain, How to Use Ease When Designing Knitting Patterns', 'https://clare-mountain-lphc.squarespace.com/blog/ease-knitting-pattern-design'],
    ['ALMA', 'Sleeve ease about half the chest ease', 'Alma Sweater pattern page, Ravelry', 'https://www.ravelry.com/patterns/library/alma-sweater-3'],
    ['KNITOUTLINES', 'Stop increasing, then work even to the underarm', 'Knit Outlines, Top-Down Design Tutorial 9: Figuring the Raglan Yoke (2010)', 'https://knitoutlines.blogspot.com/2010/04/top-down-design-tutorial-9-figuring.html'],
    ['INTERWEAVE', 'Pick up 1 per st on horizontal edges, 3 per 4 rows on vertical edges', 'Interweave, How to Pick Up Stitches for a Neckband', 'https://interweave.com/article/knitting/how-to-pick-up-neckband-stitches'],
    ['WIKI-PU', '3 sts for every 4 rows', 'Wikipedia, Pick up stitches (knitting)', 'https://en.wikipedia.org/wiki/Pick_up_stitches_(knitting)'],
    ['ODC', '4 sts for every 5 rows on a curve', 'Our Daily Craft, how to pick up stitches', 'https://www.ourdailycraft.com/?p=12377'],
    ['ROWS', 'Rows ≈ 1.35 × stitches for the yarn presets', 'Published gauges: Quince & Co (18 × 24), Kelbourne Woolens (20 × 26), TenDyke (5 × 7 per in)', 'https://quinceandco.com/blogs/news/techniques-picking-up-stitches'],
    ['HEMPTIQUE', 'Yarn from a swatch: yarn the swatch used, scaled up', 'Hemptique, Knitting Yarn Calculator', 'https://hemptique.com/pages/knitting-yarn-calculator'],
    ['ASTM-D7878', 'Body-shape chart values for the dress form', 'ASTM D7878, body measurements for women (petite)', 'https://www.astm.org/d7878_d7878m-13.html'],
    ['HYLC', 'How the knit stretches, shears and bends in 3D', 'Sperl, Narain & Wojtan, Homogenized Yarn-Level Cloth (SIGGRAPH 2020)', 'https://visualcomputing.ist.ac.at/publications/2020/HYLC/'],
    ['TMP', 'Cloth solver: many small substeps', 'Müller, Ten Minute Physics (cloth)', 'https://matthias-research.github.io/pages/tenMinutePhysics/']
  ];
  var SEC = ['fR', 'sR', 'back', 'sL', 'fL'];
  var SEC_NAME = { fR: 'right front', sR: 'right sleeve', back: 'back', sL: 'left sleeve', fL: 'left front' };

  function defaults() {
    return {
      v: 2, name: 'Sample raglan', style: 'pullover', units: 'cm', yarn: 'light',
      stsG: 22, rowsG: 30, fit: 'classic', bustEase: 7.5, armEase: 5, cuffEase: 2,
      neck: 0, bust: 92, hip: 0, upperArm: 30, cuff: 17, bodyLen: 38, sleeveLen: 45, yokeDepth: 0,
      neckMode: 'front', neckDrop: 6, srRaise: 2.5,
      edge: '1x1', hemCm: 5, cuffCm: 5, neckbandCm: 2.5, bandCm: 2.5, mPerBall: 0, swSts: 0, swRows: 0, swM: 0,
      // body shape for the 3D form only (0 = from the size charts)
      underbust: 0, waist: 0, highHip: 0, hipBody: 0, neckBase: 0, shoulderW: 0, shoulderSlope: 0, bpSep: 0, napeWaist: 0, neckBp: 0, waistHip: 0
    };
  }
  var LIM = {
    stsG: [8, 50], rowsG: [10, 70], bustEase: [-10, 60], armEase: [-5, 30], cuffEase: [-5, 20],
    neck: [0, 90], bust: [40, 200], hip: [0, 220], upperArm: [12, 70], cuff: [8, 60],
    bodyLen: [5, 90], sleeveLen: [0, 80], yokeDepth: [0, 45], neckDrop: [0, 20], srRaise: [0, 8],
    hemCm: [0, 20], cuffCm: [0, 20], neckbandCm: [0, 15], bandCm: [0, 10], mPerBall: [0, 3000], swSts: [0, 400], swRows: [0, 400], swM: [0, 500],
    underbust: [0, 200], waist: [0, 200], highHip: [0, 220], hipBody: [0, 220], neckBase: [0, 60], shoulderW: [0, 70], shoulderSlope: [0, 40], bpSep: [0, 40], napeWaist: [0, 70], neckBp: [0, 50], waistHip: [0, 40]
  };
  function sanitize(o) {
    var d = defaults(), r = {};
    o = o && typeof o === 'object' ? o : {};
    for (var k in d) {
      var v = o[k];
      if (typeof d[k] === 'number') {
        v = +v; if (v === null || !isFinite(v)) v = d[k];
        var l = LIM[k]; if (l) v = Math.min(l[1], Math.max(l[0], v));
      } else if (typeof v !== 'string') v = d[k];
      r[k] = v;
    }
    if (r.style !== 'cardigan') r.style = 'pullover';
    if (['front', 'shortrows', 'none'].indexOf(r.neckMode) < 0) r.neckMode = 'front';
    if (!EDGE[r.edge]) r.edge = d.edge;
    if (r.units !== 'in') r.units = 'cm';
    if (YARN_OLD[r.yarn]) r.yarn = YARN_OLD[r.yarn];
    if (!YARN[r.yarn] && r.yarn !== 'custom') r.yarn = 'custom';
    if (FIT_OLD[r.fit]) r.fit = FIT_OLD[r.fit];
    if (!FIT[r.fit] && r.fit !== 'custom') r.fit = 'custom';
    if (r.neck > 0 && r.neck < 25) r.neck = 25;
    r.name = String(r.name).slice(0, 60) || d.name;
    if (r.bodyLen <= r.hemCm) r.hemCm = Math.max(0, r.bodyLen - 1);
    if (r.sleeveLen < r.cuffCm) r.cuffCm = r.sleeveLen;
    return r;
  }

  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function even(x) { return 2 * Math.round(x / 2); }
  function oddUp(x) { x = Math.round(x); return x % 2 ? x : x + 1; }
  // pick n of the slots, spread evenly, first and last parts both covered
  function spread(n, slots) {
    var L = slots.length, out = [];
    if (n <= 0) return out;
    if (n >= L) return slots.slice();
    for (var j = 0; j < L; j++) if (Math.floor((j + 1) * n / L) > Math.floor(j * n / L)) out.push(slots[j]);
    return out;
  }
  // n increase rows among rows 1..R. Every RS row first, from the neck down; when more are needed, extra
  // increases go on the even rows nearest the neck (fast shaping at the neck, every other row at the underarm)
  // [TENDYKE]. A stream that needs fewer increases stops early and the rest is worked even to the
  // underarm [KNITOUTLINES].
  function schedule(n, R) {
    var odd = [], ev = [];
    for (var r = 1; r <= R; r++) (r % 2 ? odd : ev).push(r);
    var pick = n <= odd.length ? odd.slice(0, n) : odd.concat(ev.slice(0, n - odd.length));
    var s = {}; pick.forEach(function (r) { s[r] = true; });
    return s;
  }
  // evenly spaced rows between a and b (inclusive); rsOnly → odd rows
  function evenRows(m, a, b, rsOnly) {
    var slots = [];
    for (var r = a; r <= b; r++) if (!rsOnly || r % 2) slots.push(r);
    if (m <= 0 || !slots.length) return [];
    if (m >= slots.length) return slots;
    if (m === 1) return [slots[Math.floor(slots.length / 2)]];
    var out = [];
    for (var j = 0; j < m; j++) out.push(slots[Math.round(j * (slots.length - 1) / (m - 1))]);
    return out;
  }
  // smallest change a so that n + a fits the edging; flat edgings get symmetric ends
  function ribAdjust(n, edge, flat) {
    var m = EDGE[edge].m;
    if (m === 1) return 0;
    var ok = function (x) { return flat ? (m === 2 ? x % 2 === 1 : x % 4 === 2) : x % m === 0; };
    for (var d = 0; d < 8; d++) { if (ok(n - d)) return -d; if (ok(n + d)) return d; }
    return 0;
  }

  function plan(i, B0, S0, ctx) {
    var G = ctx.G, RG = ctx.RG, R = ctx.R, card = ctx.card, mode = ctx.mode, band = ctx.bandSts;
    var u = ctx.u0, nb, ns, guard = 0;
    for (;;) {
      nb = Math.max(0, Math.round((ctx.tBody / 2 - u - B0) / 2));
      ns = Math.max(0, Math.round((ctx.tArm - u - 2 - S0) / 2));
      if ((nb <= R && ns <= R) || u + 2 > ctx.uMax || guard++ > 60) break;
      u += 2;
    }
    var p = { B0: B0, S0: S0, u: u, nb: nb, ns: ns, uRaised: u !== ctx.u0 };
    var bodyS = schedule(Math.min(nb, R), R), slvS = schedule(Math.min(ns, R), R);
    p.over = Math.max(nb - R, ns - R, 0);
    var Rn = mode === 'front' ? ctx.Rn : 0;
    var f0R, f0L;
    if (mode === 'front') { f0R = f0L = 1; }
    else { var F0 = Math.max(2, B0 - band); f0R = Math.floor(F0 / 2); f0L = F0 - f0R; }
    var c = { fR: f0R, sR: S0, back: B0, sL: S0, fL: f0L };
    var tot = function (o) { return o.fR + o.sR + o.back + o.sL + o.fL + 4; };
    var rows = [], cast = { fR: f0R, sR: S0, back: B0, sL: S0, fL: f0L }, cf = 0, cfOk = true;
    p.castOn = tot(c);
    // CF cast-on (front mode): needs back at row Rn
    if (mode === 'front') {
      var bk = B0, fr = f0R + f0L;
      for (var q = 1; q <= Rn; q++) { if (bodyS[q]) { bk += 2; fr += 2; } if (q % 2) fr += 2; }
      cf = bk - fr - band;
      if (cf < (card ? 0 : 1)) cfOk = false;
    }
    for (var r = 1; r <= R; r++) {
      var flat = card || (mode === 'front' && r <= Rn);
      var rec = { r: r, flat: flat, ws: flat && r % 2 === 0, body: !!bodyS[r], sleeve: !!slvS[r], neck: mode === 'front' && r <= Rn && r % 2 === 1, co: null };
      if (rec.body) { c.back += 2; c.fR += 1; c.fL += 1; }
      if (rec.sleeve) { c.sR += 2; c.sL += 2; }
      if (rec.neck) { c.fR += 1; c.fL += 1; }
      if (mode === 'front' && cf > 0) {
        if (card) {
          var cR = Math.floor(cf / 2);
          if (r === Rn - 1 && cR > 0) { c.fR += cR; rec.co = { n: cR, side: 'fR' }; }
          if (r === Rn) { c.fL += cf - cR; rec.co = { n: cf - cR, side: 'fL' }; }
        } else if (r === Rn) {
          var h = Math.floor(cf / 2); c.fR += cf - h; c.fL += h; rec.co = { n: cf, side: 'join', half: cf - h };
        }
      }
      rec.c = { fR: c.fR, sR: c.sR, back: c.back, sL: c.sL, fL: c.fL };
      rec.total = tot(c);
      rows.push(rec);
    }
    p.rows = rows; p.cast = cast; p.cf = cf; p.cfOk = cfOk; p.end = rows[rows.length - 1].c;
    // neckline estimate (cm, before the neckband)
    if (mode === 'front') {
      var k = (Rn + 1) / 2;
      p.neckCm = (B0 + 2 * S0 + 4 + f0R + f0L) / G + 2 * Math.hypot(Rn / RG, k / G) + (cf + band) / G;
    } else p.neckCm = (B0 + 2 * S0 + 4 + f0R + f0L + band) / G;
    return p;
  }

  function compute(inp) {
    var i = sanitize(inp), G = i.stsG / 10, RG = i.rowsG / 10, W = [];
    var card = i.style === 'cardigan';
    var finBust = i.bust + i.bustEase, finArm = i.upperArm + i.armEase;
    var bandSts = card ? Math.round(i.bandCm * G) : 0;
    // neck opening: the knitter's number, or 40% of the finished chest (Zimmermann's percentage system) [EPS]
    var neckT = i.neck > 0 ? i.neck : Math.round(0.4 * finBust * 2) / 2;
    var N = neckT * G;
    var mode = i.neckMode;
    if (mode === 'front' && i.neckDrop < 1) mode = 'none';
    var S0g = mode === 'front' ? Math.max(1, Math.round(N * 0.11)) : Math.max(1, Math.round((N - 4) * 0.17));
    var halfSl = S0g / G / 2; // half the sleeve top adds to the depth at the neck [AIMEE] [SM-NECK]
    // raglan depth = armhole depth (CYC chart, from the body bust) + shoulder drop 4.1 cm + 2.5 cm wearing ease
    // [CYC-W-SIZE] [AIMEE], kept inside the 7-10 in (17.8-25.4 cm) armholes Tendyke aims for [TENDYKE]
    var depthAuto = Math.round(clamp(cycArmhole(i.bust) + 4.1 + 2.5, Math.min(17.8, cycArmhole(i.bust) + 2.5), 25.4) * 2) / 2;
    var depthT = i.yokeDepth > 0 ? i.yokeDepth : depthAuto;
    var yokeCm = Math.max(4, depthT - halfSl);
    var R = Math.max(8, even(yokeCm * RG));
    var Rn = 0;
    if (mode === 'front') {
      Rn = Math.max(3, oddUp(Math.max(0, i.neckDrop - halfSl) * RG));
      if (Rn > R - 4) { Rn = (R - 4) % 2 ? R - 4 : R - 5; W.push({ id: 'drop', t: 'The front neck drop is nearly as deep as the yoke; it was cut to ' + (Rn / RG).toFixed(1) + ' cm.' }); }
    }
    var ctx = { G: G, RG: RG, R: R, card: card, mode: mode, bandSts: bandSts, Rn: Rn,
      tBody: finBust * G, tArm: finArm * G,
      // underarm cast-on: 8% of the chest stitches (Zimmermann) [EPS], within Tendyke's 0.5-3 in [TENDYKE]
      u0: Math.max(2, even(clamp(finBust * 0.08, 1.3, 7.6) * G)) };
    ctx.uMax = Math.max(ctx.u0, even(0.1 * finBust * G));
    var best = null, deepened = false;
    for (var tries = 0; tries < 40; tries++) {
      best = search();
      var tight = best && (best.uRaised || best.over > 0);
      if (!tight || i.yokeDepth > 0 || R >= 30 * RG) break;
      R += 2; ctx.R = R; deepened = true;
    }
    if (deepened) W.push({ id: 'deep', t: 'The yoke was made ' + (R / RG).toFixed(1) + ' cm deep so the increases fit.' });
    function search() {
    var best = null, mode = ctx.mode;
    if (mode === 'front') {
      var S0f = Math.max(1, Math.round(N * 0.11));
      for (var B0 = 2; B0 <= Math.round(N); B0++) {
        var pf = plan(i, B0, S0f, ctx);
        if (!pf.cfOk) continue;
        if (!best || Math.abs(pf.neckCm - neckT) < Math.abs(best.neckCm - neckT)) best = pf;
      }
      if (!best) {
        mode = ctx.mode = 'none';
        if (!W.some(function (w) { return w.id === 'front'; })) W.push({ id: 'front', t: 'The neck is too small for front neck shaping at this drop, so the front is cast on straight.' });
      }
    }
    if (!best) {
      var S0 = Math.max(1, Math.round((N - 4) * 0.17));
      var B0n = Math.max(2, Math.round((N - 4 - 2 * S0) / 2));
      best = plan(i, B0n, S0, ctx);
    }
    return best;
    }
    mode = ctx.mode;
    var p = best, res = { inp: i, G: G, RG: RG, card: card, mode: mode, R: R, Rn: mode === 'front' ? Rn : 0,
      yokeCm: R / RG, depthAuto: i.yokeDepth > 0 ? null : depthAuto, neckT: neckT, neckAuto: !(i.neck > 0), bandSts: bandSts, warnings: W, plan: p,
      castOn: p.castOn, cast: p.cast, rows: p.rows, end: p.end, u: p.u, cf: p.cf };
    if (p.uRaised) W.push({ id: 'ua', t: 'The yoke is too shallow for all the increases, so the underarm cast-on was raised to ' + p.u + ' sts (' + (p.u / G).toFixed(1) + ' cm). A deeper yoke keeps it smaller.' });
    if (p.over > 0) W.push({ id: 'over', t: 'Still ' + p.over + ' increases short: make the yoke deeper or the fit closer.' });
    if (Math.abs(p.neckCm - neckT) > Math.max(2, neckT * 0.06)) W.push({ id: 'neck', t: 'The neckline comes out at about ' + p.neckCm.toFixed(1) + ' cm instead of ' + neckT + ' cm.' });
    res.raglanCm = res.yokeCm + p.S0 / G / 2;
    var K = finBust * G;
    // Zimmermann's percentages of the chest stitches K, for comparison [EPS]
    res.eps = { neck: 0.4 * K / G, arm: 0.33 * K / G, wrist: 0.2 * K / G, under: 0.08 * K / G };

    // short rows
    res.sr = null;
    if (mode === 'shortrows' && i.srRaise > 0) {
      var P = Math.max(1, Math.round(i.srRaise * RG / 2));
      var span = p.S0 + 1 + Math.min(p.cast.fR, p.cast.fL) - 1;
      if (span < P + 1) { P = Math.max(1, span - 1); W.push({ id: 'sr', t: 'Only room for ' + P + ' short-row pairs at this neck size.' }); }
      var turns = [];
      for (var j = 1; j <= P; j++) turns.push(Math.max(j, Math.round(j * Math.min(span, p.S0 + 1) / (P + 1))));
      for (j = 1; j < P; j++) if (turns[j] <= turns[j - 1]) turns[j] = turns[j - 1] + 1;
      res.sr = { pairs: P, turns: turns, raiseCm: 2 * P / RG };
    }

    // separation
    var e = p.end;
    res.backSts = e.back; res.frontSts = e.fR + e.fL; res.sleeveTop = e.sR;
    res.bodySts = e.back + e.fR + e.fL + 2 * p.u;
    res.sleeveSts = e.sR + 2 + p.u;
    res.finBust = (res.bodySts + bandSts) / G;
    res.finArm = res.sleeveSts / G;
    if (Math.abs(res.finArm - finArm) > 3) W.push({ id: 'arm', t: 'Finished upper arm is ' + res.finArm.toFixed(1) + ' cm (target ' + finArm.toFixed(1) + '): the neck is large for this arm. A smaller neck or a bigger arm ease evens it out.' });
    if (Math.abs(res.finBust - finBust) > 3) W.push({ id: 'bust', t: 'Finished chest is ' + res.finBust.toFixed(1) + ' cm (target ' + finBust + ').' });

    // body
    var bodyRows = Math.max(0, Math.round((i.bodyLen - i.hemCm) * RG));
    var body = { rows: bodyRows, shape: [], dir: 0, hemSts: res.bodySts };
    if (i.hip > 0) {
      var hipT = (i.hip + i.bustEase) * G - bandSts;
      var m = Math.round((hipT - res.bodySts) / 4);
      if (m !== 0) {
        var a = Math.round(3 * RG) + 1, b = bodyRows - Math.round(2 * RG);
        var rows = evenRows(Math.abs(m), a, b, card);
        if (rows.length < Math.abs(m)) W.push({ id: 'hip', t: 'Body too short for all the hip shaping; ' + rows.length + ' of ' + Math.abs(m) + ' shaping rows fit.' });
        body.shape = rows; body.dir = m > 0 ? 1 : -1;
        body.hemSts = res.bodySts + 4 * body.dir * rows.length;
      }
    }
    body.adj = ribAdjust(body.hemSts, i.edge, card);
    body.ribSts = body.hemSts + body.adj;
    body.ribRows = Math.round(i.hemCm * RG);
    body.hemCm = (body.hemSts + bandSts) / G;
    res.body = body;

    // sleeves
    var slRounds = Math.max(0, Math.round((i.sleeveLen - i.cuffCm) * RG));
    var cuffT = even((i.cuff + i.cuffEase) * G);
    var dp = Math.max(0, Math.round((res.sleeveSts - cuffT) / 2));
    var sa = Math.round(2.5 * RG) + 1, sb = slRounds - Math.round(2 * RG);
    var drows = evenRows(dp, sa, sb, false);
    if (drows.length < dp) W.push({ id: 'cuff', t: 'Sleeve too short to taper to the cuff; ' + drows.length + ' of ' + dp + ' decrease rounds fit.' });
    if (cuffT > res.sleeveSts + 1) W.push({ id: 'cuffw', t: 'The cuff is wider than the upper arm; the sleeve is worked straight.' });
    var sl = { rounds: slRounds, dec: drows, cuffSts: res.sleeveSts - 2 * drows.length };
    sl.adj = ribAdjust(sl.cuffSts, i.edge, false);
    sl.ribSts = sl.cuffSts + sl.adj;
    sl.ribRows = Math.round(i.cuffCm * RG);
    if (drows.length > 1) sl.every = Math.round((drows[drows.length - 1] - drows[0]) / (drows.length - 1));
    res.sleeve = sl;

    // neckband and button bands
    var nb = { rows: Math.round(i.neckbandCm * RG) };
    // 1 st in each cast-on st, 4 sts for every 5 rows on the curved front neck edges [ODC] (3 for every 4 on straight
    // edges [INTERWEAVE] [WIKI-PU])
    nb.pick = p.castOn + res.cf + (mode === 'front' ? 2 * Math.round(res.Rn * 4 / 5) : 0);
    nb.pick += ribAdjust(nb.pick, i.edge, card);
    res.neckband = nb;
    res.frontLenCm = res.yokeCm - (mode === 'front' ? Rn / RG : 0) + i.bodyLen + i.neckbandCm;
    if (card) {
      var bb = { rows: Math.round(i.bandCm * RG) };
      var frontRows = res.R - res.Rn + bodyRows + body.ribRows + nb.rows;
      bb.frontRows = frontRows;
      bb.pick = Math.round(frontRows * 3 / 4); // 3 sts for every 4 rows on a vertical edge [INTERWEAVE] [WIKI-PU]
      bb.pick += ribAdjust(bb.pick, i.edge, true);
      bb.buttons = Math.max(3, Math.round(res.frontLenCm / 8));
      var e0 = 3, e1 = Math.max(3, bb.pick - 3), holes = [];
      for (j = 0; j < bb.buttons; j++) holes.push(Math.round(e0 + j * (e1 - e0) / (bb.buttons - 1)));
      bb.holes = holes; bb.holeRow = Math.max(1, Math.round(bb.rows / 2));
      res.bands = bb;
    }

    // yarn estimate
    var sts = p.castOn;
    p.rows.forEach(function (r) { sts += r.total; });
    if (res.sr) sts += res.sr.pairs * 2 * (p.castOn * 0.6);
    var bodyAvg = (res.bodySts + body.hemSts) / 2;
    sts += bodyRows * bodyAvg + body.ribRows * body.ribSts;
    sts += 2 * (slRounds * (res.sleeveSts + sl.cuffSts) / 2 + sl.ribRows * sl.ribSts);
    sts += nb.rows * nb.pick;
    if (res.bands) sts += 2 * res.bands.rows * res.bands.pick;
    // Measured: yarn used by the swatch / its stitches, scaled to the garment [HEMPTIQUE].
    // Otherwise a rough length per stitch from the gauge (no source; treat as a guess).
    var swatch = i.swSts > 0 && i.swRows > 0 && i.swM > 0;
    var perSt = swatch ? i.swM * 100 / (i.swSts * i.swRows) : 2 / RG + 1.6 / G;
    res.yarnFromSwatch = swatch;
    res.totalSts = Math.round(sts);
    res.metres = Math.round(sts * perSt / 100 * 1.1 / 10) * 10;
    res.balls = i.mPerBall > 0 ? Math.ceil(res.metres / i.mPerBall) : 0;
    res.lengthCm = res.yokeCm + i.bodyLen;
    return res;
  }

  // ---------- written rows ----------
  var PAIRS = [['fR', 'sR'], ['sR', 'back'], ['back', 'sL'], ['sL', 'fL']];
  function isSleeve(s) { return s === 'sR' || s === 'sL'; }
  function rowText(res, rec) {
    var inc = function (s) { return isSleeve(s) ? rec.sleeve : rec.body; };
    var s = [], marks;
    if (!rec.ws) {
      var verb = 'knit';
      if (rec.neck) s.push('k1, M1L');
      marks = PAIRS.map(function (p) {
        var a = [verb + ' to marker'];
        if (inc(p[0])) a.push('M1R');
        a.push('sm, k1, sm');
        if (inc(p[1])) a.push('M1L');
        return a.join(', ');
      });
      if (!rec.body && !rec.sleeve) s.push(rec.neck ? 'knit to last st' : (rec.flat ? 'knit to end' : 'knit to end of round'));
      else {
        if (marks.every(function (x) { return x === marks[0]; })) s.push('*' + marks[0] + '; repeat from * 3 more times');
        else s.push(marks.join(', '));
        s.push(rec.neck ? 'knit to last st' : (rec.flat ? 'knit to end' : 'knit to end of round'));
      }
      if (rec.neck) s.push('M1R, k1');
    } else {
      var rev = PAIRS.slice().reverse();
      marks = rev.map(function (p) {
        var a = ['purl to marker'];
        if (inc(p[1])) a.push('M1LP');
        a.push('sm, p1, sm');
        if (inc(p[0])) a.push('M1RP');
        return a.join(', ');
      });
      if (!rec.body && !rec.sleeve) s.push('purl to end');
      else {
        if (marks.every(function (x) { return x === marks[0]; })) s.push('*' + marks[0] + '; repeat from * 3 more times');
        else s.push(marks.join(', '));
        s.push('purl to end');
      }
    }
    var t = s.join(', ');
    t = t.charAt(0).toUpperCase() + t.slice(1);
    if (rec.co) {
      if (rec.co.side === 'join') t += '. Using the cable cast-on, cast on ' + rec.co.half + ' sts, place the beginning-of-round marker, cast on ' + (rec.co.n - rec.co.half) + ' more, then join to work in the round';
      else t += '. Cast on ' + rec.co.n + ' sts for the ' + SEC_NAME[rec.co.side] + ' neck';
    }
    return t + '.';
  }
  function incCount(res, rec) {
    return (rec.body ? 4 : 0) + (rec.sleeve ? 4 : 0) + (rec.neck ? 2 : 0) + (rec.co ? rec.co.n : 0);
  }
  function countsText(c, card) {
    return c.fR + (card ? '' : '') + ' | 1 | ' + c.sR + ' | 1 | ' + c.back + ' | 1 | ' + c.sL + ' | 1 | ' + c.fL;
  }
  // group the yoke into runs of identical row pairs
  function yokeGroups(res) {
    var rows = res.rows, out = [], key = function (r) { return r ? [r.flat, r.ws, r.body, r.sleeve, r.neck, !!r.co].join() : ''; };
    for (var k = 0; k < rows.length; k += 2) {
      var a = rows[k], b = rows[k + 1], kk = key(a) + '/' + key(b);
      var last = out[out.length - 1];
      if (last && last.key === kk && !a.co && !(b && b.co)) { last.to = (b || a).r; last.times++; last.endRec = b || a; }
      else out.push({ key: kk, from: a.r, to: (b || a).r, times: 1, a: a, b: b, endRec: b || a });
    }
    return out.map(function (g) {
      var unit = g.a.flat ? 'Row' : 'Round';
      g.label = (g.from === g.to ? unit + ' ' + g.from : unit + 's ' + g.from + '–' + g.to);
      g.lines = [{ n: g.a.r, unit: g.a.flat ? 'Row' : 'Round', side: g.a.flat ? (g.a.ws ? 'WS' : 'RS') : '', t: rowText(res, g.a), inc: incCount(res, g.a) }];
      if (g.b) g.lines.push({ n: g.b.r, unit: g.b.flat ? 'Row' : 'Round', side: g.b.flat ? (g.b.ws ? 'WS' : 'RS') : '', t: rowText(res, g.b), inc: incCount(res, g.b) });
      g.total = g.endRec.total;
      return g;
    });
  }

  function f1(x) { return (Math.round(x * 10) / 10).toString(); }
  function edgeText(edge, flat, sts) {
    if (edge === '1x1') return flat ? 'RS rows: k1, *p1, k1; repeat from * to end. WS rows: p1, *k1, p1; repeat from * to end.' : 'Every round: *k1, p1; repeat from * to end.';
    if (edge === '2x2') return flat ? 'RS rows: k2, *p2, k2; repeat from * to end. WS rows: p2, *k2, p2; repeat from * to end.' : 'Every round: *k2, p2; repeat from * to end.';
    if (edge === 'garter') return flat ? 'Knit every row.' : 'Alternate one purl round and one knit round, starting with purl.';
    return flat ? 'Work stockinette (knit RS rows, purl WS rows); the edge will roll.' : 'Knit every round; the edge will roll.';
  }

  function instructions(res) {
    var i = res.inp, G = res.G, card = res.card, p = res.plan, S = [];
    var adjText = function (a, unit) {
      if (!a) return '';
      return ' On the last ' + unit + ' before the edging, ' + (a > 0 ? 'increase ' + a : 'decrease ' + (-a)) + ' st' + (Math.abs(a) > 1 ? 's' : '') + ' evenly.';
    };
    // overview
    var ov = [];
    ov.push('Top-down raglan ' + (card ? 'cardigan' : 'pullover') + ' in stockinette, worked in one piece from the neck down' + (card ? ', back and forth' : '') + '.');
    ov.push('Gauge: ' + i.stsG + ' sts and ' + i.rowsG + ' rows = 10 cm in stockinette, after blocking.');
    ov.push('Finished chest ' + f1(res.finBust) + ' cm (' + i.bust + ' cm body + ' + f1(res.finBust - i.bust) + ' cm ease); upper arm ' + f1(res.finArm) + ' cm; length from the back of the neck ' + f1(res.lengthCm + (res.sr ? res.sr.raiseCm : 0)) + ' cm.');
    ov.push('Yarn: about ' + res.metres + ' m' + (res.balls ? ' (' + res.balls + ' balls of ' + i.mPerBall + ' m)' : '') + (res.yarnFromSwatch ? ', scaled from the yarn your swatch used, plus 10%.' : '. This is a rough guess from the gauge; measure the yarn a swatch uses for a real estimate.'));
    ov.push('Needles: one size for the gauge above, and one size smaller for the ' + EDGE[i.edge].name + '. Circular needles for the body, and DPNs or a long circular for the sleeves.');
    ov.push('Notions: 8 stitch markers (one of them different for the beginning of the round), waste yarn for the sleeves' + (card ? ', ' + res.bands.buttons + ' buttons about ' + Math.max(10, Math.round(i.bandCm * 6)) + ' mm' : '') + '.');
    S.push({ h: 'Overview', items: ov });

    // cast on
    var c = res.cast, co = [];
    co.push('Cast on ' + res.castOn + ' sts: ' + c.fR + ' right front, 1 raglan, ' + c.sR + ' right sleeve, 1 raglan, ' + c.back + ' back, 1 raglan, ' + c.sL + ' left sleeve, 1 raglan, ' + c.fL + ' left front.');
    var setup = 'p' + c.fR + ', pm, p1, pm, p' + c.sR + ', pm, p1, pm, p' + c.back + ', pm, p1, pm, p' + c.sL + ', pm, p1, pm, p' + c.fL;
    if (card || res.mode === 'front') co.push('Set-up row (WS): ' + setup.replace(/p(\d+)/g, function (m, n) { return 'p' + n; }) + '. Each raglan stitch now sits between two markers.');
    else co.push('Join to work in the round without twisting; the round starts at the centre front. Set-up round: k' + c.fR + ', pm, k1, pm, k' + c.sR + ', pm, k1, pm, k' + c.back + ', pm, k1, pm, k' + c.sL + ', pm, k1, pm, k' + c.fL + '. Each raglan stitch now sits between two markers.');
    if (res.mode === 'front') co.push('The fronts start with ' + c.fR + ' st each and grow at the neck edge for ' + res.Rn + ' rows (' + f1(res.Rn / res.RG) + ' cm), then ' + (card ? 'cast on the centre-front stitches on each side.' : 'the centre front is cast on and the yoke is joined in the round.'));
    S.push({ h: 'Cast on', items: co });

    if (res.sr) {
      var sr = [], t = res.sr.turns;
      sr.push('Back-neck short rows raise the back about ' + f1(res.sr.raiseCm) + ' cm. Use German short rows: at each turn make a double stitch (DS) and work it as one stitch later.');
      for (var j = 0; j < t.length; j++) {
        sr.push('Short row ' + (2 * j + 1) + ' (RS): ' + (j ? 'DS, ' : '') + 'knit to the third marker past the back (end of the back), sm, k1, sm, k' + t[j] + ', turn.');
        sr.push('Short row ' + (2 * j + 2) + ' (WS): DS, purl to the end of the back, sm, p1, sm, p' + t[j] + ', turn.');
      }
      sr.push('Next ' + (card ? 'row (RS): DS, knit to end, working each DS as one stitch. Next row (WS): purl to end, working each DS as one.' : 'round: DS, knit to end of round, working each DS as one. Next round: knit, working the remaining DS as one.') + ' Stitch counts are unchanged.');
      S.push({ h: 'Back-neck short rows', items: sr });
    }

    var yk = [], groups = yokeGroups(res);
    yk.push('Yoke: ' + res.R + ' rows (' + f1(res.yokeCm) + ' cm). Increases lean away from the raglan stitches: M1R before a marker, M1L after it' + (card || res.mode === 'front' ? '; on WS rows M1LP before and M1RP after' : '') + '. Stitch counts after each step are front | raglan | sleeve | raglan | back | raglan | sleeve | raglan | front.');
    S.push({ h: 'Yoke', items: yk, groups: groups });

    var e = res.end, sep = [];
    sep.push('Separating ' + (card ? 'row (RS)' : 'round') + ', removing the raglan markers as you go: knit the right front; place the raglan st, the ' + e.sR + ' right sleeve sts and the next raglan st on waste yarn (' + (e.sR + 2) + ' sts); cast on ' + res.u + ' sts for the underarm, placing a side marker in the middle; knit the ' + e.back + ' back sts; place the left sleeve the same way (' + (e.sL + 2) + ' sts); cast on ' + res.u + ' sts with a side marker in the middle; knit the left front' + (card ? '' : ' to the end of the round') + '.');
    sep.push('Body: ' + res.bodySts + ' sts. Each sleeve: ' + (e.sR + 2) + ' sts on hold (the two raglan sts go with the sleeves) + ' + res.u + ' underarm sts = ' + res.sleeveSts + ' sts.');
    S.push({ h: 'Separate body and sleeves', items: sep });

    var b = res.body, bd = [], un = card ? 'row' : 'round';
    bd.push('Work stockinette ' + (card ? 'back and forth' : 'in the round') + ' for ' + b.rows + ' ' + un + 's (' + f1(b.rows / res.RG) + ' cm from the underarm).');
    if (b.shape.length) {
      var how = b.dir > 0 ? '*knit to 1 st before the side marker, M1R, k1, sm, k1, M1L; repeat from * once more, knit to end' : '*knit to 3 sts before the side marker, k2tog, k1, sm, k1, ssk; repeat from * once more, knit to end';
      bd.push((b.dir > 0 ? 'Increase' : 'Decrease') + ' ' + un + ' (4 sts ' + (b.dir > 0 ? 'increased' : 'decreased') + '): ' + how + '.');
      bd.push('Work the ' + (b.dir > 0 ? 'increase' : 'decrease') + ' ' + un + ' on ' + un + 's ' + b.shape.join(', ') + ' — ' + b.hemSts + ' sts (' + f1(b.hemCm) + ' cm at the hem).');
    }
    bd.push((adjText(b.adj, un) + ' Change to the smaller needle and work ' + EDGE[i.edge].name + ' over ' + b.ribSts + ' sts for ' + b.ribRows + ' ' + un + 's (' + f1(i.hemCm) + ' cm): ' + edgeText(i.edge, card)).trim());
    bd.push('Bind off loosely in pattern.');
    S.push({ h: 'Body', items: bd });

    var sl = res.sleeve, sv = [];
    sv.push('Put the ' + (e.sR + 2) + ' held sts on the needle. Starting at the middle of the underarm, pick up and knit ' + (res.u / 2) + ' sts, knit the sleeve, pick up and knit ' + (res.u / 2) + ' sts; place the beginning-of-round marker. ' + res.sleeveSts + ' sts.');
    sv.push('Knit ' + sl.rounds + ' rounds (' + f1(sl.rounds / res.RG) + ' cm from the underarm).');
    if (sl.dec.length) {
      sv.push('Decrease round (2 sts decreased): k1, k2tog, knit to the last 3 sts, ssk, k1.');
      sv.push('Work the decrease round on rounds ' + sl.dec.join(', ') + (sl.every ? ' (about every ' + sl.every + ' rounds)' : '') + ' — ' + sl.cuffSts + ' sts.');
    }
    sv.push((adjText(sl.adj, 'round') + ' Change to the smaller needle and work ' + EDGE[i.edge].name + ' over ' + sl.ribSts + ' sts for ' + sl.ribRows + ' rounds (' + f1(i.cuffCm) + ' cm): ' + edgeText(i.edge, false)).trim());
    sv.push('Bind off loosely in pattern. Work the second sleeve the same way.');
    S.push({ h: 'Sleeves (both)', items: sv });

    var fn = [], nb = res.neckband;
    if (nb.rows > 0) fn.push('Neckband: with the smaller needle and RS facing, pick up and knit about ' + nb.pick + ' sts around the neck (1 st in each cast-on st, about 4 sts for every 5 rows on the curved front edges)' + (card ? ' from the right front edge to the left front edge' : '') + '. Work ' + EDGE[i.edge].name + ' for ' + nb.rows + ' ' + (card ? 'rows' : 'rounds') + ' (' + f1(i.neckbandCm) + ' cm): ' + edgeText(i.edge, card) + ' Bind off loosely in pattern.');
    if (card) {
      var bb = res.bands;
      fn.push('Button band (left front): with RS facing, pick up and knit ' + bb.pick + ' sts along the front edge, including the neckband. Work ' + EDGE[i.edge].name + ' for ' + bb.rows + ' rows (' + f1(i.bandCm) + ' cm) and bind off in pattern.');
      fn.push('Buttonhole band (right front): pick up ' + bb.pick + ' sts the same way. On row ' + bb.holeRow + ' work a buttonhole (yo, k2tog) starting at sts ' + bb.holes.join(', ') + ' — ' + bb.buttons + ' buttonholes. Finish like the button band.');
      fn.push('Sew the buttons on opposite the buttonholes.');
    }
    fn.push('Close the underarm gaps, weave in the ends and block to the measurements.');
    S.push({ h: 'Finishing', items: fn });
    return S;
  }

  function measurements(res) {
    var i = res.inp;
    var out = [
      ['Chest', res.finBust],
      ['Upper arm', res.finArm],
      ['Cuff', res.sleeve.cuffSts / res.G],
      ['Neckline (before band)', res.plan.neckCm],
      ['Raglan depth', res.raglanCm],
      ['Worked yoke (cast-on to underarm)', res.yokeCm],
      ['Body length below underarm', i.bodyLen],
      ['Sleeve length below underarm', i.sleeveLen]
    ];
    if (i.hip > 0) out.splice(1, 0, ['Hem', res.body.hemCm]);
    if (res.sr) out.splice(5, 0, ['Back raised by', res.sr.raiseCm]);
    return out;
  }

  function plainText(res) {
    var L = [res.inp.name, ''];
    instructions(res).forEach(function (s) {
      L.push(s.h.toUpperCase());
      s.items.forEach(function (t) { L.push(t); });
      if (s.groups) s.groups.forEach(function (g) {
        L.push(g.label + (g.times > 1 ? ' (' + g.times + ' times)' : '') + ':');
        g.lines.forEach(function (l) { L.push('  ' + (g.times > 1 ? '' : l.unit + ' ' + l.n + ' ') + (l.side ? '(' + l.side + ') ' : '') + l.t); });
        L.push('  → ' + g.total + ' sts');
      });
      L.push('');
    });
    return L.join('\n');
  }

  return { edgeText: edgeText, SOURCES: SOURCES, cycArmhole: cycArmhole, YARN: YARN, FIT: FIT, EDGE: EDGE, SEC: SEC, defaults: defaults, sanitize: sanitize, compute: compute,
    rowText: rowText, yokeGroups: yokeGroups, instructions: instructions, measurements: measurements, plainText: plainText,
    schedule: schedule, ribAdjust: ribAdjust, countsText: countsText };
})();
if (typeof module !== 'undefined') module.exports = Rag;
/*RAG-END*/
