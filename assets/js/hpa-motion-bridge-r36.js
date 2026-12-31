/* HPAnalytic R36: shared motion contract. Load after local GSAP and before shell.
 * The GSAP ticker advances registered HPA tasks; native scroll and touch remain
 * authoritative. ScrollTrigger, D3 and optional WebGL retain their own APIs.
 * No permanent HPA animation task is registered by this bridge.
 */
(() => {
  'use strict';
  if (window.__AG_SCHEDULER__ || !window.gsap?.ticker) return;
  const G = window.gsap, mq = matchMedia('(prefers-reduced-motion: reduce)');
  if (window.ScrollTrigger) G.registerPlugin(window.ScrollTrigger);
  const tasks = new Map(), shots = new Map(), handoffs = new Map(), ac = new AbortController();
  let hidden = document.hidden, suspended = false, reduced = mq.matches;
  let attached = false, inTick = false, dead = false, last = 0, frames = 0, slow = 0;
  const visible = el => {
    if (!el?.getBoundingClientRect) return true;
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const e of entries) for (const t of tasks.values())
      if (t.element === e.target) t.visible = e.isIntersecting;
    sch.sync();
  }, { threshold: 0.01 }) : null;
  function active() {
    if (dead || hidden || suspended) return false;
    if (shots.size) return true;
    for (const t of tasks.values()) if (t.visible && (!reduced || t.ignoreReducedMotion)) return true;
    return false;
  }
  function telemetry() {
    window.__AG_MOTION_TELEMETRY__ = Object.freeze({
      activeRafLoops: attached ? 1 : 0, clock: 'gsap-ticker',
      registeredTasks: tasks.size, pendingOneShots: shots.size,
      visibleTasks: [...tasks.values()].filter(t => t.visible).length,
      pausedByVisibility: hidden || suspended, pausedByReducedMotion: reduced,
      frameCount: frames, slowFrames: slow, scrollAuthority: 'native'
    });
  }
  function frame() {
    if (!active()) { sync(); return; }
    inTick = true;
    const now = performance.now(), dt = Math.min(50, Math.max(0, now - last));
    last = now; frames++; if (dt > 24) slow++;
    const pending = [...shots.values()]; shots.clear();
    for (const fn of pending) { try { fn(now, dt); } catch {} }
    for (const [id, t] of [...tasks]) {
      if (t.visible && (!reduced || t.ignoreReducedMotion)) {
        try { if (t.fn(now, dt) === false) unregister(id); } catch { unregister(id); }
      }
    }
    inTick = false;
    if (!active()) sync();
    else if (frames % 60 === 0) telemetry();
  }
  function sync() {
    if (inTick) return;
    const run = active();
    if (run && !attached) {
      attached = true; last = performance.now(); G.ticker.add(frame);
    } else if (!run && attached) {
      attached = false; G.ticker.remove(frame);
    }
    telemetry();
  }
  function unobserveIfUnused(el) {
    if (!el) return;
    for (const t of tasks.values()) if (t.element === el) return;
    io?.unobserve(el);
  }
  function unregister(id) {
    const old = tasks.get(id); if (!old) return;
    tasks.delete(id); unobserveIfUnused(old.element); sync();
  }
  const sch = {
    get reducedMotion() { return reduced; },
    isPaused() { return hidden || suspended || reduced; },
    hasActiveTask: active, sync, publishTelemetry: telemetry,
    register(id, fn, {element = null, ignoreReducedMotion = false} = {}) {
      if (dead || typeof fn !== 'function') return () => {};
      const old = tasks.get(id);
      const task = {id, fn, element, ignoreReducedMotion, visible: visible(element)};
      tasks.set(id, task);
      if (old && old.element !== element) unobserveIfUnused(old.element);
      if (element) io?.observe(element);
      sync(); return () => { if (tasks.get(id) === task) unregister(id); };
    },
    unregister,
    scheduleOnce(id, fn, {allowReducedMotion = false} = {}) {
      if (dead || hidden || suspended || typeof fn !== 'function') return;
      if (reduced && !allowReducedMotion) { try { fn(performance.now(), 0); } catch {} return; }
      shots.set(id, fn); sync();
    },
    destroy() {
      clearHandoffs();
      // Legacy shell may call destroy on a BFCache pagehide. Resume on pageshow.
      if (suspended) return;
      dead = true; tasks.clear(); shots.clear(); io?.disconnect(); sync(); ac.abort();
    }
  };
  try { Object.defineProperty(window, '__AG_SCHEDULER__', {value: sch, writable: false, configurable: true}); }
  catch { io?.disconnect(); return; }
  document.documentElement.dataset.hpaMotionCore = 'gsap-ticker';
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (hidden) {shots.clear();clearHandoffs();}
    sync();
  }, {signal: ac.signal});
  mq.addEventListener('change', () => { reduced = mq.matches; sync(); }, {signal: ac.signal});
  window.addEventListener('pagehide', e => {
    suspended = true; shots.clear(); clearHandoffs(); sync();
    if (!e.persisted) { suspended = false; sch.destroy(); }
  }, {signal: ac.signal});
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    suspended = false; hidden = document.hidden; reduced = mq.matches;
    for (const t of tasks.values()) t.visible = visible(t.element);
    sync();
  }, {signal: ac.signal});
  // D3 owns geometry and selection; GSAP owns only the brief visual handoff
  // after an actual chart-mode change. No dummy data, resize or page scroll.
  function finishHandoff(root, record, kill=false) {
    if (handoffs.get(root)!==record) return;
    handoffs.delete(root);
    if(kill)record.tween?.kill();
    if(record.opacity)record.svg.style.setProperty('opacity',record.opacity,record.priority);
    else record.svg.style.removeProperty('opacity');
  }
  function clearHandoffs() {
    for (const [root,record] of [...handoffs]) finishHandoff(root,record,true);
  }
  if (G.fromTo) {
    document.addEventListener('hpa:chart-slide', e => {
      if (reduced || hidden || suspended) return;
      const root=e.target, svg=root?.querySelector?.('svg');
      if (!svg) return;
      const old=handoffs.get(root);
      if(old)finishHandoff(root,old,true);
      const record={svg,opacity:svg.style.getPropertyValue('opacity'),priority:svg.style.getPropertyPriority('opacity'),tween:null};
      handoffs.set(root,record);
      record.tween=G.fromTo(svg,{opacity:.82},{opacity:1,duration:.24,ease:'power2.out',
        onComplete:()=>finishHandoff(root,record)});
    },{signal:ac.signal});
    mq.addEventListener('change',()=>{if(mq.matches)clearHandoffs();},{signal:ac.signal});
  }
  telemetry();
})();
