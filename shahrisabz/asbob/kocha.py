# Yetishmayotgan mahalla ko'chalarini OpenStreetMap'dan (Overture Maps, 2026-12-16) xaritaga qo'shadi.
# Ishlatish: python3 asbob/kocha.py segment.parquet joylar.json   (joylar.json: [[x,z,r],...] yo'l tushmasin degan doiralar)
import json, sys, math, pyarrow.parquet as pq, shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union, substring
from shapely.strtree import STRtree
F = 'assets/map.js'; T = open(F).read(); i = T.index('{'); j = T.rindex('}') + 1; M = json.loads(T[i:j]); HEAD, TAIL = T[:i], T[j:]
if M.get('qosh'): sys.exit('allaqachon qoshilgan')
N, R = M['N'], M['R']; pol = lambda p: Polygon(list(zip(p[::2], p[1::2]))).buffer(0)
xy = lambda a, b: ((a - 66.829) * 86440, (39.0606 - b) * 111000)
def ln(r): return LineString([N[r[0]]] + list(zip(r[5][::2], r[5][1::2])) + [N[r[1]]])
old = [ln(r) for r in R]; tree = STRtree(old); near = unary_union([g.buffer(8.5) for g in old])
ban = unary_union([pol(p) for p in M['parks']] + [pol(p).buffer(1) for k, p in M['area'] if k in (2, 3)] + [pol(b[2]).buffer(4.2) for b in M['bl']] + [pol(p).buffer(5) for p in M['water']] + [Point(x, z).buffer(r) for x, z, r in json.load(open(sys.argv[2]))])
city = box(-2134, -2334, 2634, 3484); S = []; J = {}
for s in pq.read_table(sys.argv[1]).to_pylist():
    if s['subtype'] != 'road' or s['class'] not in ('service', 'residential', 'living_street', 'unclassified'): continue
    g = LineString([xy(*p) for p in shapely.from_wkb(s['geometry']).coords]); 
    if g.length < 1: continue
    at = sorted({0., 1.} | {c['at'] for c in s['connectors']})
    for a, b in zip(at, at[1:]):
        q = substring(g, a, b, normalized=True)
        if q.length > 2: S.append(q)
# eski yo'l ustidagi qismi olib tashlanadi, uchlari esa eski yo'lga ulanadi
nodes = [Point(p) for p in N]; cutp = {}; new = []
def node(x, z, tol):
    for k, p in enumerate(N):
        if math.hypot(p[0] - x, p[1] - z) < tol: return k
    P = Point(x, z); best = None
    for k in tree.query(P.buffer(tol)):
        d = old[k].distance(P)
        if d < tol and (best is None or d < best[0]): best = (d, int(k))
    N.append([round(x, 1), round(z, 1)]); n = len(N) - 1
    if best:
        k = best[1]; t = old[k].project(P); q = old[k].interpolate(t); N[n] = [round(q.x, 1), round(q.y, 1)]; cutp.setdefault(k, []).append((t, n))
    return n
for q in S:
    q = q.intersection(city).difference(ban)
    for g in getattr(q, 'geoms', [q]):
        if g.is_empty or g.geom_type != 'LineString': continue
        r = g.difference(near)
        for h in getattr(r, 'geoms', [r]):
            if h.is_empty or h.geom_type != 'LineString' or h.length < 9: continue
            h = h.simplify(.6); c = list(h.coords); a = node(*c[0], 9.5); b = node(*c[-1], 9.5)
            if a != b: new.append([a, b, 0, 0, 0, [round(v, 1) for p in c[1:-1] for v in p]])
# eski yo'llarni bo'lish
for k, L in cutp.items():
    r = R[k]; g = old[k]; L.sort(); L = [(t, n) for t, n in L if True]; ends = [(0, r[0])] + L + [(g.length, r[1])]; P = []
    for (t0, a), (t1, b) in zip(ends, ends[1:]):
        c = list(substring(g, t0, t1).coords)[1:-1] if t1 - t0 > .5 else []; P.append([a, b, *r[2:5], [round(v, 1) for p in c for v in p]])
    R[k] = P[0]; R += P[1:]
# tarmoqqa ulanmagan bo'laklar va kalta boshi berk yo'llar kerak emas
par = list(range(len(N)))
def fd(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for r in R + new: par[fd(r[0])] = fd(r[1])
main = fd(R[0][0]); new = [r for r in new if fd(r[0]) == main]
while True:
    deg = {}
    for r in R + new: deg[r[0]] = deg.get(r[0], 0) + 1; deg[r[1]] = deg.get(r[1], 0) + 1
    k = [r for r in new if not (ln(r).length < 22 and min(deg[r[0]], deg[r[1]]) < 2)]
    if len(k) == len(new): break
    new = k
print('yangi', len(new), 'metr', round(sum(ln(r).length for r in new)))
R += new; use = sorted({n for r in R for n in r[:2]}); ix = {n: i for i, n in enumerate(use)}; M['N'] = [N[n] for n in use]
for r in R: r[0], r[1] = ix[r[0]], ix[r[1]]
M['qosh'] = '2026-12-16'; open(F, 'w').write(HEAD + json.dumps(M, ensure_ascii=False, separators=(',', ':')) + TAIL)
