"""Folha de conferência de data/cortes.json (PNG com cada corte e os nomes)."""
import json, sys, re, os, numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import PathPatch; from matplotlib.path import Path as MP
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
C = json.load(open(f'{R}/data/cortes.json'))['c']; ids = sys.argv[2:] or [c['id'] for c in C]; out = sys.argv[1]
for c in C:
    if c['id'] not in ids: continue
    fig, ax = plt.subplots(figsize=(11, 11 * c['vb'][3] / c['vb'][2] + .6))
    for s in c['s']:
        verts, codes = [], []
        for loop in re.findall(r'M([^Z]+)Z', s['d']):
            P = [tuple(map(float, q.split(','))) for q in loop.split('L')]
            verts += P + [P[0]]; codes += [MP.MOVETO] + [MP.LINETO] * (len(P) - 1) + [MP.CLOSEPOLY]
        ax.add_patch(PathPatch(MP(verts, codes), fc=s['c'], ec='#333', lw=.3, alpha=.95))
        if s['a'] > 25: ax.text(*s['l'], s['n'][:22], fontsize=5, ha='center', va='center')
    x, y, w, h = c['vb']; ax.set_xlim(x, x + w); ax.set_ylim(y + h, y); ax.set_aspect('equal'); ax.set_title(c['n'] + ' · ' + c['nivel'], fontsize=9); ax.axis('off')
    fig.savefig(f'{out}/corte_{c["id"]}.png', dpi=110, bbox_inches='tight'); plt.close(fig)
