"""Fotografa o Corpus em rotas principais: computador (1440x900) e celular (390x844), claro e escuro."""
import subprocess, time, sys
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/ux/shots'
srv = subprocess.Popen(['python3','-m','http.server','8790'], cwd='/home/claude/corpus', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
R = [('inicio',2500,True),('teoria',2500,True),('teoria-diencefalo-telencefalo',3000,True),('laboratorio',2500,True),('laboratorio-n_rim_fascia',3000,False),
     ('atlas',9000,False),('atlas-encefalo',16000,False),('flashcards',2500,True),('simulados',2500,True),('progresso',2500,True),('biblioteca',2500,True),('configuracoes',2000,True)]
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for dev, vp, mob in [('desk', {'width':1440,'height':900}, False), ('mob', {'width':390,'height':844}, True)]:
        for theme in (['light','dark'] if dev=='desk' else ['light','dark']):
            ctx = b.new_context(viewport=vp, is_mobile=mob, has_touch=mob, device_scale_factor=1, color_scheme=theme)
            for r, w, full in R:
                if theme == 'dark' and r not in ('inicio','teoria-diencefalo-telencefalo','laboratorio-n_rim_fascia','atlas-encefalo','flashcards','simulados'): continue
                pg = ctx.new_page(); pg.on('pageerror', lambda e, r=r: errs.append(r+': '+str(e)))
                pg.goto(f'http://localhost:8790/index.html#{r}'); pg.wait_for_timeout(w)
                pg.screenshot(path=f'{OUT}/{dev}_{theme}_{r}.png', full_page=full and dev=='mob' or (full and dev=='desk'))
                pg.close()
            # flashcards: abrir um baralho para estudar
            pg = ctx.new_page(); pg.goto('http://localhost:8790/index.html#flashcards'); pg.wait_for_timeout(2500)
            try:
                pg.locator('[data-deck], .deck button, button:has-text("Estudar")').first.click(timeout=3000); pg.wait_for_timeout(1500)
                pg.screenshot(path=f'{OUT}/{dev}_{theme}_flashcards-estudo.png')
            except Exception as e: errs.append('deck: '+str(e)[:80])
            pg.close(); ctx.close()
    b.close()
srv.terminate(); print('erros', errs[:6])
