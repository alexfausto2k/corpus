# Auditoria de UX · Corpus · Anatomia (8/12/2026)

Método: avaliação heurística (Nielsen), revisão do código (`index.html`, `css/app.css`, `js/main.js`, `js/views/*.js`), medições com Playwright em 390×844 (toque) e 1440×900, contraste WCAG calculado a partir dos tokens de `app.css`. Os prints citados estão em `/home/claude/ux/shots/`. A lista "Dashboard, Anatomia Teórica…" que aparece no rodapé das capturas de página inteira foi ignorada, mas a causa dela é um problema real de acessibilidade (ver Navegação).

## 1. Resumo: os 5 maiores problemas

1. **Crítico: peça do laboratório no celular.** O `.stage` vai de y=243 a y=851 e tem `touch-action:none` (app.css:220). Ao arrastar o dedo sobre a foto, a imagem se move e a página não rola. A barra de zoom (`.stagebar`, y 805–841) fica escondida atrás da barra inferior (y 787–844), e o painel de resposta só começa em y=867, fora da tela.
2. **Alto: páginas longas sem sumário nem busca.** No celular, a lista do Laboratório tem 191 fotos e **68.058 px** de altura, sem busca. Um módulo de teoria tem **23.199 px**, e o sumário some abaixo de 1100 px (`.toc{display:none}`, app.css:194).
3. **Alto: o primeiro uso é um painel de zeros com recomendações que se contradizem.** São 6 KPIs zerados e 3 gráficos vazios. O hero diz "Músculos do membro superior", o "Plano de hoje" diz "Ler: Introdução e sistema esquelético" e as Recomendações dizem "Introdução…".
4. **Alto: o app perde trabalho e promete coisas que não faz.** Trocar de tela apaga o simulado em andamento. O botão "Retomar" do painel leva a `#simulados`, que é o formulário, e não à prova (`setLast('simulados'…)`, simulados.js:54). Botões do assistente de IA aparecem no GitHub Pages, onde ele não funciona (ai.js:59).
5. **Alto: acessibilidade.** No tema escuro, texto branco sobre `--ok` dá 1,97:1 e sobre `--bad` dá 2,49:1. O foco fica invisível no card hero (1,0:1). A folha "Mais" fica fora da tela mas continua focável. A navegação não tem `aria-current`, e chips e botões segmentados não têm `aria-pressed`.

## 2. Problemas por tela

### Início (Dashboard)
- **Alto · painel vazio para quem está começando.** Evidência: `desk_light_inicio.png` mostra "0 %", "0 min", "0 dias", "0", "0", "—", um gráfico de barras vazio e dois estados vazios. Correção: em `dashboard.js` `render()`, quando `isNew` for verdadeiro, troque `.kpis` por um card "Primeiros passos" com 3 ações (ler 1 módulo, primeira sessão de 20 cartões, simulado de 10 questões). Esconda a seção "Seu desempenho" até `st.log.length ≥ 1`.
- **Alto · três sugestões diferentes de por onde começar.** Evidência: o hero aponta para `teoria-musculos-ms` (linha 43), o plano usa `nm` (linha 28) e `recommendations()` sugere outro módulo. Correção: use o mesmo `nm` no hero (`href="#teoria-${nm.id}"`, título `nm.t`) e tire das Recomendações o que já está no plano.
- **Médio · "Plano de hoje" parece checkbox, mas é link, e marca itens errados.** O item "Ler: Introdução" aparece marcado depois de ler *qualquer* módulo (`todayLog.some(l => l.k === 'theory')`, linha 28; reproduzido: ler Diencéfalo marcou "Introdução"). Correção: verifique `l.route === 'teoria-'+nm.id`. Para ficar claro que é um link, troque `.ck` vazio por contador ("0/20") e uma seta.
- **Médio · KPI "Flashcards pendentes 0" com 2519 novos esperando.** Correção: mostre "Para hoje" = `c.due + min(c.nw, newPerDay)`.
- **Médio · hero no tema escuro é a superfície mais clara da tela** (`desk_dark_inicio.png`, fundo #4cb6c5). Correção: `.cont{background:light-dark(var(--pr),#0f3a43);color:light-dark(#fff,var(--ink))}` e ajustar `.cont .btn`.

### Anatomia Teórica (lista)
- **Médio · 18 chips quebram em ~6 linhas no celular, e a página tem 7.468 px.** Correção: em `@media (max-width:620px)`, use `.chips{flex-wrap:nowrap;overflow-x:auto;scroll-snap-type:x mandatory}`.
- **Baixo · o `.tag` de cada card repete o título da seção** ("Sistema esquelético" dentro de "Sistema esquelético", `desk_light_teoria.png`). Esconda a tag quando os cards estiverem agrupados.

### Módulo de teoria
- **Alto · sem sumário em tablet e celular.** São 23.199 px de rolagem (`mob_light_teoria-diencefalo-telencefalo.png`). Correção: abaixo de 1100 px, renderize em `teoria.js` um botão fixo "Seções" que abre a `.sheet` com os links do `.toc`, mais um botão "voltar ao topo".
- **Médio · tabelas em serifa de 13,5 px com cabeçalhos de 12 px** (print desktop, "Classificações"). Correção: `.doc table.t{font-family:var(--fu)}`.
- **Médio · alvos de toque muito pequenos.** Os links de giros e sulcos têm 16–19 px de altura (77 no módulo). Correção: `.doc .prose a{display:inline-block;padding:6px 0}` ou use `.chip`.
- **Médio · "Perguntar ao assistente" aparece no GitHub Pages**, e o aviso de indisponibilidade só surge depois de enviar a pergunta. Correção: em `main.js`, `document.documentElement.classList.toggle('noai',!window.claude)`. No CSS, `.noai #aiBtn,.noai [data-ai]{display:none}`, e marque os botões de IA com `data-ai`.

### Laboratório (lista)
- **Alto · 191 fotos numa página só, sem busca** (`mob_light_laboratorio.png`). Correção: em `library()` (lab.js:40), adicione um `<input>` de filtro com `norm()` e transforme cada grupo `p.rn` em `<details>` que mostra 4 miniaturas e "ver todas (13)". No celular, use `.pecas{grid-template-columns:repeat(2,1fr)}`.
- **Médio · "Identificação livre" e "Por marcador" levam ao mesmo lugar** (`'#laboratorio-' + all[0].id`, lab.js:47): abrem a primeira peça de rim sem pré-selecionar o modo. Correção: passe o modo na rota (`#laboratorio-<id>:marcador`) e leia isso em `stage()`/painel.

### Peça do laboratório
- **Crítico · armadilha de rolagem no celular.** Ver Resumo 1 (`mob_light_laboratorio-n_rim_fascia.png`). Correção: `@media (max-width:700px){.stage{height:min(52vh,420px);touch-action:pan-y pinch-zoom}}`. No tratador de ponteiro de `stage()`, só faça pan com um dedo quando `s>1`. Remova `bottom:10px` da `.stagebar` (app.css:346) para ela voltar ao topo e transforme `.panel` em barra fixa acima da `.mnav` com o seletor de modo e o campo de resposta.
- **Alto · alfinetes de 26×26 px (`.pin`) e 14×14 px (`.pk-dot`).** Correção: aumente a área de toque sem mudar o visual: `.pin::after,.pk-dot::after{content:"";position:absolute;inset:-10px}`.
- **Médio · botões da `.stagebar` só têm `title`** (lab.js:59). Adicione `aria-label` e `aria-pressed` aos botões de alternância (alfinetes/legendas).

### Atlas 3D
- **Médio · duas buscas empilhadas no celular** (`#gq` e `#a3q`). Correção: na rota atlas, esconda `.gsearch` abaixo de 860 px, por exemplo com uma classe `atlas` no `#app` definida em `render()`.
- **Médio · quem abre pela primeira vez não recebe instrução de gestos** (`mob_light_atlas.png`). Correção: mostre um balão único "Arraste para girar · pinça para ampliar · toque para identificar" e guarde `S.st.settings.a3hint`.
- **Baixo · controles pequenos no toque.** `.a3views button` tem 48×36, `.seg` tem 32 px e os checkboxes têm 16 px (a linha do label tem ~34 px). Use `@media (pointer:coarse){.a3views button{height:44px}.sysl label{min-height:44px}}`.

### Atlas: encéfalo
- **Médio · dois conjuntos de vistas com nomes diferentes.** À direita ficam "Ant/Post/Lat D/Lat E/Sup/Inf" e no painel ficam "Lateral/Medial/Superior/Inferior (base)…" (`desk_light_atlas-encefalo.png`). Correção: esconda `.a3views` quando o modo neuro estiver ativo (`atlas_neuro.js`).
- **Médio · no celular o painel cobre 88vw do modelo.** Correção: abaixo de 620 px, faça `.a3side` virar folha inferior como `.a3fx` (app.css:258), deixando o encéfalo visível.

### Flashcards (lista)
- **Médio · 24 baralhos com 2 botões de 32 px cada; 5.985 px no celular.** Não há uma chamada única para "estudar o que é de hoje". Correção: coloque no topo `a.btn.p.lg` "Sessão de hoje (N cartões)" → `#flashcards-tudo`, agrupe baralhos por sistema e passe "Criar cartão" a botão secundário.

### Flashcards (estudo)
- **Alto · o verso fica cortado e com rolagem interna.** Em `m_fc_back.png`, a linha "Inserção…" some na borda do card. A causa é `.fc .face{position:absolute;inset:0;overflow:auto}` (app.css:290) com altura fixa de 330 px. Correção: deixe a face visível no fluxo normal (`.fc.flip .back{position:relative}` e `.fc.flip .front{position:absolute}`).
- **Médio · zoom automático do iOS ao focar campos.** `.ansf input` tem 15 px e `.gsearch input` tem 14 px; o Safari amplia campos abaixo de 16 px, inclusive na resposta digitada da prova prática. Correção: `font-size:16px`.

### Simulados
- **Alto · progresso perdido.** O estado vive dentro de `start()`, e a função de limpeza de `render()` descarta tudo. Correção: salve `{qs,ans,i,t0,cfg}` em `S.st.run`, crie a rota `#simulados-run` e use `setLast('simulados-run',…)`. Peça confirmação ao sair.
- **Médio · no celular, as "Sugestões rápidas" (o caminho mais curto) ficam abaixo de um formulário com 29 chips** (`mob_light_simulados.png`). Correção: em ≤1000 px, `order:-1` no card de sugestões.
- **Médio · cada resposta recria a tela inteira** (`paint()` com `innerHTML`), e o foco volta para o `body`. Correção: depois de `paint()`, foque `#qb` (`tabindex="-1"`).
- **Médio · alvos pequenos.** `.qnav button` tem 32×32 (app.css:319, 15 botões em 2 linhas) e "Finalizar" tem 32 px ao lado do título (`m_sim.png`). Use 44 px em `pointer:coarse` e leve "Finalizar" para o fim.

### Meu Progresso
- **Médio · mapa de constância com células de ~86 px** (12 colunas `1fr` com `aspect-ratio:1`, progresso.js:17), o que dá ~650 px cinzas para quem é novo (`desk_light_progresso.png`). Correção: `grid-template-columns:repeat(12,14px)`, células de 14 px, legenda e rótulos dos dias, e valor em `aria-label`.
- **Baixo · "1 dias"** (texto fixo em progresso.js:15). Use o mesmo plural do dashboard.

### Materiais e Biblioteca
- **Médio · a seção "Módulos teóricos da plataforma" repete a lista da Teoria** (`desk_light_biblioteca.png`) e leva a página a 5.241 px no celular. Correção: troque por um link "Ver módulos em Anatomia Teórica".
- **Médio · filtro e selects sem rótulo, só placeholder** (biblioteca.js:25). Adicione `aria-label` ou `<label class="sr">`.

### Configurações
- **Médio · cada parte salva de um jeito.** O nome salva no `onchange` (config.js:26), o tema aplica na hora e o "Ritmo" exige clicar em "Salvar". Correção: salvamento automático em todos os campos, com `toast('Salvo')`.
- **Médio · metas editáveis em dois lugares** (modal `#editGoals` no dashboard e aqui). Correção: o botão "Editar" do dashboard leva a `#configuracoes`.
- **Baixo · o texto "Automático segue o tema… do Claude" aparece também no GitHub**, o botão de tema do cabeçalho mostra sempre a lua e o backup só pode ser copiado para a área de transferência. Acrescente "Baixar .json" (Blob).

### Navegação global
- **Alto (a11y) · a folha "Mais" fica fora da tela, mas continua focável e é lida por leitores de tela.** Só há `transform` (app.css:83), e é isso que produz o artefato nas capturas de página inteira. Correção: `.sheet{visibility:hidden;transition:transform .28s,visibility 0s .28s}.sheet.on{visibility:visible;transition-delay:0s}`. Adicione também `role="dialog"`, foco no primeiro link, fechar com Esc e `aria-expanded` no `#moreBtn`.
- **Médio · a folha "Mais" repete as 5 abas da barra, e nenhuma aba fica ativa em Simulados/Progresso/Biblioteca/Config** (`m_sim.png`). Correção: em `paintNav()`, a folha lista só o que não está em `M`, e `#moreBtn` recebe `.on` quando `cur` não está em `M`.
- **Médio · nomes diferentes para o mesmo destino:** Dashboard/Início, Flashcards/Cartões, Laboratório Prático/Lab. Padronize "Início" e "Flashcards".
- **Médio · buscas que terminam em beco sem saída.** Resultados de neuro vão para `#teoria` (main.js:87) e acidentes sem 3D vão para `#flashcards` (main.js:86). Correção: use `modOf('tab:neuro:'+…)`, como já é feito para as vísceras.
- **Médio · no celular, o nome do resultado quebra ("M. / Deltoide")** porque `.sres .k{white-space:nowrap;margin-left:auto}` (app.css:67) ocupa a linha. Correção: abaixo de 860 px, `.sres button{flex-direction:column}`.
- **Baixo · os resultados continuam abertos depois da troca de rota** (medido: `#gres.on` após o hashchange). Em `render()`, chame `gres.classList.remove('on')`.

## 3. Acessibilidade

**Contraste (WCAG 2.x, calculado dos tokens):**

| Par | Claro | Escuro |
|---|---|---|
| `--ink` / `--bg` | 16,4 | 16,0 |
| `--mut` / `--sf` · `--sf2` | 5,3 · 4,7 | 6,4 · 5,9 |
| `--pr` / `--sf` | 7,5 | 7,4 |
| `--pr-on` / `--pr` (botão primário) | 7,5 | 6,7 |
| `--ac` / `--ac-soft` (badge do menu, 11 px) | **3,56** | 6,1 |
| `--ac` / `--sf` ("pendentes" nos baralhos) | **4,10** | 7,1 |
| `--warn` / `--warn-soft` (`.var`, `.tag.warn`) | **3,96** | 8,0 |
| `--ok` / `--ok-soft` (`.tag.ok`, `.fb.ok`) | **4,33** | 7,3 |
| #fff / `--ok` (`.btn.ok`, `.btn.okb`, `.opt.ok .L`) | 4,98 | **1,97** |
| #fff / `--bad` (`.btn.bad`, `.tag.bad` app.css:390) | 5,7 | **2,49** |
| #fff / `--ac` (número do `.pin`) | **4,10** | **2,47** |
| borda `--line2` / `--sf` (inputs, chips; mínimo 3:1) | **1,46** | **1,68** |
| contorno de foco `--pr` sobre o hero `.cont` | **1,0** | **1,0** |

Correções: no escuro, use `color:var(--pr-on)` (texto escuro) em vez de `#fff` sobre `--ok`, `--bad` e `--ac`. No claro, escureça `--ac` para #a94f2b e `--warn` para #8a560c. Defina `--line2` claro como #9aa8af nas bordas de controles. Use `.cont :focus-visible{outline-color:var(--pr-on)}`.

**Alvos abaixo de 44 px (390×844):** campo de busca 38 px; `.ibtn` 38×38 (cabeçalho); `.chip` 30 px (Teoria 18, Simulados 29, Lab 8); `.btn.s` 32 px (48 nos baralhos, "Baralhos", "Abrir"); `.seg button` 32 px; `.qnav` 32×32; `.pin` 26×26; `.pk-dot` 14×14; `.stagebar` 36×36; `.a3views` 48×36; links do `.prose` com 16–19 px; links do "Plano de hoje" 31 px. A `.mnav` e os botões `.grades` (56 px) passam. Correção global: `@media (pointer:coarse){.btn.s,.chip,.seg button,.ibtn,.qnav button{min-height:44px}.ibtn{width:44px}}`.

**Foco:** o anel global `:focus-visible` funciona: 22 tabulações medidas, todas com 2 px. As falhas são o hero (1,0:1), a ausência de link "pular para o conteúdo", os 9 links fantasmas da `.sheet`, nenhum `aria-current="page"` (medido: 0) e o `<nav>` sem `aria-label`. Os modais (`core.js modal()`) não movem nem prendem o foco.

**Movimento reduzido:** a regra global em app.css:23 desliga transições CSS, incluindo o giro do cartão. Ficam de fora o `scrollIntoView({behavior:'smooth'})` em lab.js:112 e teoria.js:98. Use `matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'`.

**Rótulos:** Configurações e metas usam `label.f` corretamente. Faltam rótulos em `#a3q` e `#a3reg` (atlas.js:34–36) e em `#bq`, `#bt` e `#bs` (biblioteca.js:25). Chips e segmentados (Teoria, Lab, Simulados, Config) não informam o estado: use `aria-pressed`.

## 4. Arquitetura de informação e navegação

- **Ordem do menu.** No desktop, a ordem Teoria → Lab → Atlas → Flashcards → Simulados, com Progresso/Biblioteca/Config separados (`k === 6`, main.js:25), é coerente. No celular, Simulados (uso semanal, com meta própria) fica escondido em "Mais", enquanto o Atlas 3D, que baixa de 1,4 a 4,6 MB por sistema, ocupa uma aba. Recomendo a barra Início · Teoria · Lab · Flashcards · Simulados e o Atlas 3D como primeiro item de "Mais". Antes, vale conferir em `st.log` (k = '3d' × 'quiz') o que a turma realmente usa.
- **Caminhos duplicados:** a lista de módulos aparece em Teoria e Biblioteca; a "Prova prática" aparece em Lab (`#laboratorio-prova`), Flashcards (baralhos "Prova prática") e Simulados ("Prova prática (todas as estações)"), com mecânicas diferentes; as metas aparecem no Dashboard e em Config; o tema, no cabeçalho e em Config; a busca, em `#gq` e `#a3q`; e os KPIs de tempo, sequência e estruturas, no Dashboard e no Progresso. Sugestão: uma página "Prova prática" no Lab que reúna os três formatos, com os outros pontos levando a ela.
- **O que o novato vê:** um painel de zeros e três "comece por aqui" diferentes. Ele nunca é apresentado ao Atlas, ao Lab nem ao fato de que o progresso fica só neste navegador (a informação está escondida no rodapé da sidebar e, no celular, nem aparece). Adicione ao card "Primeiros passos" um aviso sobre onde o progresso é salvo e um link para backup.
- **Estados vazios:** os do Dashboard ("Faça um simulado…") têm ação, o que é bom, mas aparecem como caixa dentro de caixa, porque `data/gu/gu.css:240` estiliza `.empty` globalmente com borda e sombra. Restrinja a regra para `.res .empty`. No Progresso, "Nenhum ainda." aparece 2 vezes sem nenhuma ação, e o mapa de calor fica vazio. Mostre um único card com "Seu histórico aparece aqui depois da primeira sessão" e um botão.

## 5. Quick wins (≤1 h cada) × mudanças maiores

**Quick wins**
1. `.sheet` fechada com `visibility:hidden`, `aria-expanded` e Esc.
2. Restringir `.empty` de gu.css a `.res .empty`.
3. Ajustes de contraste (seção 3) e `.cont :focus-visible`.
4. `font-size:16px` em `.gsearch input` e `.ansf input`.
5. Regra `pointer:coarse` com 44 px e `::after` nos alfinetes.
6. `.stagebar` no topo e `.stage` com 52vh no celular.
7. `aria-current`, `aria-pressed`, `aria-label` (`.stagebar`, filtros).
8. Fechar `#gres` em `render()`; folha "Mais" sem repetir as abas e `#moreBtn.on`.
9. Esconder a IA quando `!window.claude`.
10. Hero e plano com o mesmo `nm`; critério de "Ler"; "1 dias".
11. Mapa de calor com células de 14 px.

**Mudanças maiores**
1. Peça do Lab no celular: `touch-action:pan-y`, pan só com zoom e painel de resposta fixo.
2. Simulado retomável (`S.st.run`, `#simulados-run`).
3. Lab com busca e grupos recolhíveis; sumário móvel na Teoria.
4. Onboarding no Dashboard e KPI "Para hoje".
5. Um só ponto de entrada para a "Prova prática"; tirar a lista de módulos da Biblioteca.
6. Barra inferior com Simulados (se o uso confirmar) e nomes padronizados.
7. Verso do flashcard sem rolagem interna; Atlas com folhas inferiores e balão de gestos.
