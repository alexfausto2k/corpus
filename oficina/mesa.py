"""Mesa de peças da Prova prática: medida de cada foto (para reservar o lugar antes de baixar) e a foto que representa cada assunto.
Gera data/mesa.json {wh: {id: [largura, altura]}, capa: {região: id}, rec: {região: recorte}}. Rode depois de acrescentar fotos em lab*.json."""
import json
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parent.parent
# escolhidas à mão: a peça inteira se reconhece no tamanho pequeno e, quando há opção, não traz escrita na foto; a ordem é a das capas na mesa
CAPA = {'co-externo': 'cd_co_ant', 'co-coronarias': 'cd_co_ada', 'cd-subclavia': 'cd_arco_aorta', 'co-interior': 'cd_co_septomarginal', 'cp-arterias': 'cd_carotidas', 'pr-ms': 'cd_v_cotovelo', 'mi-vasos': 'cd_planta',
        'cd-abd-vasos': 'cd_celiaco', 'cd-mediastino': 'cd_med_azigo', 'pr-carotida': 'pr_11', 'co-veias': 'co_veias_post', 'cp-modelo': 'cp_modelo', 'pr-pulmao': 'cd_pulmao_dir', 'pr-face': 'cd_seios_coronal',
        'pr-faringe': 'cd_faringe_sag', 'pr-laringe': 'cd_laringe_int', 'pr-pleura': 'cd_recesso', 'cd-cerebro': 'cd_face_medial', 'cd-cerebelo': 'cd_verme', 'cd-tronco': 'cd_tronco_post', 'cd-meninges': 'cd_sulcos_seios',
        'cd-medula': 'cd_cone_medular', 'cd-plexos': 'cd_n_mediano_mao', 'pr-nervos': 'cd_vago_frenico', 'cd-histo': 'cd_histo_canal', 'atlas-tronco': 'tr_ant', 'os-cranio': 'cd_mandibula_lat', 'os-mi': 'cd_quadril_med',
        'os-lig': 'cd_joelho_aberto', 'os-coluna': 'os_12', 'os-ms': 'os_22', 'os-torax': 'os_14', 'cd-estomago': 'cd_estomago', 'cd-figado': 'cd_hilo_baco', 'cd-boca': 'cd_tonsila_lingual',
        'cd-intestino': 'cd_flexura_dj', 'cd-peritonio': 'cd_omento_maior', 'rim': 'n_rins_abertos', 'ureter': 'ureter_partes', 'bexiga': 'u_bexiga_trigono', 'vasos': 'u_rins_vasos', 'art': 'art_aorta',
        'masc': 'n_m_sagital', 'escroto': 'm_escroto_aberto', 'utero': 'n_f_utero_isolado', 'anexos': 'n_f_utero_anexos', 'vulva': 'n_vulva', 'perit': 'n_f_hemipelve_inteira', 'cd-urinario': 'cd_hilo_renal',
        'cd-genital-m': 'cd_v_dorsal_penis', 'cd-genital-f': 'cd_vulva'}
# recorte da capa em % (x, y, largura, altura), quando só há prancha com várias fotos ou muito fundo branco
RECORTE = {'pr-carotida': [51.2, 45, 43, 40.5], 'os-coluna': [53, 34, 32, 60], 'os-torax': [31, 20, 38, 74], 'os-ms': [24, 15, 41, 79]}
P = {}
for n in ('lab', 'lab2', 'lab3', 'lab_tronco'):
    for q in json.loads((R / f'data/{n}.json').read_text())['pecas']:
        P.setdefault(q['id'], q)
for r, i in CAPA.items():
    assert P[i]['r'] == r, (r, i, P[i]['r'])
falta = {q['r'] for q in P.values()} - set(CAPA)
if falta: print('sem capa escolhida (usa a primeira foto):', falta)
(R / 'data/mesa.json').write_text(json.dumps({'wh': {i: list(Image.open(R / q['img']).size) for i, q in P.items()}, 'capa': CAPA, 'rec': RECORTE}, ensure_ascii=False, separators=(',', ':')))
print(len(P), 'fotos')
