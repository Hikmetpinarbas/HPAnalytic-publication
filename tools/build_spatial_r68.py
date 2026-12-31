"""Build public aggregates from SportsBase team/player CSVs; no raw events exported.
Usage: python3 tools/build_spatial_r68.py --teams FILE --players FILE
"""
import argparse,csv,hashlib,json,re
from collections import defaultdict,Counter
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--teams',required=True);p.add_argument('--players',required=True)
p.add_argument('--out',default='assets/data/spatial-r68.json')
a=p.parse_args()
def read(path):
 with open(path,encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f,delimiter=';'))
teams=read(a.teams);players=read(a.players)
def team_name(s):return re.sub(r' \(\d+\)$','',s).strip()
def tcode(r):return team_name(r['code'].rsplit(' - ',1)[0])
names=sorted({tcode(r) for r in teams if r['action']=='Shots'})
if len(names)!=2:raise ValueError('Expected exactly two teams')
def key(r,team):return (team,r['half'],r['start'],r['end'],r['pos_x'],r['pos_y'])
def xy(r):
 x,y=float(r['pos_x']),float(r['pos_y'])
 if not (0<=x<=105 and 0<=y<=68):raise ValueError('Out of pitch')
 return x,y
shots=[r for r in teams if r['action']=='Shots']
keys=Counter(key(r,tcode(r)) for r in shots)
if any(v!=1 for v in keys.values()):raise ValueError('Ambiguous shot keys')
outcomes={}
for label in ['Shots on target','Shots off target','Shots blocked']:
 for r in teams:
  if r['action']!=label:continue
  k=key(r,tcode(r))
  if k in outcomes or k not in keys:raise ValueError('Outcome mismatch')
  outcomes[k]=label
goals={key(r,tcode(r)) for r in teams if r['action']=='Goals'}
if len(outcomes)!=len(shots) or not goals<=set(keys):raise ValueError('Incomplete shots')
bins=defaultdict(Counter)
for r in shots:
 t=tcode(r);x,y=xy(r);k=key(r,t)
 b=(t,min(20,int(x//5)),min(13,int(y//5)))
 bins[b]['shots']+=1
 bins[b][{'Shots on target':'on','Shots off target':'off','Shots blocked':'blocked'}[outcomes[k]]]+=1
 if k in goals:bins[b]['goals']+=1
zones=defaultdict(Counter)
for r in teams:
 if r['action'] not in ['Passes accurate','Inaccurate passes','Progressive passes accurate']:continue
 t=tcode(r)
 if t not in names:continue
 x,y=xy(r);z=min(2,int(x//35));c=min(4,int(y//(68/5)))
 if r['action']=='Progressive passes accurate':
  zones[(t,z,c)]['progressive']+=1;continue
 zones[(t,z,c)]['passes']+=1
 if r['action']=='Passes accurate':zones[(t,z,c)]['accurate']+=1
density=defaultdict(Counter)
for v in teams:
 if v['action'] not in ['Passes accurate','Inaccurate passes','Progressive passes accurate']:continue
 t=tcode(v)
 if t not in names:continue
 x,y=xy(v);q=density[(t,min(20,int(x//5)),min(13,int(y//5)))]
 if v['action']=='Progressive passes accurate':q['progressive']+=1
 else:q['passes']+=1
orig=defaultdict(lambda: [0,0.,0.,0]);shirts={}
for r in players:
 if r['action'] not in ['Passes accurate','Inaccurate passes']:continue
 t=team_name(r['team']);m=re.match(r'^\d+\. (.*?) \((\d+)\) - ',r['code'])
 if t not in names or not m:continue
 shirts[(t,m[1])]=int(r['code'].split('.')[0])
 x,y=xy(r);v=orig[(t,m[1])];v[0]+=1;v[1]+=x;v[2]+=y;v[3]+=r['action']=='Passes accurate'
nodes={};edges={}
for t in names:
 ls=[{'name':n,'n':v[0],'x':round(v[1]/v[0],2),'y':round(v[2]/v[0],2),'accurate':v[3]} for (tm,n),v in orig.items() if tm==t]
 ls=sorted(ls,key=lambda z:(-z['n'],z['name']))[:11];nodes[t]=ls
 for n in ls:n['shirt']=shirts[(t,n['name'])]
 pairs=set()
 for i,n in enumerate(ls):
  near=sorted(((((n['x']-m['x'])**2+(n['y']-m['y'])**2)**.5,j) for j,m in enumerate(ls) if j!=i))[:2]
  for _,j in near:pairs.add(tuple(sorted((i,j))))
 edges[t]=[list(v) for v in sorted(pairs)]
data={'schema':'hpa.spatial.r68','match':'Galatasaray – FC Barcelona','date':'13.10.2026','teams':names,
 'shots':[{'team':t,'x':round(i*5+2.5,1),'y':min(67,round(j*5+2.5,1)),**dict(v)} for (t,i,j),v in sorted(bins.items())],
 'zones':[{'team':t,'zone':z,'corridor':c,**dict(v)} for (t,z,c),v in sorted(zones.items())],
 'density':[{'team':t,'x':round(i*5+2.5,1),'y':min(67,round(j*5+2.5,1)),**dict(v)} for (t,i,j),v in sorted(density.items()) if v.get('passes',0)>0], 'nodes':nodes,'edges':edges,'source':'SportsBase',
 'scope':'Shot bins 5m; passes by 3 zones × 5 corridors. Network edges represent proximity, not observed passes.',
 'source_sha256':{'teams':hashlib.sha256(Path(a.teams).read_bytes()).hexdigest(),'players':hashlib.sha256(Path(a.players).read_bytes()).hexdigest()}}
assert sum(b['shots'] for b in data['shots'])==len(shots)
assert sum(b.get('goals',0) for b in data['shots'])==len(goals)
Path(a.out).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
print('shots',len(shots),'goals',len(goals),'nodes',*[len(nodes[t]) for t in names],'zones',len(zones))
