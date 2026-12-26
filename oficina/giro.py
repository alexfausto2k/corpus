"""Modelos 3D leves de Praticar (js/giro.js): m (corpo em músculos), o (esqueleto), v (vísceras) e n (encéfalo). Cada peça mantém a sua identidade, e a tela acende,
esconde e nomeia qualquer uma sem baixar outro modelo. Joga fora o que nunca aparece no giro, reduz os triângulos e grava atlas/giro/<id>.txt e data/giro.json:
{id: {src, tam (letras do .txt), p: [{k, n, g, l (lado), t (triângulos), v (vértices), oc (1 = só aparece se a cena pedir), y0, pt, a, cx}]}}, com as peças de baixo para cima.
Uso: python3 oficina/giro.py [m o v n]. O formato do .txt está em empacota()."""
import sys, os, json, struct, base64, time, subprocess, re, numpy as np, fast_simplification
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vitrine import ler, limpa, MAN, R, VIS, C as VC
VIS = VIS.replace("'three'", "'/vendor/three/three.module.min.js'")
MU = {m['id']: m for m in json.load(open(f'{R}/data/muscles.json'))['m']}; ST = json.load(open(f'{R}/data/structures.json'))['s']
MSO = 'clavicula escapula umero radio ulna carpo metacarpais falanges-mao'.split(); MIO = 'femur patela tibia fibula talus calcaneo tarso metatarsais falanges-pe'.split(); TRO = 'vertebras-cervicais vertebras-toracicas vertebras-lombares costelas esterno cartilagem-costal sacro coccix osso-do-quadril atlas axis'.split()
def grupo(m):
    k = m['k']
    if m['s'] == 'mus': return MU[k]['g'] if k in MU else ''
    if m['s'] == 'esq': return 'ms' if k in MSO else 'mi' if k in MIO else 'tr' if k in TRO else 'cr'
    return ''
FUNDOS = {'diafragma', 'levantador-do-anus', 'pterigoideo-lateral', 'pterigoideo-medial'}
def tipsify(F, nv, k=16):
    """Ordem dos triângulos que reaproveita os vértices já calculados pela placa de vídeo (Sander, Nehab e Barczak, 2007)."""
    adj = [[] for _ in range(nv)]; F = np.asarray(F).tolist()
    for t, f in enumerate(F):
        for a in f: adj[a].append(t)
    viva = [len(a) for a in adj]; tc = [0] * nv; s = k + 1; pilha = []; em = [False] * len(F); out = []; f = cur = 0
    while f >= 0:
        N = []
        for t in adj[f]:
            if em[t]: continue
            em[t] = True; out.append(F[t])
            for a in F[t]:
                pilha.append(a); N.append(a); viva[a] -= 1
                if s - tc[a] > k: tc[a] = s; s += 1
        f = m = -1
        for a in N:
            if viva[a] > 0:
                p = s - tc[a] if s - tc[a] + 2 * viva[a] <= k else 0
                if p > m: m, f = p, a
        while f < 0 and pilha:
            d = pilha.pop(); f = d if viva[d] > 0 else -1
        if f < 0:
            while cur < nv and viva[cur] <= 0: cur += 1
            f = cur if cur < nv else -1
    return np.array(out)
MEIO = 32767  # posições em 15 bits (0,05 mm no corpo inteiro): menos que um pixel em qualquer enquadramento
def empacota(i, meta, PV, PF, O):
    """Grava o modelo: 4 float32 (canto x y z e maior lado, em mm); posições de todos os vértices, como diferença para o vértice anterior (zigue-zague),
    em seis planos de bytes (x y z baixos, x y z altos); e um byte por índice: 0 é um vértice novo, n é o n-ésimo antes dele (255 = ver a lista de uint16 no fim).
    Assim o servidor comprime o arquivo para a metade e a tela lê tudo numa passada. Lido por malhas() em js/giro.js."""
    A = np.concatenate(PV); mn, ex = A.min(0), float(np.ptp(A, 0).max()); X, C, ant = [], [], np.zeros((1, 3), int); M = []
    for j in sorted(range(len(meta)), key=lambda j: (meta[j]['cx'][1] + meta[j]['cx'][4]) / 2):
        V, F = PV[j], tipsify(PF[j], len(PV[j])); u, p = np.unique(F, return_index=True); o = u[np.argsort(p)]; m = np.full(len(V), -1); m[o] = np.arange(len(o))
        q = np.round((V[o] - mn) / ex * MEIO).astype(int); d = np.diff(q, axis=0, prepend=ant); ant = q[-1:]; X.append((d << 1) ^ (d >> 31)); h = 0; M.append({**meta[j], 'v': len(o), 't': len(F)})
        for a in m[F].ravel().tolist(): C.append(h - a); h += a == h
        assert h == len(o) < 65536
    X, C = np.concatenate(X), np.array(C); buf = struct.pack('<4f', *mn, ex) + (X & 255).T.astype('u1').tobytes() + (X >> 8).T.astype('u1').tobytes() + np.minimum(C, 255).astype('u1').tobytes() + C[C >= 255].astype('<u2').tobytes()
    t = base64.b64encode(buf).decode(); open(f'{R}/atlas/giro/{i}.txt', 'w').write(t); O[i] = dict(src=f'atlas/giro/{i}.txt', tam=len(t), p=M); return len(t)
vis = lambda *ks: (lambda m: m['k'] in ks)
# modelo: quais malhas, quais ficam ocultas até a cena pedir, conjuntos cuja superfície precisa existir, total de triângulos
MOD = {
 'm': dict(f=lambda m: m['s'] in ('esq', 'mus', 'art') and m['k'] not in FUNDOS, oc=lambda m: m['k'] == 'platisma', cenas=[lambda m: m['k'] != 'platisma', lambda m: True], faces=112000),
 'o': dict(f=lambda m: m['s'] in ('esq', 'art') or m['k'] in FUNDOS or m['k'] == 'bulbo-do-olho', oc=lambda m: m['k'] in FUNDOS or m['k'] == 'bulbo-do-olho', cenas=[lambda m: m['s'] in ('esq', 'art'), lambda m: True, lambda m: m['k'] in FUNDOS], faces=92000),
 'v': dict(f=lambda m: m['s'] in ('dig', 'car', 'end', 'uri', 'gen', 'res', 'lin') and m['k'] not in ('nariz', 'boca', 'dentes', 'hipofise', 'timo'), oc=lambda m: True, faces=76000,
           cenas=[vis('coracao', 'aorta', 'arterias-coronarias', 'veia-cava-superior', 'arterias-pulmonares', 'veias-cardiacas'), vis('traqueia', 'bronquios', 'pulmao', 'cartilagem-tireoidea'), vis('traqueia', 'bronquios'), vis('esofago', 'estomago', 'figado', 'duodeno', 'pancreas', 'colo', 'vesicula-biliar', 'baco'), vis('estomago', 'baco', 'pancreas', 'duodeno'), vis('rim', 'ureter', 'bexiga', 'aorta', 'iliaca-comum', 'arteria-renal', 'veia-cava-inferior', 'veia-renal', 'suprarrenal'), vis('prostata', 'bexiga', 'glandula-seminal', 'ducto-deferente', 'testiculo', 'epididimo', 'penis', 'uretra')]),
 'n': dict(f=lambda m: m['s'] == 'ner' and m['k'] not in ('medula-espinal', 'substancia-branca', 'plexo-corioide'), oc=lambda m: False, cenas=[lambda m: True, vis('bulbo', 'ponte', 'mesencefalo', 'cerebelo'), vis('bulbo', 'ponte', 'mesencefalo')], faces=84000),
}
def main():
    ids = sys.argv[1:] or list(MOD); os.makedirs(f'{R}/atlas/giro', exist_ok=True); TUDO = [x for g in MAN for x in ler(g)]; fj = f'{R}/data/giro.json'; O = json.load(open(fj)) if os.path.exists(fj) else {}
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8790'], cwd=R, stdout=-3, stderr=-3); time.sleep(1)
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_context(viewport={'width': 1000, 'height': 1000}, service_workers='block').new_page()
        g.goto('http://localhost:8790/#configuracoes'); g.wait_for_timeout(800)
        for i in ids:
            M = MOD[i]; L = [x for x in TUDO if M['f'](x[0])]; P = np.concatenate([V[I] for _, V, I in L]); dono = np.concatenate([np.full(len(I), j) for j, (_, _, I) in enumerate(L)]); ve = np.zeros(len(P), bool)
            for q in M['cenas']:
                js = [j for j, x in enumerate(L) if q(x[0])]; ix = np.flatnonzero(np.isin(dono, js)); T = P[ix]; lo, hi = T.reshape(-1, 3).min(0), T.reshape(-1, 3).max(0); alt = hi[1] - lo[1]
                for y in np.arange(lo[1] + min(alt, 420) / 2, max(hi[1] - min(alt, 420) / 2, lo[1] + min(alt, 420) / 2) + 1, 400) if alt > 700 else [(lo[1] + hi[1]) / 2]:  # corpo alto: em faixas, para os músculos finos também contarem
                    ce = [float((lo[0] + hi[0]) / 2), float(y), float((lo[2] + hi[2]) / 2)]; r = float(max(hi - lo) / 2 * 1.05) if alt <= 700 else float(max(hi[0] - lo[0], 440) / 2 * 1.05)
                    T.astype('<f4').tofile(f'{R}/__tri.bin'); v = np.frombuffer(g.evaluate(VIS, dict(n=len(T), c=ce, r=r)).encode(), np.uint8) == 49; os.remove(f'{R}/__tri.bin'); ve[ix[v]] = True
            tot = ve.sum(); PV, PF, meta = [], [], []
            for j, (m, V, I) in enumerate(L):
                q = ve[dono == j]
                if q.sum() < 12: continue
                T = V[I][q]; Vv, Ff = limpa(T.reshape(-1, 3), np.arange(len(T) * 3).reshape(-1, 3)); alvo = max(60, int(M['faces'] * len(T) / tot))
                if len(Ff) > alvo: Vv, Ff = fast_simplification.simplify(Vv.astype(np.float32), Ff.astype(np.int32), target_reduction=max(0, 1 - alvo / len(Ff)), agg=4); Vv, Ff = limpa(np.asarray(Vv, float), np.asarray(Ff, np.int64))
                if not len(Ff): continue
                a, bb, c = T[:, 0], T[:, 1], T[:, 2]; N = np.cross(bb - a, c - a); d = N.sum(0)[[0, 2]]; S = T.reshape(-1, 3); mc = S.mean(0); area = float(np.linalg.norm(N, axis=1).sum() / 2)
                if np.hypot(*d) < area * .25: d = mc[[0, 2]] - [0, 90] if abs(mc[0]) > 25 else np.array([0, 1.])  # peça que se vê em volta toda: o lado de fora do corpo
                y0 = float(np.degrees(np.arctan2(d[0], d[1]))); dr = np.array([np.sin(np.radians(y0)), 0, np.cos(np.radians(y0))]); rx = np.array([dr[2], 0, -dr[0]]); of = np.hypot((S - mc) @ rx, S[:, 1] - mc[1]); px = S[of <= np.percentile(of, 10)]; pt = px[np.argmax(px @ dr)]
                k = m['k']; nome = (ST.get(k) or {}).get('n') or (MU.get(k) or {}).get('n') or m['n']; nome = re.sub(r'^M(úsculo|\.) ', '', nome); nome = nome[0].upper() + nome[1:]; lo, hi = S.min(0), S.max(0)
                x = dict(k=k, n=nome, g=grupo(m), l=m.get('side') or '', o=int(m['s'] in ('esq', 'art')), t=len(Ff), v=len(Vv), y0=round(y0), pt=[round(float(z)) for z in pt], a=round(area / 100), cx=[round(float(z)) for z in (*lo, *hi)])
                if M['oc'](m): x['oc'] = 1
                meta.append(x); PV.append(Vv); PF.append(Ff)
            tam = empacota(i, meta, PV, PF, O)
            print(i, 'peças', len(L), '→', len(meta), 'faces', len(P), 'visíveis', int(tot), 'finais', sum(x['t'] for x in meta), tam // 1024, 'KB', 'sumiram', sorted({m['k'] for m, _, _ in L} - {x['k'] for x in meta}), flush=True)
        b.close()
    srv.terminate(); json.dump(O, open(fj, 'w'), ensure_ascii=False, separators=(',', ':')); print(os.path.getsize(fj) // 1024, 'KB meta')
if __name__ == '__main__': main()
