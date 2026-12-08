"""Folhas de conferência dos acidentes 3D: cada quadro mostra o osso visto de duas direções com o acidente em vermelho.
Uso: python3 oficina/acid_conferir.py <entrada.json> <pasta_saida>"""
import json, sys, os, numpy as np
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas_io
E = atlas_io.load('esqueleto'); MESH = dict(E)
NAMES = {l['id']: l['n'] for l in json.load(open(os.path.join(os.path.dirname(__file__), '..', 'data/landmarks.json')))['l']}

def view(ax, V, F, p, r, d, up):
    d = d / np.linalg.norm(d); x = np.cross(up, d)
    if np.linalg.norm(x) < 1e-3: x = np.cross([0, 0, 1], d)
    x /= np.linalg.norm(x); y = np.cross(d, x)
    P2 = np.c_[V @ x, V @ y]; depth = V @ d
    T = V[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    sh = np.abs(n @ d); fd = depth[F].mean(1); o = np.argsort(fd)
    col = np.c_[np.repeat((.55 + .4 * sh[o])[:, None], 3, 1) * [1, .97, .9], np.ones(len(o))]
    ax.add_collection(PolyCollection(P2[F[o]], facecolors=col, edgecolors='none'))
    vis = (p - V.mean(0)) @ d > -r  # do lado da câmera?
    ax.add_patch(plt.Circle((p @ x, p @ y), r, color='red', alpha=.75 if vis else .3, zorder=5))
    ax.set_xlim(P2[:, 0].min() - 5, P2[:, 0].max() + 5); ax.set_ylim(P2[:, 1].min() - 5, P2[:, 1].max() + 5)
    ax.set_aspect('equal'); ax.axis('off')

def main(inp, out):
    A = {k: v for k, v in json.load(open(inp)).items() if v.get('m')}; os.makedirs(out, exist_ok=True)
    items = list(A.items()); per = 12
    for s in range(0, len(items), per):
        fig, axs = plt.subplots(per // 3, 6, figsize=(15, 4.2 * per // 3))
        for i, (k, a) in enumerate(items[s:s + per]):
            m = MESH[a['m']]; V, F = m['V'], m['F']; p = np.array(a['p']); c = V.mean(0)
            CARD = [np.array(v, float) for v in ([0, 0, 1], [-1, 0, 0], [0, 0, -1], [1, 0, 0])]
            w = p - c; i1 = int(np.argmax([w @ v for v in CARD])); d1 = CARD[i1]
            d2 = CARD[(i1 + 1) % 4] if abs(w @ CARD[(i1 + 1) % 4]) >= abs(w @ CARD[(i1 + 3) % 4]) else CARD[(i1 + 3) % 4]
            up = np.array([0, 1., 0])
            ax1, ax2 = axs.flat[2 * i], axs.flat[2 * i + 1]
            view(ax1, V, F, p, a['r'], d1, up); view(ax2, V, F, p, a['r'], d2, up)
            ax1.set_title(f"{NAMES.get(k, k)}\n{m['meta']['n']} {m['meta'].get('side','')}", fontsize=8, loc='left')
        for ax in axs.flat[2 * len(items[s:s + per]):]: ax.axis('off')
        fig.tight_layout(); fig.savefig(f'{out}/folha_{s // per + 1}.png', dpi=55); plt.close(fig)

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
