/* ==========================================================================
   outage.js — AUTOMATION says "Work that runs without me". Try to break it.

   A click on a node of the globe knocks it out. Nothing says so: the node under
   the pointer turns blue, and that is the whole invitation. Its links swing round to join its neighbours, the
   three projects' routes find another way through, and a repair queue puts the
   node back without being asked.

   NOTHING HERE IS STAGED. The globe is drawn from a real graph of nodes and
   links (makeSwarm in js/substrate.js). The detour is a shortest path over the
   links that are left. One repair at a time, so breaking more takes longer to mend, and that is the whole game:
   no score, nothing to win, nothing a reader has to do to read the page.

   js/substrate.js moves the points, js/annot.js draws the routes, this decides.
   ========================================================================== */
window.OUTAGE_MATH = (function () {
  'use strict';
  var NOTICE = 1.1;              // seconds before the first repair starts
  /* One crew, and a longer queue makes it hurry, or sixty-four would be a
     minute of waiting. */
  function each(waiting) { return 0.9 / (1 + waiting / 8); }

  /* What the links of a broken node do: each goes from the neighbour it still
     has to the next neighbour round, so the gap closes into a ring. Returns
     [link, from, to]. A neighbour with no one left to reach keeps its own
     end, and the link folds up into it. */
  function bypass(k, nodes, edges, dead) {
    var C = nodes[k], near = [];
    edges.forEach(function (e, n) {
      var o = e.i === k ? e.j : (e.j === k ? e.i : -1);
      if (o < 0 || dead[o]) return;
      near.push({ e: n, o: o, a: Math.atan2(nodes[o].y - C.y, nodes[o].x - C.x) });
    });
    near.sort(function (p, q) { return p.a - q.a; });
    return near.map(function (p, n) { return [p.e, p.o, near[(n + 1) % near.length].o]; });
  }

  function gap(p, q) { var x = p.x - q.x, y = p.y - q.y, z = p.z - q.z; return Math.sqrt(x*x + y*y + z*z); }

  /* The shortest way from one node to another over links that are still up,
     detours included. An end that is down is moved to the closest node that
     is not. null if there is no way. */
  function way(nodes, edges, dead, from, to) {
    function up(k) {
      if (!dead[k]) return k;
      var best = -1, bd = 1e9;
      nodes.forEach(function (n, i) {
        var d = gap(n, nodes[k]);
        if (!dead[i] && d < bd) { bd = d; best = i; }
      });
      return best;
    }
    var s = up(from), g = up(to);
    if (s < 0 || g < 0) return null;
    var adj = nodes.map(function () { return []; });
    function join(a, b) { if (a !== b) { adj[a].push(b); adj[b].push(a); } }
    edges.forEach(function (e) { if (!dead[e.i] && !dead[e.j]) join(e.i, e.j); });
    nodes.forEach(function (_, k) {
      if (dead[k]) bypass(k, nodes, edges, dead).forEach(function (b) { join(b[1], b[2]); });
    });
    var dist = nodes.map(function () { return 1e9; }), prev = {}, done = {};
    dist[s] = 0;
    for (;;) {
      var at = -1;
      for (var i = 0; i < nodes.length; i++)
        if (!done[i] && dist[i] < 1e9 && (at < 0 || dist[i] < dist[at])) at = i;
      if (at < 0) return null;
      if (at === g) break;
      done[at] = 1;
      adj[at].forEach(function (o) {
        var d = dist[at] + gap(nodes[at], nodes[o]);
        if (d < dist[o]) { dist[o] = d; prev[o] = at; }
      });
    }
    var out = [g];
    while (out[0] !== s) out.unshift(prev[out[0]]);
    return out;
  }

  /* The queue. hit() adds a node, step() returns the ones mended since. */
  function crew() {
    var q = [], t = 0;
    return {
      waiting: function () { return q.length; },
      hit: function (k) {
        if (q.indexOf(k) >= 0) return false;
        if (!q.length) t = -NOTICE;
        q.push(k);
        return true;
      },
      step: function (dt) {
        var out = [];
        if (!q.length) return out;
        t += dt;
        while (q.length && t >= each(q.length)) { t -= each(q.length); out.push(q.shift()); }
        return out;
      }
    };
  }
  return { NOTICE: NOTICE, each: each, bypass: bypass, way: way, crew: crew };
})();

window.PAGE.register('outage', function (scope) {
  'use strict';
  var pane = scope.querySelector('.pane--field');
  var S = window.SUBSTRATE;
  var G = pane && S && S.graph && S.graph(+pane.getAttribute('data-phase'));
  if (!G || !S.reroute) return;                        // no renderer: nothing to break

  var M = window.OUTAGE_MATH, nodes = G.nodes, edges = G.edges, N = nodes.length;
  var dead = nodes.map(function () { return false; });
  var damage = S.down, links = {}, crew = M.crew();
  var raf = 0, last = 0, ver = 0;
  var reduced = window.DORMANT && window.DORMANT.reduced;
  /* How long a cut route stays cut before it has found its way round. */
  var FIND = 0.4;

  function live() { return pane.classList.contains('is-live'); }

  /* Send the links of every broken node where they now belong. One that is
     still whole is simply told; one already on a detour is walked over. */
  function relink() {
    nodes.forEach(function (_, k) {
      if (!dead[k]) return;
      M.bypass(k, nodes, edges, dead).forEach(function (b) {
        var e = edges[b[0]], a = nodes[b[1]], c = nodes[b[2]];
        var to = [a.x, a.y, a.z, c.x, c.y, c.z], L = links[b[0]];
        var fresh = !L || Math.max(damage[e.i], damage[e.j]) < 0.02;
        if (fresh) { links[b[0]] = { from: to, to: to, t: 1 }; S.reroute(b[0], to); return; }
        if (L.to.join() === to.join()) return;
        L.from = where(L); L.to = to; L.t = 0;
      });
    });
  }
  function where(L) {
    var e = L.t * L.t * (3 - 2 * L.t);
    return L.from.map(function (v, i) { return v + (L.to[i] - v) * e; });
  }

  function hit(k) {
    if (k < 0 || dead[k] || !crew.hit(k)) return;
    dead[k] = true; ver++;
    if (!reduced) S.shock = [nodes[k].x, nodes[k].y, nodes[k].z, 0];
    relink();
  }

  /* ---- aiming ------------------------------------------------------------- */
  var px = -1, py = -1, clear = false;
  var BUSY = 'a, button, .who, .auto__out, .bar, [data-reveal-host]';
  function free(e) { return !(e.target && e.target.closest && e.target.closest(BUSY)); }
  function nearest(x, y) {
    var best = -1, bs = 1e9;
    for (var k = 0; k < N; k++) {
      if (dead[k]) continue;
      var p = S.project(nodes[k].x, nodes[k].y, nodes[k].z);
      if (!p) continue;
      var d = Math.sqrt((p.x - x) * (p.x - x) + (p.y - y) * (p.y - y));
      if (d > 26) continue;
      d -= nodes[k].z * 14;                            // the one in front
      if (d < bs) { bs = d; best = k; }
    }
    return best;
  }
  function onMove(e) { px = e.clientX; py = e.clientY; clear = e.pointerType !== 'touch' && free(e); }
  function onClick(e) { if (live() && free(e)) hit(nearest(e.clientX, e.clientY)); }
  window.addEventListener('pointermove', onMove);
  window.addEventListener('click', onClick);

  /* ---- for js/annot.js ------------------------------------------------------
     Where a project's route goes now. undefined: as drawn. null: cut, and
     still looking. Otherwise the points of the way round. */
  var memo = {};
  window.OUTAGE = {
    route: function (seeds) {
      if (!crew.waiting()) return undefined;
      var id = seeds.join(';'), m = memo[id];
      if (!m) {
        m = memo[id] = { ids: seeds.map(function (s) {
          var best = 0, bd = 1e9;
          nodes.forEach(function (n, i) {
            var d = Math.abs(n.x - s[0]) + Math.abs(n.y - s[1]) + Math.abs(n.z - s[2]);
            if (d < bd) { bd = d; best = i; }
          });
          return best;
        }), ver: -1 };
      }
      if (m.ver !== ver) {
        m.ver = ver;
        m.cut = m.ids.some(function (k) { return dead[k]; });
        var w = m.cut && M.way(nodes, edges, dead, m.ids[0], m.ids[m.ids.length - 1]);
        var key = w ? w.join() : '';
        if (key !== m.key) { m.key = key; m.at = performance.now(); }
        m.pts = w ? w.map(function (k) { return [nodes[k].x, nodes[k].y, nodes[k].z]; }) : null;
      }
      if (!m.cut) return undefined;
      return !reduced && performance.now() - m.at < FIND * 1000 ? null : m.pts;
    }
  };

  /* ---- the frame ------------------------------------------------------------ */
  function tick(now) {
    raf = requestAnimationFrame(tick);
    now = typeof now === 'number' ? now : performance.now();
    var dt = Math.max(0, Math.min(0.1, last ? (now - last) / 1000 : 0)); last = now;

    var over = live() && clear ? nearest(px, py) : -1;
    if (over !== S.touch) {
      S.touch = over;
      document.documentElement.classList.toggle('is-aiming', over >= 0);
    }
    if (S.shock[3] < 9) S.shock[3] += dt;
    var mended = crew.step(dt);
    if (mended.length) {
      mended.forEach(function (k) { dead[k] = false; });
      ver++; relink();
    }
    for (var k = 0; k < N; k++) {
      var want = dead[k] ? 1 : 0;
      if (damage[k] === want) continue;
      damage[k] = reduced ? want
        : (want ? Math.min(1, damage[k] + dt / 0.55) : Math.max(0, damage[k] - dt / 0.9));
    }
    for (var n in links) {
      var L = links[n];
      if (L.t >= 1) continue;
      L.t = reduced ? 1 : Math.min(1, L.t + dt / 0.45);
      S.reroute(+n, where(L));
    }
  }
  raf = requestAnimationFrame(tick);

  return function teardown() {
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('click', onClick);
    document.documentElement.classList.remove('is-aiming');
    for (var k = 0; k < N; k++) damage[k] = 0;
    S.touch = -1;
    delete window.OUTAGE;
  };
});
