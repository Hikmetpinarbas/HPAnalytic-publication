"""Guard public pages against internal design reviews and broken article anchors."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
from collections import Counter

root=Path('_site').resolve()
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.ids=[];self.refs=[];self.h1=0;self.redirect=False
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:self.ids.append(a['id'])
  if tag=='h1':self.h1+=1
  if tag=='meta' and a.get('http-equiv','').lower()=='refresh':self.redirect=True
  if tag in ('a','link','script','img','source','video','iframe'):
   for k in ('href','src','poster','data-vertical','data-poster'):
    if a.get(k):self.refs.append(a[k])
  if tag=='img':assert 'alt' in a, 'Image missing alt'
pages={}
for f in root.rglob('*.html'):
 p=Page();p.feed(f.read_text(encoding='utf-8'));pages[f]=p
 assert p.redirect or p.h1==1, (f,p.h1)
 assert not any(n>1 for n in Counter(p.ids).values()), f
for f,p in pages.items():
 s=f.read_text(encoding='utf-8')
 for forbidden in ('Marka A/B seçenekleri','Vitruvius imzası','Yalnız bu adayda','hpa-kislyak-axis','Arama — Vitruvius 050 Dizini'):
  assert forbidden not in s,(f,forbidden)
 for ref in p.refs:
  u=urlsplit(ref)
  if u.scheme or u.netloc or ref.startswith('//'):continue
  path=unquote(u.path)
  target=((root/path.lstrip('/')) if path.startswith('/') else (f.parent/path if path else f)).resolve()
  if target.is_dir():target=target/'index.html'
  assert target.exists(),(f,ref)
  if u.fragment and target in pages and not pages[target].redirect:
   assert unquote(u.fragment) in pages[target].ids or u.fragment=='top',(f,ref)
assert 'mercek' in pages[root/'premier-kislyak.html'].ids
print(f'PASS: {len(pages)} public pages, links, anchors, image labels and editorial cleanup')
