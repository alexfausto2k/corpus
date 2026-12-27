"""Contorno na cor do fundo para os rótulos dos esquemas que são cruzados por linhas (a letra fica legível, a linha "abre" para ela).
Uso: python3 oficina/esquemas_halo.py [ids]   (pode rodar de novo: refaz os contornos do zero). Avisa quando a linha é desenhada DEPOIS do texto (mude a ordem no SVG)."""
import json, os, re, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = json.load(open(f'{R}/data/modules.json', encoding='utf-8'))['mods']; ids = sys.argv[1:] or [m['id'] for m in M]
HALO = re.compile(r' data-halo="1" paint-order="stroke" stroke="[^"]*" stroke-width="[^"]*" stroke-linejoin="round"')
JS = r"""()=>[...document.querySelectorAll('figure.fig svg')].map(s=>{
 const E=[...s.querySelectorAll('*')].filter(e=>!e.closest('defs,marker')),G=E.filter(e=>e instanceof SVGGeometryElement).map(e=>{const c=getComputedStyle(e),m=e.getScreenCTM(),P=[];if(c.stroke!=='none'||e.tagName==='line')try{const L=e.getTotalLength();for(let d=0;d<=L;d+=1.5){const p=e.getPointAtLength(d).matrixTransform(m);P.push([p.x,p.y])}}catch{}return{e,c,m,P,i:E.indexOf(e)}}),k=s.getScreenCTM().a;
 return [...s.querySelectorAll('text')].map(t=>{if(!t.textContent.trim())return null;const rot=t.hasAttribute('transform'),r=t.getBoundingClientRect(),i=E.indexOf(t);if(rot)return null;const h=r.height,dentro=p=>p[0]>r.left+1&&p[0]<r.right-1&&p[1]>r.top+h*.22&&p[1]<r.bottom-h*.2;
  const X=G.filter(g=>g.P.some(dentro));if(!X.length)return null;const cy=(r.top+r.bottom)/2,F=[.03,.25,.5,.75,.97].map(u=>{let f='#f7f3ea';for(const g of G){if(g.i>i||g.c.fill==='none'||g.e.tagName==='line'||+g.c.fillOpacity<.9||+g.c.opacity<.9)continue;const p=new DOMPoint(r.left+r.width*u,cy).matrixTransform(g.m.inverse());if(g.e.isPointInFill(p))f=g.e.getAttribute('fill')||g.e.closest('[fill]').getAttribute('fill')}return f}),f=[...F].sort((a,b)=>F.filter(x=>x===b).length-F.filter(x=>x===a).length)[0];
  return {f,w:new Set(F).size>1?1.8:3,cima:X.some(g=>g.i>i),t:t.textContent.slice(0,40)}})})"""
def main():
    s = socket.socket(); s.bind(('', 0)); port = s.getsockname()[1]; s.close(); srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], cwd=R, stdout=-3, stderr=-3); time.sleep(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(); g = b.new_page(viewport={'width': 1000, 'height': 900})
            for m in M:
                if m['id'] not in ids: continue
                f = f"{R}/{m.get('html') or m['doc']}"; h = HALO.sub('', open(f, encoding='utf-8').read()); g.goto(f'http://localhost:{port}/css/gu_base.css')
                g.set_content("<style>svg{width:900px}</style>" + re.sub(r'<img[^>]*>', '', h)); g.wait_for_timeout(150); D = g.evaluate(JS); k = -1; n = 0
                def svg(z):
                    nonlocal k, n; k += 1; j = -1; L = D[k]
                    def tx(y):
                        nonlocal j, n; j += 1; x = L[j]
                        if not x: return y[0]
                        if x['cima']: print(' ', m['id'], k, 'linha por cima:', x['t'])
                        n += 1; return f'<text data-halo="1" paint-order="stroke" stroke="{x["f"]}" stroke-width="{x["w"]}" stroke-linejoin="round"' + y[1]
                    return re.sub(r'<text([\s>])', tx, z[0])
                novo = re.sub(r'(?<=<figure class="fig">)\s*<svg.*?</svg>|(?<=<figure class="fig wide">)\s*<svg.*?</svg>', svg, h, flags=re.S)
                assert k + 1 == len(D), (m['id'], k + 1, len(D)); open(f, 'w', encoding='utf-8').write(novo); print(m['id'], n, flush=True)
            b.close()
    finally: srv.terminate()
main()
