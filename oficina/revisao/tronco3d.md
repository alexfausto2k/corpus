# Modelo 3D próprio do tronco encefálico e do cerebelo (13/12/2026)

Tudo aqui é público (GitHub Pages): imagens e geometria feitas pelo Corpus. Base: malhas BodyParts3D (CC BY-SA 2.1 JP) do pacote `neuro`. Os PDFs do modelo 2B.3D.4U e do roteiro do Prof. Erivan foram usados só como lista de estruturas; nada deles foi copiado.

## Arquivos
- `oficina/tronco3d.py` → `data/tronco.json` (nervos como tubos, coto da medula, fissuras, âncoras de rótulos/alfinetes).
- `js/views/atlas_tronco.js` (modo do atlas; rotas `#atlas-tronco` e `#atlas-tronco:<vista>`, vistas ant, post, lat, inf, csup, cinf, cant, cpost).
- `oficina/tronco_pranchas.py` → `img/tronco/*.webp` + `data/lab_tronco.json` (8 pranchas, 82 alfinetes). `--conf <pasta>` grava as pranchas com alfinetes numerados e nomes, para conferir.

## Como cada origem foi posta (conferido em Machado, cap. 5, p. 47–48 do PDF: "p-051/052/054/055" do OCR; e no roteiro)
| Nervo | Origem aparente (Machado) | Como foi medido na malha |
|---|---|---|
| III | sulco medial do pedúnculo cerebral, fossa interpeduncular | raio de medial para lateral sobre o pedúnculo cerebral, y 1543,5 (acima da borda superior da ponte) |
| IV | dorsal, caudal ao colículo inferior | raio de trás sobre mesencéfalo/ponte em x ±2,6, y 1535,9 (abaixo do colículo inferior, 1537–1544); contorna o pedúnculo a ~2 mm |
| V | limite ponte / pedúnculo cerebelar médio; raiz sensitiva maior e motora menor | raio lateral na ponte, y 1526 (sensitiva, r 2 mm) e y 1528,9 (motora, r 0,75 mm, súpero-medial) |
| VI | sulco bulbopontino, entre a ponte e a pirâmide | raio frontal em x ±3,4, y 1512,6; sobe à frente da ponte |
| VII, intermédio, VIII | sulco bulbopontino lateral; VII medial ao VIII, intermédio entre eles; VIII junto ao flóculo | raio lateral em y 1513,0 com z 81,6 / 79,9 / 77,6 (de medial-anterior para lateral-posterior) |
| IX, X, XI (raiz craniana) | sulco lateral posterior (pós-olivar) | concavidade do contorno de cortes horizontais do bulbo atrás da oliva (janela −24° a 12°), IX em y 1510,5–1509,5, X 1508–1503,5, XI 1501,5–1498,5 |
| XII | sulco lateral anterior (pré-olivar), ventral à oliva | concavidade entre pirâmide e oliva (janela 18° a 54°), 5 filamentos y 1509,5–1501,5 |
| XI (raiz espinal) | sobe ao lado da medula, entra pelo forame magno | tubo ao lado do coto da medula até o tronco do XI |
| II | coto do nervo óptico | linha central da malha do nervo óptico do BodyParts3D, só os primeiros ~11 mm (a malha original fica escondida) |

Trajetos são esquemáticos (raízes cortadas a 1–2 cm, afastadas da superfície).

## Cerebelo
- Fissura horizontal: margem lateral e posterior (ponto mais afastado do eixo vertical), ajustada ao sulco mais fundo a até 4,5 mm; termina perto do pedúnculo cerebelar médio. Confiável como margem.
- Fissura prima: APROXIMADA. A malha é lisa; parte da incisura mais funda do vérmis superior logo atrás do cume (−1,5; 1545; 57) e segue pelo sulco raso mais próximo em cortes parassagitais. Fica como linha no 3D (com aviso), mas NÃO virou alfinete.
- Flóculo: o lóbulo pequeno logo atrás/abaixo do corte dos pedúnculos (vista anterior do cerebelo), como em Machado ("logo atrás do pedúnculo cerebelar inferior"). Nódulo: vérmis visível sob o teto do IV ventrículo (região).
- Vérmis e hemisférios: sem linha de limite (na face superior o vérmis é pouco separado, Machado).

## Alfinetes por prancha (ver `data/lab_tronco.json`)
ant 20, inf 11, lat 16, post 18, csup 5, cpost 5, cinf 4, cant 3. Visibilidade testada por raio da câmera; os ocultos saem.

## Fora (sem segurança ou não representáveis no modelo)
- Malha não tem: colículo facial, eminência medial, trígonos do hipoglosso e do vago, área vestibular, véu medular superior, tênias, área postrema, forame cego, sulco limitante; estruturas internas (núcleos, tratos, lemniscos, substância negra) e cortes da medula/mesencéfalo; lóbulos do vérmis (língula, cúlmen, declive etc.) e fissuras menores; filamentos de C1/C2 (não desenhados).
- Fissura prima, fissura póstero-lateral: sem alfinete. Nervo intermédio: só no 3D (nas pranchas ficava colado ao VII e VIII).
- Fossa interpeduncular: no 3D tem rótulo, mas na prancha inferior fica escondida pelos corpos mamilares.
- Hipotálamo (volume), tálamo, epitálamo e corpos geniculados ficam ocultos no modo (o pedido era a face inferior do diencéfalo: quiasma, tratos, túber cinéreo, corpos mamilares).

## Limites
- Um indivíduo; bulbo inclinado como no corpo (o coto da medula segue o eixo dos centros dos cortes; há um pequeno degrau na face anterior porque a frente do bulbo é mais inclinada que o eixo).
- Pedúnculos cerebelares: superfícies de corte das malhas (o superior é o relevo da malha da ponte/mesencéfalo).
