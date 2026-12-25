"""Liga cada estrutura das fichas a um render nosso (img/cadaver/atlas): data/pecas.json {m: {id do músculo: {img, ap, pt}}, l: {acidente}, v: {víscera}, n: {parte do SN}}.
pt = [x, y] da estrutura em fração do quadro; ap = o mesmo quadro só em gesso, sem o músculo (frente dos cartões de origem e inserção; existe só em m).
Sem coral na imagem (acidentes, câmaras do coração, hilo do pulmão), quem mostra a estrutura é o pt. Só entra par que mostra a estrutura da ficha:
sem malha fiel, fica sem peça. Uso, depois de oficina/cadaver/atlas_cards.py e montar.py: python3 oficina/pecas.py"""
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = lambda f: json.load(open(f'{R}/data/{f}')); K = lambda f: {c['id']: c for c in json.load(open(f'{R}/oficina/cadaver/{f}'))}
A, X = K('atlas_cards.json'), K('pecas_extra.json'); O = {'m': {}, 'l': {}, 'v': {}, 'n': {}}
C = [c | {k: v for k, v in A[c['id']].items() if k in ('ap', 'pt')} for c in J('cadaver.json')['cards'] if c.get('cr') == 'atlas' and c.get('img') and c['id'] in A]; P = {c['id']: c for c in C}
# Só vale render da própria estrutura: mesmo id ou mesmo nome (sem o que está entre parênteses), ou uma peça pc: feita para a ficha. Repartir a chave do atlas (k3) não
# basta: foi assim que o átrio ganhou a valva mitral. Sem par certo a ficha fica sem peça. MESMO: nome diferente, mesmo conjunto, conferido à mão.
MESMO = {'v:bronquios': 'arvore-bronquial', 'n:hipofise': 'hipofise', 'n:coliculo-superior': 'coliculo-superior', 'n:coliculo-inferior': 'coliculo-inferior'}
limpo = lambda n: re.sub(r'\s*\(.*?\)', '', n.lower().replace('músculo ', '')).strip()
por = {}
for c in C: por.setdefault((c['id'].split(':')[0], c['sys'], c['k']), []).append(c)
def escolhe(tipo, k, sis, nome):
    L = [c for (t, s, kk), v in por.items() if t == tipo and kk == k and (sis is None or s in sis) for c in v]
    if not L: return None
    return next((c for c in L if c['n'].lower() == nome.lower()), None) or next((c for c in L if c['id'] == f'{tipo}:{k}' and tipo == 'cvo' or limpo(c['n']) == limpo(nome)), None)
def poe(g, i, c):
    c = X.get(f'pc:{g}-{i}') or (P['cva:' + MESMO[f'{g}:{i}']] if f'{g}:{i}' in MESMO else c)
    if c: O[g][i] = {k: v for k, v in dict(img=c['img'], ap=c.get('ap'), pt=c.get('pt')).items() if v}
for m in J('muscles.json')['m']: poe('m', m['id'], escolhe('cva', m['id'], ('muscular',), m['n']))
for l in J('landmarks.json')['l']: poe('l', l['id'], escolhe('cvo', l['id'], None, l['n']) or P.get('cva:' + l['id']))
for k in 'escafoide semilunar piramidal pisiforme trapezio trapezoide capitato hamato'.split(): poe('l', k, next((c for c in C if c['id'] in (f'cva:{k}', f'cva:osso-{k}', f'cva:{k}-osso') and c['sys'] == 'esqueletico'), None))
for v in J('visceras.json')['v']: poe('v', v['id'], escolhe('cva', v.get('k3') or v['id'], None, v['n']))
for p in J('neuro.json')['p']: poe('n', p['id'], escolhe('cva', p.get('k3') or p['id'], ('nervoso',), p['n']))
for g in O.values():
    for x in g.values():
        for q in ('img', 'ap'): assert q not in x or os.path.exists(f'{R}/{x[q]}'), x
json.dump(O, open(f'{R}/data/pecas.json', 'w'), ensure_ascii=False, separators=(',', ':')); print({k: len(v) for k, v in O.items()}, os.path.getsize(f'{R}/data/pecas.json') // 1024, 'KB')
