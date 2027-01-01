import { beforeEach, describe, expect, it } from 'vitest';
import { loadPage, read } from '../helpers/site.mjs';

/* Links turn to the headline's pixels under the pointer (.px in css/site.css). */
const css = read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '');
beforeEach(() => loadPage());

describe('crisp pixels', () => {
  it('is on every link outside the bar, and says what the link says', () => {
    const links = [...document.querySelectorAll('.who__links a, .pcard > a, .auto__out > a, .ftr__nav a')];
    document.querySelectorAll('template').forEach((t) => links.push(...t.content.querySelectorAll('.rv__link')));
    expect(links.length).toBeGreaterThan(16);
    links.forEach((a) => {
      const px = a.querySelector('.px');
      expect(px, a.outerHTML).not.toBeNull();
      expect(px.getAttribute('data-label')).toBe(a.textContent.trim());
    });
  });

  it('the second copy of the words is not read out', () => {
    expect(css).toMatch(/\.px::after\{[^}]*content:attr\(data-label\) \/ ""/);
  });

  it('every size it is set at on a desktop makes a block a whole number of pixels', () => {
    const whole = (n) => Math.abs(n - Math.round(n)) < 0.001;
    const sizes = [...css.matchAll(/(?:\.pcard > a, \.rv__link|\.ftr__nav a|\.ftr__mail|\.who__links a)\{[^}]*font-size:([\d.]+)px/g)].map((m) => +m[1]);
    const big = +/--big:([\d.]+)px/.exec(css)[1];
    expect(sizes.length).toBeGreaterThanOrEqual(5);
    [...sizes, big].forEach((s) => expect(whole(s * 0.05) || whole(s * 0.035), `${s}px`).toBe(true));
  });

  it('only where there is a pointer, and at once for reduced motion', () => {
    expect(css).toMatch(/@media [^{]*\(min-width: 761px\)[^{]*\(hover: hover\)\{\s*\.px::after\{ display:block/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\{ \.px > span, \.px::after\{ transition:none/);
  });
});
