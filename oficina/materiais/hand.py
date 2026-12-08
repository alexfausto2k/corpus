import json, sys
from PIL import Image
def peca(src, tag, p, pid, r, t, v, labels, nota=None):
    im=Image.open(f'full_{tag}_{p}.jpg'); s=1400/max(im.size); im=im.resize((int(im.width*s),int(im.height*s)))
    f=f'img/lab2/{pid}.webp'; im.save('/home/claude/corpus/'+f,'WEBP',quality=74)
    m=[]
    for L in labels:
        n,(x,y,w,h)=L[0],L[1]; d=dict(n=n,x=round(x+w/2,1),y=round(y+h/2,1),box=[x,y,w,h])
        if len(L)>2: d['note']=L[2]
        m.append(d)
    o=dict(id=pid,r=r,t=t,v=v,img=f,m=m)
    if nota: o['nota']=nota
    return o
