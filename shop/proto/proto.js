/* Sandbox behaviour: crack toggle, street parallax, Kūro walking to the hovered shop. Rough on purpose. */
{
  const body = document.body;
  try { if (localStorage.getItem('tr4-proto-cracks') === '1') body.classList.add('show-cracks'); } catch (e) {}
  const sync = () => document.querySelectorAll('[data-cracks]').forEach((b) => { b.textContent = body.classList.contains('show-cracks') ? 'Cacher les fissures' : 'Voir les fissures'; });
  document.querySelectorAll('[data-cracks]').forEach((b) => b.addEventListener('click', () => {
    body.classList.toggle('show-cracks');
    try { localStorage.setItem('tr4-proto-cracks', body.classList.contains('show-cracks') ? '1' : '0'); } catch (e) {}
    sync();
  }));
  sync();

  const street = document.querySelector('.street');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (street && !still) {
    const layers = [...street.querySelectorAll('.layer[data-depth]')];
    street.addEventListener('pointermove', (e) => {
      const r = street.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      layers.forEach((l) => { const d = +l.dataset.depth; if (d) l.style.transform = `translate(${-x * d * 2}px,${-y * d}px)`; });
    });
  }

  const kuro = document.getElementById('kuro'), bubble = document.getElementById('bubble');
  if (kuro && street) {
    let t = null;
    const go = (shop) => {
      const sr = street.getBoundingClientRect(), r = shop.getBoundingClientRect();
      const target = Math.max(0, Math.min(sr.width - 110, r.left - sr.left + r.width / 2 - 54));
      const now = parseFloat(kuro.style.left) || kuro.offsetLeft;
      kuro.classList.toggle('flip', target < now);
      kuro.classList.add('walk');
      kuro.style.left = target + 'px';
      bubble.style.left = Math.max(8, Math.min(sr.width - 270, target - 40)) + 'px';
      bubble.querySelector('span').textContent = shop.dataset.say;
      clearTimeout(t); t = setTimeout(() => kuro.classList.remove('walk'), still ? 0 : 1100);
    };
    document.querySelectorAll('.shop').forEach((s) => { s.addEventListener('pointerenter', () => go(s)); s.addEventListener('focus', () => go(s)); });
  }
}

/* Webtoon strip: panels pan with scroll (--p 0..1) and pop their bubbles once they are in view. */
{
  const panels = [...document.querySelectorAll('.pnl')];
  if (panels.length) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.45 });
    panels.forEach((p) => io.observe(p));
    const pan = panels.filter((p) => p.matches('.pan,.panv'));
    let raf = 0;
    const tick = () => { raf = 0; const vh = innerHeight; pan.forEach((p) => { const r = p.getBoundingClientRect(); const t = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))); p.style.setProperty('--p', t.toFixed(3)); }); };
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true }); tick(); }
  }
}
