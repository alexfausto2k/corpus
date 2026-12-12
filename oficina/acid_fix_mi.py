"""Correções do lote 'mi' (membro inferior), revisão de dez/2026. Ver oficina/revisao/mi.md.
FIX = {id: dict(m, p, r, como) ou None (None = remover a marcação)}. Só os acidentes alterados aparecem aqui."""
FIX = {
    # Moore 7ª ed., p. 628: tubérculo de Gerdy = projeção anterolateral do côndilo lateral da tíbia, inferior à face articular.
    # O ponto antigo ficava a só 10 mm da tuberosidade da tíbia (face anterior, quase na linha média); novo ponto na curva anterolateral do côndilo lateral
    # (x = -101: o côndilo lateral vai até x ≈ -110 neste nível), mesma altura (y 378), sobre a superfície da malha (raio de frente para trás).
    'tuberculo-gerdy': dict(m='FMA24477', p=[-101.0, 378.0, 90.2], r=8.0,
                            como='face anterolateral do côndilo lateral, abaixo da face articular (Moore p. 628); raio sobre a malha em x=-101, y=378'),
    # Moore p. 632: o sulco do fibular longo está ANTERIOR à tuberosidade do cuboide (faces lateral e inferior).
    # O ponto antigo (extremo inf+0.3lat) caía sobre a crista/tuberosidade (parte mais baixa da face plantar, z 75-88); novo ponto à frente dela, na face plantar lateral.
    'sulco-cuboide': dict(m='FMA24528', p=[-104.0, 16.8, 96.0], r=6.0,
                          como='face plantar lateral, anterior à tuberosidade do cuboide (Moore p. 632); raio de baixo para cima em x=-104, z=96'),
}
