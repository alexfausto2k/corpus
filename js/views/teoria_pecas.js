// A peça que acompanha a leitura: o que acende na abertura do módulo ("_") e em cada seção (chave = começo do título; mudou o título, confira a chave).
// Só entra o que é certo. Seção sem entrada fica com a cena "_"; módulo sem "_" deixa a faixa limpa.
//   'm.ms-braco' ou 'o.ms' → o corpo com esse grupo aceso, em 3D (js/giro.js) e na imagem (js/corpo.js); '+' junta grupos
//   'hipofise'             → só a imagem: o 3D não tem essa estrutura. É o cartão cva: de data/cadaver.json
//   osso(…), musc(…), visc(…), neuro(…), org(…), ficha(…) → 3D; o último argumento (q) é a imagem de quem não tem 3D
// Enquadramento: região ('ms', 'tr', 'cr'), 'eu' (a própria peça), [y de baixo, y de cima, meia largura] em mm, ou null (tudo o que aparece).
// vista(cena, graus): de que lado mostrar o que não se vê bem de frente (180 = costas), e 0 para as regiões do corpo, que se mostram de frente.
const de = (id, ve, k, alt, q) => ({ c: [id, ve, k, alt], q: q || [k].flat()[0] });
const osso = (k, alt = 'eu', q) => de('o', null, k, alt, q), musc = (k, alt, q) => de('m', null, k, alt, q), visc = (ve, k, alt = null, q) => de('v', ve, k, alt, q), neuro = (ve, k, q) => de('n', ve, k, null, q);
const vista = (x, g) => ({ ...x, c: [...x.c, g] }), org = (f, q) => ({ f, q }), ficha = (r, q) => ({ r, q });
// conjuntos de peças (chaves de data/giro.json)
const MS = ['clavicula', 'escapula', 'umero', 'radio', 'ulna', 'carpo', 'metacarpais', 'falanges-mao'], PE = ['calcaneo', 'talus', 'tarso', 'metatarsais', 'falanges-pe'], MI = ['osso-do-quadril', 'femur', 'patela', 'tibia', 'fibula', ...PE];
const VERT = ['vertebras-cervicais', 'vertebras-toracicas', 'vertebras-lombares'], VERTS = ['atlas', 'axis', ...VERT], TORAX = ['costelas', 'esterno', 'cartilagem-costal'];
const NEUROC = ['frontal', 'parietal', 'occipital', 'temporal', 'esfenoide', 'etmoide'], FACE = ['mandibula', 'maxila', 'zigomatico', 'nasal', 'lacrimal', 'palatino', 'vomer', 'concha-nasal-inferior'];
const TRONCO = ['bulbo', 'ponte', 'mesencefalo'], COR = ['coracao', 'aorta', 'arterias-coronarias', 'veia-cava-superior', 'veias-cardiacas'], VASOS = ['coracao', 'aorta', 'iliaca-comum', 'arteria-renal', 'rim', 'veia-cava-superior', 'veia-cava-inferior'];
const URI = ['rim', 'ureter', 'bexiga', 'aorta', 'iliaca-comum', 'arteria-renal', 'veia-cava-inferior', 'veia-renal', 'suprarrenal'], GEN = ['prostata', 'bexiga', 'glandula-seminal', 'ducto-deferente', 'testiculo', 'epididimo', 'penis', 'uretra'];
const AR = ['traqueia', 'bronquios', 'pulmao', 'cartilagem-tireoidea'], VENTRE = ['esofago', 'estomago', 'figado', 'duodeno', 'pancreas', 'colo', 'vesicula-biliar', 'baco'];
// cenas que se repetem
const COLUNA = [770, 1560, 300], RINS = visc(URI, 'rim', [930, 1200]), BEXIGA = visc(URI, 'bexiga', [760, 960], 'bexiga-urinaria'), CORACAO = visc(COR, 'coracao', [1130, 1300], 'coracao-parede'), ARCO = ficha('vi:aorta-ascendente-arco', 'arco-da-aorta'), PANCREAS = visc(['estomago', 'baco', 'pancreas', 'duodeno'], 'pancreas');
const DIAFRAGMA = osso('diafragma', [930, 1330, 200]), INGUINAL = osso('ligamento-inguinal'), VENTRICULO = 'ventriculo-lateral', MASTIG = q => ({ m: 'cb-mastig', q }), ECOM = org('topografica', 'esternocleidomastoideo');

const P = {
  'esqueleto-geral': { _: 'o.ms+mi+tr+cr', 'Divisão': vista(osso([...VERTS, ...TORAX, 'sacro', ...NEUROC, ...FACE, 'hioide'], [-5, 1642, 400], 'o.tr+cr'), 0), 'Anatomia de um osso longo': osso('femur') },
  'ossos-ms': { _: vista(osso(MS, 'ms', 'o.ms'), 0), 'Clavícula': osso('clavicula'), 'Escápula': vista(osso('escapula'), 135), 'Úmero': osso('umero'), 'Rádio e ulna': osso(['radio', 'ulna']), 'Esqueleto da mão': osso(['carpo', 'metacarpais', 'falanges-mao'], 'eu', 'escafoide') },
  'ossos-mi': { _: vista(osso(MI, [-5, 1000, 240], 'o.mi'), 0), 'Osso do quadril': osso('osso-do-quadril'), 'Fêmur': osso('femur'), 'Patela': osso('patela'), 'Tíbia e fíbula': osso(['tibia', 'fibula']), 'Ossos do pé': osso(PE, 'eu', 'talus') },
  'coluna-torax': { _: vista(osso([...VERTS, ...TORAX, 'sacro'], 'tr', 'o.tr'), 0), 'Visão geral': osso([...VERTS, 'sacro'], COLUNA, 'o.tr'), 'Vértebra típica': osso([...VERT, 'disco-intervertebral'], COLUNA, 'vertebra-l3'), 'Características regionais': osso(VERTS, COLUNA, 'atlas-c1'), 'Sacro': vista(osso('sacro'), 180), 'Tórax ósseo': osso(TORAX, [950, 1420, 200], 'corpo-do-esterno') },
  cranio: { _: vista(osso([...NEUROC, ...FACE], 'cr', 'osso-temporal'), 0), 'Ossos do neurocrânio': osso(NEUROC, 'cr', 'osso-frontal'), 'Ossos do viscerocrânio': osso(FACE, 'cr'), 'Base interna': 'osso-esfenoide', 'Cavidade nasal': 'concha-nasal-inferior' },
  articulacoes: { _: org('articular', 'patela'), 'Membro superior': 'o.ms', 'Membro inferior': 'o.mi', 'Coluna': 'o.tr' },
  'musculos-ms': { _: 'm.ms', 'Cíngulo': 'm.ms-dorso+ms-peitoral', 'Ombro': 'm.ms-escapular', 'Braço': 'm.ms-braco', 'Antebraço anterior': 'm.ms-ant-flex', 'Antebraço posterior': 'm.ms-post-ext', 'Mão': 'm.ms-mao' },
  'musculos-mi': { _: 'm.mi', 'Região glútea': 'm.mi-glutea', 'Coxa anterior': 'm.mi-ant-coxa', 'Coxa medial': 'm.mi-med-coxa', 'Coxa posterior': 'm.mi-post-coxa', 'Perna': 'm.mi-ant-perna+mi-lat-perna+mi-post-perna', 'Pé': 'm.mi-pe' },
  'musculos-tronco': { _: 'm.tr', 'Parede torácica': 'intercostais-externos', 'Diafragma': DIAFRAGMA, 'Parede abdominal': 'm.tr-abdome', 'Canal inguinal': INGUINAL, 'Parede posterior': 'quadrado-do-lombo', 'Dorso': 'm.tr-dorso+ms-dorso', 'Suboccipitais': 'obliquo-inferior-da-cabeca', 'Assoalho da pelve': vista(osso('levantador-do-anus', 'eu', 'puborretal'), 135) },
  'musculos-cabeca': { _: { m: ['cb', 'pc'], q: 'masseter-parte-superficial' }, 'Músculos da mastigação': MASTIG('masseter-parte-superficial'), 'Fossas temporal': MASTIG('temporal-musculo'), 'Músculos da mímica': { m: 'cb-mimica', q: 'zigomatico-maior' }, 'Músculos do pescoço': { m: 'pc-pescoco', q: 'esternocleidomastoideo' }, 'Supra': { m: 'pc-hioideos', q: 'omo-hioideo' } },
  'sn-organizacao': { 'Cavidades': VENTRICULO },
  'nervos-mi': { _: 'm.mi', 'Região glútea': 'm.mi-glutea' },
  'meninges-vasc': { 'Líquor': VENTRICULO },
  'tronco-cerebelo': { _: neuro([...TRONCO, 'cerebelo'], [...TRONCO, 'cerebelo'], 'ponte'), 'Bulbo': ficha('n:bulbo', 'bulbo-medula-oblonga'), 'Ponte': ficha('n:ponte', 'ponte'), 'Mesencéfalo': vista(neuro(TRONCO, 'mesencefalo'), 270), 'IV ventrículo': 'quarto-ventriculo', 'Cerebelo': ficha('n:cerebelo', 'cerebelo') },
  'diencefalo-telencefalo': { _: 'talamo', 'Visão geral': 'terceiro-ventriculo', 'Hipotálamo': 'hipotalamo', 'Epitálamo': 'glandula-pineal', 'Telencéfalo': org('neuroanatomia', 'giro-pre-central'), 'Núcleos da base': 'putame', 'Substância branca': 'capsula-interna', 'Ventrículos laterais': VENTRICULO, 'Sistema límbico': 'hipocampo' },
  'gu-urinario': { _: org('urinario', 'rim'), 'Rins': RINS, 'Forma externa': RINS, 'Estrutura interna': 'rim', 'Vascularização renal': visc(URI, ['arteria-renal', 'veia-renal'], [930, 1200]), 'Ureteres': visc(URI, 'ureter', [800, 1150]), 'Bexiga': BEXIGA, 'Micção': BEXIGA, 'Uretra': 'uretra-masculina' },
  'gu-masc': { _: org('genital-masc', 'prostata'), 'Testículo': visc(GEN, 'testiculo', [680, 790]), 'Epidídimo': visc(GEN, 'epididimo', [680, 790]), 'Ducto deferente': visc(GEN, 'ducto-deferente'), 'Vesículas seminais': vista(visc(GEN, 'glandula-seminal'), 180), 'Próstata': vista(visc(GEN, 'prostata'), 180), 'Uretra': 'uretra-masculina', 'Pênis': visc(GEN, 'penis', null, 'corpo-cavernoso-do-penis') },
  'cardio-coracao': { _: CORACAO, 'Posição': visc([...COR, 'pulmao'], 'coracao', [1100, 1330], 'coracao-parede'), 'Artérias coronárias': org('cardiovascular', 'arteria-coronaria-direita'), 'Veias do coração': vista(visc(COR, 'veias-cardiacas', [1130, 1300], 'seio-coronario'), 135) },
  'cardio-vasos': { _: ARCO, 'Parte torácica': vista(visc(VASOS, 'aorta', [1080, 1340], 'parte-descendente-da-aorta'), 180), 'Parte abdominal': visc(VASOS, 'aorta', [930, 1200], 'parte-descendente-da-aorta'), 'Tronco celíaco': 'tronco-celiaco', 'Artérias ilíacas': visc(VASOS, 'iliaca-comum', [840, 1080], 'arteria-iliaca-comum'), 'Veias braquiocefálicas': visc(VASOS, ['veia-cava-superior', 'veia-cava-inferior'], [930, 1340]) },
  respiratorio: { _: org('respiratorio', 'arvore-bronquial'), 'Visão geral': visc(AR, ['traqueia', 'bronquios', 'cartilagem-tireoidea'], null, 'arvore-bronquial'), 'Nariz': 'cartilagens-do-nariz', 'Laringe': visc(AR, 'cartilagem-tireoidea', [1220, 1460]), 'Traqueia': ficha('vi:traqueia', 'traqueia'), 'Pulmões': ficha('vi:pulmao-direito', 'lobo-superior-do-pulmao'), 'Mecânica': DIAFRAGMA },
  'digestorio-tubo': { _: org('digestorio', 'estomago'), 'Esôfago': vista(visc(VENTRE, 'esofago', [1050, 1416]), 180), 'Duodeno': visc(['estomago', 'duodeno', 'pancreas', 'vesicula-biliar'], 'duodeno'), 'Jejuno': 'jejuno', 'Intestino grosso': visc(VENTRE, 'colo', [840, 1290]), 'Reto': 'reto', 'Irrigação': 'tronco-celiaco' },
  'digestorio-anexos': { _: ficha('vi:figado', 'figado'), 'Vesícula': visc(['vesicula-biliar', 'duodeno', 'pancreas', 'estomago'], 'vesicula-biliar'), 'Pâncreas': PANCREAS, 'Baço': org('linfatico', 'baco') },
  'dg-parede': { _: 'm.tr-abdome', 'Parede anterolateral': musc('obliquo-externo', [741, 1288, 170], 'obliquo-externo-do-abdome'), 'Músculos': 'reto-do-abdome', 'Região inguinal': INGUINAL, 'Hérnias': INGUINAL, 'Parede posterior': 'quadrado-do-lombo' },
  'dg-boca': { _: osso('mandibula', 'cr'), 'Dentes': MASTIG('masseter-parte-superficial') },
  'dg-embrio': { _: org('digestorio', 'estomago') },
  endocrino: { _: org('endocrino', 'glandula-suprarrenal'), 'Hipófise': 'hipofise', 'Glândula pineal': 'glandula-pineal', 'Pâncreas': PANCREAS },
  linfatico: { _: org('linfatico', 'baco'), 'Timo': 'timo' },
  'sentidos-olho': { _: org('sentidos', 'bulbo-do-olho'), 'Vias ópticas': 'quiasma-optico' },
  'sentidos-orelha': { _: 'orelha-externa' },
  'topo-cabeca-pescoco': { _: ECOM, 'Trígono anterior': { m: 'pc-hioideos', q: 'omo-hioideo' }, 'Fossas temporal': MASTIG('temporal-musculo') },
  'topo-membros': { _: 'm.ms+mi', 'Região escapular': 'm.ms-escapular', 'Braço': 'm.ms-braco', 'Antebraço': 'm.ms-ant-flex', 'Região glútea': 'm.mi-glutea', 'Coxa': 'm.mi-ant-coxa+mi-med-coxa', 'Fossa poplítea': vista(musc(['biceps-femoral', 'semitendineo', 'semimembranaceo', 'gastrocnemio'], [250, 760, 200], 'popliteo'), 180) },
  'topo-tronco': { _: 'm.tr', 'Parede torácica': 'intercostais-externos', 'Diafragma': DIAFRAGMA, 'Parede abdominal': 'm.tr-abdome', 'Canal inguinal': INGUINAL, 'Dorso': 'm.tr-dorso+ms-dorso' }
};
// texto → cena: 'm.a+b' vira { m: ['a', 'b'], q }; nome solto vira { q }, só imagem
const cena = x => { if (typeof x !== 'string') return x; const g = /^[mo]\./.test(x) && x.slice(2).split('+'); return g ? { [x[0]]: g.length > 1 ? g : g[0], q: x } : { q: x }; };
export const PECAS = Object.fromEntries(Object.entries(P).map(([m, S]) => [m, Object.fromEntries(Object.entries(S).map(([t, x]) => [t, cena(x)]))]));
export const tem3d = c => !!c && !!(c.c || c.m || c.o || c.f || c.r);
// cena da seção; sem entrada própria, a da abertura
export const pecaDaSecao = (mod, titulo) => { const S = PECAS[mod] || {}, k = Object.keys(S).filter(x => x !== '_' && titulo.startsWith(x)).sort((a, b) => b.length - a.length)[0]; return S[k || '_'] || null; };
// no índice: a abertura do módulo; onde ela é só imagem ou não existe, o órgão do sistema. A imagem do índice é sempre o corpo ou a figura do sistema
const NOINDICE = { cranio: { ...PECAS.cranio._, q: 'o.cr' }, 'musculos-cabeca': cena('m.cb+pc'), 'sentidos-orelha': osso('temporal', 'cr') };
export const cenaDoIndice = m => { const a = NOINDICE[m.id] || (PECAS[m.id] || {})._, c = tem3d(a) ? a : { f: m.cat }; return { ...c, q: /^[mo]\./.test(c.q || '') ? c.q : 'f:' + m.cat }; };
