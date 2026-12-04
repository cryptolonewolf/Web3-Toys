// /my-page/: make, claim and edit your web3.toys/@handle page, or request a
// page for a project. Needs Log in with X (the page is tied to that account).
// Words: data/business/pages.json. Database: supabase/019_pages.sql.

(function () {
  var C = window.Web3Common;
  var esc = C.esc;
  var site = window.WEB3TOYS;
  var app = document.getElementById('app');
  var SB = (window.WEB3TOYS_CONFIG || {}).supabase || {};
  var AUTH = (window.WEB3TOYS_CONFIG || {}).auth || {};
  var R = site.root || '/';
  var P, A, toys = [], courses = [], me = null, pages = [], current = null;
  var MAX_IMG = 2 * 1024 * 1024;

  function img(path) { return SB.url.replace(/\/$/, '') + '/storage/v1/object/public/page-images/' + path; }
  function must(r) { if (r.error) throw r.error; return r.data; }
  // The top of the page. intro: what you can do with a page, and a sample
  // page (shown until you have a page of your own).
  function shell(body, intro) {
    var K = (P && P.claimPage) || { title: 'Claim My Page', label: 'Free for everyone', line: '' };
    var full = intro && P && P.claimPage;
    app.innerHTML = '<section class="home-hero hub-hero cm-hero' + (full ? '' : ' cm-hero--slim') + '" aria-labelledby="cm-title"><div class="hh-copy">' +
      '<p class="hh-kicker">' + esc(K.label) + '</p><h1 class="hh-title" id="cm-title">' + esc(full ? (K.headline || K.title) : K.title) + '</h1>' +
      '<p class="hh-line">' + esc(K.line) + '</p>' + (full ? '<a class="btn btn--ink hh-cta" href="#claim">' + esc(K.cta || K.title) + '</a>' : '') + '</div>' +
      (full ? sampleArt() : '') + '</section>' + (full ? introHtml() : '') + body +
      (full && K.outro ? '<section class="home-outro"><h2 class="home-outro-title">' + esc(K.outro.title) + '</h2>' + (K.outro.line ? '<p class="home-outro-line">' + esc(K.outro.line) + '</p>' : '') +
        '<a class="btn btn--ink home-outro-cta" href="#claim">' + esc(K.cta || K.title) + '</a></section>' : '');
    app.querySelectorAll('a[href="#claim"]').forEach(function (go) {
      go.addEventListener('click', function (e) { var t = document.getElementById('claim'); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
    });
    if (full) bindSample();
  }

  // The hero picture: a made-up sample page, with a switch between a
  // project page and a creator page.
  function sampleArt() {
    var K = P.claimPage;
    return '<div class="cm-hero-art"><div class="cm-art-top"><span class="bk-tag">' + esc(K.sampleLabel) + '</span>' +
      '<div class="cm-switch" role="tablist" aria-label="Kind of sample page"><button type="button" role="tab" aria-selected="true" data-sample="project">🧩 Project</button><button type="button" role="tab" aria-selected="false" data-sample="creator">🎙️ Creator</button></div></div>' +
      '<div class="cm-frame" data-sample-box>' + sample('project') + '</div></div>';
  }

  function introHtml() {
    var K = P.claimPage;
    var tones = ['yellow', 'mint', 'blue', 'violet', 'coral'];
    return '<section class="stack stack--tight cm-can" aria-labelledby="cm-can"><h2 class="chapter-title" id="cm-can">' + esc(K.canTitle) + '</h2><ul class="bk-list bk-tiles">' +
      K.can.map(function (x, i) { return '<li><span class="bk-tile-ic" style="--pc:var(--' + tones[i % tones.length] + ')" aria-hidden="true">' + x[0] + '</span><span>' + esc(x[1]) + '</span></li>'; }).join('') + '</ul>' +
      '<p class="small-print">⭐ ' + esc(K.proLine) + (K.earnLine ? ' 💸 ' + esc(K.earnLine) : '') + '</p></section>';
  }

  // A made-up page drawn with the real page's styles. The numbers in the
  // pins match the list on the left.
  function sample(kind) {
    var pin = function (n) { return '<span class="cm-pin" aria-hidden="true">' + n + '</span>'; };
    var project = kind === 'project';
    var name = project ? 'Lumen Protocol' : 'Mira Builds';
    var handle = project ? 'lumenprotocol' : 'mirabuilds';
    var color = project ? '#4D9DE0' : '#A98BFF';
    var toyList = toys.slice(0, 2);
    return '<div class="cm-url">' + pin(1) + 'web3.toys/@' + handle + '</div>' +
      '<section class="pg-hero" style="--pg-color:' + color + '"><div class="pg-banner cm-banner">' + pin(3) + '</div>' +
      '<div class="pg-head"><span class="pg-avatar pg-avatar--letter" aria-hidden="true">' + name.charAt(0) + '</span><div class="pg-names"><b class="title-md">' + name + '</b><p class="small-print">@' + handle + '</p></div></div>' +
      '<div class="chips pg-chips"><span class="chip is-white">' + (project ? '🧩 Project' : '🎙️ Creator') + '</span><span class="chip is-mint pg-verified">✓ ' + esc(P.copy.verified) + '</span>' + pin(2) + (project ? '<span class="chip is-yellow">⭐ Pro</span>' : '') + '</div>' +
      '<p class="small-print cm-bio">' + (project ? 'A made-up lending app. Learn how lending works in 5 minutes, then try it on testnet.' : 'Threads and videos that explain web3 in plain words. Sample page.') + '</p>' +
      '<div class="btn-row cm-links"><span class="btn btn--small">X</span><span class="btn btn--small">Telegram</span><span class="btn btn--small">' + (project ? 'Discord' : 'YouTube') + '</span></div>' +
      (project ? '<span class="btn btn--ink btn--block cm-play">▶ Play' + pin(5) + '</span>' : '') + '</section>' +
      '<div class="cm-block"><b>' + (project ? 'Our toys' : 'Toys I recommend') + pin(4) + '</b><ul class="cm-toys">' + toyList.map(function (t) { return '<li>' + esc(t.title) + '<span>▶ Play</span></li>'; }).join('') + '</ul></div>' +
      (project
        ? '<div class="cm-block"><b>🏆 Leaderboard' + pin(5) + '</b><ol class="cm-board"><li>Player one<span>3 certificates</span></li><li>Player two<span>2 certificates</span></li><li>Player three<span>2 certificates</span></li></ol></div>'
        : '<div class="cm-block cm-join"><b>🎮 Play with ' + name + pin(6) + '</b><span class="btn btn--small btn--ink">Join web3.toys with my link</span></div>' +
          '<div class="cm-block"><b>🏅 Badges' + pin(7) + '</b><div class="chips"><span class="chip is-yellow">Explorer</span><span class="chip is-white">✅ Genesis Block</span><span class="chip is-mint">🎓 Spot the Scam</span></div></div>') +
      '<div class="cm-block cm-stats"><b>📊 Your stats' + pin(8) + '</b><span class="small-print">Views · Plays · ' + (project ? 'Players' : 'Joined') + ' (only you see these)</span></div>';
  }

  function bindSample() {
    var box = app.querySelector('[data-sample-box]');
    app.querySelectorAll('[data-sample]').forEach(function (b) {
      b.addEventListener('click', function () {
        app.querySelectorAll('[data-sample]').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        box.innerHTML = sample(b.getAttribute('data-sample'));
      });
    });
  }

  if (!site.businessOn()) { shell('<p class="card text">Pages open in December.</p>'); return; }

  Promise.all([C.loadJson(R + 'data/business/pages.json'), C.loadJson(R + 'data/home.json'), C.loadJson(R + 'data/academy/index.json').catch(function () { return { courses: [] }; })]).then(function (r) {
    P = r[0];
    r[1].shelves.forEach(function (s) { s.cards.forEach(function (c) { if (c.path && c.status !== 'soon') toys.push(c); }); });
    return Promise.all(r[2].courses.map(function (id) { return C.loadJson(R + 'data/academy/' + id + '.json').then(function (c) { courses.push({ id: id, name: c.name }); }, function () {}); }));
  }).then(function () {
    var go = function () { A = window.Web3Auth; A.onChange(function () { refresh(); }); };
    if (window.Web3Auth) go(); else document.addEventListener('web3auth:ready', go, { once: true });
  }).catch(function (err) { app.innerHTML = C.loadError(err); });

  function loginX() { A.client.auth.signInWithOAuth({ provider: AUTH.xProvider || 'x', options: { redirectTo: location.href.split('#')[0] } }); }

  function refresh() {
    if (!A.user()) {
      shell('<section class="card stack stack--tight" id="claim"><h2 class="title-md">Claim your page with X</h2><p class="text">Your page lives at your X handle, so we check your X account. Nothing is posted to X.</p>' +
        '<button type="button" class="btn btn--ink" data-x>Claim my page with X</button></section>' + rules() + requestBox(), true);
      app.querySelector('[data-x]').addEventListener('click', loginX);
      bindRequest();
      return;
    }
    Promise.all([A.client.rpc('my_x').then(must), A.client.rpc('my_pages').then(must)]).then(function (r) {
      me = (r[0] || [])[0] || null;
      pages = r[1] || [];
      if (pages.length) {
        // Creators get an invite code for their page's "Join with my link" button.
        if (pages.some(function (p) { return p.type === 'creator'; })) A.client.rpc('my_page_ref_code').then(function () {}, function () {});
        current = pages.filter(function (p) { return current && p.id === current.id; })[0] || pages[0];
        return editor();
      }
      if (!me) {
        shell('<section class="card stack stack--tight" id="claim"><h2 class="title-md">Pages need Log in with X</h2><p class="text">You are logged in another way. Log out, then continue with X, so your page is tied to your X account.</p>' +
          '<button type="button" class="btn btn--ink" data-switch>Log out and continue with X</button></section>' + rules() + requestBox(), true);
        app.querySelector('[data-switch]').addEventListener('click', function () { Promise.resolve(A.signOut()).then(loginX, loginX); });
        bindRequest();
        return;
      }
      // A page for my handle may already exist (made by web3.toys, not claimed yet).
      return A.client.rpc('page_public', { p_handle: me.handle }).then(must).then(function (existing) {
        if (existing && !existing.claimed) {
          shell('<section class="card card--yellow stack stack--tight"><h2 class="title-md">There is a page for @' + esc(me.handle) + '</h2><p class="text">web3.toys made it from public information. Claim it to edit it.</p>' +
            '<a class="btn btn--ink" href="' + R + '@' + esc(me.handle) + '">Open it and claim it</a></section>');
          return;
        }
        createForm();
      });
    }).catch(function (err) { shell(C.loadError(err)); });
  }

  function rules() { return '<section class="card stack stack--tight" data-rules><h2 class="title-sm">House rules</h2><ul class="biz-feats">' + P.copy.rules.map(function (r) { return '<li>' + site.icon('check') + '<span>' + esc(r) + '</span></li>'; }).join('') + '</ul></section>'; }

  function requestBox() {
    return '<section class="card stack stack--tight" id="request"><h2 class="title-md">' + esc(P.copy.requestTitle) + '</h2><p class="small-print">' + esc(P.copy.requestLine) + '</p>' +
      '<form class="stack stack--tight" data-request novalidate><label class="label" for="rq-handle">Project X handle</label><input class="field" id="rq-handle" maxlength="16" placeholder="@project" />' +
      '<label class="label" for="rq-name">Project name</label><input class="field" id="rq-name" maxlength="80" />' +
      '<label class="label" for="rq-web">Website</label><input class="field" id="rq-web" type="url" maxlength="300" placeholder="https://" />' +
      '<label class="label" for="rq-email">Your email</label><input class="field" id="rq-email" type="email" maxlength="200" />' +
      '<label class="label" for="rq-note">Your role in the project (optional)</label><textarea class="field field--area" id="rq-note" rows="2" maxlength="1000"></textarea>' +
      '<button type="submit" class="btn">Send request</button><p class="small-print" data-msg aria-live="polite"></p></form></section>';
  }
  function bindRequest() {
    var f = app.querySelector('[data-request]');
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('[data-msg]');
      if (!A.user()) { msg.textContent = 'Log in first (any way), then send the request.'; A.open('Log in to send a page request.'); return; }
      var v = function (id) { return f.querySelector(id).value.trim(); };
      if (!v('#rq-handle') || !v('#rq-name')) { msg.textContent = 'Add the X handle and the name.'; return; }
      A.client.rpc('request_page', { p_handle: v('#rq-handle'), p_name: v('#rq-name'), p_website: v('#rq-web'), p_email: v('#rq-email'), p_note: v('#rq-note') }).then(must)
        .then(function () { f.innerHTML = '<p class="tk-warn is-good">✅ Request sent. We vet the project and get back to you at the email you gave.</p>'; }, function (err) { msg.textContent = err.message; });
    });
  }

  // ---------- Pro: end date, analytics, fan export, embed codes ----------
  function pro(box, p) {
    var site2 = (window.WEB3TOYS_CONFIG || {}).siteUrl || 'https://web3.toys';
    A.client.rpc('page_pro_info', { p_id: p.id }).then(must).then(function (info) {
      var on = info && info.pro;
      var until = on && info.pro_until ? new Date(info.pro_until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      var feats = '<ul class="biz-feats">' + P.pro.features.map(function (f) { return '<li>' + site.icon('check') + '<span>' + esc(f) + '</span></li>'; }).join('') + '</ul>';
      if (!on) {
        var yearly = P.pro.yearly && P.pro.yearly.on === true && p.type === P.pro.yearly.for;
        box.innerHTML = '<h2 class="title-md">⭐ Pro</h2><p class="text">Your page is on the free plan: your link, Verified via X badge, featured toys and basic stats. Pro adds:</p>' + feats +
          '<p class="small-print">' + (p.type === 'project' ? 'Pro turns on by itself when your project buys a toy (Mini Toy ' + P.pro.months['deposit-toy-mini'] + ' months, Full Game ' + P.pro.months['deposit-toy-full'] + ', Launch Tournament ' + P.pro.months['deposit-toy-tournament'] + ') or a Quest (' + P.pro.months.course + ' months). Use your page\'s X handle on the request form.' : 'Creator pages are free forever.') + '</p>' +
          (p.type === 'project' ? '<div class="btn-row"><a class="btn btn--small btn--ink" href="' + R + 'launch-your-toy/">Launch a toy</a><a class="btn btn--small" href="' + R + 'academy/list-your-project/">List a course</a>' + (yearly ? '<button type="button" class="btn btn--small btn--yellow" data-yearly>Pro for a year · $' + esc(P.pro.yearly.usd) + '</button>' : '') + '</div><p class="small-print" data-pmsg></p>' : '');
        var yb = box.querySelector('[data-yearly]');
        if (yb) yb.addEventListener('click', function () {
          if (!window.Web3Pay) return;
          window.Web3Pay.buy('pro-year', p.id, function () { setTimeout(function () { pro(box, p); }, 2500); }).catch(function (err) { if (err.message !== 'login') box.querySelector('[data-pmsg]').textContent = err.message; });
        });
        return;
      }
      var embeds = (p.featured_toys || []).map(function (id) {
        var t = toys.filter(function (x) { return x.id === id; })[0];
        if (!t) return '';
        var code = '<iframe src="' + site2 + '/' + t.path + '?embed=1&via=' + p.handle + '" title="' + esc(t.title) + ' on web3.toys" width="100%" height="720" style="border:0;border-radius:16px" loading="lazy"></iframe>';
        return '<li><b>' + esc(t.title) + '</b><textarea class="field pg-embed" rows="3" readonly>' + esc(code) + '</textarea><button type="button" class="btn btn--small" data-copy>Copy</button></li>';
      }).join('');
      box.innerHTML = '<div class="cap-row"><h2 class="title-md">⭐ Pro</h2><span class="chip is-mint">until ' + esc(until) + '</span></div>' +
        '<p class="small-print">You get: ' + esc(P.pro.features.join(', ')) + '. Buying another toy, course or test adds time on top.</p>' +
        '<h3 class="title-sm">Last 30 days</h3><div data-analytics><p class="small-print">Loading…</p></div>' +
        '<h3 class="title-sm">Fans who chose to share</h3><p class="small-print">Only players who said yes to sharing with you, with only what each one agreed to, and the date they agreed.</p><div class="btn-row"><button type="button" class="btn btn--small btn--ink" data-export>Export CSV</button></div><p class="small-print" data-xmsg></p>' +
        '<h3 class="title-sm">Embed your toys</h3>' + (embeds ? '<p class="small-print">Paste this on your site. Plays count towards your page.</p><ul class="pg-embeds">' + embeds + '</ul>' : '<p class="small-print">Feature a toy above to get its embed code.</p>');
      box.querySelectorAll('[data-copy]').forEach(function (b) {
        b.addEventListener('click', function () {
          var ta = b.previousElementSibling;
          var done = function () { b.textContent = 'Copied'; };
          if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); document.execCommand('copy'); done(); });
          else { ta.select(); document.execCommand('copy'); done(); }
        });
      });
      box.querySelector('[data-export]').addEventListener('click', function () {
        var msg = box.querySelector('[data-xmsg]');
        A.client.rpc('page_fans', { p_id: p.id }).then(must).then(function (rows) {
          if (!rows.length) { msg.textContent = 'Nobody has chosen to share yet.'; return; }
          var cell = function (v) { var t = v == null ? '' : String(v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
          var csv = [['Display name', 'X handle', 'Email', 'Badges', 'How they found you', 'Agreed on']].concat(rows.map(function (x) {
            return [x.display_name, x.x_handle ? '@' + x.x_handle : '', x.email || '', (x.badges || []).join('; '), x.source === 'pro' ? 'Pro badge' : 'Invite link', String(x.agreed_at || '').slice(0, 10)];
          })).map(function (r) { return r.map(cell).join(','); }).join('\n');
          var a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
          a.download = 'web3toys-' + p.handle + '-fans-' + new Date().toISOString().slice(0, 10) + '.csv';
          document.body.appendChild(a); a.click(); a.remove();
          msg.textContent = rows.length + ' fans exported.';
        }).catch(function (err) { msg.textContent = err.message; });
      });
      A.client.rpc('page_analytics', { p_id: p.id }).then(must).then(function (a) {
        var max = Math.max(1, Math.max.apply(null, a.days.map(function (d) { return Math.max(d.views, d.plays); })));
        box.querySelector('[data-analytics]').innerHTML = '<div class="pg-chart" role="img" aria-label="Views and plays per day for 30 days">' + a.days.map(function (d) {
          return '<span title="' + esc(d.day) + ': ' + d.views + ' views, ' + d.plays + ' plays"><i class="is-views" style="height:' + Math.round(d.views / max * 100) + '%"></i><i class="is-plays" style="height:' + Math.round(d.plays / max * 100) + '%"></i></span>';
        }).join('') + '</div><p class="small-print"><span class="pg-key is-views"></span> views <span class="pg-key is-plays"></span> plays</p>' +
          (a.byToy.length ? '<table class="tk-table"><thead><tr><th>Toy</th><th>Plays from your page</th></tr></thead><tbody>' + a.byToy.map(function (t) { return '<tr><td>' + esc(t.toy) + '</td><td>' + t.plays + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
          '<p class="small-print">Sharing: ' + a.consent.yes + ' of ' + a.consent.asked + ' players asked said yes' + (a.consent.email ? ' (' + a.consent.email + ' with email)' : '') + (a.consent.withdrawn ? '; ' + a.consent.withdrawn + ' stopped later' : '') + '.</p>';
      }).catch(function (err) { box.querySelector('[data-analytics]').innerHTML = '<p class="small-print">' + esc(err.message) + '</p>'; });
    }).catch(function () { box.innerHTML = '<h2 class="title-md">⭐ Pro</h2><p class="small-print">Could not load Pro details right now.</p>'; });
  }

  function createForm() {
    shell('<form class="card stack create-page" id="claim" novalidate><h2 class="title-md">Claim web3.toys/@' + esc(me.handle) + '</h2>' +
      '<fieldset class="pg-types"><legend class="label">What kind of page?</legend>' + Object.keys(P.types).map(function (k, i) {
        var t = P.types[k];
        return '<label class="card pg-type"><input type="radio" name="pg-type" value="' + k + '"' + (i === 1 ? ' checked' : '') + ' /> <span><b>' + t.icon + ' ' + esc(t.label) + '</b><span class="small-print">' + esc(t.line) + '</span></span></label>';
      }).join('') + '</fieldset>' +
      '<label class="label" for="cp-name">Name on the page</label><input class="field" id="cp-name" maxlength="80" />' +
      '<button type="submit" class="btn btn--ink">Claim my page</button><p class="small-print" data-msg aria-live="polite"></p></form>' + rules() + requestBox(), true);
    var f = app.querySelector('.create-page');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('[data-msg]');
      var name = f.querySelector('#cp-name').value.trim();
      if (!name) { msg.textContent = 'Add a name.'; return; }
      A.client.rpc('create_my_page', { p_type: f.querySelector('[name="pg-type"]:checked').value, p_name: name }).then(must).then(refresh, function (err) { msg.textContent = err.message; });
    });
    bindRequest();
  }

  function editor() {
    var p = current;
    var status = { draft: ['is-white', 'Draft', P.copy.draftNote], pending: ['is-yellow', 'Waiting for review', P.copy.reviewNote], published: ['is-mint', 'Live', ''], rejected: ['is-white', 'Sent back', P.copy.rejectedNote], suspended: ['is-white', 'Paused', P.copy.suspendedNote] }[p.status];
    var socials = p.socials || {};
    var claimedNote = /claimed=1/.test(location.search) ? '<p class="tk-warn is-good">🎉 ' + esc(P.copy.claimed) + '</p>' : '';
    shell(claimedNote + (pages.length > 1 ? '<div class="btn-row">' + pages.map(function (x) { return '<button type="button" class="btn btn--small' + (x.id === p.id ? ' btn--ink' : '') + '" data-pick="' + esc(x.id) + '">@' + esc(x.handle) + '</button>'; }).join('') + '</div>' : '') +
      '<section class="card stack stack--tight"><div class="cap-row"><b>web3.toys/@' + esc(p.handle) + '</b><span class="chip ' + status[0] + '">' + status[1] + '</span></div>' +
      (status[2] ? '<p class="small-print">' + esc(status[2]) + '</p>' : '') + (p.admin_note && p.status === 'rejected' ? '<p class="text">Note from web3.toys: ' + esc(p.admin_note) + '</p>' : '') +
      ((p.flags || []).length ? '<p class="small-print">Hidden until we take a quick look, because the page mentions: ' + esc(p.flags.join(', ')) + '. Pages may not promote tokens.</p>' : '') +
      '<div class="btn-row"><a class="btn btn--small" href="' + R + '@' + esc(p.handle) + '">View page</a>' + (p.status === 'draft' || p.status === 'rejected' ? '<button type="button" class="btn btn--small btn--ink" data-submit>Send for review</button>' : '') + '</div><p class="small-print" data-smsg></p></section>' +
      '<form class="card stack pg-edit" novalidate style="--pg-color:' + esc(p.color) + '">' +
      '<label class="label" for="pe-name">Name</label><input class="field" id="pe-name" maxlength="' + P.nameMax + '" value="' + esc(p.name) + '" />' +
      '<label class="label" for="pe-bio">Bio <span class="small-print" data-count></span></label><textarea class="field field--area" id="pe-bio" rows="3" maxlength="' + P.bioMax + '">' + esc(p.bio || '') + '</textarea>' +
      '<div class="pg-pics"><div class="stack stack--tight"><span class="label">Avatar (square)</span>' + (p.avatar_path ? '<img class="pg-avatar" src="' + esc(img(p.avatar_path)) + '" alt="" width="72" height="72" data-prev="avatar" />' : '<span class="pg-avatar pg-avatar--letter" data-prev="avatar">' + esc(p.name.charAt(0).toUpperCase()) + '</span>') +
      '<input type="file" accept="image/png,image/jpeg,image/webp" data-up="avatar" aria-label="Upload avatar" /></div>' +
      '<div class="stack stack--tight"><span class="label">Banner (wide, 3:1)</span><div class="pg-banner pg-banner--small" data-prev="banner"' + (p.banner_path ? ' style="background-image:url(\'' + esc(img(p.banner_path)) + '\')"' : '') + '></div>' +
      '<input type="file" accept="image/png,image/jpeg,image/webp" data-up="banner" aria-label="Upload banner" /></div></div>' +
      '<label class="label" for="pe-web">Website</label><input class="field" id="pe-web" type="url" maxlength="300" placeholder="https://" value="' + esc(p.website || '') + '" />' +
      '<fieldset class="stack stack--tight"><legend class="label">Socials</legend>' + P.socials.map(function (s) {
        return '<input class="field" data-social="' + s.id + '" type="url" maxlength="300" placeholder="' + esc(s.label) + ': ' + esc(s.prefix) + '…" value="' + esc(socials[s.id] || '') + '" aria-label="' + esc(s.label) + '" />';
      }).join('') + '</fieldset>' +
      '<fieldset><legend class="label">Toys to feature (up to ' + P.maxFeatured + ')</legend><div class="pg-picks">' + toys.map(function (t) {
        return '<label class="mk-check"><input type="checkbox" data-toy="' + esc(t.id) + '"' + (p.featured_toys.indexOf(t.id) >= 0 ? ' checked' : '') + ' /> <span>' + esc(t.title) + '</span></label>';
      }).join('') + '</div></fieldset>' +
      (courses.length ? '<fieldset><legend class="label">Project Quests to feature</legend><div class="pg-picks">' + courses.map(function (c) {
        return '<label class="mk-check"><input type="checkbox" data-course="' + esc(c.id) + '"' + (p.featured_courses.indexOf(c.id) >= 0 ? ' checked' : '') + ' /> <span>' + esc(c.name) + '</span></label>';
      }).join('') + '</div></fieldset>' : '') +
      '<fieldset><legend class="label">Brand colour</legend><div class="pg-swatches">' + P.colors.map(function (c) {
        return '<button type="button" class="pg-swatch' + (c.toLowerCase() === p.color.toLowerCase() ? ' is-on' : '') + '" style="background:' + c + '" data-color="' + c + '" aria-label="' + c + '"></button>';
      }).join('') + '<input type="color" value="' + esc(p.color) + '" data-color-input aria-label="Custom colour" /></div></fieldset>' +
      '<button type="submit" class="btn btn--ink btn--block">Save</button><p class="small-print" data-msg aria-live="polite"></p></form>' +
      '<section class="card stack stack--tight" id="pro" data-pro><h2 class="title-md">⭐ Pro</h2><p class="small-print">Checking…</p></section>' +
      '<section class="card stack stack--tight" id="earn" data-earn></section>' + rules());
    pro(app.querySelector('[data-pro]'), p);
    if (window.Web3Affiliate) window.Web3Affiliate.render(app.querySelector('[data-earn]'), { root: R }).then(function () { if (location.hash === '#earn') { var e = document.getElementById('earn'); if (e) e.scrollIntoView({ block: 'start' }); } });
    var f = app.querySelector('.pg-edit');
    var msg = f.querySelector('[data-msg]');
    var pics = { avatar: p.avatar_path || '', banner: p.banner_path || '' };
    var color = p.color;
    var bio = f.querySelector('#pe-bio');
    var count = function () { f.querySelector('[data-count]').textContent = '(' + bio.value.length + ' / ' + P.bioMax + ')'; };
    bio.addEventListener('input', count); count();
    app.querySelectorAll('[data-pick]').forEach(function (b) { b.addEventListener('click', function () { current = pages.filter(function (x) { return x.id === b.getAttribute('data-pick'); })[0]; editor(); }); });
    var sub = app.querySelector('[data-submit]');
    if (sub) sub.addEventListener('click', function () {
      A.client.rpc('submit_my_page', { p_id: p.id }).then(must).then(refresh, function (err) { app.querySelector('[data-smsg]').textContent = err.message; });
    });
    var setColor = function (c) { color = c; f.style.setProperty('--pg-color', c); f.querySelectorAll('[data-color]').forEach(function (s) { s.classList.toggle('is-on', s.getAttribute('data-color').toLowerCase() === c.toLowerCase()); }); };
    f.querySelectorAll('[data-color]').forEach(function (s) { s.addEventListener('click', function () { setColor(s.getAttribute('data-color')); }); });
    f.querySelector('[data-color-input]').addEventListener('input', function (e) { setColor(e.target.value); });
    f.querySelectorAll('[data-toy], [data-course]').forEach(function (c) {
      c.addEventListener('change', function () {
        var kind = c.hasAttribute('data-toy') ? '[data-toy]' : '[data-course]';
        if (f.querySelectorAll(kind + ':checked').length > P.maxFeatured) { c.checked = false; msg.textContent = 'Up to ' + P.maxFeatured + '.'; }
      });
    });
    f.querySelectorAll('[data-up]').forEach(function (input) {
      input.addEventListener('change', function () {
        var file = input.files[0], kind = input.getAttribute('data-up');
        if (!file) return;
        if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { msg.textContent = 'Use a PNG, JPG or WebP picture.'; return; }
        if (file.size > MAX_IMG) { msg.textContent = 'That picture is over 2 MB. Make it smaller first.'; return; }
        var ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[file.type];
        var path = A.user().id + '/' + kind + '-' + Math.random().toString(36).slice(2, 10) + '.' + ext;
        msg.textContent = 'Uploading…';
        A.client.storage.from('page-images').upload(path, file, { contentType: file.type, cacheControl: '31536000' }).then(function (r) {
          if (r.error) throw r.error;
          pics[kind] = path;
          var prev = f.querySelector('[data-prev="' + kind + '"]');
          if (kind === 'banner') prev.style.backgroundImage = 'url(\'' + img(path) + '\')';
          else prev.outerHTML = '<img class="pg-avatar" src="' + esc(img(path)) + '" alt="" width="72" height="72" data-prev="avatar" />';
          msg.textContent = 'Picture added. Press Save to keep it.';
        }).catch(function (err) { msg.textContent = 'Could not upload: ' + err.message; });
      });
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var socialsOut = {};
      var bad = null;
      f.querySelectorAll('[data-social]').forEach(function (i) { var v = i.value.trim(); if (v) { if (!/^https:\/\/\S{3,}$/.test(v)) bad = i; socialsOut[i.getAttribute('data-social')] = v; } });
      var web = f.querySelector('#pe-web').value.trim();
      if (bad || (web && !/^https:\/\/\S{3,}$/.test(web))) { msg.textContent = 'Links must start with https://'; (bad || f.querySelector('#pe-web')).focus(); return; }
      if (!f.querySelector('#pe-name').value.trim()) { msg.textContent = 'Add a name.'; return; }
      msg.textContent = 'Saving…';
      A.client.rpc('update_my_page', {
        p_id: p.id, p_name: f.querySelector('#pe-name').value.trim(), p_bio: bio.value.trim(), p_avatar: pics.avatar, p_banner: pics.banner, p_website: web, p_socials: socialsOut,
        p_toys: Array.prototype.map.call(f.querySelectorAll('[data-toy]:checked'), function (c) { return c.getAttribute('data-toy'); }),
        p_courses: Array.prototype.map.call(f.querySelectorAll('[data-course]:checked'), function (c) { return c.getAttribute('data-course'); }),
        p_color: color,
      }).then(must).then(function (r) {
        var note = r === 'flagged' ? 'Saved. Your page mentions something we check (no token promotion), so it is hidden until our team takes a quick look.' : 'Saved.';
        return A.client.rpc('my_pages').then(must).then(function (list) { pages = list; current = list.filter(function (x) { return x.id === p.id; })[0] || list[0]; if (r === 'flagged') editor(); var m2 = app.querySelector('.pg-edit [data-msg]'); if (m2) m2.textContent = note; });
      }).catch(function (err) { msg.textContent = err.message; });
    });
  }
})();
