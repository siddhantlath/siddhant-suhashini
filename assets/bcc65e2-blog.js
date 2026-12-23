/* Blog: Load More (appends the next page's cards) and Copy link. Both degrade gracefully without JS (real pagination link / mailto links). */
(function () {
  'use strict';

  var btn = document.getElementById('blogLoadMore');
  var grid = document.getElementById('blogGrid');
  if (btn && grid && window.fetch && window.DOMParser) {
    btn.addEventListener('click', function (e) {
      var next = btn.getAttribute('data-next');
      if (!next) { return; }
      e.preventDefault();
      var wrap = btn.parentNode;
      wrap.classList.add('is-loading');
      fetch(next, { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) { throw new Error('bad'); } return r.text(); })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          doc.querySelectorAll('#blogGrid > article').forEach(function (card) { grid.appendChild(document.importNode(card, true)); });
          var more = doc.getElementById('blogLoadMore');
          if (more && more.getAttribute('data-next')) {
            btn.setAttribute('data-next', more.getAttribute('data-next'));
            btn.setAttribute('href', more.getAttribute('data-next'));
            wrap.classList.remove('is-loading');
          } else {
            wrap.parentNode.removeChild(wrap);
          }
        })
        .catch(function () { window.location.href = next; });
    });
  }

  document.querySelectorAll('.blog-share__copy').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = b.getAttribute('data-url');
      var done = function () { var t = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = t; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copy this link', url); });
      } else {
        window.prompt('Copy this link', url);
      }
    });
  });
})();
