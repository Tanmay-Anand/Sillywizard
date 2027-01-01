import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootSite, frames } from '../helpers/boot.mjs';
import { read } from '../helpers/site.mjs';

/* THE DESKTOP BUILD, BOOTED. The virtual scroll, the phase fade, the nav,
   keyboard access and the project reveal on hover. jsdom has no WebGL, so
   the renderer takes its no-WebGL exit - which is itself a path worth
   knowing is safe: everything else must still work without it. */

let run;
beforeEach(() => { run = bootSite({ width: 1440, height: 900, search: '?skip' }); });
afterEach(() => window.PAGE && window.PAGE.unmount());

const panes = () => [...document.querySelectorAll('.pane')];
const btn = (i) => document.querySelector(`.bar__btn[data-goto="${i}"]`);

describe('boot', () => {
  it('mounts every module without a single error', () => {
    frames(5);
    expect(run.errors).toEqual([]);
  });

  it('survives a browser with no WebGL: no renderer, but the page still runs', () => {
    frames(5);
    expect(window.SUBSTRATE).toBeUndefined();
    expect(typeof window.GOTO).toBe('function');
  });

  it('does not mount the phone modules', () => {
    expect(window.PHONE_MATH).toBeUndefined();
    expect(document.documentElement.classList.contains('m-live')).toBe(false);
  });
});

describe('the virtual scroll', () => {
  it('starts on the first phase: it is live and its nav button is on', () => {
    frames(10);
    expect(panes()[0].classList.contains('is-live')).toBe(true);
    expect(btn(0).classList.contains('is-on')).toBe(true);
  });

  it('GOTO eases to a phase: that pane becomes live, the rest fade out', () => {
    window.GOTO(2);
    frames(240);                                   // ~4s: well past the ease
    const live = panes().map((p) => p.classList.contains('is-live'));
    expect(live).toEqual([false, false, true, false]);
    expect(+panes()[2].style.opacity).toBeCloseTo(1, 2);
    expect(+panes()[0].style.opacity).toBe(0);
    expect(btn(2).classList.contains('is-on')).toBe(true);
  });

  it('the nav buttons drive the same scroll', () => {
    btn(3).click();
    frames(240);
    expect(panes()[3].classList.contains('is-live')).toBe(true);
  });

  /* Cancelling Space's keydown cancels the click a button makes from it. */
  it('leaves Space to a focused button, and scrolls with it anywhere else', () => {
    const space = (el, opt = {}) => {
      const e = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true, ...opt });
      el.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(space(btn(3))).toBe(false);
    expect(space(document.body)).toBe(true);
    expect(space(document.body, { shiftKey: true })).toBe(true);
  });

  it('with a renderer, turns the ground to paper for the work, and dark again after it', () => {
    window.SUBSTRATE = {};                          // the renderer's shared state
    window.GOTO(2);
    frames(240);
    expect(window.SUBSTRATE.tear).toBe(1);
    expect(document.body.classList.contains('is-light')).toBe(true);
    window.GOTO(3);
    frames(240);
    expect(window.SUBSTRATE.tear).toBe(0);
    expect(document.body.classList.contains('is-light')).toBe(false);
  });

  /* Whatever is in the last section used to float over the red as pale boxes. */
  it('cuts the last section and the footer along the same torn edge', () => {
    window.SUBSTRATE = {};
    const stage = document.querySelector('#stage'), ftr = document.querySelector('#ftr');
    window.GOTO(3.35);
    frames(240);
    expect(window.SUBSTRATE.tearRed).toBeCloseTo(0.5, 1);
    const ys = (el) => el.style.clipPath.match(/-?[\d.]+% -?[\d.]+%/g).map((p) => p.split(' ').map(parseFloat));
    const below = ys(ftr).slice(0, 97), above = ys(stage).slice(2).reverse();
    expect(above).toHaveLength(97);
    // same columns, and what the section keeps always ends above where the footer starts
    above.forEach(([x, y], i) => { expect(x).toBe(below[i][0]); expect(y).toBeLessThanOrEqual(below[i][1]); });
    window.GOTO(2);
    frames(240);
    expect(stage.style.clipPath).toBe('none');
  });

  it('hands the ground to CSS if the browser takes the WebGL context away', () => {
    const css = document.documentElement.classList;
    expect(css.contains('is-groundless')).toBe(false);
    // jsdom has no WebGL, so tear.js never mounts here: the rule and the hook are checked as text
    expect(read('js/tear.js')).toMatch(/addEventListener\('webglcontextlost', onLost\)/);
    expect(read('css/site.css')).toMatch(/\.is-groundless body\.is-light\{ background:/);
  });

  it('without a renderer, keeps the dark ground - light text never lands on a ground that is not there', () => {
    window.GOTO(2);
    frames(240);
    expect(document.body.classList.contains('is-light')).toBe(false);
  });

  it('a wheel gesture moves forward through the phases', () => {
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 900 * 2.2, cancelable: true }));
    frames(240);
    expect(btn(0).classList.contains('is-on')).toBe(false);
  });
});

describe('keyboard access', () => {
  it('focusing something inside a phase brings that phase on screen', () => {
    const card = document.querySelector('.pcard');
    card.focus();
    frames(240);
    expect(panes()[1].classList.contains('is-live')).toBe(true);
  });
});

/* AUTOMATION, on hover. OPEN SOURCE has the lookbook instead (projects.test.mjs). */
describe('project reveal (hover)', () => {
  const mouse = (el, type) => el.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', bubbles: type === 'pointerdown' }));
  const openLayer = () => document.querySelector('.reveal.is-open');

  beforeEach(() => { window.GOTO(2); frames(240); });

  it('opens the hovered project over the field, with its name', () => {
    const card = document.querySelector('.auto__out');
    mouse(card, 'pointerenter');
    expect(openLayer()).not.toBeNull();
    expect(openLayer().querySelector('.rv__name').textContent).toBe(card.querySelector('b').textContent);
    expect(card.classList.contains('is-active')).toBe(true);
  });

  it('shows the project image frames from its template', () => {
    mouse(document.querySelector('.auto__out'), 'pointerenter');
    expect(openLayer().querySelectorAll('.rv__shot').length).toBeGreaterThanOrEqual(2);
  });

  it('closes after the grace period once the pointer leaves', () => {
    const card = document.querySelector('.auto__out');
    mouse(card, 'pointerenter');
    mouse(card, 'pointerleave');
    expect(openLayer()).not.toBeNull();             // still open inside the grace
    frames(20);                                      // 320ms > 240ms grace
    expect(openLayer()).toBeNull();
  });

  it('closes at once on Escape', () => {
    mouse(document.querySelector('.auto__out'), 'pointerenter');
    expect(openLayer()).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(openLayer()).toBeNull();
  });

  it('moving to another project switches layers instead of closing', () => {
    const [a, b] = document.querySelectorAll('.auto__out');
    mouse(a, 'pointerenter');
    mouse(a, 'pointerleave');
    mouse(b, 'pointerenter');
    const layers = [...document.querySelectorAll('.reveal')];
    expect(layers.filter((l) => l.classList.contains('is-front'))).toHaveLength(1);
    expect(layers.some((l) => l.classList.contains('is-fading'))).toBe(true);
    expect(b.classList.contains('is-active')).toBe(true);
    expect(a.classList.contains('is-active')).toBe(false);
  });

  it('never shows the phone close button on desktop', () => {
    mouse(document.querySelector('.auto__out'), 'pointerenter');
    expect(document.querySelector('.rv__close')).toBeNull();
  });

  it('is built only where there is no lookbook', () => {
    expect(document.querySelectorAll('.pane--field .reveal')).toHaveLength(2);
    expect(document.querySelectorAll('.pane--dispersal .reveal')).toHaveLength(0);
  });

  it('opens an AUTOMATION callout inside the AUTOMATION pane', () => {
    window.GOTO(2); frames(240);
    const out = document.querySelector('.auto__out[data-reveal]');
    mouse(out, 'pointerenter');
    const open = document.querySelector('.reveal.is-open');
    expect(open).not.toBeNull();
    expect(open.closest('.pane--field')).not.toBeNull();
    expect(open.querySelector('.rv__name').textContent).toBe(out.querySelector('b').textContent);
    expect(open.querySelectorAll('.rv__shot img').length).toBeGreaterThanOrEqual(2);
  });

  it('does not open for a phase that is not on screen', () => {
    window.GOTO(0);
    frames(240);
    mouse(document.querySelector('.auto__out'), 'pointerenter');
    expect(openLayer()).toBeNull();
  });
});
