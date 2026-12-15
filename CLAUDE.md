# Corpus · Anatomia: como manter este repositório

Este repositório É o site (GitHub Pages, raiz) e também guarda a "oficina" (`oficina/`) para qualquer conversa nova continuar de onde parou.

## Estrutura
- `index.html`, `css/`, `js/` (ES modules sem build): casca, rotas por `#hash`, views em `js/views/`.
- `data/`: TODO o conteúdo anatômico, separado da interface. Flashcards e simulados são gerados destes arquivos:
  - `muscles.json` (origem, inserção, inervação, raízes, ação, clínica; grupos por região), `landmarks.json` (acidentes ósseos; `t`: `passa` o que passa, `fixa` o que se fixa, `ref` o que é e com o que se articula; os das pranchas da turma vêm de `oficina/acidentes_novos.py`),
  - `visceras.json` (cardiovascular, respiratório, digestório, endócrino, linfático e órgãos dos sentidos: localização, morfologia, irrigação, drenagem, inervação, função e clínica de cada víscera e grande vaso; gera flashcards e questões),
  - `regioes.json` (anatomia topográfica: limites, conteúdo e clínica de trígonos, fossas, canais e túneis; gerado por `oficina/topografia.py`; diretiva `[[tab:topo:grupo]]`),
  - `cortes.json` (anatomia seccional: cortes transversais em SVG gerados das malhas do atlas por `oficina/cortes.py`; conferir com `oficina/cortes_conferir.py`; diretiva `[[cortes]]`, visualizador em `js/views/cortes.js`),
  - `neuro.json` (embriologia e função de cada parte do SN, nervos cranianos, plexos), `structures.json` (fichas do atlas 3D),
  - `encefalo.json` (modo Neuroanatomia do atlas: linhas dos sulcos e âncoras dos rótulos dos giros, geradas por `oficina/sulcos.py` a partir da fronteira entre as malhas dos giros, conferir com `oficina/sulcos_conf.py`; lobos, áreas funcionais, fichas de giros e sulcos, camadas e cortes clássicos em `oficina/encefalo_conteudo.py`; diretivas `[[tab:giros]]`, `[[tab:sulcos]]`, `[[encefalo]]`),
  - `img/teoria/<id>/*.webp`: figuras dos resumos renderizadas do próprio Atlas 3D (`oficina/figuras3d.py` + `figuras3d_spec.py`, inserção com `figuras3d_inserir.py`; captura por `window.__corpusCapture` em `js/views/atlas.js`, que não muda o uso normal). Lista em `oficina/revisao/figuras.md`.
  - `teoria/<id>.html` + `teoria/teoria.css`: resumo completo de cada módulo, no padrão dos resumos do GU (mostrado num shadow DOM com `css/gu_base.css` e `data/gu/gu.css`; o módulo aponta para ele com o campo `doc`, e aí os campos de texto saem e ficam só tabelas, imagens e questões). Guia em `oficina/teoria_guia.md`, conferência em `oficina/teoria_check.py <ids>`, prints com `oficina/ux/shot.py <rota> <pasta>`.
  - `modules.json` (módulos teóricos; diretivas `[[tab:muscles:grupo]]`, `[[tab:landmarks:reg]]`, `[[tab:neuro:grupo]]`, `[[tab:visc:grupo]]`, `[[tab:topo:grupo]]`, `[[tab:plexo:id]]`, `[[tab:nc]]`, `[[tab:vesiculas]]`, `[[cortes]]`, `[[atlas:chaves]]` são expandidas em `js/views/teoria.js`),
  - `acidentes3d.json` (posição dos acidentes ósseos no Atlas 3D, lado direito; gerado por `oficina/acidentes3d.py`, que usa o contato músculo–osso e a forma do osso; conferir com `oficina/acid_conferir.py` (folhas gerais) e `oficina/acid_revisar.py <pasta> [ids]` (cada acidente em 3 zooms, vista escolhida pela normal); onde a malha é grosseira as regras usam raios (`raio`) para achar a superfície; `faltam` lista os ainda sem posição: o estudante pode marcá-los no atlas e exportar),
  - `lab.json` (fotos das peças com alfinetes em %), `questions.json` (questões clínicas escritas; ids `gt*` = gincana de neuroanatomia em texto, gerada por `oficina/gincana_texto.py`), `questions_gu.json` (provas T136/T137 e compilados), `gu/*.html` (resumos do módulo GU).
- `atlas/`: malhas BodyParts3D convertidas (`oficina/build3d.py`, mapa PT em `oficina/bp3d_map.py`), em base64 `.txt` porque o artifact do Claude não aceita `.bin`. O pacote `neuro` é feito por `oficina/neuro_hd.py` (encéfalo em alta resolução; estruturas medianas que são duas metades viram malhas D/E com id+'D'/'E'): não refaça o grupo neuro com build3d.
- Atlas 3D (`js/views/atlas.js`): luz de ambiente e tone mapping, rótulos HTML com teste de oclusão pela profundidade; `atlas_corte.js` (corte sagital/coronal/horizontal com tampa calculada e nomes das estruturas cortadas, para qualquer sistema); `atlas_neuro.js` (modo Neuroanatomia: cores por lobo/giro/área, hemisférios, camadas, sulcos, cortes clássicos, desafio dos sulcos). Rotas: `#atlas-encefalo`, `#atlas-sulco:<id>`, `#atlas-corte:<id do corte clássico>`.
- Visual "Sálvia & Obsidiana" (dez/2026): tokens `light-dark()` no topo de `css/app.css` e camada de componentes no fim (trilha, Hoje, tiles por sistema `.s-<categoria>`, `.mrow`, `.drow`, barra inferior flutuante). Fontes Figtree/Source Serif 4/JetBrains Mono em `fonts/` (woff2 recortado para latim, OFL). Pesquisa, auditoria de UX, especificação e protótipo em `oficina/ux/` (`fotografar_site.py` tira prints de todas as rotas em computador/celular, claro/escuro). Ícones dos sistemas e `tile()`, `ring()`, `SECS`/`secsOf()` em `js/core.js`.
- `img/lab/`, `img/gu/`, `docs/`: fotos das peças, figuras e PDFs dos resumos.
- `vendor/three/`: Three.js 0.160.0 local (o app funciona offline).
- Conteúdo novo de sistemas e módulos: `oficina/sistemas_novos.py` (vísceras e músculos do olho) e `oficina/modulos_novos.py` (módulos de endócrino, linfático, sentidos e topografia); podem rodar de novo.
- `sw.js`: gerado. Depois de QUALQUER mudança rode `python3 oficina/construir_pwa.py` antes do commit.

## Materiais da turma (dez/2026)
- `data/lab2.json` + `img/lab2/`: fotos da turma com legendas escritas à mão cobertas por tarjas (`box` em %, por alfinete), pranchas da prática 2 e pranchas de osteologia (`osteo_*`, `src2: 'osteo'`). Público: a turma confirmou que as fotos são material próprio e podem ser publicadas.
- `data/pratica.json` + `img/lab2/prc_*.webp`: cartões da Prática 2 (prova prática), um recorte por foto da prancha, com todos os rótulos cobertos e o pedido destacado (`hi`); gerados por `oficina/materiais/prat_pins.py` (acha a foto de cada rótulo seguindo a linha) e `prat_cards.py`. Nos flashcards, os baralhos "Prova prática" aceitam resposta digitada (`js/answer.js` corrige) e tempo de estação.
- `data/lab3.json` + `img/lab3/`: fotos da turma tiradas dos cadernos do estudante (Samsung Notes exportados em PDF), 151 pranchas; a escrita fica em camada separada, então as fotos saem sem rótulos (sem tarja). Gerado por `oficina/materiais/cadernos_extrai.py`, `cadernos_gabarito.py` (resposta e página de cada ponto) e `cadernos.py` (`--conf` gera folhas de conferência); pendências em `oficina/revisao/cadernos.md`. Baralho "Prova prática · fotos dos cadernos".
- Imagens de terceiros (Netter, atlas, guia do modelo 2B.3D.4U, fotos do roteiro do professor) NÃO entram nem no site nem no artifact (decisão do estudante, dez/2026). Figuras só nossas: renders do Atlas 3D, SVG próprio e fotos da turma. `data/lab_atlas.json`/`cards_atlas.json` foram retirados; o app tolera a falta deles. Exceção decidida pelo estudante (15/12): as figuras "(aula)" dos resumos de GU (`img/gu/`) ficam; as marcadas como Netter/Sobotta foram retiradas.
- Scripts usados para extrair/posicionar: `oficina/materiais/` (grades de coordenadas, detecção de setas e marcadores coloridos, gabaritos). O gabarito da osteologia (`os_ans.py`) é sugerido pelo assistente; páginas 25, 28 (parte), 35 e 37 e vários pontos ficaram sem resposta por incerteza.

## Login fora do Claude
- `js/cloud.js` + `js/firebase-config.js`: no GitHub Pages, "Entrar com Google" (Firebase Auth) e progresso em `users/{uid}/estado/{estado|srs|log|quiz}` no Firestore, mesclado por `js/merge.js` (mesma lógica da conta Claude). Sem `firebaseConfig` (null) o login some. Regras de segurança em `firestore.rules`. Dentro do Claude o login não aparece (a conta Claude já sincroniza).

## Publicação
- O artifact aceita no máximo 512 arquivos: as figuras de `img/teoria/**` e `img/gu/**` vão embutidas nos HTML só na cópia do artifact (`python3 oficina/artifact_stage.py` grava em /home/claude/stage; publique `data/teoria/*.html` e `data/gu/*.html` de lá) e esses arquivos de imagem não são enviados ao artifact.
1. GitHub Pages (este repositório): commit + push na `main`.
2. Artifact do Claude "Corpus · Anatomia" (slug `b803923c-9a63-4e6d-b0e2-4d40675730db`): publicar os mesmos arquivos (exceto `oficina/`, `*.md`, `.nojekyll`) com `publish_files` em modo patch. Lá o progresso vai para a conta (capabilities db/user/assets/sample); no GitHub fica no navegador e o assistente de IA não funciona.

## Regras de conteúdo
- Não inventar dado anatômico; conferir com Moore/Machado/aulas. Divergência entre fontes: campo `var` ou bloco `<div class='var'>`.
- Registrar correções em `CORRECOES.md`.
- Teste: servir a raiz com `python3 -m http.server` e abrir as rotas `#inicio`, `#teoria-…`, `#laboratorio-…`, `#atlas-…`, `#flashcards`, `#simulados`.
