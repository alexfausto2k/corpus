# Revisão dos acidentes ósseos 3D e da neuroanatomia (dez/2026)

O estudante achou marcações erradas no Atlas 3D. Livros enviados por ele, em /mnt/user-data/uploads/ (PDFs):
- Moore, Anatomia Orientada para a Clínica, 7ª ed. (arquivo `Anatomia_Orientada_Para_a_Clínica___Moore___7ª_edição_Br_Pdf____1__-_Copia.pdf`)
- Machado, Neuroanatomia Funcional, 4ª ed. (arquivo `Machado_-_Neuroanatomia_funcional_-_4_.pdf`)
- apostilas das aulas (`ANATO_OSTEOARTICULAR.pdf`, `AULA_*_ANATOMIA*.pdf`, `SISTEMA_NERVOSO_PERIF_RICO_ANATOMIA.pdf` etc.).
Extraia texto com `pdftotext -layout` (instale/ache o que faltar) numa pasta própria em /tmp, grep pelo termo, leia a passagem e, quando precisar da figura, rasterize a página (pdftoppm -r 80 -f N -l N) e olhe com Read. **Cada afirmação anatômica que você mudar tem de ter base no livro** (registre página/trecho). Sem base, deixe como está e anote a dúvida. Não invente.

## Regras gerais
- Trabalhe só nos arquivos do seu lote (abaixo). Outros agentes trabalham em paralelo em outros lotes. Não edite data/*.json diretamente, exceto onde seu lote diz. Sem commit, push ou publicação.
- Seja econômico (limite de uso): lote por lote, grave o resultado de cada grupo antes de começar o próximo, prints só quando necessário e em baixa resolução, relatório final curto.
- Registre cada correção e cada dúvida em `oficina/revisao/<seu-lote>.md` (item, problema encontrado, correção, fonte e página).

## Lotes de acidentes ósseos 3D (ms, mi, cranio, tronco)
Dados: `data/landmarks.json` (campos: id, n, osso, reg, t, c) e `data/acidentes3d.json` (posição `m` malha, `p` [x,y,z] mm, `r` raio, `como`), gerado por `oficina/acidentes3d.py` (leia a docstring e os helpers `ponto`, `raio`, `extremo`, `contato`, `encosta`, `centro`, `passagem`). Coordenadas: x = esquerda do corpo (marcamos o lado DIREITO, x < 0), y = cima, z = frente.
Ferramenta de conferência visual: `python3 oficina/acid_revisar.py /tmp/rev_<lote> id1 id2 ...` (3 quadros por acidente: osso inteiro na vista anatômica, de frente para a superfície, e aproximação com os vizinhos).
Para CADA acidente do seu lote (ids com reg do lote): (1) leia no landmarks.json o que ele é; (2) confira no Moore/apostila onde ele fica no osso; (3) olhe os quadros: a mira está no acidente certo, no osso certo, no lado certo (direito), na face certa (anterior/posterior, medial/lateral, proximal/distal)? (4) se estiver errado, calcule um ponto novo (com os helpers de acidentes3d.py ou coordenadas explícitas verificadas nos quadros) e confira de novo com acid_revisar.
Saída: `oficina/acid_fix_<lote>.py` com `FIX = {id: dict(m='<id da malha>', p=[x,y,z], r=<mm>, como='<regra ou fonte>') ou None}`; `None` = remover a marcação (não dá para posicionar com segurança, ou o acidente não é um ponto no osso). Também confira o TEXTO de landmarks.json do acidente (o que passa/se fixa/é): se estiver errado, anote em `oficina/revisao/<lote>.md` a correção proposta com a fonte (não edite o json). Ao final inclua no relatório: quantos conferidos, quantos corretos, quantos corrigidos, quantos removidos, quantos ainda duvidosos (com o motivo).
