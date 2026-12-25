// A peça que acompanha a leitura: o que acende na abertura do módulo ("_") e em cada seção (chave = começo do título).
// Só entra o que é certo: seção sem peça própria deixa a faixa limpa.
//   'clavicula'  → render do Atlas com a estrutura em coral (cartão cva: de data/cadaver.json)
//   'm.ms-braco' ou 'o.mi' → o corpo (js/corpo.js) com esse grupo aceso; '+' junta grupos
export const PECAS = {
  'esqueleto-geral': { _: 'o.ms+mi+tr+cr', 'Divisão': 'o.tr+cr', 'Anatomia de um osso longo': 'femur' },
  'ossos-ms': { _: 'o.ms', 'Visão geral': 'o.ms', 'Clavícula': 'clavicula', 'Escápula': 'escapula', 'Úmero': 'umero', 'Rádio e ulna': 'radio', 'Esqueleto da mão': 'escafoide' },
  'ossos-mi': { _: 'o.mi', 'Visão geral': 'o.mi', 'Osso do quadril': 'osso-do-quadril', 'Fêmur': 'femur', 'Patela': 'patela', 'Tíbia e fíbula': 'tibia', 'Ossos do pé': 'talus' },
  'coluna-torax': { _: 'o.tr', 'Visão geral': 'o.tr', 'Vértebra típica': 'vertebra-l3', 'Características regionais': 'atlas-c1', 'Sacro': 'sacro', 'Tórax ósseo': 'corpo-do-esterno' },
  cranio: { _: 'osso-temporal', 'Ossos do neurocrânio': 'osso-frontal', 'Ossos do viscerocrânio': 'mandibula', 'Base interna': 'osso-esfenoide', 'Cavidade nasal': 'concha-nasal-inferior' },
  articulacoes: { _: 'patela', 'Membro superior': 'o.ms', 'Membro inferior': 'o.mi', 'Coluna': 'o.tr' },
  'musculos-ms': { _: 'm.ms', 'Visão geral': 'm.ms', 'Cíngulo': 'm.ms-dorso', 'Ombro': 'm.ms-escapular', 'Braço': 'm.ms-braco', 'Antebraço anterior': 'm.ms-ant-flex', 'Antebraço posterior': 'm.ms-post-ext', 'Mão': 'abdutor-curto-do-polegar' },
  'musculos-mi': { _: 'm.mi', 'Visão geral': 'm.mi', 'Região glútea': 'm.mi-glutea', 'Coxa anterior': 'm.mi-ant-coxa', 'Coxa medial': 'm.mi-med-coxa', 'Coxa posterior': 'm.mi-post-coxa', 'Perna': 'm.mi-ant-perna+mi-lat-perna+mi-post-perna', 'Pé': 'flexor-curto-dos-dedos' },
  'musculos-tronco': { _: 'm.tr', 'Visão geral': 'm.tr', 'Parede torácica': 'intercostais-externos', 'Diafragma': 'diafragma', 'Parede abdominal': 'm.tr-abdome', 'Canal inguinal': 'ligamento-inguinal', 'Parede posterior': 'quadrado-do-lombo', 'Dorso': 'm.tr-dorso', 'Suboccipitais': 'obliquo-inferior-da-cabeca', 'Assoalho da pelve': 'puborretal' },
  'musculos-cabeca': { _: 'masseter-parte-superficial', 'Músculos da mastigação': 'masseter-parte-superficial', 'Fossas temporal': 'temporal-musculo', 'Músculos da mímica': 'zigomatico-maior', 'Músculos do pescoço': 'esternocleidomastoideo', 'Supra': 'omo-hioideo' },
  'sn-organizacao': { 'Cavidades': 'ventriculo-lateral' },
  'nervos-mi': { _: 'm.mi', 'Região glútea': 'm.mi-glutea' },
  'meninges-vasc': { 'Líquor': 'ventriculo-lateral' },
  'tronco-cerebelo': { _: 'ponte', 'Bulbo': 'bulbo-medula-oblonga', 'Ponte': 'ponte', 'Mesencéfalo': 'mesencefalo', 'IV ventrículo': 'quarto-ventriculo', 'Cerebelo': 'cerebelo' },
  'diencefalo-telencefalo': { _: 'talamo', 'Visão geral': 'terceiro-ventriculo', 'Tálamo': 'talamo', 'Hipotálamo': 'hipotalamo', 'Epitálamo': 'glandula-pineal', 'Telencéfalo': 'giro-pre-central', 'Núcleos da base': 'putame', 'Substância branca': 'capsula-interna', 'Ventrículos laterais': 'ventriculo-lateral', 'Sistema límbico': 'hipocampo' },
  'gu-urinario': { _: 'rim', 'Rins': 'rim', 'Forma externa': 'rim', 'Estrutura interna': 'rim', 'Vascularização renal': 'arteria-renal', 'Ureteres': 'ureter', 'Bexiga': 'bexiga-urinaria', 'Micção': 'bexiga-urinaria', 'Uretra': 'uretra-masculina' },
  'gu-masc': { _: 'prostata', 'Testículo': 'testiculo', 'Epidídimo': 'epididimo', 'Ducto deferente': 'ducto-deferente', 'Vesículas seminais': 'glandula-seminal', 'Próstata': 'prostata', 'Uretra': 'uretra-masculina', 'Pênis': 'corpo-cavernoso-do-penis' },
  'cardio-coracao': { _: 'coracao-parede', 'Posição': 'coracao-parede', 'Forma externa': 'coracao-parede', 'Artérias coronárias': 'arteria-coronaria-direita', 'Veias do coração': 'seio-coronario' },
  'cardio-vasos': { _: 'arco-da-aorta', 'Aorta ascendente': 'arco-da-aorta', 'Parte torácica': 'parte-descendente-da-aorta', 'Parte abdominal': 'parte-descendente-da-aorta', 'Tronco celíaco': 'tronco-celiaco', 'Artérias ilíacas': 'arteria-iliaca-comum', 'Veias braquiocefálicas': 'veia-cava-superior' },
  respiratorio: { _: 'arvore-bronquial', 'Visão geral': 'arvore-bronquial', 'Nariz': 'cartilagens-do-nariz', 'Laringe': 'cartilagem-tireoidea', 'Traqueia': 'traqueia', 'Pulmões': 'lobo-superior-do-pulmao', 'Mecânica': 'diafragma' },
  'digestorio-tubo': { _: 'estomago', 'Esôfago': 'esofago', 'Estômago': 'estomago', 'Duodeno': 'duodeno', 'Jejuno': 'jejuno', 'Intestino grosso': 'colo', 'Reto': 'reto', 'Irrigação': 'tronco-celiaco' },
  'digestorio-anexos': { _: 'figado', 'Fígado': 'figado', 'Vesícula': 'vesicula-biliar', 'Pâncreas': 'pancreas', 'Baço': 'baco' },
  'dg-parede': { _: 'm.tr-abdome', 'Parede anterolateral': 'obliquo-externo-do-abdome', 'Músculos': 'reto-do-abdome', 'Região inguinal': 'ligamento-inguinal', 'Hérnias': 'ligamento-inguinal', 'Parede posterior': 'quadrado-do-lombo' },
  'dg-boca': { _: 'mandibula', 'Dentes': 'masseter-parte-superficial' },
  'dg-embrio': { _: 'estomago' },
  endocrino: { _: 'glandula-suprarrenal', 'Hipófise': 'hipofise', 'Glândula pineal': 'glandula-pineal', 'Suprarrenais': 'glandula-suprarrenal', 'Pâncreas': 'pancreas' },
  linfatico: { _: 'baco', 'Timo': 'timo', 'Baço': 'baco' },
  'sentidos-olho': { _: 'bulbo-do-olho', 'Bulbo do olho': 'bulbo-do-olho', 'Vias ópticas': 'quiasma-optico' },
  'sentidos-orelha': { _: 'orelha-externa', 'Orelha externa': 'orelha-externa' },
  'topo-cabeca-pescoco': { _: 'esternocleidomastoideo', 'Trígono anterior': 'omo-hioideo', 'Trígono lateral': 'esternocleidomastoideo', 'Fossas temporal': 'temporal-musculo' },
  'topo-membros': { _: 'm.ms+mi', 'Região escapular': 'm.ms-escapular', 'Braço': 'm.ms-braco', 'Antebraço': 'm.ms-ant-flex', 'Região glútea': 'm.mi-glutea', 'Coxa': 'm.mi-ant-coxa', 'Fossa poplítea': 'popliteo' },
  'topo-tronco': { _: 'm.tr', 'Parede torácica': 'intercostais-externos', 'Diafragma': 'diafragma', 'Parede abdominal': 'm.tr-abdome', 'Canal inguinal': 'ligamento-inguinal', 'Dorso': 'm.tr-dorso' }
};
// parte do corpo que cada módulo de músculos e ossos acende no índice
export const CORPO = { 'ossos-ms': 'ms', 'ossos-mi': 'mi', 'coluna-torax': 'tr', cranio: 'cr', 'musculos-ms': 'ms', 'musculos-mi': 'mi', 'musculos-tronco': 'tr', 'musculos-cabeca': 'cb+pc' };
export const pecaDaSecao = (mod, titulo) => { const P = PECAS[mod] || {}; const k = Object.keys(P).filter(x => x !== '_' && titulo.startsWith(x)).sort((a, b) => b.length - a.length)[0]; return k ? P[k] : ''; };
