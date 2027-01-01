import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootSite, frames } from '../helpers/boot.mjs';
import { read } from '../helpers/site.mjs';

/* The logos under the opening line (js/marks.js). */
const cards = () => [...document.querySelectorAll('.disp__feat .pcard')];
const marks = () => [...document.querySelectorAll('.marks__one')];
const nameOf = (c) => c.querySelector('b').firstChild.textContent.trim();
const active = () => cards().find((c) => c.classList.contains('is-active'));
const click = (el, detail = 1) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail }));
let run;
afterEach(() => window.PAGE.unmount());

describe('on a desktop', () => {
  beforeEach(() => { run = bootSite({ width: 1440, height: 900, search: '?skip' }); frames(5); });

  it('has one logo for every project, in the order of the list, with its name', () => {
    expect(marks().map((m) => m.textContent)).toEqual(cards().map(nameOf));
    marks().forEach((m, i) => {
      expect(m.getAttribute('aria-label')).toBe(`Show ${nameOf(cards()[i])}`);
      expect(m.querySelector('img').getAttribute('src')).toBe(cards()[i].querySelector('.pcard__mark').getAttribute('src'));
    });
    expect(run.errors).toEqual([]);
  });

  it('each goes to OPEN SOURCE with its own project open', () => {
    marks().forEach((m, i) => {
      window.GOTO(0); frames(150);
      click(m); frames(200);
      expect(window.SCROLL.hold, nameOf(cards()[i])).toBe(1);
      expect(active()).toBe(cards()[i]);
    });
  });

  it('is a step in the history, so Back returns to the first screen', () => {
    const push = vi.spyOn(window.history, 'pushState');
    click(marks()[3]);
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0][2]).toMatch(/#open-source$/);
  });

  it('takes the keyboard along to the project', () => {
    marks()[4].focus(); click(marks()[4], 0);
    expect(document.activeElement).toBe(cards()[4]);
    frames(200);
    expect(active()).toBe(cards()[4]);
  });

  it('marks the names either side of the open one, and only those', () => {
    window.GOTO(1, 0.5); frames(200);
    const at = cards().indexOf(active());
    expect(cards().map((c, i) => (c.hasAttribute('data-near') ? i : -1)).filter((i) => i >= 0)).toEqual([at - 1, at + 1]);
  });
});

describe('on a phone', () => {
  beforeEach(() => { bootSite({ width: 375, height: 812, search: '?static' }); frames(5); });

  it('asks the pager for the card, and outlines it for a moment', () => {
    const to = vi.spyOn(window.M_PAGER, 'to').mockImplementation(() => {});
    click(marks()[5]);
    expect(to).toHaveBeenCalledWith(cards()[5]);
    expect(cards()[5].classList).toContain('is-found');
    frames(200);
    expect(cards()[5].classList).not.toContain('is-found');
  });
});

it('keeps the row\'s height before the logos arrive, and turns the black ones over', () => {
  expect(read('css/site.css')).toMatch(/\.marks\{[^}]*height:46px/);
  const ink = [...read('index.html').matchAll(/data-ink src="assets\/marks\/(\w+)/g)].map((m) => m[1]);
  expect(ink).toEqual(['carta', 'redkeep', 'sheaf']);
});
