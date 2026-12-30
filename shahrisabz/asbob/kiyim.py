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
Lj=L/np.median(L[kur&(L>.12)]); ton(kur,(.036,.04,.054),(Lj**1.35)*(1+no2*1.5))
# yelka va yoqa biroz ochroq (chivirg'och)
# ko'ylak: kulrang-yashil trikotaj, tugmasiz
Ls=np.asarray(Image.fromarray((L*255).astype('uint8')).filter(ImageFilter.MedianFilter(17)).filter(ImageFilter.GaussianBlur(1.5))).astype(float)/255
Ls/=np.median(Ls[kuy]); rib=1+.085*np.sin(X*1.9)
ton(kuy,(.19,.182,.15),(Ls**.9)*rib*(1+no2*.8))
# shim: xaki, jinsi oqishi tekislangan
Lb=bl(L,14); hi=L-Lb; mj=jin&~belt; ton(mj,(.268,.236,.18),(1+hi*2.6+(Lb/np.median(Lb[mj])-1)*.22)*(1+no2*.5))
ton(belt,(.13,.085,.055),L/np.median(L[belt]))
# botinka: jigarrang
Lp=L/np.median(L[poy&(L>.05)]); ton(poy,(.105,.062,.038),np.clip(Lp,0,2.4)**.8)
# ko'tarilgan yoqa: kurtka matosidan, dag'al jun
yq=Image.new('L',(W,H),0); dq=ImageDraw.Draw(yq); dq.rectangle([225,611,545,700],fill=255); [dq.polygon([(384+f*x,y) for x,y in ((-66,335),(-40,330),(-20,364),(-38,376),(-62,362))],fill=255) for f in (1,-1)]
yq=np.asarray(yq.filter(ImageFilter.GaussianBlur(1))).astype(float)[...,None]/255*kuy[...,None]
out=out*(1-yq)+np.clip((L/.3)[...,None]*np.array((.042,.046,.061))*(1+no2[...,None]*3.2),0,1)*yq
# soch qora
so=(X>=768)&(((Y<250)&(L<.33)&(r<.45))|(Y>505)); w=bl(so,2.5)*np.where(X>=768,1,0); eye=((Y>120)&(Y<220)&(X>955)&(X<1100)); w=np.where(eye,0,w)
out=out*(1-w[...,None])+np.clip(L[...,None]*np.array([.2,.17,.16]),0,1)*w[...,None]
# --- yuz: tekis bug'doyrang teri, quyuq qosh, kiprik, iliq lab, katta qora qorachiq ---
def yum(cx,cy,rx,ry,p=2): return np.clip(1.25-((np.abs((X-cx)/rx))**p+(np.abs((Y-cy)/ry))**p),0,1)
def ar(z): return z[...,None]
pil=Image.fromarray((np.clip(out,0,1)*255).astype('uint8')); med=np.asarray(pil.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(2.2))).astype(float)/255
teri=((X>768)&(Y<362)&(r>.4)&(r>b*1.15)).astype(float); teri=bl(teri,1.5)
xus=np.maximum.reduce([yum(987,125,27,11,4),yum(1061,125,27,11,4),yum(988,144,17,10,4),yum(1061,144,17,10,4),yum(1024,177,20,10,4),yum(1024,208,29,12,4),yum(888,182,24,40,4),yum(1160,182,24,40,4)]); xus=bl(np.clip(xus*2,0,1),2)
k=teri*(1-xus)*.85; out=out*(1-ar(k))+(med*.5+.5*np.array((.77,.54,.405))*ar(.72+.42*med@[.3,.59,.11]))*ar(k)
out=out*(1-ar(teri)*.55)+out*np.array((1.0,.985,.95))*ar(teri)*.55
# yonoq soyasi, burun yorug'i, jag'
gol=lambda cx,cy,sx,sy: np.exp(-((X-cx)/sx)**2-((Y-cy)/sy)**2)
soya=.13*(gol(948,196,17,26)+gol(1100,196,17,26))+.07*(gol(1010,160,5,16)+gol(1038,160,5,16)); yor=.10*gol(1024,158,3.2,20)+.07*(gol(985,166,14,9)+gol(1063,166,14,9))+.05*gol(1024,95,26,12)
out=out*(1-ar(soya*teri))+ar(yor*teri)*np.array((.5,.42,.34))
# yengil soqol soyasi
sq=np.clip(gol(1024,234,66,24)+.55*gol(1024,197,25,5)+.6*(gol(950,214,16,26)+gol(1098,214,16,26)),0,1)*teri*(.6+no2*1.2)*(1-yum(1024,208,24,9,4)); out=out*(1-ar(np.clip(sq,0,1)*.36))
# lab
lb=np.clip(yum(1024,209,23,7,2.2)*1.6,0,1)*teri; out=out*(1-ar(lb)*.3)+np.array((.62,.37,.31))*ar(L*1.5)*ar(lb)*.3
# qosh va kiprik
qs=Image.new('L',(W*4,H*4),0); dq=ImageDraw.Draw(qs); rg=np.random.default_rng(3)
for f,cx in ((-1,1024),(1,1024)):
    for i in range(480):
        t=rg.random(); x=cx+f*(14.5+t*42); yy=129.5-6.2*np.sin(min(1,t*1.18)*1.75)+(5.5*max(0,t-.62)/.38 if t>.62 else 0); th=3.9*(1-.72*t**1.6)*(.75 if t<.06 else 1); y=yy+(rg.random()-.5)*2*th; l=5+2.5*rg.random(); an=.95-1.15*t
        dq.line([(x*4,y*4),((x+f*l*np.cos(an))*4,(y-l*np.sin(an)*.75)*4)],fill=int(130+90*rg.random()),width=3)
    ex=cx+f*37
    for w_,o_ in ((7,90),(3,210)): dq.line([((ex-f*15+f*30*q)*4,(147-8.2*np.sin(np.pi*min(1,q*.93+.05))**.8)*4) for q in np.linspace(0,1,24)],fill=o_,width=w_*2)
qs=np.asarray(qs.filter(ImageFilter.GaussianBlur(1.6)).resize((W,H),Image.LANCZOS)).astype(float)/255*.93
out=out*(1-ar(qs))+np.array((.075,.052,.042))*ar(qs)
# ko'z: katta to'q jigarrang qorachiq
R=np.hypot(X-903,Y-477); ir=np.clip((13.2-R)/1.6,0,1); pu=np.clip((5.6-R)/1.2,0,1); oq=np.clip((33-R)/3,0,1)*(1-ir); out=out*(1-ar(oq*.5))+np.array((.86,.83,.81))*ar(oq*.5)*ar(np.clip(1.08-R/90,0,1))
irc=np.array((.20,.105,.055))*ar(.75+.7*np.clip((Y-477)/13,-.4,1)+.25*np.sin(np.arctan2(Y-477,X-903)*17)*(R/13)); irc=irc*(1-ar(np.clip((R-10.5)/2.5,0,1)*.75)); out=out*(1-ar(ir))+irc*ar(ir); out=out*(1-ar(pu))+.012*ar(pu); yl=np.exp(-((X-899.5)**2+(Y-472.5)**2)/3.2); out=out+ar(yl)*.8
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
