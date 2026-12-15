"""O artifact do Claude aceita no máximo 512 arquivos por versão. Para caber, as figuras dos resumos
(img/teoria/** e img/gu/**) vão embutidas como data URI dentro dos próprios HTML (data/teoria/*.html, data/gu/*.html)
SÓ na cópia publicada no artifact; no GitHub elas continuam arquivos separados.
Uso: python3 oficina/artifact_stage.py [saida=/home/claude/stage]  → grava as cópias e imprime a lista de 'as' para publish_files.
Depois publique essas cópias e remova img/teoria/** e img/gu/** do artifact."""
import os, re, sys, base64, json
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/stage'
MIME = {'.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml'}
files = []
for d in ('data/teoria', 'data/gu'):
    for f in sorted(os.listdir(f'{R}/{d}')):
        if not f.endswith('.html'): continue
        s = open(f'{R}/{d}/{f}', encoding='utf-8').read(); n = 0
        def emb(m):
            global n
            p = m.group(2); fp = f'{R}/{p}'
            if not os.path.exists(fp): return m.group(0)
            n += 1
            return m.group(1) + 'data:' + MIME[os.path.splitext(p)[1].lower()] + ';base64,' + base64.b64encode(open(fp, 'rb').read()).decode() + m.group(3)
        s2 = re.sub(r'(src=["\'])(img/(?:teoria|gu)/[^"\']+)(["\'])', emb, s)
        os.makedirs(f'{OUT}/{d}', exist_ok=True); open(f'{OUT}/{d}/{f}', 'w', encoding='utf-8').write(s2)
        files.append(dict(**{'as': f'{d}/{f}', 'path': f'{OUT}/{d}/{f}'}))
json.dump(files, open(f'{OUT}/files.json', 'w')); print(len(files), 'HTML preparados em', OUT)
