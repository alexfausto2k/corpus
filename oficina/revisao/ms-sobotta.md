# Membro superior: revisão contra o Sobotta (dez/2026)

Fonte principal: Sobotta, Atlas de Anatomia Humana, 21ª ed., vol. 1 (PDF do estudante, sem camada de texto; páginas lidas como imagem). Número de página = número impresso; no PDF = página + 7.
Pranchas de osteologia usadas: clavícula p. 167 (Figs. 290-292), escápula p. 168 (Figs. 293-296), úmero p. 169 (Figs. 297-299), ulna p. 174 (Figs. 308-310), rádio p. 175 (Figs. 311-313), ossos do antebraço p. 178 (Figs. 322-325), mão p. 179-180 (Figs. 326-328). Conferida também a p. 170 (ombro, Figs. 300-301): nenhum acidente ósseo novo.
Texto de `c`: legendas do Sobotta + Moore 7ª ed. (cap. 6, "Ossos do membro superior" e "Anatomia de superfície"; Quadros 6.5/6.6 (ombro e braço), 6.10, 6.11 (antebraço), 6.14 (mão); fratura de Colles).
Arquivos: `oficina/acid_novos_ms_sobotta.py` (NOVOS, 67 acidentes, não integrados ao landmarks.json), `oficina/acid_fix_ms.py` (FIX: +2 correções, +63 posições novas; FALTAM: 4), `oficina/acidentes3d.py` (passa a ler `FALTAM` dos acid_fix_*). Teste em memória (sem gravar data/): 246 marcados, só `processo-coronoide-ulna` e `troclea-umero` mudam entre os existentes, nada some.

## 1. Existentes (54): nome e osso contra o Sobotta
Rotulados no Sobotta com o mesmo nome (só a grafia antiga muda: "coracóide", "conóide", "estilóide", "supra-espinal" etc.): incisura da escápula, sulco intertubercular, colo cirúrgico, sulco do N. radial, sulco do N. ulnar, tubérculos maior e menor, processo coracoide, tubérculos supra e infraglenoidal, acrômio, epicôndilos, cristas supraepicondilares, olécrano, tuberosidade do rádio, processo estiloide do rádio, pisiforme, hâmulo do hamato, tubérculo conoide, sulco do M. subclávio, impressão do lig. costoclavicular, espinha, fossas supra/infraespinal e subescapular, ângulos inferior e superior, margem medial, cavidade glenoidal, colo anatômico, cristas dos tubérculos maior e menor, capítulo, tróclea, fossa do olécrano, incisuras troclear e radial, cabeça do rádio, escafoide, semilunar, tubérculo do trapézio. Osso correto em todos.

| item | problema | proposta | Sobotta |
|---|---|---|---|
| processo-coronoide-ulna | `n` "Processo coronoide e tuberosidade da ulna": o Sobotta rotula os dois separados; a marca 3D (contato do braquial, y 1028) estava 15 mm abaixo da ponta do processo, no lugar da tuberosidade | `n` = "Processo coronoide" (o `c` pode ficar: Moore, braquial no processo coronoide e na tuberosidade); marca levada à ponta (-211.5, 1043.5, 77.4); a posição antiga passa a `tuberosidade-ulna` (novo) | p. 174, Figs. 308-310; p. 178, Fig. 323 |
| tuberosidade-deltoidea | `n` "Tuberosidade para o músculo deltoide" (termo do Moore) | opcional: "Tuberosidade deltóidea" (Sobotta) | p. 169, Fig. 297 |
| linha-trapezoidea | Sobotta: "Linha trapezóide"; Moore: "linha trapezóidea" | manter (diferença só de forma) | p. 167, Fig. 291 |
| trapezio-osso | o id sugere o osso, mas é o "Tubérculo do trapézio" | manter o id (já usado); o osso inteiro entra como novo `trapezio` | p. 179, Fig. 326 |
| incisura-espinoglenoidal, colo-anatomico (texto), espaços/intervalo, fossa cubital, túnel do carpo, canal ulnar, tabaqueira | não rotulados nas pranchas de osteologia do Sobotta | sem mudança (base: Moore, revisão anterior em `ms.md`) | — |
| tubérculo maior (`c`) | conferido | correto: Fig. 299 marca as inserções do supraespinal, infraespinal e redondo menor | p. 169, Fig. 299 |

## 2. Posições 3D dos existentes
Corrigidos (em `acid_fix_ms.py`):
- **troclea-umero**: estava na parte posteroinferior, a 9 mm da fossa do olécrano (dúvida da revisão anterior). Agora na face anterior da tróclea (-203.0, 1050.0, 78.6), como na Fig. 297 (p. 169).
- **processo-coronoide-ulna**: ver tabela acima (p. 174, 178).

Mantidos e coerentes com o Sobotta: as 6 correções anteriores de `acid_fix_ms.py` (supraglenoidal, linha trapezóidea, crista do tubérculo maior, pisiforme, escafoide, semilunar) e as demais marcas. Dúvida antiga resolvida: **sulco-subclavio** no terço médio da face inferior está de acordo com a Fig. 291 (o rótulo aponta para o meio do corpo, entre o forame nutrício e o tubérculo conoide); fica.

## 3. Acidentes novos (67; rotulados no Sobotta e ausentes do landmarks.json)
Posição calculada com raios sobre a malha do osso (lado direito), conferida nos quadros de `acid_revisar.py` (folhas em /tmp/rev_ms*). Em ossos longos usei o eixo do osso (PCA) e a secção transversal (raios em 72 direções) para faces e margens, porque o corpo do úmero, rádio e ulna tem poucos vértices.

| osso | novos (id) | página | posição |
|---|---|---|---|
| Clavícula | extremidade-esternal-clavicula, face-articular-esternal-clavicula, corpo-clavicula, extremidade-acromial-clavicula, face-articular-acromial-clavicula, forame-nutricio-clavicula | 167 | 5 com posição; forame sem |
| Escápula | margem-superior-escapula, margem-lateral-escapula, angulo-lateral-escapula, angulo-do-acromio, colo-escapula, face-posterior-escapula, face-costal-escapula, face-articular-clavicular-acromio | 168 | 8 |
| Úmero | cabeca-umero, corpo-umero, margem-medial-umero, margem-lateral-umero, face-anteromedial-umero, face-anterolateral-umero, face-posterior-umero, fossa-coronoidea, fossa-radial, condilo-umero | 169 | 10 |
| Ulna | tuberosidade-ulna, crista-musculo-supinador, forame-nutricio-ulna, face-anterior-ulna, face-medial-ulna, face-posterior-ulna, margem-interossea-ulna, margem-posterior-ulna, margem-anterior-ulna (Fig. 324, p. 178), corpo-ulna, cabeca-ulna, circunferencia-articular-ulna, processo-estiloide-ulna | 174, 178 | 12; forame sem |
| Rádio | colo-radio, circunferencia-articular-radio, fovea-articular-radio, corpo-radio, forame-nutricio-radio, margem-interossea-radio, margem-anterior-radio, margem-posterior-radio, face-anterior-radio, face-posterior-radio, face-lateral-radio, tuberculo-dorsal-radio, sulcos-tendoes-extensores (asterisco da Fig. 312), incisura-ulnar-radio, face-articular-carpal-radio | 175, 178 | 14; forame sem |
| Mão | tuberculo-escafoide, piramidal, trapezio, trapezoide, capitato, hamato, processo-estiloide-metacarpal-iii, base/corpo/cabeca-metacarpal, base/corpo/cabeca-falange, tuberosidade-falange-distal, ossos-sesamoides-mao | 179-180 | 14; sesamoides sem |

Detalhes de posição que merecem nota:
- Base/corpo/cabeça do metacarpal e da falange e tuberosidade da falange distal: marcados no 5º metacarpal e no dedo mínimo, onde a Fig. 326 põe os rótulos.
- Piramidal, trapézio, trapezoide, capitato, hamato: face dorsal (Fig. 328), porque na palmar ficam o pisiforme, o tubérculo do trapézio, o hâmulo e o retináculo dos flexores.
- Cabeça do úmero: parte anterossuperomedial da esfera (a medial fica coberta pela cavidade glenoidal).
- Fossas coronóidea e radial: depressões do perfil anterior acima da tróclea e do capítulo (mapa de raios de frente: 4–6 mm mais fundas que o entorno).
- Tubérculo dorsal do rádio: saliência do perfil dorsal da extremidade distal (3 mm lateral ao meio, 12,8 mm contra 9–10 mm ao lado); "sulcos e cristas" é marca de região medial a ele (a malha não resolve os sulcos).
- Marcas articulares ficam coladas à peça vizinha (face articular acromial × face articular clavicular do acrômio, 1,7 mm; circunferência articular da ulna × incisura ulnar do rádio, 3 mm); margem interóssea do rádio e da ulna ficam sob a membrana interóssea do modelo.

Sem posição (FALTAM em `acid_fix_ms.py`): forames nutrícios da clavícula, ulna e rádio (não existem na malha simplificada) e ossos sesamoides da mão (sem malha).

## 4. Textos e dúvidas
- `c` dos novos: só do Moore (localização, articulações, fixações dos Quadros 6.5, 6.10, 6.11, 6.14) ou da figura do Sobotta; onde não há fonte, `t='ref'` com a localização vista na prancha (margens e faces sem fixação descrita no Moore, corpos, forames).
- Face posterior do úmero: o texto extraído do Quadro do braço no Moore diz "Cabeça curta: face posterior do úmero, superior ao sulco do N. radial" (provável erro da tradução/extração; o músculo não tem cabeça curta). Escrevi "cabeça lateral", que é a cabeça acima do sulco; conferir no livro impresso.
- Processo estiloide da ulna: a malha é grosseira na ponta distal; a marca é o vértice mais distal da ulna (o processo na Fig. 309 é posteromedial). Aceitável, mas aproximado.
- Ângulo lateral da escápula: marcado na face posterior da cabeça, junto à borda da cavidade glenoidal (o "ângulo" é a cabeça inteira; a marca da cavidade glenoidal continua separada).
- O gabarito do Sobotta não foi alterado por anotações a mão que aparecem no PDF do estudante (p. 167, 168, 178: rascunhos de lista); ignoradas.
