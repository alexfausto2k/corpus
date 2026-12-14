"""Figuras dos resumos teóricos tiradas do próprio Atlas 3D (renders nossos, malhas BodyParts3D CC BY-SA).
Uso (da raiz):  python3 oficina/figuras3d.py [modulo ...] [--so nome1,nome2] [--png]
Lê oficina/figuras3d_spec.py: FIG = {modulo: [dict(nome, legenda, ..., opções do __corpusCapture)]} e grava
img/teoria/<modulo>/<nome>.webp (~1000 px, fundo claro). Opções de cada figura:
  rota     rota do atlas antes da captura (padrão 'atlas'; ex. 'atlas-encefalo', 'atlas-tronco:ant', 'atlas-corte:mediano')
  acoes    seletores CSS para clicar antes (painéis do modo neuro/tronco), ex. ['[data-g=cor] [data-v=lobos]', '[data-vw=lat]']
  sys      sistemas carregados/visíveis (esq art mus ner sen car res dig uri gen end lin)
  ids      chaves (campo k do manifest; 'k|D' para um lado ou 'k|<nome da malha>') em destaque (cor / cores={k: '#hex'})
  viz      vizinhos mostrados com a cor natural (com isolar=True só ids+viz aparecem)
  fantasma True ou lista de sistemas que ficam translúcidos (exceto ids/viz); ocultar, transp: listas de chaves
  lado 'D'/'E' esconde o outro lado; regiao (ms mi torax ...); vista (ant post latd late sup inf antlat antmed postlat
  postmed antsup postsup antinf med ou [x,y,z]); enquadrar (chaves), zoom, pan [x,y]; corte dict(eixo, ref|pos, off, manter)
  rotulos  [(chave, texto)] ou dict(k, t, lado='e'|'d', min); rotulosApp=True mantém os rótulos do próprio app
  w, h, margem (fração para rótulos), fonte, neuro (dict aplicado a neuro.st), escala (pixels por px CSS, padrão 1.5),
  manterCores=True (não repinta: cores do modo neuro)
Rótulos que não ficam visíveis no render são omitidos e listados como FALTA."""
import subprocess, sys, time, os, socket, io, importlib.util
from playwright.sync_api import sync_playwright
from PIL import Image

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('spec', os.path.join(R, 'oficina/figuras3d_spec.py')); S = importlib.util.module_from_spec(spec); spec.loader.exec_module(S)
args = [a for a in sys.argv[1:] if not a.startswith('--')]
so = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--so=')), None); so = set(so.split(',')) if so else None
mods = args or list(S.FIG)
CAP_KEYS = {'sys', 'ids', 'viz', 'isolar', 'fantasma', 'ocultar', 'transp', 'opM', 'opE', 'cor', 'cores', 'lado', 'regiao', 'vista', 'enquadrar', 'zoom', 'pan',
            'corte', 'foco', 'rotulos', 'rotulosApp', 'w', 'h', 'margem', 'fonte', 'neuro', 'fundo', 'todo', 'manterCores'}

def salvar(png, dest, fundo=(0xf4, 0xf1, 0xea), pad=30):
    im = Image.open(io.BytesIO(png)).convert('RGB')
    # recorta o fundo vazio em volta (modelo + rótulos)
    bg = Image.new('RGB', im.size, fundo); from PIL import ImageChops
    bb = ImageChops.difference(im, bg).convert('L').point(lambda v: 255 if v > 10 else 0).getbbox()
    if bb: im = im.crop((max(0, bb[0] - pad), max(0, bb[1] - pad), min(im.width, bb[2] + pad), min(im.height, bb[3] + pad)))
    if im.width > 1000: im = im.resize((1000, round(im.height * 1000 / im.width)), Image.LANCZOS)
    for q in (82, 74, 66, 58):
        b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
        if b.tell() < 118_000: break
    open(dest, 'wb').write(b.getvalue()); return b.tell(), im.size

s = socket.socket(); s.bind(('', 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
falhas = 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for mod in mods:
            os.makedirs(os.path.join(R, 'img/teoria', mod), exist_ok=True)
            pg, rota_at, esc_at = None, None, None
            for f in S.FIG.get(mod, []):
                if so and f['nome'] not in so: continue
                rota = f.get('rota', 'atlas'); w, h = f.get('w', 1000), f.get('h', 700)
                if pg is None or rota != 'atlas' or rota != rota_at or f.get('acoes') or f.get('escala', 1.5) != esc_at:
                    if pg: pg.context.close()
                    pg = b.new_context(viewport={'width': w, 'height': h}, color_scheme='light', service_workers='block', device_scale_factor=f.get('escala', 1.5)).new_page()
                    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                    pg.goto(f'http://localhost:{port}/index.html#{rota}')
                    pg.wait_for_function('window.__corpusCapture && document.querySelector("#a3l") && document.querySelector("#a3l").style.display=="none"', timeout=120000)
                    pg.wait_for_timeout(1500 if rota == 'atlas' else 3500); rota_at = rota; esc_at = f.get('escala', 1.5)
                    for sel in f.get('acoes', []): pg.eval_on_selector(sel, 'e => e.click()'); pg.wait_for_timeout(900)
                else: pg.set_viewport_size({'width': w, 'height': h})
                o = {k: v for k, v in f.items() if k in CAP_KEYS}
                o['rotulos'] = [list(r) if isinstance(r, tuple) else r for r in o.get('rotulos', [])]
                res = pg.evaluate('o => window.__corpusCapture(o)', o)
                pg.wait_for_function('!document.querySelector("#a3l") || document.querySelector("#a3l").style.display=="none"', timeout=120000)
                pg.wait_for_timeout(500)
                png = pg.screenshot(clip={'x': 0, 'y': 0, 'width': w, 'height': h})
                dest = os.path.join(R, 'img/teoria', mod, f['nome'] + '.webp'); n, sz = salvar(png, dest)
                if '--png' in sys.argv: open(f'/tmp/fig_{mod}_{f["nome"]}.png', 'wb').write(png)
                msg = f'{mod}/{f["nome"]}: {sz[0]}x{sz[1]} {n // 1024} KB'
                if res['faltam']: msg += '  FALTA: ' + ', '.join(res['faltam']); falhas += 1
                if errs: msg += '  ERROS: ' + '; '.join(errs[:2])
                print(msg, flush=True)
            if pg: pg.context.close()
        b.close()
finally:
    srv.terminate()
print('ok' if not falhas else f'{falhas} figura(s) com rótulo omitido')
