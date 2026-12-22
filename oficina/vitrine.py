"""Peças 3D leves do Início (js/vitrine.js): junta as malhas do atlas de cada cena, joga fora o que nunca aparece no giro,
reduz os triângulos e grava atlas/vitrine/<id>.txt (base64), atlas/vitrine.json {id: {src}} e, em data/figuras.json,
_vitrine {id: {n, k, sis, img, s...}} com a imagem de espera (mesmo enquadramento do 3D). Uso: python3 oficina/vitrine.py [ids]"""
import sys, os, json, struct, base64, io, time, subprocess, numpy as np, fast_simplification, trimesh
from playwright.sync_api import sync_playwright
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAN = json.load(open(f'{R}/atlas/manifest.json'))['groups']
OSSO, GESSO = 0, 1
TOR = lambda m: m['s'] in ('esq', 'mus') and m['c'][1] > 1010 and m['k'] != 'platisma'
CR = {'frontal', 'parietal', 'temporal', 'occipital', 'esfenoide', 'etmoide', 'zigomatico', 'maxila', 'nasal', 'lacrimal', 'mandibula', 'vomer', 'palatino', 'concha-nasal-inferior', 'dente', 'dentes'}
kk = lambda *a: (lambda m: m['k'] in a)
# id: nome, chave, sistema, filtro, lado do coral, centro x/z (None = da caixa), yaw em que a estrutura fica de frente (graus; 0 = anterior, negativo = lado direito do corpo), faces, enquadramento
C = {
 'deltoide': dict(n='Deltoide', sis='muscular', f=TOR, y0=-36, faces=46000, alt=(1130, 1560), larg=430),
 'coracao': dict(n='Artérias coronárias', k='arterias-coronarias', sis='cardiovascular', f=kk('coracao', 'aorta', 'arterias-coronarias', 'veia-cava-superior'), y0=10, faces=42000,
   planos={'aorta': [((0, 0, 78), (0, 0, 1)), ((0, 1282, 0), (0, -1, 0)), ((0, 1185, 0), (0, 1, 0))], 'veia-cava-superior': [((0, 1278, 0), (0, -1, 0))]}),
 'cerebelo': dict(n='Cerebelo', sis='nervoso', f=lambda m: m['s'] == 'ner', y0=-128, faces=52000),
 'mandibula': dict(n='Mandíbula', sis='esqueletico', f=lambda m: m['k'] in CR, y0=-32, faces=40000),
 'rim': dict(n='Rim', sis='urinario', f=kk('rim', 'ureter', 'bexiga', 'aorta', 'iliaca-comum', 'arteria-renal', 'veia-cava-inferior', 'suprarrenal'), y0=-10, faces=30000, alt=(950, 1200)),
 'osso-do-quadril': dict(n='Osso do quadril', sis='esqueletico', f=kk('osso-do-quadril', 'sacro', 'coccix', 'vertebras-lombares', 'femur', 'disco-intervertebral'), so='D', y0=-34, faces=42000, alt=(740, 1090)),
 'traqueia': dict(n='Traqueia', sis='respiratorio', f=kk('traqueia', 'bronquios', 'pulmao', 'cartilagem-tireoidea', 'cartilagem-cricoidea'), y0=-12, faces=40000),
 'estomago': dict(n='Estômago', sis='digestorio', f=kk('esofago', 'estomago', 'figado', 'duodeno', 'pancreas', 'colo', 'vesicula-biliar', 'baco'), y0=24, faces=40000, alt=(945, 1255)),
}
def ler(g):
    b = base64.b64decode(open(f"{R}/{MAN[g]['file']}").read()); n, = struct.unpack_from('<I', b, 4); mn = np.frombuffer(b, '<f4', 3, 8); ex = np.frombuffer(b, '<f4', 3, 20); p = 32; out = []
    for m in MAN[g]['meshes'][:n]:
        nv, ni, w = struct.unpack_from('<IIB', b, p); p += 12; V = np.frombuffer(b, '<u2', nv * 3, p).reshape(-1, 3) / 65535 * ex + mn; p = (p + nv * 6 + 3) & ~3
        I = np.frombuffer(b, '<u4' if w else '<u2', ni, p).reshape(-1, 3).astype(np.int64); p = (p + ni * (4 if w else 2) + 3) & ~3; out.append((m, V, I))
    return out
VIS = """async ({n,c,r}) => { const T = await import('three'); const res = await fetch('/__tri.bin'); const P = new Float32Array(await res.arrayBuffer());
 const W = 1500, rd = new T.WebGLRenderer({ antialias: false }); rd.setSize(W, W, false); rd.outputColorSpace = T.LinearSRGBColorSpace; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3));
 const col = new Uint8Array(n * 9); for (let i = 0; i < n; i++) { const v = i + 1; for (let k = 0; k < 3; k++) { col[i * 9 + k * 3] = v & 255; col[i * 9 + k * 3 + 1] = v >> 8 & 255; col[i * 9 + k * 3 + 2] = v >> 16 & 255; } } g.setAttribute('cor', new T.BufferAttribute(col, 3, true));
 const mat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'attribute vec3 cor; flat varying vec3 c; void main(){ c = cor; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'flat varying vec3 c; void main(){ gl_FragColor = vec4(c,1.); }' });
 const s = new T.Scene(); s.background = new T.Color(0, 0, 0); const me = new T.Mesh(g, mat); me.frustumCulled = false; s.add(me); const cam = new T.OrthographicCamera(-r, r, r, -r, 1, 6 * r); const rt = new T.WebGLRenderTarget(W, W); const buf = new Uint8Array(W * W * 4), vis = new Uint8Array(n);
 for (const pt of [-14, 4, 22]) for (let y = 0; y < 360; y += 15) { const a = y * Math.PI / 180, b = pt * Math.PI / 180; cam.position.set(c[0] + 3 * r * Math.sin(a) * Math.cos(b), c[1] + 3 * r * Math.sin(b), c[2] + 3 * r * Math.cos(a) * Math.cos(b)); cam.lookAt(...c); rd.setRenderTarget(rt); rd.render(s, cam); rd.readRenderTargetPixels(rt, 0, 0, W, W, buf); for (let i = 0; i < buf.length; i += 4) { const v = buf[i] | buf[i + 1] << 8 | buf[i + 2] << 16; if (v) vis[v - 1] = 1; } }
 rd.dispose(); let o = ''; for (let i = 0; i < n; i++) o += vis[i]; return o; }"""
def limpa(V, F):
    # solda vértices iguais e tira os soltos
    Q = np.round(V, 3); u, inv = np.unique(Q, axis=0, return_inverse=True); F = inv.reshape(-1)[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    us, i2 = np.unique(F, return_inverse=True); return u[us], i2.reshape(-1, 3)
def main():
    ids = sys.argv[1:] or list(C); os.makedirs(f'{R}/atlas/vitrine', exist_ok=True); TUDO = [x for g in MAN for x in ler(g)]
    fj, vj = f'{R}/data/figuras.json', f'{R}/atlas/vitrine.json'; O = json.load(open(fj)); M = O.setdefault('_vitrine', {}); VJ = json.load(open(vj)) if os.path.exists(vj) else {}
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8791'], cwd=R, stdout=-3, stderr=-3); time.sleep(1)
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_context(viewport={'width': 1000, 'height': 1000}, service_workers='block').new_page()
        g.goto('http://localhost:8791/#configuracoes'); g.wait_for_timeout(800)
        for i in ids:
            c = C[i]; k = c.get('k', i); L = [x for x in TUDO if c['f'](x[0])]; P = []; lab = []
            for m, V, I in L:
                for o, nn in c.get('planos', {}).get(m['k'], []):  # corta o vaso num plano limpo, como numa peça
                    t = trimesh.intersections.slice_mesh_plane(trimesh.Trimesh(V, I, process=False), nn, o); V, I = np.asarray(t.vertices), np.asarray(t.faces)
                q = 2 if m['k'] == k and (not c.get('so') or m['side'] == c['so']) else OSSO if m['s'] in ('esq', 'art') else GESSO
                P.append(V[I]); lab.append(np.full(len(I), q))
            P = np.concatenate(P); lab = np.concatenate(lab); lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0); ce = (lo + hi) / 2
            if c.get('alt'): ce[1] = sum(c['alt']) / 2
            if i == 'deltoide': ce[0] = 0
            r = float(max(hi - lo) / 2 * 1.05); P.astype('<f4').tofile(f'{R}/__tri.bin'); vis = np.frombuffer(g.evaluate(VIS, dict(n=len(P), c=[float(x) for x in ce], r=r)).encode(), np.uint8) == 49; os.remove(f'{R}/__tri.bin')
            tot = vis.sum(); part = []
            for q in (0, 1, 2):
                T = P[vis & (lab == q)]
                if not len(T): part.append(None); continue
                V, F = limpa(T.reshape(-1, 3), np.arange(len(T) * 3).reshape(-1, 3)); alvo = int(c['faces'] * len(T) / tot * (1.5 if q == 2 else 1))
                if len(F) > alvo: V, F = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=max(0, 1 - alvo / len(F)), agg=4)
                part.append(limpa(np.asarray(V, float), np.asarray(F, np.int64)))
            A = np.concatenate([x[0] for x in part if x]); mn, ex = A.min(0), np.ptp(A, 0) + 1e-6; buf = bytearray(struct.pack('<6f', *mn, *ex)); nf = 0
            for x in part:
                V, F = x if x else (np.zeros((0, 3)), np.zeros((0, 3), int)); w = len(V) > 65535; nf += len(F); buf += struct.pack('<III', len(V), F.size, int(w)) + np.round((V - mn) / ex * 65535).astype('<u2').tobytes(); buf += b'\0' * (-len(buf) % 4); buf += F.astype('<u4' if w else '<u2').tobytes(); buf += b'\0' * (-len(buf) % 4)
            t = base64.b64encode(bytes(buf)).decode(); open(f'{R}/atlas/vitrine/{i}.txt', 'w').write(t); VJ[i] = dict(src=f'atlas/vitrine/{i}.txt')
            S = P[(lab == 2) & vis].reshape(-1, 3); a = np.radians(c['y0']); d = np.array([np.sin(a), 0, np.cos(a)])
            # ponto do rótulo: o da estrutura mais à frente, perto do centro dela, na vista principal
            m0 = S.mean(0); rx = np.array([np.cos(a), 0, -np.sin(a)]); of = np.hypot((S - m0) @ rx, S[:, 1] - m0[1]); prox = S[of < np.percentile(of, 12)]; pt = prox[np.argmax(prox @ d)]
            alt = c.get('alt') or (lo[1], hi[1]); rh = float(np.hypot(P[..., 0] - ce[0], P[..., 2] - ce[2]).max())
            M[i] = dict(n=c['n'], k=k, sis=c['sis'], y0=c['y0'], c=[round(float(x), 1) for x in ce], h=round(float(alt[1] - alt[0]), 1), r=round(c.get('larg', rh * 2) / 2, 1), sangra=bool(c.get('alt')), pt=[round(float(x), 1) for x in pt], img=f'img/fig/v-{i}.webp')
            print(i, 'faces', len(P), 'visíveis', tot, 'finais', nf, len(t) // 1024, 'KB', M[i], flush=True)
        b.close()
    srv.terminate(); json.dump(O, open(fj, 'w'), ensure_ascii=False, separators=(',', ':')); json.dump(VJ, open(vj, 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
