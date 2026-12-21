"""Processa os cartões com foto do baralho (extraídos em /home/claude/cad, fora do repositório): corta o texto em inglês, apaga o rótulo da
resposta e traduz pergunta e resposta com nomes.py.
Uso: python3 oficina/cadaver/fotos.py abertas            -> fotos de licença aberta (UBC CC BY-NC-SA, WikiDoc CC BY-SA), dentro do site
     python3 oficina/cadaver/fotos.py bluelink <pasta>   -> peças da BlueLink (Univ. of Michigan), FORA do repositório até o aviso aos autores.
Regras da BlueLink: uso educacional e não comercial, com crédito e aviso aos autores, e sem IA generativa sem permissão: as imagens são tratadas só por este script."""
import json, os, sys, re, hashlib, numpy as np
from PIL import Image
A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, A); from nomes import *
R = os.path.dirname(os.path.dirname(A)); CAD = '/home/claude/cad'
MU = {m['id']: m for m in json.load(open(f'{R}/data/muscles.json'))['m']}
D = json.load(open(f'{CAD}/sel.json')); H = [x['h'] for x in json.load(open(f'{CAD}/ocr.json'))]
REG = {'Head and Neck': 'cab', 'Thorax': 'tor', 'Abdomen': 'abd', 'Pelvis and Perineum': 'pel', 'Upper Limb': 'ms', 'Back and Spinal Cord': 'ms'}
SUB = {'Orbit': 'Órbita', 'Neck': 'Pescoço', 'Brain': 'Encéfalo', 'Oral Cavity': 'Cavidade oral', 'Pharynx and Nasal Cavity': 'Faringe e cavidade nasal', 'Infratemporal Fossa': 'Fossa infratemporal', 'Cranial Nerves and Cerebral Vasculature': 'Nervos cranianos', 'Heart and Great Vessels': 'Coração e grandes vasos', 'Celiac Trunk and Organs Supplied': 'Tronco celíaco', 'Mesenteric Vessels and Organs Supplied': 'Vasos mesentéricos', 'Anterior Abdominal Wall': 'Parede anterior do abdome', 'Posterior Abdominal Wall': 'Parede posterior do abdome', 'Perineum: Anal and Urogenital Triangles': 'Períneo', 'Pelvic Diaphragm, Nerves, and Vessels': 'Diafragma da pelve, nervos e vasos', 'Pelvic Cavity and Viscera': 'Vísceras pélvicas', 'Shoulder Joint, Scapular Muscles, and Posterior Arm': 'Ombro e escápula', 'Anterior Thorax, Axilla, and Anterior Arm': 'Axila e braço', 'Wrist Joint and Hand': 'Punho e mão', 'Back': 'Dorso'}
SYS = {'Head and Neck': 'topografica', 'Thorax': 'cardiovascular', 'Abdomen': 'digestorio', 'Pelvis and Perineum': 'topografica', 'Upper Limb': 'topografica', 'Back and Spinal Cord': 'topografica'}

def texto(i, c):
    """(pergunta, resposta, observação) em português; None se o cartão do baralho não é aproveitável."""
    h = c['n'].split(';')[0].strip(); q = (c['qt'] or ['Identification'])[0]; n = NOME[h]; hd = H[i]
    if c['n'].startswith('External anal') and 'origin and insertion' in hd: q = 'Attachments'
    if q == 'Identification':
        return ('Que dominância coronária este coração mostra?' if h == 'Right dominancy' else 'Qual estrutura está apontada?', n, '')
    if q == 'Other': f, b = OUTRO[c['n']]; return f, b, 'Estrutura: ' + n
    if q in ('Actions', 'Attachments', 'Innervations') and h in MUS:
        m = MU[MUS[h]]
        if q == 'Actions': return 'Qual é a ação do músculo apontado?', m['a'], 'Estrutura: ' + n
        if q == 'Attachments': return 'Onde se fixa o músculo apontado?', f"Origem: {m['o']}" + (f"\nInserção: {m['i']}" if m.get('i') else ''), 'Estrutura: ' + n
        return 'Qual é a inervação da estrutura apontada?', m['nv'] + (f" ({m['rz']})" if m.get('rz') and m['rz'] not in m['nv'] and 'NC' not in m['rz'] else ''), 'Estrutura: ' + n
    if q in ('Actions', 'Attachments', 'Innervations') and h in FIX:
        a, b, d = FIX[h]; r = {'Actions': d, 'Attachments': a, 'Innervations': b}[q]
        return ({'Actions': 'Qual é a ação do músculo apontado?', 'Attachments': 'Onde se fixa o músculo apontado?', 'Innervations': 'Qual é a inervação da estrutura apontada?'}[q], r, 'Estrutura: ' + n) if r else None
    if q == 'Innervations':
        if 'tongue' in h:
            gosto = 'taste' in hd; corpo = h.startswith('Body')
            return 'Que nervo leva ' + ('o gosto' if gosto else 'a sensibilidade geral') + ' da região apontada?', ('Corda do tímpano (NC VII)' if gosto else 'Nervo lingual (NC V3)') if corpo else 'Nervo glossofaríngeo (NC IX)', 'Estrutura: ' + n
        if h == 'Lacrimal gland': return 'Qual é a inervação sensitiva da estrutura apontada?', 'Nervo lacrimal (NC V1)', 'Estrutura: ' + n
        if h in VIS and 'preganglionic' in hd: return 'De onde vêm as fibras pré-ganglionares parassimpáticas (aumentam o peristaltismo) da região apontada?', VIS[h], 'Estrutura: ' + n
        return None
    if q == 'Embryology':
        if h == 'Thyroid gland': return 'De onde vêm as células C (parafoliculares) da glândula apontada?', '4ª bolsa faríngea (corpo ultimofaríngeo)', 'Estrutura: ' + n
        return ('Qual é a origem embriológica da estrutura apontada?', EMB[h], 'Estrutura: ' + n) if h in EMB else None
    if q == 'Foramina': return 'Por onde passa a estrutura apontada?', FORA[h], 'Estrutura: ' + n
    if q == 'FunctionalComponents': return 'Que tipo de fibra tem o nervo apontado?', COMP[h], 'Estrutura: ' + n

def limpa(fq, fa):
    """Corta cabeçalho e rodapé e devolve pergunta e resposta sem o rótulo em inglês."""
    Q = np.asarray(Image.open(fq).convert('RGB')).astype(int); A_ = np.asarray(Image.open(fa).convert('RGB')).astype(int); h, w = Q.shape[:2]
    y0, y1, yl = int(.09 * h), int(.915 * h), int(.825 * h) - int(.09 * h); Q, A_ = Q[y0:y1].copy(), A_[y0:y1].copy(); A_[yl:] = Q[yl:];  # a legenda em inglês só existe na resposta
    bg = np.median(np.concatenate([Q[:, :12].reshape(-1, 3), Q[:, -12:].reshape(-1, 3)]), axis=0)
    ic = (slice(0, int(.17 * h) - y0), slice(int(.87 * w), w)); Q[ic] = bg; A_[ic] = bg
    tinta = np.abs(Q - bg).max(2) > 26
    col = tinta.mean(0) > .06; idx = np.flatnonzero(col)
    if not len(idx): return None
    # maior faixa contínua de colunas com foto
    br = np.split(idx, np.flatnonzero(np.diff(idx) > 14) + 1); br = [b for b in br if len(b) > 40]
    if not br: return None
    x0, x1 = min(b[0] for b in br), max(b[-1] for b in br)
    # fora da foto, a resposta fica igual à pergunta (some o rótulo, fica a linha-guia)
    A2 = A_.copy(); A2[:, :max(0, x0 - 2)] = Q[:, :max(0, x0 - 2)]; A2[:, x1 + 3:] = Q[:, x1 + 3:]
    lin = np.flatnonzero(tinta[:, x0:x1 + 1].mean(1) > .02); fl = np.split(lin, np.flatnonzero(np.diff(lin) > 10) + 1); fim = max(fl, key=len)[-1]
    leg = int(tinta[fim + 10:].sum()); tinta[fim + 1:] = False  # corta o que sobrar abaixo da foto
    ys, xs = np.nonzero(tinta); m = 14
    a, b, c, d = max(0, ys.min() - m), min(ys.max() + m, fim + 9), max(0, xs.min() - m), xs.max() + m
    resto = (np.abs(A2 - Q).max(2) > 40)
    borda = bool(fim > y1 - y0 - 4)  # foto encostada no corte de baixo
    return Q[a:b, c:d].astype('uint8'), A2[a:b, c:d].astype('uint8'), dict(x=(int(x0), int(x1)), mud=float(resto.mean()), borda=borda, leg=leg, fim=int(fim), n=len(fl))

def main():
    alvo = sys.argv[1]; aberto = alvo == 'abertas'
    base = f'{R}/img/cadaver/fotos' if aberto else sys.argv[2] + '/img/cadaver/bl'; pre = 'img/cadaver/fotos/' if aberto else 'img/cadaver/bl/'
    os.makedirs(base, exist_ok=True); out = []; av = dict(sem_texto=[], sem_foto=[], borda=0, sem_destaque=0); vistos = {}
    def grava(im):
        k = hashlib.sha1(im.tobytes()).hexdigest()[:12]
        if k not in vistos: p = Image.fromarray(im); p.thumbnail((900, 700), Image.LANCZOS); p.save(f'{base}/{k}.webp', 'WEBP', quality=64, method=5); vistos[k] = 1
        return pre + k + '.webp'
    for i, c in enumerate(D):
        lic = 'ubc' if 'British Columbia' in c['src'] else 'wikidoc' if 'WikiDoc' in c['src'] else 'bluelink'
        if aberto != (lic != 'bluelink'): continue
        t = texto(i, c)
        if not t: av['sem_texto'].append(c['n']); continue
        w = lambda f: f"{CAD}/w/{os.path.splitext(f)[0]}.webp"; r = limpa(w(c['q'][0]), w(c['a'][0]))
        if not r: av['sem_foto'].append(c['n']); continue
        Q, A2, inf = r; av['borda'] += inf['borda']; av['legenda'] = av.get('legenda', 0) + (inf['leg'] > 60); av['sem_destaque'] += inf['mud'] < .0002
        _, top, sub = c['deck'].split('::'); h = c['n'].split(';')[0].strip()
        out.append(dict(id=f"cv:{c['id']}", dk='fotos' if aberto else 'bl-' + REG[top], g=SUB[sub] if lic != 'wikidoc' else 'Angiografia coronária esquerda', sys='nervoso' if sub == 'Brain' else SYS[top], n=NOME[h], f=t[0], b=t[1], x=t[2], img=grava(Q), img2=grava(A2), cr=lic))
    dest = f'{A}/fotos_abertas.json' if aberto else sys.argv[2] + '/data/cadaver_bl.json'
    if not aberto: os.makedirs(sys.argv[2] + '/data', exist_ok=True)
    json.dump(out if aberto else dict(cards=out), open(dest, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'cartões;', len(vistos), 'imagens;', {k: (v if isinstance(v, int) else (len(v), v[:12])) for k, v in av.items()})
if __name__ == '__main__': main()
