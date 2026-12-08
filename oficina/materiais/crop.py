import sys
from PIL import Image, ImageDraw
f,x0,y0,x1,y1,out=sys.argv[1],*map(float,sys.argv[2:6]),sys.argv[6]
im=Image.open(f); W,H=im.size
c=im.crop((int(x0*W/100),int(y0*H/100),int(x1*W/100),int(y1*H/100)))
if c.width<700: c=c.resize((700,int(c.height*700/c.width)))
sx=c.width/(x1-x0); sy=c.height/(y1-y0); d=ImageDraw.Draw(c)
for k in range(int(x0)+1,int(x1)+1):
    X=(k-x0)*sx; 
    if k%2==0: d.line([(X,0),(X,c.height)],fill=(0,255,255) if k%10==0 else (255,255,0)); d.text((X+2,2),str(k),fill=(0,255,255))
for k in range(int(y0)+1,int(y1)+1):
    Y=(k-y0)*sy
    if k%2==0: d.line([(0,Y),(c.width,Y)],fill=(0,255,255) if k%10==0 else (255,255,0)); d.text((2,Y+2),str(k),fill=(0,255,255))
c.save(out,quality=85)
