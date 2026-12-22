"""Cartões de identificação com imagens NOSSAS (renders do Atlas 3D, malhas BodyParts3D CC BY-SA) para a aba Cadáver.
Cobre as estruturas que o baralho ComprehensiveCadaver pede e cujas fotos são de atlas com direitos reservados.
Uso (da raiz): python3 oficina/cadaver/atlas_cards.py [--so texto] [--parte i/n]   grava img/cadaver/atlas/*.webp e oficina/cadaver/atlas_cards.json"""
import json, os, sys, re, io, time, socket, subprocess, unicodedata, numpy as np
from PIL import Image, ImageChops, ImageFilter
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
def estruturas():
    vis = {}
    for x in MS: vis.setdefault((x['n']), x)
    for n, x in vis.items():
        if FORA.match(n): continue
        s, r = x['s'], x['r']; o = dict(ids=[f"{x['k']}|{n}" + ('|D' if any(m['n'] == n and m['side'] == 'D' for m in MS) else '')], lado='D' if any(m['n'] == n and m['side'] == 'D' for m in MS) and s in ('esq', 'art', 'mus') else None, opM=1, opE=1, pesos=PESOS, vistas=SEIS, vista='ant', cor='#dc6a45', palido='#e2cabf')
        if s in ('esq', 'art'): o.update(sys=['esq'] if s == 'esq' else ['esq', 'art'], minBox=230)
        elif s == 'mus': o.update(sys=['esq', 'mus'], viz=OSSOS, isolar=True, minBox=200)
        elif s == 'ner': o.update(sys=['ner'], minBox=95)
        elif s == 'car': o.update(sys=['car'], minBox=120)
        else: o.update(sys=[s] + {'Hipófise': ['ner'], 'Glândula suprarrenal': ['uri'], 'Baço': ['dig'], 'Timo': ['car'], 'Bulbo do olho': ['esq'], 'Orelha externa': ['esq'], 'Cartilagens do nariz': ['esq']}.get(n, []), minBox=95 if n == 'Hipófise' else 150)
        if s == 'dig': o['pesos'] = PESOS | dict(ant=2.2)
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
        yield dict(id='cva:' + sl(n), n=n, k=x['k'], s=s, r=r, o=o)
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
INTEIRO = ('umero', 'radio', 'ulna', 'femur', 'tibia', 'fibula')  # ossos longos ganham miniatura do osso inteiro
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
        o = dict(ids=[k], sys=['esq'], cor=None, opM=1, opE=1, isolar=True, viz=viz or (CRANIO if cr else [k]), foco=dict(k='acid:' + l['id'], r=r or float(np.clip(tam * .4, 34, 95))), rotulos=[['acid:' + l['id'], '?']], margem=0)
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
        yield dict(id='cvo:' + l['id'], n=l['n'], k=l['id'], s='acid', r=l['reg'], osso=l['osso'], c=l['c'], o=o, vs=vs, mini=k if k in INTEIRO else None, fixa=bool(vista))
from PIL import ImageDraw, ImageFont
BG = (0xf4, 0xf1, 0xea); FT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 60)
def tons(im):
    """Estica o contraste só do osso: a base do crânio saía escura e a vista de cima, estourada."""
    a = np.asarray(im).astype(np.float32); m = np.abs(a - BG).max(2) > 9; g = a.mean(2)
    if m.sum() < 500: return im
    lo, hi = np.percentile(g[m], [2, 97]); s = np.clip((g - lo) / max(hi - lo, 40), 0, 1.05) ** .9; alvo = 88 + s * 146; f = np.where(m, alvo / np.maximum(g, 1), 1)[..., None]
    w = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))).astype(np.float32)[..., None] / 255
    return Image.fromarray(np.clip(a * (1 - w) + a * f * w, 0, 255).astype('uint8'))
def marcar(im, pt, esc=2):
    """Ponto grande, linha-guia e "?" num selo, para o lado com mais fundo livre."""
    W, H = im.size; g = im.resize((W * esc, H * esc), Image.LANCZOS); d = ImageDraw.Draw(g); x, y = pt; a = np.abs(np.asarray(im).astype(int) - BG).max(2) > 9
    fa = lambda x0, x1: a[max(0, int(y) - 14):int(y) + 14, max(0, int(x0)):int(x1)].mean() if x1 > x0 else 1
    esq = fa(0, x) * x < fa(x, W) * (W - x); bx = 40 if esq else W - 40; by = min(max(y, 40), H - 40)
    for cor, l in (((255, 255, 255), 9), ((178, 72, 40), 4)): d.line([x * esc, y * esc, bx * esc, by * esc], fill=cor, width=l * esc // 2)
    for r, cor in ((11, (255, 255, 255)), (8, (178, 72, 40)), (3, (255, 255, 255))): d.ellipse([(x - r) * esc, (y - r) * esc, (x + r) * esc, (y + r) * esc], fill=cor)
    d.ellipse([(bx - 26) * esc, (by - 26) * esc, (bx + 26) * esc, (by + 26) * esc], fill=(178, 72, 40), outline=(255, 255, 255), width=3 * esc); d.text((bx * esc, by * esc), '?', fill='white', font=FT, anchor='mm')
    return g.resize((W, H), Image.LANCZOS), esq
def mini(im, sm, pt, esq):
    """Osso inteiro no canto, com o mesmo ponto."""
    bb = ImageChops.difference(sm, Image.new('RGB', sm.size, BG)).convert('L').point(lambda v: 255 if v > 9 else 0).getbbox(); m = 14; bb = (bb[0] - m, bb[1] - m, bb[2] + m, bb[3] + m); c = sm.crop(bb); px, py = pt[0] - bb[0], pt[1] - bb[1]
    k = min(110 / c.width, 270 / c.height); c = tons(c).resize((round(c.width * k), round(c.height * k)), Image.LANCZOS); d = ImageDraw.Draw(c); px *= k; py *= k; d.ellipse([px - 6, py - 6, px + 6, py + 6], fill=(178, 72, 40), outline='white', width=2)
    w = max(c.width, 90) + 12; q = Image.new('RGB', (w, c.height + 12), (255, 253, 249)); q.paste(c, ((w - c.width) // 2, 6)); ImageDraw.Draw(q).rounded_rectangle([0, 0, q.width - 1, q.height - 1], 10, outline=(200, 190, 172), width=2)
    x = im.width - q.width - 12 if esq else 12; y = im.height - q.height - 12 if pt_y[0] < im.height / 2 else 12; im.paste(q, (x, y)); MQ[0] = (x, y, x + q.width, y + q.height); return im
def recorte_osso(im, cid, W=800, H=640):
    """Render em dobro -> recorte 5:4 em volta do osso azul, sem sobra de fundo em volta do contexto."""
    a = np.asarray(im).astype(int); az = (a[:, :, 0] > a[:, :, 2] + 75)
    def cx_(m):
        c = np.flatnonzero(m.sum(0) > 3); l = np.flatnonzero(m.sum(1) > 3); return c[0], l[0], c[-1], l[-1]
    t = cx_(az); b = cx_(np.abs(a - np.array(BG)).max(2) > 9)
    fr = .92 if re.search('vertebra-(t|l1|l2)', cid) else .52 if re.search('falange-.*(polegar|indicador|medio|anular|minimo)', cid) else .4 if re.search('falange|metat|cuneif|cuboide|navic', cid) else .55
    w = max((t[2] - t[0]) * 1.5, (t[3] - t[1]) * 1.25 * 1.4, im.width * fr); w = min(w, im.width); w = min(w, max(b[2] - b[0] + 90, (b[3] - b[1] + 90) * 1.25, 620)); h = w * H / W
    def pos(c, lo, hi, L):  # janela centrada no alvo, sem passar do contexto; contexto menor que a janela fica no centro
        return (lo + hi) / 2 - L / 2 if hi - lo + 60 <= L else min(max(c - L / 2, lo - 30), hi + 30 - L)
    x, y = pos((t[0] + t[2]) / 2, b[0], b[2], w), pos((t[1] + t[3]) / 2, b[1], b[3], h)
    GEO[0] = (x, y, w, h); c = Image.new('RGB', (round(w), round(h)), BG); c.paste(im, (-round(x), -round(y))); return c.resize((W, H), Image.LANCZOS)
pt_y = [0]
def recorte(im, pt, W=800, H=640):
    """Render em dobro -> recorte 5:4 em volta do osso visível e do ponto (sem sobra de fundo)."""
    bb = ImageChops.difference(im, Image.new('RGB', im.size, BG)).convert('L').point(lambda v: 255 if v > 9 else 0).getbbox() or (0, 0, *im.size)
    x0, y0, x1, y1 = min(bb[0], pt[0]), min(bb[1], pt[1]), max(bb[2], pt[0]), max(bb[3], pt[1]); mx = 40
    w = max(x1 - x0 + 2 * mx, (y1 - y0 + 2 * mx) * W / H, 620); w = min(w, im.width); h = w * H / W; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    a = min(max(cx - w / 2, 0), im.width - w); b = min(max(cy - h / 2, 0), im.height - h)
    a = min(max(a, pt[0] - w * .88), pt[0] - w * .12); b = min(max(b, pt[1] - h * .9), pt[1] - h * .1)
    GEO[0] = (a, b, w, h); c = Image.new('RGB', (round(w), round(h)), BG); c.paste(im, (-round(a), -round(b))); return c.resize((W, H), Image.LANCZOS), ((pt[0] - a) * W / w, (pt[1] - b) * H / h)
GEO = [None]
def sobre(png):
    """PNG transparente sobre o fundo de trabalho (as medidas usam o fundo) + canal alfa à parte."""
    q = Image.open(io.BytesIO(png)).convert('RGBA'); b = Image.new('RGBA', q.size, BG + (255,)); b.alpha_composite(q); return b.convert('RGB'), q.getchannel('A')
def salvar(png, dest, pt=None, sm=None, spt=None, osso=None):
    """Grava com fundo transparente, para valer no modo claro e nos escuros."""
    im, al = sobre(png); GEO[0] = None
    if osso: im = recorte_osso(im, osso)
    if pt: im, pt = recorte(im, pt)
    if GEO[0]: x, y, w, h = GEO[0]; c = Image.new('L', (round(w), round(h)), 0); c.paste(al, (-round(x), -round(y))); al = c.resize(im.size, Image.LANCZOS)
    if pt:
        im = tons(im); antes = np.asarray(im).astype(int)
        pt_y[0] = pt[1]; im, esq = marcar(im, pt)
        if sm: im = mini(im, sobre(sm)[0], spt, esq)
        m = np.abs(np.asarray(im).astype(int) - antes).max(2) > 26; m = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)))
        if sm: q = MQ[0]; m = m.copy(); m[q[1]:q[3], q[0]:q[2]] = 255
        al = Image.fromarray(np.maximum(np.asarray(al), m))
    a = np.asarray(al).astype(np.float32)[..., None] / 255; r = np.asarray(im).astype(np.float32); r = np.where(a > .02, (r - np.array(BG) * (1 - a)) / np.maximum(a, .02), 0)
    im = Image.fromarray(np.concatenate([np.clip(r, 0, 255), a * 255], 2).astype('uint8'), 'RGBA')
    im.thumbnail((800, 640), Image.LANCZOS); im.save(dest, 'WEBP', quality=76, method=5, alpha_quality=80)
MQ = [None]
def main():
    so = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--so=')), None); parte = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--parte=')), '0/1')
    i0, n0 = map(int, parte.split('/')); W, H = 800, 640
    T = [t for t in [*estruturas(), *acidentes()] if not so or re.search(so, t['id'])]; T.sort(key=lambda t: (','.join(t['o']['sys']), t['id'])); T = T[i0 * len(T) // n0:(i0 + 1) * len(T) // n0]
    print(len(T), 'cartões', flush=True); os.makedirs(f'{R}/img/cadaver/atlas', exist_ok=True)
    s = socket.socket(); s.bind(('', 0)); port = s.getsockname()[1]; s.close()
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); out = []
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            pg = b.new_context(viewport={'width': W, 'height': H}, color_scheme='light', service_workers='block').new_page()
            pg.goto(f'http://localhost:{port}/index.html#atlas'); pg.wait_for_function('window.__corpusCapture && document.querySelector("#a3l").style.display=="none"', timeout=120000)
            pg.add_style_tag(content='html,body{background:transparent!important}body *{visibility:hidden!important}#a3c canvas{visibility:visible!important}#__capsvg{display:none!important}')
            for t in T:
                f = f"img/cadaver/atlas/{t['id'].replace(':', '-')}.webp"; meta = {k: t[k] for k in ('id', 'n', 'k', 's', 'r', 'osso', 'c') if k in t} | dict(img=f)
                if '--faltantes' in sys.argv and os.path.exists(f'{R}/{f}'): out.append(meta); continue
                o = {**t['o'], 'w': W, 'h': H, 'fundo': 'transparent'}; o = {k: v for k, v in o.items() if v is not None or k == 'cor'}; t0 = time.time()
                esc = 2 if t['s'] in ('acid', 'esq') else 1
                if pg.viewport_size['width'] != W * esc: pg.set_viewport_size({'width': W * esc, 'height': H * esc})
                o['w'], o['h'] = W * esc, H * esc
                if t['s'] == 'acid':
                    ok = False; limpa = "()=>{const s=document.getElementById('__capsvg');if(s)s.innerHTML=''}"
                    for v_ in t['vs']:
                        res = pg.evaluate('o=>window.__corpusCapture(o)', {**o, 'vista': v_})
                        if not res['faltam']: ok = True; break
                    if not ok: v_ = t['vs'][0]; res = pg.evaluate('o=>window.__corpusCapture(o)', {**o, 'vista': v_, 'forca': True}); ok = bool(res['pts']); t['forc'] = 1
                    pg.evaluate(limpa); img = pg.screenshot(omit_background=True); pt = res['pts'][0] if ok else None; sm = spt = None
                    if ok and t['mini']:
                        o2 = {q: w for q, w in o.items() if q not in ('foco', 'cores')} | dict(viz=[t['mini']], ids=[t['mini']], enquadrar=[t['mini']], vista=[v_[0], 0, v_[2]] if abs(v_[0]) + abs(v_[2]) > .5 else [0, 0, 1], forca=True)
                        r2 = pg.evaluate('o=>window.__corpusCapture(o)', o2); pg.evaluate(limpa); sm = pg.screenshot(omit_background=True); spt = r2['pts'][0]
                    if ok: salvar(img, f'{R}/{f}', pt, sm, spt); out.append(meta)
                    print(t['id'], 'FORCADO' if t.get('forc') else 'auto' if v_ is not t['vs'][0] or not t['fixa'] else 'ok', round(time.time() - t0, 1), flush=True); continue
                else:
                    res = pg.evaluate('o=>window.__corpusCapture(o)', o); e = res['escolhida']
                    if not o.get('opaco') and (e[1] < .4 * max(1, e[2]) or e[1] < 120): res = pg.evaluate('o=>window.__corpusCapture(o)', {**o, 'fantasma': True}); e = res['escolhida']; t['fant'] = 1
                    ok = 'corte' in o or e[1] >= (15 if o.get('opaco') else 60); info = f"{e} {'fant' if t.get('fant') else ''}"
                if ok:
                    salvar(pg.screenshot(omit_background=True), f'{R}/{f}', osso=t['id'] if t['s'] == 'esq' else None); out.append(meta)
                print(t['id'], info, round(time.time() - t0, 1), flush=True)
            b.close()
    finally: srv.terminate()
    json.dump(out, open(f'/tmp/atlas_cards_{i0}.json', 'w'), ensure_ascii=False)
if __name__ == '__main__': main()
