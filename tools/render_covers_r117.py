"""HPAnalytic editorial cover compositor. Pillow + NumPy. No network access.
Inputs: assets/cover-r117/{source,fonts,metrics.json,credits.json}.
Rrahmani uses a data signature until a licensed photograph is available.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageFilter
import math,json,numpy as np
ROOT=Path(__file__).resolve().parents[1]; A=ROOT/'assets/cover-r117'; OUT=ROOT/'og/r117'
D=json.loads((A/'metrics.json').read_text()); C=json.loads((A/'credits.json').read_text())
BG=(10,10,12); INK=(244,242,236); MUT=(159,159,169); L=(180,255,57); O=(255,107,53)
SER='Newsreader'; IT='Newsreader-Italic'; UI='HankenGrotesk'; MON='JetBrainsMono'
def font(n,size):return ImageFont.truetype(str(A/'fonts'/(n+'.ttf')),max(8,round(size)))
def text(d,xy,s,n=20,c=INK,f=UI,anchor=None):
 d.text(xy,str(s),font=font(f,n),fill=c,anchor=anchor,stroke_width=0)
def wrap(d,s,f,n,w):
 out=[];line=''
 for word in s.split():
  v=(line+' '+word).strip()
  if line and d.textlength(v,font=font(f,n))>w:out.append(line);line=word
  else:line=v
 if line:out.append(line)
 return out
def background(w,h):
 y,x=np.mgrid[0:h,0:w];r=np.random.default_rng(117)
 light=np.exp(-(((x/w-.72)/.47)**2+((y/h-.41)/.72)**2)*1.7)
 vign=np.clip(1-.28*((x/w-.5)**2+(y/h-.5)**2),.7,1)
 noise=r.normal(0,.65,(h,w))
 ar=np.stack([np.clip((v+light*t+noise)*vign,0,255) for v,t in zip(BG,(13,16,11))],2).astype('uint8')
 return Image.fromarray(ar).convert('RGBA')
def photo(k):
 return Image.open(A/C[k]['local_file']).convert('RGB')
def grade(im):
 g=ImageOps.grayscale(im)
 g=ImageOps.autocontrast(g,cutoff=1)
 g=ImageOps.colorize(g,(12,13,17),(231,227,211),(91,94,89))
 return g.convert('RGBA')
def fit(k,w,h,center=(.5,.35)):
 return grade(ImageOps.fit(photo(k),(w,h),Image.Resampling.LANCZOS,centering=center))
def fade(im,side=True):
 w,h=im.size;y,x=np.mgrid[:h,:w];xx=x/max(1,w-1);yy=y/max(1,h-1)
 a=np.clip(xx/.27,0,1) if side else np.clip(np.minimum(xx,1-xx)/.12,0,1)
 a=a*a*(3-2*a);a*=np.clip((1-yy)/.19,0,1)*np.clip(yy/.08,0,1)
 im.putalpha(Image.fromarray((a*255).astype('uint8')));return im
def brand(d,x,y,s):
 col=L;w=34*s;h=23*s
 d.rounded_rectangle((x,y,x+w,y+h),radius=3*s,outline=col,width=max(1,round(1.7*s)))
 d.line((x+w/2,y,x+w/2,y+h),fill=col,width=max(1,round(s)))
 d.ellipse((x+w*.38,y+h*.3,x+w*.62,y+h*.7),outline=col,width=max(1,round(s)))
 text(d,(x+w+12*s,y+1*s),'HPANALYTIC',15*s,INK,MON)
def ring_tile(slug,sz):
 # 3x supersampled chart; each metric uses its source-defined scale.
 q=3;N=int(sz*q);im=Image.new('RGBA',(N,N));d=ImageDraw.Draw(im);cx=cy=N/2;R=N*.43
 c=D[{'hadj-moussa':'hadj'}.get(slug,slug)];ms=c['metrics'];p=c['players'][0];others=c['players'][1:];n=len(ms)
 def box(r):return (cx-r,cy-r,cx+r,cy+r)
 for f in [.25,.5,.75,1]:
  d.ellipse(box(R*f),outline=(108,112,111,70),width=max(1,q//2))
 if n>=4:
  for i,m in enumerate(ms):
   a=-math.pi/2+i*2*math.pi/n+.035;b=-math.pi/2+(i+1)*2*math.pi/n-.035
   def wedge(r,col):
    pts=[(cx,cy)]+[(cx+r*math.cos(a+(b-a)*j/36),cy+r*math.sin(a+(b-a)*j/36)) for j in range(37)]
    d.polygon(pts,fill=col)
   v=p['values'][i];r=R*math.sqrt(min(1,max(0,v/m['max'])))
   wedge(R,(70,76,70,90));wedge(r,(*L,205))
   if others:
    v=others[0]['values'][i];rr=R*math.sqrt(min(1,max(0,v/m['max'])))
    pts=[(cx+rr*math.cos(a+(b-a)*j/36),cy+rr*math.sin(a+(b-a)*j/36)) for j in range(37)]
    d.line(pts,fill=(*O,220),width=3)
  d.ellipse(box(R*.12),fill=(*BG,255))
 else:
  for i,m in enumerate(ms):
   r=R*(1-i*.29);width=max(4,int(R*.13));v=p['values'][i]
   d.arc(box(r),-90,269,fill=(65,69,68,180),width=width)
   d.arc(box(r),-90,-90+360*min(1,v/m['max']),fill=(*L,230),width=width)
   if others:
    v=others[0]['values'][i];rr=r-width*.63
    d.arc(box(rr),-90,-90+360*min(1,v/m['max']),fill=(*O,220),width=max(2,width//4))
 return im.resize((sz,sz),Image.Resampling.LANCZOS)
def plot(bg,slug,xy,size,opacity=1):
 im=ring_tile(slug,size)
 if opacity!=1:im.putalpha(im.getchannel('A').point(lambda v:int(v*opacity)))
 bg.alpha_composite(im,xy)
def single_photo(bg,k,box):
 x,y,w,h=box
 centers={'kislyak':(.52,.40),'boteli':(.5,.28)}
 if k=='hadj':
  # The source is a small match still; preserve the entire frame rather than inventing detail.
  back=fit(k,w,h,(.5,.35)).filter(ImageFilter.GaussianBlur(max(10,w*.045)))
  back=Image.blend(Image.new('RGBA',(w,h),(*BG,255)),back,.27)
  im=photo(k);im.thumbnail((int(w*.68),int(h*.74)),Image.Resampling.LANCZOS)
  # use a modest, deliberate contact-print enlargement
  target=(int(w*.64),int(w*.64*355/241))
  if target[1]>h*.77:target=(int(h*.77*241/355),int(h*.77))
  im=grade(photo(k).resize(target,Image.Resampling.LANCZOS))
  xx=(w-im.width)//2;yy=(h-im.height)//2
  d=ImageDraw.Draw(back);d.rectangle((xx-3,yy-3,xx+im.width+3,yy+im.height+3),outline=(116,119,109),width=2)
  back.alpha_composite(im,(xx,yy));im=fade(back)
 else:im=fade(fit(k,w,h,centers.get(k,(.5,.35))))
 bg.alpha_composite(im,(x,y))
def chart_label(d,slug,x,y,scale=1):
 c=D[{'hadj-moussa':'hadj'}.get(slug,slug)];p=c['players'][0];m=c['metrics'][0];v=p['values'][0]
 value=f'{v:.2f}'.rstrip('0').rstrip('.').replace('.',',')
 unit=m['unit'];text(d,(x,y),'MERCEK / VERİ İZİ',11*scale,L,MON)
 text(d,(x,y+23*scale),m['label'],18*scale,INK,UI)
 text(d,(x,y+48*scale),value+(' '+unit if unit else ''),22*scale,INK,MON)
 peer=c['players'][1]['name'] if len(c['players'])>1 else ''
 text(d,(x,y+80*scale),'Turuncu çizgi · '+peer.split()[-1] if peer else '',11*scale,MUT,UI)
 if len(c['metrics'])==2:text(d,(x,y+98*scale),'İç halka · '+c['metrics'][1]['label'],11*scale,MUT,UI)
def single(slug,w,h):
 k={'kislyak':'kislyak','boteli':'boteli','hadj-moussa':'hadj'}[slug]
 name={'kislyak':['Matvey','Kislyak'],'boteli':['Winsley','Boteli'],'hadj-moussa':['Anis','Hadj Moussa']}[slug]
 sub={'kislyak':'Derinden oyunu kurmak','boteli':'İlk top ve ikinci koşu','hadj-moussa':'Sağdan içeri yönelmek'}[slug]
 bg=background(w,h);d=ImageDraw.Draw(bg)
 if w/h>1.4:
  s=w/1200;S=lambda n:round(n*s)
  single_photo(bg,k,(S(535),0,S(665),h))
  d=ImageDraw.Draw(bg);brand(d,S(54),S(38),s)
  text(d,(S(54),S(104)),'PREMIER / OYUNCU İNCELEMESİ',S(13),L,MON)
  text(d,(S(50),S(137)),name[0],S(65),INK,SER)
  text(d,(S(50),S(204)),name[1],S(65),INK,IT)
  text(d,(S(54),S(287)),sub,S(22),MUT,UI)
  plot(bg,slug,(S(48),S(331)),S(220))
  d=ImageDraw.Draw(bg);chart_label(d,slug,S(280),S(401),s)
  if k=='hadj':text(d,(S(900),S(565)),'KAYNAK FOTOĞRAF · CC0',S(10),MUT,MON)
 else:
  s=w/1080;S=lambda n:round(n*s)
  top=S(40);brand(d,S(52),top,s)
  text(d,(S(52),S(105)),'PREMIER / OYUNCU İNCELEMESİ',S(16),L,MON)
  text(d,(S(47),S(140)),name[0]+' '+name[1],S(66),INK,SER)
  text(d,(S(52),S(225)),sub,S(25),MUT,UI)
  photo_y=int(h*.22);photo_h=int(h*.49);single_photo(bg,k,(int(w*.23),photo_y,int(w*.77),photo_h))
  size=min(int(w*.31),int(h*.23));py=int(h*.71)
  plot(bg,slug,(S(40),py),size);d=ImageDraw.Draw(bg)
  chart_label(d,slug,int(w*.38),py+int(size*.16),s*1.35)
  if k=='hadj':text(d,(w-S(40),int(h*.695)),'CC0 · KAYNAK FOTOĞRAF',S(13),MUT,MON,'ra')
 return bg
SUITS=['♠','♥','♦','♣']
SUITFONT=str(A/'fonts/DejaVuSans.ttf')
def signature_plate(w,h):
 # Original data signature, not a fabricated portrait. Two measured success rates.
 q=3;W=w*q;H=h*q;im=background(W,H);d=ImageDraw.Draw(im);cx=W/2;cy=H*.44;r=min(W*.39,H*.32)
 def box(r):return (cx-r,cy-r,cx+r,cy+r)
 for j in range(60):
  a=2*math.pi*j/60;rr=r*(1.06 if j%5==0 else 1.025)
  d.line((cx+r*math.cos(a),cy+r*math.sin(a),cx+rr*math.cos(a),cy+rr*math.sin(a)),fill=(88,93,83),width=q if j%5==0 else 1)
 vals=next(p['values'] for p in D['cb']['players'] if p['name']=='Amir Rrahmani')
 for j,v in enumerate(vals):
  rr=r*(1-j*.26);wid=max(q*2,round(r*.105))
  d.arc(box(rr),0,359,fill=(48,51,50),width=wid)
  d.arc(box(rr),-90,-90+3.6*v,fill=L if j==0 else (205,211,192),width=wid)
 text(d,(cx,cy-r*.09),'AR',max(12,r*.44),INK,SER,'mm')
 text(d,(cx,H*.84),'HAVA / SAVUNMA',max(8,W*.042),MUT,MON,'mm')
 text(d,(cx,H*.91),' / '.join('%'+f'{v:.2f}'.replace('.',',') for v in vals),max(8,W*.05),L,MON,'mm')
 return im.resize((w,h),Image.Resampling.LANCZOS)
def playing_card(k,name,suit,role,val,w,h):
 card=Image.new('RGBA',(w,h));d=ImageDraw.Draw(card)
 r=max(4,w*.035);paper=(233,228,213,255);dark=(20,21,25,255);red=(185,64,34,255) if suit in '♥♦' else dark
 d.rounded_rectangle((0,0,w-1,h-1),radius=r,fill=paper)
 pad=w*.055;d.rounded_rectangle((pad,pad,w-pad,h-pad),radius=r*.65,outline=(135,132,122),width=max(1,round(w*.004)))
 sym=ImageFont.truetype(SUITFONT,max(10,round(w*.115)))
 d.text((pad*1.25,pad*.85),'K',font=ImageFont.truetype(SUITFONT,max(9,round(w*.075))),fill=red)
 d.text((pad*3.3,pad*.82),suit,font=sym,fill=red)
 d.text((w-pad*1.4,h-pad*1.1),suit,font=sym,fill=red,anchor='rs')
 x0=int(w*.12);x1=int(w*.88);y0=int(h*.13);y1=int(h*.66)
 iw=x1-x0;ih=y1-y0
 centers={'milenkovic':(.5,.26),'rrahmani':(.5,.36),'pereira':(.5,.25),'solet':(.5,.26)}
 im=signature_plate(iw,ih) if k=='rrahmani' else fit(k,iw,ih,centers[k]);card.paste(im,(x0,y0))
 d=ImageDraw.Draw(card)
 d.line((x0,int(h*.69),x1,int(h*.69)),fill=(130,128,119),width=max(1,round(w*.004)))
 fs=max(10,w*.072);text(d,(w/2,h*.72),name,fs,dark,SER,'ma')
 text(d,(w/2,h*.80),role,max(8,w*.047),(66,66,66),UI,'ma')
 text(d,(w/2,h*.86),('%'+str(val).replace('.',',')) if val is not None else 'VERİ İMZASI',max(8,w*.049),dark,MON,'ma')
 return card
def cb(w,h):
 bg=background(w,h);d=ImageDraw.Draw(bg);land=w/h>1.4
 names=[('milenkovic','Milenković','♠','Hava · merkez'),('rrahmani','Rrahmani','♥','Hava savunması'),('pereira','Léo Pereira','♦','Sol ayak'),('solet','Solet','♣','Topla çıkış')]
 vals={p['name']:p['values'][0] for p in D['cb']['players']}
 values=[vals.get('Nikola Milenković'),vals.get('Amir Rrahmani'),vals.get('Léo Pereira',vals.get('Leo Pereira')),vals.get('Oumar Solet')]
 if land:
  s=w/1200;S=lambda n:round(n*s);brand(d,S(54),S(34),s)
  text(d,(S(54),S(83)),'PREMIER / BEŞİKTAŞ',S(12),L,MON)
  text(d,(S(50),S(105)),'Dört stoper, dört oyun',S(48),INK,SER)
  # Aerial-duel success rates are the same summary scope used on the cards.
  plot(bg,'cb',(S(1000),S(5)),S(135),.95);d=ImageDraw.Draw(bg)
  cw=S(245);ch=S(354);gap=S(31);start=(w-(4*cw+3*gap))//2;y=S(200)
  for i,(k,n,su,role) in enumerate(names):
   card=playing_card(k,n,su,role,values[i],cw,ch);bg.alpha_composite(card,(start+i*(cw+gap),y))
  d=ImageDraw.Draw(bg);text(d,(S(850),S(78)),'HAVA / SAVUNMA',S(11),MUT,MON);text(d,(S(54),S(172)),'HAVA MÜCADELESİ KAZANMA · OYUNCU ÖZETLERİ',S(12),MUT,MON)
  text(d,(S(54),S(565)),'Rrahmani: veri imzası · diğer portreler: kaynak fotoğraf',S(12),MUT,UI)
 else:
  s=w/1080;S=lambda n:round(n*s);brand(d,S(45),S(38),s)
  text(d,(S(45),S(98)),'PREMIER / BEŞİKTAŞ',S(15),L,MON)
  text(d,(S(42),S(132)),'Dört stoper, dört oyun',S(54),INK,SER)
  text(d,(S(45),S(202)),'Hava mücadelesi · oyuncu özetleri',S(19),MUT,UI)
  plot(bg,'cb',(w-S(150),S(25)),S(110),.85)
  avail=h-S(320);cw=min(S(340),int((avail-S(30))/2*.69));ch=int(cw*1.44)
  gap=S(20);start=(w-2*cw-gap)//2;total=2*ch+gap;yy=S(257)+max(0,(avail-total)//2)
  for i,(k,n,su,role) in enumerate(names):
   bg.alpha_composite(playing_card(k,n,su,role,values[i],cw,ch),(start+(i%2)*(cw+gap),yy+(i//2)*(ch+gap)))
  d=ImageDraw.Draw(bg);text(d,(S(45),h-S(65)),'Rrahmani: veri imzası · fotoğraf bekleniyor',S(15),MUT,UI)
 return bg
def footer(bg,slug):
 w,h=bg.size;d=ImageDraw.Draw(bg);s=w/(1200 if w/h>1.4 else 1080)
 pad=round(54*s);y=h-round(29*s)
 d.line((pad,y-round(8*s),w-pad,y-round(8*s)),fill=(65,68,68),width=max(1,round(s)))
 if slug=='besiktas-stoper':credit='E. L. Laut CC BY-SA 3.0 · Bryan Berlin / Werner100359 CC BY-SA 4.0 · HPAnalytic veri imzası'
 else:
  k={'kislyak':'kislyak','boteli':'boteli','hadj-moussa':'hadj'}[slug];credit=C[k]['credit']+' · '+C[k]['license']+' · kadraj / ton uyarlaması'
 text(d,(pad,y),credit,12*s,MUT,MON)
 return bg.convert('RGB')
# The same signature is embedded next to Rrahmani's article metrics.
(A/'portraits').mkdir(exist_ok=True)
signature_plate(400,460).convert('RGB').save(A/'portraits/rrahmani-signature.webp','WEBP',quality=94,method=6)
SIZES={'link':(1200,630),'x':(1200,675),'instagram':(1080,1350),'whatsapp':(1080,1080),'tiktok':(1080,1920)}
for slug in ['kislyak','boteli','hadj-moussa','besiktas-stoper']:
 folder=OUT/slug;folder.mkdir(parents=True,exist_ok=True)
 for kind,(w,h) in SIZES.items():
  # Render a separate composition for each aspect, not a stretched crop.
  im=footer(cb(w,h) if slug=='besiktas-stoper' else single(slug,w,h),slug)
  im.save(folder/(kind+'.jpg'),quality=92,optimize=True,subsampling=0)
 for kind,sz in [('hero',(1200,630)),('hero-mobile',(720,900))]:
  w,h=sz
  im=footer(cb(w,h) if slug=='besiktas-stoper' else single(slug,w,h),slug)
  im.save(folder/(kind+'.webp'),'WEBP',quality=92,method=6)
print('R117: 4 covers × 7 formats')
