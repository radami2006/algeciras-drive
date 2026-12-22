"""Build the rest of the bay: Palmones, San Roque, La Linea and Gibraltar.

Algeciras keeps its own data (city.js, heights.js). This adds everything in the
bay outside its municipal boundary, on the same local metres, and the relief of
the larger grid around it. Sources: Overture Maps (OpenStreetMap, IGN and
others; ODbL), IGN MDT (CC BY 4.0) and Terrain Tiles on AWS for Gibraltar.

Needs numpy, scipy, shapely, pillow, requests and overturemaps. Run once per
theme, with BAY the folder of the results:
  overturemaps download --bbox=-5.515,36.095,-5.325,36.215 -f geojson --type=segment -o segment.geojson
and the same for building, land, land_use and water. Then: python tools/bay.py BAY
"""
from paths import DATA, read_module
import base64, io, json, math, sys, zlib
from collections import defaultdict, Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, requests, shapely as s
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree
from shapely.geometry import shape
from shapely.ops import transform

BAY = Path(sys.argv[1])
STEP, X0, Z0, NX, NZ = 6, -10560, -9240, 3421, 3121        # the grid of core/terrain.js
OX0, OZ0, ONX, ONZ = -10560, -5640, 2181, 2521             # the Algeciras part
load = lambda n: json.load(open(BAY/(n+'.geojson')))['features']
local = lambda g: transform(lambda x, y: ((np.asarray(x)+5.44)*90000, (36.13-np.asarray(y))*111000), g)
flat = lambda pts: [round(float(v), 1) for p in pts for v in p[:2]]
world = s.box(X0+90, Z0+90, X0+(NX-15)*STEP, Z0+(NZ-15)*STEP)

pts = read_module('boundary.js')
town = s.Polygon(list(zip(pts[::2], pts[1::2]))).buffer(0)
s.prepare(town)
oldroads, oldbuildings, _, _ = read_module('city.js')
ocean = s.union_all([local(shape(f['geometry'])).buffer(0).intersection(world.buffer(500)) for f in load('water') if f['properties']['subtype'] == 'ocean' and 'Polygon' in f['geometry']['type']])
inland = [(f['properties'], local(shape(f['geometry'])).buffer(0)) for f in load('water') if f['properties']['subtype'] != 'ocean' and 'Polygon' in f['geometry']['type'] and f['properties']['class'] not in ('swimming_pool', 'bay', 'fountain')]
rivers = s.union_all([g for p, g in inland if p['subtype'] in ('river', 'canal') or g.distance(ocean) < 5])

# ---- streets ----
MAJOR = ('motorway', 'trunk', 'primary', 'secondary', 'tertiary')
MINOR = ('residential', 'unclassified', 'living_street', 'unknown')
segments = []
for f in load('segment'):
    p = f['properties']; c = p.get('class')
    name = ((p.get('names') or {}).get('primary') or next((r.get('ref') for r in p.get('routes') or [] if r.get('ref')), '') or '')
    # The road over the runway closed to cars in 2023, when Kingsway tunnel
    # opened. The game has no tunnel there, so it stays open.
    runway = name == 'Winston Churchill Avenue'
    if p['subtype'] != 'road' or not runway and c not in MAJOR+MINOR+('service',): continue
    flags = {v for r in p.get('road_flags') or [] for v in r['values']}
    if 'is_tunnel' in flags or 'is_covered' in flags: continue
    if not runway and any(a['access_type'] == 'denied' and not a.get('when') for a in p.get('access_restrictions') or []): continue
    g = local(shape(f['geometry']))
    if c in ('service', 'unknown') and g.length < 22: continue
    width = 9 if c in MAJOR or runway else 5 if c in ('service', 'unknown') else 6.6
    for l in s.get_parts(g.intersection(world).difference(town)):
        if l.geom_type == 'LineString' and l.length > 3: segments.append((name, width, [tuple(round(v, 2) for v in q[:2]) for q in l.coords]))
# The border crossing: from the last Gibraltar node to the nearest one in La Linea.
gate = next(q for n, _, p in segments if n == 'Winston Churchill Avenue' for q in p if abs(q[0]-8240) < 2 and abs(q[1]+2758) < 2)
spain = min((q for n, _, p in segments if n.startswith('Avenida Príncipe de Asturias') for q in (p[0], p[-1])), key=lambda q: math.dist(q, gate))
print('border', gate, spain)
segments.append(('Winston Churchill Avenue', 9, [gate, spain]))
# Join the pieces that only continue one another.
ends = defaultdict(list)
for i, (_, _, p) in enumerate(segments): ends[p[0]].append(i); ends[p[-1]].append(i)
used, roads = set(), []
for i, (name, w, p) in enumerate(segments):
    if i in used: continue
    used.add(i); p = list(p)
    for _ in (0, 1):
        while True:
            near = [k for k in ends[p[-1]]]
            if len(near) != 2: break
            k = next((k for k in near if k not in used and segments[k][:2] == (name, w)), None)
            if k is None: break
            q = segments[k][2]; used.add(k)
            p += q[1:] if q[0] == p[-1] else q[-2::-1]
        p.reverse()
    roads.append([name, w, list(s.LineString(p).simplify(.32).coords)])
# Meet the streets of Algeciras at the municipal boundary.
tips = np.array([q for _, _, p in oldroads for q in (p[:2], p[-2:])])
tree = cKDTree(tips); joined = 0
for r in roads:
    for k in (0, -1):
        d, i = tree.query(r[2][k])
        if d < 9 and town.exterior.distance(s.Point(r[2][k])) < 9: r[2][k] = tuple(tips[i]); joined += 1
# Drop the islands of streets that nothing links to the rest.
parent = {}
def find(a):
    while parent.setdefault(a, a) != a: parent[a] = parent[parent[a]]; a = parent[a]
    return a
near = lambda q: (round(q[0]), round(q[1]))
for _, _, p in roads: parent[find(near(p[0]))] = find(near(p[-1]))
size = Counter()
for _, _, p in roads: size[find(near(p[0]))] += s.LineString(p).length
roads = [[n, w, flat(p)] for n, w, p in roads if size[find(near(p[0]))] > 400]
print(len(roads), 'streets', round(sum(s.LineString(list(zip(p[::2], p[1::2]))).length for _, _, p in roads)/1000), 'km;', joined, 'joined to Algeciras')

# ---- buildings ----
lines = [s.LineString(list(zip(p[::2], p[1::2]))) for _, _, p in roads]
buffers = [l.buffer(w/2+.45, quad_segs=2) for l, (_, w, _) in zip(lines, roads)]
streets = s.STRtree(lines)
industry = s.union_all([local(shape(f['geometry'])).buffer(0) for f in load('land_use') if f['properties']['class'] in ('industrial', 'port') and 'Polygon' in f['geometry']['type']]); s.prepare(industry)
GIB = lambda x, z: x > 6900 and z > -2760
buildings, taken = [], None
for f in load('building'):
    p = f['properties']; g = local(shape(f['geometry'])).buffer(0); c = g.representative_point()
    if g.is_empty or g.area < 26 or town.contains(c) or not world.contains(g): continue
    if p.get('subtype') == 'outbuilding' and g.area < 60: continue
    works = p.get('subtype') == 'industrial' or industry.contains(c)
    n = p.get('num_floors'); h = p.get('height')
    if not h:
        if n: h = n*3.05+.6
        elif works: h = 7 if g.area > 250 else 4.5
        elif GIB(c.x, c.y): h = 3.05*(5 if g.area > 220 else 3 if g.area > 90 else 2)+.6
        else: h = 3.05*(4 if g.area > 420 else 2 if g.area > 60 else 1)+.6
    ids = streets.query(g, predicate='dwithin', distance=5.1)
    if len(ids): g = g.difference(s.union_all([buffers[i] for i in ids]))
    style = 3 if works else 2 if p.get('subtype') == 'commercial' else 1 if g.area < 160 and h < 11 and hash((round(c.x), round(c.y))) % 3 == 0 else 0
    for q in s.get_parts(g):
        if q.geom_type != 'Polygon' or q.area < 20: continue
        ring = flat(list(q.simplify(.6).exterior.coords)[:-1])
        if len(ring) >= 6: buildings.append([round(min(float(h), 92), 1), ring, style])
print(len(buildings), 'buildings', Counter(b[2] for b in buildings))

# ---- land ----
KIND = {'grass': 'grass', 'pitch': 'pitch', 'park': 'park', 'garden': 'garden', 'meadow': 'meadow', 'village_green': 'grass', 'recreation_ground': 'recreation_ground', 'golf': 'grass', 'fairway': 'grass', 'green': 'grass',
        'wood': 'wood', 'forest': 'forest', 'scrub': 'scrub', 'heath': 'scrub', 'beach': 'beach', 'sand': 'beach', 'grassland': 'meadow', 'wetland': 'meadow'}
areas = []
for f in load('land_use')+load('land'):
    k = KIND.get(f['properties'].get('class'))
    if not k or 'Polygon' not in f['geometry']['type']: continue
    for q in s.get_parts(local(shape(f['geometry'])).buffer(0).intersection(world).difference(town)):
        if q.geom_type == 'Polygon' and q.area > (900 if k == 'scrub' else 120): areas.append([k, flat(list(q.simplify(1.2).exterior.coords)[:-1])])
for p, g in inland:
    if g.distance(ocean) < 5 or p['subtype'] in ('river', 'canal'): continue
    for q in s.get_parts(g.intersection(world).difference(town)):
        if q.geom_type == 'Polygon' and q.area > 200: areas.append(['water', flat(list(q.simplify(1).exterior.coords)[:-1])])
print(len(areas), 'areas', Counter(a[0] for a in areas))

# ---- airfield and storage tanks ----
infra = [(f['properties'], f['geometry']) for f in load('infrastructure')]
strip = next(local(shape(g)) for p, g in infra if p['class'] == 'runway' and g['type'] == 'LineString' and local(shape(g)).length > 1400)
runway = [round(v, 1) for q in (strip.coords[0], strip.coords[-1]) for v in q[:2]]
pads = [strip.buffer(31, cap_style='flat')]
for p, g in infra:
    q = local(shape(g))
    if abs(q.centroid.y+2400) > 330 or q.centroid.x < 7000: continue
    if p['class'] == 'taxiway': pads.append(q.buffer(9, cap_style='flat') if g['type'] == 'LineString' else q)
    if p['class'] == 'apron': pads.append(q.buffer(0))
field = s.union_all(pads).simplify(.5)
for q in s.get_parts(field): areas.append(['apron', flat(list(q.exterior.coords)[:-1])])
tanks = []
for p, g in infra:
    if p['class'] not in ('storage_tank', 'gasometer') or 'Polygon' not in g['type']: continue
    q = local(shape(g)).buffer(0); c = q.centroid; r = math.sqrt(q.area/math.pi)
    if r > 3 and world.contains(c) and not town.contains(c): tanks.append([round(c.x, 1), round(c.y, 1), round(r, 1), round(min(17, 5+r*.55), 1)])
rounds = s.union_all([s.Point(x, z).buffer(r*.7) for x, z, r, _ in tanks]); s.prepare(rounds)
buildings = [b for b in buildings if not rounds.contains(s.Polygon(list(zip(b[1][::2], b[1][1::2]))).representative_point())]
print(len(tanks), 'tanks', 'runway', runway)

# ---- relief ----
xs, zs = np.arange(NX)*STEP+X0, np.arange(NZ)*STEP+Z0
px = ((xs/90000-5.44+180)/360)
py = (1-np.arcsinh(np.tan(np.radians(36.13-zs/111000)))/np.pi)/2
cache = BAY/'tiles'; cache.mkdir(exist_ok=True)
def relief(url, z, decode, tag):
    n = 2**z; l, t = int(px[0]*n), int(py[0]*n); r, b = int(px[-1]*n), int(py[-1]*n)
    def tile(xy):
        f = cache/f'{tag}-{xy[0]}-{xy[1]}.png'
        if not f.exists():
            a = requests.get(url.format(z=z, x=xy[0], y=xy[1]), timeout=40)
            f.write_bytes(a.content if a.ok else b'')
        if not f.stat().st_size: return None
        return decode(np.array(Image.open(io.BytesIO(f.read_bytes())).convert('RGB'), dtype='f'))
    keys = [(x, y) for y in range(t, b+1) for x in range(l, r+1)]
    with ThreadPoolExecutor(6) as pool: data = list(pool.map(tile, keys))
    k = next(d.shape[0] for d in data if d is not None)
    data = [np.zeros((k, k), 'f') if d is None else d for d in data]
    dem = np.block([data[i:i+r-l+1] for i in range(0, len(data), r-l+1)])
    Z, X = np.meshgrid((py*n-t)*k-.5, (px*n-l)*k-.5, indexing='ij')
    return map_coordinates(dem, [Z, X], order=1, mode='nearest')
ign = relief('https://xyz-mdt.idee.es/1.0.0/raster-dem/{z}/{x}/{y}.png', 14, lambda a: (a[..., 0]*65536+a[..., 1]*256+a[..., 2]-100000)*.1, 'ign')
aws = relief('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', 13, lambda a: a[..., 0]*256+a[..., 1]+a[..., 2]/256-32768, 'aws')
def raster(geoms, width=0):
    im = Image.new('L', (NX, NZ)); d = ImageDraw.Draw(im)
    for g in geoms:
        for q in s.get_parts(g):
            if q.geom_type == 'Polygon':
                d.polygon([((x-X0)/STEP, (z-Z0)/STEP) for x, z in q.exterior.coords], fill=1)
                for r in q.interiors: d.polygon([((x-X0)/STEP, (z-Z0)/STEP) for x, z in r.coords], fill=0)
    return np.array(im, dtype=bool)
wet = raster([ocean]) | raster([rivers])
raw = np.where((ign < .3) & ~wet & (aws > .3), np.maximum(aws, 1.6), ign)
raw[raster([strip.buffer(75, cap_style='flat').difference(ocean)])] = 3.2
print('relief', raw.min(), raw.max(), 'Rock', raw[(zs > -2000) & (zs < 2300)][:, xs > 7000].max())
im = Image.new('L', (NX, NZ)); d = ImageDraw.Draw(im)
for _, w, p in roads: d.line([((a-X0)/STEP, (b-Z0)/STEP) for a, b in zip(p[::2], p[1::2])], fill=1, width=2)
dist = distance_transform_edt(np.asarray(im) == 0)*STEP
valid = (~wet).astype('f')
h = np.maximum(gaussian_filter(np.maximum(raw, .8)*valid, 1.4)/np.maximum(1e-5, gaussian_filter(valid, 1.4)), 1.1)
# Streets: a smooth profile along each, shared where they cross.
samples, weights, centres = np.zeros_like(h), np.zeros_like(h), []
for _, w, p in roads:
    q = np.array(p).reshape(-1, 2); run = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    t = np.linspace(0, run[-1], max(2, math.ceil(run[-1]/2)+1))
    xx, zz = (np.interp(t, run, q[:, 0])-X0)/STEP, (np.interp(t, run, q[:, 1])-Z0)/STEP
    centres.append(np.column_stack((zz, xx)))
    level = gaussian_filter1d(map_coordinates(h, [zz, xx], order=1), 5 if w < 9 else 9, mode='nearest')
    dx, dz = np.gradient(xx), np.gradient(zz); n = np.maximum(.001, np.hypot(dx, dz))
    for o in (-1.25, -.65, 0, .65, 1.25):
        u, v, k = xx+o*dz/n, zz-o*dx/n, (w/6)**2/(1+abs(o))
        for a in (np.floor(u).astype(int), np.ceil(u).astype(int)):
            for b in (np.floor(v).astype(int), np.ceil(v).astype(int)):
                q2 = k*(1-abs(a-u))*(1-abs(b-v)); np.add.at(samples, (b, a), level*q2); np.add.at(weights, (b, a), q2)
h = (gaussian_filter(samples, 1.05)+h*.018)/(gaussian_filter(weights, 1.05)+.018)
for _ in range(7):
    c = np.zeros_like(h)
    for ax in (0, 1):
        e = np.roll(h, -1, ax)-h; e = (e-np.clip(e, -1.23, 1.23))*.23; c += e-np.roll(e, 1, ax)
    h += c*np.clip(2-dist/12, 0, 1)
centres = np.concatenate(centres); level = map_coordinates(h, centres.T, order=1); tree = cKDTree(centres)
nodes = np.column_stack(np.where(dist <= 24))
for i in range(0, len(nodes), 30000):
    b = nodes[i:i+30000]; d2, k = tree.query(b, k=16); q = np.exp(-(d2*d2-d2[:, :1]**2)/1.35)
    zz, xx = b.T; h[zz, xx] += ((level[k]*q).sum(1)/q.sum(1)-h[zz, xx])*np.clip((2.65-d2[:, 0])/1.35, 0, 1)
h = np.maximum(h, .45)
h[wet & (dist > 10)] = -1
h[(ign < .3) & (aws < .3) & (zs > 8000)[:, None]] = -1
# Algeciras keeps its own relief; the new land eases into its edge.
text = (DATA/'heights.js').read_text(); text = text[text.index('"')+1:text.rindex('"')]
old = np.cumsum(np.frombuffer(zlib.decompress(base64.b64decode(text)), '<i2').reshape(ONZ, ONX), axis=1, dtype='i4').astype('<i2')
i0, j0 = (OX0-X0)//STEP, (OZ0-Z0)//STEP
core = np.zeros((NZ, NX), bool); core[j0:j0+ONZ, i0:i0+ONX] = True
# Outside the municipality the old grid had no streets: use the new land there.
mine = raster([town.buffer(60)]) & core
seabed = np.zeros((NZ, NX), bool); seabed[j0:j0+ONZ, i0:i0+ONX] = old < 0
keep = core & (mine | ((raster([ocean]) | seabed) & (xs < 2200)[None, :]) | (seabed & (zs > 5000)[:, None]))
base = h.copy(); base[j0:j0+ONZ, i0:i0+ONX] = old*.05
away, (jj, ii) = distance_transform_edt(~keep, return_indices=True)
fade = np.clip(1-away*STEP/150, 0, 1)
gap = (base-h)[jj, ii]
out = np.where(keep, base, np.where((h > 0) & (base[jj, ii] > 0) & (dist > 0), h+gap*fade, h))
q = np.round(out*20).astype('<i2')
q[j0:j0+ONZ, i0:i0+ONX][keep[j0:j0+ONZ, i0:i0+ONX]] = old[keep[j0:j0+ONZ, i0:i0+ONX]]
packed = base64.b64encode(zlib.compress(np.diff(q, axis=1, prepend=np.zeros((NZ, 1), '<i2')).tobytes(), 9)).decode()
print(q.shape, 'packed', len(packed))
(DATA/'relief.js').write_text('// Relief of the whole bay. Adapted IGN MDT, CC BY 4.0, and Terrain Tiles (AWS). See README.md.\nexport const reliefData="'+packed+'";\n')
# ---- aerial photograph, one pixel per node ----
n = 2**14; u, v = px*n, py*n
l, t0, r, b = int(u[0]), int(v[0]), int(u[-1]), int(v[-1])
def photo(xy):
    f = cache/f'pnoa-{xy[0]}-{xy[1]}.jpg'
    if not f.exists():
        a = requests.get('https://www.ign.es/wmts/pnoa-ma?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=OI.OrthoimageCoverage&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&'
                         f'TILEMATRIX=14&TILEROW={xy[1]}&TILECOL={xy[0]}&FORMAT=image/jpeg', timeout=60); a.raise_for_status(); f.write_bytes(a.content)
    return np.asarray(Image.open(f).convert('RGB'))
keys = [(x, y) for y in range(t0, b+1) for x in range(l, r+1)]
with ThreadPoolExecutor(6) as pool: data = list(pool.map(photo, keys))
sheet = np.concatenate([np.concatenate(data[i:i+r-l+1], axis=1) for i in range(0, len(data), r-l+1)])
Z, X = np.meshgrid((v-t0)*256-.5, (u-l)*256-.5, indexing='ij')
rgb = np.stack([map_coordinates(sheet[..., i], [Z, X], order=1, mode='nearest') for i in range(3)], axis=-1)
# The sea is drawn by the game: one flat colour there saves a third of the file.
sea = gaussian_filter((out < 0).astype('f'), 2) > .99; rgb[sea] = (74, 88, 92)
stream = io.BytesIO(); Image.fromarray(rgb).save(stream, format='JPEG', quality=76, optimize=True); print('photo', rgb.shape, stream.tell())
(DATA/'aerial.js').write_text('// PNOA orthophoto, IGN, CC BY 4.0. One pixel per relief node. Built by tools/bay.py.\nexport const localPhoto="'+base64.b64encode(stream.getvalue()).decode()+'";\n')
coast = [flat(list(p.exterior.simplify(4).coords)[:-1]) for p in s.get_parts(world.difference(ocean).difference(town)) if p.geom_type == 'Polygon' and p.area > 4000]
(DATA/'bay.js').write_text('// The bay outside Algeciras. (c) OpenStreetMap contributors, ODbL, via Overture Maps; IGN. Built by tools/bay.py.\nexport const BAY='+json.dumps([roads, buildings, areas, coast, tanks, runway], separators=(',', ':'))+';\n')
im = np.clip(out/2, 0, 200).astype('u1')+40; im[out < 0] = 0
Image.fromarray(im[::2, ::2]).save(BAY/'relief.png')
