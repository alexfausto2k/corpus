"""Converte as malhas BodyParts3D (STL) em pacotes binários compactos para o Atlas 3D.
Formato .bin (little endian), por pacote:
  'CRP1' | u32 nMalhas | f32 min[3] | f32 ext[3]
  por malha: u32 nVert | u32 nIdx | u8 idx32 | 3 bytes pad | u16 pos[nVert*3] (quantizado no bbox do pacote)
             | pad até 4 | (u16|u32) idx[nIdx] | pad até 4
Eixos convertidos para three.js: x=X, y=Z, z=-Y (mm).
"""
import os, sys, json, struct, numpy as np, trimesh, fast_simplification
from multiprocessing import Pool
from bp3d_map import translate

D = '/home/claude/kevin-mattheus-moerman/bodyparts3d/assets/BodyParts3D_data/stl/'
OUT = '/home/claude/app/atlas'
BUDGET = {'esqueleto': 260000, 'musculos': 380000, 'neuro': 150000, 'visceras': 150000}
GROUP = lambda s: {'esq':'esqueleto','art':'esqueleto','mus':'musculos','ner':'neuro','sen':'neuro'}.get(s, 'visceras')

def nfaces(k):
    with open(D+k+'.stl','rb') as f:
        f.read(80); return struct.unpack('<I', f.read(4))[0]

def work(a):
    k, target = a
    m = trimesh.load(D+k+'.stl', process=True)
    v = np.asarray(m.vertices, dtype=np.float64); f = np.asarray(m.faces, dtype=np.int64)
    if target < len(f):
        v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=1-target/len(f))
    mm = trimesh.Trimesh(v, f, process=True)
    mm.remove_unreferenced_vertices()
    V = np.asarray(mm.vertices, dtype=np.float64); F = np.asarray(mm.faces, dtype=np.int64)
    V = np.stack([V[:,0], V[:,2], -V[:,1]], 1)
    return k, V, F

def main():
    rows = [l.rstrip('\n').split('\t') for l in open('/home/claude/bp3d_index.tsv')]
    items = []
    for k, n, s in rows:
        r = translate(n)
        if not r or isinstance(r, str): continue
        items.append(dict(id=k, en=n, n=r[0], k=r[1], s=r[2], r=r[3], side=r[4], g=GROUP(r[2]), of=nfaces(k)))
    os.makedirs(OUT, exist_ok=True)
    manifest = {'credit': 'BodyParts3D, © The Database Center for Life Science, licença CC BY-SA 2.1 Japão. Malhas simplificadas para a web.', 'groups': {}}
    for g in BUDGET:
        its = [i for i in items if i['g'] == g]
        w = np.array([i['of'] ** 0.62 for i in its]); w = w / w.sum()
        targets = [int(max(min(i['of'], 240), BUDGET[g] * wi)) for i, wi in zip(its, w)]
        with Pool(8) as p:
            res = p.map(work, [(i['id'], t) for i, t in zip(its, targets)])
        allv = np.concatenate([r[1] for r in res])
        mn = allv.min(0); ext = allv.max(0) - mn
        buf = bytearray(b'CRP1' + struct.pack('<I', len(res)) + struct.pack('<3f', *mn) + struct.pack('<3f', *ext))
        meshes = []; totf = 0
        for it, (k, V, F) in zip(its, res):
            q = np.clip(np.round((V - mn) / ext * 65535), 0, 65535).astype('<u2')
            idx32 = len(V) > 65535
            idx = F.reshape(-1).astype('<u4' if idx32 else '<u2')
            buf += struct.pack('<IIB3x', len(V), len(idx), 1 if idx32 else 0)
            buf += q.tobytes()
            while len(buf) % 4: buf += b'\0'
            buf += idx.tobytes()
            while len(buf) % 4: buf += b'\0'
            c = V.mean(0)
            meshes.append(dict(id=it['id'], n=it['n'], k=it['k'], s=it['s'], r=it['r'], side=it['side'], c=[round(float(x),1) for x in c]))
            totf += len(F)
        open(f'{OUT}/{g}.bin', 'wb').write(bytes(buf))
        manifest['groups'][g] = dict(file=f'atlas/{g}.bin', bytes=len(buf), faces=totf, meshes=meshes)
        print(g, len(meshes), totf, round(len(buf)/1e6, 2), 'MB', flush=True)
    json.dump(manifest, open(f'{OUT}/manifest.json', 'w'), ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__':
    main()
