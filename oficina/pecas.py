"""Liga cada estrutura das fichas a um render nosso (img/cadaver/atlas): data/pecas.json {m: {id do músculo: {img}}, l: {acidente}, v: {víscera}, n: {parte do SN}}.
Campos opcionais: ap = o mesmo quadro só em gesso, sem a estrutura (frente dos cartões de origem e inserção); pt = [x, y] da estrutura em fração. Uso: python3 oficina/pecas.py"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = lambda f: json.load(open(f'{R}/data/{f}'))
C = [c for c in J('cadaver.json')['cards'] if c.get('cr') == 'atlas' and c.get('img')]; O = {'m': {}, 'l': {}, 'v': {}, 'n': {}}
por = {}
for c in C: por.setdefault((c['id'].split(':')[0], c['sys'], c['k']), []).append(c)
def escolhe(tipo, k, sis, nome):
    L = [c for (t, s, kk), v in por.items() if t == tipo and kk == k and (sis is None or s in sis) for c in v]
    if not L: return None
    ex = [c for c in L if c['n'].lower().replace('músculo ', '') == nome.lower()] or [c for c in L if c['id'] == f'{tipo}:{k}']
    return (ex or sorted(L, key=lambda c: len(c['n'])))[0]
def poe(g, i, c):
    if c: O[g][i] = {k: v for k, v in dict(img=c['img'], ap=c.get('ap'), pt=c.get('pt')).items() if v}
for m in J('muscles.json')['m']: poe('m', m['id'], escolhe('cva', m['id'], ('muscular',), m['n']))
for l in J('landmarks.json')['l']: poe('l', l['id'], escolhe('cvo', l['id'], None, l['n']) or next((c for c in C if c['id'] == 'cva:' + l['id']), None))
for k in 'escafoide semilunar piramidal pisiforme trapezio trapezoide capitato hamato'.split(): poe('l', k, next((c for c in C if c['id'] in (f'cva:{k}', f'cva:osso-{k}', f'cva:{k}-osso') and c['sys'] == 'esqueletico'), None))
for v in J('visceras.json')['v']: poe('v', v['id'], escolhe('cva', v.get('k3') or v['id'], None, v['n']))
for p in J('neuro.json')['p']: poe('n', p['id'], escolhe('cva', p.get('k3') or p['id'], ('nervoso',), p['n']))
json.dump(O, open(f'{R}/data/pecas.json', 'w'), ensure_ascii=False, separators=(',', ':')); print({k: len(v) for k, v in O.items()}, os.path.getsize(f'{R}/data/pecas.json') // 1024, 'KB')
