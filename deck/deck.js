(function () {
  var stage = document.getElementById('stage');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var countEl = document.getElementById('count');
  var cur = 0;
  var step = 0;
  var allMode = false;

  function fit() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = 'scale(' + s + ')';
  }

  function maxStep(slide) {
    var m = -1;
    slide.querySelectorAll('.b').forEach(function (el) {
      m = Math.max(m, parseInt(el.getAttribute('data-b'), 10));
    });
    return m + 1;
  }

  function render(revealAll) {
    var slide = slides[cur];
    slide.querySelectorAll('.b').forEach(function (el) {
      var n = parseInt(el.getAttribute('data-b'), 10);
      el.classList.toggle('in', revealAll || n < step);
    });
    slide.classList.toggle('s1', revealAll || step >= 1);
    slide.classList.toggle('s2', revealAll || step >= maxStep(slide));
    countEl.textContent = (cur + 1) + ' / ' + slides.length + '  ' + slide.getAttribute('data-title');
    var counts = slide.querySelectorAll('.p-to .count');
    counts.forEach(function (c) {
      var visible = revealAll || step >= 1;
      if (visible && !c.dataset.done) {
        c.dataset.done = '1';
        var from = +c.dataset.from, to = +c.dataset.to, t0 = null;
        (function tick(t) {
          if (!t0) t0 = t;
          var p = Math.min((t - t0) / 1400, 1);
          c.textContent = Math.round(from + (to - from) * p);
          if (p < 1) c._raf = requestAnimationFrame(tick);
        })(performance.now());
      }
    });
  }

  function show(i, startStep) {
    cur = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, k) { s.classList.toggle('active', k === cur); });
    step = allMode ? maxStep(slides[cur]) : (startStep || 0);
    slides[cur].querySelectorAll('.count[data-done]').forEach(function (c) {
      delete c.dataset.done;
      c.textContent = c.dataset.from;
    });
    render(allMode);
    history.replaceState(null, '', '#' + (cur + 1));
  }

  function next() {
    var m = maxStep(slides[cur]);
    if (step < m) { step++; render(false); }
    else if (cur < slides.length - 1) show(cur + 1, 0);
  }

  function prev() {
    if (allMode) { if (cur > 0) show(cur - 1, 0); return; }
    if (step > 0) { step--; render(false); }
    else if (cur > 0) {
      var p = slides[cur - 1];
      show(cur - 1, 0);
      step = maxStep(p);
      render(false);
    }
  }

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown' || e.key === 'Enter') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'Backspace') { e.preventDefault(); prev(); }
    else if (e.key === 'Home') show(0, 0);
    else if (e.key === 'End') show(slides.length - 1, 0);
    else if (e.key === 'f' || e.key === 'F') {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen();
    } else if (e.key === 'p' || e.key === 'P') window.print();
  });
  document.getElementById('viewport').addEventListener('click', function (e) {
    if (e.clientX < window.innerWidth * 0.2) prev(); else next();
  });
  window.addEventListener('resize', fit);
  window.addEventListener('beforeprint', function () { document.body.classList.add('print'); document.querySelectorAll('.count').forEach(function (c) { cancelAnimationFrame(c._raf); c.textContent = c.dataset.to; c.dataset.done = '1'; }); slides.forEach(function (s) { s.classList.add('s1', 's2'); }); });
  window.addEventListener('afterprint', function () { document.body.classList.remove('print'); show(cur, step); });

  fit();
  var start = parseInt((location.hash || '#1').slice(1), 10) - 1 || 0;
  var q = new URLSearchParams(location.search);
  allMode = q.get('all') === '1';
  show(start, 0);
  window.__deck = { show: show, next: next, prev: prev, all: function () { allMode = true; step = maxStep(slides[cur]); render(true); }, count: slides.length };
})();
