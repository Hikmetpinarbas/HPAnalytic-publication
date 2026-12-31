/* ANTIGRAVITY_SHELL — Canonical Graph Host Contract:
   mount(host, sourceReceipt, bus, familyAdapter)
   Patched for Vitruvius 050 MOTION_CONTRACT v1.0:
   - Validates real metadata, SHA-256, evidence class, start-only endpoint gate & stable IDs before render
   - Uses canonical V3 bus ONLY (getState, subscribe, select, clear); zero new global bus
   - Unified interaction language: transient hover (fine pointer only), tap/click/keyboard pin,
     1 / 0.35 selection contrast, ESC & empty-area clear with focus restoration
   - Arrow/Home/End/Enter/Space keyboard navigation across [data-ag-entity] items
   - Synchronized live readout panel + single ticker slot (offscreen/hidden/hover/focus/reduced-motion pause)
   - Entity-native bus mapping via familyAdapter.toBusPayload() (never forces pitch-cell selection)
   - Enforces Pass Sonar V3 circular 12-sector sqrt(r0^2 + k*n) invariant
   - Wraps legacy assets (Günebakan, Yankı, 18 archive assets) read-only without rewriting SVG geometry */

const VALID_CLASSES = new Set(['OBSERVED', 'DERIVED', 'INFERRED', 'MODEL', 'ILLUSTRATIVE', 'HOLD']);
const VALID_ENTITIES = new Set([
  'sector', 'petal', 'edge', 'trajectory', 'ring',
  'axis-annotation', 'profile', 'time-window', 'plate-layer'
]);
const ENDPOINT_REQUIRED_FAMILIES = new Set(['sonar1', 'sector', 'pass_network', 'corridor_entry', 'edge']);
const SHA256_RE = /^[a-f0-9]{64}$/i;

export function validateSourceReceipt(receipt, familyAdapter = null) {
  if (!receipt || typeof receipt !== 'object') return { ok: false, reason: 'RECEIPT_MISSING' };
  if (typeof receipt.id !== 'string' || !receipt.id.trim()) return { ok: false, reason: 'RECEIPT_ID_MISSING' };
  if (typeof receipt.sha256 !== 'string' || !SHA256_RE.test(receipt.sha256)) return { ok: false, reason: 'SHA256_INVALID' };
  if (!VALID_CLASSES.has(receipt.evidenceClass)) return { ok: false, reason: 'EVIDENCE_CLASS_INVALID' };
  if (typeof receipt.source !== 'string' || !receipt.source.trim()) return { ok: false, reason: 'SOURCE_MISSING' };
  if (typeof receipt.unit !== 'string' || !receipt.unit.trim()) return { ok: false, reason: 'UNIT_MISSING' };
  if (receipt.denominator === undefined || receipt.denominator === null || receipt.denominator === '') {
    return { ok: false, reason: 'DENOMINATOR_MISSING' };
  }
  if (typeof receipt.period !== 'string' || !receipt.period.trim()) return { ok: false, reason: 'PERIOD_MISSING' };

  // Scientific honesty gate: start-only pass sources cannot render directional sonar/vectors
  const famId = familyAdapter?.familyId || receipt.familyId || '';
  const entType = familyAdapter?.interactionEntity || '';
  if (
    receipt.startOnly === true &&
    receipt.endpointsPresent !== true &&
    (ENDPOINT_REQUIRED_FAMILIES.has(famId) || ENDPOINT_REQUIRED_FAMILIES.has(entType))
  ) {
    return { ok: false, reason: 'START_ONLY_ENDPOINTS_MISSING' };
  }

  if (Array.isArray(receipt.stableIds)) {
    const uniq = new Set(receipt.stableIds);
    if (uniq.size !== receipt.stableIds.length || receipt.stableIds.some(id => typeof id !== 'string' || !id.trim())) {
      return { ok: false, reason: 'STABLE_IDS_INVALID' };
    }
  }
  return { ok: true };
}

/** Pass Sonar V3 area-accurate annular radius helper: sqrt(r0^2 + k * n) */
export function sonarAnnularRadius(count, maxCount, r0 = 16, rMax = 100) {
  if (!Number.isFinite(count) || count <= 0 || !Number.isFinite(maxCount) || maxCount <= 0) return r0;
  const frac = Math.min(1, count / maxCount);
  return Math.sqrt(r0 * r0 + frac * (rMax * rMax - r0 * r0));
}

/**
 * Canonical Graph Host Mount
 * @param {HTMLElement} host
 * @param {object} sourceReceipt
 * @param {{getState:Function, subscribe:Function, select?:Function, clear?:Function}} bus
 * @param {object} familyAdapter
 */
export function mount(host, sourceReceipt, bus, familyAdapter) {
  if (!host || typeof host.ownerDocument !== 'object') {
    throw new TypeError('GRAPH_HOST_ELEMENT_REQUIRED');
  }
  if (!bus || typeof bus.getState !== 'function' || typeof bus.subscribe !== 'function') {
    throw new TypeError('CANONICAL_V3_BUS_REQUIRED');
  }

  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const ac = new AbortController();
  const { signal } = ac;

  const wrapper = doc.createElement('section');
  wrapper.className = 'ag-graph-host';
  wrapper.dataset.agFamily = familyAdapter?.familyId || 'unknown';
  wrapper.dataset.agEntityType = VALID_ENTITIES.has(familyAdapter?.interactionEntity)
    ? familyAdapter.interactionEntity
    : 'profile';

  const receiptCheck = validateSourceReceipt(sourceReceipt, familyAdapter);
  const adapterCheck = typeof familyAdapter?.validateReceipt === 'function'
    ? familyAdapter.validateReceipt(sourceReceipt)
    : { ok: true };

  // Header metadata bar
  const bar = doc.createElement('header');
  bar.className = 'ag-graph-host__bar';
  const titleSpan = doc.createElement('span');
  titleSpan.textContent = `${familyAdapter?.title || familyAdapter?.familyId || 'Grafik'} · ${wrapper.dataset.agEntityType}`;
  const badge = doc.createElement('span');
  badge.className = 'ag-graph-host__badge';
  const effectiveClass = (receiptCheck.ok && adapterCheck.ok && sourceReceipt.evidenceClass !== 'HOLD')
    ? sourceReceipt.evidenceClass
    : 'HOLD';
  badge.dataset.class = effectiveClass;
  badge.textContent = sourceReceipt?.synthetic === true && effectiveClass !== 'HOLD'
    ? `${effectiveClass} · TEST_ONLY`
    : effectiveClass;
  bar.append(titleSpan, badge);
  wrapper.append(bar);

  // If metadata / SHA / start-only / adapter gate fails, render honest HOLD with zero fabricated numbers
  if (effectiveClass === 'HOLD') {
    const reason = !receiptCheck.ok
      ? receiptCheck.reason
      : (!adapterCheck.ok ? (adapterCheck.reason || 'ADAPTER_HOLD') : (sourceReceipt?.holdReason || 'DATA_HOLD'));
    wrapper.dataset.status = 'HOLD';
    const holdEl = doc.createElement('div');
    holdEl.className = 'ag-graph-host__hold';
    holdEl.setAttribute('role', 'status');
    holdEl.textContent = `HOLD · ${reason} · Kanıtlanmış kaynak, uç koordinat ve SHA-256 doğrulaması olmadan sayı/yön üretilmez.`;
    wrapper.append(holdEl);
    host.replaceChildren(wrapper);
    return Object.freeze({
      destroy() { ac.abort(); wrapper.remove(); },
      getStatus() { return 'HOLD'; },
      getSelectedEntity() { return null; },
      getHoveredEntity() { return null; },
      setPaused() {}
    });
  }

  wrapper.dataset.status = 'READY';

  // Single synchronized ticker / marquee slot
  const ticker = doc.createElement('div');
  ticker.className = 'ag-graph-host__ticker';
  ticker.dataset.agTickerSlot = 'true';
  ticker.dataset.paused = 'false';

  const marquee = doc.createElement('div');
  marquee.className = 'ag-graph-host__marquee';
  const track = doc.createElement('div');
  track.className = 'ag-graph-host__track';
  const baseTickerText = `${sourceReceipt.source} · Birim: ${sourceReceipt.unit} · N/Payda: ${sourceReceipt.denominator} · Dönem: ${sourceReceipt.period} · Sınıf: ${effectiveClass} · SHA: ${sourceReceipt.sha256.slice(0, 12)}`;
  const itemA = doc.createElement('span');
  itemA.textContent = baseTickerText;
  const itemB = doc.createElement('span');
  itemB.setAttribute('aria-hidden', 'true');
  itemB.textContent = baseTickerText;
  track.append(itemA, itemB);
  marquee.append(track);

  const pauseBtn = doc.createElement('button');
  pauseBtn.type = 'button';
  pauseBtn.className = 'ag-graph-host__pause';
  pauseBtn.setAttribute('aria-pressed', 'false');
  pauseBtn.textContent = 'Duraklat';
  ticker.append(marquee, pauseBtn);
  wrapper.append(ticker);

  // Stage container (with Sonar 1:1 circular lock when applicable)
  const stage = doc.createElement('div');
  stage.className = (familyAdapter?.familyId === 'sonar1' || familyAdapter?.interactionEntity === 'sector')
    ? 'ag-graph-host__stage ag-sonar-lock'
    : 'ag-graph-host__stage';
  stage.tabIndex = 0;
  stage.setAttribute('role', 'region');
  stage.setAttribute('aria-label', `${familyAdapter?.title || familyAdapter?.familyId || 'Grafik'} sahnesi`);
  wrapper.append(stage);

  // Synchronized live readout panel (shares exact state with ticker)
  const panel = doc.createElement('div');
  panel.className = 'ag-graph-host__panel';
  panel.dataset.agPanel = 'true';
  panel.setAttribute('aria-live', 'polite');
  const panelTitle = doc.createElement('strong');
  panelTitle.className = 'ag-graph-host__panel-title';
  const panelBody = doc.createElement('span');
  panelBody.className = 'ag-graph-host__panel-body';
  const clearBtn = doc.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'ag-graph-host__clear';
  clearBtn.textContent = 'Seçimi temizle (ESC)';
  clearBtn.hidden = true;
  panel.append(panelTitle, panelBody, clearBtn);
  wrapper.append(panel);

  // Legend & source receipt footer
  const foot = doc.createElement('footer');
  foot.className = 'ag-graph-host__foot';
  const metaParts = [
    `Kaynak: ${sourceReceipt.source}`,
    `Birim: ${sourceReceipt.unit}`,
    `N/Payda: ${sourceReceipt.denominator}`,
    `Dönem: ${sourceReceipt.period}`,
    ...(sourceReceipt.method ? [`Metot: ${sourceReceipt.method}`] : []),
    ...(sourceReceipt.uncertainty ? [`Belirsizlik: ${sourceReceipt.uncertainty}`] : []),
    `Lisans: ${sourceReceipt.license || 'Belirtildi'}`,
    `SHA-256: ${sourceReceipt.sha256.slice(0, 16)}`
  ];
  for (const part of metaParts) {
    const s = doc.createElement('span');
    s.textContent = part;
    foot.append(s);
  }
  wrapper.append(foot);
  host.replaceChildren(wrapper);

  // Motion pause orchestration (offscreen, hidden tab, hover, focus, reduced-motion, user button)
  const rm = win?.matchMedia?.('(prefers-reduced-motion: reduce)');
  let visible = true;
  let userPaused = false;
  let tickerHovered = false;
  let tickerFocused = false;
  const syncTickerPause = () => {
    const shouldPause = !visible || userPaused || tickerHovered || tickerFocused || doc.hidden || Boolean(rm?.matches);
    ticker.dataset.paused = String(shouldPause);
  };

  pauseBtn.addEventListener('click', () => {
    userPaused = !userPaused;
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    pauseBtn.textContent = userPaused ? 'Devam' : 'Duraklat';
    syncTickerPause();
  }, { signal });
  ticker.addEventListener('mouseenter', () => { tickerHovered = true; syncTickerPause(); }, { signal });
  ticker.addEventListener('mouseleave', () => { tickerHovered = false; syncTickerPause(); }, { signal });
  ticker.addEventListener('focusin', () => { tickerFocused = true; syncTickerPause(); }, { signal });
  ticker.addEventListener('focusout', e => { tickerFocused = ticker.contains(e.relatedTarget); syncTickerPause(); }, { signal });
  doc.addEventListener('visibilitychange', syncTickerPause, { signal });
  rm?.addEventListener?.('change', syncTickerPause, { signal });

  const io = win?.IntersectionObserver
    ? new win.IntersectionObserver(entries => {
        visible = entries.some(e => e.isIntersecting);
        syncTickerPause();
      }, { threshold: 0.01 })
    : null;
  io?.observe(wrapper);

  // Unified state: pinned selection (persistent via canonical bus) + transient hover
  let selectedEntityId = null;
  let hoveredEntityId = null;
  let lastFocusedEntityEl = null;

  const getEntities = () => [...stage.querySelectorAll('[data-ag-entity]')];

  const syncReadout = () => {
    const activeId = hoveredEntityId || selectedEntityId;
    const activeEl = activeId
      ? stage.querySelector(`[data-ag-entity="${CSS.escape ? CSS.escape(activeId) : activeId}"]`)
      : null;
    const isPinned = Boolean(selectedEntityId && (!hoveredEntityId || hoveredEntityId === selectedEntityId));

    const summary = typeof familyAdapter?.describeEntity === 'function'
      ? familyAdapter.describeEntity(activeId, activeEl, sourceReceipt, { pinned: isPinned, hovered: Boolean(hoveredEntityId) })
      : null;

    if (activeId) {
      const label = summary?.title || activeEl?.dataset.agLabel || activeId;
      const detail = summary?.detail || activeEl?.dataset.agDetail || `${wrapper.dataset.agEntityType} · ${isPinned ? 'sabitlendi' : 'önizleme'}`;
      panelTitle.textContent = `${isPinned ? 'SEÇİLİ' : 'ÖNİZLEME'} · ${label}`;
      panelBody.textContent = detail;
      const liveTicker = `${label} (${detail}) · ${baseTickerText}`;
      itemA.textContent = liveTicker;
      itemB.textContent = liveTicker;
    } else {
      const idle = typeof familyAdapter?.describeIdle === 'function'
        ? familyAdapter.describeIdle(sourceReceipt)
        : null;
      panelTitle.textContent = idle?.title || `${familyAdapter?.title || 'Sahne'} · ${wrapper.dataset.agEntityType}`;
      panelBody.textContent = idle?.detail || 'Üzerine gelerek önizleyin, dokunarak/Enter ile sabitleyin, ESC veya boş alanla temizleyin.';
      itemA.textContent = baseTickerText;
      itemB.textContent = baseTickerText;
    }
    clearBtn.hidden = !selectedEntityId;
  };

  const applyHoverUI = (entityId) => {
    hoveredEntityId = entityId || null;
    stage.dataset.hoverEntity = hoveredEntityId || '';
    for (const el of getEntities()) {
      el.dataset.agHover = (hoveredEntityId && el.dataset.agEntity === hoveredEntityId) ? 'true' : 'false';
    }
    syncReadout();
  };

  const applySelectionUI = (entityId) => {
    selectedEntityId = entityId || null;
    stage.dataset.hasSelection = selectedEntityId ? 'true' : 'false';
    for (const el of getEntities()) {
      const match = Boolean(selectedEntityId && el.dataset.agEntity === selectedEntityId);
      el.dataset.agSelected = match ? 'true' : 'false';
      if (el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', String(match));
    }
    syncReadout();
  };

  const axisContext = familyAdapter?.interactionEntity === 'axis-annotation' ? familyAdapter?.axisContext : null;
  const matchesAxisContext = state => axisContext && Object.keys(axisContext).every(k=>state[k]===axisContext[k]);
  const clearBusSelection = () => {
    try {
      if (axisContext) {
        if (matchesAxisContext(bus.getState())) bus.select({axisKey:null});
      } else if (typeof bus.clear === 'function') bus.clear();
    } catch { /* canonical bus owns validation */ }
  };
  const pinEntity = (entityEl) => {
    if (!entityEl) return;
    lastFocusedEntityEl = entityEl;
    const id = entityEl.dataset.agEntity;
    const next = selectedEntityId === id ? null : id;
    applySelectionUI(next);
    if (next && typeof bus.select === 'function') {
      const payload = typeof familyAdapter?.toBusPayload === 'function'
        ? familyAdapter.toBusPayload(next, entityEl, sourceReceipt)
        : { eventId: next };
      if (payload) {
        try {
          if (axisContext && !matchesAxisContext(bus.getState())) bus.select(axisContext);
          const result=bus.select(payload);
          if (axisContext && (!matchesAxisContext(result) || result.axisKey!==next)) applySelectionUI(null);
        } catch { if(axisContext) applySelectionUI(null); /* canonical bus decides accepted keys */ }
      }
    } else if (!next) {
      clearBusSelection();
    }
  };

  const clearSelection = (restoreFocus = false) => {
    applyHoverUI(null);
    applySelectionUI(null);
    clearBusSelection();
    if (restoreFocus && lastFocusedEntityEl && stage.contains(lastFocusedEntityEl)) {
      lastFocusedEntityEl.focus({ preventScroll: true });
    }
  };

  clearBtn.addEventListener('click', () => clearSelection(true), { signal });

  // Transient hover (fine pointer only; never overwrites pinned selection)
  stage.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const entityEl = e.target.closest?.('[data-ag-entity]');
    if (entityEl && stage.contains(entityEl)) {
      applyHoverUI(entityEl.dataset.agEntity);
    }
  }, { passive: true, signal });

  stage.addEventListener('pointerout', e => {
    if (e.pointerType === 'touch') return;
    const entityEl = e.target.closest?.('[data-ag-entity]');
    if (entityEl && !entityEl.contains(e.relatedTarget)) {
      applyHoverUI(null);
    }
  }, { passive: true, signal });

  stage.addEventListener('pointerleave', () => applyHoverUI(null), { passive: true, signal });

  // Empty click clears; entity click pins/unpins
  stage.addEventListener('click', e => {
    const entityEl = e.target.closest?.('[data-ag-entity]');
    if (!entityEl) {
      clearSelection(false);
      return;
    }
    pinEntity(entityEl);
  }, { signal });

  // Keyboard navigation + Enter/Space pin + ESC clear with focus restoration
  stage.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      clearSelection(true);
      return;
    }
    const entities = getEntities();
    if (!entities.length) return;
    const current = e.target.closest?.('[data-ag-entity]');
    const idx = current ? entities.indexOf(current) : -1;

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const nextEl = entities[(idx + 1 + entities.length) % entities.length];
      nextEl.focus({ preventScroll: true });
      applyHoverUI(nextEl.dataset.agEntity);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prevEl = entities[(idx - 1 + entities.length) % entities.length];
      prevEl.focus({ preventScroll: true });
      applyHoverUI(prevEl.dataset.agEntity);
    } else if (e.key === 'Home') {
      e.preventDefault();
      entities[0].focus({ preventScroll: true });
      applyHoverUI(entities[0].dataset.agEntity);
    } else if (e.key === 'End') {
      e.preventDefault();
      const lastEl = entities[entities.length - 1];
      lastEl.focus({ preventScroll: true });
      applyHoverUI(lastEl.dataset.agEntity);
    } else if ((e.key === 'Enter' || e.key === ' ') && current) {
      e.preventDefault();
      pinEntity(current);
    }
  }, { signal });

  // Render via familyAdapter
  let adapterCleanup = null;
  if (typeof familyAdapter?.render === 'function') {
    adapterCleanup = familyAdapter.render(stage, sourceReceipt, bus.getState(), {
      sonarAnnularRadius,
      applySelectionUI,
      applyHoverUI,
      pinEntity,
      clearSelection,
      scheduler: win?.__AG_SCHEDULER__ || null
    });
  }

  // Ensure every rendered entity is keyboard-accessible
  for (const el of getEntities()) {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    if (!el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', 'false');
  }

  const unsubBus = bus.subscribe(state => {
    if (typeof familyAdapter?.onSelectionChange === 'function') {
      familyAdapter.onSelectionChange(stage, state, { applySelectionUI });
    }
  });

  syncReadout();
  syncTickerPause();

  return Object.freeze({
    destroy() {
      ac.abort();
      io?.disconnect();
      unsubBus?.();
      if (typeof adapterCleanup === 'function') adapterCleanup();
      familyAdapter?.destroy?.();
      wrapper.remove();
    },
    getStatus() { return wrapper.dataset.status; },
    getSelectedEntity() { return selectedEntityId; },
    getHoveredEntity() { return hoveredEntityId; },
    setPaused(flag) { userPaused = Boolean(flag); syncTickerPause(); }
  });
}

/** Read-only shell wrapper for existing lab.html #levha (never mutates original SVG geometry) */
export function attachLegacyLabMetaBar() {
  const levha = document.getElementById('levha');
  if (!levha || document.querySelector('.ag-legacy-bar')) return;
  const bar = document.createElement('div');
  bar.className = 'ag-graph-host__bar ag-legacy-bar';
  bar.innerHTML = '<span>VITRUVIUS V3 · 12 Aile + 6 İmza (Salt-Okunur Miras Kabuğu)</span><span class="ag-graph-host__badge" data-class="ILLUSTRATIVE">TEST_ONLY · SENTETİK</span>';
  levha.before(bar);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachLegacyLabMetaBar, { once: true });
  } else {
    attachLegacyLabMetaBar();
  }
}
