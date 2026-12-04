// /advertise/: Sponsor a Toy. Audience, slots and prices (ad_slots.json),
// a calendar of free toy-and-month slots, the rules, and booking: pick a
// slot, upload a logo (PNG or SVG), write one line (80 characters) and a
// link, then pay with Razorpay. Bookings wait for approval in admin; a
// rejected booking is refunded in full. Words: advertise_page.json.
// Hidden until business.live in config.js (preview: ?preview-business=1).

(function () {
  var C = window.Web3Common;
  var esc = C.esc;
  var site = window.WEB3TOYS;
  var app = document.getElementById('app');
  var SB = (window.WEB3TOYS_CONFIG || {}).supabase || {};
  var P, ADS, toys = [], taken = {}, months = [], state = {}, logoFile = null;
  var STATUS = {
    pending_payment: 'Not paid yet (slot held for 30 minutes)',
    pending: 'Paid, waiting for review',
    approved: 'Approved',
    rejected: 'Rejected (refund on its way)',
    refunded: 'Refunded',
    cancelled: 'Cancelled',
  };

  if (!site.businessOn()) {
    app.innerHTML = '<section class="card card--hero stack stack--tight"><p class="label">For projects</p><h1 class="title-lg">Sponsor a Toy</h1>' +
      '<p class="text text--ink">Coming in December: a small, clearly labelled sponsor card on toys people play.</p>' +
      '<a class="btn btn--ink" href="../book-a-call/">Book a call to hear more</a></section>';
    return;
  }

  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function key(kind, toy, month) { return kind + '|' + (toy || '') + '|' + month; }
  function monthLabel(m) { return new Date(m + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }); }

  function rpc(fn) {
    return fetch(SB.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SB.anonKey, Authorization: 'Bearer ' + SB.anonKey, 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }

  function priceFor(s) {
    if (s.kind === 'site') return ADS.siteWide;
    if (s.kind === 'newsletter') return ADS.newsletter;
    var base = ADS.toyMonth[s.toy] || ADS.newToy;
    return base + (s.round && ADS.roundToys.indexOf(s.toy) >= 0 ? ADS.sponsoredRound : 0);
  }

  function productFor(s) {
    if (s.kind === 'site') return 'ad-site';
    if (s.kind === 'newsletter') return 'ad-newsletter';
    return 'ad-toy-' + s.toy + (s.round && ADS.roundToys.indexOf(s.toy) >= 0 ? '-round' : '');
  }

  Promise.all([
    C.loadJson('../data/business/advertise_page.json'),
    C.loadJson('../data/business/ad_slots.json'),
    C.loadJson('../data/home.json'),
    SB.url ? rpc('sponsor_calendar') : Promise.resolve([]),
  ]).then(function (r) {
    P = r[0];
    ADS = r[1];
    var titles = {};
    r[2].shelves.forEach(function (s) { s.cards.forEach(function (c) { titles[c.id] = c.title; }); });
    toys = Object.keys(ADS.toyMonth).map(function (id) { return { id: id, title: titles[id] || id }; });
    r[3].forEach(function (t) { taken[key(t.kind, t.toy_id, t.month)] = true; });
    var d = new Date();
    for (var i = 0; i < (ADS.monthsAhead || 6); i++) {
      var m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1));
      months.push(m.toISOString().slice(0, 10));
    }
    var q = new URLSearchParams(location.search);
    state = { kind: 'toy', toy: ADS.toyMonth[q.get('toy')] ? q.get('toy') : toys[0].id, month: months[1] || months[0], round: false };
    render();
  }).catch(function (err) { app.innerHTML = C.loadError(err); });

  // The first month from now that this slot is free (null when all are taken).
  function firstFree(kind, toy) {
    for (var i = 0; i < months.length; i++) if (!taken[key(kind, kind === 'toy' ? toy : null, months[i])]) return months[i];
    return null;
  }

  function pickAttrs(kind, toy, month) {
    return ' data-pick-kind="' + kind + '" data-pick-toy="' + esc(toy || '') + '" data-pick-month="' + month + '"';
  }

  // A mock toy result screen with a sponsor card on it: what players see.
  function heroVisual() {
    return '<figure class="adv-mock" aria-label="Where your card shows: under a toy\'s result">' +
      '<div class="adv-mock-screen"><span class="adv-mock-kicker">Quiz passed</span><b class="adv-mock-score">100%</b>' +
      '<span class="adv-mock-bar" aria-hidden="true"><i></i></span><span class="adv-mock-cert">🏅 Certificate earned</span></div>' +
      '<div class="sponsor-card adv-mock-card"><span class="sponsor-label">Sponsored</span><span class="sponsor-logo adv-mock-logo" aria-hidden="true">✦</span>' +
      '<span class="sponsor-text"><b>' + esc(P.previewName) + '</b><span>' + esc(P.previewLine) + '</span></span><span class="sponsor-go" aria-hidden="true">→</span></div>' +
      '<figcaption class="small-print">' + esc(P.previewNote) + '</figcaption></figure>';
  }

  function render() {
    var K = window.Web3BizKit;
    var prices = Object.keys(ADS.toyMonth).map(function (k) { return ADS.toyMonth[k]; });
    var off = ADS.sale && Number(ADS.sale.off);
    // While a sale runs (ad_slots.json sale), the old price is shown crossed out.
    var was = function (p) { return off > 0 && off < 1 ? '<s class="bk-was">' + money(Math.round(p / (1 - off))) + '</s> ' : ''; };
    var lo = Math.min.apply(null, prices);
    var slotPrice = { toy: lo, site: ADS.siteWide, newsletter: ADS.newsletter };
    var byId = {};
    P.slots.forEach(function (x) { byId[x.id] = x; });
    // The toy plan books the cheapest toy (the "from" price); any toy can be picked below.
    var cheap = toys.slice().sort(function (a, b) { return ADS.toyMonth[a.id] - ADS.toyMonth[b.id]; })[0].id;

    // 1. Headline, the main action, and a picture of the real card.
    var hero = '<section class="adv-hero"><div class="adv-hero-copy"><p class="adv-kicker">' + esc(P.label) + '</p>' +
      '<h1 class="adv-title">' + esc(P.title) + '</h1><p class="adv-sub">' + esc(P.intro) + '</p>' +
      '<div class="adv-actions"><a class="btn btn--ink" href="#request">' + esc(P.ctaPrimary) + '</a><a class="adv-link" href="#plans">' + esc(P.seePrices) + ' →</a></div>' +
      '<p class="adv-trust">✓ ' + esc(P.guarantee) + '</p></div>' + heroVisual() + '</section>';

    // 2. Why it works: three short points.
    var aud = P.audience.filter(function (a) { return a.big && a.big !== 'TBD'; });
    var benefits = '<section class="adv-sec" aria-labelledby="adv-why"><h2 class="adv-h" id="adv-why">' + esc(P.audienceTitle) + '</h2><ul class="adv-benefits">' +
      aud.map(function (a) { return '<li><span class="adv-icon" aria-hidden="true">' + a.icon + '</span><b>' + esc(a.big) + '</b><span>' + esc(a.label) + '</span></li>'; }).join('') + '</ul></section>';

    // 3. Packages: three cards, one recommended; the sponsored round is an add-on.
    var plans = '<section class="adv-sec" id="plans" aria-labelledby="adv-plans"><div class="adv-h-row"><h2 class="adv-h" id="adv-plans">' + esc(P.slotsTitle) + '</h2>' +
      (ADS.sale ? '<span class="adv-sale">' + esc(ADS.sale.line) + '</span>' : '') + '</div><ul class="adv-plans">' +
      ['toy', 'site', 'newsletter'].map(function (id) {
        var x = byId[id], rec = id === P.recommended;
        var month = firstFree(id, id === 'toy' ? cheap : null);
        return '<li class="adv-plan' + (rec ? ' is-rec' : '') + '">' + (rec ? '<span class="adv-rec">' + esc(P.recommendedLabel) + '</span>' : '') +
          '<span class="adv-icon" aria-hidden="true">' + x.icon + '</span><h3 class="adv-plan-name">' + esc(x.name) + '</h3>' +
          '<p class="adv-price">' + (id === 'toy' ? '<span class="adv-from">from</span> ' : '') + was(slotPrice[id]) + '<b>' + money(slotPrice[id]) + '</b><span class="adv-per">' + esc(x.per) + '</span></p>' +
          '<p class="adv-plan-text">' + esc(x.text) + '</p>' +
          (month ? '<button type="button" class="btn btn--block' + (rec ? ' btn--ink' : '') + '"' + pickAttrs(id, id === 'toy' ? cheap : null, month) + '>' + esc(P.choose) + '</button>'
            : '<p class="small-print">' + esc(P.allTaken) + '</p>') + '</li>';
      }).join('') + '</ul>' +
      '<p class="adv-addon"><span aria-hidden="true">' + byId.round.icon + '</span><span><b>' + esc(byId.round.name) + ' +' + money(ADS.sponsoredRound) + '</b> ' + esc(byId.round.priceNote) + '. ' + esc(byId.round.text) + '</span></p></section>';

    // 4. Open slots: each toy as a real card with its own art and next free month.
    var open = toys.slice().sort(function (a, b) { return ADS.toyMonth[b.id] - ADS.toyMonth[a.id]; }).map(function (t) {
      var m = firstFree('toy', t.id);
      var art = window.Web3Cards && window.Web3Cards.card(t.id, t.title, esc);
      return '<li class="adv-slot">' + (art ? '<div class="xcard xcard--' + esc(t.id) + ' adv-slot-art" aria-hidden="true">' + art + '</div>' : '') +
        '<div class="adv-slot-body"><b>' + esc(t.title) + '</b><span class="adv-slot-price">' + was(ADS.toyMonth[t.id]) + money(ADS.toyMonth[t.id]) + ' <span>a month</span></span>' +
        (m ? '<span class="adv-open"><i aria-hidden="true"></i>' + esc(P.openFrom) + ' ' + esc(monthLabel(m)) + '</span>' : '<span class="adv-open is-full">' + esc(P.allTaken) + '</span>') + '</div>' +
        (m ? '<button type="button" class="btn btn--small"' + pickAttrs('toy', t.id, m) + '>' + esc(P.book) + '</button>' : '') + '</li>';
    });
    var slots = '<section class="adv-sec" id="calendar" aria-labelledby="adv-open"><div class="adv-h-row"><h2 class="adv-h" id="adv-open">' + esc(P.calendarTitle) + '</h2>' +
      '<p class="adv-h-note">' + esc(P.calendarLine) + '</p></div><ul class="adv-slots">' + open.slice(0, 6).join('') + '</ul>' +
      (open.length > 6 ? '<details class="adv-more"><summary>' + esc(P.moreToys.replace('{n}', open.length - 6)) + '</summary><ul class="adv-slots">' + open.slice(6).join('') + '</ul></details>' : '') +
      '<details class="adv-more"><summary>' + esc(P.fullCalendar) + '</summary>' + calendar() + '</details></section>';

    // 5. How it works, then the rules in one quiet line each.
    var how = '<section class="adv-sec" aria-labelledby="adv-how"><h2 class="adv-h" id="adv-how">' + esc(P.howTitle) + '</h2><ol class="adv-steps">' +
      P.how.map(function (x, i) { return '<li><span class="adv-step-n">' + (i + 1) + '</span><b>' + esc(x.title) + '</b><span>' + esc(x.text) + '</span></li>'; }).join('') + '</ol>' +
      '<details class="adv-more adv-rules"><summary>' + esc(P.rulesTitle) + '</summary><ul>' + ADS.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') +
      '<li>' + esc(P.categoriesLine + ' ' + ADS.allowedCategories.join(', ') + '.') + '</li></ul></details></section>';

    // 6. Booking, then who runs it and questions.
    var book = '<section class="card adv-book" id="request" aria-labelledby="adv-book"><div class="adv-book-head"><h2 class="adv-h" id="adv-book">' + esc(P.formTitle) + '</h2>' +
      '<p class="small-print">' + esc(P.reply) + ' <a href="' + esc(K.calUrl()) + '" target="_blank" rel="noopener">' + esc(P.callLink) + ' →</a></p></div>' +
      form() + '<div data-mine></div></section>';

    app.innerHTML = hero + benefits + plans + slots + how + book + K.pair(K.who(P.who), K.faq(P.faqTitle, P.faq)) +
      '<p class="tool-disclaimer">Every sponsored item is labelled "Sponsored". web3.toys does not endorse sponsors or any token.</p>';
    bind();
    mine();
  }

  // Funnel counts without names (biz_tier, biz_start, biz_submit) and the
  // lead saved once a name and email are in (save_biz_lead, kind 'ad').
  var startedAd = false, leadSaved = '';
  function trackForm(f) {
    var K = window.Web3BizKit;
    f.addEventListener('focusin', function () {
      if (startedAd) return;
      startedAd = true;
      try { if (sessionStorage.getItem('web3toys.bizStart.ad')) return; sessionStorage.setItem('web3toys.bizStart.ad', '1'); } catch (e) { /* ok */ }
      K.log('biz_start', 'ad');
    });
    f.addEventListener('focusout', function () {
      keep();
      var email = (state.email || '').trim(), name = (state.sponsor || '').trim();
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || leadSaved === email) return;
      leadSaved = email;
      K.rpc('save_biz_lead', { p_kind: 'ad', p_name: name, p_email: email, p_tier: productFor(state) }).then(function () { K.log('biz_step1', 'ad'); }, function () { leadSaved = ''; });
    });
  }

  function calendar() {
    var rows = toys.map(function (t) { return { kind: 'toy', toy: t.id, name: t.title }; }).concat([{ kind: 'site', toy: null, name: 'Site-wide' }, { kind: 'newsletter', toy: null, name: 'Newsletter' }]);
    return '<div class="ad-cal-wrap"><table class="ad-cal"><thead><tr><th scope="col">Slot</th>' + months.map(function (m) { return '<th scope="col">' + esc(monthLabel(m)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><th scope="row">' + esc(r.name) + '</th>' + months.map(function (m) {
          var busy = taken[key(r.kind, r.toy, m)];
          return '<td>' + (busy ? '<span class="ad-cell is-taken">Taken</span>' : '<button type="button" class="ad-cell" data-pick-kind="' + r.kind + '" data-pick-toy="' + esc(r.toy || '') + '" data-pick-month="' + m + '">Free</button>') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  function form() {
    var s = state;
    var free = function (m) { return !taken[key(s.kind, s.kind === 'toy' ? s.toy : null, m)]; };
    var canRound = s.kind === 'toy' && ADS.roundToys.indexOf(s.toy) >= 0;
    return '<form class="stack biz-form ad-form" novalidate>' +
      '<div class="ad-row"><div class="stack stack--tight"><label class="label" for="ad-kind">Slot</label><select class="field" id="ad-kind" data-s="kind">' +
      [['toy', 'One toy, one month'], ['site', 'Site-wide, one month'], ['newsletter', 'Newsletter issue']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === s.kind ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      (s.kind === 'toy' ? '<div class="stack stack--tight"><label class="label" for="ad-toy">Toy</label><select class="field" id="ad-toy" data-s="toy">' + toys.map(function (t) {
        return '<option value="' + esc(t.id) + '"' + (t.id === s.toy ? ' selected' : '') + '>' + esc(t.title) + ' · ' + money(ADS.toyMonth[t.id]) + '</option>';
      }).join('') + '</select></div>' : '') +
      '<div class="stack stack--tight"><label class="label" for="ad-month">' + (s.kind === 'newsletter' ? 'Issue (first of the month)' : 'Month') + '</label><select class="field" id="ad-month" data-s="month">' + months.map(function (m) {
        return '<option value="' + m + '"' + (m === s.month ? ' selected' : '') + (free(m) ? '' : ' disabled') + '>' + esc(monthLabel(m)) + (free(m) ? '' : ' (taken)') + '</option>';
      }).join('') + '</select></div></div>' +
      (canRound ? '<label class="mk-check"><input type="checkbox" data-s="round"' + (s.round ? ' checked' : '') + ' /> <span>Add a sponsored round (+' + money(ADS.sponsoredRound) + '). We write it with you; it must be educational.</span></label>' : '') +
      '<div class="ad-row"><div class="stack stack--tight"><label class="label" for="ad-name">Project name</label><input class="field" id="ad-name" data-f="sponsor" maxlength="60" required value="' + esc(s.sponsor || '') + '" /></div>' +
      '<div class="stack stack--tight"><label class="label" for="ad-cat">Category</label><select class="field" id="ad-cat" data-f="category">' + ADS.allowedCategories.map(function (c) { return '<option' + (c === s.category ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="stack stack--tight"><label class="label" for="ad-line">Your line <span class="small-print" data-count>' + (s.line || '').length + '/' + ADS.lineMax + '</span></label><input class="field" id="ad-line" data-f="line" maxlength="' + ADS.lineMax + '" required value="' + esc(s.line || '') + '" placeholder="For example: Back up your wallet in two minutes" /></div>' +
      '<div class="ad-row"><div class="stack stack--tight"><label class="label" for="ad-link">Link</label><input class="field" id="ad-link" data-f="link" type="url" inputmode="url" maxlength="300" required placeholder="https://" value="' + esc(s.link || '') + '" /></div>' +
      '<div class="stack stack--tight"><label class="label" for="ad-email">Contact email</label><input class="field" id="ad-email" data-f="email" type="email" maxlength="200" required value="' + esc(s.email || '') + '" /></div></div>' +
      '<div class="stack stack--tight"><label class="label" for="ad-logo">Logo (PNG or SVG, up to ' + ADS.logoMaxKb + ' KB, square works best)</label><input class="field" id="ad-logo" type="file" accept="image/png,image/svg+xml" data-logo /></div>' +
      '<div class="ad-preview" data-preview>' + preview() + '</div>' +
      '<label class="mk-check"><input type="checkbox" data-agree' + (s.agree ? ' checked' : '') + ' /> <span>' + esc(P.agree) + '</span></label>' +
      '<button type="submit" class="btn btn--ink btn--block">Book and pay ' + money(priceFor(s)) + '</button>' +
      '<p class="small-print" data-msg aria-live="polite"></p></form>';
  }

  function preview() {
    var src = logoFile ? URL.createObjectURL(logoFile) : '';
    return '<p class="small-print">Preview</p><div class="sponsor-card"><span class="sponsor-label">Sponsored</span>' +
      (src ? '<img class="sponsor-logo" src="' + src + '" alt="" />' : '<span class="sponsor-logo adv-mock-logo" aria-hidden="true">✦</span>') +
      '<span class="sponsor-text"><b>' + esc(state.sponsor || 'Your project') + '</b><span>' + esc(state.line || 'Your line, up to 80 characters') + '</span></span><span class="sponsor-go" aria-hidden="true">→</span></div>';
  }

  function keep() {
    app.querySelectorAll('[data-f]').forEach(function (el) { state[el.getAttribute('data-f')] = el.value; });
    var a = app.querySelector('[data-agree]');
    if (a) state.agree = a.checked;
  }

  function bindForm(f) {
    f.querySelectorAll('[data-s]').forEach(function (el) {
      el.addEventListener('change', function () {
        keep();
        var k = el.getAttribute('data-s');
        state[k] = el.type === 'checkbox' ? el.checked : el.value;
        if (k === 'kind' || k === 'toy') state.round = false;
        redrawForm();
      });
    });
    f.addEventListener('input', function (e) {
      keep();
      if (e.target.id === 'ad-line') f.querySelector('[data-count]').textContent = e.target.value.length + '/' + ADS.lineMax;
      f.querySelector('[data-preview]').innerHTML = preview();
    });
    f.querySelector('[data-logo]').addEventListener('change', function (e) {
      var file = e.target.files[0];
      var msg = f.querySelector('[data-msg]');
      msg.textContent = '';
      logoFile = null;
      if (file && !/^image\/(png|svg\+xml)$/.test(file.type)) msg.textContent = 'Please use a PNG or SVG logo.';
      else if (file && file.size > ADS.logoMaxKb * 1024) msg.textContent = 'The logo is too big. Keep it under ' + ADS.logoMaxKb + ' KB.';
      else logoFile = file || null;
      if (!logoFile) e.target.value = '';
      f.querySelector('[data-preview]').innerHTML = preview();
    });
    f.addEventListener('submit', submit);
    trackForm(f);
  }

  function bind() {
    bindForm(app.querySelector('.ad-form'));
    app.querySelectorAll('[data-pick-month]').forEach(function (b) {
      b.addEventListener('click', function () {
        keep();
        state.kind = b.getAttribute('data-pick-kind');
        if (b.getAttribute('data-pick-toy')) state.toy = b.getAttribute('data-pick-toy');
        state.month = b.getAttribute('data-pick-month');
        state.round = false;
        redrawForm();
        window.Web3BizKit.log('biz_tier', 'ad');
        window.Web3BizKit.scrollTo(document.getElementById('request'));
      });
    });
  }

  // A new logo file input loses its file, so the chosen logo is kept in
  // logoFile and shown in the preview.
  function redrawForm() {
    app.querySelector('.ad-form').outerHTML = form();
    bindForm(app.querySelector('.ad-form'));
  }

  function submit(e) {
    e.preventDefault();
    keep();
    var f = app.querySelector('.ad-form');
    var msg = f.querySelector('[data-msg]');
    var bad = Array.prototype.filter.call(f.querySelectorAll('[data-f]'), function (el) { return !el.checkValidity() || (el.required && !el.value.trim()); })[0];
    if (bad) { msg.textContent = 'Please fill in: ' + f.querySelector('label[for="' + bad.id + '"]').textContent.replace(/\d+\/\d+/, '').trim() + '.'; bad.focus(); return; }
    if (!/^https:\/\//.test(state.link)) { msg.textContent = 'The link must start with https://'; return; }
    if (!logoFile) { msg.textContent = 'Please add your logo (PNG or SVG).'; return; }
    if (!state.agree) { msg.textContent = 'Please tick the box to agree to the rules.'; return; }
    var A = window.Web3Auth;
    if (!A || !window.Web3Pay) { msg.textContent = 'Booking opens soon.'; return; }
    if (!A.user()) { msg.textContent = P.loginNote; A.open(P.loginNote); return; }
    var btn = f.querySelector('button[type=submit]');
    btn.disabled = true;
    msg.textContent = 'Uploading your logo…';
    var ext = logoFile.type === 'image/svg+xml' ? 'svg' : 'png';
    var path = A.user().id + '/logo-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36) + '.' + ext;
    var check = ext === 'svg' ? logoFile.text().then(function (t) { if (/<script|on\w+\s*=|javascript:/i.test(t)) throw new Error('This SVG contains code. Please export a plain SVG or use a PNG.'); }) : Promise.resolve();
    check.then(function () {
      return A.client.storage.from('sponsor-logos').upload(path, logoFile, { contentType: logoFile.type, upsert: false });
    }).then(function (r) {
      if (r && r.error) throw r.error;
      msg.textContent = 'Booking your slot…';
      return A.client.rpc('create_sponsor_booking', {
        p_kind: state.kind, p_toy: state.kind === 'toy' ? state.toy : null, p_month: state.month, p_round: Boolean(state.round),
        p_sponsor: state.sponsor.trim(), p_category: state.category || ADS.allowedCategories[0], p_line: state.line.trim(), p_link: state.link.trim(), p_logo: path, p_email: state.email.trim(),
      });
    }).then(function (r) {
      if (r.error) throw r.error;
      taken[key(state.kind, state.kind === 'toy' ? state.toy : null, state.month)] = true;
      window.Web3BizKit.log('biz_submit', 'ad');
      msg.textContent = 'Slot held for 30 minutes. Opening payment…';
      btn.disabled = false;
      mine();
      return window.Web3Pay.buy(productFor(state), r.data, function () { setTimeout(mine, 1500); setTimeout(mine, 5000); });
    }).catch(function (err) {
      btn.disabled = false;
      if (err.message !== 'login') msg.textContent = 'Could not book: ' + err.message;
    });
  }

  function mine() {
    var el = app.querySelector('[data-mine]');
    var A = window.Web3Auth;
    if (!el || !A || !A.user()) return;
    A.client.from('sponsor_bookings').select('*').order('created_at', { ascending: false }).then(function (r) {
      if (r.error || !r.data || !r.data.length) { el.innerHTML = ''; return; }
      el.innerHTML = '<h3 class="title-sm biz-mine-title">Your bookings</h3>' + r.data.map(function (b) {
        var name = b.kind === 'toy' ? ((toys.filter(function (t) { return t.id === b.toy_id; })[0] || {}).title || b.toy_id) : b.kind === 'site' ? 'Site-wide' : 'Newsletter';
        var stats = location.origin + location.pathname.replace(/advertise\/.*$/, 'advertise/stats/') + '?b=' + b.id + '&k=' + b.stats_token;
        var s = { kind: b.kind, toy: b.toy_id, round: b.with_round };
        return '<article class="card stack stack--tight biz-req"><div class="cap-row"><b>' + esc(b.sponsor) + ' · ' + esc(name) + '</b><span class="chip ' + (b.status === 'approved' ? 'is-mint' : 'is-white') + '">' + esc(STATUS[b.status] || b.status) + '</span></div>' +
          '<p class="small-print">' + esc(monthLabel(b.month)) + (b.with_round ? ' · with a sponsored round' : '') + ' · "' + esc(b.line) + '"</p>' +
          (b.status === 'pending_payment' && Date.now() - Date.parse(b.created_at) < 30 * 60000 ? '<button type="button" class="btn btn--small btn--ink" data-pay-booking="' + b.id + '" data-product="' + esc(productFor(s)) + '">Pay ' + money(priceFor(s)) + '</button>' : '') +
          (b.status === 'approved' || b.status === 'pending' ? '<p class="small-print">Private stats link (keep it to yourself): <a href="' + esc(stats) + '">open your stats</a></p>' : '') +
          '</article>';
      }).join('');
      el.querySelectorAll('[data-pay-booking]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          window.Web3Pay.buy(btn.getAttribute('data-product'), btn.getAttribute('data-pay-booking'), function () { setTimeout(mine, 1500); }).catch(function () {});
        });
      });
    });
  }

  var hook = function () { if (window.Web3Auth) window.Web3Auth.onChange(function () { if (P) mine(); }); };
  if (window.Web3Auth) hook(); else document.addEventListener('web3auth:ready', hook, { once: true });
})();
