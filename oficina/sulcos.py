"""Sulcos do cérebro tirados do próprio modelo BodyParts3D.

No BodyParts3D cada giro é uma malha fechada; dois giros vizinhos se encostam ao longo do sulco que os separa
(as paredes do sulco). A linha do sulco que se vê na superfície é a borda de fora dessa faixa de contato.
Como achamos:
  1. fechamos o hemisfério (voxels de 0,8 mm + fechamento morfológico de 4 mm, que "tampa" os sulcos): a casca
     desse volume é a superfície externa do cérebro com as fendas tapadas;
  2. cada ponto da casca recebe o giro mais próximo (o "território" de cada giro na superfície);
  3. o sulco entre os giros A e B é a fronteira entre os territórios A e B na casca: uma linha fina, ordenada pelo
     caminho mais longo da árvore geradora mínima, suavizada e reamostrada a cada 1,5 mm.
  Sulco circular da ínsula (escondido pelos opérculos): borda da própria malha da ínsula onde ela encosta nos opérculos.
Nada é desenhado à mão: se dois giros do modelo não se tocam, o sulco não sai. Sulcos dentro de uma malha
única (calcarino, dentro do lobo occipital; olfatório, nos giros orbitais) não podem ser tirados e ficam
listados em 'faltam'.
Também grava âncoras para os rótulos dos giros (ponto exposto perto do centro de cada giro).
Saída: data/encefalo.json (chaves 'sulcos' [com 'separa', normal 'nrm' no meio e 'pts'], 'rotulos' {id: [x,y,z,nx,ny,nz]}, 'faltam';
o resto do arquivo é preservado, ver oficina/encefalo_conteudo.py).
Rodar: python3 oficina/sulcos.py   (gera oficina/sulcos_conf.png para conferência)
"""
import json, os, sys, numpy as np, trimesh
from scipy import ndimage
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import minimum_spanning_tree, shortest_path
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
D = '/home/claude/kevin-mattheus-moerman/bodyparts3d/assets/BodyParts3D_data/stl/'
MAN = json.load(open(f'{R}/atlas/manifest.json'))['groups']['neuro']['meshes']
PITCH = 0.8
_c = {}

def ld_id(i):
    """Malha original (resolução total). Ids terminados em D/E são metades de uma malha mediana (oficina/neuro_hd.py)."""
    if i not in _c:
        src, sd = (i[:-1], i[-1]) if i[-1] in 'DE' and not os.path.exists(D + i + '.stl') else (i, None)
        t = trimesh.load(D + src + '.stl')
        if sd:
            cs = [c for c in t.split(only_watertight=False) if (c.centroid[0] < 0) == (sd == 'D')]; t = trimesh.util.concatenate(cs)
        V = np.asarray(t.vertices); V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1)
        _c[i] = trimesh.Trimesh(V, t.faces, process=True)
    return _c[i]
def ids(k, side): return [m['id'] for m in MAN if m['k'] == k and m['side'] in (side, '')]
def lado(P, side): return P[:, 0] < 1 if side == 'D' else P[:, 0] > -1   # direito: x < 0
def amostra(k, side, dens=4.0):
    pts = []
    for i in ids(k, side):
        t = ld_id(i); n = int(t.area * dens); p, _ = trimesh.sample.sample_surface_even(t, n) if n < 4000 else trimesh.sample.sample_surface(t, n)
        pts.append(np.asarray(p))
    P = np.vstack(pts); return P[lado(P, side)]
def vertices(k, side):
    P = np.vstack([ld_id(i).vertices for i in ids(k, side)]); return P[lado(P, side)]

GIROS = ['giro-frontal-superior', 'giro-frontal-medio', 'giro-frontal-inferior', 'giro-pre-central', 'giro-pos-central', 'lobulo-parietal-superior',
         'giro-supramarginal', 'giro-angular', 'lobo-occipital', 'giro-temporal-superior', 'giro-temporal-medio', 'giro-temporal-inferior',
         'giro-fusiforme', 'giro-para-hipocampal', 'giro-do-cingulo', 'insula', 'giros-orbitais']

# (id, nome, [(A, [B...]), ...], face, opções)
SULCOS = [
    ('sulco-central', 'Sulco central (de Rolando)', [('giro-pre-central', ['giro-pos-central'])], 'superolateral', {}),
    ('sulco-pre-central', 'Sulco pré-central', [('giro-pre-central', ['giro-frontal-superior', 'giro-frontal-medio', 'giro-frontal-inferior'])], 'superolateral', {'lat': True}),
    ('sulco-frontal-superior', 'Sulco frontal superior', [('giro-frontal-superior', ['giro-frontal-medio'])], 'superolateral', {'lat': True}),
    ('sulco-frontal-inferior', 'Sulco frontal inferior', [('giro-frontal-medio', ['giro-frontal-inferior'])], 'superolateral', {'lat': True}),
    ('sulco-pos-central', 'Sulco pós-central', [('giro-pos-central', ['lobulo-parietal-superior', 'giro-supramarginal'])], 'superolateral', {'lat': True}),
    ('sulco-intraparietal', 'Sulco intraparietal', [('lobulo-parietal-superior', ['giro-supramarginal', 'giro-angular'])], 'superolateral', {'lat': True}),
    ('sulco-lateral', 'Sulco lateral (de Sylvius)', [('giro-temporal-superior', ['giro-frontal-inferior', 'giro-pre-central', 'giro-pos-central', 'giro-supramarginal'])], 'superolateral', {'lat': True}),
    ('sulco-temporal-superior', 'Sulco temporal superior', [('giro-temporal-superior', ['giro-temporal-medio'])], 'superolateral', {'lat': True}),
    ('sulco-temporal-inferior', 'Sulco temporal inferior', [('giro-temporal-medio', ['giro-temporal-inferior'])], 'superolateral', {'lat': True}),
    ('sulco-do-cingulo', 'Sulco do cíngulo', [('giro-do-cingulo', ['giro-frontal-superior', 'giro-pre-central', 'giro-pos-central'])], 'medial', {}),
    ('sulco-subparietal', 'Sulco subparietal', [('giro-do-cingulo', ['lobulo-parietal-superior'])], 'medial', {}),
    ('sulco-do-corpo-caloso', 'Sulco do corpo caloso', [('giro-do-cingulo', ['corpo-caloso'])], 'medial', {}),
    ('sulco-parieto-occipital', 'Sulco parieto-occipital', [('lobulo-parietal-superior', ['lobo-occipital'])], 'medial', {'medial': 14}),
    ('sulco-colateral', 'Sulco colateral', [('giro-para-hipocampal', ['giro-fusiforme'])], 'inferior', {'inf': True}),
    ('sulco-occipitotemporal', 'Sulco occipitotemporal', [('giro-fusiforme', ['giro-temporal-inferior'])], 'inferior', {}),
    ('sulco-circular-da-insula', 'Sulco circular da ínsula', [('insula', ['giro-frontal-inferior', 'giro-pre-central', 'giro-pos-central', 'giro-supramarginal', 'giro-temporal-superior'])], 'profundo', {'fundo': True}),
]
FALTAM = {
    'sulco-calcarino': 'fica dentro do lobo occipital, que no modelo é uma malha única (sem cúneo e giro lingual separados)',
    'sulco-olfatorio': 'fica dentro da malha única dos giros orbitais e giro reto',
    'sulcos-orbitais': 'idem: giros orbitais numa malha só',
    'sulco-paracentral': 'o lóbulo paracentral não é separado no modelo (faz parte dos giros pré e pós-central na face medial)',
    'sulco-rinal': 'o úncus e a parte anterior do giro para-hipocampal não são separados do resto',
}

def casca(side):
    """Volume do hemisfério fechado; devolve pontos da casca (superfície), suas normais para fora e o giro dono de cada um."""
    lab, P = [], []
    for i, k in enumerate(GIROS + ['corpo-caloso']):
        q = amostra(k, side, 3.0); P.append(q); lab.append(np.full(len(q), i))
    P = np.vstack(P); lab = np.concatenate(lab)
    W = amostra('substancia-branca', side, 1.5)
    allp = np.vstack([P, W]); lo = allp.min(0) - 8; n = np.ceil((allp.max(0) + 8 - lo) / PITCH).astype(int)
    G = np.zeros(n, bool); G[tuple(np.floor((allp - lo) / PITCH).astype(int).T)] = True
    G = ndimage.binary_dilation(G, iterations=1); G = ndimage.binary_fill_holes(G)
    r = int(round(4 / PITCH)); zz, yy, xx = np.mgrid[-r:r + 1, -r:r + 1, -r:r + 1]; ball = xx ** 2 + yy ** 2 + zz ** 2 <= r * r
    C = ndimage.binary_closing(np.pad(G, r + 2), structure=ball)[r + 2:-r - 2, r + 2:-r - 2, r + 2:-r - 2]
    C = ndimage.binary_fill_holes(C)
    Sv = C & ~ndimage.binary_erosion(C)
    ijk = np.argwhere(Sv); X = lo + (ijk + .5) * PITCH
    g = np.gradient(ndimage.gaussian_filter(C.astype(float), 1.5)); Nn = -np.stack([g[i][tuple(ijk.T)] for i in range(3)], 1)
    Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9
    d, j = cKDTree(P).query(X); L = lab[j]; L[d > 7] = -1
    idx = -np.ones(C.shape, int); idx[tuple(ijk.T)] = np.arange(len(ijk))
    return X, Nn, L, idx, ijk

def fronteira(cs, A, Bs, normal=None):
    X, Nn, L, idx, ijk = cs; ia = GIROS.index(A) if A in GIROS else len(GIROS)
    ib = [GIROS.index(b) if b in GIROS else len(GIROS) for b in Bs]
    sel = np.where(L == ia)[0]; out = []
    off = [(a, b, c) for a in (-1, 0, 1) for b in (-1, 0, 1) for c in (-1, 0, 1) if (a, b, c) != (0, 0, 0)]
    sh = np.array(idx.shape)
    for o in off:
        q = ijk[sel] + o; ok = np.all((q >= 0) & (q < sh), 1); q = q[ok]; s0 = sel[ok]
        nb = idx[tuple(q.T)]; m = nb >= 0; s0, nb = s0[m], nb[m]
        m = np.isin(L[nb], ib); out.append((X[s0[m]] + X[nb[m]]) / 2 + .0 * Nn[s0[m]])
    P = np.vstack(out) if out else np.zeros((0, 3))
    if normal is not None and len(P):
        _, j = cKDTree(X).query(P); P = P[normal(Nn[j], P)]
    return np.unique(np.round(P, 2), axis=0)

def borda_insula(side):
    I = amostra('insula', side, 5.0); out = []
    for B in ['giro-frontal-inferior', 'giro-pre-central', 'giro-pos-central', 'giro-supramarginal', 'giro-temporal-superior', 'giros-orbitais']:
        d, _ = cKDTree(amostra(B, side, 4.0)).query(I); out.append(I[d < 2.0])
    P = np.vstack(out)
    if len(P) < 20: return None
    c = P.mean(0); U = np.linalg.svd(P - c)[2]; a = np.arctan2((P - c) @ U[1], (P - c) @ U[0])
    bins = np.linspace(-np.pi, np.pi, 73); Lp = []
    for i in range(72):
        q = P[(a >= bins[i]) & (a < bins[i + 1])]
        if len(q): Lp.append(q.mean(0))
    L = np.array(Lp); L = np.vstack([L, L[:1]])
    return L

def linha(P, eps=3.0, minpts=6):
    """Caminho mais longo da árvore geradora mínima: a linha principal do sulco."""
    if len(P) < minpts: return None
    T = cKDTree(P); pares = T.query_pairs(eps, output_type='ndarray')
    par = np.arange(len(P))
    def f(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for a, b in pares:
        ra, rb = f(a), f(b)
        if ra != rb: par[ra] = rb
    roots = np.array([f(i) for i in range(len(P))]); u, cnt = np.unique(roots, return_counts=True)
    keep = np.isin(roots, u[cnt >= minpts]); P = P[keep]
    if len(P) < minpts: return None
    if len(P) > 1500: P = P[np.random.default_rng(0).choice(len(P), 1500, replace=False)]
    from scipy.spatial.distance import cdist
    W = cdist(P, P); M = minimum_spanning_tree(W)
    d0 = shortest_path(M, directed=False, indices=0); a = int(np.argmax(d0))
    da, pred = shortest_path(M, directed=False, indices=a, return_predecessors=True); b = int(np.argmax(da))
    path = [b]
    while path[-1] != a: path.append(pred[path[-1]])
    L = P[path]
    # suaviza (média móvel larga) e reamostra a cada 1,5 mm
    for _ in range(3):
        Lp = np.pad(L, ((3, 3), (0, 0)), mode='edge'); L = np.stack([Lp[i:i + len(L)] for i in range(7)]).mean(0)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
    if s[-1] < 8: return None
    t = np.arange(0, s[-1], 1.5); L = np.stack([np.interp(t, s, L[:, i]) for i in range(3)], 1)
    return L

def main():
    out = {'sulcos': [], 'rotulos': {}, 'faltam': FALTAM}
    for side in ('D', 'E'):
        cs = casca(side); X, Nn = cs[0], cs[1]; tree = cKDTree(X)
        prof = lambda V: tree.query(V)[0]
        medial = (lambda n, P: n[:, 0] > .45) if side == 'D' else (lambda n, P: n[:, 0] < -.45)
        lateral = (lambda n, P: n[:, 0] < .45) if side == 'D' else (lambda n, P: n[:, 0] > -.45)   # só a face convexa: o trecho da face medial não é sulco pré/pós-central
        basal = lambda n, P: n[:, 1] < -.35   # só a face inferior (o contato entre malhas também dá a volta pelo polo e pelo lado de dentro)
        for sid, nome, pares, face, op in SULCOS:
            if op.get('fundo'):
                L = borda_insula(side)
            else:
                flt = medial if op.get('medial') else lateral if op.get('lat') else basal if op.get('inf') else None
                P = np.vstack([fronteira(cs, A, Bs, flt) for A, Bs in pares])
                L = linha(P)
                if L is not None:  # fica 0,4 mm para fora da casca
                    _, j = tree.query(L); L = L + Nn[j] * .4
            if L is None: print('sem linha', side, sid); continue
            _, j = tree.query(L[len(L) // 2]); nrm = Nn[j] if not op.get('fundo') else np.zeros(3)
            sep = sorted({k for A, Bs in pares for k in [A] + Bs})
            out['sulcos'].append(dict(id=sid, n=nome, lado=side, face=face, separa=[A for A, _ in pares][:1] + [b for _, Bs in pares for b in Bs],
                                      nrm=np.round(nrm, 2).tolist(), pts=np.round(L, 1).tolist()))
            print(side, sid, '->', len(L), 'nós', round(float(np.linalg.norm(np.diff(L, axis=0), axis=1).sum())), 'mm')
        # âncoras de rótulo. O ponto tem de ficar numa parte exposta do giro e voltada para quem olha: um giro que aparece nas
        # faces convexa e medial (frontal superior, pré/pós-central, lobo occipital, lóbulo parietal superior, giros orbitais)
        # recebe uma âncora na face convexa/inferior (chave 'id') e outra na face medial (chave 'id:lado', que o app só mostra
        # com os hemisférios afastados ou cortados). O ponto é o mais "interior" do trecho exposto (longe dos outros giros).
        todos = {}
        for m in MAN:
            if m['side'] not in (side, '') or not (m['k'] in GIROS or m['k'] == 'corpo-caloso'): continue
            if m['side'] == '' and m['k'] != 'giros-orbitais': continue
            V = vertices(m['k'], side) if m['side'] == '' else ld_id(m['id']).vertices
            V = V[prof(V) < 1.2]
            if len(V): todos[m['id']] = (m, V)
        outros = {i: cKDTree(np.vstack([v for j, (_, v) in todos.items() if j != i and todos[j][0]['k'] != todos[i][0]['k']])) for i in todos}
        for i, (m, V) in todos.items():
            _, jj = tree.query(V); NV = Nn[jj]
            med = NV[:, 0] > .45 if side == 'D' else NV[:, 0] < -.45
            ins = m['k'] == 'insula'
            grupos = []
            if ins:
                # a ínsula fica sob os opérculos: âncora na face de fora da própria malha (aparece com o córtex translúcido ou sem opérculos)
                T = ld_id(i); VN = np.asarray(T.vertex_normals); c = np.asarray(T.vertices).mean(0)
                lat = -1 if side == 'D' else 1
                ok = VN[:, 0] * lat > .5
                Q = np.asarray(T.vertices)[ok]; QN = VN[ok]
                k = np.argmin(np.linalg.norm(Q - c, axis=1)); p = Q[k]; n = QN[k]
                grupos.append(('', p, n))
            else:
                n_tot = len(V); so_medial = m['k'] in ('giro-do-cingulo', 'giro-para-hipocampal')
                com_medial = m['k'] in ('giro-frontal-superior', 'giro-pre-central', 'giro-pos-central', 'lobulo-parietal-superior', 'lobo-occipital', 'giros-orbitais')
                if so_medial: tipos = [('', med)]
                else:
                    tipos = [('', ~med)] + ([('m', med)] if com_medial and med.sum() >= max(250, .15 * n_tot) else [])
                    if (~med).sum() < .4 * n_tot: tipos = [('', med)]
                for nome, msk in tipos:
                    Q = V[msk]; QN = NV[msk]
                    if not len(Q): continue
                    c = Q.mean(0); d, _ = outros[i].query(Q)
                    pref = np.array([1. if nome == 'm' or so_medial else -1., 0, 0]) * (1 if side == 'D' else -1)
                    if m['k'] in ('giro-fusiforme', 'giros-orbitais') and nome == '': pref = np.array([0, -1., 0])
                    sc = np.minimum(d, 6) - .12 * np.linalg.norm(Q - c, axis=1) + 5 * (QN @ pref)   # longe das bordas, perto do centro e voltado para a vista natural do giro
                    k = int(np.argmax(sc)); grupos.append((nome, Q[k], QN[k]))
            for nome, p, n in grupos:
                key = m['id'] if m['side'] else m['id'] + ':' + side
                if nome == 'm' and len(grupos) > 1: key = m['id'] + ':' + side
                if nome == '' and not m['side']: key = m['id'] + ':' + side
                out['rotulos'][key] = [round(float(x), 1) for x in p] + [round(float(x), 2) for x in n]
    fn = os.environ.get('SULCOS_OUT') or f'{R}/data/encefalo.json'
    cur = json.load(open(fn)) if os.path.exists(fn) else {}
    cur.update(out)
    json.dump(cur, open(fn, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(out['sulcos']), 'sulcos;', len(out['rotulos']), 'rótulos')

if __name__ == '__main__':
    main()
