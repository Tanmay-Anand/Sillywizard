/* ==========================================================================
   lookbook.js — OPEN SOURCE on a wide screen: a list of names on the left,
   and the project you are on laid out large on the right.

   ONE SET OF MARKUP. The projects are the same .pcard articles the phone shows
   as cards and js/reveal.js opens on tap. Here css/site.css sets them as a
   list, and this file lays the frames from each article's <template> out as
   plates. Nothing about a project is written down twice.

   TWO WAYS THROUGH IT. Scrolling holds the section still (data-hold in
   index.html) and steps down the list, so the work is seen without having to
   find out that the names respond. Clicking a name, or tabbing to it, goes
   straight there; pointing at one only darkens it. Whichever happened last wins.

   ONLY TWO THINGS LEAVE THE PAGE: "View project" and the picture. A name is for
   choosing, however many times it is clicked.

   THE LAYOUT COMES FROM THE PICTURES. A wide capture, a phone and a wordmark
   need different room, so each spread is named from the shape of its frames
   and css/site.css has one uneven arrangement per name. Adding a project needs
   no new layout.
   ========================================================================== */
window.BOOK_MATH = (function () {
  'use strict';
  /* Which project the hold is on. HYST: once on one, the scroll has to travel
     a little past the line to leave it, so an eased scroll that settles on a
     boundary does not flicker between two. */
  var HYST = 0.12;
  function stepAt(t, count, now) {
    var x = Math.max(0, Math.min(0.9999, t)) * count;
    var i = Math.floor(x);
    if (now >= 0 && now < count) {
      if (i === now + 1 && x - i < HYST) return now;
      if (i === now - 1 && i + 1 - x < HYST) return now;
    }
    return i;
  }
  /* ratios: width / height of each frame, in order. */
  function spread(ratios) {
    var tall = ratios.map(function (r) { return r < 0.7; });
    if (ratios.length === 1) return ratios[0] > 2 ? 'mark' : 'single';
    if (tall[0] && tall[1]) return 'phones';
    if (tall[1]) return 'desk-phone';
    return 'pair';
  }
  return { stepAt: stepAt, spread: spread };
})();

window.PAGE.register('lookbook', function (scope) {
  'use strict';
  var book = scope.querySelector('[data-book]');
  var pane = book && book.closest('.pane');
  if (!pane) return;
  var cards = Array.prototype.slice.call(pane.querySelectorAll('.pcard'));
  if (!cards.length) return;
  var phase = +(pane.getAttribute('data-phase') || 0);

  var spreads = cards.map(function (card) {
    var el = document.createElement('div');
    el.className = 'book__spread';
    var tpl = card.querySelector('template');
    var frames = tpl ? Array.prototype.slice.call(tpl.content.querySelectorAll('.rv__shot')) : [];
    var ratios = [];
    frames.forEach(function (f) {
      var img = f.querySelector('img').cloneNode(true);
      ratios.push(+img.getAttribute('width') / +img.getAttribute('height'));
      img.setAttribute('decoding', 'sync');            // never an empty panel: see load()
      img.removeAttribute('loading');                  // off screen until chosen: see load()
      img.setAttribute('data-src', img.getAttribute('src'));
      img.removeAttribute('src');
      var plate = document.createElement('div');
      plate.className = 'book__plate';
      plate.appendChild(img);
      el.appendChild(plate);
    });
    el.classList.add('book__spread--' + window.BOOK_MATH.spread(ratios));
    book.appendChild(el);
    return el;
  });

  /* Pictures wait for the opening screen to have the network to itself, then
     come all at once: as soon as the page leaves that screen, or two seconds in.
     A name pointed at should never open on an empty frame. */
  var loaded = false;
  function load() {
    if (loaded) return;
    loaded = true;
    book.querySelectorAll('img[data-src]').forEach(function (img) {
      img.src = img.getAttribute('data-src');
      img.removeAttribute('data-src');
      /* Unpacked now, off to one side, so the wipe uncovers a picture and not
         the blank sheet it is about to be drawn on. */
      if (img.decode) img.decode().catch(function () {});
    });
  }

  var at = -1, step = -1, raf = 0;
  /* How much there is under a name, so that the open one is as tall as what it
     says and no taller. Rows are laid out while closed, only not shown. */
  function fit(card) {
    var k = card.querySelector('.kind'), a = card.querySelector('a');
    var h = k && a ? a.getBoundingClientRect().bottom - k.getBoundingClientRect().top : 0;
    if (h > 20) card.style.setProperty('--said', Math.ceil(h + 6) + 'px');     // 6: the margin over .kind
  }
  function refit() { cards.forEach(fit); }
  window.addEventListener('resize', refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);

  /* css/site.css wipes from the one to the other, both panels at once. */
  function show(i) {
    if (i === at) return;
    var was = at;
    at = i;
    fit(cards[i]);
    /* One that is still on its way out has to start again, not carry on. */
    spreads[i].classList.remove('is-off');
    void spreads[i].offsetWidth;
    /* data-near: 1 for the names either side, which are set a little larger. */
    cards.forEach(function (c, j) {
      c.classList.toggle('is-active', j === i);
      c.toggleAttribute('data-near', Math.abs(j - i) === 1);
    });
    spreads.forEach(function (s, j) { s.classList.toggle('is-on', j === i); });
    if (was >= 0) spreads[was].classList.add('is-off');
  }

  cards.forEach(function (card, i) {
    card.addEventListener('focusin', function () { show(i); });
    card.addEventListener('click', function (e) { if (!e.target.closest('a')) show(i); });
  });
  /* The picture goes where the link goes. */
  function open() {
    var a = at >= 0 && cards[at].querySelector('a');
    if (a) a.click();
  }
  book.addEventListener('click', open);

  function tick() {
    raf = requestAnimationFrame(tick);
    var S = window.SCROLL;
    if (!S || typeof S.phase !== 'number') return;
    if (S.phase > phase - 0.98) load();
    var t = S.hold === phase ? S.t : (S.phase < phase ? 0 : 1);
    var s = window.BOOK_MATH.stepAt(t, cards.length, step);
    if (s !== step) { step = s; show(s); }
  }
  show(0);
  var later = setTimeout(load, 2000);
  raf = requestAnimationFrame(tick);

  return function teardown() {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', refit);
    clearTimeout(later);
    book.removeEventListener('click', open);
    book.textContent = '';
  };
});
