"""Original rights-safe editorial covers. No third-party photographs.
Reads the published, scoped aggregate r67-data from the article itself.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from bs4 import BeautifulSoup
import json, math, textwrap
ROOT=Path(__file__).resolve().parents[1]
BG=(10,10,12); INK=(244,242,236); MUT=(138,138,147); LIME=(180,255,57); ORANGE=(255,107,53); LINE=(43,45,49)
FONT='/system/fonts/NotoSerif-Regular.ttf'
UI='/system/fonts/Roboto-Regular.ttf'
if not Path(UI).exists(): UI='/system/fonts/NotoSans-Regular.ttf'
def font(n,serif=False):
    return ImageFont.truetype(FONT if serif else UI,max(10,int(n)))
def cover(slug, size, hero=False):
    f=ROOT/('premier-'+slug+'.html')
    data=json.loads(BeautifulSoup(f.read_text(),'html.parser').select_one('script.r67-data').string)
    W,H=size; im=Image.new('RGB',(W,H),BG)
    # Restrained tonal field, entirely drawn locally.
    small=Image.new('RGB',(160,100)); pix=small.load()
    for y in range(100):
        for x in range(160):
            a=max(0,1-math.hypot((x-115)/100,(y-42)/95))
            pix[x,y]=(10+int(13*a),10+int(19*a),12+int(9*a))
    im=small.resize(size,Image.Resampling.BICUBIC); d=ImageDraw.Draw(im)
    portrait=H>W*1.05
    u=min(W/1200,H/630) if not portrait else W/1080
    pad=int(56*u); fs=lambda n:font(n*u)
    def txt(x,y,s,n=18,col=INK,serif=False,anchor=None):
        d.text((int(x),int(y)),s,font=font(n*u,serif),fill=col,anchor=anchor)
    def line(coords,col=LINE,width=1): d.line(coords,fill=col,width=max(1,int(width*u)))
    # Brand mark
    x=pad;y=pad; z=30*u
    d.rectangle((x,y,x+z,y+z*.68),outline=LIME,width=max(1,int(2*u)))
    line((x+z/2,y,x+z/2,y+z*.68),LIME)
    d.ellipse((x+z*.37,y+z*.20,x+z*.63,y+z*.48),outline=LIME,width=max(1,int(u)))
    txt(x+z+12*u,y-2*u,'HPANALYTIC',21)
    title='Beşiktaş’ın dört stoper adayı' if slug=='besiktas-stoper' else 'Anis Hadj Moussa'
    sub='Hava topu mu, pasla çıkış mı?' if slug=='besiktas-stoper' else 'Beşiktaş sağda bire biri kazanır mı?'
    def wrap(s,ff,maxw):
        out=[]; cur=''
        for word in s.split():
            test=(cur+' '+word).strip()
            if cur and d.textlength(test,font=ff)>maxw: out.append(cur);cur=word
            else:cur=test
        if cur:out.append(cur)
        return out
    if portrait:
        tx=pad; ty=int(H*.14); tw=W-2*pad
        plot=(pad,int(H*.48),W-pad,int(H*.86))
        title_size=60
    else:
        tx=pad;ty=int(H*.26);tw=int(W*.46)-pad
        plot=(int(W*.51),int(H*.18),W-pad,int(H*.70))
        title_size=48
    txt(tx,ty-28*u,'PREMIER  /  ANALİZ',17,LIME)
    ff=font(title_size*u,True); yy=ty+20*u
    for s in wrap(title,ff,tw):
        d.text((tx,yy),s,font=ff,fill=INK); yy+=int(title_size*1.25*u)
    ff2=font(23*u)
    for s in wrap(sub,ff2,tw):
        d.text((tx,yy+8*u),s,font=ff2,fill=MUT);yy+=int(30*u)
    x0,y0,x1,y1=plot
    # Grid and axes; coordinates are observed aggregate values, not tracking.
    for i in range(5):
        xx=x0+(x1-x0)*i/4; yy=y0+(y1-y0)*i/4
        line((xx,y0,xx,y1),LINE)
        line((x0,yy,x1,yy),LINE)
    line((x0,y1,x1,y1),MUT)
    metrics=data['metrics']; players=data['players']
    txt(x0,y0-28*u,metrics[0]['label']+' / '+metrics[1]['label'],15,MUT)
    for i,p in enumerate(players):
        a,b=p['values'][:2]; xx=x0+(x1-x0)*a/metrics[0]['max']; yy=y1-(y1-y0)*b/metrics[1]['max']
        color=LIME if i==0 else ORANGE if i==1 else (177,186,172)
        r=5*u
        d.ellipse((xx-r*2,yy-r*2,xx+r*2,yy+r*2),outline=color,width=max(1,int(u)))
        d.ellipse((xx-r,yy-r,xx+r,yy+r),fill=color)
    # Axis tick values use the same declared scale as the plotted points.
    for i in range(5):
        xx=x0+(x1-x0)*i/4
        yy=y1-(y1-y0)*i/4
        txt(xx, y1+1*u, str(round(metrics[0]['max']*i/4)), 12, MUT, anchor='mt')
        txt(x0+3*u, yy-7*u, str(round(metrics[1]['max']*i/4))+'%', 12, MUT)
    # Separate legend to keep tightly clustered points legible.
    ly=y1+20*u
    for i,p in enumerate(players):
        col=LIME if i==0 else ORANGE if i==1 else (177,186,172)
        txt(x0,ly,'●  '+p['name']+'  ·  '+str(p['values'][0])+' / '+str(p['values'][1]),14,col)
        ly+=int(22*u)
    line((pad,H-pad-18*u,W-pad,H-pad-18*u))
    txt(pad,H-pad+1*u,'HİKMET PINARBAŞ  /  HPANALYTIC',14,MUT)
    return im
sizes={'link':(1200,630),'x':(1200,675),'instagram':(1080,1350),'whatsapp':(1080,1080),'tiktok':(1080,1920)}
for slug in ('besiktas-stoper','hadj-moussa'):
    for rev in ('r66','r67'):
        out=ROOT/'og'/rev/slug
        for name,sz in sizes.items(): cover(slug,sz).save(out/(name+'.jpg'),quality=90,optimize=True)
        (out/'credits.txt').write_text('HPAnalytic · Özgün veri görselleştirmesi.\nKaynak: makaledeki kapsamı belirtilen oyuncu özetleri.\nFotoğraf kullanılmadı. Tasarım: HPAnalytic.\n',encoding='utf8')
    if slug=='hadj-moussa':
        out=ROOT/'og'/'r67'/slug
        cover(slug,(1200,630),True).save(out/'hero.webp',quality=90)
        cover(slug,(720,900),True).save(out/'hero-mobile.webp',quality=90)
print('Original covers and cards generated')
