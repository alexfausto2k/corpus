import math
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
CX=CY=50
def P(a,r):return (CX+r*math.cos(math.radians(a)),CY-r*math.sin(math.radians(a)))
def rnd(g,r):return g.buffer(-r,quad_segs=24).buffer(r,quad_segs=24)
def path(g,f):
    g=g.simplify(.03);gs=getattr(g,'geoms',[g]);d=''
    for q in gs:
        d+='M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in list(q.exterior.coords)[:-1])+'Z'
    return f'<path d="{d}" fill="{f}"/>'
def body(a0,a1,ri,ro,cav=1.0,r=1.9):
    n=24;c=[]
    f=lambda t:4*t*(1-t)
    ang=lambda r_,d:math.degrees(d/r_)
    for i in range(n+1):t=i/n;c.append(P(a0+(a1-a0)*t,ro-cav*.55*f(t)))
    for i in range(n+1):t=i/n;rr=ro+(ri-ro)*t;c.append(P(a1-ang(rr,cav*.8*f(t)),rr))
    for i in range(n+1):t=i/n;c.append(P(a1+(a0-a1)*t,ri+cav*.9*f(t)))
    for i in range(n+1):t=i/n;rr=ri+(ro-ri)*t;c.append(P(a0+ang(rr,cav*.8*f(t)),rr))
    return rnd(Polygon(c).buffer(0),r)
def mark(F,H,n=7,a0=50,a1=322,gap=6,ro=30,cord=True,procs=True,bulb=True,cw=3.4,rc=34.6,g=.12,th0=10.5,th=1.35,cav=1.1,fim=None,pl=6.4):
    w=[1+g*i for i in range(n)];k=(a1-a0-gap*(n-1))/sum(w);a=a0;o='';M=[]
    for i in range(n):
        b=a+w[i]*k;o+=path(body(a,b,ro-th0-th*i,ro,cav),F);M.append((a,b));a=b+gap
    if procs:
        for i,(a,b) in enumerate(M):
            m=(a+b)/2;s=(b-a);r0=rc+cw/2+2.6
            # processo espinhoso: gota inclinada para baixo (sentido da coluna)
            L=LineString([P(m-s*.16+s*.42*t,r0+1.4+(pl-2.6+.25*i)*t**1.25) for t in [j/12 for j in range(13)]])
            q=unary_union([Point(p).buffer((1.75+.12*i)*(1-.28*j/12),quad_segs=16) for j,p in enumerate(L.coords)]+[L.buffer(1.2)])
            o+=path(q,F)
    if cord:
        e=fim or M[-2][1]-4;s=a0-2
        o+=f'<path d="M{P(s,rc)[0]:.2f} {P(s,rc)[1]:.2f}A{rc} {rc} 0 {1 if e-s>180 else 0} 0 {P(e,rc)[0]:.2f} {P(e,rc)[1]:.2f}" fill="none" stroke="{H}" stroke-width="{cw}" stroke-linecap="round"/>'
        if bulb:x,y=P(s-3,rc);o+=f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{cw*1.35:.2f}" fill="{H}"/>'
    return o
