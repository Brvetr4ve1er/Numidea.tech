const labels = {
  fr: ['La ronde de Kūro', 'Espace, ↑ ou touche « Sauter ». Franchis les piles et rejoins la porte.', 'Jouer', 'Sauter', 'Rejouer', 'Fermer', 'L’atelier est ouvert !', 'Oups, une pile de dossiers.'],
  en: ['Kūro’s night run', 'Use Space, ↑ or Jump. Clear the stacks and reach the door.', 'Play', 'Jump', 'Play again', 'Close', 'The workshop is open!', 'You hit a stack.'],
  ar: ['جولة كورو الليلية', 'اضغط المسافة أو ↑ أو زر القفز. تجاوز الرزم وصِل إلى الباب.', 'العب', 'اقفز', 'العب مجددًا', 'إغلاق', 'الورشة مفتوحة!', 'اصطدمت برزمة.'],
};

const width = 320;
const ground = 70;
const door = 795;
const stacks = [205, 376, 538, 675];
const cat = [
  '........k...k.',
  '........kk.kk.',
  'k......kkkkkk.',
  '.kk....kekekkk',
  '..kkkkkkkrrrr.',
  '...kkkkkkkkk..',
  '...kkk..kkk...',
];

export function mount(nav, trigger) {
  const [name, help, play, jumpLabel, retry, closeLabel, won, hit] = labels[document.documentElement.lang] ?? labels.fr;
  const panel = document.createElement('div');
  panel.className = 'workspace-arcade';
  panel.id = 'workspace-arcade';
  panel.hidden = true;
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-labelledby', 'workspace-arcade-title');
  panel.innerHTML = `<div class="workspace-arcade-bar">
    <strong id="workspace-arcade-title">${name}</strong>
    <button type="button" data-close>${closeLabel}</button>
  </div>
  <canvas width="320" height="85" aria-hidden="true"></canvas>
  <div class="workspace-arcade-bar">
    <div><p>${help}</p><p role="status"></p></div>
    <button type="button" data-action>${play}</button>
  </div>`;
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  trigger.before(panel);
  trigger.setAttribute('aria-controls', panel.id);

  const status = panel.querySelector('[role="status"]');
  const action = panel.querySelector('[data-action]');
  const close = panel.querySelector('[data-close]');
  let frame = 0;
  let last = 0;
  let distance = 24;
  let height = 0;
  let velocity = 0;

  function rect(color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function draw() {
    const camera = Math.max(0, Math.min(distance - 92, door - 238));
    rect('#141418', 0, 0, width, canvas.height);
    for (let x = 12 - (camera % 78); x < width; x += 78) {
      rect('#39323c', x, 10, 31, 40);
      rect('#232636', x + 3, 13, 25, 34);
      rect('#bea76d', x + 7, 20, 2, 2);
      rect('#75647a', x + 16, 14, 2, 32);
      rect('#75647a', x + 3, 29, 25, 2);
      rect('#493d38', x + 38, 51, 31, 4);
      rect('#57433a', x + 42, 55, 3, 13);
      rect('#57433a', x + 64, 55, 3, 13);
    }
    rect('#503d35', 0, ground, width, 15);
    rect('#a66c50', 0, ground, width, 2);
    for (let x = -(camera % 16); x < width; x += 16) rect('#6c4e40', x, ground + 6, 12, 2);

    const exitX = door - camera;
    rect('#ca8c63', exitX, 30, 22, 40);
    rect('#8f503e', exitX + 3, 33, 16, 37);
    rect('#edd196', exitX + 14, 51, 2, 2);
    stacks.forEach((position, i) => {
      const x = position - camera;
      const h = 9 + (i % 2) * 4;
      rect('#9b644d', x, ground - h, 15, h);
      rect('#ecd3aa', x + 1, ground - h + 2, 13, 2);
      rect('#dba783', x - 1, ground - 4, 17, 2);
    });

    const px = distance - camera;
    const py = ground - height - 16;
    const colors = { k: '#88879e', e: '#ffda89', r: '#e8916f' };
    cat.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel !== '.') rect(colors[pixel], px + x, py + y * 2, 1, 2);
    }));
    const gait = frame && !height ? Math.floor(distance / 7) % 2 : 0;
    rect(colors.k, px + 3 + gait, py + 14, 3, 2);
    rect(colors.k, px + 9 - gait, py + 14, 3, 2);
  }

  function finish(message) {
    cancelAnimationFrame(frame);
    frame = 0;
    action.textContent = retry;
    status.textContent = message;
  }

  function step(now) {
    const dt = Math.min((now - last) / 1000, .035);
    last = now;
    distance += dt * 105;
    velocity -= dt * 630;
    height = Math.max(0, height + velocity * dt);
    if (!height) velocity = 0;
    const collides = stacks.some((x, i) => distance + 11 > x && distance + 3 < x + 15 && height < 8 + (i % 2) * 4);
    draw();
    if (collides || distance >= door) finish(collides ? hit : won);
    else frame = requestAnimationFrame(step);
  }

  function reset() {
    distance = 24;
    height = 0;
    velocity = 0;
    status.textContent = '';
    action.textContent = play;
    draw();
  }

  function jump() {
    if (!frame) {
      reset();
      action.textContent = jumpLabel;
      last = performance.now();
      frame = requestAnimationFrame(step);
    } else if (height === 0 && velocity === 0) {
      velocity = 203;
    }
  }

  function setOpen(open, restoreFocus = true) {
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    nav.classList.remove('workspace-arcade-signal');
    cancelAnimationFrame(frame);
    frame = 0;
    if (open) {
      reset();
      action.focus({ preventScroll: true });
    } else if (restoreFocus) trigger.focus({ preventScroll: true });
  }

  action.addEventListener('click', jump);
  canvas.addEventListener('click', jump);
  close.addEventListener('click', () => setOpen(false));
  panel.addEventListener('keydown', event => {
    if (event.target === close || ![' ', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) jump();
  });
  document.addEventListener('keydown', event => {
    if (!panel.hidden && event.key === 'Escape') setOpen(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !panel.contains(event.target) && !trigger.contains(event.target)) setOpen(false, false);
  });
  document.addEventListener('numidea:menu', event => {
    if (event.detail && !panel.hidden) setOpen(false, false);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !panel.hidden) setOpen(false, false);
  });
  return () => setOpen(panel.hidden);
}
