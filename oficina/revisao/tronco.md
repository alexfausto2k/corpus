# Revisão do lote "tronco" (reg dorso, torax, pelve; 44 itens)

Fonte: Moore, Anatomia Orientada para a Clínica, 7ª ed. (páginas = página do PDF). Conferência visual com `oficina/acid_revisar.py` (41 posições, 11 folhas) mais cortes das malhas. Saída: `oficina/acid_fix_tronco.py`.

## Resultado
- Conferidos: 44 (41 com posição + 3 sem posição: hiatos/forame do diafragma).
- Corretos (mantidos): 38 (alguns aproximados, ver "Dúvidas").
- Corrigidos: 3 (forame-isquiatico-maior-supra, forame-isquiatico-maior-infra, sulco-arteria-vertebral).
- Posicionados agora (estavam em `faltam`): 2 (forame-veia-cava, hiato-esofagico).
- Ainda sem posição: 1 (hiato-aortico).
- Removidos: 0.
- Texto de landmarks.json a corrigir (proposta, não editei o json): 3 (crista-iliaca, hiato-aortico, incisura-jugular).

## Correções de posição
| id | problema | correção | base |
|---|---|---|---|
| forame-isquiatico-maior-infra | ponto (-86, 813.9, 58.1) ficava abaixo da espinha isquiática (y 829.5), sobre o corpo do ísquio junto à borda posterior do acetábulo; ali já é a região do forame menor/acetábulo, não a incisura isquiática maior | (-47.4, 835.6, 55.2): borda da incisura entre a espinha isquiática e a borda inferior do piriforme (corte da borda posterior do osso por faixas em y; piriforme da malha usado como referência) | Moore p. 406: o lig. sacroespinal vai à espinha isquiática e subdivide a incisura nos forames maior e menor; p. 686: o piriforme sai pelo forame maior ocupando-o quase todo (por isso supra = acima dele, infra = abaixo dele e acima do lig./espinha) |
| forame-isquiatico-maior-supra | ponto (-44.4, 882.9, 55.8) na ponta superior da incisura, colado à EIPI (que marca (-44.2, 883, 40.8)) | (-65.6, 864.3, 66.4): ponto mais fundo da incisura (21 mm à frente da reta EIPI-espinha isquiática), acima da borda superior do piriforme | idem |
| sulco-arteria-vertebral | usava o extremo superior do atlas (-20, 1486.6, 74.6) = fóvea articular superior da massa lateral, não o sulco | (-22, 1479.0, 67): face superior do arco posterior, atrás da massa lateral (raio vertical na malha; atlas z 53–101, massa lateral z>73) | Moore p. 536: as artérias vertebrais passam pelos forames transversários; o sulco da a. vertebral é a face superior do arco posterior do atlas. (O trecho do Moore que descreve o sulco não foi localizado no texto extraído; base anatômica geral, posição conferida na malha.) |
| forame-veia-cava (novo) | estava em `faltam` | m=FMA13295 (diafragma), p=(-14.8, 1198.0, 115.1), solto: no modelo a malha da VCI emerge da cúpula à direita (x -15) e à frente do esôfago, como no Moore; a VCI termina ali (y 1201) | Moore p. 380 (hiatos); posição pela malha (vista superior mostra a VCI atravessando a cúpula) |
| hiato-esofagico (novo) | estava em `faltam` | m=FMA13295, p=(2.5, 1188.0, 95.4), solto: ponto em que a malha do esôfago deixa a do diafragma (distância sobe de 1 para 8 mm em y≈1190), perto da linha mediana, à frente da aorta | Moore p. 380 |

Observação: no modelo o esôfago cruza o diafragma em y≈1190, que é o nível do corpo de T9 (T9 y 1149–1204), e não T10 como no texto (a cúpula do modelo está alta). O texto do landmark (T10) está certo segundo o Moore; o modelo é um indivíduo só. Vale dizer isso na ficha ("posição aproximada").

## Ainda sem posição
- hiato-aortico: a aorta (FMA3784) segue colada à malha do diafragma por ~100 mm (distância 1–4 mm entre y 1030 e 1190) e o ligamento arqueado mediano não existe no modelo; qualquer ponto seria arbitrário. Mantido em `faltam`.

## Texto de landmarks.json (propostas, não aplicadas)
1. crista-iliaca (fixa): tirar "glúteo médio" e "ilíaco". Moore Quadro 5.6, p. 681: glúteo médio = "face externa do ílio entre as linhas glúteas anterior e posterior"; Quadro do ilíaco, p. 385: "fossa ilíaca, asa do sacro e ligamentos sacroilíacos anteriores". (Os demais, oblíquos, transverso, latíssimo, quadrado do lombo e tensor da fáscia lata, ficam; não conferi cada um no Moore, só os dois acima.)
2. hiato-aortico (campo osso): "Diafragma (atrás dos pilares)" sugere "Diafragma (entre os pilares, atrás do ligamento arqueado mediano), nível de T12". Moore p. 380: "Os pilares direito e esquerdo e o ligamento arqueado mediano... formam o hiato aórtico".
3. incisura-jugular: "no nível de T2" melhor "no nível da margem inferior do corpo de T2". Moore p. 155. (Detalhe.)

Conferidos sem alteração (texto): forame-transversario (Moore p. 536, em C7 só veias acessórias), hiato-sacral e corno-sacral (p. 543: hiato por ausência das lâminas e do processo espinhoso de S5, às vezes S4; cornos = processos articulares inferiores de S5), hiato-esofagico ("pilar direito", p. 380), forame-isquiatico-menor/maior (p. 406 e 686), incisura-jugular/angulo-esterno/incisura-clavicular (p. 155 e arredores).

## Posições conferidas e mantidas
Visualmente corretas (osso, lado direito, face certa): forames-sacrais, sulco-da-costela (vértice mais baixo da face interna da 6ª costela, z 13.2 contra eixo 9.5, na parte posterior), crista-iliaca, eias, eiai, tuber-isquiatico, espinha-isquiatica, tuberculo-pubico, tuberculo-escaleno, processo-xifoide, processos-espinhosos-c7-t12 (só C7 marcado), tuberculo-anterior-atlas, tuberculo-posterior-atlas, processo-transverso-atlas, dente-axis, processo-espinhoso-axis, promontorio-sacro, face-auricular, corno-sacral, crista-sacral-mediana, incisura-jugular, angulo-esterno, incisura-clavicular, tuberculo-costela, cabeca-costela, angulo-costela (ponto de maior curvatura da linha central da 6ª costela, x≈-79), eips, eipi, fossa-iliaca (face medial confirmada: sem osso a +x, osso a -x), acetabulo, ramo-isquiopubico, face-sinfisial, forame-isquiatico-menor (entre a espinha e o túber).

## Dúvidas (mantidas, aproximadas)
- forame-intervertebral: ponto na borda do pedículo de L5, cerca de 1 cm abaixo e 5 mm à frente do centro da "janela" entre L4 e L5 vista de lado. Região aproximada (solto); busca automática do centro do vão não foi confiável (L4 e L5 se sobrepõem em y no modelo).
- canal-obturatorio: ponto no alto do contorno do forame obturado, talvez um pouco medial ao ângulo superolateral onde fica o sulco obturatório. Não consegui isolar o contorno do forame na malha grosseira; deixei.
- canal-vertebral (T6), forame-transversario (C5), hiato-sacral: pontos de região (solto), aceitáveis; a mira cai sobre a lâmina/processo (o canal é interno).
- processos-espinhosos-c7-t12: só marca C7 (um ponto para o conjunto C7–T12).
- tuberculo-escaleno: pelo meio da 1ª costela, posição plausível (contato com o escaleno anterior); não verifiquei no Moore se fica no terço médio.
