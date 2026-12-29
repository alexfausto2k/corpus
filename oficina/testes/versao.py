"""Troca de versão do app com ele aberto (service worker de verdade, em https local) e uso sem rede.
python3 oficina/testes/versao.py [commit da versão anterior, padrão HEAD] [porta]   (não mexe no sw.js do repositório: monta as duas versões numa pasta temporária)
Uma aba parada numa sessão guarda o código antigo na memória; para o caso mais duro, a versão nova daqui ganha um export que só o Início novo pede."""
import http.server, ssl, threading, os, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
R = os.path.abspath(os.path.dirname(__file__) + '/../..'); ANT = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'; PT = int(sys.argv[2]) if len(sys.argv) > 2 else 8494; T = tempfile.TemporaryDirectory(); D = T.name; ruim = 0
for n, cmd in (('ant', f"git -C '{R}' archive {ANT} | tar x -C '{D}/ant'"), ('novo', f"tar c -C '{R}' --exclude=./.git . | tar x -C '{D}/novo'")): os.mkdir(f'{D}/{n}'); subprocess.run(cmd, shell=True, check=True)
f = D + '/novo/js/srs.js'; open(f, 'a').write('\nexport const NOVIDADE = 1;\n'); f = D + '/novo/js/views/dashboard.js'; x = open(f).read(); open(f, 'w').write("import { NOVIDADE } from '../srs.js';\n" + x)
for n in ('ant', 'novo'): subprocess.run(['python3', 'oficina/construir_pwa.py'], cwd=f'{D}/{n}', check=True, stdout=-3)
subprocess.run(f"openssl req -x509 -newkey rsa:2048 -nodes -keyout '{D}/k.pem' -out '{D}/c.pem' -days 2 -subj /CN=localhost", shell=True, check=True, stderr=-3)
RAIZ = {'d': D + '/ant'}; CAIU = {'v': False}
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s, p): s.directory = RAIZ['d']; return super().translate_path(p)
    def do_GET(s):
        if CAIU['v']: s.connection.close(); return
        super().do_GET()
    def log_message(s, *a): pass
class Sv(http.server.ThreadingHTTPServer):
    def handle_error(s, *a): pass
sv = Sv(('127.0.0.1', PT), H); cx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); cx.load_cert_chain(D + '/c.pem', D + '/k.pem'); sv.socket = cx.wrap_socket(sv.socket, server_side=True); threading.Thread(target=sv.serve_forever, daemon=True).start()
U = f'https://localhost:{PT}/'
def ok(c, t, x=''):
    global ruim; ruim += not c; print('ok     ' if c else 'FALHOU ', t, '' if c else x, flush=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--ignore-certificate-errors', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); c = b.new_context(ignore_https_errors=True, viewport={'width': 390, 'height': 844}); er = []
    def nova(r=''):
        p = c.new_page(); p.on('pageerror', lambda e: er.append('PE ' + str(e)[:300])); p.on('console', lambda m: m.type == 'error' and 'gstatic' not in m.text and 'ERR_' not in m.text and er.append('CE ' + m.text[:300])); p.goto(U + r); return p
    p = nova('manifest.json'); p.evaluate("()=>localStorage.setItem('corpus-v1',JSON.stringify({v:1,updatedAt:1,srs:{'m:deltoide:o':{s:'rev',st:2,i:3,e:2.5,r:2,l:0,d:1,last:Date.now()-9e8}},log:[],settings:{theme:'dark',cor:'azul',foco:['ossos']}}))"); p.goto(U + '#inicio')
    J = p.evaluate
    J("()=>navigator.serviceWorker.ready.then(()=>1)"); p.wait_for_timeout(6000); p.reload(); p.wait_for_timeout(4000); ok(J("()=>!!navigator.serviceWorker.controller"), 'versão anterior instalada')
    q = nova('#flashcards-tudo'); q.wait_for_timeout(5000) # segunda aba, numa sessão
    RAIZ['d'] = D + '/novo'; J("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}"); [p.wait_for_timeout(1000) for _ in range(60) if not J("async()=>!!(await navigator.serviceWorker.getRegistration()).waiting")]
    ok(J("async()=>!!(await navigator.serviceWorker.getRegistration()).waiting"), 'versão nova esperando com o app aberto')
    J("()=>{window.__v=1;location.hash='#progresso'}"); p.wait_for_timeout(6000); ok(J("()=>!window.__v") and p.locator('.pgr').count() == 1, 'a troca de tela traz a versão nova', p.inner_text('#view')[:200])
    J("()=>{location.hash='#inicio'}"); p.wait_for_timeout(5000); ok(p.locator('#ofe').count() == 1, 'Início novo com a ofensiva', p.inner_text('#view')[:200])
    ok(q.locator('.sess-f,.fc,#view').count() > 0 and 'não abriu' not in q.inner_text('#view'), 'aba em sessão segue'); q.evaluate("()=>{location.hash='#inicio'}"); q.wait_for_timeout(7000); ok('não abriu' not in q.inner_text('#view') and q.locator('#ofe').count() == 1, 'aba antiga que sai da sessão abre o Início novo', q.inner_text('#view')[:200])
    ok(J("()=>JSON.parse(localStorage['corpus-v1']).settings.cor") == 'azul', 'progresso intacto')
    ok(J("async()=>{const s=new Set();for(const r of await (await caches.open('corpus-arquivos')).keys()){const u=r.url.split('?')[0];if(s.has(u))return u;s.add(u)}return ''}") == '', 'cache sem versões repetidas')
    q.close(); CAIU['v'] = True
    for r in ['inicio', 'teoria', 'flashcards', 'flashcards-tudo', 'cadaver', 'laboratorio', 'simulados', 'progresso', 'biblioteca', 'configuracoes']:
        n = len(er); p.goto('about:blank'); p.goto(U + '#' + r); p.wait_for_timeout(4000); t = p.inner_text('#view'); ok(len(t) > 40 and 'não abriu' not in t, 'sem rede: ' + r, (t[:200], er[n:]))
    ok(J("async()=>{const m=await (await fetch('manifest.json')).json();for(const i of m.icons){const r=await fetch(i.src);const b=await createImageBitmap(await r.blob());if(b.width+'x'+b.height!==i.sizes)return i.src}return ''}") == '', 'ícones do manifesto sem rede')
    ok(not [e for e in er if 'NOVIDADE' not in e], 'sem outros erros', er[:8]); b.close()
print('com falhas' if ruim else 'tudo certo'); sys.exit(bool(ruim))
