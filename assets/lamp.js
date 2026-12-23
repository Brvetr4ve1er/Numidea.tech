/* La lampe (owner's pick, 2026-12-23): one lamp over the price cards. It hangs over the recommended one, moves to the
   card a mouse or the keyboard is on, and comes back. Under 960px the cards are stacked, so it stays where it hangs.
   assets/carry.js loads this after assets/lamp.css; without it the cards are the plain ones. */
(function () {
  var set = document.querySelector('#pricing .tiers');
  if (!set || set.querySelector('.lk-lamp')) return;
  var cards = [].slice.call(set.querySelectorAll('.tier')), rest = set.querySelector('.tier-pop') || cards[0], at;
  if (!rest) return;
  var lamp = document.createElement('span');
  lamp.className = 'lk-lamp'; lamp.setAttribute('aria-hidden', 'true');
  lamp.appendChild(document.createElement('i'));   // the cord
  var place = function () {
    // offsets, not boxes: the lit card is raised by a transform, and the lamp must not follow its own effect
    var v = { x: at.offsetLeft + at.offsetWidth / 2, y: at.offsetTop - (innerWidth < 960 ? 0 : 12), cw: at.offsetWidth, h: at.offsetHeight };
    v.cord = Math.max(24, set.offsetTop + v.y - 132);   // up to the night's edge, the section's top
    for (var k in v) lamp.style.setProperty('--' + k, v[k] + 'px');
  };
  var aim = function (card) {
    if (innerWidth < 960) card = rest;
    if (card === at) return;
    at = card;
    cards.forEach(function (c) { c.classList.toggle('lit', c === card); });
    place();
  };
  aim(rest);
  set.appendChild(lamp);
  cards.forEach(function (c) {
    c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') aim(c); });
    c.addEventListener('focusin', function () { aim(c); });
  });
  set.addEventListener('pointerleave', function () { aim(rest); });
  set.addEventListener('focusout', function (e) { if (!set.contains(e.relatedTarget)) aim(rest); });
  // a list opened, a language or currency changed, a new width
  if (window.ResizeObserver) new ResizeObserver(function () { if (innerWidth < 960) aim(rest); place(); }).observe(set);

  // the light comes on once, when the cards are reached; already on screen, or with less motion, it is simply on
  var calm = document.documentElement.hasAttribute('data-calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || !window.IntersectionObserver || rest.getBoundingClientRect().top < innerHeight) return;
  set.classList.add('lk-dark');
  var io = new IntersectionObserver(function (es) {
    if (!es.some(function (e) { return e.isIntersecting; })) return;
    io.disconnect();
    set.classList.remove('lk-dark'); set.classList.add('lk-go');
  }, { rootMargin: '0px 0px -25% 0px' });
  io.observe(rest);
})();
