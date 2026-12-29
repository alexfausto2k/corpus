"""Todo nome que a busca global ou o "Ler no resumo" mandam para um resumo acha mesmo o nome lá?
python3 oficina/testes/termos.py [-v] (-v lista o destino de cada um)
Confere, com o código do leitor (js/achar.js): `bx` e `onde` de data/modules.json, e as vísceras e regiões que a busca abre no resumo.
Falha: nome sem destino, só nas questões ou dentro de outro nome. Aviso (não falha): destino fraco (menção no texto)."""
import json, os, re, sys, unicodedata
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.join(R, 'oficina'))
from achar import mapa
J = lambda f: json.load(open(os.path.join(R, f))); M = J('data/modules.json'); P, bx = {}, {}; ruim = []
for m in M['mods']:
    for x in m.get('bx', []):
        if '#' in x: continue
        n, _, no = x.split('=')[0].partition('>'); P['busca', n, m['id']] = (no or n, False)
        if n in bx: ruim.append(f'busca: {n} em dois módulos ({bx[n]}, {m["id"]})')
        bx[n] = m['id']
donos = {}
for m, L in M['onde'].items():
    for x in L:
        n, _, no = x.partition('>'); P['resumo', n, m] = (no or n, True)
        if n in donos: ruim.append(f'onde: {n} em dois módulos')
        donos[n] = m
malhas = {x['k'] for g in J('atlas/manifest.json')['groups'].values() for x in g['meshes']}
dono = lambda tag: next((m['id'] for m in M['mods'] if tag in json.dumps(m, ensure_ascii=False)), '')
simples = lambda t: re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode()).strip()
passa = set()
for f, l, t in [('data/visceras.json', 'v', 'tab:visc:'), ('data/regioes.json', 'r', 'tab:topo:')]:
    for x in J(f)[l]:
        if x.get('k3') in malhas: continue
        n = re.sub(r'\s*\([^)]*\)', '', x['n']); c = simples(n); k = ('ficha', x['n'], donos.get(c) or dono(t + x['g'])); P[k] = (P['resumo', c, k[2]][0] if c in donos else n, True); passa.add(k)
A = mapa({'|'.join(k): (n, so, [k[2]]) for k, (n, so) in P.items()}); fraco, topo = [], []
for k in P:
    d = A['|'.join(k)].get(k[2])
    if not d or d[4] and d[4] != 'junto':
        # ficha sem trecho próprio abre o módulo do começo, de propósito: só avisa
        (topo if k in passa else ruim).append(f'{k[0]}: {k[1]} → {k[2]}: ' + (d[4] if d else 'não acha')); continue
    if d[0] < 40: fraco.append(f'{k[1]} → {k[2]}, {d[2][:30]}: {d[3][:70]}')
    if '-v' in sys.argv: print(f'{k[0]:7}{k[1]} → {k[2]} [{d[0]}] {d[2][:30]} | {d[3][:80]}')
# lugares que já erraram, ou que a regra geral pode errar
CERTO = {'busca': {'Bolsa subacromial': ('articulacoes', 'Clínica'), 'Verme': ('tronco-cerebelo', 'Cerebelo'), 'Túnica dartos': ('gu-masc', 'Escroto'), 'Ligamentos cardinais': ('gu-fem', 'Peritônio'), 'Ligamento coronário': ('dg-parede', 'Peritônio'),
         'Fundo gástrico': ('digestorio-tubo', 'Estômago'), 'Nervos esplâncnicos pélvicos': ('snp', 'Plexo sacral'), 'Corioide': ('sentidos-olho', 'Bulbo'), 'Seio petroso superior': ('meninges-vasc', 'Seios'), 'Polpa branca': ('linfatico', '')},
         'resumo': {'rim': ('gu-urinario', 'Rins'), 'bexiga urinaria': ('gu-urinario', 'Bexiga'), 'glandula suprarrenal': ('endocrino', 'Suprarrenais'), 'glandula tireoide': ('endocrino', 'Tireoide'), 'obliquo externo do abdome': ('musculos-tronco', 'Parede abdominal'),
         'baco': ('digestorio-anexos', 'Baço'), 'giro temporal medio': ('diencefalo-telencefalo', 'Telencéfalo'), 'osso temporal': ('cranio', 'Ossos'), 'nervo mediano': ('snp', '')}}
for t, L in CERTO.items():
    for n, (m, s) in L.items():
        d = A.get('|'.join((t, n, m)), {}).get(m)
        if not d or s not in d[2]: ruim.append(f'{t}: {n} devia abrir em {m}, "{s}"; abre em {d and d[2]}')
print('\n  '.join([f'{len(P)} nomes; {len(fraco)} com destino fraco (menção no texto):', *fraco])); print('\n  '.join([f'{len(topo)} fichas que abrem o módulo do começo:', *topo]))
print('tudo certo' if not ruim else '\nFALHA\n' + '\n'.join(ruim)); sys.exit(bool(ruim))
