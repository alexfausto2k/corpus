"""Modelo g de js/giro.js: pelve feminina e mama (atlas/giro/g.txt e a entrada "g" de data/giro.json; formato em empacota() de giro.py).
Fonte: Human Reference Atlas / HuBMAP, CCF 3D Reference Object Library, Visible Human Female, licença CC BY 4.0
  https://github.com/hubmapconsortium/ccf-3d-reference-object-library (v1.2: pelve, útero, vagina, tubas, ovários, ligamentos, bexiga, ureteres, vasos, reto; v1.3: mama).
  Os .glb ficam em FONTE (git checkout dos caminhos de ler() no clone do repositório).
Contexto da mama (costelas, cartilagens, esterno, clavícula, peitoral maior): malhas do próprio app (BodyParts3D, CC BY-SA 2.1 JP).
Nada é modelado aqui. O que muda em relação à fonte: posição (semelhança: rotação, translação e uma escala só) para cair sobre a pelve e o tórax do app, menos triângulos,
o lado do ligamento redondo (os nomes left/right estão trocados na fonte) e a metade direita cortada no plano mediano, com a face do corte fechada entre os contornos da fonte.
Fora: osso esponjoso, paredes anterior/posterior do útero (repetem o corpo e estão com os nomes trocados), "abdominal ostium" (na fonte fica no corno do útero, não no infundíbulo).
Uso: python3 oficina/giro_fem.py [--med]  (--med só mede o alinhamento)."""
import sys, os, json, time, subprocess, re, numpy as np, trimesh, fast_simplification, shapely
from shapely.ops import polygonize, unary_union
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from giro import VIS, R, empacota, limpa, ler as ler_app, MAN
FONTE = os.environ.get('HUBMAP', '/home/claude/fontes/hubmap_fem') + '/VH_Female/'; ESC = .88; MED = -10.5; EIXO = []  # escala e plano mediano (x da fonte, mm)

def ler(f):
    s = trimesh.load(FONTE + f, process=False); o = {}
    for nd in s.graph.nodes_geometry:
        T, g = s.graph[nd]; m = s.geometry[g].copy(); m.apply_transform(T); o[re.sub('^VH_F_(mammary_gland_L_landmark_)?', '', nd)] = (np.asarray(m.vertices, float) * 1000, np.asarray(m.faces, np.int64))
    return o
def junta(L):
    V, F, n = [], [], 0
    for v, f in L: V.append(v); F.append(f + n); n += len(v)
    return np.concatenate(V), np.concatenate(F)
def amostra(L, n, s=0):
    V, F = junta(L); T = V[F]; A = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); r = np.random.default_rng(s); i = r.choice(len(F), n, p=A / A.sum()); u, v = r.random((2, n)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]
    return T[i, 0] + u[:, None] * (T[i, 1] - T[i, 0]) + v[:, None] * (T[i, 2] - T[i, 0])
def registra(FE, AP, esc, nome):
    """ICP nos dois sentidos, osso com osso (mesmos nomes); esc = escala fixa, ou None para a melhor. Devolve a função fonte → app e imprime o erro."""
    S = {k: amostra(FE[k], 6000) for k in FE}; A = {k: amostra(AP[k], 30000) for k in FE}; TR = {k: cKDTree(v) for k, v in A.items()}; a, b = np.concatenate(list(S.values())), np.concatenate(list(A.values())); s = esc or np.ptp(b, 0).max() / np.ptp(a, 0).max(); M = np.eye(3); t = b.mean(0) - s * a.mean(0)
    for _ in range(150):
        X, Y = [], []
        for k in S:
            q = s * S[k] @ M.T + t; X.append(S[k]); Y.append(A[k][TR[k].query(q)[1]]); r = A[k][::5]; X.append(S[k][cKDTree(q).query(r)[1]]); Y.append(r)
        X, Y = np.concatenate(X), np.concatenate(Y); x, y = X.mean(0), Y.mean(0); U, D, W = np.linalg.svd((Y - y).T @ (X - x) / len(X)); Z = np.diag([1, 1, np.sign(np.linalg.det(U @ W))]); M = U @ Z @ W; s = esc or np.trace(np.diag(D) @ Z) / ((X - x) ** 2).sum(1).mean(); t = y - s * M @ x
    E = {k: np.concatenate([TR[k].query(s * S[k] @ M.T + t)[0], cKDTree(s * S[k] @ M.T + t).query(A[k][::5])[0]]) for k in S}; e = np.concatenate(list(E.values()))
    print(f'{nome}: escala {s:.3f}, rotação {np.degrees(np.arccos((np.trace(M) - 1) / 2)):.1f}°, translação {t.round(1)}; erro mediano {np.median(e):.1f} mm, rms {np.sqrt((e ** 2).mean()):.1f}, p95 {np.percentile(e, 95):.1f};', {k: float(np.median(v).round(1)) for k, v in E.items()}, flush=True)
    return lambda V: s * V @ M.T + t
def secao(V, F, x):
    s = trimesh.intersections.mesh_plane(trimesh.Trimesh(V, F, process=False), (1, 0, 0), (x, 0, 0)); return s[:, :, 1:] if len(s) else np.zeros((0, 2, 2))
def metade(P, x, luz=False):
    """P: {parte: (V, F)} de um órgão oco. Devolve a metade direita de cada parte, com a face do corte (entre o contorno de fora e o de dentro) dividida entre elas nas emendas.
    luz=True: órgão cuja luz encosta na borda (bexiga, de cúpula em folha única): a maior área é a luz e fica aberta."""
    seg, dono = [], []
    for k, (V, F) in P.items(): s = secao(V, F, x); seg.append(s); dono += [k] * len(s)
    S = np.round(np.concatenate(seg), 2); dono = np.array(dono); ok = (S[:, 0] != S[:, 1]).any(1); S, dono = S[ok], dono[ok]
    # emenda pontos quase iguais e fecha as bordas abertas (a cúpula da bexiga é uma folha só na fonte; o reto termina aberto)
    pts, inv = np.unique(S.reshape(-1, 2), axis=0, return_inverse=True); ids = np.arange(len(pts))
    for a, b in cKDTree(pts).query_pairs(.06): ids[ids == ids[b]] = ids[a]
    E = ids[inv].reshape(-1, 2); mant = E[:, 0] != E[:, 1]; E, dono = E[mant], dono[mant]; gr = np.bincount(E.ravel(), minlength=len(pts)); pontas = list(np.flatnonzero(gr == 1)); extra = []
    com = np.hypot(*(pts[E[:, 0]] - pts[E[:, 1]]).T); g0 = dijkstra(coo_matrix((com, (E[:, 0], E[:, 1])), (len(pts),) * 2), directed=False, indices=pontas) if pontas else []; usados = np.unique(E)
    for a, g in zip(pontas, g0):
        reta = np.hypot(*(pts[usados] - pts[a]).T); reta[g[usados] < 3 * reta + .5] = 9e9; j = int(np.argmin(reta))  # o vizinho do outro lado da abertura, não o da mesma linha
        if reta[j] < 3.5: extra.append((a, usados[j])); print('  fecha a borda aberta', pts[a], f'{reta[j]:.1f} mm')
    L = unary_union([shapely.LineString(pts[list(e)]) for e in [*E.tolist(), *extra]]); po = sorted(polygonize(L), key=lambda p: -p.area); face = shapely.Polygon()
    for p in po[luz:]: face = face.symmetric_difference(shapely.Polygon(p.exterior))  # par-ímpar: a luz do órgão fica aberta
    # emendas: liga o ponto de fora ao de dentro através da parede
    J = {}
    for v in range(len(pts)):
        q = sorted(set(dono[(E == v).any(1)]))
        if len(q) == 2: J.setdefault(tuple(q), []).append(pts[v])
    cortes = []
    for par, Q in J.items():
        C = sorted((np.hypot(*(a - b)), i, j) for i, a in enumerate(Q) for j, b in enumerate(Q) if i < j and np.hypot(*(a - b)) > .4 and face.buffer(.05).contains(shapely.LineString([a, b]))); us = set()
        for d, i, j in C:
            if i in us or j in us: continue
            us |= {i, j}; u = (Q[j] - Q[i]) / d; cortes.append(shapely.LineString([Q[i] - u * .1, Q[j] + u * .1]))
    ped = face.difference(unary_union(cortes).buffer(2e-3)) if cortes else face; meio = pts[E].mean(1); arv = cKDTree(meio); tampa = {k: [] for k in P}
    for p in getattr(ped, 'geoms', [ped]):
        if p.area < .02: continue
        b = np.array([p.exterior.interpolate(i, normalized=True).coords[0] for i in np.linspace(0, 1, 80)]); d, i = arv.query(b); nm, c = np.unique(dono[i[d < .3]], return_counts=True); k = nm[np.argmax(c)]
        v, f = trimesh.creation.triangulate_polygon(p.simplify(.06), engine='earcut'); tampa[k].append((np.column_stack([np.full(len(v), x), v]), f.astype(np.int64)))
    out = {}
    for k, (V, F) in P.items():
        m = trimesh.intersections.slice_mesh_plane(trimesh.Trimesh(V, F, process=False), (-1, 0, 0), (x, 0, 0)); out[k] = junta([(np.asarray(m.vertices), np.asarray(m.faces, np.int64)), *tampa[k]])
    print('  corte', {k: round(sum(trimesh.Trimesh(*t, process=False).area for t in v)) for k, v in tampa.items()}, 'mm² (fonte)', flush=True); return out
def cascas(V, F):
    """Separa as partes soltas de uma malha, da maior para a menor (parede de fora e de dentro)."""
    m = trimesh.Trimesh(V, F, process=True); m.merge_vertices(digits_vertex=3); return sorted(((np.asarray(c.vertices), np.asarray(c.faces, np.int64)) for c in m.split(only_watertight=False)), key=lambda x: -np.prod(np.ptp(x[0], 0) + 1))

# nome e triângulos de cada peça; as que não estão no Atlas do app levam na: 1
N = {
 'osso-do-quadril': ('Osso do quadril', 3300), 'quadril-direito': ('Osso do quadril', 3300), 'sacro': ('Sacro', 3300), 'coccix': ('Cóccix', 400), 'sacro-m': ('Sacro', 1900),
 'fundo-do-utero': ('Fundo do útero', 760), 'corpo-do-utero': ('Corpo do útero', 900), 'istmo-do-utero': ('Istmo do útero', 360), 'colo-do-utero': ('Colo do útero', 900), 'corno-do-utero': ('Corno do útero', 150),
 'vagina': ('Vagina', 1300), 'fornice-da-vagina': ('Fórnice da vagina', 800), 'bexiga': ('Bexiga urinária', 1700), 'reto': ('Reto', 1400), 'ureter': ('Ureter', 600),
 'ovario': ('Ovário', 400), 'infundibulo-da-tuba': ('Infundíbulo da tuba uterina', 260), 'fimbrias-da-tuba': ('Fímbrias da tuba uterina', 900), 'ampola-da-tuba': ('Ampola da tuba uterina', 760), 'istmo-da-tuba': ('Istmo da tuba uterina', 160),
 'ligamento-largo': ('Ligamento largo do útero', 3900), 'mesossalpinge': ('Mesossalpinge', 420), 'mesovario': ('Mesovário', 200), 'ligamento-proprio-do-ovario': ('Ligamento próprio do ovário', 150), 'ligamento-suspensor-do-ovario': ('Ligamento suspensor do ovário', 220), 'ligamento-redondo': ('Ligamento redondo do útero', 420), 'ligamento-cardinal': ('Ligamento cardinal (transverso do colo)', 420), 'ligamento-uterossacro': ('Ligamento uterossacro', 260), 'escavacao-vesicouterina': ('Escavação vesicouterina', 1200),
 'arteria-uterina': ('Artéria uterina', 460), 'veia-uterina': ('Veia uterina', 460), 'veias-iliacas': ('Veias ilíacas comum e interna', 800),
 'fundo-do-utero-m': ('Fundo do útero', 760), 'corpo-do-utero-m': ('Corpo do útero', 760), 'istmo-do-utero-m': ('Istmo do útero', 340), 'colo-do-utero-m': ('Colo do útero', 800), 'cavidade-do-utero': ('Cavidade do útero', 520), 'canal-do-colo': ('Canal do colo do útero', 200), 'ostio-interno': ('Óstio interno do útero', 60), 'ostio-externo': ('Óstio externo do útero', 90),
 'vagina-m': ('Vagina', 1200), 'fornice-da-vagina-m': ('Fórnice da vagina', 760), 'bexiga-m': ('Bexiga urinária', 1200), 'reto-m': ('Reto', 1000),
 'lobos-da-mama': ('Lobos da glândula mamária', 9000), 'ductos-lactiferos': ('Ductos lactíferos', 2600), 'papila-mamaria': ('Papila mamária', 300), 'areola': ('Aréola da mama', 800), 'ligamentos-suspensores-da-mama': ('Ligamentos suspensores da mama', 1500),
 'costelas': (None, 2800), 'cartilagem-costal': (None, 1000), 'esterno': (None, 800), 'clavicula': (None, 416), 'peitoral-maior': ('Peitoral maior', 900)}
NOATLAS = {'osso-do-quadril', 'sacro', 'bexiga', 'reto', 'ureter', 'veias-iliacas', 'costelas', 'cartilagem-costal', 'esterno', 'clavicula', 'peitoral-maior'}
OSSOS = {'osso-do-quadril', 'quadril-direito', 'sacro', 'sacro-m', 'coccix', 'costelas', 'cartilagem-costal', 'esterno', 'clavicula'}
PELVE = ['osso-do-quadril', 'quadril-direito', 'sacro', 'coccix']; UT = ['fundo-do-utero', 'corpo-do-utero', 'istmo-do-utero', 'colo-do-utero', 'corno-do-utero']; TUBA = ['infundibulo-da-tuba', 'fimbrias-da-tuba', 'ampola-da-tuba', 'istmo-da-tuba']; VAG = ['vagina', 'fornice-da-vagina']
LIG = ['ligamento-proprio-do-ovario', 'ligamento-suspensor-do-ovario', 'ligamento-redondo', 'ligamento-cardinal', 'ligamento-uterossacro', 'mesovario']; CORTE = [k for k in N if k.endswith('-m') and k != 'sacro-m'] + ['cavidade-do-utero', 'canal-do-colo', 'ostio-interno', 'ostio-externo']; MAMA = ['lobos-da-mama', 'ductos-lactiferos', 'papila-mamaria', 'areola', 'ligamentos-suspensores-da-mama']; TORAX = ['costelas', 'cartilagem-costal', 'esterno', 'clavicula', 'peitoral-maior']
# conjuntos cuja superfície precisa existir (as cenas de js/views/teoria_pecas.js saem daqui)
CENAS = [PELVE, PELVE + UT + TUBA + VAG + LIG + ['ovario', 'bexiga', 'reto', 'ureter'], UT + VAG, UT + ['bexiga'] + LIG, UT + TUBA + ['ovario'], TUBA, ['ligamento-largo', 'escavacao-vesicouterina', 'mesossalpinge', 'mesovario'], ['mesossalpinge', 'mesovario', *TUBA], ['ureter', 'arteria-uterina', 'veia-uterina', 'veias-iliacas'], VAG, ['reto'], ['bexiga'],
         ['quadril-direito', 'sacro-m', 'coccix'], CORTE, [k for k in CORTE if 'utero' in k or 'colo' in k or 'ostio' in k], MAMA, MAMA[1:], TORAX]

plano = lambda T: (np.abs(T @ EIXO[0] - EIXO[1]) < .02).all(1)  # triângulos na face do corte
def pecas():
    """[(k, lado, V, F)] já nas coordenadas do app."""
    P = ler('v1.2/VH_F_Pelvis.glb'); qd = {s: junta([P[f'{o}_compact_bone_{s}'] for o in ('ilium', 'ischium', 'pubis')]) for s in 'LR'}
    app = {}
    for g in MAN:
        for m, V, I in ler_app(g): app.setdefault(m['k'] + (':' + m['side'] if m.get('side') else ''), []).append((V, I))
    para = registra({'q:E': [qd['L']], 'q:D': [qd['R']], 's': [P['sacrum']]}, {'q:E': app['osso-do-quadril:E'], 'q:D': app['osso-do-quadril:D'], 's': app['sacro']}, ESC, 'pelve')
    if '--med' in sys.argv: registra({'q:E': [qd['L']], 'q:D': [qd['R']], 's': [P['sacrum']]}, {'q:E': app['osso-do-quadril:E'], 'q:D': app['osso-do-quadril:D'], 's': app['sacro']}, None, 'pelve, escala livre'); registra({'q:E': [qd['L']], 'q:D': [qd['R']], 's': [P['sacrum']]}, {'q:E': app['osso-do-quadril:E'], 'q:D': app['osso-do-quadril:D'], 's': app['sacro']}, 1, 'pelve, sem escala')
    o, d = para(np.array([[MED, 0, 0], [MED + 1, 0, 0]])); d = (d - o) / np.linalg.norm(d - o); EIXO[:] = [d, float(o @ d)]  # plano do corte nas coordenadas do app
    U, G, B, I, L, A = (ler(f'v1.2/{f}.glb') for f in ('VH_F_Uterus', 'VH_F_Vagina', 'VH_F_Urinary_Bladder', 'SBU_F_Intestine_Large', 'VH_F_Ligaments_Uterus_Ovaries', 'VH_F_Blood_Vasculature')); O = []
    ut = {'fundo-do-utero': U['fundus_of_uterus'], 'corpo-do-utero': U['body_of_uterus'], 'istmo-do-utero': U['lower_uterine_segment'], 'colo-do-utero': U['cervix']}; vg = {'vagina': G['vagina'], 'fornice-da-vagina': G['cervicovaginal_junction']}; bx = junta([v for k, v in B.items() if 'orifice' not in k and 'trigone' not in k]); bxt = junta([bx, B['trigone_of_urinary_bladder']])
    add = lambda k, l, x: O.append((k, l, para(x[0]), x[1]))
    add('osso-do-quadril', 'E', qd['L']); add('quadril-direito', 'D', qd['R']); add('sacro', '', P['sacrum']); add('coccix', '', P['coccyx']); add('sacro-m', '', metade({'s': P['sacrum']}, MED)['s'])
    for k, x in {**ut, **vg}.items(): add(k, '', x)
    for c in cascas(*U['cornua']): add('corno-do-utero', 'E' if c[0][:, 0].mean() > MED else 'D', c)
    add('bexiga', '', bxt); add('reto', '', I['rectum'])
    for s, l, nome in (('L', 'E', 'left'), ('R', 'D', 'right')):
        T = ler(f'v1.2/VH_F_Fallopian_Tube_{s}.glb'); add('ovario', l, ler(f'v1.2/VH_F_Ovary_{s}.glb')[nome + '_ovary']); add('infundibulo-da-tuba', l, T['uterine_tube_infundibulum_' + s]); add('fimbrias-da-tuba', l, T['fibria_of_uterine_tube_' + s]); add('ampola-da-tuba', l, T['ampulla_of_uterine_tube_' + s]); add('istmo-da-tuba', l, T['isthmus_of_fallopian_tube_' + s])
        V, F = ler(f'v1.2/VH_F_Ureter_{s}.glb')[nome + '_ureter']; m = trimesh.intersections.slice_mesh_plane(trimesh.Trimesh(V, F, process=False), (0, -1, 0), (0, 165, 0)); add('ureter', l, (np.asarray(m.vertices), np.asarray(m.faces, np.int64)))  # só a parte da pelve
        for k, q in (('mesossalpinge', f'mesosalpinx_{s}'), ('mesovario', f'mesovarium_{s}'), ('ligamento-proprio-do-ovario', f'ovarian_ligament_{s}'), ('ligamento-suspensor-do-ovario', f'suspensory_ligament_of_ovary_{s}'), ('ligamento-cardinal', f'{nome}_cardinal_ligament_of_uterus'), ('ligamento-uterossacro', f'{nome}_uterosacral_ligament'), ('ligamento-redondo', f'{nome}_round_ligament_of_uterus')):
            c = L[q]; lr = 'E' if c[0][:, 0].mean() > MED else 'D'
            if lr != l: print('  lado corrigido:', q, '→', lr)
            add(k, lr, c)
        add('arteria-uterina', l, A[nome + '_uterine_artery']); add('veia-uterina', l, A[nome + '_uterine_vein']); add('veias-iliacas', l, junta([A[nome + '_common_iliac_vein'], A['internal_iliac_vein_' + s]]))
    add('ligamento-largo', '', L['broad_ligament']); add('escavacao-vesicouterina', '', L['uterovesical_pouch'])
    # metade direita: a parede de dentro do fundo e do corpo é a cavidade; a do colo, o canal
    H = metade({**ut, 'colo-do-utero': junta([ut['colo-do-utero'], U['external_cervical_os'], U['internal_cervical_os']])}, MED); dentro = {}
    corta = lambda x: (lambda m: (np.asarray(m.vertices), np.asarray(m.faces, np.int64)))(trimesh.intersections.slice_mesh_plane(trimesh.Trimesh(*x, process=False), (-1, 0, 0), (MED, 0, 0)))
    dentro['cavidade-do-utero'] = junta([corta(cascas(*ut[k])[1]) for k in ('fundo-do-utero', 'corpo-do-utero')]); dentro['canal-do-colo'] = corta(cascas(*ut['colo-do-utero'])[1]); dentro['ostio-interno'] = corta(U['internal_cervical_os']); dentro['ostio-externo'] = corta(U['external_cervical_os'])
    T = cKDTree(np.concatenate([v[f].mean(1) for v, f in dentro.values()])); H['fundo-do-utero'] = junta([H['fundo-do-utero'], next(c for c in cascas(*U['cornua']) if c[0][:, 0].mean() < MED)])
    for k, (V, F) in H.items(): d, _ = T.query(V[F].mean(1)); add(k + '-m', 'D', (V, F[d > .02]))  # sem repetir a parede de dentro
    for k, x in dentro.items(): add(k, 'D', x)
    for k, x in metade(vg, MED).items(): add(k + '-m', 'D', x)
    add('bexiga-m', 'D', metade({'b': bxt}, MED, True)['b']); add('reto-m', 'D', metade({'r': I['rectum']}, MED)['r'])
    # mama esquerda, sobre o tórax do app
    K = ler('v1.3/VHF_extraction_landmarks/VH_F_mammary_gland_L_landmarks.glb'); M = ler('v1.3/VH_F_mammary_gland_L.glb'); cost = lambda k: app[k + ':E']
    para = registra({'costelas': [K['ribs']], 'cartilagens': [K['costal_cartilage']], 'esterno': [K['manubrium'], K['sternum'], K['xiphoid_process']]}, {'costelas': cost('costelas'), 'cartilagens': cost('cartilagem-costal'), 'esterno': app['esterno']}, None, 'tórax (mama)')
    add('lobos-da-mama', 'E', M['mammary_lobes_L']); add('ductos-lactiferos', 'E', junta([M['main_lactiferous_ducts_L'], M['main_lactiferous_sinuses_L']])); add('papila-mamaria', 'E', M['nipple_L']); add('areola', 'E', junta([M['areola_L'], M['areolar_tubercles_L']])); add('ligamentos-suspensores-da-mama', 'E', M['suspensory_ligaments_L'])
    for k in TORAX:
        Q = app['esterno'] if k == 'esterno' else cost(k)
        for q in Q if k == 'peitoral-maior' else [junta(Q)]: O.append((k, '' if k == 'esterno' else 'E', *q))  # as partes do peitoral soltas: soldadas, a emenda fica escura
    return O

def main():
    L = pecas()
    if '--med' in sys.argv: return
    fj = f'{R}/data/giro.json'; J = json.load(open(fj)); NA = {x['k']: x['n'] for i in 'mov' for x in J[i]['p']}; P = np.concatenate([V[F] for _, _, V, F in L]); dono = np.concatenate([np.full(len(F), j) for j, (_, _, _, F) in enumerate(L)]); ve = np.zeros(len(P), bool)
    srv = subprocess.Popen(['python3', '-m', 'http.server', '9212'], cwd=R, stdout=-3, stderr=-3); time.sleep(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_context(viewport={'width': 1000, 'height': 1000}, service_workers='block').new_page(); g.goto('http://localhost:9212/#configuracoes'); g.wait_for_timeout(800)
            for q in CENAS:
                ix = np.flatnonzero(np.isin(dono, [j for j, x in enumerate(L) if x[0] in q])); T = P[ix]; lo, hi = T.reshape(-1, 3).min(0), T.reshape(-1, 3).max(0); T.astype('<f4').tofile(f'{R}/__tri.bin'); v = np.frombuffer(g.evaluate(VIS, dict(n=len(T), c=[float(x) for x in (lo + hi) / 2], r=float(max(hi - lo) / 2 * 1.05))).encode(), np.uint8) == 49; os.remove(f'{R}/__tri.bin'); ve[ix[v]] = True
            b.close()
        ve |= np.isin(dono, [j for j, x in enumerate(L) if x[0].endswith('-m')]) & plano(P)  # a face do corte fica inteira: os triângulos finos dela não ocupam um pixel
    finally: srv.terminate()
    PV, PF, meta = [], [], []
    for j, (k, l, V, I) in enumerate(L):
        T = V[I][ve[dono == j]]
        if len(T) < 12: print('some:', k, l, len(T)); continue
        # a face do corte já nasce com poucos triângulos e não entra na redução (solta da casca, ela sumiria); fica com aresta viva
        pl = plano(T) if k.endswith('-m') else np.zeros(len(T), bool); solda = lambda T: limpa(T.reshape(-1, 3), np.arange(len(T) * 3).reshape(-1, 3)); Vv, Ff = solda(T[~pl]); alvo = N[k][1] - pl.sum()
        for agg in (3, 4, 5, 6, 7, 8, 9):  # do mais cuidadoso ao mais bruto, até chegar ao alvo
            if len(Ff) <= alvo * 1.04: break
            Vv, Ff = fast_simplification.simplify(Vv.astype(np.float32), Ff.astype(np.int32), target_reduction=1 - alvo / len(Ff), agg=agg); Vv, Ff = limpa(np.asarray(Vv, float), np.asarray(Ff, np.int64))
        if pl.any(): Vv, Ff = junta([(Vv, Ff), solda(T[pl])])
        # dobras em que os dois triângulos coincidem (normal nula, mancha preta na tela): saem os dois
        for _ in range(4):
            _, iv, n = np.unique(np.sort(Ff, 1), axis=0, return_inverse=True, return_counts=True); Ff = Ff[n[iv.ravel()] == 1]; w = np.zeros_like(Vv); q = np.cross(Vv[Ff[:, 1]] - Vv[Ff[:, 0]], Vv[Ff[:, 2]] - Vv[Ff[:, 0]]); [np.add.at(w, Ff[:, z], q) for z in range(3)]; ruim = np.linalg.norm(w, axis=1) < 1e-3 * np.bincount(Ff.ravel(), np.repeat(np.linalg.norm(q, axis=1), 3), len(Vv)); Ff = Ff[~ruim[Ff].any(1)]
        us, Ff = np.unique(Ff, return_inverse=True); Vv = Vv[us]; Ff = Ff.reshape(-1, 3)
        a, bb, c = T[:, 0], T[:, 1], T[:, 2]; Nn = np.cross(bb - a, c - a); ar = np.linalg.norm(Nn, axis=1); area = float(ar.sum() / 2); d = Nn.sum(0)[[0, 2]]; S = T.reshape(-1, 3); mc = S.mean(0); corte = k in CORTE or k == 'sacro-m'
        if corte: d = np.array([1., 0]); S = S[S[:, 0] > S[:, 0].max() - .3] if k != 'cavidade-do-utero' else S; mc = np.median(S, 0)  # a metade se lê pela face do corte
        elif k in ('ductos-lactiferos', 'ligamentos-suspensores-da-mama'): S = S[S[:, 1] > np.percentile(S[:, 1], 75)]; mc = np.median(S, 0); d = np.array([.55, .83])  # o nome vai a um ducto livre, não ao ponto em que eles somem sob a aréola
        elif np.hypot(*d) < area * .25: d = mc[[0, 2]] - [0, 90] if abs(mc[0]) > 25 else np.array([0, 1.])
        y0 = float(np.degrees(np.arctan2(d[0], d[1]))); dr = np.array([np.sin(np.radians(y0)), 0, np.cos(np.radians(y0))]); rx = np.array([dr[2], 0, -dr[0]]); of = np.hypot((S - mc) @ rx, S[:, 1] - mc[1]); px = S[of <= np.percentile(of, 10)]; pt = px[np.argmax(px @ dr)]
        # a: o giro só dá nome a peça com mais de 8 cm² (js/giro.js); aqui o que se estuda é menor que isso
        if pl.any(): pt = T[pl][np.argmax(ar[pl])].mean(0)  # no meio do maior triângulo da face do corte: nunca na borda nem na luz
        S = T.reshape(-1, 3); x = dict(k=k, n=N[k][0] or NA[k], g='', l=l, o=int(k in OSSOS), t=len(Ff), v=len(Vv), y0=round(y0), pt=[round(float(z), 1) for z in pt], a=max(9, round(area / 100)), cx=[round(float(z)) for z in (*S.min(0), *S.max(0))], oc=1)
        if k not in NOATLAS: x['na'] = 1
        if k == 'ovario': x.update(li=1, pt=[(x['cx'][i] + x['cx'][i + 3]) / 2 for i in range(3)])  # vê-se de qualquer lado: o nome vale também na vista de trás
        meta.append(x); PV.append(Vv); PF.append(Ff)
    tam = empacota('g', meta, PV, PF, J); print('g', 'peças', len(meta), 'triângulos', sum(x['t'] for x in meta), tam // 1024, 'KB')
    json.dump(J, open(fj, 'w'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__': main()
