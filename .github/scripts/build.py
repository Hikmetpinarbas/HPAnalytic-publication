from pathlib import Path
import os,shutil,re
root=Path.cwd();dest=root/'_site';base=os.environ.get('BASE_PATH','').rstrip('/')
if base and (not base.startswith('/') or '..' in base):raise SystemExit('Invalid Pages base path')
if dest.exists():shutil.rmtree(dest)
shutil.copytree(root,dest,ignore=shutil.ignore_patterns('.git','.github','_site','node_modules'))
# Workshop source remains in Git history/repo, but is not a public route.
for p in (dest/'atolye.html',dest/'atolye-arsiv-r115.html'):
 if p.exists():p.unlink()
if (dest/'atolye').exists():shutil.rmtree(dest/'atolye')
# Keep production source, scratch and historical material in the repository only.
for name in ('tools',):
 p=dest/name
 if p.exists():shutil.rmtree(p)
atelier=dest/'assets/atelier-r116'
if atelier.exists():
 for p in atelier.iterdir():
  if p.name!='workshop.css' and p.is_file():p.unlink()
for p in dest.rglob('*'):
 if p.is_file() and p.suffix.lower() in ('.py','.r','.cjs','.zip','.md') and not re.search(r'licen[cs]e|notice|copyright',p.name,re.I):
  p.unlink()
# Public navigation uses reader-facing labels, not internal design names.
for f in dest.rglob('*.html'):
 s=f.read_text(encoding='utf-8')
 s=s.replace('Arama — Vitruvius 050 Dizini','Arama')
 s=s.replace('/premier-kislyak.html#hpa-kislyak-axis','/premier-kislyak.html#mercek')
 s=s.replace('Kislyak ve rol akranları: ilerletici pas ve savunma mücadelesi','Kislyak ve rol akranları: progresif pas ve savunma mücadelesi')
 f.write_text(s,encoding='utf-8')
if base:
 names=sorted([re.escape(p.name) for p in root.iterdir() if not p.name.startswith('.')],key=len,reverse=True)
 roots='(?:'+'|'.join(names)+')'
 for f in dest.rglob('*'):
  if not f.is_file() or f.suffix.lower() not in ('.html','.css','.js','.mjs','.webmanifest','.json'):continue
  try:s=f.read_text()
  except UnicodeDecodeError:continue
  # Rewrite root-relative local paths only; absolute https URLs and source credits remain intact.
  s=re.sub(r"""(["'`])/(?="""+roots+r"""(?:/|[?#"'`]|$))""",lambda m:m[1]+base+'/',s)
  s=re.sub(r'url\(/(?!/)',lambda m:'url('+base+'/',s,flags=re.I)
  s=re.sub(r'''(\b(?:href|src|action)=['"])/(['"])''',lambda m:m[1]+base+'/'+m[2],s,flags=re.I)
  f.write_text(s)
