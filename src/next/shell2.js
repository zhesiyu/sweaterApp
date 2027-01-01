(function () {
  var $ = function (id) { return document.getElementById(id); };
  var LS = Prefs;
  var MODES = { '#counter': 'knit', '#planner': 'pattern', '#design': 'design', '#swatch': 'swatch' };
  var body = document.body, lastMode = null;

  function setHH() {
    var h = document.querySelector('header.top');
    document.documentElement.style.setProperty('--hh', (h ? h.offsetHeight : 64) + 'px');
  }

  /* ---------- modes ---------- */
  function applyMode() {
    var mode = MODES[location.hash] || 'knit';
    body.setAttribute('data-mode', mode);
    LS.set('rspNext.mode', location.hash in MODES ? location.hash : '#counter');
    var nav = { navCounter: 'knit', navPlanner: 'pattern', navDesign: 'design', navSwatch: 'swatch' };
    Object.keys(nav).forEach(function (id) { var a = $(id); if (!a) return; if (nav[id] === mode) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var live = $('live');
    if (mode === 'design' && live.parentNode !== $('previewSlot')) $('previewSlot').appendChild(live);
    if (mode === 'pattern' && live.parentNode !== $('overviewSlot')) $('overviewSlot').appendChild(live);
    if (mode !== lastMode) {
      closeSheets();
      if (lastMode !== null) window.scrollTo(0, 0);
      lastMode = mode;
      setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 30);
    }
    if (mode === 'design') { applyStep(); renderImpact(); }
    setHH();
  }
  window.addEventListener('hashchange', function () { setTimeout(applyMode, 0); });

  /* ---------- design steps ---------- */
  var STEP_IDS = ['gauge', 'neck', 'yoke', 'body', 'sleeves', 'bustsr', 'collar', 'lock', 'yarn'];
  var step = LS.get('rspNext.step'); if (STEP_IDS.indexOf(step) < 0) step = 'gauge';
  var applying = false;
  function applyStep() {
    applying = true;
    var secs = document.querySelectorAll('#inputs details.sec');
    for (var i = 0; i < secs.length; i++) {
      var on = secs[i].id === 'sec-' + step;
      secs[i].classList.toggle('on', on);
      if (!secs[i].open) secs[i].open = true;
    }
    var bs = document.querySelectorAll('#steps button');
    for (var j = 0; j < bs.length; j++) {
      var cur = bs[j].getAttribute('data-step') === step;
      if (cur) bs[j].setAttribute('aria-current', 'step'); else bs[j].removeAttribute('aria-current');
      bs[j].classList.toggle('past', STEP_IDS.indexOf(bs[j].getAttribute('data-step')) < STEP_IDS.indexOf(step));
    }
    var k = STEP_IDS.indexOf(step);
    $('stepPrev').disabled = k === 0;
    $('stepNext').textContent = k === STEP_IDS.length - 1 ? 'See the pattern →' : 'Next →';
    var b = document.querySelector('#steps button[aria-current]');
    if (b && b.scrollIntoView && window.innerWidth < 1100) { var r = $('steps'); r.scrollLeft = b.offsetLeft - 16; }
    applying = false;
  }
  function goStep(s, scroll) {
    step = s; LS.set('rspNext.step', s); applyStep();
    if (scroll) { var f = document.querySelector('.design-form'); if (f && f.getBoundingClientRect().top < 0) window.scrollTo(0, f.getBoundingClientRect().top + window.pageYOffset - 90); }
  }
  window.__goStep = function (s) { if (STEP_IDS.indexOf(s) >= 0) goStep(s, false); var f = document.querySelector('.design-form'); if (f) window.scrollTo(0, Math.max(0, f.getBoundingClientRect().top + window.pageYOffset - 90)); };
  $('steps').addEventListener('click', function (e) { var b = e.target.closest('button[data-step]'); if (b) goStep(b.getAttribute('data-step'), true); });
  $('stepPrev').addEventListener('click', function () { var k = STEP_IDS.indexOf(step); if (k > 0) goStep(STEP_IDS[k - 1], true); });
  $('stepNext').addEventListener('click', function () { var k = STEP_IDS.indexOf(step); if (k < STEP_IDS.length - 1) goStep(STEP_IDS[k + 1], true); else location.hash = '#planner'; });
  $('advOn').checked = LS.get('rspNext.adv') === '1';
  function applyAdv() { $('inputs').classList.toggle('show-adv', $('advOn').checked); LS.set('rspNext.adv', $('advOn').checked ? '1' : '0'); }
  $('advOn').addEventListener('change', applyAdv); applyAdv();
  Prefs.on('adv', function (v) { $('advOn').checked = v === '1'; applyAdv(); });
  Prefs.on('step', function (v) { if (STEP_IDS.indexOf(v) >= 0) goStep(v, false); });
  if (window.MutationObserver) new MutationObserver(function () { if (!applying) applyStep(); }).observe($('inputs'), { childList: true });
  /* stop the section summaries from closing a step */
  $('inputs').addEventListener('click', function (e) { var s = e.target.closest('details.sec > summary'); if (s) e.preventDefault(); });

  /* ---------- impact banner ---------- */
  function counts() { try { return window.__counterDebug.state().counts; } catch (e) { return null; } }
  function renderImpact() {
    var el = $('impact'), c = counts(), lk = $('f-lockRows'); if (!el) return;
    var done = c ? c.yoke : 0, lock = lk ? (parseInt(lk.value, 10) || 0) : 0;
        var h;
    var yk = document.querySelector('#ctrPhases [data-phase="yoke"] small'), later = c && ((c.body + c.sleeve1 + c.sleeve2) > 0 || (yk && yk.textContent.indexOf('✓') === 0));
    if (later) { el.setAttribute('data-k', 'warn'); h = '<b>The yoke is knitted' + (c.body ? ' and you are into the body' : '') + '.</b> Changes to the neck, yoke or cast-on would no longer match your knitting.'; }
    else if (done > lock) { el.setAttribute('data-k', 'warn'); h = '<b>You have ticked ' + done + ' yoke rows, but only ' + (lock ? 'rows 1–' + lock + ' are' : 'none are') + ' protected.</b> A change here can move stitches in rows you have already knitted. <button type="button" class="btn" id="lockNow">Protect rows 1–' + done + '</button>'; }
    else if (lock > 0) { el.setAttribute('data-k', 'safe'); h = '<b>Rows 1–' + lock + ' stay as you knitted them.</b> Changes apply from row ' + (lock + 1) + ' on' + (done ? ' (you have ticked ' + done + ')' : '') + '. Change this in Knitted so far.'; }
    else { el.setAttribute('data-k', 'free'); h = '<b>Nothing knitted yet.</b> Every change applies from the cast-on.'; }
    el.innerHTML = h;
    var b = $('lockNow');
    if (b) b.addEventListener('click', function () { var f = $('f-lockRows'); if (!f) return; f.value = String(done); f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); setTimeout(renderImpact, 50); });
  }
  $('inputs').addEventListener('input', function () { setTimeout(renderImpact, 0); });

  /* ---------- progress pill ---------- */
  function renderPill() {
    if (window.__genActive && window.__genActive()) return;
    var m = $('ckSumMain'), sel = $('ckPhase'); if (!m || !sel) return;
    var ph = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : '';
    var t = m.textContent, r = /(Row|Round) (\d+) of (\d+)/.exec(t), pct = 0, txt;
    if (r) { pct = Math.round(100 * (+r[2] - 1) / +r[3]); txt = '<b>' + ph + '</b> ' + r[1].toLowerCase() + ' ' + r[2] + '<span class="of">/' + r[3] + '</span>'; }
    else if (/complete/.test(t)) { pct = 100; txt = '<b>' + ph + '</b> done'; }
    else txt = '<b>' + ph + '</b>';
    $('pillTxt').innerHTML = txt;
    $('pillRing').style.setProperty('--p', pct);
  }

  /* ---------- sheets ---------- */
  var opener = null;
  function openSheet(id, from) {
    closeSheets(); opener = from || null;
    var s = $(id); s.hidden = false; body.classList.add('sheet-open');
    if (id === 'rowsSheet') { $('rowsSlot').appendChild($('checkCard')); setTimeout(function () { var j = $('ckJump2'); if (j) { var y = window.pageYOffset; j.click(); window.scrollTo(0, y); } }, 30); }
    var f = s.querySelector('[data-close]'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeSheets() {
    var any = false;
    ['setSheet', 'rowsSheet', 'mileSheet'].forEach(function (id) { var s = $(id); if (s && !s.hidden) { s.hidden = true; any = true; } });
    if ($('checkCard').parentNode !== $('rowsHome')) $('rowsHome').appendChild($('checkCard'));
    body.classList.remove('sheet-open');
    if (any && opener) { try { opener.focus({ preventScroll: true }); } catch (e) {} opener = null; }
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) { closeSheets(); return; }
    if (e.target.classList && e.target.classList.contains('sheet')) closeSheets();
    var mn = $('knitMenu'); if (mn.open && !e.target.closest('#knitMenu')) mn.open = false;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeSheets(); $('knitMenu').open = false; } });
  $('setBtn').addEventListener('click', function () { openSheet('setSheet', this); });
  $('allRowsBtn').addEventListener('click', function () { openSheet('rowsSheet', this); });
  $('menuJump').addEventListener('click', function () { $('knitMenu').open = false; $('ctrRowBtn').click(); });

  /* ---------- milestone when a part is finished ---------- */
  var ORDER = ['yoke', 'body', 'sleeve1', 'sleeve2'], doneSeen = null;
  function phaseDone() {
    var o = {}; ORDER.forEach(function (p) { var b = document.querySelector('#ctrPhases [data-phase="' + p + '"] small'); o[p] = !!(b && b.textContent.indexOf('✓') === 0); }); return o;
  }
  function checkMile() {
    var now = phaseDone(), sel = document.querySelector('#ctrPhases [aria-selected="true"]');
    if (doneSeen && sel) {
      var p = sel.getAttribute('data-phase');
      if (now[p] && !doneSeen[p] && body.getAttribute('data-mode') === 'knit' && !(window.__genActive && window.__genActive())) {
        var nx = null; for (var i = ORDER.indexOf(p) + 1; i < ORDER.length; i++) if (!now[ORDER[i]]) { nx = ORDER[i]; break; }
        var name = sel.firstChild ? sel.firstChild.textContent : p;
        $('mileTitle').textContent = name + ' finished';
        if (nx) {
          var nb = document.querySelector('#ctrPhases [data-phase="' + nx + '"]'), nn = nb.firstChild.textContent;
          $('mileTxt').textContent = 'Every row of the ' + name.toLowerCase() + ' is ticked off. Next up: ' + nn + ' (' + nb.querySelector('small').textContent.replace(/^0 \/ /, '').replace(' done', '') + ' rows). Its first row and what to do are shown as soon as you switch.';
          $('mileGo').hidden = false; $('mileGo').textContent = 'Start ' + nn.toLowerCase(); $('mileGo').setAttribute('data-next', nx);
        } else { $('mileTxt').textContent = 'That was the last part. Time to weave in the ends and block it.'; $('mileGo').hidden = true; }
        openSheet('mileSheet');
      }
    }
    doneSeen = now;
  }
  $('mileGo').addEventListener('click', function () { var nx = this.getAttribute('data-next'), b = document.querySelector('#ctrPhases [data-phase="' + nx + '"]'); closeSheets(); if (b) b.click(); });

  /* ---------- pattern table of contents ---------- */
  $('toc').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-go]'); if (!b) return;
    var t = $(b.getAttribute('data-go')); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hh'), 10) || 64) - (window.innerWidth < 1100 ? 64 : 16), behavior: 'smooth' });
  });
  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (!en.isIntersecting) return; var bs = document.querySelectorAll('#toc button'); for (var i = 0; i < bs.length; i++) { var on = bs[i].getAttribute('data-go') === en.target.id; if (on) { bs[i].setAttribute('aria-current', 'true'); var r = $('toc'); if (window.innerWidth < 1100) r.scrollLeft = bs[i].parentNode.offsetLeft - 16; } else bs[i].removeAttribute('aria-current'); } });
    }, { rootMargin: '-30% 0px -60% 0px' });
    ['pOverview', 'pLace', 'pChart', 'pText', 'pRows'].forEach(function (id) { if ($(id)) io.observe($(id)); });
  }

  /* ---------- swatch: chart / fabric on small screens ---------- */
  function pane(pv) { $('swGrid').classList.toggle('show-pv', pv); $('swPaneC').setAttribute('aria-pressed', String(!pv)); $('swPaneF').setAttribute('aria-pressed', String(pv)); setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 20); }
  $('swPaneC').addEventListener('click', function () { pane(false); });
  $('swPaneF').addEventListener('click', function () { pane(true); });

  if ($('swLibBox') && window.innerWidth > 980) $('swLibBox').open = true;

  /* ---------- watchers ---------- */
  if (window.MutationObserver) {
    var mo = new MutationObserver(function () { renderPill(); if (body.getAttribute('data-mode') === 'design') renderImpact(); });
    mo.observe($('ckSumMain'), { childList: true, subtree: true, characterData: true });
    new MutationObserver(checkMile).observe($('ctrPhases'), { childList: true, subtree: true, characterData: true });
  }
  window.addEventListener('resize', setHH);
  window.__shellPill = renderPill;
  renderPill(); checkMile(); applyMode();
})();
