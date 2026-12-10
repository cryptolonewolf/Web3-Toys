// The banner at the top of a page that is not a toy (the For Projects pages
// and Become a tester): <body data-cover="ID" data-cover-title="Title">, with
// its drawing in js/home-cards.js. It goes inside the page's first block
// (the hero card on the For Projects kit pages), beside the title on wide
// screens. Pages
// draw themselves after loading, so it is added again whenever it is missing.

(function () {
  var body = document.body;
  var id = body && body.getAttribute('data-cover');
  var app = document.getElementById('app');
  if (!id || !app || !window.Web3Cards) return;
  var title = body.getAttribute('data-cover-title') || document.title.split(/[·|]/)[0].trim();
  var esc = window.Web3Common ? window.Web3Common.esc : function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var busy = false;
  function place() {
    if (busy || app.querySelector('.page-cover')) return;
    // data-cover-host: a CSS selector for the block the banner goes in.
    var host = body.getAttribute('data-cover-host');
    var first = (host && app.querySelector(host)) || app.querySelector('.bk-hero') || app.firstElementChild;
    if (!first || first.tagName === 'NOSCRIPT' || first.classList.contains('page-loader')) return;
    busy = true;
    // data-cover-pals="pair|bull|bear": the mascots (js/pals.js) instead
    // of the drawn banner.
    var pals = body.getAttribute('data-cover-pals');
    var html = pals && window.Web3Pals ? window.Web3Pals.html(pals, 'page-cover page-cover--pals') : window.Web3Cards.cover(id, title, esc);
    // Inside the page's first block: beside the title on wide screens,
    // above it on phones.
    first.insertAdjacentHTML('afterbegin', html);
    first.classList.add('has-cover');
    // Beside exactly as many rows as the text uses (no gap at the bottom).
    first.style.setProperty('--cover-rows', String(Math.max(1, first.children.length - 1)));
    busy = false;
    if (pals && window.Web3Pals) window.Web3Pals.follow();
  }
  new MutationObserver(place).observe(app, { childList: true });
  place();
})();
