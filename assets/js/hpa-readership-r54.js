/* Read only a publisher-reviewed, country-aggregated export. No tracking or inferred visitors. */
(()=>{'use strict';
const paths=new Set(['/premier-kislyak.html','/premier-besiktas-stoper.html','/premier-hadj-moussa.html','/premier-boteli.html']);
if(!paths.has(location.pathname))return;
fetch('/assets/data/readership-aggregate.json',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(d=>{
 if(d?.schema!=='hpa.readership.aggregate.v1'||d.status!=='approved'||!d.period||!d.articles)return;
 const a=d.articles[location.pathname],p=d.period;
 if(!a||!Number.isSafeInteger(a.country_count)||a.country_count<2||!/^\d{4}-\d{2}-\d{2}$/.test(p.start)||!/^\d{4}-\d{2}-\d{2}$/.test(p.end))return;
 const days=(Date.parse(p.end)-Date.parse(p.start))/86400000+1;
 if(!Number.isFinite(days)||days<1||days>31||Date.parse(p.end)>Date.now())return;
 const h=document.querySelector('h1');if(!h)return;
 const n=document.createElement('p');n.className='hpa-readership';n.textContent='Son '+days+' günlük ölçümde en az '+a.country_count+' ülkeden görüntülendi.';
 n.title=p.start+' – '+p.end+' · Ülke bazında toplulaştırılmış görüntüleme';h.insertAdjacentElement('afterend',n);
}).catch(()=>{});
})();
