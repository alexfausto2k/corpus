"""Cadernos do estudante (Samsung Notes -> PDF): separa fotos, fundo e camadas de escrita.

Em cada página o Samsung Notes grava: fundo (página inteira), fotos (JPEG ou Flate sem transparência)
e a escrita à mão como imagens com SMask (transparência). As fotos extraídas vêm LIMPAS (sem os rótulos),
então não precisam de tarja; o alfinete vai na ponta da linha desenhada pelo estudante.

uso: python3 cadernos_extrai.py <n_caderno> [páginas...]
Saída em /tmp/cad/c<n>/: p<PP>_<k>.png (foto bruta), rev_p<PP>_<k>.jpg (folha de leitura com pontas
candidatas numeradas), info.json (bbox na página, área visível, pontas em % da área visível).
"""
import json, os, sys, io, numpy as np, pdfplumber, pypdfium2 as P
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
from skimage.morphology import skeletonize

U = '/mnt/user-data/uploads/'
CADERNOS = {
    1: 'Anatomia_-_Sistema_Cardiovascular_260830_170933_1.pdf',
    2: 'Anatomia_-_Sistema_Respiratório__260928_144122_1.pdf',
    3: 'Anatomia_261013_101317_1.pdf',
    4: '-_261005_141044_1.pdf',
    5: '-_260617_203713_1.pdf',
    6: '90530ef8-Anatomia__261124_211106.pdf',
}
S = 3  # px por pt
OUT = '/tmp/cad'


def decode(st, w, h):
    f = st.attrs.get('Filter')
    f = f[0] if isinstance(f, list) else f
    if f is not None and 'DCT' in str(f):
        return Image.open(io.BytesIO(st.get_rawdata())).convert('RGB')
    data = st.get_data()
    cs = str(st.attrs.get('ColorSpace'))
    mode = 'L' if 'Gray' in cs else 'RGB'
    return Image.frombytes(mode, (w, h), data[: w * h * (1 if mode == 'L' else 3)])


def smask_of(st):
    sm = st.attrs.get('SMask')
    if sm is None: return None
    sm = sm.resolve()
    w, h = sm.attrs['Width'], sm.attrs['Height']
    return Image.frombytes('L', (w, h), sm.get_data()[: w * h])


def pagina(n, pn, doc=None, pdf=None):
    pdf = pdf or pdfplumber.open(U + CADERNOS[n])
    doc = doc or P.PdfDocument(U + CADERNOS[n])
    p = pdf.pages[pn - 1]
    W, H = int(p.width * S), int(p.height * S)
    render = np.asarray(doc[pn - 1].render(scale=S).to_pil().convert('RGB').resize((W, H)))
    alpha = np.zeros((H, W), np.uint8)
    fotos = []
    for im in p.images:
        x0, t, x1, b = im['x0'], im['top'], im['x1'], im['bottom']
        w, h = im['srcsize']
        if x1 - x0 > p.width * .95 and b - t > p.height * .95: continue  # fundo
        st = im['stream']
        sm = smask_of(st)
        if sm is not None and np.asarray(sm).mean() < 245:  # escrita
            a = sm.resize((max(1, int((x1 - x0) * S)), max(1, int((b - t) * S))))
            X, Y = int(x0 * S), int(t * S)
            A = np.asarray(a); hh, ww = A.shape
            X0, Y0 = max(0, X), max(0, Y); X1, Y1 = min(W, X + ww), min(H, Y + hh)
            if X1 > X0 and Y1 > Y0:
                alpha[Y0:Y1, X0:X1] = np.maximum(alpha[Y0:Y1, X0:X1], A[Y0 - Y:Y1 - Y, X0 - X:X1 - X])
            continue
        if min(w, h) < 150: continue
        fotos.append(dict(bbox=[x0, t, x1, b], img=decode(st, w, h)))
    return render, alpha > 60, fotos


def visivel(render, foto, stroke):
    """Área da foto que aparece na página (recorte + fotos por cima): pixels que batem com a foto bruta."""
    x0, t, x1, b = foto['bbox']
    X0, Y0, X1, Y1 = int(x0 * S), int(t * S), int(x1 * S), int(b * S)
    H, W = render.shape[:2]
    cx0, cy0, cx1, cy1 = max(0, X0), max(0, Y0), min(W, X1), min(H, Y1)
    raw = np.asarray(foto['img'].convert('RGB').resize((X1 - X0, Y1 - Y0))).astype(int)
    raw = raw[cy0 - Y0:cy1 - Y0, cx0 - X0:cx1 - X0]
    ren = render[cy0:cy1, cx0:cx1].astype(int)
    ok = (np.abs(raw - ren).sum(2) < 60) | stroke[cy0:cy1, cx0:cx1]
    ok = ndi.binary_opening(ok, iterations=2)
    rows = np.where(ok.mean(1) > .5)[0]; cols = np.where(ok.mean(0) > .5)[0]
    if len(rows) < 20 or len(cols) < 20: return None, 0
    r = [(cx0 + cols[0]) / S, (cy0 + rows[0]) / S, (cx0 + cols[-1] + 1) / S, (cy0 + rows[-1] + 1) / S]
    frac = ok[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1].mean()
    return r, float(frac)


def pontas(stroke, rect):
    """Pontas de linha candidatas dentro do retângulo (pt): extremidades do esqueleto com pouca tinta em volta."""
    x0, t, x1, b = rect; m = 8 * S
    X0, Y0 = max(0, int(x0 * S) - m), max(0, int(t * S) - m)
    X1, Y1 = min(stroke.shape[1], int(x1 * S) + m), min(stroke.shape[0], int(b * S) + m)
    s = stroke[Y0:Y1, X0:X1]
    if not s.any(): return []
    sk = skeletonize(s)
    nb = ndi.convolve(sk.astype(int), np.ones((3, 3), int), mode='constant') - sk
    ends = np.argwhere(sk & (nb == 1))
    dens = ndi.uniform_filter(s.astype(float), size=13 * S)
    lab, _ = ndi.label(ndi.binary_dilation(s, iterations=2))
    sizes = np.bincount(lab.ravel())
    out = []
    for y, x in ends:
        gx, gy = (X0 + x) / S, (Y0 + y) / S
        if not (x0 <= gx <= x1 and t <= gy <= b): continue
        if dens[y, x] > .10: continue
        if sizes[lab[y, x]] < 40 * S: continue
        out.append((gx, gy))
    # junta pontas muito próximas
    res = []
    for p in out:
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > 16 for q in res): res.append(p)
    return res


def folha(render, rect, cands, path, larg=1100):
    x0, t, x1, b = rect; pad = 0
    c = Image.fromarray(render).crop((int(x0 * S) - pad, int(t * S) - pad, int(x1 * S) + pad, int(b * S) + pad))
    k = larg / c.width; c = c.resize((larg, int(c.height * k)))
    d = ImageDraw.Draw(c)
    try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
    except Exception: F = None
    for i, (gx, gy) in enumerate(cands):
        X, Y = (gx - x0) * S * k, (gy - t) * S * k
        d.ellipse([X - 5, Y - 5, X + 5, Y + 5], outline=(0, 255, 255), width=2)
        d.text((X + 6, Y - 8), str(i), fill=(0, 255, 255), font=F, stroke_width=2, stroke_fill=(0, 0, 0))
    # grade de 10%
    for g in range(1, 10):
        d.line([(c.width * g / 10, 0), (c.width * g / 10, 6)], fill=(255, 255, 0)); d.line([(0, c.height * g / 10), (6, c.height * g / 10)], fill=(255, 255, 0))
    c.save(path, quality=82)


def main(n, pags):
    od = f'{OUT}/c{n}'; os.makedirs(od, exist_ok=True)
    pdf = pdfplumber.open(U + CADERNOS[n]); doc = P.PdfDocument(U + CADERNOS[n])
    info = json.load(open(f'{od}/info.json')) if os.path.exists(f'{od}/info.json') else {}
    for pn in pags:
        render, stroke, fotos = pagina(n, pn, doc, pdf)
        for k, f in enumerate(fotos):
            rect, frac = visivel(render, f, stroke)
            if rect is None or (rect[2] - rect[0]) < 40 or (rect[3] - rect[1]) < 40: continue
            fid = f'p{pn:02d}_{k}'
            f['img'].save(f'{od}/{fid}.png')
            cands = pontas(stroke, rect)
            w, h = rect[2] - rect[0], rect[3] - rect[1]
            info[fid] = dict(pag=pn, bbox=f['bbox'], vis=rect, frac=round(frac, 2), src=list(f['img'].size),
                             pontas=[[round((x - rect[0]) / w * 100, 1), round((y - rect[1]) / h * 100, 1)] for x, y in cands])
            folha(render, rect, cands, f'{od}/rev_{fid}.jpg')
        print(pn, len(fotos), flush=True)
    json.dump(info, open(f'{od}/info.json', 'w'), indent=0)


if __name__ == '__main__':
    n = int(sys.argv[1])
    pags = [int(x) for x in sys.argv[2:]] or range(1, len(pdfplumber.open(U + CADERNOS[n]).pages) + 1)
    main(n, pags)
