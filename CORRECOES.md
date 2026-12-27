# Correções

Erros encontrados no conteúdo e o que foi corrigido, para não voltarem. Formato: data · onde · o que estava errado → como ficou.

- 2026-12-07 · visceras.json (baço) · localização "entre a 9ª e a 11ª costela, eixo paralelo à 10ª" sem fonte conferida → "separado das costelas IX a XI pelo diafragma; não ultrapassa a margem costal" (Moore).
- 2026-12-07 · módulo Coração · "ramo do nó AV da coronária direita em cerca de 80%" → percentual retirado (o Quadro 1.4 do Moore não dá número).
- 2026-12-07 · módulos digestórios · "segmentos de Couinaud", "ponto de Griffiths" e "manobra de Pringle" não aparecem no Moore → reescritos com os termos do Moore (8 segmentos hepáticos cirúrgicos; flexura esquerda com arco justacólico; compressão da artéria hepática pelo forame omental).
- 2026-12-07 · questões geradas de vísceras · alternativas de irrigação podiam citar a mesma artéria da resposta (alternativa meio certa) → alternativas só entram se não repetirem nenhuma artéria da resposta.
- 2026-12-07 · acidentes no Atlas 3D · aberturas do diafragma (forame da veia cava, hiatos esofágico e aórtico) ficaram sem marcação: no modelo os pontos de passagem não respeitam os níveis T8/T10/T12 com segurança. Medula espinal do modelo só cobre o topo; canal vertebral marcado pelo vão do forame vertebral de T6.
- 2026-12-07 · materiais da turma (Completão digestório, gincana, revisão de vasos, prática): erros corrigidos ao entrar no app, sempre com nota na própria ficha:
  gincana 4b "abducente VII par" → VI par; gincana 12a "ílio-hipogástrico não é do plexo lombar" → é ramo do plexo lombar (L1, com T12); gincana 14b detalhado (só carótida interna e abducente atravessam o seio cavernoso; os demais na parede lateral);
  apostila: palatoglosso "NC XI" → vago (NC X); linhas arqueada/semilunar invertidas; faringe com 4 partes → 3 (Moore); boca e ânus "do endoderma" → estomodeu e proctodeu são ectodérmicos;
  prática: "arco pulmonar superficial" → arco palmar superficial; "hiato pulmonar" → hilo do pulmão; "ramo dorsal da radial forma o arco profundo" → a própria artéria radial forma o arco palmar profundo;
  fotos: "A. inguinal externa" → artéria ilíaca externa; "A. faríngea superior" no modelo → artéria laríngea superior (a conferir); revisão de vasos: ordem dos ramos da carótida externa anotada como divergente.
- 2026-12-08 · acidentes no Atlas 3D (revisão de posição, um por um, em vistas aproximadas com `oficina/acid_revisar.py`) · 18 pontos estavam no lugar errado e foram refeitos:
  úmero: tubérculo menor e sulco intertubercular estavam sobre a cabeça → tubérculo menor no ponto mais anterior (fim lateral do contato do subescapular) e sulco no vale do perfil anterior entre os tubérculos; tubérculo maior → ponto mais lateral;
  quadril: EIAI estava atrás (cabeça refletida do reto femoral) → parte mais anterior da origem da cabeça reta, acima do acetábulo;
  fêmur: trocanter menor estava no colo → saliência posteromedial abaixo do colo; colo do fêmur estava junto do trocanter maior → face anterior do colo, entre o centro da cabeça e o trocanter; linha intertrocantérica → meio da linha; tubérculo do adutor → parte alta do epicôndilo medial; fossa poplítea estava sobre um côndilo → atrás do joelho, entre os côndilos;
  tíbia: pata de ganso estava acima da tuberosidade → face medial na altura da tuberosidade; calcâneo: sustentáculo do tálus estava no processo medial do túber → prateleira medial sob o tálus;
  costela: sulco da costela estava na face externa → parte baixa da face interna da 6ª costela; crânio: glabela estava no násio e por dentro do osso → ponto mais saliente da linha mediana acima do násio; forame magno → centro do contorno; meato acústico externo → centro da abertura na face lateral do temporal;
  escápula: fossa supraespinal estava na base do coracoide/na espinha → meio da fossa acima da espinha; fossa subescapular estava lateral demais → meio da face costal; sacro: forames sacrais marcados no osso → dentro de um forame anterior de verdade.

## 12/12/2026 · revisão após os resumos completos
- Flashcards: "Ossos e sistema nervoso" separado em dois grupos; acidentes ósseos subdivididos em membro superior, membro inferior, crânio e face, e coluna/tórax/pelve (o baralho com todos continua).
- `cortes.json`, corte C6: a descrição dizia "cartilagem tireóidea"; em Moore a referência de C6 é a cricóidea (a tireóidea vai de C4 a C5). A malha corta só a borda inferior da tireóidea; a descrição foi corrigida.
- `cortes.json`, corte T10: o hiato esofágico fica em T10, mas a malha do esôfago do atlas não chega a esse nível; a descrição avisa. Nos cortes T12 e L1 também aparecem poucas estruturas retroperitoneais (só um ureter e uma veia renal esquerda), por limite das malhas.
- `regioes.json`: acrescentado o trígono lombar superior (de Grynfeltt); o inferior (de Petit) já existia.
- Seccional: L4 (bifurcação da aorta, cristas ilíacas) é nível de referência da tabela; o visualizador só tem cortes em L3 e L5.
- Pendentes de conferência nos livros (escritos de memória nos resumos): intumescências da medula (C4–T1/T11–S1 em Moore × C5–T1/L1–S3 no app), planos das nove regiões do abdome, testes de Rinne e Weber, lateralidade do quilotórax, drenagem linfática do lobo inferior esquerdo. Detalhes em `oficina/teoria_notas/`.

## 12/12/2026 · sincronização entre dispositivos
- `js/merge.js`: mescla o progresso de dois aparelhos item a item (cartão pelo último uso, módulo pelo carimbo, histórico em união, tempo de estudo somado por aparelho, "Apagar tudo" cria uma época nova que vence). Simétrica e idempotente.
- `js/store.js`: a conta agora é lida e mesclada ao abrir, ao voltar para a aba, ao reconectar e a cada minuto, em vez de o estado mais novo sobrescrever o outro. Importar backup também mescla.

## 12/12/2026 · Revisão dos acidentes ósseos do Atlas 3D (Moore 7ª ed.)
Quatro revisões (membro superior, inferior, crânio, tronco/pelve), notas completas em `oficina/revisao/{ms,mi,cranio,tronco}.md`; correções em `oficina/acid_fix_*.py`, aplicadas por `oficina/acidentes3d.py`.
- Reposicionados (15): tubérculo supraglenoidal, linha trapezóidea, crista do tubérculo maior, tubérculo de Gerdy, sulco do cuboide, forame magno, forame jugular, protuberância occipital interna, fóvea pterigoidea, lâmina cribriforme, fissura orbital inferior, forames isquiáticos maior (supra e infra), sulco da artéria vertebral; pisiforme, escafoide e semilunar passaram do centro da malha (dentro do osso) para a face palmar.
- Novos (7): fissura orbital superior, forames redondo e oval, forame lacerado, fossa incisiva, forame da veia cava e hiato esofágico (os dois do diafragma, como região aproximada).
- Ainda sem posição (4): forame espinhoso (a malha não tem o furo), canal carótico, meato acústico interno, hiato aórtico. Marque no atlas ("Adicionar marcação") se quiser.
- Dúvidas mantidas (sem base no livro para mudar): hiato dos adutores (talvez alto), fóvea da cabeça do fêmur, linhas nucais, espinhas genianas, sulco subclávio, intervalo triangular, forame intervertebral, canal obturatório.
- Textos de `landmarks.json` corrigidos em 13/12 (conferidos no Moore; o forame lacerado já tinha a nota da carótida): linha intertrocantérica (vasto medial), trocanter maior (vasto lateral), fossa trocantérica (só o piriforme prende na margem superior), crista ilíaca (retirar glúteo médio e ilíaco), hiato aórtico (entre os pilares), semilunar ("o que mais luxa" não consta no Moore), colo anatômico (parêntese sem fonte), forame lacerado (acrescentar a carótida interna sobre o forame).
- Atlas: novas opções "Adicionar marcação", "Retirar: está errada" (restaurável), "Sinalizar para revisão" e "Revisar uma a uma"; sincronizam entre aparelhos (`acid3d`, `acidOff`, `acidRev` em `js/merge.js`).

## Neuroanatomia, conteúdo textual (lote neuro-conteudo, dez/2026)
- Conferido contra Machado (4ª ed.) e Moore: numeração de Brodmann, nervos cranianos (origem, forames, funções, núcleos), líquor, sulcos e giros, vascularização, núcleos da base, plexos e as questões de gincana `gt*`. Detalhes e páginas em `oficina/revisao/neuro-conteudo.md`.
- Corrigidos: intumescências da medula (C4–T1 e T11–S1) e término da medula (L2 em Machado, L1–L2 em Moore); origem do hematoma "subdural" (veia cerebral superior, não veias emissárias); espinocerebelo (verme e zona intermédia) e cerebrocerebelo (zona lateral); rótulo "pré-frontal" que incluía a área 6; área 44 e parte da 45; área auditiva no giro temporal transverso anterior; localização da área gustativa; nervo XI/X (raiz craniana junta-se ao vago, laringe); n. dorsal da escápula; descrição do sulco colateral/rinal; Klüver-Bucy (agnosia visual é temporal).
- Acrescentado: cartão da área somestésica secundária (5 e parte da 7); divergências registradas em `var` (meninges e crista neural; campo ocular frontal).
- Aplicação: `oficina/revisao/neuro_aplicar.py` e `oficina/encefalo_conteudo.py`. Falta rodar `python3 oficina/construir_pwa.py` antes do commit.

## 13/12/2026 · Materiais novos de tronco encefálico
- `data/lab_tronco.json` + `img/aulas/tronco_m*.webp` (privado, só no artifact): 10 pranchas do "Modelo Anatômico 3D Tronco Encefálico e Cerebelo" (2B.3D.4U) com 266 alfinetes; o ponto de cada alfinete é a ponta da linha de chamada vetorial do PDF e a tarja cobre o rótulo (`oficina/materiais/tronco_pranchas.py`). Baralho "Tronco encefálico e cerebelo · modelo 3D".
- `data/teoria/tronco-cerebelo.html`: seção "Roteiro da prática" com os limites, as vistas e as notas clínicas do roteiro do Prof. Erivan Façanha (UFC/UC) que faltavam (Foster Kennedy, Marcus Gunn, Bielschowsky, Dorello, hiperacusia, reflexo nauseoso, sinal da cortina). As fotos do roteiro têm rótulos em imagem de baixa resolução e não viraram pranchas.

## 13/12/2026 · Acidentes do membro superior revisados no Sobotta (21ª ed., vol. 1, p. 167–180)
- 54 existentes conferidos (nome e osso batem). "Processo coronoide e tuberosidade da ulna" virou dois acidentes (o Sobotta rotula separados); marca do coronoide levada à ponta. Tróclea do úmero marcada na face anterior.
- 67 acidentes novos (clavícula 6, escápula 8, úmero 10, ulna 13, rádio 15, mão 15), texto do Moore ou da legenda do Sobotta; 63 com posição no Atlas 3D. Sem posição: forames nutrícios (clavícula, ulna, rádio) e sesamoides da mão (não existem no modelo).
- Notas e dúvidas: `oficina/revisao/ms-sobotta.md`; novos em `oficina/acid_novos_ms_sobotta.py`, posições em `oficina/acid_fix_ms.py`.

## 13/12/2026 · Modelo 3D próprio do tronco encefálico e cerebelo (público)
- `data/lab_tronco.json` agora é PÚBLICO e vem do nosso modelo: 8 pranchas renderizadas (`img/tronco/*.webp`) com 82 alfinetes postos pela geometria (`oficina/tronco_pranchas.py`). Substitui as pranchas do 2B.3D.4U (nada de terceiros).
- Atlas 3D: modo "Tronco encefálico e cerebelo" (`#atlas-tronco`, `js/views/atlas_tronco.js`, dados em `data/tronco.json` por `oficina/tronco3d.py`): raízes dos nervos II (coto) e III–XII dos dois lados saindo da origem aparente medida na malha (conferida em Machado, cap. 5), raiz espinal do XI, coto da medula cervical, fissuras horizontal e prima (prima aproximada, sem alfinete).
- Fora por não estarem na malha ou sem segurança: colículo facial, trígonos, área vestibular, lóbulos do vérmis, fissura póstero-lateral, C1/C2, estruturas internas. Detalhes em `oficina/revisao/tronco3d.md`.

## 14/12/2026 · Revisão de texto completa dos resumos (`data/teoria/`, 33 módulos)
Todos os resumos (menos os gu-*) relidos por inteiro e conferidos no Moore 7ª ed. (e Machado 4ª ed. nos de neuro). Lista completa, com trecho antes → depois e página, em `oficina/revisao/texto-teoria.md`. Correções (14, em 9 módulos):
- articulacoes: atlantoaxiais laterais são sinoviais planas (só a mediana é trocoide).
- musculos-ms: arco doloroso do supraespinal 50°–130° (Moore), não 60°–120° (texto, figura, pontos, resposta).
- ossos-mi: crista ilíaca sem glúteo médio e ilíaco (como já corrigido em landmarks.json).
- nervos-mi: obturatório lateral aos vasos ilíacos internos e ao ureter (o texto dizia medial ao ureter); mnemônico do plantar medial LOAF → LAFF.
- respiratorio: drenagem linfática do lobo inferior esquerdo (muitos vasos vão aos traqueobronquiais superiores direitos; pendência antiga resolvida); istmo da tireoide nos anéis 2 e 3 (não 2 a 4).
- digestorio-tubo: mnemônico “1, 1, 3” → “12-1-3”; SAD PUCER com o R valendo por Reto e Rins.
- linfatico: ducto torácico cruza para a esquerda em T4–T6 (não T4–T5); lateralidade do quilotórax reescrita a partir desse cruzamento.
- topo-cabeca-pescoco: mnemônico do seio cavernoso “OTO-V1-V2” → “O-T-O-M”; istmo nos anéis 2 e 3.
- sentidos-orelha: miringotomia anteroinferior (Moore), com `var` para a versão posteroinferior.
- Pendências antigas: nove regiões do abdome (texto já seguia Moore p. 246); Rinne/Weber e lateralidade do quilotórax não constam no Moore: mantidos (corretos pela semiologia e pelo trajeto do ducto); mnemônicos autorais conferidos com as listas (corrigidos os quatro acima).
- Observação: o eixo do baço “quase paralelo à costela X” está no Moore (p. 333); a retirada em visceras.json (07/12) não era necessária.
- 2026-12-14 · visceras.json (baço): devolvido "eixo longo quase paralelo à costela X" (Moore p. 333).
- 2026-12-15 · cadernos do estudante (data/lab3.json) · anotações ajustadas ao entrar, com nota na ficha: "linha terminal" → sulco terminal da língua; "seio sigmoide/transverso" no crânio seco → sulco do seio; "ramo profundo da a. dorsal do pé" → ramo plantar profundo; "ligamento de Treitz" → músculo suspensor do duodeno; "metacarpos" escrito no pé → ponto retirado (seriam metatarsos). Detalhes e pontos deixados de fora em oficina/revisao/cadernos.md.
- 2026-12-15 · data/gu/*.html: retiradas 7 figuras de atlas de terceiros (Netter/Sobotta) dos resumos de GU, pela regra de imagens.
- 2026-12-16 · Ossos do carpo: escafoide, semilunar, piramidal, pisiforme, trapézio, trapezoide, capitato e hamato deixaram de ser acidentes ósseos e passaram a ser ossos, cada um com ficha própria no Atlas 3D (structures.json, campo nm) e cartão em "Ossos · Membro superior" (mesmo id, o progresso fica). Continuam como acidentes: tubérculo do escafoide, tubérculo do trapézio e hâmulo do hamato.

## Aba Cadáver (21/12/2026)
- Atlas 3D: os nomes das duas partes do orbicular do olho (orbital e palpebral) e do masseter (superficial e profunda) estavam trocados na origem (BodyParts3D). Corrigido pela forma e pela posição das malhas em `atlas/manifest.json`, `data/cortes.json` e `oficina/bp3d_map.py`.
- Erros do baralho ComprehensiveCadaver que não foram copiados: oblíquo superior como NC III (é NC IV); redondo maior inserido na escápula (é no lábio medial do sulco intertubercular do úmero); hipoglosso como motor visceral (é somático); tireoide como 4ª bolsa faríngea (só as células C).
- Divergências anotadas no cartão: nervo cutâneo femoral posterior (S2–S3 no Moore; S1–S3 em outras fontes), subescapulares (C5/C6), acessório (somático ou branquial), origem da vagina e do utrículo prostático.
- 22/12/2026 · Imagens dos ossos da aba Cadáver refeitas (216 acidentes e 119 ossos): vistas anatômicas padrão, enquadramento no osso, contexto dos vizinhos e miniatura do osso inteiro nos ossos longos. Posições corrigidas em `data/acidentes3d.json`: linhas nucais superior e inferior (estavam baixas), protuberância occipital interna, arco zigomático (estava no corpo do zigomático), forame intervertebral e forame transversário (agora no centro da abertura) e cabeça do rádio.

## 22/12/2026 · visual novo
- Retirados os 7 avisos de "Figura retirada" dos resumos de genital masculino e feminino.
- Esquemas dos resumos com texto que passava da borda (10 SVGs) foram alargados; nenhum texto anatômico mudou.
- Simulados: pergunta de acidente ósseo reescrita ("O que se fixa neste acidente ósseo: …") sem repetir o nome do osso.
- Esquemas com textos sobrepostos corrigidos: nervo espinal (medula), plexo braquial (SNP), aorta (vasos) e vias biliares. Só a posição dos textos mudou.

## 25/12/2026 · Conferência dos dados com o Moore (7ª ed.)
Músculos conferidos quadro a quadro (Quadros 1.2, 2.2, 2.14, 3.2, 4.4 a 4.9, 5.3 a 5.14, 6.3 a 6.14, 7.3, 7.8, 7.11, 8.2 a 8.4); nervos cranianos, plexos, forames, regiões, vísceras e todas as questões lidos por inteiro. Formato: o que era → o que ficou (fonte).
- muscles.json · estilo-hióideo: "ramo cervical do nervo facial" → ramo estilo-hióideo do nervo facial (Quadro 8.3: ramo pré-parotídeo; o ramo cervical é do platisma).
- muscles.json · esplênio: origem "C7 a T3/T4" → C7 a T6 (Quadros 4.4 e 8.4). Semiespinal: "C4 a T10" → C4 a T12 (Quadro 4.6).
- muscles.json · escaleno posterior: origem "C4 a C6", raízes "C5–C8" → origem C5 a C7, raízes C7 e C8 (Quadro 8.4); C4–C6 fica em `var`.
- muscles.json · supraespinal: arco doloroso "60° a 120°" → 50° a 130° (boxe "Tendinite calcificada do músculo supraespinal", cap. 6; o resumo já dizia isso).
- muscles.json · flexor curto do polegar: "tubérculo do trapézio" → tubérculos do escafoide e do trapézio (Quadro 6.14; divergia da ficha do tubérculo do escafoide).
- muscles.json · flexor ulnar do carpo: frase confusa ("único flexor… junto com…") reescrita: é o único músculo do antebraço suprido só pelo ulnar; a metade medial do flexor profundo também é do ulnar (Quadro 6.10).
- muscles.json · reflexo patelar "L3–L4 (aula: …)" → segmentos L2–L4, com L3 e L4 como principais (boxe "Reflexo patelar" e nota do Quadro 5.3.II).
- muscles.json · extensor longo do hálux, extensor longo dos dedos e fibular terceiro: raízes L5–S1 mantidas, com `var`: o Quadro 5.10 dá L4–L5 para todo o compartimento anterior. O mesmo quadro traduzido diz "inversão" para o fibular terceiro; mantida a eversão.
- muscles.json · mesmo nervo com o mesmo nome em todos: nervo suboccipital (ramo posterior de C1) e nervo interósseo posterior (continuação do ramo profundo do radial). Escritos de dois jeitos, podiam aparecer como "alternativa errada" um do outro no simulado.
- muscles.json (pectíneo) e regioes.json (trígono femoral): assoalho "iliopsoas, pectíneo e adutor longo" → iliopsoas (lateral) e pectíneo (medial); o adutor longo é o limite medial (texto e Figura do trígono femoral, cap. 5).
- regioes.json (trígono femoral): pulso femoral "abaixo do ponto médio do ligamento inguinal" → a meio caminho entre a EIAS e a sínfise púbica, logo abaixo do ligamento (cap. 5, palpação da artéria femoral).
- visceras.json · istmo da tireoide na ficha da traqueia: "anéis 2 a 4" → 2º e 3º anéis (cap. 8; divergia da ficha da tireoide). Ducto torácico: cruza para a esquerda "em T4–T5" → entre T4 e T6 (cap. 1: "T IV, T V ou T VI").
- structures.json · estômago: úlcera da parede posterior "gastroduodenal ou esplênica" → esplênica; a gastroduodenal é da úlcera duodenal posterior (boxes de úlcera, cap. 2).
- structures.json · clavícula: "osso mais fraturado do corpo" → um dos ossos que mais se fraturam (cap. 6). Carpo: "semilunar: o mais luxado" → luxação anterior rara, com risco para o mediano (cap. 6; divergia da ficha do semilunar).
- structures.json · fígado: "75% e 25%" → 75 a 80% e 20 a 25% (cap. 2, igual à ficha da víscera). Baço: no nível das costelas IX a XI, separado delas pelo diafragma. Rim: a correlação clínica só dizia "ver o módulo"; agora traz o rim em ferradura (cap. 2). Ossos do carpo: retirado o texto vazio "Ver as articulações na morfologia". Osso do quadril: retirado "como na aula".
- neuro.json · nervo dorsal da escápula: "C5" → C5 e muitas vezes C4 (Quadros 6.4 e 6.8; divergia dos romboides).
- questions_gu.json · comentários de gu498 e gu548: simpático da bexiga "T10–L2" → T11–L2 (legenda da Figura 3.29: T11–L2 ou L3; o enunciado da própria gu498 diz T11 a L2). Nenhum enunciado, alternativa ou gabarito de prova mudou.
- Fontes geradoras acompanhadas: `oficina/topografia.py` e `oficina/sistemas_novos.py`; `data/cadaver.json` refeito por `montar.py` (só mudaram os comentários de inervação).

## 26/12/2026 · Conferência anatômica dos modelos 3D novos (nervos, cabeça, pelve feminina, cortes)
Erros que vinham da fonte (Z-Anatomy), achados comparando cada curva com os ossos e forames do app e com o Moore, e acertados em `oficina/nervos3d.py` (`corrige()`, `cranianos()`, `medula()`). Formato: o que era → o que ficou.
- Plexo braquial: nervo axilar saindo das divisões anteriores e mediano saindo do fascículo posterior (trocados) → axilar do fascículo posterior, com o radial; mediano do fascículo lateral. Musculocutâneo começava solto no meio do braço, como ramo do mediano → sai do fascículo lateral (o trecho novo corre ao lado do mediano).
- Plexo lombar: femoral, obturatório e cutâneo femoral lateral nasciam um nível acima (L1 a L3) → L2 a L4 (cutâneo: L2 e L3). A raiz L1 ficou com o ílio-hipogástrico, o ilioinguinal e o genitofemoral.
- Cone medular: acabava em L2–L3 → L1–L2, como no texto do módulo. As raízes L1 e L2 descem do cone até o seu forame.
- Nervo pudendo: passava 24 mm para dentro da espinha isquiática → contorna a espinha por trás.
- Nervo cutâneo femoral posterior: retirada a "raiz posterior", que passava por trás do sacro.
- Nervo ulnar: 11 mm para dentro do seu sulco → no sulco, atrás do epicôndilo medial. Safeno e fibular superficial: atravessavam a tíbia e a fíbula → por fora do osso.
- Nervos cranianos: vago emergia acima do glossofaríngeo → IX, X, XI de cima para baixo. Troclear parecia sair pela frente → sai por trás, abaixo do colículo inferior, e contorna o mesencéfalo. O trigêmeo não tocava a ponte → raiz até a face lateral da ponte (trecho reto, esquemático). A peça "nervo olfatório" é o trato → nome "Trato olfatório (NC I)".
- Círculo arterial: comunicante anterior solta, 10 mm atrás → une as duas cerebrais anteriores. Na cena acendem comunicante anterior, cerebrais anteriores, carótidas internas, comunicantes posteriores e cerebrais posteriores; a cerebral média aparece, mas não acende: não faz parte do círculo.
- Cenas: "Aracnoide, pia-máter" (acendia a dura-máter) e "Dermátomos, miótomos" (acendia a medula) ficam sem peça; "Sensibilidade cutânea" do membro inferior acende só nervos com ramo cutâneo; "Nervo obturatório e outros nervos" ganhou o ilioinguinal e o ílio-hipogástrico, que estão no texto.
- Faltam na fonte, e por isso não aparecem: glúteo inferior, frênico e plexo cervical, raiz medial do mediano, raiz L4 do tronco lombossacral, tronco simpático lombar, artéria espinal posterior, veias cerebrais. A cauda equina é esquemática (uma linha por raiz) e as raízes torácicas saem quase na altura do forame, sem a obliquidade real.
- Tronco encefálico, "Irrigação e síndromes alternas": acendia o cerebelo → acende as artérias vertebrais, a basilar e os ramos para o tronco e o cerebelo.

## 27/12/2026 · Esquemas da Teoria: lado do paciente e ponto errado
- Paralisia facial (Músculos da cabeça e do pescoço, figura 4): a legenda dizia "lado direito do paciente", mas a metade colorida está à direita de quem olha um rosto de frente → lado esquerdo do paciente.
- Onfalocele e gastrosquise (Embriologia do digestório, figura 3): as alças da gastrosquise saíam à esquerda do feto (figura vista de frente), contra o próprio texto, que diz à direita do cordão → desenhadas à direita do feto, com o aviso do lado.
- Órgãos linfoides (Linfático): as linhas de "Linfonodos axilares" e "Medula óssea" acabavam fora do ponto (a da medula, na axila) → axila e ilíaco.
