"""Lanes, class, width and speed limit of every street, into src/roads/lanedata.js.

The street extracts (city.js, bay.js, tanger.js) keep only a nominal width of
9, 6.6 or 5 m. This looks each street up in OpenStreetMap for what it is and
how many lanes it has each way, and measures on the PNOA orthophoto (IGN,
CC BY 4.0) the paved strip of the main ones in Spain. Where the map gives no
lanes the measured width decides, or the usual cross section of its class; those
are approximate. It also brings the crossings, lights, stops and give ways that
were mapped after the first extract, or outside Algeciras.

  python tools/lanes.py osm WORK      ways and nodes, from Overpass
  python tools/lanes.py photo WORK    orthophoto sheets of the main roads (minutes)
  python tools/lanes.py build WORK
Needs numpy, scipy, pillow and requests. WORK is any folder outside the project.
"""
from paths import DATA, ROOT, read_module
import collections, io, json, math, os, re, sys, time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
import numpy as np, requests
from PIL import Image
from scipy.spatial import cKDTree

STEP = sys.argv[1] if len(sys.argv) > 2 else ''
WORK = Path(sys.argv[2]) if len(sys.argv) > 2 else Path('.')
AGENT = {'User-Agent': 'osm-road-study/1.0'}
BOX = {'bay': '36.05,-5.545,36.215,-5.325', 'tan': '35.70,-5.95,35.835,-5.71'}
PLACE = {'bay': (-5.44, 36.13), 'tan': (-5.827, 35.93)}     # the origins of extract.py and tanger.py
SHEET = 400                                                  # metres a sheet, at 4 px a metre


def streets():
    own = [read_module(f)[0] for f in ('city.js', 'bay.js', 'tanger.js')]
    return [s for part in own for s in part], len(own[0]) + len(own[1])


def osm():
    kinds = 'motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link'
    for name, box in BOX.items():
        q = f'''[out:json][timeout:170];(way["highway"~"^({kinds})$"]({box});
          node["highway"~"^(crossing|traffic_signals|give_way|stop)$"]({box});node["traffic_sign"]({box}););out tags geom;'''
        r = requests.post('https://overpass-api.de/api/interpreter', data={'data': q}, headers=AGENT, timeout=200)
        r.raise_for_status()
        (WORK/(name+'.json')).write_bytes(r.content)


def photo():
    roads, spain = streets()
    want = set()
    for _, w, p in roads[:spain]:
        if w != 9: continue
        for k in range(2, len(p), 2):
            l = math.dist(p[k-2:k], p[k:k+2]); n = max(1, int(l/40))
            for j in range(n+1):
                x, z = (p[k-2+c]+(p[k+c]-p[k-2+c])*j/n for c in (0, 1))
                want |= {(math.floor((x+a)/SHEET), math.floor((z+b)/SHEET)) for a in (-15, 15) for b in (-15, 15)}
    (WORK/'tiles').mkdir(exist_ok=True)
    def fetch(k):
        f = WORK/'tiles'/f'{k[0]}_{k[1]}.jpg'
        if f.exists(): return
        lon = lambda x: -5.44+x/90000; lat = lambda z: 36.13-z/111000
        x, z = k[0]*SHEET, k[1]*SHEET
        r = requests.get('https://www.ign.es/wms-inspire/pnoa-ma', timeout=60, headers=AGENT, params=dict(SERVICE='WMS', VERSION='1.3.0', REQUEST='GetMap',
            LAYERS='OI.OrthoimageCoverage', STYLES='', CRS='EPSG:4326', BBOX=f'{lat(z+SHEET)},{lon(x)},{lat(z)},{lon(x+SHEET)}', WIDTH=1600, HEIGHT=1600, FORMAT='image/jpeg'))
        if r.headers.get('content-type', '').startswith('image'): f.write_bytes(r.content)
    with ThreadPoolExecutor(10) as ex: list(ex.map(fetch, want))


# ---- measuring ----
def measure(job):
    """Median width of the strip that has the colour of the middle of the road."""
    roads, ids = job
    cache, R, out = {}, np.arange(-14, 14.01, .25), []
    def sheet(k):
        if k not in cache:
            f = WORK/'tiles'/f'{k[0]}_{k[1]}.jpg'
            cache[k] = np.asarray(Image.open(f).convert('RGB'), dtype=np.float32) if f.exists() else None
            if len(cache) > 12: cache.pop(next(iter(cache)))
        return cache[k]
    for i, p in zip(ids, roads):
        rows = []
        for k in range(2, len(p), 2):
            l = math.dist(p[k-2:k], p[k:k+2])
            if l < 1: continue
            u, v = (p[k]-p[k-2])/l, (p[k+1]-p[k-1])/l; n = max(1, int(l/2.5))
            for j in range(n):
                t = l*(j+.5)/n; x = p[k-2]+u*t-v*R; z = p[k-1]+v*t+u*R
                row = np.full((len(R), 3), np.nan, np.float32)
                cx, cz = np.floor(x/SHEET).astype(int), np.floor(z/SHEET).astype(int)
                for q in set(zip(cx.tolist(), cz.tolist())):
                    im = sheet(q)
                    if im is None: continue
                    m = (cx == q[0]) & (cz == q[1])
                    row[m] = im[np.clip(((z[m]-q[1]*SHEET)*4).astype(int), 0, 1599), np.clip(((x[m]-q[0]*SHEET)*4).astype(int), 0, 1599)]
                rows.append(row)
        wide = []
        for s in range(0, len(rows), 14):
            part = np.array(rows[s:s+14])
            if len(part) < 6: continue
            m = np.nanmedian(part, axis=0)
            if np.isnan(m).any(): continue
            same = np.abs(m-np.median(m[np.abs(R) < 1.6], axis=0)).max(1) < 16
            ends = []
            for step in (1, -1):
                r = len(R)//2; gap = 0
                while 0 <= r+step < len(R) and gap <= 2:
                    r += step; gap = 0 if same[r] else gap+1
                ends.append(r-step*gap)
            wide.append(R[ends[0]]-R[ends[1]]+.25)
        if wide: out.append((i, float(np.median(wide)), float(np.percentile(wide, 75)-np.percentile(wide, 25)), len(wide)))
    return out


# ---- matching ----
def tagged(name):
    lon, lat = PLACE[name]; at = lambda q: ((q['lon']-lon)*90000, (lat-q['lat'])*111000)
    ways, S, nodes = [], [], []
    for e in json.load(open(WORK/(name+'.json'), encoding='utf-8'))['elements']:
        t = e.get('tags', {})
        if e['type'] == 'node': nodes.append((t, *at(e))); continue
        if t.get('highway', '').replace('_link', '') not in LETTER: continue
        ways.append(t); g = [at(q) for q in e['geometry']]
        for a, b in zip(g, g[1:]):
            l = math.dist(a, b); n = max(1, int(l/4))
            if l > .01: S += [(a[0]+(b[0]-a[0])*(k+.5)/n, a[1]+(b[1]-a[1])*(k+.5)/n, (b[0]-a[0])/l, (b[1]-a[1])/l, len(ways)-1) for k in range(n)]
    S = np.array(S)
    return ways, S, cKDTree(S[:, :2]), nodes


def match(name, w, p, ways, S, tree):
    votes = collections.Counter()
    for k in range(2, len(p), 2):
        l = math.dist(p[k-2:k], p[k:k+2])
        if not l: continue
        u, v = (p[k]-p[k-2])/l, (p[k+1]-p[k-1])/l; n = max(1, int(l/5))
        for j in range(n):
            x, z = p[k-2]+u*l*(j+.5)/n, p[k-1]+v*l*(j+.5)/n; best = None
            for q in tree.query_ball_point((x, z), 7):
                c = S[q, 2]*u+S[q, 3]*v
                if abs(c) < .85: continue
                t = ways[int(S[q, 4])]
                e = abs((S[q, 0]-x)*-v+(S[q, 1]-z)*u)+(0 if t.get('name', '') == name else .6)+(1.5 if t['highway'] == 'service' and w > 5 else 0)
                if best is None or e < best[0]: best = (e, int(S[q, 4]), c > 0)
            if best: votes[best[1:]] += l/n
    # Pieces of the way with the same section count together.
    same = collections.Counter()
    for (q, d), l in votes.items():
        t = ways[q]
        same[(t['highway'], t.get('lanes'), t.get('lanes:forward'), t.get('lanes:backward'), t.get('oneway') == 'yes' or t.get('junction') == 'roundabout', d, t.get('maxspeed'), t.get('ref'), t.get('lane_markings'))] += l
    return same.most_common(1)[0][0] if same else None


LETTER = dict(motorway='m', trunk='t', primary='p', secondary='s', tertiary='e', unclassified='u', residential='r', living_street='l', service='v')
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'
def b36(n):
    s = ''
    while True:
        s = B36[n % 36]+s; n //= 36
        if not n: return s
number = lambda v: int(m[0]) if (m := re.match(r'\d+', v or '')) else 0


def build():
    roads, spain = streets()
    main = [i for i, r in enumerate(roads[:spain]) if r[1] == 9]
    main.sort(key=lambda i: (roads[i][2][0]//800, roads[i][2][1]//800))
    parts = [main[k:k+90] for k in range(0, len(main), 90)]
    with ProcessPoolExecutor(8) as ex: seen = {r[0]: r[1:] for q in ex.map(measure, [([roads[i][2] for i in part], part) for part in parts]) for r in q}
    sources = {n: tagged(n) for n in BOX}
    found = {}
    for i, (name, w, p) in enumerate(roads):
        t = match(name, w, p, *sources['tan' if i >= spain else 'bay'][:3])
        if t: found[i] = t
    # A short way takes the width of the street it belongs to.
    trusted = lambda i: i in seen and seen[i][2] >= 3 and seen[i][1] < 1.9
    group = collections.defaultdict(list)
    for i in found:
        if trusted(i) and roads[i][0]: group[(roads[i][0], found[i][4], found[i][1])].append(seen[i])
    def width(i):
        if trusted(i): return seen[i][0]
        g = group.get((roads[i][0], found[i][4], found[i][1]))
        return float(np.average([q[0] for q in g], weights=[q[2] for q in g])) if g else 0
    # One lane or two on the unmarked ways: a street decides as a whole.
    def broad(i):
        if trusted(i) and seen[i][2] >= 9: return seen[i][0]
        g = group.get((roads[i][0], found[i][4], found[i][1]))
        return float(np.average([q[0] for q in g], weights=[q[2] for q in g])) if g else width(i)
    table, last, refs, stats = [], 0, collections.defaultdict(list), collections.Counter()
    for i, (kind, lanes, fore, back, one, along, speed, ref, plain) in sorted(found.items()):
        letter = LETTER[kind.replace('_link', '')]; link = kind.endswith('_link')
        if link: letter = letter.upper()
        n, wide = number(lanes), width(i) if roads[i][1] == 9 else 0
        major = letter.lower() in 'mtpse'
        if not n:
            if one: n = 2 if major and not link and (broad(i) >= 6.1 or letter in 'mt') else 1
            else: n = 2
            stats['guessed'] += major
        n = min(n, 6)
        if one: a, b = n, 0
        else:
            a, b = number(fore), number(back)
            if not a and not b: a, b = (n+1)//2, n//2
            a = a or max(1, n-b); b = b or max(1, n-a)
            if not along: a, b = b, a
        # What the strip can be with that many lanes; the rest is parking or a bad reading.
        low, high = ((4.4, 5.6), (6.2, 8), (9, 11), (12, 14.4))[min(n, 4)-1] if one else ((5.5, 7), (6.2, 8.6), (9, 11), (12, 15))[min(n, 4)-1]
        wide = min(high, max(low, wide)) if wide else 0
        mph = 'mph' in (speed or ''); v = round(number(speed)*(1.609 if mph else 1)/10)
        code = letter+str(a)+('' if one else str(b))
        # Residential streets of the usual kind say nothing.
        if not major and code in ('r11', 'v11', 'v1', 'r1', 'u11') and not v and not plain: continue
        if i >= 4787 and i < spain and ref and (letter in 'mM' or ref == 'CA-34') and re.match(r'(A-7|A-381|CA-34)\b', ref): refs[ref.split(';')[0]].append(i)
        item = b36(i-last)+':'+code+('w'+b36(round(wide*10)) if wide else '')+('k'+b36(v) if v else '')+('x' if plain == 'no' else '')
        table.append(item); last = i; stats[letter] += 1
    old = json.loads((DATA/'urban.js').read_text(encoding='utf-8').split('=', 1)[1].rstrip(' ;\n'))['points']
    points = collections.defaultdict(list)
    for _, _, _, nodes in sources.values():
        for t, x, z in nodes:
            h, c, sign = t.get('highway'), t.get('crossing'), t.get('traffic_sign', '').upper()
            k = 'light' if h == 'traffic_signals' or h == 'crossing' and c == 'traffic_signals' else 'crossing' if h == 'crossing' and c != 'unmarked' else \
                'stop' if h == 'stop' or sign.replace('ES:', '').replace('-', '') == 'R2' else 'give_way' if h == 'give_way' or sign.replace('ES:', '').replace('-', '') == 'R1' else None
            if not k: continue
            near = {'light': ('light', 'crossing'), 'crossing': ('light', 'crossing'), 'stop': ('stop',), 'give_way': ('give_way',)}[k]
            lists = [old.get(q, []) for q in near]+[points[q] for q in near]
            if any(abs(l[q]-x) < 7 and abs(l[q+1]-z) < 7 for l in lists for q in range(0, len(l), 2)): continue
            points[k] += [round(x, 1), round(z, 1)]
    deltas = lambda ids: ' '.join(b36(b-a) for a, b in zip([0]+ids, ids))
    lines = []
    for item in table:
        if not lines or len(lines[-1])+len(item) > 150: lines.append(item)
        else: lines[-1] += ' '+item
    text = HEAD+"const WAYS = '"+" ' +\n  '".join(lines)+"';\n"
    text += 'const REFS = '+json.dumps({k: deltas(v) for k, v in sorted(refs.items())}).replace('"', "'")+';\n'
    text += 'const POINTS = {\n'+',\n'.join("  "+k+": '"+' '.join(f'{v:g}' for v in vs)+"'" for k, vs in points.items())+'\n};\n\nexport { WAYS, REFS, POINTS };\n'
    (ROOT/'src'/'roads'/'lanedata.js').write_text(text, encoding='utf-8', newline='\n')
    print(len(found), 'of', len(roads), 'matched;', len(table), 'listed', dict(stats), {k: len(v)//2 for k, v in points.items()}, {k: len(v) for k, v in refs.items()}, len(text)//1024, 'KB')


HEAD = '''// What each street is, how many lanes it has and how wide it is. Written by
// tools/lanes.py; corrections by hand go in profile.js. (c) OpenStreetMap
// contributors (ODbL), read through https://overpass-api.de on 29-12-2026; widths
// measured on the PNOA orthophoto, https://www.ign.es/wms-inspire/pnoa-ma (CC BY
// 4.0 scne.es), and so approximate.
//
// Ids in base 36, each as the step from the one before. After the colon: the class
// (m motorway, t trunk, p primary, s secondary, e tertiary, u unclassified, r
// residential, l living street, v service; capitals are slip roads), the lanes along
// the points and, on two-way streets, those against them; w the width in decimetres
// and k the speed limit in tens, both in base 36; x without markings.
// REFS: the ways of the road numbers outside Algeciras. POINTS: x z pairs.
'''

if __name__ == '__main__':
    {'osm': osm, 'photo': photo, 'build': build}.get(STEP, lambda: sys.exit(__doc__))()
