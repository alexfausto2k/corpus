"""Imagens de espera da vitrine do Início (img/fig/v-*.webp), tiradas do próprio js/vitrine.js. Rode depois de oficina/vitrine.py."""
import subprocess, time, json, os, io, base64
from playwright.sync_api import sync_playwright
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); fj = f'{R}/data/figuras.json'; O = json.load(open(fj))
s = subprocess.Popen(['python3', '-m', 'http.server', '8791'], cwd=R, stdout=-3, stderr=-3); time.sleep(1)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_context(service_workers='block').new_page(); g.goto('http://localhost:8791/#configuracoes'); g.wait_for_timeout(800)
    for i, q in O['_vitrine'].items():
        H = 900; W = 1000 if q['sangra'] else 760; r = g.evaluate('([i,W,H])=>import("./js/vitrine.js").then(m=>m.retrato(i,W,H))', [i, W * 2, H * 2]); im = Image.open(io.BytesIO(base64.b64decode(r['url'].split(',')[1]))).resize((W, H), Image.LANCZOS)
        im.save(f"{R}/{q['img']}", quality=78, method=6); q.update(iw=W, ih=H, e0=round(r['e'] / 2, 4)); print(i, os.path.getsize(f"{R}/{q['img']}") // 1024, 'KB')
    b.close()
s.terminate(); json.dump(O, open(fj, 'w'), ensure_ascii=False, separators=(',', ':'))
