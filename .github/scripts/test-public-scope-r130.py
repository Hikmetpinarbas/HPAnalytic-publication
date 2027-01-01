"""Public release must contain exactly approved Premier content and essential support."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json, re, hashlib, posixpath, xml.etree.ElementTree as ET

root=Path('_site')
tr=['premier-kislyak.html','premier-boteli.html','premier-hadj-moussa.html','premier-besiktas-stoper.html']
en=['en/'+p for p in tr]
expected={'index.html','yazi/index.html','en/index.html','kimlik.html','about/index.html','arama.html','harita.html','404.html','cover-credits-r117.html',*tr,*en}
manifest=json.loads(Path('.github/data/public-release-files.json').read_text())
actual={p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()}
assert actual==set(manifest['files'])
assert {p for p in actual if p.endswith('.html')}==expected
for p in actual:
 assert not p.startswith(('assets/atelier-r116/','graphics/r68/','tools/','atolye/','assets/cover-r117/source/'))
assert 'assets/visual-scale-r118/players.json' in actual
assert 'assets/visual-scale-r118/metrica.json' not in actual
assert 'assets/visual-scale-r118/topography.json' not in actual
assert 'assets/cover-r117/credits.json' in actual
for name in ['assets/vendor/d3-LICENSE.txt','assets/fonts/licenses/newsreader-OFL.txt','assets/cover-r117/fonts/newsreader-OFL.txt']:
 assert name in actual

def path_target(url,source='index.html'):
 u=urlsplit(url)
 if u.scheme and (u.scheme not in ('http','https') or u.netloc not in ('hpanalytic.com','www.hpanalytic.com')):return None
 if u.netloc and u.netloc not in ('hpanalytic.com','www.hpanalytic.com'):return None
 p=unquote(u.path)
 if not p:return source
 p=posixpath.normpath(p.lstrip('/') if p.startswith('/') else posixpath.join(posixpath.dirname(source),p))
 if p=='.':p=''
 if p=='' or u.path.endswith('/') or not Path(p).suffix:p=(p+'/' if p else '')+'index.html'
 return p

class Page(HTMLParser):
 def __init__(self):super().__init__();self.refs=[];self.ids=[];self.mounts=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if a.get('id'):self.ids.append(a['id'])
  if a.get('class'):self.mounts.extend(a['class'].split())
  for k in ('href','src','poster','data-vertical','data-poster'):
   if a.get(k):self.refs.append(a[k])
  if a.get('srcset'):
   self.refs.extend(v.strip().split()[0] for v in a['srcset'].split(',') if v.strip())
  if tag=='meta' and (a.get('property')=='og:image' or a.get('name')=='twitter:image'):
   if a.get('content'):self.refs.append(a['content'])

for route in expected:
 text=(root/route).read_text()
 assert not re.search(r'\b(?:data-hpa-heat|data-v118-topo|data-v118-metrica)\b',text),route
 page=Page();page.feed(text)
 for ref in page.refs:
  if ref.startswith(('data:','blob:','mailto:','tel:','#')):continue
  target=path_target(ref,route)
  if not target:continue
  assert target in actual,(route,ref,target)
 if route=='index.html':
  assert 'hpf-title' in page.ids and 'kesif' in page.ids
  assert not {'saha','hpa-saha-mount','hpai-saha-title','origin-film'}&set(page.ids)
  assert not {'hpa-data-rail','hpf-origin','fm-visual'}&set(page.mounts)
  for article in tr:assert '/'+article in page.refs

for f in ET.parse(root/'sitemap.xml').iter():
 if f.tag.endswith('loc'):assert path_target(f.text) in expected
feed=json.loads((root/'assets/data/editorial-feed.json').read_text())
assert {path_target(x['url']) for x in feed['items'] if x['type']=='article'}==set(tr)
assert all(path_target(x['url']) in expected for x in feed['items'])

for file,selector in [('assets/js/hpa-navigation-r38.js','const commandRoutes'),('arama.html','const ROUTES'),('assets/mercek-polar-r127/menu.js','const groups')]:
 s=(root/file).read_text();m=re.search(re.escape(selector)+r'\s*=\s*(\[.*?\]);',s,re.S);assert m,file
 data=json.loads(m[1]);urls=[row[0] for _,group in data for row in group] if selector=='const groups' else [r['u'] for r in data]
 assert all(path_target(url) in expected for url in urls),file

logo=re.search(r'<a aria-label="HPANALYTIC" class="logo" href="#top">(.*?)</a>',(root/'index.html').read_text(),re.S)[1]
assert hashlib.sha256(logo.encode()).hexdigest()=='f2e8a86f2e0a7ec5da07962bfd352fa7475b6a7677b5f65e07b6406377ac3402'
paths=lambda t:re.findall(r'<path\s[^>]*\bd="([^"]+)"',t)
assert paths((root/'assets/brand/hpa-050.svg').read_text())==paths(logo)
for file in tr+['arama.html','404.html']:
 assert logo in (root/file).read_text(),file
for file in en+['en/index.html']:
 assert '/assets/brand/hpa-050.svg' in (root/file).read_text(),file

print(f'PASS: {len(expected)} approved HTML files only, {len(actual)} exact output files, home mounts, navigation, feed, sitemap, assets, original 050 logo and photo attribution')
