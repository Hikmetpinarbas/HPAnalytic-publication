/* HPAnalytic integration & Antigravity Final Motion Layer — VITRUVIUS 050.
 * Single rAF scheduler (window.__AG_SCHEDULER__), single V3 state bus (window.__HPA_V3_BUS__),
 * native scroll authority, 1.0/0.35 selection contrast, transient hover + tap/Enter/Space pin,
 * ESC clear + focus restore, offscreen/hidden/reduced-motion pause, pagehide teardown.
 * Zero invented data; zero mutation of protected SVG/PNG/WebP/logo assets. */
(() => {
  'use strict';
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)');
  const FINE = window.matchMedia('(hover: hover) and (pointer: fine)');
  const AC = new AbortController();
  const SIG = AC.signal;

  /* ---- 1. Single Canonical rAF Scheduler (shared with js/ag-motion-engine.mjs & js/motion.mjs) ---- */
  function ensureScheduler() {
    if (window.__AG_SCHEDULER__) return window.__AG_SCHEDULER__;
    const isInViewport = (el) => {
      if (!el || typeof el.getBoundingClientRect !== 'function') return true;
      const r = el.getBoundingClientRect();
      return r.bottom >= 0 && r.top <= (window.innerHeight || 900) && r.right >= 0 && r.left <= (window.innerWidth || 1440);
    };
    const tasks = new Map();
    const oneShots = new Map();
    let rafId = null;
    let lastTime = 0;
    let frameCount = 0;
    let slowFrames = 0;
    let pausedByVisibility = document.hidden;
    let suspendedByPageCache = false;
    let pausedByMotion = Boolean(RM.matches);

    const io = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((entries) => {
          for (const e of entries) {
            for (const task of tasks.values()) {
              if (task.element === e.target) task.visible = e.isIntersecting;
            }
          }
          sch.sync();
        }, { threshold: 0.01 })
      : null;

    const sch = {
      get reducedMotion() { return pausedByMotion; },
      isPaused() { return pausedByVisibility || pausedByMotion; },
      register(id, fn, { element = null, ignoreReducedMotion = false } = {}) {
        const task = { id, fn, element, ignoreReducedMotion: Boolean(ignoreReducedMotion), visible: element ? isInViewport(element) : true };
        tasks.set(id, task);
        if (element && io) io.observe(element);
        sch.sync();
        return () => sch.unregister(id);
      },
      unregister(id) {
        const task = tasks.get(id);
        if (!task) return;
        if (task.element && io) io.unobserve(task.element);
        tasks.delete(id);
        sch.sync();
      },
      scheduleOnce(id, fn, { allowReducedMotion = false } = {}) {
        if (pausedByVisibility) return;
        if (pausedByMotion && !allowReducedMotion) {
          try { fn(performance.now(), 0); } catch { /* isolate */ }
          return;
        }
        oneShots.set(id, fn);
        sch.sync();
      },
      hasActiveTask() {
        if (pausedByVisibility) return false;
        if (oneShots.size > 0) return true;
        for (const t of tasks.values()) {
          if (t.visible && (!pausedByMotion || t.ignoreReducedMotion)) return true;
        }
        return false;
      },
      publishTelemetry() {
        try {
          window.__AG_MOTION_TELEMETRY__ = Object.freeze({
            activeRafLoops: rafId !== null ? 1 : 0,
            registeredTasks: tasks.size,
            pendingOneShots: oneShots.size,
            visibleTasks: [...tasks.values()].filter((t) => t.visible).length,
            pausedByVisibility,
            pausedByReducedMotion: pausedByMotion,
            frameCount,
            slowFrames,
            scrollAuthority: 'native'
          });
        } catch { /* ignore */ }
      },
      sync() {
        if (sch.hasActiveTask()) {
          if (rafId === null) {
            lastTime = performance.now();
            rafId = requestAnimationFrame(tick);
          }
        } else if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        sch.publishTelemetry();
      },
      destroy() {
        if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
        io?.disconnect();
        tasks.clear();
        oneShots.clear();
        sch.publishTelemetry();
      }
    };

    function tick(now) {
      rafId = null;
      if (!sch.hasActiveTask()) { sch.publishTelemetry(); return; }
      const dt = Math.min(50, Math.max(0, now - lastTime));
      lastTime = now;
      frameCount++;
      if (dt > 24) slowFrames++;

      if (oneShots.size > 0) {
        const pending = [...oneShots.values()];
        oneShots.clear();
        for (const fn of pending) {
          try { fn(now, dt); } catch { /* isolate */ }
        }
      }
      for (const [id, task] of [...tasks.entries()]) {
        if (task.visible && (!pausedByMotion || task.ignoreReducedMotion)) {
          try {
            const keep = task.fn(now, dt);
            if (keep === false) sch.unregister(id);
          } catch { /* isolate */ }
        }
      }
      sch.publishTelemetry();
      if (sch.hasActiveTask() && rafId === null) rafId = requestAnimationFrame(tick);
    }

    document.addEventListener('visibilitychange', () => {
      pausedByVisibility = document.hidden || suspendedByPageCache;
      sch.sync();
    }, { signal: SIG });
    RM.addEventListener?.('change', () => {
      pausedByMotion = Boolean(RM.matches);
      sch.sync();
    }, { signal: SIG });
    // A persisted pagehide freezes this document, rather than unloading it.
    // Keep the existing listeners, task registry and single scheduler alive but paused.
    window.addEventListener('pagehide', (event) => {
      if (event.persisted) {
        suspendedByPageCache = true;
        pausedByVisibility = true;
        sch.sync();
        return;
      }
      AC.abort();
      sch.destroy();
    }, { signal: SIG });
    window.addEventListener('pageshow', (event) => {
      if (!event.persisted) return;
      suspendedByPageCache = false;
      pausedByVisibility = document.hidden;
      pausedByMotion = Boolean(RM.matches);
      for (const task of tasks.values()) task.visible = task.element ? isInViewport(task.element) : true;
      sch.sync();
    }, { signal: SIG });

    try {
      Object.defineProperty(window, '__AG_SCHEDULER__', { value: sch, writable: false, configurable: true });
    } catch { /* ignore */ }
    sch.publishTelemetry();
    return sch;
  }

  /* ---- 2. Single Shared V3 State Bus (binds to js/p-MUCX2BL2.js if present) ---- */
  function ensureBus() {
    if (window.__HPA_V3_BUS__ && typeof window.__HPA_V3_BUS__.getState === 'function') {
      return window.__HPA_V3_BUS__;
    }
    const base = { family: 'pitch', team: null, playerId: null, zoneId: null, eventId: null, minute: null, provider: null, scope: 'SITE', revision: 0 };
    let state = Object.freeze({ ...base });
    const listeners = new Set();
    const emit = () => {
      const snap = state;
      for (const fn of [...listeners]) {
        if (state.revision !== snap.revision) break;
        try { fn(snap); } catch { /* isolate */ }
      }
    };
    const bus = {
      getState: () => state,
      subscribe(fn) { if (typeof fn === 'function') listeners.add(fn); return () => listeners.delete(fn); },
      select(patch = {}) {
        if (!patch || typeof patch !== 'object') return state;
        state = Object.freeze({ ...state, ...patch, revision: state.revision + 1 });
        document.documentElement.dataset.revizyon = String(state.revision);
        emit();
        return state;
      },
      clear() {
        state = Object.freeze({ ...base, family: state.family, revision: state.revision + 1 });
        document.documentElement.dataset.revizyon = String(state.revision);
        emit();
        return state;
      }
    };
    window.__HPA_V3_BUS__ = bus;
    return bus;
  }

  const scheduler = ensureScheduler();
  const bus = ensureBus();

  /* ---- 3. Skip Link + Thumb Dock, every route ---- */
  function initNav() {
    const main = document.getElementById('hpa-main') || document.querySelector('main');
    if (main) {
      if (!main.id) main.id = 'hpa-main';
      if (!document.querySelector('.hpai-skip')) {
        const s = document.createElement('a');
        s.className = 'hpai-skip';
        s.href = '#' + main.id;
        s.textContent = 'İçeriğe geç';
        document.body.prepend(s);
      }
    }
    if (document.querySelector('.hpai-dock')) return;
    const I = {
      home: '<rect x="3" y="5" width="18" height="14"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/>',
      yazi: '<path d="M5 6h14M5 11h14M5 16h9"/>',
      gorsel: '<circle cx="6" cy="7" r="2"/><circle cx="18" cy="9" r="2"/><circle cx="10" cy="18" r="2"/><path d="M8 7.4l8 1.2M7 9l2.4 7M17 11l-6 6"/>',
      lab: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
      harita: '<path d="M4 6h4M11 6h9M4 12h4M11 12h9M4 18h4M11 18h9"/>',
      kimlik: '<circle cx="12" cy="9" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>'
    };
    const items = [['/', 'Ana', 'home'], ['/yazi/index.html', 'Yazılar', 'yazi'], ['/atolye.html', 'Atölye', 'gorsel'],
       ['/kimlik.html', 'Kimlik', 'kimlik'], ['/harita.html', 'Harita', 'harita']];
    const p = location.pathname.replace(/index\.html$/, '');
    const nav = document.createElement('nav');
    nav.className = 'hpai-dock';
    nav.setAttribute('aria-label', 'Hızlı gezinme');
    nav.innerHTML = items.map(([h, l, k]) => {
      const hp = h.replace(/index\.html$/, '');
      // Named direct aliases are proved by the existing editorial/laboratory navigation.
      const aliases = {
        yazi: ['/makale.html', '/premier-kislyak.html', '/premier-besiktas-stoper.html', '/premier-hadj-moussa.html', '/premier-boteli.html'],
        lab: ['/lab.html', '/atolye.html']
      };
      const exact = p === hp;
      const section = (hp !== '/' && hp.endsWith('/') && p.startsWith(hp))
        || (aliases[k] || []).includes(p);
      const current = exact ? 'page' : section ? 'location' : '';
      return `<a href="${h}"${current ? ' aria-current="' + current + '"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>${l}</a>`;
    }).join('');
    document.body.appendChild(nav);
  }

  /* ---- 4. Opening Pitch Hub (105×68, single scheduler, V3 bus, 1.0/0.35, transient hover + pin + ESC focus restore) ---- */
  const L = 105, W = 68;
  const THIRDS = [
    { n: '1. Bölge', x0: 0, x1: 35, t: 'Kendi kalene yakın 0–35 m. Hücum yönüne göre ölçülür.' },
    { n: '2. Bölge', x0: 35, x1: 70, t: '35–70 m: merkezden geçiş ve yön değiştirme.' },
    { n: '3. Bölge', x0: 70, x1: 105, t: '70–105 m: rakip kaleye yakın son bölge.' }
  ];
  const CHAN = [
    { n: 'Sol kanat', y0: 0, y1: 13.84, t: 'Çizgi kenarı koridoru; genişlik, bindirme ve orta için.' },
    { n: 'Sol iç koridor', y0: 13.84, y1: 24.84, t: 'Kanat ile merkez arasındaki şerit; ceza sahası kenarından kale alanı kenarına.' },
    { n: 'Merkez', y0: 24.84, y1: 43.16, t: 'Kale alanı genişliğindeki orta şerit; kaleye en kısa yol.' },
    { n: 'Sağ iç koridor', y0: 43.16, y1: 54.16, t: 'Kanat ile merkez arasındaki şerit; ceza sahası kenarından kale alanı kenarına.' },
    { n: 'Sağ kanat', y0: 54.16, y1: 68, t: 'Çizgi kenarı koridoru; genişlik, bindirme ve orta için.' }
  ];
  const POS = { GK: [0, 2], LB: [0, 0], RB: [0, 4], LCB: [0, 1], RCB: [0, 3], CB: [0, 2], LWB: [1, 0], RWB: [1, 4],
    LCDM: [1, 1], RCDM: [1, 3], CDM: [1, 2], LCM: [1, 1], RCM: [1, 3], CM: [1, 2], LM: [1, 0], RM: [1, 4],
    LAM: [2, 1], RAM: [2, 3], CAM: [2, 2], LW: [2, 0], RW: [2, 4], CF: [2, 2], ST: [2, 2], SS: [2, 2] };
  const ROLE_TR = Object.freeze({"GK":"Kaleci","LB":"Sol bek","RB":"Sağ bek","LCB":"Sol stoper","RCB":"Sağ stoper","CB":"Stoper","LWB":"Sol kanat bek","RWB":"Sağ kanat bek","LCDM":"Sol defansif orta saha","RCDM":"Sağ defansif orta saha","CDM":"Defansif orta saha","LCM":"Sol merkez orta saha","RCM":"Sağ merkez orta saha","CM":"Merkez orta saha","LM":"Sol orta saha","RM":"Sağ orta saha","LAM":"Sol ofansif orta saha","RAM":"Sağ ofansif orta saha","CAM":"Ofansif orta saha","LW":"Sol kanat","RW":"Sağ kanat","CF":"Merkez forvet","ST":"Santrfor","SS":"İkinci forvet"});
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASE = { x: -3, y: -3, w: 111, h: 74 };

  function pitchSvg() {
    const cells = [];
    THIRDS.forEach((th, ti) => CHAN.forEach((ch, ci) => {
      const id = ti * 5 + ci;
      cells.push(`<g class="hpai-cell" data-i="${id}" data-ag-entity="CELL_${id}" role="button" tabindex="0" aria-pressed="false" aria-label="${th.n}, ${ch.n}">` +
        `<rect x="${th.x0}" y="${ch.y0}" width="${th.x1 - th.x0}" height="${ch.y1 - ch.y0}"/></g>`);
    }));
    const r = (x, y, w, h) => `<rect class="hpai-line" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    const lines = r(0, 0, L, W) + `<path class="hpai-line" d="M52.5 0V68"/><circle class="hpai-line" cx="52.5" cy="34" r="9.15"/>` +
      r(0, 13.84, 16.5, 40.32) + r(88.5, 13.84, 16.5, 40.32) + r(0, 24.84, 5.5, 18.32) + r(99.5, 24.84, 5.5, 18.32) +
      `<path class="hpai-line" d="M16.5 26.688A9.15 9.15 0 0 1 16.5 41.312M88.5 26.688A9.15 9.15 0 0 0 88.5 41.312"/>`;
    const spots = `<circle class="hpai-spot" cx="52.5" cy="34" r=".5"/><circle class="hpai-spot" cx="11" cy="34" r=".5"/><circle class="hpai-spot" cx="94" cy="34" r=".5"/>`;
    const goals = `<path class="hpai-goal" d="M0 30.34H-2V37.66H0M105 30.34H107V37.66H105"/>`;
    const th = THIRDS.map((t, i) => `<text class="hpai-third" x="${(t.x0 + t.x1) / 2}" y="${-0.9}" text-anchor="middle">${['SAVUNMA', 'ORTA', 'HÜCUM'][i]}</text>`).join('');
    return `<svg class="hpai-svg" viewBox="${BASE.x} ${BASE.y} ${BASE.w} ${BASE.h}" role="group" aria-label="105 × 68 metrelik saha, 3 bölge ve 5 şeritten oluşan 15 seçilebilir bölge">` +
      `<defs>` +
      `<radialGradient id="hpai-key" gradientUnits="userSpaceOnUse" cx="26" cy="10" r="62"><stop offset="0" stop-color="#F4F2EC" stop-opacity=".46"/><stop offset=".28" stop-color="#F4F2EC" stop-opacity=".10"/><stop offset="1" stop-color="#0A0A0C" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="hpai-fade" gradientUnits="userSpaceOnUse" cx="26" cy="10" r="100"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#9a9a9a"/><stop offset="1" stop-color="#3a3a3a"/></radialGradient>` +
      `<mask id="hpai-linemask" maskUnits="userSpaceOnUse" x="-4" y="-4" width="113" height="76"><rect x="-4" y="-4" width="113" height="76" fill="url(#hpai-fade)"/></mask>` +
      `<filter id="hpai-blur" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation=".9"/></filter>` +
      `<linearGradient id="hpai-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0F0F13"/><stop offset="1" stop-color="#0A0A0C"/></linearGradient>` +
      `<linearGradient id="hpai-beam" gradientUnits="userSpaceOnUse" x1="8" y1="-3" x2="92" y2="72"><stop offset="0" stop-color="#F4F2EC" stop-opacity=".16"/><stop offset=".6" stop-color="#F4F2EC" stop-opacity=".03"/><stop offset="1" stop-color="#F4F2EC" stop-opacity="0"/></linearGradient>` +
      `<radialGradient id="hpai-vig" gradientUnits="userSpaceOnUse" cx="52.5" cy="34" r="74"><stop offset=".38" stop-color="#0A0A0C" stop-opacity="0"/><stop offset="1" stop-color="#0A0A0C" stop-opacity=".92"/></radialGradient>` +
      `<filter id="hpai-beamblur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2"/></filter>` +
      `<filter id="hpai-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .96  0 0 0 0 .95  0 0 0 0 .93  0 0 0 .55 0"/></filter>` +
      `</defs>` +
      `<g aria-hidden="true" class="hpai-deco"><rect x="0" y="0" width="${L}" height="${W}" fill="url(#hpai-floor)"/>` +
      `<g class="hpai-shadow" transform="translate(1.1 1.4)" filter="url(#hpai-blur)">${lines}</g>` +
      `<rect x="0" y="0" width="${L}" height="${W}" fill="url(#hpai-key)"/>` +
      `<g class="hpai-bands">${CHAN.map((c, i) => (i === 1 || i === 3) ? `<rect x="0" y="${c.y0}" width="${L}" height="${c.y1 - c.y0}" fill="#F4F2EC" fill-opacity=".022"/>` : (i === 2 ? `<rect x="0" y="${c.y0}" width="${L}" height="${c.y1 - c.y0}" fill="#F4F2EC" fill-opacity=".012"/>` : '')).join('')}</g>` +
      `<path d="M-3 -3H50L112 66V75H66Z" fill="url(#hpai-beam)" filter="url(#hpai-beamblur)"/>` +
      `<rect x="0" y="0" width="${L}" height="${W}" filter="url(#hpai-grain)" opacity=".035"/>` +
      `<rect x="-3" y="-3" width="${BASE.w}" height="${BASE.h}" fill="url(#hpai-vig)"/></g>` +
      `<g mask="url(#hpai-linemask)">${lines}${spots}</g>${goals}` +
      `<g class="hpai-cells">${cells.join('')}</g>` +
      `<g aria-hidden="true">${th}<text class="hpai-celllabel" x="52.5" y="34" text-anchor="middle"></text></g></svg>`;
  }

  function initPitch() {
    const mount = document.getElementById('hpa-saha-mount');
    if (!mount) return;
    const historyEnabled = false;
    mount.innerHTML = `<div class="hpai-grid"><div class="hpai-stage"><p class="hpai-direction">HÜCUM YÖNÜ →</p><div class="hpai-canvas">${pitchSvg()}<aside class="hpai-info" aria-live="polite" hidden></aside></div><div class="hpai-ticker"><div class="hpai-tk-head"><p id="hpai-tk-cap">BÖLGENİN EFENDİLERİ</p><details class="hpai-tk-source"><summary>Kaynaklar</summary><p></p></details><button type="button" class="hpai-pause" aria-pressed="false">Akışı durdur</button></div><div class="hpai-tk-view" tabindex="0" role="region" aria-label="Futbol tarihinden rol örnekleri"></div></div><section class="hpai-zone-data" id="hpai-zone-data" hidden aria-live="polite" aria-labelledby="hpai-zone-data-title"></section></div></div>`;
    const svg = mount.querySelector('svg'), root = mount.querySelector('.hpai-cells');
    const cells = [...mount.querySelectorAll('.hpai-cell')];
    const info = mount.querySelector('.hpai-info');
    const view = mount.querySelector('.hpai-tk-view'), cap = mount.querySelector('#hpai-tk-cap'), pause = mount.querySelector('.hpai-pause');
    const tickerSource = mount.querySelector('.hpai-tk-source p');
    const film = mount.querySelector('.hpai-film-strip'), filmCap = mount.querySelector('#hpai-film-cap');
    const key = svg.querySelector('#hpai-key'), fade = svg.querySelector('#hpai-fade'), clabel = svg.querySelector('.hpai-celllabel');
    const S = { pinned: null, cameraZone: null, hover: null, evt: null, hist: null, players: null, vb: { ...BASE }, target: { ...BASE }, lastEl: null };

    const vbFor = (i) => {
      if (i == null) return { ...BASE };
      const th = THIRDS[(i / 5) | 0], ch = CHAN[i % 5], s = 1.35;
      const w = BASE.w / s, h = BASE.h / s;
      const cx = (th.x0 + th.x1) / 2, cy = (ch.y0 + ch.y1) / 2;
      const x = Math.min(BASE.x + BASE.w - w, Math.max(BASE.x, cx - w / 2));
      const y = Math.min(BASE.y + BASE.h - h, Math.max(BASE.y, cy - h / 2));
      return { x, y, w, h };
    };
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    function apply() { svg.setAttribute('viewBox', `${S.vb.x} ${S.vb.y} ${S.vb.w} ${S.vb.h}`); }
    function zoomTo(t) {
      const selecting = S.pinned;
      const settled=()=>{if(selecting===S.pinned)mount.dispatchEvent(new CustomEvent("hpa:zone-camera-settled",{detail:{zone:selecting}}));};
      mount.dispatchEvent(new CustomEvent("hpa:zone-camera-start",{detail:{zone:selecting}}));
      scheduler.unregister('hpai-pitch-zoom');
      S.target = t;
      if(RM.matches||document.hidden){S.vb={...t};apply();settled();return;}
      const start={...S.vb}, at=performance.now();
      scheduler.register('hpai-pitch-zoom',()=>{const f=Math.min(1,(performance.now()-at)/420),q=ease(f);
        for(const k of Object.keys(start)) S.vb[k]=start[k]+(t[k]-start[k])*q;
        apply();if(f===1)settled();return f<1;
      },{element:svg});
    }

    function renderInfo(i) {
      if (i == null) { info.hidden=true; return; }
      info.hidden=false;
      const th = THIRDS[(i/5)|0], ch = CHAN[i%5], roles=Object.keys(POS).filter(k=>POS[k][0]*5+POS[k][1]===i);
      const e = ROLE_EXAMPLES.find(e=>e.roles.some(r=>roles.includes(r)));
      info.dataset.side= i%5 < 2 ? 'bottom':'top'; info.innerHTML = `<p class="sub">${esc(th.n)} · ${esc(ch.n)}</p><h3>${e ? esc(e.name) : esc(roles[0] ? ROLE_TR[roles[0]] : ch.n)}</h3><p>${e ? esc(e.role) : esc(ch.t)}</p>`;
    }
    let tkVisible = true, tkHovered = false, tkFocused = false;
    function syncTickerState() {
      const tr = view.querySelector('.hpai-tk-track');
      if (!tr) return;
      const userPaused = pause.getAttribute('aria-pressed') === 'true';
      const paused = userPaused || !tkVisible || tkHovered || tkFocused || document.hidden || RM.matches;
      tr.classList.toggle('is-paused', paused);
      tr.style.animationPlayState = paused ? 'paused' : '';
    }

    const ROLE_EXAMPLES = Object.freeze([
  {
    "name": "Gordon Banks",
    "period": "1970 Dünya Kupası’nda Pelé’nin vuruşunu çıkardı.",
    "role": "kaleci",
    "roles": [
      "GK"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://inside.fifa.com/en/news/zuberbuhler-picks-out-his-favourite-keepers-of-all-time"
  },
  {
    "name": "Lev Yashin",
    "period": "Dört Dünya Kupası'nda yer aldı: 1958–1970.",
    "role": "kaleci",
    "roles": [
      "GK"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://inside.fifa.com/tournaments/mens/worldcup/2018russia/news/2018-fifa-world-cup-russiatm-official-poster-unveiled-at-moscow-metro-2921534"
  },
  {
    "name": "Franco Baresi",
    "period": "Milan’da 719 resmî maç.",
    "role": "stoper",
    "roles": [
      "CB",
      "LCB",
      "RCB"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.acmilan.com/en/hall-of-fame/inductees/franco-baresi"
  },
  {
    "name": "Franz Beckenbauer",
    "period": "1974 Dünya Kupası şampiyonu kaptan.",
    "role": "libero",
    "roles": [
      "CB",
      "LCB",
      "RCB"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.uefa.com/news-media/news/0257-0def1cd851ff-17f22bed0c82-1000--beckenbauer-receives-uefa-president-s-award/"
  },
  {
    "name": "Paolo Maldini",
    "period": "Milan ile beş Avrupa Kupası.",
    "role": "sol bek / stoper",
    "roles": [
      "LB",
      "LCB"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.uefa.com/uefachampionsleague/news/024e-0e99786bb0fa-6f7268847500-1000--champions-league-100-club-paolo-maldini/"
  },
  {
    "name": "Cafu",
    "period": "1994, 1998 ve 2002 Dünya Kupası finallerinde oynadı.",
    "role": "sağ bek",
    "roles": [
      "RB",
      "RWB"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://inside.fifa.com/tournaments/mens/worldcup/qatar2022/news/cafu-the-memory-of-2002-will-stay-with-me-forever"
  },
  {
    "name": "Roberto Carlos",
    "period": "Real Madrid’de 11 sezon ve üç Avrupa Kupası.",
    "role": "sol bek",
    "roles": [
      "LB",
      "LWB"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.realmadrid.com/en-US/the-club/history/football-legends/roberto-carlos-da-silva/"
  },
  {
    "name": "Claude Makélélé",
    "period": "Real Madrid’de 145 maç.",
    "role": "defansif orta saha",
    "roles": [
      "CDM"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.realmadrid.com/en-US/the-club/history/football-legends/claude-makelele"
  },
  {
    "name": "Sergio Busquets",
    "period": "Barcelona’da 722 maç.",
    "role": "defansif orta saha",
    "roles": [
      "CDM"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.fcbarcelona.com/en/football/first-team/news/4369754/sergio-busquets-to-retire-at-the-end-of-the-season"
  },
  {
    "name": "Andrea Pirlo",
    "period": "Milan ile iki Şampiyonlar Ligi şampiyonluğu.",
    "role": "derin oyun kurucu",
    "roles": [
      "CM",
      "CDM"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.uefa.com/uefachampionsleague/news/024b-0e9939ae84c1-34d29b70c069-1000--champions-league-100-club-andrea-pirlo/"
  },
  {
    "name": "Xavi Hernández",
    "period": "Barcelona’da 767 maç.",
    "role": "merkez orta saha",
    "roles": [
      "CM"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.fcbarcelona.com/en/football/barca-legends/players/4231987/xavi"
  },
  {
    "name": "Andrés Iniesta",
    "period": "Barcelona’da 674 maç, dört Şampiyonlar Ligi.",
    "role": "sol iç koridor",
    "roles": [
      "LCM",
      "LAM"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.fcbarcelona.com/en/football/barca-legends/players/4231989/iniesta"
  },
  {
    "name": "Kevin De Bruyne",
    "period": "2023’te Premier League’de 100. asistine ulaştı.",
    "role": "sağ iç koridor",
    "roles": [
      "RCM",
      "RAM"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.premierleague.com/en/news/3143373"
  },
  {
    "name": "Zinedine Zidane",
    "period": "2002 Şampiyonlar Ligi finalinde belirleyici vole.",
    "role": "10 numara",
    "roles": [
      "CAM"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.realmadrid.com/en-US/the-club/history/football-legends/zinedine-zidane"
  },
  {
    "name": "Franck Ribéry",
    "period": "Bayern ile dokuz Bundesliga şampiyonluğu.",
    "role": "sol kanat",
    "roles": [
      "LW",
      "LM"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://app.fcbayern.com/en/club/hall-of-fame/franck-ribery"
  },
  {
    "name": "Luís Figo",
    "period": "2000 Ballon d’Or sahibi.",
    "role": "sağ kanat",
    "roles": [
      "RW",
      "RM"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.realmadrid.com/es-ES/el-club/historia/leyendas-futbol/luis-filipe-madeira-caeiro"
  },
  {
    "name": "Ronaldo Nazário",
    "period": "Real Madrid’de 177 maç ve 104 gol.",
    "role": "santrfor",
    "roles": [
      "ST",
      "CF"
    ],
    "sourceLabel": "Kaynak",
    "source": "https://www.realmadrid.com/en-US/news/football/first-team/latest-news/historic-goals-ronaldo"
  }
]);
    function roleExampleCard(e,active,clone=false) { const zone=POS[e.roles[0]];return `<li class="hpai-tk-editorial${active?' is-relevant':''}"><button type="button" data-zone-person="${zone[0]*5+zone[1]}" ${clone?'tabindex="-1"':''}><b>${esc(e.name)}</b><span>${esc(e.role)} · ${esc(e.period)}</span></button></li>`; }
    let tickKey='__';
    function renderTicker(i) {
      if (String(i)===tickKey) return; tickKey=String(i);
      const roles=Object.keys(POS).filter(k=>POS[k][0]*5+POS[k][1]===i);
      const matches=ROLE_EXAMPLES.filter(e=>e.roles.some(r=>roles.includes(r)));
      const ordered=i!=null&&matches.length?matches:ROLE_EXAMPLES;
      const ul=ordered.map(e=>roleExampleCard(e,matches.includes(e))).join('');
      cap.textContent=i==null||!matches.length?'BÖLGENİN EFENDİLERİ · FUTBOL TARİHİ':'BÖLGENİN EFENDİLERİ · '+THIRDS[(i/5)|0].n.toLocaleUpperCase('tr-TR')+' · '+CHAN[i%5].n.toLocaleUpperCase('tr-TR');
      tickerSource.innerHTML='Nitel rol örnekleri; konum ölçümü değildir. '+ROLE_EXAMPLES.map(x=>`<a href="${esc(x.source)}" rel="noopener noreferrer" target="_blank">${esc(x.name)} · ${esc(x.sourceLabel)}</a>`).join(' · ');
      view.classList.toggle('is-static',RM.matches||i!=null);
      view.dataset.selected=String(i!=null);
      view.dataset.single=String(ordered.length===1); pause.hidden=i!=null;
      view.innerHTML=RM.matches||i!=null?`<div class="hpai-tk-track"><ul>${ul}</ul></div>`:`<div class="hpai-tk-track" style="--zone-duration:${ordered.length*3.5}s"><ul>${ul}</ul><ul aria-hidden="true">${ordered.map(e=>roleExampleCard(e,false,true)).join('')}</ul></div>`;
      view.scrollLeft=0;
      syncTickerState();
    }
    let filmKey = '__';
    function renderFilm() {
      const key = String(S.pinned) + '|' + (S.evt ? S.evt.id : ''); if (!historyEnabled || key === filmKey || !S.hist) return; filmKey = key;
      const all = S.hist.events, list = S.pinned == null ? all : all.filter((e) => e.cells.includes(S.pinned));
      filmCap.textContent = S.pinned == null ? `${all.length} olay · FIFA/UEFA kaynaklı · konum nitel eşleşmedir, ölçüm değildir`
        : `${THIRDS[(S.pinned / 5) | 0].n} · ${CHAN[S.pinned % 5].n}: ${list.length} olay`;
      if (!list.length) { film.innerHTML = `<p class="hpai-empty">Bu hücreye bağlanan tarihsel olay kaydı yok.</p>`; return; }
      film.innerHTML = list.map((e) => {
        let host = 'kaynak'; try { host = new URL(e.source).hostname.replace(/^www\./, ''); } catch { /* keep */ }
        const q = e.mapping === 'exact' ? '' : '<em class="hpai-q">kısmi eşleşme</em>';
        return `<article class="hpai-fr${S.evt && S.evt.id === e.id ? ' is-on' : ''}"><time>${esc(e.date)}</time><h4>${esc(e.title)}</h4><p>${esc(e.text)}</p>${q}` +
          `<div class="hpai-fr-act"><button type="button" data-e="${esc(e.id)}" aria-pressed="${S.evt && S.evt.id === e.id}">Sahada göster</button>` +
          `<a href="${esc(e.source)}" target="_blank" rel="noopener noreferrer">${esc(host)} ↗</a></div></article>`;
      }).join('');
    }
    film?.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-e]'); if (!b) return;
      const e = S.hist.events.find((x) => x.id === b.dataset.e);
      S.evt = S.evt && S.evt.id === e.id ? null : e;
      S.hover = null; S.lastEl = b; filmKey = '__';
      if (S.evt) bus.select({ eventId: S.evt.id, zoneId: S.pinned != null ? `C${S.pinned}` : null });
      else bus.clear();
      paint();
      if (S.evt) svg.focus?.({preventScroll:true});
    }, { signal: SIG });

    film?.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight') { film.scrollBy({ left: 312, behavior: RM.matches ? 'instant' : 'smooth' }); }
      else if (ev.key === 'ArrowLeft') { film.scrollBy({ left: -312, behavior: RM.matches ? 'instant' : 'smooth' }); }
    }, { signal: SIG });

    function paint() {
      // Home pin is authoritative; compatibility hover after a viewBox change must not replace the selected readout.
      const preview = !historyEnabled && S.pinned != null ? null : S.hover;
      const a = S.evt ? null : (preview != null ? preview : S.pinned);
      const act = S.evt ? new Set(S.evt.cells) : (a != null ? new Set([a, ...(S.pinned != null ? [S.pinned] : [])]) : null);
      root.classList.toggle('has-active', !!act);
      cells.forEach((c, k) => {
        const isAct = !!act && act.has(k);
        c.classList.toggle('is-active', isAct);
        c.classList.toggle('is-pinned', k === S.pinned);
        c.dataset.agSelected = String(k === S.pinned);
        c.dataset.agHover = String(k === preview);
        c.setAttribute('aria-pressed', String(k === S.pinned));
      });
      renderInfo(a); renderTicker(S.evt ? S.pinned : a); renderFilm();
      if (clabel) {
        clabel.textContent = a != null ? CHAN[a % 5].n.toUpperCase() : '';
        if (a != null) { const t = THIRDS[(a / 5) | 0], c = CHAN[a % 5]; clabel.setAttribute('x', (t.x0 + t.x1) / 2); clabel.setAttribute('y', (c.y0 + c.y1) / 2 + .8); }
      }
      const z = vbFor(S.evt ? null : S.pinned);
      if (z.x !== S.target.x || z.y !== S.target.y || z.w !== S.target.w || S.cameraZone !== S.pinned){S.cameraZone=S.pinned;zoomTo(z);}
      const b = info.querySelector('.hpai-reset');
      if (b) b.onclick = () => reset(true);
    }

    function reset(restoreFocus = false) {
      const prevEl = S.lastEl;
      S.pinned = null; S.hover = null; S.evt = null; filmKey = '__';
      bus.clear();
      paint();
      if (restoreFocus && prevEl && mount.contains(prevEl) && typeof prevEl.focus === 'function') {
        prevEl.focus({ preventScroll: true });
      }
    }

    /* Empty SVG click clears selection */
    svg.addEventListener('click', (e) => {
      if (!e.target.closest('.hpai-cell') && (S.pinned != null || S.evt)) reset(false);
    }, { signal: SIG });

    let blankTouch=null, suppressBlankClick=false;
    svg.addEventListener('touchstart',e=>{const p=e.touches[0]; blankTouch=p&&!document.elementFromPoint(p.clientX,p.clientY)?.closest('.hpai-cell')?{x:p.clientX,y:p.clientY}:null;},{passive:true,signal:SIG});
    svg.addEventListener('touchend',e=>{const p=e.changedTouches[0];if(blankTouch&&p&&Math.hypot(p.clientX-blankTouch.x,p.clientY-blankTouch.y)<=8){reset(false);suppressBlankClick=true;setTimeout(()=>suppressBlankClick=false,350)}blankTouch=null;},{passive:true,signal:SIG});
    svg.addEventListener('click',e=>{if(suppressBlankClick){e.stopImmediatePropagation();suppressBlankClick=false;}},{capture:true,signal:SIG});
    document.addEventListener('click',e=>{if(S.pinned!=null&&!mount.contains(e.target))reset(false);},{signal:SIG});
    cells.forEach((c) => {
      const i = +c.dataset.i;
      /* Home pin owns focus until clear; history-enabled mounts keep their previous transient preview behavior. */
      c.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch' && (historyEnabled || S.pinned == null)) { S.hover = i; paint(); } }, { signal: SIG });
      c.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && (historyEnabled || S.pinned == null)) { S.hover = null; paint(); } }, { signal: SIG });
      c.addEventListener('focus', () => { if (S.pinned == null) { S.hover = i; paint(); } }, { signal: SIG });
      c.addEventListener('blur', () => { S.hover = null; paint(); }, { signal: SIG });
      c.addEventListener('click', (e) => {
        e.stopPropagation();
        S.lastEl = c;
        S.pinned = S.pinned === i ? null : i;
        S.hover = null; S.evt = null; filmKey = '__';
        if (S.pinned != null) bus.select({ zoneId: `C${S.pinned}`, eventId: null });
        else bus.clear();
        paint();
      }, { signal: SIG });
      c.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return; }
        const t = (i / 5) | 0, ch = i % 5; let n = null;
        if (e.key === 'ArrowRight') n = Math.min(2, t + 1) * 5 + ch;
        else if (e.key === 'ArrowLeft') n = Math.max(0, t - 1) * 5 + ch;
        else if (e.key === 'ArrowDown') n = t * 5 + Math.min(4, ch + 1);
        else if (e.key === 'ArrowUp') n = t * 5 + Math.max(0, ch - 1);
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = 14;
        if (n != null) { e.preventDefault(); cells[n].focus(); }
      }, { signal: SIG });
    });

    mount.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); reset(true); } }, { signal: SIG });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mount.contains(document.activeElement) && (S.pinned != null || S.evt)) reset(false);
    }, { signal: SIG });

    view.addEventListener('click',e=>{const b=e.target.closest('button[data-zone-person]');if(!b)return;const c=cells[+b.dataset.zonePerson];if(c){c.dispatchEvent(new MouseEvent('click',{bubbles:true}));c.focus({preventScroll:true});}},{signal:SIG});
    view.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){view.classList.add('is-static');pause.setAttribute('aria-pressed','true');pause.textContent='Akışı başlat';syncTickerState();}},{passive:true,signal:SIG});
    pause.addEventListener('click', () => {
      const on = pause.getAttribute('aria-pressed') !== 'true';
      pause.setAttribute('aria-pressed', String(on));
      pause.textContent = on ? 'Akışı başlat' : 'Akışı durdur';
      if(S.pinned==null&&!RM.matches){view.classList.toggle('is-static',on);if(!on)view.scrollLeft=0;}
      syncTickerState();
    }, { signal: SIG });
    view.addEventListener('mouseenter', () => { tkHovered = true; syncTickerState(); }, { signal: SIG });
    view.addEventListener('mouseleave', () => { tkHovered = false; syncTickerState(); }, { signal: SIG });
    view.addEventListener('focusin', () => { tkFocused = true; syncTickerState(); }, { signal: SIG });
    view.addEventListener('focusout', (e) => { tkFocused = view.contains(e.relatedTarget); syncTickerState(); }, { signal: SIG });
    document.addEventListener('visibilitychange', syncTickerState, { signal: SIG });

    if ('IntersectionObserver' in window) {
      const tkIO = new IntersectionObserver((en) => {
        tkVisible = en.some((e) => e.isIntersecting);
        syncTickerState();
      }, { threshold: 0.01 });
      tkIO.observe(view);
      SIG.addEventListener('abort', () => tkIO.disconnect());
    }
    RM.addEventListener?.('change', () => { tickKey = '__'; paint(); syncTickerState(); }, { signal: SIG });

    /* Caravaggio key light follows fine pointer via SINGLE scheduler (zero second RAF loop) */
    const Lt = { x: 26, y: 10, tx: 26, ty: 10 };
    const moveLight = () => {
      Lt.x += (Lt.tx - Lt.x) * 0.12;
      Lt.y += (Lt.ty - Lt.y) * 0.12;
      [key, fade].forEach((g) => { if (g) { g.setAttribute('cx', Lt.x.toFixed(2)); g.setAttribute('cy', Lt.y.toFixed(2)); } });
      return Math.abs(Lt.tx - Lt.x) + Math.abs(Lt.ty - Lt.y) > 0.05;
    };
    if (!RM.matches && FINE.matches) {
      svg.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch' || document.hidden) return;
        const r = svg.getBoundingClientRect(), v = S.vb;
        if (!r.width || !r.height) return;
        Lt.tx = v.x + ((e.clientX - r.left) / r.width) * v.w;
        Lt.ty = v.y + ((e.clientY - r.top) / r.height) * v.h;
        scheduler.register('hpai-pitch-light', moveLight, { element: svg });
      }, { passive: true, signal: SIG });
    }

    paint();
  }

  /* ---- 5. Embedded previews (gorsel/index, lab/analiz iframes): no shell, no dock ---- */
  if (window.self !== window.top) document.documentElement.classList.add('hpai-embed');

  /* ---- 6. Graph Rooms (gorsel/density, geometry, network): whole-first zoom + unified V3 entity->ticker ---- */
  function initGraphView() {
    const gv = document.querySelector('.hpai-gv');
    if (!gv) return;
    const svg = gv.querySelector('svg'), ctl = document.querySelector('.hpai-gc'), hint = document.querySelector('.hpai-hint');
    const readout = document.querySelector('.readout');
    const targets = [...gv.querySelectorAll('.target')];
    let z = 1;
    let lastFocusedTarget = null;
    const initialReadout = readout ? readout.textContent : '';

    if (hint) hint.textContent = 'Önce bütün görünür. Ayrıntı için grafiğe dokun; yeniden dokununca bütüne dönersin. + / − ile yakınlaş, ok tuşlarıyla gez, ESC temizler.';
    const apply = (v, px, py) => {
      z = Math.min(4, Math.max(1, v));
      svg.style.width = z === 1 ? '' : (z * 100) + '%';
      const r = svg.getBoundingClientRect();
      gv.scrollLeft = px * r.width - gv.clientWidth / 2;
      gv.scrollTop = py * r.height - gv.clientHeight / 2;
      gv.classList.toggle('is-zoomed', z > 1.01);
    };
    const center = () => {
      const r = svg.getBoundingClientRect();
      return [(gv.scrollLeft + gv.clientWidth / 2) / r.width, (gv.scrollTop + gv.clientHeight / 2) / r.height];
    };

    /* Synchronized entity ticker below readout (zero invented data; mirrors exact data-detail) */
    let tickerEl = null, tickerTextA = null, tickerTextB = null, tickerPauseBtn = null;
    let gTkVisible = true, gTkHovered = false, gTkFocused = false, gTkUserPaused = false;
    const syncGraphTicker = () => {
      if (!tickerEl) return;
      const paused = gTkUserPaused || !gTkVisible || gTkHovered || gTkFocused || document.hidden || RM.matches;
      tickerEl.dataset.paused = String(paused);
    };
    const setTickerMessage = (msg) => {
      if (!tickerTextA || !tickerTextB) return;
      const clean = msg || initialReadout;
      tickerTextA.textContent = clean;
      tickerTextB.textContent = clean;
    };

    if (readout && targets.length && window.self === window.top) {
      tickerEl = document.createElement('div');
      tickerEl.className = 'hpai-g-ticker';
      tickerEl.dataset.agTickerSlot = 'true';
      tickerEl.dataset.paused = 'false';
      const mq = document.createElement('div');
      mq.className = 'hpai-g-marquee';
      const tr = document.createElement('div');
      tr.className = 'hpai-g-track';
      const sampleText = `${targets.length} seçilebilir varlık · ${initialReadout}`;
      tickerTextA = document.createElement('span'); tickerTextA.textContent = sampleText;
      tickerTextB = document.createElement('span'); tickerTextB.setAttribute('aria-hidden', 'true'); tickerTextB.textContent = sampleText;
      tr.append(tickerTextA, tickerTextB);
      mq.append(tr);
      tickerPauseBtn = document.createElement('button');
      tickerPauseBtn.type = 'button';
      tickerPauseBtn.className = 'hpai-pause';
      tickerPauseBtn.setAttribute('aria-pressed', 'false');
      tickerPauseBtn.textContent = 'Duraklat';
      tickerEl.append(mq, tickerPauseBtn);
      readout.after(tickerEl);

      tickerPauseBtn.addEventListener('click', () => {
        gTkUserPaused = !gTkUserPaused;
        tickerPauseBtn.setAttribute('aria-pressed', String(gTkUserPaused));
        tickerPauseBtn.textContent = gTkUserPaused ? 'Devam' : 'Duraklat';
        syncGraphTicker();
      }, { signal: SIG });
      tickerEl.addEventListener('mouseenter', () => { gTkHovered = true; syncGraphTicker(); }, { signal: SIG });
      tickerEl.addEventListener('mouseleave', () => { gTkHovered = false; syncGraphTicker(); }, { signal: SIG });
      tickerEl.addEventListener('focusin', () => { gTkFocused = true; syncGraphTicker(); }, { signal: SIG });
      tickerEl.addEventListener('focusout', (e) => { gTkFocused = tickerEl.contains(e.relatedTarget); syncGraphTicker(); }, { signal: SIG });
      document.addEventListener('visibilitychange', syncGraphTicker, { signal: SIG });
      RM.addEventListener?.('change', syncGraphTicker, { signal: SIG });
      if ('IntersectionObserver' in window) {
        const gIO = new IntersectionObserver((es) => {
          gTkVisible = es.some((e) => e.isIntersecting);
          syncGraphTicker();
          gv.classList.toggle('paused', !gTkVisible);
        }, { threshold: 0.01 });
        gIO.observe(gv);
        SIG.addEventListener('abort', () => gIO.disconnect());
      }
      syncGraphTicker();
    }

    const getPinned = () => gv.querySelector('.target.selected');
    const syncSelectedState = () => {
      const sel = getPinned();
      targets.forEach((t) => t.setAttribute('aria-pressed', String(t === sel)));
      if (sel) {
        lastFocusedTarget = sel;
        const id = sel.dataset.node || sel.dataset.from || sel.dataset.detail?.slice(0, 40) || 'entity';
        bus.select({ eventId: id });
        setTickerMessage(`SEÇİLİ · ${sel.dataset.detail || id}`);
      } else {
        bus.clear();
        setTickerMessage(`${targets.length} seçilebilir varlık · ${initialReadout}`);
      }
    };

    const clearGraphSelection = (restoreFocus = false) => {
      const sel = getPinned();
      if (sel) sel.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      if (restoreFocus && lastFocusedTarget && gv.contains(lastFocusedTarget)) {
        lastFocusedTarget.focus({ preventScroll: true });
      }
    };

    /* Cooperate with existing inline pick() handler: observe selection changes + add hover/keyboard/ESC */
    targets.forEach((t, idx) => {
      t.setAttribute('aria-pressed', 'false');
      t.addEventListener('click', () => { queueMicrotask(syncSelectedState); }, { signal: SIG });
      t.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        t.dataset.agHover = 'true';
        if (readout && t.dataset.detail) readout.textContent = `ÖNİZLEME · ${t.dataset.detail}`;
        setTickerMessage(`ÖNİZLEME · ${t.dataset.detail || ''}`);
      }, { signal: SIG });
      t.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'touch') return;
        delete t.dataset.agHover;
        const sel = getPinned();
        if (readout) readout.textContent = sel ? sel.dataset.detail : initialReadout;
        setTickerMessage(sel ? `SEÇİLİ · ${sel.dataset.detail}` : `${targets.length} seçilebilir varlık · ${initialReadout}`);
      }, { signal: SIG });
      t.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { queueMicrotask(syncSelectedState); return; }
        let next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = targets[(idx + 1) % targets.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = targets[(idx - 1 + targets.length) % targets.length];
        else if (e.key === 'Home') next = targets[0];
        else if (e.key === 'End') next = targets[targets.length - 1];
        if (next) {
          e.preventDefault();
          next.focus({ preventScroll: true });
          if (readout && next.dataset.detail) readout.textContent = `ÖNİZLEME · ${next.dataset.detail}`;
          setTickerMessage(`ÖNİZLEME · ${next.dataset.detail || ''}`);
        }
      }, { signal: SIG });
    });

    /* Empty click: clears active entity selection first, otherwise performs whole-first touch zoom */
    gv.addEventListener('click', (e) => {
      if (e.target.closest('.target, a, button')) return;
      if (getPinned()) { clearGraphSelection(false); return; }
      if (z > 1.01) { apply(1, .5, .5); return; }
      const r = svg.getBoundingClientRect();
      apply(2.6, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    }, { signal: SIG });

    ctl?.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-z]');
      if (!b) return;
      const [cx, cy] = center();
      apply(b.dataset.z === '+' ? z * 1.5 : b.dataset.z === '-' ? z / 1.5 : 1, b.dataset.z === '0' ? .5 : cx, b.dataset.z === '0' ? .5 : cy);
    }, { signal: SIG });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && getPinned()) { e.preventDefault(); clearGraphSelection(true); }
    }, { signal: SIG });

    gv.addEventListener('keydown', (e) => {
      const [cx, cy] = center();
      if (e.key === '+' || e.key === '=') apply(z * 1.5, cx, cy);
      else if (e.key === '-') apply(z / 1.5, cx, cy);
      else if (e.key === '0') apply(1, .5, .5);
    }, { signal: SIG });
  }

  /* ---- 7. Approved Art Plates & Six Signatures (Caravaggio light veil + nature-true 1.0/0.35 focus) ---- */
  function initArtPlates() {
    if (window.self !== window.top) return;
    /* Caravaggio directional light veil on Premier art plates (zero SVG mutation) */
    const plates = [...document.querySelectorAll('.master-premier-art, .fig figure')];
    plates.forEach((fig, idx) => {
      fig.classList.add('ag-plate-veil');
      if (!RM.matches && FINE.matches) {
        let lx = 22, ly = 16;
        const paintLight = () => {
          fig.style.setProperty('--ag-lx', `${lx.toFixed(1)}%`);
          fig.style.setProperty('--ag-ly', `${ly.toFixed(1)}%`);
        };
        fig.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch' || document.hidden) return;
          const r = fig.getBoundingClientRect();
          if (!r.width || !r.height) return;
          lx = Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100));
          ly = Math.max(8, Math.min(92, ((e.clientY - r.top) / r.height) * 100));
          scheduler.scheduleOnce(`plate-veil-${idx}`, paintLight);
        }, { passive: true, signal: SIG });
        fig.addEventListener('pointerleave', () => {
          lx = 22; ly = 16;
          scheduler.scheduleOnce(`plate-veil-${idx}`, paintLight);
        }, { passive: true, signal: SIG });
      }
    });

    /* Six Signatures on atolye.html (Kilim, Kıyı, Altı Ses, Günebakan, Nefes, Yankı) */
    const sigGrid = document.querySelector('.im');
    if (sigGrid) {
      const figs = [...sigGrid.querySelectorAll('figure')];
      const natures = [
        'Kilim · Gerçek kaynak · klip başlangıç damgalarıyla 3 dk pencereler · 825 pas başlangıcı / 544 pencere çifti · sanat onayı bekliyor',
        'Kıyı · Gerçek kaynak · 825 pas başlangıcı · durağan özel inceleme',
        'Altı Ses · veri doğrulanıyor',
        'Günebakan · 825 eşleşen pas gözlemi · durağan türetilmiş analiz',
        'Nefes · klip başlangıç damgaları · 821 aralık / 817 ardışık çift · arşiv p tekrarı HOLD',
        'Yankı · Gerçek kaynak · tahminî süre ≤10 sn: GS 5/70, VfB 8/68 · durağan levha · pres ölçümü değil'
      ];
      let pinnedIdx = null, lastFig = null;
      const bar = document.createElement('div');
      bar.className = 'hpai-sig-readout';
      bar.setAttribute('aria-live', 'polite');
      bar.textContent = 'Altı imza levhasından birini seçin (dokun / Enter) · ESC seçimi temizler.';
      sigGrid.before(bar);

      const syncSig = (hoverIdx = null) => {
        const active = hoverIdx ?? pinnedIdx;
        sigGrid.dataset.hasSelection = pinnedIdx !== null ? 'true' : 'false';
        figs.forEach((f, i) => {
          const isPin = i === pinnedIdx;
          f.dataset.agSelected = String(isPin);
          f.dataset.agHover = String(i === hoverIdx);
          f.setAttribute('aria-pressed', String(isPin));
        });
        bar.textContent = active !== null
          ? `${pinnedIdx === active ? 'SEÇİLİ' : 'ÖNİZLEME'} · ${natures[active] || figs[active]?.querySelector('h3')?.textContent || ''}`
          : 'Altı imza levhasından birini seçin (dokun / Enter) · ESC seçimi temizler.';
      };

      figs.forEach((f, i) => {
        f.classList.add('ag-plate-veil');
        f.setAttribute('tabindex', '0');
        f.setAttribute('role', 'button');
        f.setAttribute('aria-pressed', 'false');
        f.dataset.agEntity = `sig-${i + 1}`;
        f.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') syncSig(i); }, { signal: SIG });
        f.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') syncSig(null); }, { signal: SIG });
        f.addEventListener('click', () => {
          lastFig = f;
          pinnedIdx = pinnedIdx === i ? null : i;
          if (pinnedIdx !== null) bus.select({ eventId: `sig-${i + 1}` });
          else bus.clear();
          syncSig(null);
        }, { signal: SIG });
        f.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.click(); }
          else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); figs[(i + 1) % figs.length].focus(); }
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); figs[(i - 1 + figs.length) % figs.length].focus(); }
          else if (e.key === 'Escape' && pinnedIdx !== null) {
            e.preventDefault(); pinnedIdx = null; bus.clear(); syncSig(null);
            lastFig?.focus({ preventScroll: true });
          }
        }, { signal: SIG });
      });
    }
  }

  /* ---- 8. Passive Reading Progress Hairline + Non-Hiding Editorial Reveal ---- */
  function initEditorialMotion() {
    if (window.self !== window.top) return;
    /* Subtle reading progress hairline on editorial/article routes */
    if (/^\/(premier-|yazi\/|makale|manifesto|kultur|kimlik|atolye)/.test(location.pathname) && !document.querySelector('.hpai-read-progress')) {
      const bar = document.createElement('div');
      bar.className = 'hpai-read-progress';
      bar.setAttribute('aria-hidden', 'true');
      document.body.prepend(bar);
      // Progress follows the actual long-form text, never the footer/menu.
      const article = document.querySelector('main article.gv#govde, main article.prose');
      const articleTimeline = article && CSS.supports?.('view-timeline: --hpa-reading block') &&
        CSS.supports?.('timeline-scope: --hpa-reading') && CSS.supports?.('animation-range: contain');
      if (article) {
        article.setAttribute('data-hpa-reading-source', '');
        bar.dataset.hpaReading = articleTimeline ? 'native' : 'fallback';
      }
      if ((article ? !articleTimeline : !CSS.supports?.('animation-timeline: scroll()')) && !RM.matches) {
        const updateProg = () => {
          const box = article?.getBoundingClientRect();
          const topInset = 72, bottomInset = window.innerWidth < 760 ? 60 : 0;
          const max = Math.max(1, box ? box.height - window.innerHeight + topInset + bottomInset : document.documentElement.scrollHeight - window.innerHeight);
          const pos = box ? topInset - box.top : window.scrollY;
          bar.style.transform = `scaleX(${Math.min(1, Math.max(0, pos / max)).toFixed(4)})`;
        };
        window.addEventListener('scroll', () => scheduler.scheduleOnce('read-progress', updateProg), { passive: true, signal: SIG });
        if (article) window.addEventListener('resize', () => scheduler.scheduleOnce('read-progress', updateProg), { passive: true, signal: SIG });
        updateProg();
      }
    }

    /* Non-hiding IntersectionObserver editorial cadence */
    if (!RM.matches && 'IntersectionObserver' in window) {
      const targets = [...document.querySelectorAll('.hpai-card, .kpi-cell, .im figure')];
      if (targets.length) {
        const revIO = new IntersectionObserver((entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              e.target.classList.add('hpai-in');
              revIO.unobserve(e.target);
            }
          }
        }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
        targets.forEach((el) => {
          if (el.getBoundingClientRect().top < window.innerHeight * 0.95) el.classList.add('hpai-in');
          else revIO.observe(el);
        });
        SIG.addEventListener('abort', () => revIO.disconnect());
      }
    }
  }

  /* ---- 9. Unified Footer Binding (zero new RAF or bus) ---- */
  function initFooter() {
    const root = document.querySelector('[data-hp-footer]');
    if (!root || root.dataset.hpBound === 'true') return;
    root.dataset.hpBound = 'true';
    let io = null, done = false;
    const reveal = () => { if (done) return; done = true; root.classList.add('is-visible'); io?.disconnect(); };
    if (RM.matches || !('IntersectionObserver' in window)) reveal();
    else {
      io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) reveal(); }, { threshold: 0.05 });
      io.observe(root);
      SIG.addEventListener('abort', () => io.disconnect());
    }
    const btn = root.querySelector('[data-hp-fx="to-top"]');
    btn?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: RM.matches ? 'auto' : 'smooth' });
      const target = document.querySelector('main') || document.body;
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }, { signal: SIG });
  }

  /* ---- 10. The Pudding 3-Stage Natural Scrollytelling (Premier narrative, native scroll + IO, zero scrolljacking) ---- */
  function initPremierScrolly() {
    const root = document.getElementById('hpa-kislyak-scrolly');
    if (!root) return;
    const steps = [...root.querySelectorAll('[data-scrolly-step]')];
    const btns = [...root.querySelectorAll('[data-scrolly-btn]')];
    const titleEl = root.querySelector('[data-scrolly-title]');
    const noteEl = root.querySelector('[data-scrolly-note]');
    const barsEl = root.querySelector('[data-scrolly-bars]');
    if (!steps.length || !barsEl) return;

    const STAGES = [
      {
        id: 'baglanti',
        title: '01 · Bağlantı: hacim ve ilerletme',
        note: 'SportsBase RPL (27.12.2026) · 28 LCDM/CDM/RCDM akranı (≥900 dk) · betimsel kıyas.',
        rows: [
          { label: 'Pas / 90', val: 56.75, ref: 45.0, max: 65, display: '56,75 (2./28)', refDisplay: '853/988 isabet', tone: 'pos' },
          { label: 'İlerletici pas / 90', val: 11.43, ref: 8.79, max: 14, display: '11,43 (5./28)', refDisplay: 'Medyan 8,79', tone: 'pos' },
          { label: 'İsabetli ilerletici / 90', val: 8.50, ref: 6.06, max: 14, display: '8,50 (5./28)', refDisplay: 'Medyan 6,06', tone: 'pos' }
        ]
      },
      {
        id: 'uretim',
        title: '02 · Üretim: ceza alanına erişim ve GS kesiti',
        note: 'GS 18.12.2026 kesiti farklı lig/bağlamdadır; doğrudan uyum tahmini değildir.',
        rows: [
          { label: 'Kislyak · Ceza alanına pas / 90', val: 5.17, ref: 1.58, max: 10, display: '5,17 (50/90)', refDisplay: 'RPL medyan 1,58', tone: 'pos' },
          { label: 'Gabriel Sara (GS) · İlerletici / 90', val: 10.12, ref: 8.79, max: 14, display: '10,12', refDisplay: 'Ceza alanı 9,02', tone: 'neutral' },
          { label: 'Lucas Torreira (GS) · İlerletici / 90', val: 8.41, ref: 8.79, max: 14, display: '8,41', refDisplay: 'Kayıp 3,30/90', tone: 'neutral' }
        ]
      },
      {
        id: 'bedel',
        title: '03 · Bedel: savunma düellosu ve top kaybı',
        note: 'HOLD: Kayıp sonrası konum/mesafe için senkron tracking verisi mevcut değildir.',
        rows: [
          { label: 'Savunma düellosu kazanım %', val: 44.17, ref: 50.0, max: 100, display: '%44,17 (53/120)', refDisplay: 'Medyan %50,00', tone: 'neg' },
          { label: 'Top kaybı / 90', val: 5.11, ref: 4.14, max: 8, display: '5,11', refDisplay: 'Medyan 4,14', tone: 'neg' },
          { label: 'Kazanılan sav. düellosu / 90', val: 3.04, ref: 4.10, max: 8, display: '3,04 (24./28)', refDisplay: 'Rol havuzu 28', tone: 'neg' }
        ]
      }
    ];

    let current = 0;
    const paint = (idx) => {
      const s = STAGES[idx] || STAGES[0];
      current = idx;
      root.dataset.activeStage = String(idx);
      steps.forEach((el, i) => {
        el.dataset.active = String(i === idx);
        el.setAttribute('aria-current', i === idx ? 'step' : 'false');
      });
      btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
      if (titleEl) titleEl.textContent = s.title;
      if (noteEl) noteEl.textContent = s.note;
      barsEl.innerHTML = s.rows.map((r) => {
        const pct = Math.min(100, Math.max(4, (r.val / r.max) * 100)).toFixed(1);
        const refPct = Math.min(100, Math.max(2, (r.ref / r.max) * 100)).toFixed(1);
        return `<div class="hpa-scrolly-row is-${r.tone}"><div class="hpa-scrolly-meta"><span>${esc(r.label)}</span><strong>${esc(r.display)}</strong></div>` +
          `<div class="hpa-scrolly-track" role="img" aria-label="${esc(r.label)}: ${esc(r.display)}, ${esc(r.refDisplay)}"><span class="hpa-scrolly-fill" style="width:${pct}%"></span><span class="hpa-scrolly-ref" style="left:${refPct}%"></span></div>` +
          `<small>${esc(r.refDisplay)}</small></div>`;
      }).join('');
      bus.select({ family: 'roles', playerId: 'kislyak', eventId: `scrolly-${s.id}` });
    };

    const setStage = (idx) => {
      if (idx === current && barsEl.children.length) return;
      scheduler.scheduleOnce('kislyak-scrolly', () => paint(idx), { allowReducedMotion: true });
    };

    let manualY = null;
    btns.forEach((b, i) => {
      b.addEventListener('click', () => {
        manualY = scrollY;
        setStage(i);
      }, { signal: SIG });
    });

    // One native scroll authority: read the line below the sticky evidence stage on mobile.
    // No extra observer/timer/RAF loop; use the existing scheduler and retain keyboard choice.
    const stageEl = root.querySelector('.hpa-scrolly-stage');
    const pickReadingStep = () => {
      if (manualY !== null && Math.abs(scrollY - manualY) <= 8) return;
      manualY=null;
      const box = root.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= innerHeight) return;
      const s = stageEl?.getBoundingClientRect();
      const y = innerWidth < 900 && s && getComputedStyle(stageEl).position === 'sticky'
        ? Math.min(innerHeight - 36, Math.max(innerHeight * .53, s.bottom + (innerHeight - s.bottom) * .4))
        : innerHeight * .54;
      let best = 0, distance = Infinity;
      steps.forEach((el,i) => {
        const r = el.getBoundingClientRect(), d = Math.abs((r.top+r.bottom)/2-y);
        if (d < distance) { best=i; distance=d; }
      });
      if (best !== current) setStage(best);
    };
    window.addEventListener('scroll', () => scheduler.scheduleOnce('kislyak-reading-line',pickReadingStep,{allowReducedMotion:true}), { passive:true,signal:SIG });
    window.addEventListener('resize', () => scheduler.scheduleOnce('kislyak-reading-line',pickReadingStep,{allowReducedMotion:true}), { passive:true,signal:SIG });
    paint(0);
  }

  const boot = () => {
    if (/^\/(lab\/|harita|kimlik|yazi\/index|gorsel\/index|lab\.html)/.test(location.pathname)) document.body.classList.add('hpai-room');
    initNav();
    initPitch();
    initGraphView();
    initArtPlates();
    initEditorialMotion();
    initFooter();
    initPremierScrolly();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
