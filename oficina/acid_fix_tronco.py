"""Correções dos acidentes do tronco (reg dorso/torax/pelve), revisão de dez/2026.
FIX = {id: dict(m, p, r, como) | None}. Mesclar sobre data/acidentes3d.json['a'] (None = remover).
Pontos conferidos com oficina/acid_revisar.py e por cortes das malhas (ver oficina/revisao/tronco.md).
Os hiatos usam a malha do diafragma (musculos, FMA13295); o hiato aórtico continua sem posição."""
FIX = {
    # incisura isquiática maior: o piriforme a ocupa quase toda (Moore, p. região glútea); acima dele = supra, abaixo dele e acima da espinha isquiática = infra.
    # A marcação antiga do infra (y=813.9) ficava ABAIXO da espinha isquiática (y=829.5), na borda posterior do acetábulo/corpo do ísquio.
    'forame-isquiatico-maior-supra': dict(m='FMA16586', p=[-65.6, 864.3, 66.4], r=7,
        como='ponto mais fundo da incisura isquiática maior, acima da borda superior do piriforme (região entre estruturas)', solto=True),
    'forame-isquiatico-maior-infra': dict(m='FMA16586', p=[-47.4, 835.6, 55.2], r=6,
        como='borda da incisura isquiática maior, abaixo do piriforme e logo acima da espinha isquiática (região entre estruturas)', solto=True),
    # a antiga ficava sobre a face superior da lâmina/massa lateral (extremo sup = fóvea articular superior), não no sulco do arco posterior
    'sulco-arteria-vertebral': dict(m='FMA12519', p=[-22.0, 1479.0, 67.0], r=4,
        como='face superior do arco posterior do atlas, atrás da massa lateral, ~22 mm da linha mediana (raio vertical na malha)'),
    # diafragma (malha FMA13295): VCI atravessa o centro tendíneo (a malha da VCI emerge na cúpula, à direita e à frente do esôfago)
    'forame-veia-cava': dict(m='FMA13295', p=[-14.8, 1198.0, 115.1], r=8,
        como='passagem: veia cava inferior emerge da cúpula do diafragma (centro da extremidade superior da malha da VCI)', solto=True),
    # esôfago deixa a malha do diafragma (distância ao diafragma sobe de 1 para 8 mm) em y~1190, na linha mediana
    'hiato-esofagico': dict(m='FMA13295', p=[2.5, 1188.0, 95.4], r=7,
        como='passagem: esôfago atravessa o diafragma (ponto em que a malha do esôfago deixa a do diafragma)', solto=True),
    # 'hiato-aortico': sem posição segura (a aorta segue colada à malha dos pilares por ~100 mm; o ligamento arqueado mediano não existe no modelo)
}
