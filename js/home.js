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
    // A live toy is one sentence plus its picture, like the quest cards
    // (docs/design-patterns.md 7 and 11); soon toys keep the plain picture.
    if (live && c.hook) {
      return '<li><a class="card ac-tile toy-tile" href="' + esc(c.path) + '" aria-label="' + esc(said) + '">' +
        '<span class="ac-tile-line">' + esc(c.hook) + '</span>' +
        '<span class="ac-tile-pic toy-pic"><span class="' + cls + '">' + inner + '</span><span class="ac-go" aria-hidden="true">→</span></span></a>' +
        (cap.length ? '<p class="tile-cap" aria-hidden="true">' + cap.join(' · ') + (cert ? '<b>✓ Done</b>' : '') + '</p>' : '') + '</li>';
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
    var fan = t.paths ? t.paths.map(path).join('') : t.moments ? t.moments.map(function (m, i) {
      var c = byId[m.toy];
      var card = '<span class="hh-card hh-card--' + i + ' hm">' + moment(m) + '</span>';
      return c && c.path ? '<a href="' + esc(c.path) + '" tabindex="-1">' + card + '</a>' : card;
    }).join('') : (t.cards || []).map(function (id, i) {
      var c = byId[id];
      if (!c) return '';
      var art = window.Web3Cards ? Web3Cards.card(id, c.title, esc) : null;
      var inner = '<span class="hh-card hh-card--' + i + ' xcard xcard--' + esc(id) + '">' + (art || '<span class="xtitle">' + esc(c.title) + '</span>') + '</span>';
      return c.path ? '<a href="' + esc(c.path) + '" tabindex="-1">' + inner + '</a>' : inner;
    }).join('');
    return '<section class="home-hero" aria-labelledby="hh-title"><div class="hh-copy">' +

      '<h1 class="hh-title" id="hh-title">' + colourful(t.title) + '</h1>' +
      '<p class="hh-line">' + esc(t.line) + '</p>' +
      '<a class="btn btn--ink hh-cta" href="' + esc(t.ctaHref) + '">' + esc(t.cta) + '</a></div>' +
      (t.paths ? '<nav class="hh-paths" aria-label="Ways in">' + fan + '</nav>' + DECO + PALS : '<div class="hh-fan" aria-hidden="true">' + fan + '</div>') + '</section>';
  }

  // The headline, one brand colour per word, outlined in ink.
  function colourful(title) {
    var tones = ['coral', 'yellow', 'blue', 'mint', 'violet'];
    return title.split(' ').map(function (w, i) {
      return '<span class="hh-w" style="--w:var(--' + tones[i % tones.length] + ')">' + esc(w) + '</span>';
    }).join(' ');
  }

  // One way in: a drawn picture on its brand colour, a title, one line.
  function path(p) {
    return '<a class="hh-path" href="' + esc(p.href) + '" style="--pc:var(--' + esc(p.color) + ')">' +
      '<span class="hh-path-pic" aria-hidden="true">' + (ART[p.art] || '') + '</span>' +
      '<span class="hh-path-text"><b>' + esc(p.title) + '</b><small>' + esc(p.line) + '</small></span>' +
      '<span class="ac-go" aria-hidden="true">→</span></a>';
  }

  var S = 'fill="none" stroke="#1f1b2e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  var ART = {
    game: '<svg viewBox="0 0 64 64"><path d="M14 22h36a10 10 0 0 1 10 10l-2 12a7 7 0 0 1-12 3l-5-6H23l-5 6a7 7 0 0 1-12-3L4 32a10 10 0 0 1 10-10z" fill="#fff" ' + S + '/><path d="M18 30v10M13 35h10" ' + S + '/><circle cx="44" cy="31" r="3" fill="#ff6b6b" stroke="#1f1b2e" stroke-width="2"/><circle cx="50" cy="37" r="3" fill="#4d9de0" stroke="#1f1b2e" stroke-width="2"/></svg>',
    create: '<svg viewBox="0 0 64 64"><path d="M32 6c9 7 13 17 11 30H21C19 23 23 13 32 6z" fill="#fff" ' + S + '/><circle cx="32" cy="22" r="5" fill="#ffd93d" stroke="#1f1b2e" stroke-width="3"/><path d="M21 32l-8 10 9-1M43 32l8 10-9-1" fill="#ff6b6b" ' + S + '/><path d="M27 42l5 12 5-12" fill="#ffd93d" ' + S + '/></svg>',
    page: '<svg viewBox="0 0 64 64"><rect x="12" y="8" width="40" height="48" rx="6" fill="#fff" ' + S + '/><circle cx="32" cy="24" r="8" fill="#ffd93d" stroke="#1f1b2e" stroke-width="3"/><path d="M20 40h24M24 47h16" ' + S + '/><path d="M44 4l4 5 6 1-4 5 1 6-5-3-6 3 1-6-4-5 6-1z" fill="#a98bff" stroke="#1f1b2e" stroke-width="2.5" stroke-linejoin="round"/></svg>'
  };

  // Web3 doodles in the hero's empty space: linked blocks, a coin,
  // a little network and sparkles. Drawing only, no logos.
  var DECO = '<span class="hh-deco" aria-hidden="true">' +
    '<svg class="hh-d hh-d--chain" viewBox="0 0 150 60"><g ' + S + '><path d="M38 30h18M94 30h18"/></g>' +
      [0, 56, 112].map(function (x, i) { return '<g transform="translate(' + x + ' 8)"><path d="M19 0l19 10v22L19 42 0 32V10z" fill="' + ['#ffd93d', '#4d9de0', '#6bcb77'][i] + '" ' + S + '/><path d="M0 10l19 10 19-10M19 20v22" ' + S + '/></g>'; }).join('') + '</svg>' +
    '<svg class="hh-d hh-d--coin" viewBox="0 0 60 60"><circle cx="30" cy="30" r="24" fill="#ffd93d" ' + S + '/><circle cx="30" cy="30" r="16" ' + S + '/><text x="30" y="37" text-anchor="middle" font-family="Luckiest Guy, sans-serif" font-size="20" fill="#1f1b2e">3</text></svg>' +
    '<svg class="hh-d hh-d--net" viewBox="0 0 90 70"><g ' + S + '><path d="M15 50L45 15 78 40 45 60z M45 15v45"/></g><circle cx="15" cy="50" r="7" fill="#ff6b6b" stroke="#1f1b2e" stroke-width="3"/><circle cx="45" cy="15" r="7" fill="#a98bff" stroke="#1f1b2e" stroke-width="3"/><circle cx="78" cy="40" r="7" fill="#4d9de0" stroke="#1f1b2e" stroke-width="3"/><circle cx="45" cy="60" r="7" fill="#6bcb77" stroke="#1f1b2e" stroke-width="3"/></svg>' +
    '<svg class="hh-d hh-d--spark" viewBox="0 0 40 40"><path d="M20 2l4 14 14 4-14 4-4 14-4-14-14-4 14-4z" fill="#ffd93d" stroke="#1f1b2e" stroke-width="2.5" stroke-linejoin="round"/></svg>' +
    '<svg class="hh-d hh-d--spark2" viewBox="0 0 40 40"><path d="M20 2l4 14 14 4-14 4-4 14-4-14-14-4 14-4z" fill="#ff6b6b" stroke="#1f1b2e" stroke-width="2.5" stroke-linejoin="round"/></svg>' +
    '</span>';

  // The two mascots on the right of the home hero: the bull holding up the
  // web3 block and the bear with a toy robot. Two layers, so they follow
  // the mouse at different depths (see follow()).
  var PALS = '<span class="hh-pals" aria-hidden="true"><span class="hh-pals-in">' +
    '<img class="hh-pal hh-pal--bull" src="images/home/hero-bull.webp" width="211" height="440" alt="" decoding="async">' +
    '<img class="hh-pal hh-pal--bear" src="images/home/hero-bear.webp" width="225" height="356" alt="" decoding="async">' +
    '</span></span>';

  // Makes the mascots lean toward the mouse, eased so they glide. Off on
  // touch screens and when motion is reduced (they only bob there).
  function follow() {
    var box = app.querySelector('.hh-pals-in');
    if (!box || follow.on) return;
    if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    follow.on = true;
    var tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    function tick() {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      box.style.setProperty('--mx', x.toFixed(3));
      box.style.setProperty('--my', y.toFixed(3));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0;
    }
    function aim(nx, ny) { tx = nx; ty = ny; if (!raf) raf = requestAnimationFrame(tick); }
    window.addEventListener('pointermove', function (e) {
      aim(Math.max(-1, Math.min(1, e.clientX / innerWidth * 2 - 1)), Math.max(-1, Math.min(1, e.clientY / innerHeight * 2 - 1)));
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { aim(0, 0); });
  }

  // The home hero's moving background: game and web3 pieces (blocks,
  // coins, dice, tetrominoes, sparkles) drifting down slowly over a faint
  // grid, like falling petals, behind the whole home page. Drawing only; still when motion is reduced.
  var PIECE = {
    cube: function (c) { return '<svg viewBox="0 0 40 44"><path d="M20 2l18 10v20L20 42 2 32V12z" fill="' + c + '" ' + S + '/><path d="M2 12l18 10 18-10M20 22v20" ' + S + '/></svg>'; },
    coin: function () { return '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#ffd93d" ' + S + '/><text x="20" y="27" text-anchor="middle" font-family="Luckiest Guy, sans-serif" font-size="18" fill="#1f1b2e">3</text></svg>'; },
    dice: function (c) { return '<svg viewBox="0 0 40 40"><rect x="3" y="3" width="34" height="34" rx="8" fill="' + c + '" ' + S + '/><circle cx="13" cy="13" r="3" fill="#1f1b2e"/><circle cx="20" cy="20" r="3" fill="#1f1b2e"/><circle cx="27" cy="27" r="3" fill="#1f1b2e"/></svg>'; },
    tee: function (c) { return '<svg viewBox="0 0 48 34"><path d="M2 2h44v15H31v15H17V17H2z" fill="' + c + '" ' + S + '/></svg>'; },
    plus: function (c) { return '<svg viewBox="0 0 40 40"><path d="M14 2h12v12h12v12H26v12H14V26H2V14h12z" fill="' + c + '" ' + S + '/></svg>'; },
    spark: function (c) { return '<svg viewBox="0 0 40 40"><path d="M20 2l4 14 14 4-14 4-4 14-4-14-14-4 14-4z" fill="' + c + '" stroke="#1f1b2e" stroke-width="2.5" stroke-linejoin="round"/></svg>'; }
  };
  // [shape, colour, left %, size px, seconds to fall, delay s]
  var DRIFT = '<span class="hh-bg" aria-hidden="true">' + [
    ['cube', '#ffd93d', 4, 22, 17, -3], ['coin', '', 13, 20, 21, -12], ['tee', '#a98bff', 22, 24, 19, -7],
    ['spark', '#ff6b6b', 31, 14, 15, -1], ['dice', '#fff', 40, 20, 23, -15], ['plus', '#6bcb77', 49, 18, 18, -9],
    ['cube', '#4d9de0', 57, 24, 20, -5], ['coin', '', 65, 22, 16, -11], ['spark', '#ffd93d', 72, 16, 14, -6],
    ['tee', '#ff6b6b', 79, 22, 22, -2], ['cube', '#6bcb77', 86, 20, 18, -13], ['plus', '#4d9de0', 93, 18, 21, -8],
    ['dice', '#ffd93d', 97, 18, 24, -18], ['spark', '#a98bff', 8, 14, 16, -10],
    ['coin', '', 36, 18, 26, -20], ['cube', '#ff6b6b', 69, 20, 25, -16], ['tee', '#4d9de0', 45, 20, 27, -22], ['spark', '#6bcb77', 83, 14, 19, -4], ['plus', '#ffd93d', 18, 16, 24, -14], ['coin', '', 91, 18, 22, -19]
  ].map(function (p, i) {
    return '<span class="hh-bit" style="--x:' + p[2] + '%;--s:' + p[3] + 'px;--t:' + p[4] + 's;--d:' + p[5] + 's;--y:' + ((i * 37) % 90) + '%"><i>' + PIECE[p[0]](p[1]) + '</i></span>';
  }).join('') + '</span>';

  // One real moment from inside a toy, drawn as a small card for the hero
  // fan: a quiz question, a token split to judge, or a message to judge.
  function moment(m) {
    var top = '<small class="hm-label">' + esc(m.label) + '</small>';
    var btns = function (b) { return '<span class="hm-btns">' + b.map(function (x) { return '<span class="hm-btn">' + esc(x) + '</span>'; }).join('') + '</span>'; };
    if (m.kind === 'quiz') {
      return top + '<b class="hm-q">' + esc(m.question) + '</b>' + m.options.map(function (o, j) {
        return '<span class="hm-opt' + (j === m.answer ? ' is-right' : '') + '">' + esc(o) + (j === m.answer ? ' ✓' : '') + '</span>';
      }).join('');
    }
    if (m.kind === 'split') {
      var tones = ['var(--mint)', 'var(--blue)', 'var(--coral)', 'var(--violet)', 'var(--yellow)'];
      return top + '<b class="hm-q">' + esc(m.name) + '</b><span class="hm-bar">' + m.slices.map(function (x, j) {
        return '<i style="width:' + Number(x[1]) + '%;background:' + tones[j % tones.length] + '"></i>';
      }).join('') + '</span><span class="hm-keys">' + m.slices.slice(0, 3).map(function (x) { return esc(x[0]) + ' ' + Number(x[1]) + '%'; }).join(' · ') + '</span>' + btns(m.buttons);
    }
    return top + '<span class="hm-from">' + esc(m.from) + '</span><span class="hm-bubble">' + esc(m.body) + '</span>' + btns(m.buttons);
  }

  function render(home, ranks) {
    var n = Web3Progress.count(progress);
    var rank = Web3Progress.rankFor(n, ranks);

    app.innerHTML =
      '<div class="home-top">' + intro(home, rank, n > 0, notice(home)) + '</div>' +
      sections(home) +
      outro(home);
    Web3Chapters.fit(app);
    if (home.intro && home.intro.paths && !document.querySelector('.hh-bg')) document.body.insertAdjacentHTML('afterbegin', DRIFT);
    follow();
  }

  // The last thing before the footer: the same one action as the top.
  function outro(home) {
    var o = home.outro;
    if (!o || !home.intro) return '';
    return '<section class="home-outro"><h2 class="home-outro-title">' + esc(o.title) + '</h2>' +
      (o.line ? '<p class="home-outro-line">' + esc(o.line) + '</p>' : '') +
      '<a class="btn btn--ink home-outro-cta" href="' + esc(home.intro.ctaHref) + '">' + esc(home.intro.cta) + '</a></section>';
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
    // Phones swipe the row (no See all there), so the line gives the count.
    var n = items.length;
    var c2 = Object.assign({}, ch, { phone: n > 1 ? n + ' ' + (ch.noun || 'toys') + '. Swipe to see them all.' : '' });
    return Web3Chapters.html(c2, items.map(function (x) { return tile(x.c, true, x.shelf); }));
  }
  Web3Chapters.bind(app);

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
