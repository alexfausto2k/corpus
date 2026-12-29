"""Telas do Guia de estudos, de ponta a ponta: criar pelo toque e pelo teclado, conferir, mudar, o dia, encerrar e o Início. python3 oficina/testes/guia_telas.py"""
import os, subprocess, time, json, datetime
from playwright.sync_api import sync_playwright
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); PT = 8494
srv = subprocess.Popen(['python3', '-m', 'http.server', str(PT)], cwd=R, stdout=-3, stderr=-3); time.sleep(1); ruim = 0
def ok(n, c, x=''):
    global ruim; ruim += not c; print('ok     ' if c else 'FALHA  ', n, x if not c else '')
K = lambda n: (datetime.datetime.now() - datetime.timedelta(hours=4) + datetime.timedelta(days=n)).strftime('%Y-%m-%d')
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, service_workers='block'); p = c.new_page(); er = []; p.on('pageerror', lambda e: er.append(str(e)[:200])); W = p.wait_for_timeout; J = p.evaluate; h = lambda: J('location.hash')
        G = lambda: J("import('./js/guia.js').then(m=>m.guias())"); fala = lambda: p.inner_text('.fala'); Q = lambda s: p.locator(s).count()
        c.add_init_script("if(!localStorage['corpus-v1'])localStorage['corpus-v1']=JSON.stringify({v:1,srs:{},settings:{foco:[]}})")
        p.goto(f'http://localhost:{PT}/#inicio'); W(5000); ok('sem guia, o Início só ganha uma linha', Q('.lista a[href="#guia"]') == 1 and Q('.ini-g') == 0 and Q('#foc') == 1)
        p.click('.lista a[href="#guia"]'); W(1500); ok('a aba começa pela data', p.inner_text('h1') == 'Quando é a prova?' and J("document.querySelector('.mnav .on').dataset.n") == 'guia' and p.is_disabled('#vai'))
        alvo = K(30)
        while not Q(f'[data-d="{alvo}"]'): p.click('[data-m="1"]')
        p.click(f'[data-d="{alvo}"]'); ok('conta os dias', fala() == 'Dá 30 dias, contando hoje.', fala()); p.keyboard.press('ArrowRight'); ok('setas andam no calendário', J('document.activeElement.dataset.d') == K(31)); p.keyboard.press('ArrowLeft')
        p.click('#vai'); W(900); ok('matérias', h() == '#guia-novo:materias' and p.is_disabled('#vai')); p.click('[data-k="rms"]'); W(200); ok('atalho de região marca partes', J("document.querySelector('[data-k=amusculos]').getAttribute('aria-pressed')") == 'mixed')
        p.click('[data-k="rms"]'); p.click('[data-k="acoracao"]'); p.click('#modo'); W(300); ok('escolher por resumo lista os 36', Q('#lst [data-k]') == 36 and Q('[data-k="m:seccional"]') == 1); p.click('[data-k="m:respiratorio"]'); W(200); ok('fala o total', '3 resumos' in fala(), fala())
        p.click('#vai'); W(900); p.keyboard.press('Tab'); p.focus('[data-r="tp"]'); p.keyboard.press('ArrowUp'); ok('tipo pelo teclado', J("document.activeElement.getAttribute('aria-checked')") == 'true'); p.keyboard.press('ArrowDown'); p.click('#vai'); W(1200)
        p.focus('.range'); [p.keyboard.press('ArrowRight') for _ in range(4)]; W(300); ok('régua', p.inner_text('.gtp b') == '60'); p.click('[data-s="0"]'); W(400); ok('prévia da coluna', Q('.cx-c svg') == 1 and 'de matéria' in p.inner_text('#cta'), p.inner_text('#cta')); p.go_back(); W(900); ok('Voltar do aparelho volta um passo', h() == '#guia-novo:tipo'); p.go_forward(); W(900)
        p.click('#vai'); W(1000); t = p.inner_text('.frase').replace('\xa0', ' '); ok('a frase confere', '60 minutos' in t.replace('1 h', '60 minutos') and 'domingo livre' in t and 'respiratório' in t, t); p.click('#vai'); W(2500)
        g = G(); ok('guia criado', len(g) == 1 and g[0]['prova'] == alvo and set(g[0]['mods']) == {'cardio-coracao', 'cardio-vasos', 'respiratorio'} and g[0]['min'][0] == 0 and g[0]['min'][1] == 60, g); ok('o caminho', h() == '#guia' and '30 dias' in p.inner_text('h1') and Q('.qdr svg') == 1 and Q('.sems [data-dia]') == 30, h())
        J("location.hash='#inicio'"); W(3000); ok('o Início é o dia do guia', Q('.ini-g .pas li') > 0 and Q('.fxa svg') == 1 and Q('#foc') == 0); mt = p.inner_text('.fxa b'); ok('mesma conta', mt == '30 dias para a prova', mt)
        J("location.hash='#guia'"); W(1500); ok('os passos de hoje estão no guia', Q('.gui .pas li') > 0 and Q('.pas .prx') == 1); J("k=>{location.hash='guia-'+k}", K(0)); W(1500); ok('o dia aberto', h() == '#guia-' + K(0) and Q('.pas li') > 0); a = p.inner_text('h1')
        if Q('#outro'): p.click('#outro'); W(1200); ok('fazer outro dia troca o assunto', p.inner_text('h1') != a)
        if Q('#sei'): p.click('#sei'); W(400); ok('já sei: confere com questões', Q('.modal a[href^="#simulados-guia:"]') == 1); p.keyboard.press('Escape')
        J("location.hash='#guia-mudar'"); W(1500); ok('mudar abre a frase', h() == '#guia-novo:conferir' and p.inner_text('#vai') == 'Salvar'); p.click('.frase a[href$="tempo"]'); W(1200); p.click('[data-t="5"]'); p.click('#vai'); W(1200); ok('volta para conferir', h() == '#guia-novo:conferir', h()); ok('nada muda antes de salvar', G()[0]['min'][1] == 60); p.click('#vai'); W(1500); ok('salvo', G()[0]['min'][1] == 65 and len(G()) == 1 and h() == '#guia', h())
        p.click('#mais'); W(1000); ok('outra prova começa do zero', p.is_disabled('#vai') and h() == '#guia-novo'); p.click(f'[data-d]:not([disabled]) >> nth=-1'); W(300); J("sessionStorage.clear()"); p.reload(); W(4000); ok('o rascunho sobrevive ao app fechado', not p.is_disabled('#vai')); J("localStorage.removeItem('corpus-guia-novo')"); J("location.hash='#guia-mudar'"); W(1200); p.click('#enc'); W(300); p.click('#ok'); W(1500); ok('encerrar', len(G()) == 0 and p.inner_text('h1') == 'Quando é a prova?', h())
        p.click('#nsei'); W(900); p.click('[data-k="adig"]'); p.click('#vai'); W(800); p.click('#vai'); W(800); p.click('#vai'); W(1000)
        if h().endswith('ajuste'): p.click('#vai'); W(900)
        p.click('#vai'); W(2500); g = G(); ok('guia sem data', len(g) == 1 and g[0]['prova'] == '' and p.inner_text('h1') == 'Prova sem data', p.inner_text('h1'))
        J("k=>{const s=JSON.parse(localStorage['corpus-v1']);}", 0); gid = g[0]['id']; J("([i,k])=>import('./js/store.js').then(m=>{Object.assign(m.S.st.guias[i],{prova:k[0],ini:k[1],t:Date.now()});m.save();m.salvaJa()})", [gid, [K(-1), K(-20)]]); J("location.hash='#inicio'"); W(2500); ok('prova que passou: o Início pergunta', 'Como foi?' in p.inner_text('.lista')); p.click('.lista a[href="#guia"]'); W(1500); p.click('[data-c="bem"]'); p.click('[data-k="nervoso"]'); p.click('#ok'); W(2000); s = J("import('./js/store.js').then(m=>[m.S.st.settings.foco,m.S.st.guias])"); ok('fecha e guarda', s[0] == ['nervoso'] and s[1][gid]['fim']['como'] == 'bem', s[0])
        c.close()
        c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, service_workers='block'); p = c.new_page(); p.goto(f'http://localhost:{PT}/#inicio'); p.wait_for_timeout(4000); p.click('.pv [data-k="resp"]'); p.click('.pv footer .btn.p'); p.wait_for_timeout(2500); p.click('.lista a[href="#guia"]'); p.wait_for_timeout(1200); p.click('[data-d]:not([disabled]) >> nth=-1'); p.click('#vai'); p.wait_for_timeout(1200); ok('assunto da primeira visita já vem marcado', p.evaluate("[...document.querySelectorAll('#lst [aria-pressed=true]')].map(x=>x.dataset.k).join()") == 'aresp'); c.close()
        # leitura curta: módulo nunca aberto abre na revisão final, só ela conta, e o passo fica feito; o que já foi lido antes não o dá por feito
        for w, h, p0 in ((390, 844, 0), (1280, 720, 0), (390, 844, 42)):
            c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1000, service_workers='block'); p = c.new_page(); p.on('pageerror', lambda e: er.append(str(e)[:200])); p.goto(f'http://localhost:{PT}/manifest.json')
            p.evaluate("([k,ini,prova,p0])=>localStorage.setItem('corpus-v1',JSON.stringify({v:1,srs:{},settings:{foco:[]},theory:p0?{'ossos-ms':{p:p0,t:1}}:{},guias:{g1:{t:1,nome:'',prova,ini,mods:['ossos-ms','ossos-mi'],min:[30,30,30,30,30,30,30],tipo:'t'},'g1:d':{t:1,dia:k,fase:'aprender',util:25,itens:[{tipo:'ler',mods:['ossos-ms'],n:1,min:10,de:46,ate:52,leve:1,p0,o:0}]}}}))", [K(0), K(-1), K(12), p0])
            p.goto(f'http://localhost:{PT}/#guia'); p.wait_for_timeout(4500); ok(f'{w} px: o passo diz revisão final', 'Ler só a revisão final' in p.inner_text('.hje .pas')); p.click('.hje .pas a'); p.wait_for_timeout(9000)
            y = p.evaluate("(()=>{const f=r=>{for(const e of r.querySelectorAll('*')){if(e.shadowRoot){const x=f(e.shadowRoot);if(x)return x}if(/^H[23]$/.test(e.tagName)&&/revisão final/i.test(e.textContent)&&!e.closest('nav'))return e}};const e=f(document);return e?e.getBoundingClientRect().top:null})()"); feito = lambda: p.evaluate("import('./js/guia.js').then(m=>m.hoje().itens[0].ok)")
            ok(f'{w} px, {p0}% lido: abre na revisão final', y is not None and -60 < y < h * .6, y); ok('abrir não conta como lida', not feito()); ok('o alto diz só a revisão final', 'só a revisão final' in p.inner_text('#anda'), p.inner_text('#anda'))
            for _ in range(24): p.mouse.wheel(0, h * .3); p.wait_for_timeout(120)
            ok('percorrida, fica feita', feito()); c.close()
        ok('sem erros', not er, er); b.close()
finally: srv.terminate()
print('tudo certo' if not ruim else f'{ruim} falhas')
