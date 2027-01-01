import { beforeAll, describe, expect, it } from 'vitest';
import { read, runScript } from '../helpers/site.mjs';

/* js/sway.js: he hangs from his hat, and his feet follow. */
beforeAll(() => runScript('sway'));
const DT = 1 / 60;
/* Look from a to b the way the head does, and keep what comes back. */
const look = (step, a, b, seconds = 6, t0 = 0) => {
  let x = a; const out = [];
  for (let i = 0; i < seconds / DT; i++) { x += (b - x) * DT * 2.6; out.push(step(DT, t0, [x, 0], 0, true)); }
  return out;
};

describe('he hangs from his hat', () => {
  it('a look to the right leaves his feet to the left, then they swing past and settle', () => {
    const out = look(window.SWAY(), -0.46, 0.46).map((o) => o.side);
    expect(Math.min(...out)).toBeLessThan(-0.2);
    expect(Math.max(...out)).toBeGreaterThan(0.05);
    expect(Math.abs(out[out.length - 1])).toBeLessThan(0.03);
  });

  it('his feet turn later than his head, and end up facing the same way', () => {
    const out = look(window.SWAY(), -0.46, 0.46);
    expect(out[10].turn).toBeLessThan(out[10].slide / 0.16);
    expect(out[out.length - 1].turn).toBeCloseTo(0.46, 1);
  });

  it('never swings further than it should, however hard it is shaken', () => {
    const step = window.SWAY(); let far = 0;
    for (let i = 0; i < 600; i++) far = Math.max(far, Math.abs(step(0.1, 0, [i % 2 ? 0.46 : -0.46, 0.2], -0.2, true).side));
    expect(far).toBeLessThanOrEqual(0.62); expect(Number.isFinite(far)).toBe(true);
  });

  it('stands on the ground until he is let go, then is lifted, not dropped in', () => {
    const step = window.SWAY();
    for (let i = 0; i < 60; i++) expect(step(DT, 0, [0, 0], 0, false).free).toBe(0);
    const first = step(DT, 0, [0, 0], 0, true).free;
    expect(first).toBeGreaterThan(0); expect(first).toBeLessThan(0.02);
    for (let i = 0; i < 70; i++) step(DT, 0, [0, 0], 0, true);
    expect(step(DT, 0, [0, 0], 0, true).free).toBe(1);
  });

  it('has no swing and no breeze for someone who asked for no motion', () => {
    look(window.SWAY({ still: true }), -0.46, 0.46, 1).forEach((o) => {
      expect(o.side).toBe(0); expect(o.lift).toBe(0.045); expect(o.free).toBe(1);
    });
  });

  it('only in BUILD, and not before his eyes have come on', () => {
    const js = read('js/substrate.js');
    expect(js).toMatch(/uHang, a === 0 \? hang\.free \* \(1 - m\) : 0/);
    expect(js).toMatch(/!OP \|\| inT > OP\.turns/);
  });
});
