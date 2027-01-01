import { describe, it, expect, beforeAll } from 'vitest';
import { runScript } from '../helpers/site.mjs';

/* js/outage.js: the network that mends itself, as plain arithmetic. */
let M;
beforeAll(() => { runScript('lifecycle'); runScript('outage'); M = window.OUTAGE_MATH; });

/* A hub (0) with four round it, and a tail: 4 - 5. */
const nodes = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [0, -2]].map(([x, y]) => ({ x, y, z: 0, rad: 0.1 }));
const edges = [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5]].map(([i, j]) => ({ i, j }));
const none = () => nodes.map(() => false);
const without = (...k) => nodes.map((_, i) => k.includes(i));

describe('the links of a broken node', () => {
  it('close into a ring round the gap, using every link once', () => {
    const b = M.bypass(0, nodes, edges, without(0));
    expect(b.map((x) => x[0]).sort()).toEqual([0, 1, 2, 3]);
    b.forEach(([e, from, to]) => {
      expect([edges[e].i, edges[e].j]).toContain(from);
      expect(from).not.toBe(0); expect(to).not.toBe(0); expect(to).not.toBe(from);
    });
    expect(b.map((x) => x[1]).sort()).toEqual(b.map((x) => x[2]).sort());
  });
  it('never lead to another broken node', () => {
    M.bypass(0, nodes, edges, without(0, 2)).forEach(([, from, to]) => {
      expect(from).not.toBe(2); expect(to).not.toBe(2);
    });
  });
  it('fold up when there is only one neighbour left', () => {
    expect(M.bypass(5, nodes, edges, without(5))).toEqual([[4, 4, 4]]);
  });
});

describe('the way round', () => {
  it('is the short way when nothing is broken', () => {
    expect(M.way(nodes, edges, none(), 1, 3)).toEqual([1, 0, 3]);
  });
  it('avoids what is down, by way of the detour', () => {
    const w = M.way(nodes, edges, without(0), 1, 3);
    expect(w).toHaveLength(3); expect(w).not.toContain(0);
  });
  it('starts and ends at the nearest node still up', () => {
    const w = M.way(nodes, edges, without(5), 5, 1);
    expect(w[0]).toBe(4); expect(w[w.length - 1]).toBe(1);
  });
  it('is null when there is no way, and when everything is down', () => {
    expect(M.way([...nodes, { x: 9, y: 9, z: 0, rad: 0.1 }], edges, [...none(), false], 0, 6)).toBeNull();
    expect(M.way(nodes, edges, nodes.map(() => true), 0, 1)).toBeNull();
  });
});

describe('the repair crew', () => {
  const run = (n) => {
    const c = M.crew(); let t = 0; const order = [];
    for (let k = 0; k < n; k++) c.hit(k);
    while (c.waiting() && t < 120) { order.push(...c.step(0.05)); t += 0.05; }
    return { t, order };
  };
  it('takes a moment to notice, then mends one at a time in order', () => {
    const c = M.crew(); c.hit(7);
    expect(c.step(M.NOTICE)).toEqual([]);
    expect(c.step(1)).toEqual([7]);
    expect(run(4).order).toEqual([0, 1, 2, 3]);
  });
  it('takes longer the more is broken, but never a minute', () => {
    expect(run(4).t).toBeGreaterThan(run(1).t + 1);
    expect(run(12).t).toBeGreaterThan(run(4).t);
    expect(run(64).t).toBeLessThan(25);
  });
  it('does not queue the same node twice', () => {
    const c = M.crew(); c.hit(1);
    expect(c.hit(1)).toBe(false); expect(c.waiting()).toBe(1);
  });
});
