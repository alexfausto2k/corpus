// Gerador de questões a partir do banco anatômico + questões escritas (clínicas e das provas).
import { load, shuffle, norm, fatias } from './core.js';
import { sinonimos } from './answer.js';
import { modsDe, escrita } from './guia.js';
import { S } from './store.js';

async function data() {
  const op = n => load(`data/${n}.json`).catch(() => null);
  const [mu, la, ne, lab, qs, gu, vi, rg, lab2, lab3, pra] = await Promise.all([...['muscles', 'landmarks', 'neuro', 'lab', 'questions', 'questions_gu', 'visceras', 'regioes'].map(n => load(`data/${n}.json`)), op('lab2'), op('lab3'), op('pratica')]);
  return { mu, la, ne, lab, qs, gu, vi, rg, lab2, lab3, pra };
}

// ---------- texto das questões ----------
// só a primeira letra vira minúscula (siglas, vértebras e números romanos ficam como estão)
const low = s => /^[A-ZÀ-Ú][a-zà-ú-]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
const cap = s => s[0].toUpperCase() + s.slice(1);
const full = s => s.replace(/\s*\((?:\d.. camada[^)]*|PAD|DAB|mnem[^)]*|pré-vertebral|transversoespinal|coluna [^)]*eretor)\)/g, '').trim().replace(/[.;:]$/, '');
// encurta sem cortar no meio de uma lista: primeiro por frase, depois por ponto e vírgula, nunca nos dois-pontos nem dentro de parênteses
function clip(s, max = 120) {
  s = full(s); if (s.length <= max) return s;
  const ini = s.split(/\.\s+(?=[A-ZÀ-Ú0-9])/)[0]; if (ini.length <= max && ini.length > 11) return ini;
  let n = 0, corte = 0; for (let i = 0; i < ini.length && (i <= max || !corte); i++) { if (ini[i] === '(') n++; else if (ini[i] === ')') n--; else if (ini[i] === ';' && !n) corte = i; }
  return corte > 11 ? ini.slice(0, corte) : ini;
}
// gênero e número pela primeira palavra: "do fígado", "da axila", "dos músculos"
const FEM = new Set('artéria base cabeça cavidade cápsula circunferência cisterna crista eminência espinha extremidade face fissura fossa fóvea glabela glândula hipófise impressão incisura lacuna laringe lâmina linha língua língula margem medula orelha órbita parte pata pia-máter ponte protuberância raiz região retina sela tabaqueira traqueia tróclea tuba tuberosidade valva veia vesícula aracnoide-máter dura-máter área ínsula placa axila'.split(' '));
const FEMP = new Set('áreas espinhas glândulas pleuras tonsilas valvas veias placas'.split(' '));
const MASP = new Set('brônquios colículos cornos corpos côndilos forames giros linfonodos nervos núcleos ossos placódios processos sulcos testículos ventrículos'.split(' '));
const artigo = n => { const w = n.split(/\s/)[0].toLowerCase(); return FEM.has(w) ? 'a' : FEMP.has(w) ? 'as' : MASP.has(w) ? 'os' : 'o'; };
const limpa = n => n.replace(/ \((estrutura|visão geral)\)$/, '');
const com = (prep, n) => prep + artigo(n) + ' ' + low(limpa(n));
// músculos: "do músculo braquial", "dos músculos interósseos palmares"
const nomeM = m => m.n.replace(/\s*\(\d+\)/, '').replace(/^Iliopsoas .*/, 'Iliopsoas').replace(/^Tríceps sural .*/, 'Tríceps sural');
const plural = m => /^(Lumbricais|Interósseos|Intercostais|Levantadores|Rotadores|Interespinais|Intertransversários)/.test(m.n);
const doM = m => `${plural(m) ? 'dos músculos' : 'do músculo'} ${low(nomeM(m))}`;
// verbos da ação concordam com a pergunta em todas as alternativas (senão o plural entrega a certa)
const VERB = { flete: 'fletem', ajuda: 'ajudam', estende: 'estendem', abduz: 'abduzem', aduz: 'aduzem', estabiliza: 'estabilizam', eleva: 'elevam', gira: 'giram', age: 'agem', retrai: 'retraem', roda: 'rodam', abaixa: 'abaixam', 'mantém': 'mantêm', tensiona: 'tensionam', comprime: 'comprimem', sustenta: 'sustentam', supina: 'supinam', auxilia: 'auxiliam', fixa: 'fixam', fecha: 'fecham', protrai: 'protraem', resiste: 'resistem', inclina: 'inclinam', 'opõe': 'opõem', leva: 'levam', everte: 'evertem', forma: 'formam', faz: 'fazem', traciona: 'tracionam', aproxima: 'aproximam', controla: 'controlam', desvia: 'desviam', puxa: 'puxam', enruga: 'enrugam', alarga: 'alargam', une: 'unem', permite: 'permitem' };
const VSING = Object.fromEntries(Object.entries(VERB).map(([a, b]) => [b, a]));
const concorda = (t, pl) => t.replace(/[A-Za-zÀ-ú]+/g, w => { const k = w.toLowerCase(), r = (pl ? VERB : VSING)[k]; return !r ? w : w[0] !== k[0] ? cap(r) : r; });

// ---------- quando duas alternativas dizem a mesma coisa ----------
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const VAZIAS = new Set('de do da dos das e o a os as no na nos nas em ao aos com por pelo pela pelos pelas um uma que se ou entre para sua seu suas seus ate mais principal principais certa medida ajuda ajudam auxilia forca fraca fracamente logo parte partes tendao pelo todas todos quando estiver esta sobre junto perto lado lados sobretudo classicamente bilateral unilateral'.split(' '));
const SIN = [[/\b(flex(ao|or|iona)|fletem?)\b/g, 'flete'], [/\bexten(sao|sor)\b|\bestende[m]?\b/g, 'estende'], [/\babdu\w*/g, 'abduz'], [/\badu\w*/g, 'aduz'], [/\b(gira|giram|roda|rodam|rotacao)\b/g, 'roda'], [/\b(inclina|inclinam)\b/g, 'flete'], [/\blateralmente\b/g, 'lateral'], [/\bmedialmente\b/g, 'medial'], [/\b(cotovelo|ulna)\b/g, 'antebraco'], [/\bquadril\b/g, 'coxa'], [/\bjoelho\b/g, 'perna'], [/\b(umero|ombro)\b/g, 'braco'], [/\bpunho\b/g, 'mao'], [/\btornozelo\b/g, 'pe'], [/\bhalux\b/g, 'halux'], [/\binversao\b|\binverte\b/g, 'inversao'], [/\beversao\b|\beverte\b/g, 'eversao'], [/\bdorsiflexao\b/g, 'dorsiflexao'], [/\bcostais?\b|\bcostelas?\b/g, 'costela']];
const lembra = f => { const M = new Map(); return (s, k) => { const c = k ? '1' + s : '0' + s; let v = M.get(c); if (v === undefined) M.set(c, v = f(s, k)); return v; }; }; // os mesmos textos são comparados centenas de vezes (o resultado não é alterado por quem usa)
const termos = lembra((s, acao) => { let t = fold(s); if (acao) for (const [a, b] of SIN) t = t.replace(a, b); return new Set(t.split(/[^a-z0-9]+/).filter(w => w && !VAZIAS.has(w)).map(w => /\d/.test(w) ? w : w.replace(/(oes|aes)$/, 'ao').replace(/ais$/, 'al').replace(/s$/, '').slice(0, 9))); });
const OPOSTOS = [['medial', 'lateral'], ['superior', 'inferior'], ['anterior', 'posterior'], ['maior', 'menor'], ['longo', 'curto'], ['proximal', 'distal'], ['proximal', 'media'], ['media', 'distal'], ['dorsal', 'plantar'], ['dorsal', 'palmar'], ['interna', 'externa'], ['interno', 'externo'], ['direito', 'esquerdo'], ['direita', 'esquerda'], ['flete', 'estende'], ['abduz', 'aduz'], ['eleva', 'abaixa'], ['superficial', 'profundo'], ['inversao', 'eversao'], ['mao', 'pe']];
// a e b coincidem em quase tudo (uma cabe na outra) e nada as opõe: não podem ser alternativas da mesma questão
function mesma(a, b, acao, lim = .67) {
  const A = termos(a, acao), B = termos(b, acao); if (!A.size || !B.size) return true;
  const so = (X, Y, w) => X.has(w) && !Y.has(w);
  if (OPOSTOS.some(([p, q]) => (so(A, B, p) && so(B, A, q)) || (so(A, B, q) && so(B, A, p)))) return false;
  const nA = [...A].filter(w => /\d/.test(w)), nB = [...B].filter(w => /\d/.test(w)); if (nA.length && nB.length && !nA.some(w => B.has(w))) return false;
  let c = 0; for (const w of A) if (B.has(w)) c++; return c / Math.min(A.size, B.size) >= lim;
}
// ação: compara também só a primeira parte ("flete a coxa e…" vale para "flete a coxa")
const mesmaAcao = (a, b) => mesma(a, b, true) || mesma(a.split(/;|, /)[0], b.split(/;|, /)[0], true);
// listas do que passa ou se fixa: não competem se começam pelo mesmo item ou se metade dos itens de uma está na outra
const itens = s => full(s).replace(/\([^)]*\)/g, '').split(/[,;.:]\s+|\s+e\s+/).filter(x => x.length > 3);
const mesmaLista = (a, b) => { if (mesma(a, b)) return true; const A = itens(a), B = itens(b), tem = (X, y) => X.some(x => mesma(x, y, false, .8)); return !!A.length && !!B.length && (tem([A[0]], B[0]) || B.filter(y => tem(A, y)).length * 2 >= B.length || A.filter(x => tem(B, x)).length * 2 >= A.length); };
// caminho de cada nervo (tronco.ramo): um ramo e o seu tronco não podem competir na mesma questão
const NERVOS = [[/interosseo anterior/, 'med.ia'], [/recorrente/, 'med.rec'], [/nervo mediano/, 'med'], [/profundo do (nervo )?ulnar/, 'uln.p'], [/superficial do nervo ulnar/, 'uln.s'], [/nervo ulnar/, 'uln'], [/interosseo posterior/, 'rad.p.ip'], [/profundo do nervo radial/, 'rad.p'], [/nervo radial/, 'rad'], [/plantar medial/, 'tib.pm'], [/profundo do nervo plantar lateral/, 'tib.pl.p'], [/superficial do nervo plantar lateral/, 'tib.pl.s'], [/plantar lateral/, 'tib.pl'], [/(nervo|parte) tibial/, 'tib'], [/fibular profundo/, 'fib.p'], [/fibular superficial/, 'fib.s'], [/fibular comum/, 'fib'], [/femoral(?! posterior)/, 'lomb.fem'], [/obturatorio/, 'lomb.obt'], [/nervos lombares|l1/, 'lomb'], [/gluteo superior/, 'gs'], [/gluteo inferior/, 'gi'], [/para o obturador interno/, 'noi'], [/para o quadrado femoral/, 'nqf'], [/s1 e s2/, 's12'], [/s4|pudendo/, 's4'],
  [/ramos temporais do|: ramos temporais/, 'fac.t'], [/temporais e zigomaticos/, 'fac.t'], [/zigomaticos/, 'fac.z'], [/bucais/, 'fac.b'], [/marginal da mandibula/, 'fac.m'], [/cervical do nervo facial/, 'fac.c'], [/facial/, 'fac'], [/milo-hioideo/, 'v3.mh'], [/temporais profundos/, 'v3.tp'], [/masseterico/, 'v3.ma'], [/pterigoideo lateral/, 'v3.pl'], [/pterigoideo medial/, 'v3.pm'], [/oculomotor/, 'nc3'], [/troclear/, 'nc4'], [/abducente/, 'nc6'], [/acessorio/, 'nc11'],
  [/subescapular(es)? superior e inferior/, 'sube'], [/subescapular inferior/, 'sube.i'], [/dorsal da escapula/, 'dorsal'], [/toracico longo/, 'tlongo'], [/toracodorsal/, 'tdorsal'], [/axilar/, 'axilar'], [/supraescapular/, 'supra'], [/musculocutaneo/, 'mc'], [/peitorais/, 'peit'], [/peitoral medial/, 'peit.m'], [/para o subclavio/, 'subcl'], [/frenico/, 'fren'], [/suboccipital/, 'post.c1'], [/ramos posteriores/, 'post'], [/intercosta|toracoabdom|subcostal|t9|t12/, 'tor'], [/alca cervical|hipoglosso|c1 e c2/, 'cerv.a'], [/nervos cervicais|c3/, 'cerv']];
const nervos = s => { const t = fold(s), out = []; for (const [r, p] of NERVOS) if (r.test(t) && !out.some(x => x.startsWith(p + '.') || x === p)) out.push(p); return out.length ? out : [t]; };
const mesmoNervo = (a, b) => { const A = nervos(a), B = nervos(b); return A.some(x => B.some(y => x === y || x.startsWith(y + '.') || y.startsWith(x + '.'))); };
// palavras do nome que apareceriam na resposta (ou na pergunta) e a entregariam
const COMUNS = new Set('nucleo nucleos longo curto medial lateral anterior posterior superior inferior maior menor medio interno externo externos internos direita direito esquerda esquerdo dedos dedo minimo profundo superficial musculo musculos nervo nervos arteria arterias parte partes cabeca corpo osso ossos face margem espinha linha fossa forame sulco crista processo tuberculo regiao trigono canal espaco sistema glandula glandulas primaria primeira area areas dorsais dorsal terceiro maximo minima intermedio sobre entre primeiro abdome pescoco coracao torax membro extremidade cavidade veia veias raiz base arco colo ramo ramos vias dois tres quatro acima abaixo pela pelo com'.split(' '));
const radicais = lembra(s => fold(s).replace(/\((mao|pe)\)/g, '').split(/[^a-z]+/).filter(w => w.length > 3 && !COMUNS.has(w)).map(w => w.slice(0, 6)));
const entrega = (nome, txt) => { if (/^\S{5,}$/.test(nome) && fold(txt).includes(fold(nome))) return true; const T = new Set(radicais(txt)); return radicais(nome).some(w => T.has(w) || (w.length === 5 && [...T].some(t => t.startsWith(w)))); }; // "axila" e "axilares"
// tira da resposta o trecho final que cita o próprio nome; se não der, devolve null e a questão não é feita
function semNome(txt, nome) { let t = txt; while (entrega(nome, t)) { const k = Math.max(t.lastIndexOf(', '), t.lastIndexOf('; '), t.lastIndexOf(' (')); if (k < 12) return null; t = t.slice(0, k).trim(); } return t; }

// ---------- montagem das alternativas ----------
// cands: [{t, w}] do mais parecido ao menos parecido. Tira repetidas e equivalentes e equilibra o tamanho com o da certa.
function mc(base, correct, cands, explain, igual = (a, b) => mesma(a, b)) {
  const n = base.dif === 1 ? 3 : 4, ok = []; const lim = Math.min(165, Math.max(110, correct.length * 1.8)), curto = correct.length > 60 ? correct.length * .3 : 0;
  for (const c of cands) { if (ok.length >= n + 3) break; if (c.t.length > lim || c.t.length < curto || norm(c.t) === norm(correct) || igual(correct, c.t) || ok.some(o => fold(o.t) === fold(c.t) || igual(o.t, c.t))) continue; ok.push(c); }
  if (ok.length < 3) return null;
  const d = ok.slice(0, n), sobra = ok.slice(n), troca = (pior, melhor) => { if (melhor) d[d.indexOf(pior)] = melhor; };
  const tam = d.map(x => x.t.length);
  if (Math.max(...tam) < correct.length * .85) troca(d.find(x => x.t.length === Math.min(...tam)), sobra.find(x => x.t.length >= correct.length * .85));
  else if (Math.min(...tam) > correct.length * 1.3) troca(d.find(x => x.t.length === Math.max(...tam)), sobra.find(x => x.t.length <= correct.length * 1.3));
  const opts = shuffle([{ t: correct, ok: true, w: '' }, ...d]);
  return { ...base, tipo: 'mc', o: opts.map(o => cap(limpa(o.t))), a: opts.findIndex(o => o.ok), w: opts.map(o => o.ok ? '' : o.w), c: explain };
}
// ordem dos candidatos conforme o nível: fácil foge do grupo, difícil começa por ele; nunca sai da região se der para evitar
// JUNTO: simulado do guia. As alternativas não saem do sistema (ou da região) da pergunta; quando faltam, só de um sistema vizinho do mesmo lugar do corpo
let JUNTO = false; const VIZINHO = { cardiovascular: ['respiratorio'], respiratorio: ['cardiovascular'], endocrino: ['linfatico'], linfatico: ['endocrino'] };
function perto(arr, eu, grupo, regiao, dif) {
  if (JUNTO) arr = arr.filter(y => regiao(y) === regiao(eu) || (VIZINHO[regiao(eu)] || []).includes(regiao(y)));
  const nota = y => regiao(y) !== regiao(eu) ? 3 : dif === 1 ? (grupo(y) === grupo(eu) ? 1 : 0) : dif === 3 ? (grupo(y) === grupo(eu) ? 0 : 1) : 0;
  return shuffle(arr.filter(y => y !== eu)).map(y => [nota(y), y]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
const RG = { cb: 'cp', pc: 'cp', cabeca: 'cp', pescoco: 'cp', torax: 'tr', dorso: 'tr', pelve: 'mi' }; const area = r => RG[r] || r;
const regM = m => m.g.split('-')[0];
const GR = m => m.g === 'cb-olho' ? 'olho' : area(regM(m));
const vizinhos = (mu, m, dif) => perto(mu.m, m, x => x.g, GR, dif);

function muscleQ(mu, m, kind, dif) {
  const base = { id: `g:m:${m.id}:${kind}`, sys: 'muscular', reg: regM(m), dif, src: 'Gerada do banco (Moore)' };
  const P = vizinhos(mu, m, dif), nome = nomeM(m);
  if (kind === 'nv') {
    if (entrega(m.n, m.nv)) return null;
    return mc({ ...base, tema: 'inervacao', q: `Qual é a inervação ${doM(m)}?` }, clip(m.nv), P.map(x => ({ t: clip(x.nv), w: `Inerva, por exemplo, ${plural(x) ? 'os músculos' : 'o músculo'} ${low(nomeM(x))}.` })), `${full(m.nv)}${m.rz ? ` (${m.rz})` : ''}. ${m.cl || ''}`.trim(), mesmoNervo);
  }
  if (kind === 'a') {
    // "ação do flexor…: flete": só vale se todas as alternativas tiverem o mesmo verbo
    const ac = x => plural(x) === plural(m) ? clip(x.a, 110) : concorda(clip(x.a, 110), plural(m)), c = ac(m); const v = (fold(m.n).match(/^(flexor|extensor|abdutor|adutor|pronador|supinador|oponente|levantador|abaixador|tensor|rotador|corrugador|esfincter)/) || [])[1];
    const vk = v && { flexor: 'flete', extensor: 'estende', abdutor: 'abduz', adutor: 'aduz', levantador: 'eleva', abaixador: 'abaixa' }[v]; if (v && !vk) return null;
    const Q = vk ? P.filter(x => termos(ac(x), true).has(vk)) : P;
    if (entrega(m.n.replace(/^\S+(or|ores)\b/, ''), c)) return null;
    return mc({ ...base, tema: 'funcao', q: `Qual é a principal ação ${doM(m)}?` }, c, Q.filter(x => !entrega(nome, ac(x))).map(x => ({ t: ac(x), w: `É a ação ${doM(x)}.` })), full(m.a) + '.', mesmaAcao);
  }
  if (kind === 'o') {
    const c = semNome(clip(m.o), nome); if (!c) return null;
    return mc({ ...base, tema: 'origem', q: `Qual é a origem (fixação proximal) ${doM(m)}?` }, c, P.filter(x => !entrega(nome, clip(x.o)) && !mesma(x.o, m.o)).map(x => ({ t: clip(x.o), w: `É a origem ${doM(x)}.` })), `Origem: ${full(m.o)}. Inserção: ${full(m.i)}.`);
  }
  // inserção reversa: qual músculo se insere ali
  const c = semNome(clip(m.i, 150), nome); if (!c) return null;
  return mc({ ...base, tema: 'insercao', q: `Qual músculo tem esta inserção (fixação distal)? ${cap(c)}.` }, nome, P.filter(x => !mesma(x.i, m.i, false, .6) && !mesma(c, x.i, false, .6)).map(x => ({ t: nomeM(x), w: `Insere-se em: ${low(clip(x.i))}.` })), `Inserção ${doM(m)}: ${low(full(m.i))}.`, (a, b) => norm(a) === norm(b));
}
// no que se fixa entram só fixações: sai o comentário depois do ponto e vírgula
const fixacao = s => s.replace(/;\s*(articula|o nervo|o restante|o glúteo|acima|abaixo|limite|serve|o sulco|a língula|atrás|na frente)[^;]*/gi, '');
function landmarkQ(la, l, dif) {
  const tx = x => clip(l.t === 'fixa' ? fixacao(x.c) : x.c), c = tx(l); if (entrega(l.n, c) || (l.t === 'fixa' && /^(sustenta|serve|articula)/i.test(c)) || /^(no vivo|em geral)/i.test(c)) return null;
  const P = perto(la.l.filter(x => x.t === l.t), l, x => x.osso, x => area(x.reg), dif).filter(x => !entrega(l.n, tx(x)) && !(l.t === 'fixa' && /^(sustenta|serve|articula)/i.test(x.c)) && !(l.t === 'ref' ? mesma : mesmaLista)(x.c, l.c));
  const onde = norm(l.n).includes(norm(l.osso.replace(/\s*\(.*/, ''))) ? '' : (o => l.n.endsWith(')') ? ', ' + o : ` (${o})`)(low(l.osso.replace(/\s*\((.*)\)/, ', $1')));
  const q = l.t === 'passa' ? `O que passa ${com('pel', l.n)}${onde}?` : l.t === 'ref' ? `Qual descrição corresponde ${com('a', l.n).replace(/^aa/, 'à').replace(/^ao/, 'ao')}${onde}?` : `O que se fixa ${com('n', l.n)}${onde}?`;
  return mc({ id: `g:l:${l.id}`, sys: 'esqueletico', reg: l.reg, tema: 'acidentes', dif, src: 'Gerada do banco (Moore)', q }, c, P.map(x => ({ t: tx(x), w: `Corresponde ${com('a', x.n).replace(/^aa/, 'à')}.` })), full(l.c) + '.' + (l.cl ? ' ' + l.cl : ''));
}

const DERIVA = { 'Telencéfalo': 'hemisférios cerebrais', 'Diencéfalo': 'tálamo, hipotálamo, epitálamo, subtálamo e retina', 'Mesencéfalo': 'colículos e pedúnculos cerebrais', 'Metencéfalo': 'ponte e cerebelo', 'Mielencéfalo': 'bulbo', 'Crista neural': 'gânglios, células de Schwann e medula da suprarrenal', 'Porção caudal do tubo neural': 'medula espinal' };
const EMB = Object.keys(DERIVA);
function embShort(e) {
  if (/^dupla|^I:|;/i.test(e.split('(')[0])) return null;
  if (/crista neural/i.test(e) && !/tubo neural/i.test(e.split('.')[0])) return 'Crista neural';
  for (const k of ['Mielencéfalo', 'Metencéfalo', 'Mesencéfalo', 'Diencéfalo', 'Telencéfalo']) if (fold(e).includes(fold(k))) return k;
  return /caudal do tubo neural/i.test(e) ? 'Porção caudal do tubo neural' : null;
}
function embQ(ne, p, dif) {
  const s = embShort(p.e); if (!s || fold(p.n) === fold(s)) return null;
  return mc({ id: `g:e:${p.id}`, sys: 'nervoso', reg: 'neuro', tema: 'embriologia', dif, src: 'Gerada do banco (Machado)', q: `Qual é a origem embriológica ${com('d', p.n)}?` }, s, shuffle(EMB.filter(x => x !== s)).map(x => ({ t: x, w: `Origina: ${DERIVA[x]}.` })), full(p.e) + '.', () => false);
}
// uma parte e o todo que a contém não competem na mesma questão
const TODO = { talamo: 'diencefalo', hipotalamo: 'diencefalo', epitalamo: 'diencefalo', subtalamo: 'diencefalo', metatalamo: 'diencefalo', hipofise: 'diencefalo', 'corpo-mamilar': 'hipotalamo', pineal: 'epitalamo', 'coliculo-superior': 'mesencefalo', 'coliculo-inferior': 'mesencefalo', 'area-gustativa': 'insula' };
const contem = (a, b) => { for (let x = a.id; x; x = TODO[x]) if (x === b.id) return true; return b.id === 'telencefalo' && /Córtex|límbico|Núcleos|branca/.test(a.grp); };
function fnQ(ne, p, dif) {
  if (!p.f || p.grp === 'Embriologia' || p.grp === 'Meninges') return null;
  const c = semNome(clip(p.f, 170), p.n); if (!c || c.length < 30 || c.length > 220) return null;
  const P = perto(ne.p.filter(x => x.f && !['Embriologia', 'Meninges'].includes(x.grp) && !contem(x, p) && !contem(p, x) && !mesma(c, x.f, false, .5)), p, x => x.grp, x => x.grp === 'SNP' ? 'snp' : 'snc', dif);
  return mc({ id: `g:f:${p.id}`, sys: 'nervoso', reg: 'neuro', tema: 'funcao', dif, src: 'Gerada do banco (Machado)', q: `Qual parte do sistema nervoso corresponde a esta descrição? ${cap(c)}.` }, p.n, P.map(x => ({ t: x.n, w: cap(clip(x.f, 150)) + '.' })), full(p.f) + '.' + (p.cl ? ' ' + p.cl : ''), (a, b) => norm(a) === norm(b));
}
function ncQ(ne, n, dif) {
  const c = clip(n.f, 170); if (dif > 1 && fold(n.nome).slice(0, 4) === fold(c).slice(0, 4)) return null;
  const nm = x => `${x.nome} (NC ${x.n})`;
  return mc({ id: `g:nc:${n.n}`, sys: 'nervoso', reg: 'neuro', tema: 'funcao', dif, src: 'Gerada do banco', q: `Qual nervo craniano tem esta função? ${cap(c)}.` }, nm(n), shuffle(ne.nc.filter(x => x !== n)).map(x => ({ t: nm(x), w: `${cap(clip(x.f, 130))}. Passa por: ${low(x.forame)}.` })), `${n.tipo}. ${full(n.f)}. Passa por: ${low(n.forame)}.`, () => false);
}
function vfQ(mu, m, dif) {
  if (entrega(m.n, m.nv)) return null;
  const truth = Math.random() < .5, other = truth ? null : vizinhos(mu, m, dif === 1 ? 2 : 3).find(x => !mesmoNervo(x.nv, m.nv) && !entrega(m.n, x.nv)); if (!truth && !other) return null;
  const nv = full((other || m).nv), certo = `${full(m.nv)}${m.rz ? ` (${m.rz})` : ''}`;
  return { id: `g:vf:${m.id}`, tipo: 'vf', sys: 'muscular', reg: regM(m), tema: 'inervacao', dif, src: 'Gerada do banco (Moore)', q: `A inervação ${doM(m)} é esta: ${low(nv)}.`, v: truth, c: `A inervação ${doM(m)} é: ${low(certo)}.${truth ? '' : ` A do enunciado é a ${doM(other)}.`}` };
}
// nome de estrutura em foto: "aorta" e "arco da aorta" não competem
const mesmoNome = (a, b) => { if (sinonimos(a, b)) return true; const t = s => new Set(norm(s).split(' ').map(w => w.slice(0, 7))); const A = t(a), B = t(b); if (OPOSTOS.some(([p, q]) => { p = p.slice(0, 7); q = q.slice(0, 7); return (A.has(p) && !B.has(p) && B.has(q) && !A.has(q)) || (A.has(q) && !B.has(q) && B.has(p) && !A.has(p)); })) return false; let c = 0; for (const w of A) if (B.has(w)) c++; return c === Math.min(A.size, B.size); };
const classe = n => { const w = fold(n).replace(/^(\w+?)s? .*/, '$1'); return /^(arteria|a\.|aorta|tronco)/.test(w) ? 'art' : /^(veia|v\.|seio)/.test(w) ? 'vei' : /^(nervo|n\.|plexo|gangli)/.test(w) ? 'ner' : /^(musculo|m\.)/.test(w) ? 'mus' : w; };
// primeiro nomes da mesma região e do mesmo tipo (artéria com artéria), depois do mesmo sistema
function nomesParecidos(certa, regiao, sistema, dif) {
  const k = classe(certa), nota = n => classe(n) === k ? 0 : 1, a = shuffle([...new Set(regiao)]), b = shuffle([...new Set(sistema)]);
  if (dif === 1) return [...a, ...b];
  const ord = x => [...x].sort((p, q) => nota(p) - nota(q)); if (dif === 3) return [...ord(a), ...ord(b)];
  const A = ord(a), m = A.filter(n => !nota(n)).slice(0, 2); return [...m, ...shuffle(A.filter(n => !m.includes(n))), ...b];
}
// quatro alternativas para uma peça, sem sinônimo nem parte da resposta (usada no visualizador de peças)
export function parecidos(certa, regiao, sistema, n = 4) { const out = []; for (const x of nomesParecidos(certa, regiao, sistema, 2)) { if (out.length >= n) break; if (!mesmoNome(certa, x) && !out.some(y => mesmoNome(y, x))) out.push(x); } return out; }
// explicação de uma estrutura de foto sem nota própria: a ficha do banco com o mesmo nome
let FICHAS = null;
function ficha(nome, B) {
  if (!FICHAS) { FICHAS = {}; const poe = (n, t) => { const k = fold(n).replace(/\(.*?\)/g, '').trim(); if (t && !FICHAS[k]) FICHAS[k] = t; };
    for (const m of B.mu.m) poe('musculo ' + m.n, `${full(m.a)}. Inervação: ${low(full(m.nv))}.`); for (const l of B.la.l) poe(l.n, `${l.t === 'passa' ? 'Passa por ali: ' + low(full(l.c)) : l.t === 'fixa' ? 'Fixa-se ali: ' + low(full(l.c)) : full(l.c)}.`);
    for (const x of B.vi.v) poe(x.n, `${full(x.loc || x.fun || '')}.`); for (const x of B.ne.p) poe(x.n, `${full(x.f || '')}.`); }
  const k = fold(nome).replace(/^m\. ?/, 'musculo ').replace(/\(.*?\)/g, '').trim(); return FICHAS[k] || FICHAS[k.replace(/ (direit|esquerd)[oa]$/, '')] || '';
}
export async function explica(nomes) { const B = await data(); return Object.fromEntries(nomes.map(n => [n, ficha(n, B)])); }
function imgQ(lab, pc, i, reg, dif, B) {
  const m = pc.m[i]; const R = lab.regioes[pc.r]; const dicas = lab.dicas || {}, notas = lab.notas || {};
  const irmas = lab.pecas.filter(p => lab.regioes[p.r].sys === R.sys && (p.src2 === 'osteo') === (pc.src2 === 'osteo'));
  const nomes = nomesParecidos(m.n, lab.pecas.filter(p => p.r === pc.r).flatMap(p => p.m.map(x => x.n)), irmas.flatMap(p => p.m.map(x => x.n)), dif);
  const masks = pc.m.filter(x => x.box).map(x => x.box), nota = m.note || notas[m.n] || '', dica = dicas[m.n] ? `Para reconhecer na peça: ${low(dicas[m.n])}` : '';
  return mc({ id: `g:img:${pc.id}:${i}`, sys: R.sys, reg, tema: 'identificacao', dif, src: reg === 'gu' ? 'Foto de peça real (prática UFC)' : reg === 'cadernos' ? 'Foto da turma (caderno do estudante)' : 'Foto da turma (legendas cobertas)', img: pc.img, pin: [m.x, m.y], masks, q: 'Qual estrutura está marcada na peça?' }, m.n, nomes.map(n => ({ t: n, w: dicas[n] ? `Para reconhecer: ${low(dicas[n])}` : notas[n] ? clip(notas[n], 150) + '.' : '' })), [nota, !nota || /^(Gabarito|Rótulo|Contornad)/.test(nota) ? ficha(m.n, B) : '', dica].filter(Boolean).join(' '), mesmoNome);
}
function pratQ(pra, c, dif, B) {
  const nomes = nomesParecidos(c.n, pra.cards.filter(x => x.r === c.r).map(x => x.n), pra.cards.filter(x => x.sys === c.sys).map(x => x.n), dif);
  return mc({ id: `g:prc:${c.id}`, sys: c.sys, reg: 'pratica', tema: 'identificacao', dif, src: 'Prática 2 da turma (rótulos cobertos)', img: c.img, masks: c.masks, hi: c.hi, q: 'Que nome está no rótulo destacado? Siga a linha até a estrutura.' }, c.n, nomes.map(n => ({ t: n, w: '' })), c.note || ficha(c.n, B), mesmoNome);
}
function assocQ(mu, regs) { // mu.m pode vir já filtrado (cfg.mods)
  const M = shuffle(mu.m.filter(m => (!regs.length || regs.includes(regM(m))) && m.nv.length <= 70 && !entrega(m.n, m.nv))); if (!M.length) return null;
  const P = []; for (const m of M) if (GR(m) === GR(M[0]) && !P.some(x => mesmoNervo(x.nv, m.nv))) { P.push(m); if (P.length === 4) break; }
  if (P.length < 4) return null;
  return { id: 'g:as:' + P.map(m => m.id).join('.'), tipo: 'assoc', sys: 'muscular', reg: regM(P[0]), tema: 'inervacao', dif: 2, src: 'Gerada do banco (Moore)', q: 'Associe cada músculo à sua inervação.', pares: P.map(m => [nomeM(m), full(m.nv)]), c: P.map(m => `${nomeM(m)}: ${low(full(m.nv))}${m.rz ? ` (${m.rz})` : ''}`).join('. ') + '.' };
}

// Vísceras: irrigação, função e localização
// alternativas de irrigação não podem citar as mesmas artérias da resposta (evita alternativa meio certa)
const STOPW = new Set(['arteria', 'arterias', 'ramo', 'ramos', 'direita', 'esquerda', 'direito', 'esquerdo', 'superior', 'superiores', 'inferior', 'inferiores', 'parte', 'partes', 'toracica', 'abdominal', 'principal', 'depois', 'cervical', 'origem', 'pelas', 'quase', 'nivel', 'todas']);
const terms = s => new Set(fold(s).split(/[^a-z0-9]+/).filter(w => w.length > 4 && !STOPW.has(w)));
const disjoint = (a, b) => { const A = terms(a); for (const w of terms(b)) if (A.has(w)) return false; return true; };
const irrOk = y => y.irr && !/mesm[ao]s|^nao tem|^avascular/.test(fold(y.irr)) && clip(y.irr, 130).length <= 160;
const visVizinhos = (vi, x, dif) => perto(vi.v, x, y => y.g, y => y.sys, dif);
function viscQ(vi, x, kind, dif) {
  const base = { sys: x.sys, reg: 'visc', dif, src: 'Gerada do banco (Moore)' }, P = visVizinhos(vi, x, dif);
  if (kind === 'irr') {
    if (!irrOk(x) || entrega(x.n, clip(x.irr, 130))) return null;
    return mc({ ...base, id: `g:vi:${x.id}:irr`, tema: 'irrigacao', q: `Qual é a irrigação arterial ${com('d', x.n)}?` }, clip(x.irr, 130), P.filter(y => irrOk(y) && disjoint(y.irr, x.irr) && !entrega(x.n, clip(y.irr, 130))).map(y => ({ t: clip(y.irr, 130), w: `É a irrigação ${com('d', y.n)}.` })), full(x.irr) + '.' + (x.ven ? ` Veias: ${low(x.ven)}` : ''), (a, b) => !disjoint(a, b));
  }
  const val = y => (kind === 'fun' ? y.fun : y.loc) || '', txt = val(x) && semNome(clip(val(x), 170), x.n); if (!txt || txt.length < 14) return null;
  const Q = P.filter(y => val(y) && !mesma(txt, val(y), false, .6) && !entrega(x.n, y.n) && !entrega(y.n, txt));
  return mc({ ...base, id: `g:vi:${x.id}:${kind}`, tema: kind === 'fun' ? 'funcao' : 'localizacao', q: `Qual estrutura tem esta ${kind === 'fun' ? 'função' : 'localização'}? ${cap(txt)}.` }, x.n, Q.map(y => ({ t: y.n, w: cap(clip(val(y), 150)) + '.' })), full(val(x)) + '.' + (x.cl ? ' ' + x.cl : ''), (a, b) => entrega(a, b));
}
function viscVF(vi, x, dif) {
  if (!irrOk(x) || entrega(x.n, x.irr)) return null;
  const truth = Math.random() < .5, other = truth ? null : visVizinhos(vi, x, 3).find(y => irrOk(y) && !entrega(x.n, y.irr) && disjoint(y.irr, x.irr)); if (!truth && !other) return null;
  return { id: `g:vvf:${x.id}`, tipo: 'vf', sys: x.sys, reg: 'visc', tema: 'irrigacao', dif, src: 'Gerada do banco (Moore)', q: `A irrigação arterial ${com('d', x.n)} é esta: ${low(clip((other || x).irr, 130))}.`, v: truth, c: `A irrigação ${com('d', x.n)} é: ${low(full(x.irr))}.${truth ? '' : ` A do enunciado é a ${com('d', other.n)}.`}` };
}
// Anatomia topográfica: a descrição no enunciado e os nomes nas alternativas (limites inteiros como alternativa davam meia página de leitura)
function topoQ(rg, x, kind, dif) {
  const val = y => kind === 'lim' ? y.lim : y.cont, txt = semNome(clip(val(x), 200), x.n); if (!txt || txt.length < 20) return null;
  const P = perto(rg.r.filter(y => !mesma(txt, val(y), false, .7) && !entrega(y.n, txt)), x, y => y.g, y => y.g, dif);
  return mc({ sys: 'topografica', reg: 'topo', dif, src: 'Gerada do banco (Moore)', tema: 'topografia', id: `g:tp:${x.id}:${kind}`, q: `Qual região tem ${kind === 'lim' ? 'estes limites' : 'este conteúdo'}? ${cap(txt)}.` }, x.n, P.map(y => ({ t: y.n, w: `${kind === 'lim' ? 'Limites' : 'Conteúdo'}: ${low(clip(val(y), 150))}.` })), `${kind === 'lim' ? 'Limites' : 'Conteúdo'} ${com('d', x.n)}: ${low(full(val(x)))}.${x.cl ? ' ' + x.cl : ''}`, (a, b) => norm(a) === norm(b));
}

const REGSET = { visc: ['visc'], ms: ['ms'], mi: ['mi', 'pelve'], tr: ['tr', 'torax', 'dorso'], cp: ['cb', 'pc', 'cabeca', 'pescoco'], neuro: ['neuro'], gu: ['gu', 'pelve'], topo: ['topo'], lab2: ['lab2'], cadernos: ['cadernos'], osteo: ['osteo'], pratica: ['pratica'] };
export const SYSTEMS = [['muscular', 'Muscular'], ['esqueletico', 'Esquelético'], ['nervoso', 'Nervoso'], ['cardiovascular', 'Cardiovascular'], ['respiratorio', 'Respiratório'], ['digestorio', 'Digestório'], ['urinario', 'Urinário'], ['genital-masc', 'Genital masculino'], ['genital-fem', 'Genital feminino'], ['endocrino', 'Endócrino'], ['linfatico', 'Linfático'], ['sentidos', 'Órgãos dos sentidos'], ['topografica', 'Topografia']];
export const REGIONS = [['ms', 'Membro superior'], ['mi', 'Membro inferior'], ['tr', 'Tronco'], ['cp', 'Cabeça e pescoço'], ['visc', 'Vísceras, glândulas e sentidos'], ['topo', 'Regiões topográficas'], ['lab2', 'Fotos da turma (vasos e vísceras)'], ['pratica', 'Prática 2 (pranchas)'], ['cadernos', 'Fotos dos cadernos (peças da turma)'], ['osteo', 'Pranchas de osteologia'], ['neuro', 'Neuroanatomia'], ['gu', 'Pelve e períneo (GU)']];
export const TYPES = [['mc', 'Múltipla escolha'], ['vf', 'Verdadeiro ou falso'], ['img', 'Identificação em imagem'], ['assoc', 'Associação'], ['clin', 'Clínicas e de prova']];

// de que módulos é uma questão escrita: as da gincana, pelo cartão delas; as outras, pela tabela de js/guia.js
const modsEscrita = q => q.tema === 'gincana' ? modsDe({ cat: 'gt', id: 'gt:' + q.id }) : [escrita(q)];
// última resposta de cada questão nos simulados guardados: 'erro', ou 'recente' se foi certa há menos de 4 dias
function historico() { const M = new Map(), lim = Date.now() - 4 * 864e5; for (const q of [...S.st.quizzes].sort((a, b) => b.t - a.t)) for (const x of q.items || []) if (x.qid && !M.has(x.qid)) M.set(x.qid, !x.ok ? 'erro' : q.t > lim ? 'recente' : ''); return M; }
// Monta um simulado. cfg = {n, sys:[], regs:[], types:[], dif, tema?, mods?}; mods: só questões destes módulos da Teoria, divididas entre eles
export async function generate(cfg) {
  const { mu, la, ne, lab, qs, gu, vi, rg, lab2, lab3, pra } = await data(), B = { mu, la, vi, ne };
  const dif = cfg.dif || 2; const sys = cfg.sys || []; const types = cfg.types && cfg.types.length ? cfg.types : TYPES.map(t => t[0]);
  const regs = (cfg.regs || []).flatMap(r => REGSET[r] || [r]);
  const okS = s => !sys.length || sys.includes(s); const okR = r => !regs.length || regs.includes(r); const okT = t => !cfg.tema || cfg.tema === t; const tem = t => types.includes(t);
  // candidatos por formato e sistema: sem isso, os 178 músculos (4 perguntas cada) e as fotos tomavam o simulado inteiro
  const quer = cfg.mods && new Set(cfg.mods), doMod = L => (L || []).find(m => quer.has(m));
  // com módulos, cada candidato é testado pelo cartão que cobra a mesma coisa, e a divisão é por módulo em vez de por sistema
  // no guia: o que a pessoa errou da última vez vem primeiro; o que acertou nos últimos 4 dias só volta se faltar questão
  const H = quer ? historico() : null, erradas = [], depois = [];
  const G = {}; const poe = (fmt, s, f, c, k) => { if (quer) { if (!(s = doMod(modsDe(c)))) return; const g = f; f = () => { JUNTO = true; try { return g(); } finally { JUNTO = false; } }; const h = H.get(k); if (h === 'erro') return erradas.push(f); if (h === 'recente') return depois.push(f); } ((G[fmt] ||= {})[s] ||= []).push(f); };
  const cM = m => ({ id: `m:${m.id}:n`, cat: 'nv', reg: regM(m), grp: mu.grupos[m.g] }), cV = x => ({ id: `vi:${x.id}:loc`, cat: 'vi', grp: vi.grupos[x.g] });
  if (tem('mc')) {
    for (const m of mu.m) if (okS('muscular') && okR(regM(m))) for (const k of ['nv', 'a', 'o', 'i']) poe('mc', 'muscular', () => muscleQ(mu, m, k, dif), cM(m), `g:m:${m.id}:${k}`);
    for (const l of la.l) if (okS('esqueletico') && okR(l.reg)) poe('mc', 'esqueletico', () => landmarkQ(la, l, dif), { id: `l:${l.id}`, cat: 'ac', reg: l.reg }, `g:l:${l.id}`);
    for (const x of vi.v) if (okS(x.sys) && okR('visc')) for (const k of ['irr', 'fun', 'loc']) poe('mc', x.sys, () => viscQ(vi, x, k, dif), cV(x), `g:vi:${x.id}:${k}`);
    if (okS('topografica') && okR('topo')) for (const x of rg.r) for (const k of ['lim', 'cont']) poe('mc', 'topografica', () => topoQ(rg, x, k, dif), { id: `tp:${x.id}:${k}`, cat: 'tp', grp: rg.grupos[x.g] }, `g:tp:${x.id}:${k}`);
    if (okS('nervoso') && okR('neuro')) {
      const cort = shuffle(ne.p.filter(p => p.e && p.grp === 'Córtex')).slice(2); // toda área do córtex vem do telencéfalo: no máximo duas dessas
      for (const p of ne.p) { if (p.e && !cort.includes(p)) poe('mc', 'nervoso', () => embQ(ne, p, dif), { id: `n:${p.id}:e`, cat: 'em', grp: p.grp }, `g:e:${p.id}`); if (p.f) poe('mc', 'nervoso', () => fnQ(ne, p, dif), { id: `n:${p.id}:f`, cat: 'ne', grp: p.grp }, `g:f:${p.id}`); } for (const n of ne.nc) poe('mc', 'nervoso', () => ncQ(ne, n, dif), { id: `nc:${n.n}:f`, cat: 'nc' }, `g:nc:${n.n}`);
    }
  }
  if (tem('vf')) { for (const m of mu.m) if (okS('muscular') && okR(regM(m))) poe('vf', 'muscular', () => vfQ(mu, m, dif), cM(m), `g:vf:${m.id}`); for (const x of vi.v) if (okS(x.sys) && okR('visc')) poe('vf', x.sys, () => viscVF(vi, x, dif), cV(x), `g:vvf:${x.id}`); }
  if (tem('img')) {
    const fotos = (L, reg) => { for (const pc of L.pecas) { const r = reg || (pc.src2 === 'osteo' ? 'osteo' : 'lab2'); if (pc.src2 !== 'pratica' && okS(L.regioes[pc.r].sys) && okR(r)) pc.m.forEach((_, i) => poe('img', L.regioes[pc.r].sys, () => imgQ(L, pc, i, r, dif, B), { id: `lab:${pc.id}:${i}`, cat: 'id', sys: L.regioes[pc.r].sys, grp: L.regioes[pc.r].n }, `g:img:${pc.id}:${i}`)); } };
    fotos(lab, 'gu'); if (lab2) fotos(lab2); if (lab3) fotos(lab3, 'cadernos');
    if (pra) for (const c of pra.cards) if (okS(c.sys) && okR('pratica')) poe('img', c.sys, () => pratQ(pra, c, dif, B), { id: c.id, cat: 'id', reg: 'pratica', sys: c.sys, grp: 'Prática 2 · ' + c.grp }, `g:prc:${c.id}`);
  }
  if (quer && tem('assoc')) { const D = {}; for (const m of mu.m) { const x = doMod(modsDe(cM(m))); if (x) (D[x] ||= []).push(m); } for (const x in D) if (D[x].length > 3) for (let i = 0; i < Math.min(30, cfg.n); i++) ((G.assoc ||= {})[x] ||= []).push(() => assocQ({ m: D[x] }, [])); }
  else if (tem('assoc') && okS('muscular') && (!regs.length || regs.some(r => ['ms', 'mi', 'tr', 'cb', 'pc'].includes(r)))) for (let i = 0; i < Math.max(12, Math.min(100, cfg.n * 2)); i++) poe('assoc', 'muscular', () => assocQ(mu, regs.filter(r => ['ms', 'mi', 'tr', 'cb', 'pc'].includes(r))));
  // questões escritas; as nossas têm a ordem das alternativas sorteada (a certa ficava em A ou B em 70% delas)
  let fixed = [];
  const mistura = q => { if (q.tipo !== 'mc') return q; const ix = shuffle(q.o.map((_, i) => i)); return { ...q, o: ix.map(i => q.o[i]), a: ix.indexOf(q.a), w: q.w && ix.map(i => q.w[i]) }; };
  for (const q of qs) if (okS(q.sys) && okR(q.reg) && (q.tipo === 'mc' ? tem('clin') : tem(q.tipo))) fixed.push({ ...mistura(q), src: q.src || 'Questão comentada (clínica)' });
  if (tem('clin') && okR('gu')) for (const q of gu) if (okS(q.sys)) fixed.push({ ...q, reg: 'gu', tema: 'clinica', dif: 2 });
  if (quer) fixed = fixed.filter(q => doMod(modsEscrita(q)));
  fixed = shuffle(fixed.filter(q => okT(q.tema))); if (dif !== 2) fixed.sort((a, b) => Math.abs((a.dif || 2) - dif) - Math.abs((b.dif || 2) - dif));
  if (quer) { const v = {}, k = new Map(fixed.map(q => { const m = doMod(modsEscrita(q)); return [q, v[m] = (v[m] || 0) + 1]; })); const h = q => ({ erro: 0, recente: 2 })[H.get(q.id)] ?? 1; fixed.sort((a, b) => h(a) - h(b) || k.get(a) - k.get(b)); } // uma de cada módulo por vez, as erradas antes
  const out = [], seen = new Set(), vistos = {}; const teto = Math.max(1, Math.ceil(cfg.n / 25));
  // o mesmo fato não volta em outro formato, e a mesma estrutura ou foto não se repete enquanto houver outras
  const chave = q => q.img ? [q.img, q.img + q.o[q.a]] : q.tipo === 'assoc' ? q.pares.map(p => fold(p[0])) : [q.id.replace(/^g:v?vf:/, 'g:m:').split(':').slice(0, 3).join(':').replace('g:vi:', 'g:m:')];
  const aceita = (q, folga = 0) => { if (!q || seen.has(q.id) || !okT(q.tema)) return false; if (q.id.startsWith('g:')) { const K = chave(q); if (K.some(k => (vistos[k] || 0) >= (folga || teto))) return false; K.forEach(k => vistos[k] = (vistos[k] || 0) + 1); } out.push(q); seen.add(q.id); return true; };
  const nFixed = Math.min(quer ? fixed.filter(q => H.get(q.id) !== 'recente').length : fixed.length, Math.round(cfg.n * (types.length === 1 && types[0] === 'clin' ? 1 : .35)));
  for (const q of fixed.slice(0, nFixed)) aceita(q);
  if (quer) { let cota = Math.ceil(cfg.n / 2) - out.filter(q => H.get(q.id) === 'erro').length; for (const f of shuffle(erradas)) if (cota > 0 && out.length < cfg.n && aceita(f())) cota--; else depois.unshift(f); }
  const PESO = { mc: 5, img: 3, vf: [0, 3, 2, 1][dif], assoc: [0, .3, .6, 1][dif] };
  for (const f in G) for (const s in G[f]) G[f][s] = shuffle(G[f][s]);
  const sorteia = (L, p) => { let t = L.reduce((a, x) => a + p(x), 0) * Math.random(); for (const x of L) if ((t -= p(x)) <= 0) return x; return L[L.length - 1]; };
  const sobra = [], pausa = fatias(8); // em fatias, para a tela não congelar enquanto monta
  while (out.length < cfg.n) {
    await pausa();
    const F = Object.keys(G).filter(f => Object.values(G[f]).some(a => a.length)); if (!F.length) break;
    const f = sorteia(F, x => PESO[x]), S = Object.keys(G[f]).filter(s => G[f][s].length), s = sorteia(S, x => Math.sqrt(G[f][x].length)), faz = G[f][s].pop(); if (!aceita(faz())) sobra.push(faz);
  }
  for (const folga of [4, 99]) for (const faz of sobra) { if (out.length >= cfg.n) break; await pausa(); aceita(faz(), folga); } // com poucas fotos, a mesma volta com outra estrutura: vêm todas as que a tela prometeu
  if (quer) for (const folga of [0, 99]) for (const f of depois) { if (out.length >= cfg.n) break; await pausa(); aceita(f(), folga); }
  for (const q of fixed) { if (out.length >= cfg.n) break; aceita(q); }
  return shuffle(out).slice(0, cfg.n);
}

// Questões de fixação para os módulos teóricos
const FIX = {
  'geral': { sys: ['esqueletico'], regs: [], types: ['clin'] },
  'acidentes-ms': { sys: ['esqueletico'], regs: ['ms'], types: ['mc'] }, 'acidentes-mi': { sys: ['esqueletico'], regs: ['mi', 'gu'], types: ['mc'] },
  'acidentes-tronco': { sys: ['esqueletico'], regs: ['tr'], types: ['mc', 'clin'] }, 'acidentes-cabeca': { sys: ['esqueletico'], regs: ['cp'], types: ['mc', 'clin'] },
  'articular': { sys: ['esqueletico', 'muscular'], regs: ['ms'], types: ['mc'] },
  'musculos-ms': { sys: ['muscular'], regs: ['ms'], types: ['mc', 'vf'] }, 'musculos-mi': { sys: ['muscular'], regs: ['mi'], types: ['mc', 'vf'] },
  'musculos-tronco': { sys: ['muscular'], regs: ['tr'], types: ['mc'] }, 'musculos-cabeca': { sys: ['muscular'], regs: ['cp'], types: ['mc', 'clin'] },
  'neuro-embriologia': { sys: ['nervoso'], regs: ['neuro'], types: ['mc'], tema: 'embriologia' }, 'neuro-medula': { sys: ['nervoso'], regs: ['neuro'], types: ['clin', 'mc'] },
  'neuro-snp': { sys: ['nervoso'], regs: ['neuro'], types: ['mc', 'clin'] }, 'neuro-meninges': { sys: ['nervoso'], regs: ['neuro'], types: ['clin', 'mc'] },
  'cardio': { sys: ['cardiovascular'], regs: ['visc'], types: ['mc', 'vf', 'clin'] }, 'respiratorio': { sys: ['respiratorio'], regs: ['visc'], types: ['mc', 'vf', 'clin'] }, 'digestorio': { sys: ['digestorio'], regs: ['visc'], types: ['mc', 'vf', 'clin'] },
  'endocrino': { sys: ['endocrino'], regs: ['visc'], types: ['mc', 'vf', 'clin'] }, 'linfatico': { sys: ['linfatico'], regs: ['visc'], types: ['mc', 'vf', 'clin'] },
  'sentidos': { sys: ['sentidos'], regs: ['visc'], types: ['mc', 'vf', 'clin'] }, 'topo': { sys: ['topografica'], regs: ['topo'], types: ['mc', 'clin'] },
  'neuro-tronco': { sys: ['nervoso'], regs: ['neuro'], types: ['mc'], tema: 'funcao' }, 'neuro-cortex': { sys: ['nervoso'], regs: ['neuro'], types: ['mc', 'clin'], tema: 'funcao' }
};
export async function fixation(tag, n = 4) { const f = FIX[tag]; if (!f) return []; return generate({ ...f, n, dif: 2 }); }
export async function guFixation(sys, n = 5) { const { gu } = await data(); return shuffle(gu.filter(q => q.sys === sys)).slice(0, n).map(q => ({ ...q, reg: 'gu', tema: 'clinica' })); }
