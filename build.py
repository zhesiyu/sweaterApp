import os
ROOT = os.path.dirname(os.path.abspath(__file__))
import re
SRC = os.path.join(ROOT, 'src/planner/index.html')
src = open(SRC, encoding='utf-8').read()
css = open(os.path.join(ROOT, 'src/next/style2_base.css'), encoding='utf-8').read() + open(os.path.join(ROOT, 'src/next/style2_add.css'), encoding='utf-8').read() + open(os.path.join(ROOT, 'src/gen/gen.css'), encoding='utf-8').read()

def block(s, start_pat):
    """Return outer HTML of the balanced <div|section|main ...> starting at start_pat."""
    i = s.index(start_pat)
    tag = re.match(r'<(\w+)', s[i:]).group(1)
    depth = 0; j = i
    rx = re.compile(r'<(/?)(%s)\b[^>]*>' % tag)
    for m in rx.finditer(s, i):
        if m.group(1) == '': depth += 1
        else:
            depth -= 1
            if depth == 0: return s[i:m.end()]
    raise ValueError(start_pat)

body0 = src.index('<body>') + len('<body>')
body1 = src.index('<svg width="0" height="0"')
old = src[body0:body1]

# pieces from the original markup (ids untouched)
summaryInner = block(old, '<div class="wrap" id="summary"').replace('class="wrap" id="summary"', 'id="summary"')
ckSum = block(old, '<div class="wrap ck-sum" id="ckSum"').replace('class="wrap ck-sum"', 'class="ck-sum"')
wideCtr = block(old, '<div class="wide" id="wideCtr">')
lc = old.index('<div class="legend wide-legend">')
wideLegend = block(old, '<div class="legend wide-legend">')
wideNote = re.search(r'<p class="subtle wide-note">.*?</p>', old[lc:]).group(0)
cards = {}
for cid in ['yokeCard', 'tlCard', 'laceCard', 'ychartCard', 'garmentCard', 'instrCard', 'checkCard']:
    cards[cid] = block(old, '<div class="card" id="%s">' % cid)
grid2 = block(old, '<div class="grid2">')
swatch = block(old, '<section class="wrap sw-view" id="swatchView"')
footnote = '<p class="footnote">Your inputs are remembered on this device when your browser allows it. All maths runs locally on this page.</p>'

def ic(d, cls='ic'):
    return '<svg class="%s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>' % (cls, d)
I_KNIT = ic('<path d="M7 4v16M17 4v16"/><path d="M7 8c3 0 7 2 10 6M7 14c3 0 7-2 10-6" />')
I_PAT = ic('<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6M9 18h3"/>')
I_DES = ic('<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>')
I_SW = ic('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 16h16M10 4v16M16 4v16"/>')
I_GEAR = ic('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>')
I_LIST = ic('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>')
I_MORE = ic('<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>')
I_X = ic('<path d="M6 6l12 12M18 6L6 18"/>')

nav = ('<nav class="modes" aria-label="Modes">'
  '<a id="navCounter" href="#counter">' + I_KNIT + '<span>Knit</span></a>'
  '<a id="navPlanner" href="#planner">' + I_PAT + '<span>Pattern</span></a>'
  '<a id="navDesign" href="#design">' + I_DES + '<span>Design</span></a>'
  '<a id="navSwatch" href="#swatch">' + I_SW + '<span>Swatch</span></a></nav>')

header = '''<header class="top">
  <div class="top-row">
    <div class="left"><a class="brand" href="#counter" aria-label="Raglan, go to Knit"><span class="mark" aria-hidden="true"></span><span class="bname">Raglan</span><span class="ver">next</span></a>
    <button type="button" class="projbtn" id="projBtn" aria-haspopup="dialog" aria-label="Your designs"><span id="projKind">Preset</span><b id="projName">My lace shirt</b></button></div>
    ''' + nav + '''
    <div class="tools">
      <a class="pill" id="pill" href="#counter" aria-live="polite"><i class="ring" id="pillRing" aria-hidden="true"></i><span id="pillTxt">Row —</span></a>
      <button type="button" class="iconbtn" id="setBtn" aria-label="Settings" aria-haspopup="dialog">''' + I_GEAR + '''</button>
    </div>
  </div>
</header>'''

settings = '''<div class="sheet" id="setSheet" role="dialog" aria-modal="true" aria-labelledby="setTitle" hidden>
  <div class="sheet-card">
    <div class="sheet-head"><h2 id="setTitle">Settings</h2><button type="button" class="iconbtn" data-close aria-label="Close">''' + I_X + '''</button></div>
    <div class="set-list">
      <div class="set-row"><div><b>Units</b><small>Measurements in the pattern and design.</small></div>
        <div class="seg" role="group" aria-label="Units"><button type="button" id="u-cm" aria-pressed="true">cm</button><button type="button" id="u-in" aria-pressed="false">in</button></div></div>
      <div class="set-row"><div><b>Keep the screen on</b><small>For 30 minutes after your last tap. On iPhone, Auto-Lock in Settings is more reliable.</small></div>
        <button type="button" class="awake-btn" id="awakeBtn" data-s="off" aria-pressed="true"><span class="dot" aria-hidden="true"></span><span id="awakeTxt">Screen stays on</span></button></div>
      <div class="set-row"><div><b>Design inputs</b><small>Put every measurement back to your own defaults. Row progress is not touched.</small></div>
        <div class="set-reset"><button type="button" class="btn" id="resetBtn">Reset inputs</button>
        <div class="reset-confirm" id="resetConfirm" role="group" aria-label="Confirm reset"><span>Reset every input?</span><button type="button" class="btn danger" id="resetYes">Reset</button><button type="button" class="btn" id="resetNo">Cancel</button></div></div></div>
    </div>
    ''' + footnote + '''
  </div>
</div>'''

knit = '''<section class="knit" id="counterView" hidden aria-label="Knit">
  <div class="knit-wrap">
    <div class="ctr-phases" role="tablist" aria-label="Part" id="ctrPhases"></div>
    <div class="knit-grid">
      <div class="knit-main">
        <div class="rowhead" id="ctrMain" tabindex="0" aria-label="Row counter. Space, Enter or right arrow adds a row; Backspace or left arrow undoes.">
          <div class="ctr-head">
            <span class="ctr-unit" id="ctrUnit">Row</span>
            <button type="button" class="ctr-row" id="ctrRowBtn" aria-label="Current row — tap to jump to a row">1</button>
            <form class="ctr-jump" id="ctrJump" hidden>
              <label for="ctrJumpIn" class="sr-only">Jump to row</label>
              <span class="inbox"><input id="ctrJumpIn" type="number" inputmode="numeric" min="1"></span>
              <button type="submit" class="btn primary">Go</button>
              <button type="button" class="btn" id="ctrJumpCancel">Cancel</button>
            </form>
          </div>
          <div class="rowhead-side">
            <div class="ctr-sub" id="ctrSub"></div>
            <div class="ctr-bar" aria-hidden="true"><i id="ctrBar"></i></div>
            <div class="ctr-meta"><span id="ctrSync" class="ctr-sync" role="status"></span><span id="ctrUpdated"></span></div>
            <div class="rowhead-acts">
              <button type="button" class="btn" id="allRowsBtn" aria-haspopup="dialog">''' + I_LIST + '''<span>All rows</span></button>
              <details class="menu" id="knitMenu"><summary class="btn" aria-label="More">''' + I_MORE + '''</summary>
                <div class="menu-pop">
                  <button type="button" class="menu-item" id="menuJump">Jump to a row…</button>
                  <button type="button" class="menu-item danger" id="ctrReset">Reset this part…</button>
                  <span class="reset-confirm" id="ctrResetConfirm"><span id="ctrResetMsg">Reset?</span><button type="button" class="btn danger" id="ctrResetYes">Reset</button><button type="button" class="btn" id="ctrResetNo">Cancel</button></span>
                </div></details>
            </div>
          </div>
        </div>
        <div class="kcard chartcard">
          <div class="kcard-head"><h2>The whole row</h2><span class="hint">Drag the strip under the chart to follow your stitch</span><button type="button" class="btn simp-btn" id="ctrSimple" data-simple aria-pressed="false">Simplified</button></div>
          ''' + wideCtr + '''
          <details class="key"><summary>Chart key</summary>''' + wideLegend + wideNote + '''</details>
        </div>
      </div>
      <aside class="knit-side">
        <div class="kcard steps">
          <div class="kcard-head"><h2>This row</h2></div>
          <div id="ctrActions" class="ctr-actions"></div>
          <p id="ctrCount" class="ctr-count"></p>
        </div>
        <div class="kcard">
          <div class="kcard-head"><h2>Coming up</h2></div>
          <ul id="ctrNext" class="ctr-next"></ul>
        </div>
        <details class="kcard lacerows" open><summary><h2>Lace rows</h2></summary><p id="ctrLace" class="ctr-lace"></p></details>
      </aside>
    </div>
  </div>
  <div class="thumbbar" role="group" aria-label="Count rows">
    <button type="button" class="ctr-minus" id="ctrMinus" aria-label="Undo one row">−1</button>
    <button type="button" class="ctr-plus" id="ctrPlus" aria-label="Add one row">+1</button>
    <button type="button" class="ctr-plus2" id="ctrPlus2" aria-label="Mark this row and the next as done">+2<span id="ctrPlus2Sub">this row + next</span></button>
  </div>
</section>'''

rows_sheet = '''<div class="sheet" id="rowsSheet" role="dialog" aria-modal="true" aria-labelledby="rowsTitle" hidden>
  <div class="sheet-card tall">
    <div class="sheet-head"><h2 id="rowsTitle">Every row</h2><button type="button" class="iconbtn" data-close aria-label="Close">''' + I_X + '''</button></div>
    <div id="rowsSlot"></div>
  </div>
</div>
<div class="sheet" id="mileSheet" role="dialog" aria-modal="true" aria-labelledby="mileTitle" hidden>
  <div class="sheet-card mile">
    <p class="mile-k">Part finished</p>
    <h2 id="mileTitle">Yoke done</h2>
    <p id="mileTxt"></p>
    <div class="mile-acts"><button type="button" class="btn primary" id="mileGo">Start the next part</button><button type="button" class="btn" data-close>Stay here</button></div>
  </div>
</div>'''

GEN_HTML = open(os.path.join(ROOT, 'src/gen/gen_markup.html')).read()
STEPS = [('gauge', 'Gauge', 'Swatch numbers'), ('neck', 'Neck', 'Cast-on & neckline'), ('yoke', 'Yoke', 'Depth & diamonds'),
         ('body', 'Body', 'Bust, waist, hip'), ('sleeves', 'Sleeves', 'Arm & length'), ('bustsr', 'Bust darts', 'Optional short rows'),
         ('collar', 'Collar', 'Picked up later'), ('lock', 'Knitted so far', 'Protect your rows'), ('yarn', 'Yarn', 'How much you need')]
steps_html = ''.join('<li><button type="button" data-step="%s"><span class="n">%d</span><span class="t"><b>%s</b><small>%s</small></span></button></li>' % (s, i + 1, t, d) for i, (s, t, d) in enumerate(STEPS))

live = '''<div class="live" id="live">
  <div class="summary" aria-label="Key numbers">''' + summaryInner + ckSum + '''</div>
  <div class="warns" id="warns" aria-live="polite"></div>
</div>'''

planner = '''<main class="planner" id="plannerView">
  <div class="design" id="designMode">
    <div class="gen-cta"><span><b>Design a raglan for anyone</b><p>This is the planner for your lace shirt. To make a top-down sweater or cardigan from someone's measurements, start a new design.</p></span><div><button type="button" class="btn" data-newdesign="pullover">New pullover</button><button type="button" class="btn" data-newdesign="cardigan">New cardigan</button></div></div>
    <nav class="steps-rail" aria-label="Design steps"><p class="rail-k">Design</p><ol id="steps">''' + steps_html + '''</ol></nav>
    <div class="design-form">
      <div class="impact" id="impact" aria-live="polite"></div>
      <aside class="inputs" id="inputs" aria-label="Inputs"></aside>
      <div class="step-nav"><button type="button" class="btn" id="stepPrev">← Back</button><label class="adv"><input type="checkbox" id="advOn"> Show fine-tuning</label><button type="button" class="btn primary" id="stepNext">Next →</button></div>
    </div>
    <aside class="preview" id="previewSlot" aria-label="Live preview"><p class="rail-k">Live preview</p></aside>
  </div>
  <div class="pattern" id="patternMode">
    <nav class="toc" aria-label="Pattern contents"><p class="rail-k">Pattern</p><ol id="toc">
      <li><button type="button" data-go="pOverview">Overview</button></li>
      <li><button type="button" data-go="pLace">Lace</button></li>
      <li><button type="button" data-go="pChart">Every stitch</button></li>
      <li><button type="button" data-go="pText">Instructions</button></li>
      <li><button type="button" data-go="pRows">Every row</button></li>
    </ol></nav>
    <section class="outputs" id="outputs" aria-label="Pattern">
      <header class="p-hero" id="pOverview"><p class="rail-k">Top-down lace raglan · button front · mandarin collar</p><h1>Your shirt, row by row</h1></header>
      <div class="card kpf-card"><div><h2>See it knitted up in 3D</h2><p>Send this pattern to the Knitwear Designer: it knits every row of it on the dress form, stitch by stitch, lace and shaping included.</p></div><button type="button" class="btn primary" id="kpfShirt">Send to Knitwear Designer</button></div>
      <div id="overviewSlot"></div>
      ''' + grid2 + '''
      <div id="pLace">''' + cards['laceCard'] + '''</div>
      <div id="pChart">''' + cards['ychartCard'] + '''</div>
      <div id="pText">''' + cards['instrCard'] + '''</div>
      <div id="pRows"><div id="rowsHome">''' + cards['checkCard'] + '''</div></div>
    </section>
  </div>
  <div id="liveHome" hidden>''' + live + '''</div>
  <div id="parked" hidden aria-hidden="true">''' + cards['yokeCard'] + cards['tlCard'] + cards['garmentCard'] + '''</div>
</main>'''

swatch2 = swatch.replace('<section class="wrap sw-view" id="swatchView"', '<section class="sw-view" id="swatchView"')
swatch2 = swatch2.replace('<div class="sw-grid">', '<div class="seg sw-pane" role="group" aria-label="Show"><button type="button" id="swPaneC" aria-pressed="true">Chart</button><button type="button" id="swPaneF" aria-pressed="false">Fabric</button></div>\n  <div class="sw-grid" id="swGrid">')
bar_open = '<div class="card sw-bar">'
swb = block(swatch2, bar_open)
swatch2 = swatch2.replace(swb, '<details class="card sw-bar" id="swLibBox"><summary>Library, presets &amp; undo</summary>' + swb[len(bar_open):-len('</div>')] + '</details>')
sw_open = '<div class="card sw-written">'
swr = block(swatch2, sw_open)
swatch2 = swatch2.replace(swr, '<details class="card sw-written"><summary>Written rows</summary>' + swr[len(sw_open):-len('</div>')] + '</details>')

newbody = '\n' + header + '\n' + GEN_HTML + '\n' + settings + '\n' + knit + '\n' + rows_sheet + '\n' + swatch2 + '\n' + planner + '\n'
out = src[:body0] + newbody + src[body1:]

# head: title, fonts, style, early routing
out = out.replace('<title>Raglan Shirt Planner</title>', '<title>Raglan Shirt Planner · next</title>\n<meta name="claude:search" content="A knitting app for a top-down lace raglan button-front shirt with a mandarin collar. Knit mode is a one-handed row counter with the whole-row chart and a stitch strip; Pattern is the readable pattern book with charts and written rows; Design is a step-by-step set of measurements with a live schematic; Swatch draws a stitch chart and simulates the fabric.">', 1)
out = out.replace('family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap',
                  'family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap')
s0 = out.index('<style>') + len('<style>'); s1 = out.index('</style>')
early = '''<script>
(function(){var ok={'#counter':1,'#planner':1,'#design':1,'#swatch':1};
if(!ok[location.hash]){var m=null;try{m=localStorage.getItem('rspNext.mode')}catch(e){}
try{history.replaceState(null,'',ok[m]?m:'#counter')}catch(e){location.hash=ok[m]?m:'#counter'}}})();
/* Simplified charts: only the raglan stitches, their increases and SIDE stitches either side; shared by every whole-row chart */
var SimpleChart=(function(){var K='rspNext.simpleChart',o={on:false,SIDE:5};
try{o.on=localStorage.getItem(K)==='1'}catch(e){}
function sync(){[].forEach.call(document.querySelectorAll('[data-simple]'),function(b){b.setAttribute('aria-pressed',String(o.on))})}
document.addEventListener('DOMContentLoaded',sync);
document.addEventListener('click',function(e){if(!(e.target.closest&&e.target.closest('[data-simple]')))return;
o.on=!o.on;try{localStorage.setItem(K,o.on?'1':'0')}catch(er){}sync();document.dispatchEvent(new Event('simplechart'))});
return o})();
</script>'''
out = out[:s0] + '\n' + css + out[s1:]
out = out.replace('</style>\n</head>', '</style>\n' + early + '\n</head>', 1)
shell = open(os.path.join(ROOT, 'src/next/shell2.js'), encoding='utf-8').read()
genjs = '\n'.join(open(os.path.join(ROOT, 'src/gen', f), encoding='utf-8').read() for f in ['rag.js', 'gen.js', 'kpf.js', 'genui.js'])
i = out.rindex('</body>')
out = out[:i] + '<script>\n' + shell + '\n</script>\n<script>\n' + genjs + '\n</script>\n' + out[i:]
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(out)
print('ok', len(out))
