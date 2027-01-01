"""Source-pinned aggregate visual families; no raw tracking or event rows exported."""
import argparse,csv,hashlib,json,math,re
from pathlib import Path
from collections import defaultdict,Counter
HASH={'events':'097dda6345e17390dca095331458fd00e47960c480c76f4356fd4edf2575ef05',
 'Home':'0a3d0eff7785950379c587d3597b86a2d91c2492281b4652e1abb97c99b6b364',
 'Away':'0a3df68a92af0290ede472e62de3b6489ddee29223da09bdf0cf76c8e0ab0618',
 'sportsbase':'3aefd6ca0bcd0b03e2ee984ba30aab745a30c7a777c5d6889c4b49151e0c8ef9'}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def point(x,y):
 try:
  x=float(x)*105;y=float(y)*68
  if not math.isfinite(x+y) or not (0<=x<=105 and 0<=y<=68):return None
  return x,y
 except (ValueError,TypeError):return None
# In Sample Game 1, observed shot locations and endpoints establish the following
# team-period orientation. This is a derived convention, not provider metadata.
RIGHT={('Home',1):True,('Home',2):False,('Away',1):False,('Away',2):True}
def orient(p,team,half):
 if not p:return None
 x,y=p
 return (x,y) if RIGHT[(team,half)] else (105-x,68-y)
def metrica(events,home,away):
 for p,k in [(events,'events'),(home,'Home'),(away,'Away')]:
  if sha(p)!=HASH[k]:raise ValueError('Unexpected source SHA: '+k)
 rows=list(csv.DictReader(open(events,encoding='utf-8-sig',newline='')))
 groups={};shots=[];passes=[];skips=Counter();direction=defaultdict(list)
 for team in ['Home','Away']:
  for half in [1,2]:
   groups[team+str(half)]={'team':team,'half':half,'vectors':0,'sonar':[[0]*12 for _ in range(3)],'nodes':{},'edges':Counter()}
 for r in rows:
  team=r['Team'];half=int(r['Period']);key=team+str(half)
  if (team,half) not in RIGHT:continue
  a=point(r['Start X'],r['Start Y']);b=point(r['End X'],r['End Y']);typ=r['Type']
  if typ=='SHOT' and a:
   direction[(team,half)].append(a[0])
   aa=orient(a,team,half);sub=r['Subtype'].upper()
   outcome='goal' if 'GOAL' in sub else 'blocked' if 'BLOCKED' in sub else 'on' if 'ON TARGET' in sub else 'off' if ('OFF TARGET' in sub or 'WOODWORK' in sub) else 'other'
   shots.append({'team':team,'half':half,'x':round(aa[0],3),'y':round(aa[1],3),'outcome':outcome})
  if typ!='PASS':continue
  if not a or not b:skips['coordinates']+=1;continue
  a=orient(a,team,half);b=orient(b,team,half)
  dx,dy=b[0]-a[0],b[1]-a[1]
  if math.hypot(dx,dy)<.001:skips['zero_length']+=1;continue
  g=groups[key];z=min(2,int(a[0]//35));ang=int((math.degrees(math.atan2(dy,dx))+360)%360//30)
  g['sonar'][z][ang]+=1;g['vectors']+=1
  sender,receiver=r['From'].strip(),r['To'].strip()
  if not sender or not receiver or sender==receiver:skips['unlinked']+=1;continue
  passes.append((team,half,int(r['Start Frame']),sender,receiver,a,b))
  g['edges'][(sender,receiver)]+=1
  for p,xy,kind in [(sender,a,'sent'),(receiver,b,'received')]:
   n=g['nodes'].setdefault(p,{'sent':0,'received':0,'starts':[],'ends':[]})
   n[kind]+=1;n['starts' if kind=='sent' else 'ends'].append(xy)
 for k,g in groups.items():
  ns=[]
  for name,n in g['nodes'].items():
   pts=n['starts'] or n['ends']
   ns.append({'id':name,'x':round(sum(x for x,y in pts)/len(pts),3),'y':round(sum(y for x,y in pts)/len(pts),3),'sent':n['sent'],'received':n['received'],'position_basis':'pass_start_mean' if n['starts'] else 'reception_end_mean'})
  g['nodes']=ns;g['edges']=[{'from':a,'to':b,'count':n} for (a,b),n in g['edges'].items()]
 for key,xx in direction.items():
  mean=sum(xx)/len(xx)
  if (mean>52.5)!=RIGHT[key]:raise ValueError('Shot orientation check failed: '+str(key))
 heat={};presence={}
 for team,p in [('Home',home),('Away',away)]:
  with open(p,encoding='utf-8-sig',newline='') as f:
   rd=csv.reader(f);next(rd);next(rd);head=next(rd)
   ids=[(i,n) for i,n in enumerate(head) if re.fullmatch(r'Player\d+',n)]
   if not ids:raise ValueError('No player columns')
   for row in rd:
    half=int(row[0])
    if half not in [1,2]:continue
    frame=int(row[1])
    for i,n in ids:
     xy=point(row[i],row[i+1])
     if not xy:continue
     x,y=orient(xy,team,half);z=heat.setdefault(team+'|'+str(half)+'|'+n,{'team':team,'half':half,'player':n,'frames':0,'cells':[0]*294})
     ix=min(20,int(x//5));iy=min(13,int(y//5));z['cells'][iy*21+ix]+=1;z['frames']+=1
     pk=(team,half,n)
     if pk not in presence:presence[pk]=[frame,frame]
     presence[pk][1]=frame
 # A player can only appear between their first and last observed tracking frame.
 # Exclude transient overlap frames rather than showing more than eleven.
 stints=[]
 for team in ['Home','Away']:
  for half in [1,2]:
   pp={n:ab for (t,h,n),ab in presence.items() if t==team and h==half}
   boundaries=sorted({v for a,b in pp.values() for v in (a,b+1)})
   for start,end in zip(boundaries,boundaries[1:]):
    active=sorted(n for n,(a,b) in pp.items() if a<=start and b>=end-1)
    if len(active)!=11 or end-start<25:continue
    nodes={};edges=Counter()
    for t,h,f,src,dst,a,b in passes:
     if t!=team or h!=half or not start<=f<end or src not in active or dst not in active:continue
     edges[(src,dst)]+=1
     for n,xy,kind in [(src,a,'sent'),(dst,b,'received')]:
      z=nodes.setdefault(n,{'sent':0,'received':0,'starts':[],'ends':[]});z[kind]+=1;z['starts' if kind=='sent' else 'ends'].append(xy)
    nn=[]
    for n,z in nodes.items():
     pts=z['starts'] or z['ends']
     nn.append({'id':n,'x':round(sum(x for x,y in pts)/len(pts),3),'y':round(sum(y for x,y in pts)/len(pts),3),'sent':z['sent'],'received':z['received'],'basis':'start' if z['starts'] else 'end'})
    if edges:stints.append({'team':team,'half':half,'start_frame':start,'end_frame_exclusive':end,'active':active,'nodes':nn,'edges':[{'from':a,'to':b,'count':c} for (a,b),c in edges.items()]})
 # A tracked player with no linked pass still belongs on the pitch. Use only
 # their observed positions in that exact stint, not a fabricated location.
 for team,path in [('Home',home),('Away',away)]:
  missing=[(st,n) for st in stints if st['team']==team for n in st['active'] if n not in {v['id'] for v in st['nodes']}]
  sums={(st['start_frame'],n):[0.,0.,0] for st,n in missing}
  if missing:
   with open(path,encoding='utf-8-sig',newline='') as f:
    rd=csv.reader(f);next(rd);next(rd);head=next(rd);cols={v:i for i,v in enumerate(head) if re.fullmatch(r'Player\d+',v)}
    for row in rd:
     half=int(row[0]);frame=int(row[1])
     for st,n in missing:
      if half!=st['half'] or not st['start_frame']<=frame<st['end_frame_exclusive']:continue
      i=cols[n];xy=orient(point(row[i],row[i+1]),team,half)
      if xy:
       z=sums[(st['start_frame'],n)];z[0]+=xy[0];z[1]+=xy[1];z[2]+=1
   for st,n in missing:
    x,y,count=sums[(st['start_frame'],n)]
    if count:st['nodes'].append({'id':n,'x':round(x/count,3),'y':round(y/count,3),'sent':0,'received':0,'basis':'tracking_mean'})
 for g in groups.values():g.pop('nodes');g.pop('edges')
 return {'schema':'hpa.visual.metrica.v1','source':'Metrica Sports Sample Game 1','source_url':'https://github.com/metrica-sports/sample-data','sha256':{k:HASH[k] for k in ['events','Home','Away']},'pitch':[105,68],'orientation':'Attack-right by team/half inferred from shot endpoints; 180° rotation when left. Not provider metadata.','angle':'0° right, clockwise in screen coordinates; 12 × 30° sectors','groups':list(groups.values()),'stints':stints,'shots':shots,'heat':list(heat.values()),'excluded':dict(skips),'fps':25}
def sportsbase(p):
 if sha(p)!=HASH['sportsbase']:raise ValueError('Unexpected SportsBase SHA')
 pos={'Passes accurate','Dribbles successful','Aerial challenges won','Tackles successful','Ball recoveries'}
 neg={'Inaccurate passes','Dribbles unsuccessful','Aerial challenges lost','Tackles unsuccessful','Lost balls'}
 teams={}
 with open(p,encoding='utf-8-sig',newline='') as f:
  for r in csv.DictReader(f,delimiter=';'):
   tm=re.sub(r'\s*\(\d+\)','',r.get('team','')).strip();a=r.get('action','').strip()
   if tm not in ['Galatasaray','FC Barcelona'] or a not in pos|neg:continue
   try:x,y=float(r['pos_x']),float(r['pos_y'])
   except (ValueError,TypeError):continue
   if not (0<=x<=105 and 0<=y<=68):continue
   g=teams.setdefault(tm,{'name':tm,'positive':[0]*360,'negative':[0]*360,'records':0})
   k=min(14,int(y/68*15))*24+min(23,int(x/105*24))
   g['positive' if a in pos else 'negative'][k]+=1;g['records']+=1
 return {'schema':'hpa.visual.topography.v1','match':'Galatasaray – FC Barcelona','date':'13.10.2026','source':'SportsBase · oyuncu aksiyon etiketleri','sha256':HASH['sportsbase'],'cols':24,'rows':15,'coordinates':'fixed source axes; no attack-direction inference','note':'Selected action-label records, not unique physical events. Different labels may overlap.','teams':list(teams.values())}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--events',required=True);p.add_argument('--home',required=True);p.add_argument('--away',required=True);p.add_argument('--sportsbase',required=True);p.add_argument('--out',default='assets/visual-scale-r118');a=p.parse_args()
 out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
 for n,d in [('metrica',metrica(a.events,a.home,a.away)),('topography',sportsbase(a.sportsbase))]:
  (out/(n+'.json')).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
