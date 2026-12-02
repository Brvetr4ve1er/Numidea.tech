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

const workspaceAsset = file => workspaceEntry.replace('workspace-home.js', file);
const workspaceEntry = document.currentScript.src;
function workspaceStyle(file) {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = workspaceAsset(file);
    link.onload = resolve;
    link.onerror = () => { link.remove(); reject(new Error('Stylesheet unavailable')); };
    document.head.append(link);
  });
}

(() => {
  const nav = document.querySelector('.workspace-home .navbar');
  if (!nav) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'workspace-arcade-toggle';
  button.setAttribute('aria-label', { fr: 'Mini-jeu de Kūro', ar: 'لعبة كورو الصغيرة' }[document.documentElement.lang] ?? 'Kūro’s mini-game');
  button.setAttribute('aria-expanded', 'false');
  nav.append(button);

  let toggle;
  let style;
  button.addEventListener('click', async () => {
    if (toggle) return toggle();
    if (button.hasAttribute('aria-busy')) return;
    button.setAttribute('aria-busy', 'true');
    try {
      style ??= workspaceStyle('workspace-arcade.css').catch(error => { style = null; throw error; });
      const [{ mount }] = await Promise.all([import(workspaceAsset('workspace-arcade.mjs')), style]);
      toggle = mount(nav, button);
      if (!nav.inert) toggle();
    } catch {
      button.title = { fr: 'Le jeu n’a pas pu se charger.', ar: 'تعذّر تحميل اللعبة.' }[document.documentElement.lang] ?? 'The game could not load.';
    } finally {
      button.removeAttribute('aria-busy');
    }
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!reduced.matches && Math.random() < .55) {
    setTimeout(() => {
      if (document.hidden || reduced.matches || document.documentElement.classList.contains('motion-off') || nav.inert || nav.contains(document.activeElement) || button.getAttribute('aria-expanded') === 'true') return;
      nav.classList.add('workspace-arcade-signal');
      setTimeout(() => nav.classList.remove('workspace-arcade-signal'), 2800);
    }, 12000 + Math.random() * 14000);
  }
})();

(() => {
  const hero = document.querySelector('.workspace-hero');
  const grid = document.querySelector('#work .work-grid');
  if (!hero || !grid || !('IntersectionObserver' in window)) return;
  import(workspaceAsset('workspace-visuals.mjs')).then(({ mountHero }) => mountHero(hero)).catch(() => {});
  function loadMap() {
    observer.disconnect();
    Promise.all([import(workspaceAsset('workspace-map.mjs')), workspaceStyle('workspace-map.css')])
      .then(([{ mountMap }]) => mountMap(grid)).catch(() => {});
  }
  const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) loadMap(); }, { rootMargin: '260px' });
  observer.observe(grid);
})();
