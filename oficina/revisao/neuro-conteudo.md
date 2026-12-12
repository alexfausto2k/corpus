# Lote neuro-conteudo: texto de neuroanatomia (dez/2026)

Fontes: Machado, Neuroanatomia Funcional, 4ª ed. (PDF escaneado, lido por OCR; cito capítulo, item e a página do PDF, "PDF p."), e Moore 7ª ed. (PDF p.). Aplicação: `oficina/revisao/neuro_aplicar.py` (neuro.json, structures.json, questions.json) e `oficina/encefalo_conteudo.py` (encefalo.json, só as chaves dele; `sulcos`/`rotulos`/`faltam` ficam como estão). `data/neuro.json` não tem gerador: foi editado pelo script de aplicação.

## Conferido sem mudança (batem com o livro)
- Numeração de Brodmann e áreas: figuras 26.1 e 26.2 (Machado, PDF p. 239): 4, 3-1-2, 5/7, 6, 8, 9, 10, 11, 12, 44, 45, 46, 39, 40, 41, 42, 43, 22, 21, 20, 37, 38, 17-18-19, 23, 24, 31, 32, 33, 28, 34, 35, 36. Áreas funcionais do cap. 26 (PDF p. 238-247).
- Tabela 10.1 dos nervos cranianos (origem aparente e saída do crânio; PDF p. 100), funções e componentes (PDF p. 103-107), núcleos (cap. 17, PDF p. 154-157), lesões do tronco (cap. 19, PDF p. 180-184: Wallenberg, Millard-Gubler, Weber, facial central e periférica).
- Líquor: 150 mL, cerca de 500 mL/dia (cap. 8, PDF p. 80); hidrocefalia não comunicante (PDF p. 81).
- Sulcos e giros da face lateral, medial e inferior (cap. 7, PDF p. 61-68), círculo arterial e lenticuloestriadas (cap. 18, PDF p. 165-166), núcleos da base (cap. 24, PDF p. 226), hipotálamo (fome lateral, saciedade ventromedial; PDF p. 204), circuito de Papez e Klüver-Bucy (PDF p. 251-252).
- Plexos (raízes e territórios) conferidos com Moore (quadros dos nervos do plexo braquial e dos nervos cutâneos do MI, PDF p. 861 e 612) e as 43 questões `gt*` (gincana): nenhum erro de conteúdo.

## Correções
| Item | Problema | Correção | Fonte |
|---|---|---|---|
| neuro.json `medula-espinal` (loc) | Intumescência cervical dada como C5–T1 e lombossacral como L1–S3 | Cervical C4–T1 (as raízes C5–T1 formam o plexo braquial); lombossacral T11–S1. Término da medula: L2 (Machado) / L1–L2 (Moore). Texto das vértebras reescrito com a regra de Machado (T11–T12 ↔ segmentos lombares, L1 ↔ sacrais) | Moore cap. 4, PDF p. 598; Machado cap. 4, itens 1 e 4 (PDF p. 44 e 46) |
| questions.json `c20` | Explicação sem a divergência | Explica que Machado dá L2 e Moore L1–L2 | idem |
| neuro.json `dura-mater` (cl) | Subdural atribuído a "veias emissárias" (veias emissárias ligam o couro cabeludo aos seios; não são a origem) | Veia cerebral superior ao entrar no seio sagital superior (veias em ponte); Moore chama de hematoma da margem dural | Moore cap. 7 (boxe de traumatismo craniano), PDF p. 1050; Machado cap. 8 item 3.4 (PDF p. 83) |
| neuro.json `dura-mater` (e, var) e `crista-neural` | Origem das meninges | Mantida a versão clássica e acrescentado `var`: Machado afirma que as meninges, a dura-máter e a aracnoide derivam da crista neural. Crista neural: acrescentado odontoblastos (lista de Machado) | Machado cap. 2 item 2.1 (PDF p. 15-16, p. 6 do livro) |
| neuro.json `cerebelo` (f) | Espinocerebelo só "vérmis"; cerebrocerebelo só "hemisférios" | Espinocerebelo = verme e zona intermédia; cerebrocerebelo = zona lateral; vestibulocerebelo = lobo floculonodular | Machado cap. 22 item 5 (PDF p. 211) |
| neuro.json `area-pre-motora` | Só "anterior ao giro pré-central" | Área 6 inteira na face lateral (pré-motora) e face medial do giro frontal superior (suplementar); lesão causa paresia proximal e apraxia; via córtico-retículo-espinal | Machado cap. 26 itens 3.2 e 3.3 (PDF p. 242-243) |
| neuro.json `area-frontal-olhos` (var) e structures `giro-frontal-medio` (nota) | O livro põe o campo ocular frontal dentro da área pré-motora | Mantido "área 8" (Brodmann) e registrada a divergência | Machado cap. 26 item 3.2.1 (PDF p. 242) |
| neuro.json `area-motora-primaria` | "Origem principal" do corticoespinal; local | Parte posterior do giro pré-central; origina "grande parte" dos tratos corticoespinal e corticonuclear | Machado cap. 26 item 3.1 (PDF p. 242) |
| neuro.json `area-broca` | "44 e 45" | Área 44 e parte da 45 | Machado cap. 26 item 5 (PDF p. 247) |
| neuro.json `cortex-pre-frontal`; encefalo AREAS `prefrontal` | Rótulo incluía a área 6 (pré-motora) como pré-frontal | Pré-frontal = parte não motora (9, 10, 46); dorsolateral (executivas, memória operacional) e orbitofrontal (emoção, supressão de comportamentos inadequados) | Machado cap. 26 item 4.1 (PDF p. 244-245) |
| neuro.json `area-auditiva`; encefalo `giro-temporal-superior` | "Giros temporais transversos" | Giro temporal transverso anterior (de Heschl); A2 = área 22; lesão unilateral dá déficit pequeno | Machado cap. 26 item 2.3 (PDF p. 241) e cap. 7 (PDF p. 65) |
| neuro.json `area-gustativa` | Só pós-central | Parte anterior da ínsula e opérculo frontal; parte inferior do pós-central (43); secundária orbitofrontal | Machado cap. 26 itens 2.6 e 4.4 (PDF p. 241 e 245) |
| neuro.json `area-somestesica`, encefalo `giro-pos-central` | Faltava a posição da área 3 | Área 3 no fundo do sulco central; radiações dos núcleos VPL e VPM | Machado cap. 26 item 2.1.1 (PDF p. 238) |
| NOVO neuro.json `area-somestesica-secundaria`; structures `lobulo-parietal-superior`; encefalo `parietal-sup` e `lobulo-parietal-superior` | A área 5/7 não tinha cartão (ref None) | S2: área 5 e parte da 7; lesão: agnosia tátil | Machado cap. 26 item 2.1.2 (PDF p. 240) |
| neuro.json `lobulo-parietal-inferior`; encefalo `giro-angular` | "Alexia com agrafia" e heminegligência "no hemisfério não dominante" | Dislexia e disortografia; síndrome de negligência nas lesões do lado direito (área parietal posterior). Gerstmann mantido, marcado "não consta em Machado" | Machado cap. 26 itens 4.3 e 5 (PDF p. 245 e 247) |
| neuro.json `giro-do-cingulo` | Sem a divisão funcional | Anterior (1/3): emoções; posterior (2/3): memória | Machado cap. 26 item 4.5 (PDF p. 246) |
| neuro.json `insula` | Função resumida | Acrescentados termossensibilidade/dor, vestibular, auditivo, empatia | Machado cap. 26 item 4.4 (PDF p. 245-246) |
| neuro.json `corpo-amigdaloide` | Agnosia visual do Klüver-Bucy atribuída à amígdala | A agnosia vem das áreas visuais secundárias temporais; demais sintomas, da amígdala | Machado cap. 27 (PDF p. 252) |
| neuro.json NC XI e X | Raiz espinal "C1–C5" sem a raiz craniana; motor da laringe só no vago | Raiz craniana junta-se ao vago e inerva a laringe (laríngeo recorrente, em grande parte fibras do acessório); espinal: cinco primeiros segmentos (em outro trecho Machado diz "cinco ou seis") | Machado cap. 10 item 3.8-3.9 (PDF p. 107) e cap. 17 (PDF p. 156) |
| neuro.json plexo braquial: n. dorsal da escápula | "Romboides e levantador da escápula" | Romboides (e, às vezes, o levantador) | Moore, quadro dos nervos do plexo braquial, PDF p. 861 |
| structures `comissura-anterior` (loc) | "Lâmina terminal, parede anterior do 3º ventrículo" | Extremidade superior da lâmina terminal, onde termina o rostro do corpo caloso | Machado cap. 7 item 3.2.1 (PDF p. 67) |
| encefalo `sulco-colateral` | "Rinal limita o úncus" | Rinal separa a parte anterior do giro para-hipocampal do resto do temporal; quem separa do úncus é o sulco do hipocampo | Machado cap. 7 item 3.3.1 (PDF p. 68) |
| encefalo `giro-frontal-superior` | "Giro frontal medial" como se fosse o nome do livro | Explicado: Machado usa giro frontal superior para o conjunto | Machado cap. 7 itens 3.1.1 e 3.3.2 |
| encefalo_conteudo.py (cabeçalho) | Citava a 3ª ed. | 4ª ed. | |

## Dúvidas mantidas (sem base em Machado para mudar)
- Afasia de Wernicke "o paciente não percebe o déficit" e de Broca "o paciente percebe": Machado só diz que o paciente de Broca "está ciente" e o de Wernicke "pode estar ansioso, agitado, eufórico ou paranoico" (tabela 26.1, PDF p. 247).
- Área 47 no giro frontal inferior, síndrome de Gerstmann, apraxia ideomotora/afasia de condução do giro supramarginal, placódios ectodérmicos, "forma em crescente" do subdural, tensores do tímpano e do véu palatino no V: não estão em Machado (os dois últimos estão em Moore). Mantidos.
- Machado (cap. 7) descreve o sulco central da ínsula e o límen da ínsula; o app só cita o sulco circular e os giros curtos/longo.
- A edição enviada é escaneada; a leitura foi por OCR e conferida na imagem quando duvidosa (embriologia, figura 26.1, fissuras do cerebelo). Termos soltos podem ter escapado.
