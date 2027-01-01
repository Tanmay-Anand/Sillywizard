import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootSite, frames } from '../helpers/boot.mjs';
import { read } from '../helpers/site.mjs';

/* THE PROJECTS IN OPEN SOURCE. One set of articles: a phone shows them as
 * cards, a wide screen as a list of names beside the chosen project's pictures
 * (js/lookbook.js). */

let run;
beforeEach(() => { run = bootSite({ width: 1440, height: 900, search: '?skip' }); });
afterEach(() => window.PAGE && window.PAGE.unmount());

const dispersal = () => document.querySelector('.pane--dispersal');
const cards = (sel) => [...dispersal().querySelectorAll(`${sel} .pcard`)];
// The name alone: a project with a release carries its version inside the <b>.
const nameOf = (el) => el.querySelector('b').firstChild.textContent.trim();

describe('the projects', () => {
  it('mounts without an error', () => {
    frames(5);
    expect(run.errors).toEqual([]);
  });

  it('are one list, with the two that lead first', () => {
    expect(cards('.disp__feat').map(nameOf))
      .toEqual(['Praxis Chess', 'Carta', 'Redkeep', 'Forte', 'Sheaf', 'Vantix', 'GoblinKit']);
    expect(dispersal().querySelectorAll('.pcard')).toHaveLength(7);
  });

  /* The section is headed OPEN SOURCE. Gremlin - design documents, no
     repository - came off the page so that every card can back that up. */
  it('links every project to a public repository or site, with nothing marked unpublished', () => {
    const all = cards('.disp__feat');
    all.forEach((c) => {
      expect(c.querySelector('a[href^="https://"]'), nameOf(c)).not.toBeNull();
      expect(c.querySelector('s.slot'), nameOf(c)).toBeNull();
    });
    expect(all.map(nameOf)).not.toContain('Gremlin');
  });

  it('makes every one of the seven the same kind of card', () => {
    const all = [...dispersal().querySelectorAll('.pcard')];
    expect(all).toHaveLength(7);
    // The lighter half-weight entry is gone: a project in the bottom band is
    // not a lesser project, it is the same card somewhere else.
    expect(dispersal().querySelectorAll('.pslot')).toHaveLength(0);

    for (const card of all) {
      expect(card.querySelector('b')).toBeTruthy();           // a name
      expect(card.querySelector('span')).toBeTruthy();        // one sentence
      expect(card.querySelector('a, s')).toBeTruthy();        // a way in, or why there is none
      expect(card.hasAttribute('data-reveal')).toBe(true);
      expect(card.getAttribute('tabindex')).toBe('0');
    }
  });

  it('carries no rolling column any more', () => {
    expect(document.querySelector('[data-roll]')).toBeNull();
    expect(document.querySelector('[data-roll-strip]')).toBeNull();
    expect(window.ROLL).toBeUndefined();
  });

  /* Which projects are public changes as repositories open up, so the rule is
     the invariant rather than the roster: a card offers a way in OR says why
     there is none, never both and never neither. Naming a project here was
     what broke when GoblinKit's repository went public. */
  it('gives every project a way in, or says there is none', () => {
    const auto = [...document.querySelectorAll('.pane--field .auto__out')];
    cards('.disp__feat').concat(auto).forEach((c) => {
      const link = c.querySelector('a');
      const marker = c.querySelector('s.slot');
      expect(Boolean(link), nameOf(c)).toBe(!marker);
      if (link) expect(link.getAttribute('href'), nameOf(c)).toMatch(/^https:\/\//);
      else expect(marker.textContent, nameOf(c)).toMatch(/no public repo/i);
    });
  });
});

describe('reading a card over the particle field', () => {
  /* The field is 40,000 points and the cards sit on top of it. They already
     paint above it — .stage is z-index 20, .sub is 1 — so the failure mode is
     not stacking but transparency: a card with no background lets the points
     through and the text is read against moving noise.

     Asserted against the stylesheet text because jsdom has no cascade for an
     external sheet, and the alternative is discovering it from a screenshot
     again. */
  const css = read('css/site.css');

  it('gives the card a ground of its own', () => {
    const rule = /\.pcard\{[^}]*\}/.exec(css)[0];
    expect(rule).toMatch(/background:\s*color-mix\(in srgb, var\(--ground\)/);
  });

  it('keeps the field below the stage rather than above it', () => {
    const sub = /\.sub\{[^}]*z-index:\s*(\d+)/.exec(css)[1];
    const stage = /\.stage\{[^}]*z-index:\s*(\d+)/.exec(css)[1];
    expect(Number(stage)).toBeGreaterThan(Number(sub));
  });
});

describe('the lookbook', () => {
  const pick = (el) => { el.querySelector('b').click(); frames(10); };
  const active = () => cards('.disp__feat').filter((c) => c.classList.contains('is-active')).map(nameOf);
  const spread = () => dispersal().querySelectorAll('.book__spread.is-on');
  const wheel = (dy) => window.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, cancelable: true }));
  const hold = () => parseFloat(dispersal().dataset.hold) * window.innerHeight;

  beforeEach(() => { window.GOTO(1); frames(120); });

  it('opens on the first project, with one spread showing', () => {
    expect(active()).toEqual(['Praxis Chess']);
    expect(spread()).toHaveLength(1);
  });

  it('shows the project whose name is pointed at, with that project\'s own pictures', () => {
    cards('.disp__feat').forEach((card) => {
      pick(card);
      expect(active()).toEqual([nameOf(card)]);
      const want = [...card.querySelector('template').content.querySelectorAll('.rv__shot img')].map((i) => i.getAttribute('src'));
      expect([...spread()[0].querySelectorAll('img')].map((i) => i.getAttribute('src'))).toEqual(want);
    });
  });

  it('chooses a name when it is clicked, never when it is only pointed at', () => {
    const [, b, c] = cards('.disp__feat');
    ['pointerenter', 'pointermove', 'mouseenter', 'mouseover'].forEach((t) => b.dispatchEvent(new PointerEvent(t, { pointerType: 'mouse', clientX: 9, clientY: 9, bubbles: true })));
    frames(40);
    expect(active()).toEqual(['Praxis Chess']);
    pick(c);
    expect(active()).toEqual([nameOf(c)]);
  });

  it('follows the keyboard', () => {
    cards('.disp__feat')[4].querySelector('a').focus();
    expect(active()).toEqual(['Sheaf']);
  });

  it('steps through all seven as the section is scrolled, without a pointer', () => {
    const seen = [active()[0]];
    for (let i = 0; i < 42; i++) {
      wheel(hold() / 42); frames(20);
      if (seen[seen.length - 1] !== active()[0]) seen.push(active()[0]);
    }
    expect(seen).toEqual(cards('.disp__feat').map(nameOf));
  });

  it('leaves the page from the link and from the picture, and never from the name', () => {
    const card = cards('.disp__feat')[1], went = [];
    const a = card.querySelector('a');
    a.addEventListener('click', (e) => { e.preventDefault(); went.push(a.href); });
    pick(card); pick(card); card.querySelector('.pcard__mark').click(); card.querySelector(':scope > span').click();
    expect(went).toEqual([]);
    dispersal().querySelector('[data-book]').click();
    a.click();
    expect(went).toEqual(['https://github.com/Tanmay-Anand/Carta', 'https://github.com/Tanmay-Anand/Carta']);
  });

  it('fetches no picture while the opening screen loads, and all of them after', () => {
    const imgs = () => [...document.querySelectorAll('.book__spread img')];
    window.PAGE.unmount();
    bootSite({ width: 1440, height: 900, search: '?skip' });
    frames(30);                                                       // half a second in
    expect(imgs().length).toBeGreaterThan(7);
    expect(imgs().filter((i) => i.hasAttribute('src'))).toHaveLength(0);
    window.GOTO(1); frames(10);                                       // leaving before the timer
    expect(imgs().every((i) => i.hasAttribute('src'))).toBe(true);
  });

  /* Fading a screenshot shows the particles through it, as if they lay on top. */
  it('never makes a picture transparent: it is uncovered, not faded in', () => {
    const css = read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.pane--dispersal\{ opacity:1 !important; \}/);
    [...css.matchAll(/([^{}]*(?:\[data-book\]|\.book__(?:spread|plate))[^{}]*)\{([^}]*)\}/g)]
      .forEach(([, sel, body]) => expect(body, sel.trim()).not.toMatch(/opacity/));
    window.GOTO(0.7); frames(120);
    expect(parseFloat(dispersal().style.getPropertyValue('--o'))).toBeCloseTo(0.45, 1);
  });

  it('names a layout for every spread, and the stylesheet has each one', () => {
    const css = read('css/site.css');
    document.querySelectorAll('.book__spread').forEach((s) => {
      const kind = [...s.classList].find((c) => c.startsWith('book__spread--'));
      expect(css, kind).toContain(`.${kind} .book__plate`);
    });
  });
});

/* Asked for: crisp pictures, and a wipe that takes both panels together. */
describe('going from one project to the next', () => {
  it('shows each project at once, the first time and after', () => {
    window.GOTO(1); frames(120);
    const all = cards('.disp__feat');
    [...all, ...all].forEach((c) => {
      c.querySelector('b').click(); frames(10);
      const on = [...document.querySelectorAll('.book__spread.is-on')];
      expect(on, nameOf(c)).toHaveLength(1);
      expect(on[0].className.trim().split(/\s+/), nameOf(c)).toHaveLength(3);
      expect(on[0].querySelector('img').getAttribute('src'))
        .toBe(c.querySelector('template').content.querySelector('img').getAttribute('src'));
    });
  });

  it('takes the last one away, and only the last one', () => {
    window.GOTO(1); frames(120);
    const all = cards('.disp__feat'), spreads = [...document.querySelectorAll('.book__spread')];
    const pick = (i) => { all[i].querySelector('b').click(); frames(10); };
    pick(2); pick(4);
    expect(spreads[2].classList).toContain('is-off');
    expect(spreads[4].classList).not.toContain('is-off');
    pick(2);                                             // straight back again
    expect(spreads[2].classList).toContain('is-on');
    expect(spreads[2].classList).not.toContain('is-off');
  });

  it('wipes the spread, never one panel of it', () => {
    const rules = read('css/site.css').replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]*\.book__plate[^{}]*\{[^}]*\}/g);
    expect(rules.length).toBeGreaterThan(5);
    rules.forEach((r) => expect(r).not.toMatch(/transition|animation|clip-path/));
  });
});

/* work.html is the plain list. Its words are the cards' words. */
describe('the index page', () => {
  const page = () => new DOMParser().parseFromString(read('work.html'), 'text/html');
  const rows = () => [...page().querySelectorAll('li')];

  it('is offered when there is no JavaScript, and not linked under the names', () => {
    expect(dispersal().querySelector('a[href="work.html"]')).toBeNull();   // asked for: the list of names is enough
    expect(/<noscript>[\s\S]*?<\/noscript>/.exec(read('index.html'))[0]).toContain('href="work.html"');
    expect(page().querySelector('script')).toBeNull();
  });

  it('lists every project on the site, saying the same thing about each', () => {
    const all = cards('.disp__feat').concat([...document.querySelectorAll('.auto__out')].filter((a) => nameOf(a) === 'Contract Sentinel'));
    expect(rows().map((r) => r.querySelector('h2').textContent.trim())).toEqual(all.map(nameOf));
    all.forEach((c, i) => {
      const r = rows()[i];
      expect(r.querySelector('p').textContent, nameOf(c)).toBe(c.querySelector('span').textContent);
      expect(r.querySelector('h2 a').getAttribute('href'), nameOf(c)).toBe(c.querySelector('a').getAttribute('href'));
      expect(r.querySelector('.rel').textContent.trim(), nameOf(c)).toBe((c.querySelector('.ver') || { textContent: '' }).textContent);
    });
  });
});

/* js/links.js: a section can be shared, refreshed and gone back to. */
describe('section addresses', () => {
  const btn = (i) => document.querySelector(`.bar__btn[data-goto="${i}"]`);
  const settle = async () => { for (let i = 0; i < 12; i++) { frames(20); await Promise.resolve(); } };

  it('follows the scroll, and the first section has none', async () => {
    window.GOTO(2); await settle();
    expect(location.hash).toBe('#automation');
    window.GOTO(0); await settle();
    expect(location.hash).toBe('');
  });

  it('adds a step to the history for a section chosen from the bar, and only then', async () => {
    const push = vi.spyOn(history, 'pushState');
    window.GOTO(3); await settle();
    expect(push).not.toHaveBeenCalled();
    btn(1).click(); await settle();
    expect(push).toHaveBeenCalledTimes(1);
    expect(location.hash).toBe('#open-source');
    push.mockRestore();
  });

  it('opens on the section its address names', async () => {
    window.PAGE.unmount();
    history.replaceState(null, '', '/?skip#backend');
    window.PAGE.mount(document, null); await settle();
    expect(document.querySelectorAll('.pane')[3].classList.contains('is-live')).toBe(true);
    history.replaceState(null, '', '/?skip');
  });

  it('puts no element at the address, or the browser would scroll the stage to it', () => {
    ['build', 'open-source', 'automation', 'backend', 'systems'].forEach((id) => expect(document.getElementById(id), id).toBeNull());
  });
});

/* EACH CARD CARRIES ITS PROJECT'S MARK - the symbol, cropped from the
   project's own logo file (assets/marks/README.md). Floated beside the name
   so it narrows only the first line or two; a full-height column would push
   every description onto an extra line. Greyscale at rest, so six logos in
   six colours read as one set; full colour when the card is active. */
describe('the project marks', () => {
  const all = () => cards('.disp__feat');
  const css = read('css/site.css');

  it('gives every card exactly one mark, its own', () => {
    all().forEach((c) => {
      const marks = c.querySelectorAll('img.pcard__mark');
      expect(marks, nameOf(c)).toHaveLength(1);
      const slug = nameOf(c).toLowerCase().replace(/[^a-z]/g, '').replace('praxischess', 'praxis');
      // the path - the ?v= fingerprint after it is checked in markup.test.mjs
      expect(marks[0].getAttribute('src').split('?')[0], nameOf(c)).toBe(`assets/marks/${slug}.webp`);
    });
  });

  it('puts the mark first, so the float wraps the name and the sentence', () => {
    all().forEach((c) => expect(c.firstElementChild.classList.contains('pcard__mark'), nameOf(c)).toBe(true));
  });

  it('treats the mark as decoration - the name beside it already says what it is', () => {
    all().forEach((c) => expect(c.querySelector('.pcard__mark').getAttribute('alt'), nameOf(c)).toBe(''));
  });

  it('reserves the mark\'s box, so the card does not reflow when it loads', () => {
    all().forEach((c) => {
      const m = c.querySelector('.pcard__mark');
      expect(+m.getAttribute('width'), nameOf(c)).toBeGreaterThan(0);
      expect(+m.getAttribute('height'), nameOf(c)).toBeGreaterThan(0);
    });
  });

  it('is greyscale at rest and full colour on an active card', () => {
    expect(css).toMatch(/\.pcard__mark\{[^}]*filter:grayscale\(1\)/);
    expect(css).toMatch(/\.pcard\.is-active \.pcard__mark[^{]*\{[^}]*filter:none/);
  });

  it('floats beside the name rather than taking a column', () => {
    expect(css).toMatch(/\.pcard__mark\{[^}]*float:right/);
    expect(css).toMatch(/\.pcard\{[^}]*display:flow-root/);
  });
});

/* CARTA SHIPS TWO BUILDS, and its panel shows both, named: the desktop UI and
   the real Android app - not the browser at phone width, which is what the
   phone frame used to be. */
describe('Carta in OPEN SOURCE', () => {
  const carta = () => cards('.disp__feat').find((c) => nameOf(c) === 'Carta');

  it('pairs the desktop map with the Android app, each named', () => {
    const tpl = carta().querySelector('template').content;
    expect([...tpl.querySelectorAll('.rv__cap')].map((c) => c.textContent.trim()))
      .toEqual(['Desktop app', 'Android app']);
    expect([...tpl.querySelectorAll('.rv__shot img')].map((i) => i.getAttribute('src').split('?')[0]))
      .toEqual(['assets/shots/carta-desktop.webp', 'assets/shots/carta-android.webp']);
  });

  it('says what it is, and links to the repository and to the newest release, whichever that is', () => {
    expect(carta().querySelector(':scope > span').textContent).toBe(
      'A network survey tool that documents every device, with the evidence.');
    expect(carta().querySelector(':scope > a').getAttribute('href')).toBe('https://github.com/Tanmay-Anand/Carta');
    expect(carta().querySelector('template').content.querySelector('.rv__link').getAttribute('href'))
      .toBe('https://github.com/Tanmay-Anand/Carta/releases/latest');
  });
});

describe('the sections do not repeat each other', () => {
  const said = (c) => c.querySelector(':scope > span').textContent.trim();
  it('AUTOMATION shows the three that work unattended, and no sentence appears twice', () => {
    const auto = [...document.querySelectorAll('.auto__out')], all = cards('.disp__feat').concat(auto);
    expect(auto.map(nameOf)).toEqual(['Contract Sentinel', 'Redkeep', 'GoblinKit']);
    expect(new Set(all.map(said)).size).toBe(all.length);
  });
  it('Redkeep shows the same pictures in both places', () => {
    const src = (c) => [...c.querySelector('template').content.querySelectorAll('img')].map((i) => i.getAttribute('src'));
    const [a, b] = [cards('.disp__feat'), [...document.querySelectorAll('.auto__out')]].map((l) => l.find((c) => nameOf(c) === 'Redkeep'));
    expect(src(a)).toEqual(src(b)); expect(src(a).length).toBeGreaterThan(0);
    expect(a.querySelector(':scope > a').getAttribute('href')).toBe(b.querySelector(':scope > a').getAttribute('href'));
  });
});

describe('what each project is made as', () => {
  it('is said on every card, in the same words as work.html', () => {
    const page = new DOMParser().parseFromString(read('work.html'), 'text/html');
    const there = Object.fromEntries([...page.querySelectorAll('li')].map((l) => [l.querySelector('h2').textContent.trim(), l.querySelector('.kind').textContent.trim()]));
    cards('.disp__feat').forEach((c) => {
      const k = c.querySelector(':scope > .kind').textContent.trim();
      expect(k, nameOf(c)).toBe(there[nameOf(c)]);
    });
  });
});

/* Only a published release gets a number. The other projects carry build-file
   placeholders (0.1.0), which would claim a release that does not exist. */
describe('release versions', () => {
  it('sit beside the name of the projects that have a release, and no others', () => {
    const all = cards('.disp__feat').concat([...document.querySelectorAll('.auto__out')]);
    const versioned = all.filter((c) => c.querySelector('b .ver'));
    expect([...new Set(versioned.map(nameOf))].sort()).toEqual(['Carta', 'Forte', 'Praxis Chess']);
    versioned.forEach((c) => expect(c.querySelector('.ver').textContent, nameOf(c)).toMatch(/^v\d+\.\d+\.\d+$/));
  });
});
