// Builds the home page from data/home.json and data/ranks.json: a one line
// tagline, then every toy as its own little logo card (js/home-cards.js),
// grouped by small labels.

(function () {
  var C = window.Web3Common;
  var esc = C.esc;
  var app = document.getElementById('app');
  var site = window.WEB3TOYS;
  var progress = Web3Progress.load(window.localStorage);
  // The release schedule (js/releases.js) decides which scheduled toys are
  // live; if it cannot load, home.json's own status is used.
  var R = window.Web3Releases;
  var rel = R ? R.load().catch(function () { return null; }) : Promise.resolve(null);
  var homeData, rankList, timer;
  Promise.all([C.loadJson('data/home.json'), C.loadJson('data/ranks.json'), rel])
    .then(function (r) { homeData = r[0]; rankList = r[1].ranks; R = r[2]; render(homeData, rankList); tick(); })
    .catch(function (err) { app.innerHTML = C.loadError(err); });

  // Pro changed (logged in, paid, code redeemed): redraw for early access.
  document.addEventListener('web3toys:pro', function () { if (homeData && R) render(homeData, rankList); });
  // A Pro early toy: get a fresh early-access pass first (api/pro-pass.js).
  app.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-pro-early]');
    if (!a || !window.Web3Pro) return;
    e.preventDefault();
    window.Web3Pro.pass(true).then(function () { location.href = a.href; });
  });

  // Countdowns on locked cards; when one reaches zero the page redraws and
  // the toy moves up to its section.
  function tick() {
    if (!R || timer) return;
    timer = setInterval(function () {
      var redraw = false;
      app.querySelectorAll('[data-cd]').forEach(function (el) {
        var at = new Date(Number(el.getAttribute('data-cd')));
        var left = R.countdown(at);
        if (at.getTime() <= R.now().getTime()) redraw = true;
        el.textContent = left;
      });
      if (redraw) R.load().then(function () { render(homeData, rankList); });
    }, 1000);
  }

  function rinfo(c) {
    return R && R.toy(c.id) ? R.info(c.id) : null;
  }

  // A real picture in images/covers/crypto_in_5.png (for the card
  // "crypto-in-5") goes on top of the drawn card as soon as it exists.
  function coverPath(id) {
    return 'images/covers/' + id.replace(/-/g, '_') + '.png';
  }

  function tile(c, live, shelf) {
    var ri = rinfo(c);
    if (!live && ri) return locked(c, ri);
    var cert = live && progress.certificates[c.id];
    var said = c.title + (c.topic ? ', ' + c.topic : '') + '. ' + (c.blurb || '') + (live ? '' : ' Coming soon.') + (cert ? ' Completed.' : '');
    var inner = (Web3Cards.card(c.id, c.title, esc) || '<span class="xtitle">' + esc(c.title) + '</span>') +
      '<img class="tile-img" src="' + coverPath(c.id) + '" alt="" loading="lazy" onload="this.parentNode.classList.add(\'has-cover\')" onerror="this.remove()" />' +
      (cert ? '<span class="tile-sticker tile-done" aria-hidden="true">✓</span>' : '') +
      (live && ri && ri.isNew ? '<span class="tile-sticker tile-new" aria-hidden="true">New</span>' : '') +
      (live ? '' : '<span class="tile-sticker tile-soon" aria-hidden="true">Soon</span>');
    var cls = 'xcard xcard--' + esc(c.id);
    var cap = [];
    if (shelf) {
      if (c.time && c.time !== shelf.tag) cap.push(esc(c.time));
      if (shelf.tag) cap.push(esc(shelf.tag));
    }
    return '<li>' + (live
      ? '<a class="' + cls + '" href="' + esc(c.path) + '" aria-label="' + esc(said) + '">' + inner + '</a>'
      : '<div class="' + cls + ' is-soon" role="img" aria-label="' + esc(said) + '">' + inner + '</div>') +
      (cap.length ? '<p class="tile-cap" aria-hidden="true">' + cap.join(' · ') + (cert ? '<b>✓ Done</b>' : '') + '</p>' : '') + '</li>';
  }

  // A scheduled toy that is not out yet: its cover with a lock, the day it
  // unlocks, a countdown in the last 7 days, and Notify me. The card opens
  // the teaser page (soon/).
  function locked(c, ri) {
    var early = R.proEarly && R.proEarly(c.id);
    if (early && site.pro && site.pro.active() && c.path) return proOpen(c, ri);
    var future = ri.at && ri.at.getTime() > R.now().getTime();
    var when = future ? 'Unlocks ' + R.dayLabel(ri.at) : 'Coming soon';
    var said = c.title + '. ' + (ri.toy.hook || c.blurb || '') + ' ' + when + '.';
    var href = 'soon/?toy=' + encodeURIComponent(c.id);
    var inner = (Web3Cards.card(c.id, c.title, esc) || '<span class="xtitle">' + esc(c.title) + '</span>') +
      '<img class="tile-img" src="' + coverPath(c.id) + '" alt="" loading="lazy" onload="this.parentNode.classList.add(\'has-cover\')" onerror="this.remove()" />' +
      '<span class="tile-sticker tile-lock" aria-hidden="true">🔒</span>';
    var cd = future ? '<span data-cd="' + ri.at.getTime() + '">' + R.countdown(ri.at) + '</span>' : '';
    return '<li class="tile-locked"><a class="xcard xcard--' + esc(c.id) + ' is-soon is-locked" href="' + href + '" aria-label="' + esc(said) + '">' + inner + '</a>' +
      '<p class="tile-when"><span class="tile-name">' + esc(c.title) + '</span><b>' + esc(when) + '</b>' + cd + '</p>' +
      (early ? '<a class="tile-notify tile-pro" href="pro/">★ Play it now with Pro</a>' : '<a class="tile-notify" href="' + href + '#notify">' + (R.asked(c.id) ? '✓ We will tell you' : '🔔 Notify me') + '</a>') + '</li>';
  }

  // Pro players: a toy in its 24 hour early window is open to them.
  function proOpen(c, ri) {
    var said = c.title + '. ' + (ri.toy.hook || c.blurb || '') + ' Pro early access: open now.';
    var inner = (Web3Cards.card(c.id, c.title, esc) || '<span class="xtitle">' + esc(c.title) + '</span>') +
      '<img class="tile-img" src="' + coverPath(c.id) + '" alt="" loading="lazy" onload="this.parentNode.classList.add(\'has-cover\')" onerror="this.remove()" />' +
      '<span class="tile-sticker tile-new tile-pro-early" aria-hidden="true">★ Pro early</span>';
    return '<li><a class="xcard xcard--' + esc(c.id) + '" href="' + esc(c.path) + '" data-pro-early aria-label="' + esc(said) + '">' + inner + '</a></li>';
  }

  // The box at the top: a small news chip, one fixed headline, one line,
  // one button, and three real toy cards fanned out beside it.
  // Words: data/home.json "intro".
  function intro(home, rank, played, news) {
    var t = home.intro;
    var rankChip = !played ? '' : '<a class="rank-link" href="progress/" aria-label="Your rank: ' + esc(rank.name) + '. Open My Progress">' +
      '<span class="rank-badge rank-badge--name">' + esc(rank.name) + '</span></a>';
    if (!t) return '<h1 class="tagline">' + esc(home.tagline) + '</h1>' + rankChip;
    var byId = {};
    home.shelves.forEach(function (sh) { sh.cards.forEach(function (x) { byId[x.id] = x; }); });
    var fan = (t.cards || []).map(function (id, i) {
      var c = byId[id];
      if (!c) return '';
      var art = window.Web3Cards ? Web3Cards.card(id, c.title, esc) : null;
      var inner = '<span class="hh-card hh-card--' + i + ' xcard xcard--' + esc(id) + '">' + (art || '<span class="xtitle">' + esc(c.title) + '</span>') + '</span>';
      return c.path ? '<a href="' + esc(c.path) + '" tabindex="-1">' + inner + '</a>' : inner;
    }).join('');
    return '<section class="home-hero" aria-labelledby="hh-title"><div class="hh-copy">' +
      ((news || rankChip) ? '<div class="hh-top">' + news + rankChip + '</div>' : '') +
      '<h1 class="hh-title" id="hh-title">' + esc(t.title) + '</h1>' +
      '<p class="hh-line">' + esc(t.line) + '</p>' +
      '<a class="btn btn--ink hh-cta" href="' + esc(t.ctaHref) + '">' + esc(t.cta) + ' →</a></div>' +
      '<div class="hh-fan" aria-hidden="true">' + fan + '</div></section>';
  }

  function render(home, ranks) {
    var n = Web3Progress.count(progress);
    var rank = Web3Progress.rankFor(n, ranks);

    app.innerHTML =
      '<div class="home-top">' + intro(home, rank, n > 0, notice(home)) + '</div>' +
      sections(home) +
      outro(home);
  }

  // The last thing before the footer: the same one action as the top.
  function outro(home) {
    var o = home.outro;
    if (!o || !home.intro) return '';
    return '<section class="home-outro"><h2 class="home-outro-title">' + esc(o.title) + '</h2>' +
      (o.line ? '<p class="home-outro-line">' + esc(o.line) + '</p>' : '') +
      '<a class="btn btn--ink home-outro-cta" href="' + esc(home.intro.ctaHref) + '">' + esc(home.intro.cta) + ' →</a></section>';
  }

  // The news chip above the headline: the newest toy, or the next drop,
  // from the release schedule. Short, one tap.
  function notice(home) {
    if (!R) return '';
    var cards = {};
    home.shelves.forEach(function (s) { s.cards.forEach(function (c) { cards[c.id] = c; }); });
    var now = R.now().getTime();
    var list = R.list();
    var launch = list.filter(function (t) { return t.playableNow; })[0];
    var launchAt = launch ? Date.parse(launch.date) : 0;
    var fresh = list.filter(function (t) { var i = R.info(t.id); return i && i.isNew && cards[t.id] && cards[t.id].path; })[0];
    var next = list.filter(function (t) { var i = R.info(t.id); return i && i.status === 'locked' && i.at && i.at.getTime() > now && t.ready !== undefined; })
      .sort(function (a, b) { return R.info(a.id).at - R.info(b.id).at; })[0];
    var msg = null;
    if (fresh) msg = { icon: '🆕', text: 'New: ' + cards[fresh.id].title, href: cards[fresh.id].path };
    else if (launchAt && now < launchAt) msg = { icon: '🐣', text: 'Early Bird opens ' + R.dayLabel(new Date(launchAt)), href: 'progress/' };
    else if (launchAt && now - launchAt < 7 * 864e5) msg = { icon: '🎉', text: 'Just launched: 2x coins for early birds', href: '#shelf-beginners' };
    else if (next && R.info(next.id).at.getTime() - now < 7 * 864e5) msg = { icon: '⏳', text: 'Next: ' + ((cards[next.id] || {}).title || next.id) + ', ' + R.dayLabel(R.info(next.id).at), href: 'soon/?toy=' + next.id + '#notify' };
    if (!msg) return '';
    return '<a class="hh-chip" href="' + esc(msg.href) + '"><span aria-hidden="true">' + msg.icon + '</span>' + esc(msg.text) + ' <b aria-hidden="true">→</b></a>';
  }

  // The page in three chapters (data/home.json "chapters"): Learn, Play and
  // Build. Each shows the live cards of its shelves in one row that swipes
  // on phones; on computers it has arrows and See all. A shelf that is in no
  // chapter still shows as its own section after them. Every coming soon toy
  // goes into the folded Coming soon strip, and moves up once it is live.
  function sections(home) {
    var soon = [];
    var byId = {};
    var html = '';
    home.shelves.forEach(function (shelf) {
      byId[shelf.id] = shelf;
      shelf.cards.forEach(function (c) { if (!isLive(c, shelf)) soon.push(c); });
    });
    var used = {};
    var list = (home.chapters && home.chapters.list) || [];
    list.forEach(function (ch) {
      var items = [];
      ch.shelves.forEach(function (id) {
        var shelf = byId[id];
        if (!shelf) return;
        used[id] = true;
        liveCards(shelf).forEach(function (c) { items.push({ c: c, shelf: shelf }); });
      });
      if (items.length) html += chapter(ch, items);
    });
    home.shelves.forEach(function (shelf) {
      if (used[shelf.id]) return;
      var live = liveCards(shelf);
      if (live.length) html += section(shelf, live, true, '');
    });
    // Scheduled toys first, soonest first, then the rest.
    var when = function (c) { var i = rinfo(c); return i && i.at && i.at.getTime() > R.now().getTime() ? i.at.getTime() : Infinity; };
    soon.sort(function (a, b) { return when(a) - when(b); });
    if (soon.length && home.soonSection) html += soonStrip(home.soonSection, soon);
    return html;
  }

  // A shelf's live cards; a toy released in the last 7 days goes first.
  function liveCards(shelf) {
    var live = shelf.cards.filter(function (c) { return isLive(c, shelf); });
    return live.filter(function (c) { var i = rinfo(c); return i && i.isNew; })
      .concat(live.filter(function (c) { var i = rinfo(c); return !(i && i.isNew); }));
  }

  function chapter(ch, items) {
    var id = ch.anchor || 'ch-' + ch.id;
    var n = items.length;
    return '<section class="chapter chapter--' + esc(ch.color || 'yellow') + '" aria-labelledby="' + esc(id) + '">' +
      '<div class="chapter-head"><div class="chapter-words"><h2 class="chapter-title" id="' + esc(id) + '">' +
      (ch.icon ? '<span class="chapter-icon" aria-hidden="true">' + esc(ch.icon) + '</span>' : '') + esc(ch.title) + '</h2>' +
      (ch.line ? '<p class="chapter-line">' + esc(ch.line) + '</p>' : '') + '</div>' +
      '<div class="chapter-nav"><button type="button" class="chapter-arrow" data-row-step="-1" aria-label="Back">←</button>' +
      '<button type="button" class="chapter-arrow" data-row-step="1" aria-label="More">→</button>' +
      '<button type="button" class="chapter-all" data-row-all aria-expanded="false">See all ' + n + '</button></div></div>' +
      '<ul class="tile-grid chapter-row">' + items.map(function (x) { return tile(x.c, true, x.shelf); }).join('') + '</ul>' +
      (ch.more ? '<a class="chapter-more" href="' + esc(ch.more.href) + '">' + esc(ch.more.label) + ' →</a>' : '') + '</section>';
  }

  // Arrows move a row by about one screen of cards; See all lays it out as
  // a grid (and back).
  app.addEventListener('click', function (e) {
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

  // Coming soon: one line that opens to the locked cards (Notify me is inside).
  function soonStrip(shelf, cards) {
    var first = cards[0], fi = rinfo(first);
    var next = fi && fi.at && fi.at.getTime() > R.now().getTime() ? 'Next: ' + first.title + ', ' + R.dayLabel(fi.at) : '';
    return '<details class="shelf soon-strip" id="shelf-' + esc(shelf.id) + '"><summary><span aria-hidden="true">' + esc(shelf.icon || '⏳') + '</span>' +
      '<b>' + cards.length + ' more toys on the way</b><span class="soon-next">' + esc(next) + '</span><span class="soon-open">See them</span></summary>' +
      '<ul class="tile-grid">' + cards.map(function (c) { return tile(c, false); }).join('') + '</ul></details>';
  }

  // A card can set its own status; otherwise its section's status counts.
  function isLive(c, shelf) {
    var i = rinfo(c);
    if (i) return i.status === 'live' && Boolean(c.path);
    return (c.status || shelf.status) === 'live';
  }

  // n cards: the section spans that many grid columns (up to 2 or 3), so
  // small sections can share a row and every card stays the same size.
  function section(shelf, cards, live, extra) {
    var n = cards.length;
    return '<section class="shelf shelf--' + esc(shelf.color || 'yellow') + extra + '" style="--s2:' + Math.min(n, 2) + ';--s3:' + Math.min(n, 3) + '" aria-labelledby="shelf-' + esc(shelf.id) + '">' +
      '<div class="shelf-head"><h2 id="shelf-' + esc(shelf.id) + '" class="shelf-title">' +
      (shelf.icon ? '<span class="shelf-icon" aria-hidden="true">' + esc(shelf.icon) + '</span>' : '') + esc(shelf.title) + '</h2>' +
      (shelf.blurb ? '<p class="shelf-blurb">' + esc(shelf.blurb) + '</p>' : '') + '</div>' +
      '<ul class="tile-grid">' + cards.map(function (c) { return tile(c, live); }).join('') + '</ul></section>';
  }
})();
