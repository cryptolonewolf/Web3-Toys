// The quiz, the certificate and the finish screen for every toy.
// Questions come from the server (/api/quiz) without answers; the server
// marks them (/api/grade) and stamps the certificate code.

(function () {
  var C = window.Web3Common;
  var esc = C.esc;
  var CONFIG = window.WEB3TOYS_CONFIG || {};
  var API = '../api/';
  var site = window.WEB3TOYS;
  var CELEBRATE = site.mascotSrc('celebrating');

  function peek(pose) {
    return site.mascotImg(pose, 'mascot mascot--peek', 88);
  }

  var funnel = null;
  var ranks = null;
  var ui = null; // { app, pill, backToCards }

  function extras() {
    if (funnel && ranks) return Promise.resolve();
    return Promise.all([C.loadJson('../data/funnel.json'), C.loadJson('../data/ranks.json')]).then(function (r) {
      funnel = r[0];
      ranks = r[1].ranks;
    });
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function render(html, pillText, pillColor) {
    ui.app.innerHTML = html;
    ui.pill.textContent = pillText;
    ui.pill.className = 'pill' + (pillColor ? ' is-' + pillColor : '');
    window.scrollTo(0, 0);
    var h = ui.app.querySelector('h1');
    if (h) {
      h.setAttribute('tabindex', '-1');
      h.focus({ preventScroll: true });
    }
  }

  function on(sel, fn) {
    ui.app.querySelectorAll(sel).forEach(function (el) { el.addEventListener('click', function (e) { fn(el, e); }); });
  }

  function problem(message) {
    var local = location.protocol === 'file:';
    render('<section class="card card--warning stack stack--tight" role="alert"><h1 class="title-md">The quiz could not load.</h1>' +
      '<p class="text text--ink">' + esc(local ? 'Quizzes need the website. Open this page through its web address or a Vercel preview link.' : message) + '</p></section>' +
      '<button type="button" class="btn btn--block" data-cards>Back to the cards</button>', 'Quiz', 'coral');
    on('[data-cards]', ui.backToCards);
  }

  // Logged-in players send their login, so the server can count quiz
  // attempts (free: one per quiz a day; Pro: unlimited).
  function loginToken() {
    var A = window.Web3Auth;
    if (!A || !A.user() || !A.client) return Promise.resolve('');
    return A.client.auth.getSession().then(function (r) { return (r.data && r.data.session && r.data.session.access_token) || ''; }, function () { return ''; });
  }

  function post(path, body) {
    return loginToken().then(function (t) {
      var headers = { 'Content-Type': 'application/json' };
      if (t) headers.Authorization = 'Bearer ' + t;
      return fetch(API + path, { method: 'POST', headers: headers, body: JSON.stringify(body) });
    }).then(function (r) {
      if (r.status === 429) return r.json().catch(function () { return {}; }).then(function (b) { var e = new Error(b.error || LIMIT); e.limit = true; throw e; });
      if (!r.ok) throw new Error('The server said ' + r.status);
      return r.json();
    });
  }

  // ---------- Quiz attempts: one a day for free players, unlimited for Pro ----------
  // The server counts attempts for logged-in players (api/grade.js); this
  // browser keeps its own note too, so the limit shows before starting.
  var TRIES_KEY = 'web3toys.quizTries.v1';
  var LIMIT = 'That was your attempt for today. Come back tomorrow for another go, or go Pro for unlimited retries.';

  function today() {
    return new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // India time, like the server
  }

  function pro() {
    return Boolean(site.pro && site.pro.active());
  }

  function triedToday(toyId) {
    try { return (JSON.parse(localStorage.getItem(TRIES_KEY) || '{}')[toyId] || '') === today(); } catch (e) { return false; }
  }

  function noteTry(toyId) {
    try {
      var t = JSON.parse(localStorage.getItem(TRIES_KEY) || '{}');
      t[toyId] = today();
      localStorage.setItem(TRIES_KEY, JSON.stringify(t));
    } catch (e) { /* private mode */ }
  }

  function limitHtml(msg) {
    return '<section class="card quiz-limit stack stack--tight" role="status">' + peek('thinking') +
      '<p class="label">Quiz retries</p><h1 class="title-md">See you tomorrow!</h1>' +
      '<p class="text text--ink">' + esc(msg || LIMIT) + '</p>' +
      '<a class="btn btn--ink btn--block" href="../pro/"><span class="pro-badge">PRO</span> Unlimited retries with Pro</a></section>' +
      '<button type="button" class="btn btn--block" data-cards>Back to the cards</button>';
  }

  function showLimit(msg) {
    render(limitHtml(msg), 'Quiz', 'yellow');
    on('[data-cards]', ui.backToCards);
  }

  // ---------- Finish screen extras: Book a call and email signup ----------

  // Paid offers (js/offers.js, never blocking) and the email signup.
  function funnelHtml(kind, toyId) {
    return ToyKit.offersSlot(kind, toyId) +
      '<p class="small-print" data-soon-msg aria-live="polite"></p>' +
      ToyKit.signupHtml(funnel.signup);
  }

  function bindFunnel() {
    ToyKit.bind(ui.app, ui.app.querySelector('[data-soon-msg]'));
    var call = ui.app.querySelector('a[href="' + (window.WEB3TOYS_SITE || {}).callUrl + '"]');
    if (call) call.addEventListener('click', function () { C.track('book_call_clicked'); });
    var form = ui.app.querySelector('[data-signup]');
    if (form) form.addEventListener('submit', function () { C.track('signup_submitted'); });
  }

  // ---------- Quiz ----------

  function start(toy, context) {
    ui = context;
    extras().catch(function () {});
    render(
      '<div class="guide">' + site.face('thinking') +
      '<p class="guide-bubble">Let\'s see what stuck. You have got this.</p></div>' +
      '<section class="card card--yellow stack stack--tight"><span class="card-kind">' + site.icon('quiz') + 'Quiz</span>' +
      '<h1 class="title-lg toy-font">Quiz time</h1>' +
      '<ul class="lesson-points"><li>A few multiple choice questions.</li><li>20 seconds for each one.</li>' +
      '<li>Score 70 percent to earn your certificate.</li><li>' + (pro() ? 'Pro: retry as often as you like.' : 'One attempt a day. <a href="../pro/">Pro players</a> can retry as often as they like.') + '</li></ul></section>' +
      '<button type="button" class="btn btn--ink btn--block" data-go>Start the quiz</button>' +
      '<button type="button" class="text-button center" data-cards>Back to the cards</button>',
      'Quiz', 'yellow'
    );
    on('[data-cards]', ui.backToCards);
    on('[data-go]', function () { run(toy); });
  }

  function run(toy) {
    if (!pro() && triedToday(toy.id)) return showLimit();
    render('<p class="text center">Loading the questions…</p>', 'Quiz', 'yellow');
    Promise.all([fetch(API + 'quiz?toy=' + encodeURIComponent(toy.id)).then(function (r) {
      if (!r.ok) throw new Error('The quiz is not available right now (' + r.status + ').');
      return r.json();
    }), extras()]).then(function (r) {
      var quiz = r[0];
      var questions = shuffle(quiz.questions).map(function (q) { return { id: q.id, question: q.question, options: shuffle(q.options) }; });
      C.track('quiz_started', { toy: toy.id });
      ask(toy, quiz, questions, 0, {});
    }).catch(function (err) { problem(err.message); });
  }

  function ask(toy, quiz, questions, i, answers) {
    if (i >= questions.length) return submit(toy, quiz, answers);
    var q = questions[i];
    var limit = quiz.timeLimit * 1000;
    var started = Date.now();
    var done = false;

    render(
      '<div class="timer" role="timer" aria-label="Time left"><span class="timer-fill" data-fill></span><span class="timer-text" data-left>' + quiz.timeLimit + 's</span></div>' +
      '<section class="card stack stack--tight">' +
      '<h1 class="title-md">' + esc(q.question) + '</h1></section>' +
      '<div class="stack stack--tight">' + q.options.map(function (o) {
        return '<button type="button" class="choice" aria-pressed="false" data-answer="' + o.id + '"><span class="choice-title">' + esc(o.text) + '</span></button>';
      }).join('') + '</div>',
      'Question ' + (i + 1) + ' of ' + questions.length, 'yellow'
    );

    var fill = ui.app.querySelector('[data-fill]');
    var left = ui.app.querySelector('[data-left]');
    var tick = setInterval(function () {
      var remaining = Math.max(0, limit - (Date.now() - started));
      fill.style.width = (remaining / limit) * 100 + '%';
      fill.classList.toggle('is-low', remaining < 5000);
      left.textContent = Math.ceil(remaining / 1000) + 's';
      if (remaining === 0) finish(null);
    }, 200);

    function finish(choice) {
      if (done) return;
      done = true;
      clearInterval(tick);
      answers[q.id] = choice;
      setTimeout(function () { ask(toy, quiz, questions, i + 1, answers); }, choice == null ? 600 : 250);
      if (choice == null) left.textContent = 'Time is up';
    }

    on('[data-answer]', function (el) {
      if (done) return;
      el.setAttribute('aria-pressed', 'true');
      ui.app.querySelectorAll('[data-answer]').forEach(function (b) { b.disabled = true; });
      finish(Number(el.getAttribute('data-answer')));
    });
  }

  function submit(toy, quiz, answers) {
    render('<p class="text center">Marking your answers…</p>', 'Quiz', 'yellow');
    post('grade', { toy: toy.id, answers: answers }).then(function (result) {
      noteTry(toy.id);
      C.track('quiz_finished', { toy: toy.id, score: result.score, passed: result.passed });
      showResult(toy, answers, result);
    }).catch(function (err) { if (err.limit) { noteTry(toy.id); showLimit(err.message); } else problem(err.message); });
  }

  function reviewHtml(result) {
    return '<details class="card review"><summary class="title-sm">See your answers (' + result.correct + ' of ' + result.total + ' right)</summary>' +
      '<ol class="review-list">' + result.review.map(function (r) {
        return '<li class="' + (r.correct ? 'is-right' : 'is-wrong') + '"><p class="text text--ink"><strong>' + (r.correct ? '✓ ' : '✗ ') + esc(r.question) + '</strong></p>' +
          (r.correct ? '' : '<p class="small-print">Your answer: ' + esc(r.chosen == null ? 'ran out of time' : r.chosen) + '</p>') +
          '<p class="small-print">Answer: ' + esc(r.answer) + '</p><p class="text">' + esc(r.explain) + '</p></li>';
      }).join('') + '</ol></details>';
  }

  function showResult(toy, answers, result) {
    saveResult(toy, result);
    var progress = Web3Progress.load(window.localStorage);
    if (result.passed) {
      render(
        '<section class="card card--good stack stack--tight">' + peek('celebrating') +
        '<p class="label">You passed!</p><h1 class="title-xl">' + result.score + '%</h1>' +
        '<p class="text text--ink">' + result.correct + ' of ' + result.total + ' right. Your certificate is one step away.</p></section>' +
        '<form class="card stack stack--tight" data-name-form>' +
        '<label class="title-sm" for="cert-name">Your name for the certificate</label>' +
        '<input id="cert-name" class="field" name="name" maxlength="40" autocomplete="name" required value="' + esc(progress.name) + '" />' +
        '<p class="small-print">' + esc(funnel.nameNote) + '</p>' +
        '<button class="btn btn--ink btn--block" type="submit">Get my certificate</button>' +
        '<p class="small-print" data-name-error aria-live="polite"></p></form>' +
        reviewHtml(result) + funnelHtml('quiz-passed', toy.id),
        'Passed', 'mint'
      );
      bindFunnel();
      site.fx.confetti();
      ui.app.querySelector('[data-name-form]').addEventListener('submit', function (e) {
        e.preventDefault();
        var name = ui.app.querySelector('#cert-name').value.trim();
        var error = ui.app.querySelector('[data-name-error]');
        var button = e.target.querySelector('button');
        if (!name) return;
        button.disabled = true;
        error.textContent = 'Stamping your certificate…';
        post('grade', { toy: toy.id, answers: answers, name: name }).then(function (r) {
          if (!r.certificate) {
            button.disabled = false;
            error.textContent = r.certificateError || 'The certificate could not be made. Please try again.';
            return;
          }
          var before = Web3Progress.rankFor(Web3Progress.count(progress), ranks);
          if (r.pro === true || pro()) r.certificate.member = true;
          Web3Progress.addCertificate(progress, r.certificate);
          Web3Progress.save(window.localStorage, progress);
          var after = Web3Progress.rankFor(Web3Progress.count(progress), ranks);
          C.track('certificate_earned', { toy: toy.id, score: r.certificate.score });
          showCertificate(progress.certificates[toy.id], after, after !== before ? after : null);
          site.fx.confetti();
          site.coins.award('certificate', toy.id, 'Earned the ' + r.certificate.title + ' certificate');
        }).catch(function (err) {
          button.disabled = false;
          error.textContent = err.message;
        });
      });
    } else {
      render(
        '<section class="card card--warning stack stack--tight" data-result>' + peek('worried') +
        '<p class="label">Not quite</p><h1 class="title-xl">' + result.score + '%</h1>' +
        '<p class="text text--ink">' + result.correct + ' of ' + result.total + ' right. You need ' + result.passMark + ' percent to pass. Have another go, the questions come in a new order.</p></section>' +
        (result.pro === true || pro()
          ? '<button type="button" class="btn btn--ink btn--block" data-retry>Retry the quiz <span class="pro-badge">PRO</span></button>'
          : '<p class="text center">Your next attempt opens tomorrow. Read the cards again in the meantime.</p>' +
            '<a class="btn btn--ink btn--block" href="../pro/"><span class="pro-badge">PRO</span> Retry now with Pro</a>') +
        '<button type="button" class="btn btn--block" data-cards>Back to the cards</button>' +
        reviewHtml(result) + funnelHtml('quiz-failed', toy.id),
        'Try again', 'coral'
      );
      on('[data-retry]', function () { run(toy); });
      on('[data-cards]', ui.backToCards);
      bindFunnel();
      site.fx.wobble(ui.app.querySelector('[data-result]'));
    }
  }

  // ---------- Certificate ----------

  function prettyDate(iso) {
    var d = new Date(iso + 'T12:00:00Z');
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }

  function verifyUrl(cert) {
    return (CONFIG.siteUrl || 'https://web3.toys') + '/verify/?code=' + encodeURIComponent(cert.code) + '&name=' + encodeURIComponent(cert.name);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitFont(ctx, text, weight, size, family, maxWidth) {
    do {
      ctx.font = weight + ' ' + size + 'px ' + family;
      size -= 4;
    } while (ctx.measureText(text).width > maxWidth && size > 30);
  }

  // Certificate colour: yellow, or the style unlocked with coins and worn
  // (set on My Progress, see data/cosmetics.json).
  function certFill(ctx, W, H) {
    var style = null;
    try { style = (JSON.parse(localStorage.getItem('web3toys.cosmetics.v1')) || {}).cert; } catch (e) { /* none */ }
    if (style === 'cert-mint') return '#A8F0C6';
    if (style === 'cert-sky') return '#BFE0FA';
    if (style === 'cert-gold') {
      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#E8B84A');
      g.addColorStop(0.5, '#FFE7A3');
      g.addColorStop(1, '#D9A33A');
      return g;
    }
    return '#FFD93D';
  }

  // opts.scale: 2 for the HD version. opts.premium: the premium design
  // (ivory paper, gold frame and seal), both sold from the finish screen.
  function premiumFrame(ctx, W, H) {
    var gold = ctx.createLinearGradient(0, 0, W, H);
    gold.addColorStop(0, '#B8860B');
    gold.addColorStop(0.35, '#FFE7A3');
    gold.addColorStop(0.65, '#E8B84A');
    gold.addColorStop(1, '#9C6F12');
    ctx.save();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 16;
    roundRect(ctx, 70, 70, W - 160, H - 160, 44);
    ctx.stroke();
    ctx.lineWidth = 3;
    roundRect(ctx, 92, 92, W - 204, H - 204, 34);
    ctx.stroke();
    // A gold seal at the top right.
    var cx = W - 250;
    var cy = 250;
    ctx.fillStyle = gold;
    ctx.beginPath();
    for (var i = 0; i < 32; i++) {
      var a = (i / 32) * Math.PI * 2;
      var r = i % 2 ? 84 : 96;
      ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7A560E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5A3F08';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "700 26px 'Fredoka', 'Nunito', sans-serif";
    ctx.fillText('PREMIUM', cx, cy - 14);
    ctx.font = "700 20px 'Nunito', sans-serif";
    ctx.fillText('★ web3.toys ★', cx, cy + 20);
    ctx.restore();
  }

  function drawCertificate(canvas, cert, rankName, opts) {
    opts = opts || {};
    var S = opts.scale || 1;
    var W = 1600;
    var H = 1000;
    var INK = '#1F1B2E';
    var DISPLAY = "'Fredoka', 'Nunito', sans-serif";
    var BODY = "'Nunito', sans-serif";
    canvas.width = W * S;
    canvas.height = H * S;
    var fonts = document.fonts
      ? Promise.all([document.fonts.load('700 60px Fredoka'), document.fonts.load('800 40px Nunito')]).catch(function () {})
      : Promise.resolve();
    // The player's own cartoon avatar (the one on their account, or one made
    // from their name), not the site: the certificate is theirs.
    var mascot = new Promise(function (resolve) {
      var A = window.Web3Auth;
      var prof = A && A.profile && A.profile();
      var seed = (prof && prof.avatar_seed) || ('cert:' + String(cert.name || cert.code || 'player').toLowerCase());
      if (!window.Web3Avatar) return resolve(null);
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = window.Web3Avatar.dataUri(seed);
    });
    var mark = new Promise(function (resolve) {
      var m = new Image();
      m.onload = function () { resolve(m); };
      m.onerror = function () { resolve(null); };
      m.src = window.WEB3TOYS.iconSrc(true);
    });
    return Promise.all([fonts, mascot, mark]).then(function (r) {
      var img = r[1];
      var icon = r[2];
      var ctx = canvas.getContext('2d');
      ctx.setTransform(S, 0, 0, S, 0, 0);
      ctx.fillStyle = '#FFF8E1';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = INK;
      roundRect(ctx, 64, 64, W - 108, H - 108, 60);
      ctx.fill();
      ctx.fillStyle = opts.premium ? '#FFFBF0' : certFill(ctx, W, H);
      roundRect(ctx, 44, 44, W - 108, H - 108, 60);
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.strokeStyle = INK;
      ctx.stroke();
      if (opts.premium) premiumFrame(ctx, W, H);

      ctx.textBaseline = 'top';
      ctx.fillStyle = INK;
      ctx.font = '700 60px ' + DISPLAY;
      // The hexagon 3 icon, then the site name.
      if (icon) ctx.drawImage(icon, 108, 90, 100, 100);
      ctx.fillText('web3.toys', icon ? 218 : 120, 110);
      ctx.font = '800 32px ' + BODY;
      var by = opts.premium ? '' : 'by web3.toys';
      if (by) {
        var bw = ctx.measureText(by).width + 56;
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, W - 120 - bw, 112, bw, 60, 30);
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.fillText(by, W - 120 - bw + 28, 124);
      }

      ctx.font = '800 34px ' + BODY;
      ctx.fillText('CERTIFICATE OF COMPLETION', 120, 230);
      fitFont(ctx, cert.name, '700', 112, DISPLAY, 960);
      ctx.fillText(cert.name, 120, 284);
      ctx.font = '800 38px ' + BODY;
      ctx.fillText('completed', 120, 430);
      fitFont(ctx, cert.title, '600', 64, DISPLAY, 960);
      ctx.fillText(cert.title, 120, 480);

      [['Score', cert.score + '%'], ['Rank', rankName], ['Date', prettyDate(cert.date)]].forEach(function (box, i) {
        var x = 120 + i * 320;
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, x, 620, 296, 140, 26);
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '800 28px ' + BODY;
        ctx.fillText(box[0], x + 24, 640);
        fitFont(ctx, box[1], '700', 50, DISPLAY, 250);
        ctx.fillText(box[1], x + 24, 682);
      });

      ctx.font = '800 30px ' + BODY;
      ctx.fillText('Code ' + cert.code, 120, 820);
      ctx.fillText('Check it at web3.toys/verify', 120, 864);

      // Early Bird: a round stamp with the spot number.
      if (opts.earlyBird) earlyStamp(ctx, W - 300, 330, opts.earlyBird);
      // Earned while Pro: a small PRO MEMBER tag at the top.
      if (cert.member) proStamp(ctx, W - 120, 104);

      // The avatar in a round white badge with an ink ring.
      if (img) {
        var R = 165, cx = W - 120 - 190, cy = H - 110 - 200;
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, R + 10, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
        ctx.clip();
        ctx.drawImage(img, cx - R, cy - R, R * 2, R * 2);
        ctx.restore();
      }
      return canvas;
    });
  }

  // A violet "★ PRO MEMBER" tag, right edge at x.
  function proStamp(ctx, x, y) {
    ctx.save();
    ctx.font = "700 30px 'Fredoka', 'Nunito', sans-serif";
    var text = '★ PRO MEMBER';
    var w = ctx.measureText(text).width + 44;
    ctx.fillStyle = '#A98BFF';
    roundRect(ctx, x - w, y, w, 56, 28);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1F1B2E';
    ctx.stroke();
    ctx.fillStyle = '#1F1B2E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x - w / 2, y + 30);
    ctx.restore();
  }

  function earlyStamp(ctx, x, y, spot) {
    var INK = '#1F1B2E';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#FFD93D';
    ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
    ctx.setLineDash([10, 8]); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 98, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "800 26px 'Nunito', sans-serif";
    ctx.fillText('EARLY BIRD', 0, -42);
    ctx.font = "700 64px 'Fredoka', sans-serif";
    ctx.fillText('#' + spot, 0, 12);
    ctx.font = "800 22px 'Nunito', sans-serif";
    ctx.fillText('2x COINS', 0, 62);
    ctx.restore();
  }

  function earlyBird(toy) {
    return window.Web3EarlyBird ? window.Web3EarlyBird.spot(toy) : null;
  }

  function showCertificate(cert, rank, rankUp) {
    var canvas = document.createElement('canvas');
    var link = verifyUrl(cert);
    var text = funnel.shareText.replace('{title}', cert.title).replace('{score}', cert.score).replace('{link}', link);
    var intent = 'https://x.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(link);
    var file = 'web3toys-certificate-' + cert.toy + '.png';

    render(
      '<section class="card card--hero stack stack--tight">' +
      '<p class="label">Certificate earned</p><h1 class="title-lg">' + esc(cert.title) + '</h1>' +
      (rankUp ? '<p class="text text--ink">New rank unlocked: ' + C.rankBadge(rankUp, Web3Progress.level(rankUp, ranks)) + '</p>' : '') +
      '</section>' +
      '<img class="share-preview certificate-preview" data-preview alt="Certificate for ' + esc(cert.name) + ', ' + esc(cert.title) + ', score ' + cert.score + ' percent" />' +
      '<div class="btn-row"><a class="btn btn--ink" data-download download="' + esc(file) + '" href="#">Download PNG</a>' +
      '<a class="btn" data-share href="' + esc(intent) + '" target="_blank" rel="noopener">Share on X</a></div>' +
      '<p class="small-print center">💡 ' + esc(funnel.shareTip) + '<br />Code ' + esc(cert.code) + ' · <a href="' + esc(link) + '">Anyone can check it here</a></p>' +
      '<div class="btn-row"><a class="btn" href="../">All toys</a><a class="btn" href="../progress/">My Progress</a></div>' +
      funnelHtml('certificate', cert.toy),
      'Certificate', 'mint'
    );
    bindFunnel();
    var download = ui.app.querySelector('[data-download]');
    download.addEventListener('click', function (e) {
      if (download.getAttribute('href') === '#') e.preventDefault();
      C.track('certificate_downloaded', { toy: cert.toy });
    });
    ui.app.querySelector('[data-share]').addEventListener('click', function () { C.track('certificate_shared_x', { toy: cert.toy }); });

    var drawn = null;
    var paint = function () {
      drawn = earlyBird(cert.toy);
      return drawCertificate(canvas, cert, rank.name, { earlyBird: drawn }).then(function () {
        var img = ui.app.querySelector('[data-preview]');
        if (!img) return;
        img.src = canvas.toDataURL('image/png');
        canvas.toBlob(function (blob) {
          if (blob) download.setAttribute('href', URL.createObjectURL(blob));
        }, 'image/png');
      });
    };
    paint();
    // A spot can arrive a moment later, once the certificate reaches the account.
    var again = function () {
      if (!document.body.contains(download)) { document.removeEventListener('web3earlybird:change', again); return; }
      if (earlyBird(cert.toy) && earlyBird(cert.toy) !== drawn) paint();
    };
    document.addEventListener('web3earlybird:change', again);
  }

  // From My Progress: "View certificate" opens the toy page with #certificate.
  function showSaved(toy) {
    var progress = Web3Progress.load(window.localStorage);
    var cert = progress.certificates[toy.id];
    if (!cert) return false;
    ui = {
      app: document.getElementById('app'),
      pill: document.getElementById('status-pill'),
      backToCards: function () { location.hash = ''; location.reload(); },
    };
    extras().then(function () {
      showCertificate(cert, Web3Progress.rankFor(Web3Progress.count(progress), ranks), null);
    }).catch(function (err) { ui.app.innerHTML = C.loadError(err); });
    return true;
  }

  // ---------- What the finish screen sells (see js/offers.js) ----------

  var RESULTS_KEY = 'web3toys.quizResults.v1';

  function saveResult(toy, result) {
    try {
      var all = JSON.parse(localStorage.getItem(RESULTS_KEY)) || {};
      all[toy.id] = { title: toy.title, score: result.score, correct: result.correct, total: result.total, passed: result.passed, date: new Date().toISOString().slice(0, 10), review: result.review };
      localStorage.setItem(RESULTS_KEY, JSON.stringify(all));
    } catch (e) { /* private mode */ }
  }

  function savedResult(id) {
    try { return (JSON.parse(localStorage.getItem(RESULTS_KEY)) || {})[id] || null; } catch (e) { return null; }
  }

  // The full report: a branded, print-ready PDF (the browser's Save as PDF):
  // a cover with the score and the player's certificate, every question
  // explained, a checklist and what to play next. Styles: .rp-* in toys.css.
  function report(id) {
    var r = savedResult(id);
    if (!r) return Promise.reject(new Error('Take the quiz on this device first, then download your report here.'));
    var cert = savedCert(id);
    var progress = Web3Progress.load(window.localStorage);
    return Promise.all([
      C.loadJson('../data/reports.json'),
      C.loadJson('../data/home.json').catch(function () { return { shelves: [] }; }),
      C.loadJson('../data/ranks.json').catch(function () { return { ranks: [{ min: 0, name: 'Player' }] }; }),
    ]).then(function (all) {
      var R = all[0], home = all[1], ranks = all[2].ranks;
      var extra = R.toys[id] || { checklist: [], next: [] };
      var cards = {};
      home.shelves.forEach(function (sh) { sh.cards.forEach(function (c) { cards[c.id] = c; }); });
      var rank = Web3Progress.rankFor(Web3Progress.count(progress), ranks).name;
      var accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#FFD93D';
      // A small copy of the certificate on the cover (when earned on this device).
      var certImg = cert ? (function () {
        var canvas = document.createElement('canvas');
        return drawCertificate(canvas, cert, rank, {}).then(function () { return canvas.toDataURL('image/png'); }).catch(function () { return ''; });
      })() : Promise.resolve('');
      return certImg.then(function (src) {
        var right = r.review.filter(function (q) { return q.correct; }).length;
        var dateLabel = new Date(r.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
        var who = cert && cert.name ? cert.name : '';
        var html =
          '<div class="rp" style="--rp-accent:' + esc(accent) + '">' +
          '<header class="rp-cover">' +
          '<div class="rp-top"><img class="rp-logo" src="' + site.root + 'images/brand/web3toys-logo.svg" alt="web3.toys" width="180" height="58" /><span class="rp-tag">Full report</span></div>' +
          '<div class="rp-hero"><div><p class="rp-kicker">Your results</p><h1 class="rp-title">' + esc(r.title) + '</h1>' +
          '<p class="rp-meta">' + (who ? 'Prepared for <b>' + esc(who) + '</b> · ' : '') + esc(dateLabel) + '</p></div>' +
          (window.Web3Avatar ? '<img class="rp-aki rp-avatar" src="' + window.Web3Avatar.dataUri(((window.Web3Auth && window.Web3Auth.profile && window.Web3Auth.profile()) || {}).avatar_seed || ('cert:' + String(who || 'player').toLowerCase())) + '" alt="" width="110" height="110" />' : '') + '</div>' +
          '<div class="rp-stats"><div class="rp-score"><b>' + r.score + '%</b><span>score</span></div>' +
          '<div class="rp-stat"><b>' + r.correct + ' / ' + r.total + '</b><span>right answers</span></div>' +
          '<div class="rp-stat"><b>' + (r.passed ? 'Passed ✓' : 'Not yet') + '</b><span>pass mark 70%</span></div>' +
          '<div class="rp-stat"><b>' + esc(rank) + '</b><span>your rank</span></div></div>' +
          (src ? '<div class="rp-cert"><img src="' + src + '" alt="Your certificate" /><p>Certificate code <b>' + esc(cert.code) + '</b><br />Anyone can check it at web3.toys/verify</p></div>' : '') +
          '</header>' +
          '<p class="rp-intro">' + esc(R.intro) + '</p>' +
          '<h2 class="rp-h2">Every question explained <span>' + right + ' right · ' + (r.review.length - right) + ' to review</span></h2>' +
          '<ol class="rp-qs">' + r.review.map(function (q, i) {
            return '<li class="rp-q ' + (q.correct ? 'is-right' : 'is-wrong') + '"><div class="rp-q-head"><span class="rp-n">' + (i + 1) + '</span><b>' + esc(q.question) + '</b><span class="rp-mark">' + (q.correct ? '✓ Right' : '✗ Review') + '</span></div>' +
              (q.correct ? '<p class="rp-ans"><span class="rp-chip is-right">Your answer</span> ' + esc(q.answer) + '</p>'
                : '<p class="rp-ans"><span class="rp-chip is-wrong">Your answer</span> ' + esc(q.chosen == null ? 'No answer' : q.chosen) + '</p><p class="rp-ans"><span class="rp-chip is-right">Right answer</span> ' + esc(q.answer) + '</p>') +
              '<p class="rp-why">💡 ' + esc(q.explain) + '</p></li>';
          }).join('') + '</ol>' +
          (extra.checklist.length ? '<section class="rp-box"><h2 class="rp-h2">Your checklist</h2><ul class="rp-check">' + extra.checklist.map(function (c) { return '<li><span class="rp-tick"></span>' + esc(c) + '</li>'; }).join('') + '</ul></section>' : '') +
          (extra.next.length ? '<section class="rp-box rp-next"><h2 class="rp-h2">Play next</h2><ul>' + extra.next.map(function (n) {
            var c = cards[n] || {};
            return '<li><b>' + esc(c.title || n) + '</b><span>web3.toys/' + esc(c.path || n + '/') + '</span></li>';
          }).join('') + '</ul></section>' : '') +
          '<p class="rp-close">' + esc(R.close) + '</p>' +
          '<footer class="rp-foot"><span>web3.toys · ' + esc(r.title) + (who ? ' · ' + esc(who) : '') + '</span><span>Educational only. Not financial advice.</span></footer></div>';
        var before = document.title;
        document.title = 'web3toys-' + id + '-report';
        window.Web3Offers.print(html);
        setTimeout(function () { document.title = before; }, 3000);
      });
    });
  }

  function savedCert(id) {
    return Web3Progress.load(window.localStorage).certificates[id] || null;
  }

  function downloadCert(id, opts, suffix) {
    var cert = savedCert(id);
    if (!cert) return Promise.reject(new Error('Earn the certificate on this device first, then download it here.'));
    var canvas = document.createElement('canvas');
    var progress = Web3Progress.load(window.localStorage);
    return (ranks ? Promise.resolve() : extras()).then(function () {
      opts.earlyBird = earlyBird(id);
      return drawCertificate(canvas, cert, Web3Progress.rankFor(Web3Progress.count(progress), ranks).name, opts);
    }).then(function () {
      canvas.toBlob(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = String(cert.title || id).toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + suffix + '.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, 'image/png');
    });
  }

  site.deliver('report-full', report);
  site.deliver('cert-hd', function (id) { return downloadCert(id, { scale: 2 }, 'hd'); });
  site.deliver('cert-premium', function (id) { return downloadCert(id, { scale: 2, premium: true }, 'premium'); });

  window.ToyQuiz = { start: start, showSaved: showSaved, drawCertificate: drawCertificate, report: report };
})();
