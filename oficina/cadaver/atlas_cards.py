"""Cartões de identificação com imagens NOSSAS (renders do Atlas 3D, malhas BodyParts3D CC BY-SA) para a aba Cadáver.
Cobre as estruturas que o baralho ComprehensiveCadaver pede e cujas fotos são de atlas com direitos reservados.
Uso (da raiz): python3 oficina/cadaver/atlas_cards.py [--so texto] [--parte i/n]   grava img/cadaver/atlas/*.webp e oficina/cadaver/atlas_cards.json"""
import json, os, sys, re, io, time, socket, subprocess, unicodedata, numpy as np
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, os.path.join(R, 'oficina'))
import atlas_io
sl = lambda s: re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()).strip('-')[:60]
G = json.load(open(f'{R}/atlas/manifest.json'))['groups']
MS = [x for g in G.values() for x in g['meshes']]
FORA = re.compile(r'^(Dente|Sesamoide|Disco intervertebral|\d+ª cartilagem|Canal central|Lábios|Tronco da coronária|Ramos septais inter|Fossa interpeduncular|Tênia (oment|mesoc))')
REGN = dict(ms='Membro superior', mi='Membro inferior', dorso='Dorso e coluna', torax='Tórax', abdome='Abdome', pelve='Pelve e períneo', cabeca='Cabeça', pescoco='Pescoço')
SEIS = ['ant', 'post', 'latd', 'med', 'antlat', 'postlat', 'antmed', 'postmed', 'sup', 'inf', 'antsup', 'antinf']
PESOS = dict(ant=1.25, post=1.2, latd=1.2, med=.9, antlat=1, postlat=1, antmed=.8, postmed=.8, sup=.5, inf=.55, antsup=.75, antinf=.7)
OSSOS = sorted({x['k'] for x in MS if x['s'] == 'esq'}); CRANIO = sorted({x['k'] for x in MS if x['s'] == 'esq' and x['r'] == 'cabeca'})
def estruturas():
    vis = {}
    for x in MS: vis.setdefault((x['n']), x)
    for n, x in vis.items():
        if FORA.match(n): continue
        s, r = x['s'], x['r']; o = dict(ids=[f"{x['k']}|{n}" + ('|D' if any(m['n'] == n and m['side'] == 'D' for m in MS) else '')], lado='D' if any(m['n'] == n and m['side'] == 'D' for m in MS) and s in ('esq', 'art', 'mus') else None, opM=1, opE=1, pesos=PESOS, vistas=SEIS, vista='ant', cor='#12a5b5')
        if s in ('esq', 'art'): o.update(sys=['esq'] if s == 'esq' else ['esq', 'art'], minBox=230)
        elif s == 'mus': o.update(sys=['esq', 'mus'], viz=OSSOS, isolar=True, minBox=200)
        elif s == 'ner': o.update(sys=['ner'], minBox=95)
        elif s == 'car': o.update(sys=['car'], minBox=120)
        else: o.update(sys=[s] + {'Hipófise': ['ner'], 'Glândula suprarrenal': ['uri'], 'Baço': ['dig'], 'Timo': ['car'], 'Bulbo do olho': ['esq'], 'Orelha externa': ['esq'], 'Cartilagens do nariz': ['esq']}.get(n, []), minBox=95 if n == 'Hipófise' else 150)
        if s == 'dig': o['pesos'] = PESOS | dict(ant=2.2)
        if s in ('mus',) and r in ('ms', 'mi') or s == 'esq' and r in ('ms', 'mi'): o['minBox'] = 170
        if s == 'esq' and re.search('Fal|metacarpal|Escaf|Semil|Piram|Pisi|Trap|Capit|Hama', n): o['minBox'] = 110
        yield dict(id='cva:' + sl(n), n=n, k=x['k'], s=s, r=r, o=o)
NAO = set('espaco-quadrangular espaco-triangular intervalo-triangular fossa-cubital tunel-do-carpo canal-ulnar tabaqueira-anatomica forame-isquiatico-maior-supra forame-isquiatico-maior-infra forame-isquiatico-menor lacuna-musculos lacuna-vasos canal-dos-adutores hiato-dos-adutores fossa-poplitea tunel-do-tarso cuneiforme-medial forame-veia-cava hiato-esofagico canal-vertebral processos-espinhosos-c7-t12 pata-de-ganso'.split())
# crânio: por dentro (corte horizontal, vista de cima), por baixo (sem a mandíbula) e mandíbula isolada
DENTRO = set('lamina-cribriforme canal-optico sela-turca crista-etmoidal forame-cego protuberancia-occipital-interna forame-redondo'.split())
BAIXO = set('forame-oval forame-lacerado forame-jugular canal-hipoglosso forame-magno forame-estilomastoideo fossa-mandibular condilo-occipital processo-pterigoide hamulo-pterigoideo forame-palatino-maior fossa-incisiva linha-nucal-inferior'.split())
def acidentes():
    A = json.load(open(f'{R}/data/acidentes3d.json'))['a']; L = json.load(open(f'{R}/data/landmarks.json'))['l']; by = {x['id']: x for x in MS}
    E = atlas_io.load('esqueleto')
    for l in L:
        a = A.get(l['id'])
        if not a or l['id'] in NAO or a['m'] not in by: continue
        x = by[a['m']]; p = np.array(a['p'])
        e = E[a['m']]; V, F = e['V'], e['F']
        T = V[F]; c = T.mean(1); nn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); d = np.linalg.norm(c - p, axis=1)
        n0 = nn[d < d.min() + .8].sum(0); n0 /= np.linalg.norm(n0) or 1; un = nn / np.maximum(np.linalg.norm(nn, axis=1), 1e-9)[:, None]
        w = (d < max(6, d.min() + 4)) & (un @ n0 > .3); n = nn[w].sum(0); n = n / (np.linalg.norm(n) or 1)  # só a face do osso onde está o ponto (osso fino tem duas)
        cr = x['r'] == 'cabeca'; tam = np.ptp(V, axis=0).max(); r = 95 if cr else float(np.clip(tam * .5, 38, 120))
        o = dict(ids=[x['k']], sys=['esq'], cor=None, opM=1, opE=1, isolar=True, viz=CRANIO if cr else [x['k']], foco=dict(k='acid:' + l['id'], r=r), rotulos=[['acid:' + l['id'], '?']], margem=.12, fonte=34)
        if not cr: o['lado'] = 'D'
        longo = not cr and x['r'] in ('ms', 'mi') and np.ptp(V[:, 1]) > 180
        if longo and abs(n[1]) > .35 and np.hypot(n[0], n[2]) > .15: n = np.array([n[0], 0, n[2]]) / np.hypot(n[0], n[2]) * .94 + np.array([0, .35 * np.sign(n[1]), 0])  # osso longo: sem escorço
        vs = [n.tolist()] + [(n * .7 + np.array(q) * .6).tolist() for q in ([0, 0, 1], [0, 0, -1], [-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0])]
        if cr and x['k'] == 'mandibula': o['viz'] = ['mandibula']; o['foco']['r'] = 60
        elif l['id'] in DENTRO: o['corte'] = dict(eixo='y', pos=float(p[1] + 22), manter=-1); vs = [[0, 1, -.12], [0, 1, -.45], [0, 1, .4]]; o['foco']['r'] = 85
        elif l['id'] in BAIXO: o['viz'] = [k for k in CRANIO if k != 'mandibula']; vs = [[0, -1, .1], [0, -1, .6], [0, -1, -.5], [-.5, -1, 0], [.5, -1, 0]]; o['foco']['r'] = 74
        yield dict(id='cvo:' + l['id'], n=re.sub(r' \((EI.*?|de .*?)\)$', lambda m: m[0], l['n']), k=l['id'], s='acid', r=l['reg'], osso=l['osso'], c=l['c'], o=o, vs=vs)
def salvar(png, dest):
    im = Image.open(io.BytesIO(png)).convert('RGB'); bg = Image.new('RGB', im.size, (0xf4, 0xf1, 0xea))
    bb = ImageChops.difference(im, bg).convert('L').point(lambda v: 255 if v > 10 else 0).getbbox()
    if bb: im = im.crop((max(0, bb[0] - 20), max(0, bb[1] - 20), min(im.width, bb[2] + 20), min(im.height, bb[3] + 20)))
    im.thumbnail((760, 640), Image.LANCZOS); im.save(dest, 'WEBP', quality=68, method=5)
def main():
    so = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--so=')), None); parte = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--parte=')), '0/1')
    i0, n0 = map(int, parte.split('/')); W, H = 800, 640
    T = [t for t in [*estruturas(), *acidentes()] if not so or re.search(so, t['id'])]; T.sort(key=lambda t: (','.join(t['o']['sys']), t['id'])); T = T[i0 * len(T) // n0:(i0 + 1) * len(T) // n0]
    print(len(T), 'cartões', flush=True); os.makedirs(f'{R}/img/cadaver/atlas', exist_ok=True)
    s = socket.socket(); s.bind(('', 0)); port = s.getsockname()[1]; s.close()
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); out = []
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            pg = b.new_context(viewport={'width': W, 'height': H}, color_scheme='light', service_workers='block').new_page()
            pg.goto(f'http://localhost:{port}/index.html#atlas'); pg.wait_for_function('window.__corpusCapture && document.querySelector("#a3l").style.display=="none"', timeout=120000)
            for t in T:
                f = f"img/cadaver/atlas/{t['id'].replace(':', '-')}.webp"; meta = {k: t[k] for k in ('id', 'n', 'k', 's', 'r', 'osso', 'c') if k in t} | dict(img=f)
                if '--faltantes' in sys.argv and os.path.exists(f'{R}/{f}'): out.append(meta); continue
                o = {**t['o'], 'w': W, 'h': H}; o = {k: v for k, v in o.items() if v is not None or k == 'cor'}; t0 = time.time()
                if t['s'] == 'acid':
                    ok = False
                    for v in t['vs']:
                        res = pg.evaluate('o=>window.__corpusCapture(o)', {**o, 'vista': v})
                        if not res['faltam']: ok = True; break
                    info = 'ok' if ok else 'FALTA'
                else:
                    res = pg.evaluate('o=>window.__corpusCapture(o)', o); e = res['escolhida']
                    if e[1] < .4 * max(1, e[2]) or e[1] < 120: res = pg.evaluate('o=>window.__corpusCapture(o)', {**o, 'fantasma': True}); e = res['escolhida']; t['fant'] = 1
                    ok = e[1] >= 60; info = f"{e} {'fant' if t.get('fant') else ''}"
                if ok:
                    salvar(pg.screenshot(), f'{R}/{f}'); out.append(meta)
                print(t['id'], info, round(time.time() - t0, 1), flush=True)
            b.close()
    finally: srv.terminate()
    json.dump(out, open(f'/tmp/atlas_cards_{i0}.json', 'w'), ensure_ascii=False)
if __name__ == '__main__': main()
