// Redeem a Pro code (claim/): ZEALY30, TASKON30 and any code made in admin.
// Needs an X login: one promo code per X account, ever. The server
// (claim_promo in supabase/026_pro.sql) checks everything again: the dates,
// claims left, the X login and that this X account never claimed before.

(function () {
  var C = window.Web3Common;
  var site = window.WEB3TOYS;
  var esc = C.esc;
  var app = document.getElementById('app');
  var A = null;
  var X = ((window.WEB3TOYS_CONFIG || {}).auth || {}).xProvider || 'x';
  var msg = '';
  var good = false;
  var code = (/[?&]code=([A-Za-z0-9]{3,20})/.exec(location.search) || [])[1] || '';

  function day(iso) {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
  }

  function hasX(u) {
    var ids = (u && u.identities) || [];
    var list = ids.map(function (i) { return i.provider; }).concat((u && u.app_metadata && u.app_metadata.providers) || []);
    return list.indexOf('x') >= 0 || list.indexOf('twitter') >= 0;
  }

  function box() {
    var u = A && A.user();
    var s = window.Web3Pro ? window.Web3Pro.state() : { pro: false };
    if (!A) return '<p class="text">Loading…</p>';
    if (!u) {
      return '<p class="text">Codes need an X login, so each X account can claim once.</p>' +
        '<button type="button" class="btn btn--ink btn--block" data-login>Sign in with X</button>';
    }
    if (!hasX(u)) {
      return '<p class="text">You are logged in without X. Codes need an X login, so each X account can claim once.</p>' +
        '<button type="button" class="btn btn--ink btn--block" data-link>Connect my X account</button>' +
        '<p class="small-print">If that does not work, log out and log in again with Continue with X.</p>';
    }
    if (s.promo && !good) {
      return '<p class="text">This account already used the code <b>' + esc(s.promo) + '</b>. Each X account can claim one code, once.</p>' +
        (s.pro ? '<p class="text">You are Pro until <b>' + esc(day(s.until)) + '</b>.</p>' : '') +
        '<a class="btn btn--block" href="../pro/">Keep Pro going</a>';
    }
    return '<form class="stack stack--tight" data-form><label class="label" for="pro-code">Your code</label>' +
      '<div class="claim-code"><input id="pro-code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" required placeholder="ZEALY30" value="' + esc(code) + '" />' +
      '<button type="submit" class="btn btn--ink">Redeem</button></div></form>' +
      (s.pro && s.source === 'razorpay' ? '<p class="small-print">You already have Pro: the free days are added after your current Pro ends.</p>' : '');
  }

  function draw() {
    app.innerHTML = '<section class="card pro-hero stack stack--tight">' +
      '<p><span class="pro-badge pro-badge--big">PRO</span></p>' +
      '<h1 class="title-xl">Redeem a Pro code</h1>' +
      '<p class="text text--ink">Got a code from our Zealy or TaskOn campaign? Redeem it for free web3.toys Pro: new toys 24 hours early, 2x coins, unlimited quiz retries and more.</p>' +
      box() +
      '<p class="small-print" data-msg aria-live="polite"' + (good ? ' role="status"' : '') + '>' + msg + '</p></section>' +
      '<section class="card stack stack--tight"><h2 class="title-md">The rules</h2><ul class="text">' +
      '<li>One code per X account, ever. Codes work only between their start and end dates, while claims are left.</li>' +
      '<li>Already Pro? The free days are added after your current Pro ends.</li>' +
      '<li>Your profile shows how long your Pro lasts. Free Pro ends by itself: nothing is charged.</li>' +
      '<li>Coins are site points with no cash value. We will never ask for your seed phrase or private key.</li>' +
      '</ul><p class="small-print"><a href="../pro/">What Pro includes</a> · <a href="../terms/#pro">Terms</a></p></section>';
    var login = app.querySelector('[data-login]');
    if (login) login.addEventListener('click', function () {
      A.client.auth.signInWithOAuth({ provider: X, options: { redirectTo: location.href.split('#')[0] } })
        .then(function (r) { if (r.error) say('Could not start the login: ' + r.error.message); });
    });
    var link = app.querySelector('[data-link]');
    if (link) link.addEventListener('click', function () {
      if (!A.client.auth.linkIdentity) return say('Log out, then log in again with Continue with X.');
      A.client.auth.linkIdentity({ provider: X, options: { redirectTo: location.href.split('#')[0] } })
        .then(function (r) { if (r.error) say('Could not connect X here. Log out, then log in again with Continue with X.'); });
    });
    var form = app.querySelector('[data-form]');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      code = form.code.value.trim().toUpperCase();
      if (!window.Web3Pro) return say('Still loading. Try again in a moment.');
      form.querySelector('button').disabled = true;
      say('Checking your code…');
      window.Web3Pro.claim(code).then(function (d) {
        good = true;
        msg = 'Done! ' + esc(code) + ' gave you ' + esc(String(d && d.days || 30)) + ' days of Pro. You are Pro until <b>' + esc(day(d && d.until || window.Web3Pro.state().until)) + '</b>. <a href="../">Play now</a> · <a href="../progress/#pro">My Pro</a>';
        site.fx.confetti();
        site.sound.play('ding');
        draw();
      }, function (err) {
        form.querySelector('button').disabled = false;
        say(err.message);
      });
    });
  }

  function say(t) {
    msg = esc(t || '');
    var el = app.querySelector('[data-msg]');
    if (el) el.innerHTML = msg;
  }

  function go() {
    A = window.Web3Auth;
    A.onChange(function () { draw(); });
    var hook = function () { window.Web3Pro.onChange(function () { draw(); }); };
    if (window.Web3Pro) hook(); else document.addEventListener('web3pro:ready', hook, { once: true });
  }

  draw();
  if (window.Web3Auth) go(); else document.addEventListener('web3auth:ready', go, { once: true });
})();
