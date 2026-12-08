"""Revisão detalhada dos acidentes 3D: para cada acidente, três quadros.
1) osso inteiro na vista anatômica padrão mais próxima (anterior, posterior, lateral, medial, superior, inferior);
2) osso inteiro visto de frente para a superfície no ponto marcado;
3) aproximação (±30 mm) com os ossos vizinhos em outra cor, para ver suturas, articulações e bordas.
O ponto é uma mira pequena (não cobre a estrutura). Uso: python3 oficina/acid_revisar.py <saida> [ids...]"""
import json, sys, os, numpy as np
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas_io
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
E = atlas_io.load('esqueleto')
LM = {l['id']: l for l in json.load(open(f'{R}/data/landmarks.json'))['l']}
A = json.load(open(f'{R}/data/acidentes3d.json'))['a']
CARD = {'anterior': [0, 0, 1], 'posterior': [0, 0, -1], 'lado direito (lateral)': [-1, 0, 0], 'lado esquerdo': [1, 0, 0], 'superior': [0, 1, 0], 'inferior': [0, -1, 0]}

def basis(d):
    d = np.asarray(d, float); d /= np.linalg.norm(d)
    up = np.array([0, 1., 0]) if abs(d[1]) < .9 else np.array([0, 0, 1.])
    x = np.cross(up, d); x /= np.linalg.norm(x); y = np.cross(d, x); return d, x, y

def draw(ax, meshes, p, d, lim=None, ring=2.5):
    d, x, y = basis(d)
    polys, cols, depth = [], [], []
    for V, F, tint in meshes:
        T = V[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        sh = np.clip(n @ d, 0, 1) * .75 + .25 * np.abs(n @ d)
        P2 = np.c_[V @ x, V @ y]
        polys.append(P2[F]); depth.append(V[F].mean(1) @ d)
        cols.append(np.c_[(.35 + .6 * sh)[:, None] * np.array(tint)[None, :], np.ones(len(F))])
    polys, cols, depth = np.concatenate(polys), np.concatenate(cols), np.concatenate(depth)
    o = np.argsort(depth)
    ax.add_collection(PolyCollection(polys[o], facecolors=cols[o], edgecolors='none'))
    px, py = p @ x, p @ y
    occl = False
    ax.plot([px - ring * 2.2, px - ring * .8], [py, py], color='#ff1744', lw=1.6, zorder=6); ax.plot([px + ring * .8, px + ring * 2.2], [py, py], color='#ff1744', lw=1.6, zorder=6)
    ax.plot([px, px], [py - ring * 2.2, py - ring * .8], color='#ff1744', lw=1.6, zorder=6); ax.plot([px, px], [py + ring * .8, py + ring * 2.2], color='#ff1744', lw=1.6, zorder=6)
    ax.add_patch(plt.Circle((px, py), ring * .55, fill=False, ec='#ff1744', lw=1.4, zorder=6))
    if lim is None:
        allp = np.concatenate([m[0] for m in meshes[:1]]); P2 = np.c_[allp @ x, allp @ y]
        ax.set_xlim(P2[:, 0].min() - 4, P2[:, 0].max() + 4); ax.set_ylim(P2[:, 1].min() - 4, P2[:, 1].max() + 4)
    else:
        ax.set_xlim(px - lim, px + lim); ax.set_ylim(py - lim, py + lim)
    ax.set_aspect('equal'); ax.axis('off')

def normal_at(V, F, p):
    c = V[F].mean(1); k = np.argsort(np.linalg.norm(c - p, axis=1))[:40]
    T = V[F[k]]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n = n.sum(0)
    if np.linalg.norm(n) < 1e-6: n = p - V.mean(0)
    n /= np.linalg.norm(n)
    if n @ (p - V.mean(0)) < 0 and np.linalg.norm(p - V.mean(0)) > 5: pass
    return n

def main(out, ids):
    os.makedirs(out, exist_ok=True)
    items = [(k, A[k]) for k in (ids or A) if k in A]
    per = 4
    for s in range(0, len(items), per):
        fig, axs = plt.subplots(per, 3, figsize=(15, 4.6 * per))
        for row, (k, a) in enumerate(items[s:s + per]):
            m = E[a['m']]; V, F = m['V'], m['F']; p = np.array(a['p'], float)
            n = normal_at(V, F, p)
            if abs(n[1]) > .8: cname = 'superior' if n[1] > 0 else 'inferior'
            else:
                h = np.array([n[0], 0, n[2]]); h /= np.linalg.norm(h)
                cname = max(['anterior', 'posterior', 'lado direito (lateral)', 'lado esquerdo'], key=lambda c: h @ np.array(CARD[c], float))
            near = [(E[j]['V'], E[j]['F'], (.62, .78, .95)) for j in E if j != a['m'] and np.min(np.linalg.norm(E[j]['V'] - p, axis=1)) < 60]
            ax = axs[row]
            draw(ax[0], [(V, F, (1, .96, .86))], p, CARD[cname], ring=4)
            draw(ax[1], [(V, F, (1, .96, .86))] + near, p, CARD[cname], lim=55, ring=2.2)
            draw(ax[2], [(V, F, (1, .96, .86))] + [q for q in near if np.min(np.linalg.norm(q[0] - p, axis=1)) < 30], p, n, lim=24, ring=1.5)
            l = LM.get(k, {})
            ax[0].set_title(f"{k} · {l.get('n', k)}\n{m['meta']['n']} {m['meta'].get('side', '')} · vista {cname}", fontsize=10, loc='left')
            ax[1].set_title(f'±55 mm, vista {cname} (azul: vizinhos)' + (' · REGIÃO APROXIMADA' if a.get('solto') else ''), fontsize=9, loc='left')
            ax[2].set_title(f"±24 mm, de frente para a superfície · {a.get('como', '')[:55]}", fontsize=8, loc='left')
        for r in range(len(items[s:s + per]), per):
            for c in range(3): axs[r][c].axis('off')
        fig.tight_layout(); fig.savefig(f'{out}/rev_{s // per + 1:02d}.png', dpi=62); plt.close(fig)
        print('folha', s // per + 1, [k for k, _ in items[s:s + per]])

if __name__ == '__main__': main(sys.argv[1], sys.argv[2:])
