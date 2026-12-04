// Chapters: a page split into a few named parts (like Learn, Play, Build),
// each with one row of cards that swipes on phones and has arrows and
// See all on computers. Used by the home page and the Tools page.
// Styles: "Home chapters" in styles/toys.css.

(function () {
  var esc = window.Web3Common.esc;

  // ch: { id, anchor, icon, color, title, line, phone, more: { label, href } }
  // phone: an optional line shown on phones instead of line ("5 toys. Swipe to see them all.").
  // items: the <li> cards, already built.
  function html(ch, items) {
    var id = ch.anchor || 'ch-' + ch.id;
    return '<section class="chapter chapter--' + esc(ch.color || 'yellow') + '" aria-labelledby="' + esc(id) + '">' +
      '<div class="chapter-head"><div class="chapter-words"><h2 class="chapter-title" id="' + esc(id) + '">' +
      (ch.icon ? '<span class="chapter-icon" aria-hidden="true">' + esc(ch.icon) + '</span>' : '') + esc(ch.title) + '</h2>' +
      (ch.line ? '<p class="chapter-line">' + (ch.phone ? '<span class="ch-wide">' + esc(ch.line) + '</span><span class="ch-phone">' + esc(ch.phone) + '</span>' : esc(ch.line)) + '</p>' : '') + '</div>' +
      (items.length > 1 ? '<div class="chapter-nav"><button type="button" class="chapter-arrow" data-row-step="-1" aria-label="Back">←</button>' +
      '<button type="button" class="chapter-arrow" data-row-step="1" aria-label="More">→</button>' +
      '<button type="button" class="chapter-all" data-row-all aria-expanded="false">See all ' + items.length + '</button></div>' : '') + '</div>' +
      '<ul class="tile-grid chapter-row">' + items.join('') + '</ul>' +
      (ch.more ? '<a class="chapter-more" href="' + esc(ch.more.href) + '">' + esc(ch.more.label) + ' →</a>' : '') + '</section>';
  }

  // Arrows move a row by about one screen of cards; See all lays it out as
  // a grid (and back). Call once per page with the element that holds them.
  function bind(root) {
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { fit(root); }, 150); });
    root.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-row-step],[data-row-all]');
      if (!b) return;
      var sec = b.closest('.chapter');
      var row = sec.querySelector('.chapter-row');
      if (b.hasAttribute('data-row-all')) {
        var open = sec.classList.toggle('is-all');
        b.setAttribute('aria-expanded', String(open));
        b.textContent = open ? 'Show less' : 'See all ' + row.children.length;
        if (!open) row.scrollLeft = 0;
        return;
      }
      var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      row.scrollBy({ left: Number(b.getAttribute('data-row-step')) * row.clientWidth * 0.9, behavior: calm ? 'auto' : 'smooth' });
    });
  }

  // Rows whose cards all fit need no arrows or See all: hide them.
  function fit(root) {
    root.querySelectorAll('.chapter').forEach(function (sec) {
      var row = sec.querySelector('.chapter-row');
      var nav = sec.querySelector('.chapter-nav');
      if (!row || !nav || sec.classList.contains('is-all')) return;
      nav.classList.toggle('is-idle', row.scrollWidth <= row.clientWidth + 2);
    });
  }

  window.Web3Chapters = { html: html, bind: bind, fit: fit };
})();
