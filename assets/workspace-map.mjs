const turn = Math.PI * 2;
const quarter = turn / 4;
const copy = {
  fr: ['Carte des projets', 'Faites glisser la carte ou choisissez une salle.', 'Salle précédente', 'Salle suivante'],
  en: ['Project map', 'Drag the map or choose a room.', 'Previous room', 'Next room'],
  ar: ['خريطة المشاريع', 'اسحب الخريطة أو اختر غرفة.', 'الغرفة السابقة', 'الغرفة التالية'],
};

const rooms = [
  { id: 'w-bordjsteel', accent: '#ed725f', base: '#593331', dark: '#28232b', light: '#f2b49b' },
  { id: 'w-alliance', accent: '#9ce8b2', base: '#245760', dark: '#253444', light: '#c4f3d1' },
  { id: 'w-almaflow', accent: '#6cc5ec', base: '#30546d', dark: '#283740', light: '#c3eaf9' },
  { id: 'w-nomara', accent: '#e6c387', base: '#285a46', dark: '#293b32', light: '#f3e7c7' },
];

function roomGeometry(index, block) {
  const { accent, base, dark, light } = rooms[index];
  block(-72, -12, -63, 144, 12, 126, base);
  block(-70, 0, -61, 140, 3, 122, dark);
  for (let x = -62; x < 65; x += 16) block(x, 3, 49, 6, 1, 2, accent);

  if (index === 0) {
    // Open steel fabrication shed and its loading area.
    for (const x of [-59, 56]) for (const z of [-50, 17]) block(x, 3, z, 5, 64, 5, accent);
    for (const z of [-51, 18]) {
      block(-62, 65, z, 128, 5, 6, accent);
      for (let x = -52; x < 56; x += 14) block(x, 58, z, 4, 7, 5, base);
    }
    block(-59, 64, -50, 5, 7, 74, base);
    block(57, 64, -50, 5, 7, 74, base);
    block(-46, 3, -14, 75, 12, 15, '#81909a');
    block(-36, 15, -13, 60, 4, 5, light);
    block(28, 3, 10, 25, 16, 23, base);
    block(31, 19, 14, 18, 3, 16, accent);
    return;
  }
  if (index === 1) {
    // Mint check-in island, overhead wayfinding, and a boarding line.
    block(-67, 3, -49, 134, 50, 4, '#284259');
    for (let x = -61; x <= 45; x += 26) block(x, 14, -45, 20, 32, 1, base);
    block(-58, 41, -43, 117, 8, 2, accent);
    block(-46, 3, -9, 90, 15, 17, '#529784');
    block(-49, 18, -10, 96, 4, 20, light);
    block(-32, 22, -5, 11, 7, 3, dark);
    block(23, 22, -5, 11, 7, 3, dark);
    for (const x of [-57, 51]) for (const z of [20, 35]) block(x, 3, z, 3, 14, 3, accent);
    block(-57, 16, 20, 2, 2, 18, accent);
    block(51, 16, 20, 2, 2, 18, accent);
    return;
  }
  if (index === 2) {
    // HVAC test room with a stepped duct and two vented condensers.
    block(-66, 3, -48, 132, 48, 4, '#30475d');
    for (const x of [-56, -17]) {
      block(x, 3, -18, 31, 27, 27, '#8ba9b9');
      for (let y = 8; y < 26; y += 4) block(x + 4, y, 9, 23, 1, 1, dark);
      block(x + 4, 30, -13, 23, 2, 18, light);
    }
    block(25, 3, 5, 25, 17, 21, base);
    block(32, 20, 10, 11, 26, 11, accent);
    block(-39, 39, 10, 78, 10, 11, '#6497be');
    block(-43, 25, 10, 10, 20, 11, light);
    block(42, 4, -24, 16, 27, 12, '#6191a9');
    return;
  }
  // Travel salon with an open archway, jade reception desk and luggage.
  for (const x of [-61, 32]) block(x, 3, -48, 28, 47, 6, light);
  for (let i = 0; i < 5; i++) {
    const x = 33 - i * 6;
    block(-x - 8, 44 + i * 4, -48, 13, 5, 6, light);
    block(x - 5, 44 + i * 4, -48, 13, 5, 6, light);
  }
  block(-13, 61, -48, 26, 5, 6, accent);
  block(-45, 3, -12, 36, 15, 17, base);
  block(-47, 18, -14, 40, 4, 21, accent);
  block(28, 3, 3, 17, 16, 11, '#bb805f');
  block(30, 19, 5, 12, 2, 6, light);
  block(-15, 3, 14, 30, 1, 32, '#6c4535');
}

export function mountMap(grid) {
  const cards = rooms.map(room => grid.querySelector(`#${room.id}`));
  if (cards.some(card => !card)) return;
  const [title, hint, previous, next] = copy[document.documentElement.lang] ?? copy.fr;
  const logos = cards.map(card => document.querySelector(`.clients a[href="#${card.id}"] img, .proof a[href="#${card.id}"] img`));
  const names = cards.map((card, i) => logos[i]?.alt || card.querySelector('h3 a').firstChild.textContent.trim());
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const map = document.createElement('div');
  map.className = 'workspace-map';
  map.innerHTML = `<div class="workspace-map__bar">
    <div><strong>${title}</strong><p>${hint}</p></div>
    <div class="workspace-map__arrows"><button type="button" data-prev aria-label="${previous}">←</button><button type="button" data-next aria-label="${next}">→</button></div>
  </div><canvas width="920" height="496" aria-hidden="true"></canvas><div class="workspace-map__choices" role="group" aria-label="${title}"></div>`;
  const canvas = map.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const choices = map.querySelector('.workspace-map__choices');
  const buttons = names.map((name, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls', cards[index].id);
    button.textContent = name;
    button.style.setProperty('--room', rooms[index].accent);
    choices.append(button);
    return button;
  });
  let active = 0;
  let angle = 0;
  let animation = 0;
  let pointer = null;
  let positions = [];

  function draw() {
    const { width, height } = canvas;
    const center = width / 2;
    const horizon = 270;
    const tilt = .47;
    const faces = [];
    const project = ([x, y, z]) => [center + x * 1.17, horizon + z * tilt - y * .9, z * .9 + y * tilt];

    function face(vertices, fill, stroke, logo) {
      const points = vertices.map(project);
      const depth = points.reduce((sum, point) => sum + point[2], 0) / points.length;
      faces.push({ points, depth, fill, stroke, logo });
    }

    ctx.fillStyle = '#111114';
    ctx.fillRect(0, 0, width, height);
    ctx.font = '11px monospace';
    ctx.fillStyle = '#413941';
    for (let y = 18; y < height; y += 22) for (let x = 17; x < width; x += 22) {
      ctx.fillText((x + y) % 7 === 0 ? '+' : '·', x, y);
    }
    for (const [r, heightOffset, color] of [[312, 17, '#17151c'], [306, 5, '#221e26'], [302, 0, '#26222a']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(center, horizon + heightOffset, r * 1.17, r * tilt, 0, 0, turn);
      ctx.fill();
      ctx.strokeStyle = '#514148';
      ctx.stroke();
    }
    for (const radius of [88, 141, 254, 278]) {
      ctx.beginPath();
      ctx.ellipse(center, horizon, radius * 1.17, radius * tilt, 0, 0, turn);
      ctx.setLineDash(radius === 278 ? [2, 9] : [5, 5]);
      ctx.strokeStyle = '#615057';
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(center - 12, horizon);
    ctx.lineTo(center + 12, horizon);
    ctx.moveTo(center, horizon - 7);
    ctx.lineTo(center, horizon + 7);
    ctx.strokeStyle = '#e8916f';
    ctx.stroke();

    positions = rooms.map(({ accent, base }, i) => {
      const a = i * quarter + angle - .18;
      const sin = Math.sin(a), cos = Math.cos(a);
      const keyed = i === active;
      const world = (x, y, z) => [x * cos + (z + 192) * sin, y + 6, (z + 192) * cos - x * sin];
      const [x1, y1] = project([sin * 69, 0, cos * 69]);
      const [x2, y2] = project([sin * 296, 0, cos * 296]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = keyed ? accent : base;
      ctx.stroke();

      face([world(-76,-5,-67), world(76,-5,-67), world(76,-5,67), world(-76,-5,67)], keyed ? accent : base, keyed ? accent : '#55424a');
      roomGeometry(i, (x, y, z, w, h, d, color) => {
        const b = [world(x,y,z), world(x+w,y,z), world(x+w,y,z+d), world(x,y,z+d)];
        const t = b.map(([tx, ty, tz]) => [tx, ty + h, tz]);
        face(t, color, '#29242b');
        b.forEach((_, side) => {
          const end = (side + 1) % 4;
          if (![cos < 0, sin < 0, cos >= 0, sin >= 0][side]) return;
          face([t[side], t[end], b[end], b[side]], color, '#29242b');
          faces.at(-1).shade = side % 2 ? .35 : .21;
        });
      });
      // Shared sign holder, with the client's own mark on the illuminated front.
      const poster = [world(-36, 32, 41), world(36, 32, 41), world(36, 7, 41), world(-36, 7, 41)];
      if (cos > .1) face(poster, '#eee8d7', keyed ? accent : base, logos[i]);
      return { point: project(world(0, 0, 74)), index: i };
    });

    faces.sort((a, b) => a.depth - b.depth).forEach(({ points, fill, stroke, shade, logo }) => {
      ctx.beginPath();
      ctx.moveTo(...points[0].slice(0, 2));
      points.slice(1).forEach(point => ctx.lineTo(point[0], point[1]));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (shade) {
        ctx.fillStyle = `rgba(11,10,15,${shade})`;
        ctx.fill();
      }
      ctx.strokeStyle = stroke;
      ctx.stroke();
      if (logo?.complete && logo.naturalWidth) {
        const [a, b, , d] = points;
        const ratio = Math.min(57 / logo.naturalWidth, 18 / logo.naturalHeight);
        const w = logo.naturalWidth * ratio, h = logo.naturalHeight * ratio;
        ctx.save();
        ctx.transform((b[0] - a[0]) / 72, (b[1] - a[1]) / 72, (d[0] - a[0]) / 25, (d[1] - a[1]) / 25, a[0], a[1]);
        ctx.drawImage(logo, (72 - w) / 2, (25 - h) / 2, w, h);
        ctx.restore();
      }
    });

    positions.sort((a, b) => a.point[2] - b.point[2]);
    positions.forEach(({ point: [x, y], index }) => {
      const selected = index === active;
      ctx.fillStyle = selected ? rooms[index].accent : '#322a32';
      ctx.fillRect(x - 12, y + 7, 24, 17);
      ctx.fillStyle = selected ? '#1f1517' : '#d9c9c2';
      ctx.font = '700 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`0${index + 1}`, x, y + 19);
      ctx.textAlign = 'start';
    });
  }

  function select(index, animate = true) {
    active = (index + cards.length) % cards.length;
    cards.forEach((card, i) => { card.hidden = i !== active; });
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
    map.style.setProperty('--room', rooms[active].accent);
    cancelAnimationFrame(animation);
    const from = angle;
    const offset = (-active * quarter - from) % turn;
    const delta = offset - turn * Math.round(offset / turn);
    if (!animate || motion.matches || Math.abs(delta) < .01) {
      angle = from + delta;
      draw();
      return;
    }
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / 560);
      angle = from + delta * (1 - (1 - t) ** 3);
      draw();
      if (t < 1) animation = requestAnimationFrame(step);
    }
    animation = requestAnimationFrame(step);
  }

  function fromHash() {
    const index = cards.findIndex(card => '#' + card.id === location.hash);
    if (index >= 0) select(index, false);
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
  map.querySelector('[data-prev]').addEventListener('click', () => select(active - 1));
  map.querySelector('[data-next]').addEventListener('click', () => select(active + 1));
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    cancelAnimationFrame(animation);
    pointer = { id: event.pointerId, from: angle, x: event.clientX };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId || motion.matches) return;
    angle = pointer.from + (event.clientX - pointer.x) * turn / canvas.clientWidth;
    draw();
  });
  canvas.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    pointer = null;
    if (Math.abs(dx) >= 12) {
      select(motion.matches ? active - Math.sign(dx) : Math.round(-angle / quarter) % cards.length);
      return;
    }
    const r = canvas.getBoundingClientRect();
    const x = (event.clientX - r.left) * canvas.width / r.width;
    const y = (event.clientY - r.top) * canvas.height / r.height;
    const nearest = positions.map(({ point, index }) => ({ index, d: Math.hypot(x - point[0], y - point[1] + 24) })).sort((a,b) => a.d - b.d)[0];
    if (nearest.d < 96) select(nearest.index);
    else select(active);
  });
  canvas.addEventListener('pointercancel', () => { pointer = null; select(active); });
  motion.addEventListener('change', () => select(active, false));
  window.addEventListener('hashchange', fromHash);
  document.addEventListener('click', event => {
    const target = event.target.closest('a[href^="#w-"]');
    const index = cards.findIndex(card => target?.hash === '#' + card.id);
    if (index >= 0) select(index, false);
  });
  logos.forEach(logo => logo?.addEventListener('load', draw, { once: true }));
  grid.before(map);
  grid.classList.add('workspace-map-details');
  select(0, false);
  fromHash();
}
