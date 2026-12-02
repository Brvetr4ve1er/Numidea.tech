(() => {
  const board = document.querySelector('.blueprint-case');
  if (!board || !Element.prototype.animate) return;

  const replay = board.querySelector('.blueprint-case__replay');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const placements = [
    ['.blueprint-case__desktop', '-3%', '-10px', 0],
    ['.blueprint-case__mobile', '14%', '-12px', 100],
    ['.blueprint-case__kuro', '-12%', '6px', 180],
  ];
  const line = board.querySelector('.blueprint-case__line');
  let current = [];

  function cancel() {
    for (const animation of current) animation.cancel();
    current = [];
  }

  function updatePreference() {
    cancel();
    if (reducedMotion.matches && document.activeElement === replay) {
      board.querySelector('figcaption a').focus();
    }
    replay.hidden = reducedMotion.matches;
  }

  replay.addEventListener('click', () => {
    if (reducedMotion.matches) return;
    cancel();
    const easing = 'cubic-bezier(.2,.8,.2,1)';
    current = placements.map(([selector, x, y, delay]) => board.querySelector(selector).animate(
      [{ transform: `translate(${x}, ${y})`, opacity: .45 }, { transform: 'none', opacity: 1 }],
      { duration: 360, delay, easing, fill: 'backwards' },
    ));
    current.push(line.animate(
      [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1 }],
      { duration: 380, delay: 80, easing, fill: 'backwards' },
    ));
  });

  reducedMotion.addEventListener('change', updatePreference);
  updatePreference();
})();
