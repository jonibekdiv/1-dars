import numpy as np
from skimage.measure import marching_cubes
import fast_simplification, base64, sys
# x+ = haykalning chap tomoni (tomoshabinga o'ngda), y tepaga, z oldinga
h=.0085
ax=lambda a,b:np.arange(a,b,h,dtype=np.float32)
X,Y,Z=np.meshgrid(ax(-.50,.46),ax(-.02,1.72),ax(-.36,.36),indexing='ij')
def smin(a,b,k): t=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*t-k*t*(1-t)
def smax(a,b,k): return -smin(-a,-b,k)
def cone(a,b,ra,rb,sz=1.):
    a=np.array(a,float);b=np.array(b,float);d=b-a
    px,py,pz=X-a[0],Y-a[1],(Z-a[2])
    t=np.clip((px*d[0]+py*d[1]+pz*d[2])/(d@d),0,1).astype(np.float32)
    q=np.sqrt((px-t*d[0])**2+(py-t*d[1])**2+((pz-t*d[2])/sz)**2)
    return q-(ra+(rb-ra)*t)
def ell(c,r):
    q=np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2); return (q-1)*min(r)
def box(c,r,rd=.01):
    q=[abs(X-c[0])-r[0]+rd,abs(Y-c[1])-r[1]+rd,abs(Z-c[2])-r[2]+rd]
    o=np.sqrt(sum(np.maximum(v,0)**2 for v in q)); return o+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-rd
def tube(ys,rx,rz,cx,cz,p=2.):   # balandlik bo'yicha o'zgaruvchi ko'ndalang kesim
    f=lambda v:np.interp(Y,ys,v).astype(np.float32)
    a,b=f(rx),f(rz); return (((abs((X-f(cx))/a))**p+(abs((Z-f(cz))/b))**p)**(1/p)-1)*np.minimum(a,b)
A=np.arctan2(X,Z)
# --- oyoqlar va etiklar: chap oyoq (x+) oldinda, o'ng oyoq biroz orqada
LH,LK,LA=(.092,.90,.0),(.112,.50,.055),(.115,.10,.035)
RH,RK,RA=(-.092,.90,.0),(-.125,.50,.0),(-.140,.10,-.04)
def leg(H,K,F,toe):
    l=smin(cone(H,K,.103,.072),cone(K,F,.071,.050),.03)
    l=smin(l,ell((K[0]+(F[0]-K[0])*.3,.39,K[2]-.022),(.066,.12,.070)),.03)          # boldir
    f=smin(cone((F[0],.06,F[2]-.03),(toe[0],.040,toe[1]),.055,.043),cone((F[0],.10,F[2]-.005),(F[0],.055,F[2]+.03),.058,.055),.03)
    l=smin(l,f,.025); l=np.maximum(l,-(Y-.002))
    cuff=np.maximum(cone((K[0],.46,K[2]),(K[0],.40,K[2]-.004),.084,.079),abs(Y-.435)-.022)   # etik qo'nji
    l=smin(l,cuff,.008)
    for y,am in((.13,.006),(.165,.005),(.20,.004)): l=l-am*np.exp(-((Y-y-.02*np.sin(A*2+y*30))/.010)**2)
    return l
legs=np.minimum(leg(LH,LK,LA,(.150,.185)),leg(RH,RK,RA,(-.200,.105)))
# --- gavda (yelkador, keng ko'krak)
ys=[.86,.95,1.04,1.12,1.22,1.32,1.40,1.46,1.50,1.54]
tor=tube(ys,[.180,.176,.168,.176,.200,.216,.212,.170,.105,.072],[.135,.130,.126,.132,.148,.154,.140,.112,.085,.070],[0]*10,[.004,.004,.004,.006,.010,.008,-.004,-.012,-.010,-.006],2.35)
tor=smin(tor,ell((-.085,1.335,.092),(.095,.075,.062)),.05); tor=smin(tor,ell((.085,1.335,.092),(.095,.075,.062)),.05)
fold=lambda:.0032*np.sin(X*34+Y*46+2*np.sin(Y*17))*np.exp(-((Y-1.13)/.10)**2)+.003*np.sin(A*9+Y*30)*np.exp(-((Y-1.20)/.12)**2)
tor=tor+fold()
tor=np.maximum(tor,-(Y-.90)); tor=np.maximum(tor,Y-1.545)
# yoqa: V shaklidagi qiya bo'yin va chok
for s in(-1,1):
    d=abs((X*s)-(1.50-Y)*-.0-np.clip((Y-1.20)*.27,0,.09)); on=np.clip((Y-1.19)/.02,0,1)*np.clip((1.50-Y)/.03,0,1)*(Z>0)
    tor=tor-.011*np.exp(-(d/.010)**2)*on
tor=tor+.006*np.exp(-(abs(X)/.006)**2)*(Z>0)*(Y<1.21)*(Y>1.02)
for y in(1.265,): tor=tor-.004*np.exp(-((Y-y-.02*np.cos(X*9))/.008)**2)*(Z>0)
# --- etak: o'ng tomoni tizzagacha tushgan, chap oyoq ustidan ochilib burilgan
hem=np.interp(X,[-.30,-.05,.02,.05,.10,.24],[.515,.525,.60,.76,.815,.80]).astype(np.float32)
sy=[.45,.55,.70,.85,.96,1.04]
sk=tube(sy,[.226,.222,.214,.206,.190,.174],[.190,.184,.172,.158,.142,.130],[-.022,-.020,-.012,-.004,0,0],[.012,.012,.012,.008,.004,.004],2.15)
sk=sk+(.009*np.sin(A*8+.6)+.005*np.sin(A*17+Y*7))*np.clip((1.0-Y)/.35,0,1)
sk=np.maximum(sk,-(Y-hem)); sk=np.maximum(sk,Y-1.04)
sk=np.maximum(sk,-(sk+.030)) if False else sk
inner=tube(sy,[.196,.192,.186,.18,.17,.15],[.162,.156,.146,.136,.12,.11],[-.022,-.020,-.012,-.004,0,0],[.012]*6,2.15)
sk=smax(sk,-np.maximum(inner,(Y-.90)),.008)          # ichi bo'sh mato
edge=abs(Y-hem-.022); sk=sk-.005*np.exp(-(edge/.013)**2)         # hoshiya
# chap son ustidagi burma (qayrilgan etak)
br=cone((.010,.815,.150),(.190,.850,.085),.026,.024); br=smin(br,cone((.012,.90,.135),(.178,.925,.085),.040,.034),.06); br=br+.004*np.sin(Y*70+X*25)
# --- kamar
belt=smax(tube([.98,1.08],[.188,.186],[.149,.147],[0,0],[.005,.005],2.35),abs(Y-1.03)-.023,.005)
belt=np.minimum(belt,box((0,1.03,.152),(.036,.032,.014),.008))
for a in np.linspace(-1.2,1.2,7):
    if abs(a)>.25: belt=np.minimum(belt,ell((.186*np.sin(a),1.03,.005+.148*np.cos(a)),(.017,.017,.012)))
# --- qo'llar: o'ng qo'l belda, chap qo'l pastga tushgan
RS,RE,RW=(-.235,1.415,-.015),(-.345,1.165,-.055),(-.222,1.035,.110)
LS,LE,LW=(.235,1.415,-.015),(.300,1.150,-.035),(.315,.925,.030)
def arm(S,E,W):
    a=smin(cone(S,E,.082,.062),cone(E,W,.060,.041),.03)
    a=a+.004*np.sin(Y*85+X*30)*np.exp(-((Y-E[1])/.07)**2)
    c=np.array(E)*.25+np.array(W)*.75; d=(np.array(W)-np.array(E)); d=d/np.linalg.norm(d)
    a=np.minimum(a,cone(c-d*.02,np.array(W)-d*.004,.054,.050))               # yengcha
    m=np.array(S)*.30+np.array(E)*.70; u=np.array(E)-np.array(S);u=u/np.linalg.norm(u)
    a=np.minimum(a,cone(m-u*.018,m+u*.018,.081,.079))                        # yeng halqasi
    return a
arms=np.minimum(arm(RS,RE,RW),arm(LS,LE,LW))
def hand(W,d,up,s):     # kaft va barmoqlar
    W=np.array(W);d=np.array(d,float);d/=np.linalg.norm(d);up=np.array(up,float);up-=d*(up@d);up/=np.linalg.norm(up);n=np.cross(d,up)
    r=cone(W-d*.02,W+d*.055,.030,.032)
    r=smin(r,cone(W+d*.04+up*.018,W+d*.075+up*.026,.021,.018),.012); r=smin(r,cone(W+d*.04-up*.018,W+d*.075-up*.022,.021,.017),.012)
    for i,(o,l) in enumerate(((.030,.072),(.011,.080),(-.009,.074),(-.028,.058))):
        a=W+d*.078+up*o; b=a+d*l*.55+n*s*.012; c=b+d*l*.40+n*s*.030
        r=smin(r,np.minimum(cone(a,b,.0125,.0115),cone(b,c,.0115,.0095)),.004)
    a=W+d*.015+up*.030; b=a+d*.040+up*.024+n*s*.014; r=smin(r,np.minimum(cone(a,b,.016,.0135),cone(b,b+d*.036+n*s*.008,.0135,.011)),.008)
    return r
hr=hand(RW,(.70,-.42,.35),(.25,.9,.2),1); hl=hand(LW,(.03,-1,.12),(-.12,.1,1),-1)
# --- yelkadagi rido: yelkalarni yopgan, orqadan tushgan, o'ng tomonda osilgan
cape=tube([.10,.30,.60,.90,1.15,1.32,1.42,1.475,1.51],[.265,.275,.290,.305,.325,.325,.295,.205,.110],[.150,.155,.165,.175,.185,.180,.160,.128,.092],[-.045,-.045,-.035,-.02,0,0,0,0,0],[-.105,-.100,-.095,-.08,-.055,-.035,-.025,-.022,-.018],2.3)
wv=(.016*np.sin(A*11+Y*3)+.010*np.sin(A*19-Y*5+1))*np.clip((1.36-Y)/.5,0,1); cape=cape+wv
ci=cape+.024
sh=np.maximum(cape,-ci)
low=np.interp(X,[-.34,-.2,0,.2,.34],[.13,.09,.07,.10,.42]).astype(np.float32)
sh=np.maximum(sh,-(Y-low)); sh=np.maximum(sh,Y-1.505)
# old tomondan ochiq: yelkada keng, pastda faqat orqada
op=np.interp(Y,[0,.6,.95,1.15,1.28,1.38,1.46,1.52],[-.085,-.075,-.06,-.02,.03,.085,.10,.10]).astype(np.float32)
opx=np.interp(Y,[1.10,1.25,1.36,1.45,1.52],[.30,.262,.205,.135,.085]).astype(np.float32)
front=np.maximum(Z-op, 0)*1.0
tt=np.clip((abs(X)-opx)/.05,0,1); tt=tt*tt*(3-2*tt); cut=Z-op-.13*tt
sh=smax(sh,cut,.012)
# yelka yopqichi (qalin mato, tashqariga turtib chiqqan)
for s in(-1,1):
    c=smin(cone((s*.120,1.470,-.030),(s*.262,1.385,-.028),.060,.092),cone((s*.262,1.385,-.028),(s*.318,1.18,-.050),.092,.090),.06)
    c=c+.004*np.sin(Y*40+X*s*60)+.003*np.sin(X*s*110-Y*30)
    c=smax(c,-(Y-1.215+.5*(abs(X)-.30)-.03*np.sin(Z*30)),.012); c=smax(c,-cone((s*.262,1.36,-.028),(s*.318,1.10,-.050),.076,.080),.008); sh=smin(sh,c,.030)
# yoqa atrofidagi rido hoshiyasi
for s in(-1,1): sh=smin(sh,cone((s*.085,1.500,.005),(s*.195,1.375,.118),.017,.013),.015); 
# o'ng qo'l ostidan osilgan rido uchi
dr=smin(cone((-.255,1.03,.045),(-.300,.72,.005),.046,.062),cone((-.300,.72,.005),(-.285,.33,-.045),.062,.046),.05)
dr=dr+.012*np.sin(X*88+Z*58+Y*3); dr=np.maximum(dr,-(Y-.31-.12*(X+.29)))
# --- tagkursi (yupqa bronza plita)
base=np.maximum(box((-.01,-.002,.0),(.30,.016,.25),.006),-(Y+.018))
body=smin(tor,legs,.012); body=np.minimum(body,sk); body=smin(body,np.maximum(br,-(Y-.79)),.018); body=np.minimum(body,belt); body=smin(body,arms,.012)
body=np.minimum(np.minimum(body,hr),hl); body=smin(body,sh,.010); body=smin(body,dr,.016); body=np.minimum(body,base)
neck=cone((0,1.47,-.012),(0,1.60,.002),.066,.058); body=smin(body,neck,.02)

from scipy.ndimage import map_coordinates
b=lambda a:base64.b64encode(a.tobytes()).decode()
def chiq(body,T,h):
    O=np.array([X[0,0,0],Y[0,0,0],Z[0,0,0]]); V,F,N,_=marching_cubes(body.astype(np.float32),0,spacing=(h,h,h)); V+=O
    v,f=fast_simplification.simplify(V.astype(np.float32),F.astype(np.int32),target_count=T)
    g=np.gradient(body,h); n=np.stack([map_coordinates(q,((v-O)/h).T,order=1,mode='nearest') for q in g],1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    if (np.einsum('ij,ij->i',fn,n[f[:,0]])<0).mean()>.5: f=f[:,::-1]
    print(len(F),'->',len(v),len(f)); return '["%s","%s","%s"]'%(b(np.round(v*10000).astype('<i2')),b(np.round(n*127).astype(np.int8)),b(f.astype('<u2')))
o1=chiq(body,int(sys.argv[1]) if len(sys.argv)>1 else 24000,h)
# --- soqol va toj (bosh bilan birga buriladi)
h=.004; X,Y,Z=np.meshgrid(ax(-.16,.16),ax(1.48,1.90),ax(-.18,.20),indexing='ij'); A=np.arctan2(X,Z)
soq=smin(ell((0,1.570,.108),(.047,.040,.036)),cone((0,1.560,.116),(0,1.522,.124),.031,.016),.02)
for q in(-1,1):
    soq=smin(soq,smin(cone((q*.096,1.672,.030),(q*.080,1.605,.068),.011,.021),cone((q*.080,1.605,.068),(q*.036,1.572,.110),.021,.026),.02),.02)
    soq=smin(soq,smin(cone((q*.006,1.624,.143),(q*.036,1.612,.127),.0085,.0085),cone((q*.036,1.612,.127),(q*.046,1.580,.114),.0085,.008),.008),.006)
soch=np.maximum(ell((0,1.668,-.006),(.116,.135,.118)),Z-.040+.35*(1.70-Y).clip(0,.3)); soch=np.maximum(soch,1.535-Y); soch=soch+.0030*np.sin(np.arctan2(X,Z)*46+np.sin(Y*50)*1.2)
soq=smin(soq,soch,.012)
soq=np.maximum(soq,-ell((0,1.603,.150),(.022,.0055,.022))); soq=soq+.0020*np.sin(X*330+np.sin(Y*60)*1.5)+.0012*np.sin(X*610+Y*90)
R=np.sqrt((X/.110)**2+((Z-.022)/.126)**2); up=np.clip((Y-1.735)/.13,0,1); q=(R-1-.09*up)*.110
A=np.arctan2(X,Z-.022); uc=abs(((A/(2*np.pi)*8+.5)%1)-.5); tb=1.768+.070*np.clip(1-uc*2.3,0,1)**1.3
toj=np.maximum(abs(q)-.0055,np.maximum(Y-tb,-(Y-1.728-.010*np.cos(A))))
toj=np.minimum(toj,np.maximum(abs(q)-.0105,abs(Y-1.740-.010*np.cos(A))-.011))
for k in range(8):
    a=k/8*2*np.pi; toj=smin(toj,ell((.116*np.sin(a),1.785,.022+.133*np.cos(a)),(.010,.013,.010)),.004)
o2=chiq(np.minimum(soq,toj),6000,h)
s="/* Amir Temur haykali: suratga qarab o'yilgan shakl (o'zimizniki) */\nconst HAYKAL = [%s,%s];\n"%(o1,o2)
open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','assets','haykal.js'),'w').write(s);print(len(s))
