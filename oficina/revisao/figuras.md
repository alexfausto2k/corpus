# Figuras 3D nos resumos teóricos (dez/2026)

Ferramenta: `oficina/figuras3d.py` (renders do próprio Atlas 3D via `window.__corpusCapture`, em `js/views/atlas.js`),
especificação em `oficina/figuras3d_spec.py`, inserção nos resumos com `oficina/figuras3d_inserir.py`.
Saída: `img/teoria/<modulo>/<nome>.webp`. Rótulos só onde o ponto está visível (o script avisa FALTA e omite).

## Feitos
- ossos-ms: 8 figuras (esqueleto, clavícula inf., escápula ant./post., úmero ant./post., rádio e ulna, carpo)
- musculos-ms: 10 figuras (manguito post./ant., cíngulo post./ant., braço, antebraço ant./post., mão palmar, territórios motores ant./post.)
- ossos-mi: 8 figuras (esqueleto, osso do quadril lat., pelve ant., fêmur ant./post., tíbia e fíbula, pé dorsal e medial)
- musculos-mi: 9 figuras (glúteos sup./prof., coxa ant./medial/post., perna anterolateral, posterior sup./prof., planta)
- nervos-mi: 4 figuras (territórios motores ant./post., saídas da pelve e piriforme, colo da fíbula)
- articulacoes: 5 figuras (ombro, cotovelo, quadril com osso do quadril translúcido, joelho, tornozelo)
- esqueleto-geral: 3 figuras (axial × apendicular, tipos de osso, nomes dos acidentes na pelve e fêmur)
- coluna-torax: 4 figuras (curvaturas, atlas e áxis, sacro posterior, tórax ósseo)
- topo-membros: 6 figuras (região escapular, fossa cubital, trígono femoral, fossa poplítea, punho palmar, tabaqueira)
- cardio-coracao: 5 figuras (coração no tórax, faces anterior e posterior, coronárias, corte coronal)
- cardio-vasos: 4 figuras (aorta e ramos, ramos abdominais, cavas, formação da porta)
- respiratorio: 4 figuras (árvore bronquial, pulmão D e E face costal, pulmões no tórax)
- digestorio-tubo: 3 figuras (visão geral, estômago e duodeno, intestino grosso)
- digestorio-anexos: 3 figuras (fígado anterior, fígado visto de baixo, pâncreas e baço)
- endocrino: 2 figuras (hipófise e pineal, suprarrenais); tireoide e paratireoides não estão no modelo
- linfatico: 2 figuras (timo, baço); linfonodos e ductos não estão no modelo
- linfatico: + baço (2 no total)
- dg-boca: 2 figuras (temporal e masseter, pterigóideos); língua, faringe e glândulas salivares não estão no modelo
- dg-parede: 2 figuras (camadas da parede anterolateral)
- musculos-tronco: 7 figuras (diafragma por baixo, parede anterolateral em 2 camadas, parede posterior, eretor da espinha, suboccipitais, assoalho da pelve)
- topo-tronco: 3 figuras (diafragma e aberturas, trígonos do dorso, retroperitônio)
- dg-embrio: sem figura 3D (o modelo é adulto; as divisões do intestino primitivo não coincidem com malhas inteiras)
- cranio: 4 figuras (lateral e anterior com ossos em cores, base interna por corte horizontal, mandíbula e ATM)
- musculos-cabeca: 5 figuras (temporal e masseter, pterigóideos, mímica, pescoço lateral, hióideos)
- topo-cabeca-pescoco: 3 figuras (trígonos do pescoço, pterigóideos/fossa infratemporal, ptério)
- sentidos-olho: 2 figuras (órbita óssea, via óptica); músculos extrínsecos não estão no modelo
- sentidos-orelha: 1 figura (orelha externa e temporal); orelhas média e interna não estão no modelo
- diencefalo-telencefalo: 5 figuras (lobos, giros da face lateral, face medial no corte mediano, núcleos da base, corte horizontal pelos núcleos da base)
- sn-organizacao: 2 figuras (divisões do encéfalo no corte mediano, sistema ventricular)
- meninges-vasc: 1 figura (sistema ventricular); seios da dura, meninges e artérias do encéfalo não estão no modelo
- tronco-cerebelo: 3 figuras do modo Tronco (vista anterior com nervos cranianos, posterior/fossa romboide, cerebelo face superior), com os rótulos do próprio app
- snp: 2 figuras (territórios motores do MS e do MI, reaproveitando as specs de musculos-ms e nervos-mi); nervos periféricos não estão no modelo
- seccional: 2 figuras (cortes horizontais do Atlas 3D no tórax e no abdome superior, convenção radiológica)
- medula: sem figura (no modelo a medula espinal é só um coto abaixo do bulbo)

## Como regerar
`python3 oficina/figuras3d.py [modulo ...] [--so=nome1,nome2] [--png]` e depois `python3 oficina/figuras3d_inserir.py [modulo ...]` (idempotente: substitui a figura de mesmo src), `python3 oficina/teoria_check.py <id>`, `python3 oficina/construir_pwa.py`.
Rótulos que o script lista como FALTA não aparecem no render (estrutura escondida, translúcida ou pequena demais); vários estão no spec de propósito.

## Limites e pendências
- O modelo não tem nervos periféricos, linfonodos, tireoide, músculos extrínsecos do olho, língua, faringe, orelhas média e interna, meninges nem artérias do encéfalo: onde o texto fala deles, as figuras mostram o que existe (ex.: territórios motores em cores) e a legenda diz o que falta.
- Sem figura: dg-embrio e medula.
- No celular os rótulos das figuras ficam pequenos (imagem de ~1000 px reduzida para ~350 px); uma opção futura é abrir a figura ampliada ao tocar.
- Os pontos de acidentes ósseos vêm de `data/acidentes3d.json` (calculados); os usados nos rótulos foram conferidos visualmente nos renders, mas a precisão fina segue a do arquivo.
