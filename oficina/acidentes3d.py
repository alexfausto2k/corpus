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
    A['pisiforme'] = centro('carpo', name='Pisiforme', r=7)
    A['hamulo-hamato'] = extremo('carpo', 'ant', name='Hamato', r=5)
    ret = verts('retinaculo-flexores', 'D', None, E).mean(0); cap = bone('carpo', name='Capitato')['V'].mean(0)
    A['tunel-do-carpo'] = dict(m=bone('carpo', name='Capitato')['meta']['id'], p=[round(float(x), 1) for x in (ret + cap) / 2], r=9, como='entre o retináculo dos flexores e o capitato', solto=True)
    A['canal-ulnar'] = dict(m=bone('carpo', name='Pisiforme')['meta']['id'], p=[round(float(x), 1) for x in (P(A['pisiforme']) + P(A['hamulo-hamato'])) / 2], r=7, como='entre pisiforme e hâmulo do hamato', solto=True)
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
    'canal-obturatorio': 'a conferir', 'forame-veia-cava': 'abertura do diafragma: o modelo não mostra os níveis T8/T10/T12 com segurança', 'hiato-esofagico': 'abertura do diafragma', 'hiato-aortico': 'abertura do diafragma', 'lacuna-musculos': 'a conferir', 'lacuna-vasos': 'a conferir', 'canal-dos-adutores': 'região da coxa', 'hiato-dos-adutores': 'a conferir'}

if __name__ == '__main__':
    A = regras()
    ids = [l['id'] for l in json.load(open(f'{R}/data/landmarks.json'))['l']]
    sem = [i for i in ids if i not in A]
    print(len(A), 'marcados;', len(sem), 'sem marcação:', sem)
    json.dump({'nota': 'Gerado por oficina/acidentes3d.py. Lado direito. p em mm (x=esquerda, y=cima, z=frente); r = raio do destaque.', 'a': A, 'faltam': {k: v for k, v in FALTAM.items() if k in sem}}, open(f'{R}/data/acidentes3d.json', 'w'), ensure_ascii=False, separators=(',', ':'))
