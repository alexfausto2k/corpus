"""Anatomia seccional: corta as malhas do Atlas 3D (BodyParts3D) em planos transversais e gera data/cortes.json.

Cada corte: {id, n, nivel, vb (viewBox SVG), s: [{k, n, c (cor), d (path SVG), l: [x, y] ponto para o rótulo, a (área mm²)}]}
Convenção radiológica: visto de baixo (dos pés), anterior em cima, lado DIREITO do paciente à ESQUERDA da tela.
Coordenadas do app: x = esquerda do corpo, y = cima, z = frente  →  tela: X = x, Y = -z.
Rodar: python3 oficina/cortes.py   (gera também oficina/cortes_*.png para conferência)
"""
import json, os, sys, numpy as np
from matplotlib.path import Path as MPath
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas_io
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
G = {g: atlas_io.load(g) for g in ('esqueleto', 'musculos', 'neuro', 'visceras')}
ALL = {k: v for g in G.values() for k, v in g.items()}

VEIA = ('veia', 'seio coron', 'cava', 'porta')
def cor(m):
    s, n = m['s'], m['n'].lower()
    if s == 'esq': return '#e9dfc7'
    if s == 'art': return '#b9d4dc'
    if s == 'mus': return '#c0685c'
    if s in ('ner', 'sen'): return '#f2d37a'
    if s == 'car':
        if any(w in n for w in VEIA): return '#4a78bd'
        if 'coração' in n or 'papilar' in n or 'valva' in n: return '#a8483f'
        return '#d2342b'
    return {'res': '#e7a3a8', 'dig': '#d9a066', 'uri': '#d3c34a', 'gen': '#c98fc4', 'end': '#7fbf6a', 'lin': '#9a7fd1'}.get(s, '#bbbbbb')

def loops(V, F, y0):
    d = V[:, 1] - y0
    s = d[F] > 0
    cross = s.any(1) & ~s.all(1)
    T = F[cross]
    segs = []
    pts = {}
    for t in T:
        e = []
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            if (d[a] > 0) != (d[b] > 0):
                k = (min(a, b), max(a, b))
                if k not in pts:
                    w = d[a] / (d[a] - d[b]); p = V[a] + w * (V[b] - V[a]); pts[k] = (p[0], -p[2])
                e.append(k)
        if len(e) == 2: segs.append(e)
    adj = {}
    for a, b in segs: adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
    seen = set(); out = []
    for st in adj:
        if st in seen: continue
        loop = [st]; seen.add(st); prev, cur = None, st
        while True:
            nx = [n for n in adj[cur] if n != prev and n not in seen]
            if not nx:
                break
            prev, cur = cur, nx[0]; seen.add(cur); loop.append(cur)
        if len(loop) >= 3: out.append(np.array([pts[k] for k in loop]))
    return out

def rdp(P, eps):
    if len(P) < 4: return P
    a, b = P[0], P[-1]; ab = b - a; L = np.hypot(*ab)
    Q = P - a; dist = np.abs(ab[0] * Q[:, 1] - ab[1] * Q[:, 0]) / L if L > 1e-9 else np.hypot(*(P - a).T)
    i = int(np.argmax(dist))
    if dist[i] > eps: return np.vstack([rdp(P[:i + 1], eps)[:-1], rdp(P[i:], eps)])
    return np.array([a, b])
def simplify(P, eps=.45):
    i = len(P) // 2
    return np.vstack([rdp(P[:i + 1], eps)[:-1], rdp(np.vstack([P[i:], P[:1]]), eps)[:-1]])
def area(P): x, y = P[:, 0], P[:, 1]; return .5 * abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))

def label_point(polys):
    P = max(polys, key=area); path = MPath(P)
    (x0, y0), (x1, y1) = P.min(0), P.max(0); n = 18
    gx, gy = np.meshgrid(np.linspace(x0, x1, n), np.linspace(y0, y1, n)); Q = np.c_[gx.ravel(), gy.ravel()]
    ins = Q[path.contains_points(Q)]
    if not len(ins): return P.mean(0)
    # mais longe da borda
    D = np.min(np.hypot(ins[:, None, 0] - P[None, :, 0], ins[:, None, 1] - P[None, :, 1]), axis=1)
    return ins[int(np.argmax(D))]

def section(y0, keep, nome, nivel, cid, pad=8, minA=3.0, perto=None):
    y0 = y0 + .0137  # evita vértices exatamente no plano
    S = []
    for mid, m in ALL.items():
        meta = m['meta']
        if not keep(meta, m) or meta['n'].startswith('Tênia'): continue
        if m['V'][:, 1].min() > y0 or m['V'][:, 1].max() < y0: continue
        L = [simplify(P) for P in loops(m['V'], m['F'], y0)]
        L = [P for P in L if len(P) >= 3 and area(P) >= minA]
        if not L: continue
        A = sum(area(P) for P in L)
        d = ''.join('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in P) + 'Z' for P in L)
        lp = label_point(L)
        if perto is not None and np.hypot(lp[0] - perto[0], lp[1] - perto[1]) > perto[2]: continue
        S.append(dict(id=mid, k=meta['k'], n=meta['n'], side=meta.get('side', ''), c=cor(meta), sy=meta['s'], d=d, l=[round(float(lp[0]), 1), round(float(lp[1]), 1)], a=round(A), _P=L))
    allP = np.vstack([P for s in S for P in s['_P']])
    (x0, y0b), (x1, y1b) = allP.min(0) - pad, allP.max(0) + pad
    # ordem de pintura: maiores atrás
    S.sort(key=lambda s: -s['a'])
    for s in S: s.pop('_P')
    return dict(id=cid, n=nome, nivel=nivel, y=round(y0, 1), vb=[round(float(x0), 1), round(float(y0b), 1), round(float(x1 - x0), 1), round(float(y1b - y0b), 1)], s=S)

def osso_xy(k, y0, side='D'):
    for m in ALL.values():
        if m['meta']['k'] == k and m['meta'].get('side') == side:
            P = np.vstack(loops(m['V'], m['F'], y0 + .0137)); return float(P[:, 0].mean()), float(P[:, 1].mean())

def center_y(k, name=None):
    for m in ALL.values():
        if m['meta']['k'] == k and (name is None or m['meta']['n'] == name): return float(m['V'][:, 1].mean())
    raise KeyError(k, name)
def frac_y(k, f, side='D'):
    for m in ALL.values():
        if m['meta']['k'] == k and m['meta'].get('side') == side:
            a, b = m['V'][:, 1].min(), m['V'][:, 1].max(); return float(a + f * (b - a))
    raise KeyError(k)

tronco = lambda meta, m: meta.get('r') not in ('ms', 'mi') or meta['s'] in ('car',)
membro_d = lambda reg: (lambda meta, m: meta.get('r') == reg and meta.get('side') in ('D', '') and m['V'][:, 0].mean() < -40)

def cortes():
    C = []
    C.append(section(center_y('bulbo-do-olho'), lambda me, m: me.get('r') in ('cabeca',) or me['s'] in ('ner', 'sen'), 'Cabeça: nível das órbitas', 'Bulbos dos olhos, ponte, quarto ventrículo e cerebelo', 'orbitas'))
    C.append(section(center_y('vertebras-cervicais', 'Vértebra C6'), lambda me, m: me.get('r') in ('pescoco', 'cabeca', 'dorso', 'torax') and np.ptp(m['V'][:, 0]) < 400, 'Pescoço: nível de C6', 'Traqueia, esôfago, músculos do pescoço e a borda inferior da cartilagem tireóidea (a cricóidea é a referência de C6)', 'c6'))
    for nm, k, lv in (('T4', 'Vértebra T4', 'Arco da aorta e seus ramos, traqueia, esôfago e timo'),
                      ('T6', 'Vértebra T6', 'Parte ascendente da aorta, tronco pulmonar e coronárias'),
                      ('T8', 'Vértebra T8', 'Ventrículos, valvas mitral e tricúspide, seio coronário'),
                      ('T10', 'Vértebra T10', 'Cúpulas do diafragma: fígado, estômago, baço e bases dos pulmões (o esôfago atravessa o hiato neste nível; a malha do atlas não o mostra)'),
                      ('T12', 'Vértebra T12', 'Suprarrenais, pâncreas, baço, fígado e vesícula biliar')):
        C.append(section(center_y('vertebras-toracicas', k), tronco, f'Tórax/abdome: nível de {nm}', lv, nm.lower()))
    for nm, k, lv in (('L1', 'Vértebra L1', 'Pâncreas, rins e vasos renais, artéria mesentérica superior'),
                      ('L3', 'Vértebra L3', 'Rins, aorta, veia cava inferior, jejuno e colo'),
                      ('L5', 'Vértebra L5', 'Vasos ilíacos comuns, íleo e colo')):
        C.append(section(center_y('vertebras-lombares', k), tronco, f'Abdome: nível de {nm}', lv, nm.lower()))
    yq = None
    for m in ALL.values():
        if m['meta']['k'] == 'femur' and m['meta'].get('side') == 'D': yq = float(m['V'][:, 1].max() - 22)
    C.append(section(yq, lambda me, m: tronco(me, m) or me.get('r') == 'mi' and m['V'][:, 1].max() > yq + 10, 'Pelve: nível das cabeças dos fêmures', 'Bexiga, reto, articulações do quadril', 'pelve'))
    for osso, f, reg, nome, nivel, cid, raio in (('umero', .55, 'ms', 'Braço direito: terço médio', 'Compartimentos anterior (flexores) e posterior (tríceps) do braço', 'braco', 60),
                                               ('radio', .6, 'ms', 'Antebraço direito: terço proximal', 'Flexores na frente, extensores atrás, rádio e ulna unidos pela membrana interóssea', 'antebraco', 55),
                                               ('femur', .5, 'mi', 'Coxa direita: terço médio', 'Compartimentos anterior (quadríceps), medial (adutores) e posterior (isquiotibiais)', 'coxa', 90),
                                               ('tibia', .62, 'mi', 'Perna direita: terço proximal', 'Compartimentos anterior, lateral (fibulares) e posterior (tríceps sural)', 'perna', 70)):
        y = frac_y(osso, f); cx, cy = osso_xy(osso, y)
        C.append(section(y, membro_d(reg), nome, nivel, cid, perto=(cx, cy, raio)))
    return C

if __name__ == '__main__':
    C = cortes()
    for c in C: print(c['id'], len(c['s']), 'estruturas', c['vb'])
    json.dump({'nota': 'Gerado por oficina/cortes.py a partir das malhas BodyParts3D (CC BY-SA 2.1 JP). Convenção radiológica: visto dos pés, anterior em cima, lado direito do paciente à esquerda.', 'c': C},
              open(f'{R}/data/cortes.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(os.path.getsize(f'{R}/data/cortes.json') // 1024, 'KB')
