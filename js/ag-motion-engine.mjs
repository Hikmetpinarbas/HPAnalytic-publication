/* ANTIGRAVITY_SHELL — Single RAF scheduler, 3-layer spatial stage (with WebGL fallback),
   smart header, modal inert/focus restoration, and editorial reveal.
   Native scroll is single authority. No new global state bus.
   Patched for Vitruvius 050 MOTION_CONTRACT v1.0:
   - scheduleOnce() routes one-shot scroll/pointer updates through the single RAF loop
   - accurate initial offscreen visibility check on register()
   - webglcontextrestored re-registers spatial-atmosphere cleanly
   - read-only window.__AG_SCHEDULER__ bridge for familyAdapter / review scripts */

const reduceMotion = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false, addEventListener() {} };
const abortController = new AbortController();
const { signal } = abortController;

function isElementInViewport(el) {
  if (!el || typeof el.getBoundingClientRect !== 'function') return true;
  const r = el.getBoundingClientRect();
  const vh = globalThis.innerHeight || 900;
  const vw = globalThis.innerWidth || 1440;
  return r.bottom >= 0 && r.top <= vh && r.right >= 0 && r.left <= vw;
}

/** Single centralized RAF scheduler across the shell */
export class AGMotionScheduler {
  constructor() {
    this.tasks = new Map();
    this.oneShots = new Map();
    this.rafId = null;
    this.lastTime = 0;
    this.frameCount = 0;
    this.slowFrames = 0;
    this.pausedByVisibility = typeof document !== 'undefined' ? document.hidden : false;
    this.pausedByMotion = Boolean(reduceMotion.matches);
    this.io = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(entries => {
          for (const e of entries) {
            for (const task of this.tasks.values()) {
              if (task.element === e.target) task.visible = e.isIntersecting;
            }
          }
          this.sync();
        }, { threshold: 0.01 })
      : null;

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.pausedByVisibility = document.hidden;
        this.sync();
      }, { signal });
    }

    reduceMotion.addEventListener?.('change', () => {
      this.pausedByMotion = Boolean(reduceMotion.matches);
      this.sync();
    }, { signal });
  }

  get reducedMotion() {
    return this.pausedByMotion;
  }

  isPaused() {
    return this.pausedByVisibility || this.pausedByMotion;
  }

  register(id, fn, { element = null, ignoreReducedMotion = false } = {}) {
    const task = {
      id,
      fn,
      element,
      ignoreReducedMotion: Boolean(ignoreReducedMotion),
      visible: element ? isElementInViewport(element) : true
    };
    this.tasks.set(id, task);
    if (element && this.io) this.io.observe(element);
    this.sync();
    return () => this.unregister(id);
  }

  unregister(id) {
    const task = this.tasks.get(id);
    if (!task) return;
    if (task.element && this.io) this.io.unobserve(task.element);
    this.tasks.delete(id);
    this.sync();
  }

  /** Coalesced one-shot callback on the single RAF loop (e.g. smart header, pointer spotlight) */
  scheduleOnce(id, fn, { allowReducedMotion = false } = {}) {
    if (this.pausedByVisibility) return;
    if (this.pausedByMotion && !allowReducedMotion) {
      try { fn(performance.now(), 0); } catch { /* isolate */ }
      return;
    }
    this.oneShots.set(id, fn);
    this.sync();
  }

  hasActiveTask() {
    if (this.pausedByVisibility) return false;
    if (this.oneShots.size > 0) return true;
    for (const t of this.tasks.values()) {
      if (t.visible && (!this.pausedByMotion || t.ignoreReducedMotion)) return true;
    }
    return false;
  }

  sync() {
    if (this.hasActiveTask()) {
      if (this.rafId === null && typeof requestAnimationFrame === 'function') {
        this.lastTime = performance.now();
        this.rafId = requestAnimationFrame(this.tick);
      }
    } else if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.publishTelemetry();
  }

  tick = (now) => {
    this.rafId = null;
    if (!this.hasActiveTask()) {
      this.publishTelemetry();
      return;
    }
    const dt = Math.min(50, Math.max(0, now - this.lastTime));
    this.lastTime = now;
    this.frameCount++;
    if (dt > 24) this.slowFrames++;

    if (this.oneShots.size > 0) {
      const pending = [...this.oneShots.values()];
      this.oneShots.clear();
      for (const fn of pending) {
        try { fn(now, dt); } catch { /* isolate one-shot errors */ }
      }
    }

    for (const task of this.tasks.values()) {
      if (task.visible && (!this.pausedByMotion || task.ignoreReducedMotion)) {
        try { task.fn(now, dt); } catch { /* isolate task errors */ }
      }
    }
    this.publishTelemetry();
    if (this.hasActiveTask() && this.rafId === null && typeof requestAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  publishTelemetry() {
    try {
      if (typeof window === 'undefined') return;
      window.__AG_MOTION_TELEMETRY__ = Object.freeze({
        activeRafLoops: this.rafId !== null ? 1 : 0,
        registeredTasks: this.tasks.size,
        pendingOneShots: this.oneShots.size,
        visibleTasks: [...this.tasks.values()].filter(t => t.visible).length,
        pausedByVisibility: this.pausedByVisibility,
        pausedByReducedMotion: this.pausedByMotion,
        frameCount: this.frameCount,
        slowFrames: this.slowFrames,
        scrollAuthority: 'native'
      });
    } catch { /* ignore */ }
  }

  destroy() {
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
    this.io?.disconnect();
    this.tasks.clear();
    this.oneShots.clear();
    this.publishTelemetry();
  }
}

export const scheduler = (typeof window !== 'undefined' && window.__AG_SCHEDULER__)
  ? window.__AG_SCHEDULER__
  : new AGMotionScheduler();
try {
  if (typeof window !== 'undefined' && !window.__AG_SCHEDULER__) {
    Object.defineProperty(window, '__AG_SCHEDULER__', {
      value: scheduler,
      writable: false,
      configurable: true
    });
  }
} catch { /* ignore */ }

/** Layer 3 optional WebGL atmospheric shader (Caravaggio directional light field, strictly ILLUSTRATIVE) */
function initSpatialAtmosphere() {
  const stage = document.querySelector('.sv-stage');
  if (!stage) return;

  if (!stage.querySelector('.ag-stage-note')) {
    const note = document.createElement('div');
    note.className = 'ag-stage-note';
    note.textContent = 'ILLUSTRATIVE · Atmosferik ışık katmanı · veri/fizik simülasyonu değildir';
    stage.append(note);
  }

  if (reduceMotion.matches || matchMedia('(pointer: coarse)').matches || navigator.connection?.saveData) {
    stage.dataset.agWebgl = 'fallback';
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'ag-atmosphere-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  let gl = null;
  try {
    gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  } catch { gl = null; }

  if (!gl) {
    stage.dataset.agWebgl = 'fallback';
    canvas.remove();
    return;
  }

  const vsSrc = `attribute vec2 p; varying vec2 v; void main(){ v=p*0.5+0.5; gl_Position=vec4(p,0.0,1.0); }`;
  const fsSrc = `
    precision mediump float;
    varying vec2 v;
    uniform float u_t;
    uniform float u_s;
    void main(){
      vec2 light = vec2(0.78 - u_s * 0.14, 0.86 - u_s * 0.10);
      float d = distance(v, light);
      float beam = smoothstep(0.92, 0.04, d);
      float wave = 0.04 * sin(v.x * 5.0 + u_t * 0.35) * cos(v.y * 4.0 - u_t * 0.25);
      float lime = clamp((beam * 0.14) + wave * beam, 0.0, 0.18);
      float warm = smoothstep(0.65, 0.05, distance(v, vec2(0.16, 0.18))) * 0.05;
      vec3 col = vec3(0.705, 1.0, 0.223) * lime + vec3(1.0, 0.42, 0.208) * warm;
      gl_FragColor = vec4(col, clamp(lime + warm, 0.0, 0.22));
    }
  `;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) {
    stage.dataset.agWebgl = 'fallback';
    canvas.remove();
    return;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    stage.dataset.agWebgl = 'fallback';
    canvas.remove();
    return;
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const locP = gl.getAttribLocation(prog, 'p');
  const locT = gl.getUniformLocation(prog, 'u_t');
  const locS = gl.getUniformLocation(prog, 'u_s');

  let qualityScale = 1.0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * qualityScale;
    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };

  const drawAtmosphere = (now, dt) => {
    if (dt > 24 && qualityScale > 0.5) {
      qualityScale = Math.max(0.5, qualityScale * 0.75);
      resize();
    }
    const maxScroll = Math.max(1, stage.offsetHeight);
    const scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(locP);
    gl.vertexAttribPointer(locP, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(locT, now * 0.001);
    gl.uniform1f(locS, scrollProgress);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  resize();
  stage.dataset.agWebgl = 'active';

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  ro?.observe(stage);

  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    stage.dataset.agWebgl = 'fallback';
    scheduler.unregister('spatial-atmosphere');
  }, { signal });

  // Restored WebGL contexts invalidate old program/buffer/uniform handles.
  // Keep the existing CSS/SVG fallback rather than report an uninitialized GPU scene.
  canvas.addEventListener('webglcontextrestored', () => {
    stage.dataset.agWebgl = 'fallback';
    scheduler.unregister('spatial-atmosphere');
  }, { signal });

  scheduler.register('spatial-atmosphere', drawAtmosphere, { element: stage });

  signal.addEventListener('abort', () => {
    ro?.disconnect();
    scheduler.unregister('spatial-atmosphere');
  });
}

/** Smart compact header (>200px hide down, reveal up, always visible on focus/menu) */
function initSmartHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  let lastY = window.scrollY;

  const update = () => {
    const y = window.scrollY;
    const dialogOpen = Boolean(document.getElementById('plan')?.open);
    const focused = header.matches(':focus-within');
    if (dialogOpen || focused || y <= 200) {
      header.dataset.agHidden = 'false';
      header.dataset.agPinned = dialogOpen || focused ? 'true' : 'false';
    } else if (y > lastY + 12) {
      header.dataset.agHidden = 'true';
    } else if (y < lastY - 8) {
      header.dataset.agHidden = 'false';
    }
    lastY = y;
  };

  window.addEventListener('scroll', () => {
    scheduler.scheduleOnce('smart-header', update, { allowReducedMotion: true });
  }, { passive: true, signal });
  update();
}

/** Modal inert & focus restoration enhancement on native <dialog id="plan"> */
function initModalAccessibility() {
  const plan = document.getElementById('plan');
  if (!plan) return;
  const main = document.querySelector('main');
  const footer = document.querySelector('.ag-footer');
  let opener = null;

  document.querySelectorAll('[data-plan]').forEach(btn => {
    btn.addEventListener('click', () => { opener = btn; }, { capture: true, signal });
  });

  const syncInert = () => {
    const isOpen = plan.open;
    if (main) main.inert = isOpen;
    if (footer) footer.inert = isOpen;
    if (!isOpen && opener && typeof opener.focus === 'function') {
      opener.focus({ preventScroll: true });
      opener = null;
    }
  };

  const mo = new MutationObserver(syncInert);
  mo.observe(plan, { attributes: true, attributeFilter: ['open'] });
  plan.addEventListener('close', syncInert, { signal });
  signal.addEventListener('abort', () => mo.disconnect());
}

/** Opt-in IntersectionObserver reveal for editorial sections */
function initEditorialReveal() {
  const nodes = [...document.querySelectorAll('[data-ag-reveal]')];
  if (!nodes.length) return;
  if (reduceMotion.matches || typeof IntersectionObserver !== 'function') {
    nodes.forEach(n => { n.dataset.agRevealed = 'true'; });
    return;
  }
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.dataset.agRevealed = 'true';
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
  nodes.forEach(n => io.observe(n));
  signal.addEventListener('abort', () => io.disconnect());
}

/** Boot shell motion cleanly */
export function bootShellMotion() {
  if (typeof document === 'undefined') return;
  initSpatialAtmosphere();
  initSmartHeader();
  initModalAccessibility();
  initEditorialReveal();
  scheduler.publishTelemetry();
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', e => {
    if (e.persisted) return;
    abortController.abort();
    scheduler.destroy();
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootShellMotion, { once: true });
  } else {
    bootShellMotion();
  }
}
