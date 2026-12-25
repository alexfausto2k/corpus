"""Peças que só as fichas usam (data/pecas.json), sem cartão próprio no Cadáver: músculos inteiros (o Cadáver tem um cartão por cabeça),
músculos fundos, vísceras compostas e câmaras do coração. id: pc:<m|v|n>-<id da ficha>.
corta = [y0, y1]: só o trecho do alvo entre essas alturas (mm) fica em coral. pts = ponto 3D no corpo todo em gesso (parte sem malha própria)."""
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MS = [x for g in json.load(open(f'{R}/atlas/manifest.json'))['groups'].values() for x in g['meshes']]
# ficha -> malhas do alvo, quando não são todas as da mesma chave
ALVO_M = {'iliopsoas': ['iliaco', 'psoas-maior'], 'flexor-curto-do-dedo-minimo-pe': None, 'triceps-sural': ['triceps-sural', 'gastrocnemio', 'soleo']}
FUNDOS = {'piramidal': {}, 'genio-hioideo': dict(vistas=[[0, -.9, .45], [0, -.6, .8]], minBox=120), 'reto-anterior-da-cabeca': dict(vistas=[[0, -.25, 1], [-.3, -.3, 1]], minBox=150)}
CR = ['frontal', 'parietal']
CEREBRO = 'giro-frontal-superior giro-frontal-medio giro-frontal-inferior giro-pre-central giros-orbitais giro-pos-central lobulo-parietal-superior giro-supramarginal giro-angular giro-temporal-superior giro-temporal-medio giro-temporal-inferior giro-fusiforme lobo-occipital insula giro-do-cingulo giro-para-hipocampal'.split()
def pecas(PESOS, SEIS, ossos_de, AJUSTE):
    base = dict(vista='ant', opM=1, opE=1, pesos=PESOS, vistas=SEIS, cor='#dc6a45', palido='#e2cabf')
    for m in json.load(open(f'{R}/data/muscles.json'))['m']:
        i = m['id']; X = [x for x in MS if x['s'] == 'mus' and x['k'] in (ALVO_M.get(i) or [i])]
        if i in ALVO_M and ALVO_M[i] is None or not X or len({x['n'] for x in X}) < 2 and i not in FUNDOS: continue
        ks = sorted({x['k'] for x in X}); viz = ossos_de(ks[0], X[0]['r'])
        if i in ('reto-anterior-da-cabeca',): viz = [q for q in viz if q not in ('mandibula', 'hioide')]
        o = base | dict(ids=[k + '|' + n + '|' + d for k in ks for n, d in sorted({(x['n'], x['side'] or '') for x in X if x['k'] == k}) if d != 'E'], lado='D' if X[0]['r'] in ('ms', 'mi') else None, sys=['esq', 'mus'], viz=viz, isolar=True, minBox=170 if X[0]['r'] in ('ms', 'mi') else 140 if X[0]['r'] == 'cabeca' else 200) | AJUSTE.get(i, {}) | FUNDOS.get(i, {})
        o['ids'] = [q.rstrip('|') for q in o['ids']]
        yield dict(id='pc:m-' + i, n=m['n'], k=i, s='mus', r=X[0]['r'], o=o)
    def v(i, n, sis, ids, s='car', tipo='v', **k):
        ex = {q: k.pop(q) for q in ('corta', 'pts') if q in k}; return dict(id=f'pc:{tipo}-{i}', n=n, k=i, s=s, r='', o=base | dict(sys=sis, ids=ids, minBox=120) | k) | ex
    CO = ['coracao', 'arterias-coronarias', 'veias-cardiacas', 'aorta', 'veia-cava-superior', 'veia-cava-inferior', 'arterias-pulmonares', 'veias-pulmonares']
    # câmaras: coração em gesso com o ponto na parede de cada uma (centro da valva atrioventricular e dos músculos papilares, malhas do próprio atlas)
    cam = lambda i, n, p, vista: v(i, n, ['car'], ['coracao'], cor=None, isolar=True, viz=[q for q in CO[3:6] if i != 'atrio-esquerdo' or q != 'aorta'] + ['arterias-coronarias', 'veias-cardiacas'], zoom=1.25, vistas=None, vista=vista, pts=[p])
    yield cam('atrio-direito', 'Átrio direito', [-25, 1245, 115], [-.8, .1, .7]); yield cam('ventriculo-direito', 'Ventrículo direito', [25, 1215, 165], [0, 0, 1])
    yield cam('atrio-esquerdo', 'Átrio esquerdo', [22, 1245, 75], [.15, .1, -1]); yield cam('ventriculo-esquerdo', 'Ventrículo esquerdo', [62, 1218, 125], [1, 0, .25])
    yield v('valvas', 'Valvas cardíacas', ['car'], ['coracao|Valva mitral', 'coracao|Valva tricúspide', 'coracao|Valva do tronco pulmonar'], isolar=True, viz=['coracao|Coração (parede)'], transp=['coracao|Coração (parede)'], vistas=None, vista=[-.1, .75, .65], minBox=100)
    yield v('coronaria-esquerda', 'Artéria coronária esquerda', ['car'], ['arterias-coronarias|Tronco da coronária esquerda', 'arterias-coronarias|Ramo circunflexo', 'arterias-coronarias|Ramo interventricular anterior', 'arterias-coronarias|Ramos septais interventriculares|E'], isolar=True, viz=['coracao', 'aorta'])
    yield v('coronaria-direita', 'Artéria coronária direita', ['car'], ['arterias-coronarias|Artéria coronária direita', 'arterias-coronarias|Ramo marginal direito', 'arterias-coronarias|Ramo interventricular posterior', 'arterias-coronarias|Ramo posterolateral direito'], isolar=True, viz=['coracao', 'aorta'])
    yield v('veias-coracao', 'Veias do coração e seio coronário', ['car'], ['veias-cardiacas'], isolar=True, viz=['coracao', 'aorta'])
    AO = dict(isolar=True, viz=['arteria-renal', 'tronco-celiaco', 'mesenterica-superior', 'iliaca-comum', 'vertebras-toracicas', 'vertebras-lombares', 'costelas'], vistas=None, opaco=1, zoom=1.3)
    yield v('aorta-ascendente-arco', 'Parte ascendente e arco da aorta', ['car'], ['aorta|Arco da aorta', 'aorta|Parte ascendente da aorta'], isolar=True, viz=['aorta', 'coracao', 'tronco-braquiocefalico', 'carotida-comum', 'subclavia'], vistas=['ant', 'antlat'])
    yield v('aorta-toracica', 'Parte torácica da aorta', ['esq', 'car'], ['aorta|Parte descendente da aorta'], **AO | dict(vista='ant'), corta=[1080, 1400])
    yield v('aorta-abdominal', 'Parte abdominal da aorta', ['esq', 'car'], ['aorta|Parte descendente da aorta'], **AO | dict(vista='ant'), corta=[0, 1080])
    L = lambda d: ['pulmao|Lobo superior do pulmão|' + d, 'pulmao|Lobo inferior do pulmão|' + d] + (['pulmao|Lobo médio do pulmão direito|D'] if d == 'D' else [])
    for i, n, d in (('pulmao-direito', 'Pulmão direito', 'D'), ('pulmao-esquerdo', 'Pulmão esquerdo', 'E')): yield v(i, n, ['res'], L(d), s='res', isolar=True, viz=['pulmao', 'traqueia', 'cartilagem-tireoidea'], vistas=['ant'], enquadrar=['pulmao'])
    yield v('hilo-pulmao', 'Raiz e hilo do pulmão', ['res'], ['pulmao'], s='res', cor=None, isolar=True, lado='D', vistas=None, vista=[1, 0, 0], zoom=1.5, pts=[[-14, 1288, 90]])
    yield v('jejuno-ileo', 'Jejuno e íleo', ['dig'], ['jejuno-ileo'], s='dig', vistas=['ant']); yield v('intestino-grosso', 'Intestino grosso', ['dig'], ['colo', 'apendice'], s='dig', isolar=True, viz=['estomago', 'duodeno', 'reto'], vistas=['ant'])
    n = lambda i, nn, ids, **k: v(i, nn, ['ner'], ids, s='ner', tipo='n', minBox=k.pop('minBox', 95), **k)
    DI = ['talamo', 'hipotalamo', 'epitalamo', 'metatalamo', 'pineal']; NB = ['nucleo-caudado', 'putame', 'globo-palido']; CX = CEREBRO + ['corpo-caloso', 'mesencefalo', 'ponte', 'bulbo', 'cerebelo']; TR = ['mesencefalo', 'ponte', 'bulbo', 'cerebelo']
    late = dict(vistas=None, vista='late', isolar=True, viz=CX)
    yield n('corpo-mamilar', 'Corpos mamilares', ['hipotalamo|Corpo mamilar'], isolar=True, viz=TR + ['hipotalamo', 'quiasma-optico', 'trato-optico', 'nervo-optico'], vistas=[[-.25, -.7, .7]], minBox=60)
    yield n('telencefalo', 'Telencéfalo', CEREBRO, isolar=True, viz=TR, vistas=['latd'])
    yield n('diencefalo', 'Diencéfalo', DI, isolar=True, viz=TR, vistas=[[-.8, .15, .6]])
    yield n('mesencefalo', 'Mesencéfalo', ['mesencefalo'], isolar=True, viz=TR + ['talamo'], vistas=[[-.8, .1, .6]]); yield n('hipotalamo', 'Hipotálamo', ['hipotalamo'], minBox=62, isolar=True, viz=TR + ['talamo', 'corpo-caloso', 'quiasma-optico'], vistas=[[-.8, 0, .6]])
    yield n('epitalamo', 'Epitálamo', ['epitalamo', 'pineal'], minBox=62, isolar=True, viz=TR + ['talamo'], vistas=[[-.4, .8, -.6]]); yield n('metatalamo', 'Metatálamo', ['metatalamo'], minBox=62, isolar=True, viz=TR + ['talamo'], vistas=[[-.5, 0, -1]])
    yield n('ventriculos', 'Sistema ventricular', ['ventriculos'], fantasma=True, vistas=[[-.9, .1, .35]]); yield n('fornice', 'Fórnice', ['fornice'], isolar=True, viz=['talamo', 'hipocampo', 'corpo-amigdaloide', 'mesencefalo', 'ponte', 'bulbo'], vistas=[[-.7, .45, .6]])
    yield n('nucleos-da-base', 'Núcleos da base', NB, fantasma=True, vistas=[[-.85, .15, .5]])
    yield n('lobulo-parietal-inferior', 'Lóbulo parietal inferior', ['giro-supramarginal', 'giro-angular'], isolar=True, viz=CX, vistas=['latd'])
    yield n('area-wernicke', 'Área de Wernicke', ['giro-temporal-superior|Giro temporal superior, parte posterior (área de Wernicke)|E'], **late)
