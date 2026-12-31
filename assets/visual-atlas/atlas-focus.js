/* Collapses the three legacy graph rooms into one tabbed focus (no content removed; iframes load on first open). */
(()=>{const secs=[...document.querySelectorAll('main > section.hp-edition-section')].filter(s=>s.querySelector('iframe'));if(secs.length<2)return;
const wrap=document.createElement('section');wrap.className='va-families';wrap.setAttribute('aria-labelledby','va-fam-title');
wrap.innerHTML='<h2 id="va-fam-title">Aynı oyun, üç geometri.</h2><p class="va-lede">Ağ, geometri ve yoğunluk: her seferinde tek bir okuma.</p><div class="va-tabs" role="tablist" aria-label="Grafik odası"></div>';
const tabs=wrap.querySelector('.va-tabs');secs[0].before(wrap);const btns=[];
function show(i,focus){secs.forEach((s,j)=>{s.hidden=j!==i;const f=s.querySelector('iframe');if(j===i&&f&&!f.src&&f.dataset.src)f.src=f.dataset.src});btns.forEach((b,j)=>{b.setAttribute('aria-selected',String(j===i));b.tabIndex=j===i?0:-1});if(focus)btns[i].focus()}
secs.forEach((s,i)=>{const h=s.querySelector('h2').textContent,f=s.querySelector('iframe');s.setAttribute('role','tabpanel');s.id='va-fam-'+i;
 if(i>0&&f&&f.src){f.dataset.src=f.getAttribute('src');f.removeAttribute('src')}
 const b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-controls',s.id);b.textContent=String(i+1).padStart(2,'0')+' · '+h;b.addEventListener('click',()=>show(i));
 b.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show((i+1)%secs.length,true);if(e.key==='ArrowLeft')show((i+secs.length-1)%secs.length,true)});tabs.append(b);btns.push(b);wrap.append(s)});
show(0)})();
