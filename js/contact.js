/* ==========================================================================
   contact.js — the name in the corner opens a way to reach him.

   Point at it, tab to it, or tap it on a phone: an email, GitHub and LinkedIn
   come down under it. The links are in index.html like any others; this only
   says when they show. js/scroll.js takes the whole thing away with the rest of
   the chrome when the ending arrives, which has the same links, larger.
   ========================================================================== */
window.PAGE.register('contact', function (scope) {
  'use strict';
  var who = scope.querySelector('.who');
  var name = who && who.querySelector('.who__name');
  if (!name) return;
  /* A moment's grace, so a hand that slips off the edge does not lose it. */
  var GRACE = 220;
  var open = false, timer = 0, touch = false, quiet = false;

  function set(v) {
    clearTimeout(timer);
    if (v === open) return;
    open = v;
    who.classList.toggle('is-open', v);
    name.setAttribute('aria-expanded', String(v));
  }
  function onEnter(e) { if (e.pointerType !== 'touch') set(true); }
  function onLeave(e) {
    if (e.pointerType === 'touch') return;
    clearTimeout(timer);
    timer = setTimeout(function () { if (!who.contains(document.activeElement) || document.activeElement === name) set(false); }, GRACE);
  }
  /* Remembered from the press: Safari does not say on the click itself. */
  function onDown(e) {
    touch = e.pointerType === 'touch';
    if (!who.contains(e.target)) set(false);
  }
  /* A mouse is already over it, so its click must not close what it opened. */
  function onClick(e) { if (touch || e.detail === 0) set(!open); }
  function onFocusIn(e) {
    if (quiet || touch) return;
    if (e.target !== name || name.matches(':focus-visible')) set(true);
  }
  function onFocusOut(e) { if (e.relatedTarget && !who.contains(e.relatedTarget)) set(false); }
  function onKey(e) {
    if (e.key !== 'Escape' || !open) return;
    if (who.contains(document.activeElement) && document.activeElement !== name) {
      quiet = true; name.focus(); quiet = false;       // not lost with the link it was on
    }
    set(false);
  }
  function onScroll() { if (open) set(false); }          // the phone's; the desktop never scrolls

  who.addEventListener('pointerenter', onEnter);
  who.addEventListener('pointerleave', onLeave);
  who.addEventListener('focusin', onFocusIn);
  who.addEventListener('focusout', onFocusOut);
  name.addEventListener('click', onClick);
  document.addEventListener('pointerdown', onDown);
  window.addEventListener('keydown', onKey);
  window.addEventListener('scroll', onScroll, { passive: true });

  return function teardown() {
    set(false);
    who.removeEventListener('pointerenter', onEnter);
    who.removeEventListener('pointerleave', onLeave);
    who.removeEventListener('focusin', onFocusIn);
    who.removeEventListener('focusout', onFocusOut);
    name.removeEventListener('click', onClick);
    document.removeEventListener('pointerdown', onDown);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('scroll', onScroll);
  };
});
