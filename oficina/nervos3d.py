"""Modelos r (nervos do corpo) e h (cabeça: dura-máter, seios, artérias, ventrículos e nervos cranianos) de js/giro.js, feitos do Z-Anatomy sobre as malhas do app.
Uso: python3 oficina/nervos3d.py [r h]   (a primeira vez lê o .blend, ~20 s, e guarda as curvas em $TMPDIR/znervos.pkl)
Fonte: /home/claude/fontes/z/Z-Anatomy/Startup.blend (github.com/Z-Anatomy/Models-of-human-anatomy), CC BY-SA 4.0. Precisa de `pip install bpy`.
Crédito: "Nervos, vasos e dura-máter: Z-Anatomy (Gauthier Kervyn, Marcin Zielinski), CC BY-SA 4.0, adaptado de BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japão;
nervos cranianos com base em Cranial Nerves and Foramina, University of Dundee, CAHID, CC BY 4.0." Os arquivos r.txt e h.txt são obra derivada e ficam em CC BY-SA 4.0.
Fora de propósito: orelha interna (nervos coclear e vestibular em malha própria) e rim do Z-Anatomy, que vêm de fontes não comerciais.
Contexto (esqueleto, encéfalo, ventrículos, hipófise): malhas do próprio app, reduzidas (modelos o e n do giro e atlas/neuro.txt).
O que muda em relação à fonte:
- escala e posição: semelhança ajustada nos ossos comuns (ESC, DESL; `--conferir` mede o erro) e, abaixo do quadril, até 4 mm para fora, porque as pernas do Z-Anatomy são um pouco mais juntas;
- espessura: no Z-Anatomy todo nervo tem 1 mm de diâmetro; aqui ela é de desenho, maior nos troncos, para se ver no celular. Os vasos têm o calibre da fonte, com um mínimo;
- seios reto e occipital: na fonte estão 45 mm à frente da confluência a que pertencem (o fim do reto e o começo do occipital têm o x e a altura dela); voltam ao lugar;
- foice do cérebro: a fonte tem 6 mm de espessura; aqui, 2 mm;
- medula: refeita por anéis medidos na malha da fonte;
- cauda equina: na fonte há um só fio com ramos; aqui cada raiz faz o seu caminho desde o cone, pelo mesmo trajeto, lado a lado;
- nervos cranianos: sem o trecho de dentro do tronco encefálico."""
import sys, os, json, pickle, base64, struct, tempfile, numpy as np, fast_simplification
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from giro import empacota, limpa, R
from atlas_io import load
BLEND = '/home/claude/fontes/z/Z-Anatomy/Startup.blend'; CACHE = os.path.join(tempfile.gettempdir(), 'znervos' + '_ossos' * ('--conferir' in sys.argv) + '.pkl')
ESC, DESL = .96839, np.array([-.62, -13.27, 97.58])
def certo(V):
    V = V * ESC + DESL; V[:, 0] += np.interp(V[:, 1], [0, 430, 860], [4, 3.9, 0]) * np.clip(V[:, 0] / 20, -1, 1); return V

def fonte():
    if os.path.exists(CACHE): return pickle.load(open(CACHE, 'rb'))
    import bpy; from mathutils.geometry import interpolate_bezier
    bpy.ops.wm.open_mainfile(filepath=BLEND, load_ui=False, use_scripts=False); dg = bpy.context.evaluated_depsgraph_get(); Z = {}
    for o in bpy.data.objects:
        if o.type not in ('MESH', 'CURVE') or o.name != 'Medulla-path' and not any(c.name.startswith(('5:', '7:') + (('1:',) if '--conferir' in sys.argv else ())) for c in o.users_collection): continue
        W = np.array(o.matrix_world); app = lambda A: (lambda B: np.c_[B[:, 0], B[:, 2], -B[:, 1]] * 1000)(np.asarray(A, float).reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]); x = {}
        if o.type == 'CURVE':
            x['L'] = []
            for s in o.data.splines:
                if s.type == 'BEZIER':
                    P = s.bezier_points; p, r = [], []
                    for a, b in zip(P[:-1], P[1:]): p += [tuple(q) for q in interpolate_bezier(a.co, a.handle_right, b.handle_left, b.co, 9)[:-1]]; r += list(np.linspace(a.radius, b.radius, 9)[:-1])
                    if len(P): p.append(tuple(P[-1].co)); r.append(P[-1].radius)
                else: p = [tuple(q.co)[:3] for q in s.points]; r = [q.radius for q in s.points]
                if len(p) > 1: x['L'].append((app(p), np.array(r) * o.data.bevel_depth * 1000))
        else:
            m = o.evaluated_get(dg).to_mesh(); m.calc_loop_triangles(); V = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', V); F = np.empty(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('vertices', F); x = dict(V=app(V), F=F.reshape(-1, 3))
        Z[o.name] = x
    pickle.dump(Z, open(CACHE, 'wb')); return Z

def reduz(P, r, tol):
    """Douglas-Peucker na linha central."""
    fica = np.zeros(len(P), bool); fica[[0, -1]] = True; pilha = [(0, len(P) - 1)]
    while pilha:
        a, b = pilha.pop()
        if b - a < 2: continue
        d = P[b] - P[a]; q = P[a + 1:b] - P[a]; t = np.clip(q @ d / max(d @ d, 1e-9), 0, 1); e = np.linalg.norm(q - t[:, None] * d, axis=1); i = int(e.argmax())
        if e[i] > tol: i += a + 1; fica[i] = True; pilha += [(a, i), (i, b)]
    return P[fica], r[fica]
def tubo(P, r, n):
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; u = np.cross(T[0], [0, 0, 1.]); u = u if np.linalg.norm(u) > .1 else np.cross(T[0], [1., 0, 0]); V, F, a = [], [], np.arange(n) * 2 * np.pi / n
    for p, t, x in zip(P, T, r): u = u - t * (u @ t); u /= np.linalg.norm(u) + 1e-9; V.append(p + x * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * np.cross(t, u)))
    for i in range(len(P) - 1):
        for j in range(n): k = (j + 1) % n; F += [[i * n + j, i * n + k, (i + 1) * n + j], [i * n + k, (i + 1) * n + k, (i + 1) * n + j]]
    m = (len(P) - 1) * n; F += [[0, j + 1, j] for j in range(1, n - 1)] + [[m, m + j, m + j + 1] for j in range(1, n - 1)]
    return np.concatenate(V), np.array(F)
def junta(L):
    V, F, o = [], [], 0
    for v, f in L: V.append(v); F.append(np.asarray(f) + o); o += len(v)
    return np.concatenate(V), np.concatenate(F)
def menos(V, F, alvo):
    V, F = limpa(V, F)
    for agg in (4, 7, 10):
        if len(F) > alvo * 1.08: V, F = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=1 - alvo / len(F), agg=agg); V, F = limpa(np.asarray(V, float), np.asarray(F, np.int64))
    return V, F
def le(i):
    """Um modelo de atlas/giro já pronto (o contrário de empacota())."""
    M = json.load(open(f'{R}/data/giro.json'))[i]; b = np.frombuffer(base64.b64decode(open(f'{R}/{M["src"]}').read()), np.uint8); h = struct.unpack('<4f', b[:16].tobytes()); P = M['p']; nv, nt = sum(p['v'] for p in P), sum(p['t'] for p in P)
    X = b[16:16 + nv * 3].reshape(3, -1).T.astype(int) | b[16 + nv * 3:16 + nv * 6].reshape(3, -1).T.astype(int) << 8; V = np.cumsum((X >> 1) ^ -(X & 1), 0) * h[3] / 32767 + h[:3]; C = b[16 + nv * 6:16 + nv * 6 + nt * 3].astype(int); C[C == 255] = np.frombuffer(b[16 + nv * 6 + nt * 3:].tobytes(), '<u2'); v = t = 0
    for p in P:
        F, m = [], 0
        for q in C[t:t + p['t'] * 3].tolist(): F.append(m - q); m += not q
        yield p, V[v:v + p['v']], np.array(F).reshape(-1, 3); v += p['v']; t += p['t'] * 3
def dentro(P, V, F):
    """Quais pontos estão dentro da malha (número de voltas, que aceita malha com pequenas falhas)."""
    s = np.zeros(len(P)); T = V[F]
    for i, p in enumerate(P): a, b, c = (T[:, k] - p for k in range(3)); x, y, z = (np.linalg.norm(q, axis=1) for q in (a, b, c)); s[i] = 2 * np.arctan2(np.einsum('ij,ij->i', a, np.cross(b, c)), x * y * z + (a * b).sum(1) * z + (b * c).sum(1) * x + (a * c).sum(1) * y).sum() / (4 * np.pi)
    return np.abs(s) > .5

# (chave, nome, [(objeto do Z-Anatomy, raio em mm ou None = calibre da fonte)]); o primeiro objeto é o que leva o nome
def ramos(r, *L): return [(n, r) for n in L]
MS = [
 ('raizes-plexo-braquial', 'Raízes do plexo braquial', ramos(1.7, 'Roots of brachial plexus')),
 ('tronco-superior', 'Tronco superior do plexo braquial', ramos(2, 'Superior trunk of brachial plexus')), ('tronco-medio', 'Tronco médio do plexo braquial', ramos(2, 'Middle trunk of brachial plexus')), ('tronco-inferior', 'Tronco inferior do plexo braquial', ramos(2, 'Inferior trunk of brachial plexus')),
 ('divisoes-plexo-braquial', 'Divisões do plexo braquial', [(f'{a} division of {t} trunk of brachial plexus', 1.6) for t in ('superior', 'middle', 'inferior') for a in ('Anterior', 'Posterior')]),
 ('fasciculo-posterior', 'Fascículo posterior', ramos(2.1, 'Posterior cord of brachial plexus')),
 ('nervo-musculocutaneo', 'Nervo musculocutâneo', ramos(1.8, 'Musculocutaneous nerve') + ramos(1.2, 'Lateral antebrachial cutaneous nerve')),
 ('nervo-axilar', 'Nervo axilar', ramos(1.8, 'Axillary nerve') + ramos(1.1, 'Muscular branches of axillary nerve', 'Superior lateral brachial cutaneous nerve')),
 ('nervo-radial', 'Nervo radial', ramos(2.1, 'Radial nerve') + ramos(1.5, 'Deep branch of radial nerve', 'Superficial branch of radial nerve') + ramos(1, 'Posterior interosseous nerve of forearm', 'Muscular branches of radial nerve', 'Posterior antebrachial cutaneous nerve', 'Inferior lateral brachial cutaneous nerve', 'Dorsal digital branches of radial nerve')),
 ('nervo-mediano', 'Nervo mediano', ramos(2.1, 'Median nerve') + ramos(1.1, 'Anterior interosseous nerve of forearm', 'Muscular branches of median nerve', 'Palmar branch of median nerve', 'Common palmar digital branches of median nerve', 'Proper palmar digital branches of median nerve')),
 ('nervo-ulnar', 'Nervo ulnar', ramos(2.1, 'Ulnar nerve') + ramos(1.1, 'Superficial branch of ulnar nerve', 'Deep branch of ulnar nerve', 'Dorsal branch of ulnar nerve', 'Muscular branches of ulnar nerve', 'Palmar branch of ulnar nerve', 'Common palmar digital branches of ulnar nerve', 'Proper palmar digital branches of ulnar nerve', 'Dorsal digital branches of ulnar nerve')),
 ('nervo-dorsal-da-escapula', 'Nervo dorsal da escápula', ramos(1.2, 'Dorsal scapular nerve')), ('nervo-toracico-longo', 'Nervo torácico longo', ramos(1.2, 'Long thoracic nerve')), ('nervo-supraescapular', 'Nervo supraescapular', ramos(1.3, 'Suprascapular nerve')), ('nervo-subclavio', 'Nervo do subclávio', ramos(1, 'Subclavian nerve')),
 ('nervo-peitoral-lateral', 'Nervo peitoral lateral', ramos(1.1, 'Lateral pectoral nerve')), ('nervo-peitoral-medial', 'Nervo peitoral medial', ramos(1.1, 'Medial pectoral nerve')), ('nervos-subescapulares', 'Nervos subescapulares', ramos(1.1, 'Superior subscapular nerve', 'Inferior subscapular nerve')), ('nervo-toracodorsal', 'Nervo toracodorsal', ramos(1.2, 'Thoracodorsal nerve')),
 ('nervo-cutaneo-medial-do-braco', 'Nervo cutâneo medial do braço', ramos(1.1, 'Medial brachial cutaneous nerve')), ('nervo-cutaneo-medial-do-antebraco', 'Nervo cutâneo medial do antebraço', ramos(1.1, 'Medial antebrachial cutaneous nerve', 'Anterior branch of medial antebrachial cutaneous nerve', 'Posterior branch of medial antebrachial cutaneous nerve')),
]
MI = [
 ('nervo-ilio-hipogastrico', 'Nervo ílio-hipogástrico', ramos(1.3, 'Iliohypogastric nerve')), ('nervo-ilioinguinal', 'Nervo ilioinguinal', ramos(1.2, 'Ilio-inguinal nerve')), ('nervo-genitofemoral', 'Nervo genitofemoral', ramos(1.3, 'Genitofemoral nerve') + ramos(1.1, 'Femoral branch of genitofemoral nerve', 'Genital branch of genitofemoral nerve')),
 ('nervo-cutaneo-femoral-lateral', 'Nervo cutâneo femoral lateral', ramos(1.3, 'Lateral femoral cutaneous nerve')), ('nervo-femoral', 'Nervo femoral', ramos(2.4, 'Femoral nerve') + ramos(1.3, 'Anterior cutaneous branches of femoral nerve')), ('nervo-safeno', 'Nervo safeno', ramos(1.5, 'Saphenous nerve') + ramos(1.1, 'Infrapatellar branch of saphenous nerve', 'Medial crural cutaneous branches of saphenous nerve')),
 ('nervo-obturatorio', 'Nervo obturatório', ramos(2, 'Obturator nerve') + ramos(1.5, 'Anterior branch of obturator nerve', 'Posterior branch of obturator nerve')),
 ('nervo-gluteo-superior', 'Nervo glúteo superior', ramos(1.6, 'Superior gluteal nerve')), ('nervos-piriforme-quadrado', 'Nervos do piriforme e do quadrado femoral', ramos(1.1, 'Nerve to quadratus femoris muscle', 'Nerve to piriformis muscle')),
 ('nervo-isquiatico', 'Nervo isquiático', ramos(3.4, 'Sciatic nerve')), ('nervo-cutaneo-femoral-posterior', 'Nervo cutâneo femoral posterior', ramos(1.4, 'Posterior femoral cutaneous nerve') + ramos(1.2, 'Anterior root of posterior femoral cutaneous nerve', 'Posterior root of posterior femoral cutaneous nerve')), ('nervo-pudendo', 'Nervo pudendo', ramos(1.6, 'Pudendal nerve')),
 ('nervo-tibial', 'Nervo tibial', ramos(2.6, 'Tibial nerve') + ramos(1.5, 'Medial plantar nerve', 'Lateral plantar nerve') + ramos(1, 'Common plantar digital branches of medial plantar nerve', 'Common plantar digital branches of lateral plantar nerve', 'Proper plantar digital branches of medial plantar nerve', 'Proper plantar digital branches of lateral plantar nerve')),
 ('nervo-fibular-comum', 'Nervo fibular comum', ramos(2.3, 'Common fibular nerve')), ('nervo-fibular-superficial', 'Nervo fibular superficial', ramos(1.6, 'Superficial fibular nerve') + ramos(1, 'Medial dorsal cutaneous nerve of foot', 'Intermediate dorsal cutaneous nerve of foot', 'Dorsal digital branches of superficial fibular nerve')),
 ('nervo-fibular-profundo', 'Nervo fibular profundo', ramos(1.6, 'Deep fibular nerve') + ramos(1, 'Muscular branches of deep fibular nerve', 'Dorsal digital branches of deep fibular nerve')), ('nervo-sural', 'Nervo sural', ramos(1.3, 'Sural nerve', 'Medial sural cutaneous nerve', 'Sural communicating branch of common fibular nerve')),
]
TR = [('raiz-anterior', 'Raiz anterior', ramos(.9, 'Anterior root of spinal nerve')), ('raiz-posterior', 'Raiz posterior', ramos(.9, 'Posterior root of spinal nerve')), ('ganglio-sensitivo', 'Gânglio sensitivo do nervo espinal', ramos(None, 'Spinal ganglion')), ('nervos-intercostais', 'Nervos intercostais', ramos(1.2, 'Intercostal nerves')),
 ('tronco-simpatico', 'Tronco simpático', ramos(1.3, 'Sympathetic trunk') + ramos(None, 'Ganglia of sympathetic trunk')), ('ramos-comunicantes', 'Ramos comunicantes', ramos(.8, 'Sympathetic nerves')), ('nervo-vago', 'Nervo vago', ramos(1.5, 'Vagus nerve (X)'))]
NC = [('nervo-olfatorio', 'Nervo olfatório (NC I)', ramos(.6, 'Olfactory nerve (I)')), ('nervo-oculomotor', 'Nervo oculomotor (NC III)', ramos(.9, 'Oculomotor nerve (III)')), ('nervo-troclear', 'Nervo troclear (NC IV)', ramos(.7, 'Trochlear nerve (IV)')), ('nervo-trigemeo', 'Nervo trigêmeo (NC V)', ramos(1.6, 'Trigeminal nerve (V)')),
 ('nervo-oftalmico', 'Nervo oftálmico (NC V1)', ramos(.9, 'Ophthalmic nerve')), ('nervo-maxilar', 'Nervo maxilar (NC V2)', ramos(.9, 'Maxillary nerve')), ('nervo-mandibular', 'Nervo mandibular (NC V3)', ramos(1.1, 'Posterior division of mandibular nerve', 'Anterior division of mandibular nerve') + ramos(.8, 'Inferior alveolar nerve', 'Lingual nerve', 'Buccal nerve')),
 ('nervo-abducente', 'Nervo abducente (NC VI)', ramos(.8, 'Abducens nerve (VI)')), ('nervo-facial', 'Nervo facial (NC VII)', ramos(.9, 'Facial nerve (VII)')), ('nervo-vestibulococlear', 'Nervo vestibulococlear (NC VIII)', ramos(1.1, 'Vestibulocochlear nerve (VIII)')), ('nervo-glossofaringeo', 'Nervo glossofaríngeo (NC IX)', ramos(.8, 'Glossopharyngeal nerve (IX)')),
 ('nervo-vago', 'Nervo vago (NC X)', ramos(1, 'Vagus nerve (X)')), ('nervo-acessorio', 'Nervo acessório (NC XI)', ramos(.9, 'Accessory nerve (XI)')), ('nervo-hipoglosso', 'Nervo hipoglosso (NC XII)', ramos(.9, 'Hypoglossal nerve (XII)'))]
f = lambda *L: [(n, None) for n in L]
VA = [('carotida-interna', 'Artéria carótida interna', f('Internal carotid artery')), ('arteria-vertebral', 'Artéria vertebral', f('Vertebral artery')), ('arteria-basilar', 'Artéria basilar', f('Basilar artery')),
 ('arteria-cerebral-anterior', 'Artéria cerebral anterior', f('Anterior cerebral artery', 'Pericallosal artery', 'Callosomarginal artery', 'Frontal branches of callosomarginal artery', 'Orbitofrontal branches of anterior cerebral artery')),
 ('arteria-cerebral-media', 'Artéria cerebral média', f('Middle cerebral artery (M1-segment)', 'Insular branches of middle cerebral artery (M2-segment)', 'Middle cerebral artery (M3 segment)', 'Anterior temporal branch', 'Artery of precentral sulcus', 'Prefrontal artery', 'Lateral frontobasal artery', 'Artery of central sulcus', 'Parietal branches of middle cerebral artery', 'Postcentral arterial branch', 'Posterior parietal artery', 'Posterior temporal branch', 'Temporal branches of middle cerebral artery', 'Temporo-occipital branch', 'Branch to angular gyrus')),
 ('arteria-cerebral-posterior', 'Artéria cerebral posterior', f('Posterior cerebral artery', 'Lateral occipital artery', 'Medial occipital artery', 'Parieto-occipital artery')), ('arteria-comunicante-anterior', 'Artéria comunicante anterior', f('Anterior communicating artery')), ('arteria-comunicante-posterior', 'Artéria comunicante posterior', f('Posterior communicating artery')),
 ('arteria-cerebelar-superior', 'Artéria cerebelar superior', f('Superior cerebellar artery')), ('arteria-cerebelar-inferior-anterior', 'Artéria cerebelar inferior anterior', f('Anterior inferior cerebellar artery')), ('arteria-cerebelar-inferior-posterior', 'Artéria cerebelar inferior posterior', f('Posterior inferior cerebellar artery')), ('arterias-da-ponte', 'Artérias da ponte', f('Lateral pontine branches of basilar artery', 'Medial pontine branches of basilar artery')),
 ('arterias-lenticuloestriadas', 'Artérias lenticuloestriadas', f('Distal lateral striate branches', 'Proximal lateral striate branches')), ('arteria-espinal-anterior', 'Artéria espinal anterior', f('Anterior spinal artery')), ('arteria-oftalmica', 'Artéria oftálmica', f('Ophthalmic artery')),
 ('seio-sagital-superior', 'Seio sagital superior', f('Superior sagittal sinus')), ('seio-sagital-inferior', 'Seio sagital inferior', f('Inferior sagittal sinus')), ('seio-reto', 'Seio reto', f('Straight sinus')), ('seio-occipital', 'Seio occipital', f('Occipital sinus')), ('seio-transverso', 'Seio transverso', f('Transverse sinus')), ('seio-sigmoide', 'Seio sigmoide', f('Sigmoid sinus')),
 ('seio-petroso-superior', 'Seio petroso superior', f('Superior petrosal sinus')), ('seio-petroso-inferior', 'Seio petroso inferior', f('Inferior petrosal sinus')), ('seio-cavernoso', 'Seio cavernoso', f('Cavernous sinus')), ('seios-intercavernosos', 'Seios intercavernosos', f('Anterior intercavernous sinus', 'Posterior intercavernous sinus')), ('plexo-basilar', 'Plexo basilar', f('Basilar venous plexus')),
 ('foice-do-cerebro', 'Foice do cérebro', f('Falx cerebri')), ('tenda-do-cerebelo', 'Tenda do cerebelo', f('Tentorium cerebelli'))]
MALHA = {'Cavernous sinus': 700, 'Basilar venous plexus': 500, 'Falx cerebri': 1500, 'Tentorium cerebelli': 900, 'Anterior communicating artery': 106, 'Spinal ganglion': 21 * 46, 'Ganglia of sympathetic trunk': 700}
FAIXAS = {'raiz-anterior', 'raiz-posterior', 'ganglio-sensitivo'}
RECUO = {'Straight sinus': 45, 'Occipital sinus': 45}
LADO = {'nervo-trigemeo': 40, 'seio-cavernoso': 40, 'foice-do-cerebro': 90, 'seio-sagital-superior': 90, 'seio-sagital-inferior': 90, 'seio-reto': 90, 'seio-occipital': 150, 'seio-transverso': 180, 'seio-sigmoide': -140, 'medula': 180, 'raiz-posterior': 180, 'ganglio-sensitivo': 180, 'cauda-equina': 180, 'nervo-isquiatico': 180, 'nervo-gluteo-superior': 180, 'nervo-cutaneo-femoral-posterior': 180, 'nervos-piriforme-quadrado': 180, 'nervo-sural': 180, 'tenda-do-cerebelo': 150, 'nervo-tibial': 180}  # de que lado a peça se vê melhor
OSSO = {'costelas': 170, 'cartilagem-costal': 60, 'vertebras-toracicas': 420, 'vertebras-lombares': 480, 'vertebras-cervicais': 420, 'atlas': 420, 'axis': 420, 'sacro': 1100, 'osso-do-quadril': 1100, 'escapula': 700, 'femur': 600, 'umero': 450, 'tibia': 450, 'disco-intervertebral': 70, 'carpo': 60, 'falanges-mao': 44, 'falanges-pe': 40, 'metacarpais': 70, 'metatarsais': 70, 'tarso': 90, 'parietal': 500, 'frontal': 600, 'temporal': 500, 'occipital': 600, 'mandibula': 600, 'maxila': 450, 'esfenoide': 300, 'esterno': 220}  # triângulos por osso no contexto do modelo r
LIVRE = {'foice-do-cerebro', 'seio-sagital-superior', 'seio-sagital-inferior', 'ventriculos', 'plexo-corioide', 'cerebro', 'cerebelo', 'carotida-interna', 'arteria-vertebral', 'seio-cavernoso', 'arteria-cerebral-media', 'arteria-cerebral-anterior'}  # em h, o que se vê de qualquer lado
CIRCULO = {'arteria-cerebral-anterior', 'arteria-cerebral-media', 'arteria-cerebral-posterior'}  # até 42 mm do meio do círculo arterial ficam na peça do nome; o resto vai para <chave>-ramos
BASE = {'bulbo', 'ponte', 'mesencefalo', 'cerebelo'}

class Modelo:
    def __init__(s, i, eixo): s.i, s.eixo, s.meta, s.PV, s.PF = i, eixo, [], [], []
    def poe(s, k, n, l, V, F, dono=None, **extra):
        if not len(F): return
        T = V[F]; N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); area = float(np.linalg.norm(N, axis=1).sum() / 2); d = N.sum(0)[[0, 2]]; S = V if dono is None else dono; mc = S.mean(0)
        if np.hypot(*d) < area * .25: d = mc[[0, 2]] - [0, s.eixo] if abs(mc[0]) > 12 else np.array([0, 1.])
        y0 = LADO[k] * (-1 if l == 'E' and abs(LADO[k]) < 180 else 1) if k in LADO else float(np.degrees(np.arctan2(*d))); dr = np.array([np.sin(np.radians(y0)), 0, np.cos(np.radians(y0))]); of = np.linalg.norm(S - mc, axis=1); px = S[of <= np.percentile(of, 6)]; pt = px[np.argmax(px @ dr)]
        s.meta.append(dict(k=k, n=n, g='', l=l, y0=round(y0), pt=[round(float(z), 1) for z in pt], a=max(1, round(area / 100)), cx=[round(float(z)) for z in (*V.min(0), *V.max(0))], **{'o': 0, **({'li': 1} if (s.i == 'r' or k in LIVRE) and not extra.get('f') else {}), **extra})); s.PV.append(V); s.PF.append(F)
    def grava(s, O): t = empacota(s.i, s.meta, s.PV, s.PF, O); O[s.i]['fino'] = 1; print(s.i, 'peças', len(s.meta), 'triângulos', sum(map(len, s.PF)), t // 1024, 'KB'); return t

def linhas(x, n):
    L = []
    for P, r in x['L']:
        P = P.copy(); P[:, 2] -= RECUO.get(n, 0); L.append((certo(P), r * ESC))
    return L
def conjunto(M, Z, lista, tol, fora=None, minimo=.5, corta=None):
    for k, nome, objs in lista:
        for suf, l in (('.l', 'E'), ('.r', 'D'), ('', '')):
            pec, dono, longe = [], None, []
            for n, r in objs:
                x = Z.get(n + suf)
                if x is None or suf == '' and n + '.l' in Z: continue
                if 'L' in x:
                    ps = []
                    for P, rr in linhas(x, n):
                        if fora is not None and len(P):
                            d = dentro(P, *fora); 
                            if d.all(): continue
                            i = np.flatnonzero(~d); a, b = max(0, i[0] - 1), min(len(P), i[-1] + 2); P, rr = P[a:b], rr[a:b]
                        if corta is not None:
                            q = P[:, 1] >= corta; 
                            if q.sum() < 2: continue
                            P, rr = P[q], rr[q]
                        if fora is not None or k in CIRCULO:  # perto do tronco (a emergência) e longe dele (os ramos) são peças separadas
                            d, m = (cKDTree(fora[0]).query(P)[0], 34) if fora is not None else (np.linalg.norm(P - [0, 1542, 105], axis=1), 42); i = int(np.argmax(d > m)) if (d > m).any() else len(P)
                            if len(P) - i > 1: a = max(0, i - 1); u, v = reduz(P[a:], rr[a:] if r is None else np.full(len(P) - a, float(r)), tol); v = np.maximum(v, minimo); longe.append(tubo(u, v, 5 if v.max() > .6 else 4))
                            P, rr = P[:i], rr[:i]
                            if i < 2: continue
                        P, q = reduz(P, rr if r is None else np.full(len(P), float(r)), tol); q = np.maximum(q, minimo if 'striate' not in n else .3); ps.append(tubo(P, q, 6 if q.max() > 1.05 else 5 if q.max() > .6 else 4)); dono = P if dono is None else dono
                    pec += ps
                else:
                    V = x['V'].copy(); 
                    if n == 'Falx cerebri': V[:, 0] *= .33
                    V, F = menos(certo(V), x['F'], MALHA[n]); pec.append((V, F)); dono = V if dono is None else dono
            if not pec: continue
            V, F = junta(pec)
            if k in FAIXAS:  # várias alturas com o mesmo nome: a tela nomeia a que está no quadro
                y = V[F].mean(1)[:, 1]
                for a, b in ((-1e9, 1075), (1075, 1290), (1290, 1e9)):
                    q = (y >= a) & (y < b)
                    if q.any(): u, i = np.unique(F[q], return_inverse=True); M.poe(k, nome, l, V[u], i.reshape(-1, 3), na=1)
            else: M.poe(k, nome, l, V, F, dono=dono, na=1)
            if longe: M.poe(k + '-ramos', nome, l, *junta(longe), na=1)

def cauda(Z):
    """Cada raiz do cone ao seu forame: o trajeto é o da fonte; o afastamento entre raízes vizinhas (até 2,6 mm) é só para se verem lado a lado, com as mais baixas no meio."""
    L = sorted(linhas(Z['Cauda equina'], ''), key=lambda x: -len(x[0])); fio = L[0][0]; fio = fio[np.argsort(-fio[:, 1])]; R1 = sorted((x[0] if np.linalg.norm(x[0][0] - fio, axis=1).min() < np.linalg.norm(x[0][-1] - fio, axis=1).min() else x[0][::-1] for x in L[1:]), key=lambda P: -P[0][1]); out = {}
    print('cauda: raízes por lado', len(R1), [round(P[0][1]) for P in R1])
    for s, l in ((-1, 'D'), (1, 'E')):
        pec = []
        for j, P in enumerate(R1):
            d = np.linalg.norm(fio - P[0], axis=1); i = int(d.argmin()); 
            if d[i] > 6: continue
            a = 2.6 * (1 - j / len(R1)) + .5; t = np.linspace(0, 1, i + 1); q = fio[:i + 1].copy(); q[:, 0] = s * a * np.minimum(1, t * 6); q[:, 2] += 1.2 * np.cos(j * 2.1) * np.minimum(1, t * 6); b = P.copy(); b[:, 0] = s * np.abs(b[:, 0]); pec.append(np.concatenate([q, b[1:]]))
        out[l] = junta([tubo(*reduz(p, np.full(len(p), .8), .3), 5) for p in pec])
    return out, fio

def medula(Z):
    """A medula da fonte é um perfil repetido ao longo de uma curva, que o redutor de malha achata; aqui ela é refeita por anéis medidos nela (centro, largura e profundidade a cada 10 mm)."""
    W = certo(Z['White matter of spinal cord']['V']); P = linhas(Z['Medulla-path'], '')[0][0]; P = P[np.argsort(-P[:, 1])]; P = P[P[:, 1] >= W[:, 1].min()]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; g = np.linspace(0, d[-1], int(d[-1] / 10)); C = np.stack([np.interp(g, d, P[:, i]) for i in range(3)], 1); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; V, F, n = [], [], 12; a = np.arange(n) * 2 * np.pi / n
    for c, t in zip(C, T):
        q = (W - c); q = q[(np.abs(q @ t) < 6) & (np.linalg.norm(q, axis=1) < 14)]; f = np.cross(t, [1., 0, 0]); f /= np.linalg.norm(f); u = q @ f; lx = np.ptp(q[:, 0]) / 2 if len(q) else .5; lf = np.ptp(u) / 2 if len(q) else .5; m = (u.max() + u.min()) / 2 if len(q) else 0
        V.append(c * [0, 1, 1] + f * m + np.cos(a)[:, None] * np.array([1., 0, 0]) * max(lx, .4) + np.sin(a)[:, None] * f * max(lf, .4))
    for i in range(len(C) - 1):
        for j in range(n): k = (j + 1) % n; F += [[i * n + j, i * n + k, (i + 1) * n + j], [i * n + k, (i + 1) * n + k, (i + 1) * n + j]]
    m = (len(C) - 1) * n; F += [[0, j + 1, j] for j in range(1, n - 1)] + [[m, m + j, m + j + 1] for j in range(1, n - 1)]; V = np.concatenate(V); print('medula:', len(C), 'anéis, largura', np.ptp(V.reshape(-1, n, 3)[:, :, 0], axis=1)[::8].round(1)); return V, np.array(F)

def contexto(M, m, faces, quais, nomes=None, fundo=lambda p: 1):
    """Peças prontas de outro modelo do giro, reduzidas e juntas por chave e lado."""
    G = {}; tot = 0
    for p, V, F in le(m):
        q = quais(p)
        if q: G.setdefault((q if isinstance(q, str) else p['k'], p['l']), []).append((p, V, F)); tot += len(F)
    for (k, l), L in G.items():
        V, F = junta([(V, F) for _, V, F in L]); V, F = menos(V, F, max(40, int(len(F) * faces / tot))); p = L[0][0]; e = {'f': 1} if fundo(k) else {}
        if nomes and k in nomes: e['na'] = 1
        M.poe(k, nomes[k] if nomes and k in nomes else p['n'], l, V, F, o=p['o'], **e)

def corpo(Z, O):
    M = Modelo('r', 90); V, F = medula(Z); y = V[F].mean(1)[:, 1]
    for a, b in ((-1e9, 1120), (1120, 1290), (1290, 1e9)): u, i = np.unique(F[(y >= a) & (y < b)], return_inverse=True); M.poe('medula', 'Medula espinal', '', V[u], i.reshape(-1, 3), na=1)
    C, _ = cauda(Z)
    for l, (V, F) in C.items(): M.poe('cauda-equina', 'Cauda equina', l, V, F, na=1)
    conjunto(M, Z, TR + MS + MI, .45)
    contexto(M, 'n', 12000, lambda p: p['k'] if p['k'] in BASE else 'cerebro' if p['k'].startswith(('giro', 'lob')) else None, {'cerebro': 'Cérebro'}, lambda k: 0)
    # o esqueleto vem das malhas inteiras do app: fechadas, reduzem melhor que as do modelo o
    E = {}; nome = {p['k']: p['n'] for p in O['o']['p']}
    for x in load('esqueleto').values():
        m = x['meta']
        if not m['k'].startswith(('ligamento', 'membrana', 'retinaculo')): E.setdefault((m['k'], m.get('side') or ''), []).append(menos(x['V'], x['F'], OSSO.get(m['k'], 220)))
    for (k, l), L in E.items(): V, F = junta(L); M.poe(k, nome.get(k, k), l, V, F, o=1, f=1)
    M.grava(O)
def cabeca(Z, O):
    M = Modelo('h', 75); N = load('neuro'); base = junta([(x['V'], x['F']) for x in N.values() if x['meta']['k'] in ('bulbo', 'ponte', 'mesencefalo')])
    base = menos(*base, 6000); conjunto(M, Z, VA, .15); conjunto(M, Z, NC, .2, fora=base, corta=1415)
    for x in list(N.values()) + list(load('visceras').values()):
        k = x['meta']['k']
        if k in ('ventriculos', 'plexo-corioide', 'hipofise', 'nervo-optico', 'quiasma-optico', 'trato-optico'): V, F = menos(x['V'], x['F'], {'ventriculos': 1500, 'plexo-corioide': 900, 'hipofise': 500, 'nervo-optico': 500}.get(k, 250)); n = x['meta']['n']; M.poe(k, n if k != 'nervo-optico' else 'Nervo óptico (NC II)', x['meta'].get('side') or '', V, F)
    G = {}  # tronco e cerebelo inteiros: sem o cérebro por cima, o corte do modelo n apareceria
    for x in N.values():
        m = x['meta']
        if m['k'] in BASE: G.setdefault((m['k'], m.get('side') or ''), []).append((x['V'], x['F']))
    for (k, l), L in G.items(): V, F = junta(L); M.poe(k, k[0].upper() + k[1:].replace('encefalo', 'encéfalo'), l, *menos(V, F, {'cerebelo': 4200, 'ponte': 1300, 'mesencefalo': 1700, 'bulbo': 900}[k]))
    contexto(M, 'n', 20000, lambda p: 'cerebro' if p['k'].startswith(('giro', 'lob')) else None, {'cerebro': 'Cérebro'}, lambda k: k == 'cerebro')
    for x in load('esqueleto').values():  # a malha inteira: no modelo o faltam as faces que o crânio esconde, e sozinho o osso apareceria rasgado
        if x['meta']['k'] == 'esfenoide': M.poe('esfenoide', 'Osso esfenoide', '', *menos(x['V'], x['F'], 2600), o=1, f=1)
    for m in M.meta:
        if m['k'] == 'seio-cavernoso': m['pt'] = [round((m['cx'][i] + m['cx'][i + 3]) / 2, 1) for i in range(3)]  # visto de todo lado: o ponto no meio cai sempre sobre a peça
    M.grava(O)

def conferir():
    """Distância de cada osso do Z-Anatomy, já no lugar, até o mesmo osso do app (mediana e percentil 95, em mm)."""
    Z = fonte(); A = {(x['meta']['n'], x['meta'].get('side') or ''): x for x in load('esqueleto').values()}; o = 'First Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth Eleventh Twelfth'.split()
    P = {'Atlas (C1)': 'Atlas (C1)', 'Axis (C2)': 'Áxis (C2)', 'Sacrum': 'Sacro', 'Hip bone': 'Osso do quadril', 'Femur': 'Fêmur', 'Tibia': 'Tíbia', 'Fibula': 'Fíbula', 'Talus': 'Tálus', 'Calcaneus': 'Calcâneo', 'Humerus': 'Úmero', 'Radius': 'Rádio', 'Ulna': 'Ulna', 'Scapula': 'Escápula', 'Clavicle': 'Clavícula', 'Occipital bone': 'Osso occipital', 'Temporal bone': 'Osso temporal', 'Sphenoid bone': 'Osso esfenoide', 'Frontal bone': 'Osso frontal'}
    for r, n in (('C', range(3, 8)), ('T', range(1, 13)), ('L', range(1, 6))): P.update({f'Vertebra {r}{i}': f'Vértebra {r}{i}' for i in n})
    P.update({f'{o[i]} rib': f'{i + 1}ª costela' for i in range(12)}); P.update({f'{o[i]} metacarpal bone': f'{i + 1}º metacarpal' for i in range(5)}); P.update({f'{o[i]} metatarsal bone': f'{i + 1}º metatarsal' for i in range(5)}); D = []
    for z, a in P.items():
        for s, l in (('', ''), ('.l', 'E'), ('.r', 'D')):
            if z + s in Z and (a, l) in A:
                x = A[a, l]; T = x['V'][x['F']]; alvo = np.concatenate([x['V'], T.mean(1), (T[:, 0] + T[:, 1]) / 2, (T[:, 1] + T[:, 2]) / 2, (T[:, 0] + T[:, 2]) / 2]); d = cKDTree(alvo).query(certo(Z[z + s]['V']))[0]; D.append((z + s, np.median(d), np.percentile(d, 95)))
    for x in sorted(D, key=lambda x: -x[1])[:12]: print('%-28s %.1f  %.1f' % x)
    print(len(D), 'ossos: mediana das medianas %.2f, pior mediana %.2f, mediana dos p95 %.2f' % (np.median([x[1] for x in D]), max(x[1] for x in D), np.median([x[2] for x in D])))

if __name__ == '__main__':
    if '--conferir' in sys.argv: conferir(); sys.exit()
    Z = fonte(); fj = f'{R}/data/giro.json'; O = json.load(open(fj))
    for i in sys.argv[1:] or ['r', 'h']: {'r': corpo, 'h': cabeca}[i](Z, O)
    json.dump(O, open(fj, 'w'), ensure_ascii=False, separators=(',', ':'))
