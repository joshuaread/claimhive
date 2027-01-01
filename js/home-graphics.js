/**
 * Homepage graphics: the hive diagram (#hive) and the claim run board (#chs),
 * both carried over from the previous homepage and restyled for the
 * "one adjuster's day" homepage. Each animation starts when its graphic
 * scrolls into view, pauses while it is off screen, and is replaced by the
 * finished static state under prefers-reduced-motion. The markup is complete
 * without JavaScript.
 */
(function () {
  'use strict';
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(reduceQuery && reduceQuery.matches); }
  var hasIO = 'IntersectionObserver' in window;

  /* Watch an element: onView(visible) whenever it enters or leaves the viewport. */
  function watch(el, onView, threshold) {
    if (!hasIO) { onView(true); return null; }
    var io = new IntersectionObserver(function (entries) {
      onView(entries[entries.length - 1].isIntersecting);
    }, { threshold: threshold || 0 });
    io.observe(el);
    return io;
  }

  /* ------------------------------------------------------------------
     Hive diagram: CSS pulse streams and idle float run only while the
     diagram is on screen (.hg-live). Pointer parallax on fine pointers.
     ------------------------------------------------------------------ */
  (function () {
    var section = document.getElementById('hive');
    var stage = document.getElementById('hg-hub');
    if (!section || !stage) return;
    var card = stage.querySelector('.hub-parallax-card');
    var planes = ['plane-bg', 'plane-conduits', 'plane-tier1', 'plane-tier2', 'plane-core', 'plane-chip'].map(function (c) {
      return card ? card.querySelector('.' + c) : null;
    });
    var depth = [[-18, -15], [3, 2.5], [11, 9], [17, 14], [24, 19], [32, 26]];
    var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var inView = false, tx = 0, ty = 0, cx = 0, cy = 0, frame = null;

    function live() {
      var on = inView && !reduced();
      section.classList.toggle('hg-live', on);
      if (!on) stopParallax(true);
    }
    function draw() {
      cx += (tx - cx) * 0.075; cy += (ty - cy) * 0.075;
      card.style.transform = 'perspective(1000px) rotateX(' + (-cy * 8.5).toFixed(2) + 'deg) rotateY(' + (cx * 10).toFixed(2) + 'deg)';
      for (var i = 0; i < planes.length; i++) {
        if (planes[i]) planes[i].style.transform = 'translate3d(' + (cx * depth[i][0]).toFixed(2) + 'px, ' + (cy * depth[i][1]).toFixed(2) + 'px, 0)';
      }
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) frame = requestAnimationFrame(draw);
      else frame = null;
    }
    function stopParallax(reset) {
      if (frame) { cancelAnimationFrame(frame); frame = null; }
      if (reset && card) {
        tx = ty = cx = cy = 0;
        card.style.transform = '';
        planes.forEach(function (p) { if (p) p.style.transform = ''; });
      }
    }
    if (card && fine) {
      section.addEventListener('mousemove', function (e) {
        if (!inView || reduced()) return;
        var r = stage.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
        ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
        if (!frame) frame = requestAnimationFrame(draw);
      });
      section.addEventListener('mouseleave', function () {
        tx = 0; ty = 0;
        if (!frame && !reduced()) frame = requestAnimationFrame(draw);
      });
    }
    watch(section, function (v) { inView = v; live(); }, 0.1);
    if (reduceQuery) {
      if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', live);
      else if (reduceQuery.addListener) reduceQuery.addListener(live);
    }
  })();

  /* ------------------------------------------------------------------
     Claim run board. Timeline, node positions and edge paths are from
     js/claim-run.js (previous homepage); the nodes, edges and chips are
     now in the HTML so the board reads without JavaScript.
     ------------------------------------------------------------------ */
  (function () {
    var root = document.getElementById('chs');
    if (!root) return;
    var stage = document.getElementById('chsStage'), box = document.getElementById('chsBox');
    var svg = document.getElementById('chsSvg');
    if (!stage || !box || !svg) return;

    /* Swarm clock from swarm-v2.html BEATS, played at SPEED x (as before). */
    var SPEED = 1.25, END = 28.6 / SPEED;
    var N = [
      ['email', 'in'], ['photos', 'in'], ['pdf', 'in'], ['voice', 'in'],
      ['sort', 'ag'], ['read', 'ag'], ['wx', 'ag'], ['flag', 'ag'],
      ['lic', 'ag'], ['paper', 'ag'], ['pol', 'ag'], ['dl', 'ag'],
      ['gate', 'hum'], ['carrier', 'ag'], ['fu', 'ag'], ['chk', 'ag'], ['inv', 'ag']];
    var E = [['email', 'sort'], ['photos', 'sort'], ['pdf', 'sort'], ['voice', 'sort'], ['sort', 'read'], ['sort', 'wx'], ['sort', 'flag'], ['flag', 'lic'], ['lic', 'paper'], ['paper', 'gate'], ['read', 'pol'], ['pol', 'dl'], ['pol', 'gate'], ['carrier', 'fu'], ['fu', 'gate'], ['dl', 'gate'], ['chk', 'inv']];
    var EV = [
      [2.0, 'email', 'lit', 'received'], [2.3, 'photos', 'lit', '24 attached'], [2.6, 'pdf', 'lit', 'policy + dec page'], [2.9, 'voice', 'lit', '0:42'],
      [2.6, 'sort', 'work', 'sorting'], [3.2, 'sort', 'work', 'route: new_lead', 'Claim Sorter|route: new_lead'], [3.9, 'sort', 'work', 'filing docs', 'Claim Sorter|filed policy, dec_page, 24 photo'], [4.6, 'sort', 'done', 'filed · handed off'],
      [5.2, 'read', 'work', 'reading policy'], [5.35, 'wx', 'work', 'checking date of loss'], [5.5, 'flag', 'work', 'screening'],
      [6.0, 'read', 'work', 'peril = wind_hail', 'Policy Reader|peril = wind_hail'], [6.4, 'flag', 'work', 'prior denial ≠ flag', 'Red-Flag Screen|prior denial alone → not a flag'],
      [6.8, 'wx', 'done', 'radar_indicated', 'Weather Check|radar_indicated (indicative only)'], [7.1, 'read', 'work', 'policy # · mortgagee', 'Policy Reader|date of loss, policy #, mortgagee read'], [7.6, 'read', 'done', 'fields + evidence'],
      [7.8, 'flag', 'done', 'red flags: none', 'Red-Flag Screen|red flags → none'],
      [8.6, 'lic', 'work', 'checking'], [9.4, 'lic', 'done', 'license + bond found', 'License Check|license + bond → found'],
      [11.0, 'paper', 'work', 'fee review'], [11.5, 'paper', 'work', 'fee within cap', 'Paperwork Drafter|fee review → within cap'], [12.1, 'paper', 'done', 'signature_package', 'Paperwork Drafter|signature_package drafted'],
      [12.6, 'gate', 'wait', 'holds for PA', 'Approval gate|holds for PA'], [13.8, 'gate', 'hum', 'approved · sent', 'PA|approved + sent', 1],
      [14.4, 'pol', 'work', 'building POL'], [15.0, 'pol', 'work', 'deductible $1,000', 'Proof-of-Loss Builder|deductible $1,000 ← dec page'], [15.2, 'dl', 'work', 'statute dates'],
      [15.6, 'pol', 'work', 'totals_match_estimate ✓', 'Proof-of-Loss Builder|totals_match_estimate → pass'], [16.4, 'dl', 'wait', 'needs_human', 'Deadline Watch|statute date → needs_human'], [17.0, 'pol', 'done', 'POL checks pass'],
      [18.0, 'carrier', 'work', 'reading carrier estimate', 'Carrier Pushback|carrier letter classified'], [19.0, 'carrier', 'done', 'gap found', 'Carrier Pushback|estimate comparison → gap found'],
      [19.4, 'fu', 'work', 'drafting reply'], [20.2, 'fu', 'done', 'reply drafted', 'Follow-up Writer|reply drafted'],
      [20.6, 'gate', 'wait', 'holds for PA', 'Approval gate|holds for PA'], [22.0, 'gate', 'hum', 'approved · sent', 'PA|approved + sent', 1], [22.0, 'dl', 'done', 'PA confirmed date'],
      [22.6, 'chk', 'work', 'check received'], [23.2, 'chk', 'work', 'matched by claim #', 'Check Router|check matched to claim'], [23.8, 'chk', 'done', 'lender_endorsement', 'Check Router|route → lender_endorsement'],
      [24.2, 'inv', 'work', 'tracking'], [24.8, 'inv', 'done', 'invoice not_due', 'Invoice Tracker|invoice → not_due'],
      [25.6, 'gate', 'wait', 'package ready', 'Approval gate|claim package → ready for PA'], [26.9, 'gate', 'hum', 'PA approved ✓', 'PA|claim package approved', 1]
    ];
    var CH = [[5.4, 7.8], [12.6, 13.8], [16.4, 18.6], [20.6, 22.0], [25.6, 26.9]];
    EV.forEach(function (e) { e[0] /= SPEED; }); CH.forEach(function (c) { c[0] /= SPEED; c[1] /= SPEED; });

    var NE = {};
    N.forEach(function (n) {
      var d = stage.querySelector('.chs-n[data-n="' + n[0] + '"]');
      if (d) NE[n[0]] = { el: d, kind: n[1], st: d.querySelector('.chs-ns'), bar: d.querySelector('.chs-bar b') };
    });
    if (Object.keys(NE).length !== N.length) return;
    var paths = svg.querySelectorAll('.chs-e'), PATH = {};
    E.forEach(function (e, i) { PATH[e[0] + '>' + e[1]] = paths[i]; });
    var chips = stage.querySelectorAll('.chs-chip');

    /* Travelling pulses, same schedule as before. */
    var PUL = [], seen = {};
    EV.forEach(function (e) {
      var k = e[1] + e[2] + Math.round(e[0] * 2);
      if ((e[2] === 'work' || e[2] === 'wait') && !seen[k]) {
        seen[k] = 1;
        E.forEach(function (ed) { if (ed[1] === e[1]) PUL.push([e[0] - 0.4, 0.4, PATH[ed[0] + '>' + ed[1]], 0]); });
      }
      if (e[2] === 'hum') E.forEach(function (ed) { if (ed[1] === 'gate') PUL.push([e[0], 0.5, PATH[ed[0] + '>' + ed[1]], 1, 1]); });
    });
    var pdots = PUL.map(function (p) {
      var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('r', 5); c.setAttribute('class', 'chs-p' + (p[3] ? ' hu' : '')); c.style.display = 'none';
      svg.appendChild(c); return c;
    });
    var cnt = document.getElementById('chsCount'), app = document.getElementById('chsApp'),
      pay = document.getElementById('chsPay'), prog = document.getElementById('chsProg');

    function setAt(t) {
      var S = {};
      EV.forEach(function (e) { if (t >= e[0]) S[e[1]] = [e[2], e[3], e[0]]; });
      N.forEach(function (n) {
        var o = NE[n[0]], s = S[n[0]], cls = 'chs-n' + (n[1] === 'in' ? ' in' : '');
        if (s) { cls += ' ' + s[0]; o.st.textContent = s[1]; o.bar.style.width = (s[0] === 'work' ? Math.min(90, 20 + (t - s[2]) * 60) : 100) + '%'; }
        else { o.st.textContent = n[1] === 'in' ? 'waiting' : n[1] === 'hum' ? 'available' : 'standby'; o.bar.style.width = '0'; }
        if (n[1] === 'hum' && !s) cls += ' hu0';
        o.el.className = cls;
      });
      E.forEach(function (e) { PATH[e[0] + '>' + e[1]].setAttribute('class', 'chs-e' + (S[e[0]] && S[e[1]] ? ' on' : '')); });
      PUL.forEach(function (p, i) {
        var u = (t - p[0]) / p[1];
        if (u > 0 && u < 1) { var L = p[2].getTotalLength(), pt = p[2].getPointAtLength(L * (p[4] ? 1 - u : u)); pdots[i].setAttribute('cx', pt.x); pdots[i].setAttribute('cy', pt.y); pdots[i].style.display = ''; }
        else pdots[i].style.display = 'none';
      });
      for (var i = 0; i < chips.length && i < CH.length; i++) chips[i].classList.toggle('on', t >= CH[i][0] && t < CH[i][1]);
      var L2 = EV.filter(function (e) { return e[4] && t >= e[0]; });
      cnt.textContent = L2.filter(function (e) { return !e[5] && e[4].indexOf('Approval gate') !== 0; }).length;
      app.textContent = L2.filter(function (e) { return e[5]; }).length;
      pay.classList.toggle('on', t >= EV[EV.length - 1][0] + 0.3);
      prog.style.width = Math.min(100, t / END * 100) + '%';
    }

    /* Scale the fixed 1000x620 stage to the board width; phones use the vertical flow instead. */
    var phone = window.matchMedia('(max-width: 720px)');
    function fit() { stage.style.transform = phone.matches ? '' : 'scale(' + (box.clientWidth / 1000) + ') translateY(-12px)'; }
    addEventListener('resize', fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(box);
    fit();

    /* Playback clock that can pause off screen and resume where it stopped. */
    var raf = null, t0 = 0, elapsed = 0, playing = false, started = false, finished = false, inView = false;
    function tick(ts) {
      if (!t0) t0 = ts - elapsed * 1000;
      var t = (ts - t0) / 1000;
      elapsed = t;
      setAt(t);
      if (t < END) raf = requestAnimationFrame(tick);
      else { raf = null; playing = false; finished = true; }
    }
    function resume() {
      if (playing || finished || reduced()) return;
      playing = true; t0 = 0; raf = requestAnimationFrame(tick);
    }
    function pause() {
      if (raf) cancelAnimationFrame(raf);
      raf = null; playing = false;
    }
    function play() { pause(); elapsed = 0; started = true; finished = false; resume(); }
    function showFinal() { pause(); started = true; finished = true; setAt(99); }
    window.__chsSeek = function (t) { pause(); started = true; finished = t >= END; elapsed = t; setAt(t); };

    function sync() {
      if (reduced()) { showFinal(); return; }
      if (inView) { if (!started) play(); else resume(); }
      else pause();
    }
    watch(box, function (v) { inView = v; sync(); }, 0.25);
    if (reduced()) showFinal();

    var replay = document.getElementById('chxReplay');
    if (replay) replay.addEventListener('click', function () { if (reduced()) showFinal(); else play(); });

    if (reduceQuery) {
      var onPref = function () {
        if (reduced()) showFinal();
        else { started = false; finished = false; setAt(0); sync(); }
      };
      if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', onPref);
      else if (reduceQuery.addListener) reduceQuery.addListener(onPref);
    }

    /* Video modal, as on the previous homepage: the video loads only when asked for. */
    var modal = document.getElementById('chxModal'), vid = document.getElementById('chxVid'),
      watchBtn = document.getElementById('chxWatch'), xbtn = document.getElementById('chxClose'), opener;
    if (modal && vid && watchBtn && xbtn) {
      watchBtn.addEventListener('click', function (e) {
        opener = e.currentTarget;
        if (!vid.getAttribute('src')) vid.src = vid.getAttribute('data-src');
        modal.classList.add('open'); xbtn.focus();
        if (vid.play) vid.play().catch(function () {});
      });
      var close = function () { modal.classList.remove('open'); vid.pause(); if (opener) opener.focus(); };
      xbtn.addEventListener('click', close);
      modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
      addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) close(); });
    }
  })();
})();
