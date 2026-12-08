import pypdfium2 as P, numpy as np, json
from PIL import Image
from scipy import ndimage
d=P.PdfDocument('/mnt/user-data/uploads/4e4405ff-Revis_o_anatomia_-_vasos_da_ceba_a_e_pesco_o.pdf')
res=[]
for p in range(2,42,2):
    pg=d[p-1]; w,h=pg.get_size(); im=pg.render(scale=1600/w).to_pil().convert('RGB'); a=np.asarray(im).astype(int)
    # foto: região não-bege (fundo do slide ~ (240,237,228))
    bg=(abs(a[...,0]-240)<14)&(abs(a[...,1]-237)<14)&(abs(a[...,2]-228)<16)
    ys,xs=np.where(~bg[:, int(.05*a.shape[1]):]); xs=xs+int(.05*a.shape[1])
    # bbox do maior bloco não-fundo
    m=~bg; m[:, :int(.05*a.shape[1])]=False
    lab,n=ndimage.label(ndimage.binary_opening(m,iterations=3)); sz=ndimage.sum(m,lab,range(1,n+1)); k=int(np.argmax(sz))+1
    yy,xx=np.where(lab==k); x0,x1,y0,y1=xx.min(),xx.max(),yy.min(),yy.max()
    crop=im.crop((x0,y0,x1,y1)); c=np.asarray(crop).astype(int)
    red=(c[...,0]>190)&(c[...,1]<70)&(c[...,2]<70)
    rl,rn=ndimage.label(ndimage.binary_dilation(red,iterations=2)); arrows=[]
    for i in range(1,rn+1):
        q=np.where(rl==i)
        if len(q[0])<40: continue
        arrows.append(dict(x=round(100*q[1].mean()/c.shape[1],1),y=round(100*q[0].mean()/c.shape[0],1),n=len(q[0])))
    f=f'img/aulas/vasos_{p:02d}.webp'; crop.save('/home/claude/corpus/'+f,'WEBP',quality=74)
    t=d[p].get_textpage().get_text_range().strip()  # página seguinte = resposta
    res.append(dict(p=p,img=f,arrows=arrows,ans=t,size=crop.size))
json.dump(res,open('vasos_raw.json','w'),ensure_ascii=False)
for r in res: print(r['p'],r['size'],[(a['x'],a['y'],a['n']) for a in r['arrows']],'|',r['ans'].replace('\n',' / ')[:120])
