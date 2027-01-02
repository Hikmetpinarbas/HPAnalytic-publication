import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location("hpa_build", Path(__file__).with_name("build.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
html = "<!doctype html><html><head><title>Test</title></head><body>Test</body></html>"
out = m.add_web_analytics(html)
assert out.count("cloudflareinsights.com/beacon.min.js") == 1
assert out.index("data-cf-beacon") < out.index("</head>")
assert m.CF_BEACON_TOKEN in out
for invalid in [out, "<html><body>No head</body></html>", "<head></head><head></head>"]:
    try:
        m.add_web_analytics(invalid)
    except ValueError:
        pass
    else:
        raise AssertionError("Invalid HTML accepted")
print("PASS: Cloudflare beacon, head placement, duplicate and malformed HTML guards")
