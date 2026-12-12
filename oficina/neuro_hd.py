"""Refaz só o pacote 'neuro' do Atlas 3D em resolução maior (encéfalo para estudo de giros, sulcos e cortes).

Mesma conversão de oficina/build3d.py (eixos x=X, y=Z, z=-Y; posições u16 no bbox do pacote), mas:
  * orçamento de faces por categoria (função alvo): o córtex fica com quase metade da resolução original;
  * estruturas medianas que no BodyParts3D são duas metades soltas (cerebelo, tronco encefálico, substância branca,
    giros orbitais, hipotálamo...) viram duas malhas, direita (id+'D') e esquerda (id+'E'), para os hemisférios
    poderem ser mostrados e afastados separadamente. As que cruzam a linha mediana numa peça só (corpo caloso,
    comissuras, III e IV ventrículos, pineal) continuam medianas.
Grava atlas/neuro.txt (base64) e atualiza o grupo 'neuro' de atlas/manifest.json.
Rodar: python3 oficina/neuro_hd.py   (depois: oficina/sulcos.py, oficina/encefalo_conteudo.py, oficina/construir_pwa.py)
"""
import os, sys, json, struct, base64, numpy as np, trimesh, fast_simplification
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build3d import nfaces, D, GROUP
from bp3d_map import translate

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
# O BodyParts3D trocou o lado destas duas malhas: 'Brachium of right/left superior colliculus' têm o centroide no lado oposto
# (FMA73461 'direito' em x = +8 mm, FMA73462 'esquerdo' em x = -9 mm; x negativo = direito). A geometria manda.
SIDE_FIX = {'FMA73461': 'E', 'FMA73462': 'D'}
CORTEX = ('giro-', 'giros-', 'lobulo-', 'lobo-', 'insula')

def alvo(m, o):
    """Faces por malha: córtex com quase metade da resolução original (giros e sulcos bem definidos); o resto mais leve."""
    k = m['k']
    if k.startswith(CORTEX): f, cap = .45, 15000
    elif k == 'cerebelo': f, cap = 1, 40000
    elif k == 'substancia-branca': f, cap = 1, 30000
    elif k in ('corpo-caloso', 'ventriculos'): f, cap = .2, 16000
    elif k in ('ponte', 'bulbo', 'mesencefalo'): f, cap = .2, 14000
    elif k in ('bulbo-do-olho', 'orelha', 'nervo-optico'): f, cap = .3, 8000
    else: f, cap = .22, 6000
    return int(min(o, max(240, min(cap, f * o))))

def carrega(src):
    t = trimesh.load(D + src + '.stl', process=True)
    return np.asarray(t.vertices, dtype=np.float64), np.asarray(t.faces, dtype=np.int64)

def metades(src):
    """Componentes conexas separadas por lado (x do BodyParts3D: negativo = direita). None se não for bilateral."""
    V, F = carrega(src); t = trimesh.Trimesh(V, F, process=False)
    comps = t.split(only_watertight=False)
    if len(comps) < 2: return None
    lados = {'D': [], 'E': []}
    for c in comps: lados['D' if c.centroid[0] < 0 else 'E'].append(c)
    if min(sum(len(c.faces) for c in L) for L in lados.values()) < .2 * len(F): return None
    return {s: trimesh.util.concatenate(L) for s, L in lados.items()}

def work(a):
    mid, src, side, target = a
    if mid != src:
        t = metades(src)[side]; v, f = np.asarray(t.vertices), np.asarray(t.faces)
    else:
        v, f = carrega(src)
    if target < len(f):
        v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=1 - target / len(f))
    mm = trimesh.Trimesh(v, f, process=True); mm.remove_unreferenced_vertices()
    V = np.asarray(mm.vertices, dtype=np.float64); F = np.asarray(mm.faces, dtype=np.int64)
    return mid, np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1), F

def itens():
    rows = [l.rstrip('\n').split('\t') for l in open('/home/claude/bp3d_index.tsv')]
    out = []
    for k, n, s in rows:
        r = translate(n)
        if not r or isinstance(r, str) or GROUP(r[2]) != 'neuro': continue
        m = dict(id=k, n=r[0], k=r[1], s=r[2], r=r[3], side=SIDE_FIX.get(k, r[4])); of = nfaces(k)
        if m['side'] == '' and m['s'] == 'ner':
            h = metades(k)
            if h:
                for sd in ('D', 'E'):
                    out.append((dict(m, id=k + sd, side=sd), k, int(alvo(m, of) * len(h[sd].faces) / of) + 1))
                continue
        out.append((m, k, alvo(m, of)))
    return out

def main():
    man = json.load(open(f'{R}/atlas/manifest.json'))
    its = itens(); print(len(its), 'malhas; faces alvo', sum(t for _, _, t in its))
    with Pool(8) as p:
        res = p.map(work, [(m['id'], src, m['side'], t) for m, src, t in its])
    allv = np.concatenate([r[1] for r in res]); mn = allv.min(0); ext = allv.max(0) - mn
    buf = bytearray(b'CRP1' + struct.pack('<I', len(res)) + struct.pack('<3f', *mn) + struct.pack('<3f', *ext))
    totf = 0; metas = []
    for (m, _, _), (mid, V, F) in zip(its, res):
        assert mid == m['id']
        q = np.clip(np.round((V - mn) / ext * 65535), 0, 65535).astype('<u2')
        idx32 = len(V) > 65535; idx = F.reshape(-1).astype('<u4' if idx32 else '<u2')
        buf += struct.pack('<IIB3x', len(V), len(idx), 1 if idx32 else 0) + q.tobytes()
        while len(buf) % 4: buf += b'\0'
        buf += idx.tobytes()
        while len(buf) % 4: buf += b'\0'
        metas.append(dict(m, c=[round(float(x), 1) for x in V.mean(0)])); totf += len(F)
    b64 = base64.b64encode(bytes(buf))
    open(f'{R}/atlas/neuro.txt', 'wb').write(b64)
    man['groups']['neuro'] = dict(file='atlas/neuro.txt', bytes=len(buf), faces=totf, meshes=metas, b64=len(b64))
    json.dump(man, open(f'{R}/atlas/manifest.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('neuro', len(metas), totf, 'faces', round(len(buf) / 1e6, 2), 'MB', round(len(b64) / 1e6, 2), 'MB b64')

if __name__ == '__main__':
    main()
