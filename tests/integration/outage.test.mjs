import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frames } from '../helpers/boot.mjs';
import { loadPage, read, resetGlobals, runScript } from '../helpers/site.mjs';

/* AUTOMATION: try to break it (js/outage.js). The renderer needs WebGL, so a
   small network stands in for it here; the page is the real one. */
const NODES = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y]) => ({ x, y, z: 0, rad: 0.02 }));
const EDGES = [[0, 1], [0, 2], [0, 3], [0, 4]].map(([i, j]) => ({ i, j }));

const down = (k) => window.SUBSTRATE.down[k];
const at = (k) => ({ clientX: 500 + NODES[k].x * 200, clientY: 400 + NODES[k].y * 200 });
const click = (k, target = document.body) =>
  target.dispatchEvent(new MouseEvent('click', { ...at(k), bubbles: true }));
const pane = () => document.querySelector('.pane--field');

function start({ graph = true, reducedMotion = false } = {}) {
  resetGlobals();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] });
  loadPage({ search: '?skip', reducedMotion });
  ['lifecycle', 'isolate', 'dormancy', 'outage'].forEach(runScript);
  window.SUBSTRATE = {
    down: new Float32Array(64), touch: -1, shock: [0, 0, 0, 9], reroute: vi.fn(),
    graph: () => (graph ? { nodes: NODES, edges: EDGES } : null),
    project: (x, y) => ({ x: 500 + x * 200, y: 400 + y * 200 }),
  };
  window.PAGE.mount(document);
  pane().classList.add('is-live');
  frames(2);
}
beforeEach(() => start());
afterEach(() => window.PAGE.unmount());

describe('try to break it', () => {
  it('says nothing about itself on the page', () => {
    expect(pane().textContent).not.toMatch(/break it|running\.|click any/i);
  });

  it('does nothing without the renderer', () => {
    window.PAGE.unmount();
    start({ graph: false });
    expect(window.OUTAGE).toBeUndefined();
    click(0); frames(40);
    expect(down(0)).toBe(0);
  });

  it('knocks out the node that is clicked, and sends its links round it', () => {
    click(0); frames(40);
    expect(window.SUBSTRATE.down[0]).toBe(1);
    expect(window.SUBSTRATE.reroute.mock.calls.map((c) => c[0]).sort()).toEqual([0, 1, 2, 3]);
  });

  it('puts it back without being asked', () => {
    click(0); frames(260);
    expect(down(0)).toBe(0);
  });

  it('leaves the links and the callouts alone, and every other section', () => {
    click(0, document.querySelector('.auto__out b')); frames(5);
    expect(down(0)).toBe(0);
    pane().classList.remove('is-live');
    click(0); frames(5);
    expect(down(0)).toBe(0);
  });

  it('marks the node under the pointer', () => {
    window.dispatchEvent(new PointerEvent('pointermove', { ...at(2), pointerType: 'mouse' })); frames(2);
    expect(window.SUBSTRATE.touch).toBe(2);
    expect(document.documentElement.classList).toContain('is-aiming');
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 5, clientY: 5, pointerType: 'mouse' })); frames(2);
    expect(window.SUBSTRATE.touch).toBe(-1);
  });

  it('cuts a project route, finds the way round, and gives the old one back', () => {
    const seeds = [[1, 0, 0], [0, 0, 0], [-1, 0, 0]];
    expect(window.OUTAGE.route(seeds)).toBeUndefined();
    click(0);
    expect(window.OUTAGE.route(seeds)).toBeNull();
    frames(40);
    const way = window.OUTAGE.route(seeds);
    expect(way).toHaveLength(3);
    expect(way).not.toContainEqual([0, 0, 0]);
    frames(260);
    expect(window.OUTAGE.route(seeds)).toBeUndefined();
  });

  it('has no motion for someone who asked for none', () => {
    window.PAGE.unmount();
    start({ reducedMotion: true });
    click(0); frames(2);
    expect(window.SUBSTRATE.down[0]).toBe(1);
    expect(window.SUBSTRATE.shock[3]).toBe(9);
  });

  it('leaves no hole of its own round the pointer in this section', () => {
    expect(read('js/substrate.js')).toMatch(/open = .*Math\.max\(0, 1 - 2\.5 \* netNow\)/);
  });
});
