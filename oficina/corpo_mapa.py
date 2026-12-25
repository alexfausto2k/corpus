"""Mapa do corpo da interface: o corpo em gesso, de frente e de costas, e uma camada em coral por grupo de músculos (e por região do esqueleto).
As camadas têm o mesmo quadro da base: empilhe e mude a opacidade. Grava img/fig/corpo/<vista>-<id>.webp e data/corpo.json.
{base: {f: {img, w, h}, c: {...}, of: ..., oc: ...}, m: {grupo: {f: {img, x, y, w, h}, c: {...}}}, o: {regiao: ...}}; x, y, w, h em fração do quadro. Uso: python3 oficina/corpo_mapa.py"""
import subprocess, time, json, io, os
import numpy as np
from scipy import ndimage
from playwright.sync_api import sync_playwright
from PIL import Image, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = 'img/fig/corpo'
MAN = json.load(open(f'{R}/atlas/manifest.json')); AL = {m['k']: m['s'] for g in MAN['groups'].values() for m in g['meshes']}
MU = json.load(open(f'{R}/data/muscles.json')); G, C = '#e2cabf', '#dc6a45'
GR = {g: [x for m in MU['m'] if m['g'] == g for x in ({'iliopsoas': ['iliaco', 'psoas-maior']}.get(m['id'], [m['id']])) if x in AL] for g in MU['grupos']}
EX = json.load(open(f'{R}/data/structures.json'))['s']
MS = 'clavicula escapula umero radio ulna escafoide semilunar piramidal pisiforme trapezio trapezoide capitato hamato metacarpais falanges-mao'.split()
MI = 'femur patela tibia fibula talus calcaneo navicular cuboide cuneiformes metatarsais falanges-pe'.split()
H, W = 2300, 1300
def main():
    os.makedirs(f'{R}/{D}', exist_ok=True); O = {'base': {}, 'm': {}, 'o': {}}
    oss = [k for k, s in AL.items() if s == 'esq']; print('ossos', oss)
    ms = [k for k in oss if k in MS or any(t in k for t in ('metacarp', 'carpo', '-mao'))]; mi = [k for k in oss if k in MI or any(t in k for t in ('metatars', 'cuneif', '-pe', 'sesam', 'tarso')) and k not in ms]
    tr = [k for k in oss if any(t in k for t in ('vertebra', 'costela', 'esterno', 'sacro', 'coccix', 'quadril', 'atlas', 'axis', 'cartilagem-cost', 'manubrio', 'xifoide'))]
    cr = [k for k in oss if k not in ms + mi + tr]; print('ms', ms, '\nmi', mi, '\ntr', tr, '\ncr', cr); OR = {'ms': ms, 'mi': mi, 'tr': tr, 'cr': cr}
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8786'], cwd=R, stdout=-3, stderr=-3); time.sleep(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            g = b.new_context(viewport={'width': W, 'height': H}, color_scheme='light', service_workers='block').new_page()
            g.goto('http://localhost:8786/#atlas'); g.wait_for_function('window.__corpusCapture && document.querySelector("#a3l")?.style.display=="none"', timeout=120000)
            g.add_style_tag(content='html,body{background:transparent!important}body *{visibility:hidden!important}#a3c canvas{visibility:visible!important}#__capsvg{display:none!important}')
            def foto(sis, vista, coral):
                cores = {k: G for k, s in AL.items() if s not in ('esq', 'sen')}; cores.update({k: C for k in coral})
                g.evaluate('o=>window.__corpusCapture(o)', dict(sys=sis, ids=[], todo=True, vista=vista, enquadrar=oss, w=W, h=H, cor=None, cores=cores, margem=0, fundo='transparent', rotulos=[])); g.wait_for_timeout(250)
                return Image.open(io.BytesIO(g.screenshot(omit_background=True))).convert('RGBA')
            for v, vista, sis, tab, dst, pre in (('f', 'ant', ['esq', 'art'], OR, 'o', 'o'), ('c', 'post', ['esq', 'art'], OR, 'o', 'o'), ('f', 'ant', ['esq', 'mus'], GR, 'm', ''), ('c', 'post', ['esq', 'mus'], GR, 'm', '')):
                base = foto(sis, vista, []); bb = base.getchannel('A').point(lambda x: 255 if x > 8 else 0).getbbox(); base = base.crop(bb); bw, bh = base.size; esc = 1100 / bh; tw, th = round(bw * esc), 1100
                nome = f'{D}/base-{pre}{v}.webp'; base.resize((tw, th), Image.LANCZOS).save(f'{R}/{nome}', quality=80, method=6); O['base'][pre + v] = dict(img=nome, w=tw, h=th); A = np.asarray(base).astype(int); print(nome, os.path.getsize(f'{R}/{nome}') // 1024, 'KB', flush=True)
                for i, ks in tab.items():
                    if not ks: continue
                    im = foto(sis, vista, ks).crop(bb); B = np.asarray(im).astype(int); d = np.abs(A[..., :3] - B[..., :3]).sum(2); a = np.clip((d - 14) * 6, 0, 255).astype('uint8')
                    lab, n = ndimage.label(a > 40); tam = np.bincount(lab.ravel()); tam[0] = 0
                    a[(tam < max(150, tam.max() * .03))[lab]] = 0  # tira farelos nas bordas dos vizinhos
                    if (a > 128).sum() < 260: continue
                    im.putalpha(Image.fromarray(a).filter(ImageFilter.GaussianBlur(.8))); im = im.resize((tw, th), Image.LANCZOS); x0, y0, x1, y1 = im.getchannel('A').point(lambda x: 255 if x > 12 else 0).getbbox()
                    n = f'{D}/{pre}{v}-{i}.webp'; im.crop((x0, y0, x1, y1)).save(f'{R}/{n}', quality=78, method=6)
                    O[dst].setdefault(i, {})[v] = dict(img=n, x=round(x0 / tw, 4), y=round(y0 / th, 4), w=round((x1 - x0) / tw, 4), h=round((y1 - y0) / th, 4)); print(n, os.path.getsize(f'{R}/{n}') // 1024, 'KB', flush=True)
            b.close()
    finally: srv.terminate(); json.dump(O, open(f'{R}/data/corpo.json', 'w'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__': main()
