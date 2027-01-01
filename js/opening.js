/* ==========================================================================
   opening.js — how he arrives.

   He is a patchwork, so he is laid like one: a square at a time from the ground
   up, then the instruments, then the hat comes down on top and the body gives
   under it. He is built looking away. Last his eyes come on, and he turns.

   It is the one thing on the page that plays by itself, once per load. The words
   are there from the first frame, a moving pointer does not cut it short (it
   used to, and he snapped into place for nearly everybody), and scrolling away
   runs it on fast. A phone that runs the live figure gets it too; one that shows
   the still picture does not. Not for reduced motion, a shared #section link or ?skip.

   This file only says where every point starts and when it sets off. The vertex
   shader in js/substrate.js moves them.
   ========================================================================== */
window.OPENING = function (home, anchor, layer, layers, N) {
  'use strict';
  var from = new Float32Array(N * 3);
  /* When a point appears and sets off, and how: seconds of travel, plus ten for
     one that drops and settles, plus twenty for one that falls and bounces. */
  var when = new Float32Array(N * 2);
  var SMOOTH = 0, SETTLE = 10, BOUNCE = 20;
  var seed = 7;
  function r() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  /* THE SQUARES, in the order they are laid: the fields of buildPanel() in
     js/substrate.js as x0, y0, x1, y1, and FIELD to find them by layer number.
     Move a field there and it moves here. */
  var T = [
    [0.10, 0.115, 0.335, 0.26], [-0.13, 0.115, 0.10, 0.30], [-0.335, 0.26, -0.13, 0.50],
    [0.20, 0.44, 0.335, 0.70], [-0.335, 0.50, -0.16, 0.72],
    [0.16, 0.70, 0.335, 0.885], [-0.335, 0.72, -0.06, 0.885], [-0.06, 0.75, 0.16, 0.885]];
  var FIELD = { 2: 6, 3: 7, 4: 5, 5: 4, 6: 3, 7: 2, 8: 1, 9: 0 };

  var START = 0.20, STEP = 0.16, TILE = 0.40;
  var PARTS = START + STEP * T.length + 0.16;
  var HAT = PARTS + 0.42, FALL = 0.62, LANDS = HAT + FALL * 0.55;
  var EYE = LANDS + 0.42;
  var turn = T.map(function (_, i) { return (i % 2 ? 1 : -1) * (0.35 + r() * 0.5); });
  var side = T.map(function (_, i) { return (i % 2 ? 1 : -1) * (0.10 + r() * 0.25); });

  /* The square a point of the backing board lies under, or -1 between them. */
  function under(x, y) {
    var b = -1;
    T.forEach(function (t, i) { if (x >= t[0] && x <= t[2] && y >= t[1] && y <= t[3]) b = i; });
    return b;
  }
  /* A piece before it comes down: turned about its middle, scaled, and moved. */
  function piece(i, cx, cy, angle, dx, dy, dz, at, len, how, scale) {
    var x = (home[i*3] - cx) * scale, y = (home[i*3+1] - cy) * scale;
    var c = Math.cos(angle), s = Math.sin(angle);
    from[i*3]   = cx + x*c - y*s + dx;
    from[i*3+1] = cy + x*s + y*c + dy;
    from[i*3+2] = home[i*3+2] + dz;
    when[i*2] = at; when[i*2+1] = len + how;
  }

  for (var i = 0; i < N; i++) {
    var x = home[i*3], y = home[i*3+1], L = Math.round(layer[i] * layers), k, t;
    if (L >= layers && y > 0.5) {                        // the hat, whole
      piece(i, 0, 0.93, -0.22, 0.10, 1.05, 0, HAT, FALL, BOUNCE, 1);
    } else if (anchor[i] > 0.5) {                        // the eyes, out of their middles
      piece(i, x < 0 ? -0.150 : 0.170, 0.589, 1.2, 0, 0, 0, EYE, 0.34, SETTLE, 0.02);
    } else if (L === 1 && under(x, y) < 0) {             // the bare board, already there
      piece(i, x, y, 0, 0, 0, 0, 0.05 + r() * 0.5, 0.01, SMOOTH, 1);
    } else if (L <= 9) {                                 // a square
      k = L === 1 ? under(x, y) : FIELD[L]; t = T[k];
      piece(i, (t[0] + t[2]) / 2, (t[1] + t[3]) / 2, turn[k], side[k], 0.34, 1.25, START + STEP * k, TILE, SETTLE, 1);
    } else if (L === 10) {                               // the rule is drawn across
      piece(i, x, y, 0, 0, 0, 0, PARTS + 0.35 * (x + 0.335) / 0.67, 0.01, SMOOTH, 1);
    } else if (L <= 15) {                                // the slot slides in
      piece(i, -0.141, 0.59, 0, -0.5, 0, 0.1, PARTS + 0.05, 0.36, SETTLE, 1);
    } else if (L <= 30) {                                // the dial's ticks wind on
      piece(i, 0.170, 0.588, 2.6, 0.02, 0, 0.5, PARTS + 0.10 + (L - 19) * 0.012, 0.36, SETTLE, 1.5);
    } else if (L <= 32) {                                // the plumb line drops
      piece(i, 0.006, 0.7, 0, 0, 0.55, 0.05, PARTS + 0.14, 0.34, SETTLE, 1);
    } else {                                             // the mouth, a bar at a time
      piece(i, x, 0.211, 0, 0, -0.01, 0, PARTS + 0.10 + (L - 33) * 0.028, 0.10, SMOOTH, 0.1);
    }
  }
  return { from: from, when: when, lands: LANDS, eyes: EYE, turns: EYE + 0.15, end: EYE + 1.1,
           away: -0.42 };                                // how far he looks aside meanwhile
};
