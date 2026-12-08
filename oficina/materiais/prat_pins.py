"""Prática 2 (pranchas com rótulos e linhas rosa): acha a ponta de cada linha (onde está a estrutura),
recorta cada foto da prancha e gera peças com o alfinete NA ESTRUTURA (não no rótulo).

Entrada: PDF da prática + peças atuais em data/lab2.json (src2 'pratica', com o nome de cada rótulo).
Saída: /tmp/prat/pecas_pratica_fotos.json, recortes em img/lab2/prf_PP_N.webp e folhas de conferência /tmp/prat/conf_PP.png.
Ajustes manuais (linha cruzando outra, linha interrompida): dicionário FIX no fim, em % da página.
"""
import json, os, sys, numpy as np, pdfplumber, pypdfium2 as P
from collections import deque
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

PDF = '/mnt/user-data/uploads/90051fea-Pr_tica.pdf'
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = '/tmp/prat'; os.makedirs(OUT, exist_ok=True)
S = 3  # escala: 1 pt = 3 px (a imagem da página tem 1800 px de largura)

def colormask(A, rgb, tol=80):
    A = A.astype(int); d = np.sqrt(((A - np.array(rgb)) ** 2).sum(2))
    sat = A.max(2) - A.min(2)
    return (d < tol) & (sat > 70)
def magenta(A): return colormask(A, (201, 34, 175))

def trace(mag, rect, rects, frames=(), maxd=4000):
    H, W = mag.shape
    x0, y0, x1, y1 = [int(round(v * S)) for v in rect]
    block = np.zeros_like(mag)
    for (a, b, c, d) in rects:
        block[max(0, int(b * S) - 3):int(d * S) + 4, max(0, int(a * S) - 3):int(c * S) + 4] = True
    for (a, b, c, d) in frames:  # molduras das fotos: bloqueia só a borda
        a, b, c, d = [int(v * S) for v in (a, b, c, d)]
        block[max(0, b - 5):b + 6, a:c] = True; block[max(0, d - 5):d + 6, a:c] = True
        block[b:d, max(0, a - 5):a + 6] = True; block[b:d, max(0, c - 5):c + 6] = True
    m = ndi.binary_dilation(mag, iterations=1) & ~block
    for g in (9, 22, 45):
        ring = np.zeros_like(mag); ring[max(0, y0 - g):y1 + g + 1, max(0, x0 - g):x1 + g + 1] = True
        ring[max(0, y0 - 3):y1 + 4, max(0, x0 - 3):x1 + 4] = False
        seeds = np.argwhere(ring & m)
        if len(seeds) >= 3: break
    if not len(seeds): return None, 0
    dist = np.full(mag.shape, -1, int); q = deque()
    for y, x in seeds: dist[y, x] = 0; q.append((y, x))
    far, fd = tuple(seeds[0]), 0
    while q:
        y, x = q.popleft(); dd = dist[y, x]
        if dd > fd: fd, far = dd, (y, x)
        if dd >= maxd: continue
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and dist[yy, xx] < 0:
                    dist[yy, xx] = dd + 1; q.append((yy, xx))
    # marcha: começa no ponto de saída mais distante da caixa, na direção que se afasta dela
    c = np.array([(x0 + x1) / 2, (y0 + y1) / 2]); S2 = seeds[:, ::-1].astype(float)
    st = S2[np.argmax(np.linalg.norm(S2 - c, axis=1))]
    near = np.argwhere(m[max(0, int(st[1]) - 14):int(st[1]) + 15, max(0, int(st[0]) - 14):int(st[0]) + 15])
    near = near[:, ::-1] + [max(0, int(st[0]) - 14), max(0, int(st[1]) - 14)]
    dirv = near.mean(0) - c if len(near) else st - c
    # a direção local da linha perto da saída (componente principal), orientada para longe da caixa
    if len(near) > 4:
        u, sv, vt = np.linalg.svd(near - near.mean(0)); dl = vt[0]
        if dl @ (st - c) < 0: dl = -dl
        dirv = dl
    tip2, L2 = march(m, st, dirv)
    return (far[1], far[0]), fd, (tuple(tip2), L2)


def march(mask, start, d0, maxlen=3000):
    """segue a linha a partir de start na direção d0, atravessando cruzamentos e pequenas falhas"""
    H, W = mask.shape; pts = np.argwhere(mask)[:, ::-1].astype(float)
    from scipy.spatial import cKDTree
    T = cKDTree(pts); p = np.array(start, float); d = np.array(d0, float); d /= np.linalg.norm(d) + 1e-9
    path = [p.copy()]; L = 0
    while L < maxlen:
        best = None
        for reach in (6, 10, 16, 24):
            idx = T.query_ball_point(p + d * reach * .7, reach * .75)
            if not idx: continue
            Q = pts[idx]; v = Q - p; n = np.linalg.norm(v, axis=1); ok = n > 2
            if not ok.any(): continue
            Q, v, n = Q[ok], v[ok], n[ok]; cos = (v @ d) / n
            good = cos > .82
            if not good.any(): continue
            j = np.argmax(cos[good] * 2 + n[good] / reach); best = Q[good][j]; break
        if best is None: break
        step = best - p; L += np.linalg.norm(step); nd = step / (np.linalg.norm(step) + 1e-9)
        d = .65 * d + .35 * nd; d /= np.linalg.norm(d); p = best; path.append(p.copy())
    return p, L

def panels(A, mag):
    # fotos: regiões grandes que não são brancas nem rosa
    nonwhite = (A.min(2) < 235) & ~ndi.binary_dilation(mag, iterations=3)
    nonwhite = ndi.binary_opening(nonwhite, iterations=2)
    lab, n = ndi.label(ndi.binary_closing(nonwhite, iterations=6))
    out = []
    for sl in ndi.find_objects(lab):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if h > 220 and w > 220: out.append([sl[1].start, sl[0].start, sl[1].stop, sl[0].stop])
    return out

def main():
    L2 = json.load(open(f'{R}/data/lab2.json'))
    old = [p for p in L2['pecas'] if p.get('src2') == 'pratica']
    doc = P.PdfDocument(PDF); pl = pdfplumber.open(PDF)
    FIX = json.load(open(f'{OUT}/fix.json')) if os.path.exists(f'{OUT}/fix.json') else {}
    pecas = []
    for pc in old:
        p = int(pc['id'].split('_')[1]); pg = pl.pages[p - 1]
        A = np.asarray(doc[p - 1].render(scale=S).to_pil().convert('RGB')); H, W = A.shape[:2]
        mag = magenta(A)
        allr = {}
        for r in pg.rects:
            if r['x1'] - r['x0'] > 560: continue
            col = r.get('stroking_color'); col = tuple(int(255 * c) for c in col) if isinstance(col, (tuple, list)) and len(col) == 3 else None
            allr[tuple(round(v, 1) for v in (r['x0'], r['top'], r['x1'], r['bottom']))] = col
        cen = [(m['x'] / 100 * W / S, m['y'] / 100 * H / S) for m in pc['m']]
        rects = [r for r in allr if any(r[0] - 2 <= cx <= r[2] + 2 and r[1] - 2 <= cy <= r[3] + 2 for cx, cy in cen) and r[2] - r[0] < 300]
        frames = [r for r in allr if r not in rects and r[2] - r[0] > 60 and r[3] - r[1] > 60]
        pans = panels(A, mag)
        pins = []
        for m in pc['m']:
            cx, cy = m['x'] / 100 * W / S, m['y'] / 100 * H / S
            rc = [r for r in rects if r[0] - 2 <= cx <= r[2] + 2 and r[1] - 2 <= cy <= r[3] + 2]
            key = f"{pc['id']}:{m['n']}:{round(m['x'])}:{round(m['y'])}"
            if key in FIX:
                tip, how = (FIX[key][0] / 100 * W, FIX[key][1] / 100 * H), 'manual'
            elif rc:
                rc = min(rc, key=lambda r: (r[2] - r[0]) * (r[3] - r[1]))
                col = allr.get(rc) or (201, 34, 175)
                res = trace(colormask(A, col), rc, rects, frames)
                if res[0] is None or res[1] < 25: tip, how = None, 'sem linha'
                else:
                    (tb, fd, (tm, lm)) = res
                    dif = np.hypot(tb[0] - tm[0], tb[1] - tm[1])
                    tip = tb; how = f'marcha {lm:.0f}px; bfs {fd}px; diferença {dif:.0f}px'
            else: tip, how = None, 'sem caixa'
            pins.append(dict(m, tip=None if tip is None else [round(100 * tip[0] / W, 2), round(100 * tip[1] / H, 2)], how=how, key=key, alt=None if tip is None or how == 'manual' else [round(100 * res[0][0] / W, 2), round(100 * res[0][1] / H, 2)]))
        # folha de conferência
        im = Image.fromarray(A).copy(); dr = ImageDraw.Draw(im)
        for bx in pans: dr.rectangle(bx, outline=(0, 160, 255), width=4)
        for k, q in enumerate(pins):
            lx, ly = q['x'] / 100 * W, q['y'] / 100 * H
            if q['tip']:
                tx, ty = q['tip'][0] / 100 * W, q['tip'][1] / 100 * H
                dr.line([lx, ly, tx, ty], fill=(0, 220, 0), width=3); dr.ellipse([tx - 12, ty - 12, tx + 12, ty + 12], outline=(0, 255, 0), width=5)
                dr.text((tx + 14, ty - 10), str(k + 1), fill=(0, 120, 0))
                if q.get('alt') and np.hypot(q['alt'][0] - q['tip'][0], (q['alt'][1] - q['tip'][1]) * H / W) > 2:
                    ax, ay = q['alt'][0] / 100 * W, q['alt'][1] / 100 * H; dr.ellipse([ax - 10, ay - 10, ax + 10, ay + 10], outline=(255, 140, 0), width=5)
            dr.text((lx, ly + 14), f'{k + 1}', fill=(255, 0, 0))
        im.thumbnail((1100, 1600)); im.save(f'{OUT}/conf_{p:02d}.png')
        pecas.append(dict(pc=pc, p=p, W=W, H=H, pans=pans, pins=pins))
        print(pc['id'], len(pins), 'rótulos;', sum(1 for q in pins if q['tip']), 'com ponta;', len(pans), 'fotos', [q['n'] for q in pins if not q['tip']])
    json.dump(pecas, open(f'{OUT}/trace.json', 'w'), ensure_ascii=False)

if __name__ == '__main__':
    main()
