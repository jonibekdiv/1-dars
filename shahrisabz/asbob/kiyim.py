import numpy as np, io, base64, sys
from PIL import Image, ImageDraw, ImageFilter
im=Image.open('/tmp/sk/Male_Adult_07.png').convert('RGBA'); a=np.asarray(im).astype(float); rgb=a[...,:3]/255; al=a[...,3]
H,W=al.shape; Y,X=np.mgrid[0:H,0:W]; L=rgb@[.3,.59,.11]; r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
def bl(m,s): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(s))).astype(float)/255
rng=np.random.default_rng(7); no=rng.normal(size=(H,W)); no2=bl(.5+no*.18,1.2)-.5
qol=(Y>638)&((X<192)|((X>576)&(X<768))); jin=((Y<333)&((X<213)|((X>553)&(X<768)))); belt=(Y<22)&jin&(r>b*1.02)
poy=((Y>664)&(((X>160)&(X<322))|((X>446)&(X<606))))|((Y>536)&(((X>186)&(X<240))|((X>530)&(X<582)))&(r>b*1.25)&(L<.2))
et=(Y<700)&(X>268)&(X<500); poy&=~et
kuy=(X<768)&~qol&~jin&~poy&(r>b*1.28)&(Y>30)&(X>193)&(X<577)
kuy=bl(kuy,.8)>.45; kur=(X<768)&~qol&~jin&~poy&~kuy
out=rgb.copy()
def ton(m,c,l,gam=1.): 
    k=(l[...,None])*np.array(c); out[m]=np.clip(k,0,1)[m]
# kurtka: to'q ko'k-qora, dag'al jun
Lj=L/np.median(L[kur&(L>.12)]); ton(kur,(.062,.068,.088),(Lj**1.35)*(1+no2*1.5))
# yelka va yoqa biroz ochroq (chivirg'och)
# ko'ylak: kulrang-yashil trikotaj, tugmasiz
Ls=np.asarray(Image.fromarray((L*255).astype('uint8')).filter(ImageFilter.MedianFilter(17)).filter(ImageFilter.GaussianBlur(1.5))).astype(float)/255
Ls/=np.median(Ls[kuy]); rib=1+.085*np.sin(X*1.9)
ton(kuy,(.232,.205,.148),(Ls**.9)*rib*(1+no2*.8))
# shim: xaki, jinsi oqishi tekislangan
Lb=bl(L,14); hi=L-Lb; mj=jin&~belt; ton(mj,(.315,.272,.2),(1+hi*2.6+(Lb/np.median(Lb[mj])-1)*.22)*(1+no2*.5))
ton(belt,(.13,.085,.055),L/np.median(L[belt]))
# botinka: jigarrang
Lp=L/np.median(L[poy&(L>.05)]); ton(poy,(.135,.078,.046),np.clip(Lp,0,2.4)**.8)
# soch qora
so=(X>=768)&(((Y<250)&(L<.33)&(r<.45))|(Y>505)); w=bl(so,2.5)*np.where(X>=768,1,0); eye=((Y>120)&(Y<220)&(X>955)&(X<1100)); w=np.where(eye,0,w)
out=out*(1-w[...,None])+np.clip(L[...,None]*np.array([.34,.31,.32]),0,1)*w[...,None]
o=Image.fromarray((np.clip(out,0,1)*255).astype('uint8')).convert('RGBA')
# cho'ntaklar (kargo) va zanjir: 3x o'lchamda chizib kichraytiriladi
K=3; ov=Image.new('RGBA',(W*K,H*K),(0,0,0,0)); d=ImageDraw.Draw(ov)
def P(*p): return [(x*K,y*K) for x,y in p]
for cx in (108,655):
    x0,x1,y0,y1=cx-37,cx+37,150,214
    d.rectangle([(x0-1)*K,(y0+2)*K,(x1+3)*K,(y1+3)*K],fill=(20,16,10,95)); d.rectangle([x0*K,y0*K,x1*K,y1*K],fill=(99,87,64,235),outline=(52,44,31,255),width=3)
    d.rectangle([(cx-2)*K,(y0+17)*K,(cx+1)*K,y1*K],fill=(60,51,36,120)); d.rectangle([(x0-1)*K,(y0+17)*K,(x1+1)*K,(y0+20)*K],fill=(25,20,13,150))
    d.rectangle([(x0-1)*K,y0*K,(x1+1)*K,(y0+17)*K],fill=(108,95,70,255),outline=(54,45,32,255),width=3); d.line(P((x0+1,y0+14),(x1-1,y0+14)),fill=(70,60,42,255),width=2); d.line(P((x0+3,y0+2),(x0+3,y1-2)),fill=(74,64,45,170),width=2); d.line(P((x1-3,y0+2),(x1-3,y1-2)),fill=(74,64,45,170),width=2)
    for q in (x0+9,x1-9): d.ellipse([(q-2)*K,(y0+7)*K,(q+2)*K,(y0+11)*K],fill=(40,33,24,255))
    for yy in (104,300): d.line(P((cx-95 if cx<400 else cx-90,yy),(cx+95,yy+2)),fill=(70,60,42,90),width=3)
ov=ov.filter(ImageFilter.GaussianBlur(.9)); d=ImageDraw.Draw(ov)
o.alpha_composite(ov.resize((W,H),Image.LANCZOS)); o=np.asarray(o).copy(); o[...,3]=al
Image.fromarray(o).save('/tmp/sk/q07.png'); f=io.BytesIO(); Image.fromarray(o).save(f,'WEBP',quality=84,alpha_quality=90,method=6); print(len(f.getvalue()))
open('/home/claude/1-dars/shahrisabz/assets/qahramon.js','w').write("/* O'yinchi qahramonining kiyimi: Rocketbox Male_Adult_07 teksturasidan (MIT) qayta bo'yalgan, asbob/kiyim.py */\nSKINS.Male_Adult_07Q = ['data:image/webp;base64,"+base64.b64encode(f.getvalue()).decode()+"', SKINS.Male_Adult_07[1]]; PEOPLE.m.Male_Adult_07Q = PEOPLE.m.Male_Adult_07;\n")
