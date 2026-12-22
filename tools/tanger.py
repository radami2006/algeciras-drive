"""Build Tangier: the south shore of the game's shortened Strait.

The city keeps its real shape, streets and relief, but it is moved: the game's
Strait is about seven kilometres wide where the real one is twice that or more.
Its local metres follow on from those of Algeciras (+x east, +z south), from
z = 10800 on. Sources: Overture Maps (OpenStreetMap ODbL and Microsoft ML
Buildings ODbL), Terrain Tiles on AWS, and Sentinel-2 cloudless 2016 by EOX IT
Services GmbH (CC BY 4.0, contains modified Copernicus Sentinel data 2016-17).
Heights of buildings are estimates: the sources hardly give any.

Run once per theme, with TAN the folder of the results:
  overturemaps download --bbox=-5.945,35.705,-5.712,35.830 -f geojson --type=segment -o segment.geojson
and the same for building, land, land_use, water and infrastructure. Then:
  python tools/tanger.py TAN
"""
from paths import DATA
import base64, io, json, math, re, sys, zlib
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, requests, shapely as s
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree
from shapely.geometry import shape
from shapely.ops import transform

TAN = Path(sys.argv[1])
LON, LAT = -5.827, 35.93
STEP, X0, Z0, NX, NZ = 6, -10560, 10800, 3421, 2160         # core/terrain.js: the south grid
FAR, FX, FZ, FNX, FNZ = 120, -21000, 10800, 326, 290        # hills behind the city
load = lambda n: json.load(open(TAN/(n+'.geojson')))['features']
local = lambda g: transform(lambda x, y: ((np.asarray(x)-LON)*90000, (LAT-np.asarray(y))*111000), g)
at = lambda lon, lat: ((lon-LON)*90000, (LAT-lat)*111000)
flat = lambda pts: [round(float(v), 1) for p in pts for v in p[:2]]
world = s.box(X0+60, Z0+60, X0+(NX-12)*STEP, Z0+(NZ-12)*STEP)
polys = lambda g: [q for q in s.get_parts(g) if q.geom_type == 'Polygon']

infra = [(f['properties'], local(shape(f['geometry']))) for f in load('infrastructure')]
ocean = s.union_all([local(shape(f['geometry'])).buffer(0) for f in load('water') if f['properties']['subtype'] == 'ocean' and 'Polygon' in f['geometry']['type']]).intersection(s.box(-60000, 0, 60000, 60000))
moles = s.union_all([g.buffer(0) for p, g in infra if p['class'] in ('breakwater', 'pier') and 'Polygon' in g.geom_type and g.area > 700])
ocean = ocean.difference(moles)
shore = ocean.intersection(world.buffer(400))
s.prepare(shore)

# Every street in the centre, along the bay and round the airport; elsewhere
# only the main roads and what stands beside them.
core = s.union_all([s.Point(at(-5.812, 35.780)).buffer(1750), s.LineString([at(-5.80, 35.777), at(-5.783, 35.7715), at(-5.7665, 35.7765), at(-5.757, 35.789)]).buffer(520), s.Point(at(-5.9105, 35.7265)).buffer(420)])
s.prepare(core)
old_town = s.Polygon([at(*q) for q in ((-5.8147, 35.7893), (-5.8118, 35.7897), (-5.8097, 35.7884), (-5.8087, 35.7868), (-5.8089, 35.7853), (-5.8106, 35.7838), (-5.8128, 35.7847), (-5.8143, 35.7866))])
s.prepare(old_town)
lanes = []

# ---- streets ----
MAJOR = ('motorway', 'trunk', 'primary', 'secondary', 'tertiary')
MINOR = ('residential', 'unclassified', 'living_street', 'unknown')
latin = lambda n: re.sub(r'\s+', ' ', re.sub(r'[^ -ɏ’ʼ]+', ' ', n)).strip(' -/()')
segments = []
for f in load('segment'):
    p = f['properties']; c = p.get('class')
    names = p.get('names') or {}; common = dict(names.get('common') or {})
    name = latin(common.get('fr') or names.get('primary') or '') or latin(names.get('primary') or '')
    name = name or next((r.get('ref') for r in p.get('routes') or [] if r.get('ref')), '') or ''
    if c in ('footway', 'pedestrian', 'steps', 'path'):
        g = local(shape(f['geometry']))
        if old_town.intersects(g): lanes.append(g)
    if p['subtype'] != 'road' or c not in MAJOR+MINOR+('service',): continue
    flags = {v for r in p.get('road_flags') or [] for v in r['values']}
    if 'is_tunnel' in flags or 'is_covered' in flags: continue
    if any(a['access_type'] == 'denied' and not a.get('when') for a in p.get('access_restrictions') or []): continue
    g = local(shape(f['geometry']))
    if c in ('service', 'unknown') and g.length < 24: continue
    if c not in MAJOR and not core.contains(g.interpolate(.5, normalized=True)): continue
    width = 9 if c in MAJOR else 5 if c in ('service', 'unknown') else 6
    for l in s.get_parts(g.intersection(world)):
        if l.geom_type == 'LineString' and l.length > 3 and l.intersection(shore).length < l.length*.4: segments.append((latin(name), width, [tuple(round(v, 2) for v in q[:2]) for q in l.coords]))
ends = defaultdict(list)
for i, (_, _, p) in enumerate(segments): ends[p[0]].append(i); ends[p[-1]].append(i)
used, roads = set(), []
for i, (name, w, p) in enumerate(segments):
    if i in used: continue
    used.add(i); p = list(p)
    for _ in (0, 1):
        while True:
            near = ends[p[-1]]
            if len(near) != 2: break
            k = next((k for k in near if k not in used and segments[k][:2] == (name, w)), None)
            if k is None: break
            q = segments[k][2]; used.add(k)
            p += q[1:] if q[0] == p[-1] else q[-2::-1]
        p.reverse()
    roads.append([name, w, list(s.LineString(p).simplify(.35).coords)])
parent = {}
def find(a):
    while parent.setdefault(a, a) != a: parent[a] = parent[parent[a]]; a = parent[a]
    return a
near = lambda q: (round(q[0]), round(q[1]))
for _, _, p in roads: parent[find(near(p[0]))] = find(near(p[-1]))
for _, _, p in roads:
    for q in p[1:-1]:
        if near(q) in parent: parent[find(near(q))] = find(near(p[0]))
size = Counter()
for _, _, p in roads: size[find(near(p[0]))] += s.LineString(p).length
main = size.most_common(1)[0][0]
roads = [[n, w, flat(p)] for n, w, p in roads if find(near(p[0])) == main]
lines = [s.LineString(list(zip(p[::2], p[1::2]))) for _, _, p in roads]
print(len(roads), 'streets', round(sum(l.length for l in lines)/1000), 'km; dropped', round((sum(size.values())-size[main])/1000), 'km')

# ---- airfield ----
strip = max((g for p, g in infra if p['class'] == 'runway' and g.geom_type == 'LineString'), key=lambda g: g.length)
a, b = strip.coords[0], strip.coords[-1]
runway = [round(v, 1) for q in ((a, b) if a[0] < b[0] else (b, a)) for v in q[:2]]
pads = [strip.buffer(24, cap_style='flat')]
for p, g in infra:
    if g.centroid.x > -6000 or g.centroid.y < 20500: continue
    if p['class'] in ('taxiway', 'stopway'): pads.append(g.buffer(11 if p['class'] == 'taxiway' else 22) if g.geom_type == 'LineString' else g)
    if p['class'] in ('apron', 'runway') and 'Polygon' in g.geom_type: pads.append(g.buffer(0))
field = s.union_all(pads).buffer(.1).simplify(.5)
print('runway', runway, round(strip.length))

# ---- buildings ----
buffers = [l.buffer(w/2+.45, quad_segs=2) for l, (_, w, _) in zip(lines, roads)]
streets = s.STRtree(lines)
industry = s.union_all([local(shape(f['geometry'])).buffer(0) for f in load('land_use') if f['properties']['class'] == 'industrial' and 'Polygon' in f['geometry']['type']]); s.prepare(industry)
medina = at(-5.8115, 35.7868); centre = at(-5.812, 35.7775); beach = [at(-5.8045, 35.7825), at(-5.7985, 35.7745), at(-5.785, 35.7735), at(-5.772, 35.7765)]
front = s.LineString(beach); fieldhull = field.buffer(12); s.prepare(fieldhull)
buildings = []
for f in load('building'):
    p = f['properties']; g = local(shape(f['geometry'])).buffer(0)
    if g.is_empty or not world.contains(g): continue
    c = g.representative_point()
    r, old, new, sea = g.area, math.dist((c.x, c.y), medina), math.dist((c.x, c.y), centre), front.distance(c)
    if r < (24 if old < 480 else 48) or fieldhull.intersects(c) or shore.contains(c): continue
    works = p.get('subtype') == 'industrial' or industry.contains(c)
    n, h = p.get('num_floors'), p.get('height')
    luck = (math.sin(c.x*12.9898+c.y*78.233)*43758.5453) % 1
    if not h:
        if works: n, h = 0, 8 if r > 300 else 5
        elif not n:
            if old < 430: n = 2+(luck > .3)+(luck > .8)
            elif sea < 190 and r > 170: n = 6+int(luck*7)
            elif new < 900: n = (5 if r > 130 else 3)+int(luck*3)
            elif new < 2600: n = (3 if r > 90 else 2)+int(luck*2.6)
            else: n = 1+int(luck*3) if r < 500 else 2
        h = h or n*3.05+.6
    ids = streets.query(g, predicate='dwithin', distance=5.1)
    if not core.contains(c) and not old_town.contains(c) and not len(streets.query(g, predicate='dwithin', distance=48)) and r < 2500: continue
    if len(ids): g = g.difference(s.union_all([buffers[i] for i in ids]))
    style = 3 if works else 2 if p.get('subtype') == 'commercial' else 1 if old < 520 else 0
    for q in polys(g):
        if q.area < 20: continue
        ring = flat(list(q.simplify(.7).exterior.coords)[:-1])
        if len(ring) >= 6: buildings.append([round(min(float(h), 60), 1), ring, style])
# The medina is one mass of houses that aerial footprints cannot tell apart:
# fill what they leave free between its mapped lanes with small plots.
taken = [s.Polygon(list(zip(b[1][::2], b[1][1::2]))) for b in buildings]
index = s.STRtree(taken); alleys = s.union_all([l.buffer(1.7, quad_segs=2) for l in lanes]+[b for b in buffers if old_town.intersects(b)]); s.prepare(alleys)
x0, z0, x1, z1 = old_town.bounds; before = len(buildings)
for i in range(int((x1-x0)/9.5)+20):
    for j in range(int((z1-z0)/9.5)+20):
        luck = (math.sin(i*12.9898+j*78.233)*43758.5453) % 1
        u, v = i*9.5-90, j*9.5-90; w, d = 4.75, 4.75
        q = s.Polygon([(x0+(u+a)*.94-(v+b)*.34, z0+(u+a)*.34+(v+b)*.94) for a, b in ((-w, -d), (w, -d), (w, d), (-w, d))])
        if not old_town.contains(q.centroid) or luck < .04: continue
        if alleys.intersects(q): q = q.difference(alleys)
        near_ = index.query(q, predicate='dwithin', distance=.1)
        if len(near_): q = q.difference(s.union_all([taken[k].buffer(.25, join_style='mitre') for k in near_]))
        q = max(polys(q), key=lambda g: g.area, default=None)
        if q is None or q.area < 22 or q.buffer(-1.3).is_empty: continue
        ring = flat(list(q.simplify(.5).exterior.coords)[:-1])
        if len(ring) >= 6: buildings.append([round((2+(luck > .35)+(luck > .82))*3.05+.6, 1), ring, 1])
print('medina', before, '+', len(buildings)-before)
print(len(buildings), 'buildings', Counter(b[2] for b in buildings))

# ---- land ----
KIND = {'grass': 'grass', 'pitch': 'pitch', 'park': 'park', 'garden': 'garden', 'meadow': 'meadow', 'recreation_ground': 'recreation_ground', 'cemetery': 'grass', 'orchard': 'garden',
        'wood': 'wood', 'forest': 'forest', 'scrub': 'scrub', 'heath': 'scrub', 'beach': 'beach', 'grassland': 'meadow'}
areas = []
for f in load('land_use')+load('land'):
    k = KIND.get(f['properties'].get('class'))
    if not k or 'Polygon' not in f['geometry']['type']: continue
    for q in polys(local(shape(f['geometry'])).buffer(0).intersection(world).difference(ocean)):
        if q.area > 120: areas.append([k, flat(list(q.simplify(1.2).exterior.coords)[:-1])])
# The port and its moles are paved.
yard = s.union_all([s.box(1705, 15390, 2420, 15800).difference(ocean.buffer(.5)), moles.intersection(s.box(800, 14700, 4200, 16400))]).buffer(-1).simplify(1.5)
for q in polys(yard):
    if q.area > 400: areas.append(['apron', flat(list(q.exterior.coords)[:-1])])
for q in polys(field): areas.append(['apron', flat(list(q.exterior.coords)[:-1])])
print(len(areas), 'areas', Counter(a[0] for a in areas))

# ---- relief ----
cache = TAN/'tiles'; cache.mkdir(exist_ok=True)
def tiles(url, z, xs, zs, tag, decode, k=256):
    n = 2**z
    px = (xs/90000+LON+180)/360*n
    py = (1-np.arcsinh(np.tan(np.radians(LAT-zs/111000)))/np.pi)/2*n
    l, t, r, b = int(px[0]), int(py[0]), int(px[-1]), int(py[-1])
    def tile(xy):
        f = cache/f'{tag}-{z}-{xy[0]}-{xy[1]}'
        if not f.exists():
            a = requests.get(url.format(z=z, x=xy[0], y=xy[1]), timeout=60); a.raise_for_status(); f.write_bytes(a.content)
        return decode(np.asarray(Image.open(io.BytesIO(f.read_bytes())).convert('RGB'), dtype='f'))
    keys = [(x, y) for y in range(t, b+1) for x in range(l, r+1)]
    with ThreadPoolExecutor(8) as pool: data = list(pool.map(tile, keys))
    sheet = np.concatenate([np.concatenate(data[i:i+r-l+1], axis=1) for i in range(0, len(data), r-l+1)])
    Z, X = np.meshgrid((py-t)*k-.5, (px-l)*k-.5, indexing='ij')
    if sheet.ndim == 2: return map_coordinates(sheet, [Z, X], order=1, mode='nearest')
    return np.stack([map_coordinates(sheet[..., i], [Z, X], order=1, mode='nearest') for i in range(3)], axis=-1)
AWS = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
metres = lambda a: a[..., 0]*256+a[..., 1]+a[..., 2]/256-32768
xs, zs = np.arange(NX)*STEP+X0, np.arange(NZ)*STEP+Z0
raw = tiles(AWS, 13, xs, zs, 'aws', metres)
def raster(g, x0, z0, step, shape_):
    im = Image.new('L', shape_[::-1]); d = ImageDraw.Draw(im)
    for q in polys(g):
        d.polygon([((x-x0)/step, (z-z0)/step) for x, z in q.exterior.coords], fill=1)
        for r in q.interiors: d.polygon([((x-x0)/step, (z-z0)/step) for x, z in r.coords], fill=0)
    return np.array(im, dtype=bool)
wet = raster(shore, X0, Z0, STEP, (NZ, NX))
im = Image.new('L', (NX, NZ)); d = ImageDraw.Draw(im)
for _, w, p in roads: d.line([((a-X0)/STEP, (b-Z0)/STEP) for a, b in zip(p[::2], p[1::2])], fill=1, width=2)
dist = distance_transform_edt(np.asarray(im) == 0)*STEP
valid = (~wet).astype('f')
# The radar relief includes roofs and noise: smooth it well.
ease = lambda a, k: gaussian_filter(a*valid, k)/np.maximum(1e-5, gaussian_filter(valid, k))
h = np.maximum(ease(np.maximum(raw, 1.4), 5), 1.2)
quay = raster(moles.buffer(3), X0, Z0, STEP, (NZ, NX)); h[quay] = 2.6
harbour = raster(s.box(*at(-5.8078, 35.7935), *at(-5.7925, 35.7868)).difference(ocean), X0, Z0, STEP, (NZ, NX))
h[harbour] = np.minimum(h[harbour], 2.6+.12*np.maximum(0, h[harbour]-2.6))
# The runway is a plane along its axis, eased into the ground beside it.
ax, az, bx, bz = runway; L = math.hypot(bx-ax, bz-az); ux, uz = (bx-ax)/L, (bz-az)/L
t = np.linspace(-60, L+60, 400); prof = map_coordinates(h, [(az+uz*t-Z0)/STEP, (ax+ux*t-X0)/STEP], order=1, mode='nearest')
k = np.polyfit(t, prof, 3); print('runway level', np.polyval(k, 0), np.polyval(k, L/2), np.polyval(k, L))
apron = raster(field.buffer(20), X0, Z0, STEP, (NZ, NX)); away = distance_transform_edt(~apron)*STEP
XX, ZZ = np.meshgrid(xs, zs); along = np.clip((XX-ax)*ux+(ZZ-az)*uz, -60, L+60)
f = np.clip(1-away/110, 0, 1); f = f*f*(3-2*f); h = h*(1-f)+np.polyval(k, along)*f
samples, weights, centres = np.zeros_like(h), np.zeros_like(h), []
for _, w, p in roads:
    q = np.array(p).reshape(-1, 2); run = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    t = np.linspace(0, run[-1], max(2, math.ceil(run[-1]/2)+1))
    xx, zz = (np.interp(t, run, q[:, 0])-X0)/STEP, (np.interp(t, run, q[:, 1])-Z0)/STEP
    centres.append(np.column_stack((zz, xx)))
    level = gaussian_filter1d(map_coordinates(h, [zz, xx], order=1), 7 if w < 9 else 11, mode='nearest')
    dx, dz = np.gradient(xx), np.gradient(zz); n = np.maximum(.001, np.hypot(dx, dz))
    for o in (-1.25, -.65, 0, .65, 1.25):
        u, v, k = xx+o*dz/n, zz-o*dx/n, (w/6)**2/(1+abs(o))
        for a in (np.floor(u).astype(int), np.ceil(u).astype(int)):
            for b in (np.floor(v).astype(int), np.ceil(v).astype(int)):
                q2 = k*np.abs(1-abs(a-u))*np.abs(1-abs(b-v)); np.add.at(samples, (b, a), level*q2); np.add.at(weights, (b, a), q2)
h = (gaussian_filter(samples, 1.05)+h*.018)/(gaussian_filter(weights, 1.05)+.018)
for _ in range(7):
    c = np.zeros_like(h)
    for ax_ in (0, 1):
        e = np.roll(h, -1, ax_)-h; e = (e-np.clip(e, -1.1, 1.1))*.23; c += e-np.roll(e, 1, ax_)
    h += c*np.clip(2-dist/12, 0, 1)
centres = np.concatenate(centres); level = map_coordinates(h, centres.T, order=1); tree = cKDTree(centres)
nodes = np.column_stack(np.where(dist <= 24))
for i in range(0, len(nodes), 30000):
    b = nodes[i:i+30000]; d2, k = tree.query(b, k=16); q = np.exp(-(d2*d2-d2[:, :1]**2)/1.35)
    zz, xx = b.T; h[zz, xx] += ((level[k]*q).sum(1)/q.sum(1)-h[zz, xx])*np.clip((2.65-d2[:, 0])/1.35, 0, 1)
h = np.maximum(h, .5); h[wet & (dist > 10)] = -1; h[:3] = -1
print('relief', h.min(), h.max(), 'sea', round((h < 0).mean(), 2))
q = np.round(h*20).astype('<i2')
pack = lambda q: base64.b64encode(zlib.compress(np.diff(q, axis=1, prepend=np.zeros((len(q), 1), '<i2')).tobytes(), 9)).decode()
fx, fz = np.arange(FNX)*FAR+FX, np.arange(FNZ)*FAR+FZ
far = np.maximum(gaussian_filter(tiles(AWS, 11, fx, fz, 'aws', metres), .8), 1)
far[raster(ocean, FX, FZ, FAR, far.shape)] = -9
# The real coast goes on to Ceuta; here it bends away behind the Rock's sea.
far[(fx > 11500)[None, :] & (fz[:, None] < 13500+(fx[None, :]-11500)*1.1)] = -9
far = np.round(far*20).clip(-200, 32000).astype('<i2')
packed, hills = pack(q), pack(far)
(DATA/'relief2.js').write_text('// Relief of Tangier and the hills behind it. Terrain Tiles (AWS). Built by tools/tanger.py.\nexport const southRelief="'+packed+'";\nexport const southHills="'+hills+'";\n')
# ---- satellite colours, one pixel per twelve metres ----
rgb = tiles('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg', 13, xs[::2][:1710], zs[::2], 'eox', lambda a: a)
print('photo mean on land', rgb[h[::2, ::2][:, :1710] > 0].mean(0))
land = h[::2, ::2][:, :1710]
rgb = np.clip(rgb*np.array([1.0, 1.0, 1.0]), 0, 255); rgb[gaussian_filter((land < 0).astype('f'), 1.2) > .97] = (74, 88, 92)
stream = io.BytesIO(); Image.fromarray(rgb.astype('u1')).save(stream, format='JPEG', quality=80, optimize=True); print('photo', rgb.shape, stream.tell())
(DATA/'aerial2.js').write_text('// Sentinel-2 cloudless 2016 by EOX IT Services GmbH, CC BY 4.0 (modified Copernicus Sentinel data 2016-17). Built by tools/tanger.py.\nexport const southPhoto="'+base64.b64encode(stream.getvalue()).decode()+'";\n')
coast = [flat(list(p.exterior.simplify(4).coords)[:-1]) for p in polys(s.box(X0, Z0, X0+(NX-1)*STEP, Z0+(NZ-1)*STEP).difference(ocean)) if p.area > 1500]
(DATA/'tanger.js').write_text('// Tangier. (c) OpenStreetMap contributors and Microsoft ML Buildings, ODbL, via Overture Maps. Built by tools/tanger.py.\nexport const TANGER='+json.dumps([roads, buildings, areas, coast, runway], separators=(',', ':'), ensure_ascii=False)+';\n')
for f in ('relief2.js', 'aerial2.js', 'tanger.js'): print(f, (DATA/f).stat().st_size)
view = np.clip(h/1.2, 0, 200).astype('u1')+40; view[h < 0] = 0; out = Image.fromarray(view).convert('RGB'); d = ImageDraw.Draw(out)
for _, w, p in roads: d.line([((a-X0)/STEP, (b-Z0)/STEP) for a, b in zip(p[::2], p[1::2])], fill=(255, 210, 80) if w > 8 else (190, 120, 60))
for b in buildings: d.polygon([((x-X0)/STEP, (z-Z0)/STEP) for x, z in zip(b[1][::2], b[1][1::2])], fill=(230, 240, 255))
out.save(TAN/'plan.png'); Image.fromarray(np.clip(far/20/3+20, 0, 255).astype('u1')).save(TAN/'far.png'); Image.fromarray(rgb.astype('u1')).save(TAN/'photo.png')
