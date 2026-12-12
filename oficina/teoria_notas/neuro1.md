# Notas do lote neuro1 (sn-organizacao, medula, snp, nervos-mi)

## medula (data/teoria/medula.html)
Correções e precisões em relação ao texto antigo do módulo:
- **Intumescências, faixas de segmentos.** Antigo (`morf`, bloco var): "o Moore descreve os segmentos medulares L1–S3". Novo: var dizendo que a aula/app usam cervical C5–T1 e lombossacral L1–S3, e que o Moore descreve cervical C4–T1 e lombossacral T11–S1 (segmentos); "T11–L1" da aula é nível vertebral. Fonte: Moore, cap. Dorso (medula espinal). **Conferir** a frase do Moore na edição da turma antes de mexer nos dados (`neuro.json` medula-espinal `loc` e `modules.json` medula `morf`/`resumo` mantêm C5–T1 e L1–S3, o que é aceitável).
- **Filamento terminal.** Antigo: "perfura o fundo do saco dural em S2 e segue como ligamento coccígeo". Mantido e detalhado: parte interna (pia) dentro do saco; abaixo de S2 envolvido pela dura = ligamento coccígeo (filamento da dura-máter espinal). Machado/Moore.
- **Adamkiewicz.** Mantido "em geral à esquerda, entre T9 e L2"; acrescentado que nasce de intercostal posterior baixa ou lombar alta.
- **Espinais posteriores.** Acrescentado: origem nas vertebrais ou nas cerebelares inferiores posteriores (Moore).
- **Reflexos.** Mantidos (bicipital C5–C6, tricipital C7, patelar L3–L4, aquileu S1–S2) com var: Moore dá patelar L2–L4 e aquileu S1–S2; semiologia resume em L4 e S1.
- **Cone no recém-nascido** (~L3) e regra de Machado (C2–T10 +2; T11–T12 lombares; L1 sacrais) acrescentados.

Dúvidas: nenhuma pendente além da faixa das intumescências.

## snp (data/teoria/snp.html)
- Texto antigo "Radial: extensores; mediano: flexores e LOAF; ulnar: mão" mantido e detalhado. LOAF acrescentado (mnemônico, só mediano na mão).
- Plexo cervical: `neuro.json` diz alça cervical "C1–C3" e tíreo-hióideo "por C1 via hipoglosso": mantido. Frênico "C3–C5": mantido.
- Fascículo medial dado como "divisão anterior do tronco inferior (C8–T1)": consenso Moore/Machado.
- Klumpke/Erb: Horner na avulsão de T1 acrescentado (Moore). Sem divergência com o texto antigo.
- Dados a conferir (não editei): `neuro.json` plexo-braquial, nervo mediano "C6–T1" e plexo-lombar "T12–L4" mantidos; algumas fontes dão mediano C5–T1.
- Nervos cranianos: só síntese (tabela completa vem do `[[tab:nc]]`). Mnemônico "1973" (X, IX, VII, III).

## nervos-mi (data/teoria/nervos-mi.html)
- Texto antigo "Isquiático: lesão por injeção glútea... dor ciática por hérnia de disco L4–S1": mantido (raízes L4–S1).
- Texto antigo "Femoral... ramo safeno acompanha vasos no canal dos adutores": mantido; acrescentado que sai do canal com a a. descendente do joelho (Moore).
- Isquiático "L4–S3" e fibular comum "L4–S2" seguem `neuro.json`; glúteo superior L4–S1 (músculos: L5–S1, `muscles.json`).
- Dúvida: variação do fibular comum perfurando o piriforme: escrito sem porcentagem. 
- Sinal de Howship-Romberg e Lasègue: conhecimento padrão, não estão nos dados do app.

## sn-organizacao (data/teoria/sn-organizacao.html)
- Texto antigo: "crista neural... quase todo o SNP" e "Hirschsprung: falha da migração da crista neural para o colo": mantidos.
- Origem das meninges: `neuro.json` põe dura em mesoderma e pia/aracnoide na crista (Machado/Moore): registrado em bloco `var` com a ressalva de textos recentes.
- Micróglia de origem mesodérmica (Moore/Machado), não consta nos dados do app.
- Placas alar/basal e colunas funcionais: só o nível de Machado cap. 3; sem números de colunas.
