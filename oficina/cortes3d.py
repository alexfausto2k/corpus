"""Modelo 3D "c" (js/giro.js) do módulo Anatomia seccional: o corpo fatiado nos níveis de data/cortes.json. Grava atlas/giro/c.txt e a entrada "c" de data/giro.json.
Fonte: só material do app, que vem do BodyParts3D (© The Database Center for Life Science, CC BY-SA 2.1 JP): os contornos de data/cortes.json e os ossos de atlas/esqueleto.txt.
Cada fatia é uma placa de ESP mm: a face de baixo (a que se vê dos pés, y do nível) traz um relevo por estrutura, com fresta entre vizinhas; o que sobra acima é o fundo escuro
que desenha os contornos (não é estrutura: não tem nome e nunca acende). Entre as fatias vai o esqueleto do tronco, cortado nos mesmos planos.
Grupos (campo g, aceitos na lista de visíveis da cena): 'n-<nível>' = a fatia; 'e-<nível>' = o esqueleto daquele nível até o de cima; 't-<nível>' = costelas e esterno do mesmo trecho.
Campo e: tom da peça, 0 a 255 (255 = cheio). O nome leva o nível ("Fígado · T10"). Uso: python3 oficina/cortes3d.py   (pede shapely, trimesh, mapbox_earcut e fast_simplification)"""
import sys, os, json, re, numpy as np, trimesh, mapbox_earcut, fast_simplification
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.validation import make_valid
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from giro import empacota, limpa, ler, MAN, R
ESP, FUNDO, FRESTA, CHANFRO = 11, 4, .45, 1.1  # mm: espessura da placa, profundidade do fundo, recuo de cada contorno, largura da borda inclinada
TRONCO = ['orbitas', 'c6', 't4', 't6', 't8', 't10', 't12', 'l1', 'l3', 'l5', 'pelve']; MEMBROS = ['coxa']; RECUO = {'mus': .9, 'res': 1.8}; TOM = {'mus': 208, 'res': 232, 'ner': 255}
def partes(g): return [p for p in getattr(g, 'geoms', [g]) for p in (partes(p) if hasattr(p, 'geoms') else [p]) if p.geom_type == 'Polygon' and p.area > 1.2]
def caminho(d):
    g = Polygon()
    for s in d.split('M')[1:]:
        P = [tuple(map(float, q.split(','))) for q in s.rstrip('Z').split('L')]
        if len(P) > 2: g = g.symmetric_difference(make_valid(Polygon(P)))
    return unary_union(partes(g))
def tri(p):  # triângulos de um polígono com furos, virados para baixo (para quem olha dos pés)
    A = [np.array(r.coords)[:-1] for r in (p.exterior, *p.interiors)]; V = np.concatenate(A); F = mapbox_earcut.triangulate_float64(V, np.cumsum([len(a) for a in A]).astype(np.uint32)).reshape(-1, 3).astype(int)
    return V, F
def relevo(g, y, alto, fundo, borda):
    """Face plana recuada, borda inclinada e nada por trás: V em mm do corpo, F."""
    VV, FF, n = [], [], 0
    def junta(X, Y, F):
        nonlocal n; VV.append(np.c_[X[:, 0], Y, -X[:, 1]]); FF.append(np.asarray(F) + n); n += len(X)
    for p in partes(g):
        t = p.buffer(-borda, join_style='mitre').simplify(.15); t = unary_union(partes(t)) if not t.is_empty else t
        for q in partes(t): X, F = tri(q); junta(X, np.full(len(X), y + alto), F)
        a = p.difference(t) if not t.is_empty else p; topo = {tuple(np.round(c, 6)) for q in partes(t) for r in (q.exterior, *q.interiors) for c in r.coords}
        for q in partes(a) if t.is_empty else [q for q in getattr(a, 'geoms', [a]) if q.geom_type == 'Polygon']:
            X, F = tri(q); junta(X, np.array([y + alto if tuple(np.round(c, 6)) in topo else y + fundo for c in X]) if topo else np.full(len(X), y + (alto + fundo) / 2), F)
    return np.concatenate(VV), np.concatenate(FF)
def parede(g, y0, y1):
    V, F = [], []; n = 0
    for p in partes(g):
        X, T = tri(p); V += [np.c_[X[:, 0], np.full(len(X), y0), -X[:, 1]], np.c_[X[:, 0], np.full(len(X), y1), -X[:, 1]]]; F += [T + n, T + n + len(X)]; n += 2 * len(X)
        for r in (p.exterior, *p.interiors):
            c = np.array(r.coords)[:-1]; m = len(c); i = np.arange(m); j = (i + 1) % m; V += [np.c_[c[:, 0], np.full(m, y0), -c[:, 1]], np.c_[c[:, 0], np.full(m, y1), -c[:, 1]]]; F += [np.c_[n + i, n + j, n + m + j], np.c_[n + i, n + m + j, n + m + i]]; n += 2 * m
    return np.concatenate(V), np.concatenate(F)
def meta(V, k, n, g, l='', o=0, area=0, pt=None, **x):
    lo, hi = V.min(0), V.max(0); return dict(k=k, n=n, g=g, l=l, o=o, y0=0, pt=[round(float(z), 1) for z in (pt if pt is not None else V.mean(0))], a=round(9 + area / 100), cx=[round(float(z)) for z in (*lo, *hi)], **x)
def main():
    C = {c['id']: c for c in json.load(open(f'{R}/data/cortes.json'))['c']}; M, PV, PF = [], [], []; Y = {i: C[i]['y'] for i in TRONCO + MEMBROS}
    def poe(m, V, F): M.append(m); PV.append(np.asarray(V, float)); PF.append(np.asarray(F, int))
    for i in TRONCO + MEMBROS:
        c = C[i]; y = Y[i]; L = [(s, caminho(s['d'])) for s in c['s']]; eps = .5 if i in ('orbitas', 'c6') else .7; tudo = unary_union([p for _, p in L]); usado = Polygon(); PA = {}; n0 = sum(map(len, PV))
        for s, p in sorted(L, key=lambda x: x[1].area):  # a menor fica por cima, como no corte em SVG
            q = p.difference(usado.buffer(.01)); usado = usado.union(p); q = q.buffer(-FRESTA).simplify(eps); q = unary_union(partes(q)) if not q.is_empty else q
            if q.is_empty or q.area < 6: continue
            h = RECUO.get(s['sy'], 0); V, F = relevo(q, y, h, FUNDO, CHANFRO if s['a'] > 60 else .6); x = {'e': TOM[s['sy']]} if TOM.get(s['sy'], 255) < 255 else {}
            mp = max(partes(q), key=lambda z: z.area); r = mp.representative_point(); lp = s['l'] if mp.buffer(.5).covers(__import__('shapely').geometry.Point(s['l'])) else [r.x, r.y]
            if s['k'] in ('costelas', 'cartilagem-costal') or s['sy'] == 'mus' and i in TRONCO[2:]:  # parede: uma peça só por nível
                PA.setdefault(('musculos', 'Músculos') if s['sy'] == 'mus' else (s['k'], {'costelas': 'Costelas', 'cartilagem-costal': 'Cartilagens costais'}[s['k']]), []).append((V, F)); continue
            poe(meta(V, s['k'], s['n'].replace(' (parede)', '') + (' · ' + i.upper() if i[0] in 'ctl' and i[1:].isdigit() and not s['n'].startswith('Vértebra') else ''), 'n-' + i, s['side'], int(s['sy'] in ('esq', 'art')), s['a'], (lp[0], y + h, -lp[1]), **x), V, F)
        for (k, n), W in PA.items():
            V, F = np.concatenate([v for v, _ in W]), np.concatenate([f + o for (_, f), o in zip(W, np.cumsum([0] + [len(v) for v, _ in W]))]); poe(meta(V, k, n, 'n-' + i, o=int(k != 'musculos'), **({'e': TOM['mus'], 'na': 1} if k == 'musculos' else {})), V, F)
        b = 9 if i in TRONCO[2:] else 5; base = tudo.buffer(b).buffer(-b + .6).simplify(.8); base = MultiPolygon([Polygon(p.exterior) for p in partes(base)]); V, F = parede(base, y + FUNDO, y + ESP)
        poe(meta(V, 'fundo', 'Fatia', 'n-' + i, na=1, e=96), V, F); print(i, sum(map(len, PV)) - n0, 'vértices')
    # esqueleto entre os níveis
    OS = [(m, V, I) for m, V, I in ler('esqueleto') if m['s'] in ('esq', 'art')]; EIXO = {'umero', 'radio', 'ulna', 'carpo', 'metacarpais', 'falanges-mao', 'tibia', 'fibula', 'patela', 'talus', 'calcaneo', 'tarso', 'metatarsais', 'falanges-pe', 'clavicula', 'escapula'}
    OSS = [x for x in OS if x[0].get('r') not in ('ms', 'mi') and x[0]['k'] not in EIXO or x[0]['k'] in ('osso-do-quadril', 'femur')]; print(sorted({x[0]['k'] for x in OSS}))
    def corta(V, I, a, b):
        t = trimesh.Trimesh(V, I, process=False)
        if a is not None: t = trimesh.intersections.slice_mesh_plane(t, (0, 1, 0), (0, a, 0))
        if b is not None and len(t.faces): t = trimesh.intersections.slice_mesh_plane(t, (0, -1, 0), (0, b, 0))
        return np.asarray(t.vertices), np.asarray(t.faces)
    D = FUNDO + 1  # começa dentro da placa e vai até a placa de cima: sem fenda quando ela não aparece
    faixas = [(i, Y[i] + D, Y[TRONCO[j - 1]] + D if j else None) for j, i in enumerate(TRONCO)] + [('coxa', Y['coxa'] + D, Y['pelve'] + D)]
    for i, a, b in faixas:
        J = {}
        for m, V, I in OSS:
            if m['k'] == 'femur' and i == 'coxa' and m['side'] != 'D' or V[:, 1].max() <= a or b and V[:, 1].min() >= b: continue
            v, f = corta(V, I, a, b)
            if len(f) < 4: continue
            k = 'torax' if m['k'] in ('costelas', 'cartilagem-costal', 'esterno') else 'esqueleto'; J.setdefault(k, []).append((v, f, m))
        for k, L in J.items():
            P = np.concatenate([v[f] for v, f, _ in L]); V, F = limpa(P.reshape(-1, 3), np.arange(len(P) * 3).reshape(-1, 3)); area = float(np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1).sum() / 2)
            alvo = int(max(200, area / (42 if i not in ('orbitas',) else 70)))
            if len(F) > alvo: V, F = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=1 - alvo / len(F), agg=5); V, F = limpa(np.asarray(V, float), np.asarray(F, np.int64))
            poe(meta(V, k, 'Tórax' if k == 'torax' else 'Esqueleto', ('t-' if k == 'torax' else 'e-') + i, o=1, area=area / 4, e=188, na=1), V, F)
    fj = f'{R}/data/giro.json'; O = json.load(open(fj)); tam = empacota('c', M, PV, PF, O); json.dump(O, open(fj, 'w'), ensure_ascii=False, separators=(',', ':'))
    P = O['c']['p']; print(len(P), 'peças', sum(x['t'] for x in P), 'triângulos', sum(x['v'] for x in P), 'vértices', tam // 1024, 'KB;', 'esqueleto', sum(x['t'] for x in P if x['g'][0] in 'et'), 'meta', len(json.dumps(O['c'], ensure_ascii=False)) // 1024, 'KB')
if __name__ == '__main__': main()
