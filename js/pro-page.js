// The Go Pro page (pro/). Words and prices: data/pro.json. Paying: js/pro.js
// (Razorpay subscriptions). Whether a player is Pro is always decided by the
// server; this page only shows it.

(function () {
  var C = window.Web3Common;
  var site = window.WEB3TOYS;
  var esc = C.esc;
  var app = document.getElementById('app');
  var CFG = (window.WEB3TOYS_CONFIG || {}).payments || {};
  var data = null;
  var msg = '';

  function money(n) {
    return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }

  function day(iso) {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
  }

  function source(s) {
    if (!s || !s.pro) return '';
    if (s.source === 'razorpay') return s.plan === 'yearly' ? 'paid yearly' : 'paid monthly';
    return 'code ' + s.source;
  }

  function state() {
    return window.Web3Pro ? window.Web3Pro.state() : { pro: false };
  }

  function plan(id, p) {
    var s = state();
    var renews = s.pro && s.auto_renew;
    var btn;
    if (!CFG.enabled) btn = '<button type="button" class="btn btn--block" disabled>Payments open soon</button>';
    else if (renews) btn = '<a class="btn btn--block" href="../progress/#pro">You have Pro. Manage it</a>';
    else btn = '<button type="button" class="btn btn--block ' + (id === 'yearly' ? 'btn--ink' : 'btn--yellow') + '" data-plan="' + id + '">Go Pro ' + esc(p.label.toLowerCase()) + ' · ' + money(p.usd) + '</button>';
    return '<section class="card pro-plan' + (id === 'yearly' ? ' is-best' : '') + '">' +
      (p.ribbon ? '<span class="pro-ribbon">' + esc(p.ribbon) + '</span>' : '') +
      '<h2 class="title-md">' + esc(p.label) + '</h2>' +
      '<p class="pro-price">' + money(p.usd) + ' <small>' + esc(p.per) + '</small></p>' +
      '<p class="text">' + esc(p.line) + '</p>' + btn + '</section>';
  }

  function status() {
    var s = state();
    if (!s.pro) return '';
    return '<p class="pro-banner" role="status"><span><span class="pro-badge">PRO</span> You are Pro until ' + esc(day(s.until)) + ' (' + esc(source(s)) + ').' +
      (s.auto_renew ? ' Renews automatically.' : '') + '</span><a class="btn btn--small" href="../progress/#pro">My Pro</a></p>';
  }

  function preview() {
    var me = (window.Web3Auth && window.Web3Auth.profile() && window.Web3Auth.profile().display_name) || 'You';
    return '<section class="card stack stack--tight"><h2 class="title-md">Your Pro badge</h2>' +
      '<p class="text">This is how your name looks on your profile, the leaderboard and certificates you earn while Pro.</p>' +
      '<div class="pro-preview" aria-label="Pro badge preview"><b>' + esc(me) + '</b> <span class="pro-badge pro-badge--big">PRO</span>' +
      '<span class="small-print">Leaderboard: <b>' + esc(me) + '</b> <span class="pro-badge">PRO</span></span>' +
      '<span class="small-print">Certificate: <span class="pro-badge">PRO MEMBER</span></span></div></section>';
  }

  function draw() {
    var d = data;
    app.innerHTML =
      '<div class="pro-top"><section class="card pro-hero stack stack--tight">' +
      '<h1 class="title-xl"><span class="pro-badge pro-badge--big">PRO</span> ' + esc(d.title) + '</h1>' +
      '<p class="text text--ink">' + esc(d.intro) + '</p>' + status() +
      '<p class="small-print" data-pro-msg aria-live="polite">' + esc(msg) + '</p></section>' +
      '<div class="pro-plans">' + plan('monthly', d.monthly) + plan('yearly', d.yearly) + '</div></div>' +
      '<p class="small-print">Cards in US dollars through Razorpay (international cards work). Renews until you cancel; cancel any time and keep Pro until the paid period ends. By paying you agree to the <a href="../terms/#pro">Terms</a> and <a href="../refunds/#pro">Refunds</a> rules. Have a code? <a href="../claim/">Redeem it here</a>.</p>' +
      '<section class="stack stack--tight"><h2 class="title-lg">What you get</h2><ul class="pro-perks">' +
      d.perks.map(function (p) { return '<li><span aria-hidden="true">' + esc(p.icon) + '</span><b>' + esc(p.title) + '</b><p>' + esc(p.line) + '</p></li>'; }).join('') +
      '</ul></section>' + preview() +
      '<section class="card pro-faq stack stack--tight"><h2 class="title-md">Questions</h2>' +
      d.faq.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p class="text">' + esc(f.a) + '</p></details>'; }).join('') +
      '</section>' +
      '<p class="small-print">Coins are site points with no cash value. Pro is for learning and fun, not a way to make money. We will never ask for your seed phrase or private key.</p>';
    app.querySelectorAll('[data-plan]').forEach(function (b) { b.addEventListener('click', function () { buy(b.getAttribute('data-plan'), b); }); });
  }

  function say(t) {
    msg = t || '';
    var el = app.querySelector('[data-pro-msg]');
    if (el) el.textContent = msg;
  }

  function buy(id, b) {
    if (!window.Web3Pro || !window.Web3Auth) return say('Logins are still loading. Try again in a moment.');
    if (!window.Web3Auth.user()) return window.Web3Auth.open('Log in to go Pro. Pro stays with your account on every device.');
    app.querySelectorAll('[data-plan]').forEach(function (x) { x.disabled = true; });
    window.Web3Pro.subscribe(id, say).then(function (v) {
      msg = 'Welcome to Pro! You are Pro until ' + day(v.until) + '.';
      site.fx.confetti();
      site.sound.play('ding');
      draw();
    }, function (err) {
      app.querySelectorAll('[data-plan]').forEach(function (x) { x.disabled = false; });
      say(err.message);
    });
    if (b) b.blur();
  }

  function hook() {
    window.Web3Pro.onChange(function () { if (data) draw(); });
  }

  C.loadJson('../data/pro.json').then(function (d) {
    data = d;
    draw();
    if (window.Web3Pro) hook(); else document.addEventListener('web3pro:ready', hook, { once: true });
  }).catch(function (err) { app.innerHTML = C.loadError(err); });
})();
