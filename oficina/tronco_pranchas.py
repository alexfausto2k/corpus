"""Pranchas do modelo 3D próprio do tronco encefálico e do cerebelo, com alfinetes calculados pela geometria.

Abre o app (python3 -m http.server + Playwright/Chromium com WebGL por software), entra no modo #atlas-tronco e,
para cada vista, chama window.__atlas.tronco.prancha(vista): a cena é renderizada sem rótulos e cada âncora de
data/tronco.json que pertence à vista vira alfinete se o raio da câmera até ela não bater antes em outra superfície.
Grava img/tronco/<vista>.webp (recortada no conteúdo) e data/lab_tronco.json (formato de data/lab_atlas.json).
Com --conf <pasta> grava também a imagem com os alfinetes numerados e os nomes (conferência visual).
Uso: python3 oficina/tronco_pranchas.py [--conf /tmp/conf]
"""
import subprocess, sys, time, os, socket, json, base64, io
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONF = sys.argv[sys.argv.index('--conf') + 1] if '--conf' in sys.argv else None
ORDEM = [('ant', 'Tronco encefálico: vista anterior', 'tr_ant'), ('inf', 'Diencéfalo e mesencéfalo: face inferior', 'tr_inf'), ('lat', 'Tronco encefálico: vista lateral', 'tr_lat'),
         ('post', 'Tronco encefálico: vista posterior', 'tr_post'), ('csup', 'Cerebelo: face superior', 'tr_csup'), ('cpost', 'Cerebelo: face posterior', 'tr_cpost'),
         ('cinf', 'Cerebelo: face inferior', 'tr_cinf'), ('cant', 'Cerebelo: face anterior', 'tr_cant')]
SZ = 1500

def main():
    os.makedirs(f'{R}/img/tronco', exist_ok=True)
    if CONF: os.makedirs(CONF, exist_ok=True)
    s = socket.socket(); s.bind(('', 0)); port = s.getsockname()[1]; s.close()
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    pecas, errs = [], []
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            pg = b.new_context(viewport={'width': 1300, 'height': 1000}, service_workers='block').new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
            pg.goto(f'http://localhost:{port}/index.html#atlas-tronco'); pg.wait_for_function('window.__atlas && window.__atlas.tronco && window.__atlas.tronco.st.on', timeout=180000)
            pg.wait_for_timeout(1500)
            for k, t, pid in ORDEM:
                r = pg.evaluate(f'window.__atlas.tronco.prancha("{k}", {SZ}, {SZ})')
                im = Image.open(io.BytesIO(base64.b64decode(r['png'].split(',')[1]))).convert('RGB')
                # recorta no conteúdo (fundo liso) com margem
                bg = im.getpixel((2, 2)); px = im.load(); W, H = im.size
                xs = [x for x in range(W) if any(abs(px[x, y][0] - bg[0]) + abs(px[x, y][1] - bg[1]) + abs(px[x, y][2] - bg[2]) > 18 for y in range(0, H, 3))]
                ys = [y for y in range(H) if any(abs(px[x, y][0] - bg[0]) + abs(px[x, y][1] - bg[1]) + abs(px[x, y][2] - bg[2]) > 18 for x in range(0, W, 3))]
                m = 40; x0, x1, y0, y1 = max(0, xs[0] - m), min(W, xs[-1] + m), max(0, ys[0] - m), min(H, ys[-1] + m)
                im = im.crop((x0, y0, x1, y1)); w2, h2 = im.size
                pins = [dict(pp, x=round((pp['x'] / 100 * W - x0) / w2 * 100, 1), y=round((pp['y'] / 100 * H - y0) / h2 * 100, 1)) for pp in r['pins']]
                im.save(f'{R}/img/tronco/{k}.webp', quality=84, method=6)
                pecas.append(dict(id=pid, r='atlas-tronco', t=t, v=r['titulo'] + ' · modelo 3D do Corpus', img=f'img/tronco/{k}.webp', m=pins))
                print(k, len(pins), 'alfinetes; fora (ocultos ou fora do quadro):', r['fora'])
                if CONF:
                    c = im.copy(); d = ImageDraw.Draw(c)
                    try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
                    except Exception: f = None
                    for i, q in enumerate(pins):
                        X, Y = q['x'] / 100 * w2, q['y'] / 100 * h2; d.ellipse((X - 5, Y - 5, X + 5, Y + 5), fill=(220, 30, 30), outline='white')
                        d.text((X + 7, Y - 8), f"{i + 1} {q['n']}", fill=(0, 0, 0), font=f, stroke_width=2, stroke_fill='white')
                    c.save(f'{CONF}/{k}.png')
            b.close()
    finally:
        srv.terminate()
    notas = {}
    out = dict(fonte='Pranchas renderizadas do modelo 3D do próprio Corpus (malhas BodyParts3D, CC BY-SA 2.1 JP, com nervos, medula e fissuras desenhados por oficina/tronco3d.py). Alfinetes posicionados pela geometria do modelo (oficina/tronco_pranchas.py).',
               regioes={'atlas-tronco': dict(n='Tronco encefálico e cerebelo (modelo 3D)', c='#6b5fb5', sys='nervoso')}, pecas=pecas, notas=notas,
               dicas={'Nervo troclear (IV)': 'Único que sai pela face posterior, abaixo do colículo inferior.', 'Nervo abducente (VI)': 'Sulco bulbopontino, junto à linha mediana (sobre a pirâmide).',
                      'Nervo hipoglosso (XII)': 'Sulco pré-olivar (lateral anterior): entre a pirâmide e a oliva.', 'Nervo glossofaríngeo (IX)': 'Sulco pós-olivar, o mais alto dos três (IX, X, XI).',
                      'Nervo vestibulococlear (VIII)': 'O mais lateral no ângulo pontocerebelar, perto do flóculo.', 'Nervo facial (VII)': 'Ângulo pontocerebelar, medial ao VIII.',
                      'Nervo oculomotor (III)': 'Sulco medial do pedúnculo cerebral, na fossa interpeduncular.', 'Raiz sensitiva do nervo trigêmeo (V)': 'Limite entre a ponte e o pedúnculo cerebelar médio; a raiz grossa.'})
    json.dump(out, open(f'{R}/data/lab_tronco.json', 'w'), ensure_ascii=False, indent=0)
    print('pranchas', len(pecas), 'alfinetes', sum(len(p['m']) for p in pecas))
    if errs: print('ERROS no console:', errs[:5])

if __name__ == '__main__':
    main()
