"""Leva os esquemas (SVG) dos resumos para a paleta "gesso e coral": cada cor mantém a família (artéria continua avermelhada,
veia azulada, nervo amarelado...), só que terrosa e baixa, porque as legendas citam as cores. Cinzas viram tons quentes.
Pode rodar de novo: o SVG já convertido leva data-pal="gc" e é pulado. Uso: python3 oficina/esquemas_cores.py"""
import re, glob, math, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def lin(v): v /= 255; return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
def gam(v): v = max(0, min(1, v)); return round(255 * (12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055))
def oklch(h):
    r, g, b = (lin(int(h[i:i + 2], 16)) for i in (1, 3, 5))
    l, m, s = (x ** (1 / 3) for x in (.4122214708 * r + .5363325363 * g + .0514459929 * b, .2119034982 * r + .6806995451 * g + .1073969566 * b, .0883024619 * r + .2817188376 * g + .6299787005 * b))
    L, a, bb = .2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s
    return L, math.hypot(a, bb), math.degrees(math.atan2(bb, a)) % 360
def hexa(L, C, H):
    a, b = C * math.cos(math.radians(H)), C * math.sin(math.radians(H))
    l, m, s = ((L + .3963377774 * a + .2158037573 * b) ** 3, (L - .1055613458 * a - .0638541728 * b) ** 3, (L - .0894841775 * a - 1.291485548 * b) ** 3)
    return '#%02x%02x%02x' % tuple(gam(x) for x in (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.7076147010 * s))
def troca(h):
    h = h.lower()
    if len(h) == 4: h = '#' + ''.join(c * 2 for c in h[1:])
    L, C, H = oklch(h)
    if L > .985: return '#fdfaf3'                      # branco → papel
    if C < .03: return hexa(min(L, .955), .013 if L > .5 else .018, 70)  # cinza → cinza quente
    # vermelho e rosa-vinho caminham para o coral; o resto fica na própria família
    if H < 45 or H > 350: H = 38 if H < 45 else 15; k = .8
    elif H < 75: H = max(H, 62); k = .7                # laranja vira ocre, para não se confundir com o coral
    else: k = .52
    if L > .88: k *= .8; L = min(L, .925)              # fundos claros
    return hexa(L, min(C * k, .145), H)
if __name__ == '__main__':
    n = 0
    for f in sorted(glob.glob(R + '/data/teoria/*.html') + glob.glob(R + '/data/gu/*.html')):
        s = open(f, encoding='utf-8').read()
        def um(m):
            global n
            t = m.group(0)
            if 'data-pal="gc"' in t[:400]: return t
            n += 1
            t = re.sub(r'(?<![\w&(/])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b(?!\))', lambda x: troca(x.group(0)), t)
            t = re.sub(r'\b(fill|stroke)="white"', r'\1="#fdfaf3"', t)
            t = re.sub(r'\brx="(\d+(?:\.\d+)?)"', lambda x: 'rx="3"' if 3 < float(x.group(1)) <= 14 else x.group(0), t) if 'ellipse' not in t else re.sub(r'(<rect\b[^>]*?)\brx="(\d+(?:\.\d+)?)"', lambda x: x.group(1) + 'rx="3"' if 3 < float(x.group(2)) <= 14 else x.group(0), t)
            return t.replace('<svg', '<svg data-pal="gc"', 1)
        s2 = re.sub(r'<svg.*?</svg>', um, s, flags=re.S)
        if s2 != s: open(f, 'w', encoding='utf-8').write(s2)
    print(n, 'esquemas convertidos')
