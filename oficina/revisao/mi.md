# Revisão lote "mi" (membro inferior), 39 acidentes

Fonte: Moore 7ª ed. (páginas = página do PDF). Conferência visual com `acid_revisar.py` (10 folhas). Correções de posição em `oficina/acid_fix_mi.py`.

## Posições corrigidas (2)
| id | problema | correção | fonte |
|---|---|---|---|
| tuberculo-gerdy | ponto a 10 mm da tuberosidade da tíbia, quase na linha média da face anterior | p = [-101, 378, 90.2] na curva anterolateral do côndilo lateral (raio sobre a malha) | Moore p. 628: projeção anterolateral do côndilo lateral, inferior à face articular |
| sulco-cuboide | ponto caía na crista/tuberosidade do cuboide (parte mais baixa da face plantar) | p = [-104, 16.8, 96], face plantar lateral, à frente da tuberosidade | Moore p. 632: o sulco do fibular longo fica anterior à tuberosidade do cuboide, nas faces lateral e inferior |

## Posições conferidas e mantidas (37)
Fêmur: trocanter maior, trocanter menor (Moore p. 626), linha áspera, tubérculo do adutor, cabeça, colo, linha e crista intertrocantérica, fossa trocantérica, tuberosidade glútea, fossa intercondilar. Tíbia: tuberosidade, pata de ganso, eminência intercondilar, linha do sóleo, maléolo medial, sulco maleolar, incisura fibular, margem anterior. Fíbula: cabeça (ápice), colo, maléolo lateral, sulco maleolar lateral. Pé: tuberosidade do calcâneo, sustentáculo (Moore p. 631), tuberosidade do navicular, base do 5º metatarsal, cuneiforme medial, tróclea e cabeça do tálus. Regiões ("solto"): lacunas dos músculos e dos vasos, canal e hiato dos adutores, fossa poplítea, túnel do tarso (pontos no espaço junto ao osso, aceitos como região aproximada).

## Dúvidas (não alteradas, sem base para mudar)
- hiato-dos-adutores: Moore p. 666 diz "imediatamente lateral e superior ao tubérculo do adutor". O ponto está 70 mm acima e 31 mm lateral ao tubérculo (terço distal do fêmur, face posterior). Provavelmente alto demais, mas o livro não dá distância. Sugestão: descer para ~y 480-500 se o estudante achar alto.
- fovea-cabeca-femur: Moore p. 626 só diz "depressão medial da cabeça". O ponto está medial e ligeiramente anterior ao centro da cabeça (ajuste de esfera: centro [-81.7, 820, 93.2], r 23); em geral a fóvea é póstero-inferior ao centro, mas isso não está no Moore. Malha grosseira não mostra a depressão.
- cabeca-femur, fovea: a mira fica escondida atrás do acetábulo nas vistas de perto (está certa, dentro da articulação).
- tunel-do-tarso e fossa-poplitea: pontos no espaço (região), ancorados na tíbia/fêmur; OK como região, mas não são ponto de osso.
- cabeca-fibula: marca o ápice (extremo sup); serve como fixação do bíceps e do LCF, mas não é o centro da cabeça.

## Texto de landmarks.json: correções propostas (não editei o json)
1. linha-intertrocantérica, campo c: "parte superior do vasto medial" -> "vasto medial (origem proximal)". Moore Quadro 5.3.II (p. 661): vasto medial nasce da linha intertrocantérica e do lábio medial da linha áspera; vasto lateral, do trocanter maior e do lábio lateral. Não há "parte superior".
2. trocanter-maior, campo c: "vasto lateral logo abaixo" -> "vasto lateral (origem no trocanter maior e no lábio lateral da linha áspera)". Moore p. 661.
3. fossa-trocanterica, campo cl: "Piriforme, gêmeos e obturador interno prendem-se logo acima, na margem superior do trocanter maior" -> "O piriforme prende-se na margem superior do trocanter maior; o obturador interno e os gêmeos prendem-se à face medial (fossa trocantérica, tendão comum)". Moore Quadro 5.6 (p. 681) e nota b. O campo c de trocanter-maior ("obturador interno e gêmeos, face medial") já concorda com isso. Divergência a registrar com `var`, pois outras fontes colocam o obturador interno/gêmeos na face medial do trocanter, sem usar a fossa.
4. Demais textos conferidos (glúteo médio/mínimo/piriforme, quadrado femoral no tubérculo quadrado, bíceps na face lateral da cabeça da fíbula, iliofemoral, ligamentos cruzados, retináculo e nervo tibial entre maléolo medial e calcâneo, hiato dos adutores, lacunas, tróclea do tálus mais larga à frente, sustentáculo, tuberosidade do navicular): sem erro. Não consegui conferir no texto extraído: inserções do fibular terceiro (base do 5º metatarsal) e as relações do nervo cutâneo femoral lateral na lacuna dos músculos (Moore p. 679 só cita o nervo femoral); deixados como estão.
