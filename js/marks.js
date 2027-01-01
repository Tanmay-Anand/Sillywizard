/* ==========================================================================
   marks.js — the projects' logos, under the opening line.

   The first screen makes a claim; these are the work behind it, and a way
   straight to any one of it. Each goes to OPEN SOURCE with that project open:
   on a wide screen to its place in the section's hold (js/lookbook.js), on a
   phone to the page its card is on, where the card is outlined for a moment.

   BUILT FROM THE CARDS, so a project is still written down once. The row has
   its height in the stylesheet from the start, and nothing moves when it fills.
   ========================================================================== */
window.PAGE.register('marks', function (scope) {
  'use strict';
  var row = scope.querySelector('[data-marks]');
  var feat = scope.querySelector('.disp__feat');
  var cards = feat ? Array.prototype.slice.call(feat.querySelectorAll('.pcard')) : [];
  if (!row || !cards.length) return;
  var phase = +(feat.closest('.pane').getAttribute('data-phase') || 0);
  var found = 0;

  function go(i, byKey) {
    if (window.LINKS) window.LINKS.to(phase);            // Back returns from it
    if (typeof window.GOTO === 'function') {
      /* The focus first: js/a11y.js answers it by going to the section's start. */
      if (byKey) cards[i].focus({ preventScroll: true });
      window.GOTO(phase, (i + 0.5) / cards.length);
      return;
    }
    if (window.M_PAGER) window.M_PAGER.to(cards[i]);
    else if (cards[i].scrollIntoView) cards[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
    clearTimeout(found);
    cards.forEach(function (c, j) { c.classList.toggle('is-found', j === i); });
    found = setTimeout(function () { cards[i].classList.remove('is-found'); }, 2600);
  }

  cards.forEach(function (card, i) {
    var mark = card.querySelector('.pcard__mark'), b = document.createElement('button');
    var name = card.querySelector('b').firstChild.textContent.trim();
    b.type = 'button';
    b.className = 'marks__one' + (mark.hasAttribute('data-ink') ? ' marks__one--ink' : '');
    b.setAttribute('aria-label', 'Show ' + name);
    var img = mark.cloneNode(false);
    img.className = ''; img.removeAttribute('loading');
    var say = document.createElement('i');
    say.textContent = name;
    b.appendChild(img); b.appendChild(say);
    b.addEventListener('click', function (e) { go(i, e.detail === 0); });
    row.appendChild(b);
  });

  return function teardown() { clearTimeout(found); row.textContent = ''; };
});
