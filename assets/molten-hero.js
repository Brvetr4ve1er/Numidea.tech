(() => {
  const stage = document.querySelector('.molten-wordmark');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!stage || motion.matches) return;

  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const type = document.createElement('canvas');
  const text = type.getContext('2d');
  if (!ctx || !text) return;

  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const words = stage.querySelectorAll('span');
  const points = [];
  const lifespan = 490;
  let width, height, start, frame = 0;

  function resize() {
    const box = stage.getBoundingClientRect();
    width = box.width;
    height = box.height;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = type.width = Math.max(1, Math.round(width * scale));
    canvas.height = type.height = Math.max(1, Math.round(height * scale));
    ctx.scale(scale, scale);
    text.scale(scale, scale);

    const sheen = text.createLinearGradient(0, 0, width * .36, height);
    sheen.addColorStop(0, '#fdf5df');
    sheen.addColorStop(.28, '#d9dedc');
    sheen.addColorStop(.43, '#aaa1c7');
    sheen.addColorStop(.56, '#fdeaca');
    sheen.addColorStop(.68, '#a5c8be');
    sheen.addColorStop(1, '#fff6e2');
    text.fillStyle = sheen;

    for (const word of words) {
      const style = getComputedStyle(word);
      const rect = word.getBoundingClientRect();
      text.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ');
      text.letterSpacing = style.letterSpacing;
      const size = text.measureText(word.textContent);
      const ascent = size.fontBoundingBoxAscent ?? parseFloat(style.fontSize) * .8;
      const descent = size.fontBoundingBoxDescent ?? parseFloat(style.fontSize) * .2;
      const baseline = (rect.height + ascent - descent) / 2;
      text.fillText(word.textContent, rect.left - box.left + parseFloat(style.paddingLeft), rect.top - box.top + baseline);
    }
    clear();
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    start = undefined;
    points.length = 0;
    ctx.clearRect(0, 0, width, height);
  }

  function addPoint(x, y, now, radius) {
    const previous = points.at(-1);
    const distance = previous ? Math.hypot(x - previous.x, y - previous.y) : 0;
    if (distance > 2 && distance < width * .35) {
      const count = Math.min(18, Math.ceil(distance / Math.max(3, radius * .18)));
      for (let step = 1; step < count; step++) {
        const t = step / count;
        points.push({
          x: previous.x + (x - previous.x) * t,
          y: previous.y + (y - previous.y) * t,
          time: now,
          radius: previous.radius + (radius - previous.radius) * t,
        });
      }
    }
    points.push({ x, y, time: now, radius });
  }

  function draw(now) {
    frame = 0;
    if (start !== undefined) {
      const progress = (now - start) / 900;
      if (progress > 1) {
        start = undefined;
      } else {
        const x = width * (-.04 + 1.08 * progress);
        const y = height * (.46 + .19 * Math.sin(progress * Math.PI * 2.2));
        addPoint(x, y, now, height * (.15 + .065 * Math.sin(progress * Math.PI)));
      }
    }

    while (points.length && now - points[0].time >= lifespan) points.shift();
    ctx.clearRect(0, 0, width, height);
    if (!points.length && start === undefined) return;

    const ribbon = new Path2D();
    for (const point of points) {
      const age = Math.max(0, now - point.time) / lifespan;
      const radius = point.radius * (1 - age * age);
      ribbon.moveTo(point.x + radius, point.y);
      ribbon.arc(point.x, point.y, radius, 0, Math.PI * 2);
    }

    ctx.fillStyle = '#17150f';
    ctx.fill(ribbon);
    ctx.save();
    ctx.clip(ribbon);
    ctx.drawImage(type, 0, 0, width, height);
    ctx.restore();

    frame = requestAnimationFrame(draw);
  }

  stage.addEventListener('pointermove', (event) => {
    if (motion.matches || !pointer.matches || event.pointerType !== 'mouse') return;
    const bounds = stage.getBoundingClientRect();
    start = undefined;
    addPoint(event.clientX - bounds.left, event.clientY - bounds.top, performance.now(), height * .19);
    if (!frame) frame = requestAnimationFrame(draw);
  });
  new ResizeObserver(resize).observe(stage);
  motion.addEventListener('change', clear);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });

  document.fonts.ready.then(() => {
    resize();
    if (motion.matches || document.hidden || stage.getBoundingClientRect().bottom <= 0) return;
    start = performance.now();
    frame = requestAnimationFrame(draw);
  });
})();
