"""Onde cada estrutura é explicada nos resumos: campo `onde` de data/modules.json ({módulo: [nomes sem acento]}), usado por "Ler no resumo"
no fim da sessão e na ficha do Atlas (noResumo() em js/views/flashcards.js). Procura com o mesmo código do leitor (js/achar.js, por oficina/achar.py),
fora das questões. "nome>como está no resumo": o leitor procura a segunda forma. Nome sem explicação certa fica sem link.
Rode depois de mudar resumos:  python3 oficina/onde_resumo.py  e confira com  python3 oficina/testes/termos.py"""
import json, re, os, sys
from achar import mapa
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; import unicodedata
J = lambda f: json.load(open(R + 'data/' + f))
li = lambda t: re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode()).strip()
limpo = lambda n: re.sub(r'\s+', ' ', re.sub(r'\(.*?\)', '', re.sub(r'^M\. ', '', n))).strip()
# Quando o nome da estrutura e o do resumo diferem, ou o módulo certo não é o de maior nota:  módulo: nome[>como o resumo escreve]
CERTO = {n: (mod, t or n) for mod, L in {
    'musculos-tronco': 'obliquo externo do abdome>obliquo externo|obliquo interno do abdome>obliquo interno|obliquo inferior da cabeca>obliquo inferior|obliquo superior da cabeca>obliquo superior|reto posterior maior da cabeca>reto posterior maior|reto posterior menor da cabeca>reto posterior menor|serratil posterior inferior>serratil posterior superior e inferior',
    'musculos-ms': 'extensor radial longo do carpo>extensor radial longo 2 metacarpal|abdutor curto do polegar>abdutor curto|lumbricais da mao>lumbricais|interosseos dorsais da mao>interosseos dorsais|flexor curto do dedo minimo>hipotenares|romboide maior>romboides maior e menor|romboide menor>romboides maior e menor|subclavio|arteria braquial',
    'musculos-mi': 'gemeo inferior>gemeos superior e inferior|interosseos dorsais do pe>interosseos do pe|interosseos plantares>interosseos do pe|lumbricais do pe>lumbricais|psoas maior|iliaco|tendao do calcaneo',
    'musculos-cabeca': 'zigomatico menor>zigomatico maior|escaleno medio>escaleno anterior|escaleno posterior>escaleno anterior|reto anterior da cabeca>reto anterior e reto lateral da cabeca|mentual',
    'diencefalo-telencefalo': 'giro supramarginal>supramarginal|giro angular>supramarginal|giro frontal superior>frontal superior|giro frontal medio>frontal superior|giro temporal superior>temporal superior|giro temporal medio>temporal medio|giro temporal inferior>temporal medio|giro occipitotemporal lateral>occipitotemporal lateral|giro fusiforme>occipitotemporal lateral|cuneo>cuneo e giro lingual|substancia branca|substancia branca do hemisferio>substancia branca|substancia branca do hemisferio cerebral>substancia branca',
    'gu-masc': 'glandula seminal>vesicula seminal|musculo cremaster',
    'gu-fem': 'labios>labios maiores|colo do utero>colo',
    'gu-urinario': 'fundo da bexiga>base|bexiga urinaria>bexiga',
    'cardio-vasos': 'arteria carotida comum>carotidas comuns|arteria iliaca comum>arterias iliacas',
    'endocrino': 'glandula suprarrenal>suprarrenais|glandula tireoide>tireoide|glandulas paratireoides>paratireoides',
    'sentidos-orelha': 'lingua e paladar>paladar e inervacao da lingua', 'linfatico': 'linfonodos cervicais>cervicais superficiais|linfonodos axilares>axilares|linfonodos inguinais>inguinais superficiais',
    'digestorio-anexos': 'baco',
    'dg-boca': 'arteria facial', 'dg-parede': 'veia femoral|area nua do figado|trigono lombar superior>trigono lombar',
    'coluna-torax': 'vertebras cervicais>cervicais|vertebras lombares>lombares',
    'snp': 'nervo genitofemoral>genitofemoral|nervo mediano|nervo radial|veia subclavia', 'nervos-mi': 'nervo gluteo superior',
    'tronco-cerebelo': 'coliculos inferiores|coliculo inferior|pedunculo cerebral',
    'ossos-ms': 'membrana interossea do antebraco>membrana interossea|falanges da mao>falanges|angulo inferior|angulo superior|tuberosidade deltoidea',
    'ossos-mi': 'falanges do pe>falanges|demais ossos do tarso>tarso',
    'topo-membros': 'arteria poplitea|veia poplitea', 'topo-tronco': 'margem medial da escapula', 'topo-cabeca-pescoco': 'veia jugular interna',
}.items() for n, _, t in (x.partition('>') for x in L.split('|'))}
# só citados de passagem (ou o trecho fala de outra coisa): sem link
SEM = set('processo articular inferior|braco do coliculo superior|arteria subclavia direita|nervo glossofaringeo|espinhas genianas|margem superior da escapula|processo transverso do atlas|processo espinhoso do axis|tuberculo posterior do atlas|flexor curto do polegar cabeca superficial|esplenio da cabeca|lobo direito do figado|lobo medio do pulmao direito|extremidade esternal da clavicula'.split('|'))
N = {}
def add(n, *cats):
    k = li(limpo(n))
    if len(k) > 2 and len(k.split()) < 10: N.setdefault(k, set()).update(cats)
REG = {'ms': 'musculos-ms', 'mi': 'musculos-mi', 'tr': 'musculos-tronco', 'cb': 'musculos-cabeca', 'pc': 'musculos-cabeca'}
for m in J('muscles.json')['m']: add(m['n'], REG[m['g'].split('-')[0]])
OS = {'ms': 'ossos-ms', 'mi': 'ossos-mi', 'pelve': 'ossos-mi', 'dorso': 'coluna-torax', 'torax': 'coluna-torax', 'cabeca': 'cranio', 'pescoco': 'cranio'}
for l in J('landmarks.json')['l']: add(l['n'], OS[l['reg']])
for x in J('visceras.json')['v']: add(x['n'], x['sys'])
for x in J('regioes.json')['r']: add(x['n'], 'topografica')
ne = J('neuro.json')
for x in ne['p']: add(x['n'], 'neuroanatomia', 'nervoso')
for x in ne['nc']: add('Nervo ' + x['nome'], 'neuroanatomia')
for p in ne['plexos']:
    for r in p['ramos']: add(r[0], 'nervoso')
for x in J('structures.json')['s'].values():
    if x.get('n'): add(x['n'])
    if re.match('Osso ', x.get('n') or ''): add(x['n'][5:])
for f in ['lab.json', 'lab2.json', 'lab3.json']:
    L = J(f)
    for p in L['pecas']:
        for m in p['m']: add(m['n'], (L['regioes'].get(p['r']) or {}).get('sys', ''))
for c in J('pratica.json')['cards']: add(c['n'], c['sys'])
SIS = {'mus': 'muscular', 'esq': 'esqueletico', 'ner': 'nervoso', 'car': 'cardiovascular', 'dig': 'digestorio', 'art': 'articular', 'gen': 'genital-masc', 'res': 'respiratorio', 'uri': 'urinario', 'end': 'endocrino', 'lin': 'linfatico', 'sen': 'sentidos'}
S = J('structures.json')['s']
for g in json.load(open(R + 'atlas/manifest.json'))['groups'].values():
    for m in g['meshes']:
        c = SIS.get(m['s'], '')
        for n in {(S.get(m['k']) or {}).get('n'), m.get('n')} - {None}: add(n, c, *(['neuroanatomia'] if c == 'nervoso' else []))
M = J('modules.json')['mods']; CAT = {m['id']: m['cat'] for m in M}
P = {n: (CERTO[n][1] if n in CERTO else re.sub(r'^osso (?!do )', '', n), True, [CERTO[n][0]] if n in CERTO else None) for n in N if n not in SEM and n != 'do quadril'}
A = mapa(P); out, falta, ruim = {}, [], [f'{n}: não existe mais' for n in CERTO if n not in N]
for n in P:
    cats = N[n] - {''}; best = (0, '')
    for mid, (v, peso, *_) in A.get(n, {}).items():
        if n[0].isdigit() and v < 80: continue # "6ª costela" costuma ser só referência de nível
        casa = 90 if mid in cats else 65 if CAT[mid] in cats else 0
        # fora do sistema da estrutura, só com lugar próprio; no sistema dela, vale também a menção pelo nome inteiro
        if n not in CERTO and v < (52 if not casa else 34 if ' ' in n else 40): continue
        best = max(best, (v + min(24, peso * 1.5) + (casa if v >= 50 else casa / 2) - (30 if mid in ('seccional', 'esqueleto-geral', 'sn-organizacao') else 0), mid))
    if n in CERTO and not best[1]: ruim.append(f'{n}: não acha "{CERTO[n][1]}" em {CERTO[n][0]}')
    if best[1]: out.setdefault(best[1], []).append(n + ('>' + P[n][0] if P[n][0] != n else ''))
    else: falta.append(n)
if ruim: sys.exit('Corrija a lista CERTO:\n' + '\n'.join(ruim))
J_ = J('modules.json'); J_['onde'] = {k: sorted(v) for k, v in sorted(out.items())}
open(R + 'data/modules.json', 'w').write(json.dumps(J_, ensure_ascii=False, indent=0))
print(sum(map(len, out.values())), 'nomes com trecho;', len(falta), 'sem:', '; '.join(sorted(falta)))
