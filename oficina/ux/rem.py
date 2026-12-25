"""Passa os tamanhos de texto do css/app.css de px para rem, para o app acompanhar o tamanho de letra escolhido no navegador ou no aparelho.
Com a letra padrão (16 px) nada muda. Barra do celular, rótulos sobre figuras e tarjas têm teto, porque o espaço deles é fixo.
Uso: python3 oficina/ux/rem.py (pode rodar de novo; só mexe no que ainda está em px)"""
import os, re
P = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'css', 'app.css')
TETO = ('.mnav', '.cmask', '.pin', '.a3lab', '.csvg', '.cor', '.rb', '.stagecap', '.peca', '.vit', '.brs', '.brand', '.qnav', '.tema', '.a3bar')
rem = lambda n: re.sub(r'^0(?=\.)', '', f'{float(n) / 16:.4f}'.rstrip('0').rstrip('.')) + 'rem'
def regra(m):
    sel, corpo = m.group(1), m.group(2)
    if sel.strip().startswith('@font-face'): return m.group(0)
    fixo = any(t in sel for t in TETO)
    def troca(d):
        return re.sub(r'(?<![\w.-])(\d*\.?\d+)px(?=[/ ,;)}]|$)', lambda n: f'min({rem(n[1])},{float(n[1]) * 1.3:g}px)' if fixo else rem(n[1]), d.group(0))
    corpo = re.sub(r'font-size:(?!min)[^;}]+', troca, corpo)
    corpo = re.sub(r'font:[^;}]+', lambda d: re.sub(r'(clamp\([^)]*\)|\d*\.?\d+px)(?=/| var)', troca, d.group(0), count=1) if 'min(' not in d.group(0) else d.group(0), corpo)
    return sel + '{' + corpo + '}'
if __name__ == '__main__':
    s = open(P).read(); feitos = len(re.findall('rem', s)); s = re.sub(r'([^{}]+)\{([^{}]*)\}', regra, s); open(P, 'w').write(s); print(len(re.findall('rem', s)) - feitos, 'tamanhos em rem')
