"""Calcula o contraste WCAG 2.x dos pares de tokens (claro e escuro)."""
import json, sys
def lin(c):
    c = c/255; return c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4
def L(h):
    h = h.lstrip('#'); r,g,b = (int(h[i:i+2],16) for i in (0,2,4)); return .2126*lin(r)+.7152*lin(g)+.0722*lin(b)
def cr(a,b):
    la, lb = sorted((L(a),L(b)), reverse=True); return (la+.05)/(lb+.05)
T = {
 'light': dict(bg='#eef2ec', sf1='#ffffff', sf2='#f6f9f5', sf3='#e3eae1', ink1='#14211b', ink2='#3b4c44', mut='#5c6d65', line='#dce4da', line2='#c6d2c4',
   pr='#1d6b4c', pr_soft='#dcefe3', pr_ink='#13513a', pr_on='#ffffff', ac='#b52f66', ac_soft='#fbe7ef', ac_ink='#9c2457',
   ok='#2b7a2f', ok_soft='#e2f3df', warn='#8f5b00', warn_soft='#fcefd6', bad='#c0331f', bad_soft='#fde8e4'),
 'dark': dict(bg='#0b1310', sf1='#121c18', sf2='#18241f', sf3='#213029', ink1='#e5eee8', ink2='#b7c6bd', mut='#8b9d93', line='#22302a', line2='#30433a',
   pr='#7ccf9f', pr_soft='#163527', pr_ink='#a3e2bd', pr_on='#08241a', ac='#f08bb3', ac_soft='#3b1828', ac_ink='#f6a9c7',
   ok='#93d77f', ok_soft='#1a3319', warn='#f0b75a', warn_soft='#36270f', bad='#ff8b7b', bad_soft='#3d1913'),
}
PAIRS = [('ink1','bg'),('ink1','sf1'),('ink2','sf1'),('mut','sf1'),('mut','bg'),('mut','sf2'),('pr','sf1'),('pr','bg'),('pr_on','pr'),('pr_ink','pr_soft'),
         ('ac','sf1'),('ac_ink','ac_soft'),('ok','sf1'),('ok','ok_soft'),('warn','sf1'),('warn','warn_soft'),('bad','sf1'),('bad','bad_soft'),('line2','sf1')]
SYS = {  # sistema: (claro: fundo do ícone, traço) (escuro: fundo, traço)
 'geral':        ('#e7ecea','#3f5550','#1f2b28','#b4c6c0'),
 'esqueletico':  ('#f3ecdc','#7a5d1e','#2c261a','#e3c98f'),
 'articular':    ('#e3edf3','#2f5f7d','#172a35','#9cc7e2'),
 'muscular':     ('#fbe4e4','#a52a37','#381a1d','#f59aa3'),
 'cardiovascular':('#fde3df','#b42318','#3a1712','#ff9c8c'),
 'respiratorio': ('#e1f1f6','#1f6680','#132c35','#8fd0e6'),
 'digestorio':   ('#fbecd6','#8c5200','#35250f','#f2bd6b'),
 'urinario':     ('#f6f2cf','#6e6200','#2d2b10','#e0d36a'),
 'genital':      ('#f6e5f3','#8e2f80','#33182f','#eba3df'),
 'nervoso':      ('#fbf0c9','#7a5a00','#33290c','#f4cf55'),
 'neuro':        ('#ebe7fb','#5640b8','#221d3d','#b9adf7'),
 'endocrino':    ('#fde9dc','#a2440c','#3a2113','#ffb084'),
 'linfatico':    ('#e2f2e2','#2f6f33','#16301a','#98d79b'),
 'sentidos':     ('#dff2f1','#0e6b66','#102f2d','#7fd6cf'),
 'tegumentar':   ('#f7e8df','#8a4b2c','#33231b','#e8b597'),
 'topografica':  ('#e5efe9','#356650','#182c23','#9fd0b6'),
 'seccional':    ('#e6eaf6','#3d55a0','#1a2138','#a9b9f0'),
}
out = {}
for th, t in T.items():
    print(f'== {th}')
    for a,b in PAIRS:
        v = cr(t[a], t[b]); out[f'{th}:{a}/{b}'] = round(v,2)
        print(f'{a:8s} {t[a]} on {b:8s} {t[b]}  {v:5.2f}', '' if v>=4.5 else ('(>=3 ui)' if v>=3 else 'LOW'))
print('== sistemas  claro(traço/fundo)  escuro(traço/fundo)  escuro(fundo/sf1 do card)')
for k,(lb,lf,db,df) in SYS.items():
    a, b = cr(lf,lb), cr(df,db); print(f'{k:15s} {a:5.2f}  {b:5.2f}', '' if min(a,b)>=4.5 else 'LOW')
    out[f'sys:{k}'] = (round(a,2), round(b,2))
json.dump(out, open('/home/claude/ux/mockup/contraste.json','w'), indent=0)
