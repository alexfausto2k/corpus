"""Põe (ou atualiza) as figuras 3D de oficina/figuras3d_spec.py nos resumos data/teoria/<modulo>.html.
Uso (da raiz): python3 oficina/figuras3d_inserir.py [modulo ...]
Cada figura do spec com 'antes' (trecho único do HTML: a figura entra logo antes dele) ou 'depois' (entra logo depois)
vira <figure class="fig"><img ...><figcaption><b>Atlas 3D.</b> legenda <a class="atl" href="#atlas-...">abrir no Atlas 3D</a></figcaption></figure>.
Rodar de novo substitui a figura que já tem o mesmo src (idempotente)."""
import os, re, sys, html, importlib.util
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('spec', os.path.join(R, 'oficina/figuras3d_spec.py')); S = importlib.util.module_from_spec(spec); spec.loader.exec_module(S)

def bloco(mod, f):
    src = f'img/teoria/{mod}/{f["nome"]}.webp'
    alt = html.escape(f.get('alt') or re.sub('<[^>]+>', '', f['legenda']), quote=True)
    rota = f.get('link') or (f.get('rota') if f.get('rota', 'atlas') != 'atlas' else ('atlas-' + f['ids'][0].split('|')[0] if f.get('ids') else 'atlas'))
    return src, (f'<figure class="fig"><img src="{src}" alt="{alt}" loading="lazy"><figcaption><b>Atlas 3D.</b> {f["legenda"]} '
                 f'<a class="atl" href="#{rota}">abrir no Atlas 3D</a></figcaption></figure>\n')

for mod in (sys.argv[1:] or list(S.FIG)):
    p = os.path.join(R, 'data/teoria', mod + '.html'); t = open(p, encoding='utf-8').read(); n = 0
    for f in S.FIG.get(mod, []):
        if not (f.get('antes') or f.get('depois') or f.get('secao')): continue
        src, b = bloco(mod, f)
        t = re.sub(r'<figure class="fig"><img src="' + re.escape(src) + r'".*?</figure>\n?', '', t, flags=re.S)
        if f.get('secao'):  # secao=N: no fim da seção N (pos='fim') ou logo depois da caixa "Em uma frase" (pos='inicio')
            m = re.search(r'<span class="num n-c\d">' + str(f['secao']) + r'</span>', t)
            if not m: print(f'{mod}/{f["nome"]}: seção {f["secao"]} não achada'); continue
            if f.get('pos') == 'inicio':
                j = t.index('<div class="box key">', m.end()); d = 0
                for mm in re.finditer(r'<div\b|</div>', t[j:]):
                    d += 1 if mm.group() == '<div' else -1
                    if d == 0: i = j + mm.end(); break
                b = '\n' + b
                while t[i:].lstrip().startswith('<figure class="fig"><img src="img/teoria/'):  # mantém a ordem do spec
                    i = t.index('</figure>', i) + len('</figure>')
            else: i = t.index('</section>', m.end())
            t = t[:i] + b + t[i:]; n += 1; continue
        a = f.get('antes') or f.get('depois'); k = t.count(a)
        if k != 1: print(f'{mod}/{f["nome"]}: âncora aparece {k} vezes: {a[:60]!r}'); continue
        i = t.index(a) + (0 if f.get('antes') else len(a))
        if f.get('depois') and not b.startswith('\n'): b = '\n' + b
        t = t[:i] + b + t[i:]; n += 1
    open(p, 'w', encoding='utf-8').write(t); print(mod, n, 'figuras')
