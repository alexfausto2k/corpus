// Corrige a resposta digitada (prova prática): tolera acentos, plural, abreviações (a., v., n., m., lig.), sinônimos de uso
// comum, ordem das palavras e pequenos erros de digitação. Não aceita o oposto (maior/menor, medial/lateral, direita/esquerda,
// artéria/veia...) nem uma palavra que é o nome de outra estrutura (metacarpal/metatarsal, hioglosso/hipoglosso).
// Casos conferidos em oficina/testes/respostas.mjs.
const ABR = { a: 'arteria', aa: 'arteria', v: 'veia', vv: 'veia', n: 'nervo', nn: 'nervo', m: 'musculo', mm: 'musculo', r: 'ramo', rr: 'ramo' };
const CURTAS = { lig: 'ligamento', ligg: 'ligamento', art: 'articulacao', proc: 'processo', tub: 'tuberculo', gl: 'glandula', nc: 'nervo', ams: 'arteria mesenterica superior', ami: 'arteria mesenterica inferior', sup: 'superior', inf: 'inferior', ant: 'anterior', post: 'posterior', lat: 'lateral', med: 'medial', dir: 'direito', esq: 'esquerdo', ext: 'externo', int: 'interno', prof: 'profundo', superf: 'superficial', ecm: 'esternocleidomastoideo', vci: 'veia cava inferior', vcs: 'veia cava superior', vd: 'ventriculo direito', ve: 'ventriculo esquerdo', ad: 'atrio direito', ae: 'atrio esquerdo', iva: 'ramo interventricular anterior', ivp: 'ramo interventricular posterior', ada: 'ramo interventricular anterior', cx: 'ramo circunflexo', foramen: 'forame', abdomen: 'abdome', colon: 'colo', peroneo: 'fibular', peroneiro: 'fibular', peroneal: 'fibular', peronio: 'fibula', cubital: 'ulnar', cubito: 'ulna', rotula: 'patela', omoplata: 'escapula', adrenal: 'suprarrenal', apofise: 'processo', elevador: 'levantador', costureiro: 'sartorio', tiroide: 'tireoide', tiroideo: 'tireoideo', tiroidea: 'tireoidea', nigra: 'negra', espinhal: 'espinal', supraespinhal: 'supraespinal', supraespinhoso: 'supraespinal', supraespinoso: 'supraespinal', infraespinhal: 'infraespinal', infraespinhoso: 'infraespinal', infraespinoso: 'infraespinal',
  primeiro: '1', primeira: '1', segundo: '2', segunda: '2', terceiro: '3', terceira: '3', quarto: '4', quarta: '4', quinto: '5', quinta: '5', sexto: '6', sexta: '6', setimo: '7', setima: '7', oitavo: '8', oitava: '8', nono: '9', nona: '9', decimo: '10', decima: '10',
  rotulas: 'patela', ciatico: 'isquiatico', ciatica: 'isquiatica', humero: 'umero', toro: 'torus', talo: 'talus', astragalo: 'talus', pube: 'pubis', ilium: 'ilio', nucleos: 'nucleo', teres: 'redondo', solear: 'soleo', dedao: 'halux', intermediario: 'intermedio', intermediaria: 'intermedia', glenoide: 'glenoidal', fornix: 'fornice', turcica: 'turca', olfativo: 'olfatorio', olfativa: 'olfatoria', lienal: 'esplenica', abducens: 'abducente', chanfradura: 'incisura', cissura: 'fissura', cisura: 'fissura', cesura: 'fissura', hipofisaria: 'hipofisial', lenticular: 'lentiforme', longissimo: 'longuissimo', haustracoes: 'haustro', haustras: 'haustro', haustracao: 'haustro', auriculeta: 'auricula', croca: 'arco', crossa: 'arco', cajado: 'arco', bicipite: 'biceps', tricipite: 'triceps', quadricipite: 'quadriceps', metacarpo: 'metacarpal', metacarpiano: 'metacarpal', metatarso: 'metatarsal', metatarsiano: 'metatarsal', v: '5', cd: 'arteria coronaria direita', acd: 'arteria coronaria direita', acm: 'arteria cerebral media', eias: 'espinha iliaca anterossuperior', eiai: 'espinha iliaca anteroinferior', eips: 'espinha iliaca posterossuperior', eipi: 'espinha iliaca posteroinferior', lca: 'ligamento cruzado anterior', lcp: 'ligamento cruzado posterior', lcm: 'ligamento colateral medial', lcl: 'ligamento colateral lateral', vms: 'veia mesenterica superior', vmi: 'veia mesenterica inferior', atm: 'articulacao temporomandibular', borda: 'margem', bordo: 'margem', bordas: 'margem', bordos: 'margem', uncus: 'unco', carnosa: 'carnea', carnosas: 'carnea', esternocleido: 'esternocleidomastoideo', obturatorio: 'obturador', obturatoria: 'obturador',
  i: '1', ii: '2', iii: '3', iv: '4', vi: '6', vii: '7', viii: '8', ix: '9', x: '10', xi: '11', xii: '12' };
const VERT = { toracica: 't', lombar: 'l', cervical: 'c' }, ORD = 'primeira segunda terceira quarta quinta sexta setima oitava nona decima'.split(' '), nOrd = w => ORD.indexOf(w) + 1 || w;
// nomes tradicionais, epônimos e grafias correntes, levados ao termo do gabarito
const FRASES = [[/(aracnoide|dura|pia)\s*mater/g, '$1mater'], [/\baracnoide\b/g, 'aracnoidemater'], [/\b(antero|postero|supero|infero)\s*s*(superior|inferior|lateral|medial|posterior|anterior)/g, (_, a, b) => a + (b === 'superior' ? 's' : '') + b], [/supra\s*r+enal/g, 'suprarrenal'], [/musculo cutaneo/g, 'musculocutaneo'], [/externocleid/g, 'esternocleid'], [/gastro(o|epiplo)?(mental|ic[oa])\b/g, 'gastromental'],
  [/\b(primeira|segunda|terceira|quarta|quinta|sexta|setima|oitava|nona|decima|\d+) (?:vertebra )(toracica|lombar|cervical)|vertebra (toracica|lombar|cervical) (\d+)/g, (_, a, b, c, d) => `vertebra ${VERT[b || c]}${nOrd(a || d)}`], [/^(primeira|segunda|terceira|quarta|quinta|sexta|setima|oitava|nona|decima|\d+) (toracica|lombar|cervical)$/, (_, a, b) => `vertebra ${VERT[b]}${nOrd(a)}`],
  [/\b([ivx]+|\d+|primeiro|segundo|terceiro|quarto|quinto|sexto|setimo|oitavo|nono|decimo) (?:par(?: de nervos?)?(?: cranianos?)?|nervo craniano)\b|nervo craniano (?=[ivx\d])/g, (_, a) => `nervo ${a || ''}`],
  [/gluteo maior/g, 'gluteo maximo'], [/gluteo menor/g, 'gluteo minimo'], [/seios? de valsalva/g, 'seio da aorta'], [/uretra peniana/g, 'uretra esponjosa'], [/\blunato\b/g, 'semilunar'], [/\bunciforme\b/g, 'hamato'], [/\bgrande osso\b|osso grande/g, 'capitato'], [/fossa de rosenm\w+/g, 'recesso faringeo'], [/ligamento de poupart/g, 'ligamento inguinal'], [/(cordas?|pregas?) voca(l|is) falsas?|falsas? (cordas?|pregas?) voca(l|is)/g, 'prega vestibular'], [/cordas? voca(l|is)|pregas? voca(l|is) verdadeiras?/g, 'prega vocal'], [/prega vocal verdadeiras?/g, 'prega vocal'], [/arteria celiaca/g, 'tronco celiaco'],
  [/(fundo de )?saco de douglas( .*)?$/, 'escavacao retouterina'], [/(recesso|bolsa|escavacao|fundo de saco) ret[oa]\s*uterin[oa]/g, 'escavacao retouterina'], [/(recesso|bolsa|escavacao|fundo de saco) vesico\s*uterin[oa]/g, 'escavacao vesicouterina'], [/(processo|apofise) odontoide?/g, 'dente do axis'], [/tuberosidade (isquiatica|do isquio)/g, 'tuber isquiatico'], [/(?:veia )?(mediana cubital|cubital mediana|(mediana|intermedia) do cotovelo)/g, 'veia intermedia do cotovelo'], [/forame de monro/g, 'forame interventricular'], [/corpo do corpo caloso/g, 'tronco do corpo caloso'], [/arteria (silviana|de sylvius)/g, 'arteria cerebral media'], [/\bbacinete\b/g, 'pelve renal'], [/colunas? de bertin/g, 'coluna renal'], [/piramides? de malpighi/g, 'piramide renal'], [/saco escrotal/g, 'escroto'], [/colo d[ao] cervix|\bcervix( uterin[oa]| do utero)?|\bcervice( uterin[oa]| do utero)?/g, 'colo do utero'],
  [/tubas? de eustaquio/g, 'tuba auditiva'], [/papila de vater|papila duodenal maior/g, 'papila maior do duodeno'], [/ampola de vater/g, 'ampola hepatopancreatica'], [/canal (cistico|coledoco|hepatico|pancreatico|toracico|ejaculatorio)/g, 'ducto $1'], [/ducto de wirsung/g, 'ducto pancreatico'], [/ducto de santorini/g, 'ducto pancreatico acessorio'], [/ducto de sten\w+/g, 'ducto parotideo'], [/ducto de wharton/g, 'ducto submandibular'], [/(angulo|flexura) (hepatic[oa]|colica direita)( do colon?)?/g, 'flexura direita do colo'], [/(angulo|flexura) (esplenic[oa]|colica esquerda)( do colon?)?/g, 'flexura esquerda do colo'], [/apendice (cecal|vermicular)/g, 'apendice vermiforme'], [/grande (omento|epiplo[on])|epiplo[on] maior/g, 'omento maior'], [/pequeno (omento|epiplo[on])|epiplo[on] menor/g, 'omento menor'],
  [/^(valvula |valva )?(mitral|bicuspide)$/, 'valva atrioventricular esquerda'], [/^(valvula |valva )?tricuspide$/, 'valva atrioventricular direita'], [/valva do tronco pulmonar/g, 'valva pulmonar'], [/apendice (atrial|auricular)/g, 'auricula'], [/arteria (inominada|braquiocefalica)|tronco inominado/g, 'tronco braquiocefalico'], [/veia inominada/g, 'veia braquiocefalica'], [/sulco atrioventricular/g, 'sulco coronario'],
  [/^(nervo )?patetico$/g, 'nervo troclear'], [/(nervo )?motor ocular comum/g, 'nervo oculomotor'], [/(nervo )?motor ocular (externo|lateral)/g, 'nervo abducente'], [/nervo (auditivo|acustico|estato\s*acustico)/g, 'nervo vestibulococlear'], [/\b(quiasma|nervo|trato|canal|disco) otico/g, '$1 optico'], [/(glandula )?pituitaria/g, 'hipofise'], [/corpo pineal|^epifise$/g, 'glandula pineal'], [/amigdalas? (do )?cerebel\w+/g, 'tonsila do cerebelo'], [/amigdala lingual/g, 'tonsila lingual'], [/amigdala faringea/g, 'tonsila faringea'], [/bulbo raquidian[oa]/g, 'bulbo'], [/tenda do cerebelo|tenda cerebelar/g, 'tentorio do cerebelo'], [/seio longitudinal/g, 'seio sagital'], [/(fissura|cis+ura) calcarina/g, 'sulco calcarino'], [/poligono de willis/g, 'circulo arterial do cerebro'], [/lobo da insula|lobo insular/g, 'insula'],
  [/osso (iliaco|inominado|coxal)|^coxal$/g, 'osso do quadril'], [/cuneiforme medio/g, 'cuneiforme intermedio'], [/(osso )?\bmalar\b/g, 'zigomatico'], [/maxilar superior/g, 'maxila'], [/maxilar inferior/g, 'mandibula'], [/janela do vestibulo|janela vestibular/g, 'janela oval'], [/janela da coclea|janela coclear/g, 'janela redonda'], [/^cardia$/, 'ostio cardico'], [/^timpano$/, 'membrana timpanica'], [/ouvido/g, 'orelha'], [/^(musculos? )?gemeos$/, 'gastrocnemio'], [/gemeo (medial|interno)/g, 'gastrocnemio medial'], [/gemeo (lateral|externo)/g, 'gastrocnemio lateral'], [/porcao (longa|curta|medial|lateral|profunda|superficial)/g, 'cabeca $1'], [/vasto externo/g, 'vasto lateral'], [/vasto interno/g, 'vasto medial'], [/maleolo externo/g, 'maleolo lateral'], [/maleolo interno/g, 'maleolo medial'], [/(flexor|extensor) digital (superficial|profundo|longo|curto)/g, '$1 $2 dos dedos'], [/(flexor|extensor) comum (superficial |profundo )?dos dedos/g, '$1 $2dos dedos'], [/orbicular dos labios/g, 'orbicular da boca'], [/bronquio fonte/g, 'bronquio principal'], [/cornetos? nasa(l|is)|corneto/g, 'concha nasal'], [/^veu (palatino|do palato)$/, 'palato mole'], [/tendao (patelar|da patela)/g, 'ligamento da patela'], [/(arteria )?pediosa/g, 'arteria dorsal do pe'], [/(femoral|femural) superficial/g, 'femoral'], [/veia porta (do figado|hepatica)/g, 'veia porta'], [/apendice xifoide/g, 'processo xifoide'], [/rugas (gastricas|do estomago)/g, 'pregas gastricas'], [/valvas? semilunar/g, 'valvula semilunar'], [/angulo de louis/g, 'angulo do esterno'], [/(sulco|goteira) bicipital/g, 'sulco intertubercular'], [/espinha (tibial|da tibia) (medial|lateral)/g, 'tuberculo intercondilar $2'], [/\bepiploic[oa]s?\b/g, 'omental'], [/goteiras? (para|parieto)\s*colica/g, 'sulco paracolico'], [/(nucleo|complexo) amigdaloide/g, 'corpo amigdaloide'], [/ossos? do nariz/g, 'osso nasal'], [/(canal|ducto) ejaculador/g, 'ducto ejaculatorio'], [/(bronquio|segmentar|segmento) basal/g, '$1 basilar'], [/\bporcao\b/g, 'parte'], [/(corpo (?:esponjoso|cavernoso)) do penis/g, '$1'], [/\bdo minimo\b/g, 'do 5 dedo'], [/pubian[oa]/g, 'pubica'], [/(espinha|falange)(.*) (do|dedo) anular/g, '$1$2 do 4 dedo'], [/falange(.*) do indicador/g, 'falange$1 do 2 dedo'],
  [/valvulas? (mitral|bicuspide|tricuspide|aortica|pulmonar|da aorta|atrioventricular)/g, 'valva $1'], [/valva (mitral|bicuspide)/g, 'valva atrioventricular esquerda'], [/valva tricuspide/g, 'valva atrioventricular direita'], [/trompas? (uterinas?|de falopio)/g, 'tuba uterina'], [/trompas? (auditivas?|de eustaquio)/g, 'tuba auditiva'], [/amigdalas? palatinas?/g, 'tonsila palatina'], [/(sulco|fissura) de rolando/g, 'sulco central'], [/(sulco|fissura) de (silvio|sylvius)/g, 'sulco lateral'], [/aqueduto (cerebral|de silvio|de sylvius)/g, 'aqueduto do mesencefalo'], [/pomo de adao/g, 'proeminencia laringea'], [/tendao de aquiles/g, 'tendao do calcaneo'], [/(arteria )?descendente anterior/g, 'ramo interventricular anterior'], [/descendente posterior/g, 'ramo interventricular posterior'], [/(conduto|meato|canal) auditivo/g, 'meato acustico'], [/(canal|vaso|conduto) deferente/g, 'ducto deferente'], [/vesiculas? semina(l|is)/g, 'glandula seminal'], [/bolsa escrotal/g, 'escroto'], [/(grande dorsal|dorsal largo)/g, 'latissimo do dorso'], [/bexiga urinaria/g, 'bexiga'], [/canal vaginal/g, 'vagina'], [/reto abdominal/g, 'reto do abdome'], [/medula oblonga/g, 'bulbo'], [/mamaria interna/g, 'toracica interna'], [/safena interna/g, 'safena magna'], [/safena externa/g, 'safena parva'], [/colateral tibial/g, 'colateral medial'], [/colateral fibular/g, 'colateral lateral'], [/dedo minimo/g, '5 dedo'], [/dedo anular|dedo anelar/g, '4 dedo'], [/dedo medio/g, '3 dedo'], [/dedo indicador/g, '2 dedo']];
const STOP = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'o', 'a', 'os', 'as', 'no', 'na', 'em', 'ao', 'ou', 'com', 'para', 'parte']);

const limpa = s => {
  let t = String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/(\d+)\s*[ºª°]/g, '$1 ').replace(/\b(\d+)[oa]\b/g, '$1').replace(/\s*-\s*/g, '').replace(/\s+/g, ' '); // "1º dedo" deixava dois espaços
  t = t.replace(/^\s*v(?=\s+(par|nervo)\b)/, '5').replace(/\b(aa?|vv?|nn?|mm?|rr?)\.\s*/g, (_, k) => ABR[k] + ' ').replace(/^\s*(aa?|vv?|nn?|mm?)\s+(?=\S)/, (_, k) => ABR[k] + ' ');
  for (const [r, v] of FRASES) t = t.replace(r, v);
  return t.replace(/[^a-z0-9(),;:\s]/g, ' ');
};
// radical: junta singular e plural, masculino e feminino
const raiz = w => {
  w = w.replace(/^h(?=[aeiou])/, ''); // o h inicial não se ouve: "ipoglosso", "úmero" e "húmero"
  if (w.length > 3) w = w.replace(/(oes|aes)$/, 'ao').replace(/ais$/, 'al').replace(/eis$/, 'el').replace(/ois$/, 'ol').replace(/ns$/, 'm').replace(/([rz])es$/, '$1').replace(/s$/, '');
  return w.length > 3 ? w.replace(/[aoe]$/, '') : w;
};
const cruas = t => t.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean).flatMap(w => (CURTAS[w] || w).split(' ')).filter(w => !STOP.has(w));
const palavras = t => { const p = cruas(t), l = p.map(raiz); l.n = l.filter(w => !GERAL.has(w)).length; l.s = l.map(w => ADJ[w] || w); l.s.n = l.n; l.j = l.s.j = raiz(p.filter(w => !GERAL.has(raiz(w))).join('')); return l; }; // j: tudo junto, para "esterno hioideo" e "esterno-hióideo"

// "cabeça femoral" e "cabeça do fêmur": o adjetivo vira o nome do órgão, só em nomes de duas palavras ou mais
const ADJ = {}; for (const l of 'femoral coxa femur|braquial braco|antebraquial antebraco|umeral umero|gastrico estomago|hepatico figado|renal rim|vesical bexiga|uterino utero|cerebelar cerebelo|cerebral cerebro|pulmonar pulmao|aortico aorta|radial radio|ulnar ulna|tibial tibia|fibular fibula|lombar lombo|toracico torax|abdominal abdome|pancreatico pancreas|duodenal duodeno|pilorico piloro|esternal esterno|clavicular clavicula|escapular escapula|mandibular mandibula|patelar patela|pubico pubis|isquiatico isquio|esplenico baco|sacral sacro|costal costela|nasal nariz|lingual lingua|faringeo faringe|laringeo laringe|traqueal traqueia|uretral uretra|testicular testiculo|ovarico ovario|peniano penis|prostatico prostata|cardiaco coracao|timpanico timpano|orbital orbita|iliaco ilio|acetabular acetabulo|coclear coclea|vestibular vestibulo|bulbar bulbo'.split('|')) { const p = l.split(' ').map(raiz), n = p.pop(); for (const a of p) ADJ[a] = n; }
const R = l => l.split(' ').map(raiz);
const CLASSE = new Set(R('arteria veia nervo musculo')), GERAL = new Set([...CLASSE, ...R('ligamento osso ramo vertebra')]);
const ESPEC = new Set(R('arteria veia nervo ramo ligamento')); // mudam a estrutura; "músculo" e "osso" podem faltar
const OPOSTOS = ['maior menor minimo maximo', 'anterior posterior', 'superior inferior', 'medial lateral mediano medio intermedio', 'superior medio inferior supremo', 'direito esquerdo', 'interno externo', 'superficial profundo', 'proximal distal medio', 'longo curto', 'ascendente descendente transverso', 'flexor extensor', 'adutor abdutor', 'pronador supinador', 'tibial fibular', 'radial ulnar', 'ventral dorsal', 'palmar plantar', 'visceral parietal', 'magno parvo', 'mao pe', 'radio ulna', 'tibia fibula', 'lingua lingula', 'lingual lingular', 'arteria veia nervo musculo ligamento osso'].map(l => new Set(R(l)));
const VN = new Set(R('veia nervo')), TIPOS = new Set(R('valvula valva cartilagem glandula forame fossa articulacao sulco giro seio')), PULMAO = new Set(R('pulmao direito esquerdo'));
const LADO = new Set(R('direito esquerdo'));
const num = w => /^\d+$/.test(w);
const contra = (a, b) => a !== b && ((num(a) && num(b)) || OPOSTOS.some(g => g.has(a) && g.has(b)));
// há oposto quando a resposta traz um termo do par e o gabarito traz o outro
const trocou = (T, A) => T.some(t => !A.includes(t) && A.some(a => !T.includes(a) && contra(a, t)));

function lev(a, b) {
  const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n);
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n];
}
const perto = (a, b, k) => 1 - lev(a, b) / Math.max(a.length, b.length, 1) >= k;
const VAZIO = { voc: new Set(), nomes: new Set(), classes: new Map() };
const PRE = /^(supra|infra|inter|intra|retro|extra|endo|peri|sub|pre|epi|ipo|iper|ab|ad)(?=.{4})/;
const igual = (a, t, V) => {
  if (a === t) return true; if (a.length < 4 || t.length < 4 || contra(a, t) || num(a) || num(t)) return false; const x = a.match(PRE), y = t.match(PRE); if (x && y && x[1] !== y[1] && a.slice(x[1].length, x[1].length + 4) === t.slice(y[1].length, y[1].length + 4)) return false; // supraescapular e subescapular
  const [c, l] = a.length < t.length ? [a, t] : [t, a]; if (c.length >= 5 && l.startsWith(c) && l.length - c.length <= 2) return true; // mandíbula, mandibular
  return !V.voc.has(t) && a[0] === t[0] && (a[1] === t[1] ? perto(a, t, a.length < 6 ? .75 : .78) : a.length > 6 && lev(a, t) === 1);
};

// parêntese que só situa a estrutura (não é outro nome dela)
const CTX = /^(com|mao|pe|osso|musculo|vd|ve|lobo|valva|porta|parede|face|superficie|forma|parte|condilo do|ganglio|fossa (anterior|media)|epitelio|d[aoe]s? (?!(\w+\s*)$))/;
const memo = new Map();
function formas(ans) {
  if (memo.has(ans)) return memo.get(ans);
  const b = limpa(ans), out = new Set([b.replace(/[()]/g, ' '), b.replace(/\([^)]*\)/g, ' ')]), m = b.match(/^(.*?)\s*\(([^)]*)\)\s*(.*)$/);
  if (m && !CTX.test(m[2])) { const pre = m[1].trim().split(/\s+/); const so = /^(ou|d[aoe]s?) /.test(m[2]); if (m[3] || (!so && /\d|\S\s+\S|^[ivx]+$|^(vomer|haustros|mesometrio|serosa)$/.test(m[2]))) out.add(`${m[2]} ${m[3]}`); if (!so || m[3]) out.add(`${pre[0]} ${m[2]} ${m[3]}`); out.add(`${pre.slice(0, -1).join(' ')} ${m[2]} ${m[3]}`); }
  for (const f of [...out]) if (/, (cabeca|ventre) /.test(f)) out.add(f.replace(/, (cabeca|ventre) /, ' '));
  const r = [...out].map(palavras).filter(l => l.length); memo.set(ans, r); return r;
}
// lê os nomes aos poucos (pausa: função de fatias() do core.js), para o índice sair pronto sem travar a tela
export async function aquece(nomes, pausa) { for (const n of nomes) if (n.length <= 90) { formas(n); await pausa(); } }
const chave = l => [...new Set(l)].sort().join(' ');
// dois nomes da mesma estrutura ("canal vaginal" e "vagina"), para não virarem alternativas da mesma questão
export const sinonimos = (a, b) => { const k = n => { const F = formas(n); return F.k ||= F.map(chave); }, B = k(b); return k(a).some(x => B.includes(x)); };
// índice dos nomes do banco: palavras conhecidas, nomes inteiros e nomes que existem como artéria, veia ou nervo
export function indice(nomes) {
  const V = { voc: new Set(), nomes: new Set(), classes: new Map() };
  for (const n of nomes) { if (n.length > 90) continue; for (const l of formas(n)) { l.forEach(w => V.voc.add(w)); V.nomes.add(chave(l)); if (l.n > 1) { l.s.forEach(w => V.voc.add(w)); V.nomes.add(chave(l.s)); } const c = l.find(w => CLASSE.has(w)); if (c) { const k = chave(l.filter(w => w !== c)); (V.classes.get(k) || V.classes.set(k, new Set()).get(k)).add(c); } } }
  return V;
}

function compara(T, A, V) {
  const T0 = T; const cE = l => chave(l.filter(w => ESPEC.has(w))); if ((T.n > 1 || A.n > 1) && !(cE(T) && !cE(A)) && !(cE(A) && T.n < 2 && !cE(T))) { T = T.s; A = A.s; } // "artéria renal" não é "rim", nem "fígado" é "artéria hepática"
  if (trocou(T, A)) return 'erro';
  const falta = A.filter(a => !T.some(t => igual(a, t, V)) && !GERAL.has(a)), sobra = T.filter(t => !A.some(a => igual(a, t, V)) && !GERAL.has(t));
  const n = A.filter(a => !GERAL.has(a)).length, acertos = n - falta.length;
  if ((!falta.length && !sobra.length && (acertos || chave(T) === chave(A))) || (T.j.length > 7 && T.j === A.j)) {
    // "clavícula" não vale por "ramo clavicular", nem "artéria fibular" por "fíbula"; "femoral" pode ser a artéria, a veia ou o nervo
    const cl = l => chave(l.filter(w => ESPEC.has(w))), k = chave(T); if (cl(T) === cl(A)) return 'ok';
    const mesmas = T.every(t => A.includes(t)), c = A.find(w => CLASSE.has(w)), irmas = c && V.classes.get(chave(A.filter(w => w !== c)));
    if (V.nomes.has(k) && !(mesmas && c)) return 'erro';
    return !cl(T) && c && ((irmas && irmas.size > 1) || V.nomes.has(k)) ? 'quase' : 'ok';
  }
  // veia ou nervo no lugar de tronco, trato, seio...; "válvula semilunar" no lugar do osso semilunar
  if (falta.length && T.some(t => VN.has(t) && !A.includes(t))) return 'erro';
  if (sobra.length && cE(T) && !cE(A)) return 'erro'; // "artéria subclávia direita" não é o subclávio
  if (sobra.some(t => TIPOS.has(t)) && !A.some(a => TIPOS.has(a))) return 'erro';
  // "bulbo" não vale por "forame cego do bulbo", nem "fêmur" por "cabeça do fêmur"
  if (T0.n === 1 && A.n > 1 && !sobra.length && V.nomes.has(chave(T0)) && falta.includes(A.find(w => !GERAL.has(w)))) return 'erro';
  // é o nome de outra estrutura (faltar só "do pulmão direito" ainda é quase)
  if (!falta.length && sobra.length && sobra.every(t => PULMAO.has(t))) return 'quase';
  if (V.nomes.has(chave(T)) && (sobra.length || falta.some(w => !LADO.has(w) && OPOSTOS.some(g => g.has(w))))) return 'erro';
  if (!falta.length && sobra.length === 1) return 'quase';
  return !sobra.length && acertos >= 1 && acertos >= n / 2 ? 'quase' : 'erro';
}
// o que só se resolve olhando o gabarito: "1º dedo" é polegar ou hálux, "amígdala" é tonsila ou corpo amigdaloide, "grande X" é maior, magno ou máximo
const VARIAS = [[/\b(1|primeiro) dedo( do pe)?\b/, ['polegar', 'halux']], [/^amigdalas?$/, ['corpo amigdaloide', 'tonsila palatina']], [/^iliaco$/, ['osso do quadril']], [/\b(testicular|ovarica|espermatica)\b/, ['gonadal']], [/\bgonadal\b/, ['testicular', 'ovarica']], [/^((?:musculo|nervo|veia|osso) )?grande (.+)$/, ['$1$2 maior', '$1$2 magna', '$1$2 maximo']], [/^((?:musculo|nervo|veia|osso) )?pequen[oa] (.+)$/, ['$1$2 menor', '$1$2 parva', '$1$2 minimo']], [/^(parotida|submandibular|sublingual|suprarrenal|adrenal|tireoide|pineal|bulbouretral|submaxilar)s?$/, ['glandula $1']], [/glandula submaxilar/, ['glandula submandibular']],
  // nomes curtos que só servem para uma estrutura
  [/^coledoco$/, ['ducto coledoco']], [/^cricoide$/, ['cartilagem cricoide']], [/^(xifoide|coracoide|mastoide|estiloide)$/, ['processo $1']], [/^carina$/, ['carina da traqueia']], [/^sigmoide$/, ['colo sigmoide']], [/^glande$/, ['glande do penis']], [/^obliquo (externo|interno)$/, ['obliquo $1 do abdome']], [/^latissimo$/, ['latissimo do dorso']], [/^quadriceps$/, ['quadriceps femoral']], [/^apendice$/, ['apendice vermiforme']], [/^concha (superior|media|inferior)$/, ['concha nasal $1']], [/^(corpo )?geniculado (lateral|medial)$/, ['corpo geniculado $2']], [/^bronquio (direito|esquerdo)$/, ['bronquio principal $1']], [/^celiaco$/, ['tronco celiaco']], [/^trompas?$/, ['tuba uterina']], [/^fimbrias$/, ['fimbrias da tuba uterina']],
  // "X par" quando o gabarito só traz o nome do nervo
  ...'i|1|primeiro olfatorio,ii|2|segundo optico,iii|3|terceiro oculomotor,iv|4|quarto troclear,v|5|quinto trigemeo,vi|6|sexto abducente,vii|7|setimo facial,viii|8|oitavo vestibulococlear,ix|9|nono glossofaringeo,x|10|decimo vago,xi|11 acessorio,xii|12 hipoglosso'.split(',').map(x => x.split(' ')).map(([k, n]) => [new RegExp(`^(nervo|nc) (${k})$`), ['nervo ' + n]])];
// devolve 'ok', 'quase' ou 'erro'; V = indice(nomes do banco), opcional
const PE = /\bpe\b|halux|dedao/, MAO = /\bmao\b|polegar|indicador|dedo (anular|anelar)|do anular/, seca = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function judge(typed, ans, V = VAZIO) {
  const ct = seca(typed), ca = seca(ans); if ((PE.test(ct) && MAO.test(ca) && !PE.test(ca)) || (MAO.test(ct) && PE.test(ca) && !MAO.test(ca))) return 'erro'; // indicador e anular são dedos da mão
  let r = julga(limpa(typed), ans, V); if (r === 'ok') return r;
  const t = limpa(typed).trim(); for (const [re, L] of VARIAS) if (re.test(t)) for (const x of L) { const k = julga(t.replace(re, x), ans, V); if (k === 'ok') return k; if (k === 'quase') r = k; }
  return r;
}
function julga(t, ans, V) {
  const T = palavras(t); if (!T.length) return 'erro';
  let r = 'erro'; if (trocou(T, formas(ans)[0])) return r;
  for (const A of formas(ans)) { const x = compara(T, A, V); if (x === 'ok') return 'ok'; if (x === 'quase') r = 'quase'; }
  if (r === 'erro') { // só uma das partes de um nome composto ("Bíceps braquial, cabeça longa")
    const partes = limpa(ans).replace(/\([^)]*\)/g, ' ').split(/[,;:]| e /).map(palavras).filter(l => l.length);
    if (partes.length > 1 && !trocou(T, partes.flat()) && partes.some(A => compara(T, A, V) === 'ok')) r = 'quase';
  }
  // nome certo com um complemento a mais ("tronco médio do plexo braquial"), se isso não for o nome de outra estrutura
  if (r === 'erro' && !V.nomes.has(chave(T)) && !V.nomes.has(chave(T.s))) for (const x of t.matchAll(/ d[aoe]s? /g)) { const P = palavras(t.slice(0, x.index)); if (P.n > 1 && formas(ans).some(A => compara(P, A, V) === 'ok')) return 'quase'; }
  return r;
}
