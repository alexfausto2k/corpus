"""Pranchas do tronco encefálico e do cerebelo (dez/2026), a partir de dois PDFs enviados pelo estudante:
 - 'Modelo Anatômico 3D Tronco Encefálico e Cerebelo' (2B.3D.4U, material de terceiros: SÓ no artifact privado)
 - 'Roteiro de estudo prático: tronco encefálico e nervos cranianos', Prof. Erivan Façanha (UFC/UC), página 1 (fotos do modelo impresso da aula).
Os rótulos são texto e as linhas de chamada são curvas vetoriais do PDF: o ponto do alfinete é a ponta da linha do lado da figura,
e a tarja cobre o texto do rótulo. Uso: python3 tronco_pranchas.py <pdf_modelo> <pdf_erivan>  → data/lab_tronco.json + img/aulas/tronco_*.webp"""
import sys, json, re, os, pdfplumber
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DPI = 170

def lines_of(page):
    """linhas de texto, separando colunas (vão horizontal grande entre palavras)"""
    W = sorted(page.extract_words(keep_blank_chars=False, use_text_flow=False), key=lambda w: (round(w['top']), w['x0']))
    out = []
    for w in W:
        l = out[-1] if out else None
        if l and abs(w['top'] - l['top']) < 2.5 and 0 <= w['x0'] - l['x1'] < 9:
            l['s'] += ' ' + w['text']; l['x1'] = w['x1']; l['bottom'] = max(l['bottom'], w['bottom'])
        else: out.append(dict(s=w['text'], x0=w['x0'], x1=w['x1'], top=w['top'], bottom=w['bottom']))
    return out

def segs(page):
    """segmentos das linhas de chamada: retângulos finos (traço horizontal/vertical) e polígonos finos (traço inclinado)"""
    S, dots = [], []
    for r in page.rects:
        w, h = r['x1'] - r['x0'], r['bottom'] - r['top']
        if r.get('stroke') and not r.get('fill') and min(w, h) < 1.2: pass
        if h < 1.2 and w > 3: y = (r['top'] + r['bottom']) / 2; S.append(((r['x0'], y), (r['x1'], y)))
        elif w < 1.2 and h > 3: x = (r['x0'] + r['x1']) / 2; S.append(((x, r['top']), (x, r['bottom'])))
    for c in page.curves + page.lines:
        pts = [(float(x), float(y)) for x, y in (c.get('pts') or [])]
        if len(pts) < 2: continue
        if c.get('stroke') and not c.get('fill'):  # traço vetorial (linhas tracejadas das fissuras): cada trecho é um segmento
            S.extend((pts[i], pts[i + 1]) for i in range(len(pts) - 1)); continue
        w, h = c['x1'] - c['x0'], c['bottom'] - c['top']
        if max(w, h) < 7 and len(pts) > 12: dots.append(((c['x0'] + c['x1']) / 2, (c['top'] + c['bottom']) / 2)); continue
        # traço fino: par de pontos mais distantes; espessura pequena
        best = max(((a, b) for a in pts for b in pts), key=lambda ab: (ab[0][0] - ab[1][0]) ** 2 + (ab[0][1] - ab[1][1]) ** 2)
        L = ((best[0][0] - best[1][0]) ** 2 + (best[0][1] - best[1][1]) ** 2) ** .5
        area = abs(sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts)))) / 2
        if L > 1.0 and area / L < 2.5: S.append(best)
    return S, dots

def dist_box(p, b, pad=0):
    x, y = p; dx = max(b['x0'] - pad - x, 0, x - b['x1'] - pad); dy = max(b['top'] - pad - y, 0, y - b['bottom'] - pad)
    return (dx * dx + dy * dy) ** .5

def d2(a, b): return ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** .5

def prancha(page, crop, skip, merge=()):
    """crop: (x0,top,x1,bottom) em pontos do PDF. skip: regex de textos que não são rótulos."""
    L = [l for l in lines_of(page) if crop[0] <= l['x0'] and l['x1'] <= crop[2] and crop[1] <= l['top'] and l['bottom'] <= crop[3] and not re.search(skip, l['s'])]
    S, dots = segs(page)
    S = [s for s in S if all(crop[0] - 2 <= x <= crop[2] + 2 and crop[1] - 2 <= y <= crop[3] + 2 for x, y in s)]
    # rótulos de duas linhas: juntar quando a de baixo começa minúscula/parêntese
    L.sort(key=lambda l: (round(l['x0'] / 40), l['top']))
    J = []
    for l in L:
        if J and abs(l['x0'] - J[-1]['x0']) < 25 and 0 <= l['top'] - J[-1]['bottom'] < (12 if re.search(r' (da|do|de)$', J[-1]['s']) else 6) and (l['s'][0].islower() or l['s'][0] in '(' or J[-1]['s'].endswith(('da', 'do', 'de', '-'))):
            a = J[-1]; a['s'] += ' ' + l['s']; a['x0'] = min(a['x0'], l['x0']); a['x1'] = max(a['x1'], l['x1']); a['bottom'] = l['bottom']
        else: J.append(dict(l))
    pins = []
    cx = (crop[0] + crop[2]) / 2
    for l in J:
        # traço que nasce no rótulo: horizontal logo abaixo/ao lado, ou qualquer segmento com ponta encostada no texto
        cand = []
        for i, s in enumerate(S):
            for a, b in ((s[0], s[1]), (s[1], s[0])):
                dd = dist_box(a, l)
                if dd < (30 if l['s'].startswith('Fissura') and a[1] > l['bottom'] else 6): cand.append((dd, i, b))
        if not cand: continue
        cand.sort(); _, i, cur = cand[0]; seen = {i}
        for _ in range(40):
            nxt = None
            for j, s in enumerate(S):
                if j in seen: continue
                for a, b in ((s[0], s[1]), (s[1], s[0])):
                    if d2(a, cur) < 4.5 and (nxt is None or d2(a, cur) < nxt[0]): nxt = (d2(a, cur), j, b)
            if not nxt: break
            seen.add(nxt[1]); cur = nxt[2]
        if dots:
            dd = min(dots, key=lambda q: d2(q, cur))
            if d2(dd, cur) < 6: cur = dd
        if dist_box(cur, l) < 15: continue  # não saiu do rótulo
        pins.append(dict(n=l['s'], x=cur[0], y=cur[1], box=[l['x0'] - 2, l['top'] - 1.5, l['x1'] + 2, l['bottom'] + 1.5]))
    return pins, J

def render(pdf, idx, crop, out):
    from pdf2image import convert_from_path
    im = convert_from_path(pdf, dpi=DPI, first_page=idx + 1, last_page=idx + 1)[0]
    s = DPI / 72; c = [round(v * s) for v in crop]
    im = im.crop(c); im.thumbnail((1600, 1600)); im.save(out, 'WEBP', quality=82)
    return im.size

def pct(pins, crop):
    W, H = crop[2] - crop[0], crop[3] - crop[1]
    o = []
    for p in pins:
        b = p['box']
        o.append(dict(n=p['n'], x=round((p['x'] - crop[0]) / W * 100, 1), y=round((p['y'] - crop[1]) / H * 100, 1),
                      box=[round((b[0] - crop[0]) / W * 100, 1), round((b[1] - crop[1]) / H * 100, 1), round((b[2] - b[0]) / W * 100, 1), round((b[3] - b[1]) / H * 100, 1)]))
    return o

if __name__ == '__main__':
    pm, pe = sys.argv[1], sys.argv[2]
    SK = r'^(DI = |\(DI\) = |Legenda|Indica |Demais estruturas|Face |Tronco Encef|Cerebelo$|Corte |Medula Espinhal Cervical|Mesencéfalo - ao|Partes do|\d+$|Hemisfério Cerebelar (Direito|Esquerdo)$|Vérmis$|Hemisfério Cerebelar (Direito|Esquerdo) Vérmis|Substância (Cinzenta|Branca)$|Fissuras|Pré-central$|Pré-culminar$|Prima$|Pré-central Pré|Pós-clival$|Horizontal$|Pré-piramidal$|Pós-piramidal$|Póstero-lateral$)'
    PAG = {5: 'Face anterior: tronco encefálico, diencéfalo e cerebelo', 6: 'Corte no plano mediano', 7: 'Face posterior: tronco encefálico e diencéfalo',
           8: 'Face lateral: tronco encefálico, diencéfalo e cerebelo', 9: 'Corte transversal da medula espinal cervical', 10: 'Corte transversal do mesencéfalo (nível do colículo superior)',
           12: 'Cerebelo: face superior', 13: 'Cerebelo: face anterior', 14: 'Cerebelo: face inferior', 15: 'Face posterior: tronco encefálico, diencéfalo e cerebelo'}
    os.makedirs(f'{R}/img/aulas', exist_ok=True)
    pecas = []
    doc = pdfplumber.open(pm)
    for i, t in PAG.items():
        pg = doc.pages[i]; crop = (0, 62, pg.width, pg.height - 4)
        pins, J = prancha(pg, crop, SK)
        f = f'img/aulas/tronco_m{i + 1:02d}.webp'; render(pm, i, crop, f'{R}/{f}')
        pecas.append(dict(id=f'te_m{i + 1:02d}', r='atlas-tronco', t=t, v='Modelo anatômico 3D (2B.3D.4U)', img=f, m=pct(pins, crop)))
        print(i + 1, t, len(pins), 'de', len(J), 'rótulos;', 'sem linha:', [l['s'] for l in J if l['s'] not in {p['n'] for p in pins}][:8])
    # roteiro do Prof. Erivan: as fotos da p. 1 têm rótulos em imagem de baixa resolução (613 px); não dá para cobrir com segurança. Fica só o texto (teoria).
    json.dump(dict(fonte='Pranchas de tronco encefálico e cerebelo: Modelo Anatômico 3D (2B.3D.4U) . Uso privado de estudo.',
                   regioes={'atlas-tronco': dict(n='Tronco encefálico e cerebelo (modelos 3D)', c='#3f7fbf', sys='nervoso')}, pecas=pecas, notas={}, dicas={}),
              open(f'{R}/data/lab_tronco.json', 'w'), ensure_ascii=False, separators=(',', ':'))
