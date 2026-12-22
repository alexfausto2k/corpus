"""Posiciona os acidentes ósseos (data/landmarks.json) sobre os ossos do Atlas 3D.

Saída: data/acidentes3d.json  {id: {m: id da malha do osso, p: [x,y,z] (mm, coordenadas do app), r: raio (mm), como: regra}}
Coordenadas do app: x = esquerda do corpo, y = cima, z = frente. Marcamos no lado DIREITO (x < 0): lateral = -x, medial = +x.

Regras (nada inventado: o ponto sai do próprio modelo):
  contato   região do osso encostada no(s) músculo(s) que se fixam ali (o modelo BodyParts3D já traz músculos presos aos ossos)
  extremo   vértice mais distante numa direção anatômica, numa faixa do osso (ex.: ponto mais lateral do quarto proximal do úmero)
  passagem  onde um órgão/vaso do modelo atravessa uma estrutura (ex.: veia cava inferior no diafragma, medula no forame magno)
  centro    centro de uma malha ou de um conjunto de pontos (ex.: pisiforme)
Acidentes sem regra confiável ficam fora (lista FALTAM) até alguém marcar no editor do atlas.
Rodar: python3 oficina/acidentes3d.py   (gera também oficina/acid_*.png para conferência)
"""
import json, os, sys, numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas_io
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
E = atlas_io.load('esqueleto'); M = atlas_io.load('musculos'); N = atlas_io.load('neuro'); Vc = atlas_io.load('visceras')
ALL = {**E, **M, **N, **Vc}

def mesh(k, side='D', name=None, src=None):
    src = src or ALL
    c = [v for v in src.values() if v['meta']['k'] == k and (side is None or v['meta'].get('side', '') in (side, '')) and (name is None or v['meta']['n'] == name)]
    if not c: raise KeyError(f'{k} {side} {name}')
    return c
def bone(k, side='D', name=None):
    c = mesh(k, side, name, E); assert len(c) == 1, (k, side, name, [x['meta']['n'] for x in c]); return c[0]
def verts(k, side='D', name=None, src=None): return np.vstack([m['V'] for m in mesh(k, side, name, src)])

def raio(bk, o, d, side='D', name=None, todos=False):
    """Primeiro ponto onde o raio o + t·d (t > 0) encontra a malha do osso (Möller–Trumbore); None se não encontra."""
    B = bone(bk, side, name); V, F = B['V'], B['F']; o = np.asarray(o, float); d = np.asarray(d, float); d = d / np.linalg.norm(d)
    T0 = V[F[:, 0]]; e1 = V[F[:, 1]] - T0; e2 = V[F[:, 2]] - T0
    pv = np.cross(d, e2); det = (e1 * pv).sum(1); ok = np.abs(det) > 1e-9
    inv = np.where(ok, 1 / np.where(ok, det, 1), 0); tv = o - T0
    u = (tv * pv).sum(1) * inv; qv = np.cross(tv, e1); v = (d * qv).sum(1) * inv; t = (e2 * qv).sum(1) * inv
    m = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6)
    if not m.any(): return [] if todos else None
    ts = np.sort(t[m])
    return [o + x * d for x in ts] if todos else o + ts[0] * d

D = {'lat': np.array([-1, 0, 0.]), 'med': np.array([1, 0, 0.]), 'sup': np.array([0, 1, 0.]), 'inf': np.array([0, -1, 0.]), 'ant': np.array([0, 0, 1.]), 'post': np.array([0, 0, -1.])}
def vec(s):  # 'lat+sup' ou 'lat+0.5sup'
    v = np.zeros(3)
    for t in s.split('+'):
        w = 1.0
        for i in range(len(t)):
            if not (t[i].isdigit() or t[i] == '.'):
                w = float(t[:i]) if i else 1.0; t = t[i:]; break
        v += w * D[t]
    return v / np.linalg.norm(v)

def band(V, lo, hi, axis=1):
    a = V[:, axis]; t = (a - a.min()) / (np.ptp(a) or 1)
    return (t >= lo) & (t <= hi)

def clusters(P, eps):
    if len(P) == 0: return []
    T = cKDTree(P); pairs = T.query_pairs(eps, output_type='ndarray')
    par = np.arange(len(P))
    def f(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for a, b in pairs:
        ra, rb = f(a), f(b)
        if ra != rb: par[ra] = rb
    roots = np.array([f(i) for i in range(len(P))])
    return [np.where(roots == r)[0] for r in np.unique(roots)]

def result(B, idx, como, rmin=5, rmax=14):
    P = B['V'][idx]; c = P.mean(0)
    j = idx[np.argmin(np.linalg.norm(P - c, axis=1))]
    spread = np.percentile(np.linalg.norm(P - c, axis=1), 75) if len(P) > 2 else rmin
    return dict(m=B['meta']['id'], p=[round(float(x), 1) for x in B['V'][j]], r=round(float(np.clip(spread * 1.2, rmin, rmax)), 1), como=como)

def contato(bk, mus, side='D', d=4.0, faixa=None, eixo=1, escolha='maior', name=None, rmax=14):
    B = bone(bk, side, name); V = B['V']
    MV = np.vstack([verts(m, side, None, M) for m in mus])
    dist, _ = cKDTree(MV).query(V)
    ok = dist <= d
    if faixa: ok &= band(V, *faixa, axis=eixo)
    idx = np.where(ok)[0]
    if not len(idx): raise ValueError(f'sem contato {bk} {mus}')
    cl = clusters(V[idx], 9.0)
    if escolha == 'maior': g = max(cl, key=len)
    else: g = max(cl, key=lambda c: (V[idx[c]] @ vec(escolha)).mean())
    return result(B, idx[g], 'contato: ' + ', '.join(mus), rmax=rmax)

def extremo(bk, dirs, side='D', faixa=None, eixo=1, name=None, r=7, viz=6.0, filtro=None):
    B = bone(bk, side, name); V = B['V']
    ok = band(V, *faixa, axis=eixo) if faixa else np.ones(len(V), bool)
    if filtro is not None: ok &= filtro(V)
    idx = np.where(ok)[0]; s = V[idx] @ vec(dirs)
    top = idx[np.argmax(s)]
    near = idx[np.linalg.norm(V[idx] - V[top], axis=1) <= viz]
    out = result(B, near, f'extremo {dirs}' + (f' na faixa {faixa}' if faixa else ''), rmin=r, rmax=r)
    out['p'] = [round(float(x), 1) for x in V[top]]
    return out

def passagem(estrutura, atravessa, bk=None, side='D', d=6.0, r=10, bname=None, eside=None):
    S = verts(estrutura, eside if eside is not None else side); A = verts(atravessa, side)
    dist, _ = cKDTree(A).query(S)
    P = S[dist <= max(d, dist.min() + 2)]
    c = P.mean(0)
    if bk:
        B = bone(bk, side, bname); j = np.argmin(np.linalg.norm(B['V'] - c, axis=1)); m = B['meta']['id']
    else: m = None
    return dict(m=m, p=[round(float(x), 1) for x in c], r=r, como=f'passagem: {estrutura} por {atravessa}')

def centro(bk, side='D', name=None, r=None):
    B = bone(bk, side, name); c = B['V'].mean(0)
    return dict(m=B['meta']['id'], p=[round(float(x), 1) for x in c], r=r or round(float(np.percentile(np.linalg.norm(B['V'] - c, axis=1), 60)), 1), como='centro da malha')

def ponto(bk, p, side='D', name=None, r=8, como='ponto'):
    B = bone(bk, side, name); j = np.argmin(np.linalg.norm(B['V'] - p, axis=1))
    return dict(m=B['meta']['id'], p=[round(float(x), 1) for x in B['V'][j]], r=r, como=como)

def entao(base, desloc, r=None, como=''):  # ponto deslocado (para regiões entre estruturas)
    out = dict(base); out['p'] = [round(float(a + b), 1) for a, b in zip(base['p'], desloc)]; out['r'] = r or base['r']; out['como'] = base['como'] + ' ' + como; out['solto'] = True
    return out
P = lambda d: np.array(d['p'])

def encosta(bk, outro, side='D', d=3.0, faixa=None, eixo=1, escolha='maior', name=None, oname=None, oside='D', rmax=12):
    """região do osso bk encostada em outro osso (articulações: o modelo está em posição anatômica)"""
    B = bone(bk, side, name); V = B['V']
    OV = np.vstack([m['V'] for m in mesh(outro, oside, oname, E)])
    dist, _ = cKDTree(OV).query(V)
    ok = dist <= max(d, dist.min() + 1.5)
    if faixa: ok &= band(V, *faixa, axis=eixo)
    idx = np.where(ok)[0]
    if not len(idx): raise ValueError(f'sem contato {bk} {outro}')
    cl = clusters(V[idx], 9.0)
    g = max(cl, key=len) if escolha == 'maior' else max(cl, key=lambda c: (V[idx[c]] @ vec(escolha)).mean())
    return result(B, idx[g], f'encosta em {outro}' + (f' ({oname})' if oname else ''), rmax=rmax)

def encontro(bk, outros, side='D', name=None, filtro=None, r=7):
    """ponto do osso bk mais próximo de todos os outros ao mesmo tempo (ex.: ptério)"""
    B = bone(bk, side, name); V = B['V']; ok = np.ones(len(V), bool) if filtro is None else filtro(V)
    D = np.max([cKDTree(np.vstack([m['V'] for m in mesh(k, sd, None, E)])).query(V)[0] for k, sd in outros], axis=0)
    D[~ok] = np.inf; j = int(np.argmin(D))
    return dict(m=B['meta']['id'], p=[round(float(x), 1) for x in V[j]], r=r, como='encontro de ' + ', '.join(k for k, _ in outros))

def regras():
    A = {}
    # ---------- membro superior (direito) ----------
    A['tuberculo-maior'] = contato('umero', ['supraespinal', 'infraespinal', 'redondo-menor'], faixa=(.85, 1), escolha='lat')
    A['tuberculo-menor'] = contato('umero', ['subescapular'], faixa=(.85, 1), escolha='ant')
    A['processo-coracoide'] = extremo('escapula', 'ant', r=8)
    A['acromio'] = extremo('escapula', 'lat+sup', r=9)
    A['tuberculo-infraglenoidal'] = contato('escapula', ['triceps-braquial'], escolha='sup', rmax=8)
    gl = extremo('escapula', 'lat', faixa=(.55, .9))
    B = bone('escapula'); V = B['V']; near = np.where(np.linalg.norm(V - P(gl), axis=1) < 22)[0]
    A['tuberculo-supraglenoidal'] = ponto('escapula', V[near[np.argmax(V[near, 1])]], r=6, como='topo da cavidade glenoidal')
    A['tuberosidade-deltoidea'] = contato('umero', ['deltoide'], faixa=(.45, .8), escolha='lat')
    A['epicondilo-medial'] = extremo('umero', 'med', faixa=(0, .15), r=8)
    A['epicondilo-lateral'] = extremo('umero', 'lat', faixa=(0, .15), r=8)
    A['crista-supraepicondilar-lateral'] = contato('umero', ['braquiorradial'], faixa=(.12, .4), escolha='lat')
    A['sulco-intertubercular'] = contato('umero', ['biceps-braquial'], faixa=(.75, .97), escolha='ant', rmax=7)
    A['colo-cirurgico-umero'] = extremo('umero', 'lat+post', faixa=(.82, .86), r=10)
    A['sulco-nervo-radial'] = extremo('umero', 'post+0.4lat', faixa=(.45, .6), r=12)
    em = P(A['epicondilo-medial']); B = bone('umero'); V = B['V']; near = np.where(np.linalg.norm(V - em, axis=1) < 16)[0]
    A['sulco-nervo-ulnar'] = ponto('umero', V[near[np.argmin(V[near, 2])]], r=7, como='face posterior do epicôndilo medial')
    A['olecrano'] = extremo('ulna', 'sup+0.3post', r=9)
    A['processo-coronoide-ulna'] = contato('ulna', ['braquial'], faixa=(.75, 1), escolha='ant', rmax=9)
    A['tuberosidade-do-radio'] = contato('radio', ['biceps-braquial'], faixa=(.7, 1), escolha='maior', rmax=9)
    A['processo-estiloide-radio'] = extremo('radio', 'inf+0.6lat', r=6)
    P_PIS = centro('carpo', name='Pisiforme', r=7)  # o pisiforme é osso (structures.json); o ponto só serve para o canal ulnar
    A['hamulo-hamato'] = extremo('carpo', 'ant', name='Hamato', r=5)
    ret = verts('retinaculo-flexores', 'D', None, E).mean(0); cap = bone('carpo', name='Capitato')['V'].mean(0)
    A['tunel-do-carpo'] = dict(m=bone('carpo', name='Capitato')['meta']['id'], p=[round(float(x), 1) for x in (ret + cap) / 2], r=9, como='entre o retináculo dos flexores e o capitato', solto=True)
    A['canal-ulnar'] = dict(m=bone('carpo', name='Pisiforme')['meta']['id'], p=[round(float(x), 1) for x in (P(P_PIS) + P(A['hamulo-hamato'])) / 2], r=7, como='entre pisiforme e hâmulo do hamato', solto=True)
    A['tabaqueira-anatomica'] = extremo('carpo', 'lat+0.7post', name='Escafoide', r=9)
    ep = (P(A['epicondilo-medial']) + P(A['epicondilo-lateral'])) / 2
    A['fossa-cubital'] = entao(ponto('umero', ep), [0, -12, 22], r=20, como='+ deslocado à frente da prega do cotovelo')
    # escápula: incisura = ponto mais baixo da margem superior entre a base do coracoide e o ângulo superior
    B = bone('escapula'); V = B['V']; cor = P(A['processo-coracoide'])
    sel = (V[:, 0] > cor[0] + 8) & (V[:, 0] < cor[0] + 40) & (V[:, 2] < cor[2] - 15)
    xs = np.linspace(V[sel, 0].min(), V[sel, 0].max(), 12); prof = []
    for a, b in zip(xs[:-1], xs[1:]):
        s = np.where(sel & (V[:, 0] >= a) & (V[:, 0] < b))[0]
        if len(s): prof.append(s[np.argmax(V[s, 1])])
    tops = V[prof, 1]; k = int(np.argmin(tops[1:-1])) + 1
    A['incisura-da-escapula'] = ponto('escapula', V[prof[k]], r=7, como='ponto mais baixo da margem superior, medial ao coracoide')
    # ---------- pelve e membro inferior ----------
    A['crista-iliaca'] = extremo('osso-do-quadril', 'sup', r=12)
    li = verts('ligamento-inguinal', 'D', None, E)
    A['eias'] = ponto('osso-do-quadril', li[np.argmin(li[:, 0])], r=7, como='extremidade lateral do ligamento inguinal')
    A['tuberculo-pubico'] = ponto('osso-do-quadril', li[np.argmax(li[:, 0])], r=6, como='extremidade medial do ligamento inguinal')
    A['eiai'] = contato('osso-do-quadril', ['reto-femoral'], escolha='sup', rmax=8)
    A['tuber-isquiatico'] = contato('osso-do-quadril', ['semitendineo', 'semimembranaceo', 'biceps-femoral'], escolha='inf', rmax=12)
    A['espinha-isquiatica'] = contato('osso-do-quadril', ['gemeo-superior'], escolha='post', rmax=7)
    A['trocanter-maior'] = contato('femur', ['gluteo-medio', 'gluteo-minimo'], faixa=(.85, 1), escolha='lat')
    A['trocanter-menor'] = contato('femur', ['psoas-maior', 'iliaco'], faixa=(.75, .95), escolha='med', rmax=9)
    A['linha-aspera'] = extremo('femur', 'post', faixa=(.4, .6), r=12)
    A['tuberculo-do-adutor'] = extremo('femur', 'med+0.6sup', faixa=(0, .15), r=7)
    A['tuberosidade-da-tibia'] = extremo('tibia', 'ant', faixa=(.8, .92), r=9)
    A['pata-de-ganso'] = contato('tibia', ['sartorio', 'gracil', 'semitendineo'], faixa=(.7, .95), escolha='med')
    A['tuberculo-gerdy'] = contato('tibia', ['trato-iliotibial'], faixa=(.8, 1), escolha='ant', rmax=8)
    A['cabeca-fibula'] = extremo('fibula', 'sup', r=9)
    A['colo-da-fibula'] = extremo('fibula', 'lat', faixa=(.88, .93), r=8)
    A['maleolo-lateral-sulco'] = extremo('fibula', 'post', faixa=(0, .08), r=7)
    mm = extremo('tibia', 'med', faixa=(0, .08), r=8)
    A['tunel-do-tarso'] = entao(mm, [0, -16, -14], r=13, como='+ atrás e abaixo do maléolo medial')
    A['fossa-poplitea'] = entao(extremo('femur', 'post', faixa=(.02, .1)), [0, -10, -22], r=22, como='+ atrás da articulação do joelho')
    A['tuberosidade-calcaneo'] = extremo('calcaneo', 'post', r=10)
    A['sustentaculo-do-talus'] = extremo('calcaneo', 'med', r=7)
    A['tuberosidade-navicular'] = extremo('tarso', 'med', name='Navicular', r=6)
    A['base-5-metatarsal'] = extremo('metatarsais', 'lat+0.5post', name='5º metatarsal', r=6)
    A['cuneiforme-medial'] = contato('tarso', ['tibial-anterior'], name='Cuneiforme medial', escolha='med', rmax=8)
    # ---------- crânio, pescoço e tronco ----------
    A['processo-mastoide'] = contato('temporal', ['esternocleidomastoideo'], escolha='inf', rmax=10)
    A['processo-estiloide-temporal'] = contato('temporal', ['estilo-hioideo'], escolha='inf', rmax=6)
    A['forame-estilomastoideo'] = ponto('temporal', (P(A['processo-mastoide']) + P(A['processo-estiloide-temporal'])) / 2, r=5, como='entre o processo estiloide e o mastoide')
    A['linha-nucal-superior'] = contato('occipital', ['trapezio', 'esplenio'], side='D', escolha='sup', rmax=14)
    A['linha-nucal-inferior'] = contato('occipital', ['reto-posterior-maior-da-cabeca', 'reto-posterior-menor-da-cabeca'], side='D', escolha='maior', rmax=12)
    A['processo-coronoide-mandibula'] = extremo('mandibula', 'sup+ant', side=None, r=7, filtro=lambda V: V[:, 0] < -30)
    A['ramo-angulo-mandibula'] = contato('mandibula', ['masseter'], side='D', escolha='inf', rmax=14)
    A['fovea-pterigoidea'] = contato('mandibula', ['pterigoideo-lateral'], side='D', escolha='sup', rmax=6)
    A['corpo-do-hioide'] = extremo('hioide', 'ant', side=None, r=8)
    A['forame-magno'] = passagem('bulbo', 'occipital', 'occipital', side=None, r=16)
    A['canal-optico'] = passagem('nervo-optico', 'esfenoide', 'esfenoide', side='D', r=5, eside='D')
    A['forame-jugular'] = ponto('temporal', verts('jugular-interna', 'D', None, Vc)[np.argmax(verts('jugular-interna', 'D', None, Vc)[:, 1])], r=7, como='topo da veia jugular interna')
    et = bone('etmoide', None)['V']; s = np.where((et[:, 0] < -3) & (et[:, 0] > -9))[0]
    A['lamina-cribriforme'] = ponto('etmoide', et[s[np.argmax(et[s, 1])]], side=None, r=6, como='topo do etmoide ao lado da crista etmoidal')
    A['tuberculo-escaleno'] = contato('costelas', ['escaleno-anterior'], name='1ª costela', escolha='maior', rmax=7)
    A['processo-xifoide'] = centro('esterno', side=None, name='Processo xifoide', r=8)
    A['processos-espinhosos-c7-t12'] = extremo('vertebras-cervicais', 'post', side=None, name='Vértebra C7', r=8)
    # canal vertebral: centro do maior vão, no plano mediano, entre o corpo e o arco de T6
    B = bone('vertebras-toracicas', None, 'Vértebra T6'); V = B['V']; sel = V[(np.abs(V[:, 0]) < 5) & band(V, .35, .65)]
    z = np.sort(sel[:, 2]); g = int(np.argmax(np.diff(z))); zc = (z[g] + z[g + 1]) / 2
    A['canal-vertebral'] = dict(m=B['meta']['id'], p=[0.0, round(float(np.median(sel[:, 1])), 1), round(float(zc), 1)], r=round(float((z[g + 1] - z[g]) / 2), 1), como='centro do forame vertebral de T6 (vão entre corpo e arco)', solto=True)
    A['sulco-da-costela'] = extremo('costelas', 'lat+inf', name='6ª costela', r=7)
    # ---------- acrescentados com as pranchas da turma (dez/2026) ----------
    mid = lambda V: np.abs(V[:, 0]) < 2.5
    A['glabela'] = extremo('frontal', 'ant', side=None, faixa=(.05, .35), r=8, filtro=mid)
    A['bregma'] = extremo('frontal', 'post', side=None, faixa=(.85, 1), r=8, filtro=mid)
    A['lambda'] = extremo('occipital', 'sup', side=None, r=8, filtro=mid)
    A['pterio'] = encontro('esfenoide', [('frontal', ''), ('parietal', 'D'), ('temporal', 'D')], side=None, filtro=lambda V: V[:, 0] < -30, r=9)
    A['crista-etmoidal'] = extremo('etmoide', 'sup', side=None, r=5, filtro=lambda V: np.abs(V[:, 0]) < 3)
    cab = extremo('mandibula', 'sup+0.5post', side=None, r=7, filtro=lambda V: V[:, 0] < -30)
    A['fossa-mandibular'] = ponto('temporal', P(cab), r=7, como='temporal junto à cabeça da mandíbula')
    A['meato-acustico-externo'] = entao(ponto('temporal', (P(A['fossa-mandibular']) + P(A['processo-mastoide'])) / 2), [0, 6, 0], r=6, como='+ entre a fossa mandibular e o processo mastoide')
    A['condilo-occipital'] = encosta('occipital', 'atlas', side=None, oside=None, escolha='lat', rmax=8)
    A['arco-zigomatico'] = contato('zigomatico', ['masseter'], escolha='post', rmax=7)
    A['espinhas-geniais'] = contato('mandibula', ['genio-hioideo'], side=None, escolha='maior', rmax=5)
    A['linha-milo-hioidea'] = contato('mandibula', ['milo-hioideo'], side=None, escolha='lat', rmax=10)
    A['processo-pterigoide'] = contato('esfenoide', ['pterigoideo-lateral'], side=None, escolha='lat', rmax=8)
    A['forame-palatino-maior'] = extremo('palatino', 'inf+0.4lat', r=4)
    A['tuberculo-anterior-atlas'] = extremo('atlas', 'ant', side=None, r=5)
    A['tuberculo-posterior-atlas'] = extremo('atlas', 'post', side=None, r=5)
    A['processo-transverso-atlas'] = extremo('atlas', 'lat', side=None, r=6)
    A['dente-axis'] = extremo('axis', 'sup', side=None, r=5)
    A['processo-espinhoso-axis'] = extremo('axis', 'post', side=None, r=6)
    A['promontorio-sacro'] = extremo('sacro', 'ant', side=None, faixa=(.8, 1), r=8, filtro=mid)
    A['face-auricular'] = encosta('sacro', 'osso-do-quadril', side=None, oside='D', escolha='lat', rmax=14)
    A['crista-sacral-mediana'] = extremo('sacro', 'post', side=None, faixa=(.35, .75), r=8, filtro=mid)
    A['incisura-jugular'] = extremo('esterno', 'sup', side=None, name='Manúbrio do esterno', r=6, filtro=mid)
    A['angulo-esterno'] = encosta('esterno', 'esterno', side=None, name='Manúbrio do esterno', oside=None, oname='Corpo do esterno', escolha='ant', rmax=7)
    A['incisura-clavicular'] = encosta('esterno', 'clavicula', side=None, name='Manúbrio do esterno', escolha='maior', rmax=7)
    A['tuberculo-costela'] = encosta('costelas', 'vertebras-toracicas', name='6ª costela', oside=None, oname='Vértebra T6', escolha='post', rmax=6)
    A['cabeca-costela'] = encosta('costelas', 'vertebras-toracicas', name='6ª costela', oside=None, oname='Vértebra T6', escolha='ant', rmax=6)
    A['angulo-costela'] = contato('costelas', ['iliocostal'], name='6ª costela', escolha='lat', rmax=8)
    A['sulco-subclavio'] = contato('clavicula', ['subclavio'], escolha='maior', rmax=10)
    CV = bone('clavicula')['V']; lat_t = CV[np.argmin(CV[:, 0])]; med_t = CV[np.argmax(CV[:, 0])]
    dl = lambda lo, hi: (lambda V: (np.linalg.norm(V - lat_t, axis=1) >= lo) & (np.linalg.norm(V - lat_t, axis=1) <= hi))
    A['impressao-costoclavicular'] = extremo('clavicula', 'inf', r=7, filtro=lambda V: np.linalg.norm(V - med_t, axis=1) <= 22)
    A['tuberculo-conoide'] = extremo('clavicula', 'inf+post', r=6, filtro=dl(32, 50))
    A['linha-trapezoidea'] = extremo('clavicula', 'inf', r=6, filtro=dl(12, 30))
    SV = bone('escapula')['V']; x0, x1 = SV[:, 0].min(), SV[:, 0].max()
    A['espinha-escapula'] = extremo('escapula', 'post', faixa=(.6, .85), r=10, filtro=lambda V: (V[:, 0] > x0 + .35 * (x1 - x0)) & (V[:, 0] < x0 + .75 * (x1 - x0)))
    A['fossa-supraespinal'] = contato('escapula', ['supraespinal'], escolha='maior', rmax=14)
    A['fossa-infraespinal'] = contato('escapula', ['infraespinal'], escolha='maior', rmax=16)
    A['fossa-subescapular'] = contato('escapula', ['subescapular'], escolha='maior', rmax=16)
    A['angulo-inferior-escapula'] = extremo('escapula', 'inf', r=8)
    A['angulo-superior-escapula'] = contato('escapula', ['levantador-da-escapula'], escolha='sup', rmax=8)
    A['margem-medial-escapula'] = contato('escapula', ['romboide-maior'], escolha='maior', rmax=12)
    A['cavidade-glenoidal'] = encosta('escapula', 'umero', escolha='maior', d=6, rmax=12)
    A['crista-tuberculo-maior'] = contato('umero', ['peitoral-maior'], escolha='maior', rmax=9)
    A['crista-tuberculo-menor'] = contato('umero', ['redondo-maior'], escolha='maior', rmax=8)
    A['crista-supraepicondilar-medial'] = extremo('umero', 'med', faixa=(.18, .3), r=8)
    A['capitulo-umero'] = encosta('umero', 'radio', escolha='maior', d=4, rmax=8)
    A['troclea-umero'] = encosta('umero', 'ulna', escolha='inf', d=4, rmax=9)
    A['fossa-olecrano'] = ponto('umero', P(A['olecrano']), r=8, como='úmero junto à ponta do olécrano (cotovelo estendido)')
    A['incisura-troclear'] = encosta('ulna', 'umero', escolha='maior', d=4, rmax=9)
    A['incisura-radial'] = encosta('ulna', 'radio', faixa=(.75, 1), escolha='maior', d=4, rmax=6)
    A['cabeca-radio'] = extremo('radio', 'sup', r=8)
    A['trapezio-osso'] = extremo('carpo', 'ant', name='Trapézio (osso)', r=6)
    A['eips'] = extremo('osso-do-quadril', 'post', faixa=(.6, .85), r=8)
    QV = bone('osso-do-quadril')['V']; wb = QV[band(QV, .62, .88)]; cy, cz = np.median(wb[:, 1]), np.quantile(wb[:, 2], .68)
    near = wb[np.hypot(wb[:, 1] - cy, wb[:, 2] - cz) < 10]
    A['fossa-iliaca'] = dict(ponto('osso-do-quadril', near[np.argmax(near[:, 0])], r=16), como='meio da face interna da asa do ílio')
    A['acetabulo'] = encosta('osso-do-quadril', 'femur', escolha='maior', d=5, rmax=16)
    A['ramo-isquiopubico'] = contato('osso-do-quadril', ['gracil', 'adutor-curto'], escolha='maior', rmax=10)
    A['face-sinfisial'] = extremo('osso-do-quadril', 'med', r=8)
    A['cabeca-femur'] = encosta('femur', 'osso-do-quadril', escolha='maior', d=5, rmax=14)
    A['fovea-cabeca-femur'] = extremo('femur', 'med', faixa=(.85, 1), r=5)
    A['colo-femur'] = ponto('femur', (P(A['cabeca-femur']) + P(A['trocanter-maior'])) / 2, r=10, como='entre a cabeça e o trocanter maior')
    A['crista-intertrocanterica'] = contato('femur', ['quadrado-femoral'], escolha='maior', rmax=10)
    A['fossa-trocanterica'] = contato('femur', ['obturador-externo'], escolha='maior', rmax=7)
    A['tuberosidade-glutea'] = contato('femur', ['gluteo-maximo'], escolha='maior', rmax=10)
    em = extremo('tibia', 'sup', r=7)
    A['eminencia-intercondilar'] = em
    A['fossa-intercondilar'] = ponto('femur', P(em), r=9, como='fêmur logo acima da eminência intercondilar')
    A['linha-soleo'] = contato('tibia', ['soleo'], escolha='maior', rmax=10)
    A['maleolo-medial'] = mm
    A['sulco-maleolar-tibia'] = extremo('tibia', 'post+0.5med', faixa=(0, .08), r=6)
    A['incisura-fibular'] = encosta('tibia', 'fibula', faixa=(0, .12), escolha='maior', d=4, rmax=8)
    A['margem-anterior-tibia'] = extremo('tibia', 'ant', faixa=(.35, .65), r=9)
    A['maleolo-lateral'] = extremo('fibula', 'inf', r=8)
    A['troclea-talus'] = encosta('talus', 'tibia', escolha='maior', d=4, rmax=10)
    A['cabeca-talus'] = encosta('talus', 'tarso', oname='Navicular', escolha='maior', d=4, rmax=8)
    A['sulco-cuboide'] = extremo('tarso', 'inf+0.3lat', name='Cuboide', r=6)
    # ---------- segunda leva (dez/2026): forames, espaços e regiões entre estruturas ----------
    def perto_de(bk, pt, side='D', name=None, r=6, como='', filtro=None):
        B = bone(bk, side, name); V = B['V']; ok = np.ones(len(V), bool) if filtro is None else filtro(V)
        idx = np.where(ok)[0]; j = idx[np.argmin(np.linalg.norm(V[idx] - pt, axis=1))]
        return dict(m=B['meta']['id'], p=[round(float(x), 1) for x in V[j]], r=r, como=como)
    def solto(d): d = dict(d); d['solto'] = True; return d
    hip = verts('hipofise', None, None, Vc).mean(0)
    A['sela-turca'] = perto_de('esfenoide', hip, side=None, r=7, como='esfenoide logo abaixo da hipófise')
    OC = bone('occipital', None)['V']; m0 = np.abs(OC[:, 0]) < 3
    sel = m0 & (np.abs(OC[:, 1] - P(A['linha-nucal-superior'])[1]) < 5)
    A['protuberancia-occipital-interna'] = perto_de('occipital', OC[sel][np.argmax(OC[sel][:, 2])], side=None, r=7, como='face interna do occipital na altura da protuberância externa')
    A['forame-cego'] = solto(perto_de('frontal', P(A['crista-etmoidal']) + [0, 0, 7], side=None, r=4, como='à frente da crista etmoidal'))
    A['hamulo-pterigoideo'] = extremo('esfenoide', 'inf', side=None, r=4, filtro=lambda V: (V[:, 0] < -6) & (V[:, 0] > -16))
    A['canal-hipoglosso'] = solto(perto_de('occipital', P(A['condilo-occipital']) + [0, 7, 0], side=None, r=4, como='acima do côndilo occipital'))
    # mandíbula: dentes inferiores direitos, do incisivo central para trás
    T = [m for m in mesh('dentes', 'D', None, Vc)]; ylow = np.median([t['V'].mean(0)[1] for t in T])
    low = sorted([t['V'] for t in T if t['V'].mean(0)[1] < ylow], key=lambda V: -V.mean(0)[2])
    MV = bone('mandibula', None)['V']
    if len(low) >= 5:
        tz = low[4].mean(0)[2]; lat = MV[(np.abs(MV[:, 2] - tz) < 3) & (MV[:, 0] < -15)]
        lat = lat[lat[:, 0] < np.percentile(lat[:, 0], 40)]; ymid = (lat[:, 1].min() + low[4][:, 1].min()) / 2
        A['forame-mentual'] = perto_de('mandibula', [lat[:, 0].min(), ymid, tz], side=None, r=5, como='face lateral da mandíbula abaixo do 2º pré-molar, no meio da altura do corpo', filtro=lambda V: V[:, 0] < -15)
    cor_, con_ = P(A['processo-coronoide-mandibula']), P(cab)
    ram = MV[(MV[:, 0] < -30) & (MV[:, 2] < cor_[2] + 2) & (MV[:, 2] > con_[2] - 2)]
    zb = np.linspace(con_[2], cor_[2], 10); tops = []
    for a, b in zip(zb[:-1], zb[1:]):
        q = ram[(ram[:, 2] >= min(a, b)) & (ram[:, 2] < max(a, b))]
        if len(q): tops.append(q[np.argmax(q[:, 1])])
    tops = np.array(tops); A['incisura-mandibula'] = perto_de('mandibula', tops[1 + np.argmin(tops[1:-1, 1])], side=None, r=5, como='ponto mais baixo entre o processo coronoide e o condilar')
    rm = MV[(MV[:, 0] < -30) & (MV[:, 1] < tops[:, 1].min() - 5) & (MV[:, 1] > MV[:, 1].min() + 15) & (MV[:, 2] < cor_[2] - 4)]
    cen = np.median(rm, 0); med = rm[np.abs(rm[:, 2] - cen[2]) < 4]; med = med[np.abs(med[:, 1] - cen[1]) < 5]
    fm = med[np.argmax(med[:, 0])]
    A['forame-da-mandibula'] = perto_de('mandibula', fm, side=None, r=5, como='meio da face medial do ramo')
    A['lingula-mandibula'] = solto(perto_de('mandibula', fm + [0, 4, 3], side=None, r=4, como='logo acima e à frente do forame da mandíbula'))
    # órbita: a partir do bulbo do olho direito
    EV = verts('bulbo-do-olho', None, None, N); EV = EV[EV[:, 0] < 0]; ec = EV.mean(0); er = np.percentile(np.linalg.norm(EV - ec, axis=1), 90)
    def parede(bk, d, side='D', r=6, como=''):
        B = bone(bk, side); V = B['V']; dist = np.linalg.norm(V - ec, axis=1); ok = dist < er + 9
        u = vec(d); sc = ((V - ec) / dist[:, None]) @ u; sc[~ok] = -9; j = int(np.argmax(sc))
        return dict(m=B['meta']['id'], p=[round(float(x), 1) for x in V[j]], r=r, como=como or f'parede da órbita ({d}) junto ao bulbo do olho')
    A['fossa-glandula-lacrimal'] = parede('frontal', 'sup+lat+0.4ant', side=None, r=7)
    A['fossa-saco-lacrimal'] = centro('lacrimal', r=5)
    A['forames-etmoidais'] = encontro('etmoide', [('frontal', '')], side=None, r=5, filtro=lambda V: (V[:, 0] < -8) & (np.abs(V[:, 2] - ec[2]) < 14) & (V[:, 1] > ec[1] - 2))
    A['fissura-orbital-inferior'] = encontro('maxila', [('esfenoide', '')], r=6, filtro=lambda V: (np.linalg.norm(V - ec, axis=1) < er + 14) & (V[:, 1] < ec[1]))
    MX = bone('maxila')['V']; s1 = MX[(np.abs(MX[:, 0] - ec[0]) < 3)]; s1 = s1[s1[:, 2] > s1[:, 2].max() - 12]
    A['forame-infraorbital'] = perto_de('maxila', [ec[0], s1[:, 1].max() - 9, s1[:, 2].max()], r=5, como='face anterior da maxila cerca de 9 mm abaixo da margem infraorbital, na linha da pupila', filtro=lambda V: V[:, 2] > s1[:, 2].max() - 8)
    FR = bone('frontal', None)['V']; xs = ec[0] + 5; s2 = FR[(np.abs(FR[:, 0] - xs) < 3) & (FR[:, 1] > ec[1])]; s2 = s2[s2[:, 2] > s2[:, 2].max() - 8]
    A['forame-supraorbital'] = perto_de('frontal', s2[np.argmin(s2[:, 1])], side=None, r=5, como='margem supraorbital, na união do terço medial com os dois terços laterais')
    A['forame-zigomaticofacial'] = extremo('zigomatico', 'ant+lat', faixa=(.2, .5), r=4)
    # coluna
    C5 = bone('vertebras-cervicais', None, 'Vértebra C5')['V']; mid5 = band(C5, .3, .7)
    tp = C5[mid5 & (C5[:, 0] < -14) & (C5[:, 0] > -26)]
    A['forame-transversario'] = solto(perto_de('vertebras-cervicais', tp.mean(0), side=None, name='Vértebra C5', r=4, como='meio do processo transverso direito de C5'))
    dk = [m for m in mesh('disco-intervertebral', None, 'Disco intervertebral L4–L5', E)][0]['V']
    pl = dk[np.argmax(dk @ vec('post+lat'))]
    A['forame-intervertebral'] = solto(dict(perto_de('vertebras-lombares', pl + [0, 0, -6], side=None, name='Vértebra L5', r=7), como='atrás do disco L4–L5, entre os pedículos de L4 e L5, lado direito'))
    SC = bone('sacro', None)['V']; ysc = SC[:, 1].min() + .17 * np.ptp(SC[:, 1])
    post = SC[(np.abs(SC[:, 1] - ysc) < 6)]; zp = post[:, 2].min()
    A['hiato-sacral'] = solto(perto_de('sacro', [0, ysc, zp + 2], side=None, r=6, como='face posterior do sacro, na linha mediana, na altura de S4–S5'))
    A['corno-sacral'] = extremo('sacro', 'post', side=None, faixa=(.08, .2), r=4, filtro=lambda V: (V[:, 0] < -3) & (V[:, 0] > -12))
    ys2 = SC[:, 1].min() + .42 * np.ptp(SC[:, 1])
    xs2 = -.25 * np.ptp(SC[:, 0]) / 2
    loc = SC[(np.abs(SC[:, 0] - xs2) < 4) & (np.abs(SC[:, 1] - ys2) < 4)]
    A['forames-sacrais'] = solto(perto_de('sacro', loc[np.argmax(loc[:, 2])], side=None, r=7, como='face anterior do sacro, lado direito, entre S2 e S3'))
    AT = bone('atlas', None)['V']; zc = AT[:, 2].mean()
    A['sulco-arteria-vertebral'] = extremo('atlas', 'sup', side=None, r=4, filtro=lambda V: (V[:, 0] < -9) & (V[:, 0] > -22) & (V[:, 2] < zc - 6))
    # região escapular e úmero
    TM, TMa = verts('redondo-menor', 'D', None, M), verts('redondo-maior', 'D', None, M)
    TL = verts('triceps-braquial', 'D', 'Tríceps braquial, cabeça longa', M); TLat = verts('triceps-braquial', 'D', 'Tríceps braquial, cabeça lateral', M)
    UV = bone('umero')['V']; cc = P(A['colo-cirurgico-umero'])
    def entre(Pa, Pb, alvo):
        a = Pa[np.argmin(np.linalg.norm(Pa - alvo, axis=1))]; b = Pb[np.argmin(np.linalg.norm(Pb - alvo, axis=1))]; return (a + b) / 2
    q = entre(TM, TMa, cc); A['espaco-quadrangular'] = solto(dict(ponto('umero', q, r=8), p=[round(float(x), 1) for x in q], como='entre redondo menor, redondo maior, cabeça longa do tríceps e colo cirúrgico'))
    ln = TL[np.argmax(TL[:, 1])]; t = entre(TM, TMa, ln + [12, 0, 0]); A['espaco-triangular'] = solto(dict(ponto('escapula', t, r=7), p=[round(float(x), 1) for x in t], como='medial à cabeça longa do tríceps, entre os redondos'))
    yb = TMa[TMa[:, 0] < cc[0] + 25][:, 1].min()
    it = entre(TL, TLat, np.array([cc[0] - 4, yb - 10, cc[2] - 20])); A['intervalo-triangular'] = solto(dict(ponto('umero', it, r=8), p=[round(float(x), 1) for x in it], como='abaixo do redondo maior, entre as cabeças longa e lateral do tríceps'))
    gp = P(A['cavidade-glenoidal']); SV2 = bone('escapula')['V']; dd = np.linalg.norm(SV2 - gp, axis=1); okk = (dd > 10) & (dd < 24)
    A['incisura-espinoglenoidal'] = solto(perto_de('escapula', SV2[okk][np.argmin(SV2[okk][:, 2])], r=6, como='atrás do colo da escápula, sob a base do acrômio'))
    A['colo-anatomico'] = perto_de('umero', (P(A['tuberculo-maior']) + P(A['cavidade-glenoidal'])) / 2, r=6, como='entre a cabeça (junto à cavidade glenoidal) e o tubérculo maior')
    # pelve e coxa
    PI = verts('piriforme', 'D', None, M); QV2 = bone('osso-do-quadril')['V']
    dpi, _ = cKDTree(QV2).query(PI); nt = PI[(dpi < 8) & (PI[:, 2] < np.quantile(QV2[:, 2], .3))]
    A['forame-isquiatico-maior-supra'] = solto(dict(ponto('osso-do-quadril', nt[np.argmax(nt[:, 1])], r=9), p=[round(float(x), 1) for x in nt[np.argmax(nt[:, 1])] + [0, 8, 0]], como='logo acima do piriforme, na incisura isquiática maior'))
    A['forame-isquiatico-maior-infra'] = solto(dict(ponto('osso-do-quadril', nt[np.argmin(nt[:, 1])], r=10), p=[round(float(x), 1) for x in nt[np.argmin(nt[:, 1])] + [0, -9, 0]], como='logo abaixo do piriforme, na incisura isquiática maior'))
    A['forame-isquiatico-menor'] = contato('osso-do-quadril', ['obturador-interno'], escolha='post', rmax=9)
    OE = verts('obturador-externo', 'D', None, M); do_, _ = cKDTree(OE).query(QV2); ring = QV2[do_ < 4]
    A['canal-obturatorio'] = perto_de('osso-do-quadril', ring[np.argmax(ring[:, 1])], r=6, como='parte mais alta do contorno do forame obturado (sulco obturatório)')
    LI = verts('ligamento-inguinal', 'D', None, E); IL = np.vstack([verts('iliaco', 'D', None, M), verts('psoas-maior', 'D', None, M)])
    LIs = LI[np.argsort(LI[:, 0])]; lm = LIs[int(.3 * (len(LIs) - 1))]
    A['lacuna-musculos'] = solto(dict(ponto('osso-do-quadril', lm, r=10), p=[round(float(x), 1) for x in lm + [0, -8, -6]], como='sob o ligamento inguinal, onde passa o iliopsoas'))
    AE = verts('iliaca-externa', 'D', None, Vc); da, _ = cKDTree(LI).query(AE); lv = AE[np.argmin(da)]
    A['lacuna-vasos'] = solto(dict(ponto('osso-do-quadril', lv, r=8), p=[round(float(x), 1) for x in lv], como='onde a artéria ilíaca externa passa sob o ligamento inguinal'))
    VM, AM = verts('vasto-medial', 'D', None, M), verts('adutor-magno', 'D', 'Adutor magno', M) if any(m['meta']['n'] == 'Adutor magno' for m in mesh('adutor-magno', 'D', None, M)) else verts('adutor-magno', 'D', None, M)
    FV = bone('femur')['V']; ya = FV[:, 1].min() + .45 * np.ptp(FV[:, 1])
    vm, am = VM[np.abs(VM[:, 1] - ya) < 6], AM[np.abs(AM[:, 1] - ya) < 6]
    if len(vm) and len(am):
        dv, jj = cKDTree(am).query(vm); k = int(np.argmin(dv)); c = (vm[k] + am[jj[k]]) / 2
        A['canal-dos-adutores'] = solto(dict(ponto('femur', c, r=10), p=[round(float(x), 1) for x in c], como='entre o vasto medial e os adutores, sob o sartório, no terço médio da coxa'))
    A['hiato-dos-adutores'] = solto(extremo('femur', 'post+med', faixa=(.27, .33), r=9))
    A['eipi'] = extremo('osso-do-quadril', 'post', faixa=(.5, .6), r=6)
    yt = P(A['trocanter-menor'])[1] + .35 * (P(A['trocanter-maior'])[1] - P(A['trocanter-menor'])[1]); fb = FV[np.abs(FV[:, 1] - yt) < 3]
    A['linha-intertrocanterica'] = perto_de('femur', fb[np.argmax(fb[:, 2])], r=8, como='face anterior do fêmur entre os trocanteres')
    # ---------- revisão de precisão (dez/2026): cada acidente conferido em vistas aproximadas (oficina/acid_revisar.py) ----------
    # Onde a malha é grosseira, usamos raios (função raio) para achar a superfície de verdade em vez de um vértice solto.
    def pt(q, k=None, r=6, como='', side='D', name=None, solto_=False):
        bk = k
        d = dict(m=bone(bk, side, name)['meta']['id'], p=[round(float(x), 1) for x in q], r=r, como=como)
        return solto(d) if solto_ else d
    FRENTE, TRAS, LAT = np.array([0, 0, -1.]), np.array([0, 0, 1.]), np.array([1., 0, 0])   # direção do raio (de fora para dentro)
    # úmero: tubérculo maior = ponto mais lateral; tubérculo menor = ponto mais anterior; sulco = vale do perfil anterior entre os dois
    A['tuberculo-maior'] = extremo('umero', 'lat', faixa=(.88, .97), r=9)
    A['tuberculo-menor'] = extremo('umero', 'ant', faixa=(.86, .94), r=7)
    tM, tm = P(A['tuberculo-maior']), P(A['tuberculo-menor'])
    xa, xb = tM[0] + 5, tm[0]; achados = []
    for y in np.arange(tm[1] - 8, tm[1] + 5, 2.):
        xs = np.arange(xa, xb + .1, 1.); hs = [raio('umero', [x, y, 400], FRENTE) for x in xs]
        if any(h is None for h in hs): continue
        z = np.array([h[2] for h in hs]); dz = z - (z[0] + (z[-1] - z[0]) * (xs - xs[0]) / (xs[-1] - xs[0]))
        j = int(np.argmin(dz)); achados.append((dz[j], hs[j]))
    if achados:
        xs_ = np.median([h[0] for _, h in achados]); ys_ = tm[1] - 3
        A['sulco-intertubercular'] = pt(raio('umero', [xs_, ys_, 400], FRENTE), 'umero', 6, 'vale do perfil anterior entre os tubérculos maior e menor (raios de frente)')
    # EIAI: parte mais anterior da origem do reto femoral (cabeça reta), levada à superfície anterior
    QB = bone('osso-do-quadril'); dq, _ = cKDTree(verts('reto-femoral', 'D', None, M)).query(QB['V'])
    rf = QB['V'][dq < 5]; q0 = rf[np.argmax(rf[:, 2])]
    A['eiai'] = pt(raio('osso-do-quadril', [q0[0], q0[1], 400], FRENTE), 'osso-do-quadril', 7, 'ponto mais anterior da origem do reto femoral (cabeça reta), acima do acetábulo')
    FV = bone('femur')['V']; ftop = FV[:, 1].max()
    A['trocanter-menor'] = extremo('femur', 'med+post', r=7, filtro=lambda V: (V[:, 1] < ftop - 48) & (V[:, 1] > ftop - 85))
    fe = P(extremo('femur', 'med', faixa=(0, .12)))
    A['tuberculo-do-adutor'] = extremo('femur', 'med', r=6, filtro=lambda V: (V[:, 1] > fe[1] + 9) & (V[:, 1] < fe[1] + 24))
    yt = P(A['tuberosidade-da-tibia'])[1]
    A['pata-de-ganso'] = extremo('tibia', 'med+0.6ant', r=8, filtro=lambda V: (V[:, 1] > yt - 14) & (V[:, 1] < yt + 1))
    cd = FV[band(FV, 0, .07)]; ylow = FV[:, 1].min()
    pp = np.array([cd[:, 0].mean(), ylow + 28, cd[:, 2].min() - 14])
    A['fossa-poplitea'] = solto(dict(ponto('femur', pp, r=18), p=[round(float(x), 1) for x in pp], como='atrás do joelho, entre os côndilos do fêmur, acima da linha articular'))
    CV = bone('calcaneo')['V']; TV = verts('talus', 'D', None, E)
    dct, _ = cKDTree(TV).query(CV); ct = CV[dct < 4]; st0 = ct[np.argmax(ct[:, 0])]
    A['sustentaculo-do-talus'] = extremo('calcaneo', 'med', r=7, filtro=lambda V: np.linalg.norm(V - st0, axis=1) < 16)
    # sulco da costela: corte fino da 6ª costela a ~65 mm da cabeça; ponto mais baixo da face interna
    RV = bone('costelas', 'D', '6ª costela')['V']; H = P(A['cabeca-costela']); dh = np.linalg.norm(RV - H, axis=1)
    seg = RV[(dh > 53) & (dh < 77)]; c0 = seg.mean(0); t = np.linalg.eigh(np.cov((seg - c0).T))[1][:, -1]
    sl = RV[np.abs((RV - c0) @ t) < 2.5]; sl = sl[np.linalg.norm(sl - c0, axis=1) < 15]; c = sl.mean(0)
    dn = np.array([0, -1., 0]); dn -= t * (dn @ t); dn /= np.linalg.norm(dn)
    inw = np.array([-c[0], 0, RV[:, 2].mean() - c[2]]); inw -= t * (inw @ t); inw -= dn * (inw @ dn); inw /= np.linalg.norm(inw)
    sd, si = (sl - c) @ dn, (sl - c) @ inw; ii = np.where(si > 1.5)[0]
    A['sulco-da-costela'] = pt(sl[ii[np.argmax(sd[ii])]], 'costelas', 6, 'parte baixa da face interna, junto à margem inferior (parte posterior da 6ª costela)', name='6ª costela')
    # glabela: ponto mais saliente da linha mediana do frontal, 8–25 mm acima do násio (junção frontonasal)
    NV = np.vstack([verts('nasal', sd_, None, E) for sd_ in ('D', 'E')]); yn = NV[:, 1].max()
    gl_ = [raio('frontal', [0, y, 400], FRENTE, side=None) for y in np.arange(yn + 8, yn + 25, 1.)]
    gl_ = [g for g in gl_ if g is not None]
    A['glabela'] = pt(max(gl_, key=lambda g: g[2]), 'frontal', 7, 'ponto mais saliente da linha mediana entre os arcos superciliares, acima do násio', side=None)
    # escápula: fossas medidas numa coluna da face posterior (raios de trás) e da face costal (raios de frente)
    SV = bone('escapula')['V']; gl = P(A['cavidade-glenoidal']); xm = SV[:, 0].max()
    x0 = xm + .35 * (gl[0] - xm); col = []
    for y in np.arange(SV[:, 1].max(), SV[:, 1].min(), -1.):
        h = raio('escapula', [x0, y, -300], TRAS)
        if h is not None: col.append(h)
    col = np.array(col); top, bot = col[0, 1], col[-1, 1]
    alto = col[col[:, 1] > top - 45]; crista = alto[np.argmin(alto[:, 2])][1]
    A['fossa-supraespinal'] = pt(raio('escapula', [x0, (top + crista) / 2, -300], TRAS), 'escapula', 10, 'meio da fossa acima da espinha (face posterior)')
    A['fossa-infraespinal'] = pt(raio('escapula', [x0 - 6, crista - .42 * (crista - bot), -300], TRAS), 'escapula', 14, 'meio da fossa abaixo da espinha (face posterior)')
    A['fossa-subescapular'] = pt(raio('escapula', [x0 - 6, (top + bot) / 2, 300], FRENTE), 'escapula', 14, 'meio da face costal (anterior) da escápula')
    # colo do fêmur: centro da cabeça por ajuste de esfera; ponto a 45% do caminho até o trocanter maior, na face anterior
    hv = FV[np.linalg.norm(FV - P(A['cabeca-femur']), axis=1) < 35]
    for _ in range(3):
        Am = np.c_[2 * hv, np.ones(len(hv))]; sol = np.linalg.lstsq(Am, (hv ** 2).sum(1), rcond=None)[0]; hc = sol[:3]; rr = np.sqrt(sol[3] + hc @ hc)
        hv = FV[np.abs(np.linalg.norm(FV - hc, axis=1) - rr) < 2.5]
    nk = hc + .45 * (P(A['trocanter-maior']) - hc)
    A['colo-femur'] = pt(raio('femur', [nk[0], nk[1], 400], FRENTE), 'femur', 8, 'face anterior do colo, entre a cabeça e o trocanter maior')
    ym = (P(A['trocanter-menor'])[1] + P(A['trocanter-maior'])[1]) / 2; lx0, lx1 = sorted([P(A['trocanter-menor'])[0], P(A['trocanter-maior'])[0]])
    fb = FV[(np.abs(FV[:, 1] - ym) < 3) & (FV[:, 0] > lx0) & (FV[:, 0] < lx1)]
    A['linha-intertrocanterica'] = perto_de('femur', fb[np.argmax(fb[:, 2])], r=7, como='face anterior do fêmur na altura média entre os trocanteres')
    # forame magno: centro do contorno (vértices do occipital junto ao bulbo)
    BV = verts('bulbo', None, None, N); OV = bone('occipital', None)['V']
    do_, _ = cKDTree(BV).query(OV); rim = OV[do_ < 8]
    if len(rim) > 10: A['forame-magno'] = solto(dict(A['forame-magno'], p=[round(float(x), 1) for x in rim.mean(0)], r=9, como='centro do contorno do forame magno'))
    # meato acústico externo: depressão na face lateral do temporal entre a fossa mandibular e o processo mastoide (raios laterais)
    fm, mp = P(A['fossa-mandibular']), P(A['processo-mastoide']); cel = []
    for y in np.arange(mp[1] - 2, fm[1] + 6, 1.):
        for z in np.arange(mp[2] + 10, fm[2] - 4, 1.):
            h = raio('temporal', [-300, y, z], LAT)
            if h is not None: cel.append(h)
    cel = np.array(cel); sup = np.median(cel[:, 0]); fundo = cel[cel[:, 0] > sup + 7]
    if len(fundo) > 4:
        yz = fundo[:, 1:].mean(0); borda = cel[(np.hypot(cel[:, 1] - yz[0], cel[:, 2] - yz[1]) > 6) & (np.hypot(cel[:, 1] - yz[0], cel[:, 2] - yz[1]) < 10)]
        A['meato-acustico-externo'] = pt([np.median(borda[:, 0]), yz[0], yz[1]], 'temporal', 5, 'abertura do meato na face lateral do temporal, atrás da fossa mandibular e acima do mastoide (raios laterais)', solto_=True)
    # forames sacrais: maior furo do lado direito do sacro (raios de frente que atravessam sem tocar osso)
    SCV = bone('sacro', None)['V']; furos = []
    for y in np.arange(SCV[:, 1].min(), SCV[:, 1].max(), 1.):
        for x in np.arange(-40, -3, 1.):
            if raio('sacro', [x, y, 400], FRENTE, side=None) is None: furos.append([x, y, 0])
    furos = np.array(furos)
    # descarta o "fora do osso": só furos cercados de osso dos dois lados em x e y
    def dentro(x, y): return all(raio('sacro', [x + dx, y + dy, 400], FRENTE, side=None) is not None for dx, dy in ((9, 0), (-9, 0), (0, 9), (0, -9)))
    cl = [furos[c] for c in clusters(furos, 1.5) if len(c) >= 6]
    cl = [c for c in cl if dentro(*c[:, :2].mean(0))]
    if cl:
        g = max(cl, key=len); cx, cy = g[:, :2].mean(0); rr = np.sqrt(len(g) / np.pi)
        anel = [raio('sacro', [cx + (rr + 2.5) * np.cos(a_), cy + (rr + 2.5) * np.sin(a_), 400], FRENTE, side=None) for a_ in np.linspace(0, 2 * np.pi, 12, endpoint=False)]
        zz = np.median([h[2] for h in anel if h is not None])
        A['forames-sacrais'] = pt([cx, cy, zz], 'sacro', 5, 'um forame sacral anterior direito (abertura real do modelo)', side=None, solto_=True)
    # corrigidos à mão (21/12/2026): linhas nucais na altura da protuberância occipital externa e a meio caminho do forame magno; arco no ponto mais lateral
    A['linha-nucal-superior']['p'] = [-25.6, 1530.1, 6.5]
    A['linha-nucal-inferior']['p'] = [-16.9, 1512.9, 23.1]
    A['protuberancia-occipital-interna']['p'] = [-0.5, 1532.3, 8.3]
    A['arco-zigomatico']['p'] = [-61.1, 1510.2, 132.9]
    A['forame-intervertebral']['p'] = [-18.0, 961.6, 72.5]
    A['forame-transversario']['p'] = [-18.7, 1419.4, 85.0]
    A['cabeca-radio']['p'] = [-232.0, 1042.7, 78.1]
    return A

FALTAM = {  # sem regra confiável neste modelo: marcar depois no editor do atlas
    'fissura-orbital-superior': 'forame dentro da órbita, pouco nítido no modelo simplificado',
    'forame-redondo': 'base do crânio, pouco nítido', 'forame-oval': 'base do crânio, pouco nítido', 'forame-espinhoso': 'base do crânio, pouco nítido',
    'forame-lacerado': 'base do crânio', 'canal-carotico': 'sem a carótida interna no modelo', 'meato-acustico-interno': 'face interna da parte petrosa',
    'canal-hipoglosso': 'base do crânio', 'forame-supraorbital': 'pouco nítido', 'forame-infraorbital': 'pouco nítido', 'forame-mentual': 'pouco nítido',
    'forame-da-mandibula': 'pouco nítido', 'fissura-orbital-inferior': 'dentro da órbita', 'forame-transversario': 'vértebra cervical simplificada',
    'forame-intervertebral': 'espaço entre vértebras', 'hiato-sacral': 'a conferir', 'forames-sacrais': 'a conferir',
    'espaco-quadrangular': 'espaço entre músculos', 'espaco-triangular': 'espaço entre músculos', 'intervalo-triangular': 'espaço entre músculos',
    'forame-isquiatico-maior-supra': 'a conferir', 'forame-isquiatico-maior-infra': 'a conferir', 'forame-isquiatico-menor': 'a conferir',
    'canal-obturatorio': 'a conferir', 'forame-veia-cava': 'abertura do diafragma: o modelo não mostra os níveis T8/T10/T12 com segurança', 'hiato-esofagico': 'abertura do diafragma', 'hiato-aortico': 'abertura do diafragma', 'lacuna-musculos': 'a conferir', 'lacuna-vasos': 'a conferir', 'canal-dos-adutores': 'região da coxa', 'hiato-dos-adutores': 'a conferir',
    'protuberancia-occipital-interna': 'face interna do crânio', 'forame-cego': 'pequeno demais no modelo', 'sela-turca': 'a conferir no esfenoide',
    'hamulo-pterigoideo': 'pequeno demais no modelo', 'lingula-mandibula': 'pouco nítido', 'incisura-mandibula': 'a conferir', 'fossa-incisiva': 'pouco nítido',
    'forames-etmoidais': 'dentro da órbita', 'fossa-glandula-lacrimal': 'dentro da órbita', 'fossa-saco-lacrimal': 'dentro da órbita', 'forame-zigomaticofacial': 'pouco nítido',
    'sulco-arteria-vertebral': 'sem a artéria vertebral no modelo', 'corno-sacral': 'a conferir', 'incisura-espinoglenoidal': 'a conferir',
    'colo-anatomico': 'sulco pouco marcado no modelo', 'eipi': 'a conferir', 'linha-intertrocanterica': 'a conferir'}

if __name__ == '__main__':
    A = regras()
    # correções da revisão de dez/2026 (oficina/acid_fix_*.py, base: Moore; detalhes em oficina/revisao/*.md); None = remover
    import importlib
    for lote in ('ms', 'mi', 'cranio', 'tronco'):
        try: mod = importlib.import_module('acid_fix_' + lote); FIX = mod.FIX
        except ImportError: continue
        FALTAM.update(getattr(mod, 'FALTAM', {}))  # acidentes do lote sem posição segura (motivo)
        for k, v in FIX.items():
            if v is None: A.pop(k, None)
            else: A[k] = {**A.get(k, {}), **{kk: vv for kk, vv in v.items()}}
    ids = [l['id'] for l in json.load(open(f'{R}/data/landmarks.json'))['l']]
    A = {k: v for k, v in A.items() if k in ids}  # só o que é acidente em landmarks.json (os ossos do carpo são ossos)
    sem = [i for i in ids if i not in A]
    print(len(A), 'marcados;', len(sem), 'sem marcação:', sem)
    json.dump({'nota': 'Gerado por oficina/acidentes3d.py. Lado direito. p em mm (x=esquerda, y=cima, z=frente); r = raio do destaque.', 'a': A, 'faltam': {k: v for k, v in FALTAM.items() if k in sem}}, open(f'{R}/data/acidentes3d.json', 'w'), ensure_ascii=False, separators=(',', ':'))
