(() => {
  const work = document.querySelector('.workspace-work');
  if (!work) return;

  const tablist = work.querySelector('[role="tablist"]');
  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  const projects = Array.from(work.querySelectorAll('[data-project]'));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let transition;

  function select(index, moveFocus) {
    if (active !== index) {
      transition?.cancel();
      active = index;
      tabs.forEach((tab, i) => {
        const selected = i === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        projects[i].hidden = !selected;
      });

      if (!motion.matches && projects[index].animate) {
        transition = projects[index].animate([{ opacity: .55 }, { opacity: 1 }], {
          duration: 160,
          easing: 'ease-out',
        });
      }
    }
    if (moveFocus) tabs[index].focus();
  }

  tabs.forEach((tab, i) => {
    projects[i].setAttribute('role', 'tabpanel');
    projects[i].setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => select(i, false));
  });
  tablist.addEventListener('keydown', (event) => {
    const step = document.documentElement.dir === 'rtl' ? -1 : 1;
    let index;
    switch (event.key) {
      case 'Home': index = 0; break;
      case 'End': index = tabs.length - 1; break;
      case 'ArrowLeft': index = active - step; break;
      case 'ArrowRight': index = active + step; break;
      default: return;
    }
    event.preventDefault();
    select((index + tabs.length) % tabs.length, true);
  });
  motion.addEventListener('change', () => transition?.cancel());
  tablist.hidden = false;
})();
