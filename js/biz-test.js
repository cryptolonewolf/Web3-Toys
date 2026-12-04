// /test-your-product/: Test Your Product, for web3 projects. Built with the
// For Projects kit (js/biz-kit.js). Words: data/business/test_page.json.
// Prices, deposits, the guarantee and the founding offer: test_tiers.json.
// Until business.live is on in config.js, visitors see a short note.

(function () {
  var C = window.Web3Common;
  var esc = C.esc;
  var site = window.WEB3TOYS;
  var K = window.Web3BizKit;
  var app = document.getElementById('app');
  var P, T, ctl;

  if (!site.businessOn()) {
    app.innerHTML = '<section class="card card--hero stack stack--tight"><p class="label">For projects</p><h1 class="title-lg">Test Your Product</h1>' +
      '<p class="text text--ink">Coming soon: real web3 players test your product before launch.</p><a class="btn btn--ink" href="../book-a-call/">Book a call to hear more</a></section>';
    return;
  }

  function tier(id) { return T.tiers.filter(function (t) { return t.id === id; })[0] || T.tiers[0]; }
  function deposit(t) { return Number(t.depositUsd) > 0 ? Number(t.depositUsd) : Math.round(t.price * (Number(T.deposit) || 0.5) * 100) / 100; }
  function foundingOn() { var f = T.foundingOffer; return !!(f && f.on === true && Number(f.left) > 0); }
  function foundingDeposit(t) { return Math.round(deposit(t) * (1 - Number(T.foundingOffer.discount)) * 100) / 100; }

  Promise.all([C.loadJson('../data/business/test_page.json'), C.loadJson('../data/business/test_tiers.json')]).then(function (r) {
    P = r[0]; T = r[1];
    render();
  }).catch(function (err) { app.innerHTML = C.loadError(err); });

  // Flat stickers drawn here (black outline, one bright fill each).
  var STICK = {
    flask: '<svg viewBox="0 0 64 64"><path d="M24 6h16M28 6v16L12 50q-4 8 6 8h28q10 0 6-8L36 22V6" fill="#fff" stroke="#000" stroke-width="3" stroke-linejoin="round"/><path d="M17 44q15-7 30 0l3 6q2 5-4 5H18q-6 0-4-5z" fill="#55db9c" stroke="#000" stroke-width="3" stroke-linejoin="round"/><circle cx="28" cy="38" r="3" fill="#55db9c" stroke="#000" stroke-width="2"/></svg>',
    bug: '<svg viewBox="0 0 64 64"><g stroke="#000" stroke-width="3" stroke-linecap="round"><path d="M14 26l8 4M50 26l-8 4M12 38h10M52 38H42M14 50l8-4M50 50l-8-4M26 14l3 6M38 14l-3 6"/></g><ellipse cx="32" cy="38" rx="12" ry="16" fill="#fb4903" stroke="#000" stroke-width="3"/><path d="M32 24v30" stroke="#000" stroke-width="3"/><circle cx="32" cy="22" r="7" fill="#000"/></svg>',
    timer: '<svg viewBox="0 0 64 64"><path d="M26 6h12M32 6v6" stroke="#000" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="36" r="22" fill="#ffd731" stroke="#000" stroke-width="3"/><path d="M32 36V22" stroke="#000" stroke-width="4" stroke-linecap="round"/><path d="M32 36l9 6" stroke="#000" stroke-width="4" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 64 64"><path d="M32 4l7 6 9-1 3 9 8 5-3 9 3 9-8 5-3 9-9-1-7 6-7-6-9 1-3-9-8-5 3-9-3-9 8-5 3-9 9 1z" fill="#5c4ade" stroke="#000" stroke-width="3" stroke-linejoin="round"/><path d="M21 33l8 8 15-17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    star: '<svg viewBox="0 0 64 64"><path d="M32 4l8 18 20 2-15 13 5 21-18-11-18 11 5-21L4 24l20-2z" fill="#e9ccff" stroke="#000" stroke-width="3" stroke-linejoin="round"/></svg>',
    chat: '<svg viewBox="0 0 64 64"><path d="M8 14q0-6 6-6h36q6 0 6 6v24q0 6-6 6H28l-12 10v-10h-2q-6 0-6-6z" fill="#4da2ff" stroke="#000" stroke-width="3" stroke-linejoin="round"/><circle cx="22" cy="26" r="3.5" fill="#000"/><circle cx="32" cy="26" r="3.5" fill="#000"/><circle cx="42" cy="26" r="3.5" fill="#000"/></svg>',
  };
  function sticker(name, cls) { return '<span class="typ-sticker ' + (cls || '') + '" aria-hidden="true">' + STICK[name] + '</span>'; }

  function report() {
    var R = Web3TestReport.build(P.sample.test, P.sample.runs);
    var secs = function (n) { return n >= 60 ? Math.floor(n / 60) + 'm ' + Math.round(n % 60) + 's' : Math.round(n) + 's'; };
    var quotes = [];
    R.tasks.forEach(function (t) { t.comments.forEach(function (c) { if (c.outcome !== 'done') quotes.push({ text: c.text, task: t.title, outcome: c.outcome }); }); });
    var fills = ['#55db9c', '#4da2ff', '#ffd731', '#fb4903'];
    return '<div class="typ-report-col"><div class="typ-report"><div class="typ-report-head"><b>' + esc(P.sample.test.project) + ' · ' + esc(P.sample.test.title) + '</b><span class="typ-tag">' + esc(P.sampleLabel) + '</span></div>' +
      '<ul class="typ-bars">' + R.tasks.map(function (t, i) {
        return '<li><span class="typ-task">' + esc(t.title) + '</span><span class="typ-bar" role="img" aria-label="' + t.rate + ' percent finished"><i style="width:' + t.rate + '%;background:' + fills[i % 4] + '"></i></span><b>' + t.rate + '%</b><span class="typ-time">' + (t.time ? secs(t.time) : '-') + '</span></li>';
      }).join('') + '</ul></div>' +
      '<ul class="typ-quotes">' + quotes.slice(0, 3).map(function (q) { return '<li><p>“' + esc(q.text) + '”</p><span>' + esc(q.task) + ' · ' + (q.outcome === 'stuck' ? 'got stuck' : 'gave up') + '</span></li>'; }).join('') + '</ul></div>';
  }

  function plans(found) {
    return '<ul class="typ-plans">' + T.tiers.map(function (t) {
      return '<li class="typ-plan' + (t.popular ? ' is-pop' : '') + '">' + (t.popular ? '<span class="typ-pop">' + esc(T.popularLabel) + '</span>' : '') +
        '<h3>' + esc(t.name) + '</h3><p class="typ-price">' + (Number(t.was) > Number(t.price) ? '<s>' + K.money(t.was) + '</s>' : '') + '<b>' + K.money(t.price) + '</b></p>' +
        '<p class="typ-meta"><span>' + t.testers + ' testers</span><span>' + esc(t.time) + '</span></p>' +
        '<ul class="typ-feats">' + t.features.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<button type="button" class="typ-btn' + (t.popular ? '' : ' typ-btn--line') + '" data-tier="' + esc(t.id) + '">Choose ' + esc(t.name) + '</button>' +
        '<p class="typ-dep">' + K.money(deposit(t)) + ' deposit reserves your slot.' + (found ? ' Founding: ' + K.money(foundingDeposit(t)) + '.' : '') + '</p></li>';
    }).join('') + '</ul>';
  }

  function render() {
    var found = foundingOn();
    var dot = ['#fb4903', '#ffd731', '#5c4ade', '#55db9c'];
    app.innerHTML =
      K.banner(T.foundingOffer) +
      // Hero: the sky band, a huge squashed headline and stickers around it.
      '<section class="typ-band typ-band--sky typ-hero"><div class="typ-in">' +
      '<p class="typ-pill">' + esc(P.label) + '</p>' +
      '<h1 class="typ-display">' + esc(P.title).replace(/ /g, ' <br>').replace('<br>', '') + '</h1>' +
      sticker('flask', 'typ-s1') + sticker('bug', 'typ-s2') + sticker('timer', 'typ-s3') + sticker('check', 'typ-s4') +
      '<p class="typ-lead"><b>' + esc(P.subtitle) + '</b> ' + esc(P.intro) + '</p>' +
      '<div class="typ-actions"><a class="typ-btn" href="#request">' + esc(P.ctaPrimary) + '</a><a class="typ-btn typ-btn--line" href="#pricing">See prices</a></div>' +
      '<ul class="typ-chips">' + P.rules.concat([P.confidential[0]]).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></section>' +
      // What you get back.
      '<section class="typ-band typ-band--paper"><div class="typ-in typ-split"><div class="typ-copy">' + sticker('chat', 'typ-s-inline') +
      '<h2 class="typ-h">' + esc(P.previewTitle) + '</h2><p class="typ-text">' + esc(P.previewLine) + '</p>' +
      '<button type="button" class="typ-btn typ-btn--line" data-full-sample>' + esc(P.sampleLink) + ' →</button></div>' + report() + '</div></section>' +
      // Prices.
      '<section class="typ-band typ-band--lav" id="pricing"><div class="typ-in"><div class="typ-h-row"><h2 class="typ-h">' + esc(P.pricingTitle) + '</h2>' +
      (T.sale ? '<span class="typ-pill typ-pill--sun">' + esc(T.sale) + '</span>' : '') + '</div>' + plans(found) +
      '<p class="typ-guarantee">' + sticker('star', 'typ-s-mini') + esc(T.guarantee) + '</p></div></section>' +
      // How it works.
      '<section class="typ-band typ-band--paper"><div class="typ-in"><h2 class="typ-h">' + esc(P.stepsTitle) + '</h2><ol class="typ-steps">' +
      P.steps.map(function (x, i) { return '<li><span class="typ-num" style="background:' + dot[i % 4] + (i === 2 ? ';color:#fff' : '') + '">' + (i + 1) + '</span><b>' + esc(x.title) + '</b><span>' + esc(x.text) + '</span></li>'; }).join('') + '</ol>' +
      '<div class="typ-safe"><h3>🔒 ' + esc(P.safeTitle) + '</h3><ul class="typ-chips">' + P.confidential.concat(P.rules).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div></section>' +
      // Why not just…
      '<section class="typ-band typ-band--mist"><div class="typ-in"><h2 class="typ-h">' + esc(P.compareTitle) + '</h2>' + compare() + '</div></section>' +
      // Request, who runs it, questions.
      '<section class="typ-band typ-band--sky" id="request"><div class="typ-in typ-split typ-split--form"><div class="typ-formcard"><h2 class="typ-h">' + esc(P.formTitle) + '</h2>' +
      '<div data-form></div><div data-mine></div></div><div class="typ-side">' + K.who(P.who) + K.faq(P.faqTitle, P.faq) + '</div></div></section>' +
      '<section class="typ-band typ-band--mint"><div class="typ-in typ-tester">' + sticker('star', 'typ-s-inline') + '<div><h2 class="typ-h">' + esc(P.testerTitle) + '</h2><p class="typ-text">' + esc(P.testerLine) + '</p></div>' +
      '<a class="typ-btn" href="../testers/">Become a tester →</a></div></section>';

    ctl = K.form(app.querySelector('[data-form]'), {
      kind: 'test', key: 'test', choiceLabel: P.form.tier, copy: P.form, thanks: Object.assign({ payNote: T.depositLine }, P.thanks), loginNote: P.loginNote,
      choices: T.tiers.map(function (t) { return { id: t.id, name: t.name, price: t.price, popular: t.popular }; }),
      founding: found,
      fields: [
        { k: 'project', label: P.form.project, req: true, max: 120 },
        { k: 'link', label: P.form.link, type: 'url', req: true, max: 300, placeholder: 'https://' },
        { k: 'launch', label: P.form.launch, type: 'date' },
        { k: 'note', label: P.form.note, type: 'area', max: 1000 },
      ],
      submit: function (d) {
        var t = tier(d.tier);
        return window.Web3Auth.client.rpc('submit_biz_request', {
          p_kind: 'test', p_tier: t.id, p_project: d.project.trim(), p_website: d.link.trim(), p_x: '', p_email: d.email.trim(),
          p_product: '', p_launch: d.launch || null, p_idea: (d.note || '').trim(),
          p_details: { testLink: d.link.trim(), contact: d.name.trim(), founding: !!(d.founding && foundingOn()), agreed: true },
        }).then(function (r) { if (r.error) throw r.error; return r.data; });
      },
      payLabel: function (d) { var t = tier(d.tier); return P.thanks.deposit + ' · ' + K.money(d.founding && foundingOn() ? foundingDeposit(t) : deposit(t)); },
      pay: function (d, id, msg) { pay(tier(d.tier), id, !!(d.founding && foundingOn()), msg); },
      after: mine,
    });
    if (new URLSearchParams(location.search).get('resume')) { ctl.resume(); K.scrollTo(document.getElementById('request')); }
    bind();
    mine();
  }

  // The comparison: our column first and highlighted.
  function compare() {
    var c = P.compare;
    return '<div class="typ-table-wrap"><table class="typ-table"><thead><tr><th></th>' + c.columns.map(function (h, i) { return '<th' + (i === 0 ? ' class="is-us"' : '') + '>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      c.rows.map(function (r) { return '<tr><th scope="row">' + esc(r.label) + '</th>' + r.cells.map(function (x, i) { return '<td' + (i === 0 ? ' class="is-us"' : '') + '>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }

  function pay(t, id, founding, msg) {
    if (!window.Web3Pay) { msg.textContent = 'Payments open soon.'; return; }
    window.Web3Pay.buy('deposit-test-' + t.id + (founding ? '-founding' : ''), id, function () { setTimeout(mine, 1500); setTimeout(mine, 5000); })
      .catch(function (err) { if (err.message !== 'login') msg.textContent = err.message; });
  }

  var STATUS = { submitted: 'Waiting for your deposit or call', paid: 'Deposit paid: slot reserved', in_review: 'We are checking your project', approved: 'Approved: setting up your test', building: 'Setting up your test', live: 'Your test is running', declined: 'Declined: deposit refunded', refunded: 'Deposit refunded' };
  function mine() {
    var el = app.querySelector('[data-mine]');
    var A = window.Web3Auth;
    if (!el || !A || !A.user()) return;
    A.client.from('biz_requests').select('id,project,tier,status,created_at,details').eq('kind', 'test').order('created_at', { ascending: false }).then(function (r) {
      if (r.error || !r.data || !r.data.length) { el.innerHTML = ''; return; }
      el.innerHTML = '<h3 class="title-sm bk-mine-h">Your requests</h3><ul class="bk-mine">' + r.data.map(function (q) {
        var t = tier(q.tier);
        var founding = !!(q.details && q.details.founding);
        return '<li><div><b>' + esc(q.project) + '</b><span class="small-print">' + esc(t.name) + ' · ' + esc(STATUS[q.status] || q.status) + '</span></div>' +
          (q.status === 'submitted' ? '<button type="button" class="btn btn--small btn--ink" data-pay-req="' + esc(q.id) + '" data-tier="' + esc(t.id) + '"' + (founding ? ' data-founding' : '') + '>Deposit · ' + K.money(founding && foundingOn() ? foundingDeposit(t) : deposit(t)) + '</button>' : '') + '</li>';
      }).join('') + '</ul><p class="small-print" data-req-msg></p>';
      el.querySelectorAll('[data-pay-req]').forEach(function (b) {
        b.addEventListener('click', function () { pay(tier(b.getAttribute('data-tier')), b.getAttribute('data-pay-req'), b.hasAttribute('data-founding') && foundingOn(), el.querySelector('[data-req-msg]')); });
      });
    });
  }

  function bind() {
    app.querySelectorAll('[data-tier]').forEach(function (b) {
      b.addEventListener('click', function () { ctl.pick(b.getAttribute('data-tier')); K.scrollTo(document.getElementById('request')); });
    });
    var ap = app.querySelector('[data-apply-founding]');
    if (ap) ap.addEventListener('click', function () { ctl.founding(); K.scrollTo(document.getElementById('request')); });
    app.querySelector('[data-full-sample]').addEventListener('click', function () { K.modal(Web3TestReport.html(P.sample.test, P.sample.runs, { sample: true }), 'Sample report'); });
  }
})();
