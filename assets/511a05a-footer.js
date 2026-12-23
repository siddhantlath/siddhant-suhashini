/* Footer accordion: sections are <details>. Open on tablet/desktop (the plain open attribute is already in the HTML), collapsed on phones. */
(function () {
  'use strict';
  var items = document.querySelectorAll('.site-footer__acc');
  if (!items.length || !window.matchMedia) { return; }
  var mq = window.matchMedia('(max-width:560px)');
  function apply() {
    items.forEach(function (d) { if (mq.matches) { d.removeAttribute('open'); } else { d.setAttribute('open', ''); } });
  }
  apply();
  if (mq.addEventListener) { mq.addEventListener('change', apply); } else if (mq.addListener) { mq.addListener(apply); }
  // desktop: the heading is not a toggle
  items.forEach(function (d) {
    var s = d.querySelector('summary');
    if (s) { s.addEventListener('click', function (e) { if (!mq.matches) { e.preventDefault(); } }); }
  });
})();
