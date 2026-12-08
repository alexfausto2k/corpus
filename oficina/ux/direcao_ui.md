# Corpus · Anatomia: direção de interface "Sálvia & Obsidiana"

Mockup em `ux/mockup/index.html` (gerado por `gerar.py`), PNGs em `ux/mockup/`, contrastes calculados por `contraste.py` (WCAG 2.x). Segue a direção A de `pesquisa_visual.md` e as 12 mudanças de `pesquisa_web.md`.

## 1. Conceito

**O campo cirúrgico e o atlas.** O verde é o do campo cirúrgico e o complementar do vermelho das malhas do Atlas 3D: a interface fica calma e a anatomia se destaca. De dia, fundo sálvia-claro e painéis brancos (Ref. 2). À noite, verde-obsidiana com superfícies em 4 níveis (Ref. 1). Da Ref. 3 vêm os cantos generosos, os chips com ícone e os estados vazios que convidam a agir, mas não o coral.

**Um único elemento marcante: a trilha de estudo.** É um painel verde-profundo, igual nos dois temas, com uma linha do tempo de seções e o passo atual em cartão branco invertido (Ref. 1). Aparece no Início ("Você parou aqui") e na primeira visita ("Primeiros passos"), e depois deve ir para o sumário do módulo. Fora dele, tudo é contido.

**A cor tem dono.** Cada sistema tem um tile de cor própria, inspirado nos atlas (nervo amarelo, artéria vermelha, linfa verde, osso marfim), usado em módulos, baralhos, questões e biblioteca. A primária verde fica só para ações e progresso. Os contadores de revisão seguem o Anki (pesquisa web §2.1): *Novos* azul, *Aprendendo* framboesa e *Revisar* verde, sempre com rótulo.

## 2. Tokens

O app já usa `light-dark()` em `:root`, então basta trocar os valores. Os nomes atuais (`--bg`, `--sf`…) ficam. Os tokens novos estão marcados com ★.

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--bg` | `#eef2ec` | `#0b1310` | fundo |
| `--sf` | `#ffffff` | `#121c18` | superfície 1 (cards) |
| `--sf2` | `#f6f9f5` | `#18241f` | superfície 2 (hover, blocos internos) |
| `--sf3` | `#e3eae1` | `#213029` | superfície 3 (trilhos, segmentado) |
| `--ink` | `#14211b` | `#e5eee8` | texto 1 |
| `--ink2` | `#3b4c44` | `#b7c6bd` | texto 2 |
| `--mut` | `#5c6d65` | `#8b9d93` | texto apagado |
| `--line` / `--line2` | `#dce4da` / `#c6d2c4` | `#22302a` / `#30433a` | divisórias (decorativas) |
| ★`--field` | `#7f9288` | `#5d7268` | borda de campo e checkbox (≥3:1) |
| `--pr` | `#1d6b4c` | `#7ccf9f` | texto, ícone e progresso primários |
| ★`--pr-fill` | `#1d6b4c` | `#2a7352` | fundo de botão primário |
| `--pr-on` | `#ffffff` | `#ffffff` | texto sobre `--pr-fill` |
| `--pr-soft` / `--pr-ink` | `#dcefe3` / `#13513a` | `#163527` / `#a3e2bd` | seleção suave |
| ★`--sage` / `--sage-ink` | `#a9d2b0` / `#14211b` | `#3f6b5a` / `#e5eee8` | item ativo do menu e do trilho |
| `--ac` / `--ac-soft` / ★`--ac-ink` | `#b52f66` / `#fbe7ef` / `#9c2457` | `#f08bb3` / `#3b1828` / `#f6a9c7` | acento framboesa (sequência, "Aprendendo") |
| ★`--info` / `--info-soft` | `#2e5ea6` / `#e4edfa` | `#8db3f2` / `#172538` | "Novos" |
| `--ok` / `--ok-soft` | `#2b7a2f` / `#e2f3df` | `#93d77f` / `#1a3319` | acerto, "Revisar" |
| `--warn` / `--warn-soft` | `#8f5b00` / `#fcefd6` | `#f0b75a` / `#36270f` | aviso, "Difícil" |
| `--bad` / `--bad-soft` | `#c0331f` / `#fde8e4` | `#ff8b7b` / `#3d1913` | erro |
| ★`--deep` / `--deep-ink` / `--deep-mut` | `#173f2f` / `#eaf2ec` / `#b5cfc0` | `#132a20` / `#e5eee8` / `#a9bfb3` | painel da trilha |
| ★`--inv` / `--inv-ink` | `#ffffff` / `#14211b` | `#eaf3ee` / `#14211b` | cartão do passo atual |

O acento deixa de ser coral/terracota. Assim ele não disputa com músculo, artéria e erro.

**Contraste (texto/fundo).** Todos os pares passam AA (≥4,5:1). As exceções são `--field`, que passa o mínimo de componente (≥3:1), e `--line`, que é decorativa.

| Par | Claro | Escuro |
|---|---|---|
| ink / bg · ink / sf | 14,68 · 16,63 | 15,90 · 14,71 |
| ink2 / sf | 9,12 | 9,81 |
| mut / sf · mut / bg · mut / sf2 | 5,48 · 4,84 · 5,17 | 6,09 · 6,59 · 5,60 |
| pr / sf · pr / bg | 6,44 · 5,69 | 9,36 · 10,12 |
| pr-on / pr-fill | 6,44 | 5,72 |
| pr-ink / pr-soft | 7,72 | 9,01 |
| sage-ink / sage | 9,92 | 5,12 |
| ac / sf · ac-ink / ac-soft | 5,89 · 6,34 | 7,51 · 8,48 |
| info / sf · info / info-soft | 6,43 · 5,44 | 8,18 · 7,26 |
| ok / sf · ok / ok-soft | 5,35 · 4,61 | 10,18 · 8,01 |
| warn / sf · warn / warn-soft | 5,73 · 5,04 | 9,65 · 8,00 |
| bad / sf · bad / bad-soft | 5,62 · 4,78 | 7,66 · 6,85 |
| deep-ink / deep · deep-mut / deep | 10,29 · 7,07 | 12,85 · 7,82 |
| inv-ink / inv | 16,63 | 14,69 |
| field / sf (componente) | 3,30 | 3,38 |

**Tiles por sistema.** São definidos por classe `.s-<id da categoria>`, que define `--tb` (fundo) e `--tf` (traço). Os números são o contraste traço/fundo, claro · escuro.

| Sistema | Claro (fundo, traço) | Escuro (fundo, traço) | Contraste |
|---|---|---|---|
| geral | `#e7ecea` `#3f5550` | `#1f2b28` `#b4c6c0` | 6,69 · 8,21 |
| esquelético | `#f3ecdc` `#7a5d1e` | `#2c261a` `#e3c98f` | 5,23 · 9,30 |
| articular | `#e3edf3` `#2f5f7d` | `#172a35` `#9cc7e2` | 5,79 · 8,23 |
| muscular | `#fbe4e4` `#a52a37` | `#381a1d` `#f59aa3` | 5,80 · 7,52 |
| cardiovascular | `#fde3df` `#b42318` | `#3a1712` `#ff9c8c` | 5,39 · 7,92 |
| respiratório | `#e1f1f6` `#1f6680` | `#132c35` `#8fd0e6` | 5,54 · 8,57 |
| digestório | `#fbecd6` `#8c5200` | `#35250f` `#f2bd6b` | 5,44 · 8,62 |
| urinário | `#f6f2cf` `#6e6200` | `#2d2b10` `#e0d36a` | 5,43 · 9,35 |
| genital (masc./fem.) | `#f6e5f3` `#8e2f80` | `#33182f` `#eba3df` | 6,07 · 8,26 |
| nervoso | `#fbf0c9` `#7a5a00` | `#33290c` `#f4cf55` | 5,60 · 9,50 |
| neuroanatomia | `#ebe7fb` `#5640b8` | `#221d3d` `#b9adf7` | 6,15 · 7,92 |
| endócrino | `#fde9dc` `#a2440c` | `#3a2113` `#ffb084` | 5,30 · 8,38 |
| linfático | `#e2f2e2` `#2f6f33` | `#16301a` `#98d79b` | 5,24 · 8,51 |
| sentidos | `#dff2f1` `#0e6b66` | `#102f2d` `#7fd6cf` | 5,46 · 8,47 |
| tegumentar | `#f7e8df` `#8a4b2c` | `#33231b` `#e8b597` | 5,62 · 8,22 |
| topográfica | `#e5efe9` `#356650` | `#182c23` `#9fd0b6` | 5,64 · 8,55 |
| seccional | `#e6eaf6` `#3d55a0` | `#1a2138` `#a9b9f0` | 5,81 · 8,26 |

## 3. Tipografia

As fontes vêm do Google Fonts: `Figtree:wght@400..800`, `Source+Serif+4:opsz,wght@8..60,400..700` e `JetBrains+Mono:wght@500`.

- **Figtree** (`--fu`) para toda a interface: amigável sem ser infantil, aberturas largas (lê bem a 12–13 px), algarismos tabulares (`tnum`), 62 KB. A pesquisa visual sugeria Plus Jakarta Sans; Figtree lê melhor em tamanho pequeno e é menos vista em dashboards genéricos. Peso do texto 450 no claro e 400 no escuro, contra a halação.
- **Source Serif 4** (`--fr`) só para leitura longa: a prosa da Teoria e a resposta do flashcard.
- **JetBrains Mono** (`--fm`) só em `kbd` e nas raízes nervosas ("C5–C7"). Não usar em contadores.

| Estilo | Tamanho / altura de linha | Peso | Espaçamento entre letras |
|---|---|---|---|
| display (saudação) | 44/48 (celular 25/30) | 750 | −0,032em |
| h1 | 32/38 | 720 | −0,025em |
| h2 | 22/28 | 700 | −0,018em |
| h3 | 17/24 | 650 | −0,01em |
| h4 | 15/22 | 650 | — |
| corpo | 15/24 | 450 | — |
| leitura (serif) | 17,5/29, máx. 70ch | 400 | — |
| resposta do cartão (serif) | 28/36 | 600 | −0,01em |
| pequeno | 13/20 | 500 | — |
| legenda | 12/16 | 550 | +0,01em |
| número grande | 60/54 tnum | 760 | −0,045em |
| número de card | 28/32 tnum | 720 | −0,03em |

Use sempre caixa de frase: "Anatomia teórica", "Meu progresso". Nada de rótulos em caixa alta.

## 4. Espaço, raio e elevação

- **Espaço** (base 4): 2 · 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 56 · 72. Os cards usam 22/24 de padding interno e 20 de distância entre si. A página tem 32 nas laterais (16 no celular).
- **Raio por hierarquia:**
  - `--r-xs` 7: tags
  - `--r-sm` 10: botão pequeno, tile xs
  - `--r2` 12: botões, campos, tiles
  - `--r-md` 16: cartões da trilha, opções de questão, tiles de sistema
  - `--r` 20: cards
  - `--r-lg` 28: painel da trilha, flashcard
  - `--r3` 999: chips, segmentado, busca, barra inferior
- **Elevação no claro** (sombra esverdeada):
  - `--sh1`: `0 1px 2px rgba(20,40,30,.05), 0 1px 1px rgba(20,40,30,.03)`
  - `--sh2`: `0 1px 2px rgba(20,40,30,.05), 0 10px 28px -8px rgba(20,40,30,.14)`
  - ★`--sh3`: `0 2px 6px rgba(20,40,30,.06), 0 28px 60px -16px rgba(20,40,30,.28)`
- **Elevação no escuro.** Quem sobe fica mais claro (sf → sf2 → sf3), com um realce de 1 px no topo:
  - `--sh1`: `inset 0 1px 0 rgba(255,255,255,.035)`
  - `--sh2`: `inset 0 1px 0 rgba(255,255,255,.045), 0 10px 30px -10px rgba(0,0,0,.6)`
  - `--sh3`: `inset 0 1px 0 rgba(255,255,255,.06), 0 28px 64px -12px rgba(0,0,0,.75)`
- **Vidro** (`backdrop-filter`) só na barra inferior, em folhas e em modais.

## 5. Componentes (seletores em `css/app.css`)

**Menu lateral.** `.side` em `--sf`, 248 px (76 recolhido). `.nav a` com 42 px, raio 12, 14,5/550 e ícone de 20. `.nav a.on` em `--sage`/`--sage-ink`, peso 680; **remover** a barrinha `.nav a.on::before`. `.nav .badge` vira contador quadrado `--ink`/`--bg`, raio 6 (Ref. 2). Dois grupos separados por espaço e uma linha; `.brand .lg` em `--deep`. Na sessão de estudo, o menu recolhe sozinho (modo foco).

**Barra inferior** (`.mnav`): flutua a 12 px das bordas, 68 px, raio 24, fundo `color-mix(--sf 90%)` com desfoque de 18 px e `--sh3`. **5 itens**: Início, Teoria, Lab, Atlas 3D, Flashcards (com o contador de pendentes). O ativo ganha uma pílula de 56×30 em `--sage` atrás do ícone. "Mais" vai para o avatar do topo (folha `.sheet`), como pedem as HIG e a pesquisa web §8.2. A barra some na sessão de cartões e no simulado. `.view` ganha `padding-bottom:110px` e `scroll-padding-bottom` igual.

**Topo e busca.** `.top` com 72 px e sem borda; o fundo com desfoque só aparece ao rolar. `.gsearch input` vira pílula de 44 px em `--sf` com borda `--line` (mantém o `kbd /`). `.ibtn` vira círculo de 42. O avatar (40, `--deep`) abre "Mais". No celular, o topo tem saudação + avatar, e a busca vira ícone.

**Cabeçalho de página** (`.head`): h1 (display só no Início), **uma** frase de até 70 caracteres (hoje são 3 linhas) e, à direita, no máximo uma ação primária.

**Botões** (`.btn`): 42 px, raio 12, 14,5/620. `.p` em `--pr-fill`/`--pr-on`; secundário em `--sf` com borda `--line2`; `.g` transparente com `--ink2`; `.s` 34/10 e `.lg` 52/14; `.bad` sólido (texto escuro no tema escuro); `.ibtn` 42 (34 no pequeno). Foco: `outline:2px solid var(--pr); outline-offset:3px`. Alvo de toque ≥44 px no celular.

**Segmentado** (`.seg`): trilho em pílula `--sf3` com padding 4, itens de 34 px. `.on` em `--sf` + `--sh1` no claro e em `--sage` com texto branco no escuro (Ref. 1).

**Chips** (`.chip`): 36 px, pílula, borda `--line2`, com tile redondo de 24 px do sistema (Ref. 3). `.on` em `--ink` sobre `--bg`, neutro, para não competir com o primário. No celular, rolam na horizontal (`flex:none`) sem quebrar linha.

**Cards** (`.card`): raio 20, borda `--line`, `--sh1`.
- **Estatística** (`.kpi`, usado em Progresso e Flashcards):
  - tile sm de 34 + rótulo 13 `--mut`;
  - número de 28 tnum;
  - linha de apoio 12,5;
  - barra fina opcional.
  - Não mostrar `.kpi` com zero para quem ainda não tem dados.
- **Módulo** (`.mrow`, substitui `.mcard`): uma linha dentro do card do sistema, em grade `30px 1fr 170px 20px`.
  - Estado: concluído (círculo `--ok-soft` com ✓), em andamento (mini-anel) ou novo (círculo vazado `--field`).
  - Título 15,5/640.
  - Metas com ícone e sem "·": "2 de 9 seções", "50 min", "200 cartões", "Moore, cap. 6".
  - À direita, barra + % ou tag "Concluído".
- **Trilha** (`.trail` e `.tc`, Ref. 1):
  - Linha vertical de 2 px a 13% de branco.
  - Nós: vazado; concluído (sálvia com ✓); atual (branco, com halo de 5 px).
  - `.tc` tem raio 16 e fundo a 5% de branco, com tile de 34, título 15/640, meta 12,5 e chevron.
  - `.tc.now` usa `--inv`, sombra e botão "Retomar". No celular, o botão vira um círculo de 44.
- **Sistema** (`.systile`, Ref. 2):
  - Fundo `--sf2`, raio 16, padding 14.
  - Tile de 40, nome 14,5/650, "4 módulos" e barra fina + % (ou "Não iniciado").

**Progresso e etiquetas.** `.bar` 8 px, `.bar.thin` 6 px; `.bar.stack` com segmentos separados por 2 px (Revisar `--ok`, Aprendendo `--ac`, Novos `--info`). `.ring` passa a SVG, traço 7 sobre `--sf3`, ponta redonda. `.tag` 24 px, raio 7, 12/620.

**Estado vazio** (`.empty`): borda tracejada `--line2`, raio 20, tile de 56 em `--pr-soft`, título 16/650, uma frase que diz o que fazer e um botão primário pequeno. Nada de ícone cinza apagado.

**Flashcard** (`.fc .face`):
- Raio 28, `--sh2`, padding 24/32.
- Duas cartas "atrás" (`::before`/`::after` a 96% e 92%, ancoradas embaixo) sugerem a pilha.
- Cabeçalho: tile do sistema + região + tag do tipo ("Inervação").
- Pergunta 27/35 Figtree. Resposta em serif 28 com a raiz em mono e a explicação em serif 17,5/29.
- Ações "Ver no Atlas 3D" e "Abrir na teoria".
- **`.grades`**: 4 botões de 68 px, raio 16.
  - Os rótulos ficam coloridos: Errei `--bad`, Difícil `--warn`, **Bom** `--pr` (antes "Médio"), Fácil `--ok`.
  - O intervalo previsto aparece embaixo ("4 dias") e o atalho `kbd` no canto.
  - A sugestão da resposta digitada ganha um anel `--pr-soft` (substitui `.sug`).
- Com `prefers-reduced-motion`, o cartão troca a face com fade, sem girar.

**Questão** (`.opt`):
- 54 px no mínimo, raio 16, borda 1,5.
- A letra fica num círculo de 30.
- Estados: selecionada (`--pr-soft`), correta (`--ok-soft` + "✓ Correta") e errada (`--bad-soft` + "✕ Sua resposta").
- A cor nunca aparece sozinha.

**Toast** (`.toast`): raio 16, `--ink` sobre `--bg` (inverte no escuro), ícone ✓ e uma ação ("Desfazer"), com o mesmo verbo do botão que o disparou.

**Modal** (`.modal`): raio 24, `--sh3`, padding 22, scrim de 42% (60% no escuro). Título + ✕; ações à direita, com o destrutivo `.btn.bad` dizendo o que faz ("Excluir baralho"). No celular, vira folha de baixo para cima.

## 6. Telas

**Início, para quem já usa** (`dashboard.js`):
1. Saudação em display + uma frase com pendentes e sequência.
2. Grade `1.42fr 1fr`:
   - **Trilha** "Você parou aqui": módulo atual, anel de %, segmentado "Ler o módulo / Revisar 200 cartões", 4 seções e, no pé, "Testar este módulo (10 cartões)".
   - **Hoje**: o número grande de pendentes, a barra empilhada com rótulos, "Começar revisão", a prova com status "No ritmo", o plano de hoje e a sequência da semana com folga guardada.
3. "Seus sistemas" (8 tiles) e "Precisa de revisão" (acerto por tema + "Treinar estes 4 temas").
4. Os gráficos de 14 dias, os simulados e as metas descem para a última linha.

**Início, primeira visita** (`isNew`):
- Nenhum KPI zerado.
- Card "Monte seu plano em 3 perguntas" (o que estuda, data da prova, minutos por dia) → "Montar meu plano" (pesquisa web §10.2).
- Abaixo, a trilha "Primeiros passos" com 3 passos numerados (é uma sequência de verdade).
- "Escolha um sistema" com tiles.
- A barra inferior aparece sem contador.

**Anatomia teórica** (`teoria.js`):
- Troca os 17 chips que quebram linha e as 17 grades de 1 card por um **trilho de sistemas** à esquerda (`.rail`, 236 px: tile xs + nome + contagem; ativo em sálvia, Ref. 2) e por **listas** de `.mrow` agrupadas.
- Cada grupo tem cabeçalho com tile de 48, h2, "4 módulos, 2 concluídos" e barra do sistema.
- O segmentado no topo tem "Todos / Em andamento (3) / Concluídos".
- No celular, o trilho vira chips roláveis.
- O sumário fixo do leitor (`.toc`) segue destacando a seção atual.

**Flashcards** (`flashcards.js`):
- Na home, o mesmo bloco "Hoje" do Início vem primeiro, com "Revisar todos os 34". A descrição de 3 linhas vira uma frase.
- Baralhos em lista agrupada (Músculos, Osteologia, Neuro, Prova prática), cada um com tile, os 3 contadores rotulados e "Estudar".
- Sessão, de cima para baixo: voltar, baralho e "12 de 34"; barra de acertos/erros com os contadores; cartão; avaliação; atalhos.
- No celular, "Mostrar resposta" e as notas ficam na faixa do polegar, e o ✕ no topo.

**Termo único:** **Flashcards** para a seção, "cartão/cartões" para a unidade.

## 7. Implementação no código atual

1. Fontes:
   - `index.html`: trocar o link do Google Fonts (Inter → Figtree) e `theme-color` para `#173f2f`.
   - `--fu: "Figtree", …`.
2. `:root`: substituir os valores e adicionar os tokens ★, `--sh3` e os raios. Gerar as classes `.s-*` a partir de `modules.json → cats[].id`. Os dois genitais usam `.s-genital`.
3. `main.js`:
   - `NAV` em caixa de frase;
   - `M` com 5 itens;
   - botão de avatar que abre `#sheet`;
   - classe `body.focus` nas rotas `flashcards-*` e `simulados-*` em sessão (esconde `.mnav` e recolhe `.side`).
4. `dashboard.js`:
   - `isNew` decide entre primeira visita e Início normal;
   - o `.cont` atual vira `.cont` + `.trail` (as seções saem de `modules.json`);
   - os `.kpi` dão lugar a `.hoje` e `.systile`.
5. `teoria.js`: `catalog()` passa a renderizar `.teo > .rail + .grp > .card.mlist > .mrow`. Os outros seletores de `.mcard` e `.catgrid` podem sair.
6. `flashcards.js`: rótulos "Bom" e intervalo em `small`, `kbd` nos botões e cores fixas nos contadores.
7. Simulados: `.opt` com texto "Correta" / "Sua resposta".
8. Movimento: um único momento, a virada do cartão. Sem animações de entrada. Respeitar `prefers-reduced-motion`.
9. Depois rodar `python3 oficina/construir_pwa.py`, como manda o CLAUDE.md.
