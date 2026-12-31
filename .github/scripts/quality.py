"""Public release gate. Checks editorial identity, local links and common secret formats."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,parse_qs
import re,json,sys,html
root=Path.cwd();errors=[]
class Page(HTMLParser):
 def __init__(self):super().__init__();self.meta={};self.h1=[];self.links=[];self.shares=[];self.ld=[];self.inld=False
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='meta':self.meta[a.get('property') or a.get('name')]=a.get('content')
  if tag=='h1':self.h1.append(a.get('aria-label'))
  if tag in ('a','link','script','img','source','video'):
   for key in ('href','src','poster','data-vertical','data-poster'):
    if a.get(key):self.links.append(a[key])
  if tag=='a' and 'data-share-intent' in a:self.shares.append(a.get('href',''))
  if tag=='script' and a.get('type')=='application/ld+json':self.inld=True
 def handle_data(self,d):
  if self.inld:self.ld.append(d)
 def handle_endtag(self,t):
  if t=='script':self.inld=False
files=['premier-kislyak.html','premier-boteli.html','premier-hadj-moussa.html','premier-besiktas-stoper.html']
feed=json.loads((root/'assets/data/editorial-feed.json').read_text())
titles={x['url'].lstrip('/'):x['text'] for x in feed['items'] if x.get('type')=='article'}
for f in files:
 s=(root/f).read_text();p=Page();p.feed(s)
 title=p.h1[0] if len(p.h1)==1 else None
 if not title or title!=p.meta.get('og:title') or title!=p.meta.get('twitter:title') or title!=titles.get(f):errors.append(f+': title mismatch')
 try:
  d=json.loads(''.join(p.ld))
  if d.get('headline')!=title:errors.append(f+': schema mismatch')
 except Exception:errors.append(f+': invalid article schema')
 for link in p.shares:
  q=parse_qs(urlsplit(link).query)
  if 'text' in q and not q['text'][0].startswith(title or '___'):errors.append(f+': share title mismatch')
 for link in p.links:
  u=urlsplit(link)
  if u.scheme or u.netloc or not u.path or not u.path.startswith('/'):continue
  path=root/u.path.lstrip('/')
  if path.is_dir():path=path/'index.html'
  if not path.exists():errors.append(f+': missing '+u.path)
for f in ['kislyak','boteli','hadj-moussa','besiktas-stoper']:
 for ratio in ['16x9','9x16']:
  for ext in ['mp4','webp']:
   p=root/'media/premier'/f'{f}-{ratio}.{ext}'
   if not p.exists() or p.stat().st_size<1000:errors.append('missing preview: '+str(p.relative_to(root)))
patterns=[rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',rb'gh[pousr]_[A-Za-z0-9]{30,}',rb'AIza[0-9A-Za-z_-]{35}']
for p in root.rglob('*'):
 if not p.is_file() or '.git' in p.parts or '_site' in p.parts:continue
 if p.name=='.env' or p.name.startswith('.env.') or p.suffix.lower() in ('.pem','.key','.p12'):errors.append('sensitive filename: '+str(p.relative_to(root)))
 if p.suffix.lower() not in ('.html','.css','.js','.mjs','.json','.txt'):continue
 b=p.read_bytes()
 if re.search(rb'^[ \t]*-webkit-[ \t]*\r?$',b,re.M):errors.append('incomplete CSS: '+str(p.relative_to(root)))
 if any(re.search(x,b) for x in patterns):errors.append('credential pattern: '+str(p.relative_to(root)))
if errors:
 print('\n'.join(errors));sys.exit(1)
print('PASS: 4 Premier titles, metadata, shares, local assets, CSS and common secret patterns')
