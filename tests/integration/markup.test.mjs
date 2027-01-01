import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadPage, read } from '../helpers/site.mjs';

/* THE PAGE CONTRACT. Desktop and phone serve the same index.html, so every
   test here holds for both builds - it runs once, against the document
   itself. What differs between the builds is behaviour, and that lives in
   desktop.test.mjs and mobile.test.mjs. */

const DRAWN = /var PHASES = \[([^\]]*)\]/.exec(read('js/substrate.js'))[1]
  .match(/'([^']+)'/g).map((s) => s.slice(1, -1));
/* SYSTEMS is drawn but put away: see the note in index.html. */
const PHASES = DRAWN.slice(0, 4);

beforeAll(() => loadPage({ width: 1440 }));

const $$ = (sel) => [...document.querySelectorAll(sel)];
const nums = (s) => s.split(',').map(Number);

describe('structure', () => {
  it('has exactly one h1', () => {
    expect($$('h1')).toHaveLength(1);
  });

  it('has SYSTEMS put away whole: three inert templates, and everything still inside them', () => {
    const parked = $$('template[data-parked="systems"]');
    expect(parked).toHaveLength(3);
    const has = (sel) => parked.filter((t) => t.content.querySelector(sel)).length;
    expect([has('.pane--ledger .flow__list'), has('.bgw__word--systems'), has('.bar__btn[data-goto="4"]')]).toEqual([1, 1, 1]);
    expect(DRAWN[4]).toBe('SYSTEMS');
    expect(document.body.textContent).not.toMatch(/What is actually the problem|Start with the system/);
  });

  it('has four sections, labelled in PHASES order', () => {
    const labels = $$('.pane').map((p) => p.getAttribute('aria-label'));
    expect(labels).toHaveLength(PHASES.length);
    labels.forEach((l, i) => {
      expect(l).toBe(`Phase 0${i + 1}, ${PHASES[i][0]}${PHASES[i].slice(1).toLowerCase()}`);
    });
  });

  it('gives every section exactly one heading', () => {
    $$('.pane').forEach((p) => expect(p.querySelectorAll('h2')).toHaveLength(1));
  });

  it('has a nav button for each phase, in order, pointing at it', () => {
    const btns = $$('.bar__btn[data-goto]');
    expect(btns.map((b) => b.textContent.replace('+', '').trim().toUpperCase())).toEqual(PHASES);
    expect(btns.map((b) => +b.dataset.goto)).toEqual(PHASES.map((_, i) => i));
  });

  it('has no duplicate ids', () => {
    const ids = $$('[id]').map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps decorative layers out of the accessibility tree', () => {
    for (const sel of ['.bgw', '.hud', '.reveal-host', '.m-bust']) {
      expect(document.querySelector(sel).getAttribute('aria-hidden')).toBe('true');
    }
  });
});

const GITHUB = 'https://github.com/Tanmay-Anand';
const MEDIUM = 'https://medium.com/@tanmayanand2002_63440';
const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();

describe('contact', () => {
  it('links to GitHub, LinkedIn and Medium over https, in a new tab, without an opener', () => {
    const links = $$('.ftr__nav a[target="_blank"]');
    expect(links.map((a) => new URL(a.href).hostname)).toEqual(['github.com', 'www.linkedin.com', 'medium.com']);
    links.forEach((a) => {
      expect(a.href.startsWith('https://')).toBe(true);
      expect(a.rel).toContain('noopener');
    });
  });

  it('links to the Medium profile, labelled medium', () => {
    const a = document.querySelector(`.ftr__nav a[href="${MEDIUM}"]`);
    expect(a).not.toBeNull();
    expect(text(a.querySelector('[data-label]'))).toBe('Medium');
  });

  it('has a mailto link', () => {
    expect($$('.ftr__nav a[href^="mailto:"]')).toHaveLength(1);
  });
});

describe('the footer signature', () => {
  it('is the name and the brand, with no time zone - a time zone gives away a location', () => {
    expect(text(document.querySelector('.ftr__foot'))).toBe('Tanmay Anand, SILLYWIZARD');
  });
});

/* THE THREE PRINCIPLES ARE GONE. "Understand the system before changing it"
   and its two siblings restated what SYSTEMS already argues four screens
   earlier, less vividly. The footer is the contact links and the signature. */
describe('the footer', () => {
  it('carries no list of principles', () => {
    expect(document.querySelector('.ftr__notes')).toBeNull();
    expect(document.querySelector('#ftr').textContent).not.toMatch(/in that order/i);
  });

  it('goes straight from the links to the signature', () => {
    expect(document.querySelector('.ftr__foot').previousElementSibling
      .querySelector('.ftr__nav')).not.toBeNull();
  });
});

describe('the bar', () => {
  it('ends with a link to the GitHub profile, in a new tab, without an opener', () => {
    const last = document.querySelector('.bar').lastElementChild;
    expect(last.tagName).toBe('A');
    expect(last.getAttribute('href')).toBe(GITHUB);
    expect(last.target).toBe('_blank');
    expect(last.rel).toContain('noopener');
    expect(text(last.querySelector('[data-label]'))).toBe('GitHub');
  });

  it('still has an accessible name where the phone hides the label', () => {
    // contains the visible words, so voice control ("click open my git profile") still works
    expect(document.querySelector('.bar__git').getAttribute('aria-label')).toBe('Open my GitHub profile');
  });

  it('no longer offers to copy the email address', () => {
    expect(document.querySelector('[data-copy-email]')).toBeNull();
    expect(read('js/hud.js')).not.toContain('data-copy-email');
  });
});

/* WHOSE SITE THIS IS. The name stays in the corner of every screen, and the
   opening line is followed by what the owner does. */
describe('the owner is named where people look', () => {
  it('says what the owner does right under the opening line', () => {
    const role = document.querySelector('.pane--void h2 + .void__role');
    expect(role).not.toBeNull();
    expect(text(role)).toBe('Building software that solves real problems.');
  });

  it('keeps the name in the corner on both builds', () => {
    expect(text(document.querySelector('.who__name'))).toBe('Tanmay Anand');
    expect(text(document.querySelector('.m-read'))).toMatch(/^Tanmay Anand/);
  });

  it('puts the name in the browser tab, first, so a narrow tab keeps it', () => {
    // from the file: the test page is built from <body>, so document.title is empty here
    expect(/<title>([^<]*)<\/title>/.exec(read('index.html'))[1]).toBe('Tanmay Anand // SILLYWIZARD');
  });

  it('writes the name in body-copy grey, not the dimmest grey on the page', () => {
    expect(read('css/site.css')).toMatch(/\.who__name\{[^}]*color:var\(--fog\)/);
  });
});

/* THE HUD READS NOTHING OUT. OBSERVER / UPTIME, then STATE and COHERENCE, were
   removed at the owner's request; the phase went too, because the bar already
   marks the current section. */
describe('the HUD readout', () => {
  it('leaves naming the section to the bar', () => {
    expect(document.querySelector('[data-hud-phase]')).toBeNull();
    expect($$('.bar__btn')).toHaveLength(PHASES.length);
  });

  it('shows no state and no coherence, and computes neither', () => {
    expect(document.querySelector('[data-hud-state]')).toBeNull();
    expect(document.querySelector('[data-hud-coh]')).toBeNull();
    expect(read('js/hud.js')).not.toMatch(/data-hud-(state|coh)|S\.energy/);
  });

  it('shows no observer and no uptime', () => {
    expect(document.querySelector('.hud__read')).toBeNull();
    expect(document.querySelector('[data-hud-uptime]')).toBeNull();
  });

  it('has no map in the corner, and the renderer keeps no copy of a frame for one', () => {
    expect(document.querySelector('#hudMini, .hud__map, [data-hud-dot]')).toBeNull();
    expect(read('css/site.css')).not.toMatch(/hud__(map|mini|dot)/);
    expect(read('js/substrate.js')).not.toMatch(/preserveDrawingBuffer:\s*(true|!)|hudMini/);
  });

  it('runs no timer for it', () => {
    expect(read('js/hud.js')).not.toMatch(/setInterval|data-hud-uptime|Date\.now\(\)\s*-/);
  });
});

/* NO WALL CLOCK, AND NO TIME ZONE. The bar and the phone readout used to show
   "GMT+5:30" and a live clock in Asia/Kolkata - which tells every visitor
   roughly where the owner lives. Both are gone, on both builds, and nothing
   computes a local time to put anywhere. */
describe('no clock, no time zone', () => {
  it('shows no time zone anywhere on the page', () => {
    expect(document.body.textContent).not.toMatch(/\b(GMT|UTC)\s*[+-]\s*\d/);
  });

  it('has no clock in the bar or in the phone readout', () => {
    ['.bar__clock', '.bar__zone', '[data-clock-time]', '[data-m-time]']
      .forEach((sel) => expect(document.querySelector(sel), sel).toBeNull());
  });

  it('computes no local time in any script', () => {
    ['js/hud.js', 'js/mobile.js'].forEach((f) => {
      const src = read(f);
      expect(src, f).not.toMatch(/Asia\/Kolkata/);
      expect(src, f).not.toMatch(/data-(clock|m)-time/);
    });
  });

  it('keeps the phone readout - the name and the phase - visible', () => {
    /* It hid its clock with `.m-read span:last-child`. With the clock gone,
       the name-and-phase span IS the last child, so that rule would have
       hidden the whole readout. */
    const spans = [...document.querySelectorAll('.m-read > span')];
    expect(spans).toHaveLength(1);
    expect(spans[0].querySelector('[data-m-phase]')).not.toBeNull();
    expect(read('css/mobile.css')).not.toMatch(/\.m-read\s+span:last-child\s*\{[^}]*display\s*:\s*none/);
  });
});

describe('the leader lines and routes point at real coordinates', () => {
  it('parses every data-anchor to three finite numbers, or "end"', () => {
    const anchors = $$('template[data-parked]').flatMap((t) => [...t.content.querySelectorAll('[data-anchor]')]).map((e) => e.dataset.anchor);
    expect(anchors.length).toBeGreaterThan(0);
    anchors.forEach((a) => {
      if (a === 'end') return;
      const v = nums(a);
      expect(v).toHaveLength(3);
      v.forEach((n) => expect(Number.isFinite(n)).toBe(true));
    });
  });

  it('parses every data-route to at least two points of three finite numbers', () => {
    const routes = $$('[data-route]');
    expect(routes).toHaveLength(3);
    routes.forEach((r) => {
      const pts = r.dataset.route.trim().split(/\s+/);
      expect(pts.length).toBeGreaterThanOrEqual(2);
      pts.forEach((p) => {
        const v = nums(p);
        expect(v).toHaveLength(3);
        v.forEach((n) => expect(Number.isFinite(n)).toBe(true));
      });
    });
  });
});

describe('projects', () => {
  const frames = (it) => {
    const tpl = it.querySelector('template');
    return tpl ? [...tpl.content.querySelectorAll('.rv__shot')] : [];
  };

  it('gives every revealable project a name', () => {
    const items = $$('[data-reveal]');
    expect(items.length).toBeGreaterThan(0);
    items.forEach((it) => expect(it.querySelector('b').textContent.trim()).not.toBe(''));
  });

  /* Not every project has a running interface to photograph - a design
     document has nothing to show, and a toolchain with no screen shows its
     mark instead. Those carry one frame or none. The rule is about what a
     frame MEANS: if one is there, it holds a real image, never a placard. */
  it('gives a project with captures 1-4 frames, and each carries a real image', () => {
    const shown = $$('[data-reveal]').filter((it) => frames(it).length);
    expect(shown.length).toBeGreaterThan(0);
    shown.forEach((it) => {
      const shots = frames(it);
      const name = it.querySelector('b').textContent.trim();
      expect(shots.length, name).toBeGreaterThanOrEqual(1);
      expect(shots.length, name).toBeLessThanOrEqual(4);
      shots.forEach((sh) => {
        const img = sh.querySelector('img');
        expect(img, name).not.toBeNull();
        expect(sh.classList.contains('slot'), name).toBe(false);
        expect(existsSync(img.getAttribute('src').split('?')[0]), img.getAttribute('src')).toBe(true);
        expect(img.getAttribute('alt').trim(), name).not.toBe('');
        /* Reserved geometry, so opening a panel does not reflow it. */
        expect(Number(img.getAttribute('width')), name).toBeGreaterThan(0);
        expect(Number(img.getAttribute('height')), name).toBeGreaterThan(0);
      });
    });
  });

  it('never leaves an empty frame standing in for a missing capture', () => {
    $$('.rv__shot').concat(
      $$('[data-reveal]').flatMap(frames),
    ).forEach((sh) => {
      if (!sh.querySelector('img')) expect(sh.classList.contains('slot')).toBe(true);
    });
  });

  it('makes every revealable project reachable by keyboard', () => {
    $$('[data-reveal]').forEach((it) => expect(it.getAttribute('tabindex')).toBe('0'));
  });

  it('marks unfinished content as placeholder, so it cannot ship unnoticed', () => {
    $$('.pcard b, .pslot b').forEach((b) => {
      if (/project name/i.test(b.textContent)) expect(b.classList.contains('slot')).toBe(true);
    });
  });
});

describe('every local file the page references exists', () => {
  it('resolves stylesheets, icons and images', () => {
    const html = read('index.html');
    const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1])
      .filter((u) => !/^(https?:|mailto:|#|data:)/.test(u));
    expect(refs.length).toBeGreaterThan(0);
    refs.forEach((u) => expect(existsSync(u.replace(/^\//, '').replace(/\?.*$/, '')), u).toBe(true));
  });
});

/* A REPLACED IMAGE IS A NEW URL. _headers caches /assets/* for a year,
   immutable - right for generated art, wrong for a capture that gets
   re-taken under the same name: a visitor who saw the old Redkeep dashboard
   kept seeing it beside a page that had moved on. Every capture and project
   mark carries ?v= and the first 10 hex of its file's SHA-256, so new content
   is a new URL that no cache can answer. tools/stamp-assets.py writes them. */
describe('captures and marks are fingerprinted', () => {
  const refs = [...read('index.html').matchAll(/src="(assets\/(?:shots|marks)\/[^"]+)"/g)].map((m) => m[1]);
  const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 10);

  it('finds the references it is guarding', () => {
    expect(refs.length).toBeGreaterThan(20);
  });

  it('stamps every one with its own content hash', () => {
    refs.forEach((u) => {
      const [path, query] = u.split('?');
      expect(query, u).toBe(`v=${sha(path)}`);
    });
  });
});

/* PHASE 1 OF THE REDESIGN: type and colour roles, held in one place. */
describe('type and colour', () => {
  const css = ['css/base.css', 'css/site.css', 'css/mobile.css'].map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

  it('serves its own fonts, and every file it names exists', () => {
    const urls = [...css.matchAll(/url\('\.\.\/(assets\/fonts\/[^']+)'\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(2);
    urls.forEach((u) => expect(existsSync(u), u).toBe(true));
    expect(read('index.html')).not.toMatch(/fonts\.g(oogleapis|static)\.com/);
  });

  it('draws no line under a link and leaves it in ink', () => {
    expect(css).not.toMatch(/text-decoration:\s*underline/);
    expect(css).toMatch(/\.auto__out a,\.pcard a,\.rv__link\{[^}]*color:var\(--ink\)/);
  });

  it('sets nothing smaller than 14px', () => {
    const small = [...css.matchAll(/([^{}]+)\{[^{}]*font-size:(\d+(?:\.\d+)?)px/g)]
      .filter((m) => +m[2] < 14 && !m[1].includes('.fpsbox')).map((m) => `${m[1].trim()} ${m[2]}`);
    expect(small).toEqual([]);
  });

  it('writes no copy in capitals and no slashes, plus signs or arrows as ornament', () => {
    const caps = [...css.matchAll(/([^{}]+)\{[^{}]*text-transform:\s*uppercase/g)].map((m) => m[1].trim());
    expect(caps).toEqual(['.m-read b::first-letter']);   // one letter of the section name
    $$('a, button, .pane').forEach((e) => expect(text(e), text(e).slice(0, 40)).not.toMatch(/\/\/|\+$|\u2192/));
  });
});
