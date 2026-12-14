# Guia dos resumos completos dos módulos teóricos

Meta: cada módulo de `data/modules.json` ganha um **resumo completo** em `data/teoria/<id>.html`, no mesmo nível dos resumos do Gênito-Urinário (`data/gu/uri.html`, `masc.html`, `fem.html`): denso, didático, organizado, com caixas de prova e clínica, tabelas, esquemas, mnemônicos, mapa-mestre, pontos finais e questões com respostas. É o que o estudante lê para a prova.

## Como o app mostra
- O leitor (`js/views/teoria.js`) põe o HTML num shadow DOM com `css/gu_base.css`, `data/gu/gu.css` e `data/teoria/teoria.css`. Nada do CSS do app entra; só as classes abaixo têm estilo.
- Depois do resumo, o app continua mostrando as **Tabelas comparativas** (as diretivas `[[tab:…]]` do módulo, geradas de `muscles.json`, `landmarks.json`, `visceras.json`, `neuro.json`, `regioes.json`), as **Imagens e modelos 3D** e as **Questões de fixação** do JSON. Os campos de texto (`intro`, `conceitos`, `classif`, `loc`, `morf`, `irr`, `ven`, `linf`, `inerv`, `clin`, `resumo`) deixam de aparecer: **todo o conteúdo deles tem de estar no resumo**, conferido e melhorado.
- Não precisa repetir em tabela, linha por linha, o que as tabelas geradas já mostram (ex.: origem/inserção de cada músculo). Use os dados para escrever a síntese que as tabelas não dão: padrões, lógica, comparações, compartimentos, o que diferencia uma estrutura da vizinha, clínica.

## Leia antes de escrever
1. `data/gu/uri.html` inteiro (é o modelo de estrutura, tom e densidade) e uma olhada em `data/gu/masc.html`.
2. O módulo em `data/modules.json` (todos os campos) e as tabelas de dados que ele usa.
3. Os dados do mesmo assunto: `data/muscles.json`, `landmarks.json`, `visceras.json`, `neuro.json`, `regioes.json`, `encefalo.json`, `structures.json` (fichas do atlas), `questions.json` (questões clínicas do app). O resumo não pode contradizer esses arquivos; se achar erro neles, **não edite**: anote no seu arquivo de notas (abaixo).

## Estrutura (fragmento HTML, sem `<html>`, `<head>`, `<body>`)
1. `<section class="cover">`: `<p class="sub">` (o que o módulo cobre, uma linha longa), `<p class="meta">` (fontes, honestamente: "Baseado na aula X do Corpus e nos dados do app; aprofundamento em Moore, Machado, Netter/Gray…" conforme o que você de fato usou), `<div class="cover-grid">` com `<div class="box key">` "Como usar este resumo" (`<ol>` de 3–5 passos) e `<div class="legend">` com `<div class="chips">` de `<span class="chip o" style="--c:#…">` (código de cores das seções) e a `boxlegend` como no GU. Depois `<div class="ideias">` "As cinco ideias que organizam a matéria".
2. Sumário: `<section class="sec"><h2>Sumário</h2><ol class="toc2">…</ol></section>` (como no GU).
3. Seções numeradas: `<section class="sec">` (ou `sec flow`) com `<h2><span class="num n-c1">1</span>Título</h2>`; `<h3>`, `<h4>`, `<p>`, `<ul>`, `<ol>`. Varie a cor por tema (`n-c1`…`n-c8`).
4. Caixas: `<div class="box key">` (Em uma frase), `box prova` (Cai na prova), `box clin` (Correlação clínica), `box deep` (Aprofundamento), `box mnem` (Mnemônico), cada uma começando com `<div class="tag">Título</div>`. `<div class="grid2">` põe duas caixas lado a lado. `<p class="note">` para observação curta.
5. Tabelas: `<table class="dense"><thead>…</thead><tbody>…</tbody></table>`; a primeira coluna pode ter `<td class="g-c1">` … `g-c8` (fundo colorido). Tabelas largas rolam sozinhas.
6. Esquemas: `<figure class="fig"><svg viewBox="0 0 680 H" …>…</svg><figcaption><b>Figura N.</b> …</figcaption></figure>`. Prefira fluxogramas, árvores de ramificação, cortes esquemáticos simples e mapas de relação (caixas, setas, rótulos em português), corretos acima de bonitos. Fundo do SVG é branco: use cores de texto escuras. `font-family="Inter, Helvetica, Arial, sans-serif"`, tamanho mínimo 9. 2 a 5 figuras por módulo. Ids internos de `<marker>` precisam ser únicos no arquivo (prefixe com o nome da figura).
7. Fecho, como no GU: seção "Mapa-mestre" (`<table class="dense master">`, uma linha por estrutura principal), "Os N pontos que mais caem" (`<ol>`), mnemônicos reunidos, e "Questões" (`<ol class="questions">`, 8–15 perguntas de prova, discursivas ou de associação) seguidas de "Respostas" (`<ol class="answers">`, mesma ordem, explicadas).
8. Divergência entre fontes: `<div class="var">Moore: …; Machado: …</div>` (o app já põe o título).
9. Links: atlas `<a class="atl" href="#atlas-<k>">Nome</a>` (k = campo `k` das malhas em `atlas/manifest.json`; giros e sulcos: ids de `data/encefalo.json`, sulco como `#atlas-sulco:<id>`), outro módulo `<a href="#teoria-<id>">`, peça do laboratório `<a href="#laboratorio-<id>">` (ids de `data/lab.json` e `data/lab2.json`). Use links do atlas com generosidade nas estruturas principais.
10. Imagens: renders do nosso Atlas 3D em `img/teoria/<id>/` (gerados por `oficina/figuras3d.py` a partir de `oficina/figuras3d_spec.py` e inseridos por `oficina/figuras3d_inserir.py`; ver `oficina/revisao/figuras.md`) e fotos próprias da turma (`img/lab/…`, `img/lab2/…`, com `<img class="img" src="…" alt="…">` dentro de `<figure class="fig">`). **Nunca** `img/aulas/`, Netter ou qualquer imagem da internet.

Proibido: `<script>`, `<style>`, `<link>`, `<iframe>`, atributos `on…`, recursos externos, travessão (—): use dois-pontos, vírgula ou parênteses. Classes só do vocabulário: `tag plain box key prova clin deep mnem grid2 sec flow num dense master sm img fig tight chip o mini note toc2 sub questions answers legend ideias cover cover-grid cols2 chips boxlegend meta var atl n-c1…8 g-c1…8`.

## Conteúdo
- Português do Brasil, Terminologia Anatômica em português, frases curtas e diretas, negrito no que é cobrado. Explique o porquê (lógica embriológica, funcional, clínica), não só a lista.
- Cubra, quando se aplicar: definição e divisão, localização e relações, morfologia, irrigação, drenagem venosa e linfática, inervação, função, variações, embriologia útil, correlações clínicas (semiologia, lesões, cirurgia, imagem), comparações (D × E, homem × mulher, criança × adulto).
- **Não invente.** Use só o que é consenso nos livros-texto (Moore, Machado, Gray, Netter, Sobotta, Snell). Na dúvida, deixe fora. Números (níveis vertebrais, medidas, raízes) só quando tiver certeza; onde os livros divergem, `var`.
- "Cai na prova" = ponto de alto rendimento. Não atribua a provas específicas (não escreva T136, T137 etc.).
- Tamanho-alvo: 35–70 KB por módulo, proporcional à matéria.

## Conferir
- `python3 oficina/teoria_check.py <id> …` da raiz: precisa sair sem ERRO.
- Para ver como fica: `python3 oficina/ux/shot.py teoria-<id> /tmp/shot_<id> 3` tira prints em computador e celular, claro e escuro (o script mostra o resumo sem precisar mexer em `modules.json`). Abra alguns com a ferramenta Read. **Não edite `data/modules.json`**: outros agentes trabalham ao mesmo tempo; quem integra é o agente principal.
- Notas para o agente principal (erros encontrados nos dados, dúvidas, correções feitas em relação ao texto antigo do módulo): `oficina/teoria_notas/<seu-lote>.md`.
- Não faça commit, push nem publicação.
