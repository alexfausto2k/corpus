"""Gabarito das fotos da turma nos cadernos do estudante (Samsung Notes exportado em PDF).

Cada peça: caderno, página, fotos (ids de cadernos_extrai.py: p<pág>_<k>), região, título, vista e pontos.
Ponto: (nome, x, y[, nota]) em % da área VISÍVEL da primeira foto da peça, ou (foto, nome, x, y[, nota])
para outra foto da mesma peça (mesma foto bruta com outro recorte/outras legendas).
A resposta vem SEMPRE da anotação do estudante (rótulo + linha/seta, alfinete ou texto escrito sobre a
estrutura); x, y = ponta da linha (ou o alfinete/a estrutura sob o texto). Pontos ambíguos ficaram de fora
(ver oficina/revisao/cadernos.md).
"""

CADERNOS = {1: 'Anatomia - Sistema Cardiovascular', 2: 'Anatomia - Sistema Respiratório', 3: 'Anatomia (digestório)',
            4: 'Osteologia', 5: 'Neuroanatomia', 6: 'Anatomia (urinário e genital)'}

REG = {
    'co-interior': {'n': 'Coração: câmaras e valvas', 'c': '#b04a3e', 'sys': 'cardiovascular'},
    'co-coronarias': {'n': 'Coração: artérias coronárias', 'c': '#c9472f', 'sys': 'cardiovascular'},
    'co-externo': {'n': 'Coração: faces, sulcos e grandes vasos', 'c': '#a8432f', 'sys': 'cardiovascular'},
    'cd-mediastino': {'n': 'Mediastino posterior e parede torácica', 'c': '#8a5a9e', 'sys': 'cardiovascular'},
    'cp-arterias': {'n': 'Artérias da cabeça e do pescoço', 'c': '#d1495b', 'sys': 'cardiovascular'},
    'cd-subclavia': {'n': 'Arco da aorta, subclávia e axilar', 'c': '#d4643a', 'sys': 'cardiovascular'},
    'pr-ms': {'n': 'Vasos do membro superior', 'c': '#b8412e', 'sys': 'cardiovascular'},
    'mi-vasos': {'n': 'Vasos do membro inferior', 'c': '#c4392f', 'sys': 'cardiovascular'},
    'pr-face': {'n': 'Seios da face e cavidade nasal', 'c': '#2e9d8f', 'sys': 'respiratorio'},
    'pr-faringe': {'n': 'Faringe', 'c': '#3f8fb5', 'sys': 'respiratorio'},
    'pr-laringe': {'n': 'Laringe', 'c': '#4f7fd1', 'sys': 'respiratorio'},
    'pr-pulmao': {'n': 'Pulmões e brônquios', 'c': '#6d5bd0', 'sys': 'respiratorio'},
    'pr-pleura': {'n': 'Pleuras e linfonodos do tórax', 'c': '#7a8a3a', 'sys': 'respiratorio'},
    'pr-nervos': {'n': 'Nervos do pescoço e do tórax', 'c': '#c9a227', 'sys': 'nervoso'},
    'cd-boca': {'n': 'Cavidade oral e língua', 'c': '#c0703a', 'sys': 'digestorio'},
    'cd-peritonio': {'n': 'Peritônio, omentos e mesos', 'c': '#b8963a', 'sys': 'digestorio'},
    'cd-estomago': {'n': 'Esôfago e estômago', 'c': '#a8653a', 'sys': 'digestorio'},
    'cd-intestino': {'n': 'Intestino delgado e grosso', 'c': '#9a7a2a', 'sys': 'digestorio'},
    'cd-figado': {'n': 'Fígado, vias biliares, pâncreas e baço', 'c': '#8a4f2a', 'sys': 'digestorio'},
    'cd-abd-vasos': {'n': 'Vasos do abdome', 'c': '#c23b3b', 'sys': 'cardiovascular'},
    'os-cranio': {'n': 'Osteologia: crânio e mandíbula', 'c': '#a07a3c', 'sys': 'esqueletico'},
    'os-mi': {'n': 'Osteologia: pelve e membro inferior', 'c': '#6b4f20', 'sys': 'esqueletico'},
    'os-lig': {'n': 'Ligamentos (osteoartrologia)', 'c': '#5b6b7a', 'sys': 'esqueletico'},
    'os-ms': {'n': 'Osteologia: membro superior', 'c': '#7c5c26', 'sys': 'esqueletico'},
    'cd-tronco': {'n': 'Tronco encefálico (modelo da aula)', 'c': '#5b7fc4', 'sys': 'nervoso'},
    'cd-cerebelo': {'n': 'Cerebelo', 'c': '#6a5bc4', 'sys': 'nervoso'},
    'cd-cerebro': {'n': 'Telencéfalo e diencéfalo', 'c': '#8a5bc4', 'sys': 'nervoso'},
    'cd-meninges': {'n': 'Meninges e seios da dura-máter', 'c': '#4f8fa8', 'sys': 'nervoso'},
    'cd-medula': {'n': 'Medula espinal', 'c': '#3f9f8f', 'sys': 'nervoso'},
    'cd-plexos': {'n': 'Plexos braquial e lombossacral', 'c': '#c9a227', 'sys': 'nervoso'},
    'cd-histo': {'n': 'Histologia: tecido nervoso, olho e orelha', 'c': '#c05a9a', 'sys': 'nervoso'},
    'cd-urinario': {'n': 'Rins, vasos renais e bexiga', 'c': '#3f7fb5', 'sys': 'urinario'},
    'cd-genital-m': {'n': 'Genitais masculinos', 'c': '#5a6fb5', 'sys': 'genital-masc'},
    'cd-genital-f': {'n': 'Genitais femininos', 'c': '#b55a8f', 'sys': 'genital-fem'},
}

PECAS = []
def P(c, pag, fotos, pid, r, t, v, m, nota=None, blur=None):
    """blur: retângulos [x, y, w, h] (% da área visível da 1ª foto) borrados na imagem (ex.: nome bordado no jaleco)."""
    PECAS.append(dict(c=c, pag=pag, fotos=fotos, id=pid, r=r, t=t, v=v, m=m, nota=nota, blur=blur or []))

# ---------------- Caderno 1: cardiovascular (fotos nas páginas 8–11; páginas 1–7 são figuras de atlas: fora)
P(1, 8, ['p08_0', 'p08_5'], 'cd_co_aberto', 'co-interior', 'Coração aberto: câmaras e valvas', 'Coração aberto com alfinetes coloridos', [
    ('Crista terminal', 36.4, 38.6), ('Óstio do seio coronário', 37.2, 42.2), ('Músculos pectíneos', 46.4, 41.9),
    ('Anel fibroso', 44.7, 45.3, 'Alfinete rosa.'), ('Valva tricúspide', 50.6, 49.7),
    ('Músculo papilar anterior do ventrículo direito', 40.4, 64.7),
    ('Músculo papilar posterior do ventrículo esquerdo', 55.9, 69.5, 'Alfinete amarelo.'),
    ('Músculo papilar anterior do ventrículo esquerdo', 72.7, 80.1, 'Alfinete vermelho.'),
    ('Valva mitral', 68.2, 69.1), ('Trabéculas cárneas', 38.1, 69.7), ('Trabéculas cárneas', 48.3, 77.8),
    ('p08_5', 'Cordas tendíneas', 42.1, 61.0), ('p08_5', 'Cordas tendíneas', 74.5, 76.7)])
P(1, 8, ['p08_1'], 'cd_co_post', 'co-externo', 'Face diafragmática do coração', 'Coração isolado, vista posterior', [
    ('Sulco coronário', 47, 37, 'Rótulo escrito sobre o sulco.'), ('Sulco interventricular posterior', 64.7, 52.4)])
P(1, 8, ['p08_2'], 'cd_co_ant', 'co-externo', 'Face esternocostal do coração', 'Coração isolado, vista anterior', [
    ('Parte ascendente da aorta', 59, 30, 'Rótulo escrito sobre a estrutura.'), ('Tronco pulmonar', 72, 37),
    ('Cone arterial', 64, 44), ('Sulco interventricular anterior', 60, 61), ('Ápice do coração', 56, 84)])
P(1, 8, ['p08_6'], 'cd_co_pulmonar', 'co-interior', 'Valva do tronco pulmonar', 'Tronco pulmonar aberto', [
    ('Tronco pulmonar', 57, 33), ('Válvula semilunar anterior (valva pulmonar)', 39, 49, 'Rótulos escritos sobre as válvulas.'),
    ('Válvula semilunar direita (valva pulmonar)', 50, 57), ('Válvula semilunar esquerda (valva pulmonar)', 77, 56)])
P(1, 8, ['p08_7'], 'cd_co_aortica', 'co-interior', 'Valva da aorta e óstios coronários', 'Raiz da aorta aberta', [
    ('Óstio da artéria coronária direita', 34.6, 44.7), ('Óstio da artéria coronária esquerda', 62.3, 42.5),
    ('Seio da aorta', 52, 50), ('Válvula semilunar direita (valva da aorta)', 40, 54),
    ('Válvula semilunar posterior (valva da aorta)', 55, 54), ('Válvula semilunar esquerda (valva da aorta)', 72, 54)])
P(1, 8, ['p08_8'], 'cd_co_fossa_oval', 'co-interior', 'Septo interatrial', 'Átrio direito aberto', [
    ('Fossa oval', 47, 54, 'Rótulo escrito sobre a depressão.'), ('Limbo da fossa oval', 57, 52)])
P(1, 8, ['p08_9'], 'cd_co_septomarginal', 'co-interior', 'Trabécula septomarginal', 'Ventrículo direito aberto', [
    ('Trabécula septomarginal', 64.8, 72.3, 'Alfinete rosa.')])
P(1, 9, ['p09_0'], 'cd_co_pediculo', 'co-externo', 'Vasos da base do coração', 'Coração e pedículos pulmonares, vista posterior', [
    ('Artéria pulmonar direita', 49.0, 38.3), ('Artéria pulmonar esquerda', 62.3, 37.9),
    ('Veia pulmonar inferior direita', 36.7, 42.7), ('Tronco pulmonar', 55.7, 51.8)])
P(1, 9, ['p09_1'], 'cd_med_azigo', 'cd-mediastino', 'Sistema ázigo e tronco simpático', 'Parede torácica posterior vista por dentro', [
    ('Veia hemiázigo acessória', 45.4, 32.4), ('Veia ázigo', 52.5, 44.4, 'Alfinete azul.'),
    ('Veia hemiázigo', 67.0, 46.7, 'Alfinete amarelo.'), ('Tronco simpático', 49.0, 55.2)])
P(1, 9, ['p09_2'], 'cd_co_ada', 'co-coronarias', 'Interventricular anterior e diagonais', 'Coração, face esternocostal', [
    ('Ramo interventricular anterior (descendente anterior)', 61.3, 59.1), ('Ramos diagonais', 68.1, 60.9)])
P(1, 9, ['p09_4'], 'cd_co_cd', 'co-coronarias', 'Coronária direita e ramos', 'Coração, face anterior direita', [
    ('Ramo do nó sinoatrial', 61.3, 48.9), ('Artéria coronária direita', 34.9, 54.4), ('Ramo marginal direito', 20.4, 64.2),
    ('Ramo ventricular (da coronária direita)', 43, 75), ('Ramo do cone arterial', 47.3, 84.8)])
P(1, 9, ['p09_7'], 'cd_med_ducto', 'cd-mediastino', 'Ducto torácico', 'Mediastino posterior', [
    ('Ducto torácico', 43.4, 51.1)])
P(1, 10, ['p10_0'], 'cd_arco_aorta', 'cd-subclavia', 'Ramos do arco da aorta', 'Arco da aorta e raiz do pescoço', [
    ('Arco da aorta', 11, 44, 'Rótulo escrito sobre o vaso.'), ('Tronco braquiocefálico', 27.3, 37.1),
    ('Artéria carótida comum esquerda', 36, 47, 'Rótulo escrito sobre o vaso.'), ('Artéria vertebral', 52, 53.7),
    ('Artéria subclávia esquerda', 37.6, 60.3)])
P(1, 10, ['p10_1'], 'cd_subclavia', 'cd-subclavia', 'Ramos da artéria subclávia', 'Raiz do pescoço', [
    ('Nervo vago', 61.2, 41.1), ('Artéria tireóidea inferior', 64.7, 47.6),
    ('Tronco tireocervical', 63.6, 54.0, 'Alfinete azul.'), ('Artéria supraescapular', 57.4, 59.8)])
P(1, 10, ['p10_3'], 'cd_toracoacromial', 'cd-subclavia', 'Artéria toracoacromial', 'Axila', [
    ('Artéria toracoacromial', 30.6, 57.4)])
P(1, 10, ['p10_4'], 'cd_axilar', 'cd-subclavia', 'Ramos da artéria axilar', 'Axila', [
    ('Artéria subescapular', 48.1, 63.0), ('Artéria circunflexa posterior do úmero', 37.4, 68.6),
    ('Artéria circunflexa anterior do úmero', 41.6, 71.7)])
P(1, 10, ['p10_6'], 'cd_toracodorsal', 'cd-subclavia', 'Artéria toracodorsal', 'Axila', [
    ('Artéria toracodorsal', 59.5, 58.4)])
P(1, 10, ['p10_7'], 'cd_ce_ramos', 'cp-arterias', 'Ramos da carótida externa', 'Região parotídea e cervical lateral', [
    ('Artéria maxilar', 56.1, 57.5), ('Artéria auricular posterior', 49, 64.5), ('Artéria occipital', 38.4, 72.7)])
P(1, 10, ['p10_8'], 'cd_carotidas', 'cp-arterias', 'Carótidas', 'Pescoço, vista lateral', [
    ('Artéria carótida externa', 55.5, 47.0), ('Artéria tireóidea superior', 68.9, 51.0),
    ('Artéria carótida comum', 67.4, 57.1), ('Artéria carótida interna', 50.6, 49.5)])
P(1, 11, ['p11_0'], 'cd_v_axilar', 'pr-ms', 'Veias axilar e basílica', 'Axila e braço', [
    ('Veia basílica', 53.9, 32.3, 'Alfinete amarelo.'), ('Veia axilar', 53.6, 44.1)])
P(1, 11, ['p11_1'], 'cd_v_cotovelo', 'pr-ms', 'Veia intermédia do cotovelo', 'Fossa cubital', [
    ('Veia intermédia do cotovelo', 73.9, 61.4, 'Alfinete verde.')])
P(1, 11, ['p11_2'], 'cd_mao', 'pr-ms', 'Artérias do antebraço e da mão', 'Antebraço e palma da mão', [
    ('Artéria ulnar', 49.4, 14.4), ('Arco palmar superficial', 54.0, 51.4),
    ('Artéria digital palmar comum', 48.4, 62.6, 'Alfinete rosa.')])
P(1, 11, ['p11_4'], 'cd_palmar_sup', 'pr-ms', 'Ramo palmar superficial da artéria radial', 'Punho', [
    ('Ramo palmar superficial da artéria radial', 50, 64.5, 'Marcado com fio vermelho.')])
P(1, 11, ['p11_5'], 'cd_cotovelo_art', 'pr-ms', 'Artérias da fossa cubital', 'Cotovelo e antebraço, face anterior', [
    ('Artéria braquial', 48.3, 46.9), ('Artéria radial recorrente', 58.9, 55.7), ('Artéria ulnar', 45.3, 56.8),
    ('Artéria ulnar recorrente anterior', 32.2, 60), ('Artéria ulnar recorrente posterior', 34.9, 68),
    ('Artéria radial', 63.3, 66.3), ('Artéria interóssea comum', 44.8, 73.0)])

# ---------------- Caderno 2: respiratório (fotos nas páginas 7–10; páginas 1–6 são figuras de atlas e radiografias: fora)
P(2, 7, ['p07_0'], 'cd_faringe_sag', 'pr-faringe', 'Faringe em corte sagital', 'Cabeça e pescoço, corte sagital mediano', [
    ('Tórus tubário', 45.4, 25.5), ('Óstio faríngeo da tuba auditiva', 47.6, 28.7), ('Prega salpingofaríngea', 50.7, 29.4),
    ('Arco palatoglosso', 40, 35), ('Úvula', 52.3, 34.7), ('Arco palatofaríngeo', 55.9, 38.8, 'Alfinete rosa.'),
    ('Fossa tonsilar', 40.9, 38.3), ('Epiglote', 52.3, 50.9)])
P(2, 7, ['p07_1'], 'cd_nasofaringe', 'pr-faringe', 'Parte nasal da faringe', 'Cabeça, corte sagital, parede lateral', [
    ('Tórus tubário', 37.8, 38.3), ('Óstio faríngeo da tuba auditiva', 45.7, 43.1), ('Prega salpingofaríngea', 40.5, 45.4),
    ('Recesso faríngeo', 38.3, 51.9), ('Concha nasal', 68.3, 34.7, 'Anotado em conjunto como "conchas nasais".'),
    ('Concha nasal', 69.4, 43.5, 'Anotado em conjunto como "conchas nasais".')])
P(2, 7, ['p07_2'], 'cd_uvula', 'pr-faringe', 'Úvula', 'Faringe aberta por trás', [('Úvula', 52.6, 56.2)])
P(2, 7, ['p07_5'], 'cd_seios_sag', 'pr-face', 'Seios frontal e esfenoidal', 'Cabeça, corte sagital mediano', [
    ('Seio frontal', 23, 25), ('Seio esfenoidal', 39.5, 35.5, 'Rótulo escrito sobre o seio.')])
P(2, 7, ['p07_6'], 'cd_seios_coronal', 'pr-face', 'Seios da face em corte coronal', 'Cabeça, corte coronal pelas órbitas', [
    ('Seio frontal', 43, 42, 'Rótulo escrito sobre a cavidade.'), ('Seio maxilar', 35, 83, 'Marcado com massa azul.'),
    ('Células etmoidais', 54.6, 61.7)])
P(2, 7, ['p07_7'], 'cd_bolha', 'pr-face', 'Bolha etmoidal', 'Parede lateral da cavidade nasal, concha média retirada', [
    ('Bolha etmoidal', 47.4, 26.8)])
P(2, 7, ['p07_8'], 'cd_cav_nasal', 'pr-face', 'Parede lateral da cavidade nasal', 'Cabeça, corte sagital', [
    ('Seio esfenoidal', 60.3, 42.9), ('Seio frontal', 78.9, 35.2), ('Concha nasal superior', 69, 44)])
P(2, 7, ['p07_9'], 'cd_meato_medio', 'pr-face', 'Meato médio', 'Parede lateral da cavidade nasal, concha média retirada', [
    ('Ducto frontonasal', 60.5, 44), ('Óstio do seio maxilar', 59.4, 56.3)])
P(2, 8, ['p08_0'], 'cd_laringe_int', 'pr-laringe', 'Interior da laringe', 'Laringe aberta pela face posterior', [
    ('Prega ariepiglótica', 49.7, 27.9), ('Membrana quadrangular', 55, 26, 'Pintada de azul pelo estudante.'),
    ('Prega vestibular', 38.5, 35.2), ('Prega vocal', 38.9, 38.4)])
P(2, 8, ['p08_1'], 'cd_adito', 'pr-laringe', 'Ádito da laringe, vista posterior', 'Laringe isolada', [
    ('Prega ariepiglótica', 62.5, 39.3), ('Incisura interaritenóidea', 55.3, 46)])
P(2, 8, ['p08_2'], 'cd_adito2', 'pr-laringe', 'Ádito da laringe, vista superior', 'Laringe e raiz da língua', [
    ('Ádito da laringe', 36, 44, 'Contornado pelo estudante.'), ('Epiglote', 31.6, 49.3)])
P(2, 8, ['p08_3'], 'cd_tireoidea', 'pr-laringe', 'Cartilagem tireóidea', 'Laringe, vista anterolateral', [
    ('Membrana tíreo-hióidea', 23.3, 39.6), ('Incisura tireóidea superior', 33.2, 42.1),
    ('Lâmina direita da cartilagem tireóidea', 28, 58, 'Rótulo escrito sobre a lâmina.')])
P(2, 8, ['p08_4'], 'cd_cricotireoidea', 'pr-laringe', 'Membrana cricotireóidea', 'Pescoço, vista anterior', [
    ('Membrana cricotireóidea', 44.3, 28.5)])
P(2, 8, ['p08_5'], 'cd_glossoepiglotica', 'pr-laringe', 'Pregas glossoepiglóticas', 'Raiz da língua e epiglote', [
    ('Prega glossoepiglótica mediana', 53.8, 39.7), ('Prega glossoepiglótica lateral', 61.2, 45.2)])
P(2, 8, ['p08_6'], 'cd_cornos', 'pr-laringe', 'Cornos da cartilagem tireóidea', 'Laringe, vista posterior', [
    ('Corno superior da cartilagem tireóidea', 58, 41), ('Corno inferior da cartilagem tireóidea', 55.3, 65.8)])
B = 'Brônquio segmentar '
P(2, 8, ['p08_7'], 'cd_pulmao_dir', 'pr-pulmao', 'Árvore brônquica do pulmão direito', 'Pulmão direito, vista medial, brônquios dissecados com alfinetes', [
    ('Brônquio lobar superior direito', 56.2, 35.9, 'Nº 1 da legenda do estudante.'), ('Brônquio lobar médio', 58.8, 50.5, 'Nº 2.'),
    ('Brônquio lobar inferior direito', 64.7, 51.4, 'Nº 3.'), ('Brônquio intermédio direito', 67.6, 42.8),
    (B + 'anterior (lobo superior)', 52.6, 35.1, 'Nº 4.'), (B + 'apical (lobo superior)', 54.8, 31.9, 'Nº 5.'),
    (B + 'posterior (lobo superior)', 62.3, 30.7, 'Nº 6.'), (B + 'medial (lobo médio)', 51.9, 55.1, 'Nº 7.'),
    (B + 'lateral (lobo médio)', 53.0, 49.6, 'Nº 8.'), (B + 'superior (lobo inferior)', 68.1, 48.1, 'Nº 9.'),
    (B + 'basilar anterior', 56.0, 56.0, 'Nº 10.'), (B + 'basilar lateral', 69.3, 56.0, 'Nº 11.'),
    (B + 'basilar posterior', 66.3, 60.8, 'Nº 12.'), (B + 'basilar medial', 64.4, 63.1, 'Nº 13.')],
  nota='Numeração e nomes da legenda do caderno (pulmão direito: 1–3 lobares, 4–13 segmentares).')
P(2, 8, ['p08_8'], 'cd_pediculo', 'pr-pulmao', 'Pedículo pulmonar', 'Pulmão isolado, face medial', [('Pedículo pulmonar', 59.9, 47.0)])
P(2, 9, ['p09_1'], 'cd_pleura_par', 'pr-pleura', 'Pleura parietal', 'Cavidade torácica aberta', [('Pleura parietal', 55, 56.4)])
P(2, 9, ['p09_2'], 'cd_pleura_visc', 'pr-pleura', 'Pleura visceral', 'Pulmão in situ', [('Pleura visceral', 54.8, 49.7)])
P(2, 9, ['p09_3'], 'cd_vago_frenico', 'pr-nervos', 'Nervos vago e frênico', 'Raiz do pescoço e mediastino superior', [
    ('Nervo vago', 56.8, 61.1), ('Nervo frênico', 44.7, 62.2)])
P(2, 9, ['p09_4'], 'cd_recesso', 'pr-pleura', 'Recesso costodiafragmático', 'Tórax aberto, vista anterior', [
    ('Recesso costodiafragmático (costofrênico)', 46.4, 71.0)])
P(2, 9, ['p09_5'], 'cd_linfonodo', 'pr-pleura', 'Linfonodo broncopulmonar', 'Hilo do pulmão', [('Linfonodo broncopulmonar', 44.5, 53.4)])
P(2, 10, ['p10_0'], 'cd_perfurante', 'mi-vasos', 'Ramo perfurante da artéria femoral', 'Coxa, face posterior', [
    ('Ramo perfurante (da artéria femoral profunda)', 50.6, 51.0)])
P(2, 10, ['p10_1'], 'cd_iliacas', 'mi-vasos', 'Artérias ilíacas e ligamento inguinal', 'Pelve e raiz da coxa', [
    ('Artéria ilíaca comum', 61.8, 53.1), ('Artéria ilíaca interna', 44.1, 69.4), ('Artéria ilíaca externa', 24.6, 71.9),
    ('Ligamento inguinal', 11.4, 75.8), ('Artéria femoral', 5.5, 86.6)], blur=[[27, 2, 18, 10]])
P(2, 10, ['p10_2'], 'cd_femoral_prof', 'mi-vasos', 'Artéria femoral profunda', 'Coxa, face anterior', [
    ('Artéria femoral profunda', 37.9, 72.1), ('Artéria femoral', 41, 74.9)])
P(2, 10, ['p10_3'], 'cd_circunflexa_lat', 'mi-vasos', 'Artéria circunflexa femoral lateral', 'Coxa, face anterior', [
    ('Ramo ascendente da artéria circunflexa femoral lateral', 60.3, 67.2), ('Artéria circunflexa femoral lateral', 59.4, 70.8),
    ('Ramo descendente da artéria circunflexa femoral lateral', 53.8, 72.9)])
P(2, 10, ['p10_7'], 'cd_planta', 'mi-vasos', 'Artérias da planta do pé', 'Planta do pé dissecada', [
    ('Artéria tibial posterior', 40.7, 22.6), ('Artéria plantar medial', 48, 34), ('Artéria plantar lateral', 53.3, 36.5),
    ('Arco plantar profundo', 51.5, 53)])
P(2, 10, ['p10_8'], 'cd_dorso_pe', 'mi-vasos', 'Artérias do dorso do pé', 'Dorso do pé dissecado', [
    ('Artéria tibial anterior', 39.7, 24.5, 'Alfinete verde.'), ('Artéria tarsal lateral', 48.6, 42.7), ('Artéria arqueada', 46.4, 58.2),
    ('Ramo plantar profundo da artéria dorsal do pé', 27.9, 56.7, 'Anotado como "ramo profundo da a. dorsal do pé".'),
    ('Artérias digitais dorsais', 27.1, 75.8)])

# ---------------- Caderno 3: digestório (fotos nas páginas 10–15; p. 11, fotos 2–6, são as mesmas do caderno 2: fora)
P(3, 10, ['p10_0'], 'cd_peritonio_par', 'cd-peritonio', 'Peritônio parietal', 'Parede abdominal aberta', [('Peritônio parietal', 36.8, 28.6)])
P(3, 10, ['p10_1'], 'cd_mesos', 'cd-peritonio', 'Mesentério e mesocolo', 'Cavidade abdominal, alças afastadas', [
    ('Mesentério', 71.8, 33.2), ('Mesocolo', 54.9, 60.9)])
P(3, 10, ['p10_2'], 'cd_tonsila_lingual', 'cd-boca', 'Tonsila lingual', 'Cabeça, corte sagital mediano', [('Tonsila lingual', 40.8, 71.9, 'Alfinete branco.')])
P(3, 10, ['p10_3'], 'cd_dorso_lingua', 'cd-boca', 'Dorso da língua', 'Língua e laringe isoladas', [
    ('Forame cego da língua', 53.6, 52.4, 'Alfinete vermelho.'), ('Sulco terminal da língua', 62.8, 57.1, 'Anotado como "linha terminal"; o fio vermelho segue o sulco.'),
    ('Papilas circunvaladas', 64.5, 59.6, 'Alfinete branco.')])
P(3, 10, ['p10_4'], 'cd_boca_sag', 'cd-boca', 'Vestíbulo e frênulos', 'Cabeça, corte sagital mediano', [
    ('Vestíbulo da boca', 59.1, 39.5), ('Frênulo do lábio superior', 59.3, 44.2), ('Frênulo da língua', 35.5, 64.3)])
P(3, 10, ['p10_5'], 'cd_musc_lingua', 'cd-boca', 'Músculos da língua', 'Língua em corte, com alfinetes', [
    ('Músculo longitudinal superior', 23.0, 58.1, 'Alfinete azul.'), ('Músculos transverso e vertical da língua', 43.4, 60.0),
    ('Músculo genioglosso', 39.5, 67.4, 'Alfinete amarelo.'), ('Músculo gênio-hióideo', 49.3, 68.9, 'Alfinete vermelho.'),
    ('Músculo milo-hióideo', 58.1, 77.4, 'Alfinete verde.'), ('Músculo longitudinal inferior', 26.0, 77.6, 'Alfinete rosa.')])
P(3, 10, ['p10_6'], 'cd_estomago', 'cd-estomago', 'Partes do estômago', 'Estômago isolado com alfinetes', [
    ('Óstio cárdico', 65.1, 20.2, 'Alfinete verde.'), ('Óstio pilórico', 49.5, 17.6), ('Incisura cárdica', 75.8, 17.6),
    ('Fundo gástrico', 91.2, 20.0), ('Piloro', 35.9, 22.7, 'Alfinete amarelo.'), ('Canal pilórico', 23.9, 28.3, 'Alfinete verde.'),
    ('Antro pilórico', 9.6, 62.9, 'Alfinete vermelho.'), ('Cárdia', 71.6, 29.6, 'Alfinete amarelo.'),
    ('Incisura angular', 42.8, 43.8, 'Alfinete roxo.'), ('Corpo gástrico', 74, 70, 'Rótulo escrito sobre o corpo.')])
P(3, 10, ['p10_7'], 'cd_omento_maior', 'cd-peritonio', 'Omento maior', 'Cavidade abdominal aberta', [('Omento maior', 60, 50, 'Rótulo escrito sobre o omento.')])
P(3, 10, ['p10_8'], 'cd_omento_menor', 'cd-peritonio', 'Omento menor', 'Fígado afastado, região epigástrica', [
    ('Ligamento hepatogástrico', 48.3, 49.1), ('Ligamento hepatoduodenal', 26.7, 61.6), ('Omento menor', 60.3, 63.7)])
P(3, 10, ['p10_9'], 'cd_estomago_int', 'cd-estomago', 'Interior do estômago', 'Estômago aberto', [
    ('Canal gástrico', 29.6, 48.6, 'Contornado pelo estudante (pregas longitudinais da curvatura menor).'), ('Pregas gástricas', 52.9, 39.2)])
P(3, 11, ['p11_0'], 'cd_esofago_tor', 'cd-estomago', 'Esôfago torácico', 'Tórax aberto, mediastino posterior', [('Parte torácica do esôfago', 40.1, 52.4, 'Marcado com fio vermelho.')])
P(3, 11, ['p11_1'], 'cd_esofago_cerv', 'cd-estomago', 'Esôfago cervical', 'Pescoço, vista lateral', [('Parte cervical do esôfago', 44.8, 60.5, 'Marcado com fio vermelho.')])
P(3, 12, ['p12_0'], 'cd_papila', 'cd-intestino', 'Papila maior do duodeno', 'Duodeno aberto', [('Papila maior do duodeno', 50.1, 58.4)])
P(3, 12, ['p12_1'], 'cd_flexura_dj', 'cd-intestino', 'Flexura duodenojejunal', 'Andar inframesocólico', [
    ('Músculo suspensor do duodeno (ligamento de Treitz)', 46, 64, 'Marcado com fio vermelho.'), ('Flexura duodenojejunal', 37.2, 74.8)])
P(3, 12, ['p12_2'], 'cd_ileocecal', 'cd-intestino', 'Óstio ileal e apêndice', 'Ceco aberto', [
    ('Lábio inferior do óstio ileal', 58.8, 72.3), ('Lábio superior do óstio ileal', 60.5, 75.1, 'Alfinete azul.'),
    ('Apêndice vermiforme', 47.4, 76.2)])
P(3, 12, ['p12_3'], 'cd_ceco', 'cd-intestino', 'Ceco e apêndice vermiforme', 'Fossa ilíaca direita', [
    ('Apêndice vermiforme', 24.2, 43.4), ('Ceco', 50.2, 44.9), ('Tênia livre', 52.7, 47.0)])
P(3, 12, ['p12_4'], 'cd_apendice_epiploico', 'cd-intestino', 'Apêndice omental (epiploico)', 'Colo, cavidade abdominal', [('Apêndice omental (epiploico)', 55.5, 41.9)])
P(3, 12, ['p12_5'], 'cd_colo_esq', 'cd-intestino', 'Colo descendente e sigmoide', 'Cavidade abdominal, lado esquerdo', [
    ('Colo descendente', 63.3, 25.0, 'Alfinete rosa.'), ('Sulco paracólico esquerdo (goteira)', 61.4, 64.7), ('Colo sigmoide', 35.5, 74.5, 'Alfinete rosa.')])
P(3, 12, ['p12_6'], 'cd_reto', 'cd-intestino', 'Reto e canal anal', 'Pelve, corte sagital mediano', [
    ('Prega transversa do reto', 78.1, 39.2), ('Músculo esfíncter externo do ânus', 17.6, 58.9, 'Alfinete branco.'),
    ('Ampola do reto', 66.7, 59.1, 'Alfinete branco.'), ('Flexura sacral do reto', 83.6, 54.9, 'Alfinete branco.')])
P(3, 13, ['p13_0'], 'cd_baco_faces', 'cd-figado', 'Faces do baço', 'Baço e pâncreas isolados', [
    ('Face renal do baço', 58.8, 39.1), ('Face gástrica do baço', 82.9, 37.1), ('Face cólica do baço', 71.7, 52.3)])
P(3, 13, ['p13_1'], 'cd_baco_incisura', 'cd-figado', 'Margem do baço', 'Baço isolado', [('Incisuras da margem superior do baço (chanfradura)', 73.7, 61.2)])
P(3, 13, ['p13_2'], 'cd_hilo_baco', 'cd-figado', 'Hilo do baço', 'Baço isolado, face visceral', [('Artéria esplênica', 43.7, 22.7, 'Pintada de vermelho.')])
P(3, 13, ['p13_3'], 'cd_pancreas', 'cd-figado', 'Partes do pâncreas', 'Duodeno, pâncreas e baço isolados', [
    ('Cauda do pâncreas', 86.8, 41.5, 'Alfinete azul.'), ('Corpo do pâncreas', 67.1, 46.1, 'Alfinete verde.'),
    ('Cabeça do pâncreas', 24.5, 56.3, 'Alfinete rosa.'), ('Processo uncinado do pâncreas', 33.6, 56.9, 'Alfinete amarelo.'),
    ('Papila maior do duodeno', 8.8, 68.8, 'Alfinete branco.')])
P(3, 13, ['p13_4'], 'cd_figado_visc', 'cd-figado', 'Face visceral do fígado', 'Fígado isolado, face visceral', [
    ('Lobo caudado', 43.5, 29.3), ('Impressão esofágica', 34.5, 38.4), ('Impressão gástrica', 25.3, 46.8), ('Processo caudado', 50.8, 48.3),
    ('Impressão duodenal', 64.8, 50.2), ('Impressão renal', 72.1, 51.2), ('Área nua do fígado', 70.7, 28.5, 'Alfinete roxo.'),
    ('Impressão cólica', 70.7, 60.4, 'Alfinete laranja.'), ('Tríade portal (porta do fígado)', 54.6, 53.5, 'Contornada: ducto colédoco, artéria hepática própria e veia porta.')])
P(3, 13, ['p13_6'], 'cd_figado_diaf', 'cd-figado', 'Face diafragmática do fígado', 'Fígado isolado, vista anterossuperior', [
    ('Ligamento triangular esquerdo', 54.7, 49.0, 'Alfinete roxo.'), ('Ligamento falciforme', 55.9, 75.2, 'Alfinete vermelho.'),
    ('Lobo direito do fígado', 31, 72, 'Rótulo escrito sobre o lobo.'), ('Lobo esquerdo do fígado', 68, 70, 'Rótulo escrito sobre o lobo.')])
P(3, 13, ['p13_7'], 'cd_figado_post', 'cd-figado', 'Lobos caudado e quadrado', 'Fígado isolado, face visceral', [
    ('Veia cava inferior', 45.6, 33.9), ('Processo caudado', 52.0, 36.7), ('Vesícula biliar', 58.3, 49.2), ('Ligamento redondo do fígado', 45.7, 75.7),
    ('Lobo quadrado', 47.5, 54, 'Rótulo escrito sobre o lobo.')])
P(3, 13, ['p13_8'], 'cd_vias_biliares', 'cd-figado', 'Vias biliares extra-hepáticas', 'Porta do fígado', [
    ('Ducto hepático comum', 61.0, 32.3, 'Alfinete azul.'), ('Ducto cístico', 45.8, 37.9, 'Alfinete amarelo.'), ('Ducto colédoco', 45.4, 48.0, 'Alfinete verde.')])
P(3, 13, ['p13_9'], 'cd_lig_triangular', 'cd-figado', 'Ligamento triangular do fígado', 'Hipocôndrio, fígado afastado', [('Ligamento triangular do fígado', 49.1, 43.7)])
P(3, 14, ['p14_0'], 'cd_vesicula', 'cd-figado', 'Vesícula biliar e ductos', 'Fígado afastado, vesícula exposta', [
    ('Fundo da vesícula biliar', 26.9, 40.2), ('Corpo da vesícula biliar', 32.1, 41.7, 'Alfinete rosa.'), ('Colo da vesícula biliar', 34.5, 48.5, 'Alfinete verde.'),
    ('Ducto cístico', 39.3, 48.8), ('Infundíbulo da vesícula biliar', 36.8, 49.7), ('Ducto hepático comum', 42.7, 50.3), ('Ducto colédoco', 36.2, 53.3)])
P(3, 14, ['p14_1'], 'cd_duodeno_int', 'cd-intestino', 'Interior do duodeno', 'Duodeno aberto', [
    ('Papila maior do duodeno', 38.4, 47.5), ('Pregas circulares', 41.5, 54.2)])
P(3, 15, ['p15_0'], 'cd_mesentericas', 'cd-abd-vasos', 'Artérias mesentéricas', 'Cavidade abdominal, alças afastadas', [
    ('Artéria mesentérica inferior', 50.5, 54.6), ('Artéria cólica esquerda', 23.7, 58.6), ('Artérias jejunais', 66.3, 62.3),
    ('Artéria mesentérica superior', 43.4, 64.0), ('Artéria ileocólica', 69.6, 68.1), ('Artéria cólica direita', 58.1, 73.1)])
P(3, 15, ['p15_1'], 'cd_porta', 'cd-abd-vasos', 'Formação da veia porta', 'Andar supramesocólico, pâncreas afastado', [
    ('Veia mesentérica superior', 57.0, 59.8), ('Veia porta do fígado', 59.8, 67.4), ('Veia esplênica', 45.4, 70.5)])
P(3, 15, ['p15_2'], 'cd_celiaco', 'cd-abd-vasos', 'Ramos do tronco celíaco', 'Fígado rebatido, região celíaca', [
    ('Ramo direito da artéria hepática própria', 33.2, 37.7), ('Ramo esquerdo da artéria hepática própria', 41.2, 38.3),
    ('Artéria hepática própria', 43.5, 42.6, 'Alfinete amarelo.'), ('Artéria hepática comum', 48.0, 42.4, 'Alfinete vermelho.'),
    ('Artéria gástrica esquerda', 54.6, 43.9, 'Alfinete azul.'), ('Artéria gastroduodenal', 41.0, 46.2),
    ('Artéria cística', 31.6, 39.3, 'Alfinete azul.'), ('Artéria esplênica', 57.5, 49.8, 'Alfinete vermelho.')])
P(3, 15, ['p15_3'], 'cd_mesenterica_inf', 'cd-abd-vasos', 'Ramos da artéria mesentérica inferior', 'Cavidade abdominal, lado esquerdo', [
    ('Parte abdominal da aorta', 63.6, 33, 'Alfinete azul-claro.'), ('Artéria mesentérica inferior', 61.3, 42.8, 'Alfinete rosa.'),
    ('Artéria cólica esquerda', 56.6, 56.8), ('Artéria sigmóidea', 58, 59.9, 'Alfinete roxo.'), ('Artéria retal superior', 41.8, 71.3, 'Alfinete azul.')])
P(3, 15, ['p15_4'], 'cd_mesenterica_inf2', 'cd-abd-vasos', 'Artéria mesentérica inferior (2)', 'Cavidade abdominal, lado esquerdo', [
    ('Artéria retal superior', 33.2, 47.4, 'Alfinete verde.'), ('Artéria mesentérica inferior', 60.2, 48.0, 'Alfinete amarelo.'),
    ('Parte abdominal da aorta', 72.4, 47, 'Alfinete verde.'), ('Artéria cólica esquerda', 57.3, 65.8), ('Artérias sigmóideas', 48.1, 60.4)])

# ---------------- Caderno 4: osteologia e articulações (ossos reais e peças; figuras de atlas fora)
P(4, 3, ['p03_0'], 'cd_mandibula_lat', 'os-cranio', 'Mandíbula, vista lateral', 'Mandíbula seca', [
    ('Processo condilar', 78.1, 9.8), ('Septos interalveolares', 42.7, 51.1), ('Septos interalveolares', 47.2, 51.2),
    ('Parte alveolar (processo alveolar)', 44.7, 62.0), ('Linha oblíqua', 76.7, 60.7, 'Traçada em vermelho pelo estudante.'),
    ('Forame mentual', 68.3, 64.2), ('Protuberância mentual', 47.5, 80.7), ('Corpo da mandíbula', 21.7, 71.4),
    ('Ramo da mandíbula', 75.8, 42.4)])
P(4, 3, ['p03_1'], 'cd_mandibula_med', 'os-cranio', 'Mandíbula, vista medial', 'Mandíbula seca', [
    ('Fóvea pterigóidea', 80.9, 39.7), ('Língula da mandíbula', 66.0, 55.6), ('Forame da mandíbula', 70.3, 57.7),
    ('Fóvea sublingual', 25.7, 61.1), ('Sulco milo-hióideo', 61.4, 66.1), ('Espinhas genianas (mentuais)', 14.3, 74.2),
    ('Fóvea submandibular', 35.5, 76.8), ('Linha milo-hióidea', 41, 69, 'Traçada em vermelho.'),
    ('Fossa retromolar', 50.9, 61, 'Contornada pelo estudante.'), ('Incisura da mandíbula', 76.8, 34.6),
    ('Processo coronoide', 69.1, 21.7), ('Processo condilar', 92, 32)])
P(4, 7, ['p07_1'], 'cd_pelve_ant', 'os-mi', 'Pelve, vista anterior', 'Pelve articulada', [
    ('Fossa ilíaca', 20, 18, 'Rótulo escrito sobre a fossa.'), ('Face auricular do ílio', 35.9, 30.8, 'Contornada em vermelho.'),
    ('Face sinfisial', 40.5, 48, 'Rótulo escrito sobre a face.'), ('Forame obturado', 62.6, 75.3)])
P(4, 7, ['p07_2'], 'cd_pelve_post', 'os-mi', 'Pelve, vista posterior', 'Pelve articulada', [
    ('Tuberosidade ilíaca', 34.7, 43.9), ('Espinha ilíaca posterossuperior', 31.6, 50.4), ('Espinha ilíaca posteroinferior', 36.2, 64.8)])
P(4, 7, ['p07_3'], 'cd_quadril_lat', 'os-mi', 'Osso do quadril, vista lateral', 'Osso do quadril seco', [
    ('Fossa do acetábulo', 41.9, 58.4, 'Pintada de azul.'), ('Face semilunar do acetábulo', 45.8, 49.8),
    ('Incisura do acetábulo', 39.2, 68.2), ('Espinha isquiática', 55.2, 77.9), ('Túber isquiático', 40.1, 81.6, 'Traçado em vermelho.')])
P(4, 7, ['p07_4'], 'cd_quadril_med', 'os-mi', 'Osso do quadril, vista medial', 'Pelve articulada, vista superior', [
    ('Linha arqueada', 68.2, 50.3), ('Fossa ilíaca', 78, 46, 'Rótulo escrito sobre a fossa.'), ('Lábio interno da crista ilíaca', 5.3, 57.9),
    ('Tubérculo ilíaco', 7.3, 73.9), ('Crista ilíaca', 36, 71, 'Marcada com colchete.')])
P(4, 8, ['p08_0'], 'cd_femur_post', 'os-mi', 'Fêmur, vista posterior', 'Fêmur seco', [
    ('Fóvea da cabeça do fêmur', 9.8, 6.3), ('Trocânter menor', 29.4, 15.0), ('Fossa trocantérica', 40.4, 5.3), ('Trocânter maior', 49.4, 7.6),
    ('Crista intertrocantérica', 43.2, 9.7, 'Traçada em vermelho.'), ('Tubérculo quadrado', 43.9, 13.7), ('Linha pectínea', 35.6, 18.9),
    ('Tuberosidade glútea', 42.8, 23.3), ('Forame nutrício', 37.5, 33.4), ('Linha áspera', 39.6, 37.0), ('Face poplítea', 41.5, 71.1),
    ('Linha supracondilar lateral', 51.4, 79.1), ('Linha supracondilar medial', 27.9, 82.3), ('Tubérculo do adutor', 21.4, 90.7),
    ('Fossa intercondilar', 44.9, 93.8)])
P(4, 8, ['p08_1'], 'cd_femur_ant', 'os-mi', 'Fêmur, parte proximal, vista anterior', 'Fêmur seco', [
    ('Colo do fêmur', 48.0, 4.8), ('Trocânter maior', 26.6, 5.8), ('Forames retinaculares', 46.7, 8.9), ('Linha intertrocantérica', 42.1, 12.4),
    ('Cabeça do fêmur', 68.4, 9.2), ('Trocânter menor', 52.6, 18.4)])
P(4, 8, ['p08_2'], 'cd_femur_dist', 'os-mi', 'Fêmur, parte distal, vista anterior', 'Fêmur seco', [
    ('Côndilo lateral do fêmur', 23.2, 96.2), ('Côndilo medial do fêmur', 65.7, 97.8), ('Epicôndilo lateral do fêmur', 21.5, 66.7),
    ('Epicôndilo medial do fêmur', 69.5, 72), ('Tubérculo do adutor', 69.2, 59.7), ('Face patelar', 49.5, 93)])
P(4, 8, ['p08_3'], 'cd_tibia_ant', 'os-mi', 'Tíbia, vista anterior', 'Tíbia seca', [
    ('Tuberosidade da tíbia', 47.8, 17.2), ('Tubérculo de Gerdy (tubérculo do trato iliotibial)', 29.4, 8.3, 'Contornado em vermelho.'),
    ('Margem anterior da tíbia', 35.2, 37.5), ('Margem medial da tíbia', 54.1, 47.2), ('Maléolo medial', 54.7, 91.8)])
P(4, 8, ['p08_4'], 'cd_tibia_post', 'os-mi', 'Tíbia, vista posterior', 'Tíbia seca', [
    ('Linha do músculo sóleo', 54.3, 16.4), ('Forame nutrício', 50.8, 33.5), ('Sulco do tendão do músculo semimembranáceo', 31.0, 6.4),
    ('Sulco dos tendões dos músculos tibial posterior e flexor longo dos dedos', 31.0, 89.3), ('Incisura fibular', 53.1, 90.3)])
P(4, 9, ['p09_0'], 'cd_pe_dorsal', 'os-mi', 'Esqueleto do pé, vista dorsal', 'Pé articulado', [
    ('Falanges distais', 46.1, 11.3), ('Falanges proximais', 70.8, 20.4), ('Cuboide', 36.6, 63.8, 'Rótulo escrito sobre o osso.'),
    ('Navicular', 63.8, 64.2, 'Rótulo escrito sobre o osso.'), ('Tálus', 60.1, 77.4, 'Contornado em vermelho.'),
    ('Cabeça do tálus', 60.5, 69.4), ('Colo do tálus', 62, 72), ('Tróclea do tálus', 65.6, 76.3)])
P(4, 9, ['p09_1'], 'cd_sesamoides', 'os-mi', 'Ossos sesamoides do hálux', 'Pé articulado, vista plantar', [('Ossos sesamoides', 74.1, 30.1, 'Contornados em vermelho.')])
P(4, 9, ['p09_3'], 'cd_joelho_ant', 'os-lig', 'Joelho, vista anterior', 'Articulação do joelho dissecada', [
    ('Tendão do músculo quadríceps femoral', 46, 22, 'Rótulo escrito sobre o tendão.'), ('Patela', 50, 37.9, 'Rótulo escrito sobre a patela.'),
    ('Ligamento da patela', 52.5, 51.7, 'Alfinete amarelo.')])
P(4, 9, ['p09_4'], 'cd_joelho_aberto', 'os-lig', 'Joelho aberto, vista anterior', 'Articulação do joelho aberta, patela rebatida', [
    ('Ligamento cruzado anterior', 52.1, 46.0), ('Cartilagem articular (côndilo do fêmur)', 62.9, 31.9)])
P(4, 9, ['p09_5'], 'cd_joelho_lig', 'os-lig', 'Ligamentos e meniscos do joelho', 'Articulação do joelho aberta, com alfinetes', [
    ('Ligamento colateral fibular', 15.2, 42.6, 'Alfinete azul.'), ('Menisco lateral', 28, 48.3, 'Alfinete vermelho.'),
    ('Ligamento cruzado anterior', 49.6, 51.4), ('Ligamento colateral tibial', 83.8, 48.3), ('Menisco medial', 95.2, 52.9, 'Alfinete amarelo.'),
    ('Cartilagem articular (côndilo do fêmur)', 56.2, 35.3)])
P(4, 9, ['p09_6'], 'cd_joelho_post', 'os-lig', 'Joelho, vista posterior', 'Articulação do joelho aberta por trás', [
    ('Ligamento meniscofemoral', 39.8, 28.6), ('Ligamento cruzado posterior', 38, 44)])
P(4, 10, ['p10_0'], 'cd_lig_coluna', 'os-lig', 'Ligamentos da coluna vertebral', 'Segmento da coluna em corte sagital, com alfinetes', [
    ('Disco intervertebral', 12.2, 23.8), ('Ligamento amarelo', 39.2, 34.9), ('Ligamento interespinal', 61.8, 51.1, 'Alfinete verde.'),
    ('Ligamento longitudinal anterior', 19.5, 60.9, 'Alfinete vermelho.'), ('Ligamento longitudinal posterior', 27.7, 59.7, 'Alfinete azul.'),
    ('Ligamento supraespinal', 51.7, 89.9, 'Alfinete amarelo.')])
P(4, 10, ['p10_5'], 'cd_antebraco_lig', 'os-lig', 'Membrana interóssea e carpo', 'Antebraço e mão dissecados', [
    ('Membrana interóssea do antebraço', 39.8, 27.5), ('Piramidal', 30.3, 63.8)])

# ---------------- Caderno 5: neuroanatomia (peças, modelo 3D da aula e lâminas; figuras de atlas fora)
P(5, 5, ['p05_0'], 'cd_tronco_lat', 'cd-tronco', 'Bulbo, vista lateral', 'Modelo 3D do tronco encefálico, vista lateral', [
    ('Sulco lateral posterior do bulbo', 30.4, 68.8, 'Anotado como "sulco pós-olivar / lateral posterior".')])
P(5, 5, ['p05_1'], 'cd_tronco_ant', 'cd-tronco', 'Tronco encefálico, vista anterior', 'Modelo 3D do tronco encefálico', [
    ('Pedúnculo cerebral', 38.2, 19.7), ('Fossa interpeduncular', 50, 24.8), ('Sulco basilar', 48.6, 47.4, 'Traçado em vermelho.'),
    ('Forame cego (do bulbo)', 48, 62.8), ('Sulco bulbopontino', 40, 64.5, 'Rótulo escrito sobre o sulco.'), ('Oliva', 33.5, 70.7),
    ('Pirâmide do bulbo', 46, 73.7), ('Sulco lateral anterior do bulbo', 59.4, 70), ('Fissura mediana anterior', 49.8, 77.8)])
P(5, 5, ['p05_3'], 'cd_tronco_post', 'cd-tronco', 'Tronco encefálico, vista posterior', 'Modelo 3D, assoalho do IV ventrículo', [
    ('Colículo superior', 42.3, 24.6, 'Contornado pelo estudante.'), ('Locus ceruleus', 40.4, 46.6, 'Rótulo escrito sobre a estrutura.'),
    ('Sulco mediano do IV ventrículo', 44.3, 54.4), ('Área vestibular', 26.4, 58.2), ('Colículo facial', 40, 59, 'Rótulo escrito sobre a estrutura.'),
    ('Óbex', 38.8, 67, 'Rótulo escrito sobre a estrutura.'), ('Tubérculo do núcleo grácil', 44.5, 72.5), ('Tubérculo do núcleo cuneiforme', 28.7, 73.3)])
P(5, 5, ['p05_4'], 'cd_tronco_partes', 'cd-tronco', 'Partes do tronco encefálico', 'Modelo 3D pintado pelo estudante', [
    ('Mesencéfalo', 46.2, 24.9), ('Ponte', 46.2, 46.5)])
P(5, 6, ['p06_0'], 'cd_verme', 'cd-cerebelo', 'Lóbulos do verme do cerebelo', 'Encéfalo, corte sagital mediano', [
    ('Aqueduto do mesencéfalo', 51.8, 44.0), ('Declive', 72.2, 53.7, 'Cada lóbulo foi marcado com uma cor na borda do verme.'),
    ('Folium do verme', 73.4, 58.5), ('Túber do verme', 72.2, 63.6), ('Pirâmide do verme', 66.6, 67.4), ('Úvula do verme', 60.7, 68.6),
    ('Nódulo do verme', 54.0, 61.8)])
P(5, 6, ['p06_3'], 'cd_cone_medular', 'cd-medula', 'Cone medular e cauda equina', 'Canal vertebral aberto, região lombar', [
    ('Intumescência lombossacral', 58.1, 45.1), ('Cone medular', 55.5, 54.9), ('Cauda equina', 57.4, 71.0), ('Filamento terminal', 45.3, 97.0)])
P(5, 8, ['p08_0'], 'cd_tentorio', 'cd-meninges', 'Tentório do cerebelo e seio reto', 'Crânio aberto com a dura-máter', [
    ('Espaço extradural (epidural)', 35.9, 67.5, 'Anotado também como local do hematoma extradural; faixa pintada de vermelho.'),
    ('Tentório do cerebelo', 50.5, 52.8), ('Seio reto', 52.0, 69.4)])
P(5, 8, ['p08_1'], 'cd_foice', 'cd-meninges', 'Foice do cérebro', 'Calvária com a dura-máter, vista interna', [
    ('Seio sagital inferior', 46.4, 72.2), ('Foice do cérebro', 57, 56, 'Rótulo escrito sobre a foice.')])
P(5, 8, ['p08_2'], 'cd_sulcos_seios', 'cd-meninges', 'Sulcos dos seios venosos', 'Base do crânio seco, fossa posterior', [
    ('Sulco do seio sigmóideo', 32.9, 37.1, 'Anotado como "seio sigmoide".'), ('Sulco do seio transverso', 74.7, 43.3, 'Anotado como "seio transverso".')])
P(5, 8, ['p08_3'], 'cd_confluencia', 'cd-meninges', 'Confluência dos seios', 'Crânio aberto por trás, dura-máter preservada', [
    ('Confluência dos seios', 49.9, 49.3, 'Rótulo escrito sobre a estrutura.'), ('Seio occipital', 48.8, 61.9), ('Foice do cerebelo', 53.4, 65.3)])
P(5, 9, ['p09_2'], 'cd_dura', 'cd-meninges', 'Dura-máter e artéria meníngea média', 'Cabeça com a calvária removida', [
    ('Dura-máter', 66.1, 37.1), ('Artéria meníngea média', 63.2, 44.4)])
P(5, 11, ['p11_0'], 'cd_plexo_lombar', 'cd-plexos', 'Plexo lombar', 'Parede abdominal posterior', [
    ('Nervo cutâneo femoral lateral', 46.9, 18.3), ('Nervo ílio-hipogástrico', 62.4, 20.8), ('Nervo ilioinguinal', 57.8, 23.6, 'Alfinete azul.'),
    ('Nervo genitofemoral', 62.9, 47.8), ('Nervo femoral', 59.5, 58.4, 'Alfinete rosa.'), ('Ramo femoral do nervo genitofemoral', 81.3, 69.7),
    ('Ramo genital do nervo genitofemoral', 77.7, 73.8), ('Nervo obturatório', 35.3, 83.5)])
P(5, 11, ['p11_2'], 'cd_n_femoral', 'cd-plexos', 'Nervo femoral', 'Trígono femoral', [
    ('Nervo femoral', 70.6, 29.2, 'Alfinete amarelo.'), ('Nervo femoral', 25.5, 33.5, 'Alfinete amarelo.')])
P(5, 11, ['p11_3'], 'cd_n_obturatorio', 'cd-plexos', 'Ramo anterior do nervo obturatório', 'Coxa, região medial', [('Ramo anterior do nervo obturatório', 63.3, 59.8)])
P(5, 11, ['p11_4'], 'cd_n_isquiatico', 'cd-plexos', 'Nervo isquiático e ramos', 'Coxa, face posterior', [
    ('Nervo tibial', 16.6, 22.6), ('Nervo fibular comum', 20.6, 25.8), ('Nervo isquiático', 44.2, 40.5), ('Nervo cutâneo femoral posterior', 60.5, 46.7)])
P(5, 11, ['p11_5'], 'cd_n_sural', 'cd-plexos', 'Nervo sural', 'Perna, face posterior', [
    ('Nervo sural', 17.8, 16.2), ('Nervo cutâneo sural medial', 39.7, 29.4), ('Nervo cutâneo sural lateral', 29.7, 31.1)])
P(5, 11, ['p11_6'], 'cd_n_fibular', 'cd-plexos', 'Nervos fibulares', 'Perna, região lateral', [
    ('Nervo fibular comum', 37.5, 20.0), ('Nervo fibular superficial', 44.3, 27.4), ('Nervo fibular profundo', 35.7, 28.4)])
P(5, 13, ['p13_0'], 'cd_plexo_braq1', 'cd-plexos', 'Ramos terminais do plexo braquial', 'Axila e braço', [
    ('Nervo mediano', 44.0, 60.3), ('Nervo ulnar', 35.6, 67.3), ('Nervo musculocutâneo', 43.8, 71.2), ('Nervo radial', 59.9, 71.2),
    ('Nervo axilar', 59.8, 78.9, 'Alfinete verde.')])
P(5, 13, ['p13_1'], 'cd_plexo_braq2', 'cd-plexos', 'Nervos do braço', 'Axila e braço', [
    ('Nervo ulnar', 67.7, 34.7), ('Nervo mediano', 41.3, 48.0), ('Nervo radial', 24.2, 71.5, 'Alfinete verde.'),
    ('Nervo musculocutâneo', 30.7, 77, 'Alfinete rosa.'), ('Nervo axilar', 47.4, 88.6)])
P(5, 13, ['p13_2'], 'cd_plexo_braq3', 'cd-plexos', 'Troncos e fascículos do plexo braquial', 'Raiz do pescoço e axila, com alfinetes', [
    ('Tronco superior', 24.6, 37.5), ('Tronco médio', 19.2, 41.9, 'Alfinete rosa.'), ('Tronco inferior', 35.1, 37.1, 'Alfinete rosa.'),
    ('Fascículo posterior', 47, 37.5), ('Fascículo lateral', 42.4, 40, 'Alfinete branco.'), ('Fascículo medial', 30.8, 46),
    ('Nervo mediano', 54.7, 53.1), ('Nervo ulnar', 63.9, 58.5), ('Nervo musculocutâneo', 73.2, 62.5)])
P(5, 13, ['p13_3'], 'cd_n_mediano_mao', 'cd-plexos', 'Nervo mediano no punho', 'Antebraço e mão dissecados', [
    ('Nervo mediano', 48.5, 32.5), ('Nervo mediano', 49.5, 48.0)])
P(5, 14, ['p14_3'], 'cd_sulcos_lat', 'cd-cerebro', 'Sulcos da face superolateral', 'Hemisfério cerebral, vista lateral', [
    ('Sulco pré-central', 38.2, 45.9), ('Sulco central', 41.8, 45.1), ('Giro pré-central', 36.6, 54.7), ('Giro pós-central', 47.5, 55.1),
    ('Sulco pós-central', 48.1, 63.5), ('Sulco parieto-occipital', 66.8, 69.8)])
P(5, 14, ['p14_5'], 'cd_n_peitoral', 'cd-plexos', 'Nervo peitoral lateral', 'Região peitoral, músculo peitoral maior rebatido', [
    ('Nervo peitoral lateral', 56.3, 52.2, 'Alfinete amarelo.')])
P(5, 14, ['p14_7'], 'cd_plexo_post', 'cd-plexos', 'Ramos colaterais do plexo braquial', 'Axila', [
    ('Nervo cutâneo medial do antebraço', 33, 35.7, 'Alfinete rosa.'), ('Nervo subescapular superior', 46.3, 66.1),
    ('Nervo subescapular inferior', 33, 71.1), ('Nervo supraescapular', 82.3, 55.1, 'Alfinete verde.')])
P(5, 15, ['p15_1'], 'cd_face_medial', 'cd-cerebro', 'Face medial do hemisfério', 'Hemisfério cerebral, corte sagital mediano', [
    ('Giro frontal medial', 65.0, 19.8), ('Giro do cíngulo', 58.9, 27.6), ('Lóbulo paracentral', 36.7, 30.0),
    ('Pré-cúneo', 37.5, 40.4, 'Rótulo escrito sobre o giro.'), ('Cúneo', 20.5, 56.4, 'Rótulo escrito sobre o giro.'),
    ('Corpo caloso', 67, 36.4, 'Rótulo escrito sobre a estrutura.'), ('Giro paraterminal', 75.8, 49.2), ('Cerebelo', 40.8, 69)])
P(5, 15, ['p15_2'], 'cd_diencefalo', 'cd-cerebro', 'Corpo caloso e diencéfalo', 'Encéfalo, corte sagital mediano', [
    ('Esplênio do corpo caloso', 37.0, 43.0), ('Tronco do corpo caloso', 64.5, 43.5), ('Joelho do corpo caloso', 91.8, 55.1),
    ('Rostro do corpo caloso', 76.9, 57.1), ('Fórnix', 60.7, 47.2, 'Rótulo escrito sobre a estrutura.'), ('Septo pelúcido', 75, 51),
    ('Tálamo', 58, 53.7, 'Marcado com um x vermelho.'), ('Sulco hipotalâmico', 54.8, 56.8)])
P(5, 15, ['p15_3'], 'cd_face_inferior', 'cd-cerebro', 'Face inferior do lobo temporal e occipital', 'Hemisfério cerebral, vista inferior', [
    ('Sulco colateral', 54.8, 46.7), ('Sulco rinal', 37.3, 47.9), ('Giro occipitotemporal medial', 60.5, 49.9),
    ('Giro occipitotemporal lateral (fusiforme)', 51.7, 59.8), ('Giro lingual', 68.1, 61.5)])
P(5, 28, ['p28_0'], 'cd_histo_cerebelo', 'cd-histo', 'Córtex do cerebelo (lâmina 35)', 'Lâmina histológica, cerebelo (H&E)', [
    ('Substância branca', 70.6, 38.0), ('Camada granular', 46.5, 55.5), ('Camada de Purkinje', 43.6, 60.0), ('Camada molecular', 39.4, 70.0),
    ('Substância cinzenta (córtex)', 79.7, 68, 'Marcada com colchete.')])
P(5, 28, ['p28_1'], 'cd_histo_medula', 'cd-histo', 'Medula espinal (lâmina 04)', 'Lâmina histológica, medula (H&E)', [
    ('Substância branca', 32.1, 31.2), ('Substância cinzenta', 37.3, 73.9)])
P(5, 28, ['p28_2'], 'cd_histo_canal', 'cd-histo', 'Canal central da medula', 'Lâmina histológica, medula (H&E)', [
    ('Células ependimárias (epitélio simples cúbico/prismático ciliado)', 54.4, 22.4), ('Canal central (ependimário)', 44.3, 48.3, 'Rótulo escrito na luz do canal.')])
P(5, 30, ['p30_0'], 'cd_histo_nervo', 'cd-histo', 'Nervo periférico em corte transversal', 'Lâmina histológica, nervo (H&E)', [
    ('Epineuro', 79.8, 22.4), ('Endoneuro', 42.9, 39.9), ('Perineuro', 76.7, 85.6)])
P(5, 30, ['p30_2'], 'cd_histo_mioenterico', 'cd-histo', 'Plexo mioentérico', 'Lâmina histológica, parede do tubo digestório (H&E)', [
    ('Plexo mioentérico (gânglio autônomo)', 46.9, 55.7, 'Contornado em vermelho; há outros gânglios contornados ao lado.')])
P(5, 35, ['p35_1'], 'cd_histo_retina', 'cd-histo', 'Camadas da retina', 'Lâmina histológica, retina (H&E)', [
    ('Camada de células ganglionares', 25, 22.5, 'Rótulos escritos sobre cada camada (posição aproximada).'), ('Camada plexiforme interna', 25, 31),
    ('Camada nuclear interna', 25, 38.5), ('Camada plexiforme externa', 25, 42.7), ('Camada nuclear externa', 25, 49.4),
    ('Camada de cones e bastonetes', 25, 56.1), ('Epitélio pigmentar', 25, 62.5)])
P(5, 38, ['p38_0'], 'cd_histo_coclea', 'cd-histo', 'Ducto coclear', 'Lâmina histológica, cóclea (H&E)', [
    ('Membrana vestibular', 57.2, 37.1), ('Membrana tectória', 53.3, 53.0), ('Membrana basilar', 60.1, 53.3), ('Órgão espiral (de Corti)', 54.3, 55.7),
    ('Rampa do vestíbulo', 31.4, 60.3, 'Rótulo escrito no espaço.'), ('Ducto coclear (rampa média)', 65.6, 43.4, 'Rótulo escrito no espaço.'),
    ('Rampa do tímpano', 58.7, 74, 'Rótulo escrito no espaço.')])

# ---------------- Caderno 6: urinário e genital (fotos nas páginas 3–5; p. 1 é figura de atlas: fora)
P(6, 3, ['p03_1'], 'cd_hilo_renal', 'cd-urinario', 'Hilo renal', 'Retroperitônio, rins in situ', [('Hilo renal', 38.6, 31.8, 'Contornado pelo estudante.')])
P(6, 3, ['p03_2'], 'cd_rim_esq', 'cd-urinario', 'Rim esquerdo e vasos', 'Retroperitônio, rim esquerdo afastado', [
    ('Cápsula fibrosa do rim', 56.3, 29.2), ('Veia suprarrenal esquerda', 39.0, 40.9), ('Veia renal esquerda', 45.5, 48.9),
    ('Veia gonadal esquerda', 44.7, 58.2)])
P(6, 3, ['p03_3'], 'cd_rim_corte', 'cd-urinario', 'Rim em corte coronal', 'Rim seccionado com alfinetes', [
    ('Córtex renal', 35.5, 54.0), ('Coluna renal', 65.4, 48.4), ('Papila renal', 61.0, 55.9), ('Cálice renal maior', 39.7, 61.4),
    ('Cálice renal menor', 31.6, 57.1), ('Pelve renal', 43.6, 63.3)])
P(6, 4, ['p04_0'], 'cd_trigono', 'cd-urinario', 'Trígono da bexiga', 'Bexiga aberta, vista anterior', [
    ('Trígono da bexiga', 48, 51, 'Desenhado em vermelho pelo estudante.'), ('Prega interuretérica', 45.2, 56.7)])
P(6, 4, ['p04_1'], 'cd_funiculo', 'cd-genital-m', 'Funículo espermático', 'Região inguinal', [('Funículo espermático', 55.5, 38.8)])
P(6, 4, ['p04_3'], 'cd_v_dorsal_penis', 'cd-genital-m', 'Veia dorsal do pênis', 'Pênis em corte transversal', [('Veia dorsal do pênis', 56.4, 54.1, 'Alfinete branco.')])
P(6, 4, ['p04_5'], 'cd_glande', 'cd-genital-m', 'Glande e prepúcio', 'Pênis, vista lateral', [
    ('Coroa da glande', 48.8, 42.4), ('Óstio externo da uretra', 63.1, 69.5), ('Frênulo do prepúcio', 46.4, 69.6, 'Alfinete azul.'),
    ('Prepúcio', 41.5, 44, 'Marcado em vermelho.')])
P(6, 4, ['p04_7'], 'cd_penis_corte', 'cd-genital-m', 'Corpo esponjoso e uretra', 'Pênis em corte transversal', [
    ('Corpo esponjoso', 34.6, 58.8), ('Parte esponjosa da uretra', 36.2, 66.3)])
P(6, 5, ['p05_0'], 'cd_vulva', 'cd-genital-f', 'Pudendo feminino', 'Períneo feminino, vista inferior', [
    ('Monte do púbis', 51.9, 10.9), ('Comissura anterior dos lábios', 52.7, 17.8), ('Rima do pudendo', 52.7, 33.8),
    ('Lábio menor do pudendo', 51.0, 35.1), ('Lábio maior do pudendo', 35.0, 35.7), ('Óstio externo da uretra', 50.0, 44.4),
    ('Óstio da vagina', 49.3, 50.9, 'Contornado pelo estudante.')])
P(6, 5, ['p05_1'], 'cd_fimbrias', 'cd-genital-f', 'Fímbrias da tuba uterina', 'Útero e anexos isolados', [('Fímbrias da tuba uterina', 23.7, 28.7)])
P(6, 5, ['p05_5'], 'cd_ovario', 'cd-genital-f', 'Ovário e ligamentos', 'Pelve feminina, anexos', [
    ('Ligamento suspensor do ovário', 51.7, 36.1), ('Ovário', 41.5, 48.8), ('Ligamento próprio do ovário', 37.9, 58.9)])
