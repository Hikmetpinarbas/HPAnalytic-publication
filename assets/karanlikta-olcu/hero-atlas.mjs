import {attachMemory} from "./hero-memory.mjs";
/* HPAnalytic Sahanın Dili */
const SVG_NS = "http://www.w3.org/2000/svg";
const PITCH_LENGTH = 105;
const PITCH_WIDTH = 68;
const VIEWBOX_BOUNDS = { x: -6, y: -7, w: 120, h: 85 };
const MIN_CIRCLE_HIT_RADIUS = 3.6;

const INITIALIZED_FIGURES = new WeakSet();
let moduleInitialized = false;

const DEFAULT_WARNING =
  "Bu atlas öğretim ve taktik şemasıdır; canlı maç verisi veya gerçek oyuncu takibi değildir.";

const DEFAULT_IDLE_COPY = {
  kicker: "105×68 m · ÖĞRETİM VE TAKTİK ŞEMASI",
  title: "Sahayı keşfet",
  definition:
    "Standart 105×68 metre koordinat düzlemi üzerinde katman seçerek saha bölgelerini, taktik koridorları ve resmi çizgi alanlarını inceleyin.",
  importance:
    "Saha üzerindeki bir bölgeye dokunun, tıklayın, imleçle yaklaşın veya aşağıdaki listeden seçerek tek ışık altında odaklanın.",
  hint: "Bölgeleri saha üzerinden seçin veya listeden açın; Esc ile temizleyin."
};

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function normalizeUrl(rawUrl) {
  if (!isNonEmptyString(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function validateDimensions(dimensions) {
  if (!dimensions) return false;
  if (typeof dimensions === "string") {
    return /105\s*[x×]\s*68/i.test(dimensions);
  }
  if (typeof dimensions === "object") {
    if (dimensions.width === PITCH_LENGTH && dimensions.height === PITCH_WIDTH) return true;
    const len =
      dimensions.length ??
      dimensions.lengthM ??
      dimensions.w ??
      dimensions.widthM ??
      dimensions.x;
    const wid =
      dimensions.width ??
      dimensions.height ??
      dimensions.h ??
      dimensions.y;
    if (isFiniteNumber(len) && isFiniteNumber(wid)) {
      return len === PITCH_LENGTH && wid === PITCH_WIDTH;
    }
  }
  return false;
}

function validateShape(shape) {
  if (!shape || typeof shape !== "object") return null;

  if (shape.kind === "rect") {
    const { x, y, w, h } = shape;
    if (
      !isFiniteNumber(x) ||
      !isFiniteNumber(y) ||
      !isFiniteNumber(w) ||
      !isFiniteNumber(h)
    ) {
      return null;
    }
    if (w <= 0 || h <= 0) return null;
    if (
      x < VIEWBOX_BOUNDS.x ||
      y < VIEWBOX_BOUNDS.y ||
      x + w > VIEWBOX_BOUNDS.x + VIEWBOX_BOUNDS.w ||
      y + h > VIEWBOX_BOUNDS.y + VIEWBOX_BOUNDS.h
    ) {
      return null;
    }
    return { kind: "rect", x, y, w, h, expandedHit: false };
  }

  if (shape.kind === "circle") {
    const { cx, cy, r } = shape;
    if (!isFiniteNumber(cx) || !isFiniteNumber(cy) || !isFiniteNumber(r)) {
      return null;
    }
    if (r <= 0 || r > 40) return null;
    if (
      cx < VIEWBOX_BOUNDS.x ||
      cx > VIEWBOX_BOUNDS.x + VIEWBOX_BOUNDS.w ||
      cy < VIEWBOX_BOUNDS.y ||
      cy > VIEWBOX_BOUNDS.y + VIEWBOX_BOUNDS.h
    ) {
      return null;
    }
    const hitR = isFiniteNumber(shape.hitR) && shape.hitR >= r
      ? Math.min(shape.hitR, 40)
      : Math.max(r, MIN_CIRCLE_HIT_RADIUS);
    return {
      kind: "circle",
      cx,
      cy,
      r,
      hitR,
      expandedHit: hitR > r + 0.01
    };
  }

  return null;
}

function parseAndValidateAtlasData(scriptEl) {
  if (!scriptEl || !isNonEmptyString(scriptEl.textContent)) return null;

  let raw;
  try {
    raw = JSON.parse(scriptEl.textContent);
  } catch {
    return null;
  }

  if (!raw || typeof raw !== "object") return null;
  if (!isNonEmptyString(raw.schema)) return null;
  if (!validateDimensions(raw.dimensions)) return null;
  if (!Array.isArray(raw.layers) || raw.layers.length === 0) return null;
  if (!Array.isArray(raw.zones) || raw.zones.length === 0) return null;

  const layers = [];
  const layerMap = new Map();
  for (const layer of raw.layers) {
    if (!layer || !isNonEmptyString(layer.id) || !isNonEmptyString(layer.title)) {
      continue;
    }
    const id = layer.id.trim();
    if (layerMap.has(id)) continue;
    const normalizedLayer = {
      id,
      title: layer.title.trim()
    };
    layers.push(normalizedLayer);
    layerMap.set(id, normalizedLayer);
  }

  if (layers.length === 0) return null;

  const sourceMap = new Map();
  if (raw.sources && typeof raw.sources === "object") {
    for (const [key, entry] of Object.entries(raw.sources)) {
      if (!entry || typeof entry !== "object") continue;
      const url = normalizeUrl(entry.url);
      if (!url || !isNonEmptyString(entry.label)) continue;
      sourceMap.set(key, {
        key,
        label: entry.label.trim(),
        url
      });
    }
  }

  const zones = [];
  const zoneMap = new Map();
  const zonesByMode = new Map();
  for (const layer of layers) {
    zonesByMode.set(layer.id, []);
  }

  for (const zone of raw.zones) {
    if (!zone || typeof zone !== "object") continue;
    if (
      !isNonEmptyString(zone.id) ||
      !isNonEmptyString(zone.mode) ||
      !isNonEmptyString(zone.title)
    ) {
      continue;
    }
    const id = zone.id.trim();
    const mode = zone.mode.trim();
    if (zoneMap.has(id) || !layerMap.has(mode)) continue;

    const shape = validateShape(zone.shape);
    if (!shape) continue;

    const resolvedSources = [];
    if (Array.isArray(zone.sources)) {
      for (const srcItem of zone.sources) {
        if (typeof srcItem === "string" && sourceMap.has(srcItem)) {
          resolvedSources.push(sourceMap.get(srcItem));
        } else if (srcItem && typeof srcItem === "object") {
          const safeUrl = normalizeUrl(srcItem.url);
          if (safeUrl && isNonEmptyString(srcItem.label)) {
            resolvedSources.push({
              key: safeUrl,
              label: srcItem.label.trim(),
              url: safeUrl
            });
          }
        }
      }
    }

    const normalizedZone = {
      id,
      mode,
      title: zone.title.trim(),
      definition: isNonEmptyString(zone.definition) ? zone.definition.trim() : "",
      importance: isNonEmptyString(zone.importance) ? zone.importance.trim() : "",
      roles: zone.roles ?? null,
      examples: Array.isArray(zone.examples) ? zone.examples : [],
      examplesNote: isNonEmptyString(zone.examplesNote)
        ? zone.examplesNote.trim()
        : "",
      sources: resolvedSources,
      shape
    };

    zones.push(normalizedZone);
    zoneMap.set(id, normalizedZone);
    zonesByMode.get(mode).push(normalizedZone);
  }

  if (zones.length === 0) return null;

  return {
    schema: raw.schema.trim(),
    title: isNonEmptyString(raw.title) ? raw.title.trim() : "Sahanın Dili",
    dataClass: isNonEmptyString(raw.dataClass) ? raw.dataClass.trim() : "",
    warning: isNonEmptyString(raw.warning) ? raw.warning.trim() : DEFAULT_WARNING,
    layers,
    layerMap,
    sources: sourceMap,
    zones,
    zoneMap,
    zonesByMode
  };
}

function createHtml(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function createSvg(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value !== null && value !== undefined) {
      el.setAttribute(key, String(value));
    }
  }
  return el;
}

function createShapeSvgElement(shape, attrs = {}, useHitRadius = false) {
  if (shape.kind === "rect") {
    return createSvg("rect", {
      x: shape.x,
      y: shape.y,
      width: shape.w,
      height: shape.h,
      ...attrs
    });
  }
  return createSvg("circle", {
    cx: shape.cx,
    cy: shape.cy,
    r: useHitRadius ? shape.hitR : shape.r,
    ...attrs
  });
}

function clearNode(node) {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

function renderRoles(container, roles) {
  clearNode(container);
  if (!roles) {
    container.hidden = true;
    return;
  }

  const heading = createHtml("p", "hpa-atlas-subhead", "Diziliş ve roller");

  if (isNonEmptyString(roles)) {
    container.hidden = false;
    container.appendChild(heading);
    container.appendChild(createHtml("p", "hpa-atlas-roles-text", roles.trim()));
    return;
  }

  const list = createHtml("ul", "hpa-atlas-roles-list");
  let count = 0;

  if (Array.isArray(roles)) {
    for (const item of roles) {
      if (isNonEmptyString(item)) {
        list.appendChild(createHtml("li", "hpa-atlas-role-item", item.trim()));
        count += 1;
      } else if (item && typeof item === "object") {
        const label = item.formation ?? item.label ?? item.name ?? "";
        const text = item.role ?? item.text ?? item.description ?? "";
        if (isNonEmptyString(label) || isNonEmptyString(text)) {
          const li = createHtml("li", "hpa-atlas-role-item");
          if (isNonEmptyString(label)) {
            li.appendChild(createHtml("strong", "hpa-atlas-role-key", `${label.trim()}: `));
          }
          if (isNonEmptyString(text)) {
            li.appendChild(document.createTextNode(text.trim()));
          }
          list.appendChild(li);
          count += 1;
        }
      }
    }
  } else if (typeof roles === "object") {
    for (const [formation, roleText] of Object.entries(roles)) {
      if (!isNonEmptyString(formation) || !isNonEmptyString(roleText)) continue;
      const li = createHtml("li", "hpa-atlas-role-item");
      li.appendChild(createHtml("strong", "hpa-atlas-role-key", `${formation.trim()}: `));
      li.appendChild(document.createTextNode(roleText.trim()));
      list.appendChild(li);
      count += 1;
    }
  }

  if (count === 0) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  container.appendChild(heading);
  container.appendChild(list);
}

function renderExamples(container, examples, examplesNote) {
  clearNode(container);
  const items = [];

  if (Array.isArray(examples)) {
    for (const ex of examples) {
      if (isNonEmptyString(ex)) {
        items.push({ primary: ex.trim(), secondary: "" });
      } else if (ex && typeof ex === "object") {
        const primary = ex.name ?? ex.player ?? ex.team ?? ex.title ?? "";
        const secondary = ex.note ?? ex.context ?? ex.role ?? ex.era ?? "";
        if (isNonEmptyString(primary)) {
          items.push({
            primary: primary.trim(),
            secondary: isNonEmptyString(secondary) ? secondary.trim() : ""
          });
        }
      }
    }
  }

  if (items.length === 0 && !isNonEmptyString(examplesNote)) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  container.appendChild(createHtml("p", "hpa-atlas-subhead", "Tarihsel ve taktik örnekler"));

  if (items.length > 0) {
    const list = createHtml("ul", "hpa-atlas-examples-list");
    for (const item of items) {
      const li = createHtml("li", "hpa-atlas-example-item");
      li.appendChild(createHtml("span", "hpa-atlas-example-name", item.primary));
      if (item.secondary) {
        li.appendChild(document.createTextNode(` — ${item.secondary}`));
      }
      list.appendChild(li);
    }
    container.appendChild(list);
  }

  if (isNonEmptyString(examplesNote)) {
    container.appendChild(createHtml("p", "hpa-atlas-examples-note", examplesNote.trim()));
  }
}

function renderSources(container, sources) {
  clearNode(container);
  if (!Array.isArray(sources) || sources.length === 0) {
    container.hidden = true;
    return;
  }

  const seen = new Set();
  const valid = [];
  for (const src of sources) {
    if (!src || !isNonEmptyString(src.label) || !isNonEmptyString(src.url)) continue;
    const safeUrl = normalizeUrl(src.url);
    if (!safeUrl || seen.has(safeUrl)) continue;
    seen.add(safeUrl);
    valid.push({ label: src.label, url: safeUrl });
  }

  if (valid.length === 0) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  container.appendChild(createHtml("p", "hpa-atlas-subhead", "Kaynaklar"));

  const list = createHtml("ul", "hpa-atlas-sources-list");
  for (const src of valid) {
    const li = createHtml("li", "hpa-atlas-source-item");
    const link = createHtml("a", "hpa-atlas-source-link", src.label);
    link.setAttribute("href", src.url);
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
    li.appendChild(link);
    list.appendChild(li);
  }
  container.appendChild(list);
}

function buildTickerString(atlasData, activeZone, activeModeId) {
  const layer = atlasData.layerMap.get(activeModeId);
  const layerTitle = layer ? layer.title : "";

  if (!activeZone) {
    const parts = [
      "SAHANIN DİLİ · 105×68 m TAKTİK ATLAS",
      layerTitle ? `Aktif katman: ${layerTitle}` : "",
      `${atlasData.zones.length} bölge · Öğretim ve taktik şeması (canlı oyuncu takibi değildir)`
    ].filter(Boolean);
    return `${parts.join("  •  ")}  •  `;
  }

  const zoneLayer = atlasData.layerMap.get(activeZone.mode);
  const parts = [
    activeZone.title.toLocaleUpperCase("tr-TR"),
    activeZone.examples.filter(x=>typeof x==="string").join(" · "),
    typeof activeZone.roles === "string" ? activeZone.roles : ""
  ].filter(Boolean);

  return `${parts.join("  •  ")}  •  `;
}

function buildUiMarkup(atlasData) {
  const section = createHtml("section", "hpa-atlas");
  section.setAttribute("aria-label", "Sahanın Dili");

  const head = createHtml("div", "hpa-atlas-head");
  head.appendChild(createHtml("p", "hpa-atlas-kicker", "SAHANIN DİLİ · TAKTİK ATLAS"));
  head.appendChild(createHtml("p", "hpa-atlas-hint", DEFAULT_IDLE_COPY.hint));
  section.appendChild(head);

  const modesWrap = createHtml("div", "hpa-atlas-modes");
  modesWrap.setAttribute("role", "group");
  modesWrap.setAttribute("aria-label", "Atlas katmanları");

  const modeButtons = new Map();
  atlasData.layers.forEach((layer, idx) => {
    const btn = createHtml("button", "hpa-atlas-mode", layer.title);
    btn.type = "button";
    btn.dataset.mode = layer.id;
    btn.setAttribute("aria-pressed", idx === 0 ? "true" : "false");
    modesWrap.appendChild(btn);
    modeButtons.set(layer.id, btn);
  });
  section.appendChild(modesWrap);

  const controls = createHtml("div", "hpa-atlas-controls");
  const label = createHtml("label", "hpa-atlas-label", "Bölge seç");
  label.setAttribute("for", "hpa-atlas-zone");

  const select = createHtml("select", "hpa-atlas-select");
  select.id = "hpa-atlas-zone";

  const placeholderOption = document.createElement("option");
  placeholderOption.value = "";
  placeholderOption.textContent = `Tüm bölgeler (${atlasData.zones.length}) — seçiniz`;
  select.appendChild(placeholderOption);

  for (const layer of atlasData.layers) {
    const groupZones = atlasData.zonesByMode.get(layer.id) || [];
    if (groupZones.length === 0) continue;
    const optgroup = document.createElement("optgroup");
    optgroup.label = layer.title;
    for (const zone of groupZones) {
      const option = document.createElement("option");
      option.value = zone.id;
      option.textContent = zone.title;
      optgroup.appendChild(option);
    }
    select.appendChild(optgroup);
  }

  const resetBtn = createHtml("button", "hpa-atlas-reset", "Temizle");
  resetBtn.type = "button";

  controls.appendChild(label);
  controls.appendChild(select);
  controls.appendChild(resetBtn);
  section.appendChild(controls);

  const detail = createHtml("div", "hpa-atlas-detail");
  detail.setAttribute("aria-live", "polite");

  const detailKicker = createHtml("p", "hpa-atlas-kicker");
  const detailTitle = createHtml("h2", "hpa-atlas-title");
  const detailDefinition = createHtml("p", "hpa-atlas-definition");
  const detailImportance = createHtml("p", "hpa-atlas-importance");
  const detailRoles = createHtml("div", "hpa-atlas-roles");
  const detailExamples = createHtml("div", "hpa-atlas-examples");
  const detailCaveat = createHtml("p", "hpa-atlas-caveat");
  const detailSources = createHtml("div", "hpa-atlas-sources");

  detail.appendChild(detailKicker);
  detail.appendChild(detailTitle);
  detail.appendChild(detailDefinition);
  detail.appendChild(detailImportance);
  detail.appendChild(detailRoles);
  detail.appendChild(detailExamples);
  detail.appendChild(detailCaveat);
  detail.appendChild(detailSources);
  section.appendChild(detail);

  const ticker = createHtml("div", "hpa-atlas-ticker");
  const pauseBtn = createHtml("button", "hpa-atlas-pause", "Duraklat");
  pauseBtn.type = "button";
  pauseBtn.setAttribute("aria-pressed", "false");

  const track = createHtml("div", "hpa-atlas-track");
  const tickerPrimary = createHtml("span", "hpa-atlas-ticker-text");
  const tickerDuplicate = createHtml("span", "hpa-atlas-ticker-text");
  tickerDuplicate.setAttribute("aria-hidden", "true");

  track.appendChild(tickerPrimary);
  track.appendChild(tickerDuplicate);
  ticker.appendChild(pauseBtn);
  ticker.appendChild(track);
  section.appendChild(ticker);

  return {
    section,
    modeButtons,
    select,
    resetBtn,
    detail: {
      root: detail,
      kicker: detailKicker,
      title: detailTitle,
      definition: detailDefinition,
      importance: detailImportance,
      roles: detailRoles,
      examples: detailExamples,
      caveat: detailCaveat,
      sources: detailSources
    },
    ticker: {
      root: ticker,
      pauseBtn,
      track,
      primary: tickerPrimary,
      duplicate: tickerDuplicate
    }
  };
}

function buildSvgLayers(svg) {
  const clipId = "hpa-atlas-viewbox-clip";
  const maskId = "hpa-atlas-shade-mask";
  const pitchClipId = "hpa-atlas-pitch-clip";

  const rootGroup = createSvg("g", {
    class: "hpa-atlas-layers",
    "clip-path": `url(#${clipId})`
  });

  const defs = createSvg("defs", { class: "hpa-atlas-defs" });

  const clipPath = createSvg("clipPath", {
    id: clipId,
    clipPathUnits: "userSpaceOnUse"
  });
  clipPath.appendChild(
    createSvg("rect", {
      x: VIEWBOX_BOUNDS.x,
      y: VIEWBOX_BOUNDS.y,
      width: VIEWBOX_BOUNDS.w,
      height: VIEWBOX_BOUNDS.h
    })
  );
  defs.appendChild(clipPath);
  const pitchClip=createSvg("clipPath",{id:pitchClipId,clipPathUnits:"userSpaceOnUse"});
  pitchClip.appendChild(createSvg("rect",{x:0,y:0,width:PITCH_LENGTH,height:PITCH_WIDTH}));
  defs.appendChild(pitchClip);

  const mask = createSvg("mask", {
    id: maskId,
    maskUnits: "userSpaceOnUse",
    x: 0,
    y: 0,
    width: PITCH_LENGTH,
    height: PITCH_WIDTH
  });
  const maskBackdrop = createSvg("rect", {
    x: 0,
    y: 0,
    width: PITCH_LENGTH,
    height: PITCH_WIDTH,
    fill: "#ffffff"
  });
  const maskCutoutGroup = createSvg("g", { class: "hpa-atlas-mask-cutout" });
  mask.appendChild(maskBackdrop);
  mask.appendChild(maskCutoutGroup);
  defs.appendChild(mask);

  const guidesGroup = createSvg("g", {
    class: "hpa-atlas-guides",
    "pointer-events": "none",
    "aria-hidden": "true"
  });

  const shadeRect = createSvg("rect", {
    class: "hpa-atlas-shade",
    x: 0,
    y: 0,
    width: PITCH_LENGTH,
    height: PITCH_WIDTH,
    mask: `url(#${maskId})`,
    "pointer-events": "none",
    "aria-hidden": "true"
  });

  const highlightGroup = createSvg("g", {
    class: "hpa-atlas-highlight-layer",
    "clip-path": `url(#${pitchClipId})`,
    "pointer-events": "none",
    "aria-hidden": "true"
  });

  const targetsGroup = createSvg("g", {
    class: "hpa-atlas-targets"
  });

  rootGroup.appendChild(defs);
  rootGroup.appendChild(guidesGroup);
  rootGroup.appendChild(shadeRect);
  rootGroup.appendChild(highlightGroup);
  rootGroup.appendChild(targetsGroup);

  svg.appendChild(rootGroup);

  return {
    rootGroup,
    maskCutoutGroup,
    guidesGroup,
    shadeRect,
    highlightGroup,
    targetsGroup
  };
}

export function initPitchAtlas() {
  const figure = document.querySelector("#kapak .kapak-saha");
  if (!figure) return false;
  if (INITIALIZED_FIGURES.has(figure) || figure.dataset.hpaAtlasInit === "1") {
    return false;
  }

  const svg = figure.querySelector("svg.saha");
  const dataScript = document.getElementById("hpa-pitch-atlas-data");
  if (!svg || !dataScript) return false;

  const atlasData = parseAndValidateAtlasData(dataScript);
  if (!atlasData) return false;

  INITIALIZED_FIGURES.add(figure);
  figure.dataset.hpaAtlasInit = "1";

  const svgLayers = buildSvgLayers(svg);
  const ui = buildUiMarkup(atlasData);

  const existingFigcaption = figure.querySelector("figcaption");
  if (existingFigcaption && existingFigcaption.parentNode === figure) {
    existingFigcaption.insertAdjacentElement("afterend", ui.section);
  } else {
    figure.appendChild(ui.section);
  }

  const reducedMotionQuery =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  const state = {
    mode: atlasData.layers[0].id,
    pinnedZoneId: null,
    hoveredZoneId: null,
    engaged: false,
    userPaused: Boolean(reducedMotionQuery && reducedMotionQuery.matches),
    reducedMotion: Boolean(reducedMotionQuery && reducedMotionQuery.matches),
    inViewport: true,
    documentHidden: Boolean(document.hidden),
    hitElements: new Map(),
    lastActiveZoneId: null
  };

  function getActiveZone() {
    const id = state.hoveredZoneId || state.pinnedZoneId;
    return id ? atlasData.zoneMap.get(id) || null : null;
  }

  function syncTickerPauseState() {
    const effectivePaused =
      state.userPaused ||
      state.reducedMotion ||
      state.documentHidden ||
      !state.inViewport;

    ui.ticker.root.classList.toggle("is-paused", effectivePaused);
    ui.ticker.root.dataset.paused = effectivePaused ? "true" : "false";
    ui.ticker.pauseBtn.setAttribute(
      "aria-pressed",
      state.userPaused ? "true" : "false"
    );
    ui.ticker.pauseBtn.textContent = state.userPaused ? "Devam et" : "Duraklat";
  }

  function updateTickerText(activeZone) {
    const text = buildTickerString(atlasData, activeZone, state.mode);
    if (ui.ticker.primary.textContent !== text) {
      ui.ticker.primary.textContent = text;
      ui.ticker.duplicate.textContent = text;
    }
  }

  function updateDetailPanel(activeZone) {
    const d = ui.detail;

    if (!activeZone) {
      d.kicker.textContent = DEFAULT_IDLE_COPY.kicker;
      d.title.textContent = DEFAULT_IDLE_COPY.title;
      d.definition.textContent = DEFAULT_IDLE_COPY.definition;
      d.importance.textContent = DEFAULT_IDLE_COPY.importance;
      renderRoles(d.roles, null);
      renderExamples(d.examples, [], "");
      d.caveat.textContent = atlasData.warning;
      renderSources(d.sources, ["IFAB","FIFA5","THIRDS"].map(k=>atlasData.sources.get(k)).filter(Boolean));
      return;
    }

    const layer = atlasData.layerMap.get(activeZone.mode);
    const modeLabel = layer ? layer.title : activeZone.mode;
    const statusLabel = state.pinnedZoneId === activeZone.id ? "Sabitlendi" : "Önizleme";
    d.kicker.textContent = `${modeLabel} · ${statusLabel}`;
    d.title.textContent = activeZone.title;
    d.definition.textContent = activeZone.definition;
    d.importance.textContent = activeZone.importance;

    renderRoles(d.roles, activeZone.roles);
    renderExamples(d.examples, activeZone.examples, activeZone.examplesNote);

    const caveatParts = [atlasData.warning];
    if (activeZone.shape.kind === "circle" && activeZone.shape.expandedHit) {
      caveatParts.push(
        "Dokunma ve tıklama kolaylığı için etkileşim alanı resmi yarıçaptan biraz daha geniştir; aydınlatılan şekil gerçek saha geometrisini gösterir."
      );
    }
    d.caveat.textContent = caveatParts.join(" ");

    renderSources(d.sources, activeZone.sources);
  }

  function updateSvgHighlight(activeZone, pulse = false) {
    clearNode(svgLayers.maskCutoutGroup);
    clearNode(svgLayers.highlightGroup);

    const isActive = Boolean(activeZone);
    figure.classList.toggle("hpa-atlas-active", isActive);
    ui.section.classList.toggle("hpa-atlas-active", isActive);
    svgLayers.rootGroup.classList.toggle("hpa-atlas-active", isActive);

    if (isActive) {
      figure.dataset.atlasActive = "true";
      figure.dataset.atlasZone = activeZone.id;
      figure.dataset.atlasState = state.pinnedZoneId === activeZone.id ? "pinned" : "preview";
      ui.section.dataset.atlasActive = "true";
      ui.section.dataset.atlasZone = activeZone.id;
    } else {
      delete figure.dataset.atlasActive;
      delete figure.dataset.atlasZone;
      delete figure.dataset.atlasState;
      delete ui.section.dataset.atlasActive;
      delete ui.section.dataset.atlasZone;
    }

    if (state.pinnedZoneId) {
      figure.dataset.atlasPinned = "true";
      ui.section.dataset.atlasPinned = "true";
    } else {
      delete figure.dataset.atlasPinned;
      delete ui.section.dataset.atlasPinned;
    }

    if (state.engaged) {
      figure.dataset.atlasEngaged = "true";
      ui.section.dataset.atlasEngaged = "true";
    }

    svgLayers.shadeRect.style.display = isActive ? "" : "none";

    if (activeZone) {
      const cutout = createShapeSvgElement(activeZone.shape, {
        fill: "#000000"
      });
      svgLayers.maskCutoutGroup.appendChild(cutout);

      const highlightClasses = ["hpa-atlas-highlight"];
      if (state.pinnedZoneId === activeZone.id) {
        highlightClasses.push("hpa-atlas-highlight-pinned", "is-pinned");
      }
      if (pulse && !state.reducedMotion) {
        highlightClasses.push("hpa-atlas-pulse");
      }

      const highlightEl = createShapeSvgElement(activeZone.shape, {
        class: highlightClasses.join(" "),
        "pointer-events": "none"
      });
      svgLayers.highlightGroup.appendChild(highlightEl);
    }

    for (const [zoneId, hitEl] of svgLayers.hitElementsMap || state.hitElements) {
      const isHitActive = Boolean(activeZone && activeZone.id === zoneId);
      const isHitPinned = state.pinnedZoneId === zoneId;
      hitEl.classList.toggle("is-active", isHitActive);
      hitEl.classList.toggle("is-pinned", isHitPinned);
      hitEl.setAttribute("aria-pressed", isHitPinned ? "true" : "false");
    }
  }

  function renderActiveState(options = {}) {
    const activeZone = getActiveZone();
    const changed = (activeZone ? activeZone.id : null) !== state.lastActiveZoneId;
    state.lastActiveZoneId = activeZone ? activeZone.id : null;

    updateSvgHighlight(activeZone, Boolean(options.pulse && changed));
    updateDetailPanel(activeZone);
    updateTickerText(activeZone);

    ui.select.value = state.pinnedZoneId || "";
    ui.resetBtn.disabled = !state.pinnedZoneId && !state.hoveredZoneId;
    memory?.update(activeZone);
  }

  function renderModeGeometry() {
    clearNode(svgLayers.guidesGroup);
    clearNode(svgLayers.targetsGroup);
    state.hitElements.clear();

    figure.dataset.atlasMode = state.mode;
    ui.section.dataset.atlasMode = state.mode;

    for (const [modeId, btn] of ui.modeButtons) {
      btn.setAttribute("aria-pressed", modeId === state.mode ? "true" : "false");
    }

    const layer = atlasData.layerMap.get(state.mode);
    const layerTitle = layer ? layer.title : state.mode;
    const modeZones = atlasData.zonesByMode.get(state.mode) || [];

    for (const zone of modeZones) {
      const guideEl = createShapeSvgElement(zone.shape, {
        class: "hpa-atlas-guide",
        "data-zone": zone.id,
        "pointer-events": "none"
      });
      svgLayers.guidesGroup.appendChild(guideEl);

      const hitEl = createShapeSvgElement(
        zone.shape,
        {
          class: "hpa-atlas-hit",
          fill: "transparent",
          "data-zone": zone.id,
          "data-mode": zone.mode,
          role: "button",
          tabindex: "0",
          "aria-label": `${zone.title} — ${layerTitle}`,
          "aria-pressed": state.pinnedZoneId === zone.id ? "true" : "false"
        },
        true
      );

      hitEl.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch") return;
        state.engaged = true;
        state.hoveredZoneId = zone.id;
        renderActiveState();
      });

      hitEl.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "touch") return;
        if (state.hoveredZoneId === zone.id) {
          state.hoveredZoneId = null;
          renderActiveState();
        }
      });

      hitEl.addEventListener("focus", () => {
        state.engaged = true;
        state.hoveredZoneId = zone.id;
        renderActiveState();
      });

      hitEl.addEventListener("blur", () => {
        if (state.hoveredZoneId === zone.id) {
          state.hoveredZoneId = null;
          renderActiveState();
        }
      });

      hitEl.addEventListener("click", (event) => {
        event.preventDefault();
        state.engaged = true;
        state.hoveredZoneId = null;
        state.pinnedZoneId = state.pinnedZoneId === zone.id ? null : zone.id;
        renderActiveState({ pulse: Boolean(state.pinnedZoneId) });
      });

      hitEl.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          state.engaged = true;
          state.hoveredZoneId = null;
          state.pinnedZoneId = state.pinnedZoneId === zone.id ? null : zone.id;
          renderActiveState({ pulse: Boolean(state.pinnedZoneId) });
        } else if (event.key === "Escape") {
          event.preventDefault();
          clearSelection();
        }
      });

      svgLayers.targetsGroup.appendChild(hitEl);
      state.hitElements.set(zone.id, hitEl);
    }
  }

  function setMode(nextModeId, preservePinned = false) {
    if (!atlasData.layerMap.has(nextModeId)) return;
    if (state.mode === nextModeId) return;

    state.engaged = true;
    state.mode = nextModeId;
    state.hoveredZoneId = null;

    if (!preservePinned) {
      const pinned = state.pinnedZoneId
        ? atlasData.zoneMap.get(state.pinnedZoneId)
        : null;
      if (pinned && pinned.mode !== nextModeId) {
        state.pinnedZoneId = null;
      }
    }

    renderModeGeometry();
    renderActiveState();
  }

  function clearSelection() {
    if (!state.pinnedZoneId && !state.hoveredZoneId) return;
    state.pinnedZoneId = null;
    state.hoveredZoneId = null;
    renderActiveState();
  }

  for (const [modeId, btn] of ui.modeButtons) {
    btn.addEventListener("click", () => {
      setMode(modeId, false);
    });
  }

  ui.select.addEventListener("change", () => {
    const selectedId = ui.select.value;
    state.engaged = true;
    state.hoveredZoneId = null;

    if (!selectedId) {
      state.pinnedZoneId = null;
      renderActiveState();
      return;
    }

    const zone = atlasData.zoneMap.get(selectedId);
    if (!zone) return;

    if (zone.mode !== state.mode) {
      state.mode = zone.mode;
      renderModeGeometry();
    }

    state.pinnedZoneId = zone.id;
    renderActiveState({ pulse: true });
  });

  ui.resetBtn.addEventListener("click", () => {
    state.engaged = true;
    clearSelection();
  });

  ui.ticker.pauseBtn.addEventListener("click", () => {
    state.userPaused = !state.userPaused;
    syncTickerPauseState();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (
      state.pinnedZoneId ||
      state.hoveredZoneId ||
      figure.contains(document.activeElement)
    ) {
      clearSelection();
    }
  });

  document.addEventListener("visibilitychange", () => {
    state.documentHidden = Boolean(document.hidden);
    syncTickerPauseState();
  });

  if (reducedMotionQuery) {
    const handleReducedMotion = (event) => {
      state.reducedMotion = Boolean(event.matches);
      if (state.reducedMotion) {
        state.userPaused = true;
      }
      syncTickerPauseState();
    };
    if (typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", handleReducedMotion);
    } else if (typeof reducedMotionQuery.addListener === "function") {
      reducedMotionQuery.addListener(handleReducedMotion);
    }
  }

  if (typeof IntersectionObserver === "function") {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === figure) {
            state.inViewport = entry.isIntersecting;
            syncTickerPauseState();
          }
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(figure);
  }

  const memory = attachMemory({figure,svg,ui,atlasData,state,onSelect(id){
    ui.select.value=id;
    ui.select.dispatchEvent(new Event("change",{bubbles:true}));
  }});
  renderModeGeometry();
  renderActiveState();
  syncTickerPauseState();
  return true;
}

function bootstrap() {
  if (moduleInitialized) return;
  moduleInitialized = true;
  initPitchAtlas();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }
}
