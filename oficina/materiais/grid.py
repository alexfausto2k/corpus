import sys, pypdfium2 as P
from PIL import Image, ImageDraw
f, tag, pages, H = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv)>4 else 900
d=P.PdfDocument(f)
for p in [int(x) for x in pages.split(',')]:
    pg=d[p-1]; w,h=pg.get_size(); im=pg.render(scale=2200/max(w,h)).to_pil().convert('RGB')
    im.save(f'full_{tag}_{p}.jpg',quality=88)
    sm=im.resize((int(im.width*H/im.height),H)); dr=ImageDraw.Draw(sm)
    for k in range(1,20):
        x=sm.width*k/20; y=sm.height*k/20; c=(0,255,255) if k%2==0 else (255,255,0)
        dr.line([(x,0),(x,sm.height)],fill=c,width=1); dr.line([(0,y),(sm.width,y)],fill=c,width=1)
        if k%2==0: dr.text((x+2,2),str(k*5),fill=c); dr.text((2,y+2),str(k*5),fill=c)
    sm.save(f'g_{tag}_{p}.jpg',quality=80)
