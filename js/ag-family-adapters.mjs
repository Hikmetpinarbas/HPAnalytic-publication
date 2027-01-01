/* HPAnalytic Vitruvius 050 — Canonical Entity-Native Family Adapters
   Implements MOTION_CONTRACT v1.0 across all 6 data entity families
   (sector, petal, edge, ring, time-window, axis-annotation) + approved art plate (plate-layer).
   - Zero second global bus, zero second RAF scheduler.
   - Read-only wrapping for HPAnalytic's Günebakan (petal) and Yankı (time-window) and approved art plates.
   - Scientific honesty: start-only pass sources without endpoints trigger HOLD on sector/edge. */

const SVG_NS = 'http://www.w3.org/2000/svg';

function elNS(doc, tag, attrs = {}) {
  const n = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

function buildCarousel(doc, items) {
  const rail = doc.createElement('div');
  rail.className = 'ag-carousel';
  rail.dataset.agCarousel = 'true';
  rail.setAttribute('role', 'group');
  rail.setAttribute('aria-label', 'Varlık odak şeridi');
  for (const item of items) {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.dataset.agEntity = item.id;
    btn.dataset.agLabel = item.label;
    btn.dataset.agDetail = item.detail;
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = item.shortLabel || item.label;
    rail.append(btn);
  }
  return rail;
}

/** 1. SECTOR ADAPTER — Pass Sonar V3 (12 × 30° annular sectors, area-accurate sqrt(r0^2 + k*n)) */
export function createSectorAdapter({
  familyId = 'sonar1',
  title = 'Pas Sonarı (12 Dilim)',
  sectors = [],
  r0 = 16,
  rMax = 88
} = {}) {
  return {
    familyId,
    title,
    interactionEntity: 'sector',
    validateReceipt(receipt) {
      if (receipt?.startOnly === true && receipt?.endpointsPresent !== true) {
        return { ok: false, reason: 'START_ONLY_ENDPOINTS_MISSING' };
      }
      if (!Array.isArray(sectors) || sectors.length !== 12) {
        return { ok: false, reason: 'SONAR_12_SECTORS_REQUIRED' };
      }
      return { ok: true };
    },
    toBusPayload(entityId, entityEl) {
      return {
        zoneId: entityEl?.dataset.zoneId || null,
        sectorIndex: Number(entityId.replace('S', '')) - 1
      };
    },
    describeIdle(receipt) {
      return {
        title: `${title} · 12 yön dilimi`,
        detail: `Alan-doğru yarıçap √(r0² + k·n) · ${receipt.unit} · N=${receipt.denominator}`
      };
    },
    describeEntity(entityId) {
      const idx = Number(String(entityId).replace('S', '')) - 1;
      const item = sectors[idx];
      if (!item) return null;
      return {
        title: `${entityId} (${idx * 30}°–${(idx + 1) * 30}°)`,
        detail: `Sayı: ${item.count} · Pay: ${item.sharePct ?? '—'}% · ${item.note || 'Alan-doğru dilim'}`
      };
    },
    render(stage, receipt, _state, { sonarAnnularRadius }) {
      const doc = stage.ownerDocument;
      const maxCount = Math.max(1, ...sectors.map(s => Number(s.count) || 0));
      const svg = elNS(doc, 'svg', {
        viewBox: '-105 -105 210 210',
        role: 'img',
        'aria-label': `${title} — 12 dairesel yön dilimi`,
        style: 'width:100%;max-width:360px;aspect-ratio:1/1;display:block;margin:0 auto;'
      });
      // Concentric reference rings
      for (const rr of [r0, 52, rMax]) {
        svg.append(elNS(doc, 'circle', {
          cx: 0, cy: 0, r: rr, fill: 'none',
          stroke: '#2A2A33', 'stroke-width': 0.8, 'stroke-dasharray': rr === 52 ? '2 4' : 'none'
        }));
      }
      sectors.forEach((s, i) => {
        const id = `S${String(i + 1).padStart(2, '0')}`;
        const r = sonarAnnularRadius(Number(s.count) || 0, maxCount, r0, rMax);
        const a0 = ((i * 30) - 90) * Math.PI / 180;
        const a1 = (((i + 1) * 30) - 90) * Math.PI / 180;
        const pad = 0.025;
        const p0x = r0 * Math.cos(a0 + pad), p0y = r0 * Math.sin(a0 + pad);
        const p1x = r * Math.cos(a0 + pad), p1y = r * Math.sin(a0 + pad);
        const p2x = r * Math.cos(a1 - pad), p2y = r * Math.sin(a1 - pad);
        const p3x = r0 * Math.cos(a1 - pad), p3y = r0 * Math.sin(a1 - pad);
        const d = `M${p0x.toFixed(2)} ${p0y.toFixed(2)} L${p1x.toFixed(2)} ${p1y.toFixed(2)} A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${p2x.toFixed(2)} ${p2y.toFixed(2)} L${p3x.toFixed(2)} ${p3y.toFixed(2)} A${r0} ${r0} 0 0 0 ${p0x.toFixed(2)} ${p0y.toFixed(2)} Z`;
        const path = elNS(doc, 'path', {
          d,
          fill: s.dominant ? '#B4FF39' : '#6EC8E8',
          'fill-opacity': s.count > 0 ? 0.82 : 0.14,
          stroke: '#0A0A0C',
          'stroke-width': 1,
          tabindex: 0,
          role: 'button',
          'aria-pressed': 'false',
          'aria-label': `${id} ${i * 30}-${(i + 1) * 30} derece: ${s.count}`
        });
        path.dataset.agEntity = id;
        path.dataset.agLabel = `${id} · ${i * 30}°–${(i + 1) * 30}°`;
        path.dataset.agDetail = `${s.count} pas`;
        svg.append(path);
      });
      stage.replaceChildren(svg);
      return () => { stage.replaceChildren(); };
    }
  };
}

/** 2. PETAL ADAPTER — Günebakan (Read-only wrapper: NEVER mutates HPAnalytic's golden-angle SVG geometry) */
export function createPetalAdapter({
  familyId = 'gunebakan',
  title = 'Günebakan (Salt-Okunur Sarma)',
  existingSvgSelector = null,
  petals = []
} = {}) {
  return {
    familyId,
    title,
    interactionEntity: 'petal',
    toBusPayload(entityId, entityEl) {
      return { eventId: entityId, zoneId: entityEl?.dataset.zoneId || null };
    },
    describeIdle() {
      return {
        title: `${title} · Yaprak seçimi`,
        detail: 'Günebakan SVG geometrisi byte-korunur; yaprak üzerine gelin veya sabitleyin.'
      };
    },
    render(stage) {
      const doc = stage.ownerDocument;
      if (existingSvgSelector) {
        const existing = doc.querySelector(existingSvgSelector);
        if (existing) {
          const bound = [];
          existing.querySelectorAll('circle.o').forEach((node, idx) => {
            if (!node.dataset.agEntity) {
              node.dataset.agEntity = node.dataset.svEvent || `petal-${idx + 1}`;
              bound.push(node);
            }
          });
          return () => { bound.forEach(n => delete n.dataset.agEntity); };
        }
      }
      const rail = buildCarousel(doc, petals.map((p, i) => ({
        id: p.id || `petal-${i + 1}`,
        label: p.label || `Yaprak ${i + 1}`,
        detail: p.detail || `${p.zoneId || 'Z?'} · ${p.outcome || 'bilinmiyor'}`
      })));
      stage.replaceChildren(rail);
      return () => { stage.replaceChildren(); };
    }
  };
}

/** 3. EDGE ADAPTER — Pass Network / Corridor Entry (requires real endpoints/receivers) */
export function createEdgeAdapter({
  familyId = 'pass_network',
  title = 'Pas Ağı / Koridor Bağları',
  edges = []
} = {}) {
  return {
    familyId,
    title,
    interactionEntity: 'edge',
    validateReceipt(receipt) {
      if (receipt?.startOnly === true && receipt?.endpointsPresent !== true) {
        return { ok: false, reason: 'START_ONLY_ENDPOINTS_MISSING' };
      }
      return { ok: true };
    },
    toBusPayload(entityId) {
      return { edgeId: entityId };
    },
    render(stage) {
      const doc = stage.ownerDocument;
      const rail = buildCarousel(doc, edges.map((e, i) => ({
        id: e.id || `edge-${i + 1}`,
        label: e.label || `${e.from} → ${e.to}`,
        detail: `Bağ sayısı: ${e.count ?? '—'} · ${e.note || 'Yönlü pas bağı'}`
      })));
      stage.replaceChildren(rail);
      return () => { stage.replaceChildren(); };
    }
  };
}

/** 4. RING ADAPTER — Average Positions / Radial (explicitly NOT formation/tracking) */
export function createRingAdapter({
  familyId = 'avg_positions',
  title = 'Ortalama Konum Halkaları',
  rings = []
} = {}) {
  return {
    familyId,
    title,
    interactionEntity: 'ring',
    toBusPayload(entityId, entityEl) {
      return { playerId: entityId, zoneId: entityEl?.dataset.zoneId || null };
    },
    describeIdle() {
      return {
        title: `${title} · Halka seçimi`,
        detail: 'Aritmetik olay ortalamasıdır; diziliş veya eşzamanlı oyuncu takibi değildir.'
      };
    },
    render(stage) {
      const doc = stage.ownerDocument;
      const rail = buildCarousel(doc, rings.map((r, i) => ({
        id: r.id || `ring-${i + 1}`,
        label: r.label || `Oyuncu ${i + 1}`,
        detail: `Olay N=${r.n ?? '—'} · Ortalama (${r.x ?? '—'}m, ${r.y ?? '—'}m) · Diziliş değildir`
      })));
      stage.replaceChildren(rail);
      return () => { stage.replaceChildren(); };
    }
  };
}

/** 5. TIME-WINDOW ADAPTER — Phase Bands / Event Chain / Yankı (read-only wrapper) */
export function createTimeAdapter({
  familyId = 'phase_bands',
  title = 'Zaman Dilimleri / Yankı',
  windows = []
} = {}) {
  return {
    familyId,
    title,
    interactionEntity: 'time-window',
    toBusPayload(entityId, entityEl) {
      const min = Number(entityEl?.dataset.minute);
      return Number.isFinite(min) ? { minute: min } : { eventId: entityId };
    },
    render(stage) {
      const doc = stage.ownerDocument;
      const rail = buildCarousel(doc, windows.map((w, i) => ({
        id: w.id || `win-${i + 1}`,
        label: w.label || `${w.start ?? i * 15}–${w.end ?? (i + 1) * 15}'`,
        detail: `Gözlem: ${w.count ?? '—'} · Etkin oyun süresi sınırı notlu`
      })));
      windows.forEach((w, i) => {
        const btn = rail.children[i];
        if (btn && Number.isFinite(w.start)) btn.dataset.minute = String(w.start);
      });
      stage.replaceChildren(rail);
      return () => { stage.replaceChildren(); };
    }
  };
}

/** 6. AXIS-ANNOTATION ADAPTER — Kilim, Kıyı (pay+bootstrap), Altı Ses (6 role/source reconciliation) */
export function createAxisAdapter({
  familyId = 'alti_ses',
  title = 'Altı Ses · 6 Rol/Kaynak Uzlaşımı',
  annotations = [],
  scopeContext = null
} = {}) {
  return {
    familyId,
    title,
    interactionEntity: 'axis-annotation',
    // Optional aggregate review scope; never invent an individual team/player/event.
    axisContext: scopeContext ? Object.freeze({family:familyId,team:null,provider:scopeContext.provider,scope:scopeContext.scope}) : null,
    validateReceipt(receipt) {
      if (!scopeContext) return {ok:true};
      const ids = annotations.map(a=>a.id);
      const bounded = x => typeof x==='string' && /^[A-Za-z0-9_.:-]{1,128}$/.test(x);
      return bounded(scopeContext.scope) && bounded(scopeContext.provider) &&
        receipt?.id===scopeContext.scope && receipt?.scopeId===scopeContext.scope &&
        receipt?.familyId===familyId && Array.isArray(receipt.stableIds) &&
        ids.every(bounded) && ids.length===new Set(ids).size &&
        ids.length===receipt.stableIds.length && ids.every(id=>receipt.stableIds.includes(id))
        ? {ok:true} : {ok:false,reason:'AXIS_SCOPE_RECEIPT_MISMATCH'};
    },
    onSelectionChange(stage, state, {applySelectionUI}) {
      if (!scopeContext) return;
      const same=state.family===familyId && state.scope===scopeContext.scope &&
        state.provider===scopeContext.provider && state.team===null;
      applySelectionUI(same && annotations.some(a=>a.id===state.axisKey) ? state.axisKey : null);
    },
    toBusPayload(entityId) {
      return { axisKey: entityId };
    },
    render(stage) {
      const doc = stage.ownerDocument;
      const rail = buildCarousel(doc, annotations.map((a, i) => ({
        id: a.id || `axis-${i + 1}`,
        label: a.label || `Eksen ${i + 1}`,
        detail: a.detail || `Kaynak/rol uzlaşımı · Belirsizlik: ${a.uncertainty || 'belirtildi'}`
      })));
      stage.replaceChildren(rail);
      return () => { stage.replaceChildren(); };
    }
  };
}

/** 7. APPROVED ART PLATE ADAPTER — Animates HPAnalytic's byte-preserved SVG art plate ONLY
    (e.g. original illustrative art: Caravaggio directional light + keystone/arch/shadow focus).
    Never alters SVG paths/coordinates; strictly ILLUSTRATIVE; single RAF via scheduler.scheduleOnce. */
export function createArtPlateAdapter({
  familyId = 'premier_art_plate',
  title = 'Onaylı Sanat Levhası',
  svgMarkup = '',
  layers = []
} = {}) {
  return {
    familyId,
    title,
    interactionEntity: 'plate-layer',
    validateReceipt(receipt) {
      if (receipt?.evidenceClass !== 'ILLUSTRATIVE') {
        return { ok: false, reason: 'ART_PLATE_MUST_BE_ILLUSTRATIVE' };
      }
      if (!svgMarkup || !svgMarkup.includes('<svg')) {
        return { ok: false, reason: 'APPROVED_SVG_MARKUP_REQUIRED' };
      }
      return { ok: true };
    },
    toBusPayload(entityId) {
      return { plateLayer: entityId };
    },
    describeIdle() {
      return {
        title: `${title} · Caravaggio tek odak ışığı`,
        detail: 'Katman seçin (Kilit Taşı · Taş Kemer · Bedel Gölgesi) veya imleçle ışık açısını izleyin. ESC temizler.'
      };
    },
    describeEntity(entityId) {
      const layer = layers.find(l => l.id === entityId);
      if (!layer) return null;
      return { title: layer.label, detail: layer.detail };
    },
    render(stage, _receipt, _state, { scheduler }) {
      const doc = stage.ownerDocument;
      const win = doc.defaultView;
      const ac = new AbortController();
      const { signal } = ac;

      const plateWrap = doc.createElement('div');
      plateWrap.className = 'ag-plate-stage';

      const frame = doc.createElement('div');
      frame.className = 'ag-plate-frame';
      frame.dataset.plateFocus = '';
      // Inject approved SVG markup verbatim (zero geometry rewrite)
      frame.innerHTML = svgMarkup;

      const rail = buildCarousel(doc, layers);
      plateWrap.append(frame, rail);
      stage.replaceChildren(plateWrap);

      const syncPlateFocus = () => {
        const active = stage.dataset.hoverEntity || stage.querySelector('[data-ag-selected="true"]')?.dataset.agEntity || '';
        frame.dataset.plateFocus = active;
      };

      const mo = new MutationObserver(syncPlateFocus);
      mo.observe(stage, { attributes: true, attributeFilter: ['data-has-selection', 'data-hover-entity'] });

      // Caravaggio directional light follows fine pointer subtly via SINGLE scheduler (zero extra RAF)
      const fine = win?.matchMedia?.('(hover: hover) and (pointer: fine)');
      const reduced = win?.matchMedia?.('(prefers-reduced-motion: reduce)');
      if (fine?.matches && !reduced?.matches) {
        let targetX = 0.12;
        let targetY = 0.10;
        const applyLight = () => {
          frame.style.setProperty('--plate-lx', targetX.toFixed(3));
          frame.style.setProperty('--plate-ly', targetY.toFixed(3));
        };
        frame.addEventListener('pointermove', e => {
          if (doc.hidden || e.pointerType === 'touch') return;
          const r = frame.getBoundingClientRect();
          if (!r.width || !r.height) return;
          targetX = Math.max(0.06, Math.min(0.42, (e.clientX - r.left) / r.width * 0.5));
          targetY = Math.max(0.04, Math.min(0.32, (e.clientY - r.top) / r.height * 0.4));
          if (scheduler && typeof scheduler.scheduleOnce === 'function') {
            scheduler.scheduleOnce(`plate-light-${familyId}`, applyLight);
          } else {
            applyLight();
          }
        }, { passive: true, signal });

        frame.addEventListener('pointerleave', () => {
          targetX = 0.12;
          targetY = 0.10;
          if (scheduler && typeof scheduler.scheduleOnce === 'function') {
            scheduler.scheduleOnce(`plate-light-${familyId}`, applyLight);
          } else {
            applyLight();
          }
        }, { passive: true, signal });
      }

      return () => {
        ac.abort();
        mo.disconnect();
        stage.replaceChildren();
      };
    }
  };
}

/** Registry helper for HPAnalytic integration gate */
export const FAMILY_ADAPTER_REGISTRY = Object.freeze({
  sector: createSectorAdapter,
  petal: createPetalAdapter,
  edge: createEdgeAdapter,
  ring: createRingAdapter,
  'time-window': createTimeAdapter,
  'axis-annotation': createAxisAdapter,
  'plate-layer': createArtPlateAdapter
});
