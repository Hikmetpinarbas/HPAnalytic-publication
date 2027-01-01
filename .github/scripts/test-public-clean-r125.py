"""Check the published tree, not the preserved workshop source."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import json, re, xml.etree.ElementTree as ET

site = Path("_site")
assert site.is_dir()
for p in (site / "atolye.html", site / "atolye-arsiv-r115.html", site / "atolye"):
    assert not p.exists(), f"Public workshop route: {p}"

def workshop(url):
    return bool(re.search(r"(?:^|/)atolye(?:\.html(?:$|[?#])|/|-arsiv-)", url, re.I))

class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("href", "src"):
            value = attrs.get(key, "")
            assert not workshop(value), f"{page}: {value}"
        assert "data-r65-story" not in attrs, f"Empty story selector: {page}"

for page in site.rglob("*.html"):
    Links().feed(page.read_text(encoding="utf-8"))

sitemap = ET.parse(site / "sitemap.xml")
assert not any(workshop(e.text or "") for e in sitemap.iter() if e.tag.endswith("loc"))
feed = json.loads((site / "assets/data/editorial-feed.json").read_text())
assert not any(workshop(i.get("url", "")) for i in feed["items"])
assert (site / "premier-besiktas-stoper.html").is_file()
print("PASS: public workshop routes and empty story selectors removed; Premier retained")
