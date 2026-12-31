# -*- coding: utf-8 -*-
"""Buduje public/dane/mapa.json z danych Natural Earth i listy w obiekty.py.

Użycie:  python3 -I dane/buduj.py <folder z plikami Natural Earth>
Potrzebne: shapely, mapshaper (npx).  Dane: naturalearthdata.com (domena publiczna).
"""
import json, math, os, subprocess, sys, tempfile
TU = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, TU)
from shapely import make_valid
from shapely.geometry import shape, mapping, Point, LineString, Polygon, MultiPolygon, MultiLineString, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union, linemerge, polylabel
from shapely.affinity import scale as skaluj
from shapely.strtree import STRtree
from obiekty import wczytaj
from stolice import POPRAWKI, WOJ
NE = sys.argv[1]; raport = []

def warstwa(f):
    w = []
    for x in json.load(open(f'{NE}/{f}.json'))['features']:
        if x['geometry']:
            g = shape(x['geometry'])
            w.append(({k.lower(): v for k, v in x['properties'].items()}, g if g.is_valid else make_valid(g)))
    return w
def pola(g):
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in pola(q)]
def linie(g):
    if g.geom_type == 'LineString': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in linie(q)]
def punkty(t): return [tuple(float(v) for v in p.split()) for p in t.split(',')]

regiony = warstwa('ne_10m_geography_regions_polys'); morza = warstwa('ne_10m_geography_marine_polys')
lad = [p for _, g in warstwa('ne_10m_land') + warstwa('ne_10m_minor_islands') for p in pola(g)]
drzewo = STRtree(lad)
def ladw(g): return unary_union([lad[i] for i in drzewo.query(g)])
jeziora = [(p, g) for f in ('ne_10m_lakes', 'ne_10m_lakes_europe') for p, g in warstwa(f)]
rzeki = [(p, g) for f in ('ne_10m_rivers_lake_centerlines', 'ne_10m_rivers_europe', 'ne_10m_rivers_north_america') for p, g in warstwa(f)]

def ne(nazwa, kot=None, okno=None):
    k = []
    for p, g in regiony + morza:
        if nazwa in (p.get('name_pl'), p.get('name'), p.get('label')): k.append(g)
    if not k: raise ValueError('nie ma kształtu ' + nazwa)
    if kot: k = [min(k, key=lambda g: g.distance(Point(kot)) + g.centroid.distance(Point(kot)) / 50)]
    g = unary_union(k)
    return g.intersection(box(*okno)) if okno else g
def pasmo(km, pk):
    sr = sum(p[1] for p in pk) / len(pk); c = math.cos(math.radians(sr))
    l = LineString([(x * c, y) for x, y in pk]).buffer(km / 111.2, quad_segs=6)
    # lekko nieregularny brzeg, żeby pasmo nie wyglądało jak kiełbasa
    w = []; o = l.exterior; n = max(24, int(o.length / (km / 111.2) * 2))
    for i in range(n):
        p = o.interpolate(i / n, normalized=True); s = 1 + .16 * math.sin(i * 2.4) + .1 * math.sin(i * 5.1 + 1)
        q = LineString([(x * c, y) for x, y in pk]); r = q.interpolate(q.project(p)); w.append((r.x + (p.x - r.x) * s, r.y + (p.y - r.y) * s))
    return make_valid(Polygon([(x / c, y) for x, y in w])).buffer(0)
def rzeka(nazwy, kot, dopiski=()):
    k = [l for p, g in rzeki if any(n in (p.get('name'), p.get('name_en'), p.get('name_alt'), p.get('name_pl')) for n in nazwy) for l in linie(g)]
    if not k: raise ValueError('nie ma rzeki ' + '/'.join(nazwy))
    for d in dopiski:
        co, _, t = d.partition(' ')
        if co == 'bez': o = box(*map(float, t.split(','))); k = [x for l in k for x in linie(l.difference(o))]
        if co == 'odcinek': o = box(*map(float, t.split(','))); k += [l for p, g in rzeki if not p.get('name') and o.contains(g) and g.length > 5 for l in linie(g)]
        if co == 'dodaj': k.append(wygladz_l(punkty(t)))
    # odcinki leżące blisko siebie to jedna rzeka; inne rzeki o tej samej nazwie odpadają
    grupy = []
    for l in k:
        b = l.buffer(.6, quad_segs=2); r = [g for g in grupy if g[0].intersects(b)]
        grupy = [g for g in grupy if g not in r] + [[unary_union([b] + [g[0] for g in r]), [l] + [x for g in r for x in g[1]]]]
    g = min(grupy, key=lambda g: g[0].distance(Point(kot))) if kot else max(grupy, key=lambda g: sum(l.length for l in g[1]))
    if len(grupy) > 1 and not kot: raport.append(('rzeka: kilka grup', '/'.join(nazwy), [round(sum(l.length for l in q[1]), 1) for q in grupy]))
    # ten sam bieg bywa zapisany w kilku plikach: zostaje tylko to, co nowe
    w = []
    for l in sorted(g[1], key=lambda l: -l.length):
        if w: l = l.difference(unary_union(w).buffer(.03, quad_segs=2))
        w += [x for x in linie(l) if x.length > .05]
    m = linemerge(MultiLineString(w)) if len(w) > 1 else w[0]
    return m
def ksztalt(src):
    rodz, _, t = src.partition(':'); kot = okno = None
    if '[' in rodz: rodz, x = rodz[:-1].split('['); kot = tuple(map(float, x.split(',')))
    if '&' in rodz: rodz, x = rodz.split('&'); okno = tuple(map(float, x.split(',')))
    if rodz == 'ne': return unary_union([ne(n, kot, okno) for n in t.split('+')])
    if rodz == 'wyspa':
        w = []
        for p in t.split(';'):
            q = Point(tuple(map(float, p.split(',')))); i = [j for j in drzewo.query(q) if lad[j].contains(q)]
            if not i: raise ValueError(f'nie ma wyspy w {p}')
            w.append(min((lad[j] for j in i), key=lambda g: g.area))
        return unary_union(w)
    if rodz == 'wyspy':
        o = box(*map(float, t.split(','))); w = [lad[i] for i in drzewo.query(o) if o.contains(lad[i].centroid) and o.contains(box(*lad[i].bounds).centroid) and lad[i].area < 60]
        if not w: raise ValueError('nie ma wysp w ' + t)
        return unary_union(w)
    if rodz == 'lad': g = Polygon(punkty(t)); return wygladz(g).intersection(ladw(g))
    if rodz == 'woda': g = Polygon(punkty(t)); return wygladz(g).difference(ladw(g))
    if rodz.startswith('pasmo'): return pasmo(float(rodz.split()[1]), punkty(t))
    if rodz == 'linia': return LineString(punkty(t))
    if rodz == 'punkt': return Point(tuple(map(float, t.split(','))))
    if rodz == 'kraj': return KRAJE[t]
    if rodz == 'jez':
        q = Point(tuple(map(float, t.split(',')))); w = [g for _, g in jeziora if g.contains(q)] or [g for _, g in jeziora if g.distance(q) < .12]
        if not w: raise ValueError('nie ma jeziora w ' + t)
        return max(w, key=lambda g: g.area)
    if rodz == 'jeziora': o = box(*map(float, t.split(','))); return unary_union([g for _, g in jeziora if o.contains(g)])
    if rodz == 'rzeka': n, *d = t.split(';'); return rzeka(n.split(','), kot, d)
    raise ValueError(src)
def wygladz_l(p):
    for _ in range(2): p = [p[0]] + [q for a, b in zip(p, p[1:]) for q in ((a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75))] + [p[-1]]
    return LineString(p)
def wygladz(g):
    """Zaokrągla narysowany ręcznie wielokąt (metoda Chaikina)."""
    p = list(g.exterior.coords)[:-1]
    for _ in range(3): p = [q for i in range(len(p)) for a, b in [(p[i], p[(i + 1) % len(p)])] for q in ((a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75))]
    return make_valid(Polygon(p)).buffer(0)

# --- państwa i województwa: upraszczane razem, żeby granice się stykały ---
PLUS = {'Izrael', 'Palestyna', 'Kosowo', 'Watykan'}
MINUS = {'Jersey', 'Guernsey', 'Wyspa Man', 'Wyspy Alandzkie', 'Grenlandia', 'Hongkong', 'Makau', 'Curaçao', 'Aruba', 'Sint Maarten', 'Antarktyda'}
INNE = {'Chińska Republika Ludowa': 'Chiny', 'Republika Chińska': 'Tajwan', 'Południowa Afryka': 'Republika Południowej Afryki'}
def mapshaper(cechy, *opcje):
    with tempfile.TemporaryDirectory() as t:
        json.dump({'type': 'FeatureCollection', 'features': cechy}, open(t + '/a.json', 'w'))
        subprocess.run([os.environ.get('MAPSHAPER', 'mapshaper'), t + '/a.json', *opcje, '-o', t + '/b.json', 'format=geojson', 'precision=0.001'], check=True, capture_output=True)
        return [(x['properties'], shape(x['geometry'])) for x in json.load(open(t + '/b.json'))['features'] if x['geometry']]
kr = []; KRAJE = {}
# Sahara Zachodnia: status sporny, w polskich podręcznikach pokazywana osobno, więc nie należy do Maroka i nie jest pytana.
SPORNE = {'Sahara Zachodnia': ('Maroko', unary_union([g for p, g in warstwa('ne_10m_admin_0_disputed_areas') if p['name_pl'] == 'Sahara Zachodnia']), 'Africa')}
for p, g in warstwa('pol'):
    n = INNE.get(p['name_pl'], p['name_pl']); q = n not in MINUS and (p['type'] in ('Sovereign country', 'Country', 'Sovereignty') or n in PLUS)
    for s, (k, o, kont) in SPORNE.items():
        if n == k: g = g.difference(o); kr.append({'type': 'Feature', 'properties': {'n': s, 'q': 0, 'c': kont, 'i': ''}, 'geometry': mapping(o)})
    KRAJE[n] = g; kr.append({'type': 'Feature', 'properties': {'n': n, 'q': int(q), 'c': p['continent'], 'i': p.get('iso_a2_eh') or ''}, 'geometry': mapping(g)})
kraje = mapshaper(kr, '-simplify', 'visvalingam', 'weighted', '7%', 'keep-shapes', '-clean')
kraje_lo = mapshaper(kr, '-filter-islands', 'min-area=2500km2', '-simplify', 'visvalingam', 'weighted', '1.1%', '-clean')
if not any(p['n'] == 'Watykan' for p, _ in kraje): kraje.append(({'n': 'Watykan', 'q': 1, 'c': 'Europe', 'i': 'VA'}, box(12.4494, 41.8994, 12.4574, 41.9074)))
woj = mapshaper([{'type': 'Feature', 'properties': {'n': p['name_pl'].replace('województwo ', '')}, 'geometry': mapping(g)} for p, g in warstwa('ne_10m_admin_1_states_provinces') if p['iso_a2'] == 'PL'], '-simplify', '35%', 'keep-shapes')

def zapis(g, rozm=None):
    """GeoJSON z zaokrągleniem; pierścienie w kierunku, jakiego oczekuje d3."""
    b = g.bounds; r = max(b[2] - b[0], b[3] - b[1]) if rozm is None else rozm; m = 3 if r < 25 else 2
    if g.geom_type == 'GeometryCollection': g = unary_union(pola(g) or linie(g))
    if g.geom_type == 'Polygon': g = orient(g, -1)
    if g.geom_type == 'MultiPolygon': g = MultiPolygon([orient(p, -1) for p in g.geoms])
    def z(a): return [round(a[0], m), round(a[1], m)] if not hasattr(a[0], '__len__') else [z(x) for x in a]
    x = mapping(g); return {'type': x['type'], 'coordinates': z(x['coordinates'])}
def uprosc(g):
    if g.geom_type == 'Point': return g
    b = g.bounds; r = max(b[2] - b[0], b[3] - b[1]); t = max(.002, min(.09, r / 420))
    if g.geom_type in ('Polygon', 'MultiPolygon', 'GeometryCollection'):
        pp = pola(g); naj = max(p.area for p in pp); g = unary_union([p for p in pp if p.area > naj * .004]); s = g.simplify(t)
        return s if not s.is_empty else g
    return g.simplify(t)
def srodek(g):
    """Punkt, który na pewno leży na obiekcie: w najgrubszym miejscu największej części albo w połowie rzeki."""
    if g.geom_type == 'Point': return [round(g.x, 3), round(g.y, 3)]
    if g.geom_type.endswith('LineString'): l = max(linie(g), key=lambda l: l.length); p = l.interpolate(.5, normalized=True)
    else:
        q = max(pola(g), key=lambda p: p.area); b = q.bounds; p = polylabel(q.buffer(0), max(b[2] - b[0], b[3] - b[1]) / 60)
    return [round(p.x, 3), round(p.y, 3)]

obiekty = []; braki = []
for z, n, alt, zakres, src in wczytaj():
    try:
        g = ksztalt(src)
        if z == 'krainy': g = g.intersection(KRAJE['Polska'])
        g = uprosc(g)
    except Exception as e: braki.append((z, n, str(e)[:90])); continue
    if g.is_empty: braki.append((z, n, 'pusty kształt')); continue
    obiekty.append({'z': z, 'n': n, 'a': alt, 'o': zakres, 'p': srodek(g), 'g': zapis(g)})
kody = {p['i']: p['n'] for p, g in kraje if p['q']}; z_ne = {}
for p, g in warstwa('ne_10m_populated_places'):
    if p['featurecla'].startswith('Admin-0 capital') or p['featurecla'] == 'Admin-0 capital alt':
        z_ne.setdefault(kody.get(p['iso_a2']), []).append((p['name_pl'] or p['name'], p['featurecla'].endswith('alt'), round(p['longitude'], 3), round(p['latitude'], 3)))
for n in sorted(kody.values()):
    m, alt, x, y, uw = POPRAWKI.get(n, (None, [], None, None, ''))
    w = [c for c in z_ne.get(n, []) if (c[0] == m if m else not c[1])]
    if x is None and w: m = m or w[0][0]; x, y = w[0][2:]
    elif x is None and z_ne.get(n): x, y = z_ne[n][0][2:]; raport.append(('stolica bez dokładnego punktu', n, m, z_ne[n]))
    if x is None: braki.append(('stolice', n, 'brak')); continue
    obiekty.append({'z': 'stolice', 'n': m, 'a': alt, 'k': n, 'u': uw, 'o': 'S', 'p': [x, y], 'g': {'type': 'Point', 'coordinates': [x, y]}})
# --- prądy, parki narodowe, surowce i elektrownie: treść i położenie w warstwy.json ---
W = json.load(open(os.path.join(TU, 'warstwy.json')))
def punkt(x): return {'p': x['p'], 'g': {'type': 'Point', 'coordinates': x['p']}}
for x in W['prady']:
    g = shape(x['g']); g = MultiLineString([wygladz_l(list(l.coords)) for l in linie(g)]) if g.geom_type == 'MultiLineString' else wygladz_l(list(g.coords))
    obiekty.append({'z': 'prady', 'n': x['n'], 'a': x['a'], 't': x['typ'], 'u': f"To prąd {x['typ']}. {x['u']}", 'o': 'S', 'p': x['p'], 'g': zapis(g)})
for x in W['parki']:
    skr = x['a'][0]; obiekty.append({'z': 'parki', 'n': x['n'], 'a': [*x['a'], skr + ' PN', skr + ' Park'], 't': x['typ'], 'u': f"To park {x['typ']}. {x['u']}", 'o': 'P', **punkt(x)})
for x in W['surowce']:
    z = 'surowce' if x['rodzaj'] == 'złoże' else 'elektrownie'
    obiekty.append({'z': z, 'n': x['n'], 'a': x['a'], 'co': x['co'], 't': x['status'], 'u': x['u'], 'o': 'P', **punkt(x)})
for m, w, x, y in WOJ: obiekty.append({'z': 'stolicewoj', 'n': m, 'a': [], 'k': w, 'o': 'P', 'p': [x, y], 'g': {'type': 'Point', 'coordinates': [x, y]}})
tlo_jez = [zapis(uprosc(g)) for p, g in warstwa('ne_10m_lakes') if p['scalerank'] <= 2]
tlo_rz = [zapis(uprosc(g)) for p, g in warstwa('ne_10m_rivers_lake_centerlines') if p['scalerank'] <= 3]
wynik = {
    'kraje': [{'n': p['n'], 'q': p['q'], 'c': p['c'], 'i': p['i'], 'p': srodek(g), 'g': zapis(g, 10)} for p, g in kraje],
    'krajeLo': [{'n': p['n'], 'g': zapis(g, 90)} for p, g in kraje_lo],
    'woj': [{'n': p['n'], 'p': srodek(g), 'g': zapis(g)} for p, g in woj],
    'obiekty': obiekty, 'jeziora': tlo_jez, 'rzeki': tlo_rz}
wy = os.path.join(TU, '..', 'public', 'dane', 'mapa.json')
json.dump(wynik, open(wy, 'w'), ensure_ascii=False, separators=(',', ':'))
print('obiekty', len(obiekty), 'państwa', sum(k['q'] for k in wynik['kraje']), 'woj', len(woj), 'rozmiar', os.path.getsize(wy) // 1024, 'KB')
for k in ('kraje', 'krajeLo', 'woj', 'obiekty', 'jeziora', 'rzeki'): print('  ', k, len(json.dumps(wynik[k])) // 1024, 'KB')
print('BRAKI', *braki, sep='\n  '); print('UWAGI', *raport, sep='\n  ')
