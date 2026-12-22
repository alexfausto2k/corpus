from formas import *
def sacro(a0,a1,ro,th,r=1.7,cav=1.0,tip=3.2):
    # sacro: começa com a largura da lombar e afina até a ponta, curvando para dentro
    n=40;out=[];inn=[]
    for i in range(n+1):
        t=i/n;a=a0+(a1-a0)*t;w=th*(1-t)**.75+tip*(1-(1-t)**.75);c=ro-th/2-1.2*t*t*1.2+ (th-w)*.12
        out.append(P(a,c+w/2));inn.append(P(a,c-w/2))
    f=lambda t:4*t*(1-t)
    end=[P(a0+math.degrees(cav*.8*f(i/12)/(ro-th/2)),ro-th+th*i/12) for i in range(13)]
    return rnd(Polygon(out+inn[::-1]+end).buffer(0),r)
def logo(F,H,n=5,a0=47,a1=268,sac=52,gap=6.6,ro=33,th0=11.5,th=1.0,g=.13,rc=40.5,cw=5.2,e=None,cy=0,cx=0,bulbo=1.32,r=2.3,cav=1.2):
    w=[1+g*i for i in range(n)];k=(a1-a0-gap*(n-1))/sum(w);a=a0;o='';M=[]
    for i in range(n):
        b=a+w[i]*k;o+=path(body(a,b,ro-th0-th*i,ro,cav,r),F);M.append((a,b));a=b+gap
    o+=path(sacro(a,a+sac,ro,th0+th*n,min(r,1.55)),F)
    e=e or M[-1][1]-6;s=a0-4
    o+=f'<path d="M{P(s,rc)[0]:.2f} {P(s,rc)[1]:.2f}A{rc} {rc} 0 {1 if e-s>180 else 0} 0 {P(e,rc)[0]:.2f} {P(e,rc)[1]:.2f}" fill="none" stroke="{H}" stroke-width="{cw}" stroke-linecap="round"/>'
    x,y=P(s-2,rc);o+=f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{cw*bulbo:.2f}" fill="{H}"/>'
    return f'<g transform="translate({cx} {cy})">{o}</g>'
