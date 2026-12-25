"""Junta textos.py, atlas_cards.json (renders do Atlas 3D), fotos_abertas.json e os músculos de nomes.FIX em data/cadaver.json."""
import json, os, sys, re, collections
A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, A); R = os.path.dirname(os.path.dirname(A))
import textos; from nomes import NOME, FIX
MU = {m['id']: m for m in json.load(open(f'{R}/data/muscles.json'))['m']}; ST = json.load(open(f'{R}/data/structures.json'))['s']; LA = {l['id']: l for l in json.load(open(f'{R}/data/landmarks.json'))['l']}
CR = {'atlas': dict(t='Atlas 3D do Corpus, malhas BodyParts3D (CC BY-SA 2.1 JP)', u='https://lifesciencedb.jp/bp3d/'),
      'ubc': dict(t='modificada de University of British Columbia, neuroanatomy.ca, via ComprehensiveCadaver (CC BY-NC-SA)', u='https://www.neuroanatomy.ca/'),
      'wikidoc': dict(t='modificada de C. Michael Gibson, WikiDoc.org, via ComprehensiveCadaver (CC BY-SA)', u='https://www.wikidoc.org/'),
      'bluelink': dict(t='BlueLink, University of Michigan Medical School, © B. Kathleen Alsup e Glenn M. Fox; modificada por ComprehensiveCadaver e recortada, uso educacional não comercial', u='https://sites.google.com/a/umich.edu/bluelink/')}
REGN = dict(ms='Membro superior', mi='Membro inferior', dorso='Dorso e coluna', torax='Tórax', abdome='Abdome', pelve='Pelve', cabeca='Cabeça', pescoco='Pescoço')
SY = dict(esq='esqueletico', art='esqueletico', mus='muscular', ner='nervoso', car='cardiovascular', dig='digestorio', res='respiratorio', uri='urinario', gen='genital-masc', end='endocrino', lin='linfatico', sen='sentidos', acid='esqueletico')
SYN = dict(car='Vasos e coração', dig='Digestório', res='Respiratório', uri='Urinário', gen='Genital masculino', end='Endócrino', lin='Linfático', sen='Sentidos')
out = [c | dict(cr=c['cr']) for c in json.load(open(f'{A}/fotos_abertas.json'))]
FEM = re.compile(r'x^')
for c in json.load(open(f'{A}/atlas_cards.json')):
    s, r, k = c['s'], c['r'], c['k']; im = dict(img=c['img']) | ({'pt': c['pt']} if c.get('pt') else {})  # pt: ponto da estrutura em fração do quadro; o app desenha a linha
    if s == 'acid':
        l = LA[k]; dk = 'ac-cr' if r in ('cabeca', 'pescoco') else 'ac-ms' if r == 'ms' else 'ac-tr' if r in ('dorso', 'torax') or 'Sacro' in l['osso'] else 'ac-mi'
        x = f"{l['osso']}. " + ({'passa': 'Passa por aqui: ', 'fixa': 'Fixa-se aqui: '}.get(l['t'], '')) + l['c']
        out.append(dict(id=c['id'], dk=dk, g=re.sub(r' \(.*', '', l['osso']), sys='esqueletico', k=k, n=c['n'], f='Qual acidente ósseo está apontado?', b=c['n'], x=x, **im, cr='atlas', go='#atlas-acid:' + k)); continue
    dk = 'at-ne' if s == 'ner' or c['n'] == 'Hipófise' else 'at-vi' if s not in ('esq', 'art', 'mus') else {'ms': 'at-ms', 'mi': 'at-mi', 'cabeca': 'at-cp', 'pescoco': 'at-cp'}.get(r, 'at-tr')
    m = MU.get(k); st = ST.get(k); x = ''
    if m and s == 'mus': x = f"Inervação: {m['nv']}. Ação: {m['a']}"
    elif st and st.get('loc'): x = st['loc']
    f = {'mus': 'Qual músculo está destacado?', 'esq': 'Qual osso está destacado?'}.get(s, 'Qual estrutura está destacada?')
    if s == 'esq' and 'cartilagem' in c['n'].lower() or re.search(r'Aponeurose|Trato|Fáscia|Tendão|Diafragma', c['n']): f = 'Qual estrutura está destacada?'
    out.append(dict(id=c['id'], dk=dk, g='Encéfalo' if dk == 'at-ne' else SYN.get(s) or REGN[r], sys=SY[s], k=k, n=c['n'], f=f, b=c['n'], x=x, **im, cr='atlas', go='#atlas-' + k))
SYT = dict(embrio='topografica', forames='esqueletico', fibras='nervoso', niveis='nervoso', auton='nervoso', clinica='topografica')
for c in textos.cartoes(): out.append(c | dict(sys=SYT[c['dk']]))
for en, (fx, iv, ac) in FIX.items():
    n = NOME[en]; i = textos.sl(n) if hasattr(textos, 'sl') else re.sub(r'\W+', '-', n.lower()); g = 'Períneo' if re.search(' períneo|bulbo|isquioc', n) else 'Laringe' if 'crico' in n else 'Língua' if re.search('glosso', n) else 'Palato' if re.search('palat|úvula', n) else 'Faringe'
    for q, t, v in (('fix', 'Onde se fixa: ', fx), ('inv', 'Qual é a inervação: ', iv), ('acao', 'Qual é a ação: ', ac)):
        if v: out.append(dict(id=f'cvm:{i}:{q}', dk='musculos', g=g, sys='muscular', n=n, f=f'{t}{n[0].lower() + n[1:]}?', b=v))
ids = collections.Counter(c['id'] for c in out); assert max(ids.values()) == 1, [i for i, v in ids.items() if v > 1]
for c in out:
    if not c.get('x'): c.pop('x', None)
    if 'img' in c: assert os.path.exists(f"{R}/{c['img']}"), c['img']
json.dump(dict(fonte='Roteiro: baralho ComprehensiveCadaver (Mark Abbott). Textos próprios.', pacotes=['data/cadaver_bl.json'], creditos=CR, cards=out), open(f'{R}/data/cadaver.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), dict(collections.Counter(c['dk'] for c in out)))
