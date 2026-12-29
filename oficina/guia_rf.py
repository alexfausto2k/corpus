"""Onde começa e termina (nas questões) a "Revisão final" de cada resumo, em % da altura do módulo (celular): é o ponto em que abre a leitura curta do Guia.
Grava oficina/guia_rf.json, lido por oficina/guia_dados.mjs. Rode ao mudar resumos: python3 oficina/guia_rf.py [porta]"""
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = sys.argv[1] if len(sys.argv) > 1 else '8561'
s = subprocess.Popen(['python3', '-m', 'http.server', P], cwd=R, stdout=-3, stderr=-3); time.sleep(1); assert s.poll() is None, 'porta ocupada'
JS = """async()=>{const d=document.querySelector('#doc');if(!d)return null;const h=innerHeight,H=d.scrollHeight;for(let y=0;y<H;y+=h*3){scrollTo(0,y);await new Promise(r=>setTimeout(r,25))}await new Promise(r=>setTimeout(r,300));
const L=[];const anda=n=>{n.querySelectorAll('h1,h2,h3').forEach(x=>L.push(x));n.querySelectorAll('*').forEach(x=>x.shadowRoot&&anda(x.shadowRoot))};anda(d);const b=d.getBoundingClientRect(),e=L.filter(x=>/revis[aã]o final|resumo final|pontos que mais caem|mapa-mestre/i.test(x.textContent)&&x.getBoundingClientRect().height)[0];const q=e&&L.slice(L.indexOf(e)+1).find(x=>/quest(ão|ões)|respostas|gabarito/i.test(x.textContent)&&x.getBoundingClientRect().height),y=x=>100*(x.getBoundingClientRect().top-b.top)/b.height;return e?[Math.round(y(e)),q?Math.round(y(q)):100]:0}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block', reduced_motion='reduce').new_page(); o = {}
        for m in json.load(open(f'{R}/data/modules.json'))['mods']:
            g.goto('about:blank'); g.goto(f"http://localhost:{P}/index.html#teoria-{m['id']}"); g.wait_for_selector('#doc', timeout=20000); g.wait_for_timeout(1800); v = g.evaluate(JS); o[m['id']] = v or 0; print(m['id'], v, flush=True)
        b.close()
    json.dump(o, open(f'{R}/oficina/guia_rf.json', 'w'), indent=0)
finally: s.terminate()
