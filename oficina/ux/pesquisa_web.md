# Pesquisa web: boas práticas de UX para o Corpus · Anatomia

*08/12/2026. Fontes: documentação oficial, guias de suporte, estudos de caso e revisões sistemáticas. Todos os links foram abertos, exceto os marcados com (busca), que só vi nos resultados de busca. O artigo da NN/g sobre estados vazios não pôde ser lido (limite do serviço de leitura), por isso nada aqui se apoia nele. O texto da Kenhub é promocional.*

---

## 1. Início: "o que fazer hoje"

1. **Bloco "Hoje" no topo, com revisar separado de aprender.** O Flashcard Home do RemNote abre com "Today's Goal", um botão azul "Practice [X] Cards", um gráfico da semana e "Learn New Content" separado das revisões. No Corpus: "Hoje: 34 cartões · ~12 min" + **Começar revisão**, e "Aprender novo (Plexo lombar)" como segunda opção. [RemNote](https://help.remnote.com/en/articles/7925835-the-flashcard-home)
2. **Data da prova com status "no ritmo / atrasado".** A aba Exams do RemNote mostra dias restantes, "on track", barra de progresso e cartões do dia, e propõe uma meta ajustada quando o aluno atrasa. O Study Schedule do Osmosis "se ajusta em tempo real". No Corpus: "Prova prática em 9 dias · faltam 3 baralhos · sugerimos 45 cartões/dia". [Osmosis](https://www.osmosis.org/blog/getting-to-know-osmosis-tips-tricks-for-using-the-platform)
3. **Continuar de onde parou.** No caso Headspace da Irrational Labs, uma causa de a prática não ter aumentado foi que os usuários **não achavam o curso ao voltar**. No Corpus: card "Continuar: Plexo braquial (60%)" que leva ao ponto exato da leitura ou à última vista do atlas. [Irrational Labs](https://irrationallabs.com/case-studies/headspace-doubled-course-starts/)
4. **Ciclo aula → teste.** No Osmosis, o aluno vê o vídeo e faz flashcards/quiz logo em seguida, antes da repetição espaçada. Na Kenhub, cada unidade tem atlas, artigo, vídeo e quiz, na ordem sugerida vídeo → quiz → artigo. No fim de cada módulo teórico: **Testar este módulo (10 cartões)**, que já entram no SRS. [Kenhub](https://www.kenhub.com/en/library/education/is-kenhub-worth-it-a-comprehensive-review)

## 2. Flashcards (repetição espaçada)

1. **Três contadores em cores fixas, com rótulo.** No AnkiDroid, **azul** = novos de hoje (20/dia por padrão), **vermelho** = em aprendizagem, **verde** = revisões, e tocar nos números abre o baralho. O AnkiMobile usa verde para revisões e azul para novos. Use essas cores em cada baralho e no topo da sessão, sempre com texto ("Novos 12 · Aprendendo 3 · Revisar 40") para quem não distingue vermelho e verde. [AnkiDroid](https://krmanik.github.io/ankidroiddocs/deck-picker.html) · [AnkiMobile](https://docs.ankiweb.net/ankimobile/deck-list)
2. **Próximo intervalo em cada botão.** No Anki, cada um dos quatro botões mostra quando o cartão volta. No Corpus: "Errei <1 min · Difícil 2 d · Bom 4 d · Fácil 9 d". Assim o SM-2 fica transparente. [Manual do Anki](https://docs.ankiweb.net/manual/studying)
3. **Do reconhecimento à lembrança.** O Quizlet Learn começa com múltipla escolha, passa para resposta digitada e usa autoavaliação quando a resposta é uma posição no diagrama. Tirou V/F e "nenhuma das anteriores" (fáceis de adivinhar, mais abandono). No Corpus: múltipla escolha nas primeiras exposições, resposta digitada depois. [Quizlet](https://medium.com/tech-quizlet/selecting-question-formats-to-maximize-the-testing-effect-7917226a2667)
4. **Acerto sem certeza.** No Lecturio, quem acerta sem certeza revê no mesmo dia, e os status são "Não respondida / Para hoje / Memorizada". O Brainscape usa uma escala de confiança de 1 a 5. No Corpus: depois de um acerto digitado, perguntar "Tinha certeza?" (Não → Difícil). [Lecturio](https://www.lecturio.com/press-releases/new-quiz-feature-spaced-repetition-allows-students-to-study-smarter-not-longer/) · [Brainscape](https://www.brainscape.com/academy/confidence-based-repetition-definition)
5. **Teto de novos e "manutenção".** No RemNote, a meta pode ser "espalhada pela semana", "todas as vencidas" ou 30/60/90/120 cartões, e um documento pode ficar "Maintaining" ou "Paused". No Corpus: baralhos de provas já feitas (ex.: GU) passam para Manutenção, sem cartões novos. [RemNote](https://help.remnote.com/en/articles/7950933-the-daily-learning-goal)

## 3. Metas, sequências e gamificação sem ansiedade

1. **Sequência com meta mínima.** No RemNote, a sequência pede só **10 cartões**, e a meta diária completa é um extra ("Busy days happen"). Num teste do Duolingo, pedir 1 lição em vez da meta completa fez **40%+ mais** usuários manterem 7 dias seguidos. [Mobbin](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs)
2. **Congelamento automático.** No RemNote: 1 congelamento a cada 6 dias, até 2 guardados, usados sozinhos. No Duolingo, deixar 2 equipados aumentou os ativos diários **sem aumentar os dias de folga**. A Smashing sugere 2–3 h de tolerância depois da meia-noite. [Duolingo](https://blog.duolingo.com/how-duolingo-streak-builds-habit) · [Smashing 2026](https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/)
3. **Quebra com acolhimento.** A Smashing troca "Você perdeu sua sequência de 42 dias" por "Você apareceu 42 dias seguidos. Bora de novo?". A Mobbin cita o efeito "dane-se" depois da quebra e um estudo da UCL segundo o qual perder um dia pouco afeta o hábito. Nada de aviso noturno de "sequência em risco".
4. **Marcos breves.** A animação de marco do Duolingo aumentou em **+1,7%** a retenção de novatos no 7º dia. Marcos sugeridos: 7/30/100/365 dias, sem animação quando o sistema pede `prefers-reduced-motion`.
5. **Competição opcional e coletiva.** Numa revisão de 44 estudos (van Gaalen 2021), pontos + placar aumentaram o uso do material em 8 estudos bem controlados, mas os autores alertam que a competição vira "corrida até o fim" e que as recompensas corroem a motivação intrínseca. Uma revisão de 2024 (91 estudos) não comprovou benefício de nenhum elemento isolado, e o limite de tempo foi ao mesmo tempo o mais e o menos preferido. No Corpus: placar desligado por padrão e com meta da turma, não ranking individual. [van Gaalen](https://pmc.ncbi.nlm.nih.gov/articles/PMC8041684) · [2024](https://link.springer.com/article/10.1007/s10459-024-10327-1)
6. **Níveis de domínio em vez de pontos.** A Khan Academy usa Tentou (<70%), Familiar (70–99%), Proficiente (100%) e Dominado (questões mistas), e o nível **pode cair**. Em "Meu Progresso": um nível por grupo (ex.: "Músculos do antebraço"), alimentado por cartões e simulados. [Khan Academy](https://support.khanacademy.org/hc/tr/articles/5548760867853)

## 4. Laboratório Prático e Prova prática

1. **Simular a estação.** No bellringer da U. Alberta são **~90 s por estação**: ~3 s para situar a peça (região e lado), leitura adiante só das perguntas e um chute para voltar depois. No Corpus: modo **Circuito** (60/90 s), etapa opcional "Qual região/lado?", **Marcar para voltar** e revisão das marcadas no fim. [U. Alberta](https://cms.cloudfront.ualberta.ca/medicine/media-library/resources/support-wellness/undergraduate/bellringer-tips-tricks.pdf)
2. **Dois níveis de ocultação.** O Image Occlusion do Anki tem os modos "Hide All, Guess One" e "Hide One, Guess One". A Prática 2 do Corpus já cobre tudo. Falta o botão "Mostrar os outros rótulos" para a fase de aprendizagem. [Fórum Anki](https://forums.ankiweb.net/t/changing-image-occlussion-from-hide-one-guess-one-to-hide-all-guess-one/30913.md) (busca)
3. **Selecionar e confirmar.** No quiz de dissecção do Visible Body, tocar deixa a estrutura **azul**, e só então o aluno envia. Os resultados ficam sobre a miniatura do quiz, com "Refazer" e "Ver resultados". No Corpus: alfinete selecionado → **Confirmar**, e % de acerto em cada prancha. [Visible Body](https://help.cengage.com/visible-body/student/visible-body/ap-quizzes-touch.html)
4. **Feedback no rótulo e sinônimos.** No "Label Anatomy" do BioDigital, a resposta aparece no próprio rótulo depois do envio, e o autor pode aceitar várias estruturas. No Corpus: ao errar, o rótulo da foto se revela com "Também aceito: bíceps braquial". [BioDigital](https://support.biodigital.com/hc/en-us/articles/4417435696407)
5. **Perguntas de 2ª ordem.** A Kenhub tem quizzes de músculos com fixações, inervação e função. Depois do alfinete, o Corpus pode perguntar "Inervação?", gerando a pergunta de `muscles.json`. [Kenhub](https://www.kenhub.com/en/get/anatomy-quizzes)

## 5. Simulados

1. **Modo escolhido na criação.** No UWorld, o Tutor dá resposta e explicação a cada questão e o Timed só mostra o resultado no fim. O Amboss tem Study e Exam. [UWorld](https://tech.medicine.wsu.edu/technology/medical-education/uworld/question-bank-students/) · [Amboss](https://support.amboss.com/hc/en-us/articles/360036038991)
2. **Filtros.** O UWorld filtra por não usadas, erradas, marcadas/omitidas e corretas. No Corpus: "Inéditas", "Só as que errei", "Marcadas".
3. **Ferramentas no modo estudo.** O Amboss deixa **riscar alternativas** e destacar a informação-chave, e "Show Answer" vira "Show all Explanations". No Corpus: uma explicação para **cada alternativa**.
4. **Modo prova realista.** O Exam mode do Amboss tem tempo restante do bloco, **Marcar**, Pausa (avisando que a prova real não tem) e "End Block", que leva à análise da sessão.
5. **Análise que vira ação.** Acerto por sistema, tempo por questão, lista das erradas e **Criar cartões das erradas**, que manda tudo para o SRS.

## 6. Anatomia Teórica

1. **Sumário "Nesta página".** A NN/g recomenda, no desktop, sumário fixo na lateral **destacando a seção atual**. No mobile, o sumário vai no corpo do texto ou os títulos viram acordeão, porque muitos usuários **não notaram sumários fixos recolhíveis**. Os links devem repetir os títulos. [NN/g](https://nngroup.com/articles/table-of-contents)
2. **Medida.** O Practical Typography recomenda corpo de **15–25 px**, **45–90 caracteres** por linha e entrelinha de **120–145%**. No Corpus: parágrafos com ~70ch e tabelas com rolagem própria. [Practical Typography](https://practicaltypography.com/typography-in-ten-minutes.html)
3. **Caixas clínicas e progresso.** A Kenhub usa "clinical relevance boxes" e conta o que foi concluído. No Corpus: "Correlação clínica" com a mesma cor e o mesmo rótulo em todos os módulos (diferente de `var`), e "4/7 seções lidas" na lista.

## 7. Atlas 3D

1. **Gestos, vistas prontas e reset.** No Visible Body: 1 dedo gira, **3 dedos** movem, pinça dá zoom, e um botão reseta a vista. No Primal, as faces de um **cubo de orientação** giram o modelo e HOME ALL volta à vista anterior. No Corpus: botões Anterior/Posterior/Lateral/Superior + **Vista inicial**. [Visible Body](https://help.cengage.com/visible-body/student/visible-body/ap-interact-3d-touch.html) · [Primal](https://www.statref.com/resources/Primal/Guides/Primal_Pictures_3D_Real-time_User_Guide.pdf)
2. **Barra de ações da seleção.** O Complete Anatomy tem Hide, Fade, Isolate, Hide Others e Fade Others, e a ficha traz o nome **em latim**. O Primal tem GHOST e EXAMINE (transparência da seleção ou do resto). No Visible Body, a seleção mostra o nome, a pronúncia e a definição. No Corpus: Ocultar · Esmaecer · Isolar · Ficha · **Desfazer**, com nome PT + TA latina. [Complete Anatomy](https://healthsci.lib.uoa.gr/fileadmin/user_upload/YKB/Complete_Anatomy_Tutorials.pdf)
3. **Árvore com busca e olho.** No Anatomy Tree do BioDigital, o olho oculta, Shift faz seleção múltipla, há Isolate e busca. Como as malhas do three.js **não recebem foco de teclado**, a árvore em HTML também resolve a acessibilidade. [BioDigital](https://support.biodigital.com/hc/en-us/articles/360021858453) · [three.js a11y](https://medium.com/@piplev/three-js-accessibility-c4f45d83f2c6)
4. **Camadas e fixações coloridas.** O Primal tem 5 camadas por tecido, do superficial ao profundo. O BioDigital pinta **origens em vermelho** e **inserções em azul**, e mostra os acidentes ósseos como "tinta" translúcida. No Corpus (`acidentes3d.json`): botões Origens/Inserções/Acidentes com legenda.
5. **Desafio no 3D.** No "Select Anatomy in 3D" do BioDigital, a barra Explore **abre sozinha** para o aluno ocultar o que atrapalha, e o Primal deixa desligar os títulos para autoteste. No Corpus: "Encontre: n. ulnar", sem rótulos, tocar → Confirmar.
6. **Alternativas a gestos.** O artigo de acessibilidade em three.js pede para não exigir gestos de 2/3 dedos nem esconder controles atrás de hover, e o WCAG 2.2 **2.5.7** exige alternativa de clique para todo arrastar. No Corpus: +/− de zoom, setas de giro e um controle numérico para o plano de corte. [WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)

## 8. Navegação mobile

1. **Ações principais embaixo.** Hoober observou 780 pessoas: **49%** usavam uma mão, **36%** o celular apoiado e **15%** as duas mãos. Ele desaconselha funções importantes no canto superior. Respostas, **Confirmar** e **Próxima** ficam na faixa inferior. [UXmatters](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)
2. **No máximo 5 itens na barra.** A Smashing cita as HIG (até 5 itens, o resto em "Mais") e o Spotify, que ganhou **+9%** de cliques ao levar o menu para baixo. O Corpus tem 6 itens: vale testar 5 (ex.: "Mais" no cabeçalho do Início). [Smashing](https://smashingmagazine.com/2020/02/design-mobile-apps-one-hand-usage/)
3. **Menus que sobem de baixo.** A mesma fonte os prefere a menus de tela cheia. No Corpus: ferramentas do atlas numa folha inferior, com botão de fechar.

## 9. Acessibilidade e tema escuro

1. **Alvos.** O WCAG 2.2 **2.5.8 (AA)** pede 24×24 px ou espaçamento equivalente, e o 2.5.5 usa **44×44**. No Corpus: 44 px nos botões de resposta e uma área de toque invisível de 44 px em volta de cada **alfinete**. [W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)
2. **Foco.** O **2.4.11 (AA)** proíbe foco escondido por conteúdo do próprio site, um risco com cabeçalho e barra fixos (resolve com `scroll-padding`). O 2.4.13 pede contorno de ≥2 px com contraste de 3:1. O 3.2.6 pede ajuda sempre no mesmo lugar ("?" com gestos e atalhos).
3. **Movimento.** O web.dev manda respeitar `prefers-reduced-motion` e tirar o movimento não essencial: no máximo 3 flashes por segundo e pausa para animações acima de 5 s. No Corpus: sem rotação automática no atlas e fade no lugar da virada de cartão. [web.dev](https://web.dev/learn/accessibility/motion.md.txt)
4. **Escuro em cinzas.** A Smashing recomenda cinza (#121212) em vez de preto, contraste ≥4,5:1, atenção à **halação** em quem tem astigmatismo, nada de fontes finas e seguir `prefers-color-scheme`. A Superhuman deixa **mais claras as superfícies mais próximas** e usa texto branco a **~90%**. As duas divergem sobre a saturação dos destaques (Superhuman aumenta, Smashing reduz), então confira com um verificador de contraste. [Smashing 2025](https://smashingmagazine.com/2025/04/inclusive-dark-mode-designing-accessible-dark-themes/) · [Superhuman](https://blog.superhuman.com/how-to-design-delightful-dark-themes/)

## 10. Texto em PT-BR e primeira visita

1. **Tom e termos.** O codelab do Material (pt-BR) pede texto "conciso, mas não robótico", **você**, sem misturar "eu/meu" com "você/seu" na mesma frase, **os mesmos termos em toda a interface**, controles citados pelo rótulo e erros com solução, sem piada. No Corpus: escolher entre "Cartões" (aba) e "Flashcards" (tela). [Material](https://codelabs.developers.google.com/codelabs/material-communication-guidance?hl=pt-br)
2. **Três perguntas na entrada.** No Headspace, perguntas curtas antes da recomendação **dobraram** os inícios de curso (31% → 63%), +7,6 p.p. só pelas perguntas. Mas a prática não aumentou, e o efeito do plano de compromisso sumiu em 2–3 dias. No Corpus: módulo atual, data da prova e minutos por dia → meta pronta, sem esperar milagre. [Irrational Labs](https://irrationallabs.com/case-studies/headspace-doubled-course-starts/)

---

## Top 12 mudanças de maior impacto (impacto ÷ esforço)

| # | Mudança | Impacto | Esforço | Base |
|---|---|---|---|---|
| 1 | Bloco **Hoje** no Início: cartões + minutos + "Começar revisão" | Alto | Baixo | RemNote |
| 2 | Contadores **Novos/Aprendendo/Revisar** (cor + rótulo) e intervalo previsto nos botões | Alto | Baixo | AnkiDroid, Anki |
| 3 | Alvos de **44 px** (respostas, alfinetes) e foco não encoberto pelas barras fixas | Alto | Baixo | WCAG 2.2 |
| 4 | Sequência de 10 cartões, **congelamento automático**, mensagem acolhedora | Alto | Baixo–médio | RemNote, Duolingo, Smashing |
| 5 | **Data da prova** + "no ritmo/atrasado" + plano de recuperação | Alto | Médio | RemNote, Osmosis |
| 6 | Modo **Circuito** da prova prática (60/90 s, marcar, revisão no fim) | Alto | Médio | U. Alberta |
| 7 | Simulados **Tutor/Cronometrado**, filtros, análise e "Criar cartões das erradas" | Alto | Médio | UWorld, Amboss |
| 8 | Atlas: **Ocultar/Esmaecer/Isolar/Desfazer**, vistas + reset, alternativas a gestos | Alto | Médio | Complete Anatomy, Primal, WCAG 2.5.7 |
| 9 | Teoria: 45–90 caracteres por linha, sumário com a seção atual | Médio | Baixo | Practical Typography, NN/g |
| 10 | **Continuar de onde parou** + "Testar este módulo" | Médio | Baixo | Headspace, Osmosis, Kenhub |
| 11 | Escuro em cinzas (#121212), texto ~90%, movimento reduzido | Médio | Baixo | Smashing, Superhuman, web.dev |
| 12 | Um termo só (Cartões/Flashcards), barra com ≤5 itens, entrada com 3 perguntas | Médio | Baixo–médio | Material, Smashing, Irrational Labs |
