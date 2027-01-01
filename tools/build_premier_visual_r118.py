"""Build public, aggregated player graphics from authorized SportsBase workbooks.
No raw match rows are published. Missing cells remain unknown unless an exhaustive
nonnegative partition exactly reconciles to its recorded total.
"""
import argparse, json, hashlib, datetime, re
from pathlib import Path
NAMES=['Matvey Kislyak','Winsley Boteli','Anis Hadj Moussa','Leo Pereira','Nikola Milenković','Amir Rrahmani','Oumar Solet']
FIELDS=['Minutes played','Shots','Shots on target','Shots off target','Shots blocked','Goals','xG (expected goals)','Passes','Passes accurate','Progressive passes','Progressive passes accurate','Uncontested passes received','Uncontested passes received in the first third','Uncontested passes received in the central third','Uncontested passes received in the final third','Dribbles','Dribbles successful','Defensive challenges','Defensive challenges won','Aerial challenges','Aerial challenges won','Carry']
ZONES=FIELDS[12:15]
OUTCOMES=['Shots on target','Shots off target','Shots blocked']
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def number(v):return isinstance(v,(int,float)) and not isinstance(v,bool) and v>=0
def partition(r,total,fields):
 t=r.get(total);v=[r.get(f) for f in fields]
 if not number(t) or any(x is not None and not number(x) for x in v):return None
 if sum(x for x in v if x is not None)!=t:return None
 return [x if x is not None else 0 for x in v]
def aggregate(name,entry):
 rows=entry['rows'];minutes=sum(r['Minutes played'] for r in rows)
 regions=[];shots=[];metrics={}
 for r in rows:
  v=partition(r,'Uncontested passes received',ZONES)
  if v is not None:regions.append((r,v))
  v=partition(r,'Shots',OUTCOMES)
  if v is not None:shots.append((r,v))
 def pack(group):
  return {'matches':len(group),'minutes':sum(r['Minutes played'] for r,_ in group),'counts':[sum(v[i] for _,v in group) for i in range(3)]}
 for key,col in [('passes','Passes'),('progressive','Progressive passes accurate'),('dribbles','Dribbles'),('defensive','Defensive challenges won'),('aerial','Aerial challenges won'),('carries','Carry')]:
  rr=[r for r in rows if number(r.get(col))]
  m=sum(r['Minutes played'] for r in rr);n=sum(r[col] for r in rr)
  metrics[key]={'count':n,'minutes':m,'matches':len(rr),'per90':round(90*n/m,3) if m else None}
 sh=pack(shots);rg=pack(regions)
 xr=[r for r,_ in shots if number(r.get('xG (expected goals)'))]
 sh['xg']={'sum':round(sum(r['xG (expected goals)'] for r in xr),3) if xr else None,'matches':len(xr),'minutes':sum(r['Minutes played'] for r in xr)}
 return {'name':name,'source_sha256':entry['source']['sha256'],'scope':{'matches':len(rows),'minutes':minutes,'from':rows[-1]['date'],'to':rows[0]['date'],'selection':'most recent 12 appearance rows; competition not filtered'},'receptions':rg,'shots':sh,'actions':metrics}
def read_workbooks(folder):
 import openpyxl
 out={}
 for name in NAMES:
  paths=list(Path(folder).glob('* - '+name+' - Match statistics.xlsx'))
  if len(paths)!=1:raise ValueError('Expected exactly one workbook: '+name)
  p=paths[0];w=openpyxl.load_workbook(p,read_only=True,data_only=True);it=w['Main statistics'].values;head=next(it);rows=[]
  for row in it:
   d=dict(zip(head,row));date=d.get('Date');mins=d.get('Minutes played')
   if isinstance(date,(datetime.datetime,datetime.date)):date=date.isoformat()[:10]
   elif isinstance(date,str) and re.match(r'^\d{4}-\d\d-\d\d',date):date=date[:10]
   else:continue
   if not number(mins) or mins<=0:continue
   rows.append({'date':date,**{k:(d.get(k) if number(d.get(k)) else None) for k in FIELDS}})
  rows.sort(key=lambda x:x['date'],reverse=True);out[name]={'source':{'file':p.name,'sha256':digest(p)},'rows':rows[:12]};w.close()
 return out
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--workbooks');p.add_argument('--selected-json');p.add_argument('--out',default='assets/visual-scale-r118/players.json');a=p.parse_args()
 if bool(a.workbooks)==bool(a.selected_json):p.error('choose exactly one input')
 d=read_workbooks(a.workbooks) if a.workbooks else json.loads(Path(a.selected_json).read_text())
 result={'schema':'hpa.visual.players.v1','source':'SportsBase · match-statistics workbooks','method':'Most recent 12 appearances; no competition filter. Missing values are not zero except exactly reconciled exhaustive partitions. Per-metric coverage is reported.','players':[aggregate(n,d[n]) for n in NAMES]}
 Path(a.out).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
