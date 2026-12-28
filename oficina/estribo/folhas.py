import base64
from playwright.sync_api import sync_playwright
BI=open('/tmp/bx/bicho.js').read()
U=lambda n:'data:image/jpeg;base64,'+J(n)
def J(n):
    from PIL import Image;import io
    im=Image.open(f'/tmp/bx/{n}.png').convert('RGB');b=io.BytesIO();im.save(b,'JPEG',quality=92);return base64.b64encode(b.getvalue()).decode()
F="""@font-face{font-family:F;src:url(http://127.0.0.1:8521/%s)}"""
ST="body{margin:0;background:#ebe4d6;font-family:Figtree,sans-serif;color:#211c17}.f{padding:64px 60px 70px;width:max-content}.f>h1{font:560 56px/1.05 'Source Serif 4',serif;margin:0;letter-spacing:-.02em}.f>p{font-size:25px;margin:14px 0 44px;color:#544b41;max-width:1200px;line-height:1.4}.r{display:flex;gap:44px;align-items:flex-start}.r figure{margin:0}.t{border-radius:38px;overflow:hidden;box-shadow:0 0 0 9px #211c17,0 30px 60px -20px rgba(60,45,25,.5);display:block;margin:9px}.t img{display:block}figcaption{margin:26px 9px 0;font-size:22px;line-height:1.35;color:#544b41}figcaption b{display:block;color:#211c17;font-size:25px;margin-bottom:4px}"
def fig(n,t,d,w=390,h=844): return f'<figure style="width:{w+18}px"><span class="t"><img src="{U(n)}" width={w} height={h}></span><figcaption><b>{t}</b>{d}</figcaption></figure>'
FO={
'1-estribo-o-bichinho':('Estribo, o mini esqueleto','O nome vem do menor osso do corpo. O coração dele acende quando você estuda no dia.','<div class="r" style="gap:20px;background:#fffefb;border-radius:20px;padding:44px 40px 40px" id="b"></div>'),
'2-ofensiva':('Ofensiva','Cinco cartões acendem o dia. Uma folga por semana protege a sequência, sem compra e sem culpa.','<div class="r">'+fig('of1','No Início','Uma linha discreta com os seus dias')+fig('of2','Meta do dia','Aparece uma vez, ao completar')+fig('of3','Fim do dia chegando','Só ao abrir o app à noite')+fig('of4','Perdeu a sequência','O recorde continua guardado')+fig('of5','Tudo feito','No modo escuro')+'</div>'),
'3-ideias-11-e-12':('Ideias 11 e 12','As duas que você quis ver antes de decidir.','<div class="r">'+fig('es1','11. Espiar no 3D, no celular','Toque no nome e a peça abre por cima. O texto continua ali')+fig('es2','11. No iPad','Vira um painel no canto, sem tapar a leitura',586,844)+fig('at1','12. Ficha do Atlas','Agora com “Treinar” e “Ler no resumo”')+'</div>'),
'4-outras-ideias-dos-designers':('Outras ideias dos designers','','<div class="r">'+fig('ou3','Primeira visita','Os cartões novos saem do que você está vendo')+fig('ou1','Grifar e criar cartão','Segure o texto do resumo')+fig('ou2','Pausa a cada 20 cartões','Com o Estribo lendo junto')+fig('ou4','Nota por gesto','Direita é Bom, esquerda é Errei')+fig('ou5','iPad em pé','A peça cresce e o vazio some',586,844)+'</div>')}
CAP={'oi':'Oi! Dia aceso','festa':'Meta batida','le':'Pausa na leitura','dorme':'Por hoje chega','aflito':'O dia está acabando','desmonta':'Perdeu a sequência'}
with sync_playwright() as pw:
    b=pw.chromium.launch();c=b.new_context(viewport={'width':2400,'height':1200},device_scale_factor=1);p=c.new_page();p.goto('http://127.0.0.1:8521/#biblioteca');p.wait_for_timeout(2500)
    p.evaluate("()=>{document.querySelectorAll('link[rel=stylesheet],style').forEach(s=>{});}")
    ff=p.evaluate("[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch{return[]}}).filter(r=>r.constructor.name=='CSSFontFaceRule').map(r=>r.cssText).join('')")
    for n,(t,d,h) in FO.items():
        p.set_content(f'<base href="http://127.0.0.1:8521/css/"><style>{ff}{ST}</style><div class="f"><h1>{t}</h1><p>{d}</p>{h}</div>')
        if n[0]=='1':
            p.evaluate("([j,C])=>{const s=document.createElement('script');s.textContent=j+';window.bicho=bicho';document.head.append(s);document.querySelector('#b').innerHTML=Object.keys(C).map(k=>`<div style='text-align:center;font-size:24px;font-weight:600'>${bicho(k,250)}<div style='margin-top:14px'>${C[k]}</div></div>`).join('')}",[BI,CAP])
        p.wait_for_timeout(900);p.locator('.f').screenshot(path=f'/home/claude/{n}.png')
    b.close()
