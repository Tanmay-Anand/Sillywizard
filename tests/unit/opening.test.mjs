import { beforeAll, describe, expect, it } from 'vitest';
import { read, runScript } from '../helpers/site.mjs';

/* js/opening.js: where every point starts, and when it sets off. */
const LAYERS = 43;
/* [x, y, layer, is an eye] : one point of each kind of piece. */
const KINDS = {
  board: [0.05, 0.5, 1], firstSquare: [0.2, 0.2, 9], underSquare: [0.2, 0.2, 1], lastSquare: [0.05, 0.8, 3],
  rule: [0, 0.436, 10], slot: [-0.1, 0.59, 11], eye: [-0.15, 0.59, 12, 1], tick: [0.28, 0.588, 19],
  nose: [0.006, 0.5, 31], mouth: [0, 0.21, 38], lastMouthBar: [0.07, 0.21, 43], hat: [0, 1.2, 43],
};
let O, at;
beforeAll(() => {
  runScript('opening');
  const k = Object.values(KINDS);
  const home = new Float32Array(k.flatMap(([x, y]) => [x, y, 0]));
  O = window.OPENING(home, new Float32Array(k.map((p) => p[3] || 0)), new Float32Array(k.map((p) => p[2] / LAYERS)), LAYERS, k.length);
  at = Object.fromEntries(Object.keys(KINDS).map((n, i) => [n, {
    start: O.when[i * 2], len: O.when[i * 2 + 1] % 10, how: Math.floor(O.when[i * 2 + 1] / 10),
    from: [...O.from.slice(i * 3, i * 3 + 3)], home: [...home.slice(i * 3, i * 3 + 3)],
  }]));
});

describe('he is laid in order', () => {
  it('squares from the ground up, then the instruments, then the hat, then the eyes', () => {
    const order = ['firstSquare', 'lastSquare', 'rule', 'hat', 'eye'].map((n) => at[n].start);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    ['slot', 'tick', 'nose', 'mouth', 'lastMouthBar'].forEach((n) => {
      expect(at[n].start, n).toBeGreaterThan(at.lastSquare.start);
      expect(at[n].start, n).toBeLessThan(at.hat.start);
    });
  });
  it('the board under a square comes with it, and the bare board does not move', () => {
    expect(at.underSquare).toEqual(at.firstSquare);
    at.board.from.forEach((v, i) => expect(v).toBeCloseTo(at.board.home[i]));
  });
  it('only the hat falls and bounces, and the eyes wait for it to land', () => {
    Object.entries(at).forEach(([n, p]) => expect(p.how === 2, n).toBe(n === 'hat'));
    expect(at.hat.from[1]).toBeGreaterThan(at.hat.home[1] + 0.8);
    expect(O.lands).toBeLessThan(O.eyes);
  });
  it('every piece is home before it ends, in about three seconds and a look', () => {
    Object.entries(at).forEach(([n, p]) => {
      expect(p.len, n).toBeGreaterThan(0);
      expect(p.start + p.len, n).toBeLessThan(O.end);
      p.from.forEach((v) => expect(Number.isFinite(v)).toBe(true));
    });
    expect(O.eyes).toBeLessThan(3.2); expect(O.end).toBeLessThan(4.5);
  });
});

it('the squares are the fields the collage is built from', () => {
  const nums = (s) => s.match(/\[-?[\d.]+, -?[\d.]+, -?[\d.]+, -?[\d.]+/g).map((t) => t.slice(1));
  const fields = nums(/var F = \[([\s\S]*?)\];/.exec(read('js/substrate.js'))[1]);
  const laid = nums(/var T = \[([\s\S]*?)\];/.exec(read('js/opening.js'))[1]);
  expect([...laid].sort()).toEqual([...fields].sort());
});

it('a moving pointer does not end it, and a live phone gets it before the renderer', () => {
  const ends = read('js/substrate.js').match(/.*endOpening\(\);/g);
  expect(ends).toHaveLength(1);
  expect(ends[0]).toContain('if (inT > OP.end || state.progress >= 1)');
  const files = /LIVE_FILES\s*=\s*\[([^\]]*)\]/.exec(read('js/mobile.js'))[1];
  expect(files.indexOf('opening')).toBeGreaterThan(-1);
  expect(files.indexOf('opening')).toBeLessThan(files.indexOf('substrate'));
});
