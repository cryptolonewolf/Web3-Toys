// web3.toys Pro: loaded with js/auth.js. Asks the database whether this
// player is Pro (my_pro in supabase/026_pro.sql) and keeps a copy in this
// browser for drawing pages quickly. The copy is only for looks: every Pro
// benefit is checked again on the server (coins, quiz retries, early toys,
// testing tasks, the free book, the Telegram link).
//
// Web3Pro.state()            the last known Pro state (or { pro: false })
// Web3Pro.isPro()            true while Pro
// Web3Pro.refresh()          ask the database again
// Web3Pro.subscribe(plan)    'monthly' or 'yearly', opens Razorpay
// Web3Pro.cancel()           stops renewals (Pro stays until the paid period ends)
// Web3Pro.claim(code)        redeem a promo code (needs an X login)
// Web3Pro.freebie(product, item)  this month's free book or report
// Web3Pro.onChange(cb)       cb(state) now and after every change
// Pages wait for it with: if (window.Web3Pro) go(); else
//   document.addEventListener('web3pro:ready', go, { once: true });

(function () {
  var A = window.Web3Auth;
  var site = window.WEB3TOYS;
  if (!A || !site || window.Web3Pro) return;
  var db = A.client;
  var KEY = 'web3toys.pro.v1';
  var PASS_KEY = 'web3toys.proPass.v1';
  var listeners = [];
  var current = read();

  function read() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') return s;
    } catch (e) { /* broken or blocked storage */ }
    return { pro: false };
  }

  function active(s) {
    return Boolean(s && s.pro && Date.parse(s.until) > Date.now());
  }

  function set(s) {
    current = s || { pro: false };
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch (e) { /* private mode */ }
    document.documentElement.classList.toggle('is-pro', active(current));
    listeners.forEach(function (cb) { try { cb(current); } catch (e) { /* one page's bug */ } });
    document.dispatchEvent(new CustomEvent('web3toys:pro', { detail: current }));
  }

  function token() {
    return db.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      return s ? s.access_token : '';
    });
  }

  // The signed early-access pass for new toys (api/pro-pass.js). Asked for
  // again every 6 hours, and cleared when logged out or no longer Pro.
  function pass(force) {
    var last = 0;
    try { last = Number(localStorage.getItem(PASS_KEY)) || 0; } catch (e) { /* private mode */ }
    if (!force && Date.now() - last < 6 * 3600e3) return Promise.resolve();
    return token().then(function (t) {
      return fetch(site.root + 'api/pro-pass', { method: 'POST', headers: t ? { Authorization: 'Bearer ' + t } : {}, credentials: 'same-origin' });
    }).then(function () {
      try { localStorage.setItem(PASS_KEY, String(active(current) ? Date.now() : 0)); } catch (e) { /* private mode */ }
    }).catch(function () { /* try again next page */ });
  }

  function refresh() {
    if (!A.user()) {
      var was = active(current);
      set({ pro: false });
      if (was) pass(true);
      return Promise.resolve(current);
    }
    return db.rpc('my_pro').then(function (r) {
      if (r.error) return current; // 026_pro.sql not run yet: nothing changes
      var wasPro = active(current);
      set(r.data || { pro: false });
      pass(wasPro !== active(current));
      return current;
    }, function () { return current; });
  }

  // A friendly message from a server function error.
  function fnError(r) {
    if (!r.error) return Promise.resolve(r.data);
    var ctx = r.error.context;
    var read = ctx && ctx.json ? ctx.json().catch(function () { return {}; }) : Promise.resolve({});
    return read.then(function (b) { throw new Error((b && b.error) || 'Something went wrong. Please try again.'); });
  }

  function call(body) {
    return token().then(function (t) {
      if (!t) throw new Error('Log in first.');
      return db.functions.invoke('pro-subscribe', { body: body, headers: { Authorization: 'Bearer ' + t } });
    }).then(fnError);
  }

  function loadCheckout() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Could not load the payment window. Check your connection.')); };
      document.head.appendChild(s);
    });
  }

  // Resolves with { plan, until } once paid and confirmed; rejects with a
  // friendly message. onStep(text) shows progress.
  function subscribe(plan, onStep) {
    var step = onStep || function () {};
    if (!A.user()) { A.open(); return Promise.reject(new Error('Log in first, then pick your plan.')); }
    step('Starting the payment…');
    return Promise.all([loadCheckout(), call({ action: 'create', plan: plan })]).then(function (r) {
      var started = r[1];
      return new Promise(function (resolve, reject) {
        var rz = new window.Razorpay({
          key: started.keyId,
          subscription_id: started.subscriptionId,
          name: 'web3.toys',
          description: started.title,
          image: new URL(site.iconSrc(true), location.href).href,
          prefill: { email: started.email || '' },
          theme: { color: '#FFD93D' },
          handler: function (resp) {
            step('Confirming your payment…');
            call({ action: 'verify', razorpay_payment_id: resp.razorpay_payment_id, razorpay_subscription_id: resp.razorpay_subscription_id, razorpay_signature: resp.razorpay_signature })
              .then(function (v) { return refresh().then(function () { pass(true); resolve(v); }); }, reject);
          },
          modal: { ondismiss: function () { reject(new Error('Payment cancelled. You were not charged.')); } },
        });
        rz.on('payment.failed', function (f) { reject(new Error('The payment did not go through: ' + ((f.error && f.error.description) || 'please try again') + '.')); });
        rz.open();
      });
    });
  }

  function cancel() {
    return call({ action: 'cancel' }).then(refresh);
  }

  function rpcError(r) {
    if (r.error) throw new Error(String(r.error.message || 'Something went wrong.').replace(/^.*?: /, ''));
    return r.data;
  }

  function claim(code) {
    return db.rpc('claim_promo', { p_code: String(code || '') }).then(rpcError).then(function (d) {
      return refresh().then(function () { pass(true); return d; });
    });
  }

  function freebie(product, item) {
    return db.rpc('claim_pro_freebie', { p_product: product, p_item: item || null }).then(rpcError).then(function (d) {
      return refresh().then(function () { return d; });
    });
  }

  function setUpdates(on) {
    return db.rpc('set_updates', { p_ok: Boolean(on) }).then(rpcError).then(refresh);
  }

  // Three days before free (or cancelled) Pro ends: one slim banner on every
  // page, with the price to continue. × hides it for the day.
  var BANNER_KEY = 'web3toys.proBanner.v1';
  function endingBanner() {
    var old = document.querySelector('.pro-ending');
    if (old) old.remove();
    var page = document.body && document.body.getAttribute('data-page');
    if (!active(current) || !current.ending_soon || ['pro', 'claim', 'admin'].indexOf(page) >= 0 || /\/progress\//.test(location.pathname)) return;
    var today = new Date().toISOString().slice(0, 10);
    try { if (localStorage.getItem(BANNER_KEY) === today) return; } catch (e) { /* private mode */ }
    var app = document.getElementById('app');
    if (!app) return;
    var money = function (n) { return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
    var day = new Date(current.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
    var b = document.createElement('p');
    b.className = 'pro-banner pro-ending';
    b.setAttribute('role', 'status');
    b.innerHTML = '<span><span class="pro-badge">PRO</span> Your Pro ends on ' + day + '. Keep it for ' + money(current.monthly_usd || 4.99) + ' a month or ' + money(current.yearly_usd || 39) + ' a year.</span>' +
      '<span class="btn-row"><a class="btn btn--ink btn--small" href="' + site.root + 'pro/">Keep Pro</a><button type="button" class="cap-x" aria-label="Hide for today">×</button></span>';
    b.querySelector('button').addEventListener('click', function () {
      try { localStorage.setItem(BANNER_KEY, today); } catch (e) { /* private mode */ }
      b.remove();
    });
    app.parentNode.insertBefore(b, app);
  }
  listeners.push(endingBanner);

  window.Web3Pro = {
    state: function () { return current; },
    isPro: function () { return active(current); },
    refresh: refresh,
    subscribe: subscribe,
    cancel: cancel,
    claim: claim,
    freebie: freebie,
    setUpdates: setUpdates,
    pass: pass,
    onChange: function (cb) { listeners.push(cb); cb(current); },
  };
  document.documentElement.classList.toggle('is-pro', active(current));
  A.onChange(function () { refresh(); });
  document.dispatchEvent(new CustomEvent('web3pro:ready'));
})();
