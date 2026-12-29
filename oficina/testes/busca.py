"""Busca global de ponta a ponta: python3 oficina/testes/busca.py [porta do servidor já aberto]
1) primeiro resultado de buscas comuns e de letras trocadas de lugar; 2) abrir o resultado leva ao trecho, visível na tela, em 4 larguras;
3) "Ler no resumo" da ficha do Atlas (precisa de WebGL, por software)."""
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); PT = int(sys.argv[1]) if len(sys.argv) > 1 else 8494
srv = None if len(sys.argv) > 1 else subprocess.Popen(['python3', '-m', 'http.server', str(PT)], cwd=R, stdout=-3, stderr=-3); time.sleep(1); ruim = 0
def ok(n, c, x=''):
    global ruim; ruim += not c; print('ok     ' if c else 'FALHA  ', n, x)
PRIM = '''biceps=Bíceps|femur=Fêmur|nervo mediano=Nervo mediano|n. radial=Nervo radial|a. femoral=Artéria femoral|v. cava=Veia cava|escafoide=Escafoide|c7=C7|nc vii=Nervo facial|figado=Fígado|rim=Rim|bexiga=Bexiga|omoplata=Escápula|cerebelo=Cerebelo|sulco central=Sulco central|forame magno=Forame magno|plexo braquial=Plexo braquial|ciatico=isquiático|patela=Patela|ulna=Ulna|solo=Sóleo|colo=Colo|verme=Verme|bolsa subacromial=Bolsa subacromial
bicpes=Bíceps|femru=Fêmur|umreo=Úmero|ulan=Ulna|rmi=Rim|tibai=Tíbia|escpaula=Escápula|nevro mediano=Nervo mediano|arteira femoral=Artéria femoral|costlea=ostela|delotide=Deltoide|cerbeelo=Cerebelo|aotra=Aorta'''
VAI = {'Bolsa subacromial': 'Bursite', 'Verme': 'Vérmis', 'Túnica dartos': 'Dartos', 'Ligamentos cardinais': 'Cervical (cardinal', 'Ligamento coronário': 'Ligamentos coronário', 'Fundo gástrico': 'Fundo', 'Nervos esplâncnicos pélvicos': 'Nervos esplâncnicos pélvicos', 'Glândula tireoide': 'Tireoide', 'Polpa branca': 'Polpa vermelha filtra', 'Seio petroso superior': 'Petroso superior'}
# o trecho que o leitor acendeu, e se está na tela
ACESO = '''() => { const r = document.querySelector('.gushadow')?.shadowRoot; if (!r) return null; const a = r.getAnimations().map(a => a.effect.target).filter(Boolean)[0]; if (!a) return null; const b = a.getBoundingClientRect(); return { t: a.textContent.replace(/\\s+/g, ' ').trim().slice(0, 80), v: b.top >= 0 && b.top < innerHeight * .75 }; }'''
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); er = []
        def pag(w, h, t='light'):
            c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1000, color_scheme=t, service_workers='block'); p = c.new_page(); p.on('pageerror', lambda e: er.append(str(e)[:200])); return p
        p = pag(1280, 720); p.goto(f'http://localhost:{PT}/manifest.json')
        for x in PRIM.replace('\n', '|').split('|'):
            q, n = x.split('='); r = p.evaluate("async q => { const m = await import('/js/busca.js'); return m.procura(await m.indice(), q).slice(0, 3).map(h => h.n); }", q); ok(f'busca "{q}"', bool(r) and n in r[0], r[:2])
        p.context.close()
        for w, h, t in [(390, 844, 'light'), (820, 1180, 'dark'), (1280, 720, 'dark'), (1440, 900, 'light')]:
            p = pag(w, h, t); p.goto(f'http://localhost:{PT}/#teoria'); p.wait_for_timeout(2500)
            for n, e in VAI.items():
                p.evaluate("document.querySelector('#busBtn').click()"); p.wait_for_selector('#gq', state='visible'); p.fill('#gq', n); p.wait_for_function("n => document.querySelector('#r0 b')?.textContent === n", arg=n, timeout=8000); p.evaluate("document.querySelector('.gushadow')?.shadowRoot.getAnimations().forEach(a => a.cancel())"); p.keyboard.press('Enter')
                try: p.wait_for_function(ACESO, timeout=9000)
                except Exception: pass
                p.wait_for_timeout(500); d = p.evaluate(ACESO); ok(f'{w}px {n}', bool(d) and e in d['t'] and d['v'], d)
            p.context.close()
        for k, e in {'rim': 'Rins', 'obliquo-externo': 'oblíquo externo'}.items():
            p = pag(1280, 720); p.goto(f'http://localhost:{PT}/#atlas-{k}')
            try: p.wait_for_selector('.est-f a:has-text("Ler no resumo")', timeout=60000); p.evaluate("document.querySelector('.est-f a[href^=\"#teoria\"]').click()"); p.wait_for_function(ACESO, timeout=20000)
            except Exception as x: print(str(x)[:150])
            p.wait_for_timeout(500); d = p.evaluate(ACESO); ok(f'Atlas {k}: Ler no resumo', bool(d) and e in d['t'] and d['v'], d); p.context.close()
        ok('sem erros', not er, er); b.close()
finally: srv and srv.terminate()
print('tudo certo' if not ruim else f'{ruim} falhas'); sys.exit(bool(ruim))
