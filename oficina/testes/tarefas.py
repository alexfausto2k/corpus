# Tarefas do Guia no navegador: python3 oficina/testes/tarefas.py [porta] [pasta dos prints]   (sirva a raiz com python3 -m http.server antes)
import sys, json, pathlib
from playwright.sync_api import sync_playwright
POR = sys.argv[1] if len(sys.argv) > 1 else '8562'; PASTA = sys.argv[2] if len(sys.argv) > 2 else ''; U = f'http://127.0.0.1:{POR}/'
RASC = pathlib.Path('/home/claude/guia/css-tarefas.css'); ER = []; F = []
def ok(c, t):
    print('ok     ' if c else 'FALHOU ', t, flush=True)
    if not c: F.append(t)
SEED = """([itens,fase,prova,vistos,theory])=>{const D=864e5,now=Date.now(),k=n=>{const d=new Date(now-4*36e5+n*D);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const srs={};for(const [id,i,d,u] of vistos)srs[id]={s:'rev',st:2,i,e:2.5,r:5,l:0,last:now-u*D,d:now+d*D};
const mods=['musculos-ms','cardio-coracao','cranio'];const guias=itens?{g1:{t:1,nome:'Anatomia 2',prova:k(prova),ini:k(-9),mods,min:[60,60,60,60,60,60,60],tipo:'tp'},'g1:d':{t:1,dia:k(0),fase,util:51,itens:itens.map((x,o)=>({...x,o}))}}:undefined;
localStorage.clear();sessionStorage.clear();localStorage.setItem('corpus-v1',JSON.stringify({v:1,updatedAt:now,created:now-40*D,settings:{theme:'light',cor:'preto',newPerDay:20,side:'open',foco:[]},srs,log:[],acesos:{},days:{},theory,mastery:{},custom:{cards:[],decks:[]},quizzes:[],challenges:[],labRuns:[],...(guias?{guias}:{})}));localStorage.setItem('corpus-gesto',9)}"""
REV = [[f'm:{m}:{x}', 5, -1, 6] for m in ('deltoide', 'biceps-braquial', 'triceps-braquial') for x in 'on']
DIA = [{'tipo': 'rev', 'mods': ['musculos-ms', 'cardio-coracao', 'cranio'], 'n': 6, 'min': 2}, {'tipo': 'ler', 'mods': ['musculos-ms'], 'n': 1, 'min': 20, 'de': 0, 'ate': 40}, {'tipo': 'novos', 'mods': ['cardio-coracao'], 'n': 5, 'min': 3}, {'tipo': 'sim', 'mods': ['musculos-ms', 'cardio-coracao', 'cranio'], 'n': 6, 'min': 8}, {'tipo': 'prat', 'mods': ['cranio', 'cardio-coracao'], 'n': 5, 'min': 4}]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    def abre(w, h, itens=DIA, fase='aprender', prova=20, vistos=REV, theory={}):
        c = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', has_touch=w < 1000, reduced_motion='reduce'); p = c.new_page(); p.on('pageerror', lambda e: ER.append(str(e)[:300]))
        if RASC.exists(): p.add_init_script("addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=%s;document.head.append(s)})" % json.dumps(RASC.read_text()))
        p.goto(U + 'manifest.json'); p.evaluate(SEED, [itens, fase, prova, vistos, theory]); p.goto(U + '#inicio'); p.wait_for_selector('#view h1', timeout=60000); p.wait_for_timeout(2500); return p
    vai = lambda p, r, s, t=60000: (p.evaluate('r=>{location.hash=r}', r), p.wait_for_selector(s, timeout=t), p.wait_for_timeout(700))
    st = lambda p, e: p.evaluate("async e=>{const {S}=await import('./js/store.js'),G=await import('./js/guia.js');return new Function('S','G','return '+e)(S,G)}", e)
    foto = lambda p, n: PASTA and p.screenshot(path=f'{PASTA}/{n}.png')
    hs = lambda p: p.evaluate('location.hash')
    def cartoes(p, nota=2, maximo=40):
        n = 0
        while p.locator('#show').count() and n < maximo:
            p.wait_for_timeout(420); p.evaluate("document.querySelector('#show').click()"); p.wait_for_selector('.notas'); p.wait_for_timeout(420); g = nota if n else 0; p.evaluate("g=>{const b=[...document.querySelectorAll('.notas [data-g]')];(b.find(x=>x.dataset.g==g)||b[b.length-1]).click()}", g); n += 1; p.wait_for_timeout(60)
        return n
    for w, h in ((390, 844), (1280, 720)):
        t = f'{w}: '; p = abre(w, h)
        vai(p, 'flashcards-guia-rev', '.crt'); ok('Faltam 6' in p.inner_text('.crt header'), t + 'revisão com 6 cartões'); foto(p, f'rev-{w}')
        ok(p.get_attribute('.crt header a.btn', 'href') == '#inicio', t + 'Encerrar volta ao Início, de onde veio')
        cartoes(p); p.wait_for_selector('.fse'); p.wait_for_timeout(900); foto(p, f'rev-fim-{w}'); ok('Ler Músculos do membro superior' in p.inner_text('.fse'), t + 'fim da revisão oferece a leitura'); ok(st(p, "G.hoje().itens[0].ok"), t + 'revisão feita')
        ok(p.evaluate("document.documentElement.scrollWidth<=innerWidth&&(()=>{const B=[...document.querySelectorAll('.fse footer>*')].map(e=>e.getBoundingClientRect());return B.every((b,i)=>!i||b.left>=B[i-1].right-1||b.top>=B[i-1].bottom-1)})()"), t + 'fim da sessão sem transbordo nem botão por cima do outro')
        # leitura até 40%
        p.click('.fse a[href="#teoria-musculos-ms"]'); p.wait_for_selector('#anda:has-text("Hoje, ")', timeout=60000); p.wait_for_timeout(600); foto(p, f'ler-{w}'); print('        ', p.inner_text('#anda'))
        y = p.evaluate("(()=>{const f=r=>{for(const e of r.querySelectorAll('*'))if(e.shadowRoot){if(/leitura vai at/.test(e.shadowRoot.textContent))return e;const x=f(e.shadowRoot);if(x)return x}};const e=f(document),d=document.querySelector('#doc').getBoundingClientRect(),b=e.getBoundingClientRect();window.__m=e;return 100*(b.top-d.top)/d.height})()"); ok(abs(y - 40) < 6, t + f'marca em {y:.1f}% (pedido 40)')
        alvo = p.evaluate("window.__m.getBoundingClientRect().bottom+scrollY-innerHeight+40"); y = 0
        while y < alvo: y = min(alvo, y + h * .45); p.evaluate('y=>scrollTo(0,y)', y); p.wait_for_timeout(45)
        p.wait_for_timeout(500); foto(p, f'ler-fim-{w}'); ok(st(p, "G.hoje().itens[1].ok"), t + 'chegar à marca conta a leitura'); ok('A seguir' in p.evaluate("window.__m.shadowRoot.textContent"), t + 'marca oferece o próximo passo')
        ok(p.get_attribute('.barl .volta', 'href') == '#inicio', t + 'Voltar da leitura')
        # novos
        vai(p, 'flashcards-guia-novos:cardio-coracao', '.crt'); ok('Faltam 5' in p.inner_text('.crt header'), t + '5 cartões novos'); cartoes(p, 3); p.wait_for_selector('.fse'); p.wait_for_timeout(500); foto(p, f'novos-fim-{w}'); ok(st(p, "G.hoje().itens[2].ok"), t + 'novos feitos')
        # questões
        p.evaluate("location.hash='inicio'"); p.wait_for_timeout(900); n0 = p.evaluate('history.length'); vai(p, 'simulados-guia', '.qwrap'); ok(hs(p) == '#simulados-agora' and '1 de 6' in p.inner_text('.qhead'), t + 'questões montadas'); foto(p, f'sim-{w}')
        op = "(()=>{const o=document.querySelector('#qb .opt');if(o)o.click();document.querySelectorAll('#qb select').forEach(s=>{s.selectedIndex=1;s.dispatchEvent(new Event('change',{bubbles:true}))})})()"
        p.evaluate(op); p.wait_for_timeout(200); q0 = p.inner_text('#qb'); p.go_back(); p.wait_for_timeout(1500); ok(hs(p) in ('', '#inicio') and not p.locator('.qwrap').count(), t + 'Voltar sai da prova sem montar outra: ' + hs(p))
        vai(p, 'simulados-guia', '.qwrap'); ok(p.inner_text('#qb') == q0, t + 'volta à mesma prova pela metade')
        p.wait_for_timeout(400); p.click('#end'); p.click('.modal #ok'); p.wait_for_selector('.placar'); p.wait_for_timeout(1200); foto(p, f'sim-fim-{w}'); ok(st(p, "S.st.quizzes[0].cfg.guia==='g1'&&G.hoje().itens[3].ok"), t + 'simulado ligado ao guia'); ok('estações' in p.inner_text('.res-a'), t + 'resultado oferece as estações'); ok(p.evaluate("document.documentElement.scrollWidth<=innerWidth"), t + 'resultado sem transbordo')
        # estações
        vai(p, 'laboratorio-guia', '.est'); ok(hs(p) == '#laboratorio-agora' and '1 de 5' in p.inner_text('.est header'), t + 'estações montadas'); foto(p, f'prat-{w}')
        p.fill('#ain', 'osso temporal'); p.click('#aok'); p.wait_for_timeout(700); p.reload(); p.wait_for_selector('.est', timeout=60000); ok('2 de 5' in p.inner_text('.est header'), t + 'recarregar continua a prova prática')
        for _ in range(4): p.wait_for_timeout(600); p.fill('#ain', 'xyz'); p.click('#aok')
        p.wait_for_selector('.placar'); p.wait_for_timeout(900); foto(p, f'prat-fim-{w}'); ok(st(p, "S.st.labRuns[0].guia==='g1'&&G.hoje().pronto"), t + 'prova prática ligada ao guia e dia pronto'); ok('O dia de hoje está feito' in p.inner_text('.res-a'), t + 'dia feito'); p.context.close()
    # reta final, aquecimento, conferência, imagens do Atlas, módulo sem nada
    p = abre(390, 844, [{'tipo': 'rev', 'mods': ['musculos-ms'], 'n': 6, 'min': 2, 'ant': 6}, {'tipo': 'conf', 'mods': ['musculos-ms'], 'n': 5, 'min': 6}, {'tipo': 'prat', 'mods': ['musculos-ms'], 'n': 5, 'min': 4}, {'tipo': 'rev', 'mods': ['musculos-ms'], 'n': 12, 'min': 3, 'aq': 1}], 'vespera', 1, [[a, 20, 15, 5] for a, *_ in REV])
    vai(p, 'flashcards-guia-rev', '.crt'); p.click('#show'); p.wait_for_selector('.notas'); ok(p.locator('.notas button').count() == 2, 'antecipada: Errei ou Acertei'); foto(p, 'antecipada'); p.wait_for_timeout(500); p.click('.notas .sug'); p.wait_for_timeout(300); ok(st(p, "S.st.log.length===1&&Object.values(S.st.srs).filter(s=>s.r===6&&s.i===20).length===1"), 'antecipada: intervalo não muda'); p.click('#desf'); p.wait_for_timeout(300); ok(st(p, "S.st.log.length===0&&Object.values(S.st.srs).every(s=>s.r===5)"), 'antecipada: Desfazer')
    vai(p, 'flashcards-guia-aquece', '.crt'); a = st(p, 'JSON.stringify(S.st.srs)'); n = cartoes(p); p.wait_for_selector('.fse'); p.wait_for_timeout(600); foto(p, 'aquece-fim'); ok(n >= 10 and st(p, 'JSON.stringify(S.st.srs)') == a, f'aquecer: {n} respostas, agenda igual'); ok(st(p, "G.hoje().itens.find(x=>x.aq).ok"), 'aquecer fica feito')
    vai(p, 'laboratorio-guia', '.est'); p.wait_for_timeout(1200); foto(p, 'prat-atlas'); ok('img/cadaver/atlas/' in p.get_attribute('.est .cv img', 'src'), 'músculos: estação com imagem do Atlas'); p.reload(); p.wait_for_selector('.est', timeout=60000); ok('1 de 5' in p.inner_text('.est header'), 'músculos: recarregar continua')
    vai(p, 'simulados-guia:musculos-ms', '.qwrap')
    for i in range(5):
        p.wait_for_timeout(420); p.evaluate("async()=>{const g=JSON.parse(localStorage.getItem('corpus-andamento-simulado')),q=g.qs[g.i],O=[...document.querySelectorAll('#qb .opt')];if(q.tipo==='vf')O.find(o=>(o.dataset.v==='true')===q.v).click();else if(q.tipo==='mc')O.find(o=>+o.dataset.i===q.a).click();else document.querySelectorAll('#qb select').forEach((s,k)=>{s.value=[...s.options].find(o=>o.text===q.pares[k][1]).value;s.dispatchEvent(new Event('change',{bubbles:true}))})}"); p.wait_for_timeout(100)
        p.click('#next')
    p.wait_for_selector('.placar', timeout=15000); p.wait_for_timeout(900); foto(p, 'conf-fim'); ok('A leitura saiu do plano' in p.inner_text('.res-a') and st(p, "!!S.st.guias['g1:s:musculos-ms']&&!S.st.guias['g1:s:musculos-ms'].nao"), 'conferência com 5 certas marca já sei: ' + p.inner_text('.placar'))
    p.context.close()
    p = abre(390, 844, [{'tipo': 'sim', 'mods': ['seccional'], 'n': 5, 'min': 6}, {'tipo': 'prat', 'mods': ['seccional'], 'n': 5, 'min': 4}, {'tipo': 'ler', 'mods': ['cranio'], 'n': 1, 'min': 10, 'de': 50, 'ate': 100}], theory={'cranio': {'p': 50, 't': 1, 's': 1.2}})
    vai(p, 'simulados-guia', '.gvz'); foto(p, 'sem-questoes'); vai(p, 'laboratorio-guia', '.gvz'); foto(p, 'sem-fotos'); ok('Ainda não há fotos' in p.inner_text('.gvz'), 'sem fotos: aviso')
    vai(p, 'teoria-cranio', '#anda'); p.wait_for_timeout(6000); y = p.evaluate("(()=>{const d=document.querySelector('#doc').getBoundingClientRect();return 100*(innerHeight-d.top)/d.height})()"); ok(44 < y < 58, f'segunda parte abre em {y:.0f}%'); foto(p, 'ler-parte2'); p.context.close()
    p = abre(1280, 720, None); vai(p, 'atlas-desafio:mus:ms', '#dr', 120000); ok(p.eval_on_selector('#dr', 'e=>e.value') == 'ms' and p.locator('#a3des [aria-pressed="true"], #a3des .on').first.inner_text().strip() != '', 'Desafio já montado: ' + p.inner_text('#a3des .dgo')); foto(p, 'desafio'); ok(not p.evaluate("localStorage.getItem('corpus-desafio')"), 'Desafio: não troca a escolha guardada')
    # sem guia, os endereços do guia caem nas telas de sempre
    vai(p, 'flashcards-guia-rev', '.fch'); ok(hs(p) == '#flashcards', 'sem guia: cartões'); vai(p, 'simulados-guia', '#go'); ok(hs(p) == '#simulados', 'sem guia: simulados'); vai(p, 'teoria-cranio', '#anda'); p.wait_for_timeout(1500); ok('Hoje' not in p.inner_text('#anda') and not p.locator('#gfim').count() and p.locator('.fim .lin').count() == 1, 'sem guia: resumo igual'); p.context.close()
    b.close()
ER = [e for e in ER if 'gstatic' not in e]; ok(not ER, 'sem erro de página ' + str(ER[:3])); print('com falhas: ' + '; '.join(F) if F else 'tudo certo'); sys.exit(1 if F else 0)
