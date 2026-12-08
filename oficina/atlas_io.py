"""Lê os pacotes do Atlas 3D (atlas/<grupo>.txt, base64 do formato CRP1) com as mesmas coordenadas do app (mm; x=esquerda do corpo, y=cima, z=frente)."""
import base64, json, struct, numpy as np, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def load(group):
    man = json.load(open(f'{R}/atlas/manifest.json'))
    G = man['groups'][group]
    b = base64.b64decode(open(f'{R}/{G["file"]}' if G['file'].startswith('atlas/') else f'{R}/atlas/{G["file"]}').read())
    assert b[:4] == b'CRP1'
    n, = struct.unpack_from('<I', b, 4); mn = np.array(struct.unpack_from('<3f', b, 8)); ex = np.array(struct.unpack_from('<3f', b, 20))
    o = 32; out = {}
    for i in range(n):
        nv, ni = struct.unpack_from('<II', b, o); i32 = b[o + 8]; o += 12
        q = np.frombuffer(b, dtype='<u2', count=nv * 3, offset=o).reshape(-1, 3); o += nv * 6; o += (-o) % 4
        idx = np.frombuffer(b, dtype='<u4' if i32 else '<u2', count=ni, offset=o).astype(np.int64); o += ni * (4 if i32 else 2); o += (-o) % 4
        V = mn + q.astype(np.float64) / 65535.0 * ex
        out[G['meshes'][i]['id']] = dict(meta=G['meshes'][i], V=V, F=idx.reshape(-1, 3))
    return out
