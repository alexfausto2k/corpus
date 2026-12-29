// Guia de estudos: regras cartão → módulo, planejador e estado. Sem DOM e sem importar srs.js (é ele que entrega o banco, em ligaBanco()).
// Dia = inteiro (dias desde 1/1/1970) por dentro e 'AAAA-MM-DD' por fora; o dia de estudo vira às 4 h. Minutos são inteiros e o total do dia é a soma dos passos.
// O futuro nunca é gravado: é recalculado do progresso. Só o dia de hoje fica congelado (<id>:d), para não mudar enquanto a pessoa estuda.
import { S, save } from './store.js';
import { uid, load } from './core.js';
import { MODS } from './guia_dados.js';

const M = new Map(MODS.map(m => [m.id, m])), TEM = id => M.has(id);
export const nomeMod = id => (M.get(id) || {}).t || id;

// ---------- regras: de que módulo é cada cartão ----------
export const camada = c => c.cat === 'cu' ? 'u' : c.reg === 'cadaver' ? (/^bl-|^fotos$/.test(c.dk) ? 'b' : 'a') : c.cat === 'id' ? 'f' : 't';
const MM = { ms: 'musculos-ms', mi: 'musculos-mi', tr: 'musculos-tronco', pc: 'musculos-cabeca', cb: 'musculos-cabeca' };
const OSSO = { ms: ['ossos-ms'], mi: ['ossos-mi'], pelve: ['ossos-mi'], dorso: ['coluna-torax'], torax: ['coluna-torax'], cabeca: ['cranio', 'topo-cabeca-pescoco'], pescoco: ['cranio'] };
const NEU = { Embriologia: 'sn-organizacao', 'Vesículas encefálicas': 'sn-organizacao', Meninges: 'meninges-vasc', 'Ventrículos e líquor': 'meninges-vasc', Medula: 'medula', 'Tronco encefálico': 'tronco-cerebelo', Cerebelo: 'tronco-cerebelo', SNP: 'snp' }; // o resto é diencefalo-telencefalo
const VISC = { 'Coração e pericárdio': 'cardio-coracao', 'Grandes artérias': 'cardio-vasos', 'Grandes veias e sistema porta': 'cardio-vasos', 'Vias respiratórias': 'respiratorio', 'Pulmões e pleuras': 'respiratorio', 'Tubo digestório': 'digestorio-tubo', 'Glândulas anexas e baço': 'digestorio-anexos', 'Peritônio': 'digestorio-anexos', 'Hipófise e glândula pineal': 'endocrino', 'Tireoide e paratireoides': 'endocrino', 'Suprarrenais, pâncreas endócrino e gônadas': 'endocrino', 'Órgãos linfoides': 'linfatico', 'Ductos linfáticos e linfonodos regionais': 'linfatico', 'Olho e órbita': 'sentidos-olho', Orelha: 'sentidos-orelha', 'Olfato e paladar': 'sentidos-orelha' };
const TOPO = { cabeca: 'topo-cabeca-pescoco' };
const TB = { 'n:pineal': 'endocrino', 'n:hipofise': 'endocrino', 'n:retina-nervo-optico': 'sentidos-olho', 'vi:peritonio': 'dg-parede', 'vi:tonsilas': 'dg-boca', 'vi:lingua-paladar': 'dg-boca', 'vi:baco': 'linfatico', 'vi:veia-porta': 'digestorio-anexos', 'tp:canal-inguinal': 'dg-parede', 'tp:trigono-inguinal': 'dg-parede', 'tp:forame-omental': 'digestorio-anexos', 'tp:seio-cavernoso': 'meninges-vasc', 'nc:I': 'sentidos-orelha', 'nc:VIII': 'sentidos-orelha', 'nc:II': 'sentidos-olho', 'nc:III': 'sentidos-olho', 'nc:IV': 'sentidos-olho', 'nc:VI': 'sentidos-olho' };
// gincana, por número: até 7 telencéfalo, 8–16 e 41–43 tronco, 17–23 e 34–40 ventrículos, artérias e seios, 24–29 plexo braquial, 30–33 lombossacral
const gt = n => n < 8 ? ['diencefalo-telencefalo'] : n < 17 || n > 40 ? ['tronco-cerebelo'] : n < 24 || n > 33 ? ['meninges-vasc'] : n < 30 ? ['snp', 'musculos-ms'] : ['nervos-mi', 'snp'];
// fotos: região da peça (nome do grupo do cartão) → módulos
const FOTO = [[/^Coração/, 'cardio-coracao'], [/^Mediastino posterior/, 'topo-tronco', 'cardio-vasos'], [/^(Arco da aorta|Artérias da cabeça|Artérias carótidas|Modelo: ramos)/, 'cardio-vasos', 'topo-cabeca-pescoco'], [/^Vasos do membro/, 'cardio-vasos', 'topo-membros'], [/^Vasos do abdome/, 'cardio-vasos'], [/^Nervos do pescoço/, 'snp', 'topo-cabeca-pescoco'],
  [/^Faringe/, 'respiratorio', 'dg-boca'], [/^(Seios da face|Laringe|Pulmões|Pleuras)/, 'respiratorio'], [/^Cavidade oral/, 'dg-boca'], [/^(Esôfago|Intestino)/, 'digestorio-tubo'], [/^Fígado/, 'digestorio-anexos'], [/^Peritônio/, 'digestorio-anexos', 'dg-parede'],
  [/^Osteologia: crânio/, 'cranio'], [/^Osteologia: (coluna|esterno)/, 'coluna-torax'], [/^Osteologia: membro superior/, 'ossos-ms'], [/^Osteologia: pelve/, 'ossos-mi'], [/^Ligamentos/, 'articulacoes'],
  [/^(Tronco encefálico|Cerebelo)/, 'tronco-cerebelo'], [/^Telencéfalo/, 'diencefalo-telencefalo'], [/^Meninges/, 'meninges-vasc'], [/^Medula/, 'medula'], [/^Aorta e artérias da pelve/, 'gu-urinario', 'cardio-vasos'], [/^Escavações/, 'gu-fem', 'digestorio-anexos']];
const SISGU = { urinario: 'gu-urinario', 'genital-masc': 'gu-masc', 'genital-fem': 'gu-fem' };
const PLEXOMI = /plexo_lombar|n_femoral|n_obturatorio|n_isquiatico|n_sural|n_fibular/, HISTO = [[/cerebelo/, 'tronco-cerebelo'], [/medula|canal/, 'medula'], [/retina/, 'sentidos-olho'], [/coclea/, 'sentidos-orelha'], [/./, 'snp']];
// aba Cadáver
const AT = { 'ms|m': 'musculos-ms', 'mi|m': 'musculos-mi', 'tr|m': 'musculos-tronco', 'cp|m': 'musculos-cabeca', 'ms|e': 'ossos-ms', 'mi|e': 'ossos-mi', 'tr|e': 'coluna-torax', 'cp|e': 'cranio' };
const OLHO = /^(levantador-palpebra|obliquo-(inferior|superior)|reto-(medial|lateral|superior|inferior))$/;
const ATNE = [[/^(ventriculos|plexo-corioide)$/, 'meninges-vasc'], [/^(mesencefalo|bulbo|ponte|cerebelo)$/, 'tronco-cerebelo'], [/^(hipofise|pineal)$/, 'diencefalo-telencefalo', 'endocrino'], [/^(nervo-optico|quiasma-optico|trato-optico)$/, 'sentidos-olho', 'diencefalo-telencefalo'], [/./, 'diencefalo-telencefalo']];
const ATVI = [[/^(coracao|arterias-coronarias|veias-cardiacas|arterias-pulmonares|veias-pulmonares)$/, 'cardio-coracao'], [/^(tronco-celiaco|sistema-porta)$/, 'cardio-vasos', 'digestorio-anexos'], [/^mesenterica/, 'cardio-vasos', 'digestorio-tubo'], [/^(arteria|veia)-renal$/, 'cardio-vasos', 'gu-urinario'], [/^(figado|vesicula-biliar|pancreas)$/, 'digestorio-anexos'], [/^baco$/, 'linfatico', 'digestorio-anexos'], [/^bulbo-do-olho$/, 'sentidos-olho'], [/^orelha$/, 'sentidos-orelha'], [/^uretra$/, 'gu-urinario', 'gu-masc'], [/^suprarrenal$/, 'endocrino']];
const SISV = { cardiovascular: 'cardio-vasos', digestorio: 'digestorio-tubo', respiratorio: 'respiratorio', linfatico: 'linfatico', ...SISGU };
const FEM = /útero|vagina|clitóris|lábios|vestib|vestíb|tubas|ovário/i, MASC = /próstata|prostát|testículo|epidídimo|pênis|escroto|esponjosa|dúctulos/i;
const CLI = [[/hérnia|Hesselbach|bainha do reto|anel inguinal/i, 'dg-parede', 'topo-tronco'], [/recesso esfeno|meato nasal|hiato semilunar|bolha/i, 'respiratorio'], [/ptério/, 'meninges-vasc', 'cranio'], [/úmero/, 'ossos-ms', 'snp'], [/fíbula/, 'ossos-mi', 'nervos-mi'], [/diafragma/, 'musculos-tronco', 'topo-tronco'], [/hepatoduodenal/, 'digestorio-anexos'], [/septomarginal|dominância/, 'cardio-coracao'], [/útero|peritoneal na mulher/, 'gu-fem']];
const NIVMI = /ilioinguinal|genitofemoral|femoral|obturatório|lombossacral|glúteo|isquiático|tibial|fibular|pudendo|pélvicos/;
const BL = { 'Parede anterior do abdome': ['dg-parede'], 'Tronco celíaco': ['digestorio-anexos', 'cardio-vasos'], 'Vasos mesentéricos': ['digestorio-tubo', 'cardio-vasos'], 'Parede posterior do abdome': ['gu-urinario', 'cardio-vasos'], 'Dorso': ['musculos-tronco'], 'Ombro e escápula': ['musculos-ms', 'topo-membros'], 'Axila e braço': ['topo-membros', 'musculos-ms'], 'Punho e mão': ['articulacoes', 'topo-membros'], 'Coração e grandes vasos': ['cardio-coracao', 'cardio-vasos'], 'Cavidade oral': ['dg-boca'], 'Faringe e cavidade nasal': ['dg-boca', 'respiratorio'], 'Fossa infratemporal': ['topo-cabeca-pescoco'], 'Pescoço': ['topo-cabeca-pescoco'], 'Órbita': ['sentidos-olho'], 'Nervos cranianos': ['snp'], 'Encéfalo': ['meninges-vasc'], 'Períneo': ['gu-masc', 'gu-fem'], 'Vísceras pélvicas': ['gu-fem', 'gu-masc', 'gu-urinario'], 'Diafragma da pelve, nervos e vasos': ['gu-urinario', 'gu-masc', 'gu-fem', 'cardio-vasos'] };
const um = (L, t) => { const r = L.find(x => x[0].test(t)); return r ? r.slice(1) : null; };
function cadaver(c) {
  const d = c.dk, r = d.slice(3);
  if (d === 'at-ne') return um(ATNE, c.k); if (d === 'at-vi') return um(ATVI, c.k) || [SISV[c.sys]];
  if (d.startsWith('at-')) { if (OLHO.test(c.k)) return ['sentidos-olho', 'musculos-cabeca']; if (c.k === 'osso-do-quadril') return ['ossos-mi']; if (/ligamento-|membrana-|retinaculo/.test(c.k)) return ['articulacoes', AT[r + '|e']]; const x = AT[`${r}|${c.sys === 'muscular' ? 'm' : 'e'}`]; return c.grp === 'Abdome' && c.sys === 'muscular' ? [x, 'dg-parede'] : [x]; }
  if (d.startsWith('ac-')) return [{ cr: 'cranio', ms: 'ossos-ms', mi: 'ossos-mi', tr: 'coluna-torax' }[r]];
  if (d === 'embrio') return /Coração/.test(c.grp) ? ['cardio-coracao', 'cardio-vasos'] : /Tubo/.test(c.grp) ? ['dg-embrio', 'respiratorio'] : /Arcos/.test(c.grp) ? /^(martelo|estribo)/i.test(c.f) ? ['sentidos-orelha'] : /^tonsila/i.test(c.f) ? ['linfatico', 'dg-boca'] : /laríngeo|laringe|cartilagens|cricotire/i.test(c.f) ? ['respiratorio'] : /^(glândula|timo|lobo piramidal)/i.test(c.f) ? ['endocrino'] : /estilofar/i.test(c.f) ? ['dg-boca'] : ['musculos-cabeca'] : /suprarrenal/.test(c.f) ? ['endocrino'] : FEM.test(c.f) && MASC.test(c.f) ? ['gu-fem', 'gu-masc'] : FEM.test(c.f) ? ['gu-fem'] : MASC.test(c.f) || /utrículo/.test(c.f) ? ['gu-masc'] : ['gu-urinario'];
  if (d === 'forames') return ['cranio', 'snp']; if (d === 'musculos') return c.grp === 'Períneo' ? ['gu-masc', 'gu-fem', 'musculos-tronco'] : c.grp === 'Laringe' ? ['respiratorio'] : ['dg-boca'];
  if (d === 'fibras') return ['snp', 'tronco-cerebelo']; if (d === 'niveis') return NIVMI.test(c.f) ? ['nervos-mi', 'snp'] : ['snp', 'medula']; if (d === 'auton') return ['snp'];
  if (d === 'clinica') return um(CLI, c.f); if (d === 'fotos') return /coron/i.test(c.grp) ? ['cardio-coracao'] : ['diencefalo-telencefalo'];
  return BL[c.grp] || null;
}
const daRegra = c => {
  if (c.reg === 'cadaver') return cadaver(c);
  if (c.cat === 'cu') return c.mod && TEM(c.mod) ? [c.mod] : []; // do estudante: só o que nasceu de um grifo tem módulo
  if (c.cat === 'id') { if (SISGU[c.sys] && !/^(Aorta|Escavações)/.test(c.grp)) return [SISGU[c.sys]]; if (/^Histologia/.test(c.grp)) return um(HISTO, c.id); if (/^Plexos/.test(c.grp)) return PLEXOMI.test(c.id) ? ['nervos-mi', 'snp'] : ['snp']; return um(FOTO, c.grp.replace(/^Prática 2 · /, '')); }
  const p = c.id.split(':'), tb = TB[p[0] + ':' + p[1]], so = L => tb && !L.includes(tb) ? [...L, tb] : L;
  if (['oi', 'nv', 'fn'].includes(c.cat)) return c.grp === 'Cabeça · Extrínsecos do bulbo do olho' ? ['sentidos-olho', 'musculos-cabeca'] : /abdome$/.test(c.grp) ? [MM[c.reg], 'dg-parede'] : /Mastigação/.test(c.grp) ? [MM[c.reg], 'dg-boca'] : /Assoalho/.test(c.grp) ? [MM[c.reg], 'gu-fem', 'gu-masc'] : [MM[c.reg]];
  if (c.cat === 'ac') return OSSO[c.reg]; if (c.cat === 'tp') return so([/^(Membro)/.test(c.grp) ? 'topo-membros' : /^Tronco/.test(c.grp) ? 'topo-tronco' : TOPO.cabeca]);
  if (c.cat === 'gt') return gt(+c.id.replace(/\D/g, '')); if (c.cat === 'nc') return so(p[2] === 'o' ? ['snp', 'tronco-cerebelo', 'cranio'] : ['snp']);
  if (c.cat === 'px') return /lombar|sacral/.test(c.grp) ? ['nervos-mi', 'snp'] : ['snp'];
  if (c.cat === 'em' || c.cat === 'ne') { const d = NEU[c.grp] || 'diencefalo-telencefalo', L = so([d]); return c.cat === 'em' && d !== 'sn-organizacao' ? [...L, 'sn-organizacao'] : L; }
  if (VISC[c.grp]) return so([VISC[c.grp]]);
  return null;
};
export const modsDe = c => daRegra(c) || [];
// questões escritas (js/quizgen.js, data/questions.json): sem cartão equivalente, vão pela tabela; as de GU, pelo sistema
const Q = { 'musculos-ms': 'c1 c2 c3 c4 vf1 as2', 'musculos-mi': 'c5 c6 c18', 'diencefalo-telencefalo': 'c7 c11 vf3 as1', 'tronco-cerebelo': 'c8 c19', 'sn-organizacao': 'c9 c10 vf4', 'meninges-vasc': 'c12', 'musculos-tronco': 'c13 c14', cranio: 'c15 as3', medula: 'c20', 'topo-membros': 'c16', 'musculos-cabeca': 'c17 vf2', 'ossos-mi': 'vf5', 'cardio-coracao': 'cv1 cv2 cv3 cv4 cvf1 cvf2', 'cardio-vasos': 'cv5 cv6 cv7', respiratorio: 'rp1 rp2 rp3 rp4 rp5 rpf1 rpf2', 'digestorio-tubo': 'dg1 dg2 dg5 dg7 dgf2', 'digestorio-anexos': 'dg3 dg4 dg6 dgf1', 'dg-parede': 'pa1 pa2 pa3 pa4 pa5', 'dg-boca': 'bo1 bo2 bo3', 'dg-embrio': 'em1 em2 em3' };
const QM = Object.fromEntries(Object.entries(Q).flatMap(([m, t]) => t.split(' ').map(i => [i, m])));
export const escrita = q => q.reg === 'gu' ? SISGU[q.sys] : QM[q.id];
export const REGIOES = [
  { id: 'ms', n: 'Membro superior', mods: ['ossos-ms', 'musculos-ms', 'snp', 'topo-membros'] }, { id: 'mi', n: 'Membro inferior', mods: ['ossos-mi', 'musculos-mi', 'nervos-mi', 'topo-membros'] },
  { id: 'tr', n: 'Tronco', mods: ['coluna-torax', 'musculos-tronco', 'dg-parede', 'topo-tronco'] }, { id: 'cp', n: 'Cabeça e pescoço', mods: ['cranio', 'musculos-cabeca', 'topo-cabeca-pescoco', 'dg-boca'] }];

// ---------- datas ----------
const H4 = 4 * 36e5, num = x => +x || 0;
const di = k => { const [y, m, d] = String(k).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); }, jaD = new Map(), dk = n => { let x = jaD.get(n); if (!x) jaD.set(n, x = new Date(n * 864e5).toISOString().slice(0, 10)); return x; }, sem = n => (n + 4) % 7;
const diaDe = t => { const d = new Date(t - H4); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }; // dia de estudo de uma hora

// ---------- banco ----------
// de cada módulo: T = cartões de texto; P = uma foto por estrutura (músculos não têm foto de peça: valem as imagens do Atlas)
const hsh = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
// Os cartões de cada módulo ficam em ordem de importância: quando o tempo é curto, entram os primeiros. Conta mais o que o resumo destaca
// (`onde` de data/modules.json), o que tem mais fotos e questões, e o que mais se pergunta (inervação e ação antes de origem e inserção)
const PESO = { nv: 3, fn: 3, cl: 2, tp: 2, nc: 3, px: 2, gt: 2, ne: 2, ac: 1, ir: 1, vi: 1, em: 1, oi: 0, cv: 0 }, liso = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)|^m\. /g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export async function conjuntos(cards, pausa, onde) {
  const X = new Map(MODS.map(m => [m.id, { T: [], P: [], tb: [], A: [], f: new Map() }])), I = new Map(), N = new Map(), nota = new Map(), O = new Set(Object.values(onde || {}).flat().map(l => l.split('>')[0])); let n = 0;
  for (const c of cards) if (c.cat === 'id' && c.name) N.set(c.name, (N.get(c.name) || 0) + 1);
  for (const c of cards) {
    if (pausa && !(++n & 63)) await pausa(); const L = modsDe(c); if (!L.length) continue; const k = camada(c); I.set(c.id, L);
    if (k === 't' || c.cat === 'cv') nota.set(c.id, (PESO[c.cat] || 0) + (O.has(liso(c.name)) ? 3 : 0) + Math.min(3, N.get(c.name) || 0));
    L.forEach((m, i) => { const x = X.get(m); if (!x) return; if (k === 't') (i ? x.tb : x.T).push(c.id); else if (k === 'a' && c.cat === 'cv') x.tb.push(c.id); else if (!i && k === 'f') { const v = x.f.get(c.k); if (!v) x.f.set(c.k, [c.id, 1]); else { v[1]++; if (hsh(c.id) < hsh(v[0])) v[0] = c.id; } } else if (!i && k === 'a' && /^at-/.test(c.dk)) x.A.push(c.id); });
  }
  for (const [, x] of X) { if (x.T.length < 10) x.T.push(...x.tb); x.T = x.T.map((c, i) => [nota.get(c) || 0, i, c]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(y => y[2]); x.P = x.f.size ? [...x.f.values()].sort((a, b) => b[1] - a[1]).map(y => y[0]) : x.A; x.sT = new Map(x.T.map((c, i) => [c, i])); x.sP = new Map(x.P.map((c, i) => [c, i])); delete x.tb; delete x.A; delete x.f; }
  return { X, I };
}
let B = null;
export async function ligaBanco(cards, pausa) { const onde = await load('data/modules.json').then(m => m.onde).catch(() => null); B = await conjuntos(cards, pausa, onde); memo.clear(); }
export const temBanco = () => !!B;

// ---------- progresso por módulo ----------
// Do banco, quando ele já chegou; senão do que ficou anotado neste aparelho (o Início não espera o banco); senão, das contagens de js/guia_dados.js
const NOTA = 'corpus-guia', memo = new Map(); let versao = '', NT = null;
const nota = () => { if (NT) return NT; try { NT = JSON.parse(localStorage.getItem(NOTA)); } catch { } return NT ||= { m: {}, r: {}, h: {} }; };
const guarda = (campo, k, v) => { const n = nota(); if (JSON.stringify(n[campo][k]) === JSON.stringify(v)) return; n[campo][k] = v; const L = Object.keys(n[campo]); if (campo !== 'm' && L.length > 24) delete n[campo][L[0]]; clearTimeout(guarda.t); guarda.t = setTimeout(anota, 400); };
const anota = () => { try { localStorage.setItem(NOTA, JSON.stringify(nota())); } catch { } };
// quem fecha o app logo depois de estudar deixa a nota em dia: é dela que o próximo dia sai enquanto o banco não chega
const fecha = () => { if (B) { const L = guias(); if (L.length) { resumo(); L.forEach(g => revisoes(g.mods)); } } if (guarda.t) anota(); };
globalThis.addEventListener?.('pagehide', fecha); globalThis.document?.addEventListener?.('visibilitychange', () => { if (document.hidden) fecha(); });
const lembra = (k, f) => { const v = S.st.updatedAt + '|' + Object.keys(S.st.srs).length; if (v !== versao) { memo.clear(); versao = v; } let x = memo.get(k); if (x === undefined) memo.set(k, x = f()); return x; };
const firme = (s, prova) => s.s === 'rev' && s.r >= 3 && (s.i >= 6 || prova && diaDe(s.d) >= prova);
const pct = id => Math.min(100, num((S.st.theory[id] || {}).p));
export function resumo() {
  return lembra('resumo', () => { const o = {}, st = S.st.srs;
    for (const m of MODS) {
      let v = B ? null : nota().m[m.id];
      if (B) { const x = B.X.get(m.id), c = L => { let a = 0, f = 0; for (const i of L) if (st[i]) { a++; if (firme(st[i])) f++; } return [a, f]; }; v = [...c(x.T), ...c(x.P)]; guarda('m', m.id, v); }
      const [vt, ft, vp, fp] = v || [0, 0, 0, 0], p = pct(m.id);
      o[m.id] = { p, lido: p >= 90, min: m.min, ler: p >= 90 ? 0 : Math.max(1, Math.round(m.min * (1 - p / 100))), nt: m.nt, vt, ft, np: m.np, vp, fp, total: m.nt, novos: Math.max(0, m.nt - vt), vistos: vt, firmes: ft, rever: vt - ft, fotos: m.np, q: m.q, lab: m.lab };
    } return o; });
}
// cartões de um módulo conforme o tipo da prova; módulo sem cartão de texto treina com questões, ou com fotos quando nem isso há
const usa = (m, tipo) => tipo === 't' ? m.nt >= 10 ? 'T' : m.q >= 10 ? '' : 'P' : tipo === 'p' ? m.np >= 8 || !m.nt ? 'P' : 'T' : 'TP';
const quais = (id, tipo) => { const x = B.X.get(id), u = usa(M.get(id), tipo); return i => u.includes('T') && x.sT.has(i) || u.includes('P') && x.sP.has(i); };
// cartões de um passo de novos: só texto ou só fotos, e só os `top` mais importantes
const doPasso = (x, tipo) => { if (!x.so) return quais(x.mods[0], tipo); if (x.so === 'TP') { const a = doPasso({ ...x, so: 'T' }), b = doPasso({ ...x, so: 'P', top: x.tf }); return i => a(i) || b(i); } const r = B.X.get(x.mods[0])['s' + x.so], top = x.top || 1e9; return i => r.has(i) && r.get(i) < top; };
const soma2 = (r, m, tipo, a, b) => { const u = usa(m, tipo); return (u.includes('T') ? r[a] : 0) + (u.includes('P') ? r[b] : 0); };
// um cartão já visto entra nas revisões da prova pelo módulo dono, ou por ter sido estudado num módulo que toma cartões emprestados
const doGuia = (c, mods) => { const L = B.I.get(c) || []; return L.some((m, i) => mods.has(m) && (!i || B.X.get(m).sT.has(c))); };
// revisões marcadas: [[dia, intervalo, último dia, quantos]]
function revisoes(mods) {
  const k = [...mods].sort().join(), S0 = new Set(mods); if (!B) return nota().r[k] || [];
  return lembra('rev:' + k, () => { const g = new Map(), hj = diaDe(Date.now()); for (const [i, s] of Object.entries(S.st.srs)) { if (!B.I.has(i) || !doGuia(i, S0)) continue; let d = s.s === 'rev' ? Math.max(hj - 1, Math.min(hj + 180, diaDe(s.d))) : hj - 1; if (d > hj + 60) d -= (d - hj) % 5; const u = diaDe(s.last || 0), x = [d, s.i < 2 ? 1 : s.i < 6 ? 3 : s.i < 15 ? 8 : s.i < 40 ? 20 : 60, u > hj - 8 ? u : 0], q = x.join(); g.set(q, [...x, (g.get(q) || [0, 0, 0, 0])[3] + 1]); } const L = [...g.values()].sort((a, b) => a[0] - b[0]); guarda('r', k, L); return L; });
}

// ---------- estado ----------
const T = () => S.st.guias || {}, linha = k => { const x = T()[k]; return x && !x.off ? x : null; }, poe = (k, v) => { const g = S.st.guias ||= {}; g[k] = { ...v, t: Math.max(Date.now(), num((g[k] || {}).t) + 1) }; };
const bruto = () => Object.entries(T()).filter(([k, x]) => !k.includes(':') && !x.off && Array.isArray(x.mods) && Array.isArray(x.min)).map(([k, x]) => ({ ...x, id: k }));
const ordem = (a, b) => (a.prova || '9') < (b.prova || '9') ? -1 : (a.prova || '9') > (b.prova || '9') ? 1 : a.id < b.id ? -1 : 1;
export const todosGuias = () => bruto().sort(ordem);
// ativos: até o dia seguinte ao da prova ele ainda aparece (é quando se pergunta como foi), mas não gera mais dia
export const guias = (now = Date.now()) => { const h = diaDe(now); return todosGuias().filter(g => !g.fim && (!g.prova || di(g.prova) >= h)); };
export const guia = (now = Date.now()) => guias(now)[0] || null;
// provas que passaram e ainda não foram encerradas
export const passados = (now = Date.now()) => { const h = diaDe(now); return todosGuias().filter(g => !g.fim && g.prova && di(g.prova) < h); };
const limpaCfg = (c, now = Date.now()) => ({ nome: String(c.nome || '').slice(0, 80), prova: /^20\d\d-\d\d-\d\d$/.test(c.prova || '') ? c.prova : '', ini: c.ini || dk(diaDe(now)), mods: [...new Set((c.mods || []).filter(TEM))], min: Array.from({ length: 7 }, (_, i) => Math.max(0, Math.min(600, Math.round(num((c.min || [])[i]))))), tipo: ['t', 'p', 'tp'].includes(c.tipo) ? c.tipo : 't', ...(c.corte ? { corte: c.corte } : {}), ...(c.re ? { re: c.re } : {}), ...(c.fim ? { fim: c.fim } : {}) });
// guias que vêm num arquivo de cópia: só entra o que tem a forma certa; o anterior a "Apagar progresso" também volta
export function limpaGuias(o, ep = 0) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null; const R = {}, D = /^20\d\d-\d\d-\d\d$/, n = (x, a, b) => clamp(Math.round(num(x)), a, b), t = x => clamp(num(x.t), ep + 1, Math.max(ep + 1, Date.now()));
  const item = x => x && ['rev', 'ler', 'novos', 'sim', 'prat', 'conf'].includes(x.tipo) && Array.isArray(x.mods) && x.mods.some(TEM) ? { tipo: x.tipo, mods: x.mods.filter(TEM), n: n(x.n, 1, 999), min: n(x.min, 1, 600), ...(x.q && typeof x.q === 'object' ? { q: Object.fromEntries(Object.entries(x.q).filter(([k, v]) => /^g[a-z0-9]+$/.test(k) && Array.isArray(v)).map(([k, v]) => [k, [n(v[0], 0, 999), n(v[1], 0, 600)]])) } : {}), ...(x.tipo === 'ler' ? { de: n(x.de, 0, 100), ate: n(x.ate, 0, 100) } : {}), ...(x.aq ? { aq: 1 } : {}), ...(x.ant ? { ant: n(x.ant, 1, 999) } : {}), ...(['T', 'P', 'TP'].includes(x.so) ? { so: x.so, top: n(x.top, 1, 9999), ...(x.so === 'TP' ? { nf: n(x.nf, 1, 999), tf: n(x.tf, 1, 9999) } : {}) } : {}), ...(x.leve ? { leve: 1, p0: n(x.p0, 0, 100) } : {}), ...(x.cedo ? { cedo: 1 } : {}), o: n(x.o, 0, 99) } : null;
  for (const [k, x] of Object.entries(o)) {
    if (!/^g[a-z0-9]+(:[a-z](:[a-z0-9-]+)?)?$/.test(k) || !x || typeof x !== 'object') continue; if (x.off) { R[k] = { t: t(x), off: 1 }; continue; }
    const [, p, m] = k.split(':'); if (!p) { if (!D.test(x.ini) || !Array.isArray(x.mods) || !Array.isArray(x.min)) continue; const c = limpaCfg({ ...x, corte: x.corte && typeof x.corte === 'object' ? { leve: x.corte.leve ? 1 : 0, fora: [].concat(x.corte.fora || []).filter(TEM) } : 0, re: D.test(x.re) ? x.re : 0, fim: x.fim && typeof x.fim === 'object' ? { t: num(x.fim.t), como: ['bem', 'medio', 'mal'].includes(x.fim.como) ? x.fim.como : '' } : 0 }); if (c.mods.length) R[k] = { ...c, t: t(x) }; continue; }
    if (!D.test(x.dia) || m && p !== 'x' && !TEM(m)) continue; if (p === 'd') { if (Array.isArray(x.itens)) R[k] = { t: t(x), dia: x.dia, fase: String(x.fase || '').replace(/[^a-z]/g, ''), util: n(x.util, 0, 600), itens: x.itens.map(item).filter(Boolean) }; } else if ('lsvxa'.includes(p)) R[k] = { t: t(x), dia: x.dia, ...(x.nao ? { nao: 1 } : {}), ...(x.leve ? { leve: 1 } : {}) };
  }
  return Object.keys(R).length ? R : null;
}
// o dia congelado se refaz, guardando o que já foi feito nele
function refazHoje(now, menos) { const h = dk(diaDe(now)); for (const g of guias(now)) { const d = linha(g.id + ':d'); if (g.id !== menos && d && d.dia === h && !d.re) poe(g.id + ':d', { ...d, itens: d.itens.filter(x => feitoDe({ ...x, g: g.id, dia: h }, now) >= .95), re: 1 }); } }
export function cria(cfg, now = Date.now()) { refazHoje(now); const id = 'g' + uid(); poe(id, limpaCfg({ ...cfg, ini: dk(diaDe(now)) }, now)); save(); return id; }
export function muda(id, patch, now = Date.now()) { const g = linha(id); if (!g) return; refazHoje(now); poe(id, limpaCfg({ ...g, ...patch, re: dk(diaDe(now)) }, now)); save(); }
export function encerra(id, como = '', now = Date.now()) { const g = linha(id); if (!g) return; refazHoje(now, id); poe(id, { ...g, fim: { t: now, como } }); save(); }
export function apaga(id, now = Date.now()) { if (!T()[id]) return; refazHoje(now, id); for (const k of Object.keys(T())) if (k === id || k.startsWith(id + ':')) { const t = T()[k].t; S.st.guias[k] = { t: Math.max(Date.now(), num(t) + 1), off: 1 }; } save(); }
// "Fazer outro dia": a matéria principal de hoje fica para o próximo dia de estudo. Não mexe na ordem de importância. Devolve o módulo adiado, ou null
export function adia(g, now = Date.now(), mod) {
  const id = g && g.id || g, c = linha(id); if (!c) return null; const L = hoje(now).itens.filter(x => x.g === id && !x.ok && /ler|novos|conf/.test(x.tipo)); mod ||= assuntoDe(L); if (!mod || !L.some(x => x.mods[0] === mod)) return null;
  poe(`${id}:a:${mod}`, { dia: dk(diaDe(now)) }); refazHoje(now); hoje(now); return mod;
}
export const jaSei = (g, mod, sim = true, now = Date.now()) => { poe(`${g}:s:${mod}`, { dia: dk(diaDe(now)), ...(sim ? {} : { nao: 1 }) }); save(); };
// tarefa sem rastro no progresso (aquecer não mexe na agenda): quem a termina avisa aqui
export const fezTarefa = (item, now = Date.now()) => { poe(`${item.g}:x:${item.aq ? 'aq' : item.tipo}`, { dia: dk(diaDe(now)) }); save(); };

// ---------- planejador ----------
const NOVO = 25, REV = 11, QUEST = 75, EST = 60, FOLGA = .85, PASSO = 3; // segundos por cartão novo, revisão, questão e estação; menor passo, em minutos
const mi = (n, s) => Math.max(1, Math.round(n * s / 60)), cabeEm = (m, s) => Math.floor(m * 60 / s), bom = i => i < 2 ? 3 : Math.round(i * 2.5), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// Degraus até caber: [parte do prazo em que entra matéria nova, cartões de texto, fotos (na prova teórica e prática), revisão em % do dia].
// Primeiro menos fotos, depois a matéria se estende, depois só os cartões mais importantes. Se ainda não couber: leitura curta nos últimos da lista e, só então, módulos de fora
const PASSOS = [[.6, 1, 1, .4], [.6, 1, .6, .4], [.6, 1, .3, .4], [.7, 1, .3, .35], [.8, 1, .3, .35], [.8, .8, .3, .3], [.8, .6, .25, .3], [.8, .4, .2, .3]], CURTA = 10;

// dias de estudo de um guia, da âncora (criação ou última mudança) até a prova, e onde cada fase termina
function calendario(g, hj) {
  const livre = !g.prova, a = Math.min(hj, di(g.re || g.ini)); let p = livre ? di(g.ini) + 28 : di(g.prova); if (livre) while (p <= hj) p += 28;
  const E = []; for (let d = a; d < p && E.length < 400; d++) if (g.min[sem(d)] > 0) E.push(d);
  const n = E.length, V = !livre && n > 1 && E[n - 1] === p - 1 ? 1 : 0, En = livre || n < 7 ? 0 : clamp(Math.round(n * .1), 1, 6);
  return { p, E, n, V, En, livre, resta: E.filter(d => d >= hj).length };
}
const janela = (c, f) => c.livre ? c.n : c.n < 7 ? c.n - c.V : Math.max(1, Math.min(c.n - c.V - Math.max(1, Math.round(c.En * (f < 1 ? 1 : .5))), Math.round(c.n * f)));
// o que falta de cada módulo. curtas: quantos, do fim da lista, vão com leitura curta (a revisão final do resumo e as questões dele)
function trabalho(g, [, corte, cf], R, fora, curtas = 0) {
  const cort = g.corte || {}, F = new Set([...(cort.fora || []), ...(fora || [])]), L = g.mods.filter(m => !F.has(m)), fimL = new Set(L.filter(m => R[m].ler > CURTA + 4).slice(-curtas || L.length));
  return L.map(id => {
    const m = M.get(id), r = R[id], s = g.id && linha(`${g.id}:s:${id}`), ad = g.id && linha(`${g.id}:a:${id}`), sabe = !!(s && !s.nao), u = usa(m, g.tipo), leve = !!cort.leve, vaz = !u || !(u.includes('T') && m.nt || u.includes('P') && m.np);
    const tot = soma2(m, m, g.tipo, 'nt', 'np'), fir = soma2(r, m, g.tipo, 'ft', 'fp'), vis = soma2(r, m, g.tipo, 'vt', 'vp'), aT = u.includes('T') ? Math.ceil(m.nt * corte) : 0, aP = u.includes('P') ? Math.ceil(m.np * (u === 'TP' ? cf : corte)) : 0, novo = (a, v) => { const n = Math.max(0, a - v); return n < 8 ? 0 : n; }, T = novo(aT, r.vt), Pn = novo(aP, r.vp);
    let ler = sabe || leve && !(vaz && m.q < 10) ? 0 : r.ler; const [r0, r1] = m.rf || [80, 90], curta = ler > CURTA + 4 && (leve || curtas > 0 && fimL.has(id)); if (curta) ler = r.p >= r1 - 2 ? 0 : CURTA;
    const feitas = S.st.quizzes.reduce((a, q) => { const l = (q.cfg || {}).mods || []; return a + (l.length === 1 && l[0] === id ? num(q.n) : 0); }, 0), qz = vaz && m.q >= 10 && g.tipo !== 'p' ? Math.max(0, Math.min(20, m.q >> 1) - feitas) : 0;
    return { id, ler, curta, p0: r.p, de: r.lido || sabe ? 100 : curta ? Math.max(r.p, r0) : r.p, r1, min: m.min, T, P: Pn, aT, aP, xT: Math.max(0, (u.includes('T') ? m.nt : 0) - r.vt - T), xP: Math.max(0, m.np - r.vp - Pn), qz: qz < 5 ? 0 : qz, q: m.q, lab: m.lab, leve, adia: ad ? di(ad.dia) : 0, conf: ler > 0 && !leve && !curta && !(s && s.nao) && r.p < 20 && tot >= 12 && fir >= tot * .5 && m.q >= 10, visto: r.p > 0 || vis > 0 };
  });
}
const falta = w => w.ler + (w.T + w.P) * NOVO / 60 + w.qz * QUEST / 60;
const it = (g, tipo, mods, n, min, x) => ({ g, tipo, mods, n, min, ...x });

// um passo de cartões novos: só de texto ou só de fotos. Uma sobra pequena entra junto
function passoNovos(G, w, so, tem, cap, teto, top) { let n = Math.min(tem, cabeEm(cap, NOVO)); if (tem - n < 15) n = cabeEm(teto, NOVO) >= tem ? tem : Math.min(n, tem - 8); if (n < 8) return null; G.novos += n; return it(G.id, 'novos', [w.id], n, mi(n, NOVO), { so, top }); }
// matéria nova de um guia num dia: q minutos (teto: o que o dia ainda aguenta), até `vagas` passos
function aprende(G, q, teto, vagas, usou, d, unico) {
  const L = [], W = G.W.filter(w => w.adia !== d); let nl = 0;
  const gasta = x => { q -= x.min; teto -= x.min; L.push(x); return true; };
  const poeNovos = (w, cap) => { // texto e fotos do mesmo módulo no mesmo dia são um passo só, com nf fotos
    const so = w.T && w.P && w.T + 8 <= cabeEm(cap, NOVO) ? 'TP' : w.T ? 'T' : 'P', x = passoNovos(G, w, so, so === 'TP' ? w.T + w.P : w[so], cap, teto, so === 'P' ? w.aP : w.aT); if (!x) return false; if (so === 'TP') { Object.assign(x, { nf: x.n - w.T, tf: w.aP }); w.P -= x.nf; w.T = 0; } else w[so] -= x.n; return gasta(x); };
  const poeSim = w => { if (usou.sim) return false; const n = Math.min(w.qz, cabeEm(teto, QUEST), Math.max(5, cabeEm(q, QUEST)), 15); if (n < 5) return false; w.qz -= n; if (w.qz < 5) w.qz = 0; usou.sim = 1; G.qs += n; return gasta(it(G.id, 'sim', [w.id], n, mi(n, QUEST))); };
  const livre = (w, so) => !w.ler && w[so] && !L.some(x => x.mods[0] === w.id && x.so);
  while (vagas > L.length && q >= PASSO) {
    const pend = W.find(w => livre(w, 'T')) || W.find(w => !w.T && livre(w, 'P')), pq = W.find(w => !w.ler && w.qz), le = nl < (unico ? 4 : 2) && W.find(w => w.ler);
    // primeiro os cartões do que já foi lido, deixando espaço para seguir a leitura
    if (unico && le && le.ler <= teto) { if (le.conf) le.conf = false; } // um dia só: primeiro passar por todos os resumos, depois os cartões
    else if (pend && poeNovos(pend, le && vagas - L.length > 1 && q >= 24 ? q * .6 : q)) continue;
    if (pq && poeSim(pq)) continue;
    if (!le || q < 12 && le.ler > q) break;
    if (le.conf) { const m = mi(5, QUEST); if (m > teto) break; gasta(it(G.id, 'conf', [le.id], 5, m)); le.conf = false; le.ler = 0; continue; }
    if (le.curta) { if (le.ler > teto) break; gasta(it(G.id, 'ler', [le.id], 1, le.ler, { de: le.de, ate: le.r1, leve: 1, p0: le.p0 })); le.ler = 0; nl++; continue; }
    // a leitura vai inteira se couber (com pequena folga); senão, em partes parecidas, nunca com uma sobra de poucos minutos
    let m = le.ler <= Math.min(teto * 1.08, q * 1.25) ? le.ler : Math.max(Math.min(12, le.ler), Math.round(le.ler / Math.ceil(le.ler / Math.min(teto, q)))); if (le.ler - m < 10 && le.ler <= teto) m = le.ler; if (m > teto * 1.08) break;
    const de = le.de, ate = m >= le.ler ? 100 : Math.round(de + (100 - de) * m / le.ler); le.ler -= m; le.de = ate; nl++; gasta(it(G.id, 'ler', [le.id], 1, m, { de, ate })); if (ate < 100) break;
  }
  return L;
}
const mods = G => G.W.map(w => w.id), soma = L => L.reduce((a, x) => a + x.min, 0);

// há cartão nesta prova? (introdução e cortes são só de leitura: não há com que aquecer)
const temCartao = g => g.mods.some(m => soma2(M.get(m), M.get(m), g.tipo, 'nt', 'np') > 0);
// revisões do mesmo dia e intervalo viram um grupo só (o último dia visto só importa se já é na reta final)
const junto = G => { const ini = G.c.E[Math.max(0, G.c.n - G.c.V - G.c.En)], o = new Map(); for (const c of G.R) { if (c.d > G.c.p && !c.ant) c.d = G.c.p + 1; const v = c.u >= ini - 2, k = c.d * 400 + c.i * 4 + (v ? 2 : 0) + (c.ant ? 1 : 0), x = o.get(k); if (x) x.n += c.n; else o.set(k, { ...c, u: v ? c.u : 0 }); } return [...o.values()]; };
// um dia inteiro de um guia. Anda o estado dele. cede: neste dia há outra prova ('prova': meio dia, sem treino) ou é a véspera dela ('vespera': só revisões, se a deste não estiver perto)
function umDia(X, d, r, gasto = 0, cede = '') {
  const vivos = X.filter(G => G.c.p > d), prova = X.filter(G => G.c.p === d && !G.c.livre), L = [], usou = {};
  for (const G of prova) if (!usou.aq && temCartao(G.g)) { usou.aq = 1; L.push(it(G.id, 'rev', G.g.mods, 12, 3, { aq: 1 })); }
  const dono = vivos[0]; if (!dono) return { fase: 'prova', util: L.length ? 3 : 0, itens: L };
  let U = Math.floor(dono.g.min[sem(d)] * FOLGA * (prova.length || cede === 'prova' ? .5 : 1)); if (!U) return { fase: prova.length ? 'prova' : 'folga', util: L.length ? 3 : 0, itens: L };
  const util = U; U = Math.max(0, U - gasto); const F = new Map(vivos.map(G => { const i = G.c.E.filter(x => x < d).length, resta = G.c.n - i; return [G, { i, resta, fase: G.c.V && resta === 1 ? 'vespera' : G.c.n === 1 && !G.c.livre && G.c.p === d + 1 ? 'unico' : i < G.jan ? 'aprender' : resta <= G.c.V + G.c.En ? 'ensaio' : 'consolidar' }]; }));
  // revisões vencidas, das provas mais próximas primeiro
  const f0 = F.get(dono).fase, pend = vivos.filter(G => ['aprender', 'unico'].includes(F.get(G).fase) && (cede !== 'vespera' || G.c.p - d < 4) && G.W.some(w => w.adia !== d && falta(w) >= PASSO)), aprende0 = pend.length > 0;
  for (const G of vivos) { const f = F.get(G); if (!G.final && !G.c.livre && (f.fase === 'ensaio' || f.fase === 'vespera') && G.c.n >= 3) { G.final = d; const J = Math.max(1, f.resta), N = [], ini = G.c.E[Math.max(0, G.c.n - G.c.V - G.c.En)]; for (const c of G.R) { if (c.d < G.c.p || c.u >= ini - 2) { N.push(c); continue; } for (let j = 0; j < J; j++) { const n = Math.floor(c.n / J) + (j < c.n % J); if (n) N.push({ ...c, n, d: G.c.E[f.i + j] ?? d, ant: 1 }); } } G.R = N; } }
  const venc = vivos.map(G => G.R.reduce((a, c) => a + (c.d <= d ? c.n : 0), 0)), tot = venc.reduce((a, b) => a + b, 0), capR = f0 === 'vespera' ? Math.min(U, 20) : U * (aprende0 ? dono.rv : f0 === 'consolidar' ? .7 : .6);
  let nr = Math.min(tot, cabeEm(capR, REV)); if (nr < 14) nr = 0; // 14 cartões são uns 3 minutos: menos que isso espera juntar
  if (nr) { const M0 = new Set(); let sobra = nr, ant = 0; vivos.forEach((G, k) => { let n = Math.min(sobra, venc[k]); if (!n) return; sobra -= n; mods(G).concat(G.g.mods).forEach(m => M0.add(m)); const N = []; for (const c of [...G.R].sort((a, b) => a.d - b.d || a.i - b.i)) { const x = c.d <= d ? Math.min(c.n, n) : 0; if (x) { n -= x; if (c.ant) ant += x; const i2 = c.ant ? c.i : bom(c.i); N.push({ n: x, i: i2, u: d, d: c.ant ? G.c.p + 1 : d + i2 }); } if (c.n > x) N.push({ ...c, n: c.n - x }); } G.R = N; }); const m = Math.max(1, mi(nr, REV)); L.push(it(dono.id, 'rev', [...M0], nr, m, ant ? { ant } : {})); U -= m; }
  if (f0 === 'vespera') { if (U >= 3 && temCartao(dono.g)) { L.push(it(dono.id, 'rev', dono.g.mods, 12, 3, { aq: 1 })); U -= 3; } }
  const vagas = () => (util >= 100 || f0 === 'unico' ? 6 : util >= 70 ? 5 : 4) - L.length, mR = L.reduce((a, x) => a + x.min, 0);
  // matéria nova: quem mais precisa por dia que falta; dois assuntos só em dia comprido
  const poe = A => { L.push(...A); U -= soma(A); return soma(A); };
  if (pend.length) {
    let q = Math.max(Math.min(U, 10), Math.min(U, util * r - mR - gasto)); const G = pend[0];
    if (f0 === 'unico' && G.W.some(w => w.curta) && !usou.sim) { treina(G, 10, 'sim'); q = Math.min(q, U); }
    poe(aprende(G, Math.min(q, U), U, vagas(), usou, d, f0 === 'unico'));
  }
  // todo dia tem pelo menos 5 cartões, se houver: revisões que já venceram, os do resumo que está sendo lido ou, sem isso, as próximas revisões
  const cinco = () => {
    if (f0 === 'vespera' || L.reduce((a, x) => a + (/rev|novos/.test(x.tipo) && !x.aq ? x.n : 0), 0) >= 5 || soma(L) + 3 > dono.g.min[sem(d)] - gasto) return;
    const p3 = n => Math.max(PASSO, mi(n, REV)), tr = n => { let k = n; for (const G of vivos) { const N = []; for (const c of G.R) { const x = c.d <= d ? Math.min(c.n, k) : 0; if (x) { k -= x; N.push({ n: x, i: bom(c.i), u: d, d: d + bom(c.i) }); } if (c.n > x) N.push({ ...c, n: c.n - x }); } G.R = N; } }, M1 = [...new Set(vivos.flatMap(G => G.g.mods))];
    if (tot >= 5) { const n = Math.min(tot, 13); tr(n); return poe([it(dono.id, 'rev', M1, n, p3(n))]); }
    for (const G of vivos) for (const w of G.W) for (const so of ['T', 'P']) { const x = L.find(y => y.tipo === 'ler' && y.mods[0] === w.id); if (w[so] < 5 || w.ler && !x) continue; const n = w[so] <= 12 ? w[so] : w[so] < 16 ? 5 : 8; w[so] -= n; G.novos += n; return poe([it(G.id, 'novos', [w.id], n, Math.max(PASSO, mi(n, NOVO)), { so, top: so === 'T' ? w.aT : w.aP })]); }
    const vis = vivos.reduce((a, G) => a + G.R.reduce((b, c) => b + c.n, 0), 0); if (vis >= 5) { const n = Math.min(vis, 14); poe([it(dono.id, 'rev', M1, n, PASSO, { ant: n, cedo: 1 })]); }
  };
  if (f0 !== 'unico') cinco();
  // treino no formato da prova, com o que já foi visto. As questões do prazo inteiro dão até três voltas no banco: a conta reparte o que falta pelos dias
  function treina(G, max, prefere, foco) {
    const p = G.g.tipo, f = F.get(G); let W = G.W.filter(w => w.visto || w.leve || !w.ler || f0 === 'unico'); if (!W.length) return false;
    const tenta = k => {
      if (usou[k] || !vagas()) return false; const c = k === 'sim' ? 'q' : 'lab', s = k === 'sim' ? QUEST : EST; let V = W.filter(w => w[c]), tot = V.reduce((a, w) => a + w[c], 0), teto = tot;
      if (k === 'sim') { teto = Math.max(10, Math.ceil((tot * 3 - G.qs) / Math.max(1, f.resta - 1))); if (foco) { const Z = V.filter(w => w.q >= 14 && (w.q * .7 * QUEST / 60 >= U * .55 || w.q >= 40)).sort((a, b) => (G.uq.get(a.id) || 0) - (G.uq.get(b.id) || 0)); if (Z.length > 1) { V = [Z[0]]; tot = Z[0].q; } } tot = Math.max(Math.floor(tot * .7), Math.min(tot, 10)); }
      const n = Math.min(max, tot, teto, cabeEm(U, s)); if (n < 5) return false; poe([it(G.id, k, V.map(w => w.id), n, mi(n, s))]); usou[k] = 1; if (k === 'sim') { G.qs += n; for (const w of V) G.uq.set(w.id, V.length > 1 ? G.uq.get(w.id) || 0 : d); } return true;
    };
    const Q = W.reduce((a, w) => a + w.q, 0), O = p === 'p' ? ['prat', 'sim'] : p === 't' ? ['sim', 'prat'] : f.i % 2 ? ['sim', 'prat'] : ['prat', 'sim']; if (prefere && p !== 'p') O.sort(a => a === prefere ? -1 : 1); return tenta(O[0]) || (p !== 't' || Q < 10) && tenta(O[1]);
  }
  // cartões que ficaram para trás nos cortes e, quando não há mais nada, as fotos na prova teórica. Nunca nos últimos dias
  function restantes(G, max) {
    if (F.get(G).resta <= 3 || !vagas() || U < 5) return false;
    for (const so of G.g.tipo === 'p' ? ['P', 'T'] : ['T', 'P']) for (const w of G.W) { const c = 'x' + so; if (w.ler || w.T || w.P || w[c] < 8 || w.adia === d || L.some(x => x.tipo === 'novos' && x.mods[0] === w.id && x.so === so)) continue; const x = passoNovos(G, w, so, w[c], Math.min(max, U), Math.min(max * 1.3, U), 1e4); if (x) { w[c] -= x.n; poe([x]); return true; } } return false;
  }
  if (f0 === 'unico') { if (U >= 7) treina(dono, 20); }
  else if (f0 === 'vespera') { if (soma(L) < 15 && U >= 13) treina(dono, 10); } // pouco a rever: umas questões, nada de matéria nova
  else if (!prova.length && (!cede || cede === 'vespera' && dono.c.p - d < 4)) for (const G of vivos) {
    const f = F.get(G), pr = G.g.tipo !== 't'; if (f.fase === 'vespera') continue;
    if (f.fase === 'ensaio') { treina(G, pr && G.g.tipo === 'tp' && U >= 24 ? cabeEm(U / 2, QUEST) : 40); if (U >= 7 && pr) treina(G, 40); continue; }
    const cons = !G.W.some(w => falta(w) >= PASSO), par = f.i % 2 === 0; if (cons && !par) restantes(G, 12);
    if (U >= 7) treina(G, cons ? util >= 60 ? 36 : 24 : 12, 0, cons && !par); if (U >= 10 && pr) treina(G, cons ? 20 : 10); if (cons && U >= util * .3) restantes(G, 15);
  }
  // cartões novos voltam no dia seguinte
  for (const G of vivos) { if (G.novos) G.R.push({ n: G.novos, i: 1, u: d, d: d + 1 }); G.novos = 0; if (G.R.length > 12) G.R = junto(G); for (const w of G.W) if (L.some(x => x.mods.includes(w.id) && x.tipo === 'ler')) w.visto = true; }
  const ordemT = { rev: 0, conf: 1 }; L.sort((a, b) => (ordemT[a.tipo] ?? 2) - (ordemT[b.tipo] ?? 2) || ((a.aq || 0) - (b.aq || 0)) * (prova.length ? -1 : 1));
  return { fase: prova.length ? 'prova' : f0 === 'vespera' ? f0 : aprende0 && L.some(x => /ler|novos|conf/.test(x.tipo)) ? 'aprender' : f0 === 'unico' || f0 === 'aprender' ? 'consolidar' : f0, util, itens: L };
}
// assunto do dia: o módulo em que se passa mais tempo; sem matéria nova, nenhum
const assuntoDe = L => { const o = {}; for (const x of L) if (/ler|novos|conf/.test(x.tipo) || x.tipo === 'sim' && x.mods.length === 1) o[x.mods[0]] = (o[x.mods[0]] || 0) + x.min + (x.tipo === 'ler' ? .5 : 0); return Object.entries(o).sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || ''; };

const qsDe = g => S.st.quizzes.reduce((a, q) => a + (g.id && (q.cfg || {}).guia === g.id ? num(q.n) : 0), 0);
// anda o calendário inteiro. hojeFeito: itens congelados de hoje
function simula(cs, hj, ate, passo, r, R, ops) {
  const base = (k, c, mods) => (ops.cx[k] ||= junto({ c, R: revisoes(mods).map(([d, i, u, n]) => ({ d: Math.max(hj, d), i, u, n })) })).map(x => ({ ...x }));
  const X = cs.map((g, k) => { const c = calendario(g, hj); return { id: g.id || 'novo', g, c, jan: janela(c, ops.todo && ops.todo[k] ? 1 : passo[k][0]), rv: passo[k][3], W: trabalho(g, passo[k], R, ops.fora && ops.fora[k], ops.leve && ops.leve[k]), R: base(k, c, g.mods), novos: 0, qs: qsDe(g), uq: new Map() }; });
  // módulo em dois guias: conta no da prova mais próxima
  if (ops.menos) for (const G of X) if (G.g.mods.some(m => ops.menos.has(m))) { G.R = base('so', G.c, G.g.mods.filter(m => !ops.menos.has(m))); G.W = G.W.filter(w => !ops.menos.has(w.id)); }
  const dias = [];
  for (let d = hj; d <= ate; d++) {
    let o;
    if (d === hj && ops.hoje) { o = { fase: ops.hoje.fase, util: ops.hoje.util, itens: ops.hoje.itens }; for (const x of o.itens) aplica(X, x, d); for (const G of X) { if (G.novos) G.R.push({ n: G.novos, i: 1, u: d, d: d + 1 }); G.novos = 0; } }
    else o = umDia(X, d, r, d === hj ? ops.gasto || 0 : 0, ops.cede && ops.cede.get(d));
    if (d === hj && ops.antes) o.itens = [...ops.antes, ...o.itens];
    dias.push({ dia: dk(d), fase: o.fase, util: o.util, usa: o.itens.reduce((a, x) => a + x.min, 0), assunto: assuntoDe(o.itens), itens: o.itens });
  }
  return { dias, X, sobra: X.map(G => G.W.filter(w => falta(w) >= PASSO)) };
}
// o dia congelado, já descontado do que foi feito, visto como terminado
function aplica(X, x, d) {
  const G = X.find(y => y.id === x.g); if (x.tipo === 'rev') { if (x.aq) return; const t = x.q ? (x.q[X[0].id] || [0])[0] : x.n; let n = Math.max(0, t - Math.round(t * (x.feito || 0))); for (const Y of X) { const N = []; for (const c of Y.R) { const q = c.d <= d ? Math.min(n, c.n) : 0; if (q) { n -= q; N.push({ n: q, i: bom(c.i), u: d, d: d + bom(c.i) }); } if (c.n > q) N.push({ ...c, n: c.n - q }); } Y.R = N; } return; }
  if (!G) return; const w = G.W.find(y => y.id === x.mods[0]); if (!w) return;
  if (x.tipo === 'ler' && w.ler) { if (x.leve || x.ate >= 100) { w.ler = 0; w.de = 100; } else if (x.ate > w.de) { w.ler = Math.max(1, Math.round(w.min * (100 - x.ate) / 100)); w.de = x.ate; } w.visto = true; }
  if (x.tipo === 'conf' && !num((linha(`${x.g}:s:${w.id}`) || {}).nao)) { w.ler = 0; w.conf = false; } if (x.tipo === 'novos') { let n = Math.round(x.n * (1 - (x.feito || 0))); G.novos += n; for (const c of x.so === 'P' ? ['P', 'xP'] : x.so === 'T' ? ['T', 'xT'] : ['T', 'P']) { const k = Math.min(w[c], n); w[c] -= k; n -= k; if (w[c] < 8) w[c] = 0; } } if (x.tipo === 'sim') { G.qs += Math.round(x.n * (1 - (x.feito || 0))); if (x.mods.length === 1) { w.qz = Math.max(0, w.qz - x.n); G.uq.set(w.id, d); } }
}

const vazio = (estado, x = {}) => ({ estado, faltaMin: 0, fora: [], leves: [], corte: 1, dias: [], conta: { materia: 0, revisao: 0 }, ...x });
// Mais de uma prova: cada guia é planejado sozinho, com os seus dias e minutos, e os dias se juntam numa lista só. `so`: só o plano daquele guia (com id,
// ou 'novo'), já sabendo das outras provas: módulo que cai em duas fica com a mais próxima, e a véspera e o dia de uma prova são dela
export function plano(cfgs, { now = Date.now(), ate, hoje: cong, so } = {}) {
  const hj = diaDe(now), cs = (cfgs ? [].concat(cfgs) : guias(now)).map(g => ({ ...limpaCfg(g, now), id: g.id })).filter(g => !g.fim && g.mods.length).sort(ordem); if (!cs.length) return vazio('livre');
  if (cong === undefined && cs.every(g => g.id)) cong = congelado(cs, now);
  if (cs.length === 1) return planoUm(cs[0], { now, ate, cong });
  const L = cs.map((g, k) => { if (so && (g.id || 'novo') !== so) return null; const menos = new Set(cs.slice(0, k).filter(x => !x.prova || di(x.prova) > hj).flatMap(x => x.mods.filter(m => !((x.corte || {}).fora || []).includes(m)))), cede = new Map(); for (const x of cs.slice(0, k)) if (x.prova && x.prova !== g.prova) { const p = di(x.prova); cede.set(p, 'prova'); if (x.min[sem(p - 1)] && !cede.has(p - 1)) cede.set(p - 1, 'vespera'); }
    return planoUm(g, { now, ate, menos, cede, cong: cong && { ...(cong.hoje ? { hoje: cong.hoje } : {}), gasto: (cong.antes || []).reduce((a, x) => a + (x.q ? (x.q[g.id] || [0, 0])[1] : x.g === g.id ? x.min : 0), 0) } }); });
  return so ? L.find(Boolean) || vazio('livre') : juntaPlanos(cs, L, cong || {});
}
const FASES = ['prova', 'vespera', 'unico', 'aprender', 'ensaio', 'consolidar', 'folga'];
function juntaPlanos(cs, L, cong) {
  const dias = [], n = Math.max(...L.map(p => p.dias.length)), por = Object.fromEntries(cs.map((g, k) => [g.id || 'novo', L[k]]));
  for (let i = 0; i < n; i++) {
    const D = L.map(p => p.dias[i]).filter(Boolean), dia = D[0].dia; let fase, util, itens;
    if (!i && cong.hoje) ({ fase, util, itens } = cong.hoje);
    else { itens = juntaDia(D.map(d => d.itens)); util = D.reduce((a, d) => a + d.util, 0); const f = D.filter(d => d.itens.length || d.fase === 'prova').map(d => d.fase); fase = FASES.find(x => f.includes(x)) || D[0].fase; if (!i && cong.antes) itens = [...cong.antes, ...itens]; }
    itens.forEach(x => { x.id ||= idDe(x, dia); }); dias.push({ dia, fase, util, usa: soma(itens), assunto: assuntoDas(itens, cs), itens });
  }
  const est = dias.filter(d => d.itens.length && !['prova', 'folga'].includes(d.fase)), materia = est.filter(d => d.fase === 'aprender').length, nao = L.some(p => ['nao-cabe', 'sem-tempo'].includes(p.estado)), e0 = L[0].estado;
  return { estado: L.every(p => p.estado === 'sem-tempo') ? 'sem-tempo' : ['prova', 'unico'].includes(e0) ? e0 : nao ? 'nao-cabe' : e0 === 'folgado' && L.some(p => p.estado === 'justo') ? 'justo' : e0, faltaMin: L.reduce((a, p) => a + p.faltaMin, 0), fora: [...new Set(L.flatMap(p => p.fora))], leves: [...new Set(L.flatMap(p => p.leves))], corte: Math.min(...L.map(p => p.corte)), fotos: Math.min(...L.map(p => p.fotos ?? 1)), ritmo: Math.max(...L.map(p => p.ritmo ?? 1)), dias, conta: { materia, revisao: est.length - materia }, por };
}
// um dia de várias provas: as revisões são uma lista só, e as fotos e as questões misturadas também; o resto fica com a prova dele, na ordem das datas.
// q: quanto do passo é de cada prova, [quantos, minutos]
function juntaDia(L) {
  const cartoes = l => l.reduce((a, x) => a + (/rev|novos/.test(x.tipo) && !x.aq && !x.cedo ? x.n : 0), 0), tem = L.reduce((a, l) => a + cartoes(l), 0); let aq = 0, cedo = 0;
  L = L.map(l => l.filter(x => x.aq ? !aq++ : x.cedo ? tem < 5 && !cedo++ : true)); const com = f => { const A = L.flat().filter(f); if (A.length < 2) return A; const o = { ...A[0], mods: [...new Set(A.flatMap(x => x.mods))], n: 0, min: 0, q: {} }; for (const x of A) { o.n += x.n; o.min += x.min; o.q[x.g] = [x.n, x.min]; if (x.ant && x !== A[0]) o.ant = num(o.ant) + x.ant; } return [o]; };
  const eR = x => x.tipo === 'rev' && !x.aq && !x.cedo, eP = x => x.tipo === 'prat', eS = x => x.tipo === 'sim' && x.mods.length > 1, F = [com(eR), com(eP), com(eS)], junto = new Set(F.filter(l => l[0] && l[0].q).flatMap(l => L.flat().filter(l === F[0] ? eR : l === F[1] ? eP : eS)));
  const T = L.map(l => l.filter(x => !junto.has(x))), cab = x => x.tipo === 'rev', J = F.filter(l => l[0] && l[0].q).flat(); return [...J.filter(cab), ...T.flat().filter(cab), ...T.flat().filter(x => !cab(x)), ...J.filter(x => !cab(x))];
}
// assunto do dia: o da prova mais próxima que tem matéria nele
const assuntoDas = (L, cs) => { for (const g of cs) { const a = assuntoDe(L.filter(x => x.g === g.id)); if (a) return a; } return ''; };
// a parte de uma prova num dia que é de várias
export const parteDe = (itens, id) => itens.filter(x => x.q ? x.q[id] : x.g === id).map(x => x.q ? { ...x, n: x.q[id][0], min: x.q[id][1] } : x);
function planoUm(g, { now, ate, cong, menos, cede }) {
  const hj = diaDe(now), cs = [g], g0 = g, D0 = g0.prova ? di(g0.prova) - hj : 99; if (cs.length === 1 && D0 < 0) return vazio('passou');
  const C = cs.map(g => calendario(g, hj)), fim = Math.max(...C.map((c, k) => c.livre ? c.p - 1 : c.p)), lim = Math.min(fim, ate ? di(ate) : fim, hj + 400), R = resumo();
  const cx = {}, roda = (passo, r, ops = {}) => simula(cs, hj, fim > hj + 400 ? hj + 400 : fim, passo, r, R, { ...ops, cx, menos, cede, ...(cong || {}) });
  const semT = C.every((c, k) => c.resta === 0 && c.p > hj); if (semT) return vazio('sem-tempo', { dias: roda(cs.map(() => PASSOS[0]), 1).dias, fora: cs.flatMap(g => g.mods) });
  const N = cs.length, passo = cs.map(() => 0), P = () => passo.map(i => PASSOS[i]), ops = { fora: cs.map(() => []), leve: cs.map(() => 0), todo: cs.map(() => 0) }; let s = roda(P(), 1, ops);
  // cada guia desce os degraus até caber, um corte de cada vez; o menor número de leituras curtas e de módulos fora sai de uma busca por metades
  const mede = () => { s = roda(P(), 1, ops); return s; }, sobra = k => s.sobra[k].length > 0, unico = D0 === 1 && C[0].resta === 1, tp = g => g.tipo === 'tp';
  const menor = (max, poe, k) => { let lo = 1, hi = max; poe(hi); mede(); if (sobra(k)) return false; while (lo < hi) { const m = lo + hi >> 1; poe(m); mede(); sobra(k) ? lo = m + 1 : hi = m; } poe(hi); mede(); return true; };
  let nao = false, faltaMin = 0; if (D0) for (let v = 0; v < 2; v++) for (let k = 0; k < N; k++) {
    if (!sobra(k)) continue; const g = cs[k], ja = new Set((g.corte || {}).fora || []);
    while (sobra(k) && passo[k] < PASSOS.length - 1) { passo[k]++; if (!tp(g) && (passo[k] === 1 || passo[k] === 2)) continue; mede(); }
    const longos = g.mods.filter(m => !ja.has(m) && R[m].ler > CURTA + 4).length; if (sobra(k) && longos && !(g.corte || {}).leve && !ops.leve[k]) menor(longos, n => { ops.leve[k] = n; }, k);
    // com as leituras curtas pode voltar a caber mais cartão
    const sobe = () => { while (!sobra(k) && passo[k] > 4) { passo[k]--; mede(); if (sobra(k)) { passo[k]++; mede(); break; } } }; if (ops.leve[k]) sobe();
    if (sobra(k) && !ops.todo[k]) { ops.todo[k] = 1; mede(); }
    if (!sobra(k) || unico) continue; faltaMin += Math.round(s.sobra[k].reduce((a, w) => a + falta(w), 0) / 5) * 5; nao = true;
    // saem primeiro os que ainda têm trabalho, do fim da lista de importância; sempre fica pelo menos um
    const tira = g.mods.filter(m => !ja.has(m)).filter(m => s.X[k].W.some(w => w.id === m)).reverse(), pesa = new Set(roda(P(), 1, { ...ops, leve: cs.map(() => 0) }).X[k].W.filter(w => R[w.id].ler || falta(w) >= PASSO).map(w => w.id)), Z = tira.filter(m => pesa.has(m)); if (Z.length > 1 || tira.length > Z.length) menor(Math.max(1, tira.length > Z.length ? Z.length : Z.length - 1), n => { ops.fora[k] = Z.slice(0, n); ops.leve[k] = Math.min(ops.leve[k], longos); }, k);
    // com menos matéria, talvez não precise mais de leitura curta nem de tão poucos cartões
    if (!sobra(k)) { for (const n of [0, ops.leve[k] >> 1]) { const era = ops.leve[k]; if (n >= era) break; ops.leve[k] = n; mede(); if (!sobra(k)) break; ops.leve[k] = era; mede(); } sobe(); }
  }
  if (unico) nao = sobra(0);
  let r = 1; if (!unico && !s.sobra.some(x => x.length)) for (const x of [.92, .85]) { const t = roda(P(), x, ops); if (t.sobra.some(y => y.length)) break; r = x; s = t; }
  // no dia único só vale o que tem passo próprio
  const curtas = {}; for (const d of s.dias) for (const x of d.itens) if (x.leve) curtas[x.mods[0]] = 1;
  let fora = ops.fora.flat(); if (unico && nao) { const tem = new Set(s.dias.flatMap(d => d.itens).filter(x => /ler|novos|conf/.test(x.tipo)).flatMap(x => x.mods)); fora = cs[0].mods.filter(m => !tem.has(m) && s.X[0].W.some(w => w.id === m && falta(w) >= PASSO)); }
  fora = [...new Set([...cs.flatMap(g => (g.corte || {}).fora || []), ...fora])];
  const leves = [...new Set(s.X.flatMap(G => (G.g.corte || {}).leve ? mods(G) : G.g.mods.filter(m => curtas[m])))].filter(m => !fora.includes(m)), corte = Math.min(...P().map(p => p[1])), fotos = Math.min(1, ...P().filter((_, k) => tp(cs[k])).map(p => p[2]));
  const est = s.dias.filter(d => d.itens.length && !['prova', 'folga'].includes(d.fase)), materia = est.filter(d => d.fase === 'aprender').length;
  const estado = D0 === 0 ? 'prova' : unico ? 'unico' : nao ? 'nao-cabe' : !g0.prova ? 'livre' : D0 === 1 ? 'vespera' : corte < 1 || fotos < 1 || leves.length || ops.todo.some(Boolean) || r > .85 ? 'justo' : 'folgado';
  s.dias.forEach((d, i) => d.itens.forEach(x => { x.id ||= idDe(x, d.dia); }));
  return { estado, faltaMin: nao && !unico ? Math.max(5, faltaMin) : 0, fora, leves, corte, fotos, ritmo: r, dias: s.dias.slice(0, lim - hj + 1), conta: { materia, revisao: est.length - materia } };
}
const idDe = (x, dia) => [x.g, dia, x.tipo + (x.aq ? '-aq' : x.so === 'P' ? '-f' : ''), x.tipo === 'rev' ? '' : x.mods.length === 1 ? x.mods[0] : ''].join('|');

// ---------- hoje ----------
const doDia = now => lembra('log:' + diaDe(now), () => { const h = diaDe(now), o = { nw: new Set(), rv: new Set(), lab: 0 }; for (const l of S.st.log) { if (diaDe(l.t) !== h) { if (l.t < now - 2 * 864e5) break; continue; } if (l.k === 'card') (l.nw ? o.nw : o.rv).add(l.id); else if (l.k === 'lab') o.lab++; } for (const i of o.nw) o.rv.delete(i); return o; });
const quizHoje = (now, f) => S.st.quizzes.filter(q => diaDe(q.t) === diaDe(now) && ((q.cfg || {}).mods || []).length && f(q));
const conferiu = (m, now) => quizHoje(now, q => q.cfg.conf === m || q.cfg.mods.length === 1 && q.cfg.mods[0] === m && q.n === 5)[0];
function feitoDe(x, now) {
  const g = linha(x.g), hj = dk(diaDe(now)), m = x.mods[0], fx = linha(`${x.g}:x:${x.aq ? 'aq' : x.tipo}`); if (x.aq || fx && fx.dia === hj) return fx && fx.dia === hj ? 1 : 0; if (!g) return 0;
  if (x.tipo === 'ler' && x.leve) { const s = linha(`${x.g}:s:${m}`), p = pct(m); return p >= 90 || s && !s.nao ? 1 : clamp((p - num(x.p0)) / Math.max(4, (x.ate - x.de) * .8), 0, 1); }
  if (x.tipo === 'ler') { const s = linha(`${x.g}:s:${m}`), p = pct(m); return p >= 90 || s && !s.nao || p >= x.ate - 5 ? 1 : clamp((p - x.de) / Math.max(1, x.ate - x.de), 0, .99); }
  if (x.tipo === 'conf') return conferiu(m, now) ? 1 : 0;
  if (x.tipo === 'sim') { const n = quizHoje(now, q => !q.cfg.conf && q.cfg.mods.some(y => x.mods.includes(y))).reduce((a, q) => a + num(q.n), 0); return Math.min(1, n / x.n); }
  if (x.tipo === 'prat') return Math.min(1, doDia(now).lab / x.n);
  // cartões: só o banco diz de que módulo são; sem ele, vale o anotado
  if (!B) return num(nota().h[idDe(x, hj)]); const L = doDia(now), st = S.st.srs; let n = 0, resta = 0;
  if (x.tipo === 'novos') { const q = doPasso(x, g.tipo), c = B.X.get(m); for (const i of L.nw) if (q(i)) n++; if (n < x.n) for (const i of [...c.T, ...c.P]) if (!st[i] && q(i)) { resta = 1; break; } }
  else { const S0 = new Set(x.mods), f = venceHoje(x, now); for (const i of L.rv) if (doGuia(i, S0)) n++; if (n < x.n) for (const i in st) if (B.I.has(i) && doGuia(i, S0) && f(i, st[i])) { resta = 1; break; } }
  const v = n >= x.n || !resta ? 1 : n / x.n; guarda('h', idDe(x, hj), +v.toFixed(2)); return v;
}
// houve mesmo cartão respondido hoje neste passo? (não ter mais o que ver também conta como feito em feitoDe)
const mexeu = (x, now) => { if (!B || x.aq || !/rev|novos/.test(x.tipo)) return true; const L = doDia(now), q = x.tipo === 'novos' ? doPasso(x, (linha(x.g) || {}).tipo) : null, S0 = new Set(x.mods); for (const i of q ? L.nw : L.rv) if (q ? q(i) : doGuia(i, S0)) return true; return false; };
// dia sem nada vencido: os cartões da prova que voltariam primeiro, sem os já respondidos hoje
function cedo(x, now) { const S0 = new Set(x.mods), h = diaDe(now), st = S.st.srs, L = []; for (const i in st) if (B.I.has(i) && doGuia(i, S0) && diaDe(st[i].last || 0) < h) L.push([st[i].d, i]); const Q = new Set(L.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).slice(0, x.n).map(y => y[1])); return i => Q.has(i); }
// revisão de hoje: vencida ou, na reta final, cartão que só venceria depois da prova e ainda não foi visto nela
function venceHoje(x, now) {
  if (x.cedo) return cedo(x, now); const h = diaDe(now), gs = x.ant ? guias(now).filter(g => g.prova).map(g => [g, calendario(g, h)]).filter(([, c]) => c.n >= 3) : [], fin = gs.map(([g, c]) => ({ m: new Set(g.mods), p: c.p, ini: c.E[Math.max(0, c.n - c.V - c.En)], resta: Math.max(1, c.E.filter(d => d >= h).length) }));
  return (i, s) => s.s !== 'rev' || diaDe(s.d) <= h || fin.some(f => diaDe(s.d) >= f.p && diaDe(s.last) < f.ini - 2 && h >= f.ini && doGuia(i, f.m) && hsh(i + h) % f.resta === 0);
}
export function daTarefa(x, now = Date.now()) {
  if (!B) return () => false; const st = S.st.srs, h = diaDe(now), S0 = new Set(x.mods), g = linha(x.g) || {};
  if (x.tipo === 'novos') { const q = doPasso(x, g.tipo), nw = doDia(now).nw; return c => q(c.id) && (!st[c.id] || nw.has(c.id) || st[c.id].s === 'learn'); }
  if (x.aq) return c => !!st[c.id] && doGuia(c.id, S0);
  if (x.tipo === 'rev') { const f = venceHoje(x, now); return c => !!st[c.id] && doGuia(c.id, S0) && f(c.id, st[c.id]); }
  return c => modsDe(c).some(m => S0.has(m));
}
// leitura curta de um dia que ainda vem, aberta por "Adiantar amanhã": o leitor a trata como a de hoje e, percorrida, ela sai do plano
const AD = 'corpus-guia-adianta';
export const vaiAdiantar = x => { try { sessionStorage.setItem(AD, JSON.stringify({ g: x.g, id: x.id, tipo: x.tipo, mods: x.mods, n: x.n, min: x.min, de: x.de, ate: x.ate, leve: 1, p0: x.p0, dia: dk(diaDe(Date.now())) })); } catch { } };
export const adiantada = (mod, now = Date.now()) => { let x = null; try { x = JSON.parse(sessionStorage.getItem(AD)); } catch { } return x && x.mods[0] === mod && x.dia === dk(diaDe(now)) && linha(x.g) ? { ...x, feito: feitoDe(x, now), ok: feitoDe(x, now) >= .95 } : null; };
export const leuAdiantada = (mod, now = Date.now()) => { const x = adiantada(mod, now); if (x && x.ok && !linha(`${x.g}:s:${mod}`)) { poe(`${x.g}:s:${mod}`, { dia: x.dia, leve: 1 }); save(); } };
// 'já sei' e módulo que ficou lido: anotados com o dia
function confere(cs, now) {
  let novo = false; const h = dk(diaDe(now));
  for (const g of cs) { const d = linha(g.id + ':d'); if (d) for (const x of d.itens) if (x.leve && d.dia === h && !linha(`${g.id}:s:${x.mods[0]}`) && feitoDe({ ...x, g: g.id }, now) >= .95) { poe(`${g.id}:s:${x.mods[0]}`, { dia: h, leve: 1 }); novo = true; } }
  for (const g of cs) for (const m of g.mods) { if (pct(m) >= 90 && !linha(`${g.id}:l:${m}`) && g.ini <= h) { const t = num((S.st.theory[m] || {}).t); poe(`${g.id}:l:${m}`, { dia: t && t < now ? dk(diaDe(t)) : h }); novo = true; } if (!linha(`${g.id}:s:${m}`)) { const q = conferiu(m, now); if (q) { poe(`${g.id}:s:${m}`, { dia: h, ...(q.ok >= 4 ? {} : { nao: 1 }) }); novo = true; } } }
  return novo;
}
// d.sb: dia montado antes de o banco chegar, só com a nota deste aparelho (que pode estar velha). Vale até lá; com o banco, ele se refaz
function congelado(cs, now) {
  const h = dk(diaDe(now)), L = cs.map(g => linha(g.id + ':d')); if (!L.some(d => d && d.dia === h) || L.some(d => d && d.dia === h && (d.re || d.sb && B)) || L.some(d => !d || d.dia !== h)) return null;
  const itens = L.flatMap((d, k) => d.itens.map(x => ({ ...x, g: cs[k].id, id: idDe({ ...x, g: cs[k].id }, h) }))).map(x => ({ ...x, feito: feitoDe(x, now) })).sort((a, b) => num(a.o) - num(b.o)); return { hoje: { fase: L[0].fase, util: num(L[0].util), itens } };
}
const cru = ({ q, tipo, mods, n, min, de, ate, aq, ant, cedo, so, top, nf, tf, leve, p0 }, o) => ({ tipo, mods, n, min, ...(q ? { q } : {}), ...(tipo === 'ler' ? { de, ate } : {}), ...(so ? { so, top, ...(nf ? { nf, tf } : {}) } : {}), ...(leve ? { leve, p0 } : {}), ...(cedo ? { cedo } : {}), ...(aq ? { aq } : {}), ...(ant ? { ant } : {}), o });
const rota = x => x.tipo === 'ler' ? '#teoria-' + x.mods[0] : x.tipo === 'novos' ? '#flashcards-guia-novos:' + x.mods[0] : x.tipo === 'sim' ? '#simulados-guia' : x.tipo === 'conf' ? '#simulados-guia:' + x.mods[0] : x.tipo === 'prat' ? '#laboratorio-guia' : '#flashcards-guia-' + (x.aq ? 'aquece' : 'rev');
const feitoTodo = c => !!c && c.hoje.itens.length > 0 && c.hoje.itens.every(x => x.feito >= .95);
// o dia do guia já foi cumprido? Só olha o dia congelado: não cria nem grava nada (usado pela ofensiva)
export function cumpriu(now = Date.now()) { const cs = guias(now); return cs.length > 0 && feitoTodo(congelado(cs, now)); }
// o próximo dia com estudo, para a tela de dia feito: {dia, assunto, min, t: 'Amanhã, Grandes vasos, aorta e sistema porta, 43 minutos'}
export function proximoDia(now = Date.now()) {
  const h = diaDe(now), d = plano(null, { now }).dias.find(x => di(x.dia) > h && x.itens.length); if (!d) return null;
  const n = di(d.dia) - h, quando = n === 1 ? 'Amanhã' : n < 7 ? NS[sem(di(d.dia))].replace(/^./, c => c.toUpperCase()) : `Dia ${+d.dia.slice(8)}`, T = t => d.itens.some(x => x.tipo === t && !x.aq), partes = [T('rev') && 'revisão', T('sim') && 'questões', T('prat') && 'estações', T('novos') && 'cartões novos'].filter(Boolean);
  const o = d.fase === 'prova' ? 'é a prova' : d.assunto ? nomeMod(d.assunto) : junta(partes) || 'revisão'; return { dia: d.dia, fase: d.fase, assunto: d.assunto, min: d.usa, quando, o, t: d.fase === 'prova' ? `${quando} é a prova` : `${quando}, ${o}, ${d.usa} minutos` };
}
export function hoje(now = Date.now()) {
  const cs = guias(now), h = dk(diaDe(now)); if (!cs.length) return null;
  let novo = confere(cs, now), c = congelado(cs, now);
  if (!c) {
    const velhas = cs.map(g => linha(g.id + ':d')), rf = velhas.some(d => d && d.dia === h), sb = velhas.some(d => d && d.dia === h && d.sb), antes = rf ? velhas.flatMap((d, k) => d && d.dia === h ? d.itens.map(x => ({ ...x, g: cs[k].id })).filter(x => x.mods.some(m => cs.some(g => g.mods.includes(m))) && feitoDe(x, now) >= .95 && (!sb || mexeu(x, now))) : []) : [], gasto = antes.reduce((a, x) => a + x.min, 0);
    const p = plano(cs, { now, hoje: antes.length ? { antes, gasto } : null }), d = p.dias[0] || { fase: 'folga', util: 0, itens: [] }, px = p.dias.slice(1).filter(x => x.assunto).slice(0, 8).map(x => [x.dia, x.assunto]), v0 = velhas[0], rm = rf ? v0 && v0.rm && sb ? { ...v0.rm, mudou: destinos(v0.rm.mudou.map(x => [x.item.mods[0], x.era]), p) } : v0 && v0.rm : mudancas(cs, velhas, p, now);
    let ord = 0; const itens = d.itens.map(x => ({ g: x.g, c: cru(x, ord++) }));
    cs.forEach((g, k) => poe(g.id + ':d', { dia: h, fase: d.fase, util: d.util, itens: itens.filter(x => x.g === g.id).map(x => x.c), ...(k ? {} : { px, ...(rm ? { rm } : {}) }), ...(B ? {} : { sb: 1 }) })); novo = true; c = congelado(cs, now) || { hoje: { ...d, itens: [] } };
  }
  // dia do guia cumprido é dia aceso na ofensiva, mesmo que tenha sido só de leitura
  if (feitoTodo(c) && !(S.st.acesos ||= {})[h]) { S.st.acesos[h] = 1; novo = true; }
  if (novo) save();
  const itens = c.hoje.itens.map(({ o, ...x }) => ({ ...x, ok: x.feito >= .95, rota: rota(x) })), min = itens.reduce((a, x) => a + x.min, 0);
  return { dia: h, fase: c.hoje.fase, util: c.hoje.util, assunto: assuntoDas(itens, cs), itens, min, faltam: itens.reduce((a, x) => a + (x.ok ? 0 : Math.max(1, Math.round(x.min * (1 - x.feito)))), 0), pronto: itens.length > 0 && itens.every(x => x.ok), folga: c.hoje.fase === 'folga' };
}
// cartões novos do guia hoje; sem guia ou em dia de folga, vale o limite de sempre
export function cotaHoje(now = Date.now()) { const h = guias(now).length ? hoje(now) : null; return h && !h.folga ? h.itens.reduce((a, x) => a + (x.tipo === 'novos' ? x.n : 0), 0) : null; }

// ---------- dias passados ----------
// dia com estudo: 5 cartões, 5 minutos no site, uma prova ou um módulo terminado
export function estudou(g, now = Date.now()) {
  const a = di(g.ini), z = Math.min(diaDe(now), g.prova ? di(g.prova) : 1e9), o = new Set(), por = {}, em = k => { const d = di(k); if (d >= a && d <= z) o.add(k); };
  for (const l of S.st.log) if (l.k === 'card') { const d = diaDe(l.t); por[d] = (por[d] || 0) + 1; } for (const d in por) if (por[d] >= 5) em(dk(+d));
  for (const d in S.st.acesos || {}) em(d); for (const d in S.st.days || {}) if (S.st.days[d] >= 300) em(d); for (const q of [...S.st.quizzes, ...S.st.labRuns]) em(dk(diaDe(q.t))); for (const k in T()) if (k.startsWith(g.id + ':l:') && !T()[k].off) em(T()[k].dia); return o;
}
const destinos = (era, p) => { const L = []; for (const [m, k] of era) { const e = x => /ler|novos|conf/.test(x.tipo) && x.mods[0] === m, n = p.dias.find(y => y.itens.some(e)); if (n) L.push({ dia: n.dia, era: k, item: cru(n.itens.find(e), 0) }); } return L.sort((a, b) => a.dia < b.dia ? -1 : 1).slice(0, 5); };
// matéria dos dias em que não houve estudo e para onde ela foi
function mudancas(cs, velhas, p, now) {
  const g = cs[0], d = velhas[0]; if (!d || !g) return null; const h = diaDe(now), E = new Set(cs.flatMap(y => [...estudou(y, now)])), faltou = []; for (let x = di(d.dia); x < h; x++) if (cs.some(y => y.min[sem(x)] > 0 && x >= di(y.ini)) && !E.has(dk(x))) faltou.push(dk(x)); if (!faltou.length) return null;
  const era = new Map(); velhas.forEach(v => v && v.itens.forEach(x => { if (/ler|novos|conf/.test(x.tipo) && faltou.includes(v.dia)) era.has(x.mods[0]) || era.set(x.mods[0], v.dia); })); for (const [k, m] of d.px || []) if (faltou.includes(k) && !era.has(m)) era.set(m, k);
  return { faltou, mudou: destinos(era, p) };
}
export function remontou(now = Date.now()) { const g = guia(now); if (!g) return null; hoje(now); const d = linha(g.id + ':d'), v = linha(g.id + ':v'); return d && d.rm && (!v || v.dia < d.dia) ? d.rm : null; }
export function vistoAviso(now = Date.now()) { const g = guia(now); if (g) { poe(g.id + ':v', { dia: dk(diaDe(now)) }); save(); } }
// dias livres em todos os guias que valem naquele dia, até a prova ou até ele ser encerrado (a ofensiva não as conta como falta)
export function folgas() { const L = todosGuias().map(g => ({ a: di(g.ini), z: Math.min(g.prova ? di(g.prova) : 1e9, g.fim ? diaDe(g.fim.t) : 1e9), min: g.min })); return k => { if (!L.length) return false; const d = di(k); const A = L.filter(x => d >= x.a && d < x.z); return A.length > 0 && A.every(x => !x.min[sem(d)]); }; }

// ---------- a coluna ----------
const VERT = [...Array.from({ length: 7 }, (_, i) => 'C' + (i + 1)), ...Array.from({ length: 12 }, (_, i) => 'T' + (i + 1)), ...Array.from({ length: 5 }, (_, i) => 'L' + (i + 1))];
export function vertebra(g, now = Date.now()) {
  if (!g.prova) return null; const p = di(g.prova), a = di(g.ini), T0 = Math.max(1, p - a), porV = Math.ceil(T0 / 24), f = p - diaDe(now), de = x => 24 - Math.ceil(x / porV), i = f < 1 ? 24 : clamp(de(f), 0, 23), E = estudou(g, now), feitas = Array(24).fill(false); for (const k of E) { const x = p - di(k); if (x > 0) feitas[clamp(de(x), 0, 23)] = true; }
  return { total: 24, porV, ini: clamp(de(T0), 0, 23), hoje: i, feitas, nome: i > 23 ? 'Sacro' : VERT[i], faltam: Math.max(0, f) };
}

// ---------- preparo ----------
export function preparo(g) {
  const p = g.prova ? di(g.prova) : 0, R = resumo(), st = S.st.srs, fora = new Set((g.corte || {}).fora || []);
  const L = g.mods.filter(TEM).map(id => { const m = M.get(id), r = R[id], s = linha(`${g.id}:s:${id}`), total = soma2(m, m, g.tipo, 'nt', 'np'); let vis = soma2(r, m, g.tipo, 'vt', 'vp'), fi = soma2(r, m, g.tipo, 'ft', 'fp'); if (B && p) { const q = quais(id, g.tipo), x = B.X.get(id); fi = 0; for (const i of [...x.T, ...x.P]) if (st[i] && q(i) && firme(st[i], p)) fi++; } return { id, firme: fi, rever: vis - fi, nao: total - vis, total, lido: r.lido || !!(s && !s.nao && !s.leve), curta: !!(s && s.leve), p: r.p, fora: fora.has(id) }; });
  const C = L.filter(x => x.total), sim = S.st.quizzes.filter(q => q.t >= di(g.ini) * 864e5 && ((q.cfg || {}).mods || []).some(m => g.mods.includes(m))).reduce((a, q) => ({ ok: a.ok + num(q.ok), n: a.n + num(q.n) }), { ok: 0, n: 0 });
  return { mods: L, pronto: C.length ? C.reduce((a, x) => a + x.firme / x.total, 0) / C.length : 0, sim };
}

// ---------- quando não cabe ----------
const NS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], junta = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1], dias = n => n === 1 ? '1 dia' : n + ' dias';
function* escolhas(cfg, now) {
  const outros = guias(now).filter(g => g.id !== cfg.id), roda = patch => { const p = plano([{ ...cfg, ...patch }, ...outros], { now, hoje: null, so: cfg.id || 'novo' }); p.semLer = !!((patch.corte || cfg.corte || {}).leve); return { p, cabe: !['nao-cabe', 'sem-tempo'].includes(p.estado) && !(p.estado === 'unico' && p.fora.length > ((cfg.corte || {}).fora || []).length + ((patch.corte || {}).fora || []).length) }; };
  const ja = new Set((cfg.corte || {}).fora || []), base = roda({}); if (base.cabe) return []; const O = [], corta = p => { const L = p.leves.filter(m => !p.fora.includes(m)), v = []; if (L.length && !p.semLer) v.push(L.length === 1 ? 'leitura curta em 1 resumo' : `leitura curta em ${L.length} resumos`); if (p.corte < 1) v.push('só os cartões mais importantes'); else if (p.fotos < 1) v.push('menos fotos'); return junta(v); }, diz = ({ p, cabe }) => cabe && corta(p) ? `Cabe, com ${corta(p)}` : cabe ? p.conta.revisao ? `Cabe tudo, com ${dias(p.conta.revisao)} de revisão` : 'Cabe tudo, sem sobra para revisar' : (f => f.length === 1 ? `Ainda fica de fora: ${nomeMod(f[0])}` : `Ainda ficam ${f.length} resumos de fora`)(p.fora.filter(m => !ja.has(m)));
  const lig = cfg.min.filter(x => x > 0), alto = Math.max(...cfg.min, 0), igual = lig.length && lig.every(x => x === lig[0]);
  // tempo: o menor aumento, de 5 em 5 minutos, até 3 horas por dia
  if (lig.length) { const com = a => ({ min: cfg.min.map(x => x ? x + a : 0) }); let lo = 1, hi = Math.floor((180 - alto) / 5); if (hi >= 1 && (yield, roda(com(hi * 5))).cabe) { while (lo < hi) { const m = lo + hi >> 1; (yield, roda(com(m * 5))).cabe ? hi = m : lo = m + 1; } const patch = com(lo * 5), r = (yield, roda(patch)); O.push({ id: 'tempo', patch, t: igual ? `Estudar ${lig[0] + lo * 5} minutos por dia` : `Estudar mais ${lo * 5} minutos por dia`, s: diz(r), cabe: r.cabe }); } }
  const off = [1, 2, 3, 4, 5, 6, 0].filter(i => !cfg.min[i]); if (off.length) { const v = lig.length ? Math.round(lig.reduce((a, b) => a + b, 0) / lig.length / 5) * 5 : 40, patch = { min: cfg.min.map(x => x || v) }, r = (yield, roda(patch)); if (r.cabe || r.p.fora.length < base.p.fora.length) O.push({ id: 'dias', patch, t: off.length === 1 ? `Usar também ${[0, 6].includes(off[0]) ? 'os' : 'as'} ${NS[off[0]]}s` : off.length < 4 ? `Usar também ${junta(off.map(i => NS[i]))}` : 'Estudar todos os dias', s: diz(r), cabe: r.cabe }); }
  if (!(cfg.corte || {}).leve) { const patch = { corte: { ...(cfg.corte || {}), leve: 1 } }, r = (yield, roda(patch)); if (r.cabe || r.p.fora.length < base.p.fora.length) O.push({ id: 'leve', patch, t: 'Trocar a leitura por cartões e questões', s: r.cabe ? `Os resumos ficam só para consulta${corta(r.p) ? `. Entram ${corta(r.p)}` : ''}` : diz(r), cabe: r.cabe }); }
  // o que sai é sempre nomeado
  { let F = [...new Set(base.p.fora)].filter(m => !ja.has(m)); const L = cfg.mods.filter(m => !ja.has(m)); if (!F.length) F = [L[L.length - 1]]; let r = null, patch; for (; F.length < L.length;) { patch = { corte: { ...(cfg.corte || {}), fora: [...ja, ...F] } }; r = (yield, roda(patch)); if (r.cabe) break; const p = [...L].reverse().find(m => !F.includes(m)); if (!p || F.length + 1 >= L.length) break; F = [...F, p]; } F = cfg.mods.filter(m => F.includes(m)); if (r) O.push({ id: 'fora', patch, t: F.length === 1 ? 'Deixar um resumo de fora' : `Deixar ${F.length} resumos de fora`, s: junta(F.map(nomeMod)) + (r.cabe && corta(r.p) ? `. O resto cabe, com ${corta(r.p)}` : ''), fora: F, cabe: r.cabe }); }
  return O;
}
export function opcoes(cfg, now = Date.now()) { const g = escolhas(cfg, now); for (;;) { const x = g.next(); if (x.done) return x.value; } }
// as mesmas saídas, com uma pausa (respiro() de core.js) entre uma conta e outra: para não prender a tela com muitos módulos
export async function opcoesAos(cfg, pausa, now = Date.now()) { const g = escolhas(cfg, now); for (;;) { const x = g.next(); if (x.done) return x.value; await pausa(); } }
