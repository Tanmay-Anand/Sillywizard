import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootSite, frames } from '../helpers/boot.mjs';
import { read } from '../helpers/site.mjs';

/* The name in the corner opens an email, GitHub and LinkedIn (js/contact.js). */
const who = () => document.querySelector('.who');
const name = () => who().querySelector('.who__name');
const links = () => [...who().querySelectorAll('.who__links a')];
const open = () => who().classList.contains('is-open');
const point = (type, target, pointerType = 'mouse') =>
  target.dispatchEvent(new PointerEvent(type, { pointerType, bubbles: type === 'pointerdown' }));
const tap = (el) => { point('pointerdown', el, 'touch'); el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); };
const esc = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

let run;
const boot = (width) => { run = bootSite({ width, search: '?skip' }); frames(5); };
afterEach(() => window.PAGE.unmount());

describe('on a desktop', () => {
  beforeEach(() => boot(1440));

  it('offers the same addresses as the ending, in order', () => {
    expect(links().map((a) => a.textContent)).toEqual(['Send an email', 'GitHub', 'LinkedIn']);
    links().forEach((a) => {
      const same = [...document.querySelectorAll('.ftr__nav a')].find((f) => f.textContent.trim() === a.textContent);
      expect(a.getAttribute('href')).toBe(same.getAttribute('href'));
      if (!a.href.startsWith('mailto:')) { expect(a.target).toBe('_blank'); expect(a.rel).toContain('noopener'); }
    });
    expect(run.errors).toEqual([]);
  });

  it('opens when pointed at, and says so', () => {
    expect(open()).toBe(false);
    point('pointerenter', who());
    expect(open()).toBe(true);
    expect(name().getAttribute('aria-expanded')).toBe('true');
  });

  it('a mouse click does not close what the mouse just opened', () => {
    point('pointerenter', who()); point('pointerdown', name());
    name().dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(open()).toBe(true);
  });

  it('forgives a hand that slips off, then closes', () => {
    point('pointerenter', who()); point('pointerleave', who()); frames(5);
    point('pointerenter', who()); frames(40);
    expect(open()).toBe(true);
    point('pointerleave', who()); frames(20);
    expect(open()).toBe(false);
  });

  it('works from the keyboard: a link opens it, Escape closes it and keeps the focus', () => {
    links()[1].focus();
    expect(open()).toBe(true);
    esc();
    expect(open()).toBe(false);
    expect(document.activeElement).toBe(name());
  });

  it('closes when something else is pressed', () => {
    point('pointerenter', who()); point('pointerdown', document.body);
    expect(open()).toBe(false);
  });

  it('goes with the rest of the chrome at the ending, for the Tab key too', () => {
    window.GOTO(4); frames(200);
    expect(who().style.visibility).toBe('hidden');
    window.GOTO(0); frames(200);
    expect(who().style.visibility).toBe('');
  });
});

describe('on a phone', () => {
  beforeEach(() => boot(375));

  it('opens on a tap and closes on the next, or on a tap elsewhere', () => {
    tap(name()); expect(open()).toBe(true);
    tap(name()); expect(open()).toBe(false);
    tap(name()); tap(document.body); expect(open()).toBe(false);
  });

  it('closes when the page moves on', () => {
    tap(name()); window.dispatchEvent(new Event('scroll'));
    expect(open()).toBe(false);
  });
});

it('hints at a colour only under the pointer, mixed into the ink', () => {
  const css = read('css/site.css');
  expect(css).toMatch(/\.who__links a\{[^}]*color:var\(--ink\)/);
  expect(css).toMatch(/\.who__links a:hover, \.who__links a:focus-visible\{[^}]*color-mix\(in srgb, var\(--c\) var\(--hint\), var\(--ink\)\)/);
});
