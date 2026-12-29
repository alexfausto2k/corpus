"""Onde cada estrutura é explicada nos resumos: campo `onde` de data/modules.json ({módulo: [nomes sem acento]}), usado por "Ler no resumo"
no fim da sessão (js/views/flashcards.js). Procura como vaiAoTermo() de teoria.js: título, depois negrito, depois texto, fora das questões.
Nome que não aparece fica sem link. Rode depois de mudar resumos:  python3 oficina/onde_resumo.py"""
import json, re, glob, os
from bs4 import BeautifulSoup
GU = {'gu-urinario': 'uri', 'gu-masc': 'masc', 'gu-fem': 'fem'}
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; import unicodedata
J = lambda f: json.load(open(R + 'data/' + f))
li = lambda t: re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode()).strip()
limpo = lambda n: re.sub(r'\s+', ' ', re.sub(r'\(.*?\)', '', re.sub(r'^M\. ', '', n))).strip()
N = {}
def add(n, *cats):
    k = li(limpo(n))
    if len(k) > 3 and len(k.split()) < 8: N.setdefault(k, set()).update(cats)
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
M = J('modules.json')['mods']; T = {}; NL = '\n' in open(R + 'data/modules.json').read()[:200]
for m in M:
    f = m.get('doc') or f"data/gu/{GU.get(m['id'])}.html"
    if not os.path.exists(R + f): print('sem resumo', m['id']); continue
    s = BeautifulSoup(open(R + f), 'html.parser')
    for x in s.find_all('section'):
        h = x.find('h2')
        if h and re.match(r'\s*\d*\s*(quest|gabarito|refer)', h.get_text(), re.I): x.decompose()
    for x in s(['style', 'script', 'svg']): x.decompose()
    T[m['id']] = (m['cat'], [' | '.join(' ' + li(e.get_text(' ')) + ' ' for e in s.select(q)) for q in ('h2,h3,h4', 'b,strong,th', 'td,p,li,figcaption')])
out, falta = {}, []
for n, cats in N.items():
    rx = re.compile(' ' + re.sub(r'^\w+', lambda m: m.group() + 's?', n) + 's? '); best = (0, '')
    for mid, (cat, L) in T.items():
        q = [len(rx.findall(x)) for x in L]
        if not any(q): continue
        p = (30 if q[0] else 0) + (12 if q[1] else 0) + min(6, sum(q)) + (40 if mid in cats else 25 if cat in cats else 0) - (30 if mid in ('seccional', 'esqueleto-geral') else 0)
        best = max(best, (p, mid))
    if best[0] >= 14 or (best[0] and cats & {best[1], T.get(best[1], ('',))[0]}): out.setdefault(best[1], []).append(n)
    else: falta.append(n)
P = J('modules.json'); P['onde'] = {k: sorted(v) for k, v in sorted(out.items())}
open(R + 'data/modules.json', 'w').write(json.dumps(P, ensure_ascii=False, indent=0 if NL else None, separators=None if NL else (',', ':')))
print(sum(map(len, out.values())), 'nomes com trecho;', len(falta), 'sem; ex.:', falta[:12]); print({k: len(v) for k, v in out.items()})
