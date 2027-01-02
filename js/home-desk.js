/**
 * Homepage mess section: scattered claim files drift in as the visitor scrolls,
 * then settle into one claim card. The markup shows the settled claim by
 * default, including without JavaScript and under prefers-reduced-motion.
 * This script adds .mess-motion only when motion is allowed.
 */
(function () {
  'use strict';

  var track = document.getElementById('mess-track');
  if (!track) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  /* Same queries as the CSS media rules, so both switch at the same size.
     innerWidth differs from the CSS width when a scrollbar takes space. */
  var mobileQuery = window.matchMedia('(max-width: 760px)');
  var shortQuery = window.matchMedia('(max-width: 760px) and (max-height: 760px)');
  var landscapeQuery = window.matchMedia('(max-width: 760px) and (max-height: 480px)');
  var pieces = Array.prototype.slice.call(track.querySelectorAll('[data-piece]'));
  var copy = track.querySelector('.mess-copy');
  var settled = track.querySelector('.settled');

  function startsFor(mobile) {
    return mobile ? [
      {x: 0, y: 0, r: -3},
      {x: 0, y: 0, r: 3},
      {x: 0, y: 0, r: -3},
      {x: 0, y: 0, r: 3},
      {x: 0, y: 0, r: -2},
      {x: 0, y: 0, r: 2},
      {x: 0, y: 0, r: 3}
    ] : [
      {x: -36, y: -28, r: -8},
      {x: 40, y: -32, r: 7},
      {x: -42, y: 28, r: -6},
      {x: 44, y: 30, r: 7},
      {x: -40, y: 8, r: -5},
      {x: 8, y: 12, r: 3},
      {x: 28, y: 6, r: 6}
    ];
  }

  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function progress() {
    var rect = track.getBoundingClientRect();
    var total = track.offsetHeight - window.innerHeight;
    if (total <= 0) return 1;
    return clamp(-rect.top / total);
  }

  function clearMotion() {
    track.classList.remove('mess-motion');
    pieces.forEach(function (el) {
      el.style.transform = '';
      el.style.opacity = '';
    });
    copy.style.transform = '';
    copy.style.opacity = '';
    settled.style.transform = '';
    settled.style.opacity = '';
  }

  function layout() {
    if (reduce.matches) {
      clearMotion();
      return;
    }
    track.classList.add('mess-motion');

    var p = progress();
    var pin = track.querySelector('.mess-pin').getBoundingClientRect();
    var isMobile = mobileQuery.matches;
    var landscape = landscapeQuery.matches;
    var starts = startsFor(isMobile);
    var liftAmount = smooth(clamp((p - 0.38) / 0.14));
    copy.style.opacity = '1';
    var lift = liftAmount * (isMobile ? 0 : -210);
    if (landscape) {
      copy.style.transform = 'translate(0, -50%)';
    } else if (isMobile) {
      copy.style.transform = 'translate(-50%, 0)';
    } else {
      copy.style.transform = 'translate(-50%, calc(-50% + ' + lift.toFixed(1) + 'px))';
    }
    var headline = copy.getBoundingClientRect();

    var shortPhone = shortQuery.matches;
    function settledTransform(shift) {
      if (landscape) return 'translate(0, calc(-50% + ' + shift + 'px))';
      if (shortPhone) return 'translate(-50%, ' + shift + 'px)';
      return 'translate(-50%, calc(-50% + ' + shift + 'px))';
    }
    settled.style.transform = settledTransform(0);
    var target = settled.getBoundingClientRect();
    var cx = target.left + target.width / 2;
    var cy = target.top + target.height / 2;
    var down = smooth(clamp((p - 0.38) / 0.17));
    var inward = isMobile
      ? smooth(clamp((p - 0.38) / 0.42))
      : smooth(clamp((p - 0.55) / 0.27));

    pieces.forEach(function (el, i) {
      var s = starts[i] || {x: 0, y: 0, r: 0};
      el.style.transform = 'none';
      var box = el.getBoundingClientRect();
      var bx = box.left + box.width / 2;
      var by = box.top + box.height / 2;
      var tx = 0, ty = 0, rot = 0, op = 1, sc = 1;
      if (p < 0.38) {
        var t = ease(p / 0.38);
        tx = lerp(s.x, 0, t);
        ty = lerp(s.y, 0, t);
        rot = lerp(s.r, 0, t);
      } else {
        var endX = cx + (i - (pieces.length - 1) / 2) * target.width * 0.07;
        var endY = cy + ((i % 3) - 1) * target.height * 0.12;
        if (isMobile) {
          /* Stay in the two-column layout. Moving every card toward the
             settled-card center is what made the cards cover each other. */
          sc = 1;
          tx = 0;
          ty = 0;
        } else {
          sc = lerp(lerp(1, 0.6, down), 0.42, inward);
          var finalHeadlineBottom = headline.bottom - 210 - lift;
          var half = box.height * 0.6 / 2;
          var midY = el.classList.contains('photo-card')
            ? lerp(by, cy, 0.45)
            : Math.min(Math.max(by, finalHeadlineBottom + 16 + half), pin.bottom - 12 - half);
          var x = lerp(bx, endX, inward);
          var y = lerp(lerp(by, midY, down), endY, inward);
          tx = x - bx;
          ty = y - by;
        }

        var dx = Math.max(headline.left - (bx + tx + box.width * sc / 2), (bx + tx - box.width * sc / 2) - headline.right, 0);
        var dy = Math.max(headline.top - (by + ty + box.height * sc / 2), (by + ty - box.height * sc / 2) - headline.bottom, 0);
        var distance = Math.hypot(dx, dy);
        var clearance = smooth(clamp((distance - 2) / 12));
        op = clearance * (1 - smooth(clamp((p - 0.60) / 0.22)));
        var transition = smooth(clamp((p - 0.38) / 0.05));
        op = lerp(distance <= 0 ? 0 : 1, op, transition);
      }
      if (isMobile) {
        /* Fade the scattered cards out before the settled card appears. */
        op = 1 - smooth(clamp((p - 0.46) / 0.18));
      }
      el.style.opacity = op.toFixed(3);
      el.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
    });

    var card = p < 0.68 ? 0 : ease(clamp((p - 0.68) / 0.24));
    settled.style.opacity = card.toFixed(3);
    settled.style.transform = settledTransform(lerp(18, 0, card).toFixed(1));
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      layout();
    });
  }

  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('resize', onScroll);
  [mobileQuery, shortQuery, landscapeQuery].forEach(function (q) {
    if (q.addEventListener) q.addEventListener('change', onScroll);
  });
  if (reduce.addEventListener) reduce.addEventListener('change', layout);
  layout();
})();
