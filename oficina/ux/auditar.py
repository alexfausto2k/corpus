"""Auditoria visual: abre as rotas em 3 larguras e 2+ temas, com progresso de exemplo, tira prints e procura
transbordo horizontal, texto cortado, texto sobreposto, contraste baixo (AA), alvos pequenos, imagens quebradas e erros de JS.
Uso: python3 oficina/ux/auditar.py <pasta> [--temas light,dark,dark:preto] [--rotas a,b] [--larg 1440,820,390] [--sem-foto]
(não fotografa cartões com fotos da BlueLink)"""
import subprocess, time, sys, json, os, socket
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
arg = lambda n, d: next((a.split('=', 1)[1] for a in sys.argv if a.startswith(f'--{n}=')), d)
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
ROT = 'inicio teoria teoria-ossos-ms teoria-gu-urinario teoria-seccional teoria-tronco-cerebelo laboratorio laboratorio-prova flashcards flashcards-ms-mus flashcards-pecas cadaver cadaver-at-ms simulados progresso biblioteca configuracoes atlas atlas-encefalo'.split()
if arg('rotas', ''): ROT = arg('rotas', '').split(',')
LARG = [int(x) for x in arg('larg', '1440,820,390').split(',')]; TEMAS = arg('temas', 'light,dark').split(',')
JS = r"""() => {
 const out=[]; const W=innerWidth; const sel=e=>{let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;if(e.classList.length)s+='.'+[...e.classList].slice(0,3).join('.');const p=e.parentElement;return (p&&p.classList.length?'.'+p.classList[0]+'>':'')+s};
 const vis=e=>{const r=e.getBoundingClientRect();const c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!=='hidden'&&+c.opacity>.05&&c.display!=='none'};
 if(document.documentElement.scrollWidth>W+1)out.push(['ROLA-HORIZONTAL',document.documentElement.scrollWidth]);
 const cv=document.createElement('canvas');cv.width=cv.height=1;const cx=cv.getContext('2d',{willReadFrequently:true});const rgb=c=>{cx.clearRect(0,0,1,1);cx.fillStyle='#000';cx.fillStyle=c;cx.fillRect(0,0,1,1);return [...cx.getImageData(0,0,1,1).data]};
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
 const bgOf=e=>{const st=[];for(let x=e;x;x=x.parentElement||(x.getRootNode&&x.getRootNode().host)){const c=getComputedStyle(x);if(c.backgroundImage!=='none')return null;const b=rgb(c.backgroundColor);if(b[3]>0){st.push(b);if(b[3]>=254)break}}let r=[255,255,255];if(!st.length||st[st.length-1][3]<254)r=rgb(getComputedStyle(document.body).backgroundColor);for(const b of st.reverse()){const a=b[3]/255;r=r.map((v,i)=>v*(1-a)+b[i]*a)}return r};
 const nodes=[];const walk=r=>{for(const e of r.querySelectorAll('*')){nodes.push(e);if(e.shadowRoot)walk(e.shadowRoot)}};walk(document);
 const seen=new Set();const add=(k,e,x)=>{const s=k+sel(e);if(seen.has(s))return;seen.add(s);out.push([k,sel(e),(e.innerText||'').trim().slice(0,40),x])};
 const tx=[];
 for(const e of nodes){ if(!vis(e))continue; const c=getComputedStyle(e),r=e.getBoundingClientRect();
  if(e.closest('.sheet:not(.on),.sr,.skip'))continue;
  if(e.tagName==='IMG'&&e.complete&&!e.naturalWidth)add('IMG-QUEBRADA',e,e.src.slice(-50));
  let sc=false;for(let p=e.parentElement||e.getRootNode().host;p;p=p.parentElement||(p.getRootNode().host)){const o=getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll'||o==='hidden'||o==='clip'&&p!==document.body){sc=true;break}}
  if(!sc&&(r.right>W+1||r.left<-1)&&c.position!=='fixed')add('FORA-DA-TELA',e,Math.round(r.right));
  const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
  if(own){ if((c.overflowX==='hidden'||c.overflowX==='clip')&&e.scrollWidth>e.clientWidth+1)add('TEXTO-CORTADO',e,e.scrollWidth-e.clientWidth);
   if(c.overflowY==='hidden'&&e.scrollHeight>e.clientHeight+3)add('TEXTO-CORTADO-V',e,e.scrollHeight-e.clientHeight);
   if(parseFloat(c.fontSize)<11)add('FONTE-PEQUENA',e,c.fontSize);
   const f=rgb(c.color),b=bgOf(e); if(b&&!e.closest('[disabled],svg,.fc:not(.flip) .back,.fc.flip .front')){const a=f[3]/255;const ff=f.slice(0,3).map((v,i)=>v*a+b[i]*(1-a));const l1=lum(ff),l2=lum(b);const cr=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);const big=parseFloat(c.fontSize)>=24||parseFloat(c.fontSize)>=18.6&&+c.fontWeight>=700;if(cr<(big?3:4.5)-.05)add('CONTRASTE',e,cr.toFixed(2))}
   for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim()){const g=document.createRange();g.selectNodeContents(n);const q=g.getClientRects();for(const z of q)if(z.width>2)tx.push([z,e])}
  }
  if(innerWidth<900&&(e.tagName==='BUTTON'||e.tagName==='A'&&c.display!=='inline')&&(r.height<36||r.width<28))add('ALVO-PEQUENO',e,Math.round(r.width)+'x'+Math.round(r.height));
 }
 const fix=e=>{for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p).position;if(s==='fixed'||s==='sticky')return true}return false};
 const T=tx.filter(t=>!fix(t[1])&&!t[1].closest('svg,.fc,.cmask'));for(let i=0;i<T.length&&i<1500;i++)for(let j=i+1;j<T.length&&j<i+40;j++){const a=T[i][0],b=T[j][0];if(T[i][1]===T[j][1])continue;const w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>3&&h>5)add('TEXTO-SOBREPOSTO',T[i][1],(T[j][1].innerText||'').slice(0,30)+' '+Math.round(w)+'x'+Math.round(h))}
 return out}"""
SEED = r"""async()=>{const M=await (await fetch('data/modules.json')).json();const k='%s';const o=JSON.parse(localStorage.getItem(k)||'null');}"""
def seed(pg):
    pg.evaluate("""async () => { const s = await import('./js/store.js'), b = await import('./js/srs.js'); const c = await b.buildBank(); const now = Date.now(), D = 864e5; const S = s.S;
      c.slice(0, 90).forEach((x, i) => { S.st.srs[x.id] = { s: i % 3 ? 'rev' : 'learn', st: 0, i: i % 40, e: 2.5, r: 3, l: 0, d: now + (i % 4 - 2) * D, last: now - D }; });
      for (let i = 0; i < 160; i++) S.st.log.push({ k: ['card','quiz','lab','3d','theory'][i % 5], t: now - (i % 20) * D * .8, name: 'Bíceps braquial', id: 'ossos-ms', ok: i % 3 > 0, g: i % 4, n: 10, cat: 'oi', reg: 'ms' });
      for (let i = 0; i < 14; i++) S.st.days[new Date(now - i * D).toISOString().slice(0, 10)] = 600 + i * 230;
      S.st.theory['ossos-ms'] = { p: 45, t: now }; S.st.last = { route: 'teoria-ossos-ms', t: now - 3e6, title: 'Ossos do membro superior', kind: 'Teoria' }; S.st.name = 'Alex'; s.save(); await new Promise(r => setTimeout(r, 1500)); }""")
def main():
    s = socket.socket(); s.bind(('', 0)); port = s.getsockname()[1]; s.close()
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); tot = {}
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            for w in LARG:
                for tm in TEMAS:
                    t, _, var = tm.partition(':')
                    ctx = b.new_context(viewport={'width': w, 'height': 900 if w > 1000 else 1100 if w > 600 else 844}, is_mobile=w < 600, has_touch=w < 900, color_scheme=t, service_workers='block')
                    pg = ctx.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)[:160]))
                    U = f'http://localhost:{port}/index.html'; pg.goto(U + '#inicio'); pg.wait_for_timeout(2500); seed(pg)
                    pg.evaluate("([t,v])=>import('./js/store.js').then(s=>{s.S.st.settings.theme=t;if(v)s.S.st.settings.cor=v;s.save()})", [t, var]); pg.wait_for_timeout(900)
                    for r in ROT:
                        pg.goto('about:blank'); pg.goto(U + '#' + r); pg.wait_for_timeout(9000 if r == 'atlas-encefalo' else 5000 if r == 'atlas' else 1700)
                        for m, *x in pg.evaluate(JS): tot.setdefault((m, str(x[0]), str(x[1:])), set()).add(f'{r}@{w}{"" if t == "light" else "d"}')
                        if er: print('ERRO', r, w, tm, er[:3]); er.clear()
                        if '--sem-foto' not in sys.argv: pg.screenshot(path=f'{OUT}/{w}_{tm.replace(":", "-")}_{r}.png', full_page=not r.startswith('atlas'))
                    ctx.close()
            b.close()
    finally: srv.terminate()
    for (m, a, x), o in sorted(tot.items(), key=lambda z: (z[0][0], z[0][1])): print(m, '|', a, '|', x[:95], '|', ' '.join(sorted(o))[:110])
if __name__ == '__main__': main()
