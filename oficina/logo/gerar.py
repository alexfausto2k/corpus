"""Logo do Corpus (coluna em C + sistema nervoso), aprovada em 22/12/2026. Gera os ícones PNG, os SVG e troca a marca no index.html.
Uso: python3 oficina/logo/gerar.py (precisa de shapely e rsvg-convert)."""
import os,re,subprocess,sys,urllib.parse
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D);R=os.path.dirname(os.path.dirname(D))
from marca import logo
from projetos import cab,g # o ícone do app é o rosto do Estribo (28/12/2026); topo do site, aba do navegador e capa continuam com a coluna em C
PRETO,CLARO,CORAL='#1c1b1a','#f4eee3','#ee8f6d'
GRANDE=dict(n=5,ro=34,th0=10.5,cw=6.2,rc=42,th=.75);PEQ=dict(n=4,gap=9,ro=33.5,th0=14,th=.8,cw=8,rc=43,sac=58,bulbo=1.25)
def arte(F,H,k,s):return f'<g transform="translate(50 50) scale({s}) translate(-47.5 -50)">{logo(F,H,**k)}</g>'
def svg(m,bg=None,rx=0):return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'+(f'<rect width="100" height="100" rx="{rx}" fill="{bg}"/>' if bg else '')+m+'</svg>'
S={'icone':svg(g(cab(CLARO,PRETO,CORAL,1),50,50,.40),PRETO,23),'icone-quadrado':svg(g(cab(CLARO,PRETO,CORAL,1),50,50,.38),PRETO),'favicon':svg(arte(CLARO,CORAL,PEQ,.88),PRETO,23),'marca-branca':svg(arte('#fff','#fff',GRANDE,1)),'marca-preta':svg(arte('#1c1b1a','#1c1b1a',GRANDE,1))}
def main():
    for n,s in S.items():open(f'{D}/{n}.svg','w').write(s)
    for z in (180,192,512):subprocess.run(['rsvg-convert',f'{D}/icone-quadrado.svg','-w',str(z),'-o',f'{R}/icone-{z}.png'],check=True)
    h=open(f'{R}/index.html').read()
    m='<span class="lg"><svg viewBox="0 0 100 100" aria-hidden="true">'+arte('currentColor','var(--dot)',PEQ,1.02)+'</svg></span>'
    h=re.sub(r'<span class="lg">.*?</svg></span>',lambda _:m,h,count=1,flags=re.S)
    h=re.sub(r'<link rel="icon"[^>]*>\n','',h)
    h=re.sub(r'<link rel="apple-touch-icon"[^>]*>',lambda _:'<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,'+urllib.parse.quote(S['favicon'],safe=" =:/,.-'()")+'">\n<link rel="apple-touch-icon" href="icone-180.png?v=3">',h)
    open(f'{R}/index.html','w').write(h)
if __name__=='__main__':main()
