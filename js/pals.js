// The web3.toys mascots: the bull holding up the web3 block and the bear
// with a toy robot (images/home/hero-*.webp). Web3Pals.html(kind) draws
// them: 'pair' (both, side by side), 'bull' or 'bear'. Web3Pals.follow()
// makes every drawn set lean toward the mouse, eased so it glides; the
// bull and bear sit at two depths. Off on touch screens and when motion
// is reduced (they only bob there, from the CSS).

(function () {
  var me = document.currentScript;
  var dir = me ? new URL('../images/home/', me.src).href : 'images/home/';
  var IMG = {
    bull: '<img class="hh-pal hh-pal--bull" src="' + dir + 'hero-bull.webp" width="211" height="440" alt="" decoding="async">',
    bear: '<img class="hh-pal hh-pal--bear" src="' + dir + 'hero-bear.webp" width="225" height="356" alt="" decoding="async">'
  };

  function html(kind, extra) {
    kind = kind === 'bull' || kind === 'bear' ? kind : 'pair';
    return '<span class="hh-pals hh-pals--' + kind + (extra ? ' ' + extra : '') + '" aria-hidden="true"><span class="hh-pals-in">' +
      (kind === 'pair' ? IMG.bull + IMG.bear : IMG[kind]) + '</span></span>';
  }

  var on = false, tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  function tick() {
    x += (tx - x) * 0.08; y += (ty - y) * 0.08;
    var sets = document.querySelectorAll('.hh-pals-in');
    for (var i = 0; i < sets.length; i++) {
      sets[i].style.setProperty('--mx', x.toFixed(3));
      sets[i].style.setProperty('--my', y.toFixed(3));
    }
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0;
  }
  function aim(nx, ny) { tx = nx; ty = ny; if (!raf) raf = requestAnimationFrame(tick); }
  function clamp(v) { return Math.max(-1, Math.min(1, v)); }

  function follow() {
    if (on || !window.matchMedia) return;
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    on = true;
    window.addEventListener('pointermove', function (e) {
      aim(clamp(e.clientX / innerWidth * 2 - 1), clamp(e.clientY / innerHeight * 2 - 1));
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { aim(0, 0); });
  }

  window.Web3Pals = { html: html, follow: follow };
})();
