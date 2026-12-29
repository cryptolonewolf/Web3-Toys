// Ledger Dash (ledger-dash/): a small pixel platformer about the XRP Ledger.
// Built with Phaser 3 (js/vendor/phaser-3.90.0.min.js). Every picture is
// drawn here in code: no outside images or sounds.
//
// How it fits the site:
//   - Site coins: the usual "finish" award when the Rug Kraken is beaten, and
//     the usual certificate quiz (quizzes/ledger-dash.json, js/game-quiz.js).
//   - Logged-in players: progress, fastest full runs, the Champion badge and
//     one month of Pro (once per account) are in supabase/029_ledger_dash.sql.
//     Run times are measured by the database, not by this file.
//   - In-game coins are a score only. Coins never have cash value.

(function () {
  'use strict';

  var app = document.getElementById('app');
  if (!app || !window.Phaser) return;

  var site = window.WEB3TOYS || {};
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STORE = 'web3toys.ledgerdash.v1';
  var TOY = 'ledger-dash';

  // Site colours (styles/toys.css).
  var C = {
    cream: 0xfff8e1, paper: 0xfffdf5, ink: 0x1f1b2e, yellow: 0xffd93d, coral: 0xff6b6b, mint: 0x6bcb77,
    blue: 0x4d9de0, violet: 0xa98bff, teal: 0x2fb5a8, orange: 0xff9f43, soft: 0x3d3750, white: 0xffffff,
  };

  // The world is 480 x 270 game pixels, drawn twice as big for sharp text.
  var VW = 480, VH = 270, GY = 230, RUN = 125, JUMP = 360, GRAVITY = 900;

  // ---------- Words ----------
  var LEVELS = [
    {
      key: 'woods', name: 'Wallet Woods', sky: 0xdff3df,
      lesson: ['A new XRP Ledger wallet needs a small reserve before it works. Collect 10 reserve coins to switch yours on.',
        'Ghosts will ask for your secret key. Never give it to anyone: whoever has it owns the wallet.'],
      quiz: { q: 'A ghost says: "send me your secret key to unlock a reward". What do you do?',
        options: ['Never share it', 'Share it, it is a reward', 'Share half of it'], answer: 0,
        explain: 'Your secret key is total control of your wallet. Real support never asks for it.' },
    },
    {
      key: 'tunnel', name: 'Tag Tunnel', sky: 0xe9e1ff,
      lesson: ['Exchanges often use one address for many people. The destination tag says whose account a payment is for.',
        'Read the note, then pick the door with the matching tag. A wrong door costs coins.'],
      quiz: { q: 'You send XRP to an exchange and forget the destination tag. What can happen?',
        options: ['They may not know it is yours', 'It arrives twice', 'Nothing at all'], answer: 0,
        explain: 'Without the tag the exchange may not know whose payment it is. Getting it back can be slow or impossible.' },
    },
    {
      key: 'bay', name: 'Bridge Bay', sky: 0xd7ecfb,
      lesson: ['XRP can be a bridge between two money types. Swap USD to XRP, cross fast, then swap to EUR.',
        'Hit a swap block from below. Gates only open for the right currency.'],
      quiz: { q: 'What does a bridge currency do?',
        options: ['Connects two currencies', 'Makes payments free', 'Hides payments'], answer: 0,
        explain: 'It sits in the middle: one currency in, the bridge carries the value, another currency out.' },
    },
    {
      key: 'towers', name: 'Trust Line Towers', sky: 0xfff1cc,
      lesson: ['To hold a token you open a trust line to its issuer. Copycats can use the same token name.',
        'Climb only ropes with a green check. Ropes marked ??? are fakes and snap.'],
      quiz: { q: 'Two tokens share a name. How do you tell the real one?',
        options: ['Check the issuer address', 'Pick the nicer logo', 'Pick the popular one'], answer: 0,
        explain: 'The name can be copied. The issuer address from an official source cannot.' },
    },
    {
      key: 'docks', name: 'DEX Docks', sky: 0xd9f4f1,
      lesson: ['The XRP Ledger has a built-in exchange that matches offers to buy and sell. Prices move all the time.',
        'Here, green platforms hold you and red ones drop. In real life, green is not a signal to buy.'],
      quiz: { q: 'What is the XRP Ledger DEX?',
        options: ['An exchange built into the ledger', 'A bank account', 'A type of wallet'], answer: 0,
        explain: 'The ledger itself matches buy and sell offers. You still need to check what you are trading.' },
    },
    {
      key: 'vault', name: 'Escrow Vault', sky: 0xe6e3ee,
      lesson: ['An escrow locks money until a set time or condition. Nobody can rush it open.',
        'Stay alive until the countdown ends and the vault door opens.'],
      quiz: { q: 'What does an escrow do?',
        options: ['Holds funds until a time or condition', 'Lets anyone take funds early', 'Prints new coins'], answer: 0,
        explain: 'An escrow releases only when its time or condition is met. That is the point of it.' },
    },
    {
      key: 'boss', name: 'Rug Kraken', sky: 0x2a2140, boss: true,
      lesson: ['A rug pull promises big gains, then the team runs with the money. Facts beat hype.',
        'Answer right to fire a hit. Six hits wins. A wrong answer makes the Kraken strike.'],
    },
  ];

  var BOSS_QUESTIONS = [
    { q: 'A project promises guaranteed 50% a week. What is it most likely?', options: ['A scam', 'A safe savings plan', 'A bank'], answer: 0 },
    { q: 'Who should ever see your secret key or seed phrase?', options: ['Nobody', 'Support staff', 'A friendly admin'], answer: 0 },
    { q: 'What does a destination tag tell an exchange?', options: ['Whose account the payment is for', 'The price of XRP', 'The gas fee'], answer: 0 },
    { q: 'Before you add a trust line to a token, you should:', options: ['Check the issuer address', 'Check the logo only', 'Ask in a random chat'], answer: 0 },
    { q: 'A team hides who they are and locks nothing. A warning sign?', options: ['Yes', 'No', 'Only on Fridays'], answer: 0 },
    { q: 'What does escrow do?', options: ['Locks funds until a time or condition', 'Sends funds anywhere early', 'Doubles funds'], answer: 0 },
    { q: 'A DM says your wallet is hacked, connect it here now. You:', options: ['Ignore it and check official sites', 'Connect fast', 'Send your seed phrase'], answer: 0 },
    { q: 'Why does a new XRP Ledger account hold a small reserve?', options: ['It is needed to activate the account', 'It is a fee to Ripple', 'It is a lottery ticket'], answer: 0 },
    { q: 'Everyone online shouts "buy now or miss out". That is:', options: ['Hype, slow down', 'Proof it is safe', 'Financial advice'], answer: 0 },
    { q: 'A token copies a famous name. The real one is found by:', options: ['Its issuer address', 'Its price', 'Its emoji'], answer: 0 },
  ];

  // ---------- Saved progress (this browser; logged-in players also online) ----------
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; }
  }
  function save(patch) {
    var s = load();
    Object.keys(patch).forEach(function (k) { s[k] = patch[k]; });
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  function levelsDone() { return Math.max(0, Math.min(7, load().levelsDone || 0)); }

  function auth() { return window.Web3Auth && window.Web3Auth.user() ? window.Web3Auth : null; }
  function rpc(name, args) {
    var a = window.Web3Auth;
    if (!a || !a.client) return Promise.reject(new Error('Accounts are not switched on.'));
    return a.client.rpc(name, args || {}).then(function (r) { if (r.error) throw new Error(r.error.message); return r.data; });
  }
  function recordLevel(n) {
    var best = Math.max(levelsDone(), n);
    save({ levelsDone: best });
    if (auth()) rpc('ledger_dash_save', { p_levels: best }).catch(function () {});
  }
  function pullProgress() {
    if (!auth()) return Promise.resolve();
    return window.Web3Auth.client.from('ledger_dash_progress').select('levels_done').maybeSingle().then(function (r) {
      if (r && r.data && r.data.levels_done > levelsDone()) save({ levelsDone: r.data.levels_done });
      else if (levelsDone() > 0) rpc('ledger_dash_save', { p_levels: levelsDone() }).catch(function () {});
    }).catch(function () {});
  }

  // ---------- Small helpers ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(ms) {
    var s = Math.max(0, ms) / 1000, m = Math.floor(s / 60);
    return m + ':' + (s - m * 60).toFixed(1).padStart(4, '0');
  }
  function sound(name) { if (site.sound && site.sound.play) site.sound.play(name); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Answer options in a new order every time, keeping track of the right one.
  function mix(q) {
    var order = shuffle(q.options.map(function (_, i) { return i; }));
    return { q: q.q, options: order.map(function (i) { return q.options[i]; }), answer: order.indexOf(q.answer), explain: q.explain };
  }

  // ---------- Run state ----------
  var run = null;   // { timed, level, coins, started, runId, lessons }
  var game = null;
  var ui = {};      // page elements while a game is on screen

  // =====================================================================
  // Pictures, drawn as pixels
  // =====================================================================
  function pix(scene, key, rows, pal, scale) {
    if (scene.textures.exists(key)) return;
    var s = scale || 1, h = rows.length, w = rows[0].length;
    var g = scene.make.graphics({ x: 0, y: 0 }, false);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var c = pal[rows[y][x]];
      if (c != null) { g.fillStyle(c, 1); g.fillRect(x * s, y * s, s, s); }
    }
    g.generateTexture(key, w * s, h * s);
    g.destroy();
  }
  function draw(scene, key, w, h, fn) {
    if (scene.textures.exists(key)) return;
    var g = scene.make.graphics({ x: 0, y: 0 }, false);
    fn(g);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  var TILES = {
    woods: [C.mint, 0x9c6430, 0x7d4f25], tunnel: [C.violet, 0x5b4a8a, 0x4a3b75], bay: [0xf2d49b, 0xd9b46f, 0xc29a55],
    towers: [0xc9c3d6, 0x8f88a3, 0x7a7390], docks: [0xc8894a, 0x9c6430, 0x86531f], vault: [0xb8bfcc, 0x7e8798, 0x6b7385], boss: [0x6b5a9e, 0x41356b, 0x33295a],
  };

  function makeArt(scene) {
    var P = { k: C.ink, b: 0x1f5fa8, B: C.blue, L: 0x8fd0ff, W: C.white };
    pix(scene, 'drop', [
      '.....kk.....',
      '....kLBk....',
      '....kLBk....',
      '...kLBBBk...',
      '...kLWBBk...',
      '..kLWBBBBk..',
      '..kBWBBBBk..',
      '.kBBBBBBBBk.',
      '.kBBkBBkBBk.',
      '.kBBkBBkBBk.',
      '.kBBBBBBBBk.',
      '..kBBkkBBk..',
      '...kbbbbk...',
      '....kkkk....',
    ], P);
    pix(scene, 'ghost', [
      '....kkkkk.....',
      '..kkWWWWWkk...',
      '.kWWWWWWWWWk..',
      '.kWWkkWWkkWk..',
      'kWWWkkWWkkWWk.',
      'kWWWWWWWWWWWk.',
      'kWWWWkkkWWWWk.',
      'kWWWWkkkWWWWk.',
      'kWWWWWWWWWWWk.',
      'kWWWWWWWWWWWk.',
      'kWkWWWkWWWkWk.',
      'kk.kWk.kWk.kk.',
      '....k...k.....',
    ], { k: C.ink, W: 0xece8ff });
    pix(scene, 'coin', [
      '..kkkk..',
      '.kYYYYk.',
      'kYWYYoYk',
      'kYWYYoYk',
      'kYWYYoYk',
      'kYYYYoYk',
      '.kYooYk.',
      '..kkkk..',
    ], { k: C.ink, Y: C.yellow, W: C.white, o: C.orange });
    pix(scene, 'heart', ['.kk.kk.', 'kRRkRRk', 'kRRRRRk', '.kRRRk.', '..kRk..', '...k...'], { k: C.ink, R: C.coral });
    pix(scene, 'spike', ['...k....k...', '..kRk..kRk..', '.kRRRkkRRRk.', 'kRRRRRRRRRRk'], { k: C.ink, R: C.coral });
    pix(scene, 'bot', [
      '..kkkkkk..',
      '.kOOOOOOk.',
      'kOWkOOWkOk',
      'kOOOOOOOOk',
      'kOkkkkkkOk',
      '.kOOOOOOk.',
      '.kk.kk.kk.',
    ], { k: C.ink, O: C.orange, W: C.white });

    draw(scene, 'flag', 10, 24, function (g) {
      g.fillStyle(C.ink); g.fillRect(1, 0, 2, 24);
      g.fillStyle(C.paper); g.fillRect(3, 1, 7, 6); g.lineStyle(1, C.ink); g.strokeRect(3.5, 1.5, 6, 5);
    });
    draw(scene, 'flag-on', 10, 24, function (g) {
      g.fillStyle(C.ink); g.fillRect(1, 0, 2, 24);
      g.fillStyle(C.mint); g.fillRect(3, 1, 7, 6); g.lineStyle(1, C.ink); g.strokeRect(3.5, 1.5, 6, 5);
    });
    draw(scene, 'swap', 16, 16, function (g) {
      g.fillStyle(C.ink); g.fillRect(0, 0, 16, 16);
      g.fillStyle(C.yellow); g.fillRect(1, 1, 14, 14);
      g.fillStyle(C.ink); g.fillRect(3, 5, 9, 2); g.fillRect(10, 3, 2, 6); g.fillRect(4, 9, 9, 2); g.fillRect(4, 7, 2, 6);
    });
    draw(scene, 'swap-used', 16, 16, function (g) {
      g.fillStyle(C.ink); g.fillRect(0, 0, 16, 16); g.fillStyle(0xd8cfb0); g.fillRect(1, 1, 14, 14);
    });
    draw(scene, 'plank', 48, 8, function (g) {
      g.fillStyle(C.ink); g.fillRect(0, 0, 48, 8); g.fillStyle(0xc8894a); g.fillRect(1, 1, 46, 6);
      g.fillStyle(0x9c6430); g.fillRect(15, 1, 1, 6); g.fillRect(31, 1, 1, 6);
    });
    draw(scene, 'price', 48, 8, function (g) {
      g.fillStyle(C.ink); g.fillRect(0, 0, 48, 8); g.fillStyle(C.white); g.fillRect(1, 1, 46, 6);
    });
    draw(scene, 'brick', 14, 10, function (g) {
      g.fillStyle(C.ink); g.fillRect(0, 0, 14, 10); g.fillStyle(C.coral); g.fillRect(1, 1, 12, 8);
      g.fillStyle(C.white); g.fillRect(3, 3, 2, 2); g.fillRect(9, 3, 2, 2);
    });
    draw(scene, 'rug', 18, 8, function (g) {
      g.fillStyle(C.ink); g.fillRect(0, 0, 18, 8); g.fillStyle(C.coral); g.fillRect(1, 1, 16, 6);
      g.fillStyle(C.yellow); g.fillRect(3, 3, 12, 2);
    });
    draw(scene, 'rope', 3, 8, function (g) {
      g.fillStyle(0xc8894a); g.fillRect(0, 0, 3, 8); g.fillStyle(0x86531f); g.fillRect(0, 2, 3, 1); g.fillRect(0, 6, 3, 1);
    });
    // The Rug Kraken: a big purple sea creature with a rolled-up rug hat.
    draw(scene, 'kraken', 100, 96, function (g) {
      g.lineStyle(3, C.ink);
      for (var i = 0; i < 5; i++) {
        var x = 18 + i * 16;
        g.fillStyle(0x8a5cd6); g.fillRoundedRect(x, 56, 12, 36, 6); g.strokeRoundedRect(x, 56, 12, 36, 6);
        g.fillStyle(0xd8c6ff); g.fillCircle(x + 6, 66, 2); g.fillCircle(x + 6, 76, 2); g.fillCircle(x + 6, 86, 2);
      }
      g.fillStyle(0x8a5cd6); g.fillEllipse(50, 42, 80, 60); g.strokeEllipse(50, 42, 80, 60);
      g.fillStyle(C.white); g.fillCircle(36, 42, 9); g.fillCircle(64, 42, 9); g.strokeCircle(36, 42, 9); g.strokeCircle(64, 42, 9);
      g.fillStyle(C.ink); g.fillCircle(38, 44, 4); g.fillCircle(62, 44, 4);
      g.fillRect(28, 30, 14, 3); g.fillRect(58, 30, 14, 3);
      g.fillStyle(C.ink); g.fillRect(40, 56, 20, 3);
      g.fillStyle(C.coral); g.fillRoundedRect(22, 6, 56, 14, 6); g.strokeRoundedRect(22, 6, 56, 14, 6);
      g.fillStyle(C.yellow); g.fillRect(28, 11, 44, 4);
    });

    Object.keys(TILES).forEach(function (k) {
      var t = TILES[k];
      draw(scene, 'top-' + k, 16, 16, function (g) {
        g.fillStyle(t[1]); g.fillRect(0, 0, 16, 16);
        g.fillStyle(t[0]); g.fillRect(0, 0, 16, 5);
        g.fillStyle(C.ink); g.fillRect(0, 0, 16, 1); g.fillRect(0, 5, 16, 1);
        g.fillStyle(t[2]); g.fillRect(3, 9, 2, 2); g.fillRect(11, 12, 2, 2);
      });
      draw(scene, 'fill-' + k, 16, 16, function (g) {
        g.fillStyle(t[1]); g.fillRect(0, 0, 16, 16);
        g.fillStyle(t[2]); g.fillRect(3, 4, 2, 2); g.fillRect(11, 10, 2, 2); g.fillRect(7, 14, 2, 1);
      });
    });
  }

  // =====================================================================
  // The game scene. One scene, rebuilt for every level.
  // =====================================================================
  var LevelScene = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function LevelScene() { Phaser.Scene.call(this, { key: 'level' }); },

    init: function (data) {
      this.index = data.index;
      this.noLesson = !!data.noLesson;
      this.def = LEVELS[this.index];
      // The same scene object is reused for every level: clear what a level set.
      ['spawn', 'finishX', 'crate', 'crateText', 'tick', 'onCollect', 'saveExtra', 'loadExtra', 'kraken', 'prices', 'nextBrick', 'nextCoin',
        'nextQuestion', 'nextRug', 'asked', 'reserve', 'currency', 'doorHit', 'gateMsg', 'hudAt', 'release', 'hp', 'pool'].forEach(function (k) { this[k] = null; }, this);
      this.finished = false;
      this.hopUntil = 0;
      this.jumpWas = true;
      this.updaters = [];
      this.lives = 3;
      this.frozen = true;
      this.invulnUntil = 0;
      this.ride = null;
      this.rope = null;
      this.ropeCooldown = 0;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.levelStart = 0;
      this.pausedAt = 0;
      this.pausedTotal = 0;
      this.special = '';
    },

    create: function () {
      var self = this;
      makeArt(this);
      this.worldW = 4200;
      this.worldH = VH;
      this.k = this.def.key;
      this.solids = this.physics.add.staticGroup();
      this.hazards = this.physics.add.group({ allowGravity: false, immovable: true });
      this.coinGroup = this.physics.add.group({ allowGravity: false, immovable: true });
      this.movers = this.physics.add.group({ allowGravity: false, immovable: true });
      this.checkpoints = [];
      this.ropes = [];
      this.cameras.main.setBackgroundColor(this.def.sky);

      BUILD[this.k].call(this);

      this.physics.world.setBounds(0, -200, this.worldW, this.worldH + 400);
      this.cameras.main.setZoom(2);
      this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);

      this.spawn = this.spawn || { x: 40, y: GY - 20 };
      this.player = this.physics.add.sprite(this.spawn.x, this.spawn.y, 'drop');
      this.player.setDepth(10);
      this.player.body.setSize(10, 12).setOffset(1, 2);
      this.player.setCollideWorldBounds(true);
      this.glow = this.add.circle(0, 0, 11, 0x8fd0ff, 0.35).setDepth(9);
      if (!REDUCED) this.tweens.add({ targets: this.glow, alpha: 0.15, scale: 1.25, duration: 700, yoyo: true, repeat: -1 });

      this.physics.add.collider(this.player, this.solids, this.onSolid, this.solidAllowed, this);
      this.physics.add.collider(this.player, this.movers, function (p, m) {
        if (p.body.touching.down && m.body.touching.up) self.ride = m;
      }, function (p, m) { return !m.dropping && p.body.velocity.y >= -5 && p.body.bottom <= m.body.top + 8; }, this);
      this.physics.add.overlap(this.player, this.hazards, function () { self.hurt(); });
      this.physics.add.overlap(this.player, this.coinGroup, function (p, c) { self.collect(c); });

      this.cameras.main.startFollow(this.player, true, 0.12, 0.12, 0, 20);

      // Keyboard: arrows or WASD, Space to jump, P or Esc to pause.
      var K = Phaser.Input.Keyboard.KeyCodes;
      this.keys = this.input.keyboard.addKeys({
        left: K.LEFT, right: K.RIGHT, up: K.UP, down: K.DOWN, a: K.A, d: K.D, w: K.W, s: K.S, space: K.SPACE, p: K.P, esc: K.ESC,
      }, false);
      this.input.keyboard.addCapture([K.LEFT, K.RIGHT, K.UP, K.DOWN, K.SPACE]);
      this.keys.p.on('down', function () { togglePause(); });
      this.keys.esc.on('down', function () { togglePause(); });

      hud(this);
      showLesson(this);
    },

    // ---------- Building blocks ----------
    block: function (x, y, w, h) {
      var top = this.add.tileSprite(x, y, w, Math.min(16, h), 'top-' + this.k).setOrigin(0, 0);
      if (h > 16) this.add.tileSprite(x, y + 16, w, h - 16, 'fill-' + this.k).setOrigin(0, 0);
      var z = this.add.zone(x, y, w, h).setOrigin(0, 0);
      this.solids.add(z);
      z.body.updateFromGameObject();
      return z;
    },
    ground: function (x1, x2) { return this.block(x1, GY, x2 - x1, this.worldH - GY + 40); },
    plat: function (x, y, w) { return this.block(x, y, w, 8); },
    wall: function (x, y, w, h, color, label) {
      var r = this.add.rectangle(x, y, w, h, color).setOrigin(0, 0).setStrokeStyle(2, C.ink);
      var z = this.add.zone(x, y, w, h).setOrigin(0, 0);
      this.solids.add(z);
      z.body.updateFromGameObject();
      z.art = [r];
      if (label) z.art.push(this.label(x + w / 2, y - 3, label, '#1f1b2e', '#fffdf5'));
      return z;
    },
    label: function (x, y, text, color, bg) {
      return this.add.text(x, y, text, {
        fontFamily: 'Nunito, Arial, sans-serif', fontStyle: '800', fontSize: '8px', color: color || '#1f1b2e',
        backgroundColor: bg || null, padding: bg ? { x: 3, y: 1 } : undefined, align: 'center',
      }).setOrigin(0.5, 1).setResolution(3).setDepth(6);
    },
    sign: function (x, text) {
      this.add.rectangle(x, GY, 2, 18, C.ink).setOrigin(0.5, 1);
      return this.label(x, GY - 16, text, '#1f1b2e', '#fffdf5');
    },
    coin: function (x, y, kind) {
      var c = this.coinGroup.create(x, y, 'coin');
      c.kind = kind || 'coin';
      if (!REDUCED) this.tweens.add({ targets: c, y: y - 2, duration: 600 + (x % 5) * 60, yoyo: true, repeat: -1 });
      return c;
    },
    coinRow: function (x, y, n, kind) { for (var i = 0; i < n; i++) this.coin(x + i * 14, y, kind); },
    checkpoint: function (x) {
      var f = this.add.image(x, GY, 'flag').setOrigin(0.5, 1);
      this.checkpoints.push({ x: x, img: f, done: false, extra: {} });
    },
    spikes: function (x, w) {
      for (var i = 0; i < w; i += 12) this.add.image(x + i, GY, 'spike').setOrigin(0, 1).setDepth(5);
      var z = this.add.zone(x + 1, GY - 3, w - 2, 3).setOrigin(0, 0);
      this.hazards.add(z);
      z.body.setAllowGravity(false);
    },
    water: function (x1, x2) {
      var r = this.add.rectangle(x1, GY + 10, x2 - x1, this.worldH - GY, C.blue, 0.85).setOrigin(0, 0).setDepth(4);
      if (!REDUCED) this.tweens.add({ targets: r, y: GY + 12, duration: 900, yoyo: true, repeat: -1 });
    },
    finish: function (x) {
      this.finishX = x;
      this.add.rectangle(x, GY, 4, 70, C.ink).setOrigin(0.5, 1);
      for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) {
        this.add.rectangle(x + 2 + j * 6, GY - 70 + i * 6, 6, 6, (i + j) % 2 ? C.ink : C.white).setOrigin(0, 0);
      }
      this.label(x + 2, GY - 72, 'Settled in 5 seconds', '#1f1b2e', '#ffd93d');
    },
    scenery: function (shape, color, gap, h, base) {
      var GY = base || 230; // ground line for the shapes (Trust Line Towers sits lower)
      var g = this.add.graphics().setScrollFactor(0.35, base ? 1 : 0.35).setDepth(-5);
      g.fillStyle(color, 1);
      for (var x = -40; x < this.worldW * 0.35 + VW + 80; x += gap) {
        var hh = h * (0.7 + ((x * 37) % 30) / 100);
        if (shape === 'tree') { g.fillTriangle(x, GY, x + 20, GY - hh, x + 40, GY); g.fillRect(x + 17, GY - 6, 6, 6); }
        else if (shape === 'arch') { g.fillRect(x, 40, 10, GY - 40); g.fillEllipse(x + 30, 46, 60, 30); }
        else if (shape === 'wave') { g.fillEllipse(x + 20, GY - 4, 60, 10); }
        else if (shape === 'tower') { g.fillRect(x, GY - hh, 26, hh); g.fillRect(x + 4, GY - hh - 6, 18, 6); }
        else if (shape === 'crane') { g.fillRect(x, GY - hh, 6, hh); g.fillRect(x, GY - hh, 44, 5); }
        else if (shape === 'bars') { g.fillRect(x, 30, 8, GY - 30); }
      }
    },

    // ---------- Each frame ----------
    update: function (time, delta) {
      var p = this.player;
      if (!p || this.frozen) return;
      var k = this.keys, t = touch;
      var left = k.left.isDown || k.a.isDown || t.left;
      var right = k.right.isDown || k.d.isDown || t.right;
      var jumpHeld = k.space.isDown || k.up.isDown || k.w.isDown || t.jump;
      var down = k.down.isDown || k.s.isDown;
      var jumpNow = jumpHeld && !this.jumpWas;
      this.jumpWas = jumpHeld;
      var onGround = p.body.blocked.down || p.body.touching.down;

      // Standing on a moving plank: move with it.
      if (this.ride && onGround) p.x += this.ride.body.deltaX();
      this.ride = null;

      if (this.rope) {
        this.climb(left, right, jumpHeld, down, time);
      } else {
        var vx = left === right ? 0 : (left ? -RUN : RUN);
        if (time < this.hopUntil && (left === right || (vx > 0) === (this.hopVX > 0))) vx = this.hopVX;
        p.setVelocityX(vx);
        if (left !== right) p.setFlipX(left);
        if (onGround) this.coyote = time + 90;
        if (jumpNow) this.jumpBuffer = time + 110;
        if (this.jumpBuffer > time && this.coyote > time) {
          p.setVelocityY(-JUMP);
          this.jumpBuffer = 0; this.coyote = 0;
          sound('tick');
        }
        if (!jumpHeld && p.body.velocity.y < -140) p.setVelocityY(-140); // short hop
        this.grabRope(time);
      }

      this.glow.setPosition(p.x, p.y + 1);
      if (this.crate) { this.crate.setPosition(p.x, p.y - 15); this.crateText.setPosition(p.x, p.y - 11); }

      for (var u = 0; u < this.updaters.length; u++) this.updaters[u](time);

      // Checkpoints.
      for (var i = 0; i < this.checkpoints.length; i++) {
        var c = this.checkpoints[i];
        if (!c.done && p.x > c.x - 6) {
          c.done = true; c.img.setTexture('flag-on');
          this.spawn = { x: c.x, y: (c.gy || GY) - 20 };
          c.extra = this.saveExtra ? this.saveExtra() : {};
          this.toast('Checkpoint');
          sound('pop');
        }
      }
      if (p.y > this.worldH + 20) this.hurt(true);
      if (this.finishX && p.x >= this.finishX && !this.finished) { this.finished = true; finishLevel(this); }
      if (this.tick) this.tick(time, delta);
      if (time - (this.hudAt || 0) > 100) { this.hudAt = time; hud(this); }
    },

    grabRope: function (time) {
      if (time < this.ropeCooldown) return;
      var p = this.player;
      if (p.body.blocked.down) return;
      for (var i = 0; i < this.ropes.length; i++) {
        var r = this.ropes[i];
        if (r.broken) continue;
        if (Math.abs(p.x - r.x) < 7 && p.y > r.top + 6 && p.y < r.bottom + 4) {
          this.rope = r;
          p.body.setAllowGravity(false);
          p.setVelocity(0, 0);
          p.x = r.x;
          if (r.fake) r.snapAt = time + 450;
          return;
        }
      }
    },

    climb: function (left, right, up, down, time) {
      var p = this.player, r = this.rope;
      p.x = r.x;
      p.setVelocityX(0);
      p.setVelocityY(up ? -85 : (down ? 85 : 0));
      if (p.y > r.bottom) p.y = r.bottom;
      if (r.fake && time > r.snapAt) {
        this.letGo(0, 0, time);
        r.broken = true;
        r.art.forEach(function (o) { o.setVisible(false); });
        var bits = this.add.tileSprite(r.x, r.top + 10, 3, r.bottom - r.top, 'rope').setOrigin(0.5, 0);
        this.tweens.add({ targets: bits, y: this.worldH + 20, angle: 25, duration: 700, onComplete: function () { bits.destroy(); } });
        this.toast('Fake issuer! The rope snapped.');
        sound('buzz');
        return;
      }
      if (p.y <= r.top + 8) { this.letGo(RUN, -300, time); return; }
      if (left !== right) this.letGo(left ? -RUN : RUN, -170, time);
    },

    letGo: function (vx, vy, time) {
      this.rope = null;
      this.hopVX = vx;
      this.hopUntil = vx ? time + 450 : 0; // keep the sideways hop going for a moment
      this.ropeCooldown = time + 300;
      this.player.body.setAllowGravity(true);
      this.player.setVelocity(vx, vy);
    },

    collect: function (c) {
      c.destroy();
      run.coins += 1;
      if (c.kind === 'reserve') this.reserve = (this.reserve || 0) + 1;
      sound('pop');
      if (this.onCollect) this.onCollect(c);
    },

    // Wrong door or similar: coins fly out of the player.
    dropCoins: function (n) {
      n = Math.min(n, run.coins);
      run.coins -= n;
      for (var i = 0; i < n; i++) {
        var c = this.physics.add.image(this.player.x, this.player.y - 6, 'coin');
        c.setVelocity(-60 + i * 50, -160);
        c.setDepth(8);
        this.tweens.add({ targets: c, alpha: 0, delay: 500, duration: 500, onComplete: (function (cc) { return function () { cc.destroy(); }; })(c) });
      }
      return n;
    },

    hurt: function (pit) {
      var now = this.time.now;
      if (this.frozen) return;
      if (!pit && now < this.invulnUntil) return;
      this.lives -= 1;
      sound('buzz');
      if (!REDUCED) this.cameras.main.shake(150, 0.006);
      if (this.lives <= 0) { hud(this); outOfLives(this); return; }
      this.invulnUntil = now + 1500;
      if (this.rope) this.letGo(0, 0, now);
      var p = this.player;
      if (pit || this.k === 'towers' || this.k === 'docks' || this.k === 'bay') {
        p.setPosition(this.spawn.x, this.spawn.y);
        p.setVelocity(0, 0);
        this.ropes.forEach(function (r) { r.broken = false; r.art.forEach(function (o) { o.setVisible(true); }); });
        var cp = this.checkpoints.filter(function (c) { return c.done; }).pop();
        if (this.loadExtra) this.loadExtra(cp ? cp.extra : null);
      } else {
        p.setVelocity(p.flipX ? 160 : -160, -200);
      }
      if (REDUCED) { p.setAlpha(0.5); this.time.delayedCall(1500, function () { p.setAlpha(1); }); }
      else this.tweens.add({ targets: p, alpha: 0.2, duration: 120, yoyo: true, repeat: 5, onComplete: function () { p.setAlpha(1); } });
      hud(this);
    },

    toast: function (text) {
      var cam = this.cameras.main;
      var t = this.label(cam.worldView.centerX, cam.worldView.y + 30, text, '#1f1b2e', '#ffd93d').setDepth(20).setScrollFactor(1);
      this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, delay: 900, duration: 500, onComplete: function () { t.destroy(); } });
    },

    onSolid: function (p, z) { if (z.onTouch) z.onTouch(p, z); },
    solidAllowed: function (p, z) { return z.allow ? z.allow(p, z) : true; },
  });

  // =====================================================================
  // The levels
  // =====================================================================
  var BUILD = {
    // 1. Wallet Woods: collect 10 reserve coins, avoid secret-key ghosts.
    woods: function () {
      var s = this;
      this.worldW = 4300;
      this.scenery('tree', 0xb9e4bd, 70, 70);
      this.reserve = 0;
      this.special = function () { return 'Reserve ' + Math.min(s.reserve, 10) + '/10'; };
      [[0, 700], [770, 1320], [1400, 1920], [1990, 2620], [2700, 3320], [3400, 4300]].forEach(function (g) { s.ground(g[0], g[1]); });
      [[440, 188, 64], [1000, 182, 48], [1140, 150, 48], [1580, 176, 64], [2180, 182, 48], [2320, 150, 48], [2880, 172, 80], [3560, 180, 56]].forEach(function (p) { s.plat(p[0], p[1], p[2]); });
      [[460, 176], [480, 176], [1010, 170], [1160, 138], [1180, 138], [1600, 164], [1625, 164], [2200, 170], [2340, 138], [2900, 160], [2930, 160], [3580, 168], [3240, 214], [3720, 214]]
        .forEach(function (c) { s.coin(c[0], c[1], 'reserve'); });
      this.sign(120, 'Collect 10 reserve coins');
      [[620, 190, 60], [1260, 196, 50], [1760, 186, 70], [2480, 192, 60], [3120, 186, 70], [3760, 194, 60]].forEach(function (g) { s.ghostAt(g[0], g[1], g[2]); });
      this.checkpoint(1430);
      this.checkpoint(2730);
      var gate = this.wall(3980, GY - 90, 18, 90, C.violet, 'Wallet: needs 10 reserve');
      this.onCollect = function () {
        if (s.reserve >= 10 && gate.active) {
          gate.art.forEach(function (o) { s.tweens.add({ targets: o, alpha: 0, duration: 400, onComplete: function () { o.destroy(); } }); });
          gate.destroy();
          s.toast('Wallet active! The gate is open.');
          sound('ding');
        }
      };
      this.finish(4220);
    },

    // 2. Tag Tunnel: pick the door with the matching destination tag.
    tunnel: function () {
      var s = this;
      this.worldW = 4100;
      this.scenery('arch', 0xd6cbf5, 110, 0);
      this.wall(0, 0, this.worldW, 34, 0x4a3b75); // tunnel roof
      this.ground(0, this.worldW);
      var sets = [
        { x: 1150, to: 'Exchange A, tag 7781', tags: ['1024', '7781', '3300'], right: 1 },
        { x: 2350, to: 'Exchange B, tag 0042', tags: ['0042', '4200', '0420'], right: 0 },
        { x: 3450, to: 'Exchange C, tag 9150', tags: ['5190', '1590', '9150'], right: 2 },
      ];
      this.coinRow(300, 214, 5);
      this.coinRow(1600, 214, 5);
      this.coinRow(2800, 214, 5);
      sets.forEach(function (d, n) {
        s.sign(d.x - 230, 'Pay ' + d.to);
        // Steps up to the middle and top doors.
        s.plat(d.x - 120, GY - 62, 120);
        s.plat(d.x - 64, GY - 124, 64);
        // Behind the wall: ledges that drop back down.
        s.plat(d.x + 18, GY - 62, 40);
        s.plat(d.x + 18, GY - 124, 40);
        // The wall from roof to ground, with three doorways: on the ground
        // (198-230), on the middle ledge (136-168) and on the top ledge (74-106).
        s.wall(d.x, 34, 18, 40, 0x5b4a8a);
        s.wall(d.x, 106, 18, 30, 0x5b4a8a);
        s.wall(d.x, 168, 18, 30, 0x5b4a8a);
        [GY - 32, GY - 94, GY - 156].forEach(function (y, i) {
          var door = s.wall(d.x, y, 18, 32, C.yellow, 'tag ' + d.tags[i]);
          door.correct = i === d.right;
          door.onTouch = function (p, z) {
            if (z.correct) {
              z.art.forEach(function (o) { o.destroy(); });
              z.destroy();
              s.toast('Tag ' + d.tags[i] + ' matches. Payment delivered!');
              sound('ding');
            } else if (s.time.now > (s.doorHit || 0)) {
              s.doorHit = s.time.now + 700;
              var lost = s.dropCoins(3);
              p.setVelocity(-170, -160);
              s.toast(lost ? 'Wrong tag! You dropped ' + lost + ' coins.' : 'Wrong tag! That door is not yours.');
              sound('buzz');
            }
          };
        });
        s.checkpoint(d.x + 90);
        s.coinRow(d.x + 140, 214, 3);
      });
      this.finish(4000);
    },

    // 3. Bridge Bay: carry a USD crate, swap to XRP, cross, swap to EUR.
    bay: function () {
      var s = this;
      this.worldW = 4300;
      this.scenery('wave', 0xb5daf3, 90, 0);
      this.currency = 'USD';
      this.special = function () { return 'Carrying ' + s.currency; };
      this.saveExtra = function () { return { currency: s.currency }; };
      this.loadExtra = function (e) { s.setCurrency(e ? e.currency : 'USD', true); };
      this.ground(0, 1100);
      this.ground(2920, this.worldW);
      this.water(1100, 2920);
      this.plat(380, 186, 64);
      this.coinRow(392, 174, 4);
      this.swapBlock(700, GY - 58, 'USD', 'XRP');
      this.sign(600, 'Hit the swap block from below');
      this.gate(1070, 'XRP');
      this.checkpoint(1040);
      // The fast bridge: planks that race back and forth over the water.
      for (var i = 0; i < 6; i++) this.mover(1120 + i * 300, GY - 6, 250, 150 + (i % 2) * 20, i % 2);
      this.coinRow(1500, 170, 3); this.coinRow(2100, 170, 3); this.coinRow(2700, 170, 3);
      this.checkpoint(2960);
      this.plat(3200, 186, 64);
      this.swapBlock(3520, GY - 58, 'XRP', 'EUR');
      this.sign(3420, 'Swap XRP to EUR');
      this.gate(3960, 'EUR');
      this.coinRow(3700, 214, 5);
      this.crate = this.add.rectangle(0, 0, 18, 12, C.yellow).setStrokeStyle(2, C.ink).setDepth(11);
      this.crateText = this.label(0, 0, 'USD', '#1f1b2e').setDepth(12).setFontSize(7);
      this.finish(4200);
    },

    // 4. Trust Line Towers: climb verified ropes, fake ones snap.
    towers: function () {
      var s = this;
      this.worldW = 3700;
      this.worldH = 540;
      GY_SHIFT(this);
    },

    // 5. DEX Docks: price platforms. Green holds, red drops.
    docks: function () {
      var s = this;
      this.worldW = 4100;
      this.scenery('crane', 0xb7e3dd, 150, 110);
      this.prices = [];
      [[0, 520], [1330, 1520], [2340, 2540], [3360, this.worldW]].forEach(function (g) { s.ground(g[0], g[1]); });
      this.water(520, 1330); this.water(1520, 2340); this.water(2540, 3360);
      var n = 0;
      // Seven price platforms over each stretch of water, about 66 px apart.
      [[560, 1242], [1560, 2252], [2580, 3272]].forEach(function (r) {
        for (var i = 0; i < 7; i++) s.pricePlat(Math.round(r[0] + i * (r[1] - r[0]) / 6), GY - 12 - (n % 3) * 16, n++);
      });
      this.checkpoint(1360); this.checkpoint(2370); this.checkpoint(3390);
      this.sign(300, 'Green holds. Red drops.');
      this.coinRow(1400, 214, 4); this.coinRow(2400, 214, 4); this.coinRow(3500, 214, 6);
      this.tick = function (time) {
        s.prices.forEach(function (p) {
          var cycle = (time + p.offset) % 3800;
          var green = cycle < 2300;
          var warn = cycle > 1850 && cycle < 2300;
          if (green !== p.green) {
            p.green = green;
            p.dropping = !green;
            p.setTint(green ? C.mint : C.coral);
            p.setAlpha(green ? 1 : 0.45);
            p.tag.setText((green ? '▲ ' : '▼ ') + (0.48 + Math.random() * 0.1).toFixed(3));
            p.tag.setColor(green ? '#1d6b33' : '#b3261e');
          }
          p.setVisible(!(warn && Math.floor(time / 120) % 2));
          p.setVelocityY(Math.cos((time + p.offset) / 400) * 10);
          p.tag.setPosition(p.x + 24, p.y - 2);
        });
      };
      this.finish(3980);
    },

    // 6. Escrow Vault: survive until the countdown opens the door.
    vault: function () {
      var s = this;
      this.worldW = 1500;
      this.scenery('bars', 0xcfd3dc, 60, 0);
      this.wall(0, 0, this.worldW, 30, 0x6b7385);
      this.ground(0, this.worldW);
      [[140, 176, 90], [320, 140, 80], [500, 180, 100], [700, 150, 80], [880, 176, 90], [1060, 140, 70]].forEach(function (p) { s.plat(p[0], p[1], p[2]); });
      this.release = 60000;
      this.special = function () {
        var left = Math.ceil(Math.max(0, s.release - s.elapsed()) / 1000);
        return left > 0 ? 'Escrow releases in ' + left + 's' : 'Escrow released!';
      };
      var door = this.wall(1240, 30, 22, GY - 30, 0x7e8798, '');
      this.label(1251, GY - 70, 'ESCROW', '#ffffff');
      this.sign(80, 'Survive until the vault opens');
      this.bot(505, 176, 85); this.bot(885, 172, 75); this.bot(300, GY - 4, 200);
      this.finish(1400);
      var opened = false;
      this.tick = function (time) {
        if (!opened && s.elapsed() >= s.release) {
          opened = true;
          door.art.forEach(function (o) { s.tweens.add({ targets: o, y: o.y - 200, duration: 900 }); });
          door.destroy();
          s.toast('Escrow released. The door is open!');
          sound('ding');
        }
        if (!opened && time > (s.nextBrick || 0)) {
          s.nextBrick = time + 750;
          s.fomoBrick();
        }
        if (time > (s.nextCoin || 0)) { s.nextCoin = time + 2500; s.coin(80 + Math.random() * 1100, 120 + Math.random() * 90); }
      };
    },

    // Boss: the Rug Kraken.
    boss: function () {
      var s = this;
      this.worldW = VW;
      this.ground(0, 330);
      this.plat(70, 172, 70);
      this.plat(200, 140, 70);
      this.water(330, VW);
      this.kraken = this.add.image(410, 150, 'kraken').setDepth(3);
      if (!REDUCED) this.tweens.add({ targets: this.kraken, y: 158, duration: 1100, yoyo: true, repeat: -1 });
      this.hp = 6;
      this.special = function () { return 'Rug Kraken ' + '■'.repeat(s.hp) + '□'.repeat(6 - s.hp); };
      this.spawn = { x: 60, y: GY - 20 };
      this.pool = shuffle(BOSS_QUESTIONS);
      this.tick = function (time) {
        if (!s.nextQuestion) { s.nextQuestion = time + 2500; s.nextRug = time + 1800; }
        if (time > s.nextQuestion) { s.nextQuestion = time + 6000; askBoss(s); return; }
        if (time > s.nextRug) { s.nextRug = time + 2600; s.throwRug(); }
      };
    },
  };

  // Trust Line Towers needs a taller world, so the ground moves down.
  function GY_SHIFT(s) {
    var base = GY;
    var lift = 270; // everything sits this much lower in the 540-tall world
    var gy = base + lift;
    s.scenery('tower', 0xf0e0b0, 120, 140, gy);
    // Simple helpers that use the lower ground.
    var ground = function (x1, x2) { return s.block(x1, gy, x2 - x1, 80); };
    ground(0, s.worldW);
    var towers = [[520, 120], [1320, 170], [2120, 215], [2920, 260]];
    s.coinRow(200, gy - 16, 5);
    towers.forEach(function (t, i) {
      var x = t[0], top = gy - t[1];
      s.block(x, top, 110, t[1]);
      s.coinRow(x + 20, top - 14, 5);
      // Spikes in front of the tower, under the ropes.
      for (var sx = x - 84; sx < x - 4; sx += 12) s.add.image(sx, gy, 'spike').setOrigin(0, 1).setDepth(5);
      var hz = s.add.zone(x - 83, gy - 3, 78, 3).setOrigin(0, 0);
      s.hazards.add(hz); hz.body.setAllowGravity(false);
      // Two ropes: one verified issuer, one copycat. They swap sides.
      var fakeFirst = i % 2 === 0;
      [x - 62, x - 26].forEach(function (rx, j) {
        var fake = fakeFirst ? j === 0 : j === 1;
        s.ropeAt(rx, top - 36, gy - 44, fake);
      });
      // A checkpoint before each tower.
      s.checkpointAt(x - 170, gy);
    });
    s.spawn = { x: 40, y: gy - 20 };
    s.cameras.main.setBounds(0, 0, s.worldW, s.worldH);
    s.finishAt(3500, gy);
  }

  // Extra building blocks used by single levels.
  LevelScene.prototype.ghostAt = function (x, y, range) {
    var g = this.hazards.create(x, y, 'ghost');
    g.body.setSize(10, 10);
    g.setAlpha(0.92);
    var b = this.label(x, y - 9, 'send me your\nsecret key', '#1f1b2e', '#fffdf5').setFontSize(7);
    if (!REDUCED) {
      this.tweens.add({ targets: [g, b], x: '-=' + range, duration: 1600 + range * 10, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: [g, b], y: '-=10', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  };
  LevelScene.prototype.swapBlock = function (x, y, from, to) {
    var s = this;
    var img = this.add.image(x, y, 'swap').setOrigin(0, 0);
    var z = this.add.zone(x, y, 16, 16).setOrigin(0, 0);
    this.solids.add(z); z.body.updateFromGameObject();
    this.label(x + 8, y - 2, from + ' ⇄ ' + to, '#1f1b2e', '#fffdf5').setFontSize(7);
    z.onTouch = function (p) {
      if (!(p.body.touching.up || p.body.blocked.up)) return;
      if (s.currency === from) {
        s.setCurrency(to);
        s.toast('Swapped ' + from + ' to ' + to);
        sound('cash');
        if (!REDUCED) s.tweens.add({ targets: img, y: y - 4, duration: 80, yoyo: true });
      }
    };
  };
  LevelScene.prototype.setCurrency = function (c, quiet) {
    this.currency = c;
    if (this.crateText) this.crateText.setText(c);
    if (this.crate) this.crate.setFillStyle(c === 'XRP' ? 0x8fd0ff : (c === 'EUR' ? C.mint : C.yellow));
  };
  LevelScene.prototype.gate = function (x, need) {
    var s = this;
    var z = this.wall(x, GY - 72, 14, 72, C.coral, need + ' only');
    z.allow = function () { return s.currency !== need; };
    z.onTouch = function () {
      if (s.time.now > (s.gateMsg || 0)) { s.gateMsg = s.time.now + 1500; s.toast('Only ' + need + ' can pass here.'); }
    };
    this.updaters.push(function () { z.art[0].setAlpha(s.currency === need ? 0.25 : 1); });
  };
  LevelScene.prototype.mover = function (x, y, range, speed, startLeft) {
    var m = this.movers.create(x + (startLeft ? range : 0), y, 'plank').setOrigin(0, 0);
    m.body.setSize(48, 8);
    m.min = x; m.max = x + range;
    m.setVelocityX(startLeft ? -speed : speed);
    m.speed = speed;
    this.updaters.push(function () {
      if (m.x <= m.min) m.setVelocityX(m.speed);
      else if (m.x >= m.max) m.setVelocityX(-m.speed);
    });
    return m;
  };
  LevelScene.prototype.pricePlat = function (x, y, n) {
    var p = this.movers.create(x, y, 'price').setOrigin(0, 0);
    p.body.setSize(48, 8);
    p.offset = (n * 1270) % 3800;
    p.green = null;
    p.tag = this.label(x + 24, y - 2, '', '#1d6b33', '#fffdf5').setFontSize(7).setOrigin(0.5, 1);
    this.prices.push(p);
  };
  LevelScene.prototype.ropeAt = function (x, top, bottom, fake) {
    var art = [];
    art.push(this.add.tileSprite(x, top + 10, 3, bottom - top - 10, 'rope').setOrigin(0.5, 0));
    art.push(this.add.rectangle(x, top + 6, 14, 6, C.ink).setOrigin(0.5, 0.5));
    // The issuer badge on the hook.
    art.push(this.add.circle(x, top - 4, 6, fake ? C.coral : C.mint).setStrokeStyle(1.5, C.ink));
    art.push(this.label(x, top + 1, fake ? '?' : '✓', '#1f1b2e').setFontSize(8));
    art.push(this.label(x, top - 11, fake ? 'USD.Bank\nissuer ???' : 'USD.Bank\nissuer checked', '#1f1b2e', '#fffdf5').setFontSize(6));
    this.ropes.push({ x: x, top: top, bottom: bottom, fake: fake, art: art, broken: false });
  };
  LevelScene.prototype.checkpointAt = function (x, gy) {
    var f = this.add.image(x, gy, 'flag').setOrigin(0.5, 1);
    this.checkpoints.push({ x: x, img: f, done: false, extra: {}, gy: gy });
  };
  LevelScene.prototype.finishAt = function (x, gy) {
    this.finishX = x;
    this.add.rectangle(x, gy, 4, 70, C.ink).setOrigin(0.5, 1);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) this.add.rectangle(x + 2 + j * 6, gy - 70 + i * 6, 6, 6, (i + j) % 2 ? C.ink : C.white).setOrigin(0, 0);
    this.label(x + 2, gy - 72, 'Settled in 5 seconds', '#1f1b2e', '#ffd93d');
  };
  LevelScene.prototype.bot = function (x, y, range) {
    var b = this.hazards.create(x, y, 'bot');
    this.tweens.add({ targets: b, x: x + range, duration: 1400 + range * 6, yoyo: true, repeat: -1 });
    return b;
  };
  LevelScene.prototype.fomoBrick = function () {
    var s = this;
    var view = this.cameras.main.worldView;
    var x = Math.max(20, Math.min(this.worldW - 300, view.x + 20 + Math.random() * (view.width - 40)));
    if (x > 1220) return;
    var warn = this.add.rectangle(x, GY - 1, 14, 3, C.coral).setOrigin(0.5, 1);
    var t = this.label(x, 44, 'FOMO', '#b3261e').setFontSize(7);
    this.time.delayedCall(650, function () {
      warn.destroy(); t.destroy();
      var b = s.hazards.create(x, 36, 'brick');
      b.setVelocityY(230);
      s.time.delayedCall(1400, function () { if (b.active) b.destroy(); });
    });
  };
  LevelScene.prototype.throwRug = function () {
    var r = this.physics.add.image(this.kraken.x - 30, this.kraken.y - 20, 'rug');
    r.setVelocity(-120 - Math.random() * 110, -190 - Math.random() * 60);
    r.setAngularVelocity(-200);
    var s = this;
    this.physics.add.overlap(this.player, r, function () { if (r.active) { r.destroy(); s.hurt(); } });
    this.time.delayedCall(3500, function () { if (r.active) r.destroy(); });
  };
  LevelScene.prototype.elapsed = function () {
    return this.levelStart ? this.time.now - this.levelStart - this.pausedTotal : 0;
  };


  // =====================================================================
  // Page: start screen, overlays, HUD, touch buttons
  // =====================================================================
  var touch = { left: false, right: false, jump: false };

  function hud(s) {
    if (!ui.hud || !run) return;
    var hearts = '';
    for (var i = 0; i < 3; i++) hearts += '<span class="ld-heart' + (i < s.lives ? '' : ' is-empty') + '" aria-hidden="true">♥</span>';
    var total = run.timed && run.started ? Date.now() - run.started : s.elapsed();
    var special = typeof s.special === 'function' ? s.special() : '';
    ui.hud.innerHTML =
      '<span class="ld-hud-lives" aria-label="' + s.lives + ' lives left">' + hearts + '</span>' +
      '<span>🪙 ' + run.coins + '</span>' +
      '<span class="ld-hud-name">' + esc(s.def.name) + '</span>' +
      (special ? '<span class="ld-hud-special">' + esc(special) + '</span>' : '') +
      '<span class="ld-hud-time">' + (run.timed ? '⏱ ' : '') + fmt(total) + '</span>';
  }

  function overlay(html) {
    ui.overlay.innerHTML = html;
    ui.overlay.hidden = false;
    var b = ui.overlay.querySelector('button, a');
    if (b) b.focus({ preventScroll: true });
  }
  function closeOverlay() { ui.overlay.hidden = true; ui.overlay.innerHTML = ''; }

  function freeze(s) {
    s.frozen = true;
    s.physics.world.pause();
    s.time.paused = true;
    s.tweens.pauseAll();
    s.pausedAt = s.levelStart ? s.time.now : 0;
  }
  function unfreeze(s) {
    s.physics.world.resume();
    s.time.paused = false;
    s.tweens.resumeAll();
    if (s.levelStart && s.pausedAt) s.pausedTotal += s.time.now - s.pausedAt;
    s.pausedAt = 0;
    s.frozen = false;
    s.jumpWas = true; // a held key from the overlay is not a jump
    if (ui.stage) ui.stage.focus({ preventScroll: true });
  }

  function current() { return game && game.scene.getScene('level'); }

  function showLesson(s) {
    freeze(s);
    var def = s.def;
    var startLevel = function () {
      closeOverlay();
      unfreeze(s);
      if (!s.levelStart) s.levelStart = s.time.now;
    };
    if (run.lessons === false || s.noLesson) { startLevel(); return; }
    overlay('<div class="ld-card">' +
      '<p class="ld-kicker">' + (def.boss ? 'Boss' : 'Level ' + (s.index + 1) + ' of 6') + '</p>' +
      '<h2 class="ld-title">' + esc(def.name) + '</h2>' +
      '<p>' + esc(def.lesson[0]) + '</p><p>' + esc(def.lesson[1]) + '</p>' +
      '<div class="btn-row"><button type="button" class="btn btn--ink" data-ld="go">Play</button>' +
      '<button type="button" class="btn" data-ld="skip">Skip lesson cards</button></div></div>');
    ui.overlay.querySelector('[data-ld="go"]').onclick = startLevel;
    ui.overlay.querySelector('[data-ld="skip"]').onclick = function () { run.lessons = false; save({ noLessons: true }); startLevel(); };
  }

  function question(q, onDone, extra) {
    var m = mix(q);
    overlay('<div class="ld-card" role="dialog" aria-label="Question">' + (extra || '') +
      '<p class="ld-q">' + esc(m.q) + '</p><div class="ld-options">' +
      m.options.map(function (o, i) { return '<button type="button" class="btn ld-opt" data-i="' + i + '"><span class="ld-key">' + (i + 1) + '</span>' + esc(o) + '</button>'; }).join('') +
      '</div><p class="ld-feedback" aria-live="polite"></p></div>');
    var answered = false;
    var pick = function (i) {
      if (answered) return;
      answered = true;
      document.removeEventListener('keydown', keys);
      var right = i === m.answer;
      ui.overlay.querySelectorAll('.ld-opt').forEach(function (b, j) {
        b.disabled = true;
        if (j === m.answer) b.classList.add('is-right');
        else if (j === i) b.classList.add('is-wrong');
      });
      sound(right ? 'ding' : 'buzz');
      var fb = ui.overlay.querySelector('.ld-feedback');
      fb.innerHTML = '<strong>' + (right ? 'Correct!' : 'Not quite.') + '</strong> ' + esc(m.explain || '') +
        '<br><button type="button" class="btn btn--ink" data-ld="next">Continue</button>';
      var next = fb.querySelector('[data-ld="next"]');
      next.focus({ preventScroll: true });
      next.onclick = function () { onDone(right); };
    };
    var keys = function (e) { var n = parseInt(e.key, 10); if (n >= 1 && n <= m.options.length) pick(n - 1); };
    document.addEventListener('keydown', keys);
    ui.overlay.querySelectorAll('.ld-opt').forEach(function (b) { b.onclick = function () { pick(+b.getAttribute('data-i')); }; });
  }

  function finishLevel(s) {
    freeze(s);
    sound('cash');
    var took = s.elapsed();
    var head = '<p class="ld-kicker">✓ Settled in 5 seconds</p><h2 class="ld-title">' + esc(s.def.name) + ' cleared</h2>' +
      '<p class="small-print">Level time ' + fmt(took) + '. One question before the next level:</p>';
    question(s.def.quiz, function (right) {
      if (right) run.coins += 5;
      recordLevel(s.index + 1);
      closeOverlay();
      goLevel(s.index + 1);
    }, head);
  }

  function askBoss(s) {
    freeze(s);
    var q = s.pool[s.asked = ((s.asked || 0) + 1) % s.pool.length];
    question(q, function (right) {
      closeOverlay();
      unfreeze(s);
      if (right) bossHit(s); else bossStrike(s);
    }, '<p class="ld-kicker">The Rug Kraken asks…</p>');
  }

  function bossHit(s) {
    var p = s.player, k = s.kraken;
    var beam = s.add.line(0, 0, p.x, p.y, k.x - 20, k.y, C.yellow).setOrigin(0, 0).setLineWidth(3).setDepth(15);
    s.time.delayedCall(250, function () { beam.destroy(); });
    k.setTint(C.coral);
    s.time.delayedCall(200, function () { k.clearTint(); });
    if (!REDUCED) s.cameras.main.shake(120, 0.008);
    s.hp -= 1;
    hud(s);
    if (s.hp <= 0) {
      s.frozen = true;
      s.tweens.add({ targets: k, y: VH + 80, angle: 12, duration: 1400, onComplete: function () { victory(); } });
      s.toast('The Rug Kraken sinks!');
    }
  }

  function bossStrike(s) {
    var x = s.player.x;
    var warn = s.add.rectangle(x, 30, 26, GY - 30, C.coral, 0.25).setOrigin(0.5, 0).setDepth(2);
    s.time.delayedCall(900, function () {
      warn.destroy();
      var arm = s.add.rectangle(x, 20, 22, GY - 20, 0x8a5cd6).setOrigin(0.5, 0).setStrokeStyle(2, C.ink).setDepth(14);
      var p = s.player;
      if (Math.abs(p.x - x) < 17) s.hurt();
      s.time.delayedCall(450, function () { arm.destroy(); });
    });
    s.toast('Wrong! The Kraken strikes. Move!');
  }

  function outOfLives(s) {
    freeze(s);
    overlay('<div class="ld-card"><h2 class="ld-title">Out of lives</h2>' +
      '<p>No coins lost from your wallet. Try ' + esc(s.def.name) + ' again with 3 fresh lives.</p>' +
      (run.timed ? '<p class="small-print">Your run clock keeps going.</p>' : '') +
      '<div class="btn-row"><button type="button" class="btn btn--ink" data-ld="retry">Try again</button>' +
      '<button type="button" class="btn" data-ld="quit">Quit to menu</button></div></div>');
    ui.overlay.querySelector('[data-ld="retry"]').onclick = function () { closeOverlay(); goLevel(s.index, true); };
    ui.overlay.querySelector('[data-ld="quit"]').onclick = quit;
  }

  var paused = false;
  function togglePause(force) {
    var s = current();
    if (!s || (s.frozen && !paused)) return;
    if (paused && force !== true) {
      paused = false; closeOverlay(); unfreeze(s); return;
    }
    if (paused) return;
    paused = true;
    freeze(s);
    overlay('<div class="ld-card"><h2 class="ld-title">Paused</h2><div class="btn-row">' +
      '<button type="button" class="btn btn--ink" data-ld="resume">Resume</button>' +
      '<button type="button" class="btn" data-ld="quit">Quit to menu</button></div></div>');
    ui.overlay.querySelector('[data-ld="resume"]').onclick = function () { togglePause(); };
    ui.overlay.querySelector('[data-ld="quit"]').onclick = quit;
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && current() && !paused) togglePause(true); });

  function goLevel(i, retry) {
    if (i >= LEVELS.length) { victory(); return; }
    run.level = i;
    current().scene.restart({ index: i, noLesson: !!retry });
  }

  // ---------- Building the page ----------
  function startGame(index, timed) {
    run = { timed: timed, level: index, coins: 0, started: 0, runId: null, lessons: !load().noLessons };
    paused = false;
    app.innerHTML =
      '<section class="ld-play stack stack--tight">' +
      '<div class="ld-stage" id="ld-stage" tabindex="-1">' +
      '<div class="ld-hud" aria-live="off"></div>' +
      '<div id="ld-canvas" class="ld-canvas"></div>' +
      '<div class="ld-overlay" hidden></div>' +
      '</div>' +
      '<div class="ld-pad" aria-label="Touch controls">' +
      '<button type="button" class="ld-btn" data-touch="left" aria-label="Move left">◀</button>' +
      '<button type="button" class="ld-btn" data-touch="right" aria-label="Move right">▶</button>' +
      '<button type="button" class="ld-btn ld-btn--jump" data-touch="jump" aria-label="Jump">Jump</button>' +
      '</div>' +
      '<p class="small-print ld-help">Arrows or WASD to move, Space to jump, P to pause. On a rope: hold up or jump to climb.</p>' +
      '<div class="btn-row"><button type="button" class="btn" data-ld="pause">Pause</button><button type="button" class="btn" data-ld="menu">Quit to menu</button></div>' +
      '</section>';
    ui.stage = app.querySelector('.ld-stage');
    ui.hud = app.querySelector('.ld-hud');
    ui.overlay = app.querySelector('.ld-overlay');
    app.querySelector('[data-ld="pause"]').onclick = function () { togglePause(); };
    app.querySelector('[data-ld="menu"]').onclick = quit;
    app.querySelectorAll('[data-touch]').forEach(function (b) {
      var k = b.getAttribute('data-touch');
      var on = function (e) { e.preventDefault(); touch[k] = true; b.classList.add('is-down'); };
      var off = function (e) { e.preventDefault(); touch[k] = false; b.classList.remove('is-down'); };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });

    if (game) { game.destroy(true); game = null; }
    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'ld-canvas',
      width: VW * 2,
      height: VH * 2,
      pixelArt: true,
      backgroundColor: '#fff8e1',
      physics: { default: 'arcade', arcade: { gravity: { y: GRAVITY } } },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
      audio: { noAudio: true },
      banner: false,
      scene: [],
    });
    game.scene.add('level', LevelScene, true, { index: index });

    if (timed) {
      run.started = Date.now();
      if (auth()) rpc('ledger_dash_start').then(function (id) { run.runId = id; }).catch(function () { run.runId = null; });
    }
    ui.stage.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
  }

  function quit() {
    if (game) { game.destroy(true); game = null; }
    run = null;
    paused = false;
    menu();
  }

  function victory() {
    var r = run;
    if (!r) return;
    var took = r.timed ? Date.now() - r.started : 0;
    if (game) { game.destroy(true); game = null; }
    recordLevel(7);
    save({ beaten: true, bestLocal: r.timed ? Math.min(load().bestLocal || Infinity, took) : load().bestLocal });
    app.innerHTML = '<section class="card card--yellow stack stack--tight ld-win">' +
      '<p class="ld-kicker">The Rug Kraken is gone</p><h2 class="title-lg">You beat Ledger Dash!</h2>' +
      '<p class="text">Coins picked up: ' + r.coins + (r.timed ? '. Full run: <strong>' + fmt(took) + '</strong> (your browser\'s clock).' : '. Practice run, not timed.') + '</p>' +
      '<p class="small-print ld-run-note">' + (r.timed ? (auth() ? 'Saving your time…' : 'Log in to put full runs on the leaderboard.') : 'Start a full run from level 1 to get on the leaderboard.') + '</p>' +
      '<div class="btn-row"><button type="button" class="btn btn--ink" data-ld="menu">Back to menu</button></div>' +
      '</section>' +
      (window.GameQuiz ? GameQuiz.cta(TOY) : '') +
      rewardCard();
    var el = app.querySelector('.ld-win h2');
    if (site.coins && site.coins.award) site.coins.award('finish', TOY, 'Finished Ledger Dash', el);
    app.querySelector('[data-ld="menu"]').onclick = menu;
    wireReward();
    if (r.timed && r.runId && auth()) {
      rpc('ledger_dash_finish', { p_run: r.runId }).then(function (d) {
        var n = app.querySelector('.ld-run-note');
        if (n) n.textContent = 'Official time (timed by our server): ' + fmt(d.ms) + '. Your best: ' + fmt(d.best) + '.';
      }).catch(function (e) {
        var n = app.querySelector('.ld-run-note');
        if (n) n.textContent = e.message;
      });
    }
    run = null;
    window.scrollTo(0, 0);
  }

  // ---------- Champion reward ----------
  function hasCert() {
    try { return !!(window.Web3Progress && Web3Progress.load(localStorage).certificates[TOY]); } catch (e) { return false; }
  }
  function rewardCard() {
    var s = load();
    if (s.claimed) return '<section class="card stack stack--tight"><h2 class="title-md">🏆 Ledger Dash Champion</h2><p class="text">Badge earned. Your free Pro month was added to your account.</p></section>';
    return '<section class="card stack stack--tight ld-reward"><h2 class="title-md">🏆 Champion reward</h2>' +
      '<p class="text">Beat the Rug Kraken and pass the certificate quiz to get the <strong>Ledger Dash Champion</strong> badge and <strong>1 month of Pro</strong> (once per account).</p>' +
      '<div class="btn-row"><button type="button" class="btn btn--ink" data-ld="claim">Claim my reward</button></div>' +
      '<p class="small-print ld-claim-msg" aria-live="polite"></p></section>';
  }
  function wireReward() {
    var b = app.querySelector('[data-ld="claim"]');
    if (!b) return;
    var msg = app.querySelector('.ld-claim-msg');
    b.onclick = function () {
      if (!window.Web3Auth || !window.Web3Auth.client) { msg.textContent = 'Accounts are not switched on yet.'; return; }
      if (!auth()) { msg.textContent = 'Log in first, then claim.'; if (window.Web3Auth.open) window.Web3Auth.open(); return; }
      if (load().beaten !== true) { msg.textContent = 'Beat the Rug Kraken first.'; return; }
      if (!hasCert()) { msg.textContent = 'Pass the certificate quiz first.'; return; }
      b.disabled = true;
      msg.textContent = 'Checking…';
      rpc('ledger_dash_claim').then(function (d) {
        save({ claimed: true });
        msg.textContent = d.already ? 'You already have this reward. Badge kept.' : 'Done! Badge added and 1 month of Pro added. Enjoy.';
        if (window.Web3Pro && Web3Pro.refresh) Web3Pro.refresh();
      }).catch(function (e) { b.disabled = false; msg.textContent = e.message; });
    };
  }

  // ---------- Leaderboard ----------
  function board(el) {
    var draw = function () {
      if (!window.Web3Auth || !window.Web3Auth.client) { el.innerHTML = '<p class="small-print">The leaderboard appears when accounts are switched on.</p>'; return; }
      rpc('ledger_dash_board', { p_limit: 10 }).then(function (rows) {
        if (!rows || !rows.length) { el.innerHTML = '<p class="small-print">No full runs yet. Be the first!</p>'; return; }
        el.innerHTML = '<ol class="ld-board">' + rows.map(function (r, i) {
          return '<li class="' + (r.is_me ? 'is-me' : '') + '"><span class="ld-rank">' + (i + 1) + '</span><span class="ld-name">' + esc(r.display_name) +
            (r.champion ? ' <span class="ld-badge" title="Ledger Dash Champion">🏆</span>' : '') + '</span><span class="ld-time">' + fmt(r.best_ms) + '</span></li>';
        }).join('') + '</ol>';
      }).catch(function () { el.innerHTML = '<p class="small-print">The leaderboard could not load right now.</p>'; });
    };
    if (window.Web3Auth) draw(); else document.addEventListener('web3auth:ready', draw, { once: true });
    setTimeout(function () { if (!window.Web3Auth) draw(); }, 4000);
  }

  // ---------- Start screen ----------
  var NAMES = LEVELS.map(function (l, i) { return (l.boss ? 'Boss: ' : (i + 1) + '. ') + l.name; });

  function menu() {
    var done = levelsDone();
    var s = load();
    app.innerHTML =
      '<section class="card stack stack--tight ld-menu">' +
      '<div class="ld-hero"><canvas class="ld-hero-art" width="96" height="84" aria-hidden="true"></canvas>' +
      '<div><h1 class="title-lg">Ledger Dash</h1><p class="text">Run, jump and learn how payments move on the XRP Ledger. 6 levels and a boss, about 10 minutes.</p></div></div>' +
      '<div class="btn-row"><button type="button" class="btn btn--ink" data-ld="run">' + (s.beaten ? 'Start a full run' : 'Play') + '</button>' +
      (done > 0 ? '<button type="button" class="btn" data-ld="pick">Level select</button>' : '') + '</div>' +
      '<p class="small-print">A full run from level 1 is timed for the leaderboard. Log in to save your progress. 3 lives per level, with checkpoints.</p>' +
      '<label class="small-print ld-check"><input type="checkbox" data-ld="lessons"' + (s.noLessons ? '' : ' checked') + '> Show the short lesson card before each level</label>' +
      '<div class="ld-levels" hidden>' + NAMES.map(function (n, i) {
        var open = i <= done;
        return '<button type="button" class="btn ld-level" data-level="' + i + '"' + (open ? '' : ' disabled') + '>' + (open ? '' : '🔒 ') + esc(n) + (i < done ? ' ✓' : '') + '</button>';
      }).join('') + '<p class="small-print">Practice runs are not timed.</p></div>' +
      '</section>' +
      '<section class="card stack stack--tight"><h2 class="title-md">⏱ Fastest full runs</h2><div class="ld-board-wrap"><p class="small-print">Loading…</p></div>' +
      '<p class="small-print">Times are measured by our server from level 1 to the Kraken.</p></section>' +
      (s.beaten || hasCert() ? (window.GameQuiz ? GameQuiz.cta(TOY) : '') + rewardCard() : '') +
      '<section class="card stack stack--tight"><h2 class="title-md">How to play</h2><ul class="text ld-list">' +
      '<li>Desktop: arrows or WASD to move, Space to jump, P to pause.</li>' +
      '<li>Phone: the ◀ ▶ and Jump buttons under the game.</li>' +
      '<li>Collect coins, touch flags to save a checkpoint, reach the "Settled in 5 seconds" finish line.</li>' +
      '<li>Each level ends with one question. Beat the Rug Kraken by answering right.</li></ul></section>';
    drawHero(app.querySelector('.ld-hero-art'));
    app.querySelector('[data-ld="run"]').onclick = function () { startGame(0, true); };
    var pick = app.querySelector('[data-ld="pick"]');
    if (pick) pick.onclick = function () { var l = app.querySelector('.ld-levels'); l.hidden = !l.hidden; };
    app.querySelectorAll('[data-level]').forEach(function (b) { b.onclick = function () { startGame(+b.getAttribute('data-level'), false); }; });
    app.querySelector('[data-ld="lessons"]').onchange = function (e) { save({ noLessons: !e.target.checked }); };
    board(app.querySelector('.ld-board-wrap'));
    wireReward();
  }

  // The glowing drop on the start screen, drawn as pixels.
  function drawHero(cv) {
    if (!cv || !cv.getContext) return;
    var g = cv.getContext('2d');
    var rows = ['.....kk.....', '....kLBk....', '....kLBk....', '...kLBBBk...', '...kLWBBk...', '..kLWBBBBk..', '..kBWBBBBk..', '.kBBBBBBBBk.', '.kBBkBBkBBk.', '.kBBkBBkBBk.', '.kBBBBBBBBk.', '..kBBkkBBk..', '...kbbbbk...', '....kkkk....'];
    var pal = { k: '#1f1b2e', b: '#1f5fa8', B: '#4d9de0', L: '#8fd0ff', W: '#ffffff' };
    g.fillStyle = 'rgba(143,208,255,.35)';
    g.beginPath(); g.arc(48, 44, 40, 0, Math.PI * 2); g.fill();
    for (var y = 0; y < rows.length; y++) for (var x = 0; x < 12; x++) {
      var c = pal[rows[y][x]];
      if (c) { g.fillStyle = c; g.fillRect(12 + x * 6, 2 + y * 6, 6, 6); }
    }
  }

  // Logged in: pick up saved progress, then redraw the menu if it is showing.
  function onLogin() {
    pullProgress().then(function () { if (!run && app.querySelector('.ld-menu')) menu(); });
  }
  if (window.Web3Auth) window.Web3Auth.onChange(function (u) { if (u) onLogin(); });
  else document.addEventListener('web3auth:ready', function () { window.Web3Auth.onChange(function (u) { if (u) onLogin(); }); }, { once: true });

  // Opened with #quiz or #certificate: js/game-quiz.js takes over.
  menu();

  // For tests.
  window.LedgerDash = { LEVELS: LEVELS, BOSS_QUESTIONS: BOSS_QUESTIONS, start: startGame, fmt: fmt, scene: current };
})();
