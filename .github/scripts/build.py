"""Fail-closed static publication builder: only individually approved files are copied."""
from pathlib import Path, PurePosixPath
import json, os, re, shutil, tempfile

MANIFEST = Path('.github/data/public-release-files.json')
SCHEMA = 'hpa.public-release.allowlist.v1'
REQUIRED = {'.nojekyll', 'CNAME', 'index.html', 'robots.txt', 'sitemap.xml'}
PRIVATE_ROOTS = {'.git', '.github', '_site', 'node_modules', 'tools', 'atolye'}
PRIVATE_FILES = {'atolye.html', 'atolye-arsiv-r115.html'}
PRIVATE_EXACT = {
    'assets/cover-r117/metrics.json',
    'assets/icons/hpa/semantic-icons.json',
    'assets/visual-scale-r119/selection.json',
}
PRIVATE_EXTENSIONS = {'.py', '.r', '.cjs', '.zip', '.md', '.pem', '.key', '.p12'}
NOTICE = re.compile(r'licen[cs]e|notice|copyright|(?:^|[-_])OFL(?:[._-]|$)', re.I)

def load_allowlist(root):
    root = Path(root).resolve()
    document = json.loads((root / MANIFEST).read_text(encoding='utf-8'))
    if document.get('schema') != SCHEMA or not isinstance(document.get('files'), list):
        raise ValueError('Invalid public release manifest schema')
    files = document['files']
    if not files or not all(isinstance(item, str) for item in files):
        raise ValueError('Manifest must list exact file paths')
    if files != sorted(files) or len({p.casefold() for p in files}) != len(files):
        raise ValueError('Public paths must be sorted and unique, including case')
    if not REQUIRED.issubset(files):
        raise ValueError('Required public entry points missing')
    for name in files:
        p = PurePosixPath(name)
        if (not name or p.is_absolute() or p.as_posix() != name or '\\' in name
                or any(part in {'.', '..'} for part in p.parts)
                or any(ord(c) < 32 for c in name)):
            raise ValueError(f'Invalid public path: {name!r}')
        if (p.parts[0] in PRIVATE_ROOTS or name in PRIVATE_FILES or name in PRIVATE_EXACT
                or any(part == '.env' or part.startswith('.env.') for part in p.parts)
                or any(part.startswith('.') for part in p.parts if name != '.nojekyll')
                or name.startswith('assets/cover-r117/source/')
                or (name.startswith('assets/atelier-r116/') and name != 'assets/atelier-r116/workshop.css')
                or (name.startswith('assets/cover-r117/fonts/') and not NOTICE.search(p.name))
                or (p.suffix.lower() in PRIVATE_EXTENSIONS
                    and not (p.suffix.lower() == '.md' and NOTICE.search(p.name)))):
            raise ValueError(f'Private path in public release manifest: {name}')
        # The entire path, not only the final component, must remain within this checkout.
        path = root
        for part in p.parts:
            path /= part
            if path.is_symlink():
                raise ValueError(f'Symlink not allowed in public release: {name}')
        if not path.is_file():
            raise FileNotFoundError(f'Allowlisted file is missing: {name}')
    return files

# Public Cloudflare Web Analytics site token (not an API credential).
CF_BEACON_TOKEN = 'cbdaa97398b44b3797dd439ccb83f81d'
CF_BEACON = ("<script type=\"module\" src=\"https://static.cloudflareinsights.com/beacon.min.js\" "
             "data-cf-beacon='{\"token\": \"" + CF_BEACON_TOKEN + "\"}'></script>")

def add_web_analytics(html):
    # Fail closed rather than silently double-counting an existing beacon.
    if 'cloudflareinsights.com/beacon.min.js' in html or 'data-cf-beacon' in html:
        raise ValueError('Existing Cloudflare beacon: review before publishing')
    if len(re.findall(r'</head\s*>', html, re.I)) != 1:
        raise ValueError('Expected exactly one HTML head for analytics')
    return re.sub(r'</head\s*>', lambda m: CF_BEACON + '\n' + m[0], html, count=1, flags=re.I)

def transform_public_files(site, root, base):
    for f in site.rglob('*.html'):
        s = f.read_text(encoding='utf-8')
        s = s.replace('Arama — Vitruvius 050 Dizini', 'Arama')
        s = s.replace('/premier-kislyak.html#hpa-kislyak-axis', '/premier-kislyak.html#mercek')
        s = s.replace('Kislyak ve rol akranları: ilerletici pas ve savunma mücadelesi',
                      'Kislyak ve rol akranları: progresif pas ve savunma mücadelesi')
        s = add_web_analytics(s)
        f.write_text(s, encoding='utf-8')
    if base:
        names = sorted([re.escape(p.name) for p in root.iterdir()
                        if not p.name.startswith('.')], key=len, reverse=True)
        roots = '(?:' + '|'.join(names) + ')'
        for f in site.rglob('*'):
            if not f.is_file() or f.suffix.lower() not in ('.html','.css','.js','.mjs','.webmanifest','.json'):
                continue
            try:
                s = f.read_text(encoding='utf-8')
            except UnicodeDecodeError:
                continue
            s = re.sub(r"""(["'`])/(?=""" + roots + r"""(?:/|[?#"'`]|$))""",
                       lambda m: m[1] + base + '/', s)
            s = re.sub(r'url\(/(?!/)', lambda m: 'url(' + base + '/', s, flags=re.I)
            s = re.sub(r'''(\b(?:href|src|action)=['"])/(['"])''',
                       lambda m: m[1] + base + '/' + m[2], s, flags=re.I)
            f.write_text(s, encoding='utf-8')

def build(root, base=''):
    root = Path(root).resolve()
    base = base.rstrip('/')
    if base and (not base.startswith('/') or '..' in base or base.startswith('//')):
        raise ValueError('Invalid Pages base path')
    dest = root / '_site'
    if dest.is_symlink() or (dest.exists() and not dest.is_dir()):
        raise ValueError('Invalid output directory')
    files = load_allowlist(root)
    # No existing output is touched until all manifest files and transforms succeed.
    with tempfile.TemporaryDirectory(prefix='.hpa-release-', dir=root) as tmp:
        stage = Path(tmp) / 'site'
        stage.mkdir()
        for name in files:
            target = stage / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(root / name, target)
        transform_public_files(stage, root, base)
        backup = Path(tmp) / 'old_site'
        if dest.exists():
            dest.replace(backup)
        try:
            stage.replace(dest)
        except BaseException:
            if backup.exists():
                backup.replace(dest)
            raise
    print(f'PASS: {len(files)} exact public release files')
    return files

if __name__ == '__main__':
    build(Path.cwd(), os.environ.get('BASE_PATH', ''))
