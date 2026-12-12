"""Correções do lote 'ms' (membro superior) dos acidentes ósseos 3D. Revisão de dez/2026; detalhes e fontes em oficina/revisao/ms.md.
FIX = {id: dict(m, p, r, como) ou None (None = remover a marcação)}. Pontos calculados por raio sobre a malha do osso (lado direito, x < 0)."""
FIX = {
    # estava sobre o acrômio (2,5 mm da marca do acrômio); agora no alto da cavidade glenoidal, na base do coracoide
    'tuberculo-supraglenoidal': dict(m='FMA13395', p=[-136.3, 1340.0, 61.0], r=6, como='raio lateral→medial acima da borda superior da cavidade glenoidal (y=1340), onde a superfície recua para a raiz do coracoide; Moore 7ª ed., cap. 6 (cápsula do ombro, p. de "Cápsula da articulação do ombro")'),
    # estava no canto posterior da extremidade acromial (8 mm da ponta); a linha trapezóidea é lateral ao tubérculo conoide e fica sob a face superior do coracoide (anterior)
    'linha-trapezoidea': dict(m='FMA13322', p=[-128.0, 1357.2, 66.0], r=6, como='face inferior da extremidade acromial, lateral ao tubérculo conoide e anterior a ele (sobre a face superior do coracoide); raio de baixo para cima em x=-128, z=66'),
    # estava no centro do sulco (a 2 mm da marca da crista do tubérculo menor); o peitoral maior se fixa no lábio lateral
    'crista-tuberculo-maior': dict(m='FMA23130', p=[-186.0, 1268.0, 82.9], r=7, como='lábio lateral do sulco: centro do contato do peitoral maior com o úmero (x -193..-179, y 1249..1288); raio de frente'),
    # eram pontos no centro do osso (dentro da malha): levados à face palmar (anterior) pelo raio de frente
    'pisiforme': dict(m='FMA24441', p=[-236.4, 805.7, 133.7], r=7, como='face palmar do pisiforme (raio de frente a partir do centro da malha)'),
    'escafoide': dict(m='FMA24435', p=[-261.5, 814.7, 119.3], r=8, como='face palmar do escafoide (raio de frente a partir do centro da malha)'),
    'semilunar': dict(m='FMA24437', p=[-246.0, 813.5, 123.1], r=7, como='face palmar do semilunar (raio de frente a partir do centro da malha)'),
}
