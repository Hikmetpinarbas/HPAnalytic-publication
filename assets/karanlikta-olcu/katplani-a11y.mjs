/* HPAnalytic Kat Plani Focus & ARIA Controller (zero motion scheduler) */
const panel = document.getElementById("katplani");
const triggers = Array.from(document.querySelectorAll('a[href="#katplani"]'));
const closeLinks = panel ? Array.from(panel.querySelectorAll('a[href="#kapat"]')) : [];
let lastTrigger = null;
const originalInert = new Map();
function syncBackground(open) {
 if(open){for(const el of document.querySelectorAll('main,footer.hp-footer')){if(el.contains(panel)||originalInert.has(el))continue;originalInert.set(el,el.inert);el.inert=true;}}
 else {for(const [el,value] of originalInert)el.inert=value;originalInert.clear();}
}

function getFocusable(root) {
  if (!root) return [];
  return Array.from(
    root.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null);
}

function syncState() {
  if (!panel) return;
  const open = window.location.hash === "#katplani";
  panel.setAttribute("aria-hidden", open ? "false" : "true");
  syncBackground(open);
  for (const t of triggers) {
    t.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (open) {
    const focusables = getFocusable(panel);
    if (focusables.length > 0) {
      focusables[0].focus({ preventScroll: true });
    }
  } else if (lastTrigger && document.contains(lastTrigger)) {
    lastTrigger.focus({ preventScroll: true });
    lastTrigger = null;
  }
}

for (const t of triggers) {
  t.setAttribute("aria-controls", "katplani");
  t.setAttribute("aria-expanded", "false");
  t.addEventListener("click", () => {
    lastTrigger = t;
  });
}

for (const c of closeLinks) {
  c.addEventListener("click", (ev) => {
    if (window.location.hash === "#katplani") {
      ev.preventDefault();
      window.location.hash = "#kapat";
    }
  });
}

document.addEventListener("keydown", (ev) => {
  if (!panel || window.location.hash !== "#katplani") return;
  if (ev.key === "Escape") {
    ev.preventDefault();
    window.location.hash = "#kapat";
    return;
  }
  if (["ArrowUp","ArrowDown","Home","End"].includes(ev.key)) {
    const links=Array.from(panel.querySelectorAll('.katplani-liste a,.katplani-rotalar a')).filter(el=>el.offsetParent!==null);
    const i=links.indexOf(document.activeElement);
    if(i>=0) {ev.preventDefault(); const next=ev.key==="Home"?0:ev.key==="End"?links.length-1:(i+(ev.key==="ArrowDown"?1:-1)+links.length)%links.length; links[next].focus({preventScroll:true});}
    return;
  }
  if (ev.key === "Tab") {
    const focusables = getFocusable(panel);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (ev.shiftKey && document.activeElement === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault();
      first.focus();
    }
  }
});

if(panel) {
 panel.addEventListener('click',ev=>{if(window.location.hash==='#katplani'&&ev.target===panel){ev.preventDefault();window.location.hash='#kapat';}});
 panel.addEventListener('pointermove',ev=>{if(window.location.hash!=='#katplani'||ev.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches||!matchMedia('(hover: hover) and (pointer: fine)').matches||document.hidden)return;
 const r=panel.getBoundingClientRect(),sch=window.__AG_SCHEDULER__;if(!r.width||!r.height||!sch?.scheduleOnce)return;
 const x=Math.max(8,Math.min(92,100*(ev.clientX-r.left)/r.width)),y=Math.max(8,Math.min(92,100*(ev.clientY-r.top)/r.height));
 sch.scheduleOnce('hpa-nav-light-floorplan',()=>{if(location.hash!=='#katplani')return;panel.style.setProperty('--hpa-nav-lx',x+'%');panel.style.setProperty('--hpa-nav-ly',y+'%')});
 },{passive:true});
}
window.addEventListener("hashchange", syncState);
syncState();
