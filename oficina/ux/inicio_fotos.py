# uso: python3 oficina/ux/inicio_fotos.py <raiz do site> <pasta de saida> [so estado,estado] [tema claro|escuro]   -> prints da 1a tela + quanto rola
import subprocess,time,sys,os,json
from playwright.sync_api import sync_playwright
AQ=os.path.dirname(os.path.abspath(__file__)); R,O=sys.argv[1],sys.argv[2]; so=sys.argv[3].split(',') if len(sys.argv)>3 and sys.argv[3] else None; esc=len(sys.argv)>4 and sys.argv[4]=='escuro'
os.makedirs(O,exist_ok=True); PT=8600+os.getpid()%300
sv=subprocess.Popen(['python3','-m','http.server',str(PT),'-d',R],stdout=-3,stderr=-3); time.sleep(1)
seed=open(AQ+'/inicio_meio.js').read()
T=[(375,667),(390,844),(430,932),(844,390),(768,1024),(820,1180),(1180,820),(1280,720),(1440,900),(1920,1080)]
E=['primeira','semguia','guia','duas','feito']
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for e in E:
      if so and e not in so: continue
      for w,h in T:
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1,has_touch=w<1200,service_workers='block',reduced_motion='reduce',color_scheme='dark' if esc else 'light'); p=c.new_page(); er=[]; p.on('pageerror',lambda x:er.append(str(x)[:200]))
        if e!='primeira': p.add_init_script(open(AQ+'/inicio_feito.js').read() if e=='feito' else seed)
        p.goto(f'http://127.0.0.1:{PT}/index.html#progresso' if e!='primeira' else f'http://127.0.0.1:{PT}/index.html#inicio'); p.wait_for_timeout(2500)
        if e=='semguia': p.evaluate("import('./js/guia.js').then(m=>m.guias().forEach(g=>m.apaga(g.id)))")
        if e=='duas': p.evaluate("import('./js/guia.js').then(m=>m.cria({prova:'2027-01-23',mods:['ossos-ms','musculos-ms'],min:Array(7).fill(30),tipo:'tp'}))")
        if e!='primeira': p.evaluate("location.hash='inicio'")
        p.wait_for_timeout(3500); m=p.evaluate("[document.documentElement.scrollHeight,innerHeight,document.querySelectorAll('main a,main button').length]")
        print(f'{e:9} {w}x{h} altura {m[0]} de {m[1]} rola {max(0,m[0]-m[1])} | botoes {m[2]}',er or '',flush=True); p.screenshot(path=f'{O}/{e}-{w}.png'); c.close()
finally: sv.terminate()
