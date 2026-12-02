const titles = {
  fr: ['Voyez', 'avant de payer.'],
  en: ['See it', 'before you pay.'],
  ar: ['شاهد موقعك', 'قبل أن تدفع.'],
};

export function mountHero(hero) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = hero.querySelector('.workspace-contours');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    let pointer;
    let frame;
    function draw() {
      frame = 0;
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const style = getComputedStyle(hero);
      const faint = style.getPropertyValue('--hq-muted');
      const accent = style.getPropertyValue('--hq-accent');
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      for (let y = 14; y < height; y += 22) {
        for (let x = 14; x < width; x += 22) {
          const wave = Math.sin(x * .006 + y * .007) + Math.sin(x * .004 - y * .009);
          const band = Math.max(0, 1 - Math.abs(wave - .68) * 2.2);
          const lens = pointer && !motion.matches ? Math.max(0, 1 - Math.hypot(x - pointer[0], y - pointer[1]) / 152) ** 2 : 0;
          ctx.globalAlpha = .12 + band * .27 + lens * .32;
          ctx.fillStyle = lens > .2 ? accent : faint;
          ctx.fillText(band > .65 ? '+' : '·', x, y);
        }
      }
      const margin = 16;
      ctx.globalAlpha = .55;
      ctx.strokeStyle = accent;
      [[margin, margin, 1, 1], [width - margin, margin, -1, 1], [margin, height - margin, 1, -1], [width - margin, height - margin, -1, -1]].forEach(([x, y, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(x + sx * 12, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + sy * 12);
        ctx.stroke();
      });
    }
    function paint() { if (!frame) frame = requestAnimationFrame(draw); }
    canvas.hidden = false;
    new ResizeObserver(paint).observe(hero);
    hero.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || motion.matches) return;
      const rect = hero.getBoundingClientRect();
      pointer = [event.clientX - rect.left, event.clientY - rect.top];
      paint();
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { pointer = null; paint(); });
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    paint();
  }

  const head = hero.querySelector('.workspace-headline');
  const native = document.documentElement.lang;
  const other = Object.keys(titles).filter(lang => lang !== native);
  const glyphs = '01#%+<>/';
  const stage = document.createElement('span');
  const accent = document.createElement('em');
  const primary = document.createTextNode('');
  stage.setAttribute('aria-hidden', 'true');
  let timers = [];
  let sequenceFrame = 0;
  let started = false;
  stage.append(primary, accent);

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(sequenceFrame);
    stage.remove();
    head.classList.remove('is-shifting');
  }

  function decode(lang) {
    const [a, b] = titles[lang];
    stage.lang = lang;
    stage.dir = lang === 'ar' ? 'rtl' : 'ltr';
    stage.dataset.scramble = '';
    if (!head.contains(stage)) head.append(stage);
    head.classList.add('is-shifting');
    const start = performance.now();
    let since = 0;
    function render(time) {
      const fraction = Math.min(1, (time - start) / 360);
      if (time - since > 28 || fraction === 1) {
        function scramble(text) {
          const shown = Math.floor(fraction * text.length);
          return [...text].map((glyph, i) => i < shown || glyph === ' ' ? glyph : glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
        }
        primary.textContent = scramble(a);
        accent.textContent = scramble(b);
        since = time;
      }
      if (fraction < 1) sequenceFrame = requestAnimationFrame(render);
      else delete stage.dataset.scramble;
    }
    sequenceFrame = requestAnimationFrame(render);
  }

  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) { stop(); return; }
    if (started || motion.matches || document.hidden) return;
    started = true;
    timers = [setTimeout(() => decode(other[0]), 3500), setTimeout(() => decode(other[1]), 6400), setTimeout(stop, 9500)];
  }, { threshold: .75 }).observe(head);
  motion.addEventListener('change', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}
