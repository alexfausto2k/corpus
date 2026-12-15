# Cadernos do estudante → Laboratório e prova prática (dez/2026)

Fonte: 6 cadernos do Samsung Notes exportados em PDF (cardiovascular, respiratório, digestório, osteologia/articulações,
neuroanatomia + histologia, urinário/genital). Só entraram fotos da turma (peças do laboratório, modelo 3D da aula,
lâminas fotografadas no microscópio). Figuras de atlas (Netter etc.), radiografias, prints e fotos de terceiros ficaram fora.

## Como foi feito
- `oficina/materiais/cadernos_extrai.py <n> [páginas]`: separa fundo, fotos e camadas de escrita (o Samsung Notes grava a
  escrita como imagens com transparência). As fotos extraídas vêm **limpas**, sem os rótulos do estudante, por isso não há
  tarjas: o alfinete do app fica na ponta da linha desenhada (ou no alfinete real/na estrutura sob o texto). Gera folhas de
  leitura em /tmp/cad/c<n>/ (pontas de linha candidatas numeradas e grade de 10%).
- `oficina/materiais/cadernos_gabarito.py`: resposta, ponto (% da área visível da foto) e página de origem de cada alfinete.
- `oficina/materiais/cadernos.py [--conf]`: recorta cada foto na área usada no caderno, salva `img/lab3/<id>.webp`
  (≤ 1280 px, webp q70, 14 MB no total), escreve `data/lab3.json` (`src2: 'cadernos'`, campo `orig` com caderno e página) e,
  com `--conf`, folhas de conferência com os alfinetes desenhados em /tmp/cad/ovl/ (todas conferidas).
- Uma foto (respiratório p. 10, ilíacas) tem o nome bordado de um colega no jaleco: borrado (`blur`).

## Números
| Caderno | Peças | Pontos |
|---|---|---|
| 1 Cardiovascular (p. 8–11) | 24 | 84 |
| 2 Respiratório (p. 7–10) | 28 | 83 |
| 3 Digestório (p. 10–15) | 35 | 119 |
| 4 Osteologia e articulações (p. 3–10) | 19 | 105 |
| 5 Neuroanatomia e histologia (p. 5–38) | 34 | 144 |
| 6 Urinário e genital (p. 3–5) | 11 | 32 |
| **Total** | **151 peças (152 fotos)** | **567 pontos** |

No app: Laboratório (junto das regiões existentes; regiões novas `cd-*`), baralho "Prova prática · fotos dos cadernos"
(também entra em "Prova prática · todas as estações"), região "Fotos dos cadernos" nos simulados e no simulado de prova prática.

## O que ficou de fora e por quê
- **Duplicadas**: digestório p. 11 fotos 2–6 = respiratório p. 7–8 (mesmas fotos e rótulos); cardio p. 8 foto 5 = foto 0 (mesma
  foto bruta, unida numa peça só).
- **Sem rótulo na foto** (ou rótulos fora da área/ocultos): cardio p08_2 base, p09_5, p10_2 (rótulos cortados), p10_5, p11_6;
  resp. p07_3/p07_4 (crânio), p10_5; osteo p01_9, p01_10, p03_5, p04_0, p04_1, p10_1–p10_4; neuro p05_2, p15_0, p15_5,
  p30_1 e p30_3 (texto escondido), p14_6; GU p04_6, p05_2 (= p05_0), p05_4.
- **Muito densas ou ilegíveis na escrita rasterizada (130 ppi)**: osteo p03_2 (base do crânio com legenda por cores);
  neuro p06_1 (fissuras do cerebelo convergindo), p06_2 (medula), p13_2 raízes C5–T1; GU p04_2 (pênis em corte), p04_4
  (pelve sagital), p05_3; digestório p13_5 (fígado fatiado com números sem legenda), p15_5 e p15_6 (rótulos fora das fotos).
- **Pontos ambíguos retirados** (linha que pode ir para duas estruturas, seta sem ponta clara, rótulo entre parênteses ou
  ilegível), entre outros: valécula (resp. p07_0 e p08_2), tubérculos cuneiforme/corniculado (p08_1), ventrículo da laringe,
  conchas "retiradas", meato superior/médio, recesso piriforme; tronco costocervical, a. cervical profunda, a. torácica lateral,
  a. temporal superficial, a. carótida "externa" repetida (cardio p10_7), ramos atriais, ramo do nó AV, v. cefálica "(?)",
  cúspides tricúspide/mitral sem linha; colo do pâncreas, "veia gástrica" no hilo do baço, ligamento do baço ilegível,
  esfíncter anal interno (dois alfinetes), a. retal superior (p15_0), linfonodo de rótulo cortado; linhas glúteas, ângulo e
  processo coronoide da mandíbula (p03_0), ramos isquiopúbicos, calcâneo e partes, tubérculos do tálus, "metacarpos" no pé
  (erro de anotação), meniscos e fíbula escritos na borda; pedúnculos cerebelares, colículo inferior, sulco limitante,
  eminência medial, IV ventrículo, comissura posterior e glândula pineal (linhas convergentes), núcleos numerados 1–13 do
  diencéfalo, n. torácico longo × toracodorsal, n. safeno, ramo do n. ulnar; segmentares do rim, artéria renal esquerda.
- **Lâminas sem rótulo próprio** (só o ponteiro do microscópio): córnea, esclera, corioide e cristalino (p. 34–35), p38_1 e
  p38_2. A retina (p35_1) entrou com os 7 rótulos que o estudante escreveu sobre as camadas (posição aproximada).

## A conferir pelo estudante
- Pontos com "Rótulo escrito sobre a estrutura" na nota: o alfinete foi posto na estrutura sob o texto (não havia linha).
- Faces do baço (p13_0), coronária "descendente anterior" e diagonais (p09_2), cornos da tireóidea, fóvea da cabeça do fêmur
  na vista posterior e as camadas da retina são os de menor confiança.
