"""Public, match-level aggregates for two T1 editorial cards."""
import argparse,csv,re,json
from pathlib import Path
from collections import Counter,defaultdict
p=argparse.ArgumentParser();p.add_argument('--teams',required=True);p.add_argument('--players',required=True);p.add_argument('--out',default='assets/data/t1-r68.json');a=p.parse_args()
def read(p):
 with open(p,encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f,delimiter=';'))
def name(s):return re.sub(r' \(\d+\)$','',s).strip()
def team(r):return name(r['code'].rsplit(' - ',1)[0])
t=read(a.teams);ps=read(a.players)
spatial=json.loads((Path(a.out).parent/'spatial-r68.json').read_text());teams=spatial['teams']
actions={'shots':'Shots','goals':'Goals','on':'Shots on target','accurate':'Passes accurate','inaccurate':'Inaccurate passes','recoveries':'Ball recoveries'}
available={x['action'] for x in t}
tot={tm:{k:sum(1 for x in t if x['action']==v and team(x)==tm) for k,v in actions.items() if v in available} for tm in teams}
for v in tot.values():v['passes']=v.get('accurate',0)+v.get('inaccurate',0)
pa={'accurate':'Passes accurate','inaccurate':'Inaccurate passes','progressive':'Progressive passes accurate','on':'Shots on target','goals':'Goals','recoveries':'Ball recoveries'}
observed={x['action'] for x in ps};keys=[k for k,v in pa.items() if v in observed]
group=defaultdict(Counter)
for x in ps:
 m=re.match(r'^\d+\. (.*?) \(\d+\) - ',x['code'])
 if not m:continue
 tm=name(x['team']);nm=m[1]
 for k in keys:
  if x['action']==pa[k]:group[(tm,nm)][k]+=1
cards={}
for tm in teams:
 cards[tm]=[]
 for n in spatial['nodes'][tm]:
  c=group[(tm,n['name'])];m={k:c[k] for k in keys};m['passes']=m.get('accurate',0)+m.get('inaccurate',0)
  cards[tm].append({'name':n['name'],'shirt':n['shirt'],'metrics':m})
out={'schema':'hpa.t1.r68','match':spatial['match'],'date':spatial['date'],'teams':teams,'summary':tot,'players':cards,'metrics':keys,'source':'SportsBase'}
Path(a.out).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print('T1',len(teams),'teams',*[len(cards[t]) for t in teams],'players')
