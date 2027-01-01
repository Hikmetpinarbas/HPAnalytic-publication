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
