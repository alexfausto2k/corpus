# Esquemas próprios em SVG nos resumos (dez/2026)

Para as lacunas do Atlas 3D (ver `figuras.md`). Desenhados do zero, inline em `data/teoria/<id>.html` como
`<figure class="fig"><svg …></svg><figcaption><b>Esquema.</b> …</figcaption></figure>`, fundo branco (regra `.fig svg` em `teoria.css`),
cores fixas escuras sobre fundo claro (legíveis nos dois temas). Conteúdo conferido com o texto do próprio módulo e com Moore/Machado.
Antes de criar, conferir se o módulo já tem esquema do mesmo assunto (vários já existiam: plexo braquial em snp, corte da medula,
meninges, seios da dura, Willis, territórios dos ductos linfáticos, teste em H, laringe/nervos, língua, faringe).

## Feitos
- dg-embrio: intestino primitivo (anterior/médio/posterior), artérias da aorta, ducto vitelino, derivados e dor referida (seção 1, após a tabela "As três divisões").
- sentidos-orelha: cavidade timpânica como caixa de seis paredes (parede medial com promontório, janelas e canal do facial; tuba, tensor, ádito, eminência piramidal) (seção 2, após a tabela das paredes).
- sentidos-orelha: labirintos ósseo × membranáceo com as partes do NC VIII + cóclea desenrolada (rampas, helicotrema, janelas, agudos na base) (seção 3, após a tabela dos labirintos).
- linfatico: da região ao sangue (linfonodos em ordem → tronco → cisterna/ductos → ângulos venosos), inclui cadeia axilar e paraesternais (seção 6, após a tabela de drenagem).
- respiratorio: cartilagens da laringe em vista anterior (hioide, membrana tíreo-hióidea, tireóidea, lig. cricotireóideo mediano, cricóidea) + vista superior das aritenóideas com CAP (abduz) e CAL (aduz) (seção 4, após a tabela das cartilagens).
- medula: meninges e espaços em corte transversal (epidural com plexo venoso, dura, aracnoide, subaracnóideo, pia, ligamento denticulado entre as raízes) + sagital da parte baixa (cone L1–L2, cisterna lombar, saco dural até S2, filamento terminal, agulha L3–L4/L4–L5) (seção 1, após as caixas de punção).
- snp: plexo cervical (C1–C4 → cutâneos com raízes, alça cervical raízes superior/inferior, C1 com o hipoglosso, frênico C3–C5) (seção 3, após a tabela dos ramos).
- snp: plexo sacral (L4–S4 → glúteo superior/inferior, isquiático, cutâneo femoral posterior, pudendo, esplâncnicos pélvicos; saída acima/abaixo do piriforme) (seção 7, após a tabela).
- topo-membros: trajeto dos cinco ramos terminais do plexo braquial por região (ombro/axila → mão), pontos de risco e lesão típica (fim da seção 5).
- nervos-mi: trajeto de femoral/safeno, obturatório, isquiático→tibial e fibular comum por região, pontos de risco e lesão típica (seção 1, após a Figura 1).
- sentidos-olho: órbita direita vista de cima com eixo da órbita × eixo do olhar (≈23°), retos (inserção à frente do equador), oblíquos (tróclea, assoalho; inserção atrás do equador) e a lógica das ações (seção 4, após a tabela de ações).
- dg-boca: músculos extrínsecos da língua em vista lateral (genioglosso, hioglosso, estiloglosso, palatoglosso), direção da tração e nervo (seção 2, após a nota de divergência do palatoglosso).
- meninges-vasc: territórios corticais das cerebrais anterior, média e posterior nas faces lateral e medial, com perna/braço/face (seção 7, antes do quadro 'Por que a cerebral média…').

## Não feitos (já cobertos por esquema anterior ou fora do escopo)
- Plexo braquial (snp Fig. 1, musculos-ms Fig. 1), corte da medula e tratos (medula), meninges cranianas, seios da dura e Willis (meninges-vasc), territórios dos ductos (linfatico Fig. 2), teste em H e anel tendíneo (sentidos-olho), visão geral da orelha (sentidos-orelha), nervos da laringe (respiratorio), língua e faringe (dg-boca), intestino primitivo também em digestorio-tubo Fig. 1, tireoide/paratireoides (endocrino Figs. 1 e 3).

## Observações
- Simplificações declaradas nas legendas: territórios corticais com contornos aproximados; plexo sacral sem os nervos do obturador interno/quadrado femoral no desenho (citados em nota); frênico com sensitivo resumido (pericárdio, pleura mediastinal e diafragmática).
- Ferramentas de trabalho (fora do repositório): inserção atômica relendo o arquivo, troca do SVG pelo aria-label e print do elemento `figure` filtrado por "Esquema." em computador/celular, claro/escuro.
