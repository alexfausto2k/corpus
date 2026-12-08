import pypdfium2 as P, numpy as np, json, sys
from PIL import Image, ImageDraw
from scipy import ndimage
d=P.PdfDocument('/mnt/user-data/uploads/306e70f7-ANATO_OSTEOARTICULAR.pdf')
pages=[int(x) for x in sys.argv[1].split(',')]
for p in pages:
    pg=d[p-1]; w,h=pg.get_size(); im=pg.render(scale=1800/w).to_pil().convert('RGB'); a=np.asarray(im).astype(int)
    r,g,b=a[...,0],a[...,1],a[...,2]
    blue=(b>150)&(r<90)&(g>70)&(g<170)&(b-r>90)
    pink=(r>200)&(g<140)&(b>120)&(r-g>80)   # alguns slides usam rosa
    yel=(r>215)&(g>150)&(g<215)&(b<70)
    grn=(g>140)&(r<90)&(b<140)&(g-r>70)&(g-b>30)
    pts=[]
    for m,col in [(blue,'b'),(pink,'p'),(yel,'y'),(grn,'g')]:
        l,n=ndimage.label(ndimage.binary_closing(m,iterations=2))
        for i in range(1,n+1):
            ys,xs=np.where(l==i)
            if len(ys)<40: continue
            pts.append([round(100*xs.mean()/a.shape[1],1),round(100*ys.mean()/a.shape[0],1),col])
    mg=[]
    for t in pts:
        if any(abs(t[0]-u[0])<1.2 and abs(t[1]-u[1])<2 for u in mg): continue
        mg.append(t)
    pts=sorted(mg,key=lambda t:(round(t[1]/6),t[0]))
    f=f'img/lab2/osteo_{p:02d}.webp'; im.save('/home/claude/corpus/'+f,'WEBP',quality=74)
    v=im.copy(); dr=ImageDraw.Draw(v)
    for j,(x,y,c) in enumerate(pts):
        X=x*a.shape[1]/100; Y=y*a.shape[0]/100; dr.rectangle([X+6,Y-12,X+38,Y+12],fill=(200,0,0)); dr.text((X+10,Y-9),str(j+1),fill='white',font_size=18)
    v=v.resize((1250,int(v.height*1250/v.width))); v.save(f'os/n_{p:02d}.jpg',quality=80)
    json.dump(dict(img=f,pts=pts),open(f'os/p_{p:02d}.json','w'))
    print(p,len(pts))
