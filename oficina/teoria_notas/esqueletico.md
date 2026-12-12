# Notas do lote "esqueletico" (resumos completos em data/teoria/)

Módulos: ossos-ms, ossos-mi, cranio, coluna-torax, articulacoes, esqueleto-geral.

## Correções em relação ao texto antigo do módulo (data/modules.json)

### ossos-ms
- Clavícula. Antigo: "É o primeiro osso a ossificar (ossificação intramembranácea)". Novo: "ossificação **predominantemente** intramembranácea" (as extremidades têm componente endocondral; a extremidade esternal é das últimas epífises a se fundir). Fonte: Moore, cap. Membro superior (ossificação da clavícula); Gray.

### ossos-mi
- Nada errado no texto antigo; tudo incorporado e ampliado.

## Observações de layout (para o agente principal)
- Tabelas `dense` de 2–3 colunas dentro de `<div class="grid2">` ficam cortadas no computador (a tabela tem largura mínima e a meia coluna rola na horizontal). Em ossos-mi tirei as tabelas de dentro dos grid2 (ficam em largura total). **ossos-ms já publicado ainda tem 4 ou 5 tabelas dentro de grid2** (Clavícula "Partes e acidentes", Escápula "Faces, fossas", Úmero proximal/distal, Rádio/Ulna): legíveis rolando, mas ficariam melhores em largura total. Correção mecânica: trocar `<div class="grid2">` por `<div>` nos blocos que contêm `<table` (não fiz porque ossos-ms já foi integrado).
- `.fig svg` tem `min-width:600px`: SVG com viewBox estreito (ex.: 340 de largura) fica enorme em largura total e rola dentro de grid2. Use sempre viewBox de ~680 de largura.

## Dúvidas

### cranio
- Divisão neurocrânio/viscerocrânio: aula e módulo antigo contam o etmoide no neurocrânio (8 + 14 = 22); Moore o descreve nas duas divisões. Registrado como `var` no resumo. Total de 22 não muda.
- Fechamento da fontanela anterior: módulo antigo "por volta dos 18 meses"; landmarks.json "18 a 24 meses". Registrado como `var`.
- Fontanelas esfenoidais e mastóideas do módulo antigo mantidas.

### coluna-torax
- Módulo antigo: "Ângulo do esterno: 2ª cartilagem costal, T4–T5". Mantido (T4–T5 como nível do disco). Resumo acrescentou o conjugado e C8/nervos como no módulo antigo; nenhum erro encontrado.
- Antigo: "EIPS (S2: fim do saco dural)". Mantido.

### articulacoes / esqueleto-geral
- Nenhum erro no texto antigo; conteúdo integrado e ampliado. articulacoes e esqueleto-geral ficaram menores (34 e 27 KB) que o alvo de 35–70 KB, por serem módulos de conceitos gerais; a clínica e as tabelas de cada articulação detalhada estão em ossos-ms, ossos-mi, coluna-torax e cranio.

## Dúvidas
- Números de ossificação (idades do CRITOE em ossos-ms, centros de ossificação da patela 3–6 anos em ossos-mi) são aproximados; o texto diz que variam e cobra só a ordem. Conferir com o professor se cair idade exata.
- "Ligamento iliofemoral o mais forte do corpo" (Moore, Gray): mantido.
- Em ossos-mi e articulacoes, ângulo subpúbico "70° vs 80°" é valor didático de Moore; outros textos dão faixas diferentes.
