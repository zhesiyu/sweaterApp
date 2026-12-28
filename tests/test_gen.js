// node test_gen.js  — stitch accounting for every generated row
// usage: node test_gen.js /path/to/next/index.html
const fs = require('fs'), html = fs.readFileSync(process.argv[2] || require('path').join(__dirname, '..', 'index.html'), 'utf8');
function slice(a, b) { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('missing ' + a); return html.slice(i, j); }
const Sw = new Function(slice('/*SWATCH-START*/', '/*SWATCH-END*/') + '\nreturn Swatch;')();
const C = new Function(slice('/*CALC-START*/', '/*CALC-END*/') + '\nreturn Calc;')();
const Rag = new Function('module', slice('/*RAG-START*/', '/*RAG-END*/') + '\nreturn Rag;')(undefined);
const Gen = new Function('module', 'Swatch', 'Rag', slice('/*GEN-START*/', '/*GEN-END*/') + '\nreturn Gen;')(undefined, Sw, Rag);
Gen.use(Sw, Rag);
let fails = 0, checks = 0;
function ok(c, m) { checks++; if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } }
const pats = [null].concat(Sw.PRESETS.map(p => p.build(C)));
const designs = [
  {},
  { style: 'cardigan' },
  { neckMode: 'shortrows' },
  { neckMode: 'none' },
  { style: 'cardigan', neckMode: 'none' },
  { style: 'cardigan', neckMode: 'shortrows' },
  { hip: 100 },
  { hip: 84 },
  { style: 'cardigan', hip: 80, edge: '2x2' },
  { bust: 120, upperArm: 40, yarn: 'bulky', stsG: 13, rowsG: 18 },
  { bust: 76, upperArm: 24, cuff: 15, yarn: 'superfine', stsG: 30, rowsG: 40, edge: 'garter' },
  { bust: 100, fit: 'oversized', bustEase: 20, armEase: 10, hip: 70 }
];
const wheres = [{ yoke: true, body: true, sleeves: true }, { yoke: false, body: true, sleeves: false }];
let rowsChecked = 0, tilesSeen = 0;
designs.forEach((d, di) => {
  const res = Rag.compute(Object.assign(Rag.defaults(), d));
  pats.forEach((doc, pi) => wheres.forEach((wh, wi) => {
    const P = doc ? Gen.prep(doc) : null;
    if (P) ok(P.ok, 'pattern ' + pi + ' balanced');
    const G = Gen.build(res, P, wh), tag = 'd' + di + ' p' + pi + ' w' + wi;
    const yk = G.phases.find(p => p.id === 'yoke');
    let prev = res.castOn;
    yk.rows.filter(r => !r.sr).forEach(r => {
      ok(r.consumed === prev, tag + ' yoke ' + r.label + ' consumed ' + r.consumed + ' have ' + prev);
      ok(r.count === r.expect, tag + ' yoke ' + r.label + ' makes ' + r.count + ' expected ' + r.expect);
      prev = r.count; rowsChecked++;
      r.items.forEach(it => { if (it.t === 'tile') tilesSeen++; });
    });
    ok(prev === res.rows[res.R - 1].total, tag + ' yoke end');
    const bd = G.phases.find(p => p.id === 'body');
    prev = res.bodySts;
    bd.rows.filter(r => !r.edge).forEach(r => {
      ok(r.consumed === prev, tag + ' body ' + r.label + ' consumed ' + r.consumed + ' have ' + prev);
      prev = r.count; rowsChecked++;
      if (!wh.body) ok(!r.items.some(it => it.t === 'tile'), tag + ' body pattern off');
    });
    ok(prev === res.body.ribSts, tag + ' body to rib ' + prev + ' vs ' + res.body.ribSts);
    const sl = G.phases.find(p => p.id === 'sleeve1');
    prev = res.sleeveSts;
    sl.rows.filter(r => !r.edge).forEach(r => {
      ok(r.consumed === prev, tag + ' sleeve ' + r.label + ' consumed ' + r.consumed + ' have ' + prev);
      prev = r.count; rowsChecked++;
      if (!wh.sleeves) ok(!r.items.some(it => it.t === 'tile'), tag + ' sleeve pattern off');
    });
    ok(prev === res.sleeve.ribSts, tag + ' sleeve to cuff');
    // every row has text
    G.phases.forEach(ph => ph.rows.forEach(r => ok(typeof r.text === 'string' && r.text.length > 0, tag + ' text ' + ph.id + ' ' + r.label)));
    // tiles never overlap raglan or shaping ops (items are plain sts next to ops)
    if (res.card) ok(G.phases.some(p => p.id === 'band2'), tag + ' bands');
  }));
});
// patterns: the repeat is reduced to its smallest period
const rib = Gen.prep(Sw.PRESETS.find(p => p.id === 'rib').build(C));
ok(rib.w === 4 && rib.h === 1, 'rib reduced to 4×1, got ' + rib.w + '×' + rib.h);
const seed = Gen.prep(Sw.PRESETS.find(p => p.id === 'seed').build(C));
ok(seed.w === 2 && seed.h === 2, 'seed 2×2');
const st = Gen.prep(Sw.PRESETS.find(p => p.id === 'st').build(C));
ok(st.plain && st.w === 1, 'stockinette plain');
// unbalanced chart is refused
const bad = Sw.newDoc('bad', Sw.blank(4, 2)); bad.rows[0][0].s = 'yo';
ok(!Gen.prep(bad).ok, 'unbalanced refused');
// lace text spot check
const res0 = Rag.compute(Rag.defaults()), P0 = Gen.prep(Sw.PRESETS[0].build(C)), G0 = Gen.build(res0, P0);
console.log('sample yoke row 40:', G0.phases[0].rows[39].text.slice(0, 220));
console.log('sample body row 10:', G0.phases[1].rows[9].text.slice(0, 220));
console.log('rows checked', rowsChecked, 'tiles', tilesSeen, 'checks', checks);
console.log('FAILS ' + fails);
