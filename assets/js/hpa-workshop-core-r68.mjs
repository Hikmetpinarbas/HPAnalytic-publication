/* HPAnalytic Ortak Çekirdek Motoru (V1) — İzole Atölye
   Değişmez Renk Paleti: Zemin #0A0A0C, Metin #F4F2EC/#8A8A93, Neon Lime/Yeşil #B4FF39, Neon Turuncu #FF6B35 */
export const HPA_PALETTE = {
  bg: '#0A0A0C',
  bg2: '#0F0F13',
  bg3: '#14151A',
  line: '#2A2A33',
  line2: '#1B1B21',
  ink: '#F4F2EC',
  mut: '#8A8A93',
  focus: '#B4FF39',   // neon lime / neon yeşil (kanıt & odak)
  neonGreen: '#B4FF39',
  warn: '#FF6B35',    // neon turuncu (karşılaştırma & uyarı)
  clubs: {
    fenerbahce: { primary: '#B4FF39', secondary: '#FF6B35' },
    galatasaray: { primary: '#B4FF39', secondary: '#FF6B35' },
    besiktas: { primary: '#F4F2EC', secondary: '#B4FF39' },
    lille: { primary: '#FF6B35', secondary: '#B4FF39' }
  }
};

export function createMarquee(el, words = ['HPANALYTIC', 'FUTBOLUN GÖRÜNMEYEN MİMARİSİ', 'SPORTSBASE']) {
  if (!el) return;
  let html = '';
  for (let k = 0; k < 2; k++) {
    words.forEach(w => {
      html += `<li><span class="dot"></span><b>${w}</b></li>`;
    });
  }
  el.innerHTML = html;
}

export function createTicker(el, items = [], intervalMs = 3500) {
  let ti = 0;
  let paused = false;
  if (!el || !items.length) return { setPaused: () => {}, setItems: () => {} };
  el.innerHTML = `<span class="idle">${items[0]}</span>`;
  const timer = setInterval(() => {
    if (paused) return;
    el.style.opacity = 0;
    setTimeout(() => {
      if (paused) return;
      ti = (ti + 1) % items.length;
      el.innerHTML = `<span class="idle">${items[ti]}</span>`;
      el.style.opacity = 1;
    }, 340);
  }, intervalMs);
  return {
    setPaused(v) { paused = !!v; },
    setText(html) { el.style.opacity = 1; el.innerHTML = html; },
    destroy() { clearInterval(timer); }
  };
}

export function bindAspectControls(container, stage, onResize) {
  if (!container || !stage) return;
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-a]');
    if (!btn) return;
    stage.dataset.aspect = btn.dataset.a;
    container.querySelectorAll('button[data-a]').forEach(b => {
      b.classList.toggle('on', b === btn);
      b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    });
    if (typeof onResize === 'function') requestAnimationFrame(onResize);
  });
}

export function computeBlockMetrics(nodes, weave, byId) {
  const out = nodes.filter(n => !n.gk);
  const pts = out.map(n => [n.x, n.y]);
  const hull = (window.d3 && pts.length >= 3) ? window.d3.polygonHull(pts) : null;
  const width = out.length ? Math.round(Math.max(...out.map(n => n.y)) - Math.min(...out.map(n => n.y))) : 0;
  const depth = out.length ? Math.round(Math.max(...out.map(n => n.x)) - Math.min(...out.map(n => n.x))) : 0;
  const area = hull && window.d3 ? Math.round(Math.abs(window.d3.polygonArea(hull))) : 0;
  const tot = weave.reduce((s, w) => s + (w.f || 0), 0) || 1;
  const tiltN = weave
    .filter(w => (byId[w.a]?.x > 70) || (byId[w.b]?.x > 70))
    .reduce((s, w) => s + (w.f || 0), 0);
  const tilt = Math.round((100 * tiltN) / tot);
  return { hull, width, depth, area, tilt };
}
