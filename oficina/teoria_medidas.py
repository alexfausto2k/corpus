"""Põe width/height (a partir do arquivo) e loading/decoding nas <img> dos resumos (data/teoria/*.html e data/gu/*.html), para o texto não pular
quando a figura carrega, e troca texto alternativo que é só nome de arquivo pela legenda da figura.
Uso, da raiz: python3 oficina/teoria_medidas.py   (pode rodar de novo; rode depois de figuras3d_inserir.py)"""
import glob, html, os, re
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); n = f = 0
for p in sorted(glob.glob(f'{R}/data/teoria/*.html') + glob.glob(f'{R}/data/gu/*.html')):
    s = open(p, encoding='utf-8').read()
    def troca(m):
        global n
        t = m[0]; src = re.search(r'src="([^"]+)"', t)[1]
        if not os.path.exists(f'{R}/{src}'): print('falta', p, src); return t
        w, h = Image.open(f'{R}/{src}').size
        t = re.sub(r'\s(width|height|loading|decoding)="[^"]*"', '', t)
        alt = re.search(r'alt="([^"]*)"', t)
        if not alt or re.fullmatch(r'[a-z0-9_]*', alt[1]):
            c = re.search(r'<figcaption>(.*?)</figcaption>', s[m.end():m.end() + 1500], re.S)
            if c:
                novo = html.escape(html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', c[1]))).strip(), quote=True)
                t = t.replace(alt[0], f'alt="{novo}"') if alt else t[:-1] + f' alt="{novo}">'
        n += 1; return t[:-1].rstrip('/ ') + f' width="{w}" height="{h}" loading="lazy" decoding="async">'
    s2 = re.sub(r'<img\b[^>]*>', troca, s)
    if s2 != s: open(p, 'w', encoding='utf-8').write(s2); f += 1
print(n, 'imagens;', f, 'arquivos mudados')
