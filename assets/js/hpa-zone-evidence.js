/* Observed actions in a selected pitch zone. No tracking/pitch-control inference. */
(() => {
  'use strict';
  const root = document.querySelector('#hpa-saha-mount');
  if (!root || !root.dataset.hpaEvidenceMatch) return;
  const SHA = '12133deb92d14dce5a73c289270d95d1e7b4f2fcfc4d7333b52ada88b6deea5f';
  let current = null, sequence = 0, request;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const number = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  const ns = 'http://www.w3.org/2000/svg';
  let mode = 'pass';
  function svgEl(tag, attrs) {
    const n = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    return n;
  }
  // The arc encodes observed success / attempts, not territorial control.
  function ring(ok, fail) {
    const total = ok + fail, circumference = 2 * Math.PI * 34;
    const svg = svgEl('svg', {viewBox:'0 0 88 88', 'aria-hidden':'true', class:'ze-ring'});
    const base = {cx:44, cy:44, r:34, fill:'none', 'stroke-width':5};
    svg.append(svgEl('circle', {...base, stroke: total ? '#FF6B35' : '#2A2A33'}));
    if (total && ok) svg.append(svgEl('circle', {...base, stroke:'#B4FF39',
      'stroke-dasharray':(circumference * ok / total) + ' ' + circumference,
      transform:'rotate(-90 44 44)'}));
    const label = svgEl('text', {x:44,y:44,'text-anchor':'middle','dominant-baseline':'central',class:'ze-ring-label'});
    label.textContent = total ? number(100 * ok / total) + '%' : '—';
    svg.append(label);
    return svg;
  }
  const validCount = n => Number.isSafeInteger(n) && n >= 0;
  function load() {
    if (!request) {
      request = fetch('/graphics/zone-match-aggregate.json', { credentials: 'same-origin' })
        .then(r => { if (!r.ok) throw Error('zone data'); return r.json(); })
        .then(d => {
          if (d.schema !== 'hpa.zone.observed.v1' || d.source_sha256 !== SHA || root.dataset.hpaEvidenceMatch !== SHA ||
              !Array.isArray(d.zones) || d.zones.length !== 15 ||
              d.zones.some((z, i) => z.id !== i || !Number.isFinite(z.area_m2) || z.area_m2 <= 0 ||
                !Array.isArray(z.teams) || z.teams.length !== 2 || z.teams.some(t =>
                  typeof t.name !== 'string' || !['pass_ok','pass_fail','duel_ok','duel_fail','gain','loss'].every(k => validCount(t[k])) ||
                  !Array.isArray(t.passes_halves) || t.passes_halves.length !== 2 || !t.passes_halves.every(validCount)))) {
            throw Error('zone schema');
          }
          return d;
        }).catch(e => { request = null; throw e; });
    }
    return request;
  }
  function metric(label, value, detail) {
    const row = el('div', 'ze-metric');
    row.append(el('span', 'ze-metric-label', label), el('strong', '', value));
    if (detail) row.append(el('small', '', detail));
    return row;
  }
  function teamCard(t, area) {
    const card = el('article', 'ze-team');
    card.append(el('h4', '', t.name));
    const passes = t.pass_ok + t.pass_fail, duels = t.duel_ok + t.duel_fail;
    const visual = el('div', 'ze-visual');
    const ok = mode === 'pass' ? t.pass_ok : t.duel_ok;
    const fail = mode === 'pass' ? t.pass_fail : t.duel_fail;
    visual.append(ring(ok, fail), el('span', 'ze-ring-caption',
      (mode === 'pass' ? 'İsabetli pas' : 'Kazanılan mücadele') + ' · ' + number(ok) + ' / ' + number(ok + fail)));
    card.append(visual);
    const gains = el('div', 'ze-balance');
    gains.append(el('span', 'ze-gain', '+' + number(t.gain) + ' kazanım'),
                 el('span', 'ze-loss', '−' + number(t.loss) + ' kayıp'));
    card.append(gains);
    const detail = el('details', 'ze-detail');
    detail.append(el('summary', '', 'Bölge yoğunluğu ve devreler'));
    detail.append(metric('100 m² başına pas', number(100 * passes / area)));
    detail.append(metric('1. / 2. devre pas', t.passes_halves.map(number).join(' / ')));
    card.append(detail);
    return card;
  }
  function panel() { return root.querySelector('#hpai-zone-data'); }
  // The compact evidence strip is intentionally separate from the historical role ticker.
  // It uses the same already-validated zone package, never live or estimated values.
  function evidenceStrip(text) {
    let strip = root.querySelector('.hpa-r50-zone-strip');
    const history = root.querySelector('.hpai-ticker');
    if (!strip && history) {
      strip = el('div', 'hpa-r50-zone-strip');
      strip.setAttribute('role', 'status');
      strip.setAttribute('aria-live', 'polite');
      history.before(strip);
    }
    if (strip) { strip.hidden = !text; strip.textContent = text || ''; }
  }
  function draw(d, id) {
    const p = panel(), z = d.zones[id];
    if (!p || !z) return;
    const label = root.querySelector('.hpai-cell[data-i="' + id + '"]')?.getAttribute('aria-label') || 'Seçili bölge';
    const head = el('div', 'ze-head');
    const title = el('h2', '', label);
    title.id = 'hpai-zone-data-title';
    head.append(title, el('p', '', d.match));
    p.removeAttribute('aria-live');
    evidenceStrip(label + ' · ' + d.match + ' · ' + z.teams.map(t => {
      const ok = mode === 'pass' ? t.pass_ok : t.duel_ok;
      const fail = mode === 'pass' ? t.pass_fail : t.duel_fail;
      return t.name + ': ' + number(ok) + '/' + number(ok + fail);
    }).join(' · ') + ' · ' + (mode === 'pass' ? 'İsabetli pas' : 'Kazanılan mücadele'));
    const track = el('div', 'ze-track');
    track.setAttribute('role', 'group');
    track.setAttribute('aria-label', 'Bölgedeki takım eylemleri; yatay kaydırılabilir');
    track.tabIndex = 0;
    z.teams.forEach(t => track.append(teamCard(t, z.area_m2)));
    const tabs = el('div', 'ze-modes');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Karşılaştırma ölçüsü');
    for (const [key, title] of [['pass','Pas'], ['duel','Mücadele']]) {
      const b = el('button', '', title);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(mode === key));
      b.addEventListener('click', () => {
        if (mode === key) return;
        mode = key;
        draw(d, id);
        panel()?.querySelector('[data-ze-mode="' + key + '"]')?.focus();
      });
      b.setAttribute('data-ze-mode', key);
      tabs.append(b);
    }
    const meta = el('details', 'ze-source');
    meta.append(el('summary', '', 'Veri kapsamı'),
      el('p', '', d.source + ' · ' + number(z.area_m2) + ' m² · Maç boyunca kaydedilen bölgesel eylemler. İsabet, başarılı / toplam olarak gösterilir.'));
    p.replaceChildren(head, tabs, track, meta);
    p.hidden = false;
  }
  root.addEventListener('hpa:zone-camera-start', e => {
    current = e.detail.zone;
    sequence++;
    evidenceStrip(Number.isInteger(current) ? 'Bölge verisi yükleniyor…' : '');
    const p = panel();
    if (p) { p.hidden = true; p.replaceChildren(); }
  });
  root.addEventListener('hpa:zone-camera-settled', async e => {
    const id = e.detail.zone, token = sequence;
    if (!Number.isInteger(id) || id < 0 || id >= 15 || current !== id) return;
    try {
      const d = await load();
      if (token === sequence && current === id) draw(d, id);
    } catch {
      if (token !== sequence || current !== id) return;
      const p = panel();
      if (!p) return;
      const retry = el('button', 'ze-retry', 'Yeniden dene');
      retry.type = 'button';
      retry.addEventListener('click', () => root.dispatchEvent(new CustomEvent('hpa:zone-camera-settled', { detail: { zone: id } })), { once: true });
      evidenceStrip('Bölge verisi yüklenemedi.');
      p.replaceChildren(el('p', '', 'Bölge verisi yüklenemedi.'), retry);
      p.hidden = false;
    }
  });
  window.addEventListener('pagehide', () => { sequence++; current = null; });
})();
