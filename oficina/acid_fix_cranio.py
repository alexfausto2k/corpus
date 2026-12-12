"""Correções do lote 'cranio' (reg cabeca/pescoco), revisão de dez/2026.
FIX = {id: dict(m=id da malha, p=[x,y,z] mm, r=raio, como=regra/fonte[, solto=True]) ou None}
Valores calculados sobre as malhas do atlas (raios e contatos entre ossos); fontes: Moore 7ª ed. (páginas do PDF enviado).
Itens que não estão aqui foram conferidos e mantidos (ver oficina/revisao/cranio.md)."""

FIX = {
    # --- corrigidos (posição antiga errada) ---
    'forame-magno': dict(m='FMA52735', p=[0.0, 1494.0, 71.0], r=12, solto=True,
        como='centro da abertura do forame magno na malha do occipital (furo de x -17..16, z 53..88); o ponto antigo (z 90.8) estava na borda anterior (básio)'),
    'forame-jugular': dict(m='FMA52738', p=[-35.4, 1506.4, 85.0], r=7,
        como='extremidade lateral da fissura petro-occipital (contato temporal-occipital), lateral ao côndilo e posterior ao ápice petroso (Moore p.994 e 999); o ponto antigo estava na ponta do processo estiloide (y 1486)'),
    'protuberancia-occipital-interna': dict(m='FMA52735', p=[0.0, 1512.0, 27.6], r=7,
        como='face interna (cerebral) da escama do occipital na linha mediana, na altura da linha nucal superior/protuberância externa; o ponto antigo estava no clivo (z 110)'),
    'fovea-pterigoidea': dict(m='FMA52748', p=[-40.9, 1501.0, 111.3], r=5,
        como='face anteromedial do colo do processo condilar (raio do centro do colo para ant+med); o ponto antigo estava no topo da cabeça da mandíbula (Moore, Quadro 7.11)'),
    'lamina-cribriforme': dict(m='FMA52740', p=[-7.5, 1531.1, 157.0], r=6,
        como='lâmina horizontal do etmoide, lateral à crista etmoidal e abaixo do seu topo (raio de cima); o ponto antigo estava sobre a própria crista (Moore p.994)'),
    'fissura-orbital-inferior': dict(m='FMA53649', p=[-25.7, 1514.7, 142.6], r=6,
        como='borda posterior do assoalho orbital (maxila), face a face com a face orbital da asa maior do esfenoide (Moore p.1067); o ponto antigo estava na tuberosidade da maxila, fora da órbita'),
    # --- novos (estavam em faltam) ---
    'fissura-orbital-superior': dict(m='FMA52736', p=[-18.5, 1536.0, 129.5], r=5, solto=True,
        como='centro da fenda entre asa menor e asa maior vista no esfenoide (raios de frente); lateral e logo abaixo do canal óptico (Moore p.999)'),
    'forame-redondo': dict(m='FMA52736', p=[-16.6, 1528.4, 122.5], r=3.5, solto=True,
        como='furo anteroposterior na raiz da asa maior, abaixo da extremidade medial da fissura orbital superior (Moore p.999)'),
    'forame-oval': dict(m='FMA52736', p=[-23.8, 1515.5, 110.4], r=4, solto=True,
        como='furo vertical na asa maior (raios de cima), posterolateral ao forame redondo (Moore p.999)'),
    'forame-lacerado': dict(m='FMA52738', p=[-12.2, 1518.1, 100.5], r=6,
        como='encontro do ápice da parte petrosa com o esfenoide e o occipital (basilar), posterolateral à fossa hipofisial (Moore p.997 e 999)'),
    'fossa-incisiva': dict(m='FMA53649', p=[-1.5, 1482.6, 171.5], r=4,
        como='linha mediana do palato duro, logo atrás dos incisivos centrais (Moore p.992)'),
    # --- sem posição segura, ficam fora: forame-espinhoso, canal-carotico, meato-acustico-interno ---
}
