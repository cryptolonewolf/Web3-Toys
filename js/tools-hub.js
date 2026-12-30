// The Tools page: every builder tool from data/tools/tools.json, as cards.
// Live tools link to their page; scheduled ones are locked until their day.

(function () {
  var C = window.Web3Common;
  var esc = C.esc;
  var site = window.WEB3TOYS;
  var app = document.getElementById('app');

  // Each tool is a card like on the home page. Scheduled tools (data/
  // releases.json, id tool-ID) show their cover with a lock, the unlock day
  // and a countdown in the last 7 days; a tool released in the last 7 days
  // gets a New sticker and goes first.
  var R = window.Web3Releases;
  var rel = R ? R.load().catch(function () { return null; }) : Promise.resolve(null);
  var data, timer;
  Promise.all([C.loadJson('../data/tools/tools.json'), rel]).then(function (r) {
    data = r[0]; R = r[1];
    // /builder (no final slash) opens this page too; without the folder name
    // the tool links would point at the site root and 404.
    if (!/\/(index\.html)?$/.test(location.pathname)) {
      data.tools.forEach(function (t) { if (t.path) t.path = 'builder/' + t.path; });
    }
    render();
    if (R && !timer) {
      timer = setInterval(function () {
        var redraw = false;
        app.querySelectorAll('[data-cd]').forEach(function (el) {
          var at = new Date(Number(el.getAttribute('data-cd')));
          if (at.getTime() <= R.now().getTime()) redraw = true;
          el.textContent = R.countdown(at);
        });
        if (redraw) R.reload().then(render);
      }, 1000);
    }
  }).catch(function (err) { app.innerHTML = C.loadError(err); });

  function info(t) { var id = 'tool-' + t.id; return R && R.toy(id) ? R.info(id) : null; }
  function cover(id, title) {
    return (window.Web3Cards && Web3Cards.card(id, title, esc) || '<span class="xtitle">' + esc(title) + '</span>') +
      '<img class="tile-img" src="../images/covers/' + esc(id.replace(/-/g, '_')) + '.png" alt="" loading="lazy" onload="this.parentNode.classList.add(\'has-cover\')" onerror="this.remove()" />';
  }

  function tile(t) {
    var id = 'tool-' + t.id;
    var i = info(t);
    var live = i ? i.status === 'live' : t.status === 'live';
    if (live) {
      return '<li><a class="xcard xcard--' + esc(id) + '" href="' + esc(t.path) + '" aria-label="' + esc(t.title + '. ' + t.blurb) + '">' + cover(id, t.title) +
        (i && i.isNew ? '<span class="tile-sticker tile-new" aria-hidden="true">New</span>' : '') + '</a>' +
        '<p class="tile-cap tile-cap--blurb" aria-hidden="true">' + esc(t.blurb) + '</p></li>';
    }
    if (!i) {
      return '<li><div class="xcard xcard--' + esc(id) + ' is-soon" role="img" aria-label="' + esc(t.title + '. Coming soon.') + '">' + cover(id, t.title) +
        '<span class="tile-sticker tile-soon" aria-hidden="true">Soon</span></div></li>';
    }
    var future = i.at && i.at.getTime() > R.now().getTime();
    var when = future ? 'Unlocks ' + R.dayLabel(i.at) : 'Coming soon';
    var href = '../soon/?toy=' + encodeURIComponent(id);
    return '<li class="tile-locked"><a class="xcard xcard--' + esc(id) + ' is-soon is-locked" href="' + href + '" aria-label="' + esc(t.title + '. ' + t.blurb + ' ' + when + '.') + '">' + cover(id, t.title) +
      '<span class="tile-sticker tile-lock" aria-hidden="true">🔒</span></a>' +
      '<p class="tile-when"><span class="tile-name">' + esc(t.title) + '</span><b>' + esc(when) + '</b>' + (future ? '<span data-cd="' + i.at.getTime() + '">' + R.countdown(i.at) + '</span>' : '') + '</p>' +
      '<a class="tile-notify" href="' + href + '#notify">' + (R.asked(id) ? '✓ We will tell you' : '🔔 Notify me') + '</a></li>';
  }

  // The page: a hero (count chip, title, line, one button, three tool cards
  // fanned out), then one chapter per group (data/tools/tools.json "groups")
  // with a row of cards, then the tools still to come in one folded strip,
  // then a closing box.
  function render() {
    var live = [], soon = [];
    data.tools.forEach(function (t) { var i = info(t); ((i ? i.status === 'live' : t.status === 'live') ? live : soon).push(t); });
    var isNew = function (t) { var i = info(t); return Boolean(i && i.isNew); };
    live = live.filter(isNew).concat(live.filter(function (t) { return !isNew(t); }));
    var at = function (t) { var i = info(t); return i && i.at && i.at.getTime() > R.now().getTime() ? i.at.getTime() : Infinity; };
    soon.sort(function (a, b) { return at(a) - at(b); });
    var groups = data.groups || [];
    var first = null;
    var chapters = groups.map(function (g) {
      var list = live.filter(function (t) { return t.group === g.id; });
      if (!list.length) return '';
      if (!first) first = g.id;
      return Web3Chapters.html({ id: g.id, anchor: 'tools-' + g.id, icon: g.icon, color: g.color, title: g.title, line: g.line }, list.map(tile));
    }).join('');
    // A live tool in no group still shows, in its own row at the end.
    var other = live.filter(function (t) { return !groups.some(function (g) { return g.id === t.group; }); });
    if (other.length) chapters += Web3Chapters.html({ id: 'more', anchor: 'tools-more', icon: '🧰', color: 'blue', title: 'More tools' }, other.map(tile));
    var byId = {};
    data.tools.forEach(function (t) { byId['tool-' + t.id] = t; });
    var fan = (data.heroCards || []).map(function (id, i) {
      var t = byId[id];
      if (!t) return '';
      return '<a href="' + esc(t.path || '#') + '" tabindex="-1"><span class="hh-card hh-card--' + i + ' xcard xcard--' + esc(id) + '">' + cover(id, t.title) + '</span></a>';
    }).join('');
    var next = soon[0] && info(soon[0]);
    var o = data.outro;
    var biz = site.businessOn && site.businessOn();
    app.innerHTML =
      '<section class="home-hero hub-hero" aria-labelledby="hub-title"><div class="hh-copy">' +
      '<div class="hh-top"><span class="hh-chip">' + live.length + ' open now' + (soon.length ? ' · ' + soon.length + ' coming' : '') + '</span></div>' +
      '<h1 class="hh-title" id="hub-title">' + esc(data.title) + '</h1>' +
      '<p class="hh-line">' + esc(data.line) + '</p>' +
      '<a class="btn btn--ink hh-cta" href="#tools-' + esc(first || 'more') + '">' + esc(data.cta || 'Pick a tool') + ' →</a>' +
      '<p class="hub-note">' + site.icon('lock') + ' Your data stays in your browser. Educational tool, not financial, legal or tax advice.</p></div>' +
      '<div class="hh-fan" aria-hidden="true">' + fan + '</div></section>' +
      chapters +
      (soon.length ? '<details class="shelf soon-strip"><summary><span aria-hidden="true">⏳</span><b>' + soon.length + ' more ' + (soon.length === 1 ? 'tool' : 'tools') + ' on the way</b>' +
        '<span class="soon-next">' + (next && next.at && next.at.getTime() > R.now().getTime() ? esc('Next: ' + soon[0].title + ', ' + R.dayLabel(next.at)) : '') + '</span><span class="soon-open">See them</span></summary>' +
        '<ul class="tile-grid">' + soon.map(tile).join('') + '</ul></details>' : '') +
      (o ? '<section class="home-outro"><h2 class="home-outro-title">' + esc(o.title) + '</h2>' + (o.line ? '<p class="home-outro-line">' + esc(o.line) + '</p>' : '') +
        '<a class="btn btn--ink home-outro-cta" href="' + esc(biz ? o.href : o.fallbackHref) + '">' + esc(biz ? o.cta : o.fallbackCta) + ' →</a></section>' : '');
    Web3Chapters.fit(app);
  }
  Web3Chapters.bind(app);

  // The privacy and disclaimer lines, without loading the whole tool kit.
  window.ToolKitNotes = function () {
    return '<p class="tool-privacy">' + site.icon('lock') + 'Your data stays in your browser.</p>' +
      '<p class="tool-disclaimer">Educational tool, not financial, legal or tax advice.</p>';
  };
})();
