"""Cartões de prova prática com as fotos do modelo impresso do Prof. Erivan Façanha (roteiro de tronco encefálico; prints enviados pelo estudante).
Rótulos localizados com OCR (tesseract) e conferidos à mão; nomes escritos por extenso. Saída: data/pratica_tronco.json + img/aulas/tronco_e*.webp (privado)."""
import json, os, sys
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LAT = [('Nervo trigêmeo (V)', [122, 51, 203, 85]), ('Nervo troclear (IV)', [347, 129, 442, 146]), ('Nervo abducente (VI)', [102, 140, 199, 156]),
       ('Raiz motora do nervo facial (VII)', [111, 197, 194, 225]), ('Nervo vestibulococlear (VIII)', [338, 220, 435, 246]),
       ('Nervo intermédio (de Wrisberg), raiz sensitiva do facial', [111, 237, 196, 290]), ('Nervo glossofaríngeo (IX)', [296, 266, 442, 285]),
       ('Nervo vago (X)', [331, 290, 410, 309]), ('Nervo acessório (XI)', [300, 330, 426, 349]), ('Nervo hipoglosso (XII)', [103, 322, 201, 342]), ('Oliva bulbar', [150, 363, 219, 383])]
ANT = [('Pedúnculo cerebral', [160, 199, 275, 219]), ('Corpos mamilares', [358, 213, 456, 232]), ('Nervo oculomotor (III)', [434, 247, 552, 266]),
       ('Nervo troclear (IV)', [456, 290, 550, 309]), ('Nervo trigêmeo (V)', [454, 356, 549, 376]), ('Raiz motora do nervo trigêmeo (V)', [456, 407, 551, 438]),
       ('Raiz sensitiva do nervo trigêmeo (V)', [423, 452, 518, 482]), ('Ponte', [154, 459, 195, 479]), ('Nervo abducente (VI)', [413, 482, 546, 499]),
       ('Nervo vestibulococlear (VIII)', [116, 492, 226, 509]), ('Nervo glossofaríngeo (IX)', [432, 508, 540, 526]), ('Nervo facial (VII)', [122, 527, 217, 546]),
       ('Nervo vago (X)', [441, 530, 516, 548]), ('Nervo acessório (XI)', [453, 558, 546, 576]), ('Nervo hipoglosso (XII)', [148, 603, 244, 621]),
       ('Pirâmide bulbar', [400, 618, 497, 638]), ('Fissura mediana anterior', [386, 647, 533, 666]), ('Decussação das pirâmides', [136, 669, 258, 686])]
POS = [('Colículo inferior', [649, 205, 760, 223]), ('Colículo superior', [860, 205, 976, 225]), ('Nervo troclear (IV)', [923, 297, 1014, 316]),
       ('Pedúnculo cerebelar superior', [676, 364, 782, 400]), ('Pedúnculo cerebelar médio', [581, 384, 684, 418]), ('Pedúnculo cerebelar inferior', [583, 494, 692, 524]),
       ('Nervo vago (X)', [920, 490, 1002, 508]), ('Nervo acessório (XI)', [926, 516, 1018, 534]), ('Tubérculo cuneiforme', [892, 557, 1015, 573]),
       ('Tubérculo grácil', [588, 565, 698, 583]), ('Óbex', [876, 583, 927, 609]), ('Sulco mediano posterior', [831, 665, 972, 686])]
NOTA = {'Nervo troclear (IV)': 'Único nervo craniano que sai pela face posterior do tronco, logo abaixo do colículo inferior.',
        'Nervo hipoglosso (XII)': 'Sai do sulco pré-olivar (lateral anterior), entre a pirâmide e a oliva.',
        'Nervo abducente (VI)': 'Sai do sulco bulbopontino, em posição medial, logo acima da pirâmide.',
        'Nervo glossofaríngeo (IX)': 'IX, X e XI saem em fila no sulco pós-olivar (lateral posterior); o IX é o mais alto.',
        'Óbex': 'Marca o vértice inferior do IV ventrículo.'}

def build(up_ant, up_lat):
    cards = []
    os.makedirs(f'{R}/img/aulas', exist_ok=True)
    big = Image.open(up_ant).convert('RGB')
    for key, crop, labs, t in [('e1', (40, 195, 560, 720), ANT, 'Modelo da aula: vista anterior'), ('e2', (560, 195, 1179, 720), POS, 'Modelo da aula: vista posterior'),
                                ('e3', None, LAT, 'Modelo da aula: vista lateral')]:
        im = Image.open(up_lat).convert('RGB') if crop is None else big.crop(crop)
        ox, oy = (0, 0) if crop is None else crop[:2]
        W, H = im.size; f = f'img/aulas/tronco_{key}.webp'; im.save(f'{R}/{f}', 'WEBP', quality=88)
        masks = [[round((b[0] - ox) / W * 100, 2), round((b[1] - oy) / H * 100, 2), round((b[2] - b[0]) / W * 100, 2), round((b[3] - b[1]) / H * 100, 2)] for _, b in labs]
        for i, (n, _) in enumerate(labs):
            cards.append(dict(id=f'prc:tronco_{key}:{i}', img=f, masks=masks, hi=i, n=n, r='tronco-erivan', grp='Tronco encefálico · modelo da aula', sys='nervoso', t=t, note=NOTA.get(n, '')))
    json.dump(dict(fonte='Fotos do modelo impresso do tronco encefálico, roteiro do Prof. Erivan Façanha (UFC/UC). Uso privado de estudo.', cards=cards),
              open(f'{R}/data/pratica_tronco.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    return cards

if __name__ == '__main__':
    print(len(build(sys.argv[1], sys.argv[2])), 'cartões')
