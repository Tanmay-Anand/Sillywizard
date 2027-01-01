/* ==========================================================================
   sway.js — he hangs from his hat.

   His feet used to be nailed down: the turn began at nothing at the base and
   only grew to a full one by the eyes. Now the hat goes where he is looking and
   the rest hangs under it on a spring, so a quick look leaves his feet behind,
   they swing past, and they settle.

   Numbers only. js/substrate.js hands in where the head is each frame and bends
   him by what comes back, in BUILD and nowhere else: in every other section he
   is already something else.
   ========================================================================== */
window.SWAY = function (opts) {
  'use strict';
  var still = !!(opts && opts.still), phone = !!(opts && opts.phone);
  var REACH = 0.16;              // how far the hat travels for a full look
  var MOST = 0.62;               // and the furthest his feet may trail, in radians
  var side = [0, 0], tip = [0, 0], turn = [0, 0], hat = null, up = 0;

  /* A damped spring, one step: [where, how fast] towards `to`. */
  function pull(s, to, k, c, dt) {
    s[1] += ((to - s[0]) * k - s[1] * c) * dt;
    s[0] += s[1] * dt;
  }
  function within(v) { return v < -MOST ? -MOST : (v > MOST ? MOST : v); }

  /* look: [x, y] the head now. want: where y is going. aloft: he is off the
     ground, or still standing on it while the opening builds him. */
  return function step(dt, t, look, want, aloft) {
    up = still ? (aloft ? 1 : 0) : Math.max(0, Math.min(1, up + (aloft ? dt / 0.9 : -dt / 0.3)));
    var x = look[0] * REACH;
    if (hat === null) { hat = x; turn[0] = look[0]; }
    if (still) return { side: 0, tip: 0, turn: look[0], lift: 0.045, slide: x, free: up };
    var speed = dt > 0 ? (x - hat) / dt : 0; hat = x;
    pull(side, -speed * 1.5, 26, 2.1, dt);
    pull(tip, -(want - look[1]) * 0.9, 22, 2.1, dt);
    pull(turn, look[0], 16, 2.6, dt);
    side[0] = within(side[0]); tip[0] = within(tip[0]);
    /* No pointer on a phone, so there the breeze does a little more. */
    return {
      side: side[0] + Math.sin(t * 0.9) * (phone ? 0.055 : 0.022),
      tip: tip[0],
      turn: turn[0],
      lift: 0.045 + Math.sin(t * 1.5) * 0.020,
      slide: x,
      free: up * up * (3 - 2 * up)
    };
  };
};
