from pathlib import Path
import re,json,math,html
import os
os.chdir(Path(__file__).resolve().parents[1])
p=Path('premier-besiktas-stoper.html');s=p.read_text()
raw=Path('assets/mercek-r114/carousel-data.js').read_text()
cards=json.loads(raw.split('=',1)[1].strip().rstrip(';'))['besiktas-stoper']
roles=[
 ('Amir Rrahmani','rrahmani-signature','Rrahmani · ilk top','Amir Rrahmani · hava mücadelesi',[(cards[2]['metrics'][0],cards[2]['players'][0]['values'][0]),(cards[2]['metrics'][1],cards[2]['players'][0]['values'][1])], '1.258 dk · hava mücadelesi kesiti'),
 ('Nikola Milenković','milenkovic','Milenković · ilk pas ve hava','Nikola Milenković · rol karşılaştırması',[(cards[3]['metrics'][0],cards[3]['players'][0]['values'][0]),(cards[4]['metrics'][1],cards[4]['players'][0]['values'][1])], '905 dk · progresif pas ve hava kesitleri'),
 ('Léo Pereira','pereira','Pereira · sol taraftan çıkış','Léo Pereira · rol karşılaştırması',[(cards[5]['metrics'][0],cards[5]['players'][0]['values'][0]),(cards[5]['metrics'][1],cards[5]['players'][0]['values'][1])], '2.914 dk · eşleşen lig kesiti'),
 ('Oumar Solet','solet','Solet · topla çıkış','Oumar Solet · rol karşılaştırması',[(cards[7]['metrics'][0],cards[7]['players'][0]['values'][0]),(cards[7]['metrics'][1],cards[7]['players'][0]['values'][1])], '985 dk · eşleşen lig kesiti')]
def fmt(v):return f'{v:.2f}'.rstrip('0').rstrip('.').replace('.',',')
figs=[]
for name,key,title,_,metrics,scope in roles:
 rings='';labels=[];data=[]
 for i,(m,v) in enumerate(metrics):
  r=[61,44][i];col=['#B4FF39','#D6D8CF'][i];circ=2*math.pi*r
  label=m['label'].replace('Hava mücadelesi kazanma','Hava kazanma').replace('Hava mücadelesi','Hava mücadelesi').replace('Savunma mücadelesi kazanma','Savunma kazanma')
  val=fmt(v)+(' %' if m['unit']=='%' else ' '+m['unit'])
  mx=m['max'];data.append(val);labels.append(label)
  rings+=f'<g role="button" tabindex="0" data-ring="{i}" data-value="{html.escape(val)}" aria-label="{html.escape(label)} · {html.escape(val)}" aria-pressed="{str(i==0).lower()}"><circle class="cb-track" cx="76" cy="76" r="{r}" fill="none" stroke="#2a2a33" stroke-width="8"/><circle cx="76" cy="76" r="{r}" fill="none" stroke="{col}" stroke-width="8" stroke-dasharray="{circ*min(1,v/mx):.3f} {circ:.3f}" transform="rotate(-90 76 76)"/><circle cx="76" cy="76" r="{r}" fill="none" stroke="transparent" stroke-width="15"/></g>'
  scale='100' if m['unit']=='%' else fmt(mx)
  labels[-1]+=f' · {val} (0–{scale})'
 kind='Veri imzası · fotoğraf bekleniyor' if key=='rrahmani-signature' else 'Kaynak fotoğraf'
 fig=f'<figure class="hpa-cb-figure" data-cb-r117><img src="/assets/cover-r117/portraits/{key}.webp" alt="{html.escape(name)} · {kind}" width="400" height="460" loading="lazy"><svg viewBox="0 0 152 152" role="group" aria-label="{html.escape(name)} ölçüleri">{rings}<text data-center x="76" y="81" fill="#F4F2EC" font-size="13" text-anchor="middle" font-family="monospace" pointer-events="none">{html.escape(data[0])}</text></svg><figcaption><span class="cb-k">Mercek · {html.escape(title)}</span><div class="cb-name">{html.escape(name)}</div><span class="cb-value">Dış · {html.escape(labels[0])}<br>İç · {html.escape(labels[1])}</span><p class="cb-scope">{scope}. {kind}. <a href="/cover-credits-r117.html">Künye</a></p></figcaption></figure>'
 figs.append(fig)
old=re.compile(r'<figure class="hpa-cb-figure" data-cb-r117>.*?</figure>',re.S)
assert len(old.findall(s))==4
it=iter(figs);s=old.sub(lambda m:next(it),s);p.write_text(s)
