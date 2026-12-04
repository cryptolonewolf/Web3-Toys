// The Quests page: sponsored courses from data/academy/, with
// filters by chain and category. Only vetted courses whose sponsorship has
// not ended are shown.

(function () {
  var C = window.Web3Common;
  var esc = C.esc;
  var site = window.WEB3TOYS;
  var app = document.getElementById('app');
  var progress = Web3Progress.load(window.localStorage);
  var courses = [];
  var chain = '';
  var category = '';
  var bound = false;

  C.loadJson('../data/academy/index.json')
    .then(function (idx) {
      return Promise.all(idx.courses.map(function (id) {
        return C.loadJson('../data/academy/' + id + '.json').catch(function () { return null; });
      }));
    })
    .then(function (list) {
      courses = list.filter(function (c) { return Academy.visible(c); });
      render();
    })
    .catch(function (err) { app.innerHTML = C.loadError(err); });

  function options(key) {
    var seen = {};
    courses.forEach(function (c) { seen[c[key]] = true; });
    return Object.keys(seen).sort();
  }

  function chips(label, key, current) {
    return '<div class="ac-filter"><span class="label">' + label + '</span><div class="tool-chips">' +
      ['All'].concat(options(key)).map(function (v) {
        var val = v === 'All' ? '' : v;
        return '<button type="button" class="chip-btn' + (val === current ? ' is-on' : '') + '" data-' + key + '="' + esc(val) + '" aria-pressed="' + (val === current) + '">' + esc(v) + '</button>';
      }).join('') + '</div></div>';
  }

  // One sentence of 12 words or fewer: the hook, else the tagline up to its first colon or comma.
  function line(c) {
    var t = String(c.hook || c.tagline || c.name).split(/[:,]/)[0].trim().split(/\s+/);
    return t.slice(0, 12).join(' ') + (t.length > 12 ? '…' : '');
  }

  // A card is one sentence and one picture (the project's sign), with the
  // Sponsored label on the picture. Time and chain go in the caption below.
  function card(c) {
    var done = progress.certificates['academy:' + c.id];
    var cap = [c.minutes + ' min', 'Quiz + certificate'];
    return '<li><a class="card ac-tile" href="course/?id=' + encodeURIComponent(c.id) + '">' +
      '<span class="ac-tile-line">' + esc(line(c)) + '</span>' +
      '<span class="ac-tile-pic" style="--p:' + esc(c.colors.primary) + ';--t:' + esc(c.colors.text) + '">' +
      (c.cover ? '<img class="ac-tile-art" src="../' + esc(c.cover) + '" alt="" loading="lazy" />' : '') + sign(c, 'ac-sign') + '<span class="ac-go" aria-hidden="true">→</span>' +
      '<span class="ac-sponsored' + (c.editorial ? ' is-editorial' : '') + '">' + Academy.label(c) + '</span></span></a>' +
      '<p class="tile-cap" aria-hidden="true">' + cap.join(' · ') + (done ? '<b>✓ Passed</b>' : '') + '</p></li>';
  }

  // A quest's sign: its own logo on its own colour, like a little banner.
  function sign(c, cls) {
    return '<span class="' + cls + '" style="--p:' + esc(c.colors.primary) + ';--t:' + esc(c.colors.text) + '">' +
      '<img src="../' + esc(c.logo) + '" alt="" loading="lazy" /><b>' + esc(c.name) + '</b></span>';
  }

  // Hero: a count chip, one headline, one line, one button, and the picture:
  // the first quest as you finish it (its sign, quiz passed, the badge).
  function kicker() {
    var names = courses.filter(function (x) { return !x.fictional; }).map(function (x) { return x.project && x.project.name || x.name || x.title; }).filter(Boolean);
    if (!names.length) return 'Project Quests';
    if (names.length === 1) return 'A quest on ' + names[0];
    if (names.length <= 3) return 'Quests on ' + names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    return 'Quests on ' + names.slice(0, 2).join(', ') + ' + ' + (names.length - 2) + ' more';
  }
  function hero() {
    var n = courses.length;
    // The picture uses a real project when there is one (fictional test
    // quests only if nothing else is listed).
    var c = courses.filter(function (x) { return !x.fictional; })[0] || courses[0];
    // The picture is the reward: the certificate you get, with the badge seal.
    var shot = c ? '<div class="ac-cert-wrap" aria-hidden="true"><span class="ac-cert-back"></span><div class="ac-cert">' + sign(c, 'ac-sign') +
      '<div class="ac-cert-body"><small>Certificate</small><b>' + esc(Academy.badge(c)) + '</b>' +
      '<span class="ac-cert-to">Awarded to <u>you</u></span><span class="ac-cert-pass">✓ Quiz passed</span></div>' +
      '<span class="ac-seal">★</span></div></div>' : '';
    return '<section class="home-hero hub-hero ac-hero" aria-labelledby="ac-title"><div class="hh-copy">' +
      '<p class="hh-kicker">' + esc(kicker()) + '</p>' +
      '<h1 class="hh-title" id="ac-title">Learn a real web3 project in 5 minutes.</h1>' +
      '<p class="hh-line">Pass the free quiz. Get the certificate.</p>' +
      '<a class="btn btn--ink hh-cta" href="#quests">Start a quest</a></div>' + shot + '</section>';
  }

  function render() {
    var list = Academy.filterCourses(courses, chain, category);
    app.innerHTML =
      hero() +
      (courses.length > 6 ? '<div class="ac-filters">' + chips('Chain', 'chain', chain) + chips('Category', 'category', category) + '</div>' : '') +
      (list.length ? Web3Chapters.html({ id: 'quests', anchor: 'quests', icon: '🎓', color: 'violet', title: 'Pick a quest', line: list.length > 1 ? list.length + ' quests. Each ends with a quiz and a certificate.' : 'Ends with a quiz and a certificate.' }, list.map(card)) : '<p class="card text">No quests match. Try All.</p>') +
      (courses.length ? '<section class="home-outro ac-outro"><h2 class="home-outro-title">Your first certificate is 5 minutes away.</h2>' +
        '<p class="home-outro-line">Free. Every quest is checked against the project\'s own docs.</p>' +
        '<a class="btn btn--ink home-outro-cta" href="#quests">Start a quest</a></section>' : '') +
      '<a class="ac-list-link" href="list-your-project/">Run a web3 project? Get a quest made about it →</a>' +
      '<p class="tool-disclaimer ac-small">Sponsored quests are paid for by the project. Not sponsored ones are our own explainers. We endorse no token.</p>';
    // Phones swipe the row (no See all there), so the line says so.
    var ql = app.querySelector('#quests') && app.querySelector('.chapter-line');
    if (ql && list.length > 1) ql.innerHTML = '<span class="ac-on-phone">' + list.length + ' quests. Swipe to see them all.</span><span class="ac-on-wide">' + esc(ql.textContent) + '</span>';
    if (!bound) { Web3Chapters.bind(app); bound = true; }
    Web3Chapters.fit(app);
    app.querySelectorAll('[data-chain]').forEach(function (b) {
      b.addEventListener('click', function () { chain = b.getAttribute('data-chain'); render(); site.sound.play('tick'); });
    });
    app.querySelectorAll('[data-category]').forEach(function (b) {
      b.addEventListener('click', function () { category = b.getAttribute('data-category'); render(); site.sound.play('tick'); });
    });
  }
})();
