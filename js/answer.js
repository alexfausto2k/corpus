// Corrige a resposta digitada (prova prática): tolera acentos, plural, abreviações (a., v., n., m., lig.), sinônimos de uso
// comum, ordem das palavras e pequenos erros de digitação. Não aceita o oposto (maior/menor, medial/lateral, direita/esquerda,
// artéria/veia...) nem uma palavra que é o nome de outra estrutura (metacarpal/metatarsal, hioglosso/hipoglosso).
// Casos conferidos em oficina/testes/respostas.mjs.
const ABR = { a: 'arteria', aa: 'arteria', v: 'veia', vv: 'veia', n: 'nervo', nn: 'nervo', m: 'musculo', mm: 'musculo', r: 'ramo', rr: 'ramo' };
const CURTAS = { lig: 'ligamento', ligg: 'ligamento', art: 'articulacao', proc: 'processo', tub: 'tuberculo', gl: 'glandula', nc: 'nervo', ams: 'arteria mesenterica superior', ami: 'arteria mesenterica inferior', sup: 'superior', inf: 'inferior', ant: 'anterior', post: 'posterior', lat: 'lateral', med: 'medial', dir: 'direito', esq: 'esquerdo', ext: 'externo', int: 'interno', prof: 'profundo', superf: 'superficial', ecm: 'esternocleidomastoideo', vci: 'veia cava inferior', vcs: 'veia cava superior', vd: 'ventriculo direito', ve: 'ventriculo esquerdo', ad: 'atrio direito', ae: 'atrio esquerdo', iva: 'ramo interventricular anterior', ivp: 'ramo interventricular posterior', ada: 'ramo interventricular anterior', cx: 'ramo circunflexo', foramen: 'forame', abdomen: 'abdome', colon: 'colo', peroneo: 'fibular', peroneiro: 'fibular', peroneal: 'fibular', peronio: 'fibula', cubital: 'ulnar', cubito: 'ulna', rotula: 'patela', omoplata: 'escapula', adrenal: 'suprarrenal', apofise: 'processo', elevador: 'levantador', costureiro: 'sartorio', tiroide: 'tireoide', tiroideo: 'tireoideo', tiroidea: 'tireoidea', nigra: 'negra', espinhal: 'espinal', supraespinhal: 'supraespinal', supraespinhoso: 'supraespinal', supraespinoso: 'supraespinal', infraespinhal: 'infraespinal', infraespinhoso: 'infraespinal', infraespinoso: 'infraespinal',
  primeiro: '1', primeira: '1', segundo: '2', segunda: '2', terceiro: '3', terceira: '3', quarto: '4', quarta: '4', quinto: '5', quinta: '5', sexto: '6', sexta: '6', setimo: '7', setima: '7', oitavo: '8', oitava: '8', nono: '9', nona: '9', decimo: '10', decima: '10',
  i: '1', ii: '2', iii: '3', iv: '4', vi: '6', vii: '7', viii: '8', ix: '9', x: '10', xi: '11', xii: '12' };
const FRASES = [[/valvulas? (mitral|bicuspide|tricuspide|aortica|pulmonar|da aorta|atrioventricular)/g, 'valva $1'], [/valva (mitral|bicuspide)/g, 'valva atrioventricular esquerda'], [/valva tricuspide/g, 'valva atrioventricular direita'], [/trompas? (uterinas?|de falopio)/g, 'tuba uterina'], [/trompas? (auditivas?|de eustaquio)/g, 'tuba auditiva'], [/amigdalas? palatinas?/g, 'tonsila palatina'], [/(sulco|fissura) de rolando/g, 'sulco central'], [/(sulco|fissura) de (silvio|sylvius)/g, 'sulco lateral'], [/aqueduto (cerebral|de silvio|de sylvius)/g, 'aqueduto do mesencefalo'], [/pomo de adao/g, 'proeminencia laringea'], [/tendao de aquiles/g, 'tendao do calcaneo'], [/(arteria )?descendente anterior/g, 'ramo interventricular anterior'], [/descendente posterior/g, 'ramo interventricular posterior'], [/(conduto|meato|canal) auditivo/g, 'meato acustico'], [/(canal|vaso|conduto) deferente/g, 'ducto deferente'], [/vesiculas? semina(l|is)/g, 'glandula seminal'], [/bolsa escrotal/g, 'escroto'], [/(grande dorsal|dorsal largo)/g, 'latissimo do dorso'], [/bexiga urinaria/g, 'bexiga'], [/canal vaginal/g, 'vagina'], [/reto abdominal/g, 'reto do abdome'], [/medula oblonga/g, 'bulbo'], [/mamaria interna/g, 'toracica interna'], [/safena interna/g, 'safena magna'], [/safena externa/g, 'safena parva'], [/colateral tibial/g, 'colateral medial'], [/colateral fibular/g, 'colateral lateral'], [/dedo minimo/g, '5 dedo'], [/dedo anular|dedo anelar/g, '4 dedo'], [/dedo medio/g, '3 dedo'], [/dedo indicador/g, '2 dedo']];
const STOP = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'o', 'a', 'os', 'as', 'no', 'na', 'em', 'ao', 'ou', 'com', 'para', 'parte']);

const limpa = s => {
  let t = String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/(\d+)\s*[ºª°]/g, '$1 ').replace(/\b(\d+)[oa]\b/g, '$1').replace(/\s*-\s*/g, '');
  t = t.replace(/\b(aa?|vv?|nn?|mm?|rr?)\.\s*/g, (_, k) => ABR[k] + ' ').replace(/^\s*(aa?|vv?|nn?|mm?)\s+(?=\S)/, (_, k) => ABR[k] + ' ');
  for (const [r, v] of FRASES) t = t.replace(r, v);
  return t.replace(/[^a-z0-9(),;:\s]/g, ' ');
};
// radical: junta singular e plural, masculino e feminino
const raiz = w => {
  if (w.length > 3) w = w.replace(/(oes|aes)$/, 'ao').replace(/ais$/, 'al').replace(/eis$/, 'el').replace(/ois$/, 'ol').replace(/ns$/, 'm').replace(/([rz])es$/, '$1').replace(/s$/, '');
  return w.length > 3 ? w.replace(/[aoe]$/, '') : w;
};
const cruas = t => t.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean).flatMap(w => (CURTAS[w] || w).split(' ')).filter(w => !STOP.has(w));
const palavras = t => { const p = cruas(t), l = p.map(raiz); l.j = raiz(p.filter(w => !GERAL.has(raiz(w))).join('')); return l; }; // j: tudo junto, para "esterno hioideo" e "esterno-hióideo"

const R = l => l.split(' ').map(raiz);
const CLASSE = new Set(R('arteria veia nervo musculo')), GERAL = new Set([...CLASSE, ...R('ligamento osso ramo vertebra')]);
const ESPEC = new Set(R('arteria veia nervo ramo ligamento')); // mudam a estrutura; "músculo" e "osso" podem faltar
const OPOSTOS = ['maior menor minimo maximo', 'anterior posterior', 'superior inferior', 'medial lateral mediano medio intermedio', 'superior medio inferior supremo', 'direito esquerdo', 'interno externo', 'superficial profundo', 'proximal distal medio', 'longo curto', 'ascendente descendente transverso', 'flexor extensor', 'adutor abdutor', 'pronador supinador', 'tibial fibular', 'radial ulnar', 'ventral dorsal', 'palmar plantar', 'visceral parietal', 'magno parvo', 'mao pe', 'arteria veia nervo musculo ligamento osso'].map(l => new Set(R(l)));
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
const igual = (a, t, V) => {
  if (a === t) return true; if (a.length < 4 || t.length < 4 || contra(a, t) || num(a) || num(t)) return false;
  const [c, l] = a.length < t.length ? [a, t] : [t, a]; if (c.length >= 5 && l.startsWith(c) && l.length - c.length <= 2) return true; // mandíbula, mandibular
  return !V.voc.has(t) && a.slice(0, 2) === t.slice(0, 2) && perto(a, t, a.length < 6 ? .75 : .78);
};

// parêntese que só situa a estrutura (não é outro nome dela)
const CTX = /^(com|mao|pe|osso|musculo|vd|ve|lobo|valva|porta|parede|face|superficie|forma|parte|condilo do|ganglio|fossa (anterior|media)|epitelio|d[aoe]s? (?!(\w+\s*)$))/;
const memo = new Map();
function formas(ans) {
  if (memo.has(ans)) return memo.get(ans);
  const b = limpa(ans), out = new Set([b.replace(/[()]/g, ' '), b.replace(/\([^)]*\)/g, ' ')]), m = b.match(/^(.*?)\s*\(([^)]*)\)\s*(.*)$/);
  if (m && !CTX.test(m[2])) { const pre = m[1].trim().split(/\s+/); if (m[3] || /\d|\S\s+\S|^[ivx]+$/.test(m[2])) out.add(`${m[2]} ${m[3]}`); out.add(`${pre[0]} ${m[2]} ${m[3]}`); out.add(`${pre.slice(0, -1).join(' ')} ${m[2]} ${m[3]}`); }
  const r = [...out].map(palavras).filter(l => l.length); memo.set(ans, r); return r;
}
// lê os nomes aos poucos (pausa: função de fatias() do core.js), para o índice sair pronto sem travar a tela
export async function aquece(nomes, pausa) { for (const n of nomes) if (n.length <= 90) { formas(n); await pausa(); } }
const chave = l => [...new Set(l)].sort().join(' ');
// índice dos nomes do banco: palavras conhecidas, nomes inteiros e nomes que existem como artéria, veia ou nervo
export function indice(nomes) {
  const V = { voc: new Set(), nomes: new Set(), classes: new Map() };
  for (const n of nomes) { if (n.length > 90) continue; for (const l of formas(n)) { l.forEach(w => V.voc.add(w)); V.nomes.add(chave(l)); const c = l.find(w => CLASSE.has(w)); if (c) { const k = chave(l.filter(w => w !== c)); (V.classes.get(k) || V.classes.set(k, new Set()).get(k)).add(c); } } }
  return V;
}

function compara(T, A, V) {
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
  // é o nome de outra estrutura (faltar só "do pulmão direito" ainda é quase)
  if (V.nomes.has(chave(T)) && (sobra.length || falta.some(w => !LADO.has(w) && OPOSTOS.some(g => g.has(w))))) return 'erro';
  if (!falta.length && sobra.length === 1) return 'quase';
  return !sobra.length && acertos >= 1 && acertos >= n / 2 ? 'quase' : 'erro';
}
// devolve 'ok', 'quase' ou 'erro'; V = indice(nomes do banco), opcional
export function judge(typed, ans, V = VAZIO) {
  const T = palavras(limpa(typed)); if (!T.length) return 'erro';
  let r = 'erro'; if (trocou(T, formas(ans)[0])) return r;
  for (const A of formas(ans)) { const x = compara(T, A, V); if (x === 'ok') return 'ok'; if (x === 'quase') r = 'quase'; }
  if (r === 'erro') { // só uma das partes de um nome composto ("Bíceps braquial, cabeça longa")
    const partes = limpa(ans).replace(/\([^)]*\)/g, ' ').split(/[,;:]| e /).map(palavras).filter(l => l.length);
    if (partes.length > 1 && !trocou(T, partes.flat()) && partes.some(A => compara(T, A, V) === 'ok')) r = 'quase';
  }
  return r;
}
