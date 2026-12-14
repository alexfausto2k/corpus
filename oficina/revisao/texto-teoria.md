# Revisão de texto dos resumos `data/teoria/<id>.html` (dez/2026)

Revisão completa do texto (não só onde entraram figuras) dos 33 módulos, conferindo contra Moore 7ª ed. (páginas = página do PDF enviado) e Machado 4ª ed. (página do PDF, OCR) e apostilas de aula. Só se mudou o que estava errado e tinha fonte. Formato: módulo · antes → depois · fonte.

## Módulos feitos
- articulacoes (1 correção)
- esqueleto-geral (0)
- ossos-ms (0)
- musculos-ms (1 correção, em 4 lugares)
- ossos-mi (1)
- musculos-mi (0)
- nervos-mi (2)
- topo-membros (0)
- coluna-torax (0)
- musculos-tronco (0)
- topo-tronco (0; pendência dos nove planos/regiões conferida: texto já segue Moore p. 246–247)
- cardio-coracao (0)
- cardio-vasos (0)
- respiratorio (2)
- digestorio-tubo (2)
- digestorio-anexos (0)
- dg-parede (0)
- dg-embrio (0)
- linfatico (2)
- endocrino (0)
- seccional (0)
- cranio (0)
- musculos-cabeca (0)
- topo-cabeca-pescoco (2)
- dg-boca (0)
- sentidos-olho (0)
- sentidos-orelha (1)
- sn-organizacao (0)
- snp (0)
- medula (0)
- tronco-cerebelo (0)
- diencefalo-telencefalo (0)
- meninges-vasc (0)

## Correções
- articulacoes · "Atlantoaxial mediana e laterais: Trocoide" → "Mediana: trocoide; laterais: sinoviais planas" · Moore p. 564 (PDF)
- musculos-ms · "arco doloroso entre 60° e 120° (texto, figura, pontos e resposta)" → "50° a 130°" · Moore p. 972 (PDF): síndrome do arco doloroso 50–130°
- ossos-mi · "crista ilíaca: também ... tensor da fáscia lata, glúteo médio e ilíaco" → "glúteo médio na face glútea; ilíaco na fossa ilíaca (como já corrigido em landmarks.json)" · Moore p. 682 (Quadro dos glúteos: TFL na parte anterior da crista; glúteo médio na face externa do ílio) e p. 1? (ilíaco na fossa ilíaca, p. 20939 do texto)
- nervos-mi · "obturatório: lateral aos vasos ilíacos internos e medial ao ureter" → "lateral aos vasos ilíacos internos e ao ureter (ureter mais medial)" · Moore p. 427 (a. ilíaca interna medial ao n. obturatório) e p. 442 (ureter entre o peritônio e a a. ilíaca interna)
- nervos-mi · "Plantar medial: LOAF do pé (abdutor do hálux, ...)" → "LAFF, o LOAF do pé (letras batem com a lista, como em musculos-mi)" · mnemônico não batia com a lista; lista conforme Moore (plantar medial)
- respiratorio · "lobo inferior dos dois pulmões drena para os traqueobronquiais inferiores, que mandam linfa sobretudo para a direita (texto, Cai na prova e resposta)" → "muitos (não todos) vasos do lobo inferior esquerdo vão aos traqueobronquiais superiores direitos e seguem a via direita" · Moore p. 173 e p. 184 (PDF); pendência antiga resolvida
- digestorio-tubo · "mnemônico “1, 1, 3”: celíaco em T12, AMS L1, AMI L3" → "“12-1-3”" · mnemônico não batia com os níveis (Moore: T12, L1, L3)
- digestorio-tubo · "SAD PUCER: ... Reto (terço médio e inferior), Rins" → "... Reto e Rins (o R vale pelos dois)" · mnemônico tinha 9 itens para 8 letras
- linfatico · "ducto torácico cruza para a esquerda em T4–T5 (7 lugares, incl. figura)" → "T4–T6" · Moore p. 230 (PDF): cruza no nível de T IV, T V ou T VI
- linfatico · "quilotórax à direita se a lesão é abaixo de T5" → "abaixo do ponto em que o ducto cruza (T4–T6); à esquerda se acima" · lateralidade não aparece no Moore (p. 237 só descreve o quilotórax); mantida por decorrer do trajeto descrito em Moore p. 230; pendência antiga
- respiratorio · "istmo da tireoide nos anéis 2 a 4 (3 lugares)" → "anéis 2 e 3 (a glândula abraça a traqueia do 2º ao 4º)" · Moore p. 1219 e p. 1257 (PDF)
- topo-cabeca-pescoco · "“OTO-Vê-Vê-Dois” e “OTO-V1-V2” (parede lateral do seio cavernoso)" → "“O-T-O-M” (Oculomotor, Troclear, Oftálmico V1, Maxilar V2)" · mnemônico tinha 5 itens para 4 nervos (Oftálmico já é V1); lista conforme Moore
- topo-cabeca-pescoco · "istmo cobre cerca do 2º ao 4º anel traqueal" → "istmo na frente do 2º e 3º anéis" · Moore p. 1219 e p. 1257 (PDF)
- sentidos-orelha · "miringotomia na parte posteroinferior (texto e mapa-mestre)" → "anteroinferior (metade superior mais vascularizada; evita corda do tímpano e ossículos) + div var com a versão posteroinferior" · Moore p. 1170 (PDF), boxe Perfuração da membrana timpânica

## Dúvidas que ficaram
- ossos-ms · mnemônico A-R-U-M (axilar, radial, ulnar, mediano "de cima para baixo"): o mediano na região supracondilar fica acima do ulnar no epicôndilo; mantido por ser regra didática, sem fonte para mudar
- linfatico/CORRECOES 07/12 · o baço com eixo 'quase paralelo à costela X' está no Moore (p. 333 PDF); a retirada feita em visceras.json em 07/12 foi desnecessária. O resumo linfatico mantém a frase (correta)
- linfatico · lateralidade do quilotórax (D abaixo do cruzamento, E acima) não consta no Moore nem foi achada nas apostilas; mantida como dedução do trajeto
- sentidos-orelha · testes de Rinne e Weber: não constam no Moore 7ª ed. nem nas apostilas enviadas; o texto (condução: osso > ar, Weber para o lado doente; neurossensorial: Weber para o lado são) está de acordo com a semiologia clássica e foi mantido
