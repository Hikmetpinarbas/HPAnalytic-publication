from pathlib import Path
import json,matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Wedge
from mplsoccer import Pitch
r=Path(__file__).resolve().parents[1];d=json.loads((r/'assets/data/spatial-r68.json').read_text());t=json.loads((r/'assets/data/t1-r68.json').read_text());tm='Galatasaray' if 'Galatasaray' in d['teams'] else d['teams'][0]
out=r/'og/r68';out.mkdir(parents=True,exist_ok=True)
bg='#0a0a0c';lime='#b4ff39';orange='#ff6b35';ink='#f4f2ec';mut='#8a8a93'
def canvas(title,sub):
 fig=plt.figure(figsize=(12,6.3),dpi=100,facecolor=bg)
 fig.text(.06,.94,'HPANALYTIC  /  SAHA DENEYİMİ',color=lime,fontsize=11,weight='bold')
 fig.text(.06,.81,title,color=ink,fontsize=34,fontfamily='DejaVu Serif')
 fig.text(.94,.84,sub,color=mut,fontsize=10,ha='right')
 fig.text(.06,.035,'SportsBase  ·  Galatasaray – FC Barcelona  ·  13.10.2026',color=mut,fontsize=9)
 return fig
def save(fig,n):
 if n not in ('pas','alan'):
  plt.close(fig);return
 fig.savefig(out/(n+'-link.jpg'),dpi=100,facecolor=bg,pil_kwargs={'quality':92})
 fig.savefig(r/'graphics/r68'/(n+'-fallback.svg'),facecolor=bg,format='svg')
 plt.close(fig)
 f=r/'graphics/r68'/(n+'-fallback.svg')
 f.write_text('\n'.join(line.rstrip() for line in f.read_text().splitlines())+'\n')
pitch=Pitch(pitch_type='uefa',pitch_color='#0f0f13',line_color='#8a8a93',linewidth=1.5,stripe=True,stripe_color='#14151a')
fig=canvas('Pas Ağı','Oyuncu pas başlangıçlarının konumsal yakınlığı')
ax=fig.add_axes([.07,.09,.86,.66]);pitch.draw(ax=ax);ns=d['nodes'][tm]
for a,b in d['edges'][tm]:ax.plot([ns[a]['x'],ns[b]['x']],[68-ns[a]['y'],68-ns[b]['y']],color=lime,lw=.9,alpha=.55,ls='--',zorder=3)
for n in ns:
 ax.scatter(n['x'],68-n['y'],s=125,c=bg,edgecolors=ink,linewidths=1,zorder=4);ax.text(n['x'],68-n['y'],str(n['shirt']),color=ink,ha='center',va='center',fontsize=8,zorder=5)
save(fig,'pas')
fig=canvas('Alan Dokusu','Pas sıklığı ve ilerletici pas payı')
ax=fig.add_axes([.07,.09,.86,.66]);pitch.draw(ax=ax)
for q in d['density']:
 if q['team']!=tm:continue
 f=(q.get('progressive',0)/max(1,q['passes']));col=orange if f>.35 else lime
 ax.scatter(q['x'],68-q['y'],s=3+7*q['passes'],c=col,edgecolors=bg,linewidths=.4,zorder=4,alpha=.85)
save(fig,'alan')
fig=canvas('Oyuncu Kartı','Maçta kayıtlı oyuncu aksiyonları')
ax=fig.add_axes([.28,.10,.44,.64]);ax.set_aspect('equal');ax.axis('off')
players=t['players'][tm];q=players[0];ks=['passes','accurate','progressive','on','goals','recoveries']
import math
for i,k in enumerate(ks):
 a=90-(i+1)*60+2;b=90-i*60-2;v=q['metrics'].get(k,0)/max(1,max(x['metrics'].get(k,0) for x in players))
 ax.add_patch(Wedge((0,0),1,a,b,width=.75,facecolor='#263328',edgecolor='none'))
 rad=math.sqrt(.25**2+v*(1-.25**2));ax.add_patch(Wedge((0,0),rad,a,b,width=max(.001,rad-.25),facecolor=orange if i==5 else lime,edgecolor='none'))
 ang=math.radians((a+b)/2);ax.text(1.14*math.cos(ang),1.14*math.sin(ang),f'{i+1:02}',color=ink,ha='center',va='center',fontsize=10)
ax.text(0,0,str(q['shirt']),color=ink,ha='center',va='center',fontsize=14);ax.set_xlim(-1.3,1.3);ax.set_ylim(-1.3,1.3)
fig.text(.06,.12,q['name'],color=ink,fontsize=16,fontfamily='DejaVu Serif');save(fig,'oyuncu')
fig=canvas('Maç Özeti','İki takım · kayıtlı maç aksiyonları')
a,b=d['teams'];A=t['summary'][a];B=t['summary'][b]
fig.text(.5,.57,str(A['goals'])+' : '+str(B['goals']),color=ink,fontsize=38,ha='center',fontfamily='DejaVu Serif')
fig.text(.5,.51,'Gol kayıtları',color=mut,fontsize=10,ha='center')
ax=fig.add_axes([.08,.13,.84,.3]);ax.axis('off');ax.set_xlim(0,5);ax.set_ylim(0,1)
for i,(k,label) in enumerate([('shots','Şut'),('on','İsabetli şut'),('passes','Pas'),('accurate','İsabetli pas'),('recoveries','Top kazanımı')]):
 x=i+.5;ax.scatter([x-.12,x+.12],[.60,.60],s=[160,160],c=[lime,orange],edgecolors=bg)
 ax.text(x,.30,label,color=ink,fontsize=10,ha='center');ax.text(x,.05,str(A[k])+' · '+str(B[k]),color=mut,fontsize=10,ha='center')
save(fig,'mac')
print('4 social cards')
