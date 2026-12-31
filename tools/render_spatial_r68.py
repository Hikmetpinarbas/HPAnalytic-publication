from pathlib import Path
import json
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from mplsoccer import Pitch
from PIL import Image
r=Path(__file__).resolve().parents[1];d=json.loads((r/'assets/data/spatial-r68.json').read_text())
(r/'graphics/r68').mkdir(parents=True,exist_ok=True);(r/'og/r68').mkdir(parents=True,exist_ok=True)
plt.rcParams.update({'svg.fonttype':'none','font.family':'DejaVu Sans'})
fig=plt.figure(figsize=(12,6.3),dpi=100,facecolor='#0a0a0c')
ax=fig.add_axes([.06,.09,.88,.66])
p=Pitch(pitch_type='uefa',pitch_color='#0f0f13',line_color='#8a8a93',linewidth=1.5,stripe=True,stripe_color='#14151a')
p.draw(ax=ax)
for s in d['shots']:
 if s['team']!=d['teams'][0]:continue
 ax.scatter(s['x'],68-s['y'],s=22+15*s['shots'],c='#ff6b35' if s.get('goals') else '#b4ff39',edgecolors='#0a0a0c',linewidths=.7,zorder=4)
fig.text(.06,.94,'HPANALYTIC  /  SAHA DENEYİMİ',color='#b4ff39',fontsize=11,weight='bold')
fig.text(.06,.82,'Şut Evreni',color='#f4f2ec',fontsize=36,fontfamily='DejaVu Serif')
fig.text(.94,.84,'Galatasaray – FC Barcelona  ·  13.10.2026',color='#8a8a93',fontsize=11,ha='right')
fig.text(.06,.035,'SportsBase  ·  5 m bölge özeti  ·  turuncu: gol içeren bölge',color='#8a8a93',fontsize=9)
fig.savefig(r/'og/r68/spatial-link.jpg',dpi=100,facecolor=fig.get_facecolor(),pil_kwargs={'quality':92})
plt.close(fig)
fig,ax=plt.subplots(figsize=(10.5,6.8),facecolor='#0a0a0c');p.draw(ax=ax)
for s in d['shots']:
 if s['team']==d['teams'][0]:ax.scatter(s['x'],68-s['y'],s=20+12*s['shots'],c='#ff6b35' if s.get('goals') else '#b4ff39',zorder=4)
fig.savefig(r/'graphics/r68/shot-fallback.svg',facecolor=fig.get_facecolor(),bbox_inches='tight');plt.close(fig)
f=r/'graphics/r68/shot-fallback.svg';f.write_text('\n'.join(x.rstrip() for x in f.read_text().splitlines())+'\n')
print('Mplsoccer pitch fallbacks and 1200x630 social card ready')
