"""Confere um resumo completo de módulo (data/teoria/<id>.html).
Uso, da raiz do repositório:  python3 oficina/teoria_check.py <id> [<id> ...]
Verifica: HTML bem formado (tags abertas/fechadas), nada proibido (script, style, iframe, link, on*=, http externo em src),
links internos (#atlas-, #teoria-, #laboratorio-) que existem, imagens que existem e não são de terceiros (img/aulas),
classes fora do vocabulário dos resumos e tamanho."""
import json, os, re, sys
from html.parser import HTMLParser
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(os.path.join(R, p)))
atlas = {m['k'] for g in J('atlas/manifest.json')['groups'].values() for m in g['meshes']}
atlas |= {k + s for k in list(atlas) for s in ('D', 'E')}
try: atlas |= set(J('data/encefalo.json').get('giros', {})) | {'sulco:' + s['id'] for s in J('data/encefalo.json').get('sulcos', [])}
except Exception: pass
try: atlas |= {'corte:' + c['id'] for c in J('data/encefalo.json').get('cortes', [])} | {'tronco', 'tronco:ant', 'tronco:post', 'tronco:lat', 'tronco:inf', 'tronco:csup', 'tronco:cinf', 'tronco:cant', 'tronco:cpost'} | {'acid:' + k for k in J('data/acidentes3d.json')['a']}
except Exception: pass
mods = {m['id'] for m in J('data/modules.json')['mods']}
lab = {p['id'] for f in ('data/lab.json', 'data/lab2.json') for p in J(f)['pecas']}
VOC = set('''tag plain box key prova clin deep mnem grid2 sec flow newpage num dense master sm img fig tight chip o mini note toc2 toc sub
refs-compact questions answers legend kicker ideias cover cover-grid cols2 chips boxlegend meta var atl rainbow neutro'''.split())
VOC |= {f'n-c{i}' for i in range(1, 9)} | {f'g-c{i}' for i in range(1, 9)}
VOID = {'br', 'img', 'hr', 'wbr', 'path', 'line', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'stop', 'use'}
class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.st = []; s.err = []; s.cls = set(); s.links = []; s.imgs = []
    def handle_starttag(s, t, a):
        d = dict(a)
        if t in ('script', 'style', 'iframe', 'link', 'object', 'embed', 'form', 'input'): s.err.append(f'tag proibida <{t}> linha {s.getpos()[0]}')
        for k, v in a:
            if k.startswith('on'): s.err.append(f'atributo {k} linha {s.getpos()[0]}')
        for c in (d.get('class') or '').split(): s.cls.add(c)
        if t == 'a' and d.get('href'): s.links.append((d['href'], s.getpos()[0]))
        if t == 'img': s.imgs.append((d.get('src', ''), s.getpos()[0]))
        if t not in VOID: s.st.append((t, s.getpos()[0]))
    def handle_startendtag(s, t, a): pass
    def handle_endtag(s, t):
        if t in VOID: return
        if not s.st or s.st[-1][0] != t:
            s.err.append(f'</{t}> linha {s.getpos()[0]} fecha {s.st[-1] if s.st else "nada"}')
            for i in range(len(s.st) - 1, -1, -1):
                if s.st[i][0] == t: del s.st[i:]; break
        else: s.st.pop()
ok = True
for id_ in sys.argv[1:]:
    f = os.path.join(R, 'data/teoria', id_ + '.html')
    if not os.path.exists(f): print(id_, 'FALTA', f); ok = False; continue
    txt = open(f, encoding='utf-8').read()
    p = P(); p.feed(txt)
    e = list(p.err) + [f'<{t}> da linha {l} não fechada' for t, l in p.st]
    for h, l in p.links:
        m = re.match(r'#(atlas|teoria|laboratorio)-(.+)', h)
        if h.startswith('http') or (h.startswith('#') and f'id="{h[1:]}"' in txt): continue
        if not m: e.append(f'link {h} linha {l} (use #atlas-, #teoria-, #laboratorio- ou URL completa)'); continue
        kind, x = m.groups()
        if kind == 'atlas' and x not in atlas and x not in ('encefalo',): e.append(f'atlas inexistente: {x} linha {l}')
        if kind == 'teoria' and x not in mods: e.append(f'módulo inexistente: {x} linha {l}')
        if kind == 'laboratorio' and x not in lab: e.append(f'peça inexistente: {x} linha {l}')
    for s, l in p.imgs:
        if s.startswith('http') or 'img/aulas' in s or not os.path.exists(os.path.join(R, s)): e.append(f'imagem inválida: {s} linha {l}')
    if '—' in txt: e.append(f'{txt.count("—")} travessões (—): troque por dois-pontos, vírgula ou parênteses')
    unk = sorted(c for c in p.cls if c not in VOC)
    print(f'{id_}: {len(txt)/1024:.0f} KB, {txt.count("<section")} seções, {txt.count("box prova")} prova, {txt.count("box clin")} clínica, {txt.count("<figure")} figuras, {txt.count("<table")} tabelas')
    if unk: print('  classes fora do vocabulário:', ' '.join(unk))
    for x in e: print('  ERRO', x)
    ok &= not e
sys.exit(0 if ok else 1)
