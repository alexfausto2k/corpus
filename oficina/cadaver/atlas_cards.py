"""Cartões de identificação com imagens NOSSAS (renders do Atlas 3D, malhas BodyParts3D CC BY-SA) para a aba Cadáver.
Cobre as estruturas que o baralho ComprehensiveCadaver pede e cujas fotos são de atlas com direitos reservados.
Três famílias: cva-* (estrutura em coral), cvo-* (acidente ósseo: só o osso; `pt` diz onde é e o app desenha a linha) e pc-* (peças que só as fichas usam,
em oficina/cadaver/pecas_spec.py: músculo inteiro, víscera inteira, câmaras do coração). ap-* é o mesmo quadro e a mesma câmera sem o músculo.
Uso (da raiz): python3 oficina/cadaver/atlas_cards.py [--so=regex] [--s=mus,esq] [--tempo=230] [--refaz]   grava img/cadaver/atlas/*.webp e a metadata em oficina/cadaver/atlas_cards.json
e pecas_extra.json. Para sozinho ao fim de --tempo segundos; chame de novo até dizer "faltam 0". Depois: montar.py e oficina/pecas.py."""
import json, os, sys, re, io, time, base64, socket, subprocess, unicodedata, numpy as np
from PIL import Image, ImageChops, ImageFilter
from scipy import ndimage
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, os.path.join(R, 'oficina'))
import atlas_io
sl = lambda s: re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()).strip('-')[:60]
G = json.load(open(f'{R}/atlas/manifest.json'))['groups']
MS = [x for g in G.values() for x in g['meshes']]
FORA = re.compile(r'^(Dente|Sesamoide|Disco intervertebral|\d+ª cartilagem|Canal central|Lábios|Tronco da coronária|Ramos septais inter|Fossa interpeduncular|Tênia (oment|mesoc))')
REGN = dict(ms='Membro superior', mi='Membro inferior', dorso='Dorso e coluna', torax='Tórax', abdome='Abdome', pelve='Pelve e períneo', cabeca='Cabeça', pescoco='Pescoço')
SEIS = ['ant', 'post', 'latd', 'med', 'antlat', 'postlat', 'antmed', 'postmed', 'sup', 'inf', 'antsup', 'antinf']
PESOS = dict(ant=1.25, post=1.2, latd=1.2, med=.9, antlat=1, postlat=1, antmed=.8, postmed=.8, sup=.5, inf=.55, antsup=.75, antinf=.7)
OSSOS = sorted({x['k'] for x in MS if x['s'] == 'esq'}); CRANIO = sorted({x['k'] for x in MS if x['s'] == 'esq' and x['r'] == 'cabeca'})
DORSO_PE = [-.12, .9, .42]; MAO = ['carpo', 'metacarpais', 'falanges-mao']; PE = ['calcaneo', 'talus', 'tarso', 'metatarsais', 'falanges-pe']; COL = ['atlas', 'axis', 'vertebras-cervicais', 'vertebras-toracicas', 'vertebras-lombares', 'sacro']
BRACO = ['radio', 'ulna', 'umero', 'carpo', 'metacarpais', 'falanges-mao']; PERNA = ['femur', 'patela', 'tibia', 'fibula', 'calcaneo', 'talus', 'tarso', 'metatarsais', 'falanges-pe']
# músculos escondidos atrás de um osso: o osso da frente fica translúcido
AJUSTE = {k: dict(transp=['mandibula', 'zigomatico'], vistas=['latd'], minBox=140) for k in ('pterigoideo-lateral', 'pterigoideo-medial')} | {'milo-hioideo': dict(vistas=[[0, -.85, .5]], minBox=130)}
MEDIANO = ('cerebelo', 'ponte', 'bulbo', 'quiasma-optico', 'lamina-terminal', 'corpo-caloso')
TETO = re.compile('[Cc]olículo|geniculado|Habênula|Estria medular|pineal|Comissura posterior|Aqueduto')  # pequenas e fundas: tronco e tálamo sem o cerebelo na frente
def ossos_de(k, r):
    """Ossos de contexto de um músculo: sem a mão atrás do pé nem o quadril atrás do antebraço."""
    if r == 'ms' and re.search('carpo|dedo|polegar|indicador|pronador|supinador|braquiorradial|palmar|lumbric|inteross|anconeo', k): return BRACO
    fora = BRACO if r in ('mi', 'pelve') or k in ('iliaco', 'psoas-maior') else PERNA + ([] if k == 'latissimo-do-dorso' else ['osso-do-quadril', 'sacro', 'vertebras-lombares', 'coccix']) if r == 'ms' else []
    return [q for q in OSSOS if q not in fora]
def estruturas():
    vis = {}
    for x in MS: vis.setdefault((x['n']), x)
    for n, x in vis.items():
        if FORA.match(n): continue
        s, r = x['s'], x['r']; o = dict(ids=[f"{x['k']}|{n}" + ('|D' if any(m['n'] == n and m['side'] == 'D' for m in MS) else '')], lado='D' if any(m['n'] == n and m['side'] == 'D' for m in MS) and s in ('esq', 'art', 'mus') else None, opM=1, opE=1, pesos=PESOS, vistas=SEIS, vista='ant', cor='#dc6a45', palido='#e2cabf')
        if s in ('esq', 'art'): o.update(sys=['esq'] if s == 'esq' else ['esq', 'art'], minBox=230, **(dict(isolar=True, viz=BRACO if re.search('antebraco|flexores', x['k']) else [q for q in OSSOS if q not in BRACO]) if s == 'art' else {}))
        elif s == 'mus': o.update(sys=['esq', 'mus'], viz=ossos_de(x['k'], r), isolar=True, minBox=200, **({} if r in ('ms', 'mi') else dict(lado=None)))  # tronco e cabeça com o esqueleto inteiro
        elif s == 'ner':
            o.update(sys=['ner'], minBox=95)
            if x['k'] in MEDIANO or n == 'Mesencéfalo': o['ids'] = [f"{x['k']}|{n}"]  # duas metades de uma estrutura só
            if TETO.search(n): o.update(isolar=True, viz=['mesencefalo', 'ponte', 'bulbo', 'talamo', 'metatalamo'], transp=['mesencefalo|Mesencéfalo'], vistas=[[-.45, .3, -1], [-.8, .1, -.6]], minBox=62)
        elif s == 'car': o.update(sys=['car'], minBox=120)
        else: o.update(sys=[s] + {'Hipófise': ['ner'], 'Glândula suprarrenal': ['uri'], 'Baço': ['dig'], 'Timo': ['car'], 'Bulbo do olho': ['esq'], 'Orelha externa': ['esq'], 'Cartilagens do nariz': ['esq']}.get(n, []), minBox=95 if n == 'Hipófise' else 150)
        if s == 'dig': o['pesos'] = PESOS | dict(ant=2.2)
        if s == 'mus' and r == 'cabeca': o['minBox'] = 140
        if s == 'mus': o.update(AJUSTE.get(x['k'], {}))
        if s in ('mus',) and r in ('ms', 'mi') or s == 'esq' and r in ('ms', 'mi'): o['minBox'] = 170
        if s == 'esq' and re.search('Fal|metacarpal|Escaf|Semil|Piram|Pisi|Trap|Capit|Hama', n): o['minBox'] = 110
        if s == 'esq':
            T_ = [-1, 0, -.3]; mt = re.match(r'(\d+)ª costela', n)
            if x['k'] in ('vomer', 'etmoide'): o.update(corte=dict(eixo='x', pos=2.5 if x['k'] == 'vomer' else 1.5, manter=-1), isolar=True, viz=CRANIO, vistas=[[1, 0, .05]], minBox=150, opaco=1)
            elif x['k'] in ('nasal', 'lacrimal', 'zigomatico', 'maxila', 'concha-nasal-inferior'): o.update(isolar=True, viz=CRANIO, vistas=[[-.55, 0, 1]] if x['k'] != 'concha-nasal-inferior' else [[-.12, 0, 1]], minBox=95 if x['k'] in ('lacrimal', 'concha-nasal-inferior') else 150, opaco=1)
            elif x['k'] == 'palatino': o.update(isolar=True, viz=[q for q in CRANIO if q != 'mandibula'], vistas=[[0, -1, .14]], minBox=120, opaco=1)
            elif x['k'] == 'esfenoide': o.update(isolar=True, viz=[q for q in CRANIO if q != 'mandibula'], vistas=[[-1, 0, .25]], minBox=190, opaco=1)
            elif r == 'cabeca': o.update(isolar=True, viz=CRANIO, minBox=215)
            elif x['k'] in COL and n != 'Sacro': o.update(isolar=True, viz=COL + (CRANIO if re.search('C\\d', n) else ['costelas|1ª costela', 'costelas|12ª costela']), vistas=[[-1, 0, -.12]] if re.search('C\\d', n) else [T_], minBox=190 if re.search('C\\d', n) else 330 if re.search('T\\d', n) else 250, opaco=1)
            elif x['k'] == 'costelas': o.update(isolar=True, viz=['costelas', 'esterno', 'cartilagem-costal'] + COL, vistas=[[-.75, .1, 1]] if int(mt[1]) < 8 else [[-.7, 0, -1]], minBox=330, opaco=1, lado=None)
            elif r == 'mi' and x['k'] in ('metatarsais', 'falanges-pe', 'tarso'): o.update(isolar=True, viz=PE, vistas=[DORSO_PE], minBox=150, opaco=1)
            elif x['k'] in ('calcaneo', 'talus'): o.update(isolar=True, viz=PE + ['tibia', 'fibula'], vistas=[[-1, 0, .1]], minBox=170, opaco=1)
            elif x['k'] in ('femur', 'tibia', 'fibula', 'patela'): o.update(isolar=True, viz=PE + ['tibia', 'fibula', 'femur', 'patela', 'osso-do-quadril', 'sacro'], minBox=200 if x['k'] == 'patela' else 170)
            elif x['k'] in MAO: o.update(isolar=True, viz=MAO + ['radio', 'ulna'], vistas=[[0, 0, 1]] if n not in ('Trapezoide', 'Piramidal') else [[0, 0, -1]], minBox=82 if x['k'] == 'carpo' else 135, opaco=1)
            elif x['k'] in ('radio', 'ulna', 'umero'): o.update(isolar=True, viz=MAO + ['radio', 'ulna', 'umero', 'escapula', 'clavicula'])
        if s == 'esq':
            if r == 'cabeca' and x['k'] not in ('vomer', 'etmoide'): o['lado'] = None
            if x['k'] == 'vertebras-lombares': o['viz'] = COL
            if x['k'] in ('osso-do-quadril', 'sacro'): o.update(isolar=True, viz=['osso-do-quadril', 'sacro', 'femur', 'vertebras-lombares'])
            if x['k'] in ('radio', 'ulna', 'umero'): o['viz'] = MAO + ['radio', 'ulna', 'umero', 'escapula', 'clavicula']
        yield dict(id='cva:' + sl(n), n=n, k=x['k'], s=s, r=r, o=o, perto=s == 'ner' and bool(TETO.search(n)))
NAO = set('espaco-quadrangular espaco-triangular intervalo-triangular fossa-cubital tunel-do-carpo canal-ulnar tabaqueira-anatomica forame-isquiatico-maior-supra forame-isquiatico-maior-infra forame-isquiatico-menor lacuna-musculos lacuna-vasos canal-dos-adutores hiato-dos-adutores fossa-poplitea tunel-do-tarso cuneiforme-medial forame-veia-cava hiato-esofagico canal-vertebral processos-espinhosos-c7-t12 pata-de-ganso'.split())

# ---- vistas anatômicas padrão (x negativo = lado direito; y para cima; z para a frente)
A, P, L_, M, S, I = [0, 0, 1], [0, 0, -1], [-1, 0, 0], [1, 0, 0], [0, 1, -.14], [0, -1, .14]
mix = lambda *v: np.sum([np.array(q, float) * w for q, w in v], axis=0).tolist()
AL, AM, PL, PM = mix((A, 1), (L_, .6)), mix((A, 1), (M, .6)), mix((P, 1), (L_, .6)), mix((P, 1), (M, .6))
MAO = ['carpo', 'metacarpais', 'falanges-mao']; PE = ['calcaneo', 'talus', 'tarso', 'metatarsais', 'falanges-pe']
BASE = [k for k in CRANIO if k != 'mandibula']; COL = ['atlas', 'axis', 'vertebras-cervicais', 'vertebras-toracicas', 'vertebras-lombares', 'sacro']
DORSO_PE = [-.12, .9, .42]; PLANTA = [0, -1, .02]
# acidente -> (vista, raio do enquadramento em mm, contexto extra, opções). Sem linha aqui: escolha automática entre as vistas padrão
DENTRO = 'lamina-cribriforme canal-optico sela-turca crista-etmoidal forame-cego protuberancia-occipital-interna forame-redondo'.split()
V = {}
def v(ids, vista, r=None, viz=None, **o):
    for i in ids.split(): V[i] = (vista, r, viz, o)
v('forame-oval forame-lacerado forame-jugular forame-estilomastoideo canal-hipoglosso', I, 46, BASE)
v('fossa-mandibular condilo-occipital processo-pterigoide hamulo-pterigoideo forame-palatino-maior fossa-incisiva', I, 52, BASE)
v('forame-magno', I, 70, BASE); v('linha-nucal-superior linha-nucal-inferior', mix((P, 1), (I, .75)), 78, BASE); v('processo-estiloide-temporal', mix((L_, 1), (I, .35), (P, .25)), 50, BASE)
v('processo-mastoide', mix((L_, 1), (P, .3)), 62); v('meato-acustico-externo', L_, 55); v('arco-zigomatico', mix((L_, 1), (A, .25)), 62); v('pterio', L_, 80); v('forame-zigomaticofacial', mix((L_, .8), (A, .8)), 45)
for i in DENTRO: v(i, S, 58 if i != 'protuberancia-occipital-interna' else 78, None, dentro=True)
v('fissura-orbital-superior fissura-orbital-inferior', mix((A, 1), (L_, .12), (S, .04)), 40); v('forames-etmoidais fossa-saco-lacrimal', mix((A, 1), (L_, .75)), 36); v('fossa-glandula-lacrimal', mix((A, 1), (I, .5)), 40)
v('forame-supraorbital forame-infraorbital', mix((A, 1), (L_, .15)), 48); v('glabela', A, 80); v('bregma', mix((S, 1), (A, .35)), 85); v('lambda', mix((P, 1), (S, .25)), 85)
v('forame-mentual ramo-angulo-mandibula processo-coronoide-mandibula incisura-mandibula', mix((L_, 1), (A, .3)), 58, ['mandibula']); v('espinhas-geniais', mix((P, 1), (S, .3)), 55, ['mandibula'])
v('forame-da-mandibula lingula-mandibula linha-milo-hioidea', mix((P, .55), (M, 1), (S, .12)), 48, ['mandibula']); v('fovea-pterigoidea', mix((A, .8), (M, .7), (S, .2)), 42, ['mandibula'])
v('corpo-do-hioide', mix((A, 1), (S, .25)), 34)
v('tuberculo-anterior-atlas tuberculo-posterior-atlas processo-transverso-atlas sulco-arteria-vertebral', mix((S, 1), (P, .25)), 48, ['atlas']); v('dente-axis', mix((A, 1), (S, .25)), 36, ['axis']); v('processo-espinhoso-axis', mix((P, 1), (S, .5)), 38, ['axis'])
v('forame-transversario', mix((S, 1), (A, .45)), 32, ['vertebras-cervicais|Vértebra C6'], so=True); v('forame-intervertebral', L_, 70, ['vertebras-lombares', 'sacro'])
v('promontorio-sacro', mix((A, 1), (S, .45)), 75, ['sacro']); v('forames-sacrais', A, 75, ['sacro']); v('face-auricular', mix((L_, 1), (P, .15)), 75, ['sacro']); v('corno-sacral hiato-sacral', P, 48, ['sacro']); v('crista-sacral-mediana', P, 75, ['sacro'])
v('incisura-jugular angulo-esterno incisura-clavicular', mix((A, 1), (S, .2)), 55, ['esterno', 'cartilagem-costal']); v('processo-xifoide', A, 60, ['esterno', 'cartilagem-costal'])
v('cabeca-costela tuberculo-costela', P, 48, ['costelas'], um='costelas'); v('angulo-costela', P, 85, ['costelas', 'vertebras-toracicas']); v('sulco-da-costela', mix((A, 1), (I, .5)), 60, ['costelas'], um='costelas'); v('tuberculo-escaleno', mix((S, 1), (A, .3)), 60, ['costelas|1ª costela'], so=True)
v('extremidade-acromial-clavicula extremidade-esternal-clavicula corpo-clavicula', S, 85); v('tuberculo-conoide linha-trapezoidea sulco-subclavio impressao-costoclavicular', I, 85); v('face-articular-acromial-clavicula', mix((L_, 1), (S, .5), (A, .3)), 45); v('face-articular-esternal-clavicula', mix((M, 1), (A, .5)), 45)
v('espinha-escapula fossa-supraespinal fossa-infraespinal angulo-do-acromio face-posterior-escapula margem-medial-escapula angulo-inferior-escapula angulo-superior-escapula incisura-espinoglenoidal colo-escapula', P, 92); v('acromio', mix((P, .8), (S, .6), (L_, .4)), 75)
v('fossa-subescapular face-costal-escapula incisura-da-escapula margem-superior-escapula processo-coracoide', mix((A, 1), (M, .25)), 92); v('cavidade-glenoidal margem-lateral-escapula angulo-lateral-escapula tuberculo-infraglenoidal tuberculo-supraglenoidal', mix((L_, 1), (A, .35)), 80); v('face-articular-clavicular-acromio', mix((A, .8), (M, .5), (S, .5)), 55)
v('tuberculo-maior', mix((L_, 1), (A, .5)), 52); v('tuberculo-menor sulco-intertubercular crista-tuberculo-maior crista-tuberculo-menor', mix((A, 1), (L_, .1)), 55); v('cabeca-umero', mix((A, .8), (M, .8)), 55); v('colo-anatomico colo-cirurgico-umero', P, 60)
v('capitulo-umero troclea-umero condilo-umero fossa-coronoidea fossa-radial', A, 44); v('epicondilo-medial', mix((A, 1), (M, .2)), 44); v('epicondilo-lateral', mix((P, 1), (L_, .5)), 44); v('fossa-olecrano sulco-nervo-ulnar', P, 44); v('crista-supraepicondilar-lateral crista-supraepicondilar-medial', A, 60)
v('sulco-nervo-radial', P, 90); v('tuberosidade-deltoidea', mix((L_, 1), (A, .5)), 90)
v('olecrano', mix((P, 1), (M, .3), (S, .15)), 42); v('processo-coronoide-ulna incisura-troclear tuberosidade-ulna', mix((A, 1), (L_, .5)), 42); v('incisura-radial crista-musculo-supinador', mix((L_, 1), (A, .25)), 42)
v('cabeca-radio colo-radio tuberosidade-do-radio circunferencia-articular-radio', mix((A, 1), (M, .5)), 40); v('fovea-articular-radio', mix((S, 1), (A, .9)), 28)
v('processo-estiloide-radio', A, 40); v('tuberculo-dorsal-radio sulcos-tendoes-extensores', P, 36); v('incisura-ulnar-radio', mix((M, 1), (A, .35)), 36); v('face-articular-carpal-radio', mix((I, 1), (A, .55)), 30); v('cabeca-ulna processo-estiloide-ulna', P, 36); v('circunferencia-articular-ulna', mix((L_, 1), (A, .4)), 34)
v('hamulo-hamato trapezio-osso tuberculo-escafoide', A, 36, MAO + ['radio', 'ulna']); v('processo-estiloide-metacarpal-iii', P, 40, MAO + ['radio', 'ulna']); v('base-metacarpal corpo-metacarpal cabeca-metacarpal', A, 52, MAO); v('base-falange corpo-falange cabeca-falange tuberosidade-falange-distal', A, 48, MAO)
v('crista-iliaca', mix((L_, 1), (A, .2)), 125); v('eias eiai', mix((L_, 1), (A, .7)), 110); v('acetabulo', mix((L_, 1), (A, .25)), 110); v('fossa-iliaca', mix((A, 1), (M, .5)), 120); v('tuberculo-pubico ramo-isquiopubico canal-obturatorio', mix((A, 1), (L_, .1)), 95); v('face-sinfisial', mix((M, 1), (A, .1)), 95); v('eips eipi', mix((P, .8), (M, .6)), 110); v('espinha-isquiatica', mix((M, 1), (P, .45)), 105); v('tuber-isquiatico', mix((P, 1), (L_, .3)), 105)
v('cabeca-femur colo-femur linha-intertrocanterica', A, 58); v('trocanter-maior', mix((L_, 1), (A, .5)), 60); v('fovea-cabeca-femur', mix((M, 1), (A, .1)), 50); v('trocanter-menor crista-intertrocanterica', P, 58); v('fossa-trocanterica', mix((P, 1), (M, .5)), 50); v('linha-aspera tuberosidade-glutea', P, 95)
v('fossa-intercondilar', mix((P, 1), (I, .25)), 52); v('tuberculo-do-adutor', mix((M, 1), (P, .3)), 55)
v('tuberosidade-da-tibia', A, 58); v('tuberculo-gerdy', mix((A, 1), (L_, .6)), 55); v('eminencia-intercondilar', mix((S, 1), (P, .2)), 48); v('linha-soleo', P, 75); v('margem-anterior-tibia', A, 120); v('maleolo-medial', mix((A, .8), (M, .7)), 45, ['tibia', 'fibula', 'talus']); v('sulco-maleolar-tibia', mix((P, 1), (M, .25)), 42, ['tibia', 'fibula']); v('incisura-fibular', mix((L_, 1), (P, .15)), 42)
v('cabeca-fibula colo-da-fibula', mix((L_, 1), (A, .3)), 52, ['tibia', 'fibula']); v('maleolo-lateral', mix((L_, 1), (A, .3)), 48, ['tibia', 'fibula', 'talus']); v('maleolo-lateral-sulco', mix((P, 1), (L_, .3)), 42, ['tibia', 'fibula'])
v('troclea-talus', mix((S, 1), (A, .5)), 48, PE); v('cabeca-talus', DORSO_PE, 48, ['talus', 'calcaneo']); v('sustentaculo-do-talus', mix((M, 1), (I, .1)), 58, ['calcaneo', 'talus']); v('tuberosidade-calcaneo', mix((P, 1), (L_, .5)), 55, PE); v('tuberosidade-navicular', mix((M, 1), (S, .15)), 60, PE); v('base-5-metatarsal', mix((L_, 1), (S, .5)), 60, PE); v('sulco-cuboide', PLANTA, 55, PE)
# segunda passada (dez/2026): correções vistas na conferência
v('bregma', mix((S, 1), (P, .2)), 85); v('canal-obturatorio', mix((M, 1), (A, .35)), 95); v('cabeca-femur', mix((A, 1), (M, .9)), 58); v('cabeca-talus', mix((A, 1), (S, .35)), 48, ['talus', 'calcaneo'])
v('eips eipi', mix((M, 1), (P, .5)), 110); v('eias eiai', mix((L_, 1), (A, .35)), 110); v('tuber-isquiatico', mix((L_, 1), (P, .7)), 105); v('sulco-da-costela', mix((M, 1), (I, .7)), 60, ['costelas'], um='costelas')
v('incisura-clavicular', mix((A, 1), (S, .9), (L_, .3)), 55, ['esterno', 'cartilagem-costal']); v('eminencia-intercondilar', mix((S, 1), (P, .55)), 48)
v('forame-da-mandibula lingula-mandibula linha-milo-hioidea', mix((M, 1), (P, .1)), 52, ['mandibula'], cx=-1.5); v('canal-hipoglosso', mix((M, 1), (S, .12)), 50, BASE, cx=-1.5)
SEMCOR = 'forame-oval forame-lacerado forame-jugular forame-estilomastoideo canal-hipoglosso forame-magno fossa-incisiva forame-palatino-maior linha-nucal-superior linha-nucal-inferior angulo-esterno incisura-jugular incisura-clavicular'.split()
v('forame-transversario', S, 34, ['vertebras-cervicais|Vértebra C5'], so=True)
LONGOS = ('umero', 'radio', 'ulna', 'femur', 'tibia', 'fibula')  # quadro mais aberto: sem ver a diáfise não dá para saber que osso é
def acidentes():
    A3 = json.load(open(f'{R}/data/acidentes3d.json'))['a']; L = json.load(open(f'{R}/data/landmarks.json'))['l']; by = {x['id']: x for x in MS}; E = atlas_io.load('esqueleto')
    for l in L:
        a = A3.get(l['id'])
        if not a or l['id'] in NAO or a['m'] not in by: continue
        x = by[a['m']]; p = np.array(a['p']); e = E[a['m']]; k = x['k']; cr = x['r'] == 'cabeca'; tam = float(np.ptp(e['V'], axis=0).max())
        vista, r, viz, ex = V.get(l['id'], (None, None, None, {}))
        T = e['V'][e['F']]; c = T.mean(1); nn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); d = np.linalg.norm(c - p, axis=1)
        n = nn[d < d.min() + 2.5].sum(0); n = n / (np.linalg.norm(n) or 1); un = lambda q: np.array(q) / np.linalg.norm(q)
        padrao = sorted([A, P, L_, M, AL, AM, PL, PM], key=lambda q: -float(un(q) @ n))
        vs = ([vista] if vista else []) + [(un(q) + .15 * n).tolist() for q in padrao[:4]]
        o = dict(ids=[k], sys=['esq'], cor=None, opM=1, opE=1, isolar=True, viz=viz or (CRANIO if cr else [k]), foco=dict(k='acid:' + l['id'], r=(r or float(np.clip(tam * .4, 34, 95))) * (1.35 if k in LONGOS else 1)), rotulos=[['acid:' + l['id'], '?']], margem=0)
        if ex.get('so'): o['ids'] = viz
        if ex.get('um'): o['ids'] = [f"{k}|{x['n']}|D"]; o['viz'] = []
        if not cr: o['lado'] = 'D'
        if ex.get('dentro'): o['corte'] = dict(eixo='y', pos=float(p[1] + 20), manter=-1)
        if 'cx' in ex: o['corte'] = dict(eixo='x', pos=ex['cx'], manter=-1)
        if k == 'esterno': o.pop('lado', None)
        # ossos vizinhos de contexto: o osso da pergunta fica num tom de areia
        if viz and k in viz and len(viz) > 1 or k in MAO + PE and k != 'calcaneo': o['cores'] = {f"{k}|{x['n']}|D": '#e8b498'} if x['side'] else {k: '#e8b498'}
        elif viz and len(viz) > 1 and not cr: o['cores'] = {k: '#e8b498'}
        if l['id'] in SEMCOR: o.pop('cores', None)
        yield dict(id='cvo:' + l['id'], n=l['n'], k=l['id'], s='acid', r=l['reg'], osso=l['osso'], c=l['c'], o=o, vs=vs)
BG = (0xf4, 0xf1, 0xea)
def tons(im):
    """Estica o contraste só do osso: a base do crânio saía escura e a vista de cima, estourada."""
    a = np.asarray(im).astype(np.float32); m = np.abs(a - BG).max(2) > 9; g = a.mean(2)
    if m.sum() < 500: return im
    lo, hi = np.percentile(g[m], [2, 97]); s = np.clip((g - lo) / max(hi - lo, 40), 0, 1.05) ** .9; alvo = 88 + s * 146; f = np.where(m, alvo / np.maximum(g, 1), 1)[..., None]
    w = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))).astype(np.float32)[..., None] / 255
    return Image.fromarray(np.clip(a * (1 - w) + a * f * w, 0, 255).astype('uint8'))
def recorte_osso(im, cid, W=800, H=640):
    """Render em dobro -> recorte 5:4 em volta do osso azul, sem sobra de fundo em volta do contexto."""
    a = np.asarray(im).astype(int); az = (a[:, :, 0] > a[:, :, 2] + 75)
    def cx_(m):
        c = np.flatnonzero(m.sum(0) > 3); l = np.flatnonzero(m.sum(1) > 3); return c[0], l[0], c[-1], l[-1]
    t = cx_(az); b = cx_(np.abs(a - np.array(BG)).max(2) > 9)
    fr = .33 if cid == 'perto' else .25 if re.search(r'falange-(media|distal)-do-\d', cid) else .92 if re.search('vertebra-(t|l1|l2)', cid) else .52 if re.search('falange-.*(polegar|indicador|medio|anular|minimo)', cid) else .4 if re.search('falange|metat|cuneif|cuboide|navic', cid) else .55
    w = max((t[2] - t[0]) * 1.5, (t[3] - t[1]) * 1.25 * 1.4, im.width * fr); w = min(w, im.width); w = min(w, max(b[2] - b[0] + 90, (b[3] - b[1] + 90) * 1.25, 620)); h = w * H / W
    def pos(c, lo, hi, L):  # janela centrada no alvo, sem passar do contexto; contexto menor que a janela fica no centro
        return (lo + hi) / 2 - L / 2 if hi - lo + 60 <= L else min(max(c - L / 2, lo - 30), hi + 30 - L)
    x, y = pos((t[0] + t[2]) / 2, b[0], b[2], w), pos((t[1] + t[3]) / 2, b[1], b[3], h)
    return x, y, w, h
def recorte(im, pt, W=800, H=640):
    """Render em dobro -> recorte 5:4 em volta do osso visível e do ponto (sem sobra de fundo)."""
    bb = ImageChops.difference(im, Image.new('RGB', im.size, BG)).convert('L').point(lambda v: 255 if v > 9 else 0).getbbox() or (0, 0, *im.size)
    x0, y0, x1, y1 = min(bb[0], pt[0]), min(bb[1], pt[1]), max(bb[2], pt[0]), max(bb[3], pt[1]); mx = 40
    w = max(x1 - x0 + 2 * mx, (y1 - y0 + 2 * mx) * W / H, 620); w = min(w, im.width); h = w * H / W; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    a = min(max(cx - w / 2, 0), im.width - w); b = min(max(cy - h / 2, 0), im.height - h)
    a = min(max(a, pt[0] - w * .88), pt[0] - w * .12); b = min(max(b, pt[1] - h * .9), pt[1] - h * .1)
    return a, b, w, h
def sobre(q):
    """Transparente sobre o fundo de trabalho: as medidas usam o fundo."""
    b = Image.new('RGBA', q.size, BG + (255,)); b.alpha_composite(q); return b.convert('RGB')
def coral(im):
    """Máscara do que ficou em coral (o resto é gesso, quase neutro)."""
    a = np.asarray(im).astype(int); m = (a[..., 0] - a[..., 2] > 62) & (a[..., 3] > 90); return ndimage.binary_opening(m, iterations=1)
def borda(al, lado, guarda=None, pt=None):
    """Fator (0 a 1) que dissolve o alfa só perto de onde a peça foi cortada pela borda do quadro. guarda: a estrutura em coral, que não perde nada (a não ser que ela mesma saia do quadro)."""
    H, W = al.shape; b = np.zeros_like(al, bool); b[[0, -1]] = al[[0, -1]] > 40; b[:, [0, -1]] |= al[:, [0, -1]] > 40
    if b.sum() < 6: return np.ones_like(al)
    d = ndimage.distance_transform_edt(~b)
    if pt: lado = max(24, min(lado, .75 * d[min(max(int(pt[1]), 0), H - 1), min(max(int(pt[0]), 0), W - 1)]))
    r = np.clip((d - 1) / lado, 0, 1); r = r * r * (3 - 2 * r)
    if guarda is not None and guarda.any():
        toca = (guarda & b).any(); g = np.clip(ndimage.gaussian_filter(ndimage.binary_dilation(guarda, iterations=5).astype(np.float32), 3) * 1.6, 0, 1)
        if toca: q = np.clip((d - 1) / (lado * .45), 0, 1); g = g * q * q * (3 - 2 * q)
        r = np.maximum(r, g)
    return r.astype(np.float32)
def dentro(m):
    """Ponto mais interno da maior mancha visível, em fração do quadro."""
    L, n = ndimage.label(m)
    if not n: return None
    d = ndimage.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1]; y, x = np.unravel_index(int(d.argmax()), d.shape); return [round(float((x + .5) / m.shape[1]), 4), round(float((y + .5) / m.shape[0]), 4)]
def grava(im, dest, pt=None, osso=None, guarda=None, q=76):
    """Recorta, dissolve os cortes e grava com fundo transparente (vale no claro e nos escuros). Devolve pt em fração do quadro final."""
    W, H = 800, 640; al = np.asarray(im.getchannel('A')).astype(np.float32); rgb = Image.fromarray(np.asarray(im)[..., :3]); g = recorte_osso(sobre(im), osso) if osso else recorte(sobre(im), pt) if pt and im.width > W else None
    r = np.ones_like(al)
    if g:
        x, y, w, h = g; r = borda(al, .13 * w, guarda, pt); cr = lambda c, modo: (lambda n: (n.paste(c, (-round(x), -round(y))), n)[1])(Image.new(modo, (round(w), round(h)), 0)).resize((W, H), Image.LANCZOS)
        cinza = lambda m: np.asarray(cr(Image.fromarray(np.clip(m, 0, 255).astype('uint8')), 'L')).astype(np.float32); pm = np.asarray(cr(Image.fromarray((np.asarray(rgb) * (al[..., None] / 255)).astype('uint8')), 'RGB')) # cor pré-multiplicada: sem halo
        al, r = cinza(al), cinza(r * 255) / 255; rgb = Image.fromarray(np.clip(pm / np.maximum(al[..., None] / 255, .02), 0, 255).astype('uint8'))
        if pt: pt = [(pt[0] - x) * W / w, (pt[1] - y) * H / h]
        if guarda is not None: guarda = cinza(guarda * 255.) > 127
        if pt: # contraste só do osso, medido antes de dissolver
            a = np.maximum(al[..., None] / 255, .02); f = np.asarray(tons(sobre(Image.merge('RGBA', (*rgb.split(), Image.fromarray(al.astype('uint8'))))))); rgb = Image.fromarray(np.clip((f - np.array(BG) * (1 - a)) / a, 0, 255).astype('uint8'))
    al = al * r * borda(al * r, .13 * W, guarda, pt); out = Image.merge('RGBA', (*rgb.split(), Image.fromarray(np.clip(al, 0, 255).astype('uint8')))); out.save(dest, 'WEBP', quality=q, method=5, alpha_quality=80)
    return [round(pt[0] / W, 4), round(pt[1] / H, 4)] if pt else None
# O módulo do Three é o mesmo do app: guardar cena, câmera e renderizador deixa repetir o quadro sem o alvo, com a câmera intacta
GANCHO = """import('/vendor/three/three.module.min.js').then(T => { T.Scene.prototype.onBeforeRender = function (r, s, c) { if (c.isPerspectiveCamera) window.__R = { r, s, c }; }; window.__T = T; })"""
CAPTA = """async ({ o, sem, jan, corta, pts }) => {
  const r = await window.__corpusCapture(o), { r: R, s: S, c: C } = window.__R, foto = () => R.domElement.toDataURL('image/png'), M = []; S.traverse(m => { if (m.isMesh && m.userData.k) M.push(m); });
  const casa = m => o.ids.some(q => { const [k, a, b] = q.split('|'), u = m.userData; return u.k === k && (!a || u.side === a || u.n === a) && (!b || u.side === b) && (b || !o.lado || !u.side || u.side === o.lado || u.side === a); }), alvo = M.filter(m => m.visible && casa(m)), T = window.__T;
  let novos = [];
  if (corta) for (const m of alvo) { // só o trecho do alvo entre dois planos horizontais fica em coral
    const g = m.geometry, ix = g.index.array, p = g.attributes.position, sim = [], nao = []; for (let i = 0; i < ix.length; i += 3) { const y = (p.getY(ix[i]) + p.getY(ix[i + 1]) + p.getY(ix[i + 2])) / 3; (y >= corta[0] && y < corta[1] ? sim : nao).push(ix[i], ix[i + 1], ix[i + 2]); }
    [[sim, m.material], [nao, null]].forEach(([l, mt]) => { const h = new T.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setIndex(l); const n = new T.Mesh(h, mt || Object.assign(m.material.clone(), { color: new T.Color(o.palido) })); n.matrixAutoUpdate = false; n.matrix.copy(m.matrixWorld); S.add(n); novos.push(n); }); m.visible = false; }
  R.render(S, C); const img = foto(); let ap = null;
  if (sem) { alvo.forEach(m => { m.visible = false; }); R.render(S, C); ap = foto(); }
  novos.forEach(n => S.remove(n)); /* sem dispose: os atributos são os da malha original */ alvo.forEach(m => { m.visible = true; });
  return { img, ap, e: r.escolhida, faltam: r.faltam, pts: r.pts, proj: (pts || []).map(q => { const v = new T.Vector3(...q).project(C); return [(v.x + 1) / 2 * o.w, (1 - v.y) / 2 * o.h]; }) };
}"""
abre = lambda u: Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
def nome(i): return f"img/cadaver/atlas/{i.replace(':', '-')}.webp"
def main():
    arg = lambda k, d: next((a.split('=', 1)[1] for a in sys.argv if a.startswith(f'--{k}=')), d); so, tempo = arg('so', None), float(arg('tempo', 1e9)); W, H = 800, 640; ini = time.time()
    from pecas_spec import pecas
    T = [*estruturas(), *acidentes(), *pecas(PESOS, SEIS, ossos_de, AJUSTE)]; EXISTE = {t['id'] for t in T}; INTEIRO = {t['k'] for t in T if t['id'].startswith('pc:m-')};  # quem tem peça inteira não precisa da apagada por cabeça
     T = [t for t in T if (not so or re.search(so, t['id'])) and t['s'] in arg('s', t['s']).split(',')]; T.sort(key=lambda t: (','.join(t['o']['sys']), t['id']))
    D = os.path.join(R, 'oficina/cadaver'); feito = '/tmp/atlas_cards_feito.json'; F = json.load(open(feito)) if os.path.exists(feito) else {}
    if '--refaz' in sys.argv: F = {i: m for i, m in F.items() if so and not re.search(so, i)}
    TEM = {c['id'] for c in json.load(open(f'{D}/atlas_cards.json'))}  # quem já tem cartão é refeito mesmo aparecendo pouco
    T = [t for t in T if t['id'] not in F]; print(len(T), 'por fazer', flush=True); s = socket.socket(); s.bind(('', 0)); port = int(arg('porta', s.getsockname()[1])); s.close(); n = 0
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            pg = b.new_context(viewport={'width': W, 'height': H}, color_scheme='light', service_workers='block').new_page(); pg.add_init_script(GANCHO)
            pg.goto(f'http://localhost:{port}/index.html#atlas'); pg.wait_for_function('window.__corpusCapture && window.__T && document.querySelector("#a3l").style.display=="none"', timeout=120000)
            for t in T:
                if time.time() - ini > tempo: break
                t0 = time.time(); acid = t['s'] == 'acid'; pc = t['id'].startswith('pc:'); perto = t.get('perto'); esc = 2 if t['s'] in ('acid', 'esq') or perto else 1; f = f"{R}/{nome(t['id'])}"
                o = {k: v for k, v in t['o'].items() if v is not None or k == 'cor'} | dict(w=W * esc, h=H * esc, fundo='transparent')
                tira = lambda **m: pg.evaluate(CAPTA, dict(o={**o, **m}, sem=t['s'] == 'mus' and (pc or t['k'] not in INTEIRO), corta=t.get('corta'), pts=t.get('pts')))
                meta = {k: t[k] for k in ('id', 'n', 'k', 's', 'r', 'osso', 'c') if k in t} | dict(img=nome(t['id'])); info = ''
                if acid:
                    for v_ in t['vs']:
                        res = tira(vista=v_)
                        if not res['faltam']: break
                    else: res = tira(vista=t['vs'][0], forca=True); info = 'FORCADO'
                    if not res['pts']: print(t['id'], 'SEM PONTO', flush=True); F[t['id']] = None; continue
                    meta['pt'] = grava(abre(res['img']), f, pt=res['pts'][0])
                else:
                    res = tira(); e = res['e']
                    if e and not o.get('opaco') and not pc and not perto and (e[1] < .4 * max(1, e[2]) or e[1] < 120): res = tira(fantasma=True); e = res['e']; info = 'fant'
                    if e and 'corte' not in o and not pc and e[1] < (15 if o.get('opaco') else 60) and t['id'] not in TEM: print(t['id'], 'NAO APARECE', e, flush=True); F[t['id']] = None; continue
                    im = abre(res['img']); m = coral(im); grava(im, f, osso='perto' if perto else t['id'] if t['s'] == 'esq' else None, guarda=m)
                    if t.get('pts'): pt = [round(res['proj'][0][0] / o['w'], 4), round(res['proj'][0][1] / o['h'], 4)]
                    else: pt = dentro(coral(Image.open(f).convert('RGBA')))
                    if pt: meta['pt'] = pt
                    info += f" {e} coral {m.mean() * 100:.1f}%"
                    if res['ap'] and m.any(): # mesmo quadro, sem o músculo: a dissolução usa o mesmo corte
                        a2 = abre(res['ap']); g = nome('ap:' + re.sub(r'^cva:', '', t['id']).replace('pc:', 'pc-')); grava(a2, f'{R}/{g}', q=72); meta['ap'] = g
                        d = np.abs(np.asarray(sobre(im)).astype(int) - np.asarray(sobre(a2)).astype(int)).max(2); fora = ~ndimage.binary_dilation(m, iterations=6); info += f' fora do coral: {(d[fora] > 12).mean() * 100:.3f}%'
                F[t['id']] = meta; n += 1; print(t['id'], info, round(time.time() - t0, 1), flush=True)
            b.close()
    finally: srv.terminate(); json.dump(F, open(feito, 'w'), ensure_ascii=False)
    # metadata: cada arquivo mantém a ordem que já tinha
    for arq, quais in (('atlas_cards.json', lambda i: not i.startswith('pc:')), ('pecas_extra.json', lambda i: i.startswith('pc:'))):
        q = os.path.join(D, arq); V = {c['id']: c for c in json.load(open(q))} if os.path.exists(q) else {}; V.update({i: m for i, m in F.items() if m and quais(i) and (i in V or i.startswith('pc:') or '--novos' in sys.argv)}); json.dump([c for i, c in V.items() if i in EXISTE or not i.startswith('pc:')], open(q, 'w'), ensure_ascii=False)
    print('faltam', len(T) - n - sum(1 for t in T if t['id'] in F and not F[t['id']]), flush=True)
if __name__ == '__main__': main()
