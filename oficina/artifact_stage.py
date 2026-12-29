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
# aba Cadáver: ~700 imagens viram poucos pacotes JSON {chave: data URI}; o cartão aponta para "pk:<pacote>:<chave>"
cv = json.load(open(f'{R}/data/cadaver.json'))
for f in cv['pacotes']: cv['cards'] += json.load(open(f'{R}/{f}'))['cards']
cv['pacotes'] = []
# pacotes pequenos e por assunto: os renders na ordem das fichas (músculos por região, acidentes, vísceras, SN), reduzidos a 640 px; as fotos à parte
import io
from PIL import Image
NR, NF = 9, 8; onde = {}; J = lambda f: json.load(open(f'{R}/data/{f}')); pcs = J('pecas.json'); ordem = [x[k] for g in pcs.values() for x in g.values() for k in ('img', 'ap') if x.get(k)]
todas = list(dict.fromkeys(ordem + [c[k] for c in cv['cards'] for k in ('img', 'img2') if c.get(k)]))
def bytes_de(p):
    if '/atlas/' not in p: return open(f'{R}/{p}', 'rb').read()
    b = io.BytesIO(); im = Image.open(f'{R}/{p}'); im.resize((640, round(640 * im.height / im.width)), Image.LANCZOS).save(b, 'WEBP', quality=76, method=5); return b.getvalue()
pk = {}
for base, n, L in (('cadaver-img', NR, [p for p in todas if '/atlas/' in p]), ('cadaver-foto', NF, [p for p in todas if '/atlas/' not in p])):
    D = {p: bytes_de(p) for p in L}; tot = sum(map(len, D.values())); ac = 0
    for p in L: j = min(n - 1, ac * n // tot); ac += len(D[p]); f = f'data/{base}{j}.json'; k = os.path.basename(p)[:-5]; pk.setdefault(f, {})[k] = 'data:image/webp;base64,' + base64.b64encode(D[p]).decode(); onde[p] = f'pk:{f}:{k}'
for c in cv['cards']:
    for k in ('img', 'img2'):
        if c.get(k): c[k] = onde[c[k]]
for nome, o in [('data/cadaver.json', cv), *pk.items()]:
    json.dump(o, open(f'{OUT}/{nome}', 'w'), ensure_ascii=False, separators=(',', ':')); files.append({'as': nome, 'path': f'{OUT}/{nome}'})
# peças ligadas às fichas (data/pecas.json) e o corpo que acende (data/corpo.json)
pc = json.load(open(f'{R}/data/pecas.json'))
for g in pc.values():
    for x in g.values():
        for k in ('img', 'ap'):
            if x.get(k): x[k] = onde[x[k]]
json.dump(pc, open(f'{OUT}/data/pecas.json', 'w'), ensure_ascii=False, separators=(',', ':')); files.append({'as': 'data/pecas.json', 'path': f'{OUT}/data/pecas.json'})
cp = json.load(open(f'{R}/data/corpo.json'))
for f in [*cp['base'].values(), *(l for t in ('m', 'o') for g in cp[t].values() for l in g.values())]: f['img'] = 'data:image/webp;base64,' + base64.b64encode(open(f"{R}/{f['img']}", 'rb').read()).decode()
json.dump(cp, open(f'{OUT}/data/corpo.json', 'w'), ensure_ascii=False, separators=(',', ':')); files.append({'as': 'data/corpo.json', 'path': f'{OUT}/data/corpo.json'})
# figuras da interface (img/fig): embutidas no próprio JSON
fg = json.load(open(f'{R}/data/figuras.json'))
for f in [x for k, x in fg.items() if k != '_vitrine'] + list(fg['_vitrine'].values()): f['img'] = 'data:image/webp;base64,' + base64.b64encode(open(f"{R}/{f['img']}", 'rb').read()).decode()
json.dump(fg, open(f'{OUT}/data/figuras.json', 'w'), ensure_ascii=False, separators=(',', ':')); files.append({'as': 'data/figuras.json', 'path': f'{OUT}/data/figuras.json'})
# fotos do tronco (img/tronco): embutidas no JSON, para caberem os arquivos do Guia
def tr(o):
    if isinstance(o, dict): return {k: tr(v) for k, v in o.items()}
    if isinstance(o, list): return [tr(v) for v in o]
    return 'data:image/webp;base64,' + base64.b64encode(open(f'{R}/{o}', 'rb').read()).decode() if isinstance(o, str) and o.startswith('img/tronco/') else o
json.dump(tr(json.load(open(f'{R}/data/lab_tronco.json'))), open(f'{OUT}/data/lab_tronco.json', 'w'), ensure_ascii=False, separators=(',', ':')); files.append({'as': 'data/lab_tronco.json', 'path': f'{OUT}/data/lab_tronco.json'})
# peças 3D do Início: num arquivo só
vt = {i: {'src': open(f"{R}/{x['src']}").read().strip()} for i, x in json.load(open(f'{R}/atlas/vitrine.json')).items()}; os.makedirs(f'{OUT}/atlas', exist_ok=True)
json.dump(vt, open(f'{OUT}/atlas/vitrine.json', 'w'), separators=(',', ':')); files.append({'as': 'atlas/vitrine.json', 'path': f'{OUT}/atlas/vitrine.json'})
# resumos da Teoria: de seis em seis (o módulo aponta com pk:)
MD = json.load(open(f'{R}/data/modules.json')); T = [f for f in files if f['as'].startswith('data/teoria/')]; files = [f for f in files if f not in T]; vai = {}
for i in range(0, len(T), 6):
    n = f'data/teoria/pacote{i // 6}.json'; json.dump({os.path.basename(f['as'])[:-5]: open(f['path'], encoding='utf-8').read() for f in T[i:i + 6]}, open(f'{OUT}/{n}', 'w'), ensure_ascii=False, separators=(',', ':')); files.append({'as': n, 'path': f'{OUT}/{n}'})
    for f in T[i:i + 6]: vai[f['as']] = f"pk:{n}:{os.path.basename(f['as'])[:-5]}"
for m in MD['mods']:
    if m.get('doc') in vai: m['doc'] = vai[m['doc']]
json.dump(MD, open(f'{OUT}/data/modules.json', 'w'), ensure_ascii=False, separators=(',', ':')); files.append({'as': 'data/modules.json', 'path': f'{OUT}/data/modules.json'})
json.dump(files, open(f'{OUT}/files.json', 'w')); print(len(files), 'HTML preparados em', OUT)
