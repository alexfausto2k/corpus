# Notas do lote "topografia" (topo-cabeca-pescoco, topo-membros, topo-tronco, seccional)

Fonte principal: Moore, Anatomia Orientada para a Clínica. Resumos em data/teoria/<id>.html. Nenhum arquivo de dados foi editado.

## Correções e ajustes em relação ao texto antigo dos módulos
- **topo-membros, conceitos**: "Ordem do conteúdo (de lateral para medial): ... na fossa cubital, nervo radial, tendão do bíceps, artéria braquial e nervo mediano" mantido (confere com regioes.json). Acrescentado que o radial fica sob o braquiorradial e que o nervo femoral fica FORA da bainha femoral (antigo: só "NAV").
- **topo-membros, resumo**: "Axila: 6 paredes (ápice, base, anterior, posterior, medial, lateral)": reescrito como ápice, base e **4 paredes** (ápice e base não são paredes). Fonte: Moore.
- **topo-membros, resumo**: "Túnel do carpo: nervo mediano e 9 tendões" mantido; detalhado (4 FSD, 4 FPD, FLP) e o que fica fora (palmar longo, FRC, ulnar, ramo cutâneo palmar).
- **topo-membros, clin**: "Hérnia femoral pelo canal femoral" completada com a relação com o tubérculo púbico (abaixo e lateral) e o ligamento lacunar.
- **topo-tronco, conceitos**: "Ângulo do esterno (T4–T5)": mantido como disco T4–T5; acrescentado que o app usa o corte T4 (nota var em seccional). A 2ª cartilagem costal articula-se no ângulo.
- **topo-tronco, tabela hérnia**: mantida; acrescentada a hérnia femoral e a relação com o tubérculo púbico.
- **topo-tronco, conceitos (regiões)**: planos "subcostal e intertubercular" mantidos (Moore); registrado em `var` que outros textos usam transpilórico e interespinal.
- **topo-cabeca-pescoco, clin**: "Pulso carotídeo ... na altura da margem superior da cartilagem tireóidea" mantido (C4, bifurcação); acrescentado que varia de C3 a C5.
- **topo-cabeca-pescoco, clin**: "Acesso venoso central pela jugular interna, no trígono entre as duas cabeças do esternocleidomastóideo" mantido, mas especificado como ápice do trígono (de Sedillot), guiado por ultrassom.
- **seccional, conceitos**: "ache a aorta (à frente e à esquerda do corpo vertebral) e a cava (à direita)": mantido e confirmado nas coordenadas dos cortes (aorta x>vértebra, fígado à esquerda da tela).
- **seccional, tabela**: níveis do texto antigo mantidos (C6, T2, T4–T5, T8, T10, T12, L1, L1–L2, L3–L4, L4, S2). O texto antigo diz "L4: bifurcação da aorta e plano das cristas ilíacas": mantido.

## Dúvidas e possíveis erros nos dados (não editados)
- **cortes.json, corte c6**: rótulo "Cartilagem tireóidea" no nível C6. Em Moore C6 é a **cartilagem cricóidea**. A malha do modelo só tem a tireóidea (e o corte pode estar mais alto). Registrado no resumo como `var`; sugiro revisar o y do corte ou o nome da estrutura.
- **cortes.json, corte t10**: não aparece esôfago (o hiato esofágico é em T10) nem o piloro; só fígado, estômago, baço, cava e aorta. O resumo diz que o esôfago não está rotulado neste corte.
- **cortes.json, corte t12**: lista só "Ureter E" (sem direito) e "Rim D/E" (ainda polos). Pode ser limite da malha.
- **cortes.json, corte l1**: há "Veia renal E" mas não "Veia renal D"; "Artéria renal D/E". Coerente com a veia direita curta, mas vale conferir.
- **cortes.json, corte l3**: "Rim" aparece sem lado; o nível mostra polo inferior. A artéria mesentérica inferior (origem em L3, Moore) está presente.
- **cortes.json, corte pelve**: tem ducto deferente (modelo masculino). O resumo descreve o masculino e cita o feminino entre parênteses.
- **modules.json, seccional**: o texto antigo cita L4 nos níveis, mas o visualizador não tem corte de L4 (tem L3 e L5). Resumo usa L3 e L5 e cita L4 só pela bifurcação da aorta.
- **regioes.json, trigono-lombar**: nomeado "Trígono lombar inferior" (de Petit), o que está correto; o "trígono lombar superior (de Grynfeltt)" não está nos dados e foi deixado de fora.
- **regioes.json, trigono-ausculta**: diz "sobre o 6º espaço intercostal"; confere com Moore.
- **regioes.json, fossa-cubital** cita "assoalho: braquial e supinador": confere com Moore.
- Divergências registradas como `var` nos resumos: planos das nove regiões do abdome (Moore × transpilórico/interespinal), ponto de toracocentese (Moore × clínica), nível do ângulo do esterno e dos hiatos (variação com a respiração), C6 cricóidea × tireóidea no corte.
- Nota em topo-membros (seção 7): a expressão "ponto médio do ligamento inguinal" × "ponto médio-inguinal" foi tratada como divergência de pontos de referência (1 a 2 cm de diferença); conferir se a banca da UFC adota um deles.

## Mnemônicos autorais (não vêm dos livros; revisar o gosto)
"Sub-Sub-Car-Mus" (trígonos anteriores); "Esplêndido Levanta Escalando" (assoalho do trígono lateral); "Tímido, Vem Agora, Trazendo Escova e Ducha" (camadas do mediastino superior); "Tia Dina Agora Vai Namorar o Henrique" (túnel do tarso); "OTO-V1-V2" (parede do seio cavernoso). Os mnemônicos internacionais (MALT, VAN, "Tom, Dick And Very Nervous Harry", 4 T, SCALP) são tradicionais.
