import { beforeAll, describe, expect, it } from 'vitest';
import { runScript } from '../helpers/site.mjs';

/* js/lookbook.js: which project a scroll position is on, and which layout a
   set of pictures gets. */
let M;
beforeAll(() => { window.PAGE = { register() {} }; runScript('lookbook'); M = window.BOOK_MATH; });

describe('stepAt', () => {
  it('starts on the first and ends on the last, whatever the scroll overshoots to', () => {
    expect(M.stepAt(0, 7, -1)).toBe(0);
    expect(M.stepAt(1, 7, 6)).toBe(6);
    expect(M.stepAt(-3, 7, 0)).toBe(0);
    expect(M.stepAt(9, 7, 6)).toBe(6);
  });

  it('does not flicker on a boundary: it takes a little more than the line to leave', () => {
    const line = 3 / 7;
    expect(M.stepAt(line + 0.005, 7, 2)).toBe(2);
    expect(M.stepAt(line - 0.005, 7, 3)).toBe(3);
    expect(M.stepAt(line + 0.03, 7, 2)).toBe(3);
  });

  it('jumps straight there when more than one step is crossed at once', () => {
    expect(M.stepAt(0.99, 7, 0)).toBe(6);
  });
});

describe('spread', () => {
  it('reads the layout off the shapes', () => {
    expect(M.spread([1.6, 1.33])).toBe('pair');
    expect(M.spread([1.61, 0.45])).toBe('desk-phone');
    expect(M.spread([0.45, 0.45])).toBe('phones');
    expect(M.spread([1.02])).toBe('single');
    expect(M.spread([2.63])).toBe('mark');
  });
});
