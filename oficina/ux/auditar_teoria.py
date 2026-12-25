"""Passa por todos os módulos da Teoria e procura transbordo, imagem quebrada, link morto, id repetido, título vazio, tabela cortada
e contraste baixo, inclusive dentro do shadow DOM dos resumos.
Uso: python3 oficina/ux/auditar_teoria.py [--larg=390,1440] [--temas=light,dark:preto,dark:vermelho,dark:azul] [--mods=a,b] [--url=http://localhost:8813]
(sem --url sobe um servidor próprio)."""
import json, os, re, socket, subprocess, sys, time
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
arg = lambda n, d: next((a.split('=', 1)[1] for a in sys.argv if a.startswith(f'--{n}=')), d)
J = lambda p: json.load(open(f'{R}/{p}', encoding='utf-8'))
M = J('data/modules.json')['mods']; en = J('data/encefalo.json')
AT = {m['k'] for g in J('atlas/manifest.json')['groups'].values() for m in g['meshes']}
AT |= {'encefalo', 'tronco'} | {'tronco:' + k for k in 'ant post lat inf csup cinf cant cpost'.split()} | {'sulco:' + s['id'] for s in en['sulcos']} | {'corte:' + c['id'] for c in en['cortes']} | {'acid:' + k for k in J('data/acidentes3d.json')['a']}
LAB = {p['id'] for f in ('data/lab.json', 'data/lab2.json', 'data/lab3.json') if os.path.exists(f'{R}/{f}') for p in J(f)['pecas']}
def morto(h, ids):
    if h.startswith('http'): return False
    m = re.match(r'#(atlas|teoria|laboratorio)-(.+)$', h)
    if m: return m[2] not in {'atlas': AT, 'teoria': {x['id'] for x in M}, 'laboratorio': LAB}[m[1]]
    return not (re.match(r'#(flashcards|teoria|atlas|laboratorio|cadaver|simulados)\b', h) or h[1:] in ids)
JS = r"""async () => {
 const W=innerWidth,out=[],sr=document.querySelector('.gushadow')?.shadowRoot,all=[...document.querySelectorAll('#doc *'),...(sr?sr.querySelectorAll('*'):[])];
 const add=(k,e,x)=>out.push([k,(e.tagName||'')+'.'+(e.getAttribute?.('class')||''),(e.textContent||'').trim().slice(0,50),String(x)]);
 if(document.documentElement.scrollWidth>W+1)out.push(['ROLA-HORIZONTAL','','',String(document.documentElement.scrollWidth)]);
 const up=e=>e.parentElement||(e.getRootNode().host||null);
 const cv=document.createElement('canvas');cv.width=cv.height=1;const cx=cv.getContext('2d',{willReadFrequently:true}),memo={};const rgb=c=>memo[c]||(cx.clearRect(0,0,1,1),cx.fillStyle=c,cx.fillRect(0,0,1,1),memo[c]=[...cx.getImageData(0,0,1,1).data]);
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
 const bg=e=>{for(let x=e;x;x=up(x)){const b=rgb(getComputedStyle(x).backgroundColor);if(b[3]>250)return b}return rgb(getComputedStyle(document.body).backgroundColor)};
 const ids={};let hAnt=0;
 for(const e of all){ if(e.id)(ids[e.id]=(ids[e.id]||0)+1);
  const r=e.getBoundingClientRect(); if(!r.width||!r.height)continue; const c=getComputedStyle(e),svg=e.closest('svg');
  let sc=false;for(let p=up(e);p;p=up(p)){const o=getComputedStyle(p).overflowX;if(p!==document.body&&(o==='auto'||o==='scroll'||o==='hidden')){sc=true;break}}
  if(!sc&&!svg&&r.right>W+1)add('FORA-DA-TELA',e,Math.round(r.right));
  if((e.matches('.tblwrap,.scroll'))&&e.scrollWidth>e.clientWidth+1)add('TABELA-ROLA',e,e.scrollWidth-e.clientWidth);
  if(/^H[1-4]$/.test(e.tagName)){ if(!e.textContent.trim())add('TITULO-VAZIO',e,''); const n=e.nextElementSibling; if(!n&&e.parentElement.lastElementChild===e)add('TITULO-SEM-TEXTO',e,''); }
  const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
  if(own&&!svg){const f=rgb(c.color),b=bg(e),a=lum(f),d=lum(b),k=(Math.max(a,d)+.05)/(Math.min(a,d)+.05);if(k<4.45)add('CONTRASTE',e,k.toFixed(2)); if(parseFloat(c.fontSize)<12)add('LETRA-MIUDA',e,c.fontSize)}
  if(e.tagName==='TEXT'||e.tagName==='text'){const m=e.getScreenCTM();const px=parseFloat(c.fontSize)*(m?Math.hypot(m.a,m.b):1);(window.__sv??=[]).push(px)}
 }
 for(const k in ids)if(ids[k]>1)out.push(['ID-REPETIDO',k,'',String(ids[k])]);
 const imgs=all.filter(e=>e.tagName==='IMG');for(const i of imgs)i.loading='eager';await Promise.race([Promise.all(imgs.map(i=>i.decode().catch(()=>0))),new Promise(r=>setTimeout(r,8000))]);
 for(const i of imgs){if(!i.naturalWidth)add('IMG-QUEBRADA',i,i.getAttribute('src'));else if(!i.closest('.gallery')&&!(i.getAttribute('width')&&i.getAttribute('height')))add('IMG-SEM-MEDIDA',i,i.getAttribute('src'));if(!i.alt||/^[a-z_0-9]+$/.test(i.alt))add('ALT-RUIM',i,i.alt)}
 const sv=window.__sv||[];window.__sv=[];
 return {out,ids:Object.keys(ids),links:[...new Set(all.filter(e=>e.tagName==='A'&&e.hasAttribute('href')).map(e=>e.getAttribute('href')))],alt:Math.round(document.documentElement.scrollHeight),svmin:sv.length?Math.min(...sv).toFixed(1):'-'}}"""
def main():
    url, srv = arg('url', ''), None
    if not url:
        s = socket.socket(); s.bind(('', 0)); port = s.getsockname()[1]; s.close(); url = f'http://localhost:{port}'
        srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    ids = arg('mods', ''); ids = ids.split(',') if ids else [m['id'] for m in M]; tot = {}; n = 0
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            for w in map(int, arg('larg', '390,1440').split(',')):
                for tm in arg('temas', 'light').split(','):
                    t, _, cor = tm.partition(':')
                    c = b.new_context(viewport={'width': w, 'height': 844 if w < 600 else 900}, is_mobile=w < 600, has_touch=w < 900, color_scheme=t, service_workers='block'); pg = c.new_page()
                    pg.on('pageerror', lambda e: print('ERRO JS', e)); pg.goto(url + '/index.html#configuracoes'); pg.wait_for_timeout(900)
                    pg.evaluate("([t,v])=>import('./js/store.js').then(s=>{s.S.st.settings.theme=t;if(v)s.S.st.settings.cor=v;s.save()})", [t, cor])
                    for i in ids:
                        pg.goto('about:blank'); pg.goto(f'{url}/index.html#teoria-{i}'); pg.wait_for_selector('#doc'); pg.wait_for_function("()=>!document.querySelector('.gushadow')||document.querySelector('.gushadow').shadowRoot?.querySelector('h2')"); pg.wait_for_timeout(700); r = pg.evaluate(JS); n += 1
                        if '--v' in sys.argv: print(i, w, tm, 'altura', r['alt'], 'menor letra de esquema', r['svmin'], flush=True)
                        for h in r['links']:
                            if morto(h, r['ids']): r['out'].append(['LINK-MORTO', h, '', ''])
                        for o in r['out']: tot.setdefault(tuple(o[:3]), {'x': o[3], 'on': set()})['on'].add(f'{i}@{w}{"" if tm == "light" else "/" + tm}')
                    c.close()
            b.close()
    finally: srv and srv.terminate()
    cont = {}
    for (k, e, tx), v in sorted(tot.items()):
        cont[k] = cont.get(k, 0) + 1
        if cont[k] <= int(arg('max', '25')): print(k, '|', e, '|', tx, '|', v['x'], '|', ' '.join(sorted(v['on']))[:120])
    print(n, 'telas;', cont or 'nada a corrigir')
if __name__ == '__main__': main()
