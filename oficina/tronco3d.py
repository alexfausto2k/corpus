"""Modo "Tronco encefálico e cerebelo" do Atlas 3D: geometria feita por nós sobre as malhas BodyParts3D do pacote neuro.

Gera data/tronco.json com:
  * nervos: raízes dos nervos cranianos II (coto) e III a XII, dos dois lados, como tubos (pontos + raio) que saem da
    origem aparente calculada na própria malha:
      - sulcos do bulbo (pré-olivar = lateral anterior, pós-olivar = lateral posterior): concavidades do contorno de cortes
        horizontais da malha do bulbo, de cada lado da oliva;
      - sulco bulbopontino (VI, VII, intermédio, VIII): borda inferior da ponte, medial (VI) e lateral (ângulo pontocerebelar);
      - III: face medial do pedúnculo cerebral (sulco medial do pedúnculo), na fossa interpeduncular;
      - IV: face posterior, logo abaixo do colículo inferior, contornando o pedúnculo cerebral;
      - V: limite entre a ponte e o pedúnculo cerebelar médio, raiz sensitiva (grossa) e motora (fina);
      - XI: raiz craniana (pós-olivar, abaixo do X) e raiz espinal subindo ao lado da medula.
    O trajeto é esquemático (raiz cortada a poucos centímetros, como nas peças); o tubo é afastado da superfície da malha.
  * malhas: coto da medula espinal cervical alta (continuação do corte inferior do bulbo), feito por extrusão do contorno.
  * linhas: fissuras do cerebelo (horizontal e prima), traçadas como sulcos sobre a malha (ver 'como' de cada uma).
  * ancoras: pontos de superfície de cada estrutura (rótulos no atlas e alfinetes das pranchas), por vértice mais próximo
    de um ponto aproximado, dentro das malhas da estrutura.
Coordenadas do app: mm, x = esquerda do corpo (lado direito = x negativo), y = cima, z = frente.
Rodar: python3 oficina/tronco3d.py [--fig pasta]   (depois: oficina/tronco_pranchas.py e oficina/construir_pwa.py)
"""
import os, sys, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from atlas_io import load
from scipy.spatial import cKDTree
import trimesh

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
A = load('neuro')
K = lambda *ks: [i for i, m in A.items() if m['meta']['k'] in ks]
SIDE = {'D': -1, 'E': 1}

def byside(ids, s):
    return [i for i in ids if A[i]['meta']['side'] in (s, '')]

# ---------------------------------------------------------------- superfície
def vnormals(V, F):
    n = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for j in range(3): np.add.at(n, F[:, j], fn)
    return n / (np.linalg.norm(n, axis=1)[:, None] + 1e-12)

NRM = {i: vnormals(m['V'], m['F']) for i, m in A.items()}
_TREES = {}
def tree(ids):
    key = tuple(sorted(ids))
    if key not in _TREES:
        V = np.concatenate([A[i]['V'] for i in key]); N = np.concatenate([NRM[i] for i in key])
        _TREES[key] = (cKDTree(V), V, N)
    return _TREES[key]

def snap(ids, p):
    """ponto de superfície (vértice) das malhas ids mais próximo de p, com a normal"""
    t, V, N = tree(ids); _, j = t.query(p); return V[j], N[j]

def ray(ids, o, d):
    """primeira interseção do raio o + t d (t > 0) com as malhas ids (Möller-Trumbore em numpy)"""
    d = np.asarray(d, float); d /= np.linalg.norm(d); o = np.asarray(o, float); best = None
    for i in ids:
        V, F = A[i]['V'], A[i]['F']; a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
        e1, e2 = b - a, c - a; pv = np.cross(d, e2); det = (e1 * pv).sum(1); ok = np.abs(det) > 1e-9
        inv = np.where(ok, 1 / np.where(ok, det, 1), 0); tv = o - a; u = (tv * pv).sum(1) * inv
        qv = np.cross(tv, e1); v = (qv * d).sum(1) * inv; t = (e2 * qv).sum(1) * inv
        m = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 0)
        if m.any():
            k = np.argmin(np.where(m, t, np.inf)); n = np.cross(e1[k], e2[k]); n /= np.linalg.norm(n)
            if n @ d > 0: n = -n
            if best is None or t[k] < best[0]: best = (t[k], o + t[k] * d, n)
    return None if best is None else (best[1], best[2])

def section(ids, origin, normal):
    out = []
    for i in ids:
        s = trimesh.Trimesh(A[i]['V'], A[i]['F'], process=False).section(plane_origin=origin, plane_normal=normal)
        if s is not None: out += [s.vertices[e.points] for e in s.entities]
    return out

def notch_h(ids, y, s, win):
    """sulco do bulbo num corte horizontal: menor raio (local) do contorno dentro da janela de ângulo
    (0 = lateral, + = para a frente), em torno do centro do corte na linha mediana."""
    P = np.concatenate(section(ids, [0, y, 0], [0, 1, 0])); zc = P[:, 2].mean()
    P = P[P[:, 0] * SIDE[s] > .8]
    ang = np.degrees(np.arctan2(P[:, 2] - zc, P[:, 0] * SIDE[s])); r = np.hypot(P[:, 0], P[:, 2] - zc)
    bins = np.arange(-90, 92, 3); rr, pp = [], []
    for b in bins:
        m = (ang >= b) & (ang < b + 3)
        if m.any(): j = np.argmax(np.where(m, r, -1)); rr.append(r[j]); pp.append(P[j])
        else: rr.append(np.nan); pp.append(None)
    rr = np.array(rr); cand = [i for i in range(1, len(rr) - 1) if win[0] <= bins[i] <= win[1] and rr[i] <= np.nanmin(rr[i - 1:i + 2])]
    if not cand: return None
    i = min(cand, key=lambda i: rr[i] - .5 * (np.nanmean(rr[max(0, i - 3):i + 4]) - rr[i]))
    p = pp[i]; n = np.array([p[0], 0, p[2] - zc]); return p, n / np.linalg.norm(n), bins[i]

# ---------------------------------------------------------------- malhas de referência
BULBO, PONTE, MES = K('bulbo'), K('ponte'), K('mesencefalo')
CEREB = K('cerebelo')
TRONCO = BULBO + PONTE + MES
SOLIDO = TRONCO + K('hipotalamo', 'quiasma-optico', 'trato-optico', 'metatalamo')

def keepout(pts, r, ids=SOLIDO, folga=.35, fixos=1):
    """afasta da superfície os pontos do trajeto (menos os 'fixos' iniciais, que ficam na origem)"""
    t, V, N = tree(ids); out = [np.array(p, float) for p in pts]
    for it in range(6):
        for k in range(fixos, len(out)):
            d, j = t.query(out[k], k=8)
            for jj in j:
                h = (out[k] - V[jj]) @ N[jj]
                if np.linalg.norm(out[k] - V[jj]) < r + 4 and h < r + folga: out[k] = out[k] + N[jj] * (r + folga - h)
    return out

def resample(pts, step=1.0):
    P = np.array(pts, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    s = np.arange(0, L[-1] + 1e-6, step); return np.stack([np.interp(s, L, P[:, j]) for j in range(3)], 1)

def tubo(pts, r, ids=SOLIDO, fixos=1):
    """trajeto suavizado, reamostrado a cada ~1 mm e afastado da superfície"""
    P = resample(pts, 1.0)
    for _ in range(2): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    for _ in range(3):
        P = np.array(keepout(P, r, ids, fixos=fixos))
        f = max(fixos, 1)
        for _ in range(3): P[f:-1] = (P[f - 1:-2] + 2 * P[f:-1] + P[f + 1:]) / 4
    return list(keepout(P, r, ids, fixos=fixos))

U = lambda *v: np.array(v, float) / np.linalg.norm(v)
def L(s, x, y, z): return np.array([x * SIDE[s], y, z], float)  # x dado como distância lateral (positivo = para fora)
def D(s, x, y, z): return U(x * SIDE[s], y, z)  # direção com componente lateral positiva = para fora

# ---------------------------------------------------------------- nervos
def nervos():
    out = []
    def add(id, n, s, ramos, cor='#f3e3b0', nota=''):
        out.append(dict(id=id, n=n, lado=s, ramos=[dict(r=round(r, 2), pts=[[round(float(c), 2) for c in p] for p in pts]) for pts, r in ramos], cor=cor, nota=nota))
    for s in ('D', 'E'):
        bul, pon, mes = byside(BULBO, s), byside(PONTE, s), byside(MES, s)
        ped = [i for i in mes if A[i]['meta']['n'] == 'Pedúnculo cerebral']
        # II: coto do nervo óptico, linha central da malha do BodyParts3D até ~14 mm à frente do quiasma
        on = [i for i in K('nervo-optico') if A[i]['meta']['side'] == s][0]; V = A[on]['V']
        cs = [V[(V[:, 2] > z - 1) & (V[:, 2] < z + 1)].mean(0) for z in np.arange(113, 124.1, 2.0)]
        add('II', 'Nervo óptico (II)', s, [(resample(cs, 1.0), 1.7)], cor='#f0e2a0')
        # III: face medial do pedúnculo cerebral (sulco medial do pedúnculo), acima da borda superior da ponte
        o, n = ray(ped, L(s, 0.2, 1543.5, 101.5), D(s, 1, 0, 0))
        pts = [o - n * .6, o + n * 1.2, o + n * 1.5 + D(s, .35, -.05, 1) * 6, o + D(s, .45, .02, 1) * 20]
        add('III', 'Nervo oculomotor (III)', s, [(tubo(pts, 1.25, fixos=2), 1.25)])
        # IV: face posterior, logo abaixo do colículo inferior; contorna o pedúnculo cerebral até a frente
        o, n = ray(mes + pon, L(s, 2.6, 1535.9, 50), (0, 0, 1))
        pts = [o - n * .3, o + n * 1.0]
        for k, th in enumerate(np.radians([-68, -42, -16, 10, 36, 60])):  # ângulo a partir da direção lateral (-90 = para trás, +90 = para a frente)
            y = 1536.6 + k * .55; dirr = np.array([np.cos(th) * SIDE[s], 0, np.sin(th)])
            h = ray(mes + pon, np.array([0, y, 92.0]) + dirr * 40, -dirr)
            pts.append(h[0] + dirr * 2.0 if h else np.array([0, y, 92.0]) + dirr * 20)
        pts.append(pts[-1] + D(s, .25, .05, 1) * 10)
        add('IV', 'Nervo troclear (IV)', s, [(tubo(pts, .55, ids=MES, fixos=2), .55)], nota='Único nervo craniano que emerge da face posterior do tronco encefálico, logo abaixo do colículo inferior.')
        # V: limite ponte / pedúnculo cerebelar médio, face lateral da ponte; raiz sensitiva (maior) e motora (menor, súpero-medial)
        o, n = ray(pon, L(s, 40, 1526.0, 89.5), D(s, -1, 0, 0)); d = D(s, .62, .22, .75)
        sens = [o - n * 1.2, o + n * 1.0, o + n * 2 + d * 8, o + n * 2 + d * 18]
        o2, n2 = ray(pon, L(s, 40, 1528.9, 92.0), D(s, -1, 0, 0))
        mot = [o2 - n2 * .5, o2 + n2 * .9] + [p + np.array([0, 2.6, 1.0]) for p in sens[2:]]
        add('Vs', 'Raiz sensitiva do nervo trigêmeo (V)', s, [(tubo(sens, 2.0, fixos=2), 2.0)])
        add('Vm', 'Raiz motora do nervo trigêmeo (V)', s, [(tubo(mot, .75, fixos=2), .75)])
        # VI: sulco bulbopontino, entre a ponte e a pirâmide, perto da linha mediana; sobe à frente da ponte (clivo)
        o, n = ray(bul + pon, L(s, 3.4, 1512.6, 130), (0, 0, -1))
        pts = [o - np.array([0, 0, .5]), o + np.array([0, .2, 1.8]), L(s, 4.2, 1518, 0) + np.array([0, 0, 103.5]), L(s, 5.2, 1527, 0) + np.array([0, 0, 108.5]), L(s, 6.0, 1535, 0) + np.array([0, 0, 111])]
        add('VI', 'Nervo abducente (VI)', s, [(tubo(pts, .8, fixos=2), .8)])
        # VII, intermédio e VIII: extremidade lateral do sulco bulbopontino (ângulo pontocerebelar), VII medial, VIII lateral
        dirc = D(s, 1, .08, .62)
        for id, n_, z, r, dz in (('VII', 'Nervo facial (VII)', 81.6, 1.05, .0), ('VIIi', 'Nervo intermédio (raiz sensitiva do VII)', 79.9, .45, .3), ('VIII', 'Nervo vestibulococlear (VIII)', 77.6, 1.45, .5)):
            o, n = ray(bul + pon, L(s, 40, 1513.0, z), D(s, -1, 0, 0))
            pts = [o - n * .6, o + n * 1.0, o + n * 1.5 + dirc * 7 + np.array([0, .3, dz]), o + n * 1.5 + dirc * 16 + np.array([0, .8, dz * 2])]
            add(id, n_, s, [(tubo(pts, r, fixos=2), r)])
        # IX, X, XI (raiz craniana): sulco lateral posterior (pós-olivar), de cima para baixo
        poso = {}
        for y in np.arange(1495, 1512.1, .5):
            h = notch_h(bul, y, s, (-24, 12))
            if h: poso[round(y, 1)] = h
        def raiz(y):
            ys = np.array(sorted(poso)); y0 = ys[np.argmin(abs(ys - y))]; return poso[y0]
        def leque(ys, alvo, r):
            rr = []
            for y in ys:
                p, n, _ = raiz(y); rr.append((tubo([p - n * .4, p + n * .8, p + n * 2.0 + (alvo - p) * .4, alvo], r, fixos=2), r))
            return rr
        lat = lambda y, z, ext: L(s, 16 + ext, y, z)
        tIX = lat(1507.5, 87, 4); tX = lat(1502.5, 85.5, 5); tXI = lat(1497, 84, 5)
        add('IX', 'Nervo glossofaríngeo (IX)', s, leque([1510.5, 1509.5], tIX, .45) + [(tubo([tIX, tIX + D(s, 1, -.25, .55) * 9], .95, fixos=0), .95)])
        add('X', 'Nervo vago (X)', s, leque([1508.0, 1506.5, 1505.0, 1503.5], tX, .45) + [(tubo([tX, tX + D(s, 1, -.3, .55) * 10], 1.25, fixos=0), 1.25)])
        # XII: sulco lateral anterior (pré-olivar), filamentos entre a pirâmide e a oliva, convergindo para a frente
        pre = {}
        for y in np.arange(1497, 1511.1, .5):
            h = notch_h(bul, y, s, (18, 54))
            if h: pre[round(y, 1)] = h
        ys = np.array(sorted(pre)); tXII = L(s, 9.5, 1499, 96)
        rr = []
        for y in (1509.5, 1507.5, 1505.5, 1503.5, 1501.5):
            p, n, _ = pre[ys[np.argmin(abs(ys - y))]]; rr.append((tubo([p - n * .4, p + n * .8, p + n * 2 + (tXII - p) * .5, tXII], .4, fixos=2), .4))
        add('XII', 'Nervo hipoglosso (XII)', s, rr + [(tubo([tXII, tXII + D(s, .5, -.35, 1) * 9], 1.0, fixos=0), 1.0)])
        # XI: raiz craniana (pós-olivar, abaixo do X) + raiz espinal que sobe ao lado da medula e se une a ela
        cran = leque([1501.5, 1500.0, 1498.5], tXI, .4)
        esp = tubo([L(s, 7.8, 1452, 64.5), L(s, 8.6, 1466, 67.5), L(s, 9.8, 1480, 71.5), L(s, 14.5, 1491, 80), tXI], .7, fixos=0)
        add('XI', 'Nervo acessório (XI)', s, cran + [(esp, .7), (tubo([tXI, tXI + D(s, 1, -.35, .55) * 10], 1.0, fixos=0), 1.0)], nota='Raiz craniana (bulbar) no sulco lateral posterior, abaixo do vago; raiz espinal sobe ao lado da medula e entra pelo forame magno.')
        out[-1]['raizes'] = {'craniana': list(range(len(cran))), 'espinal': [len(cran)]}
    return out

# ---------------------------------------------------------------- medula espinal (coto)
def medula():
    """continua o corte inferior do bulbo para baixo, ao longo do eixo do bulbo, por 26 mm (afinando 8%)"""
    B = BULBO; cs = []
    for y in (1478, 1484, 1490):
        P = np.concatenate(section(B, [0, y, 0], [0, 1, 0])); cs.append([P[:, 0].mean(), y, P[:, 2].mean()])
    cs = np.array(cs); ax = cs[0] - cs[-1]; ax /= np.linalg.norm(ax)  # para baixo
    y0 = A[B[0]]['V'][:, 1].min() + .6
    P = np.concatenate([resample(seg, .2) for seg in section(B, [0, y0, 0], [0, 1, 0]) if len(seg) > 1])
    c = np.array([(P[:, 0].min() + P[:, 0].max()) / 2, P[:, 1].mean(), (P[:, 2].min() + P[:, 2].max()) / 2])
    ang = np.arctan2(P[:, 2] - c[2], P[:, 0] - c[0]); rad = np.hypot(P[:, 0] - c[0], P[:, 2] - c[2])
    th = np.radians(np.arange(-180, 180, 6)); rr = []
    for t in th:  # contorno externo: maior raio em cada fatia de 6 graus (ignora o canal central e a face mediana das metades)
        m = np.abs(np.angle(np.exp(1j * (ang - t)))) < np.radians(4); rr.append(rad[m].max())
    rr = np.array(rr)
    rr = (np.roll(rr, 1) + 2 * rr + np.roll(rr, -1)) / 4
    ring = np.stack([np.cos(th) * rr, np.zeros_like(th), np.sin(th) * rr], 1)
    rings = []
    L_ = 26; ns = 14
    for k in range(ns + 1):
        f = k / ns; sc = 1 - .08 * f; cc = c + ax / abs(ax[1]) * (L_ * f); rings.append(cc + ring * sc)
    V = np.concatenate(rings + [[c + ax / abs(ax[1]) * L_]]); n = len(th); F = []
    for k in range(ns):
        for j in range(n):
            a, b = k * n + j, k * n + (j + 1) % n; F += [[a, b, b + n], [a, b + n, a + n]]
    tip = len(V) - 1
    for j in range(n): F.append([ns * n + j, tip, ns * n + (j + 1) % n])
    # sobe 0,8 mm por dentro do bulbo para não ficar fresta
    V[:n] += -ax / abs(ax[1]) * .8
    return dict(id='medula', n='Medula espinal (parte cervical alta)', k='medula-espinal', V=[round(float(x), 2) for x in V.reshape(-1)], F=[int(i) for i in np.array(F).reshape(-1)],
                como='Coto feito por nós: o contorno do corte inferior do bulbo do modelo foi prolongado 26 mm para baixo ao longo do eixo do bulbo.')

# ---------------------------------------------------------------- fissuras do cerebelo
def fissuras(s):
    cb = [i for i in CEREB if A[i]['meta']['side'] == s]; sg = 1 if s == 'E' else -1; out = []
    # horizontal: margem lateral e posterior do hemisfério (ponto mais afastado do eixo vertical em cada direção),
    # ajustada para o sulco mais fundo a até 4 mm acima ou abaixo da margem
    Vc = A[cb[0]]['V']; cz = 60.0; pts = []
    for th in np.radians(np.arange(4, 131, 3)):
        u = np.array([np.sin(th) * sg, 0, -np.cos(th)]); nrm = np.array([np.cos(th) * sg, 0, np.sin(th)])
        segs = section(cb, [0, 0, cz], nrm)
        if not segs: continue
        P = np.concatenate(segs); s_ = (P - [0, 0, cz]) @ u; P, s_ = P[s_ > 0], s_[s_ > 0]
        if not len(P): continue
        j = np.argmax(s_); y0 = P[j, 1]; m = abs(P[:, 1] - y0) < 4.5
        # perfil s(y) perto da margem: o sulco é o mínimo local mais fundo (se houver)
        yy = np.arange(y0 - 4.5, y0 + 4.6, .5); prof = []
        for y in yy:
            mm = m & (abs(P[:, 1] - y) < .4); prof.append(s_[mm].max() if mm.any() else np.nan)
        prof = np.array(prof); best = None
        for k in range(1, len(yy) - 1):
            if np.isnan(prof[k - 1:k + 2]).any(): continue
            if prof[k] < prof[k - 1] and prof[k] < prof[k + 1]:
                dep = min(np.nanmax(prof[:k]), np.nanmax(prof[k:])) - prof[k]
                if dep > .25 and prof[k] > np.nanmax(prof) - 5 and (best is None or dep > best[0]): best = (dep, yy[k], prof[k])
        y, sv = (best[1], best[2]) if best else (y0, s_[j])
        p = np.array([0, y, cz]) + u * sv
        if min(np.linalg.norm(A[i]['V'] - p, axis=1).min() for i in byside(PONTE, s)) < 5: break  # chegou ao pedúnculo cerebelar médio
        pts.append(p)
    P = np.array(pts)
    # corta onde o traçado volta para trás (perto do pedúnculo a margem deixa de ser bem definida)
    for k in range(2, len(P)):
        if np.linalg.norm(P[k] - P[k - 1]) > 6 or (P[k, 2] < P[k - 1, 2] - 1.5 and P[k - 1, 2] > 60): P = P[:k]; break
    for _ in range(4): P[1:-1, 1] = (P[:-2, 1] + 2 * P[1:-1, 1] + P[2:, 1]) / 4
    P = np.array([snap(cb, p)[0] for p in P])
    out.append(dict(id='fissura-horizontal', n='Fissura horizontal', lado=s, pts=[[round(float(c), 2) for c in p] for p in P],
                    como='Margem lateral e posterior do hemisfério (ponto mais afastado do eixo vertical do cerebelo em cada direção), ajustada para o sulco mais fundo a até 4,5 mm da margem; vai do pedúnculo cerebelar médio até a incisura posterior.'))
    # prima: parte do sulco mais fundo do vérmis superior (logo atrás do cume, entre cúlmen e declive) e segue,
    # em cortes parassagitais, pelo sulco mais próximo do anterior, até a margem
    p0 = np.array([sg * 1.6, 1545.2, 57.4]); pts = [snap(cb, p0)[0]]; z, y = p0[2], p0[1]
    for x in np.arange(3, 49, 2.0):
        segs = section(cb, [sg * x, 0, 0], [1, 0, 0])
        if not segs: continue
        P = np.concatenate(segs); P = P[P[:, 1] > 1515]
        if not len(P): continue
        # contorno superior: maior y em cada faixa de z
        zz = np.arange(P[:, 2].min(), P[:, 2].max(), .5); top = []
        for zi in zz:
            m = abs(P[:, 2] - zi) < .3; top.append(P[m, 1].max() if m.any() else np.nan)
        top = np.array(top); zexp = z + .45 * 2; win = (zz > zexp - 3.5) & (zz < zexp + 3.5); best = None
        for k in np.where(win)[0]:
            if 0 < k < len(zz) - 1 and not np.isnan(top[k - 1:k + 2]).any() and top[k] < top[k - 1] and top[k] < top[k + 1]:
                if best is None or abs(zz[k] - zexp) < abs(zz[best] - zexp): best = k
        k = best if best is not None else np.nanargmin(np.where(win, abs(zz - zexp), np.inf))
        if np.isnan(top[k]): continue
        z, y = zz[k], top[k]; pts.append(np.array([sg * x, y, z]))
    P = np.array(pts)
    for _ in range(8): P[1:-1, 1:] = (P[:-2, 1:] + 2 * P[1:-1, 1:] + P[2:, 1:]) / 4
    P = np.array([snap(cb, p)[0] for p in P])
    out.append(dict(id='fissura-prima', n='Fissura prima', lado=s, aprox=True, pts=[[round(float(c), 2) for c in p] for p in P],
                    como='Aproximada: a malha do cerebelo é lisa (sem as fissuras profundas). Parte da incisura mais funda do vérmis superior, logo atrás do cume (entre cúlmen e declive), e segue pela face superior até a margem, pelo sulco raso mais próximo em cada corte parassagital.'))
    return out

# ---------------------------------------------------------------- âncoras (rótulos e alfinetes)
def ID(k, s='D', n=None):
    return [i for i in A if A[i]['meta']['k'] == k and A[i]['meta']['side'] in (s, '') and (n is None or A[i]['meta']['n'] == n)]
def ancoras(NV, FI):
    s = 'D'; cbD = ID('cerebelo')
    a = []
    def add(n, ids, p, vistas, grp, nota='', ext=None):
        q, nr = snap(ids, np.array(p, float))
        if ext:  # vértice mais saliente na direção ext[0] dentro de uma caixa de ext[1] mm em torno de p (fica visível na vista)
            V = np.concatenate([A[i]['V'] for i in ids]); N = np.concatenate([NRM[i] for i in ids]); m = np.all(abs(V - p) < ext[1], 1)
            j = np.argmax(np.where(m, V @ np.array(ext[0], float), -np.inf)); q, nr = V[j], N[j]
        a.append(dict(n=n, p=[round(float(c), 2) for c in q], nrm=[round(float(c), 3) for c in nr], vistas=vistas, grp=grp, **({'nota': nota} if nota else {})))
    # diencéfalo (face inferior)
    add('Quiasma óptico', ID('quiasma-optico'), (-2, 1546.5, 119), ['ant', 'inf'], 'dien')
    add('Trato óptico', ID('trato-optico'), (-18, 1549, 100), ['ant'], 'dien', ext=((0, 0, 1), (2.5, 3, 30)))
    add('Trato óptico', ID('trato-optico'), (-17, 1546, 100), ['inf'], 'dien', ext=((0, -.9, .45), (3, 4, 30)))
    add('Túber cinéreo', ID('hipotalamo', n='Túber cinéreo'), (-2.5, 1540.5, 108), ['inf'], 'dien')
    add('Corpo mamilar', ID('hipotalamo', n='Corpo mamilar'), (-2.6, 1546, 105.5), ['inf'], 'dien')
    # mesencéfalo
    add('Pedúnculo cerebral', ID('mesencefalo', n='Pedúnculo cerebral'), (-11, 1546, 106.5), ['inf', 'lat'], 'mes')
    add('Pedúnculo cerebral', ID('mesencefalo', n='Pedúnculo cerebral'), (-15, 1543, 100), ['ant'], 'mes', ext=((0, 0, 1), (2, 2, 30)))
    add('Fossa interpeduncular', ID('mesencefalo'), (-1, 1543, 100), ['inf'], 'mes', ext=((0, -.9, .45), (1.2, 3, 4)))
    add('Colículo superior', ID('mesencefalo'), (-4, 1548.5, 78.8), ['post'], 'mes', ext=((0, 0, -1), (1.5, 1.5, 15)))
    add('Colículo inferior', ID('mesencefalo', n='Colículo inferior'), (-4, 1540.5, 78.2), ['post', 'lat'], 'mes')
    add('Braço do colículo inferior', ID('mesencefalo', n='Braço do colículo inferior'), (-10.5, 1545, 79), ['post'], 'mes')
    # ponte
    add('Ponte (parte basilar)', ID('ponte'), (-9, 1526, 105), ['ant', 'inf', 'lat'], 'ponte')
    add('Sulco basilar', ID('ponte'), (-0.8, 1527, 104.5), ['ant'], 'ponte')
    add('Sulco bulbopontino', ID('ponte') + ID('bulbo'), (-7, 1512.6, 92.5), ['ant'], 'ponte')
    add('Pedúnculo cerebelar médio', ID('ponte'), (-17, 1522, 77.5), ['post', 'lat'], 'ponte', 'Superfície de secção: o cerebelo foi retirado.')
    add('Pedúnculo cerebelar superior', ID('ponte') + ID('mesencefalo'), (-8, 1529, 73), ['post'], 'ponte')
    add('Pedúnculo cerebelar inferior', ID('bulbo'), (-11.5, 1513, 72), ['post'], 'bulbo')
    add('Assoalho do IV ventrículo (fossa romboide)', ID('ponte') + ID('bulbo'), (-4.5, 1515, 70), ['post'], 'ponte')
    add('Sulco mediano do IV ventrículo', ID('ponte') + ID('bulbo'), (-0.8, 1521, 74), ['post'], 'ponte')
    # bulbo
    add('Pirâmide bulbar', ID('bulbo'), (-3, 1504, 92), ['ant', 'inf'], 'bulbo')
    add('Fissura mediana anterior', ID('bulbo'), (-0.8, 1496, 87), ['ant'], 'bulbo')
    add('Decussação das pirâmides', ID('bulbo'), (-0.9, 1481, 79), ['ant'], 'bulbo', 'Região: no terço inferior do bulbo as fibras das pirâmides cruzam a linha mediana e apagam a fissura mediana anterior.')
    add('Oliva bulbar', ID('bulbo'), (-11, 1506, 84), ['ant', 'lat'], 'bulbo')
    add('Óbex', ID('bulbo'), (-0.8, 1505.3, 68), ['post'], 'bulbo')
    add('Tubérculo do núcleo grácil', ID('bulbo'), (-2.2, 1502.5, 66), ['post'], 'bulbo')
    add('Tubérculo do núcleo cuneiforme', ID('bulbo'), (-6.2, 1501, 67.5), ['post'], 'bulbo')
    add('Fascículo grácil', ID('bulbo'), (-2.0, 1490, 64), ['post'], 'bulbo')
    add('Fascículo cuneiforme', ID('bulbo'), (-5.5, 1489, 66), ['post'], 'bulbo')
    add('Sulco mediano posterior', ID('bulbo'), (-0.8, 1484, 64), ['post'], 'bulbo')
    # cerebelo
    add('Vérmis', cbD, (-1.2, 1547.5, 54), ['csup', 'cpost'], 'cereb')
    add('Hemisfério cerebelar', cbD, (-32, 1529, 52), ['csup', 'cpost'], 'cereb')
    add('Incisura posterior do cerebelo', cbD, (-1.5, 1516, 37), ['cpost'], 'cereb')
    add('Tonsila do cerebelo', cbD, (-11, 1500, 62), ['cinf'], 'cereb')
    add('Flóculo', cbD, (-21.5, 1515.5, 77), ['cant', 'cinf'], 'cereb', 'Lóbulo pequeno logo atrás do pedúnculo cerebelar inferior; com o nódulo forma o lobo floculonodular (equilíbrio).')
    add('Nódulo do vérmis', cbD, (-1.8, 1512, 72), ['cant'], 'cereb', 'Último lóbulo do vérmis, logo abaixo do teto do IV ventrículo.')
    add('Vérmis (face inferior)', cbD, (-1.2, 1503, 55), ['cinf'], 'cereb', 'Na face inferior o vérmis fica no fundo da valécula, entre as tonsilas.')
    add('Hemisfério cerebelar', cbD, (-36, 1512, 50), ['cinf'], 'cereb')
    add('Lobo anterior do cerebelo', cbD, (-12, 1541, 70), ['csup'], 'cereb', 'À frente da fissura prima.')
    add('Lobo posterior do cerebelo', cbD, (-24, 1530, 40), ['csup', 'cpost'], 'cereb', 'Atrás da fissura prima.')
    add('Pedúnculos cerebelares (superfície de secção)', cbD, (-14, 1521, 79), ['cant'], 'cereb')
    # nervos: ponto a ~40% do tronco principal (ou da raiz mais longa)
    for nv in NV:
        if nv['lado'] != s: continue
        main = max(nv['ramos'], key=lambda r: r['r']); P = main['pts']; q = np.array(P[min(len(P) - 1, max(2, int(len(P) * .45)))])
        if nv['id'] == 'IV': q = np.array(P[3])
        vis = {'II': ['ant', 'inf', 'lat'], 'III': ['inf', 'lat'], 'IV': ['post', 'lat'], 'Vs': ['ant', 'lat', 'inf'], 'Vm': ['ant', 'lat'], 'VI': ['ant', 'inf'],
               'VII': ['ant', 'lat'], 'VIIi': ['lat'], 'VIII': ['ant', 'lat'], 'IX': ['lat', 'ant'], 'X': ['lat', 'ant', 'post'], 'XI': ['lat', 'ant', 'post'], 'XII': ['ant', 'lat']}[nv['id']]
        a.append(dict(n=nv['n'], p=[round(float(c), 2) for c in q], nrm=None, vistas=vis, grp='nervo', nervo=nv['id'], **({'nota': nv['nota']} if nv.get('nota') else {})))
        if nv['id'] == 'XI':
            e = np.array(nv['ramos'][nv['raizes']['espinal'][0]]['pts']); q = e[int(len(e) * .3)]
            a.append(dict(n='Raiz espinal do nervo acessório (XI)', p=[round(float(c), 2) for c in q], nrm=None, vistas=['lat', 'post', 'ant'], grp='nervo', nervo='XI', ramo=nv['raizes']['espinal'][0]))
    for f in FI:
        if f['lado'] != s: continue
        P = f['pts']; q = P[len(P) // 2] if f['id'] == 'fissura-prima' else P[int(len(P) * .3)]
        a.append(dict(n=f['n'], p=q, nrm=None, vistas=[] if f['id'] == 'fissura-prima' else ['cpost', 'csup', 'cinf', 'cant'], grp='cereb', linha=f['id'], **({'nota': 'Traçado aproximado (a malha não tem a fissura funda).'} if f.get('aprox') else {})))
    return a

def main():
    NV = nervos(); FI = fissuras('D') + fissuras('E'); MD = medula()
    AN = ancoras(NV, FI)
    keys = ['bulbo', 'ponte', 'mesencefalo', 'cerebelo', 'hipotalamo', 'quiasma-optico', 'trato-optico', 'ventriculos']
    out = dict(
        fonte='Geometria própria (Corpus · Anatomia): nervos, medula e fissuras feitos por oficina/tronco3d.py sobre as malhas BodyParts3D (CC BY-SA 2.1 JP). Origens aparentes conferidas em Machado, Neuroanatomia funcional, cap. 5.',
        keys=keys, ventriculos=['FMA78469', 'FMA78467'], escondidos=['FMA50875', 'FMA50878', 'FMA62008nsnD', 'FMA62008nsnE'],
        nervos=NV, malhas=[MD], linhas=FI, ancoras=AN)
    json.dump(out, open(f'{R}/data/tronco.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('nervos', len(NV), 'ramos', sum(len(n['ramos']) for n in NV), 'linhas', len(FI), 'âncoras', len(AN), 'kB', os.path.getsize(f'{R}/data/tronco.json') // 1024)

if __name__ == '__main__':
    main()
