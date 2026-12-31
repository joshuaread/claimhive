/* ClaimHive interactive tabs & switches (progressive enhancement) */
(function () {
  function initTabGroup(groupSelector, btnAttr, panelAttr) {
    document.querySelectorAll(groupSelector).forEach(function (group) {
      var buttons = Array.prototype.slice.call(group.querySelectorAll('[' + btnAttr + ']'));
      var panels = Array.prototype.slice.call(group.querySelectorAll('[' + panelAttr + ']'));
      if (!buttons.length || !panels.length) return;

      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var target = btn.getAttribute(btnAttr);
          buttons.forEach(function (b) {
            var active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-selected', active ? 'true' : 'false');
          });
          panels.forEach(function (p) {
            var active = p.getAttribute(panelAttr) === target;
            p.classList.toggle('is-active', active);
            p.hidden = !active;
          });
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTabGroup('[data-tabs="walkthrough"]', 'data-step-tab', 'data-step-panel');
    initTabGroup('[data-tabs="before-after"]', 'data-ba-btn', 'data-ba-panel');
    initTabGroup('[data-tabs="properties"]', 'data-prop-tab', 'data-prop-panel');

    if (window.location.pathname.indexOf('/blog/') === 0) {
      var blogLink = document.querySelector('.ch-nav a.nav-link[href="/blog"]');
      if (blogLink) blogLink.classList.add('active');
    }
  });
})();
