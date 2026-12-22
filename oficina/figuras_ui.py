"""Figuras "gesso e coral" da interface (Início, Teoria, busca): renders do Atlas 3D com fundo transparente, uma estrutura em coral.
Grava img/fig/<id>.webp e data/figuras.json {id: {img, w, h, pt:[x,y], k, n}}. Uso: python3 oficina/figuras_ui.py [ids]"""
import subprocess, time, json, sys, io, os
from playwright.sync_api import sync_playwright
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAN = json.load(open(f'{R}/atlas/manifest.json')); AL = {m['k']: m['s'] for g in MAN['groups'].values() for m in g['meshes']}
G, C = '#e2cabf', '#dc6a45'
CR = ['frontal', 'parietal', 'temporal', 'occipital', 'esfenoide', 'etmoide', 'zigomatico', 'maxila', 'nasal', 'lacrimal', 'mandibula', 'vomer', 'palatino', 'concha-nasal-inferior']
CV = ['vertebras-lombares', 'vertebras-toracicas', 'sacro', 'coccix', 'disco-intervertebral', 'vertebras-cervicais', 'atlas', 'axis']
ks = lambda *s: [k for k, v in AL.items() if v in s]
F = {  # id: (nome, chave em coral, opções)
 'geral': ('Esterno', 'esterno', dict(sys=['esq'], ids=[], todo=True, vista=[-.45, .03, .9], foco=dict(k='esterno', r=300))),
 'esqueletico': ('Fêmur', 'femur', dict(sys=['esq'], ids=[], todo=True, vista=[-.4, 0, .9], foco=dict(k='femur|D', r=330))),
 'articular': ('Patela', 'patela', dict(sys=['esq'], ids=['femur', 'tibia', 'fibula', 'patela'], isolar=True, lado='D', vista=[-.75, .05, .7], foco=dict(k='patela', r=110))),
 'muscular': ('Deltoide', 'deltoide', dict(sys=['esq', 'mus'], ids=[], todo=True, vista=[-.62, .03, .8], foco=dict(k='umero|D', r=150), pan=[.12, 0])),
 'cardiovascular': ('Artérias coronárias', 'arterias-coronarias', dict(sys=['car'], ids=['coracao', 'aorta', 'arterias-coronarias', 'arterias-pulmonares', 'veia-cava-superior'], isolar=True, vista='ant', foco=dict(k='coracao', r=72))),
 'respiratorio': ('Traqueia', 'traqueia', dict(sys=['res'], ids=['traqueia', 'bronquios', 'pulmao', 'cartilagem-tireoidea'], isolar=True, vista=[-.35, 0, .95])),
 'digestorio': ('Estômago', 'estomago', dict(sys=['dig'], ids=['esofago', 'estomago', 'figado', 'duodeno', 'pancreas', 'colo', 'jejuno-ileo', 'reto', 'vesicula-biliar'], isolar=True, vista=[.3, 0, .95])),
 'urinario': ('Rim', 'rim', dict(sys=['uri', 'car'], ids=['rim', 'ureter', 'bexiga', 'aorta', 'iliaca-comum', 'arteria-renal'], isolar=True, vista=[-.2, 0, .98], foco=dict(k='ureter', r=190))),
 'genital-masc': ('Próstata', 'prostata', dict(sys=['gen', 'uri'], ids=['bexiga', 'prostata', 'glandula-seminal', 'ducto-deferente', 'testiculo', 'epididimo', 'penis', 'uretra'], isolar=True, vista=[-.8, .1, .6])),
 'genital-fem': ('Osso do quadril', 'osso-do-quadril', dict(sys=['esq'], ids=['osso-do-quadril', 'sacro', 'coccix', 'vertebras-lombares', 'femur'], isolar=True, vista=[-.35, .15, .92], foco=dict(k='osso-do-quadril', r=150), so='D')),
 'nervoso': ('Cerebelo', 'cerebelo', dict(sys=['ner'], ids=[], todo=True, vista=[-.75, -.12, -.6], foco=dict(k='giro-pre-central', r=95))),
 'endocrino': ('Glândula suprarrenal', 'suprarrenal', dict(sys=['uri', 'end', 'car'], ids=['rim', 'suprarrenal', 'aorta', 'arteria-renal', 'veia-cava-inferior', 'ureter'], isolar=True, vista=[-.2, 0, .98], foco=dict(k='rim', r=95))),
 'linfatico': ('Baço', 'baco', dict(sys=['dig', 'lin', 'uri'], ids=['baco', 'estomago', 'figado', 'pancreas', 'duodeno', 'rim'], isolar=True, vista=[.75, 0, .7])),
 'sentidos': ('Bulbo do olho', 'bulbo-do-olho', dict(sys=['esq', 'sen'], ids=CR + ['bulbo-do-olho'], isolar=True, vista=[-.5, 0, .87])),
 'topografica': ('Esternocleidomastóideo', 'esternocleidomastoideo', dict(sys=['esq', 'mus'], ids=[], todo=True, vista=[-.85, .02, .55], foco=dict(k='esternocleidomastoideo', r=130), ocultar=['platisma'])),
 'seccional': ('Disco intervertebral', 'disco-intervertebral', dict(sys=['esq', 'art'], ids=CV, isolar=True, vista=[-.92, 0, .4], foco=dict(k='vertebras-lombares', r=130))),
 'neuroanatomia': ('Giro pré-central', 'giro-pre-central', dict(sys=['ner'], ids=[], todo=True, vista=[-1, .12, .15], foco=dict(k='giro-pre-central', r=95))),
}
def main():
    ids = sys.argv[1:] or list(F); os.makedirs(f'{R}/img/fig', exist_ok=True); fj = f'{R}/data/figuras.json'; O = json.load(open(fj)) if os.path.exists(fj) else {}
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8797'], cwd=R, stdout=-3, stderr=-3); time.sleep(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            g = b.new_context(viewport={'width': 1000, 'height': 1000}, color_scheme='light', service_workers='block').new_page()
            g.goto('http://localhost:8797/#atlas'); g.wait_for_function('window.__corpusCapture && document.querySelector("#a3l")?.style.display=="none"', timeout=120000)
            g.add_style_tag(content='html,body{background:transparent!important}body *{visibility:hidden!important}#a3c canvas{visibility:visible!important}#__capsvg{display:none!important}')
            for i in ids:
                n, k, o = F[i]
                if not o: continue
                o = dict(o); so = o.pop('so', None); W, H = 1500, 1600; g.set_viewport_size({'width': W, 'height': H})
                cores = {q: G for q, s in AL.items() if s not in ('esq', 'sen')}; cores.pop(k, None); cores[k + (f'|{so}' if so else '')] = C
                o.update(w=W, h=H, cor=None, cores=cores, margem=0, fundo='transparent', rotulos=[[q, q] for q in (k + '|D', k)])
                r = g.evaluate('o=>window.__corpusCapture(o)', o); g.wait_for_timeout(700)
                im = Image.open(io.BytesIO(g.screenshot(omit_background=True))); bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); im = im.crop(bb)
                s = min(1, 1250 / im.height, 1000 / im.width); w, h = im.width, im.height; im.resize((round(w * s), round(h * s)), Image.LANCZOS).save(f'{R}/img/fig/{i}.webp', quality=82, method=6)
                pt = dict(zip(r['ok'], r['pts'])); q = pt.get(k + '|D') or pt.get(k)
                fo = {'esqueletico': (.31, .50), 'genital-fem': (.17, .29)}.get(i); ct = {'geral': (0, 1), 'esqueletico': (1, 0), 'articular': (1, 1), 'muscular': (1, 1), 'genital-fem': (1, 1), 'topografica': (0, 1), 'seccional': (1, 0), 'cardiovascular': None}.get(i)
                O[i] = dict(img=f'img/fig/{i}.webp', w=round(w * s), h=round(h * s), pt=[round((q[0] - bb[0]) / w, 4), round((q[1] - bb[1]) / h, 4)] if q else None, k=k, n=n)
                if fo: O[i]['pt'] = list(fo)
                if ct: O[i]['corte'] = list(ct)
                if i == 'muscular': O[i]['zoom'] = 1.55
                if i == 'topografica': O[i]['zoom'] = 1.1
                print(i, O[i], os.path.getsize(f'{R}/img/fig/{i}.webp') // 1024, 'KB', flush=True)
    finally: srv.terminate(); json.dump(O, open(fj, 'w'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__': main()
