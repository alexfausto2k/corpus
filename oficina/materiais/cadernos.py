"""Monta data/lab3.json e img/lab3/*.webp a partir dos cadernos do estudante e do gabarito.

1) cadernos_extrai.py separa as fotos (limpas, sem a escrita) e mede onde cada uma aparece na página;
2) cadernos_gabarito.py diz, por foto, o nome e o ponto (% da área visível) de cada estrutura;
3) aqui: converte os pontos para a foto bruta, recorta a área usada pelo estudante, salva webp (≤ 1600 px)
   e escreve as peças com src2 'cadernos'. Folhas de conferência (alfinetes desenhados) em /tmp/cad/ovl/.

uso: python3 oficina/materiais/cadernos.py [--conf]
Precisa dos PDFs em /mnt/user-data/uploads (caminhos em cadernos_extrai.CADERNOS).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cadernos_extrai as X
from cadernos_gabarito import PECAS, REG, CADERNOS

R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
IMG = os.path.join(R, 'img', 'lab3'); os.makedirs(IMG, exist_ok=True)
OVL = '/tmp/cad/ovl'; os.makedirs(OVL, exist_ok=True)


def info_de(c, pags):
    f = f'{X.OUT}/c{c}/info.json'
    inf = json.load(open(f)) if os.path.exists(f) else {}
    falta = sorted({p for p in pags if not any(v['pag'] == p for v in inf.values())})
    if falta: X.main(c, falta); inf = json.load(open(f))
    return inf


def main(conf=False):
    out = []
    porc = {}
    for p in PECAS: porc.setdefault(p['c'], set()).update(int(f[1:3]) for f in p['fotos'])
    INF = {c: info_de(c, pags) for c, pags in porc.items()}
    for p in PECAS:
        inf = INF[p['c']]
        raw = Image.open(f"{X.OUT}/c{p['c']}/{p['fotos'][0]}.png").convert('RGB')
        W, H = raw.size
        def to_raw(fid, x, y):
            v = inf[fid]; r, b = v['vis'], v['bbox']
            gx = r[0] + x / 100 * (r[2] - r[0]); gy = r[1] + y / 100 * (r[3] - r[1])
            return (gx - b[0]) / (b[2] - b[0]) * W, (gy - b[1]) / (b[3] - b[1]) * H
        for fid in p['fotos'][1:]:
            o = Image.open(f"{X.OUT}/c{p['c']}/{fid}.png").convert('RGB')
            assert o.size == raw.size and np.abs(np.asarray(o, int) - np.asarray(raw, int)).mean() < 3, (p['id'], fid)
        # recorte: união das áreas visíveis
        cs = []
        for fid in p['fotos']:
            r = inf[fid]['vis']
            for (x, y) in ((0, 0), (100, 100)):
                cs.append(to_raw(fid, x, y))
        cx0 = max(0, min(c[0] for c in cs)); cy0 = max(0, min(c[1] for c in cs))
        cx1 = min(W, max(c[0] for c in cs)); cy1 = min(H, max(c[1] for c in cs))
        from PIL import ImageFilter
        for (bx, by, bw, bh) in p.get('blur', []):
            a = to_raw(p['fotos'][0], bx, by); b = to_raw(p['fotos'][0], bx + bw, by + bh)
            box = tuple(int(v) for v in (max(0, a[0]), max(0, a[1]), min(W, b[0]), min(H, b[1])))
            raw.paste(raw.crop(box).filter(ImageFilter.GaussianBlur(25)), box[:2])
        crop = raw.crop((int(cx0), int(cy0), int(cx1), int(cy1)))
        s = min(1, 1280 / max(crop.size))
        if s < 1: crop = crop.resize((round(crop.width * s), round(crop.height * s)), Image.LANCZOS)
        fn = f"img/lab3/{p['id']}.webp"
        crop.save(os.path.join(R, fn), 'WEBP', quality=70, method=6)
        m = []
        for pt in p['m']:
            fid = p['fotos'][0]
            if pt[0] in p['fotos']: fid, pt = pt[0], pt[1:]
            n, x, y = pt[0], pt[1], pt[2]
            rx, ry = to_raw(fid, x, y)
            e = dict(n=n, x=round((rx - cx0) / (cx1 - cx0) * 100, 1), y=round((ry - cy0) / (cy1 - cy0) * 100, 1))
            assert 0 <= e['x'] <= 100 and 0 <= e['y'] <= 100, (p['id'], n, e)
            if len(pt) > 3 and pt[3]: e['note'] = pt[3]
            m.append(e)
        o = dict(id=p['id'], r=p['r'], t=p['t'], v=p['v'], img=fn, m=m, src2='cadernos',
                 orig=f"{CADERNOS[p['c']]}, p. {p['pag']}")
        if p.get('nota'): o['nota'] = p['nota']
        out.append(o)
        if conf:
            im = crop.copy(); d = ImageDraw.Draw(im)
            F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', max(14, im.width // 45))
            for i, e in enumerate(m):
                X_, Y_ = e['x'] / 100 * im.width, e['y'] / 100 * im.height; k = max(6, im.width // 120)
                d.ellipse([X_ - k, Y_ - k, X_ + k, Y_ + k], outline=(0, 255, 0), width=3)
                d.text((X_ + k + 2, Y_ - k), f"{i + 1} {e['n'][:34]}", fill=(255, 255, 0), font=F, stroke_width=3, stroke_fill=(0, 0, 0))
            im.thumbnail((900, 900)); im.save(f"{OVL}/{p['id']}.jpg", quality=80)
    regs = {k: v for k, v in REG.items() if any(p['r'] == k for p in out)}
    D = dict(fonte='Fotos da turma nos cadernos do estudante (peças reais do laboratório); respostas das anotações dele. Fotos limpas, sem as legendas escritas.',
             regioes=regs, pecas=out, notas={}, dicas={})
    json.dump(D, open(os.path.join(R, 'data', 'lab3.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'peças,', sum(len(p['m']) for p in out), 'pontos')


if __name__ == '__main__':
    main('--conf' in sys.argv)
