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

(() => {
  const preview = document.getElementById('apercu');
  const panel = preview?.querySelector('.workspace-checkpoint');
  if (!panel || !('IntersectionObserver' in window)) return;

  const steps = [...preview.querySelectorAll('.ptl-s')];
  const count = panel.querySelector('.workspace-checkpoint__count');
  const title = panel.querySelector('.workspace-checkpoint__title');
  const meter = panel.querySelector('.workspace-checkpoint__meter');
  const markers = steps.map(() => document.createElement('i'));
  meter.append(...markers);
  const desktopMotion = matchMedia('(min-width: 960px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)');
  let observer;
  let nearby = false;
  let frame = 0;
  let current = -1;

  function select(index) {
    if (current === index) return;
    current = index;
    count.textContent = `${String(index + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}`;
    title.textContent = steps[index].querySelector('.ptl-t').textContent.trim();
    steps.forEach((step, i) => {
      step.classList.toggle('is-current', i === index);
      markers[i].classList.toggle('is-reached', i <= index);
    });
  }

  function schedule() {
    if (!nearby || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const line = innerHeight * .49;
      const next = steps.findIndex(step => step.getBoundingClientRect().top > line);
      select(next === -1 ? steps.length - 1 : Math.max(0, next - 1));
    });
  }

  function configure() {
    observer?.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    nearby = false;
    panel.hidden = !desktopMotion.matches;
    preview.toggleAttribute('data-flow-live', desktopMotion.matches);
    if (!desktopMotion.matches) return;

    select(0);
    observer = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      schedule();
    }, { rootMargin: '64px 0px' });
    observer.observe(preview);
  }

  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  desktopMotion.addEventListener('change', configure);
  configure();
})();
