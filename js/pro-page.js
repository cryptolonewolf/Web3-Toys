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

  // The hero picture: your name with the Pro badge, as it shows on your
  // profile, the leaderboard and a certificate.
  function badgeArt() {
    var me = (window.Web3Auth && window.Web3Auth.profile() && window.Web3Auth.profile().display_name) || 'You';
    var face = window.Web3Avatar ? '<img src="' + Web3Avatar.dataUri(me) + '" alt="" width="56" height="56" />' : '';
    return '<div class="pro-art" aria-hidden="true">' +
      '<div class="pro-art-card"><span class="pro-art-head"><span class="pro-art-face">' + face + '</span><span class="pro-art-name"><b>' + esc(me) + '</b><span class="pro-badge pro-badge--big">PRO</span></span></span>' +
      '<span class="pro-art-row"><span class="pro-art-chip">🪙 2x coins</span><span class="pro-art-chip">🔓 Early access</span></span></div>' +
      '<div class="pro-art-lb"><span class="pro-art-pos">1</span><b>' + esc(me) + '</b><span class="pro-badge">PRO</span></div>' +
      '<div class="pro-art-cert"><small>Certificate</small><b>Crypto in 5</b><span class="pro-badge">PRO MEMBER</span></div></div>';
  }

  var TONES = ['yellow', 'mint', 'blue', 'violet', 'coral'];

  function draw() {
    var d = data;
    var o = d.outro || {};
    app.innerHTML =
      '<section class="home-hero hub-hero pro-hero2" aria-labelledby="pro-title"><div class="hh-copy">' +
      '<p class="hh-kicker">' + esc(d.kicker) + '</p>' +
      '<h1 class="hh-title" id="pro-title">' + esc(d.headline) + '</h1>' +
      '<p class="hh-line">' + esc(d.line) + '</p>' +
      '<a class="btn btn--ink hh-cta" href="#plans">' + esc(d.cta) + '</a>' + status() +
      '<p class="small-print" data-pro-msg aria-live="polite">' + esc(msg) + '</p></div>' + badgeArt() + '</section>' +
      '<section class="pro-plans-wrap" id="plans" aria-labelledby="plans-title"><h2 class="chapter-title" id="plans-title">Pick a plan</h2>' +
      '<div class="pro-plans">' + plan('monthly', d.monthly) + plan('yearly', d.yearly) + '</div>' +
      '<p class="small-print">Cards in US dollars through Razorpay; international cards work. Renews until you cancel. By paying you agree to the <a href="../terms/#pro">Terms</a> and <a href="../refunds/#pro">Refunds</a>. Have a code? <a href="../claim/">Redeem it</a>.</p></section>' +
      '<section class="stack stack--tight" aria-labelledby="perks-title"><h2 class="chapter-title" id="perks-title">What you get</h2><ul class="pro-perks pro-perks2">' +
      d.perks.map(function (p, i) { return '<li><span class="pro-perk-ic" style="--pc:var(--' + TONES[i % TONES.length] + ')" aria-hidden="true">' + esc(p.icon) + '</span><b>' + esc(p.title) + '</b><p>' + esc(p.line) + '</p></li>'; }).join('') +
      '</ul></section>' +
      '<section class="card pro-faq stack stack--tight"><h2 class="title-md">Questions</h2>' +
      d.faq.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p class="text">' + esc(f.a) + '</p></details>'; }).join('') +
      '</section>' +
      '<section class="home-outro"><h2 class="home-outro-title">' + esc(o.title || d.headline) + '</h2>' + (o.line ? '<p class="home-outro-line">' + esc(o.line) + '</p>' : '') +
      '<a class="btn btn--ink home-outro-cta" href="#plans">' + esc(d.cta) + '</a></section>' +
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
