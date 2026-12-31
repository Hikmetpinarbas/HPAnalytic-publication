"""Accessible single-player fallback. Interactive comparison uses the same source JSON."""
from pathlib import Path
import json,re,matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from mplsoccer import PyPizza
root=Path(__file__).resolve().parents[2]
raw=(root/'premier-kislyak.html').read_text()
data=json.loads(re.search(r'<script type="application/json" class="r50-data">(.*?)</script>',raw,re.S).group(1))
axes=data['axes']; player=data['players'][0]
labels=['İlerletici pas','Şuta giden pas','Pas isabeti','Pas arası','Top kazanımı','Savunma %']
pizza=PyPizza(labels,min_range=[0]*6,max_range=[x[2] for x in axes],
 background_color='#101217',inner_circle_size=14,
 straight_line_color='#39413f',straight_line_lw=1,
 last_circle_color='#4a5546',last_circle_lw=1,other_circle_color='#39413f',other_circle_lw=.6)
fig,ax=pizza.make_pizza(player['values'],alt_text_values=[format(v,'.1f').replace('.',',') for v in player['values']],
 figsize=(6.5,6.5),slice_colors=['#B4FF39']*6,value_colors=['#F4F2EC']*6,
 kwargs_slices={'edgecolor':'#101217','linewidth':1},
 kwargs_params={'color':'#F4F2EC','fontsize':10},
 kwargs_values={'fontsize':10,'bbox':{'facecolor':'#101217','edgecolor':'none','pad':2}})
fig.text(.5,.97,'Kislyak · altı ölçü',ha='center',va='top',color='#F4F2EC',fontsize=14,weight='bold')
out=root/'graphics/r65/kislyak-role-pizza.webp'
fig.savefig(out,dpi=120,facecolor=fig.get_facecolor(),bbox_inches='tight',pad_inches=.2)
plt.close(fig)
print('mplsoccer PyPizza fallback rendered',out.stat().st_size)
