/* ==========================================================================
   hud.js — the scroll line.

   The last of an instrument panel. The log, OBSERVER, UPTIME, STATE,
   COHERENCE, the phase and then the map in the corner with its dot were each
   removed at the owner's request. What is left is the line that shows how far
   through the page you are, and it is the real scroll. No wall clock either:
   it told every visitor roughly where the owner lives.
   ========================================================================== */
window.PAGE.register('hud', function (scope) {
  'use strict';

  var elProgBar = scope.querySelector('[data-hud-progbar]');

  /* ---- the frame --------------------------------------------------------- */
  var raf = 0;
  function tick() {
    raf = requestAnimationFrame(tick);
    var S = window.SUBSTRATE;
    if (!S) return;

    var pr = S.scrollProgress || 0;
    if (elProgBar) elProgBar.style.width = (pr * 100) + '%';
  }
  raf = requestAnimationFrame(tick);

  return function teardown() {
    cancelAnimationFrame(raf);
  };
});
