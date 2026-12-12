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
