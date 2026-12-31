/* HPA memory refinement */
const DEFAULT_VIEWBOX = Object.freeze({ x: -6, y: -7, w: 120, h: 85 });
const DEFAULT_VIEWBOX_STR = "-6 -7 120 85";
const MAX_ZOOM = 1.7;
const ZOOM_DURATION_MS = 420;
const AUTOPLAY_INTERVAL_MS = 7000;
const HISTORY_SCRIPT_ID = "hpa-pitch-history-data";
const MORE_SUMMARY_LABEL = "Ayrıntı ve kaynaklar";
const EMPTY_ZONE_FALLBACK =
  "Bu bölge için doğrulanmış doğrudan tarihsel kayıt henüz eklenmedi.";
const EMPTY_IDLE_FALLBACK =
  "Doğrulanmış tarihsel kayıt henüz eklenmedi.";

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function normalizeHttpsUrl(raw) {
  if (!isNonEmptyString(raw)) return null;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function extractSourceUrl(source) {
  if (typeof source === "string") {
    return normalizeHttpsUrl(source);
  }
  if (source && typeof source === "object") {
    return normalizeHttpsUrl(source.url ?? source.href ?? "");
  }
  return null;
}

function parseHistoryData(doc) {
  const scriptEl = doc ? doc.getElementById(HISTORY_SCRIPT_ID) : null;
  if (!scriptEl || !isNonEmptyString(scriptEl.textContent)) return [];

  let raw;
  try {
    raw = JSON.parse(scriptEl.textContent);
  } catch {
    return [];
  }

  if (!raw || typeof raw !== "object" || !Array.isArray(raw.events)) {
    return [];
  }

  const seenIds = new Set();
  const events = [];

  for (const item of raw.events) {
    if (!item || typeof item !== "object") continue;
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.date) ||
      !isNonEmptyString(item.title) ||
      !isNonEmptyString(item.text)
    ) {
      continue;
    }

    const id = item.id.trim();
    if (seenIds.has(id)) continue;

    const href = extractSourceUrl(item.source);
    if (!href) continue;

    const zoneIds = Array.isArray(item.zoneIds)
      ? Array.from(
          new Set(
            item.zoneIds
              .filter(isNonEmptyString)
              .map((zoneId) => zoneId.trim())
          )
        )
      : [];

    seenIds.add(id);
    events.push({
      id,
      date: item.date.trim(),
      title: item.title.trim(),
      text: item.text.trim(),
      href,
      zoneIds
    });
  }

  return events;
}

function parseViewBox(attr) {
  if (!isNonEmptyString(attr)) return { ...DEFAULT_VIEWBOX };
  const parts = attr.trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || !parts.every(isFiniteNumber)) {
    return { ...DEFAULT_VIEWBOX };
  }
  const [x, y, w, h] = parts;
  if (w <= 0 || h <= 0) return { ...DEFAULT_VIEWBOX };
  return { x, y, w, h };
}

function formatViewBox(vb) {
  return `${vb.x.toFixed(3)} ${vb.y.toFixed(3)} ${vb.w.toFixed(3)} ${vb.h.toFixed(3)}`;
}

function viewBoxAlmostEqual(a, b) {
  return (
    Math.abs(a.x - b.x) < 0.01 &&
    Math.abs(a.y - b.y) < 0.01 &&
    Math.abs(a.w - b.w) < 0.01 &&
    Math.abs(a.h - b.h) < 0.01
  );
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function computeZoneViewBox(zone, bounds) {
  if (!zone || !zone.shape) return { ...bounds };

  const shape = zone.shape;
  let bx;
  let by;
  let bw;
  let bh;

  if (shape.kind === "rect") {
    bx = shape.x;
    by = shape.y;
    bw = shape.w;
    bh = shape.h;
  } else if (shape.kind === "circle") {
    bx = shape.cx - shape.r;
    by = shape.cy - shape.r;
    bw = shape.r * 2;
    bh = shape.r * 2;
  } else {
    return { ...bounds };
  }

  const cx = bx + bw / 2;
  const cy = by + bh / 2;
  const aspect = bounds.w / bounds.h;
  const minW = bounds.w / MAX_ZOOM;

  const padX = bw >= 92 ? Math.max(8, (bounds.w - bw) / 2) : Math.max(14, bw * 0.35);
  const padY = bh >= 58 ? Math.max(6, (bounds.h - bh) / 2) : Math.max(10, bh * 0.45);

  const needW = bw + padX * 2;
  const needH = bh + padY * 2;

  let targetW = Math.max(needW, needH * aspect);
  if (targetW < minW) targetW = minW;
  if (targetW > bounds.w) targetW = bounds.w;

  let targetH = targetW / aspect;
  if (targetH > bounds.h) {
    targetH = bounds.h;
    targetW = targetH * aspect;
  }

  const maxX = bounds.x + bounds.w - targetW;
  const maxY = bounds.y + bounds.h - targetH;
  const x = Math.min(Math.max(cx - targetW / 2, bounds.x), maxX);
  const y = Math.min(Math.max(cy - targetH / 2, bounds.y), maxY);

  return { x, y, w: targetW, h: targetH };
}

function createEl(doc, tag, className, text) {
  const el = doc.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function clearChildren(node) {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

export function attachMemory({ figure, svg, ui, atlasData, state, onSelect }) {
  if (!figure || !svg || !ui || !atlasData || !state) {
    return { update() {}, destroy() {} };
  }

  const doc = figure.ownerDocument || document;
  const win = doc.defaultView || (typeof window !== "undefined" ? window : null);
  const selectZone = typeof onSelect === "function" ? onSelect : () => {};

  const initialViewBoxAttr = isNonEmptyString(svg.getAttribute("viewBox"))
    ? svg.getAttribute("viewBox").trim()
    : DEFAULT_VIEWBOX_STR;
  const baseViewBox = parseViewBox(initialViewBoxAttr);
  let currentViewBox = { ...baseViewBox };
  let targetViewBox = { ...baseViewBox };
  let zoomRafId = 0;
  let lastPinnedId = null;

  const detailsEl = createEl(doc, "details", "hpa-atlas-more");
  const summaryEl = createEl(
    doc,
    "summary",
    "hpa-atlas-more-summary",
    MORE_SUMMARY_LABEL
  );
  detailsEl.appendChild(summaryEl);

  const movedDetailNodes = [
    ui.detail && ui.detail.importance,
    ui.detail && ui.detail.roles,
    ui.detail && ui.detail.examples,
    ui.detail && ui.detail.caveat,
    ui.detail && ui.detail.sources
  ].filter(Boolean);

  if (ui.detail && ui.detail.root && movedDetailNodes.length > 0) {
    for (const node of movedDetailNodes) {
      detailsEl.appendChild(node);
    }
    ui.detail.root.appendChild(detailsEl);
  }

  const carouselEl = createEl(doc, "div", "hpa-atlas-zone-carousel");
  carouselEl.setAttribute("role", "group");
  carouselEl.setAttribute("aria-label", "Katman bölgeleri");

  const modesEl = ui.section ? ui.section.querySelector(".hpa-atlas-modes") : null;
  if (modesEl && modesEl.parentNode === ui.section) {
    modesEl.insertAdjacentElement("afterend", carouselEl);
  } else if (ui.section) {
    ui.section.appendChild(carouselEl);
  }

  const chipMap = new Map();
  let renderedModeId = null;

  function scrollContainerHorizontally(container, itemEl, instant) {
    if (!container || !itemEl) return;
    const itemLeft = itemEl.offsetLeft;
    const itemRight = itemLeft + itemEl.offsetWidth;
    const viewLeft = container.scrollLeft;
    const viewRight = viewLeft + container.clientWidth;

    if (itemLeft >= viewLeft && itemRight <= viewRight) return;

    const centeredLeft = Math.max(
      0,
      itemLeft - (container.clientWidth - itemEl.offsetWidth) / 2
    );
    if (typeof container.scrollTo === "function") {
      container.scrollTo({
        left: centeredLeft,
        behavior: instant ? "auto" : "smooth"
      });
    } else {
      container.scrollLeft = centeredLeft;
    }
  }

  function renderCarouselChips(modeId) {
    clearChildren(carouselEl);
    chipMap.clear();
    renderedModeId = modeId;

    const layer = atlasData.layerMap ? atlasData.layerMap.get(modeId) : null;
    if (layer && isNonEmptyString(layer.title)) {
      carouselEl.setAttribute("aria-label", `${layer.title} bölgeleri`);
    } else {
      carouselEl.setAttribute("aria-label", "Katman bölgeleri");
    }

    const modeZones = (atlasData.zonesByMode && atlasData.zonesByMode.get(modeId)) || [];
    for (const zone of modeZones) {
      const chip = createEl(doc, "button", "hpa-atlas-zone-chip", zone.title);
      chip.type = "button";
      chip.dataset.zone = zone.id;
      chip.setAttribute("aria-pressed", state.pinnedZoneId === zone.id ? "true" : "false");
      carouselEl.appendChild(chip);
      chipMap.set(zone.id, chip);
    }
    carouselEl.scrollLeft = 0;
  }

  function syncCarouselState(activeZone, pinnedChanged) {
    if (state.mode !== renderedModeId) {
      renderCarouselChips(state.mode);
    }

    const activeId = activeZone ? activeZone.id : null;
    const pinnedId = state.pinnedZoneId || null;

    for (const [zoneId, chip] of chipMap) {
      const isPinned = pinnedId === zoneId;
      const isActive = activeId === zoneId;
      chip.setAttribute("aria-pressed", isPinned ? "true" : "false");
      chip.classList.toggle("is-pinned", isPinned);
      chip.classList.toggle("is-active", isActive);
    }

    if (pinnedChanged && pinnedId && chipMap.has(pinnedId)) {
      scrollContainerHorizontally(
        carouselEl,
        chipMap.get(pinnedId),
        Boolean(state.reducedMotion)
      );
    }
  }

  function handleCarouselClick(event) {
    const chip =
      event.target && typeof event.target.closest === "function"
        ? event.target.closest(".hpa-atlas-zone-chip")
        : null;
    if (!chip || !carouselEl.contains(chip)) return;

    const zoneId = chip.dataset.zone;
    if (!isNonEmptyString(zoneId)) return;

    const nextId = state.pinnedZoneId === zoneId ? "" : zoneId;
    selectZone(nextId);
  }

  function handleCarouselKeydown(event) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const chip =
      event.target && typeof event.target.closest === "function"
        ? event.target.closest(".hpa-atlas-zone-chip")
        : null;
    if (!chip || !carouselEl.contains(chip)) return;

    const chips = Array.from(carouselEl.querySelectorAll(".hpa-atlas-zone-chip"));
    if (chips.length < 2) return;
    const idx = chips.indexOf(chip);
    if (idx < 0) return;

    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const nextChip = chips[(idx + delta + chips.length) % chips.length];
    nextChip.focus({ preventScroll: true });
    scrollContainerHorizontally(carouselEl, nextChip, Boolean(state.reducedMotion));
  }

  carouselEl.addEventListener("click", handleCarouselClick);
  carouselEl.addEventListener("keydown", handleCarouselKeydown);

  const historyEvents = parseHistoryData(doc);

  const memoryEl = createEl(doc, "section", "hpa-memory");
  memoryEl.setAttribute("aria-label", "Tarihsel bellek");

  const memoryHead = createEl(doc, "div", "hpa-memory-head");
  const memoryHeading = createEl(doc, "p", "hpa-memory-kicker", "TARİHSEL BELLEK");
  const memoryActions = createEl(doc, "div", "hpa-memory-actions");

  const prevBtn = createEl(doc, "button", "hpa-memory-prev", "‹");
  prevBtn.type = "button";
  prevBtn.setAttribute("aria-label", "Önceki tarihsel kayıt");

  const nextBtn = createEl(doc, "button", "hpa-memory-next", "›");
  nextBtn.type = "button";
  nextBtn.setAttribute("aria-label", "Sonraki tarihsel kayıt");

  const pauseBtn = createEl(doc, "button", "hpa-memory-pause", "Duraklat");
  pauseBtn.type = "button";
  pauseBtn.setAttribute("aria-pressed", "false");

  memoryActions.appendChild(prevBtn);
  memoryActions.appendChild(nextBtn);
  memoryActions.appendChild(pauseBtn);

  memoryHead.appendChild(memoryHeading);
  memoryHead.appendChild(memoryActions);

  const trackEl = createEl(doc, "div", "hpa-memory-track");
  memoryEl.appendChild(memoryHead);
  memoryEl.appendChild(trackEl);

  if (ui.section) {
    ui.section.appendChild(memoryEl);
  }

  let currentFilterKey = null;
  let currentCards = [];
  let memoryUserPaused = Boolean(state.reducedMotion);
  let memoryInViewport = true;
  let memoryHovered = false;
  let memoryFocused = false;
  let autoplayTimerId = 0;

  function clearAutoplayTimer() {
    if (autoplayTimerId && win) {
      win.clearTimeout(autoplayTimerId);
    }
    autoplayTimerId = 0;
  }

  function isMemoryAutoplayAllowed() {
    return (
      currentCards.length > 1 &&
      !memoryUserPaused &&
      !state.reducedMotion &&
      !doc.hidden &&
      memoryInViewport &&
      !memoryHovered &&
      !memoryFocused
    );
  }

  function getActiveCardIndex() {
    if (currentCards.length === 0) return 0;
    const scrollLeft = trackEl.scrollLeft;
    let closestIdx = 0;
    let closestDist = Infinity;

    for (let i = 0; i < currentCards.length; i += 1) {
      const dist = Math.abs(currentCards[i].getBoundingClientRect().left - trackEl.getBoundingClientRect().left);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }
    return closestIdx;
  }

  function scrollToCardIndex(index, instant) {
    if (currentCards.length === 0) return;
    const safeIdx = ((index % currentCards.length) + currentCards.length) % currentCards.length;
    const card = currentCards[safeIdx];
    const targetLeft = Math.max(0, Math.min(trackEl.scrollWidth-trackEl.clientWidth, trackEl.scrollLeft + card.getBoundingClientRect().left - trackEl.getBoundingClientRect().left));

    if (typeof trackEl.scrollTo === "function") {
      trackEl.scrollTo({
        left: targetLeft,
        behavior: instant ? "auto" : "smooth"
      });
    } else {
      trackEl.scrollLeft = targetLeft;
    }
  }

  function scheduleAutoplay() {
    clearAutoplayTimer();
    if (!win || !isMemoryAutoplayAllowed()) return;

    autoplayTimerId = win.setTimeout(() => {
      autoplayTimerId = 0;
      if (!isMemoryAutoplayAllowed()) return;
      const nextIdx = (getActiveCardIndex() + 1) % currentCards.length;
      scrollToCardIndex(nextIdx, false);
      scheduleAutoplay();
    }, AUTOPLAY_INTERVAL_MS);
  }

  function syncMemoryPauseUi() {
    const canAdvance = currentCards.length > 1 && trackEl.scrollWidth > trackEl.clientWidth + 2;
    const effectivePaused = !isMemoryAutoplayAllowed();

    memoryEl.classList.toggle("is-paused", effectivePaused);
    memoryEl.dataset.paused = effectivePaused ? "true" : "false";

    prevBtn.disabled = !canAdvance;
    nextBtn.disabled = !canAdvance;
    pauseBtn.disabled = !canAdvance;

    pauseBtn.setAttribute("aria-pressed", memoryUserPaused ? "true" : "false");
    pauseBtn.textContent = memoryUserPaused ? "Devam et" : "Duraklat";

    if (effectivePaused) {
      clearAutoplayTimer();
    } else {
      scheduleAutoplay();
    }
  }

  function renderMemoryEvents(activeZone) {
    const filterKey = activeZone ? `zone:${activeZone.id}` : "idle";
    if (filterKey === currentFilterKey) return;
    currentFilterKey = filterKey;

    clearAutoplayTimer();
    clearChildren(trackEl);
    currentCards = [];

    const filtered = activeZone
      ? historyEvents.filter((ev) => ev.zoneIds.includes(activeZone.id))
      : historyEvents;

    if (filtered.length === 0) {
      const emptyEl = createEl(
        doc,
        "p",
        "hpa-memory-empty",
        activeZone ? EMPTY_ZONE_FALLBACK : EMPTY_IDLE_FALLBACK
      );
      trackEl.appendChild(emptyEl);
      trackEl.scrollLeft = 0;
      syncMemoryPauseUi();
      return;
    }

    for (const ev of filtered) {
      const card = createEl(doc, "a", "hpa-memory-card");
      card.setAttribute("href", ev.href);
      card.setAttribute("target", "_blank");
      card.setAttribute("rel", "noopener noreferrer");
      card.dataset.eventId = ev.id;

      const dateEl = createEl(doc, "time", "hpa-memory-date", ev.date);
      const titleEl = createEl(doc, "h3", "hpa-memory-title", ev.title);
      const textEl = createEl(doc, "p", "hpa-memory-text", ev.text);

      card.appendChild(dateEl);
      card.appendChild(titleEl);
      card.appendChild(textEl);
      trackEl.appendChild(card);
      currentCards.push(card);
    }

    trackEl.scrollLeft = 0;
    syncMemoryPauseUi();
  }

  function handlePrevClick() {
    if (currentCards.length < 2) return;
    const prevIdx = (getActiveCardIndex() - 1 + currentCards.length) % currentCards.length;
    scrollToCardIndex(prevIdx, Boolean(state.reducedMotion));
    scheduleAutoplay();
  }

  function handleNextClick() {
    if (currentCards.length < 2) return;
    const nextIdx = (getActiveCardIndex() + 1) % currentCards.length;
    scrollToCardIndex(nextIdx, Boolean(state.reducedMotion));
    scheduleAutoplay();
  }

  function handlePauseClick() {
    memoryUserPaused = !memoryUserPaused;
    syncMemoryPauseUi();
  }

  function handleMemoryPointerEnter(event) {
    if (event.pointerType === "touch") return;
    memoryHovered = true;
    syncMemoryPauseUi();
  }

  function handleMemoryPointerLeave(event) {
    if (event.pointerType === "touch") return;
    memoryHovered = false;
    syncMemoryPauseUi();
  }

  function handleMemoryFocusIn() {
    memoryFocused = true;
    syncMemoryPauseUi();
  }

  function handleMemoryFocusOut(event) {
    if (event.relatedTarget && memoryEl.contains(event.relatedTarget)) return;
    memoryFocused = false;
    syncMemoryPauseUi();
  }

  function handleTrackPointerDown() {
    clearAutoplayTimer();
  }

  function handleTrackPointerUp() {
    syncMemoryPauseUi();
  }

  prevBtn.addEventListener("click", handlePrevClick);
  nextBtn.addEventListener("click", handleNextClick);
  pauseBtn.addEventListener("click", handlePauseClick);
  memoryEl.addEventListener("pointerenter", handleMemoryPointerEnter);
  memoryEl.addEventListener("pointerleave", handleMemoryPointerLeave);
  memoryEl.addEventListener("focusin", handleMemoryFocusIn);
  memoryEl.addEventListener("focusout", handleMemoryFocusOut);
  trackEl.addEventListener("pointerdown", handleTrackPointerDown);
  trackEl.addEventListener("pointerup", handleTrackPointerUp);
  trackEl.addEventListener("pointercancel", handleTrackPointerUp);

  function cancelZoomAnimation() {
    if (zoomRafId && win && typeof win.cancelAnimationFrame === "function") {
      win.cancelAnimationFrame(zoomRafId);
    }
    zoomRafId = 0;
  }

  function applyExactDefaultViewBox() {
    currentViewBox = { ...baseViewBox };
    targetViewBox = { ...baseViewBox };
    svg.setAttribute("viewBox", initialViewBoxAttr);
  }

  function animateViewBoxTo(nextTarget, restoreExactDefault) {
    cancelZoomAnimation();
    targetViewBox = { ...nextTarget };

    if (
      state.reducedMotion ||
      !win ||
      typeof win.requestAnimationFrame !== "function" ||
      viewBoxAlmostEqual(currentViewBox, targetViewBox)
    ) {
      if (restoreExactDefault) {
        applyExactDefaultViewBox();
      } else {
        currentViewBox = { ...targetViewBox };
        svg.setAttribute("viewBox", formatViewBox(currentViewBox));
      }
      return;
    }

    const from = { ...currentViewBox };
    const to = { ...targetViewBox };
    const startTime =
      win.performance && typeof win.performance.now === "function"
        ? win.performance.now()
        : Date.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, Math.max(0, elapsed / ZOOM_DURATION_MS));
      const eased = easeOutCubic(progress);

      currentViewBox = {
        x: from.x + (to.x - from.x) * eased,
        y: from.y + (to.y - from.y) * eased,
        w: from.w + (to.w - from.w) * eased,
        h: from.h + (to.h - from.h) * eased
      };

      if (progress >= 1) {
        zoomRafId = 0;
        if (restoreExactDefault) {
          applyExactDefaultViewBox();
        } else {
          currentViewBox = { ...to };
          svg.setAttribute("viewBox", formatViewBox(currentViewBox));
        }
        return;
      }

      svg.setAttribute("viewBox", formatViewBox(currentViewBox));
      zoomRafId = win.requestAnimationFrame(step);
    }

    zoomRafId = win.requestAnimationFrame(step);
  }

  function syncPinnedZoom() {
    const pinnedId = state.pinnedZoneId || null;
    if (pinnedId === lastPinnedId) return;
    lastPinnedId = pinnedId;

    if (!pinnedId) {
      delete figure.dataset.atlasZoom;
      animateViewBoxTo(baseViewBox, true);
      return;
    }

    const pinnedZone = atlasData.zoneMap ? atlasData.zoneMap.get(pinnedId) : null;
    if (!pinnedZone) {
      animateViewBoxTo(baseViewBox, true);
      return;
    }

    const nextBox = computeZoneViewBox(pinnedZone, baseViewBox);
    figure.dataset.atlasZoom = "true";
    animateViewBoxTo(nextBox, false);
  }

  function handleVisibilityChange() {
    syncMemoryPauseUi();
  }

  doc.addEventListener("visibilitychange", handleVisibilityChange);

  const reducedMotionQuery =
    win && typeof win.matchMedia === "function"
      ? win.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  function handleReducedMotionChange(event) {
    const reduced = Boolean(event && event.matches);
    if (reduced) {
      memoryUserPaused = true;
      cancelZoomAnimation();
      if (!state.pinnedZoneId) {
        applyExactDefaultViewBox();
      } else {
        currentViewBox = { ...targetViewBox };
        svg.setAttribute("viewBox", formatViewBox(currentViewBox));
      }
    }
    syncMemoryPauseUi();
  }

  if (reducedMotionQuery) {
    if (typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", handleReducedMotionChange);
    } else if (typeof reducedMotionQuery.addListener === "function") {
      reducedMotionQuery.addListener(handleReducedMotionChange);
    }
  }

  let observer = null;
  if (win && typeof win.IntersectionObserver === "function") {
    observer = new win.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === memoryEl) {
            memoryInViewport = entry.isIntersecting;
            syncMemoryPauseUi();
          }
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(memoryEl);
  }

  renderCarouselChips(state.mode);
  renderMemoryEvents(null);

  function update(activeZone) {
    const pinnedChanged = (state.pinnedZoneId || null) !== lastPinnedId;
    syncCarouselState(activeZone || null, pinnedChanged);
    syncPinnedZoom();
    renderMemoryEvents(activeZone || null);
  }

  function destroy() {
    cancelZoomAnimation();
    clearAutoplayTimer();
    applyExactDefaultViewBox();

    if (observer) {
      observer.disconnect();
      observer = null;
    }

    doc.removeEventListener("visibilitychange", handleVisibilityChange);

    if (reducedMotionQuery) {
      if (typeof reducedMotionQuery.removeEventListener === "function") {
        reducedMotionQuery.removeEventListener("change", handleReducedMotionChange);
      } else if (typeof reducedMotionQuery.removeListener === "function") {
        reducedMotionQuery.removeListener(handleReducedMotionChange);
      }
    }

    carouselEl.removeEventListener("click", handleCarouselClick);
    carouselEl.removeEventListener("keydown", handleCarouselKeydown);

    prevBtn.removeEventListener("click", handlePrevClick);
    nextBtn.removeEventListener("click", handleNextClick);
    pauseBtn.removeEventListener("click", handlePauseClick);
    memoryEl.removeEventListener("pointerenter", handleMemoryPointerEnter);
    memoryEl.removeEventListener("pointerleave", handleMemoryPointerLeave);
    memoryEl.removeEventListener("focusin", handleMemoryFocusIn);
    memoryEl.removeEventListener("focusout", handleMemoryFocusOut);
    trackEl.removeEventListener("pointerdown", handleTrackPointerDown);
    trackEl.removeEventListener("pointerup", handleTrackPointerUp);
    trackEl.removeEventListener("pointercancel", handleTrackPointerUp);

    if (ui.detail && ui.detail.root && detailsEl.parentNode === ui.detail.root) {
      for (const node of movedDetailNodes) {
        ui.detail.root.appendChild(node);
      }
      detailsEl.remove();
    }

    carouselEl.remove();
    memoryEl.remove();
    chipMap.clear();
    currentCards = [];
  }

  return { update, destroy };
}
