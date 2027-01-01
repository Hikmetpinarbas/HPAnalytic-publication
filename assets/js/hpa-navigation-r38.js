/* Progressive navigation: reuse the existing search route and native links. */
(() => {
  'use strict';
  // Resolve from this script, not the current route: nested pages share one search.
  const scriptUrl = document.currentScript?.src;
  const searchUrl = scriptUrl ? new URL('../../arama.html', scriptUrl).href
    : 'https://hpanalytic.com/arama.html'; // portable review intercepts this link
  const main = document.querySelector('main');
  if (main) {
    if (!main.id) main.id = 'hpa-main-content';
    const skip = document.createElement('a');
    skip.className = 'hpa-skip-r38';
    skip.href = '#' + main.id;
    skip.textContent = 'İçeriğe geç';
    skip.addEventListener('click', () => {
      if (!main.hasAttribute('tabindex')) main.tabIndex = -1;
      main.focus({preventScroll:true});
    });
    document.body.prepend(skip);
  }
  const search = document.getElementById('ag-q');

  // Local, curated route index; no query leaves the device.
  const commandRoutes = [{"t": "Ana sayfa", "u": "/", "c": "HPAnalytic"}, {"t": "Yazılar", "u": "/yazi/", "c": "HPAnalytic"}, {"t": "Hakkımızda", "u": "/kimlik.html", "c": "HPAnalytic"}, {"t": "Site haritası", "u": "/harita.html", "c": "HPAnalytic"}, {"t": "Görsel kaynakları", "u": "/cover-credits-r117.html", "c": "HPAnalytic"}, {"t": "English edition", "u": "/en/", "c": "HPAnalytic"}, {"t": "Matvey Kislyak", "u": "/premier-kislyak.html", "c": "Premier"}, {"t": "Winsley Boteli", "u": "/premier-boteli.html", "c": "Premier"}, {"t": "Anis Hadj Moussa", "u": "/premier-hadj-moussa.html", "c": "Premier"}, {"t": "Beşiktaş’ın dört stoper adayı", "u": "/premier-besiktas-stoper.html", "c": "Premier"}, {"t": "Matvey Kislyak (EN)", "u": "/en/premier-kislyak.html", "c": "Premier"}, {"t": "Winsley Boteli (EN)", "u": "/en/premier-boteli.html", "c": "Premier"}, {"t": "Anis Hadj Moussa (EN)", "u": "/en/premier-hadj-moussa.html", "c": "Premier"}, {"t": "Beşiktaş CB candidates (EN)", "u": "/en/premier-besiktas-stoper.html", "c": "Premier"}];
  const fold = value => value.toLocaleLowerCase('tr').normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();
  let palette = null, opener = null;
  function openPalette() {
    if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return false;
    if (!palette) {
      const dialog = document.createElement('dialog');
      dialog.className = 'hpa-command-r42';
      dialog.setAttribute('aria-label','Site içinde ara');
      const label = document.createElement('label');
      label.textContent = 'Site içinde ara';
      const input = document.createElement('input');
      input.type = 'search'; input.placeholder = 'Oyuncu, yazı veya bölüm…';
      input.autocomplete = 'off'; label.append(input);
      const list = document.createElement('ul');
      const count = document.createElement('p');
      count.className = 'hpa-command-count'; count.setAttribute('aria-live','polite');
      const close = document.createElement('button');
      close.type = 'button'; close.textContent = 'Kapat';
      close.addEventListener('click',()=>dialog.close());
      dialog.append(label,close,count,list);
      const draw = () => {
        const words = fold(input.value).split(' ').filter(Boolean);
        const hits = commandRoutes.filter(r=>words.every(w=>fold(r.t+' '+r.c+' '+r.u).includes(w)));
        count.textContent = hits.length ? hits.length+' sonuç' : 'Sonuç bulunamadı';
        list.replaceChildren(...hits.map(r=>{
          const li = document.createElement('li'), a = document.createElement('a');
          a.href = new URL(r.u,searchUrl).href;
          const title = document.createElement('span'), meta = document.createElement('small');
          title.textContent=r.t; meta.textContent=r.c; a.append(title,meta); li.append(a);
          a.addEventListener('click',()=>dialog.close());
          return li;
        }));
      };
      input.addEventListener('input',draw);
      dialog.addEventListener('keydown',e=>{
        if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
        const links=[...list.querySelectorAll('a')];
        if (!links.length) return;
        const i=links.indexOf(document.activeElement);
        e.preventDefault();
        if (e.key==='ArrowUp' && i<=0) input.focus();
        else {
          const next=links[Math.min(links.length-1,Math.max(0,i+(e.key==='ArrowDown'?1:-1)))];
          next.focus({preventScroll:true});
          const li=next.parentElement;
          if(li.offsetTop < list.scrollTop) list.scrollTop=li.offsetTop;
          else if(li.offsetTop+li.offsetHeight>list.scrollTop+list.clientHeight)
            list.scrollTop=li.offsetTop+li.offsetHeight-list.clientHeight;
        }
      });
      dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
      dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true});opener=null});
      document.body.append(dialog);
      palette={dialog,input,draw};
    }
    if (palette.dialog.open) return true;
    opener=document.activeElement;
    palette.input.value=''; palette.draw(); palette.dialog.showModal(); palette.input.focus();
    return true;
  }
  // Existing search links stay valid without JS and in unsupported browsers.
  document.addEventListener('click',e=>{
    if (e.defaultPrevented || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || search) return;
    const a=e.target.closest?.('a[href]');
    if (!a || a.hasAttribute('download') || a.target) return;
    let url; try {url=new URL(a.href,searchUrl)} catch {return}
    const target=new URL(searchUrl);
    if(url.origin===target.origin && url.pathname===target.pathname && !url.search && !url.hash && openPalette()) e.preventDefault();
  });

  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.repeat || e.altKey) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !search) {
      // Do not steal shortcuts from an open dialog.
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not([aria-hidden="true"])')) return;
      e.preventDefault();
      if (openPalette()) return;
      const link = document.createElement('a');
      link.href = searchUrl;
      link.hidden = true;
      document.body.append(link);
      link.click(); // let the normal navigation / review bridge handle it
      link.remove();
    }
  });
  if (search) {
    const query = new URLSearchParams(location.search).get('q');
    if (query) {
      search.value = query.slice(0, 160);
      search.dispatchEvent(new Event('input', {bubbles:true}));
    }
    search.addEventListener('keydown', e => {
      if (e.key === 'Escape' && search.value) {
        e.preventDefault(); search.value = '';
        search.dispatchEvent(new Event('input', {bubbles:true}));
      }
      if (e.key === 'ArrowDown') {
        const first = document.querySelector('#ag-results a');
        if (first) { e.preventDefault(); first.focus(); }
      }
    });
    document.getElementById('ag-results')?.addEventListener('keydown', e => {
      if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
      const links = [...document.querySelectorAll('#ag-results a')];
      const i = links.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      if (e.key === 'ArrowUp' && i === 0) search.focus();
      else links[Math.max(0, Math.min(links.length-1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
    });
  }
})();
