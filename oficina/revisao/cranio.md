# Revisão do lote "cranio" (reg cabeca/pescoco, 50 itens)

Páginas = número da página do PDF do Moore 7ª ed. enviado (pdftotext). Posições calculadas sobre as malhas (raios, contatos entre ossos, furos vistos por projeção) e conferidas com `acid_revisar.py`. Saída: `oficina/acid_fix_cranio.py` (11 entradas).

## Corrigidos (6)
| id | problema | correção | fonte |
|---|---|---|---|
| forame-magno | ponto em z 90.8 = borda anterior (básio), não o centro | centro do furo da malha: (0, 1494, 71) | Moore p.994 (forame magno no occipital); furo medido na malha x -17..16, z 53..88 |
| forame-jugular | ponto na ponta do estiloide (y 1486.7, a 5 mm do estiloide) | extremidade lateral da fissura petro-occipital, (-35.4, 1506.4, 85.0), lateral ao côndilo | p.994 (entre occipital e parte petrosa; canal carótico imediatamente anterior), p.999 (na base da crista petrosa) |
| protuberancia-occipital-interna | regra antiga pegava o clivo (z 110) | face interna da escama na linha mediana, (0, 1512, 27.6) | p.999 (crista occipital interna termina na protuberância interna) |
| fovea-pterigoidea | ponto no topo da cabeça da mandíbula | face anteromedial do colo, (-40.9, 1501.0, 111.3) | Quadro 7.11, p.1105 (cabeça inferior do pterigóideo lateral na fóvea, face anteromedial do colo do processo condilar) |
| lamina-cribriforme | ponto sobre a crista etmoidal (x -3.4) | lâmina lateral à crista, (-7.5, 1531.1, 157.0) | p.994 (de cada lado da crista etmoidal está a lâmina cribriforme) |
| fissura-orbital-inferior | ponto na tuberosidade da maxila (superfície posterior, fora da órbita) | borda posterior do assoalho orbital, (-25.7, 1514.7, 142.6), oposta à face orbital da asa maior | p.1067 (espaço entre as faces orbitais da maxila e do esfenoide) |

## Novos, antes em `faltam` (5)
| id | como foi achado | fonte |
|---|---|---|
| fissura-orbital-superior | fenda visível no esfenoide (raios de frente), centro (-18.5, 1536.0, 129.5); lateral e abaixo do canal óptico | p.999, p.1067 (canal óptico imediatamente medial à fissura) |
| forame-redondo | furo anteroposterior de 1 mm na raiz da asa maior, (-16.6, 1528.4, 122.5), abaixo da extremidade medial da fissura | p.999 |
| forame-oval | furo vertical na asa maior, (-23.8, 1515.5, 110.4), posterolateral ao redondo (7 mm lateral, 12 mm atrás) | p.999 |
| forame-lacerado | ápice da parte petrosa onde temporal, occipital e esfenoide se encontram (contato entre as três malhas), (-12.2, 1518.1, 100.5); posterolateral à fossa hipofisial | p.997 e 999 (artefato de crânio seco) |
| fossa-incisiva | linha mediana do palato, logo atrás do incisivo central (dente z 176-188), (-1.5, 1482.6, 171.5) | p.992 e 1121 |

## Continuam sem posição (3) e por quê
- forame-espinhoso: a malha não tem o furo (mapa de furos a 0,5 mm), só a borda posterior da asa maior. Só daria para pôr "10 mm posterolateral ao oval", o que seria inventado.
- canal-carotico: a malha do temporal é fechada, sem o canal e sem a carótida interna. Moore só diz "imediatamente anterior ao forame jugular" (p.994), pouco para um ponto.
- meato-acustico-interno: a face posterior da parte petrosa não mostra o meato; Moore: anterossuperior ao forame jugular (p.999). Sem base geométrica.
Ficam em `faltam`, para o estudante marcar no atlas.

## Conferidos e mantidos (36)
Corretos: canal-optico, canal-hipoglosso (borda anterolateral do forame magno, p.999), forame-estilomastoideo (posterior à base do estiloide, p.994), forame-supraorbital, forame-infraorbital, forame-mentual (abaixo do 2º pré-molar, p.988; os três formam linha quase vertical, x -24, -28, -24), forame-da-mandibula, processo-mastoide, processo-coronoide-mandibula, ramo-angulo-mandibula, processo-estiloide-temporal, corpo-do-hioide, glabela (ponto mais anterior da fronte, z 182.2), bregma, lambda, pterio, crista-etmoidal, forame-cego (anterior à crista, p.997), sela-turca, fossa-mandibular, meato-acustico-externo, condilo-occipital, processo-pterigoide, hamulo-pterigoideo, arco-zigomatico, linha-milo-hioidea, lingula-mandibula, incisura-mandibula, forame-palatino-maior, forames-etmoidais, fossa-glandula-lacrimal, fossa-saco-lacrimal, forame-zigomaticofacial (p.988).

### Dúvidas (aceitos, mas imprecisos)
- linha-nucal-superior e linha-nucal-inferior: a malha do occipital é uma cúpula lisa, sem as linhas. Os pontos vêm do contato muscular. A superior (y 1512, 20 mm acima do opístio) pode estar baixa; Moore (p.991) só diz que ela sai lateralmente da protuberância. A inferior fica a ~9 mm do opístio. Mesmo nível usado na protuberância interna (idem dúvida).
- espinhas-geniais: y 1439.6 fica a 4 mm da borda inferior; a espinha inferior (gênio-hióideo, Quadro 7.11) deve estar uns 5 mm mais alta. Mantido.
- forames-etmoidais: um ponto só para dois forames, ~5 mm à frente/abaixo da sutura frontoetmoidal esperada. Mantido.
- lingula-mandibula: posição relativa ao forame (acima e à frente) não consta no Moore; é anatomia usual. Mantido.
- processo-mastoide: ponto a 10 mm acima/11 mm lateral à ponta (y 1496); coberto pelo raio de 10 mm.

## Texto de landmarks.json
Sem erro encontrado nos 50 itens: passa/fixa/ref condizem com Moore (p.988, 992, 994, 997, 999, 1105, 1201). Observação: "forame-lacerado" poderia ganhar o aviso de Moore (p.997, nota do Quadro 7.2) de que a carótida interna passa sobre o forame, que em vida é fechado por cartilagem; hoje diz só "passa".

## Contagem
Conferidos 50: 42 já tinham ponto (36 corretos, 6 corrigidos) e 8 estavam em faltam (5 posicionados, 3 continuam sem posição). Removidos 0. Duvidosos entre os mantidos: 5 (linhas nucais, espinhas geniais, forames etmoidais, língula; mastoide só de precisão).
