/* ==========================================================================
   links.js — every section has an address.

   The page scrolls itself, so the browser never knew where in it a visitor
   was: a section could not be shared, a refresh went back to the top, and Back
   left the site. The current section is kept in the URL (#automation), and an
   address that arrives with one goes there.

   A section chosen from the bar is a new step in the history, so Back returns
   from it. Scrolling only updates the current step: nobody wants to press Back
   five times to leave a page they scrolled down.

   NO ELEMENT CARRIES THESE AS AN ID, on purpose. The browser would try to
   scroll to it, inside a stage that must not scroll.
   ========================================================================== */
window.PAGE.register('links', function (scope) {
  'use strict';
  var btns = Array.prototype.slice.call(scope.querySelectorAll('.bar__btn[data-goto]'));
  if (!btns.length || !window.history || !history.replaceState) return;

  function slug(b) { return b.textContent.trim().toLowerCase().replace(/\s+/g, '-'); }
  function url(i) { return location.pathname + location.search + (i > 0 ? '#' + slug(btns[i]) : ''); }
  function wanted() {
    var h = location.hash.slice(1).toLowerCase();
    for (var i = 0; i < btns.length; i++) if (slug(btns[i]) === h) return i;
    return h ? -1 : 0;
  }
  function go(i) {
    if (i < 0) return;
    if (typeof window.M_PAGE_TO === 'function') window.M_PAGE_TO(i);
    else if (typeof window.GOTO === 'function') window.GOTO(i);
  }

  /* While the page travels to a section it passes others. Until it gets there
     the address is already right and passing marks do not touch it. */
  var going = -1, giveUp = 0;
  function travel(i) {
    going = i;
    clearTimeout(giveUp);
    giveUp = setTimeout(function () { going = -1; }, 2500);
  }

  function onClick(e) {
    var i = btns.indexOf(e.currentTarget);
    travel(i);
    if (i !== wanted()) history.pushState(null, '', url(i));
  }
  btns.forEach(function (b) { b.addEventListener('click', onClick); });
  /* The same step in the history for anything else that goes to a section on
     purpose (js/marks.js). It does its own travelling. */
  window.LINKS = { to: function (i) { travel(i); if (i !== wanted()) history.pushState(null, '', url(i)); } };

  function onPop() { var i = wanted(); if (i >= 0) { travel(i); go(i); } }
  window.addEventListener('popstate', onPop);

  /* Both scroll drivers already mark the current section on the bar. */
  var mo = new MutationObserver(function () {
    var i = btns.findIndex(function (b) { return b.classList.contains('is-on'); });
    if (i < 0) return;
    if (going >= 0) { if (i === going) going = -1; return; }
    if (i !== wanted()) history.replaceState(null, '', url(i));
  });
  btns.forEach(function (b) { mo.observe(b, { attributes: true, attributeFilter: ['class'] }); });

  /* Arriving with an address, once everything that can move the page exists. */
  var first = wanted(), t = 0;
  if (first > 0) { travel(first); t = setTimeout(function () { go(first); }, 60); }

  return function teardown() {
    delete window.LINKS;
    mo.disconnect();
    clearTimeout(t); clearTimeout(giveUp);
    window.removeEventListener('popstate', onPop);
    btns.forEach(function (b) { b.removeEventListener('click', onClick); });
  };
});
