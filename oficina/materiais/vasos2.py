import numpy as np, json
from PIL import Image
from scipy import ndimage
def blobs(p, color):
    c=np.asarray(Image.open(f'/home/claude/corpus/img/aulas/vasos_{p:02d}.webp').convert('RGB')).astype(int)
    if color=='blue': m=(c[...,2]>180)&(c[...,0]<90)&(c[...,1]>110)&(c[...,1]<210)
    else: m=(c[...,0]>190)&(c[...,1]<70)&(c[...,2]<70)
    l,n=ndimage.label(ndimage.binary_dilation(m,iterations=2)); out=[]
    for i in range(1,n+1):
        q=np.where(l==i)
        if len(q[0])<600: continue
        ys,xs=q; cx,cy=xs.mean(),ys.mean()
        # ponta: extremo do eixo principal do lado mais estreito (cabeça da seta é larga, então usa o lado oposto da cauda? usa o lado com mais pixels = cabeça)
        X=np.c_[xs-cx,ys-cy]; u=np.linalg.svd(X,full_matrices=False)[2][0]; t=X@u
        head=1 if (t>0).sum()>(t<0).sum() else -1
        tip=np.array([cx,cy])+u*(t.max() if head>0 else t.min())
        out.append(dict(x=round(100*tip[0]/c.shape[1],1),y=round(100*tip[1]/c.shape[0],1),cx=round(100*cx/c.shape[1],1),cy=round(100*cy/c.shape[0],1),n=len(q[0])))
    return out
R={}
for p in [2,4,6,8,10,12,14,16,18,20]: R[p]=blobs(p,'red')
for p in [22,24,26,28,30,32,34,36,38,40]: R[p]=blobs(p,'blue')
for p,v in R.items(): print(p,[(a['x'],a['y'],a['n']) for a in v])
json.dump(R,open('vasos_arrows.json','w'))
