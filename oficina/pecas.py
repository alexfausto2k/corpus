"""Liga cada estrutura das fichas a um render nosso (img/cadaver/atlas): data/pecas.json {m: {id do músculo: {img, ap, pt}}, l: {acidente}, v: {víscera}, n: {parte do SN}}.
pt = [x, y] da estrutura em fração do quadro; ap = o mesmo quadro só em gesso, sem o músculo (frente dos cartões de origem e inserção; existe só em m).
Sem coral na imagem (acidentes, câmaras do coração, hilo do pulmão), quem mostra a estrutura é o pt. Só entra par que mostra a estrutura da ficha:
sem malha fiel, fica sem peça. Uso, depois de oficina/cadaver/atlas_cards.py e montar.py: python3 oficina/pecas.py"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = lambda f: json.load(open(f'{R}/data/{f}')); K = lambda f: {c['id']: c for c in json.load(open(f'{R}/oficina/cadaver/{f}'))}
A, X = K('atlas_cards.json'), K('pecas_extra.json'); O = {'m': {}, 'l': {}, 'v': {}, 'n': {}}
C = [c | {k: v for k, v in A[c['id']].items() if k in ('ap', 'pt')} for c in J('cadaver.json')['cards'] if c.get('cr') == 'atlas' and c.get('img') and c['id'] in A]; P = {c['id']: c for c in C}
# a malha não mostra o que a ficha descreve (pericárdio, pleura, peritônio, cavidade nasal, complexo estimulante, veia porta): sem peça
SEM = {'v': 'pericardio sistema-conducao pleuras peritonio nariz-cavidade veia-porta'.split(), 'n': []}
# ficha -> cartão cujo nome é outro, conferido à mão
PAR = {'n': {'hipofise': 'hipofise', 'coliculo-superior': 'coliculo-superior', 'coliculo-inferior': 'coliculo-inferior', 'corpo-mamilar': 'corpo-mamilar', 'retina-nervo-optico': 'nervo-optico', 'area-motora-primaria': 'giro-pre-central',
             'area-somestesica': 'giro-pos-central', 'area-somestesica-secundaria': 'lobulo-parietal-superior-e-pre-cuneo'}, 'v': {}}
por = {}
for c in C: por.setdefault((c['id'].split(':')[0], c['sys'], c['k']), []).append(c)
def escolhe(tipo, k, sis, nome):
    L = [c for (t, s, kk), v in por.items() if t == tipo and kk == k and (sis is None or s in sis) for c in v]
    if not L: return None
    ex = [c for c in L if c['n'].lower().replace('músculo ', '') == nome.lower()] or [c for c in L if c['id'] == f'{tipo}:{k}']
    return (ex or sorted(L, key=lambda c: len(c['n'])))[0]
def poe(g, i, c):
    if i in SEM.get(g, []): return
    c = X.get(f'pc:{g}-{i}') or (P[f"cva:{PAR[g][i]}"] if i in PAR.get(g, {}) else c)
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
