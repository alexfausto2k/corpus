"""Folha de conferência dos sulcos (data/encefalo.json) sobre as malhas do atlas: vistas lateral, medial, superior e inferior."""
import json, sys, os, numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import atlas_io
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
N = atlas_io.load('neuro'); EN = json.load(open(f'{R}/data/encefalo.json'))
CORT = ('giro-', 'giros-', 'lobulo-', 'lobo-', 'insula')
cmap = plt.get_cmap('tab20')
def basis(d):
    d = np.asarray(d, float); d /= np.linalg.norm(d); up = np.array([0, 1., 0]) if abs(d[1]) < .9 else np.array([0, 0, 1.])
    x = np.cross(up, d); x /= np.linalg.norm(x); return d, x, np.cross(d, x)
def view(ax, side, d, title, filt=None):
    d, x, y = basis(d); polys, cols, dep = [], [], []
    ks = sorted({v['meta']['k'] for v in N.values() if v['meta']['k'].startswith(CORT)})
    for v in N.values():
        m = v['meta']
        if not (m['k'].startswith(CORT) or m['k'] in ('corpo-caloso',)): continue
        V, F = v['V'], v['F']
        if m['side'] not in (side, ''): continue
        if m['side'] == '':
            keep = (V[F][:, :, 0].mean(1) < 0) if side == 'D' else (V[F][:, :, 0].mean(1) > 0); F = F[keep]
        T = V[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        sh = .3 + .7 * np.clip(n @ d, 0, 1)
        base = np.array(cmap(ks.index(m['k']) % 20)[:3]) if m['k'] in ks else np.array([.9, .9, .85])
        polys.append(np.c_[V @ x, V @ y][F]); dep.append(T.mean(1) @ d); cols.append(np.c_[sh[:, None] * base, np.ones(len(F))])
    polys, cols, dep = np.concatenate(polys), np.concatenate(cols), np.concatenate(dep); o = np.argsort(dep)
    ax.add_collection(PolyCollection(polys[o], facecolors=cols[o], edgecolors='none'))
    from scipy.spatial import cKDTree
    VV = np.vstack([v['V'] for v in N.values() if v['meta']['side'] in (side, '') and (v['meta']['k'].startswith(CORT) or v['meta']['k'] == 'corpo-caloso')])
    VV = VV[VV[:, 0] < 0] if side == 'D' else VV[VV[:, 0] > 0]
    T2 = cKDTree(np.c_[VV @ x, VV @ y]); Z = VV @ d
    for s in EN['sulcos']:
        if s['lado'] != side: continue
        L = np.array(s['pts']); nb = T2.query_ball_point(np.c_[L @ x, L @ y], 2.5)
        vis = np.array([len(b) == 0 or (L[i] @ d) >= Z[b].max() - 1.5 for i, b in enumerate(nb)])
        if vis.sum() < 3: continue
        Lx, Ly = np.where(vis, L @ x, np.nan), np.where(vis, L @ y, np.nan)
        ax.plot(Lx, Ly, color='k', lw=1.6, zorder=5)
        j = np.where(vis)[0][vis.sum() // 2]; ax.text(L[j] @ x, L[j] @ y, s['id'].replace('sulco-', ''), fontsize=7, color='w', zorder=6, bbox=dict(fc='k', alpha=.6, pad=1, lw=0))
    ax.set_title(title); ax.set_aspect('equal'); ax.autoscale(); ax.axis('off')
fig, axs = plt.subplots(2, 3, figsize=(21, 13))
view(axs[0, 0], 'D', [-1, 0, 0], 'Direito · lateral'); view(axs[0, 1], 'D', [1, 0, 0], 'Direito · medial'); view(axs[0, 2], 'D', [0, -1, 0.001], 'Direito · inferior')
view(axs[1, 0], 'E', [1, 0, 0], 'Esquerdo · lateral'); view(axs[1, 1], 'E', [-1, 0, 0], 'Esquerdo · medial'); view(axs[1, 2], 'D', [0, 1, 0.001], 'Direito · superior')
plt.tight_layout(); plt.savefig(sys.argv[1] if len(sys.argv) > 1 else f'{R}/oficina/sulcos_conf.png', dpi=70)
