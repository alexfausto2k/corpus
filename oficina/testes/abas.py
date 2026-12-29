"""Gesto da barra de baixo (segurar e arrastar): python3 oficina/testes/abas.py"""
import os, subprocess, time
from playwright.sync_api import sync_playwright
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); PT = 8493
srv = subprocess.Popen(['python3', '-m', 'http.server', str(PT)], cwd=R, stdout=-3, stderr=-3); time.sleep(1); ruim = 0
def ok(n, c, x=''):
    global ruim; ruim += not c; print('ok     ' if c else 'FALHA  ', n, x)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block'); p = c.new_page(); er = []; p.on('pageerror', lambda e: er.append(str(e)[:200]))
        c.add_init_script("if(!localStorage['corpus-v1'])localStorage['corpus-v1']=JSON.stringify({v:1,srs:{},settings:{foco:[]}})") # sem isto o Início é a primeira visita, que esconde a barra
        p.goto(f'http://localhost:{PT}/#inicio'); p.wait_for_timeout(6000); cd = c.new_cdp_session(p); W = p.wait_for_timeout; J = p.evaluate; X = [51, 109, 166, 224, 281, 339]; Y = 806
        def T(t, *pt): cd.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pt)]})
        h = lambda: J('location.hash'); limpo = lambda: J("(c=>!c.classList.contains('pega')&&!c.style.transform&&!c.querySelector('.sob'))(document.querySelector('.cps'))")
        def vai(r, ms=1500): J(f"location.hash='#{r}'"); W(ms)
        def arrasta(a, z, n=10, dt=12, seg=0, solta=True):
            T('touchStart', (X[a], Y)); W(seg) if seg else 0
            for i in range(1, n + 1): T('touchMove', (X[a] + (X[z] - X[a]) * i / n, Y)); W(dt)
            if solta: T('touchEnd')
        for i, r in enumerate(['inicio', 'guia', 'teoria', 'flashcards', 'atlas', 'progresso']):
            vai('biblioteca'); n = J('history.length'); T('touchStart', (X[i], Y)); T('touchEnd'); W(1500); ok(f'toque curto em {r}', h() == '#' + r and J('history.length') - n in (0, 1) and limpo(), h())
        vai('inicio'); T('touchStart', (X[2], Y)); W(500); ok('segurar acende sem trocar', h() == '#inicio' and J("document.querySelector('.sob').dataset.n") == 'teoria'); T('touchEnd'); W(1500); ok('soltar troca', h() == '#teoria' and limpo())
        arrasta(2, 5); W(1500); ok('arraste rápido, sem segurar', h() == '#progresso' and limpo(), h())
        arrasta(5, 0, 30, 16, 300); W(1500); ok('arraste devagar', h() == '#inicio', h())
        T('touchStart', (X[0], Y)); W(20); T('touchMove', (X[0] + 3, Y)); W(300); ok('tremor não mata o gesto', J("!!document.querySelector('.pega')")); T('touchMove', (X[3], Y - 200)); W(100); ok('longe da barra volta a acender a atual', J("document.querySelector('.sob').dataset.n") == 'inicio'); T('touchEnd'); W(600); ok('soltar longe desiste', h() == '#inicio' and limpo())
        arrasta(0, 4, solta=False); T('touchCancel'); W(120); ok('cancelado pelo sistema', h() == '#inicio' and limpo()); T('touchStart', (X[2], Y)); T('touchEnd'); W(1500); ok('toque logo depois vale', h() == '#teoria', h())
        arrasta(2, 4, solta=False); T('touchStart', (X[4], Y), (100, 300)); W(80); T('touchEnd'); W(900); ok('segundo dedo não trava', limpo(), h()); vai('teoria')
        arrasta(2, 3); W(60); arrasta(3, 5); W(2000); ok('dois arrastes seguidos', h() == '#progresso' and limpo(), h())
        arrasta(5, 4); W(3000); arrasta(4, 0); W(2500); ok('entra e sai do Atlas', h() == '#inicio' and limpo(), h())
        T('touchStart', (X[0], Y)); W(250); J("dispatchEvent(new Event('corpus-sync'))"); T('touchMove', (X[3], Y)); J("document.body.classList.add('focus')"); T('touchMove', (0, Y)); W(60); T('touchEnd'); W(300); ok('barra some no meio', limpo() and h() == '#inicio', h()); J("document.body.classList.remove('focus')")
        vai('biblioteca'); T('touchStart', (X[2], Y)); W(300); T('touchMove', (X[2], Y - 200)); W(60); ok('sem aba ativa, desistir apaga todas', J("!document.querySelector('.sob')")); T('touchEnd'); W(400); ok('e não troca', h() == '#biblioteca')
        vai('inicio'); J("document.querySelector('.cps a[data-n=teoria]').click()"); W(1500); ok('leitor de tela', h() == '#teoria'); J("document.querySelector('.cps a[data-n=progresso]').focus()"); p.keyboard.press('Enter'); W(1500); ok('teclado', h() == '#progresso'); p.go_back(); W(1200); ok('voltar', h() == '#teoria' and J("document.querySelector('.cps .on').dataset.n") == 'teoria')
        p.mouse.move(X[3], Y); p.mouse.down(); p.mouse.move(X[3], Y - 300); p.mouse.up(); W(400); ok('mouse solto fora não prende', limpo()); p.mouse.move(X[2], Y); p.mouse.down(); p.mouse.move(X[5], Y, steps=6); p.mouse.up(); W(1500); ok('mouse arrasta', h() == '#progresso' and limpo(), h())
        ok('sem erros', not er, er); b.close()
finally: srv.terminate()
print('tudo certo' if not ruim else f'{ruim} falhas')
