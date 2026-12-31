# Shaharning haqiqiy yer qoplamasi: qayerda uy, dala, soy bo'yi, zavod tomi, daraxt va temir yo'l borligi.
# Manba (hammasi ochiq litsenziya): Sentinel-2 (Copernicus, 2026-08-31, 10 m), Meta/WRI daraxt balandligi (CC BY 4.0, 1 m), OpenStreetMap/Overture (ODbL).
# Ishlatish: python3 asbob/yer.py bands.npz chm.npz segment.parquet   -> assets/yer.js
import sys, json, math, base64, numpy as np, shapely, pyarrow.parquet as pq
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, split
from shapely.strtree import STRtree
from scipy import ndimage as nd
T = open('assets/map.js').read(); M = json.loads(T[T.index('{'):T.rindex('}') + 1])
o = np.load(sys.argv[1]); b2, b3, b4, b8 = [o[k] for k in ('B02', 'B03', 'B04', 'B08')]
X0, Z0, C = -2500, -2700, 10; H, W = b2.shape
nv = (b8 - b4) / (b8 + b4 + 1); br = (b2 + b3 + b4) / 3; kk = b2 / (b4 + 1)
def sd(a, k): m = nd.uniform_filter(a, k); return np.sqrt(np.maximum(0, nd.uniform_filter(a * a, k) - m * m))
def yirik(m, n): L, k = nd.label(m); s = nd.sum(m, L, range(k + 1)); s[0] = 0; return np.isin(L, np.where(s >= n)[0])
N = M['N']; ln = lambda r: LineString([N[r[0]]] + list(zip(r[5][::2], r[5][1::2])) + [N[r[1]]])
road = unary_union([ln(r).buffer(6.5 if r[2] < 2 else 13) for r in M['R']]); pol = lambda p: Polygon(list(zip(p[::2], p[1::2]))).buffer(0)
bl = [pol(b[2]) for b in M['bl']]; blt = STRtree(bl); parks = unary_union([pol(p) for p in M['parks']]); area = unary_union([pol(p) for _, p in M['area']])
# 1. dala: silliq yuzali katta joy
q = sd(br, 5) / (nd.uniform_filter(br, 5) + 300); f = ((q < .13) & ((br - b2) / (br + 1) > .06) & (b2 < 1700)) | ((q < .16) & (nv > .45))
f = nd.binary_dilation(nd.binary_opening(f, np.ones((3, 3))), np.ones((3, 3))); f = yirik(f, 110)
# 2. soy bo'yi va katta daraxtzor
g = yirik(nd.binary_opening(nd.binary_closing(nv > .4, np.ones((2, 2))), np.ones((3, 3))) & ~f, 40)
# 3. katta oq/ko'k tomlar
t = yirik(nd.binary_opening((b2 > 1900) & (kk > .8) & (sd(br, 3) / (br + 1) < .16), np.ones((2, 2))), 10)
S = np.zeros((H, W), 'u1'); S[(nv > .4) & ~f] = 7; S[(b4 / (b3 + 1) > 1.32) & (b4 > 1500)] = 5; S[(kk > 1.12) & (b2 > 900)] = 6; S[g] = 1; S[f & (nv <= .3)] = 3; S[f & (nv > .3)] = 2
# OSM dagi sanoat hududlari: ichida turar joy yo'q
for x0, z0, x1, z1 in [(-641, -1225, -229, -862), (-1234, -1497, -1006, -943)]: q = S[(z0 - Z0) // C:(z1 - Z0) // C, (x0 - X0) // C:(x1 - X0) // C]; q[(q == 0) | (q > 4)] = 4
# dalalar orasidagi ingichka yo'lakda uy bo'lmaydi
u = np.isin(S, (0, 5, 6, 7)); S[u & ~nd.binary_opening(u, np.ones((4, 4))) & (nd.uniform_filter(np.isin(S, (2, 3)).astype(float), 9) > .3)] = 1
# ko'pburchaklar
def polys(m, tol, mn):
    G = unary_union([box(X0 + C * x, Z0 + C * z, X0 + C * x + C, Z0 + C * z + C) for z, x in np.argwhere(m)]).buffer(6).buffer(-12).buffer(6).simplify(tol).difference(road).difference(unary_union([b.buffer(3) for b in bl])).difference(parks).difference(area).buffer(-1)
    out = []; Q = list(getattr(G, 'geoms', [G]))
    while Q:
        p = Q.pop()
        if p.geom_type != 'Polygon' or p.area < mn: continue
        if p.interiors:
            c = Polygon(max(p.interiors, key=lambda r: Polygon(r).area)).centroid; Q += list(split(p, LineString([(c.x, -9e3), (c.x + .01, 9e3)])).geoms); continue
        out.append(p.simplify(1.5))
    return out
D = []
for k, m, tol, mn in [(2, S == 2, 7, 900), (3, S == 3, 7, 900), (1, S == 1, 6, 500)]:
    for p in polys(nd.binary_closing(m, np.ones((3, 3))), tol, mn):
        r = list(p.minimum_rotated_rectangle.exterior.coords); e = max(zip(r, r[1:]), key=lambda u: math.dist(*u)); D.append([k, round(math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]), 2), [round(v) for c in list(p.exterior.coords)[:-1] for v in c]])
# omborlar
L, n = nd.label(t); O = []
for i in range(1, n + 1):
    c = np.argwhere(L == i); G = unary_union([box(X0 + C * x, Z0 + C * z, X0 + C * x + C, Z0 + C * z + C) for z, x in c]); ce = G.centroid
    if not (-2130 < ce.x < 2630 and -2330 < ce.y < 3480): continue
    if G.intersection(road).area > .3 * G.area or sum(bl[j].intersection(G).area for j in blt.query(G)) > .2 * G.area or G.intersects(parks): continue
    zavod = -1500 < ce.x < 700 and -2250 < ce.y < -850
    if not zavod or G.area < 1300: continue  # faqat Google suratida tasdiqlangan sanoat hududi
    r = list(G.minimum_rotated_rectangle.exterior.coords); a, b = math.dist(r[0], r[1]), math.dist(r[1], r[2]); u = math.atan2(-(r[1][1] - r[0][1]), r[1][0] - r[0][0])
    # shahar to'ri bilan bir xil burchak: eng yaqin ko'cha
    e = min(M['R'], key=lambda s: ln(s).distance(ce)); q = ln(e); d = q.project(ce); A, B = q.interpolate(max(0, d - 5)), q.interpolate(d + 5); w = math.atan2(-(B.y - A.y), B.x - A.x); w = (w - u + math.pi / 4) % (math.pi / 2) - math.pi / 4 + u
    s = math.sqrt(G.area / (a * b)); z, x = c.mean(0).astype(int); cl = np.median(b2[tuple(c.T)] / (b4[tuple(c.T)] + 1)); O.append([round(ce.x), round(ce.y), round(a * s), round(b * s), round(w, 2), 1 if cl > .98 else 0]); S[tuple(c.T)] = 4
# 4. daraxtlar: 1 m li balandlik xaritasidagi cho'qqilar, 2026-yil suratida hali yashil bo'lganlari; xarita bo'sh joyda 10 m li yashil katak
z = np.load(sys.argv[2]); A = z['a']; w, s, e, n = z['b']; h, k = A.shape; sm = nd.gaussian_filter(A, 1); pk = (sm == nd.maximum_filter(sm, 9)) & (A >= 3.2); r, c = np.nonzero(pk)
mx = w + (c + .5) * (e - w) / k; my = n - (r + .5) * (n - s) / h; lo = mx / 6378137 * 180 / math.pi; la = np.degrees(np.arctan(np.sinh(my / 6378137))); tx = (lo - 66.829) * 86440; tz = (39.0606 - la) * 111000; th = A[r, c]
gi = lambda x, y: (np.clip((y - Z0) // C, 0, H - 1).astype(int), np.clip((x - X0) // C, 0, W - 1).astype(int)); ns = nd.maximum_filter(nv, 3); ok = (ns[gi(tx, tz)] > .33) & (S[gi(tx, tz)] != 4); tx, tz, th = tx[ok], tz[ok], th[ok]
bor = np.zeros((H, W), 'u1'); bor[gi(tx, tz)] = 1; bor = nd.maximum_filter(bor, 3); rg = np.random.default_rng(7); y, x = np.nonzero((nv > .42) & ~f & (bor == 0)); tx = np.r_[tx, X0 + C * (x + rg.random(len(x)))]; tz = np.r_[tz, Z0 + C * (y + rg.random(len(y)))]; th = np.r_[th, 4 + 3 * rg.random(len(x))]
ok = (tx > X0) & (tx < X0 + W * C) & (tz > Z0) & (tz < Z0 + H * C); tx, tz, th = tx[ok], tz[ok], th[ok]; i = np.lexsort((tx, tz)); a = np.zeros((len(i), 5), 'u1'); px = np.round((tx[i] - X0) * 4).astype('u2'); pz = np.round((tz[i] - Z0) * 4).astype('u2'); a[:, 0] = px >> 8; a[:, 1] = px & 255; a[:, 2] = pz >> 8; a[:, 3] = pz & 255; a[:, 4] = np.clip(th[i] * 8, 0, 255)
# 5. temir yo'l
RL = []
for q in pq.read_table(sys.argv[3]).to_pylist():
    if q['subtype'] != 'rail': continue
    g = LineString([((u - 66.829) * 86440, (39.0606 - v) * 111000) for u, v in shapely.from_wkb(q['geometry']).coords]).intersection(box(-2500, -2700, 3000, 3850)).simplify(.5)
    for g in getattr(g, 'geoms', [g]):
        if g.geom_type == 'LineString' and g.length > 20: RL.append([round(v, 1) for c in g.coords for v in c])
P = S.ravel(); P = P[:len(P) // 2 * 2]; b = lambda v: base64.b64encode(v.tobytes()).decode()
# katak turlari ketma-ketligi: (tur, uzunlik) baytlari
r = []; st = 0
for i in range(1, len(S.ravel()) + 1):
    if i == S.size or S.ravel()[i] != S.ravel()[st] or i - st == 32: r.append(int(S.ravel()[st]) << 5 | (i - st - 1)); st = i
Y = {'x': X0, 'z': Z0, 'w': W, 'h': H, 's': b(np.array(r, 'u1')), 'd': b(a), 'dala': D, 'ombor': O, 'temir': RL}
open('assets/yer.js', 'w').write("/* Haqiqiy yer qoplamasi (asbob/yer.py). Contains modified Copernicus Sentinel data 2026; Tree heights: Meta & WRI, CC BY 4.0; temir yo'l: (c) OpenStreetMap, ODbL */\nconst SHYER=" + json.dumps(Y, separators=(',', ':')) + ';\n')
print('kataklar', np.bincount(S.ravel()), 'daraxt', len(a), 'dala', len(D), 'ombor', len(O), 'temir', len(RL), round(sum(LineString(list(zip(p[::2], p[1::2]))).length for p in RL)), 'm')
for q in O: print(q)
