"""Prints rápidos de uma rota em computador e celular, claro e escuro.
Uso: python3 oficina/ux/shot.py <rota sem #> <pasta de saída> [n de rolagens=1]
Se a rota for teoria-<id> e existir data/teoria/<id>.html, o módulo é mostrado com o resumo completo
mesmo que data/modules.json ainda não tenha o campo "doc" (o arquivo não é alterado)."""
import subprocess, sys, time, os, socket, json
from playwright.sync_api import sync_playwright
rota, out = sys.argv[1], sys.argv[2]; n = int(sys.argv[3]) if len(sys.argv) > 3 else 1
os.makedirs(out, exist_ok=True)
s = socket.socket(); s.bind(('', 0)); port = s.getsockname()[1]; s.close()
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for dev, vp in [('desk', {'width': 1440, 'height': 900}), ('mob', {'width': 390, 'height': 844})]:
            for th in ['light', 'dark']:
                pg = b.new_context(viewport=vp, color_scheme=th, service_workers='block').new_page(); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                if rota.startswith('teoria-') and os.path.exists(os.path.join(root, 'data/teoria', rota[7:] + '.html')):
                    def mods(route):
                        mid = rota[7:]
                        d = json.load(open(os.path.join(root, 'data/modules.json')))
                        for m in d['mods']:
                            if m['id'] == mid: m['doc'] = f'data/teoria/{mid}.html'
                        route.fulfill(status=200, content_type='application/json', body=json.dumps(d, ensure_ascii=False))
                    pg.route('**/data/modules.json*', mods)
                pg.goto(f'http://localhost:{port}/index.html#{rota}'); pg.wait_for_timeout(2500)
                for i in range(n + 1):
                    pg.screenshot(path=f'{out}/{rota}_{dev}_{th}_{i}.png'); pg.mouse.wheel(0, 2600); pg.wait_for_timeout(500)
                if errs: print(dev, th, 'ERROS:', errs[:3])
                pg.close()
        b.close()
finally:
    srv.terminate()
print('ok', out)
