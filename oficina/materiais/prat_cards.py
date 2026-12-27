"""Cartões da Prática 2: um recorte por foto da prancha, com todos os rótulos cobertos e o rótulo pedido destacado.
O estudante vê a linha da própria prancha indo do rótulo coberto até a estrutura (nada é reposicionado à mão).
Usa /tmp/prat/trace.json (prat_pins.py) só para saber a que foto cada rótulo pertence.
Saída: img/lab2/prc_PP_N.webp e data/pratica.json.
"""
import json, os, numpy as np, pypdfium2 as P, pdfplumber
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PDF = '/mnt/user-data/uploads/90051fea-Pr_tica.pdf'
TR = json.load(open('/tmp/prat/trace.json'))
L2 = json.load(open(f'{R}/data/lab2.json'))
doc = P.PdfDocument(PDF); PL = pdfplumber.open(PDF)
cards, sheets = [], []
for pg in TR:
    pc, W, H = pg['pc'], pg['W'], pg['H']; pans = pg['pans']
    A = doc[pg['p'] - 1].render(scale=3).to_pil().convert('RGB')
    # caixa de cada rótulo: o retângulo vetorial da prancha que contém o texto (mais justo que a caixa do texto)
    RS = [(r['x0'] * 3, r['top'] * 3, r['x1'] * 3, r['bottom'] * 3) for r in PL.pages[pg['p'] - 1].rects if r['x1'] - r['x0'] < 300]
    boxes = []
    for m in pg['pins']:
        cx, cy = m['x'] / 100 * W, m['y'] / 100 * H
        rc = [r for r in RS if r[0] - 4 <= cx <= r[2] + 4 and r[1] - 4 <= cy <= r[3] + 4]
        if rc:
            r = min(rc, key=lambda r: (r[2] - r[0]) * (r[3] - r[1])); boxes.append([r[0] - 3, r[1] - 3, r[2] - r[0] + 6, r[3] - r[1] + 6])
        else: boxes.append([b * W / 100 if i % 2 == 0 else b * H / 100 for i, b in enumerate(m['box'])])  # x, y, w, h em px
    def inside(pt, bx, pad=25): return bx[0] - pad <= pt[0] <= bx[2] + pad and bx[1] - pad <= pt[1] <= bx[3] + pad
    groups = {i: [] for i in range(len(pans))}
    for k, q in enumerate(pg['pins']):
        lc = (q['x'] / 100 * W, q['y'] / 100 * H)
        tip = (q['tip'][0] / 100 * W, q['tip'][1] / 100 * H) if q['tip'] else None
        cand = [i for i, bx in enumerate(pans) if tip and inside(tip, bx)]
        if cand: j = min(cand, key=lambda i: (pans[i][2] - pans[i][0]) * (pans[i][3] - pans[i][1]))
        else:  # sem ponta: foto mais próxima do rótulo
            j = min(range(len(pans)), key=lambda i: np.hypot(max(pans[i][0] - lc[0], 0, lc[0] - pans[i][2]), max(pans[i][1] - lc[1], 0, lc[1] - pans[i][3])))
        groups[j].append(k)
    n = 0
    for j, ks in groups.items():
        if not ks: continue
        n += 1; bx = list(pans[j])
        for k in ks:
            b = boxes[k]; bx = [min(bx[0], b[0]), min(bx[1], b[1]), max(bx[2], b[0] + b[2]), max(bx[3], b[1] + b[3])]
        bx = [max(0, int(bx[0] - 12)), max(0, int(bx[1] - 12)), min(W, int(bx[2] + 12)), min(H, int(bx[3] + 12))]
        cw, ch = bx[2] - bx[0], bx[3] - bx[1]
        f = f'img/lab2/prc_{pg["p"]:02d}_{n}.webp'
        im = A.crop(bx)
        if max(im.size) > 1400: im.thumbnail((1400, 1400))
        im.save(f'{R}/{f}', 'WEBP', quality=78)
        # rótulos que aparecem no recorte (deste grupo ou vizinhos) ficam cobertos
        vis = [i for i, b in enumerate(boxes) if b[0] < bx[2] and b[0] + b[2] > bx[0] and b[1] < bx[3] and b[1] + b[3] > bx[1]]
        rel = lambda b: [round(100 * (b[0] - bx[0]) / cw, 2), round(100 * (b[1] - bx[1]) / ch, 2), round(100 * b[2] / cw, 2), round(100 * b[3] / ch, 2)]
        cabe = lambda r: (lambda x0, y0, x1, y1: [round(x0, 2), round(y0, 2), round(x1 - x0, 2), round(y1 - y0, 2)])(max(0, r[0]), max(0, r[1]), min(100, r[0] + r[2]), min(100, r[1] + r[3]))  # tarja não passa da borda do recorte
        masks = [cabe(rel(boxes[i])) for i in vis]
        R2 = L2['regioes'][pc['r']]
        for k in ks:
            q = pg['pins'][k]
            cards.append(dict(id=f'prc:{pc["id"]}:{k}', img=f, masks=masks, hi=vis.index(k), n=q['n'], r=pc['r'], grp=R2['n'], sys=R2['sys'], t=pc['t'], note=pc.get('nota', '')))
        sheets.append((f, masks, [vis.index(k) for k in ks], [pg['pins'][k]['n'] for k in ks]))
    print(pc['id'], n, 'recortes', sum(len(v) for v in groups.values()), 'cartões')
json.dump({'fonte': 'Prática 2 da turma (pranchas com rótulos e linhas). Cada cartão cobre os rótulos e destaca um; a linha da prancha mostra a estrutura.', 'cards': cards},
          open(f'{R}/data/pratica.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(cards), 'cartões')
# folha de conferência dos recortes
thumbs = []
for f, masks, his, names in sheets:
    im = Image.open(f'{R}/{f}').convert('RGB'); w, h = im.size; dr = ImageDraw.Draw(im)
    for i, b in enumerate(masks):
        r = [b[0] * w / 100, b[1] * h / 100, (b[0] + b[2]) * w / 100, (b[1] + b[3]) * h / 100]
        dr.rectangle(r, fill=(255, 200, 0) if i in his else (40, 60, 70))
        if i in his: dr.text((r[0] + 3, r[1] + 2), names[his.index(i)][:28], fill=(0, 0, 0))
    im.thumbnail((520, 520)); thumbs.append(im)
cols = 4; rows = (len(thumbs) + cols - 1) // cols
for s in range(0, rows, 4):
    sh = Image.new('RGB', (cols * 530, 4 * 530), 'white')
    for i, t in enumerate(thumbs[s * cols:(s + 4) * cols]): sh.paste(t, ((i % cols) * 530, (i // cols) * 530))
    sh.save(f'/tmp/prat/cards_{s // 4}.png')
