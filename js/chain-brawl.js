/* Chain Brawl (chain-brawl/). Paint armies on a world map and watch them
   fight for land. Built-in armies come from data/chain-brawl.json; players
   can make their own army, play it at once, and invite friends with a link.
   Official armies (checked by us) show in the public roster, ranked by
   recruits. Game numbers are for fun, not a rating of any chain.
   No wallet, no real coins. Coins are site points with no cash value. */
(function () {
  'use strict';

  var site = window.WEB3TOYS || {};
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TOY = 'chain-brawl';
  var STORE = 'web3toys.chainBrawl';
  var INK = '#1F1B2E';
  var ROUND_SECONDS = 120;
  var WIN_SHARE = 0.6;
  var MAX_UNITS = 440;
  var TEAM_UNITS = 150;
  var PAINT_REACH = 3;

  // ---------- Unit types (game balance, for fun) ----------
  var STYLES = {
    swarm: { label: 'Swarm', line: 'Many small, cheap units. Fires missiles from far away.', hp: 13, speed: 2.6, dmg: 3, range: 0.75, cd: 0.6, size: 0.3, fee: 2, claim: 1.6 },
    golem: { label: 'Golem', line: 'Slow and huge. Heals and stomps every few seconds.', hp: 60, speed: 0.8, dmg: 9, range: 0.95, cd: 1.1, size: 0.55, fee: 8, claim: 0.7 },
    mage: { label: 'Mage', line: 'Shoots from range and calls small helpers.', hp: 20, speed: 1.4, dmg: 4, range: 3.5, cd: 1.0, size: 0.38, fee: 5, claim: 1.0 },
    speedster: { label: 'Speedster', line: 'Very fast and very cheap, but fragile.', hp: 7, speed: 4.0, dmg: 2, range: 0.75, cd: 0.4, size: 0.28, fee: 1.5, claim: 1.3 }
  };
  var STAT_NAMES = ['Speed', 'Toughness', 'Power', 'Range'];
  var POINTS = 12;
  var PALETTE = ['#FF6B6B', '#FFD93D', '#FF8FC7', '#2EC4B6', '#3D3750', '#C8F25C'];
  var PALETTE_NAMES = ['Coral', 'Yellow', 'Pink', 'Teal', 'Night', 'Lime'];

  var BUILT_IN = [
    { id: 'xrp', name: 'XRP Army', short: 'XRP', color: '#4D9DE0', style: 'swarm' },
    { id: 'btc', name: 'Bitcoin Army', short: 'BTC', color: '#FF9F1C', style: 'golem' },
    { id: 'eth', name: 'Ethereum Army', short: 'ETH', color: '#A98BFF', style: 'mage' },
    { id: 'sol', name: 'Solana Army', short: 'SOL', color: '#6BCB77', style: 'speedster' }
  ];
  var facts = {};

  // ---------- Small helpers ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function sound(name) { if (site.sound && site.sound.play) site.sound.play(name); }
  var lastSound = 0;
  function soundSoft(name) { var t = performance.now(); if (t - lastSound > 140) { lastSound = t; sound(name); } }

  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  function save(patch) {
    var s = load();
    for (var k in patch) s[k] = patch[k];
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  function myArmies() { return (load().armies || []).filter(validArmy); }

  function auth() { return window.Web3Auth && window.Web3Auth.user && window.Web3Auth.user() ? window.Web3Auth : null; }
  function rpc(name, args) {
    var a = window.Web3Auth;
    if (!a || !a.client) return Promise.reject(new Error('Accounts are not switched on yet.'));
    return a.client.rpc(name, args || {}).then(function (r) { if (r.error) throw new Error(r.error.message); return r.data; });
  }

  // ---------- Player-made armies: names, checks, invite codes ----------
  var BAD = /(seed|phrase|mnemonic|private|secret|passw|wallet|send|airdrop|claim|giveaway|free|bonus|reward|http|www|\.com|\.io|\.xyz|t\.me|dm me|admin|support|official|web3 ?toys|fuck|shit|bitch|cunt|nigg|fag|nazi|hitler|porn|sex|rape|kill)/i;
  function cleanName(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function nameProblem(s) {
    s = cleanName(s);
    if (s.length < 2) return 'Give your army a name (2 to 16 letters).';
    if (s.length > 16) return 'Keep the name to 16 letters or fewer.';
    if (!/^[A-Za-z0-9 '\-]+$/.test(s)) return 'Use letters, numbers, spaces, dashes or apostrophes only.';
    if (BAD.test(s)) return 'Please pick another name.';
    return '';
  }
  function validArmy(a) {
    if (!a || typeof a !== 'object') return false;
    if (nameProblem(a.name)) return false;
    if (PALETTE.indexOf(a.color) < 0) return false;
    if (!STYLES[a.style]) return false;
    if (!Array.isArray(a.points) || a.points.length !== 4) return false;
    var sum = 0;
    for (var i = 0; i < 4; i++) { var p = a.points[i]; if (p !== (p | 0) || p < 1 || p > 5) return false; sum += p; }
    return sum <= POINTS;
  }
  function b64(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  function encodeArmy(a) { return b64(JSON.stringify({ n: cleanName(a.name), c: PALETTE.indexOf(a.color), s: a.style, p: a.points })); }
  function decodeArmy(code) {
    try {
      if (!code || code.length > 200) return null;
      var o = JSON.parse(unb64(code));
      var a = { name: cleanName(o.n), color: PALETTE[o.c], style: o.s, points: o.p, custom: true };
      return validArmy(a) ? a : null;
    } catch (e) { return null; }
  }
  function armyKey(a) { return 'c:' + encodeArmy(a); }
  function inviteUrl(a) {
    var u = location.origin + location.pathname.replace(/index\.html$/, '') + '?army=' + encodeArmy(a);
    if (a.slug) u += '&join=' + encodeURIComponent(a.slug);
    return u;
  }

  // An army definition (built-in or player-made) becomes a team.
  function makeTeam(def, opts) {
    var st = STYLES[def.style];
    var pts = def.points || [3, 3, 3, 3];
    var m = function (p) { return 1 + (p - 3) * 0.2; };
    return {
      key: def.custom ? armyKey(def) : def.id,
      def: def,
      name: def.name,
      short: def.short || (def.name.length > 9 ? def.name.split(' ')[0].slice(0, 9) : def.name),
      color: def.color,
      style: def.style,
      hp: st.hp * m(pts[1]),
      speed: st.speed * m(pts[0]),
      dmg: st.dmg * m(pts[2]),
      range: def.style === 'mage' ? st.range * m(pts[3]) : st.range + (pts[3] - 3) * 0.12,
      reach: m(pts[3]),
      cd: st.cd,
      size: st.size,
      fee: st.fee,
      claim: st.claim,
      budget: opts.budget,
      max: opts.max,
      refill: opts.refill,
      ai: !!opts.ai,
      feeMul: 1, speedMul: 1, claimMul: 1, buffT: 0,
      blockT: rand(6, 9),
      aiT: rand(0.5, 1.5),
      units: 0, tiles: 0, owned: [], out: false
    };
  }

  // ---------- World ----------
  var G = null; // the current battle
  var canvas, ctx, stage, overlay, ticker, scoreBar, timerEl, trayEl, hintEl, modeBtns;
  var mapLayer = null;
  var view = { w: 0, h: 0, cell: 0, dpr: 1 };
  var mode = 'conquest';
  var playerDef = BUILT_IN[0];
  var selected = 0; // team index painted by the player
  var invited = null; // { army, slug, official }

  function gridSize() {
    var w = stage ? stage.clientWidth : 800;
    return w < 620 ? { cols: 22, rows: 28 } : { cols: 44, rows: 25 };
  }

  function makeLand(cols, rows) {
    var field = new Float32Array(cols * rows);
    var blobs = [];
    var n = 6 + Math.floor(Math.random() * 4);
    for (var b = 0; b < n; b++) {
      blobs.push({ x: rand(0.12, 0.88) * cols, y: rand(0.15, 0.85) * rows, r: rand(0.16, 0.3) * Math.min(cols, rows) * (1 + Math.random() * 0.6) });
    }
    // four corners always get some land, so every army has a home
    [[0.14, 0.18], [0.86, 0.18], [0.14, 0.82], [0.86, 0.82]].forEach(function (c) { blobs.push({ x: c[0] * cols, y: c[1] * rows, r: Math.min(cols, rows) * 0.2 }); });
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var f = 0;
      for (var i = 0; i < blobs.length; i++) {
        var dx = (x + 0.5 - blobs[i].x) / blobs[i].r, dy = (y + 0.5 - blobs[i].y) / blobs[i].r;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < 1) f += (1 - d) * (1 - d);
      }
      f += (Math.sin(x * 1.7 + blobs[0].x) + Math.cos(y * 1.3 + blobs[1].y)) * 0.05;
      if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) f -= 9;
      field[y * cols + x] = f;
    }
    // pick the threshold that makes about 58% land
    var sorted = Array.prototype.slice.call(field).sort(function (a, b) { return b - a; });
    var cut = sorted[Math.floor(cols * rows * 0.58)];
    var land = new Uint8Array(cols * rows);
    for (var k = 0; k < land.length; k++) land[k] = field[k] > cut ? 1 : 0;
    for (var pass = 0; pass < 2; pass++) {
      var next = land.slice();
      for (var yy = 1; yy < rows - 1; yy++) for (var xx = 1; xx < cols - 1; xx++) {
        var n8 = 0;
        for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) if (ox || oy) n8 += land[(yy + oy) * cols + xx + ox];
        var i0 = yy * cols + xx;
        if (land[i0] && n8 <= 2) next[i0] = 0;
        else if (!land[i0] && n8 >= 6) next[i0] = 1;
      }
      land = next;
    }
    return land;
  }

  function newBattle(m) {
    mode = m || mode;
    var gs = gridSize();
    var cols = gs.cols, rows = gs.rows;
    var land = makeLand(cols, rows);
    var landCount = 0;
    for (var i = 0; i < land.length; i++) landCount += land[i];
    G = {
      cols: cols, rows: rows, land: land, landCount: landCount,
      owner: new Int8Array(cols * rows).fill(-1),
      prog: new Float32Array(cols * rows),
      progTeam: new Int8Array(cols * rows).fill(-1),
      near: new Uint8Array(cols * rows),
      teams: [], units: [], shots: [], fx: [], texts: [],
      time: 0, left: ROUND_SECONDS, running: mode === 'sandbox', over: false,
      eventT: rand(12, 18), recountT: 0, firstClash: false,
      buckets: null
    };
    if (mode === 'conquest') {
      var others = BUILT_IN.filter(function (d) { return d.id !== playerDef.id; });
      if (playerDef.custom) others = others.sort(function () { return Math.random() - 0.5; });
      others = others.slice(0, 3);
      G.teams.push(makeTeam(playerDef, { budget: 80, max: 120, refill: 15 }));
      others.forEach(function (d) { G.teams.push(makeTeam(d, { budget: 40, max: 100, refill: 7.5, ai: true })); });
      selected = 0;
    } else {
      var defs = BUILT_IN.slice();
      myArmies().forEach(function (a) { defs.push(a); });
      if (invited && !defs.some(function (d) { return d.custom && armyKey(d) === armyKey(invited.army); })) defs.push(invited.army);
      defs.forEach(function (d) { G.teams.push(makeTeam(d, { budget: 100, max: 100, refill: 30 })); });
      selected = clamp(selected, 0, G.teams.length - 1);
    }
    if (mode === 'conquest') {
      var corners = [[0.12, 0.16], [0.88, 0.84], [0.88, 0.16], [0.12, 0.84]];
      G.teams.forEach(function (t, ti) {
        var c = corners[ti];
        var home = nearestLand(c[0] * cols, c[1] * rows);
        if (home < 0) return;
        var hx = home % cols, hy = (home / cols) | 0;
        for (var y = hy - 1; y <= hy + 1; y++) for (var x = hx - 1; x <= hx + 1; x++) {
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          var k = y * cols + x;
          if (land[k]) G.owner[k] = ti;
        }
        for (var u = 0; u < 4; u++) spawn(ti, hx + 0.5 + rand(-1, 1), hy + 0.5 + rand(-1, 1));
      });
    }
    recount();
    resize();
    drawMapLayer();
    buildTray();
    showOverlay();
    updateHud();
  }

  function nearestLand(px, py) {
    var best = -1, bd = 1e9;
    for (var k = 0; k < G.land.length; k++) {
      if (!G.land[k]) continue;
      var x = k % G.cols + 0.5, y = ((k / G.cols) | 0) + 0.5;
      var d = (x - px) * (x - px) + (y - py) * (y - py);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }

  // ---------- Units ----------
  function spawn(ti, x, y, helper) {
    var t = G.teams[ti];
    if (G.units.length >= MAX_UNITS || t.units >= TEAM_UNITS) return null;
    var hp = helper ? 5 : t.hp;
    var u = {
      t: ti, x: clamp(x, 0.3, G.cols - 0.3), y: clamp(y, 0.3, G.rows - 0.3), vx: 0, vy: 0,
      hp: hp, max: hp, cd: rand(0, t.cd), sp: rand(1.5, 3.5), think: 0,
      foe: null, tile: -1, helper: !!helper, life: helper ? 10 : 0, dashT: 0, face: 1,
      size: helper ? 0.2 : t.size, kids: 0, parent: null, born: G.time
    };
    G.units.push(u);
    t.units++;
    return u;
  }

  function tileAt(x, y) {
    var tx = x | 0, ty = y | 0;
    if (tx < 0 || ty < 0 || tx >= G.cols || ty >= G.rows) return -1;
    return ty * G.cols + tx;
  }

  function rebuildBuckets() {
    var b = G.buckets && G.buckets.length === G.cols * G.rows ? G.buckets : new Array(G.cols * G.rows);
    for (var i = 0; i < b.length; i++) { if (b[i]) b[i].length = 0; else b[i] = []; }
    for (var j = 0; j < G.units.length; j++) { var k = tileAt(G.units[j].x, G.units[j].y); if (k >= 0) b[k].push(G.units[j]); }
    G.buckets = b;
  }

  function nearestFoe(u, radius) {
    var cx = u.x | 0, cy = u.y | 0, best = null, bd = radius * radius;
    var r = Math.ceil(radius);
    for (var y = Math.max(0, cy - r); y <= Math.min(G.rows - 1, cy + r); y++) {
      for (var x = Math.max(0, cx - r); x <= Math.min(G.cols - 1, cx + r); x++) {
        var list = G.buckets[y * G.cols + x];
        for (var i = 0; i < list.length; i++) {
          var o = list[i];
          if (o.t === u.t || o.hp <= 0) continue;
          var d = (o.x - u.x) * (o.x - u.x) + (o.y - u.y) * (o.y - u.y);
          if (d < bd) { bd = d; best = o; }
        }
      }
    }
    return best;
  }

  function pickTile(u) {
    var best = -1, bd = 1e9;
    for (var tries = 0; tries < 28; tries++) {
      var r = tries < 14 ? 4 : 10;
      var x = (u.x + rand(-r, r)) | 0, y = (u.y + rand(-r, r)) | 0;
      if (x < 0 || y < 0 || x >= G.cols || y >= G.rows) continue;
      var k = y * G.cols + x;
      if (!G.land[k] || G.owner[k] === u.t) continue;
      var d = (x + 0.5 - u.x) * (x + 0.5 - u.x) + (y + 0.5 - u.y) * (y + 0.5 - u.y);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }

  function hurt(o, dmg, by) {
    if (o.hp <= 0) return;
    o.hp -= G.teams[o.t].armor ? dmg * 0.4 : dmg;
    if (!G.firstClash && by != null && G.teams[by] && G.teams[o.t]) {
      G.firstClash = true;
      say(G.teams[by].short + ' meets ' + G.teams[o.t].short + '. First clash!', o.x, o.y);
    }
    if (o.hp <= 0) {
      soundSoft('pop');
      if (!REDUCED) for (var i = 0; i < 5; i++) G.fx.push({ kind: 'bit', x: o.x, y: o.y, vx: rand(-2, 2), vy: rand(-2, 2), t: 0.5, c: G.teams[o.t].color });
    }
  }

  function updateUnit(u, dt) {
    var t = G.teams[u.t];
    if (u.helper) { u.life -= dt; if (u.life <= 0) { u.hp = 0; return; } }
    u.cd -= dt; u.sp -= dt; u.think -= dt; u.dashT -= dt;

    var sight = t.style === 'swarm' ? 9 * t.reach : t.style === 'mage' ? 6 : 5;
    if (u.think <= 0) {
      u.think = rand(0.25, 0.4);
      u.foe = nearestFoe(u, sight);
      if (!u.foe && (u.tile < 0 || G.owner[u.tile] === u.t)) u.tile = pickTile(u);
    }
    if (u.foe && u.foe.hp <= 0) u.foe = null;

    var range = u.helper ? 0.6 : t.range;
    var gx = u.x, gy = u.y, moving = true;
    if (u.foe) {
      var dx = u.foe.x - u.x, dy = u.foe.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      // Swarm units fire a Bridge Bolt at foes far away
      if (t.style === 'swarm' && !u.helper && u.sp <= 0 && d > 1.2) {
        u.sp = rand(1.8, 2.8);
        G.shots.push({ kind: 'bolt', t: u.t, x: u.x, y: u.y, foe: u.foe, dmg: t.dmg * 1.7, spd: 9, life: 2.2, vx: dx / d, vy: dy / d });
        soundSoft('tick');
      }
      // Speedsters dash at nearby foes
      if (t.style === 'speedster' && u.sp <= 0 && d < 4) { u.sp = 3; u.dashT = 0.5; }
      if (d <= range + u.size + u.foe.size * 0.5) {
        moving = false;
        if (u.cd <= 0) {
          u.cd = t.cd * (u.helper ? 1.4 : 1);
          if (t.style === 'mage' && !u.helper) G.shots.push({ kind: 'orb', t: u.t, x: u.x, y: u.y, foe: u.foe, dmg: t.dmg, spd: 6, life: 1.5, vx: dx / d, vy: dy / d });
          else hurt(u.foe, u.helper ? 1.5 : t.dmg, u.t);
        }
      } else { gx = u.foe.x; gy = u.foe.y; }
    } else if (u.tile >= 0) {
      gx = u.tile % G.cols + 0.5; gy = ((u.tile / G.cols) | 0) + 0.5;
    } else {
      gx = G.cols / 2; gy = G.rows / 2;
    }

    // Mages call small helpers
    if (t.style === 'mage' && !u.helper && u.sp <= 0) {
      u.sp = 7;
      if (u.kids < 2) { var h = spawn(u.t, u.x + rand(-0.4, 0.4), u.y + rand(-0.4, 0.4), true); if (h) { h.parent = u; u.kids++; } }
    }

    // Move
    var k = tileAt(u.x, u.y);
    var spd = (u.helper ? 2.2 : t.speed) * t.speedMul * (k >= 0 && !G.land[k] ? 0.55 : 1) * (u.dashT > 0 ? 2.2 : 1);
    var mx = gx - u.x, my = gy - u.y, md = Math.sqrt(mx * mx + my * my);
    var tvx = 0, tvy = 0;
    if (moving && md > 0.15) { tvx = mx / md * spd; tvy = my / md * spd; }
    // keep a little space from friends
    var list = k >= 0 ? G.buckets[k] : null;
    if (list) for (var i = 0; i < list.length && i < 8; i++) {
      var o = list[i];
      if (o === u) continue;
      var ox = u.x - o.x, oy = u.y - o.y, od = Math.sqrt(ox * ox + oy * oy);
      var want = (u.size + o.size) * 0.9;
      if (od > 0.0001 && od < want) { tvx += ox / od * 1.5; tvy += oy / od * 1.5; }
    }
    u.vx += (tvx - u.vx) * Math.min(1, dt * 8);
    u.vy += (tvy - u.vy) * Math.min(1, dt * 8);
    u.x = clamp(u.x + u.vx * dt, 0.3, G.cols - 0.3);
    u.y = clamp(u.y + u.vy * dt, 0.3, G.rows - 0.3);
    if (Math.abs(u.vx) > 0.05) u.face = u.vx > 0 ? 1 : -1;

    // Claim the land under its feet
    k = tileAt(u.x, u.y);
    if (k >= 0 && G.land[k] && G.owner[k] !== u.t && !u.foe) {
      var rate = (u.helper ? 0.4 : t.claim) * t.claimMul * dt;
      if (G.progTeam[k] !== u.t && G.progTeam[k] !== -1) {
        G.prog[k] -= rate;
        if (G.prog[k] <= 0) { G.prog[k] = 0; G.progTeam[k] = u.t; }
      } else {
        G.progTeam[k] = u.t;
        G.prog[k] += rate;
        if (G.prog[k] >= 1) { G.owner[k] = u.t; G.prog[k] = 0; G.progTeam[k] = -1; }
      }
    }
  }

  function updateShots(dt) {
    for (var i = G.shots.length - 1; i >= 0; i--) {
      var s = G.shots[i];
      s.life -= dt;
      if (s.foe && s.foe.hp > 0) {
        var dx = s.foe.x - s.x, dy = s.foe.y - s.y, d = Math.sqrt(dx * dx + dy * dy) || 0.01;
        s.vx += (dx / d - s.vx) * Math.min(1, dt * 6); s.vy += (dy / d - s.vy) * Math.min(1, dt * 6);
        if (d < 0.35) {
          hurt(s.foe, s.dmg, s.t);
          if (!REDUCED) G.fx.push({ kind: 'ring', x: s.x, y: s.y, r: 0.1, t: 0.25, c: G.teams[s.t].color });
          G.shots.splice(i, 1);
          continue;
        }
      }
      if (!s.foe || s.foe.hp <= 0) s.life = Math.min(s.life, 0.15);
      var vl = Math.sqrt(s.vx * s.vx + s.vy * s.vy) || 1;
      s.x += s.vx / vl * s.spd * dt; s.y += s.vy / vl * s.spd * dt;
      if (s.life <= 0) G.shots.splice(i, 1);
    }
  }

  // Golem armies: every few seconds a block is found; golems heal and stomp.
  function blocks(dt) {
    G.teams.forEach(function (t, ti) {
      if (t.style !== 'golem' || t.units === 0) return;
      t.blockT -= dt;
      if (t.blockT > 0) return;
      t.blockT = 9;
      t.blockCount = (t.blockCount || 0) + 1;
      var any = null;
      G.units.forEach(function (u) {
        if (u.t !== ti || u.hp <= 0) return;
        any = any || u;
        u.hp = Math.min(u.max, u.hp + u.max * 0.35);
        if (!REDUCED) G.fx.push({ kind: 'ring', x: u.x, y: u.y, r: 0.2, t: 0.45, c: t.color, big: true });
        G.units.forEach(function (o) {
          if (o.t === ti || o.hp <= 0) return;
          var dx = o.x - u.x, dy = o.y - u.y;
          if (dx * dx + dy * dy < 1.6 * 1.6) hurt(o, t.dmg * 0.8, ti);
        });
      });
      if (any && t.blockCount % 3 === 1) say('Block found! ' + t.short + ' golems heal and stomp', any.x, any.y);
    });
  }

  // Random moments that teach a real trait, kept short.
  function events(dt) {
    G.teams.forEach(function (t) {
      if (t.buffT > 0) { t.buffT -= dt; if (t.buffT <= 0) { t.feeMul = 1; t.speedMul = 1; t.claimMul = 1; } }
    });
    G.eventT -= dt;
    if (G.eventT > 0) return;
    G.eventT = rand(16, 24);
    var options = [];
    G.teams.forEach(function (t, ti) {
      if (t.out || t.buffT > 0) return;
      if (t.def.id === 'eth') options.push([ti, 'Gas spike! Ethereum is busy: its units cost 2x for 8 seconds', 8, function () { t.feeMul = 2; t.speedMul = 0.8; }]);
      if (t.def.id === 'xrp') options.push([ti, 'Fast settlement! XRP takes land 2x faster for 6 seconds', 6, function () { t.claimMul = 2; }]);
      if (t.def.id === 'sol') options.push([ti, 'Speed run! Solana units move 1.5x faster for 6 seconds', 6, function () { t.speedMul = 1.5; }]);
      if (t.def.id === 'btc') options.push([ti, 'Rock solid. Bitcoin golems shrug off hits for 6 seconds', 6, function () { t.armor = true; }]);
      if (t.def.custom) options.push([ti, t.name + ' rally! Fees cut in half for 6 seconds', 6, function () { t.feeMul = 0.5; }]);
    });
    if (!options.length) return;
    var pick = options[(Math.random() * options.length) | 0];
    var team = G.teams[pick[0]];
    team.armor = false;
    pick[3]();
    team.buffT = pick[2];
    tick(pick[1]);
    sound('ding');
  }

  function say(text, x, y) {
    G.texts.push({ text: text, x: x, y: y, t: 2.6 });
    if (G.texts.length > 3) G.texts.shift();
  }
  function tick(text) {
    if (ticker) { ticker.textContent = text; ticker.classList.add('is-on'); clearTimeout(say.tm); say.tm = setTimeout(function () { ticker.classList.remove('is-on'); }, 3200); }
  }

  function recount() {
    G.teams.forEach(function (t) { t.tiles = 0; t.owned.length = 0; });
    for (var k = 0; k < G.owner.length; k++) {
      var o = G.owner[k];
      if (o >= 0 && G.land[k]) { G.teams[o].tiles++; G.teams[o].owned.push(k); }
    }
    // Where the player may paint in a conquest: on their land or near it
    G.near.fill(0);
    var p = G.teams[0];
    if (mode === 'conquest' && p) {
      for (var i = 0; i < p.owned.length; i++) {
        var kx = p.owned[i] % G.cols, ky = (p.owned[i] / G.cols) | 0;
        for (var y = Math.max(0, ky - PAINT_REACH); y <= Math.min(G.rows - 1, ky + PAINT_REACH); y++)
          for (var x = Math.max(0, kx - PAINT_REACH); x <= Math.min(G.cols - 1, kx + PAINT_REACH); x++) G.near[y * G.cols + x] = 1;
      }
    }
    G.teams.forEach(function (t, ti) {
      if (!t.out && G.time > 5 && t.tiles === 0 && t.units === 0) {
        t.out = true;
        if (mode === 'conquest') tick(t.name + ' has no land left!');
      }
    });
  }

  // Computer-run armies spend their fees near their front line.
  function aiTurn(t, ti, dt) {
    t.aiT -= dt;
    if (t.aiT > 0 || t.out) return;
    t.aiT = rand(0.8, 1.6);
    var fee = t.fee * t.feeMul;
    if (t.budget < Math.min(t.max * 0.35, fee * 4)) return;
    var base = -1;
    for (var tries = 0; tries < 12 && t.owned.length; tries++) {
      var k = t.owned[(Math.random() * t.owned.length) | 0];
      var x = k % G.cols, y = (k / G.cols) | 0, edge = false;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = x + d[0], ny = y + d[1];
        if (nx >= 0 && ny >= 0 && nx < G.cols && ny < G.rows && G.land[ny * G.cols + nx] && G.owner[ny * G.cols + nx] !== ti) edge = true;
      });
      base = k;
      if (edge) break;
    }
    var bx, by;
    if (base >= 0) { bx = base % G.cols + 0.5; by = ((base / G.cols) | 0) + 0.5; }
    else {
      var mine = G.units.filter(function (u) { return u.t === ti; });
      if (!mine.length) return;
      bx = mine[0].x; by = mine[0].y;
    }
    var n = Math.min(8, Math.floor(t.budget / fee * 0.6));
    for (var i = 0; i < n; i++) {
      if (!spawn(ti, bx + rand(-1.2, 1.2), by + rand(-1.2, 1.2))) break;
      t.budget -= fee;
    }
  }

  // ---------- Painting ----------
  var paint = { on: false, lastX: 0, lastY: 0, warned: 0 };
  function toGrid(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * G.cols, y: (e.clientY - r.top) / r.height * G.rows };
  }
  function paintAt(x, y) {
    if (!G || G.over || !G.running) return;
    var t = G.teams[selected];
    if (!t) return;
    var k = tileAt(x, y);
    if (k < 0) return;
    if (mode === 'conquest' && !G.near[k]) {
      if (performance.now() - paint.warned > 2500) { paint.warned = performance.now(); say('Paint on your land or close to it', x, y); }
      return;
    }
    var fee = t.fee * t.feeMul;
    if (t.budget < fee) {
      if (performance.now() - paint.warned > 2500) { paint.warned = performance.now(); say('Out of fees. They refill in a moment', x, y); }
      return;
    }
    if (spawn(selected, x + rand(-0.15, 0.15), y + rand(-0.15, 0.15))) { t.budget -= fee; soundSoft('tick'); }
  }
  function onDown(e) {
    if (!G) return;
    e.preventDefault();
    if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
    paint.on = true;
    var p = toGrid(e);
    paint.lastX = p.x; paint.lastY = p.y;
    paintAt(p.x, p.y);
  }
  function onMove(e) {
    if (!paint.on) return;
    var p = toGrid(e);
    var dx = p.x - paint.lastX, dy = p.y - paint.lastY, d = Math.sqrt(dx * dx + dy * dy);
    var gap = G.teams[selected] && G.teams[selected].style === 'golem' ? 1.2 : 0.75;
    if (d < gap) return;
    var steps = Math.min(6, Math.floor(d / gap));
    for (var i = 1; i <= steps; i++) paintAt(paint.lastX + dx * i / steps, paint.lastY + dy * i / steps);
    paint.lastX = p.x; paint.lastY = p.y;
  }
  function onUp() { paint.on = false; }

  // ---------- Loop ----------
  var lastT = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!G) return;
    var dt = Math.min(0.05, (ts - (lastT || ts)) / 1000);
    lastT = ts;
    if (G.running && !G.over && !document.hidden) step(dt);
    draw();
  }

  function step(dt) {
    G.time += dt;
    if (mode === 'conquest') G.left -= dt;
    rebuildBuckets();
    G.teams.forEach(function (t, ti) {
      t.budget = Math.min(t.max, t.budget + t.refill * dt);
      if (t.ai) aiTurn(t, ti, dt);
    });
    for (var i = 0; i < G.units.length; i++) {
      var u = G.units[i];
      if (u.hp > 0) {
        updateUnit(u, dt);
      }
    }
    updateShots(dt);
    blocks(dt);
    events(dt);
    // remove the fallen
    for (var j = G.units.length - 1; j >= 0; j--) {
      var d = G.units[j];
      if (d.hp <= 0) {
        G.teams[d.t].units--;
        if (d.parent) d.parent.kids = Math.max(0, d.parent.kids - 1);
        G.units.splice(j, 1);
      }
    }
    for (var f = G.fx.length - 1; f >= 0; f--) {
      var e = G.fx[f];
      e.t -= dt;
      if (e.kind === 'bit') { e.x += e.vx * dt; e.y += e.vy * dt; }
      if (e.kind === 'ring') e.r += dt * (e.big ? 4 : 2);
      if (e.t <= 0) G.fx.splice(f, 1);
    }
    for (var s = G.texts.length - 1; s >= 0; s--) { G.texts[s].t -= dt; if (!REDUCED) G.texts[s].y -= dt * 0.35; if (G.texts[s].t <= 0) G.texts.splice(s, 1); }
    G.recountT -= dt;
    if (G.recountT <= 0) { G.recountT = 0.4; recount(); updateHud(); checkEnd(); }
  }

  function share(t) { return G.landCount ? t.tiles / G.landCount : 0; }

  function checkEnd() {
    if (mode !== 'conquest' || G.over || !G.running) return;
    var p = G.teams[0];
    if (share(p) >= WIN_SHARE) return finish(true);
    if (p.out) return finish(false);
    var alive = G.teams.filter(function (t) { return !t.out; });
    if (alive.length === 1 && alive[0] === p) return finish(true);
    if (G.left <= 0) return finish(null);
  }

  // ---------- Drawing ----------
  function resize() {
    if (!stage || !G) return;
    var w = stage.clientWidth;
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    view.cell = w / G.cols;
    view.w = w; view.h = view.cell * G.rows;
    canvas.style.height = view.h + 'px';
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);
    drawMapLayer();
  }

  function drawMapLayer() {
    if (!G || !view.cell) return;
    mapLayer = mapLayer || document.createElement('canvas');
    mapLayer.width = canvas.width; mapLayer.height = canvas.height;
    var m = mapLayer.getContext('2d');
    var c = view.cell * view.dpr;
    m.fillStyle = '#BFE3F7';
    m.fillRect(0, 0, mapLayer.width, mapLayer.height);
    m.fillStyle = 'rgba(77,157,224,.35)';
    for (var y = 0; y < G.rows; y++) for (var x = 0; x < G.cols; x++) {
      if (!G.land[y * G.cols + x] && (x * 7 + y * 13) % 5 === 0) m.fillRect((x + 0.3) * c, (y + 0.5) * c, c * 0.35, Math.max(1, c * 0.07));
    }
    m.fillStyle = '#FFF3CF';
    for (var k = 0; k < G.land.length; k++) if (G.land[k]) m.fillRect((k % G.cols) * c, ((k / G.cols) | 0) * c, c + 0.5, c + 0.5);
    // coast line
    m.strokeStyle = INK; m.lineWidth = Math.max(1.5, c * 0.08); m.lineCap = 'round';
    m.beginPath();
    for (var y2 = 0; y2 < G.rows; y2++) for (var x2 = 0; x2 < G.cols; x2++) {
      if (!G.land[y2 * G.cols + x2]) continue;
      if (x2 === G.cols - 1 || !G.land[y2 * G.cols + x2 + 1]) { m.moveTo((x2 + 1) * c, y2 * c); m.lineTo((x2 + 1) * c, (y2 + 1) * c); }
      if (x2 === 0 || !G.land[y2 * G.cols + x2 - 1]) { m.moveTo(x2 * c, y2 * c); m.lineTo(x2 * c, (y2 + 1) * c); }
      if (y2 === G.rows - 1 || !G.land[(y2 + 1) * G.cols + x2]) { m.moveTo(x2 * c, (y2 + 1) * c); m.lineTo((x2 + 1) * c, (y2 + 1) * c); }
      if (y2 === 0 || !G.land[(y2 - 1) * G.cols + x2]) { m.moveTo(x2 * c, y2 * c); m.lineTo((x2 + 1) * c, y2 * c); }
    }
    m.stroke();
  }

  function draw() {
    if (!G || !ctx || !mapLayer) return;
    var c = view.cell * view.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(mapLayer, 0, 0);
    // owned land
    for (var k = 0; k < G.owner.length; k++) {
      var o = G.owner[k], x = (k % G.cols) * c, y = ((k / G.cols) | 0) * c;
      if (o >= 0) {
        ctx.globalAlpha = 0.6; ctx.fillStyle = G.teams[o].color; ctx.fillRect(x, y, c + 0.5, c + 0.5); ctx.globalAlpha = 1;
      } else if (mode === 'conquest' && G.land[k] && !G.near[k] && G.running && !G.over) {
        ctx.fillStyle = 'rgba(31,27,46,.07)'; ctx.fillRect(x, y, c + 0.5, c + 0.5);
      }
      if (G.progTeam[k] >= 0 && G.prog[k] > 0.02) {
        ctx.strokeStyle = G.teams[G.progTeam[k]].color; ctx.lineWidth = Math.max(1.5, c * 0.12);
        ctx.beginPath(); ctx.arc(x + c / 2, y + c / 2, c * 0.32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, G.prog[k])); ctx.stroke();
      }
    }
    // shots
    G.shots.forEach(function (s) {
      var col = G.teams[s.t].color;
      if (s.kind === 'bolt') {
        var vl = Math.sqrt(s.vx * s.vx + s.vy * s.vy) || 1, tx = s.x - s.vx / vl * 0.6, ty = s.y - s.vy / vl * 0.6;
        ctx.lineCap = 'round';
        ctx.strokeStyle = INK; ctx.lineWidth = c * 0.2; line(tx * c, ty * c, s.x * c, s.y * c);
        ctx.strokeStyle = col; ctx.lineWidth = c * 0.12; line(tx * c, ty * c, s.x * c, s.y * c);
        ctx.fillStyle = '#FFFFFF'; dot(s.x * c, s.y * c, c * 0.07);
      } else {
        ctx.fillStyle = INK; dot(s.x * c, s.y * c, c * 0.16);
        ctx.fillStyle = col; dot(s.x * c, s.y * c, c * 0.11);
      }
    });
    // units
    for (var i = 0; i < G.units.length; i++) drawUnit(G.units[i], c);
    // effects
    G.fx.forEach(function (e) {
      ctx.globalAlpha = Math.max(0, Math.min(1, e.t * 3));
      if (e.kind === 'bit') { ctx.fillStyle = e.c; ctx.fillRect(e.x * c - c * 0.06, e.y * c - c * 0.06, c * 0.12, c * 0.12); }
      else { ctx.strokeStyle = e.c; ctx.lineWidth = c * 0.08; ctx.beginPath(); ctx.arc(e.x * c, e.y * c, e.r * c, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1;
    });
    // floating words
    var fs = Math.max(11, Math.min(16, view.cell * 0.55)) * view.dpr;
    ctx.font = '800 ' + fs + 'px Nunito, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    G.texts.forEach(function (tx) {
      var w = ctx.measureText(tx.text).width + fs;
      var px = clamp(tx.x * c, w / 2 + 4, canvas.width - w / 2 - 4), py = clamp(tx.y * c, fs, canvas.height - fs);
      ctx.globalAlpha = Math.min(1, tx.t * 2);
      ctx.fillStyle = '#FFFDF5'; ctx.strokeStyle = INK; ctx.lineWidth = 2 * view.dpr;
      roundRect(px - w / 2, py - fs * 0.85, w, fs * 1.7, fs * 0.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.fillText(tx.text, px, py + 1);
      ctx.globalAlpha = 1;
    });
  }

  function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function dot(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // Each army type has its own little body, drawn in code (no logos).
  function body(g, style, color, px, py, r, face, lw, helper) {
    g.fillStyle = color; g.strokeStyle = INK; g.lineWidth = lw;
    g.beginPath();
    if (helper || style === 'swarm') g.arc(px, py, r, 0, Math.PI * 2);
    else if (style === 'golem') {
      var s = r * 0.95;
      g.moveTo(px - s + s * 0.3, py - s); g.arcTo(px + s, py - s, px + s, py + s, s * 0.3); g.arcTo(px + s, py + s, px - s, py + s, s * 0.3);
      g.arcTo(px - s, py + s, px - s, py - s, s * 0.3); g.arcTo(px - s, py - s, px + s, py - s, s * 0.3); g.closePath();
    } else if (style === 'mage') {
      g.moveTo(px, py - r * 1.15); g.lineTo(px + r, py); g.lineTo(px, py + r * 1.05); g.lineTo(px - r, py); g.closePath();
    } else {
      g.moveTo(px + face * r * 1.25, py); g.lineTo(px - face * r * 0.9, py - r * 0.95); g.lineTo(px - face * r * 0.55, py); g.lineTo(px - face * r * 0.9, py + r * 0.95); g.closePath();
    }
    g.fill(); g.stroke();
    if (helper) return;
    if (style === 'mage') { // little hat
      g.fillStyle = INK; g.beginPath(); g.moveTo(px - r * 0.4, py - r * 0.95); g.lineTo(px + r * 0.4, py - r * 0.95); g.lineTo(px + face * r * 0.15, py - r * 1.75); g.closePath(); g.fill();
    }
    if (style === 'golem') { g.fillStyle = 'rgba(31,27,46,.25)'; g.fillRect(px - r * 0.9, py + r * 0.35, r * 1.8, r * 0.22); }
    // eyes
    var ex = px + face * r * 0.18, ey = py - r * 0.12, es = Math.max(1, r * 0.24);
    g.fillStyle = '#FFFFFF';
    g.beginPath(); g.arc(ex - es * 1.1, ey, es, 0, Math.PI * 2); g.arc(ex + es * 1.1, ey, es, 0, Math.PI * 2); g.fill();
    g.fillStyle = INK;
    g.beginPath(); g.arc(ex - es * 1.1 + face * es * 0.35, ey, es * 0.55, 0, Math.PI * 2); g.arc(ex + es * 1.1 + face * es * 0.35, ey, es * 0.55, 0, Math.PI * 2); g.fill();
  }

  function drawUnit(u, c) {
    var t = G.teams[u.t];
    var r = u.size * c, px = u.x * c, py = u.y * c;
    if (!REDUCED && !u.helper) py += Math.sin((G.time + u.born) * 12) * r * 0.06 * Math.min(1, Math.abs(u.vx) + Math.abs(u.vy));
    if (u.dashT > 0 && !REDUCED) {
      ctx.strokeStyle = t.color; ctx.lineWidth = c * 0.06;
      for (var i = 1; i <= 2; i++) line(px - u.face * r * (1.2 + i * 0.5), py - r * 0.3 * i + r * 0.3, px - u.face * r * (2 + i * 0.5), py - r * 0.3 * i + r * 0.3);
    }
    body(ctx, t.style, t.color, px, py, r, u.face, Math.max(1, c * 0.07), u.helper);
    if (u.hp < u.max && !u.helper) {
      var w = r * 2, h = Math.max(2, c * 0.08);
      ctx.fillStyle = INK; ctx.fillRect(px - w / 2 - 1, py - r - h * 3 - 1, w + 2, h + 2);
      ctx.fillStyle = '#6BCB77'; ctx.fillRect(px - w / 2, py - r - h * 3, w * clamp(u.hp / u.max, 0, 1), h);
    }
  }

  // Small preview of an army's unit, for buttons and the maker.
  function unitIcon(def, size) {
    var cv = document.createElement('canvas');
    var d = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cv.height = size * d;
    cv.style.width = cv.style.height = size + 'px';
    cv.className = 'cb-icon';
    cv.setAttribute('aria-hidden', 'true');
    var g = cv.getContext('2d');
    body(g, def.style, def.color, size * d / 2, size * d * 0.56, size * d * 0.3, 1, Math.max(1.5, size * d * 0.06), false);
    return cv;
  }

  // ---------- HUD ----------
  function updateHud() {
    if (!G) return;
    if (timerEl) timerEl.textContent = mode === 'conquest' ? fmtTime(G.left) : 'Sandbox';
    if (scoreBar) {
      scoreBar.textContent = '';
      var total = 0;
      G.teams.forEach(function (t) {
        var s = share(t);
        total += s;
        if (s <= 0) return;
        var seg = el('span', 'cb-seg');
        seg.style.width = (s * 100).toFixed(2) + '%';
        seg.style.background = t.color;
        if (s > 0.08) seg.textContent = t.short + ' ' + Math.round(s * 100) + '%';
        seg.title = t.name + ': ' + Math.round(s * 100) + '% of the world';
        scoreBar.appendChild(seg);
      });
      if (mode === 'conquest') {
        var goal = el('span', 'cb-goal');
        goal.style.left = (WIN_SHARE * 100) + '%';
        goal.title = 'Take 60% to win';
        scoreBar.appendChild(goal);
      }
      scoreBar.setAttribute('aria-label', G.teams.map(function (t) { return t.name + ' ' + Math.round(share(t) * 100) + '%'; }).join(', '));
    }
    if (trayEl) {
      Array.prototype.forEach.call(trayEl.querySelectorAll('.cb-army'), function (b) {
        var t = G.teams[+b.dataset.team];
        if (!t) return;
        var fill = b.querySelector('.cb-fuel i');
        if (fill) fill.style.width = Math.round(t.budget / t.max * 100) + '%';
        var fee = b.querySelector('.cb-fee');
        if (fee) fee.textContent = 'Fee ' + (Math.round(t.fee * t.feeMul * 10) / 10) + (t.feeMul > 1 ? ' (busy)' : '');
      });
    }
  }
  setInterval(function () { if (G && G.running && !G.over) updateHud(); }, 250);

  function buildTray() {
    if (!trayEl) return;
    trayEl.textContent = '';
    G.teams.forEach(function (t, ti) {
      if (mode === 'conquest' && ti > 0) return;
      var b = el('button', 'cb-army');
      b.type = 'button';
      b.dataset.team = ti;
      b.setAttribute('aria-pressed', ti === selected ? 'true' : 'false');
      b.appendChild(unitIcon(t.def, 34));
      var txt = el('span', 'cb-army-text');
      txt.appendChild(el('b', null, t.short));
      txt.appendChild(el('span', 'cb-fee', 'Fee ' + t.fee));
      var fuel = el('span', 'cb-fuel'); fuel.appendChild(el('i'));
      txt.appendChild(fuel);
      b.appendChild(txt);
      b.addEventListener('click', function () {
        selected = ti;
        Array.prototype.forEach.call(trayEl.querySelectorAll('.cb-army'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
      trayEl.appendChild(b);
    });
    if (mode === 'conquest') {
      var vs = el('p', 'cb-vs');
      vs.appendChild(el('span', null, 'vs '));
      G.teams.slice(1).forEach(function (t) { var s = el('span', 'cb-vs-team', t.short); s.style.setProperty('--c', t.color); vs.appendChild(s); });
      trayEl.appendChild(vs);
    }
    var make = el('a', 'btn btn--small cb-make-link', '+ Make your army');
    make.href = '#make';
    trayEl.appendChild(make);
    if (hintEl) hintEl.textContent = mode === 'conquest'
      ? 'Drag on the map to paint your army. Paint on your land or close to it. Take 60% of the world before the clock runs out.'
      : 'Pick any army below and drag on the map. Mix them and watch who wins.';
  }

  // ---------- Start and end screens ----------
  function showOverlay() {
    if (!overlay) return;
    overlay.textContent = '';
    if (mode !== 'conquest') { overlay.hidden = true; return; }
    overlay.hidden = false;
    var box = el('div', 'cb-panel');
    if (invited) {
      box.appendChild(el('p', 'cb-kicker', invited.official ? 'Official army' + (invited.recruits ? ' · ' + invited.recruits + ' recruits' : '') : 'Player-made army'));
      box.appendChild(el('h2', 'cb-title', 'You were called to the ' + invited.army.name + '!'));
      box.appendChild(el('p', null, 'Paint them in and take over the world.'));
    } else {
      box.appendChild(el('h2', 'cb-title', 'Take over the world'));
      box.appendChild(el('p', null, 'Pick an army. Drag to paint it on the map. Take 60% of the land in 2 minutes.'));
    }
    var pick = el('div', 'cb-pick');
    var defs = BUILT_IN.slice().concat(myArmies());
    if (invited && !defs.some(function (d) { return d.custom && armyKey(d) === armyKey(invited.army); })) defs.push(invited.army);
    defs.forEach(function (d) {
      var b = el('button', 'cb-pick-btn');
      b.type = 'button';
      var on = d.custom ? playerDef.custom && armyKey(d) === armyKey(playerDef) : d.id === playerDef.id;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.appendChild(unitIcon(d, 30));
      b.appendChild(el('span', null, d.short || d.name));
      b.addEventListener('click', function () { playerDef = d; newBattle('conquest'); });
      pick.appendChild(b);
    });
    box.appendChild(pick);
    var go = el('button', 'btn btn--ink cb-go', invited ? 'Join the ' + invited.army.name : 'Start');
    go.type = 'button';
    go.addEventListener('click', function () {
      if (invited && invited.slug && invited.official) joinOfficial(invited.slug);
      if (invited) { keepArmy(invited.army); invited = null; history.replaceState(null, '', location.pathname); }
      overlay.hidden = true;
      G.running = true;
      sound('ding');
    });
    box.appendChild(go);
    overlay.appendChild(box);
  }

  function finish(won) {
    G.over = true;
    var p = G.teams[0];
    var pct = Math.round(share(p) * 100);
    var leader = G.teams.slice().sort(function (a, b) { return b.tiles - a.tiles; })[0];
    var time = fmtTime(G.time);
    var title, line2;
    if (won === true) { title = p.name + ' took ' + pct + '% of the world!'; line2 = 'In ' + time + '. The world is yours.'; sound('cash'); }
    else if (won === false) { title = p.name + ' lost all its land'; line2 = leader.name + ' leads with ' + Math.round(share(leader) * 100) + '%. Try painting closer to your land.'; }
    else if (leader === p) { title = p.name + ' leads with ' + pct + '%'; line2 = 'Time is up. You led the world, but 60% wins the round.'; }
    else { title = 'Time is up: ' + leader.name + ' leads'; line2 = p.name + ' held ' + pct + '% of the world.'; }
    var resultText = won === true
      ? 'The ' + p.name + ' took ' + pct + '% of the world in ' + time + ' on Chain Brawl.'
      : 'The ' + p.name + ' held ' + pct + '% of the world on Chain Brawl.';

    overlay.textContent = '';
    overlay.hidden = false;
    var box = el('div', 'cb-panel');
    box.appendChild(el('p', 'cb-kicker', won === true ? 'Victory' : 'Round over'));
    box.appendChild(el('h2', 'cb-title', title));
    box.appendChild(el('p', null, line2));
    var bar = el('div', 'cb-score cb-score--small');
    G.teams.forEach(function (t) { var s = share(t); if (s <= 0) return; var seg = el('span', 'cb-seg'); seg.style.width = (s * 100) + '%'; seg.style.background = t.color; if (s > 0.12) seg.textContent = t.short + ' ' + Math.round(s * 100) + '%'; bar.appendChild(seg); });
    box.appendChild(bar);
    var coinSpot = el('p', 'small-print');
    box.appendChild(coinSpot);
    var row = el('div', 'btn-row cb-row');
    var again = el('button', 'btn btn--ink', 'Play again');
    again.type = 'button';
    again.addEventListener('click', function () { newBattle('conquest'); overlay.hidden = true; G.running = true; });
    row.appendChild(again);
    var shareBtn = el('button', 'btn btn--yellow', 'Share result');
    shareBtn.type = 'button';
    var url = p.def.custom ? inviteUrl(p.def) : location.origin + location.pathname;
    shareBtn.addEventListener('click', function () { shareText(resultText + (p.def.custom ? ' Join my army:' : ' Can you beat it?'), url, shareBtn); });
    row.appendChild(shareBtn);
    var mk = el('a', 'btn', p.def.custom ? 'Invite your army' : 'Make your own army');
    mk.href = '#make';
    row.appendChild(mk);
    box.appendChild(row);
    overlay.appendChild(box);
    if (won === true) {
      if (site.coins && site.coins.award) site.coins.award('finish', TOY, 'Won a Chain Brawl round', coinSpot);
      var off = p.def.slug && auth() ? p.def.slug : (load().joined || '');
      if (off && auth()) rpc('chain_brawl_win', { p_slug: off }).catch(function () {});
    }
  }

  function shareText(text, url, btn) {
    var done = function (msg) { if (btn) { var old = btn.textContent; btn.textContent = msg; setTimeout(function () { btn.textContent = old; }, 1800); } };
    if (navigator.share) {
      navigator.share({ title: 'Chain Brawl', text: text, url: url }).then(function () { if (site.coins && site.coins.award) site.coins.award('share', TOY, 'Shared Chain Brawl'); }).catch(function () {});
      return;
    }
    var all = text + ' ' + url;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(function () { done('Link copied'); }, function () { prompt('Copy this:', all); });
    else prompt('Copy this:', all);
  }

  // ---------- Your armies ----------
  function keepArmy(a) {
    var list = myArmies();
    var key = armyKey(a);
    if (list.some(function (x) { return armyKey(x) === key; })) return;
    list.unshift({ name: a.name, color: a.color, style: a.style, points: a.points.slice(), custom: true, slug: a.slug || null, mine: !!a.mine });
    save({ armies: list.slice(0, 6) });
    renderMine();
  }

  function renderMaker(root) {
    var state = { name: '', color: PALETTE[0], style: 'swarm', points: [3, 3, 3, 3] };
    root.textContent = '';
    root.appendChild(el('h2', 'title-md', 'Make your army'));
    root.appendChild(el('p', 'small-print', 'Build an army for your chain or your crew, play it right away, then invite friends to fight with you.'));

    var form = el('form', 'cb-form');
    form.noValidate = true;

    var nameLabel = el('label', 'cb-field');
    nameLabel.appendChild(el('span', 'cb-label', 'Army name'));
    var name = el('input', 'field');
    name.type = 'text'; name.maxLength = 16; name.placeholder = 'e.g. Cardano Army'; name.autocomplete = 'off';
    nameLabel.appendChild(name);
    form.appendChild(nameLabel);

    var colors = el('fieldset', 'cb-field');
    colors.appendChild(el('legend', 'cb-label', 'Colour'));
    var sw = el('div', 'cb-swatches');
    PALETTE.forEach(function (c, i) {
      var b = el('button', 'cb-swatch');
      b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', PALETTE_NAMES[i]);
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.color = c;
        Array.prototype.forEach.call(sw.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        preview();
      });
      sw.appendChild(b);
    });
    colors.appendChild(sw);
    form.appendChild(colors);

    var types = el('fieldset', 'cb-field');
    types.appendChild(el('legend', 'cb-label', 'Unit type'));
    var tg = el('div', 'cb-types');
    Object.keys(STYLES).forEach(function (k) {
      var b = el('button', 'cb-type');
      b.type = 'button';
      b.setAttribute('aria-pressed', k === state.style ? 'true' : 'false');
      b.appendChild(el('b', null, STYLES[k].label));
      b.appendChild(el('span', null, STYLES[k].line));
      b.addEventListener('click', function () {
        state.style = k;
        Array.prototype.forEach.call(tg.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        preview();
      });
      tg.appendChild(b);
    });
    types.appendChild(tg);
    form.appendChild(types);

    var stats = el('fieldset', 'cb-field');
    var left = el('span', 'cb-left');
    var lg = el('legend', 'cb-label', 'Strengths ');
    lg.appendChild(left);
    stats.appendChild(lg);
    var rows = el('div', 'cb-stats');
    STAT_NAMES.forEach(function (s, i) {
      var r = el('div', 'cb-stat');
      r.appendChild(el('span', 'cb-stat-name', s));
      var minus = el('button', 'cb-step', '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'Less ' + s);
      var pips = el('span', 'cb-pips');
      var plus = el('button', 'cb-step', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'More ' + s);
      minus.addEventListener('click', function () { if (state.points[i] > 1) { state.points[i]--; drawStats(); } });
      plus.addEventListener('click', function () { if (state.points[i] < 5 && sum() < POINTS) { state.points[i]++; drawStats(); } });
      r.appendChild(minus); r.appendChild(pips); r.appendChild(plus);
      rows.appendChild(r);
    });
    stats.appendChild(rows);
    form.appendChild(stats);

    var prevBox = el('div', 'cb-preview');
    form.appendChild(prevBox);

    var msg = el('p', 'cb-msg');
    msg.setAttribute('role', 'status');
    form.appendChild(msg);
    var submit = el('button', 'btn btn--ink', 'Save and play');
    submit.type = 'submit';
    form.appendChild(submit);
    root.appendChild(form);

    function sum() { return state.points.reduce(function (a, b) { return a + b; }, 0); }
    function drawStats() {
      Array.prototype.forEach.call(rows.children, function (r, i) {
        var p = r.querySelector('.cb-pips');
        p.textContent = '';
        for (var j = 1; j <= 5; j++) p.appendChild(el('i', j <= state.points[i] ? 'is-on' : ''));
        p.setAttribute('aria-label', STAT_NAMES[i] + ' ' + state.points[i] + ' of 5');
      });
      left.textContent = (POINTS - sum()) + ' points left';
    }
    function preview() {
      prevBox.textContent = '';
      var d = { name: cleanName(name.value) || 'Your army', color: state.color, style: state.style };
      prevBox.appendChild(unitIcon(d, 64));
      var t = el('div');
      t.appendChild(el('b', null, d.name));
      t.appendChild(el('span', 'small-print', STYLES[state.style].label + ' · fee ' + STYLES[state.style].fee));
      prevBox.appendChild(t);
    }
    name.addEventListener('input', preview);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = { name: cleanName(name.value), color: state.color, style: state.style, points: state.points.slice(), custom: true, mine: true };
      var p = nameProblem(a.name);
      if (p) { msg.textContent = p; name.focus(); return; }
      keepArmy(a);
      playerDef = myArmies()[0];
      msg.textContent = 'Saved. Your army is ready.';
      newBattle('conquest');
      setMode('conquest');
      stage.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    });
    drawStats();
    preview();
  }

  var mineEl = null;
  function renderMine() {
    if (!mineEl) return;
    var list = myArmies();
    mineEl.textContent = '';
    mineEl.hidden = !list.length;
    if (!list.length) return;
    mineEl.appendChild(el('h2', 'title-md', 'Your armies'));
    mineEl.appendChild(el('p', 'small-print', 'Invite friends with your link. Everyone who opens it can play your army at once.'));
    list.forEach(function (a, i) {
      var row = el('div', 'cb-mine');
      row.appendChild(unitIcon(a, 40));
      var info = el('div', 'cb-mine-info');
      info.appendChild(el('b', null, a.name));
      var status = a.slug ? (a.official ? 'Official · in the roster' : 'Sent for review') : a.mine ? 'Only on this device' : 'Joined from an invite';
      info.appendChild(el('span', 'small-print', STYLES[a.style].label + ' · ' + status));
      row.appendChild(info);
      var acts = el('div', 'btn-row cb-row');
      var play = el('button', 'btn btn--small btn--ink', 'Play'); play.type = 'button';
      play.addEventListener('click', function () { playerDef = a; invited = null; setMode('conquest'); newBattle('conquest'); stage.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); });
      var inv = el('button', 'btn btn--small btn--yellow', 'Invite your army'); inv.type = 'button';
      inv.addEventListener('click', function () {
        shareText('I raised the ' + a.name + ' on Chain Brawl. Join my army and help us take over the world.', inviteUrl(a), inv);
      });
      acts.appendChild(play); acts.appendChild(inv);
      if (a.mine && !a.slug) {
        var off = el('button', 'btn btn--small', 'Make it official'); off.type = 'button';
        off.addEventListener('click', function () { submitOfficial(a, off); });
        acts.appendChild(off);
      }
      var del = el('button', 'btn btn--small cb-remove', 'Remove'); del.type = 'button';
      del.addEventListener('click', function () { var l = myArmies(); l.splice(i, 1); save({ armies: l }); renderMine(); });
      acts.appendChild(del);
      row.appendChild(acts);
      mineEl.appendChild(row);
    });
    var note = el('p', 'small-print', 'Official armies are checked by us, then listed in the roster for everyone. Each friend who joins counts as a recruit.');
    mineEl.appendChild(note);
  }

  function submitOfficial(a, btn) {
    if (!window.Web3Auth || !window.Web3Auth.client) { btn.textContent = 'Accounts are off'; return; }
    if (!auth()) { if (window.Web3Auth.open) window.Web3Auth.open(); return; }
    btn.disabled = true;
    rpc('chain_brawl_submit', { p_name: a.name, p_color: a.color, p_style: a.style, p_points: a.points }).then(function (r) {
      var list = myArmies();
      list.forEach(function (x) { if (armyKey(x) === armyKey(a)) { x.slug = r.slug; x.official = r.status === 'approved'; } });
      save({ armies: list, joined: r.slug });
      renderMine();
    }).catch(function (e) { btn.disabled = false; btn.textContent = 'Try again'; btn.title = e.message; });
  }

  function joinOfficial(slug) {
    save({ joined: slug });
    if (auth()) rpc('chain_brawl_join', { p_slug: slug }).then(loadRoster).catch(function () {});
    else save({ joinLater: slug });
  }

  // ---------- Roster: official armies, ranked by recruits ----------
  var rosterEl = null;
  function loadRoster() {
    if (!rosterEl) return;
    if (!window.Web3Auth || !window.Web3Auth.client) { rosterEl.hidden = true; return; }
    window.Web3Auth.client.rpc('chain_brawl_roster', {}).then(function (r) {
      if (!r || r.error) { rosterEl.hidden = true; return; }
      var rows = r.data || [];
      rosterEl.textContent = '';
      rosterEl.hidden = false;
      rosterEl.appendChild(el('h2', 'title-md', 'Army roster'));
      if (!rows.length) { rosterEl.appendChild(el('p', 'small-print', 'No official armies yet. Make one and be the first.')); return; }
      rosterEl.appendChild(el('p', 'small-print', 'Official armies, ranked by recruits. Join one, or invite friends to yours.'));
      var ol = el('ol', 'cb-roster');
      var joined = load().joined;
      rows.forEach(function (row) {
        var a = { name: row.name, color: row.color, style: row.style, points: row.points, custom: true, slug: row.slug, official: true };
        if (!validArmy(a)) return;
        var li = el('li', 'cb-roster-row');
        li.appendChild(unitIcon(a, 32));
        var info = el('div', 'cb-mine-info');
        info.appendChild(el('b', null, a.name));
        info.appendChild(el('span', 'small-print', row.recruits + ' recruits · ' + row.wins + ' wins'));
        li.appendChild(info);
        var b = el('button', 'btn btn--small', joined === a.slug ? 'Your army' : 'Join');
        b.type = 'button';
        b.disabled = joined === a.slug;
        b.addEventListener('click', function () {
          keepArmy(a); joinOfficial(a.slug); playerDef = a; setMode('conquest'); newBattle('conquest');
          stage.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
        });
        li.appendChild(b);
        ol.appendChild(li);
      });
      rosterEl.appendChild(ol);
    }, function () { rosterEl.hidden = true; });
  }

  // ---------- Facts ----------
  function renderFacts(root, data) {
    root.textContent = '';
    root.appendChild(el('h2', 'title-md', 'Meet the armies'));
    var grid = el('div', 'cb-facts');
    BUILT_IN.forEach(function (d) {
      var f = data[d.id] || {};
      var card = el('div', 'cb-fact');
      card.style.setProperty('--c', d.color);
      var head = el('div', 'cb-fact-head');
      head.appendChild(unitIcon(d, 36));
      var h = el('div');
      h.appendChild(el('b', null, d.name));
      h.appendChild(el('span', 'small-print', f.unit || STYLES[d.style].label));
      head.appendChild(h);
      card.appendChild(head);
      if (f.special) card.appendChild(el('p', 'cb-fact-special', f.special));
      if (f.fact) card.appendChild(el('p', 'small-print', 'Real life: ' + f.fact));
      grid.appendChild(card);
    });
    root.appendChild(grid);
    root.appendChild(el('p', 'small-print', 'Game numbers are for fun, not a rating of any chain.'));
  }

  // ---------- Page ----------
  function setMode(m) {
    mode = m;
    if (modeBtns) Array.prototype.forEach.call(modeBtns.children, function (b) { b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'); });
    if (newMapBtn) newMapBtn.textContent = m === 'sandbox' ? 'Clear the map' : 'New map';
  }
  var newMapBtn = null;

  function readInvite() {
    var q = new URLSearchParams(location.search);
    var code = q.get('army');
    if (!code) return;
    var a = decodeArmy(code);
    if (!a) return;
    var slug = q.get('join');
    if (slug && !/^[a-z0-9-]{2,40}$/.test(slug)) slug = null;
    a.slug = slug || null;
    invited = { army: a, slug: slug, official: false };
    playerDef = a;
    if (slug && window.Web3Auth && window.Web3Auth.client) {
      window.Web3Auth.client.rpc('chain_brawl_army', { p_slug: slug }).then(function (r) {
        var row = r && r.data && r.data[0];
        if (row && invited && invited.slug === slug) { invited.official = true; invited.recruits = row.recruits; a.official = true; showOverlay(); }
      }, function () {});
    }
  }

  function init() {
    var app = document.getElementById('app');
    if (!app) return;
    app.textContent = '';

    var top = el('div', 'cb-top');
    modeBtns = el('div', 'cb-modes');
    modeBtns.setAttribute('role', 'group');
    modeBtns.setAttribute('aria-label', 'Mode');
    [['conquest', 'Conquest'], ['sandbox', 'Sandbox']].forEach(function (m) {
      var b = el('button', 'cb-mode', m[1]);
      b.type = 'button'; b.dataset.mode = m[0];
      b.addEventListener('click', function () {
        setMode(m[0]);
        newBattle(m[0]);
        if (m[0] === 'sandbox') G.running = true;
      });
      modeBtns.appendChild(b);
    });
    top.appendChild(modeBtns);
    timerEl = el('span', 'cb-timer', '2:00');
    timerEl.setAttribute('aria-label', 'Time left');
    top.appendChild(timerEl);
    newMapBtn = el('button', 'btn btn--small cb-newmap', 'New map');
    newMapBtn.type = 'button';
    newMapBtn.addEventListener('click', function () { var wasRunning = mode === 'sandbox'; newBattle(mode); if (wasRunning) G.running = true; });
    top.appendChild(newMapBtn);
    app.appendChild(top);

    scoreBar = el('div', 'cb-score');
    scoreBar.setAttribute('role', 'img');
    app.appendChild(scoreBar);

    stage = el('div', 'cb-stage');
    canvas = el('canvas', 'cb-canvas');
    canvas.setAttribute('aria-label', 'World map. Drag to paint your army.');
    canvas.setAttribute('role', 'img');
    ctx = canvas.getContext('2d');
    stage.appendChild(canvas);
    ticker = el('div', 'cb-ticker');
    ticker.setAttribute('aria-live', 'polite');
    stage.appendChild(ticker);
    overlay = el('div', 'cb-overlay');
    overlay.hidden = true;
    stage.appendChild(overlay);
    app.appendChild(stage);

    trayEl = el('div', 'cb-tray');
    app.appendChild(trayEl);
    hintEl = el('p', 'small-print cb-hint');
    app.appendChild(hintEl);

    mineEl = el('section', 'card stack stack--tight cb-card');
    mineEl.hidden = true;
    var maker = el('section', 'card stack stack--tight cb-card');
    maker.id = 'make';
    rosterEl = el('section', 'card stack stack--tight cb-card');
    rosterEl.hidden = true;
    var factsEl = el('section', 'card stack stack--tight cb-card');
    app.appendChild(maker);
    app.appendChild(mineEl);
    app.appendChild(rosterEl);
    app.appendChild(factsEl);

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    var rt = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        if (!G) return;
        var gs = gridSize();
        if (gs.cols !== G.cols) { var r = G.running && mode === 'sandbox'; newBattle(mode); if (r) G.running = true; } else resize();
      }, 150);
    });

    renderMaker(maker);
    renderMine();
    renderFacts(factsEl, facts);
    fetch('../data/chain-brawl.json').then(function (r) { return r.json(); }).then(function (d) {
      (d.armies || []).forEach(function (a) { facts[a.id] = a; });
      renderFacts(factsEl, facts);
    }).catch(function () {});

    readInvite();
    setMode('conquest');
    newBattle('conquest');
    requestAnimationFrame(frame);

    var onAuth = function () {
      loadRoster();
      var later = load().joinLater;
      if (later && auth()) { save({ joinLater: null }); rpc('chain_brawl_join', { p_slug: later }).then(loadRoster).catch(function () {}); }
    };
    if (window.Web3Auth) { window.Web3Auth.onChange(onAuth); loadRoster(); }
    else document.addEventListener('web3auth:ready', function () { window.Web3Auth.onChange(onAuth); loadRoster(); }, { once: true });
  }

  window.ChainBrawl = {
    STYLES: STYLES, BUILT_IN: BUILT_IN, encodeArmy: encodeArmy, decodeArmy: decodeArmy, nameProblem: nameProblem, validArmy: validArmy,
    state: function () { return G; }, start: function () { if (G) { overlay.hidden = true; G.running = true; } }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
