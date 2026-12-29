"""Projetos de logo com o Estribo (28/12/2026), só para aprovação. python3 oficina/logo/projetos.py → oficina/logo/estribo/*.svg e folhas PNG em /home/claude."""
import os,sys,base64,subprocess
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
from marca import logo
from formas import P
PT,CL,CO,BE='#1c1b1a','#f7f0e4','#ee8f6d','#f4eee3'
CR='M120 20c-45 0-78 30-78 71 0 22 9 38 25 48 5 3 7 7 7 12v6c0 7 5 12 12 12h68c7 0 12-5 12-12v-6c0-5 2-9 7-12 16-10 25-26 25-48 0-41-33-71-78-71Z'
def L(d,w,c):return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
# cabeça chapada, sem contorno; det 0 = para tamanhos mínimos
def cab(F,B,C,det=1,olho='n',brilho=None):
    # em fundo claro ele continua branco, com contorno (nunca em negativo); os olhos são sempre escuros
    cont=F==PT;F=CL if cont else F;B=PT;C=C and '#ee8f6d';br=brilho or F;o=''
    for x in(88,152):
        k=1 if det else 1.16
        if olho=='f':o+=L(f'M{x-17} 110q17-28 34 0',10,B)
        else:o+=f'<ellipse cx="{x}" cy="101" rx="{18*k}" ry="{22*k}" fill="{B}"/><circle cx="{x-5}" cy="92" r="{7*k}" fill="{br}"/>'
    n=f'<path d="M120 117c-3 0-7.500 6-7.500 9.500s4 3.500 7.500 1c3.500 2.500 7.500 2 7.500-1s-4.500-9.500-7.500-9.500Z" fill="{B}"/>'
    b=L('M98 140q22 15 44 0',6,B)+(L('M109 143.500v7M120 146v7.500M131 143.500v7',4.500,B) if det else '')
    return f'<path d="{CR}" fill="{F}"'+(f' stroke="{PT}" stroke-width="{9 if det else 13}" stroke-linejoin="round"' if cont else '')+f'/>{o}{n if det else ""}{b if det else L("M96 139q24 17 48 0",9,B)}'+(f'<ellipse cx="68" cy="131" rx="8.500" ry="5.500" fill="{C}"/><ellipse cx="172" cy="131" rx="8.500" ry="5.500" fill="{C}"/>' if C else '')
def g(m,x,y,s,r=0):return f'<g transform="translate({x} {y}) rotate({r}) scale({s}) translate(-120 -98)">{m}</g>'
CORA='M0 13C-9 6-14 1-14-6c0-5 3.500-8 7.500-8C-3.500-14-1-12 0-9.500 1-12 3.500-14 6.500-14c4 0 7.500 3 7.500 8C14 1 9 6 0 13Z'
# cada projeto: f(F claro, B fundo, C coral, det) num quadro de 100
def rosto(F,B,C,d):return g(cab(F,B,C,d),50,50,.40 if d else .47)
def espia(F,B,C,d):
    m=''
    for x in(16,84):
        for i in(-1,0,1):m+=f'<rect x="{x+i*7.4-3.3}" y="{80-(2 if i==0 else 0)}" width="6.600" height="24" rx="3.300" fill="{F}"/>'
    return g(cab(F,B,None,d),50,70,.48)+(f'<rect x="0" y="86" width="100" height="14" fill="{B}"/>' if 0 else '')
def noC(F,B,C,d):
    k=dict(n=5,ro=43,th0=8,th=.5,cw=4.4,rc=49.4,sac=46) if d else dict(n=4,gap=8,ro=43,th0=9,th=.5,cw=5.6,rc=50,sac=46)
    return f'<g transform="translate(50 50) scale(.80) translate(-49 -50)">{logo(F,C,**k)}</g>'+g(cab(F,B,None,d),52,51.5,.215 if d else .235)
def coluna(F,B,C,d):
    # a própria coluna em C, com a cabeça dele no alto; o nervo sai da cabeça
    k=dict(n=5,a0=69,a1=262,ro=36,th0=10.5,cw=5,rc=43.5,sac=56) if d else dict(n=4,a0=74,a1=262,gap=9,ro=36,th0=12,cw=6.4,rc=44.5,sac=56,th=.8)
    x,y=P(40,33)
    return f'<g transform="translate(50 52) scale(.86) translate(-50 -50)">{logo(F,C,bulbo=.4,**k)}<g>{g(CR and f"""<path d="{CR}" fill="{B}" stroke="{B}" stroke-width="34" stroke-linejoin="round"/>""",x,y,.235,12)}{g(cab(F,B,None,d),x,y,.235 if d else .26,12)}</g></g>'
def busto(F,B,C,d):
    # cabeça e peito com o coração
    r=''.join(L(f'M120 {y}c-{w} -4-{w+17} 0-{w+20} 11M120 {y}c{w} -4 {w+17} 0 {w+20} 11',11,F) for y,w in((186,16),(207,18)))
    return f'<g transform="translate(50 50) scale(.385) translate(-120 -122)">{L("M120 172V228",13,F)}{r}<g transform="translate(120 203) scale(1.55)"><path d="{CORA}" fill="{C}" stroke="{B}" stroke-width="4.500"/></g>{cab(F,B,None,d)}</g>'
PR=[('rosto','1','Só o rosto',rosto),('espia','2','Espiando',espia),('coluna','3','Coluna em C',coluna),('noc','4','Dentro do C',noC),('busto','5','Com o coração',busto)]
def sv(m,bg=None,rx=0,cl=1,id='a'):return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><clipPath id="{id}"><rect width="100" height="100" rx="{rx}"/></clipPath></defs><g clip-path="url(#{id})">'+(f'<rect width="100" height="100" fill="{bg}"/>' if bg else '')+m+'</g></svg>'
n=[0]
def ic(k,F=CL,B=PT,C=CO,d=1,rx=23):
    n[0]+=1;return sv(dict((a,f) for a,_,_,f in PR)[k](F,B,C,d),B,rx,id=f'c{n[0]}')
# palavra com a cabeça no lugar do "o"
def palavra(h,cor,B,C):return f'<span class="pal" style="font-size:{h}px;color:{cor}">C<svg viewBox="34 12 172 172" style="height:.58em;width:.58em;margin:0 .03em;vertical-align:-.025em">{cab(cor,B,C,0)}</svg>rpus</span>'
if __name__=='__main__':
    for k,_,_,f in PR:
        open(f'{D}/estribo/{k}.svg','w').write(ic(k));open(f'{D}/estribo/{k}-mini.svg','w').write(ic(k,d=0))
    from playwright.sync_api import sync_playwright
    fo=lambda a:base64.b64encode(open(f'{D}/../../fonts/{a}','rb').read()).decode()
    css=f"@font-face{{font-family:F;src:url(data:font/woff2;base64,{fo('Figtree.woff2')});font-weight:300 900}}@font-face{{font-family:S;src:url(data:font/woff2;base64,{fo('SourceSerif4.woff2')});font-weight:200 900}}*{{box-sizing:border-box;margin:0}}body{{font:500 22px F;color:#1c1b1a;background:#fffefb}}svg{{display:block}}.pal{{font-family:S;font-weight:600;letter-spacing:-.03em;white-space:nowrap;line-height:1}}.pal svg{{display:inline-block}}"
    lin=''
    for k,i,nm,_ in PR:
        lin+=f'''<div class="l"><div><b>{i}</b><span>{nm}</span></div><div style="width:270px">{ic(k)}</div><div style="width:150px">{ic(k,PT,BE,'#e4724c')}</div><div style="width:150px">{ic(k,CL,'#e4724c',PT if k!='busto' else PT)}</div><div class="m"><i style="width:96px">{ic(k)}</i><i style="width:48px">{ic(k,d=0)}</i><i style="width:32px">{ic(k,d=0)}</i></div><div class="t"><i style="width:74px">{sv(dict((a,f) for a,_,_,f in PR)[k](PT,'#fffefb','#e4724c',0 if k in('noc','coluna') else 1),id='t'+k)}</i><span class="pal" style="font-size:58px">Corpus</span></div></div>'''
    lin+=f'<div class="l" style="grid-template-columns:230px 1fr 1fr"><div><b>6</b><span>No nome</span></div><div style="padding:34px 0">{palavra(150,PT,"#fffefb","#e4724c")}</div><div style="background:{PT};border-radius:26px;padding:44px 50px;justify-self:end">{palavra(130,CL,PT,CO)}</div></div>'
    folha=f'<style>{css}body{{width:1600px;padding:50px 60px}}.l{{display:grid;grid-template-columns:230px 290px 190px 190px 240px 1fr;align-items:center;padding:34px 0;border-top:1.5px solid #e6dfd0}}.l:first-child{{border:0}}b{{font:600 54px S;display:block;line-height:1}}.l>div:first-child span{{display:block;margin-top:10px;font-weight:600;font-size:24px}}.m,.t{{display:flex;align-items:center;gap:20px}}i{{display:block;flex:none}}.t{{gap:14px;justify-self:end}}</style>{lin}'
    ap=[('Agenda','#e9e2d4'),('Fotos','#d9e0d2'),('Mapas','#d5dee6'),('Música','#ead6d2'),('Notas','#efe6c6'),('Relógio','#dcd8e6'),('Tempo','#cfdfe4')]
    def tela(k):
        q=[f'<div><i style="background:{c}"></i>{a}</div>' for a,c in ap];q.insert(5,f'<div>{ic(k)}Corpus</div>');return f'<div class="ph"><div class="gr">{"".join(q)}</div></div>'
    uso=f'''<style>{css}body{{width:1600px;padding:50px 60px}}.p{{display:grid;grid-template-columns:repeat(5,1fr);gap:26px}}.p>div>b{{font:600 26px F;display:block;margin-bottom:16px}}.ph{{background:linear-gradient(160deg,#efe7d8,#cdbfa9);border-radius:26px;padding:26px 14px}}.gr{{display:grid;grid-template-columns:repeat(4,1fr);gap:18px 10px;font-size:11.5px;text-align:center;font-weight:500}}.gr i,.gr svg{{display:block;width:100%;aspect-ratio:1;border-radius:23%;margin-bottom:6px}}.tp{{margin-top:22px;border:1.5px solid #e6dfd0;border-radius:14px;padding:14px 16px;display:flex;align-items:center;gap:9px;font:600 25px S}}.tp svg{{width:34px}}.ab{{margin-top:16px;background:#e9e4da;border-radius:12px 12px 0 0;padding:9px 9px 0}}.ab p{{background:#fff;border-radius:9px 9px 0 0;padding:9px 12px;display:flex;gap:9px;align-items:center;font-size:15px}}.ab svg{{width:18px}}</style><div class="p">{"".join(f"""<div><b>{i}. {nm}</b>{tela(k)}<div class="tp">{sv(dict((a,f) for a,_,_,f in PR)[k](PT,'#fffefb','#e4724c',0),id='u'+k)}Corpus</div><div class="ab"><p>{ic(k,d=0)}Corpus · Anatomia</p></div></div>""" for k,i,nm,_ in PR)}</div>'''
    with sync_playwright() as pw:
        b=pw.chromium.launch();p=b.new_page(viewport={'width':1600,'height':300},device_scale_factor=1.5)
        for nome,h in(('logo-1-projetos',folha),('logo-2-no-uso',uso)):p.set_content('<!doctype html><meta charset=utf-8>'+h);p.wait_for_timeout(500);p.screenshot(path=f'/home/claude/{nome}.png',full_page=True)
        b.close()
