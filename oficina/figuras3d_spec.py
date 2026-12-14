"""Especificação das figuras 3D dos resumos (ver oficina/figuras3d.py). Rótulos: só o que está certo e visível."""
OSSOS_MS = ['clavicula', 'escapula', 'umero', 'radio', 'ulna', 'carpo', 'metacarpais', 'falanges-mao']
FIG = {
  'ossos-ms': [
    dict(nome='esqueleto-ms-ant', sys=['esq'], ids=OSSOS_MS, isolar=True, lado='D', vista='ant', h=900, margem=.24,
         cores={'clavicula': '#d9a441', 'escapula': '#8fb3c9', 'umero': '#c9d6a3', 'radio': '#e3a18f', 'ulna': '#b9a3d6', 'carpo': '#e8c879', 'metacarpais': '#9fd0c0', 'falanges-mao': '#d8b4c8'},
         rotulos=[('clavicula', 'Clavícula'), ('escapula', 'Escápula'), ('umero', 'Úmero'), ('radio', 'Rádio'), ('ulna', 'Ulna'), ('carpo', 'Carpo'), ('metacarpais', 'Metacarpais'), ('falanges-mao', 'Falanges')],
         legenda='Esqueleto do membro superior direito, vista anterior: cíngulo (clavícula e escápula) e parte livre', antes='<h4>Por que o membro superior é assim</h4>'),
  ],
}

def osso(nome, k, vista, rot, legenda, **kw):
    d = dict(nome=nome, sys=['esq'], ids=[k], isolar=True, lado='D', vista=vista, cor='#e8dcc4', rotulos=rot, legenda=legenda, h=760, margem=.26, fonte=16)
    d.update(kw); return d
FIG['ossos-ms'] += [
    osso('clavicula-inf', 'clavicula', 'inf', [('acid:extremidade-esternal-clavicula', 'Extremidade esternal'), ('acid:impressao-costoclavicular', 'Impressão do lig. costoclavicular'), ('acid:sulco-subclavio', 'Sulco do m. subclávio'), ('acid:tuberculo-conoide', 'Tubérculo conoide'), ('acid:linha-trapezoidea', 'Linha trapezóidea'), ('acid:extremidade-acromial-clavicula', 'Extremidade acromial')],
         'Clavícula direita, face inferior: os acidentes dos ligamentos e do subclávio', h=520, antes='<h4>Como saber o lado</h4>\n<ol class="tight">\n<li>A extremidade <b>achatada</b>'),
    osso('escapula-ant', 'escapula', 'ant', [('acid:processo-coracoide', 'Processo coracoide'), ('acid:acromio', 'Acrômio'), ('acid:incisura-da-escapula', 'Incisura da escápula'), ('acid:cavidade-glenoidal', 'Cavidade glenoidal'), ('acid:fossa-subescapular', 'Fossa subescapular'), ('acid:margem-lateral-escapula', 'Margem lateral'), ('acid:margem-medial-escapula', 'Margem medial'), ('acid:angulo-inferior-escapula', 'Ângulo inferior'), ('acid:angulo-superior-escapula', 'Ângulo superior')],
         'Escápula direita, face costal (anterior)', antes='<h4>Passagens</h4>'),
    osso('escapula-post', 'escapula', 'post', [('acid:acromio', 'Acrômio'), ('acid:espinha-escapula', 'Espinha da escápula'), ('acid:fossa-supraespinal', 'Fossa supraespinal'), ('acid:fossa-infraespinal', 'Fossa infraespinal'), ('acid:tuberculo-infraglenoidal', 'Tubérculo infraglenoidal'), ('acid:angulo-superior-escapula', 'Ângulo superior'), ('acid:angulo-inferior-escapula', 'Ângulo inferior'), ('acid:margem-medial-escapula', 'Margem medial'), ('acid:margem-lateral-escapula', 'Margem lateral')],
         'Escápula direita, face posterior: a espinha separa as fossas supraespinal e infraespinal', antes='<h4>Passagens</h4>'),
    osso('umero-ant', 'umero', 'ant', [('acid:cabeca-umero', 'Cabeça'), ('acid:colo-anatomico', 'Colo anatômico'), ('acid:tuberculo-maior', 'Tubérculo maior'), ('acid:tuberculo-menor', 'Tubérculo menor'), ('acid:sulco-intertubercular', 'Sulco intertubercular'), ('acid:colo-cirurgico-umero', 'Colo cirúrgico'), ('acid:tuberosidade-deltoidea', 'Tuberosidade para o deltoide'), ('acid:epicondilo-lateral', 'Epicôndilo lateral'), ('acid:epicondilo-medial', 'Epicôndilo medial'), ('acid:capitulo-umero', 'Capítulo'), ('acid:troclea-umero', 'Tróclea'), ],
         'Úmero direito, vista anterior', h=900, antes='<h4>Extremidade proximal</h4>'),
    osso('umero-post', 'umero', 'post', [('acid:cabeca-umero', 'Cabeça'), ('acid:tuberculo-maior', 'Tubérculo maior'), ('acid:colo-cirurgico-umero', 'Colo cirúrgico'), ('acid:sulco-nervo-radial', 'Sulco do nervo radial'), ('acid:tuberosidade-deltoidea', 'Tuberosidade para o deltoide'), ('acid:fossa-olecrano', 'Fossa do olécrano'), ('acid:epicondilo-medial', 'Epicôndilo medial'), ('acid:sulco-nervo-ulnar', 'Sulco do nervo ulnar'), ('acid:epicondilo-lateral', 'Epicôndilo lateral')],
         'Úmero direito, vista posterior: sulcos dos nervos radial e ulnar', h=900, antes='<h4>Extremidade distal</h4>'),
    osso('radio-ulna-ant', 'radio', 'ant', [('acid:olecrano', 'Olécrano'), ('acid:incisura-troclear', 'Incisura troclear'), ('acid:processo-coronoide-ulna', 'Processo coronoide'), ('acid:tuberosidade-ulna', 'Tuberosidade da ulna'), ('acid:cabeca-radio', 'Cabeça do rádio', 'e'), ('acid:colo-radio', 'Colo do rádio', 'e'), ('acid:tuberosidade-do-radio', 'Tuberosidade do rádio', 'e'), ('acid:margem-interossea-radio', 'Margem interóssea'), ('acid:processo-estiloide-radio', 'Processo estiloide do rádio'), ('acid:cabeca-ulna', 'Cabeça da ulna'), ('acid:processo-estiloide-ulna', 'Processo estiloide da ulna')],
         'Rádio e ulna direitos, vista anterior (supinação)', ids=['radio', 'ulna'], cores={'ulna': '#d9cdb4'}, h=900, antes='<h4>Ulna</h4>'),
    osso('mao-carpo', 'carpo', 'ant', [('acid:escafoide', 'Escafoide'), ('acid:semilunar', 'Semilunar'), ('acid:piramidal', 'Piramidal'), ('acid:pisiforme', 'Pisiforme'), ('acid:trapezio-osso', 'Trapézio'), ('acid:trapezoide', 'Trapezoide'), ('acid:capitato', 'Capitato'), ('acid:hamato', 'Hamato'), ('acid:hamulo-hamato', 'Hâmulo do hamato')],
         'Ossos do carpo direitos, vista palmar', ids=['carpo', 'metacarpais', 'radio', 'ulna'], enquadrar=['carpo', 'metacarpais'], antes='<h4>Ossos com nome próprio na clínica</h4>', cores={'metacarpais': '#d9cdb4', 'radio': '#d9cdb4', 'ulna': '#d9cdb4'}, h=700),
]

# ---------- músculos ----------
P = ['#2a9d8f', '#e9b949', '#f28f3b', '#7b5ea7', '#3a86c8', '#7fb53c', '#e05a6a', '#c77dff', '#5fb7c9', '#b07a4f']
def mus(nome, ids, vista, legenda, rot=None, viz=None, **kw):
    """músculos em cores distintas (P) sobre os ossos; rotulados com o próprio nome se rot=None"""
    ks = [i[0] if isinstance(i, tuple) else i for i in ids]
    d = dict(nome=nome, sys=['esq', 'mus'], ids=ks, viz=viz or [], isolar=True, lado='D', vista=vista, cores={k: P[i % len(P)] for i, k in enumerate(ks)},
             rotulos=rot if rot is not None else [(i[0], i[1]) for i in ids if isinstance(i, tuple)], legenda=legenda, h=800, margem=.26, fonte=16)
    d.update(kw); return d
OSSOS_MS_T = ['clavicula', 'escapula', 'umero', 'radio', 'ulna', 'carpo', 'metacarpais', 'falanges-mao']
NERVO_MS = {  # territórios motores (data/muscles.json); músculos de inervação dupla ficam na cor natural
  '#3a86c8': ['coracobraquial', 'biceps-braquial'],  # musculocutâneo
  '#7fb53c': ['pronador-redondo', 'flexor-radial-do-carpo', 'palmar-longo', 'flexor-superficial-dos-dedos', 'flexor-longo-do-polegar', 'pronador-quadrado', 'abdutor-curto-do-polegar', 'oponente-do-polegar'],  # mediano
  '#7b5ea7': ['flexor-ulnar-do-carpo', 'adutor-do-polegar', 'abdutor-do-dedo-minimo-mao', 'flexor-curto-do-dedo-minimo-mao', 'oponente-do-dedo-minimo-mao', 'interosseos-dorsais-mao', 'interosseos-palmares'],  # ulnar
  '#f28f3b': ['triceps-braquial', 'anconeo', 'braquiorradial', 'extensor-radial-longo-do-carpo', 'extensor-radial-curto-do-carpo', 'extensor-dos-dedos', 'extensor-do-dedo-minimo', 'extensor-ulnar-do-carpo', 'supinador', 'abdutor-longo-do-polegar', 'extensor-curto-do-polegar', 'extensor-longo-do-polegar', 'extensor-do-indicador'],  # radial
  '#e9b949': ['deltoide', 'redondo-menor'],  # axilar
}
def territorio(nome, vista, legenda, rot, **kw):
    ids = [k for L in NERVO_MS.values() for k in L]
    d = dict(nome=nome, sys=['esq', 'mus'], ids=ids, viz=OSSOS_MS_T + ['braquial', 'flexor-profundo-dos-dedos', 'flexor-curto-do-polegar', 'lumbricais-mao'], isolar=True, lado='D', vista=vista,
             cores={k: c for c, L in NERVO_MS.items() for k in L}, rotulos=rot, legenda=legenda, h=900, margem=.27, fonte=16)
    d.update(kw); return d
FIG['musculos-ms'] = [
    mus('manguito-post', [('supraespinal', 'Supraespinal'), ('infraespinal', 'Infraespinal'), ('redondo-menor', 'Redondo menor'), ('redondo-maior', 'Redondo maior (fora do manguito)'), ('deltoide', 'Deltoide')], 'post',
        'Ombro direito por trás: supraespinal, infraespinal e redondo menor (manguito rotador), redondo maior e o deltoide translúcido por cima',
        viz=['escapula', 'umero', 'clavicula'], transp=['deltoide'], enquadrar=['escapula', 'umero'], zoom=1.25, pan=[0, .25], h=760, antes='<h4>Movimentos do ombro (articulação do ombro)</h4>'),
    mus('manguito-ant', [('subescapular', 'Subescapular'), ('supraespinal', 'Supraespinal'), ('coracobraquial', 'Coracobraquial')], 'ant',
        'Ombro direito pela frente: o subescapular ocupa a fossa subescapular e se insere no tubérculo menor',
        viz=['escapula', 'umero', 'clavicula'], enquadrar=['escapula', 'umero'], h=760, antes='<h4>Movimentos do ombro (articulação do ombro)</h4>'),
    mus('cingulo-post', [('trapezio', 'Trapézio'), ('levantador-da-escapula', 'Levantador da escápula'), ('romboide-menor', 'Romboide menor'), ('romboide-maior', 'Romboide maior'), ('latissimo-do-dorso', 'Latíssimo do dorso')], 'post',
        'Músculos que ligam o membro superior à coluna, lado direito, vista posterior (trapézio translúcido para mostrar os planos profundos)',
        viz=['escapula', 'umero', 'clavicula', 'vertebras-cervicais', 'vertebras-toracicas', 'costelas'], transp=['trapezio'], enquadrar=['escapula', 'trapezio'], h=820, antes='<h4>Os toracoapendiculares, um a um</h4>'),
    mus('cingulo-ant', [('peitoral-maior', 'Peitoral maior'), ('peitoral-menor', 'Peitoral menor'), ('serratil-anterior', 'Serrátil anterior'), ('subclavio', 'Subclávio')], 'antlat',
        'Toracoapendiculares anteriores, lado direito (peitoral maior translúcido para mostrar o peitoral menor)',
        viz=['escapula', 'umero', 'clavicula', 'costelas', 'esterno', 'cartilagem-costal'], transp=['peitoral-maior'], enquadrar=['peitoral-maior', 'serratil-anterior'], h=760, antes='<h4>Os toracoapendiculares, um a um</h4>'),
    mus('braco-ant', [('biceps-braquial', 'Bíceps braquial'), ('braquial', 'Braquial'), ('coracobraquial', 'Coracobraquial'), ('triceps-braquial', 'Tríceps braquial')], 'antmed',
        'Braço direito, vista anteromedial: o compartimento anterior (bíceps, braquial, coracobraquial) e o tríceps atrás',
        viz=['escapula', 'umero', 'clavicula', 'radio', 'ulna'], enquadrar=['umero'], h=860, antes='<h4>Compartimento anterior</h4>'),
    mus('antebraco-ant', [('pronador-redondo', 'Pronador redondo'), ('flexor-radial-do-carpo', 'Flexor radial do carpo'), ('palmar-longo', 'Palmar longo'), ('flexor-ulnar-do-carpo', 'Flexor ulnar do carpo'), ('flexor-superficial-dos-dedos', 'Flexor superficial dos dedos'), ('braquiorradial', 'Braquiorradial')], 'ant',
        'Antebraço direito, vista anterior: camada superficial dos flexores-pronadores (de lateral para medial) e o braquiorradial',
        viz=['umero', 'radio', 'ulna', 'carpo', 'metacarpais', 'falanges-mao', 'flexor-profundo-dos-dedos', 'flexor-longo-do-polegar'], enquadrar=['radio', 'ulna'], h=900, antes='<h4>Detalhes que diferenciam os vizinhos</h4>'),
    mus('antebraco-post', [('braquiorradial', 'Braquiorradial'), ('extensor-radial-longo-do-carpo', 'Extensor radial longo do carpo'), ('extensor-radial-curto-do-carpo', 'Extensor radial curto do carpo'), ('extensor-dos-dedos', 'Extensor dos dedos'), ('extensor-do-dedo-minimo', 'Extensor do dedo mínimo'), ('extensor-ulnar-do-carpo', 'Extensor ulnar do carpo'), ('anconeo', 'Ancôneo'), ('abdutor-longo-do-polegar', 'Abdutor longo do polegar'), ('extensor-curto-do-polegar', 'Extensor curto do polegar')], 'post',
        'Antebraço direito, vista posterior: extensores-supinadores', viz=['umero', 'radio', 'ulna', 'carpo', 'metacarpais', 'falanges-mao', 'extensor-longo-do-polegar', 'extensor-do-indicador', 'supinador'], enquadrar=['radio', 'ulna'], h=900, antes='<h4>Os músculos que mais caem</h4>'),
    mus('mao-palmar', [('abdutor-curto-do-polegar', 'Abdutor curto do polegar'), ('flexor-curto-do-polegar', 'Flexor curto do polegar'), ('oponente-do-polegar', 'Oponente do polegar'), ('adutor-do-polegar', 'Adutor do polegar'), ('abdutor-do-dedo-minimo-mao', 'Abdutor do dedo mínimo'), ('flexor-curto-do-dedo-minimo-mao', 'Flexor curto do dedo mínimo'), ('oponente-do-dedo-minimo-mao', 'Oponente do dedo mínimo'), ('lumbricais-mao', 'Lumbricais'), ('interosseos-palmares', 'Interósseos palmares')], 'ant',
        'Mão direita, face palmar: eminências tenar e hipotenar, adutor do polegar, lumbricais e interósseos', viz=['carpo', 'metacarpais', 'falanges-mao', 'radio', 'ulna'], enquadrar=['metacarpais', 'carpo', 'falanges-mao'], h=860, antes='<h4>Movimentos dos dedos</h4>'),
    territorio('territorios-ant', 'ant', 'Territórios motores no membro superior direito, vista anterior: azul = musculocutâneo, verde = mediano, roxo = ulnar, laranja = radial, amarelo = axilar; em vermelho natural, músculos de inervação dupla (braquial, flexor profundo dos dedos, flexor curto do polegar, lumbricais). Os nervos em si não estão no modelo.',
        [('biceps-braquial', 'Musculocutâneo: bíceps'), ('pronador-redondo', 'Mediano: pronador redondo'), ('flexor-ulnar-do-carpo', 'Ulnar: flexor ulnar do carpo'), ('braquiorradial', 'Radial: braquiorradial'), ('deltoide', 'Axilar: deltoide'), ('abdutor-curto-do-polegar', 'Mediano: tenares'), ('abdutor-do-dedo-minimo-mao', 'Ulnar: hipotenares')],
        antes='<h4>Testes semiológicos</h4>', link='atlas-biceps-braquial'),
    territorio('territorios-post', 'post', 'Territórios motores, vista posterior: laranja = radial (tríceps e todos os extensores), amarelo = axilar (deltoide e redondo menor), roxo = ulnar.',
        [('triceps-braquial', 'Radial: tríceps'), ('extensor-dos-dedos', 'Radial (interósseo posterior): extensores'), ('deltoide', 'Axilar: deltoide'), ('flexor-ulnar-do-carpo', 'Ulnar: flexor ulnar do carpo')],
        viz=OSSOS_MS_T + ['braquial', 'flexor-profundo-dos-dedos', 'flexor-curto-do-polegar', 'lumbricais-mao', 'supraespinal', 'infraespinal', 'redondo-maior'], antes='<h4>Testes semiológicos</h4>', link='atlas-triceps-braquial'),
]

OSSOS_MI = ['osso-do-quadril', 'femur', 'patela', 'tibia', 'fibula', 'talus', 'calcaneo', 'tarso', 'metatarsais', 'falanges-pe']
CORES_MI = {'osso-do-quadril': '#8fb3c9', 'femur': '#c9d6a3', 'patela': '#d9a441', 'tibia': '#e3a18f', 'fibula': '#b9a3d6', 'talus': '#e8c879', 'calcaneo': '#f0b27a', 'tarso': '#9fd0c0', 'metatarsais': '#d8b4c8', 'falanges-pe': '#bcd4e6'}
FIG['ossos-mi'] = [
    dict(nome='esqueleto-mi-ant', sys=['esq'], ids=OSSOS_MI, isolar=True, lado='D', vista='ant', h=1000, margem=.24, cores=CORES_MI,
         rotulos=[('osso-do-quadril', 'Osso do quadril'), ('femur', 'Fêmur'), ('patela', 'Patela'), ('tibia', 'Tíbia'), ('fibula', 'Fíbula'), ('talus', 'Tálus'), ('tarso', 'Demais ossos do tarso'), ('metatarsais', 'Metatarsais'), ('falanges-pe', 'Falanges')],
         legenda='Esqueleto do membro inferior direito, vista anterior', secao=1),
    osso('quadril-lat', 'osso-do-quadril', 'latd', [('acid:crista-iliaca', 'Crista ilíaca'), ('acid:eias', 'Espinha ilíaca anterossuperior'), ('acid:eiai', 'Espinha ilíaca anteroinferior'), ('acid:eips', 'Espinha ilíaca posterossuperior'), ('acid:eipi', 'Espinha ilíaca posteroinferior'), ('acid:acetabulo', 'Acetábulo'), ('acid:espinha-isquiatica', 'Espinha isquiática'), ('acid:tuber-isquiatico', 'Túber isquiático'), ('acid:ramo-isquiopubico', 'Ramo isquiopúbico'), ('acid:tuberculo-pubico', 'Tubérculo púbico')],
         'Osso do quadril direito, vista lateral: ílio em cima, ísquio atrás e embaixo, púbis na frente; os três se encontram no acetábulo', h=820, antes='<h4>Ílio</h4>'),
    dict(nome='pelve-ant', sys=['esq'], ids=['osso-do-quadril', 'sacro'], viz=['vertebras-lombares'], isolar=True, vista='antsup', cores={'sacro': '#e8c879', 'osso-do-quadril': '#d9cdb4'}, h=720, margem=.24, fonte=16, enquadrar=['osso-do-quadril'],
         rotulos=[('acid:promontorio-sacro', 'Promontório do sacro'), ('acid:crista-iliaca', 'Crista ilíaca'), ('acid:eias', 'Espinha ilíaca anterossuperior'), ('acid:acetabulo', 'Acetábulo'), ('acid:tuberculo-pubico', 'Tubérculo púbico'), ('acid:face-sinfisial', 'Face sinfisial (sínfise púbica)'), ('sacro', 'Sacro')],
         legenda='Pelve óssea, vista anterossuperior (modelo masculino: abertura superior em coração, arco púbico estreito)', antes='<h4>Diferenças sexuais da pelve</h4>'),
    osso('femur-ant', 'femur', 'ant', [('acid:cabeca-femur', 'Cabeça'), ('acid:colo-femur', 'Colo'), ('acid:trocanter-maior', 'Trocânter maior'), ('acid:trocanter-menor', 'Trocânter menor'), ('acid:linha-intertrocanterica', 'Linha intertrocantérica'), ('patela', 'Patela')],
         'Fêmur direito e patela, vista anterior', ids=['femur', 'patela'], cores={'patela': '#d9cdb4'}, h=1000, antes='<h4>Extremidade proximal</h4>'),
    osso('femur-post', 'femur', 'post', [('acid:cabeca-femur', 'Cabeça'), ('acid:trocanter-maior', 'Trocânter maior'), ('acid:crista-intertrocanterica', 'Crista intertrocantérica'), ('acid:trocanter-menor', 'Trocânter menor'), ('acid:tuberosidade-glutea', 'Tuberosidade glútea'), ('acid:linha-aspera', 'Linha áspera'), ('acid:tuberculo-do-adutor', 'Tubérculo do adutor'), ('acid:fossa-intercondilar', 'Fossa intercondilar')],
         'Fêmur direito, vista posterior: a linha áspera e as inserções dos glúteos e adutores', h=1000, antes='<h4>Corpo e extremidade distal</h4>'),
    osso('tibia-fibula-ant', 'tibia', 'ant', [('acid:eminencia-intercondilar', 'Eminência intercondilar'), ('acid:tuberculo-gerdy', 'Tubérculo de Gerdy'), ('acid:tuberosidade-da-tibia', 'Tuberosidade da tíbia'), ('acid:cabeca-fibula', 'Cabeça da fíbula'), ('acid:colo-da-fibula', 'Colo da fíbula'), ('acid:margem-anterior-tibia', 'Margem anterior'), ('acid:maleolo-medial', 'Maléolo medial'), ('acid:maleolo-lateral', 'Maléolo lateral')],
         'Tíbia e fíbula direitas, vista anterior', ids=['tibia', 'fibula'], cores={'fibula': '#d9cdb4'}, h=1000, antes='<h4>Tíbia</h4>'),
    osso('pe-sup', 'tarso', 'sup', [('acid:troclea-talus', 'Tróclea do tálus'), ('acid:tuberosidade-navicular', 'Tuberosidade do navicular'), ('acid:cuneiforme-medial', 'Cuneiforme medial'), ('acid:base-5-metatarsal', 'Base do 5º metatarsal'), ('calcaneo', 'Calcâneo'), ('metatarsais', 'Metatarsais'), ('falanges-pe', 'Falanges')],
         'Ossos do pé direito, vista dorsal', ids=['talus', 'calcaneo', 'tarso', 'metatarsais', 'falanges-pe'], cores={k: CORES_MI[k] for k in ['talus', 'calcaneo', 'tarso', 'metatarsais', 'falanges-pe']}, h=900, antes='<h4>Articulações do pé</h4>'),
    osso('pe-med', 'tarso', 'late', [('acid:tuberosidade-calcaneo', 'Túber do calcâneo'), ('acid:sustentaculo-do-talus', 'Sustentáculo do tálus'), ('acid:tuberosidade-navicular', 'Tuberosidade do navicular'), ('acid:cabeca-talus', 'Cabeça do tálus'), ('acid:maleolo-medial', 'Maléolo medial')],
         'Pé direito, vista medial: o arco longitudinal medial (calcâneo, tálus, navicular, cuneiformes e três metatarsais mediais)', ids=['talus', 'calcaneo', 'tarso', 'metatarsais', 'falanges-pe'], viz=['tibia', 'fibula'], enquadrar=['calcaneo', 'tarso', 'metatarsais', 'falanges-pe', 'talus'], cores={k: CORES_MI[k] for k in ['talus', 'calcaneo', 'tarso', 'metatarsais', 'falanges-pe']}, h=640, antes='<h4>Articulações do pé</h4>'),
]

OSSOS_MI_T = ['osso-do-quadril', 'sacro', 'femur', 'patela', 'tibia', 'fibula', 'talus', 'calcaneo', 'tarso', 'metatarsais', 'falanges-pe']
FIG['musculos-mi'] = [
    mus('gluteos-sup', [('gluteo-maximo', 'Glúteo máximo'), ('gluteo-medio', 'Glúteo médio'), ('tensor-da-fascia-lata', 'Tensor da fáscia lata'), ('trato-iliotibial', 'Trato iliotibial')], 'postlat',
        'Região glútea direita, vista posterolateral: plano superficial', viz=OSSOS_MI_T, enquadrar=['osso-do-quadril', 'gluteo-maximo', 'trato-iliotibial'], h=860, antes='<h4>Os glúteos e o tensor</h4>'),
    mus('gluteos-prof', [('gluteo-medio', 'Glúteo médio'), ('gluteo-minimo', 'Glúteo mínimo'), ('piriforme', 'Piriforme'), ('gemeo-superior', 'Gêmeo superior'), ('obturador-interno', 'Obturador interno'), ('gemeo-inferior', 'Gêmeo inferior'), ('quadrado-femoral', 'Quadrado femoral')], 'post',
        'Região glútea direita sem o glúteo máximo: glúteo médio (translúcido), glúteo mínimo e os rotadores laterais, de cima para baixo', viz=OSSOS_MI_T, transp=['gluteo-medio'], enquadrar=['osso-do-quadril', 'quadrado-femoral', 'gluteo-medio'], zoom=1.1, h=760, antes='<h3>Movimentos do quadril</h3>'),
    mus('coxa-ant', [('sartorio', 'Sartório'), ('reto-femoral', 'Reto femoral'), ('vasto-lateral', 'Vasto lateral'), ('vasto-medial', 'Vasto medial'), ('iliaco', 'Ilíaco'), ('psoas-maior', 'Psoas maior'), ('pectineo', 'Pectíneo'), ('adutor-longo', 'Adutor longo'), ('tensor-da-fascia-lata', 'Tensor da fáscia lata')], 'ant',
        'Coxa direita, vista anterior: quadríceps, sartório, iliopsoas e os adutores mediais; o trígono femoral fica entre o ligamento inguinal, o sartório e o adutor longo', viz=OSSOS_MI_T + ['ligamento-inguinal', 'gracil', 'vertebras-lombares'], enquadrar=['femur', 'osso-do-quadril'], h=1000, antes='<h4>Trígono femoral</h4>'),
    mus('coxa-medial', [('adutor-longo', 'Adutor longo'), ('adutor-curto', 'Adutor curto'), ('adutor-magno', 'Adutor magno'), ('gracil', 'Grácil'), ('pectineo', 'Pectíneo'), ('obturador-externo', 'Obturador externo')], 'antmed',
        'Compartimento medial da coxa direita, vista anteromedial (adutor longo translúcido para mostrar o curto)', viz=OSSOS_MI_T, transp=['adutor-longo'], enquadrar=['femur', 'osso-do-quadril'], h=1000, secao=4, pos='inicio'),
    mus('coxa-post', [('biceps-femoral', 'Bíceps femoral'), ('semitendineo', 'Semitendíneo'), ('semimembranaceo', 'Semimembranáceo'), ('adutor-magno', 'Adutor magno'), ('gastrocnemio', 'Gastrocnêmio'), ('gluteo-maximo', 'Glúteo máximo')], 'post',
        'Coxa direita, vista posterior: isquiotibiais (bíceps lateral; semitendíneo e semimembranáceo mediais) e os limites da fossa poplítea', viz=OSSOS_MI_T + ['plantar', 'popliteo'], transp=['gluteo-maximo'], enquadrar=['femur'], h=1000, antes='<h4>Movimentos do joelho</h4>'),
    mus('perna-antlat', [('tibial-anterior', 'Tibial anterior'), ('extensor-longo-dos-dedos', 'Extensor longo dos dedos'), ('extensor-longo-do-halux', 'Extensor longo do hálux'), ('fibular-terceiro', 'Fibular terceiro'), ('fibular-longo', 'Fibular longo'), ('fibular-curto', 'Fibular curto')], 'antlat',
        'Perna direita, vista anterolateral: compartimento anterior (dorsiflexores) e lateral (fibulares)', viz=OSSOS_MI_T + ['soleo', 'gastrocnemio', 'extensor-curto-dos-dedos'], enquadrar=['tibia', 'fibula', 'tarso'], h=1000, antes='<h4>Anterior: dorsiflexores</h4>'),
    mus('perna-post-sup', [('gastrocnemio', 'Gastrocnêmio'), ('soleo', 'Sóleo'), ('plantar', 'Plantar'), ('triceps-sural', 'Tendão do calcâneo')], 'post',
        'Perna direita, vista posterior: plano superficial (tríceps sural e plantar)', viz=OSSOS_MI_T, enquadrar=['tibia', 'calcaneo'], h=1000, antes='<h4>Posterior: flexores plantares</h4>'),
    mus('perna-post-prof', [('popliteo', 'Poplíteo'), ('tibial-posterior', 'Tibial posterior'), ('flexor-longo-dos-dedos', 'Flexor longo dos dedos'), ('flexor-longo-do-halux', 'Flexor longo do hálux')], 'post',
        'Perna direita sem o tríceps sural: plano profundo do compartimento posterior', viz=OSSOS_MI_T, enquadrar=['tibia', 'calcaneo'], h=1000, antes='<h4>Posterior: flexores plantares</h4>'),
    mus('planta', [('abdutor-do-halux', 'Abdutor do hálux'), ('flexor-curto-dos-dedos', 'Flexor curto dos dedos'), ('abdutor-do-dedo-minimo-pe', 'Abdutor do dedo mínimo'), ('quadrado-plantar', 'Quadrado plantar'), ('flexor-curto-do-halux', 'Flexor curto do hálux'), ('adutor-do-halux', 'Adutor do hálux')], [0, -1, .25],
        'Planta do pé direito: primeira camada (abdutor do hálux, flexor curto dos dedos, abdutor do dedo mínimo) e músculos mais profundos que aparecem entre eles', viz=['talus', 'calcaneo', 'tarso', 'metatarsais', 'falanges-pe', 'lumbricais-pe', 'interosseos-plantares', 'flexor-curto-do-dedo-minimo-pe', 'ligamento-plantar-longo'], enquadrar=['calcaneo', 'metatarsais', 'falanges-pe'], h=900, antes='<h4>Plantar medial × plantar lateral</h4>'),
]

NERVO_MI = {  # territórios motores (data/muscles.json); adutor magno e bíceps femoral têm dupla inervação e ficam na cor natural
  '#3a86c8': ['iliaco', 'pectineo', 'sartorio', 'reto-femoral', 'vasto-lateral', 'vasto-medial', 'vasto-intermedio'],  # femoral
  '#7fb53c': ['adutor-longo', 'adutor-curto', 'gracil', 'obturador-externo'],  # obturatório
  '#e9b949': ['gluteo-medio', 'gluteo-minimo', 'tensor-da-fascia-lata'],  # glúteo superior
  '#c77dff': ['gluteo-maximo'],  # glúteo inferior
  '#7b5ea7': ['semitendineo', 'semimembranaceo', 'gastrocnemio', 'soleo', 'triceps-sural', 'plantar', 'popliteo', 'flexor-longo-do-halux', 'flexor-longo-dos-dedos', 'tibial-posterior'],  # tibial (e parte tibial do isquiático)
  '#2a9d8f': ['tibial-anterior', 'extensor-longo-do-halux', 'extensor-longo-dos-dedos', 'fibular-terceiro', 'extensor-curto-dos-dedos', 'extensor-curto-do-halux'],  # fibular profundo
  '#f28f3b': ['fibular-longo', 'fibular-curto'],  # fibular superficial
}
def territorio_mi(nome, vista, legenda, rot, **kw):
    ids = [k for L in NERVO_MI.values() for k in L]
    d = dict(nome=nome, sys=['esq', 'mus'], ids=ids, viz=OSSOS_MI_T + ['adutor-magno', 'biceps-femoral', 'psoas-maior', 'piriforme', 'obturador-interno', 'gemeo-superior', 'gemeo-inferior', 'quadrado-femoral'], isolar=True, lado='D', vista=vista,
             cores={k: c for c, L in NERVO_MI.items() for k in L}, rotulos=rot, legenda=legenda, h=1000, margem=.27, fonte=16)
    d.update(kw); return d
LEG_MI = 'azul = femoral, verde = obturatório, amarelo = glúteo superior, lilás = glúteo inferior, roxo = tibial (e parte tibial do isquiático), verde-azulado = fibular profundo, laranja = fibular superficial; cor natural: dupla inervação ou nervos próprios (adutor magno, bíceps femoral, rotadores laterais). Os nervos em si não estão no modelo.'
FIG['nervos-mi'] = [
    territorio_mi('territorios-ant', 'ant', 'Territórios motores do membro inferior direito, vista anterior: ' + LEG_MI,
        [('reto-femoral', 'Femoral: quadríceps'), ('adutor-longo', 'Obturatório: adutores'), ('gracil', 'Obturatório: grácil'), ('tensor-da-fascia-lata', 'Glúteo superior: tensor'), ('tibial-anterior', 'Fibular profundo: tibial anterior'), ('fibular-longo', 'Fibular superficial: fibular longo')],
        secao=1, link='atlas-reto-femoral'),
    territorio_mi('territorios-post', 'post', 'Territórios motores, vista posterior: ' + LEG_MI,
        [('gluteo-maximo', 'Glúteo inferior: glúteo máximo'), ('gluteo-medio', 'Glúteo superior: glúteo médio'), ('semitendineo', 'Isquiático (parte tibial): semitendíneo'), ('biceps-femoral', 'Bíceps femoral (duas partes)'), ('gastrocnemio', 'Tibial: gastrocnêmio'), ('soleo', 'Tibial: sóleo')],
        antes='<h4>O que o isquiático inerva na coxa</h4>', link='atlas-semitendineo'),
    dict(nome='saidas-pelve', sys=['esq', 'mus'], ids=['piriforme'], viz=['osso-do-quadril', 'sacro', 'femur'], isolar=True, lado='D', vista='post', cor='#f28f3b', h=760, margem=.3, fonte=15, enquadrar=['osso-do-quadril', 'sacro'],
         rotulos=[('piriforme', 'Piriforme'), ('acid:forame-isquiatico-maior-supra', 'Acima do piriforme: n. glúteo superior'), ('acid:forame-isquiatico-maior-infra', 'Abaixo do piriforme: n. isquiático'), ('acid:forame-isquiatico-menor', 'Incisura (forame) isquiática menor'), ('acid:espinha-isquiatica', 'Espinha isquiática'), ('acid:tuber-isquiatico', 'Túber isquiático')],
         legenda='Pelve direita por trás: o piriforme divide o forame isquiático maior; os nervos glúteo superior (acima) e isquiático (abaixo) saem por ele (os ligamentos sacroespinal e sacrotuberal e os nervos não estão no modelo)', antes='<h4>Trajeto e relações</h4>', link='atlas-piriforme'),
    dict(nome='colo-fibula', sys=['esq', 'mus'], ids=['fibular-longo'], viz=['femur', 'tibia', 'fibula', 'patela'], transp=['fibular-longo'], isolar=True, lado='D', vista='latd', cor='#f28f3b', h=760, margem=.3, fonte=15, enquadrar=['fibula'], zoom=1.3, pan=[0, .3],
         rotulos=[('acid:cabeca-fibula', 'Cabeça da fíbula'), ('acid:colo-da-fibula', 'Colo da fíbula: o n. fibular comum contorna aqui'), ('acid:tuberculo-gerdy', 'Tubérculo de Gerdy'), ('acid:tuberosidade-da-tibia', 'Tuberosidade da tíbia')],
         legenda='Joelho direito, vista lateral, com o fibular longo translúcido: o nervo fibular comum contorna o colo da fíbula logo abaixo da cabeça, sob o fibular longo; é onde gesso apertado, fratura ou cruzar as pernas o lesam', secao=7, pos='inicio', link='atlas-fibula'),
]

def junta(nome, ossos, vista, foco, r, rot, legenda, **kw):
    d = dict(nome=nome, sys=['esq'], ids=ossos, isolar=True, lado='D', vista=vista, cores={k: c for k, c in zip(ossos, ['#e8dcc4', '#d6c8ad', '#c9d6a3', '#e3c1a8', '#b9c7d6'])}, foco=dict(k=foco, r=r),
             rotulos=rot, legenda=legenda, h=760, margem=.27, fonte=16)
    d.update(kw); return d
FIG['articulacoes'] = [
    junta('ombro', ['escapula', 'umero', 'clavicula'], 'ant', 'acid:cavidade-glenoidal', 52, [('acid:acromio', 'Acrômio'), ('acid:face-articular-acromial-clavicula', 'Acromioclavicular'), ('acid:processo-coracoide', 'Processo coracoide'), ('acid:cabeca-umero', 'Cabeça do úmero'), ('acid:tuberculo-maior', 'Tubérculo maior'), ('acid:tuberculo-menor', 'Tubérculo menor'), ('acid:colo-escapula', 'Colo da escápula')],
          'Ombro direito, vista anterior: a cabeça do úmero, grande, contra a cavidade glenoidal rasa (glenoumeral, esferoide) e a acromioclavicular (plana) acima', antes='<div class="grid2">\n<div class="box deep"><div class="tag">Aprofundamento · por que o ombro', link='atlas-escapula'),
    junta('cotovelo', ['umero', 'ulna', 'radio'], 'ant', 'acid:troclea-umero', 55, [('acid:epicondilo-medial', 'Epicôndilo medial'), ('acid:epicondilo-lateral', 'Epicôndilo lateral'), ('acid:capitulo-umero', 'Capítulo'), ('acid:troclea-umero', 'Tróclea'), ('acid:cabeca-radio', 'Cabeça do rádio'), ('acid:processo-coronoide-ulna', 'Processo coronoide'), ('acid:tuberosidade-do-radio', 'Tuberosidade do rádio')],
          'Cotovelo direito, vista anterior: umeroulnar (tróclea com a ulna), umerorradial (capítulo com a cabeça do rádio) e radiulnar proximal, na mesma cápsula', antes='<div class="grid2">\n<div class="box deep"><div class="tag">Aprofundamento · por que o ombro', link='atlas-ulna'),
    junta('quadril', ['osso-do-quadril', 'femur'], 'ant', 'acid:acetabulo', 95, [('acid:eias', 'Espinha ilíaca anterossuperior'), ('acid:eiai', 'Espinha ilíaca anteroinferior'), ('acid:cabeca-femur', 'Cabeça do fêmur'), ('acid:colo-femur', 'Colo do fêmur'), ('acid:trocanter-maior', 'Trocânter maior'), ('acid:linha-intertrocanterica', 'Linha intertrocantérica')],
          'Quadril direito, vista anterior, com o osso do quadril translúcido: a cabeça do fêmur encaixada fundo no acetábulo (esferoide estável, ao contrário do ombro)', transp=['osso-do-quadril'], antes='<div class="grid2">\n<div class="box clin"><div class="tag">Correlação clínica · joelho', link='atlas-femur'),
    junta('joelho', ['femur', 'tibia', 'fibula', 'patela'], 'antlat', 'acid:eminencia-intercondilar', 75, [('patela', 'Patela'), ('acid:eminencia-intercondilar', 'Eminência intercondilar'), ('acid:cabeca-fibula', 'Cabeça da fíbula'), ('acid:tuberosidade-da-tibia', 'Tuberosidade da tíbia'), ('acid:tuberculo-gerdy', 'Tubérculo de Gerdy')],
          'Joelho direito, vista anterolateral: côndilos do fêmur sobre a tíbia (femorotibial), patela no sulco do fêmur (femoropatelar); a fíbula fica fora da articulação do joelho', antes='<div class="grid2">\n<div class="box clin"><div class="tag">Correlação clínica · joelho', link='atlas-patela'),
    junta('tornozelo', ['tibia', 'fibula', 'talus'], [0, .35, 1], 'acid:troclea-talus', 50, [('acid:maleolo-medial', 'Maléolo medial'), ('acid:maleolo-lateral', 'Maléolo lateral'), ('acid:troclea-talus', 'Tróclea do tálus'), ('acid:cabeca-talus', 'Cabeça do tálus')],
          'Tornozelo direito, vista anterior: a tróclea do tálus presa na pinça formada pelos maléolos (talocrural, gínglimo)', antes='<div class="grid2">\n<div class="box clin"><div class="tag">Correlação clínica · joelho', link='atlas-talus'),
]

AXIAL = ['frontal', 'parietal', 'temporal', 'occipital', 'esfenoide', 'etmoide', 'nasal', 'lacrimal', 'zigomatico', 'maxila', 'palatino', 'vomer', 'concha-nasal-inferior', 'mandibula', 'hioide',
         'vertebras-cervicais', 'atlas', 'axis', 'vertebras-toracicas', 'vertebras-lombares', 'disco-intervertebral', 'sacro', 'costelas', 'cartilagem-costal', 'esterno']
APEND = OSSOS_MS + OSSOS_MI
FIG['esqueleto-geral'] = [
    dict(nome='axial-apendicular', sys=['esq'], ids=AXIAL + APEND, isolar=True, vista='ant', cores={**{k: '#8fb3c9' for k in AXIAL}, **{k: '#e8c879' for k in APEND}}, h=1000, margem=.26, fonte=16,
         rotulos=[('frontal', 'Crânio (axial)'), ('vertebras-cervicais', 'Coluna vertebral (axial)'), ('esterno', 'Esterno (axial)'), ('costelas', 'Costelas (axial)'), ('sacro', 'Sacro (axial)'), ('clavicula|D', 'Clavícula (cíngulo do m. superior)'), ('escapula|D', 'Escápula (cíngulo do m. superior)'), ('osso-do-quadril|E', 'Osso do quadril (cíngulo do m. inferior)'), ('umero|E', 'Úmero (apendicular)'), ('femur|D', 'Fêmur (apendicular)')],
         legenda='Esqueleto axial (azul) e apendicular (amarelo), vista anterior', secao=4, pos='inicio', link='atlas-femur'),
    dict(nome='tipos-de-osso', sys=['esq'], ids=['femur', 'carpo', 'frontal', 'vertebras-lombares', 'patela', 'esterno', 'maxila'], viz=AXIAL + APEND, isolar=True, vista='ant', todo=True, h=1000, margem=.26, fonte=16,
         cores={'femur': '#3a86c8', 'carpo': '#7fb53c', 'frontal': '#f28f3b', 'esterno': '#f28f3b', 'vertebras-lombares': '#7b5ea7', 'patela': '#e05a6a', 'maxila': '#2a9d8f'},
         rotulos=[('femur|D', 'Longo: fêmur'), dict(k='carpo|E', t='Curtos: ossos do carpo', min=6), ('frontal', 'Plano: frontal'), ('esterno', 'Plano: esterno'), ('vertebras-lombares', 'Irregulares: vértebras'), ('patela|E', 'Sesamoide: patela'), ('maxila', 'Pneumático: maxila (seio maxilar)')],
         legenda='Classificação dos ossos pela forma, com um exemplo de cada no esqueleto do modelo', secao=3, link='atlas-femur'),
    dict(nome='acidentes-pelve', sys=['esq'], ids=['osso-do-quadril', 'femur'], isolar=True, lado='D', vista='ant', cores={'osso-do-quadril': '#e8dcc4', 'femur': '#d6c8ad'}, enquadrar=['osso-do-quadril'], zoom=.85, h=820, margem=.3, fonte=15,
         rotulos=[('acid:crista-iliaca', 'Crista: crista ilíaca'), ('acid:eias', 'Espinha: espinha ilíaca anterossuperior'), ('acid:fossa-iliaca', 'Fossa: fossa ilíaca'), ('acid:tuberculo-pubico', 'Tubérculo: tubérculo púbico'), ('acid:canal-obturatorio', 'Canal: canal obturatório'), ('acid:trocanter-maior', 'Trocânter: trocânter maior'), ('acid:linha-intertrocanterica', 'Linha: linha intertrocantérica'), ('acid:colo-femur', 'Colo: colo do fêmur'), ('acid:trocanter-menor', 'Trocânter menor')],
         legenda='Os nomes dos acidentes ósseos na prática: osso do quadril e fêmur direitos, vista anterior', secao=6, link='atlas-osso-do-quadril'),
]
FIG['coluna-torax'] = [
    dict(nome='coluna-lateral', sys=['esq'], ids=['vertebras-cervicais', 'atlas', 'axis', 'vertebras-toracicas', 'vertebras-lombares', 'sacro'], viz=['disco-intervertebral'], isolar=True, vista='late', h=1000, margem=.26, fonte=16,
         cores={'vertebras-cervicais': '#3a86c8', 'atlas': '#3a86c8', 'axis': '#3a86c8', 'vertebras-toracicas': '#e9b949', 'vertebras-lombares': '#7fb53c', 'sacro': '#e05a6a'},
         rotulos=[('vertebras-cervicais', 'Cervicais (7): lordose'), ('vertebras-toracicas', 'Torácicas (12): cifose'), ('vertebras-lombares', 'Lombares (5): lordose'), ('sacro', 'Sacro: cifose sacral')],
         legenda='Coluna vertebral, vista lateral (anterior à esquerda): as quatro curvaturas do adulto', secao=1, link='atlas-vertebras-lombares'),
    dict(nome='atlas-axis', sys=['esq'], ids=['atlas', 'axis'], isolar=True, vista=[0, .55, -.85], cores={'atlas': '#e8c879', 'axis': '#8fb3c9'}, h=700, margem=.28, fonte=16,
         rotulos=[('acid:dente-axis', 'Dente do áxis'), ('acid:tuberculo-anterior-atlas', 'Tubérculo anterior do atlas'), ('acid:tuberculo-posterior-atlas', 'Tubérculo posterior do atlas'), ('acid:processo-transverso-atlas', 'Processo transverso do atlas'), ('acid:sulco-arteria-vertebral', 'Sulco da artéria vertebral'), ('acid:processo-espinhoso-axis', 'Processo espinhoso do áxis')],
         legenda='Atlas (C1) e áxis (C2), vista posterossuperior: o dente do áxis é o eixo em torno do qual o atlas gira (atlantoaxial mediana)', antes='<div class="grid2">\n<div>\n<h4>Atlas (C1)</h4>', link='atlas-axis'),
    dict(nome='sacro-post', sys=['esq'], ids=['sacro'], isolar=True, vista='post', cor='#e8dcc4', h=760, margem=.28, fonte=16,
         rotulos=[('acid:crista-sacral-mediana', 'Crista sacral mediana'), ('acid:forames-sacrais', 'Forames sacrais posteriores'), ('acid:hiato-sacral', 'Hiato sacral'), ('acid:corno-sacral', 'Corno sacral'), ('acid:face-auricular', 'Face auricular')],
         legenda='Sacro, vista posterior', secao=4, link='atlas-sacro'),
    dict(nome='torax-osseo', sys=['esq'], ids=['costelas', 'cartilagem-costal', 'esterno'], viz=['vertebras-toracicas', 'clavicula'], isolar=True, vista='ant', cores={'costelas': '#e8dcc4', 'cartilagem-costal': '#9fd0c0', 'esterno': '#e8c879'}, h=900, margem=.26, fonte=16,
         rotulos=[('acid:incisura-jugular', 'Incisura jugular'), ('acid:incisura-clavicular', 'Incisura clavicular'), ('acid:angulo-esterno', 'Ângulo do esterno (2ª costela)'), ('acid:processo-xifoide', 'Processo xifoide'), ('cartilagem-costal|D', 'Cartilagens costais'), ('costelas|E', 'Costelas'), ('clavicula|E', 'Clavícula')],
         legenda='Tórax ósseo, vista anterior: esterno, cartilagens costais e costelas; o ângulo do esterno marca a 2ª costela', secao=6, pos='inicio', link='atlas-esterno'),
]
FIG['topo-membros'] = [
    mus('espacos-escapulares', [('redondo-menor', 'Redondo menor'), ('redondo-maior', 'Redondo maior'), ('triceps-braquial', 'Tríceps (cabeças longa e lateral)')], 'post', 'Região escapular direita por trás: os músculos que delimitam os espaços. Quadrangular: redondo menor (em cima), redondo maior (embaixo), cabeça longa do tríceps (medial) e úmero (lateral). Triangular: medial à cabeça longa, entre os redondos. Intervalo triangular: abaixo do redondo maior, entre a cabeça longa, a cabeça lateral e o úmero',
        rot=[('redondo-menor', 'Redondo menor'), ('redondo-maior', 'Redondo maior'), ('triceps-braquial', 'Tríceps braquial'), ('infraespinal', 'Infraespinal')],
        viz=['escapula', 'umero', 'infraespinal'], enquadrar=['escapula', 'umero'], zoom=1.25, pan=[0, .2], margem=.32, fonte=15, secao=3, pos='inicio'),
    mus('fossa-cubital', [('braquiorradial', 'Braquiorradial'), ('pronador-redondo', 'Pronador redondo'), ('biceps-braquial', 'Bíceps braquial'), ('braquial', 'Braquial')], 'ant', 'Fossa cubital direita: entre o braquiorradial (lateral) e o pronador redondo (medial); no assoalho, o braquial',
        rot=[('braquiorradial', 'Braquiorradial (limite lateral)'), ('pronador-redondo', 'Pronador redondo (limite medial)'), ('biceps-braquial', 'Bíceps braquial'), ('braquial', 'Braquial (assoalho)'), ('acid:fossa-cubital', 'Fossa cubital')],
        viz=['umero', 'radio', 'ulna'], foco=dict(k='acid:fossa-cubital', r=70), margem=.3, fonte=15, antes='<h4>Fossa cubital</h4>'),
    mus('trigono-femoral', [('sartorio', 'Sartório'), ('adutor-longo', 'Adutor longo'), ('iliaco', 'Ilíaco'), ('psoas-maior', 'Psoas maior'), ('pectineo', 'Pectíneo')], 'ant', 'Trígono femoral direito: ligamento inguinal em cima, sartório lateral, adutor longo medial; assoalho de iliopsoas e pectíneo',
        rot=[('ligamento-inguinal', 'Ligamento inguinal'), ('sartorio', 'Sartório'), ('adutor-longo', 'Adutor longo'), ('iliaco', 'Ilíaco'), ('psoas-maior', 'Psoas maior'), ('pectineo', 'Pectíneo'), ('acid:lacuna-vasos', 'Lacuna dos vasos'), ('acid:lacuna-musculos', 'Lacuna dos músculos')],
        viz=['osso-do-quadril', 'femur', 'sacro', 'ligamento-inguinal'], cores={'sartorio': P[0], 'adutor-longo': P[1], 'iliaco': P[2], 'psoas-maior': P[2], 'pectineo': P[3], 'ligamento-inguinal': '#3a86c8'}, foco=dict(k='acid:lacuna-vasos', r=110), margem=.3, fonte=15, antes='<h4>Trígono femoral</h4>'),
    mus('fossa-poplitea', [('biceps-femoral', 'Bíceps femoral'), ('semimembranaceo', 'Semimembranáceo'), ('semitendineo', 'Semitendíneo'), ('gastrocnemio', 'Gastrocnêmio')], 'post', 'Fossa poplítea direita: losango entre o bíceps femoral (superolateral), semimembranáceo e semitendíneo (superomedial) e as duas cabeças do gastrocnêmio (embaixo)',
        rot=[('biceps-femoral', 'Bíceps femoral'), ('semimembranaceo', 'Semimembranáceo'), ('semitendineo', 'Semitendíneo'), ('gastrocnemio|Gastrocnêmio, cabeça medial', 'Gastrocnêmio, cabeça medial'), ('gastrocnemio|Gastrocnêmio, cabeça lateral', 'Gastrocnêmio, cabeça lateral'), ('acid:fossa-poplitea', 'Fossa poplítea')],
        viz=['femur', 'tibia', 'fibula', 'popliteo', 'plantar'], foco=dict(k='acid:fossa-poplitea', r=110), margem=.3, fonte=15, antes='<h4>Fossa poplítea</h4>'),
    mus('punho-palmar', [('flexor-radial-do-carpo', 'Flexor radial do carpo'), ('palmar-longo', 'Palmar longo'), ('flexor-ulnar-do-carpo', 'Flexor ulnar do carpo')], 'ant', 'Punho direito, face palmar: o retináculo dos flexores fecha o túnel do carpo; o canal ulnar fica entre o pisiforme e o hâmulo do hamato',
        rot=[('retinaculo-flexores', 'Retináculo dos flexores'), ('acid:pisiforme', 'Pisiforme'), ('flexor-radial-do-carpo', 'Flexor radial do carpo'), ('flexor-ulnar-do-carpo', 'Flexor ulnar do carpo'), ('palmar-longo', 'Palmar longo')],
        viz=['radio', 'ulna', 'carpo', 'metacarpais', 'falanges-mao', 'retinaculo-flexores'], cores={'flexor-radial-do-carpo': P[1], 'palmar-longo': P[2], 'flexor-ulnar-do-carpo': P[3], 'retinaculo-flexores': '#3a86c8'}, foco=dict(k='acid:tunel-do-carpo', r=55), margem=.3, fonte=15, antes='<h4>Túnel do carpo</h4>'),
    mus('tabaqueira', [('abdutor-longo-do-polegar', 'Abdutor longo do polegar'), ('extensor-curto-do-polegar', 'Extensor curto do polegar'), ('extensor-longo-do-polegar', 'Extensor longo do polegar')], 'latd', 'Tabaqueira anatômica direita, vista lateral: entre os tendões do abdutor longo e extensor curto do polegar (na frente) e do extensor longo do polegar (atrás); no assoalho, escafoide e trapézio',
        rot=[('abdutor-longo-do-polegar', 'Abdutor longo do polegar'), ('extensor-curto-do-polegar', 'Extensor curto do polegar'), ('extensor-longo-do-polegar', 'Extensor longo do polegar'), ('acid:tabaqueira-anatomica', 'Tabaqueira anatômica'), ('acid:processo-estiloide-radio', 'Processo estiloide do rádio')],
        viz=['radio', 'ulna', 'carpo', 'metacarpais', 'falanges-mao'], foco=dict(k='acid:tabaqueira-anatomica', r=32), margem=.28, fonte=15, antes='<h4>Tabaqueira anatômica</h4>'),
]

# ---------- tórax e vísceras ----------
VS = ['esq', 'car', 'res', 'dig', 'uri', 'gen', 'end', 'lin']
def visc(nome, ids, vista, legenda, rot, viz=None, **kw):
    d = dict(nome=nome, sys=VS, ids=ids, viz=viz or [], isolar=True, vista=vista, cor=None, cores={}, rotulos=rot, legenda=legenda, h=820, margem=.27, fonte=16)
    d.update(kw); return d
TORAX = ['costelas', 'cartilagem-costal', 'esterno', 'clavicula', 'vertebras-toracicas']
VASOS_COR = ['aorta', 'arterias-pulmonares', 'veias-pulmonares', 'veia-cava-superior', 'veia-cava-inferior', 'tronco-braquiocefalico', 'carotida-comum', 'subclavia', 'veia-braquiocefalica', 'arterias-coronarias', 'veias-cardiacas']
FIG['cardio-coracao'] = [
    visc('coracao-no-torax', ['coracao'], 'ant', 'Coração no mediastino médio, vista anterior: dois terços à esquerda da linha mediana, ápice no 5º espaço intercostal esquerdo; pulmões translúcidos',
         [('coracao', 'Coração'), ('diafragma', 'Diafragma'), ('acid:angulo-esterno', 'Ângulo do esterno'), ('acid:processo-xifoide', 'Processo xifoide'), ('clavicula|D', 'Clavícula')],
         viz=TORAX + VASOS_COR + ['pulmao', 'traqueia', 'bronquios', 'diafragma'], sys=VS + ['mus'], transp=['pulmao', 'costelas', 'cartilagem-costal'], enquadrar=['coracao', 'pulmao'], cores={'coracao': '#c0453a'}, secao=1, pos='inicio'),
    visc('coracao-ant', ['coracao'], 'ant', 'Face esternocostal do coração: ventrículo direito na frente, aurícula direita, tronco pulmonar e arco da aorta; o ramo interventricular anterior marca o septo',
         [('aorta|Parte ascendente da aorta', 'Parte ascendente da aorta'), ('aorta|Arco da aorta', 'Arco da aorta'), ('arterias-pulmonares', 'Tronco pulmonar'), ('veia-cava-superior', 'Veia cava superior'), ('arterias-coronarias|Artéria coronária direita', 'Artéria coronária direita'), ('arterias-coronarias|Ramo interventricular anterior', 'Ramo interventricular anterior'), ('veias-cardiacas|Veia cardíaca magna', 'Veia cardíaca magna'), ('tronco-braquiocefalico', 'Tronco braquiocefálico')],
         viz=VASOS_COR, foco=dict(k='coracao', r=78), transp=['arterias-pulmonares', 'veias-pulmonares'], cores={'arterias-coronarias': '#e0663f', 'veias-cardiacas': '#3a6fd0'}, secao=2, pos='inicio'),
    visc('coracao-post', ['coracao'], 'post', 'Face diafragmática e base do coração, vista posterior: veias pulmonares chegando ao átrio esquerdo, seio coronário no sulco coronário, ramo interventricular posterior',
         [('veias-pulmonares', 'Veias pulmonares'), ('veias-cardiacas|Seio coronário', 'Seio coronário'), ('veias-cardiacas|Veia cardíaca média', 'Veia cardíaca média'), ('arterias-coronarias|Ramo interventricular posterior', 'Ramo interventricular posterior'), ('veia-cava-inferior', 'Veia cava inferior'), ('veia-cava-superior', 'Veia cava superior'), ('aorta|Parte descendente da aorta', 'Parte descendente da aorta')],
         viz=VASOS_COR, foco=dict(k='coracao', r=78), transp=['arterias-pulmonares'], cores={'arterias-coronarias': '#e0663f', 'veias-cardiacas': '#3a6fd0'}, secao=8, pos='inicio'),
    visc('coronarias', ['arterias-coronarias'], 'ant', 'Artérias coronárias com o coração translúcido: a coronária direita no sulco coronário direito; o tronco da coronária esquerda se divide em interventricular anterior e circunflexa',
         [('arterias-coronarias|Artéria coronária direita', 'Coronária direita'), ('arterias-coronarias|Ramo interventricular anterior', 'Ramo interventricular anterior'), ('aorta', 'Aorta')],
         viz=['coracao', 'aorta', 'arterias-pulmonares'], transp=['coracao', 'arterias-pulmonares'], cores={'arterias-coronarias': '#e0663f'}, foco=dict(k='coracao', r=70), secao=7, pos='inicio', link='atlas-arterias-coronarias'),
    visc('corte-coronal', ['coracao'], 'ant', 'Corte coronal do coração no Atlas 3D, metade posterior vista de frente: as valvas atrioventriculares e os músculos papilares nos ventrículos',
         [('coracao|Valva tricúspide', 'Valva tricúspide'), ('coracao|Valva mitral', 'Valva mitral'), ('coracao|Músculo papilar posterior', 'Músculo papilar'), ('aorta|Parte ascendente da aorta', 'Parte ascendente da aorta'), ('veia-cava-superior', 'Veia cava superior')],
         viz=VASOS_COR, transp=['arterias-pulmonares', 'veias-pulmonares'], corte=dict(eixo='z', ref='coracao', off=0, manter=-1, nomes=False), foco=dict(k='coracao', r=70), secao=4, pos='inicio'),
]

ART = ['aorta', 'tronco-braquiocefalico', 'carotida-comum', 'subclavia', 'tronco-celiaco', 'mesenterica-superior', 'mesenterica-inferior', 'arteria-renal', 'iliaca-comum', 'iliaca-externa', 'iliaca-interna']
VEN = ['veia-cava-superior', 'veia-cava-inferior', 'veia-braquiocefalica', 'jugular-interna', 'veia-subclavia', 'veia-renal', 'veias-iliacas']
FIG['cardio-vasos'] = [
    visc('aorta-ramos', ART, 'ant', 'Aorta e seus grandes ramos, vista anterior (coração e rins para referência)',
         [('aorta|Arco da aorta', 'Arco da aorta'), ('tronco-braquiocefalico', 'Tronco braquiocefálico'), ('carotida-comum|E', 'Carótida comum esquerda'), ('subclavia|E', 'Subclávia esquerda'), ('aorta|Parte descendente da aorta', 'Parte descendente da aorta'), ('tronco-celiaco|Tronco celíaco', 'Tronco celíaco'), ('mesenterica-superior', 'Mesentérica superior'), ('arteria-renal|E', 'Renal esquerda'), ('mesenterica-inferior', 'Mesentérica inferior'), ('iliaca-comum|D', 'Ilíaca comum direita'), ('iliaca-externa|E', 'Ilíaca externa'), ('iliaca-interna|E', 'Ilíaca interna')],
         viz=['coracao', 'rim', 'arterias-pulmonares'], transp=['coracao', 'arterias-pulmonares', 'rim'], h=1000, secao=1, pos='inicio', link='atlas-aorta'),
    visc('ramos-abdominais', ['tronco-celiaco', 'mesenterica-superior', 'mesenterica-inferior', 'arteria-renal'], 'ant', 'Ramos ímpares (tronco celíaco, mesentéricas superior e inferior) e pares (renais) da parte abdominal da aorta, com pâncreas, duodeno e rins translúcidos',
         [('tronco-celiaco|Tronco celíaco', 'Tronco celíaco'), ('tronco-celiaco|Artéria esplênica', 'Artéria esplênica'), ('tronco-celiaco|Artéria hepática comum', 'Artéria hepática comum'), ('tronco-celiaco|Artéria gástrica esquerda', 'Artéria gástrica esquerda'), ('mesenterica-superior', 'Mesentérica superior'), ('mesenterica-inferior', 'Mesentérica inferior'), ('arteria-renal|D', 'Renal direita'), ('veia-renal|E', 'Veia renal esquerda')],
         viz=['aorta', 'rim', 'pancreas', 'duodeno', 'veia-cava-inferior', 'veia-renal', 'suprarrenal'], transp=['rim', 'pancreas', 'duodeno'], cores={'tronco-celiaco': '#e05a6a', 'mesenterica-superior': '#f28f3b', 'mesenterica-inferior': '#e9b949', 'arteria-renal': '#c0453a'}, enquadrar=['rim', 'tronco-celiaco', 'mesenterica-inferior'], h=900, secao=4, pos='inicio', link='atlas-tronco-celiaco'),
    visc('cavas', VEN, 'ant', 'Veias cavas e braquiocefálicas, vista anterior: a braquiocefálica esquerda cruza na frente dos ramos do arco; a veia renal esquerda cruza na frente da aorta',
         [('veia-cava-superior', 'Veia cava superior'), ('veia-braquiocefalica|E', 'Braquiocefálica esquerda'), ('veia-braquiocefalica|D', 'Braquiocefálica direita'), ('jugular-interna|D', 'Jugular interna'), ('veia-subclavia|D', 'Subclávia'), ('veia-cava-inferior', 'Veia cava inferior'), ('veia-renal|E', 'Renal esquerda'), ('veias-iliacas|Veia ilíaca comum', 'Ilíaca comum')],
         viz=['aorta', 'coracao', 'rim', 'tronco-braquiocefalico', 'carotida-comum', 'subclavia'], transp=['coracao', 'rim'], h=1000, secao=6, pos='inicio', link='atlas-veia-cava-superior'),
    visc('porta', ['sistema-porta'], 'ant', 'Formação da veia porta: a veia esplênica (atrás do pâncreas) se une à mesentérica superior; fígado, pâncreas e baço translúcidos',
         [('sistema-porta|Veia esplênica', 'Veia esplênica'), ('sistema-porta|Veia mesentérica superior', 'Veia mesentérica superior'), ('baco', 'Baço'), ('duodeno', 'Duodeno')],
         viz=['figado', 'pancreas', 'baco', 'duodeno', 'vesicula-biliar'], transp=['figado', 'pancreas'], cores={'sistema-porta': '#5b3fa8'}, h=800, secao=8, pos='inicio', link='atlas-sistema-porta'),
]
FIG['respiratorio'] = [
    visc('arvore', ['traqueia', 'bronquios'], 'ant', 'Traqueia e árvore bronquial com os pulmões translúcidos: o brônquio principal direito é mais curto, largo e vertical',
         [('cartilagem-tireoidea', 'Cartilagem tireóidea'), ('traqueia', 'Traqueia'), ('bronquios', 'Árvore bronquial')],
         viz=['pulmao', 'cartilagem-tireoidea'], transp=['pulmao'], cores={'traqueia': '#e9b949', 'bronquios': '#f28f3b'}, h=900, secao=5, pos='inicio', link='atlas-bronquios'),
    visc('pulmao-d-lat', ['pulmao'], 'latd', 'Pulmão direito, face costal: três lobos separados pelas fissuras oblíqua e horizontal',
         [('pulmao|Lobo superior do pulmão|D', 'Lobo superior'), ('pulmao|Lobo médio do pulmão direito', 'Lobo médio'), ('pulmao|Lobo inferior do pulmão|D', 'Lobo inferior')],
         lado='D', cores={'pulmao|Lobo superior do pulmão|D': '#8fb3c9', 'pulmao|Lobo médio do pulmão direito': '#e9b949', 'pulmao|Lobo inferior do pulmão|D': '#e0a3a8'}, h=820, secao=6, pos='inicio', link='atlas-pulmao'),
    visc('pulmao-e-lat', ['pulmao'], 'late', 'Pulmão esquerdo, face costal: dois lobos separados pela fissura oblíqua; a língula pertence ao lobo superior',
         [('pulmao|Lobo superior do pulmão|E', 'Lobo superior'), ('pulmao|Lobo inferior do pulmão|E', 'Lobo inferior')],
         lado='E', cores={'pulmao|Lobo superior do pulmão|E': '#8fb3c9', 'pulmao|Lobo inferior do pulmão|E': '#e0a3a8'}, h=820, secao=6, pos='inicio', link='atlas-pulmao'),
    visc('pulmoes-ant', ['pulmao'], 'ant', 'Pulmões e coração na caixa torácica, vista anterior (costelas translúcidas): a incisura cardíaca do pulmão esquerdo',
         [('pulmao|Lobo superior do pulmão|D', 'Lobo superior direito'), ('pulmao|Lobo médio do pulmão direito', 'Lobo médio'), ('pulmao|Lobo inferior do pulmão|D', 'Lobo inferior direito'), ('pulmao|Lobo superior do pulmão|E', 'Lobo superior esquerdo'), ('pulmao|Lobo inferior do pulmão|E', 'Lobo inferior esquerdo'), ('coracao', 'Coração'), ('traqueia', 'Traqueia')],
         viz=['coracao', 'traqueia', 'costelas', 'cartilagem-costal', 'esterno', 'clavicula', 'aorta'], transp=['costelas', 'cartilagem-costal'], h=900, secao=7, pos='inicio', link='atlas-pulmao'),
]
FIG['digestorio-tubo'] = [
    visc('tubo-visao-geral', ['esofago', 'estomago', 'duodeno', 'jejuno-ileo', 'colo', 'apendice', 'reto'], 'ant', 'O tubo digestório no abdome, vista anterior (fígado translúcido)',
         [('esofago', 'Esôfago'), ('estomago', 'Estômago'), ('duodeno', 'Duodeno'), ('jejuno-ileo|Jejuno', 'Jejuno'), ('jejuno-ileo|Íleo', 'Íleo'), ('colo|Colo', 'Colo'), ('apendice', 'Apêndice vermiforme'), ('reto', 'Reto')],
         viz=['figado', 'vesicula-biliar', 'pancreas', 'baco'], transp=['figado'], h=1000, secao=1, pos='inicio', link='atlas-estomago'),
    visc('estomago-duodeno', ['estomago', 'duodeno'], 'ant', 'Estômago e duodeno em C abraçando a cabeça do pâncreas; fígado e colo retirados',
         [('esofago', 'Esôfago'), ('estomago', 'Estômago'), ('duodeno', 'Duodeno'), ('pancreas|Pâncreas', 'Pâncreas'), ('baco', 'Baço'), ('vesicula-biliar', 'Vesícula biliar')],
         viz=['esofago', 'pancreas', 'baco', 'vesicula-biliar', 'rim', 'aorta', 'veia-cava-inferior'], cores={'estomago': '#e3a77a', 'duodeno': '#e9c46a'}, enquadrar=['estomago', 'duodeno', 'baco'], h=800, secao=3, pos='inicio', link='atlas-estomago'),
    visc('intestino-grosso', ['colo', 'apendice', 'reto'], 'ant', 'Intestino grosso, vista anterior (jejuno e íleo retirados): as tênias do colo convergem na base do apêndice',
         [('colo|Tênia livre', 'Tênia livre'), ('colo|Colo', 'Colo'), ('apendice', 'Apêndice vermiforme'), ('reto', 'Reto')],
         viz=['jejuno-ileo|Íleo'], transp=['jejuno-ileo'], cores={'colo|Tênia livre': '#3a86c8', 'colo|Tênia omental': '#3a86c8', 'colo|Tênia mesocólica': '#3a86c8'}, h=900, secao=6, pos='inicio', link='atlas-colo'),
]
FIG['digestorio-anexos'] = [
    visc('figado-ant', ['figado'], 'ant', 'Fígado, vista anterior, com a vesícula biliar no fundo aparecendo abaixo da margem inferior',
         [('figado', 'Fígado'), ('vesicula-biliar', 'Vesícula biliar'), ('estomago', 'Estômago'), ('veia-cava-inferior', 'Veia cava inferior')],
         viz=['vesicula-biliar', 'estomago', 'veia-cava-inferior', 'duodeno'], enquadrar=['figado', 'estomago'], h=760, secao=2, pos='inicio', link='atlas-figado'),
    visc('figado-visceral', ['figado'], [0, -.75, .66], 'Fígado visto de baixo e da frente: a vesícula biliar na fossa da face visceral e a veia cava inferior no sulco posterior',
         [('vesicula-biliar', 'Vesícula biliar'), ('veia-cava-inferior', 'Veia cava inferior'), ('figado', 'Fígado')],
         viz=['vesicula-biliar', 'veia-cava-inferior'], cores={'vesicula-biliar': '#7fb53c'}, enquadrar=['figado'], h=760, antes='<h4>Face visceral: impressões (aula e Moore)</h4>', link='atlas-figado'),
    visc('pancreas-baco', ['pancreas', 'baco'], 'ant', 'Pâncreas (cabeça no C do duodeno, cauda no hilo do baço), com o ducto pancreático, a artéria esplênica e a veia esplênica',
         [('pancreas|Ducto pancreático', 'Ducto pancreático'), ('duodeno', 'Duodeno'), ('baco', 'Baço'), ('tronco-celiaco|Artéria esplênica', 'Artéria esplênica'), ('sistema-porta|Veia esplênica', 'Veia esplênica'), ('mesenterica-superior', 'A. mesentérica superior')],
         viz=['duodeno', 'tronco-celiaco', 'sistema-porta', 'mesenterica-superior', 'aorta', 'rim', 'vesicula-biliar'], transp=['pancreas|Pâncreas'], cores={'pancreas|Pâncreas': '#e9c46a', 'pancreas|Ducto pancreático': '#3a86c8', 'sistema-porta': '#5b3fa8'}, enquadrar=['pancreas', 'baco', 'duodeno'], h=760, secao=5, pos='inicio', link='atlas-pancreas'),
]
FIG['endocrino'] = [
    dict(nome='hipofise', sys=['ner', 'end'], ids=['hipofise'], viz=['hipotalamo', 'quiasma-optico', 'nervo-optico', 'trato-optico', 'talamo', 'mesencefalo', 'ponte', 'pineal', 'bulbo', 'corpo-caloso', 'fornice', 'comissura-anterior', 'lamina-terminal', 'epitalamo'], isolar=True, lado='D', vista='late', cor='#7fb53c', h=760, margem=.27, fonte=16,
         cores={'hipotalamo': '#e9b949', 'pineal': '#3a86c8', 'quiasma-optico': '#f28f3b'},
         rotulos=[('hipofise', 'Hipófise', 'e'), ('hipotalamo', 'Hipotálamo', 'e'), ('quiasma-optico', 'Quiasma óptico', 'e'), ('pineal', 'Glândula pineal', 'd'), ('talamo', 'Tálamo', 'd'), ('mesencefalo', 'Mesencéfalo', 'd'), ('ponte', 'Ponte', 'd'), ('corpo-caloso', 'Corpo caloso', 'e')],
         legenda='Hipófise e glândula pineal no encéfalo (metade direita, vista medial): a hipófise pende do hipotálamo atrás do quiasma óptico; a pineal fica no teto do diencéfalo, acima do mesencéfalo', secao=2, pos='inicio', link='atlas-hipofise'),
    visc('suprarrenais', ['suprarrenal'], 'ant', 'Glândulas suprarrenais sobre os polos superiores dos rins: a direita piramidal, atrás da veia cava inferior; a esquerda semilunar, junto à aorta',
         [('suprarrenal|D', 'Suprarrenal direita'), ('suprarrenal|E', 'Suprarrenal esquerda'), ('rim|D', 'Rim direito'), ('veia-cava-inferior', 'Veia cava inferior'), ('aorta', 'Aorta'), ('veia-renal|E', 'Veia renal esquerda')],
         viz=['rim', 'aorta', 'veia-cava-inferior', 'arteria-renal', 'veia-renal', 'tronco-celiaco', 'mesenterica-superior'], cores={'suprarrenal': '#7fb53c'}, enquadrar=['rim', 'suprarrenal'], h=760, secao=6, pos='inicio', link='atlas-suprarrenal'),
]
FIG['linfatico'] = [
    visc('timo', ['timo'], 'ant', 'Timo no mediastino superior, na frente dos grandes vasos e do pericárdio (adulto: involuído, substituído por gordura)',
         [('timo|D', 'Timo'), ('coracao', 'Coração'), ('veia-braquiocefalica|E', 'Veia braquiocefálica esquerda'), ('aorta|Arco da aorta', 'Arco da aorta'), ('traqueia', 'Traqueia')],
         viz=['coracao', 'aorta', 'veia-cava-superior', 'veia-braquiocefalica', 'traqueia', 'tronco-braquiocefalico', 'carotida-comum', 'subclavia', 'arterias-pulmonares'], cores={'timo': '#8d6fb8'}, enquadrar=['timo', 'coracao'], h=820, secao=3, pos='inicio', link='atlas-timo'),
    visc('baco', ['baco'], [.55, .15, -.82], 'Baço no hipocôndrio esquerdo, vista posterolateral esquerda: entre o fundo do estômago, o rim esquerdo, a cauda do pâncreas e a flexura esquerda do colo, sob as costelas 9 a 11',
         [('baco', 'Baço'), ('estomago', 'Estômago'), ('rim|E', 'Rim esquerdo'), ('pancreas|Pâncreas', 'Cauda do pâncreas'), ('colo|Colo', 'Colo')],
         viz=['estomago', 'rim', 'pancreas', 'colo', 'suprarrenal', 'costelas'], transp=['costelas'], lado='E', cores={'baco': '#8d6fb8'}, enquadrar=['baco', 'rim'], h=800, secao=4, pos='inicio', link='atlas-baco'),
]

CRANIO = ['frontal', 'parietal', 'temporal', 'occipital', 'esfenoide', 'etmoide', 'nasal', 'lacrimal', 'zigomatico', 'maxila', 'palatino', 'vomer', 'concha-nasal-inferior', 'mandibula']
FIG['dg-boca'] = [
    mus('mastigacao-lat', [('temporal-musculo', 'Temporal'), ('masseter', 'Masseter')], 'latd', 'Músculos da mastigação superficiais, lado direito: temporal (na fossa temporal, insere-se no processo coronoide) e masseter (do arco zigomático ao ramo e ângulo da mandíbula)',
        rot=[('temporal-musculo', 'Temporal'), ('masseter', 'Masseter'), ('acid:arco-zigomatico', 'Arco zigomático'), ('acid:ramo-angulo-mandibula', 'Ângulo da mandíbula'), ('acid:meato-acustico-externo', 'Meato acústico externo')],
        viz=CRANIO + ['vertebras-cervicais', 'dentes', 'hioide'], enquadrar=CRANIO, h=760, secao=4, pos='inicio', link='atlas-masseter'),
    mus('pterigoideos', [('pterigoideo-lateral', 'Pterigóideo lateral'), ('pterigoideo-medial', 'Pterigóideo medial')], 'latd', 'Músculos pterigóideos, lado direito, com o arco zigomático, o masseter e o temporal retirados e a mandíbula translúcida: o lateral (horizontal) puxa o côndilo para a frente; o medial (vertical) eleva a mandíbula junto com o masseter',
        rot=[('pterigoideo-lateral', 'Pterigóideo lateral'), ('pterigoideo-medial', 'Pterigóideo medial'), ('mandibula', 'Mandíbula (translúcida)')],
        viz=[k for k in CRANIO if k != 'zigomatico'] + ['dentes'], transp=['mandibula'], enquadrar=['mandibula', 'maxila'], h=700, antes='<h3>Músculos da mastigação (V3)</h3>', link='atlas-pterigoideo-lateral'),
]
PAREDE = ['obliquo-externo', 'obliquo-interno', 'transverso-do-abdome', 'reto-do-abdome', 'piramidal', 'linha-alba']
ESQ_TR = ['costelas', 'cartilagem-costal', 'esterno', 'osso-do-quadril', 'sacro', 'vertebras-lombares', 'vertebras-toracicas', 'ligamento-inguinal', 'femur']
def parede(nome, legenda, secao=None, **kw):
    return dict(nome=nome, sys=['esq', 'mus'], ids=['obliquo-externo|D', 'obliquo-interno|E', 'reto-do-abdome', 'linha-alba'], viz=ESQ_TR, isolar=True, vista='ant',
                cores={'obliquo-externo': '#e9b949', 'obliquo-interno': '#f28f3b', 'reto-do-abdome': '#e05a6a', 'linha-alba': '#3a86c8'}, transp=['reto-do-abdome|E'], enquadrar=['osso-do-quadril', 'cartilagem-costal'], h=900, margem=.26, fonte=16,
                rotulos=[('obliquo-externo|D', 'Oblíquo externo'), ('obliquo-interno|E', 'Oblíquo interno'), ('reto-do-abdome|D', 'Reto do abdome'), ('linha-alba', 'Linha alba'), ('ligamento-inguinal|D', 'Ligamento inguinal')],
                legenda=legenda, link='atlas-obliquo-externo', **({'secao': secao, 'pos': 'inicio'} if secao else {}), **kw)
def parede2(nome, legenda, **kw):
    return dict(nome=nome, sys=['esq', 'mus'], ids=['transverso-do-abdome', 'reto-do-abdome|D', 'piramidal'], viz=ESQ_TR + ['diafragma'], isolar=True, vista='ant',
                cores={'transverso-do-abdome': '#7fb53c', 'reto-do-abdome': '#e05a6a', 'piramidal': '#7b5ea7'}, enquadrar=['osso-do-quadril', 'cartilagem-costal'], h=900, margem=.26, fonte=16,
                rotulos=[('transverso-do-abdome|E', 'Transverso do abdome'), ('reto-do-abdome|D', 'Reto do abdome'), ('piramidal|D', 'Piramidal'), ('diafragma', 'Diafragma')],
                legenda=legenda, link='atlas-transverso-do-abdome', **kw)
FIG['dg-parede'] = [
    parede('parede-1', 'Parede anterolateral do abdome: à direita do paciente, o oblíquo externo; à esquerda, retirado o externo, o oblíquo interno; reto do abdome e linha alba no meio', secao=3),
    parede2('parede-2', 'Camada profunda: transverso do abdome (fibras horizontais) e, à direita, o reto do abdome com o piramidal na base', secao=3, pos='inicio'),
]
FIG['musculos-tronco'] = [
    dict(nome='diafragma', sys=['esq', 'mus', 'car', 'dig'], ids=['diafragma'], viz=['costelas', 'cartilagem-costal', 'esterno', 'vertebras-toracicas', 'vertebras-lombares', 'aorta', 'esofago', 'veia-cava-inferior', 'psoas-maior', 'quadrado-do-lombo'], isolar=True, vista=[0, -.55, .84], cor='#c9675e',
         transp=['costelas', 'cartilagem-costal'], enquadrar=['diafragma'], h=820, margem=.27, fonte=16,
         rotulos=[('acid:forame-veia-cava', 'Forame da veia cava (T8)'), ('acid:hiato-esofagico', 'Hiato esofágico (T10)'), ('aorta', 'Aorta (hiato aórtico, T12)'), ('veia-cava-inferior', 'Veia cava inferior'), ('esofago', 'Esôfago'), ('psoas-maior|D', 'Psoas maior'), ('quadrado-do-lombo|D', 'Quadrado do lombo')],
         legenda='Diafragma visto de baixo e da frente (vísceras retiradas): as três grandes aberturas e os músculos da parede posterior abaixo dele', secao=3, pos='inicio', link='atlas-diafragma'),
    parede('parede-1', 'Parede anterolateral do abdome: à direita do paciente, o oblíquo externo; à esquerda, retirado o externo, o oblíquo interno; reto e linha alba no meio', secao=4),
    parede2('parede-2', 'Camada profunda: transverso do abdome e, à direita, o reto do abdome com o piramidal', secao=4, pos='inicio'),
    mus('parede-posterior', [('psoas-maior', 'Psoas maior'), ('iliaco', 'Ilíaco'), ('quadrado-do-lombo', 'Quadrado do lombo'), ('diafragma', 'Diafragma')], 'ant', 'Parede posterior do abdome (vísceras retiradas): psoas maior e ilíaco formando o iliopsoas, quadrado do lombo lateral a eles, e os pilares do diafragma',
        viz=['vertebras-lombares', 'vertebras-toracicas', 'osso-do-quadril', 'sacro', 'costelas', 'femur'], lado=None, transp=['diafragma'], rot=[('psoas-maior|D', 'Psoas maior'), ('iliaco|D', 'Ilíaco'), ('quadrado-do-lombo|D', 'Quadrado do lombo'), ('acid:promontorio-sacro', 'Promontório do sacro')], enquadrar=['psoas-maior', 'quadrado-do-lombo', 'osso-do-quadril'], h=900, secao=6, pos='inicio'),
    mus('dorso-proprios', [('iliocostal', 'Iliocostal'), ('longuissimo', 'Longuíssimo'), ('espinal', 'Espinal'), ('semiespinal', 'Semiespinal'), ('esplenio', 'Esplênio')], 'post', 'Músculos próprios do dorso, vista posterior: o eretor da espinha em três colunas (iliocostal lateral, longuíssimo intermédio, espinal medial) e, no pescoço, esplênio e semiespinal',
        viz=['vertebras-cervicais', 'vertebras-toracicas', 'vertebras-lombares', 'sacro', 'costelas', 'osso-do-quadril', 'occipital', 'parietal', 'temporal'], lado=None, enquadrar=['iliocostal', 'esplenio'], h=1000, secao=7, pos='inicio', link='atlas-longuissimo'),
    mus('suboccipitais', [('reto-posterior-maior-da-cabeca', 'Reto posterior maior da cabeça'), ('reto-posterior-menor-da-cabeca', 'Reto posterior menor da cabeça'), ('obliquo-superior-da-cabeca', 'Oblíquo superior da cabeça'), ('obliquo-inferior-da-cabeca', 'Oblíquo inferior da cabeça')], 'post', 'Músculos suboccipitais, lado direito: o trígono suboccipital fica entre o reto posterior maior e os dois oblíquos',
        viz=['occipital', 'atlas', 'axis', 'vertebras-cervicais', 'temporal', 'parietal', 'mandibula'], foco=dict(k='atlas', r=45), h=700, antes='<h4>Trígono suboccipital</h4>', link='atlas-reto-posterior-maior-da-cabeca'),
    mus('assoalho-pelve', [('levantador-do-anus', 'Levantador do ânus'), ('isquiococcigeo', 'Isquiococcígeo'), ('obturador-interno', 'Obturador interno'), ('piriforme', 'Piriforme')], [0, .85, .5], 'Assoalho da pelve visto de cima: levantador do ânus e isquiococcígeo formam o diafragma da pelve; obturador interno e piriforme nas paredes',
        viz=['osso-do-quadril', 'sacro', 'vertebras-lombares'], lado=None, rot=[('levantador-do-anus|D', 'Levantador do ânus'), ('isquiococcigeo|D', 'Isquiococcígeo'), ('obturador-interno|D', 'Obturador interno'), ('piriforme|D', 'Piriforme'), ('acid:promontorio-sacro', 'Promontório do sacro')], enquadrar=['osso-do-quadril'], h=800, secao=9, pos='inicio', link='atlas-levantador-do-anus'),
]
FIG['topo-tronco'] = [
    FIG['musculos-tronco'][0] | dict(secao=4),
    mus('trigonos-dorso', [('trapezio', 'Trapézio'), ('latissimo-do-dorso', 'Latíssimo do dorso'), ('romboide-maior', 'Romboide maior'), ('obliquo-externo', 'Oblíquo externo'), ('obliquo-interno', 'Oblíquo interno')], 'post', 'Dorso, lado direito: o trígono da ausculta (trapézio, latíssimo do dorso e margem medial da escápula) e o trígono lombar (latíssimo, oblíquo externo e crista ilíaca, com o oblíquo interno no assoalho)',
        rot=[('trapezio', 'Trapézio'), ('latissimo-do-dorso', 'Latíssimo do dorso'), ('romboide-maior', 'Romboide maior'), ('obliquo-externo', 'Oblíquo externo'), ('obliquo-interno', 'Oblíquo interno'), ('acid:crista-iliaca', 'Crista ilíaca')],
        viz=['escapula', 'umero', 'costelas', 'vertebras-toracicas', 'vertebras-lombares', 'osso-do-quadril', 'sacro', 'clavicula'], h=1000, secao=8, pos='inicio'),
    visc('retroperitonio', ['rim', 'ureter', 'suprarrenal'], 'ant', 'Retroperitônio, vista anterior (vísceras intraperitoneais retiradas): rins, suprarrenais, ureteres, aorta e veia cava inferior sobre o psoas maior e o quadrado do lombo',
         [('rim|D', 'Rim direito'), ('suprarrenal|E', 'Suprarrenal'), ('ureter|E', 'Ureter'), ('aorta', 'Aorta'), ('veia-cava-inferior', 'Veia cava inferior'), ('psoas-maior|D', 'Psoas maior'), ('quadrado-do-lombo|E', 'Quadrado do lombo'), ('bexiga', 'Bexiga')],
         viz=['aorta', 'veia-cava-inferior', 'arteria-renal', 'veia-renal', 'iliaca-comum', 'veias-iliacas', 'bexiga', 'psoas-maior', 'quadrado-do-lombo', 'iliaco', 'vertebras-lombares', 'osso-do-quadril', 'sacro', 'costelas'], sys=VS + ['mus'],
         cores={'ureter': '#e9b949'}, enquadrar=['rim', 'bexiga', 'psoas-maior'], h=1000, antes='<h4>Espaços do retroperitônio em volta do rim</h4>', link='atlas-rim'),
]

# ---------- cabeça e pescoço ----------
CORES_CR = {'frontal': '#8fb3c9', 'parietal': '#c9d6a3', 'temporal': '#e8c879', 'occipital': '#d8b4c8', 'esfenoide': '#e3a18f', 'etmoide': '#9fd0c0', 'zigomatico': '#f0b27a', 'maxila': '#b9a3d6', 'nasal': '#bcd4e6', 'lacrimal': '#7fb53c', 'palatino': '#e9b949', 'vomer': '#c77dff', 'mandibula': '#d9cdb4', 'concha-nasal-inferior': '#5fb7c9'}
def cranio(nome, vista, rot, legenda, **kw):
    d = dict(nome=nome, sys=['esq'], ids=CRANIO, viz=['vertebras-cervicais', 'atlas', 'axis', 'hioide'], isolar=True, vista=vista, cores=CORES_CR, rotulos=rot, legenda=legenda, h=820, margem=.27, fonte=16, enquadrar=CRANIO)
    d.update(kw); return d
FIG['cranio'] = [
    cranio('cranio-lat', 'latd', [('frontal', 'Frontal'), ('parietal|D', 'Parietal'), ('temporal|D', 'Temporal'), ('occipital', 'Occipital'), ('esfenoide', 'Esfenoide (asa maior)'), ('zigomatico|D', 'Zigomático'), ('maxila|D', 'Maxila'), ('mandibula', 'Mandíbula'), ('acid:pterio', 'Ptério'), ('acid:processo-mastoide', 'Processo mastoide'), ('acid:meato-acustico-externo', 'Meato acústico externo')],
           'Crânio, vista lateral direita, cada osso numa cor: no ptério se encontram frontal, parietal, temporal e asa maior do esfenoide', secao=2, pos='inicio', link='atlas-temporal'),
    cranio('cranio-ant', 'ant', [('frontal', 'Frontal'), ('nasal|D', 'Nasal'), ('zigomatico|D', 'Zigomático'), ('maxila|D', 'Maxila'), ('mandibula', 'Mandíbula'), ('acid:glabela', 'Glabela'), ('acid:forame-supraorbital', 'Forame supraorbital'), ('acid:forame-infraorbital', 'Forame infraorbital'), ('acid:forame-mentual', 'Forame mentual'), ('concha-nasal-inferior|D', 'Concha nasal inferior'), ('vomer', 'Vômer')],
           'Crânio, vista anterior (norma frontal): os três forames da face (supraorbital, infraorbital e mentual) ficam numa mesma linha vertical', secao=4, pos='inicio', link='atlas-frontal'),
    cranio('base-interna', 'sup', [('acid:lamina-cribriforme', 'Lâmina cribriforme'), ('acid:crista-etmoidal', 'Crista etmoidal (crista galli)'), ('acid:canal-optico', 'Canal óptico'), ('acid:sela-turca', 'Sela turca'), ('acid:fissura-orbital-superior', 'Fissura orbital superior'), ('acid:forame-redondo', 'Forame redondo'), ('acid:forame-oval', 'Forame oval'), ('acid:forame-lacerado', 'Forame lacerado'), ('acid:forame-jugular', 'Forame jugular'), ('acid:canal-hipoglosso', 'Canal do hipoglosso'), ('acid:forame-magno', 'Forame magno'), ('acid:protuberancia-occipital-interna', 'Protuberância occipital interna')],
           'Base do crânio, face interna (calvária retirada por um corte horizontal no Atlas 3D): fossas anterior, média e posterior e seus forames', corte=dict(eixo='y', ref='acid:sela-turca', off=22, manter=-1), margem=.3, fonte=15, h=900, secao=5, pos='inicio', link='atlas-esfenoide'),
    cranio('mandibula', 'latd', [('acid:processo-coronoide-mandibula', 'Processo coronoide'), ('acid:incisura-mandibula', 'Incisura da mandíbula'), ('acid:fovea-pterigoidea', 'Colo do processo condilar'), ('acid:ramo-angulo-mandibula', 'Ângulo da mandíbula'), ('acid:forame-mentual', 'Forame mentual'), ('acid:fossa-mandibular', 'Fossa mandibular (ATM)')],
           'Mandíbula direita, vista lateral, com o temporal: o côndilo se articula na fossa mandibular (ATM)', ids=['mandibula', 'temporal'], viz=[], cores={'mandibula': '#e8dcc4', 'temporal': '#e8c879'}, transp=['temporal'], enquadrar=['mandibula'], lado='D', antes='<h4>Articulação temporomandibular</h4>', link='atlas-mandibula'),
]
MIMICA = [('occipitofrontal', 'Occipitofrontal (ventre frontal)'), ('corrugador-do-supercilio', 'Corrugador do supercílio'), ('procero', 'Prócero'), ('orbicular-do-olho', 'Orbicular do olho'), ('nasal-musculo', 'Nasal'), ('levantador-do-labio-superior', 'Levantador do lábio superior'), ('zigomatico-maior', 'Zigomático maior'), ('zigomatico-menor', 'Zigomático menor'), ('risorio', 'Risório'), ('bucinador', 'Bucinador'), ('orbicular-da-boca', 'Orbicular da boca'), ('abaixador-do-angulo-da-boca', 'Abaixador do ângulo da boca'), ('abaixador-do-labio-inferior', 'Abaixador do lábio inferior'), ('mentual', 'Mentual')]
FIG['musculos-cabeca'] = [
    FIG['dg-boca'][0] | dict(secao=2, pos='inicio'),
    FIG['dg-boca'][1] | dict(antes=None, secao=3, pos='inicio'),
    mus('mimica', MIMICA, 'antlat', 'Músculos da mímica, lado direito: esfíncteres em volta dos olhos e da boca, dilatadores irradiando deles; todos inervados pelo nervo facial (VII)',
        rot=[(k, t) for k, t in MIMICA if k not in ('procero', 'nasal-musculo', 'abaixador-do-labio-inferior')], viz=CRANIO + ['dentes'], enquadrar=['frontal', 'mandibula'], h=900, margem=.3, fonte=15, secao=4, pos='inicio', link='atlas-orbicular-do-olho'),
    mus('pescoco-lat', [('esternocleidomastoideo', 'Esternocleidomastóideo'), ('trapezio', 'Trapézio'), ('escaleno-anterior', 'Escaleno anterior'), ('escaleno-medio', 'Escaleno médio'), ('escaleno-posterior', 'Escaleno posterior'), ('omo-hioideo', 'Omo-hióideo'), ('levantador-da-escapula', 'Levantador da escápula'), ('esplenio', 'Esplênio')], 'latd', 'Pescoço, lado direito, vista lateral (platisma retirado): o ECM divide o pescoço nos trígonos anterior e lateral; no assoalho do lateral, escalenos, levantador da escápula e esplênio',
        viz=CRANIO + ['vertebras-cervicais', 'atlas', 'axis', 'clavicula', 'escapula', 'costelas', 'esterno', 'hioide', 'cartilagem-tireoidea', 'digastrico', 'esterno-hioideo', 'milo-hioideo'], transp=['esternocleidomastoideo'], enquadrar=['esternocleidomastoideo', 'trapezio', 'mandibula'], zoom=1.1, h=880, margem=.3, fonte=15, secao=6, pos='inicio', link='atlas-esternocleidomastoideo'),
    mus('hioideos', [('digastrico', 'Digástrico'), ('milo-hioideo', 'Milo-hióideo'), ('estilo-hioideo', 'Estilo-hióideo'), ('esterno-hioideo', 'Esterno-hióideo'), ('omo-hioideo', 'Omo-hióideo'), ('esternotireoideo', 'Esternotireóideo'), ('tireo-hioideo', 'Tíreo-hióideo')], 'antlat', 'Supra-hióideos (acima do hioide) e infra-hióideos (abaixo), vista anterolateral direita',
        viz=['mandibula', 'hioide', 'cartilagem-tireoidea', 'clavicula', 'esterno', 'temporal', 'vertebras-cervicais', 'maxila', 'zigomatico', 'occipital', 'esfenoide', 'parietal', 'frontal'], foco=dict(k='hioide', r=70), h=880, margem=.3, fonte=15, secao=7, pos='inicio', link='atlas-digastrico'),
]
FIG['topo-cabeca-pescoco'] = [
    mus('trigonos-pescoco', [('esternocleidomastoideo', 'Esternocleidomastóideo'), ('trapezio', 'Trapézio'), ('omo-hioideo', 'Omo-hióideo'), ('digastrico', 'Digástrico')], 'latd', 'Os músculos que desenham os trígonos do pescoço (lado direito): ECM entre o anterior e o lateral; omo-hióideo divide o lateral (occipital e omoclavicular) e, com o digástrico, o anterior',
        viz=CRANIO + ['vertebras-cervicais', 'clavicula', 'escapula', 'esterno', 'hioide', 'cartilagem-tireoidea', 'costelas'], enquadrar=['esternocleidomastoideo', 'trapezio', 'mandibula'], zoom=1.1, h=860, margem=.3, fonte=15, secao=2, pos='inicio', link='atlas-omo-hioideo'),
    FIG['dg-boca'][1] | dict(antes=None, secao=6, pos='inicio'),
    cranio('pterio', 'latd', [('acid:pterio', 'Ptério'), ('frontal', 'Frontal'), ('parietal|D', 'Parietal'), ('temporal|D', 'Temporal (escama)'), ('esfenoide', 'Asa maior do esfenoide'), ('acid:arco-zigomatico', 'Arco zigomático')],
           'Ptério, lado direito: o H onde frontal, parietal, temporal e asa maior do esfenoide se encontram; por dentro corre o ramo anterior da artéria meníngea média', foco=dict(k='acid:pterio', r=45), lado='D', antes='<h4>Ptério e artéria meníngea média</h4>', link='atlas-esfenoide'),
]
FIG['sentidos-olho'] = [
    cranio('orbita', 'ant', [('acid:forame-supraorbital', 'Forame supraorbital'), ('acid:canal-optico', 'Canal óptico'), ('acid:fissura-orbital-superior', 'Fissura orbital superior'), ('acid:fissura-orbital-inferior', 'Fissura orbital inferior'), ('acid:fossa-saco-lacrimal', 'Fossa do saco lacrimal'), ('acid:forame-infraorbital', 'Forame infraorbital'), ('acid:fossa-glandula-lacrimal', 'Fossa da glândula lacrimal'), ('frontal', 'Frontal'), ('zigomatico|D', 'Zigomático'), ('maxila|D', 'Maxila'), ('etmoide', 'Etmoide'), ('lacrimal|D', 'Lacrimal')],
           'Órbita direita, vista anterior, ossos em cores: teto do frontal, parede lateral do zigomático e esfenoide, assoalho da maxila, parede medial do etmoide e lacrimal', foco=dict(k='acid:canal-optico', r=40), lado='D', margem=.3, fonte=15, secao=1, pos='inicio', link='atlas-etmoide'),
    dict(nome='vias-opticas', sys=['ner', 'sen'], ids=['bulbo-do-olho', 'nervo-optico', 'quiasma-optico', 'trato-optico', 'metatalamo'], viz=['mesencefalo', 'talamo', 'hipofise', 'lobo-occipital'], isolar=True, vista='inf', h=900, margem=.27, fonte=16,
         cores={'bulbo-do-olho': '#e8dcc4', 'nervo-optico': '#e9b949', 'quiasma-optico': '#f28f3b', 'trato-optico': '#7b5ea7', 'metatalamo': '#3a86c8', 'lobo-occipital': '#c9d6a3'},
         rotulos=[('bulbo-do-olho|D', 'Bulbo do olho'), ('nervo-optico|D', 'Nervo óptico'), ('quiasma-optico', 'Quiasma óptico'), ('trato-optico|D', 'Trato óptico'), ('metatalamo|D', 'Corpo geniculado lateral (metatálamo)'), ('lobo-occipital|D', 'Lobo occipital (córtex visual)'), ('mesencefalo', 'Mesencéfalo')],
         legenda='Via óptica vista de baixo: bulbo do olho, nervo óptico, quiasma (cruzam as fibras das hemirretinas nasais), trato óptico, corpo geniculado lateral e córtex visual no lobo occipital', secao=6, pos='inicio', link='atlas-quiasma-optico'),
]
FIG['sentidos-orelha'] = [
    cranio('orelha-externa', 'latd', [('orelha', 'Orelha externa'), ('acid:meato-acustico-externo', 'Meato acústico externo'), ('acid:processo-mastoide', 'Processo mastoide'), ('acid:processo-estiloide-temporal', 'Processo estiloide'), ('acid:fossa-mandibular', 'Fossa mandibular'), ('temporal|D', 'Temporal')],
           'Orelha externa sobre o temporal (lado direito, com a orelha translúcida): o meato acústico externo leva à membrana timpânica; atrás, o processo mastoide', ids=['orelha', 'temporal'], viz=CRANIO, sys=['esq', 'ner', 'sen'], transp=['orelha'], cores={'temporal': '#e8c879'}, foco=dict(k='acid:meato-acustico-externo', r=50), lado='D', secao=1, pos='inicio', link='atlas-orelha'),
]

# ---------- neuro ----------
LOBO_ROT = [('giro-frontal-medio|D', 'Lobo frontal'), ('lobulo-parietal-superior|D', 'Lobo parietal'), ('giro-temporal-medio|D', 'Lobo temporal'), ('lobo-occipital|D', 'Lobo occipital'), ('cerebelo|D', 'Cerebelo'), ('ponte', 'Ponte'), ('bulbo', 'Bulbo')]
GIRO_ROT = [('giro-pre-central|D', 'Giro pré-central'), ('giro-pos-central|D', 'Giro pós-central'), ('giro-frontal-superior|D', 'Giro frontal superior'), ('giro-frontal-medio|D', 'Giro frontal médio'), ('giro-frontal-inferior|D', 'Giro frontal inferior'), ('giro-supramarginal|D', 'Giro supramarginal'), ('giro-angular|D', 'Giro angular'), ('giro-temporal-superior|D', 'Giro temporal superior'), ('giro-temporal-medio|D', 'Giro temporal médio'), ('giro-temporal-inferior|D', 'Giro temporal inferior'), ('lobulo-parietal-superior|D', 'Lóbulo parietal superior')]
def neuro(nome, rota, acoes, vista, rot, legenda, **kw):
    d = dict(nome=nome, rota=rota, acoes=acoes, manterCores=True, vista=vista, rotulos=rot, legenda=legenda, h=760, margem=.25, fonte=16)
    d.update(kw); return d
MEDIAL_ROT = [('corpo-caloso|D', 'Corpo caloso'), ('giro-do-cingulo|D', 'Giro do cíngulo'), ('talamo|D', 'Tálamo'), ('fornice|D', 'Fórnice'), ('septo-pelucido|D', 'Septo pelúcido'), ('hipotalamo|D', 'Hipotálamo'), ('mesencefalo|D', 'Mesencéfalo'), ('ponte|D', 'Ponte'), ('bulbo|D', 'Bulbo'), ('cerebelo|D', 'Cerebelo'), ('lobo-occipital|D', 'Lobo occipital'), ('giro-frontal-superior|D', 'Giro frontal superior')]
NUCLEOS = [('nucleo-caudado', 'Núcleo caudado'), ('putame', 'Putame'), ('globo-palido', 'Globo pálido'), ('talamo', 'Tálamo'), ('corpo-amigdaloide', 'Corpo amigdaloide'), ('hipocampo', 'Hipocampo'), ('ventriculos', 'Ventrículos laterais')]
FIG['diencefalo-telencefalo'] = [
    neuro('lobos', 'atlas-encefalo', ['.nseg[data-g=cor] [data-v=lobos]', '.nseg[data-g=hemi] [data-v=D]'], 'latd', LOBO_ROT, 'Hemisfério direito, face lateral, colorido por lobos; as linhas azuis são os sulcos (central e lateral separam os lobos frontal, parietal e temporal)', secao=5, pos='inicio', link='atlas-encefalo'),
    neuro('giros-lateral', 'atlas-encefalo', ['.nseg[data-g=cor] [data-v=giros]', '.nseg[data-g=hemi] [data-v=D]'], 'latd', GIRO_ROT, 'Giros da face lateral do hemisfério direito (cada giro numa cor; sulcos em azul)', margem=.27, antes='<h3>Giros e sulcos por face</h3>', link='atlas-giro-pre-central'),
    neuro('face-medial', 'atlas-corte:mediano', [], 'late', MEDIAL_ROT, 'Corte sagital mediano (metade direita vista de dentro): corpo caloso, giro do cíngulo, tálamo e hipotálamo, tronco encefálico e cerebelo', margem=.27, link='atlas-corte:mediano', antes='<h3>Giros e sulcos por face</h3>'),
    dict(nome='nucleos-base', sys=['ner'], ids=[k for k, t in NUCLEOS], isolar=True, lado='D', vista='latd', cores={'nucleo-caudado': '#3a86c8', 'putame': '#e05a6a', 'globo-palido': '#f28f3b', 'talamo': '#7fb53c', 'corpo-amigdaloide': '#7b5ea7', 'hipocampo': '#e9b949', 'ventriculos': '#9fd0c0'},
         rotulos=NUCLEOS, h=720, margem=.25, fonte=16, legenda='Núcleos da base e vizinhos, hemisfério direito, vista lateral: o caudado acompanha o ventrículo lateral em C; o putame (lateral) e o globo pálido (medial) formam o núcleo lentiforme; tálamo medial a eles', secao=7, pos='inicio', link='atlas-putame'),
    neuro('corte-horizontal', 'atlas-corte:horizontal-base', [], None, [('nucleo-caudado|D', 'Cabeça do núcleo caudado'), ('putame|D', 'Putame'), ('globo-palido|D', 'Globo pálido'), ('talamo|D', 'Tálamo'), ('capsula-interna|D', 'Cápsula interna'), ('insula|D', 'Ínsula'), ('corpo-caloso|D', 'Corpo caloso'), ('ventriculos', 'Ventrículo lateral')],
          'Corte horizontal pelos núcleos da base (Atlas 3D): a cápsula interna entre o caudado e o tálamo (medial) e o lentiforme (lateral)', margem=.27, secao=8, pos='inicio', link='atlas-corte:horizontal-base'),
]
FIG['sn-organizacao'] = [
    neuro('divisoes', 'atlas-corte:mediano', [], 'late', [('giro-frontal-superior|D', 'Telencéfalo (hemisfério)'), ('talamo|D', 'Diencéfalo: tálamo'), ('hipotalamo|D', 'Diencéfalo: hipotálamo'), ('mesencefalo|D', 'Mesencéfalo'), ('ponte|D', 'Ponte'), ('bulbo|D', 'Bulbo'), ('cerebelo|D', 'Cerebelo')],
          'Divisões do encéfalo no corte sagital mediano: telencéfalo, diencéfalo (tálamo e hipotálamo), tronco encefálico (mesencéfalo, ponte e bulbo) e cerebelo', margem=.27, antes='<h4>Divisões do encéfalo (adulto)</h4>', link='atlas-corte:mediano'),
    dict(nome='ventriculos', sys=['ner'], ids=['ventriculos', 'plexo-corioide'], viz=['substancia-branca', 'cerebelo', 'ponte', 'bulbo', 'mesencefalo', 'talamo'], isolar=True, vista='latd', cores={'ventriculos': '#3a86c8', 'plexo-corioide': '#e05a6a'}, transp=['substancia-branca', 'cerebelo', 'ponte', 'bulbo', 'mesencefalo', 'talamo'],
         rotulos=[('ventriculos', 'Sistema ventricular'), ('plexo-corioide', 'Plexo corioide')], h=720, margem=.22, fonte=16, legenda='Cavidades do encéfalo (derivadas da luz do tubo neural) vistas por transparência, lado direito: ventrículos laterais, III ventrículo, aqueduto e IV ventrículo, com o plexo corioide', secao=5, pos='inicio', link='atlas-ventriculos'),
]
FIG['meninges-vasc'] = [FIG['sn-organizacao'][1] | dict(secao=None, antes='<h4>Sistema ventricular</h4>')]
FIG['tronco-cerebelo'] = [
    neuro('tronco-ant', 'atlas-tronco:ant', [], None, [], 'Tronco encefálico, vista anterior, com as raízes dos nervos cranianos II a XII (geometria das raízes desenhada para o Corpus sobre as malhas BodyParts3D)', rotulosApp=True, margem=0, h=900, secao=5, pos='inicio', link='atlas-tronco:ant'),
    neuro('tronco-post', 'atlas-tronco:post', [], None, [], 'Tronco encefálico, vista posterior, cerebelo retirado: assoalho do IV ventrículo (fossa romboide) e colículos', rotulosApp=True, margem=0, h=900, secao=6, pos='inicio', link='atlas-tronco:post'),
    neuro('cerebelo-sup', 'atlas-tronco:csup', [], None, [], 'Cerebelo, face superior: verme e hemisférios; a fissura prima separa os lobos anterior e posterior', rotulosApp=True, margem=0, h=760, secao=8, pos='inicio', link='atlas-tronco:csup'),
]
FIG['snp'] = [
    FIG['musculos-ms'][8] | dict(nome='territorios-ms-ant', antes=None, secao=5, pos='inicio'),
    FIG['nervos-mi'][0] | dict(nome='territorios-mi-ant', secao=6, pos='inicio'),
]
FIG['seccional'] = [
    dict(nome='corte-t8', sys=VS + ['mus'], ids=[], isolar=False, vista=[0, -1, .001], corte=dict(eixo='y', ref='coracao', off=-15, manter=1), foco=dict(k='coracao', r=150), h=820, margem=.27, fonte=15,
         rotulos=[('coracao', 'Coração'), ('pulmao|Lobo inferior do pulmão|D', 'Pulmão direito'), ('pulmao|Lobo inferior do pulmão|E', 'Pulmão esquerdo'), ('aorta', 'Aorta descendente'), ('esofago', 'Esôfago'), ('vertebras-toracicas', 'Vértebra torácica'), ('esterno', 'Esterno'), ('latissimo-do-dorso|D', 'Latíssimo do dorso'), ('peitoral-maior|E', 'Peitoral maior')],
         legenda='Corte horizontal do tórax no Atlas 3D, visto de baixo como na tomografia (direita do paciente à esquerda da imagem)', secao=4, pos='inicio', link='atlas-coracao'),
    dict(nome='corte-l1', sys=VS + ['mus'], ids=[], isolar=False, vista=[0, -1, .001], corte=dict(eixo='y', ref='pancreas', off=0, manter=1), foco=dict(k='pancreas', r=160), h=820, margem=.27, fonte=15,
         rotulos=[('figado', 'Fígado'), ('estomago', 'Estômago'), ('pancreas|Pâncreas', 'Pâncreas'), ('rim|D', 'Rim direito'), ('rim|E', 'Rim esquerdo'), ('aorta', 'Aorta'), ('veia-cava-inferior', 'Veia cava inferior'), ('baco', 'Baço'), ('vertebras-lombares', 'Vértebra'), ('psoas-maior|D', 'Psoas maior'), ('reto-do-abdome|E', 'Reto do abdome')],
         legenda='Corte horizontal do abdome superior pelo pâncreas no Atlas 3D, visto de baixo (convenção radiológica)', secao=5, pos='inicio', link='atlas-pancreas'),
]
