"""Render a reviewed story-context fragment without editing or publishing an article.
Usage: python .github/scripts/render-story-context-r65.py --slug kislyak
"""
import argparse, json, html
from pathlib import Path
root=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser()
parser.add_argument('--slug',required=True)
args=parser.parse_args()
stories=json.loads((root/'.github/data/story-context-r65.json').read_text())
assets=json.loads((root/'assets/origin-r65/manifest.json').read_text())
if args.slug not in stories:parser.error('unknown reviewed story')
s=stories[args.slug]
def esc(x):return html.escape(str(x),quote=True)
frames=[]
for key in s['images']:
 x=assets[key]
 frames.append('<figure class="r65-story-frame"><img src="'+esc(x['file'])+'" alt="'+esc(x['label'])+'" loading="lazy" decoding="async"><figcaption>'+esc(x['label'])+' · <a href="'+esc(x['source'])+'">'+esc(x['author'])+'</a> · <a href="'+esc(x['license'])+'">'+esc(x['license_label'])+'</a> · Boyutlandırıldı.</figcaption></figure>')
nav=''
if len(frames)>1:
 nav='<div class="r65-story-nav" role="group" aria-label="Coğrafya görselleri">'+''.join('<button type="button" data-story-step="'+str(i)+'" aria-pressed="'+str(i==0).lower()+'">'+esc(assets[k]['label'].split(' · ')[0])+'</button>' for i,k in enumerate(s['images']))+'</div>'
print('<p>'+esc(s['intro'])+' <a class="r65-source" href="'+esc(s['source'])+'">Röportaj / kulüp kaydı ↗</a></p>')
print('<section class="r65-story" data-r65-story aria-label="Oyuncunun futbol coğrafyası"><div class="r65-story-track" tabindex="0">'+''.join(frames)+'</div>'+nav+'</section>')
print('<p>'+esc(s['bridge'])+'</p>')
