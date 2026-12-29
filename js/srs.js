// Banco de flashcards gerado a partir dos dados anatômicos + agendamento SM-2 (com etapas de aprendizagem).
import { load, norm, fatias, todayKey } from './core.js';
import { S, save, log, master } from './store.js';
import { guia, guias, modsDe, plano, hoje as diaGuia, cotaHoje, daTarefa, ligaBanco, folgas, cumpriu } from './guia.js';

export const CATS = {
  oi: 'Origem e inserção', nv: 'Inervação', fn: 'Função', ac: 'Acidentes ósseos', id: 'Identificação de estruturas',
  em: 'Embriologia do SN', ne: 'Neuroanatomia', nc: 'Nervos cranianos', px: 'Plexos e nervos', vi: 'Vísceras e vasos', tp: 'Anatomia topográfica', gt: 'Gincana (texto)', ir: 'Irrigação e drenagem', cl: 'Correlações clínicas', im: 'Questões com imagem', cv: 'Cadáver', cu: 'Meus cartões'
};
const REG = { ms: 'Membro superior', mi: 'Membro inferior', tr: 'Tronco', pc: 'Pescoço', cb: 'Cabeça' };

// frases dos cartões: a pergunta diz primeiro o que se pede e o nome sai como se lê
const min = s => s.charAt(0).toLowerCase() + s.slice(1), mai = s => s.charAt(0).toUpperCase() + s.slice(1);
const doMusculo = n => { n = n.replace(/\s*\(\d+\)$/, ''); return (/^\S*s(\s|$)/.test(n) && !/^(B[ií]|Trí|Quadrí)ceps|^\S*psoas/.test(n) ? 'dos músculos ' : 'do músculo ') + min(n); };
const semAc = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// "Fossa ilíaca (osso do quadril, ílio)"; o osso não se repete quando já está no nome
const comOsso = (n, osso) => { const b = osso.replace(/\s*\(([^()]*)\)/g, ', $1').split(', ').filter(p => !semAc(n).includes(semAc(p))).join(', '), o = semAc(osso.split(/[ (]/)[0]); return !b || semAc(n).includes(o) ? n : n.includes('(') ? `${n}, ${min(b)}` : `${n} (${min(b)})`; };
// perguntas da aba Cadáver escritas como "Qual é a ação: músculo x?"
const CVF = { 'Qual é a origem embriológica': 'origem embriológica', 'O que passa por': 'o que passa por aqui?', 'Que tipo de fibra tem': 'que tipos de fibra tem?', 'De que níveis da medula vem': 'níveis medulares de origem', 'Onde se fixa': 'fixações', 'Qual é a inervação': 'inervação', 'Qual é a ação': 'ação' };
const cvFrente = f => { if (/ducto nasolacrimal \(canal ósseo\)/.test(f)) return 'Canal lacrimonasal: o que passa por aqui e onde se abre?'; const m = f.match(/^([^:]+): (.+)\?$/); return m && CVF[m[1]] ? `${mai(m[2])}: ${CVF[m[1]]}` : f; };

let bank = null, vindo = null;
// quem pedir enquanto o banco é montado espera a mesma montagem (antes o Início e a casca montavam um cada)
export function buildBank() { return bank ? Promise.resolve(bank) : vindo ||= montaBanco().catch(e => { vindo = null; throw e; }); }
async function montaBanco() {
  const [mu, la, ne, lab, vi, a3, stc] = await Promise.all([load('data/muscles.json'), load('data/landmarks.json'), load('data/neuro.json'), load('data/lab.json'), load('data/visceras.json'), load('data/acidentes3d.json'), load('data/structures.json')]);
  const rg = await load('data/regioes.json').catch(() => ({ grupos: {}, r: [] }));
  const cards = [], pausa = fatias(8); // são uns 5 mil cartões: montados em fatias, sem prender a tela
  const add = c => cards.push(c);
  for (const m of mu.m) {
    if (!(cards.length & 63)) await pausa();
    const reg = m.g.split('-')[0], grp = mu.grupos[m.g];
    const base = { reg, grp, k: m.id, sys: 'muscular', name: m.n };
    add({ ...base, id: `m:${m.id}:o`, cat: 'oi', f: `Origem ${doMusculo(m.n)}`, b: m.o, x: m.i ? `Inserção: ${m.i}` : '' });
    add({ ...base, id: `m:${m.id}:i`, cat: 'oi', f: `Inserção ${doMusculo(m.n)}`, b: m.i, x: `Origem: ${m.o}` });
    add({ ...base, id: `m:${m.id}:n`, cat: 'nv', f: `Inervação ${doMusculo(m.n)}`, b: `${m.nv}${m.rz ? ` (${m.rz})` : ''}`, x: m.cl || '' });
    add({ ...base, id: `m:${m.id}:a`, cat: 'fn', f: `Ação ${doMusculo(m.n)}`, b: m.a, x: m.cl || '' });
  }
  for (const l of la.l) {
    if (!(cards.length & 63)) await pausa();
    const pass = l.t === 'passa';
    add({ id: `l:${l.id}`, cat: 'ac', reg: l.reg, grp: 'Acidentes ósseos', k: l.id, sys: 'esqueletico', name: l.n,
      f: `${comOsso(l.n, l.osso)}: ${pass ? 'o que passa por aqui?' : l.t === 'ref' ? 'o que é e com o que se relaciona?' : 'o que se fixa aqui?'}`, b: l.c, x: l.cl || '', go: a3.a[l.id] ? '#atlas-acid:' + l.id : '' });
  }
  // ossos do carpo: cada um é um osso (ficha em structures.json), não um acidente; o id l:<osso> mantém o progresso antigo
  for (const [k, id] of [['escafoide', 'escafoide'], ['semilunar', 'semilunar'], ['piramidal', 'piramidal'], ['pisiforme', 'pisiforme'], ['trapezio-osso', 'trapezio'], ['trapezoide', 'trapezoide'], ['capitato', 'capitato'], ['hamato', 'hamato']]) {
    const o = stc.s[k]; if (!o) continue;
    add({ id: `l:${id}`, cat: 'ac', reg: 'ms', grp: 'Ossos do carpo', k, sys: 'esqueletico', name: o.n, f: `${o.n} (osso do carpo): onde fica e com o que se articula?`, b: `${o.loc}. ${o.mor}${o.rel && !o.rel.startsWith('Ver ') ? '. ' + o.rel : ''}`, x: o.cl || '', go: o.nm ? `#atlas-malha:carpo:${encodeURIComponent(o.nm)}` : '#atlas-carpo' });
  }
  await pausa();
  for (const p of ne.p) {
    if (p.e) add({ id: `n:${p.id}:e`, cat: 'em', reg: 'neuro', grp: p.grp, k: p.id, sys: 'nervoso', name: p.n, f: `${p.n}: origem embriológica`, b: p.e, x: '' });
    if (p.f) add({ id: `n:${p.id}:f`, cat: 'ne', reg: 'neuro', grp: p.grp, k: p.id, sys: 'nervoso', name: p.n, f: `${p.n}: o que é e o que faz?`, b: p.f + (p.loc ? `\nLocalização: ${p.loc}` : ''), x: p.cl || '' });
  }
  for (const v of ne.vesiculas) for (const s of v.s) add({ id: `v:${s.n}`, cat: 'em', reg: 'neuro', grp: 'Vesículas encefálicas', k: norm(s.n), sys: 'nervoso', name: s.n, f: `O que se origina do ${s.n.toLowerCase()} (${norm(v.p) === norm(s.n) ? 'vesícula primária que não se divide' : `vesícula do ${v.p.toLowerCase()}`})?`, b: `${s.d}. Cavidade: ${min(s.cav)}.`, x: '' });
  for (const n of ne.nc) {
    add({ id: `nc:${n.n}:f`, cat: 'nc', reg: 'neuro', grp: 'Nervos cranianos', k: 'nc' + n.n, sys: 'nervoso', name: `NC ${n.n}`, f: `Nervo ${min(n.nome)} (NC ${n.n}): tipo e função`, b: `${n.tipo}. ${n.f}`, x: n.cl || '' });
    add({ id: `nc:${n.n}:o`, cat: 'nc', reg: 'neuro', grp: 'Nervos cranianos', k: 'nc' + n.n, sys: 'nervoso', name: `NC ${n.n}`, f: `Nervo ${min(n.nome)} (NC ${n.n}): origem aparente e por onde sai do crânio`, b: `${n.orig}.\nSai por: ${min(n.forame)}.`, x: '' });
  }
  for (const p of ne.plexos) for (const [n, rz, t] of p.ramos) add({ id: `px:${norm(n).replace(/ /g, '-')}`, cat: 'px', reg: 'neuro', grp: p.n, k: norm(n), sys: 'nervoso', name: n, f: `${n}: raízes e território`, b: `${rz}. ${t}`, x: '' });
  // Vísceras e grandes vasos (cardiovascular, respiratório, digestório)
  await pausa();
  for (const x of vi.v) {
    const base = { reg: x.g.split('-')[0], grp: vi.grupos[x.g], k: x.k3 || x.id, sys: x.sys, name: x.n };
    if (x.loc) add({ ...base, id: `vi:${x.id}:loc`, cat: 'vi', f: `${x.n}: localização e relações`, b: x.loc + (x.rel ? `\n${x.rel}` : ''), x: '' });
    if (x.mor) add({ ...base, id: `vi:${x.id}:mor`, cat: 'vi', f: `${x.n}: características morfológicas`, b: x.mor, x: '' });
    if (x.irr) add({ ...base, id: `vi:${x.id}:irr`, cat: 'ir', f: `${x.n}: irrigação arterial`, b: x.irr, x: [x.ven && `Drenagem venosa: ${min(x.ven)}`, x.linf && `Drenagem linfática: ${min(x.linf)}`].filter(Boolean).join('\n') });
    if (x.inv) add({ ...base, id: `vi:${x.id}:inv`, cat: 'vi', f: `${x.n}: inervação`, b: x.inv, x: '' });
    if (x.fun) add({ ...base, id: `vi:${x.id}:fun`, cat: 'vi', f: `${x.n}: função`, b: x.fun, x: x.cl || '' });
    if (x.cl) add({ ...base, id: `vi:${x.id}:cl`, cat: 'cl', f: `${x.n}: principal correlação clínica`, b: x.cl, x: '' });
  }
  // Anatomia topográfica: limites e conteúdo de cada região
  for (const x of rg.r) {
    const base = { reg: 'topo', grp: rg.grupos[x.g], k: x.id, sys: 'topografica', name: x.n, cat: 'tp' };
    add({ ...base, id: `tp:${x.id}:lim`, f: `${x.n}: limites`, b: x.lim, x: '' });
    add({ ...base, id: `tp:${x.id}:cont`, f: `${x.n}: conteúdo`, b: x.cont, x: x.cl || '' });
  }
  const nota = (t, R) => /^Gabarito proposto pelo assistente/.test(t) ? 'Gabarito sugerido, sem a chave da apostila: confira com o professor.' : /útero/.test(t) && R && R.sys !== 'genital-fem' ? '' : t;
  // Identificação em fotos reais (um cartão por alfinete); peças de outros módulos e do atlas privado entram se existirem
  const px = {}, extra = f => px[f] ||= fetch(f).then(r => r.ok ? r.json() : null).catch(() => null);
  ['data/lab2.json', 'data/lab3.json', 'data/lab_tronco.json', 'data/pratica.json', 'data/questions.json', 'data/cadaver.json'].forEach(extra); // todos de uma vez, não em fila
  const L2 = [lab, await extra('data/lab2.json'), await extra('data/lab3.json'), await extra('data/lab_tronco.json')].filter(Boolean);
  for (const L of L2) for (const pc of L.pecas.filter(x => x.src2 !== 'pratica')) { await pausa(); const masks = pc.m.filter(m => m.box).map(m => m.box); pc.m.forEach((m, i) => {
    const R = L.regioes[pc.r];
    add({ id: `lab:${pc.id}:${i}`, cat: 'id', reg: L === lab ? 'gu' : pc.src2 === 'osteo' ? 'osteo' : pc.src2 === 'cadernos' ? 'cadernos' : pc.r === 'atlas-tronco' ? 'tronco' : 'lab2', grp: R ? R.n : 'Peças', sys: R ? R.sys : 'urinario', k: norm(m.n), name: m.n,
      f: 'Qual estrutura está marcada?', img: pc.img, pin: [m.x, m.y], masks, b: m.n, x: nota(m.note || (L.notas || {})[m.n] || lab.notas[m.n] || '', R), hint: lab.dicas[m.n] || '' });
  }); }
  // Prova prática · Prática 2: pranchas da turma recortadas por foto, rótulos cobertos e um destacado
  const PR = await extra('data/pratica.json');
  await pausa(); if (PR) for (const c of PR.cards) add({ id: c.id, cat: 'id', reg: 'pratica', grp: 'Prática 2 · ' + c.grp, sys: c.sys, k: norm(c.n), name: c.n,
    f: 'Qual é o nome no rótulo destacado? Siga a linha até a estrutura.', img: c.img, masks: c.masks, hi: c.hi, b: c.n, x: c.note || '', hint: '' });
  // Gincana de neuroanatomia em texto (pública)
  const QS = await extra('data/questions.json');
  if (QS) for (const q of QS.filter(q => q.tema === 'gincana')) add({ id: 'gt:' + q.id, cat: 'gt', reg: 'neuro', grp: 'Gincana de neuroanatomia', k: norm(q.o[q.a]), sys: 'nervoso', name: q.o[q.a], f: q.q, b: q.o[q.a], x: q.c || '' });
  // Questões com imagem das aulas (gincana etc.), só na versão privada
  // Aba Cadáver (roteiro do baralho ComprehensiveCadaver): textos e imagens próprias, mais fotos de licença aberta com crédito
  const CV = await extra('data/cadaver.json');
  if (CV) for (const L of [CV, ...(await Promise.all((CV.pacotes || []).map(extra))).filter(Boolean)]) for (const c of L.cards) {
    if (!(cards.length & 63)) await pausa();
    const base = { reg: 'cadaver', dk: c.dk, grp: c.g, sys: c.sys || 'topografica', k: c.k || c.id, name: c.n || c.b.slice(0, 60), x: c.x || '' };
    add({ ...base, id: c.id, cat: c.img ? 'id' : 'cv', f: cvFrente(c.f), b: c.b, ...(c.img ? { img: c.img, pt: c.pt || null, img2: c.img2 || '', cr: (CV.creditos || {})[c.cr] || null } : {}), go: c.go || '' });
  }
  await ligaBanco(cards, pausa); // o Guia precisa saber de que módulo é cada cartão
  bank = cards;
  return cards;
}
const meus = () => S.st.custom.cards.map(c => ({ ...c, cat: 'cu', reg: c.reg || 'cu', grp: c.deck || 'Meus cartões', sys: c.sys || 'custom' }));
export const allCards = () => [...(bank || []), ...meus()];

// ---------- Baralhos ----------
// ordem embaralhada, mas sempre a mesma (senão L1, L2, L3... entregam a resposta)
const hsh = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
export const mistura = l => l.map(c => [hsh(c.id), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
// aba Cadáver: [id, nome, descrição, grupo]
const FT = 'Fotos de peças e exames', AT = 'Identificação · Atlas 3D', OS = 'Acidentes ósseos', TX = 'Conteúdo';
export const CADAVER = [
  ['fotos', 'Encéfalo e angiografia coronária', 'Fotos de licença aberta: face medial do encéfalo e coronária esquerda', FT],
  ['bl-cab', 'Peças · Cabeça e pescoço', 'Órbita, faringe, cavidade nasal, boca, fossa infratemporal e pescoço', FT],
  ['bl-tor', 'Peças · Coração e grandes vasos', 'Câmaras, coronárias e veias do coração', FT],
  ['bl-abd', 'Peças · Abdome', 'Tronco celíaco, mesentéricas, parede e vísceras', FT],
  ['bl-pel', 'Peças · Pelve e períneo', 'Diafragma da pelve, vasos, nervos, vísceras e períneo', FT],
  ['bl-ms', 'Peças · Membro superior e dorso', 'Ombro, axila, braço, punho e dorso', FT],
  ['at-ms', 'Membro superior', 'Ossos e músculos do membro superior', AT],
  ['at-mi', 'Membro inferior', 'Ossos e músculos do membro inferior', AT],
  ['at-tr', 'Tronco', 'Coluna, costelas e músculos do dorso, tórax, abdome e pelve', AT],
  ['at-cp', 'Cabeça e pescoço', 'Ossos do crânio e músculos da cabeça e do pescoço', AT],
  ['at-ne', 'Encéfalo', 'Giros, núcleos, ventrículos e tronco encefálico', AT],
  ['at-vi', 'Vísceras e vasos', 'Coração, vasos e órgãos do tórax, do abdome e da pelve', AT],
  ['ac-cr', 'Crânio e hioide', 'Forames, fossas, processos e linhas', OS],
  ['ac-ms', 'Membro superior', 'Clavícula, escápula, úmero, rádio, ulna e mão', OS],
  ['ac-mi', 'Membro inferior e quadril', 'Osso do quadril, fêmur, tíbia, fíbula e pé', OS],
  ['ac-tr', 'Coluna, tórax e sacro', 'Vértebras, sacro, costelas e esterno', OS],
  ['embrio', 'Embriologia dos sistemas', 'Coração e vasos, tubo digestório, arcos e bolsas faríngeos, urinário e genital', TX],
  ['forames', 'Forames e canais do crânio', 'O que passa em cada um', TX],
  ['musculos', 'Músculos da faringe, palato, língua e períneo', 'Fixações, inervação e ação', TX],
  ['fibras', 'Nervos cranianos: tipo de fibra', 'Motor, sensitivo, parassimpático e gustação', TX],
  ['niveis', 'Níveis medulares', 'Raízes de cada nervo e plexo', TX],
  ['auton', 'Autônomo e sensibilidade', 'Gânglios, nervos esplâncnicos, língua e laringe', TX],
  ['clinica', 'Relações e clínica', 'Hérnias, seios da face, diafragma, fraturas e mais', TX]
];
const FIXOS = [
    { id: 'ms-mus', n: 'Membro superior · Músculos', d: 'Origem, inserção, inervação e ação', f: c => c.reg === 'ms' && ['oi', 'nv', 'fn'].includes(c.cat) },
    { id: 'mi-mus', n: 'Membro inferior · Músculos', d: 'Origem, inserção, inervação e ação', f: c => c.reg === 'mi' && ['oi', 'nv', 'fn'].includes(c.cat) },
    { id: 'tr-mus', n: 'Tronco · Músculos', d: 'Tórax, abdome, dorso e pelve', f: c => c.reg === 'tr' && ['oi', 'nv', 'fn'].includes(c.cat) },
    { id: 'cp-mus', n: 'Cabeça e pescoço · Músculos', d: 'Mastigação, mímica, hióideos', f: c => ['cb', 'pc'].includes(c.reg) && ['oi', 'nv', 'fn'].includes(c.cat) },
    { id: 'acid-ms', n: 'Ossos · Membro superior', d: 'Clavícula, escápula, úmero, rádio, ulna e mão', f: c => c.cat === 'ac' && c.reg === 'ms' },
    { id: 'acid-mi', n: 'Ossos · Membro inferior', d: 'Quadril, fêmur, patela, tíbia, fíbula e pé', f: c => c.cat === 'ac' && c.reg === 'mi' },
    { id: 'acid-cr', n: 'Ossos · Crânio e face', d: 'Neurocrânio, viscerocrânio, forames e mandíbula', f: c => c.cat === 'ac' && ['cabeca', 'pescoco'].includes(c.reg) },
    { id: 'acid-tr', n: 'Ossos · Coluna, tórax e pelve', d: 'Vértebras, sacro, costelas, esterno e pelve', f: c => c.cat === 'ac' && ['dorso', 'torax', 'pelve'].includes(c.reg) },
    { id: 'acid', n: 'Acidentes ósseos · todos', d: 'O que passa e o que se fixa em cada acidente', f: c => c.cat === 'ac' },
    { id: 'embrio', n: 'Embriologia do sistema nervoso', d: 'Origem de cada parte do SN', f: c => c.cat === 'em' },
    { id: 'neurofn', n: 'O que cada parte do SN controla', d: 'Áreas corticais, diencéfalo, tronco, cerebelo', f: c => c.cat === 'ne' },
    { id: 'nervos', n: 'Nervos cranianos e plexos', d: 'Função, forames e territórios', f: c => ['nc', 'px'].includes(c.cat) },
    { id: 'cardio', n: 'Sistema cardiovascular', d: 'Coração, coronárias, aorta, cavas e sistema porta', f: c => c.sys === 'cardiovascular' && ['vi', 'ir', 'cl'].includes(c.cat) },
    { id: 'resp', n: 'Sistema respiratório', d: 'Vias respiratórias, pulmões e pleuras', f: c => c.sys === 'respiratorio' && ['vi', 'ir', 'cl'].includes(c.cat) },
    { id: 'diges', n: 'Sistema digestório', d: 'Tubo digestório, fígado, pâncreas, baço e peritônio', f: c => c.sys === 'digestorio' && ['vi', 'ir', 'cl'].includes(c.cat) },
    { id: 'endo', n: 'Sistema endócrino', d: 'Hipófise, pineal, tireoide, paratireoides, suprarrenais', f: c => c.sys === 'endocrino' && ['vi', 'ir', 'cl'].includes(c.cat) },
    { id: 'linf', n: 'Sistema linfático', d: 'Timo, tonsilas, ductos e linfonodos regionais', f: c => c.sys === 'linfatico' && ['vi', 'ir', 'cl'].includes(c.cat) },
    { id: 'sent', n: 'Órgãos dos sentidos', d: 'Olho, órbita, orelha, olfato e paladar', f: c => (c.sys === 'sentidos' && ['vi', 'ir', 'cl'].includes(c.cat)) || c.grp === 'Cabeça · Extrínsecos do bulbo do olho' },
    { id: 'topo', n: 'Anatomia topográfica', d: 'Limites e conteúdo de trígonos, fossas, canais e túneis', f: c => c.cat === 'tp' },
    { id: 'irrig', n: 'Irrigação e drenagem das vísceras', d: 'Revisão transversal de artérias e veias', f: c => c.cat === 'ir' },
    { id: 'pratica', n: 'Prova prática · todas as estações', d: 'Todas as fotos de peças e pranchas da prática, para treinar como na prova (dá para responder digitando)', f: c => c.cat === 'id' && c.reg !== 'cadaver' },
    { id: 'pratica2', n: 'Prova prática · Prática 2 (pranchas)', d: 'Seios da face, faringe, laringe, pulmões, pleuras, carótidas e vasos do membro superior', f: c => c.cat === 'id' && c.reg === 'pratica' },
    { id: 'cadernos', n: 'Prova prática · fotos dos cadernos', d: 'Peças da turma anotadas nos cadernos: coração, vasos, respiratório, digestório, ossos e articulações, neuroanatomia, histologia e gênito-urinário (dá para responder digitando)', f: c => c.cat === 'id' && c.reg === 'cadernos' },
    ...[['cad-cardio', 'Cardiovascular', 'Coração, coronárias, artérias e veias', c => c.sys === 'cardiovascular'],
      ['cad-resp', 'Respiratório', 'Face, cavidade nasal, faringe, laringe, pulmões e pleuras', c => c.sys === 'respiratorio'],
      ['cad-dig', 'Digestório', 'Boca, estômago, intestinos, fígado, vias biliares, pâncreas e peritônio', c => c.sys === 'digestorio'],
      ['cad-osso', 'Ossos e articulações', 'Ossos do membro inferior, crânio e ligamentos das articulações', c => c.sys === 'esqueletico'],
      ['cad-neuro', 'Neuroanatomia', 'Encéfalo, tronco, cerebelo, medula, meninges e plexos', c => c.sys === 'nervoso' && !c.grp.startsWith('Histologia')],
      ['cad-histo', 'Histologia', 'Lâminas de tecido nervoso, olho e orelha fotografadas no microscópio', c => c.grp.startsWith('Histologia')],
      ['cad-gu', 'Urinário e genital', 'Rins, bexiga e órgãos genitais masculinos e femininos', c => ['urinario', 'genital-fem', 'genital-masc'].includes(c.sys)]
    ].map(([id, n, d, g]) => ({ id, n: 'Fotos dos cadernos · ' + n, d, f: c => c.cat === 'id' && c.reg === 'cadernos' && g(c) })),
    { id: 'pecas', n: 'Peças reais · Gênito-urinário', d: 'Fotos da prática com alfinetes', f: c => c.cat === 'id' && c.reg === 'gu' },
    { id: 'pecas2', n: 'Peças reais · vasos, coração e respiratório', d: 'Fotos da turma com as legendas cobertas', f: c => c.cat === 'id' && c.reg === 'lab2' },
    { id: 'osteo', n: 'Osteologia · pranchas da turma', d: 'Acidentes marcados nas fotos dos ossos (gabarito sugerido)', f: c => c.cat === 'id' && c.reg === 'osteo' },
    { id: 'vasos', n: 'Revisão de vasos · fotos da turma', d: 'Artérias e veias da cabeça, do pescoço e dos membros nas peças, com as legendas cobertas', f: c => c.cat === 'id' && c.reg === 'lab2' && c.sys === 'cardiovascular' && !/câmaras/.test(c.grp || '') },
    { id: 'tronco', n: 'Tronco encefálico e cerebelo · modelo 3D', d: 'Pranchas do modelo 3D e fotos do modelo da aula, com os rótulos cobertos: faces, cortes, nervos cranianos, fissuras e lóbulos do cerebelo', f: c => c.cat === 'id' && c.reg === 'tronco' },
    { id: 'gincana', n: 'Gincana de neuroanatomia', d: 'Perguntas da gincana com o gabarito revisado (com as figuras na versão privada)', f: c => c.cat === 'im' || c.cat === 'gt' },
    { id: 'inerv', n: 'Só inervação (todos os músculos)', d: 'Revisão transversal', f: c => c.cat === 'nv' },
    ...CADAVER.map(([id, n, d, g]) => ({ id: 'cv-' + id, n, d, aba: 'cadaver', grupo: g, f: c => c.reg === 'cadaver' && c.dk === id }))
];
// o banco não muda depois de montado: os cartões de cada baralho fixo são separados uma vez só (o progresso fica fora daqui, em S.st.srs)
const separados = new Map(), ordena = (d, l) => d.aba && d.grupo !== TX ? mistura(l) : l;
const doBanco = d => { let l = separados.get(d.id); if (!l) { l = ordena(d, (bank || []).filter(d.f)); if (bank) separados.set(d.id, l); } return l; };
// deixa todos prontos enquanto o app está ocioso, para a primeira ida a Praticar não esperar
export async function separa() { const pausa = fatias(8); for (const d of FIXOS) { doBanco(d); await pausa(); } }
// as listas de cartões são compartilhadas entre as telas: não ordene nem altere no lugar
export function decks() {
  const ex = meus(), cs = [...(bank || []), ...ex], D = [];
  for (const d of S.st.custom.decks) D.push({ id: 'c:' + d.id, n: d.n, d: 'Baralho personalizado', custom: d, f: c => ((d.cats || []).length ? d.cats.includes(c.cat) : (d.regs || []).length > 0 && c.cat !== 'cu') && (!d.regs || !d.regs.length || d.regs.includes(c.reg)) || (d.ids || []).includes(c.id) || (c.cat === 'cu' && c.deck === d.n) });
  if (S.st.custom.cards.length) D.push({ id: 'meus', n: 'Meus cartões', d: 'Criados por você', f: c => c.cat === 'cu' });
  const F = FIXOS.map(d => { const l = doBanco(d), x = ex.filter(d.f); return { ...d, cards: x.length ? ordena(d, [...l, ...x]) : l }; });
  return [...F, ...D.map(d => ({ ...d, cards: cs.filter(d.f) }))].filter(d => d.cards.length || (d.id !== 'tronco' && d.aba !== 'cadaver'));
}

// ---------- repetição espaçada (SM-2 com etapas de aprendizagem) ----------
const MIN = 60e3, DAY = 864e5, VIRA = 4; // o dia de estudo vira às 4 h: quem estuda depois da meia-noite ainda está no mesmo dia
const STEPS = [1 * MIN, 10 * MIN];
// começo (4 h) do dia de estudo que contém t, somando n dias
const dia = (t, n = 0) => { const d = new Date(t); d.setHours(d.getHours() - VIRA); d.setHours(VIRA, 0, 0, 0); d.setDate(d.getDate() + n); return d.getTime(); };
// revisão vence no dia, não na hora exata em que foi feita; cartão em aprendizagem vence no minuto
let fim = [0, 0]; const fimDia = now => { if (now < fim[0] || now >= fim[1]) fim = [dia(now), dia(now, 1)]; return fim[1]; };
const vence = (s, now) => !!s && (s.s === 'rev' ? s.d < fimDia(now) : s.d <= now);
// o que ainda é de hoje, para as contas das telas: quem saiu no meio reencontra na sessão também o cartão em aprendizagem que espera os seus minutos
export const isDue = (s, now = Date.now()) => !!s && (s.s === 'rev' ? vence(s, now) : s.d <= now + STEPS[1]);
export function counts(cards, now = Date.now()) {
  let nw = 0, due = 0, learn = 0, rev = 0, mature = 0;
  for (const c of cards) { const s = S.st.srs[c.id]; if (!s) nw++; else { if (isDue(s, now)) due++; if (s.s === 'learn') learn++; else { rev++; if (s.i >= 21) mature++; } } }
  return { nw, due, learn, rev, mature, total: cards.length };
}
// novos vistos hoje, em qualquer baralho (cada cartão conta uma vez, mesmo que a sincronização traga o registro de volta)
export function newToday() { const ini = dia(Date.now()); return new Set(S.st.log.filter(l => l.k === 'card' && l.nw && l.t >= ini).map(l => l.id)).size; }
// novos que ainda cabem hoje: com um guia de estudos ativo, a cota vem do plano; sem ele, do limite de Configurações, que o guia nunca muda
export const novosHoje = () => Math.max(0, (cotaHoje() ?? S.st.settings.newPerDay) - newToday());
// quantos cartões deste conjunto vencem amanhã
export function amanha(cards) { const a = dia(Date.now(), 1), b = dia(Date.now(), 2); return cards.filter(c => { const s = S.st.srs[c.id]; return s && s.d < b && (s.d >= a || s.s === 'learn'); }).length; }

// g: 0 Errei, 1 Difícil, 2 Bom, 3 Fácil. O id dá a cada cartão um desvio próprio, para os aprendidos juntos não voltarem todos no mesmo dia.
export function next(prev, g, id = '') {
  const now = Date.now();
  const s = prev ? { ...prev } : { s: 'learn', st: 0, i: 0, e: 2.5, r: 0, l: 0 };
  const u = (hsh(id + ':' + s.r) % 2001) / 1000 - 1, solta = i => i < 3 ? i : Math.max(2, i + Math.round(u * Math.max(1, i * .08)));
  const revisa = i => { s.s = 'rev'; s.i = Math.min(365, i); s.d = dia(now, s.i); };
  if (s.s === 'learn') {
    // i > 0 na aprendizagem: cartão antigo que foi esquecido e volta com parte do intervalo
    if (g === 0) { s.st = 0; s.d = now + STEPS[0]; }
    else if (g === 1) s.d = now + (s.st === 0 ? 6 * MIN : STEPS[1]);
    else if (g === 2) { s.st++; if (s.st >= STEPS.length) revisa(Math.min(7, s.i || 1)); else s.d = now + STEPS[s.st]; }
    else revisa(s.i ? Math.min(7, s.i) + 2 : solta(4));
  } else if (g === 0) { s.l++; s.e = Math.max(1.3, s.e - .2); s.s = 'learn'; s.st = 1; s.i = Math.min(7, Math.max(1, Math.round(s.i * .25))); s.d = now + STEPS[1]; }
  else {
    // quem acertou com atraso ganha crédito pelo tempo que passou
    const i = s.i, atraso = Math.max(0, (now - (s.last || now)) / DAY - i);
    const dif = Math.max(i + 1, solta(Math.round(i * 1.2))), bom = Math.max(dif + 1, solta(Math.round((i + atraso / 2) * s.e))), fac = Math.max(bom + 1, solta(Math.round((i + atraso) * (s.e + .15) * 1.3)));
    if (g === 1) s.e = Math.max(1.3, s.e - .15); else if (g === 3) s.e = Math.min(3.5, s.e + .15);
    revisa(g === 1 ? dif : g === 2 ? bom : fac);
  }
  s.r++; s.last = now;
  return s;
}
// passada antes da prova num cartão que só venceria depois dela: o acerto anota que foi visto e não mexe no intervalo nem na data
// (com next(), a revisão adiantada ganharia o crédito inteiro: um cartão de 20 dias revisto no 5º iria a 50). O erro segue a regra de sempre
const antecipa = (s, g, id) => g ? { ...s, r: s.r + 1, last: Date.now() } : next(s, 0, id);
export function preview(id, g) { const s = next(S.st.srs[id], g, id); return s.s === 'rev' ? s.i * DAY : s.d - Date.now(); }
export function answer(card, g, antes = false) {
  const wasNew = !S.st.srs[card.id];
  const s = S.st.srs[card.id] = (antes ? antecipa : next)(S.st.srs[card.id], g, card.id);
  master(card.k, g >= 2, { name: card.name, sys: card.sys, reg: card.reg, src: 'card' });
  log('card', { id: card.id, g, nw: wasNew ? 1 : 0, cat: card.cat, reg: card.reg, name: card.name });
  return s;
}
export function fmtIvl(ms) { if (ms < 3600e3) return `${Math.max(1, Math.round(ms / 60e3))} min`; if (ms < DAY) return `${Math.round(ms / 3600e3)} h`; const d = Math.round(ms / DAY), m = Math.round(d / 30); return d === 1 ? '1 dia' : d < 31 ? `${d} dias` : m === 1 ? '1 mês' : `${m} meses`; }

// Fila do dia: revisões vencidas (as mais atrasadas primeiro) com os novos distribuídos entre elas, até o limite diário.
// o que o estudante está vendo na faculdade (settings.foco): de onde saem os cartões novos do dia e a leitura sugerida. As revisões não mudam
export const ASSUNTOS = [['ossos', 'Ossos e articulações', ['esqueletico', 'articular'], ['geral']], ['musculos', 'Músculos', ['muscular']], ['nervoso', 'Sistema nervoso', ['nervoso', 'neuroanatomia']], ['coracao', 'Coração e vasos', ['cardiovascular']], ['resp', 'Respiratório', ['respiratorio']], ['dig', 'Digestório', ['digestorio']], ['uro', 'Urinário e genital', ['urinario', 'genital-masc', 'genital-fem']], ['endo', 'Endócrino e linfático', ['endocrino', 'linfatico']], ['sent', 'Órgãos dos sentidos', ['sentidos']], ['topo', 'Regiões do corpo', ['topografica']]];
export const focoAtual = () => ASSUNTOS.filter(a => (S.st.settings.foco || []).includes(a[0]));
export const sistemasDoFoco = (extra = true) => new Set(focoAtual().flatMap(a => [...a[2], ...(extra && a[3] || [])]));

// cartão em revisão que ainda não venceu e não foi respondido hoje
const adiantado = (c, now) => { const s = S.st.srs[c.id]; return !!s && s.s === 'rev' && !vence(s, now) && (s.last || 0) < dia(now); };
export function queue(cards, { cram = 0, min = 0, foco = false, guia: tg = null } = {}) {
  const now = Date.now(), hoje = dia(now), st = S.st.srs;
  const due = cards.filter(c => vence(st[c.id], now)).map(c => [dia(st[c.id].d), hsh(c.id + hoje), c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  // tarefa do guia: até tg.revs revisões (as vencidas e, na reta final, as que só venceriam depois da prova)
  if (tg) { if (tg.ant) due.push(...cards.filter(c => adiantado(c, now)).map(c => [st[c.id].i, hsh(c.id + hoje), c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2])); if (tg.revs < due.length) due.length = Math.max(0, tg.revs); }
  // novos: primeiro os dos assuntos que o estudante já começou, do mais recente para o mais antigo
  const visto = new Map(); for (const c of cards) { const s = st[c.id], k = c.reg + c.grp; if (s && (s.last || 0) > (visto.get(k) || 0)) visto.set(k, s.last); }
  const v = c => visto.get(c.reg + c.grp) || 0, n = tg ? tg.novos || 0 : cram || novosHoje();
  const dg = foco && guia() ? diaGuia().itens.filter(x => x.tipo === 'novos').map(x => daTarefa(x)) : null, sf = foco && !dg ? sistemasDoFoco(false) : new Set(), doF = c => !foco ? 0 : c.cat === 'cu' ? 2 : (dg ? dg.some(f => f(c)) : sf.has(c.sys)) ? 1 : 0; // primeiro os que o estudante escreveu, depois os do assunto; quando ele acaba, volta a sair de tudo
  const fresh = n ? cards.filter(c => !st[c.id]).map((c, i) => [doF(c), v(c), i, c]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || a[2] - b[2]).slice(0, n).map(x => x[3]) : [];
  const pos = l => l.map((c, i) => [(i + .5) / l.length, c]);
  const f = [...pos(due), ...pos(fresh)].sort((a, b) => a[0] - b[0]).map(x => x[1]); if (!min) return f;
  let t = 0; return f.filter(c => (t += st[c.id] ? 11 : 25) <= min * 60); // sessão curta: as mais atrasadas que cabem no tempo, na mesma conta do Início
}

// ---------- erro de prova vira revisão ----------
// o cartão que cobra a mesma coisa que a questão gerada ('' quando não há, como nas questões clínicas escritas)
const NOCARD = { nv: 'n', a: 'a', o: 'o', i: 'i' };
export function cartoesDe(q, a) {
  const id = q.id || '', p = id.split(':'), r = p.slice(2).join(':');
  if (p[0] !== 'g') return /^gt/.test(id) ? ['gt:' + id] : [];
  if (p[1] === 'as') return p[2].split('.').filter((_, k) => a && a[k] !== q.pares[k][1]).map(m => `m:${m}:n`);
  return { m: [`m:${p[2]}:${NOCARD[p[3]]}`], vf: [`m:${p[2]}:n`], l: [`l:${r}`], e: [`n:${r}:e`], f: [`n:${r}:f`], nc: [`nc:${r}:f`], img: [`lab:${r}`], prc: [r], vi: [id.slice(2)], vvf: [`vi:${r}:irr`], tp: [id.slice(2)] }[p[1]] || [];
}
// põe os cartões na revisão de hoje, como quem errou a revisão; devolve os que entraram e como voltar atrás
export async function erraNaProva(ids, max = 30) {
  const tem = new Set((await buildBank()).map(c => c.id)), L = [...new Set(ids)].filter(i => tem.has(i)).slice(0, max), antes = new Map(), now = Date.now();
  for (const id of L) { const s = S.st.srs[id]; antes.set(id, s && { ...s }); S.st.srs[id] = { ...next(s, 0, id), d: now, last: now }; }
  if (L.length) save();
  const tira = (Q = L) => { for (const id of Q) { const s = S.st.srs[id], a = antes.get(id); if (!s || s.last !== now) continue; if (a) S.st.srs[id] = a; else delete S.st.srs[id]; S.st.desfeito = [{ i: id, t: now, s: a || null, k: '', n: 0, m: null, l: 0 }, ...(S.st.desfeito || [])].slice(0, 100); } save(); };
  return { ids: L, tira };
}
// repetir os erros no fim da sessão: mesma forma de sessao(), mas não muda a agenda; o errado volta para o fim da fila
export function treino(cards) {
  let fila = [...cards], n = 0; const certos = new Set(), erros = new Set();
  return { treino: true, get atual() { return fila[0] || null; }, get resta() { return fila.length; }, get passos() { return fila.length; }, get andou() { return certos.size; }, get feitos() { return 0; }, get hist() { return cards.filter(c => certos.has(c.id)).map(c => ({ c, g: erros.has(c.id) ? 0 : 3 })); }, certos, espia: () => fila[1] || null, desfaz: () => false,
    pula() { fila.push(fila.shift()); if (++n > cards.length) fila = []; }, nota(g) { const c = fila.shift(); if (g) certos.add(c.id); else { erros.add(c.id); fila.push(c); } } };
}

const irma = c => /^vi:/.test(c.id) ? c.id.split(':')[1] : c.k; // nas vísceras, k é a peça do Atlas: o coração inteiro teria um nome só
// Sessão: decide o próximo cartão. O que está em aprendizagem volta quando chega a hora (ou no fim, se só faltar ele);
// cartões da mesma estrutura ficam o mais longe possível um do outro, porque um entrega a resposta do outro.
export function sessao(cards, op) {
  // quem saiu no meio e voltou reencontra os cartões que estavam em aprendizagem, mesmo antes do minuto marcado
  const agora = Date.now(), espera = cards.map(c => [c, S.st.srs[c.id]]).filter(([, s]) => s && s.s === 'learn' && s.d > agora && s.d - agora <= STEPS[1]).map(([c, s]) => ({ c, d: s.d }));
  let fila = queue(cards, op), volta = espera, atual = null, vistos = [], hist = [];
  const idade = c => { const i = vistos.lastIndexOf(irma(c)); return i < 0 ? 99 : vistos.length - 1 - i; };
  const escolhe = l => { let b = 0, bi = -1; for (let i = 0; i < Math.min(l.length, 40); i++) { const x = Math.min(6, idade(l[i].c || l[i])); if (x > bi) { b = i; bi = x; } } return b; };
  const antes = c => !!(op && op.guia && op.guia.ant) && adiantado(c, Date.now());
  const existe = c => c.cat !== 'cu' || S.st.custom.cards.some(x => x.id === c.id); // cartão próprio excluído no meio da sessão
  const proximo = (tira = true) => {
    const now = Date.now(); fila = fila.filter(c => (!S.st.srs[c.id] || vence(S.st.srs[c.id], now) || antes(c)) && existe(c)); volta = volta.filter(x => existe(x.c)); // o outro aparelho pode ter adiantado
    const prontos = volta.filter(x => x.d <= now && idade(x.c) > 1).sort((a, b) => a.d - b.d);
    const doAp = prontos.length ? prontos : fila.length ? null : [...volta].sort((a, b) => Math.min(2, idade(b.c)) - Math.min(2, idade(a.c)) || a.d - b.d);
    if (doAp) { const x = doAp[0]; if (x && tira) volta = volta.filter(y => y !== x); return x ? x.c : null; }
    const i = escolhe(fila), c = fila[i]; if (tira) fila = fila.filter((_, j) => j !== i); return c;
  };
  const anda = () => { atual = proximo(); if (atual) vistos.push(irma(atual)); };
  anda();
  return {
    // respostas que ainda faltam: o cartão novo pede duas, então a barra anda a cada nota mesmo quando a conta de cartões não muda
    get passos() { const p = c => { const s = S.st.srs[c.id]; return !s || (s.s === 'learn' && !s.st) ? 2 : 1; }; return [...fila, ...volta.map(x => x.c), ...(atual ? [atual] : [])].reduce((t, c) => t + p(c), 0); }, get andou() { return hist.length; },
    get atual() { return atual; }, get antes() { return !!atual && antes(atual); }, get resta() { return fila.length + volta.length + (atual ? 1 : 0); }, get feitos() { return hist.length; }, get hist() { return hist; },
    espia: () => atual && proximo(false), pula: anda, // imagem que não abriu: fica para depois, sem nota
    nota(g) {
      const c = atual, s0 = S.st.srs[c.id], m0 = S.st.mastery[c.k]; hist.push({ c, g, s: s0 && { ...s0 }, m: m0 && { ...m0 }, fila, volta, vistos: [...vistos] });
      const s = answer(c, g, antes(c)), h = hist[hist.length - 1]; h.t = s.last; h.n = c.k ? S.st.mastery[c.k].last : 0; h.l = S.st.log[0].t; if (s.s === 'learn') volta = [...volta, { c, d: s.d }]; anda();
    },
    desfaz() {
      const h = hist.pop(); if (!h) return false; const { c } = h;
      // só desfaz a própria resposta: se outro aparelho respondeu o cartão depois, a dele fica
      const a = S.st.srs[c.id], b = c.k && S.st.mastery[c.k];
      if (a && a.last === h.t) { if (h.s) S.st.srs[c.id] = h.s; else delete S.st.srs[c.id]; }
      if (b && b.last === h.n) { if (h.m) S.st.mastery[c.k] = h.m; else delete S.st.mastery[c.k]; }
      const i = S.st.log.findIndex(x => x.k === 'card' && x.id === c.id && x.t === h.l); if (i >= 0) S.st.log.splice(i, 1);
      // a conta e os outros aparelhos podem já ter a resposta: fica anotado que foi desfeita (js/merge.js)
      S.st.desfeito = [{ i: c.id, t: h.t, s: h.s || null, k: c.k || '', n: h.n, m: h.m || null, l: h.l }, ...(S.st.desfeito || [])].slice(0, 100);
      save(); ({ fila, volta, vistos } = h); atual = c; return true;
    }
  };
}

// ---------- tarefas do guia de estudos ----------
// os cartões de uma tarefa de hoje e o que falta dela. Endereço aberto depois (tarefa de ontem, por exemplo): vale o que o guia tem agora
// com `dia`, é o passo de um dia que ainda vem (Adiantar amanhã): vale a conta que o plano tem para ele
export function tarefaCartoes(tipo, mod = '', dia = '') {
  const g = guia(), h = g && diaGuia(); if (!h || mod && !g.mods.includes(mod) && !h.itens.some(x => x.mods.includes(mod))) return null;
  const fut = dia > h.dia && plano().dias.find(d => d.dia === dia), L = ((fut || h).itens).filter(x => x.tipo === tipo && !x.aq && (!mod || x.mods[0] === mod)), item = L.find(x => !x.ok) || L[0] || { g: g.id, tipo, mods: mod ? [mod] : g.mods, n: tipo === 'novos' ? 15 : 30, feito: 0 };
  const cards = allCards().filter(daTarefa(item)), falta = Math.max(0, Math.round(item.n * (1 - Math.min(1, item.feito || 0))));
  return { item, cards, op: { guia: tipo === 'novos' ? { novos: falta } : { revs: falta, ant: !!item.ant } } };
}
// vencidos que não são de nenhuma prova marcada: a linha "Outras matérias" e as revisões da folga
export function foraDoGuia(cards = allCards()) { const M = new Set(guias().flatMap(g => g.mods)), now = Date.now(); return cards.filter(c => isDue(S.st.srs[c.id], now) && !modsDe(c).some(m => M.has(m))); }
// véspera e dia da prova: os que mais erraram; faltando, os menos firmes e, por fim, os que não foram vistos. Quem usa é treino(): a agenda não muda
export function maisErrados() {
  const g = guia(), h = g && diaGuia(); if (!h) return null; const item = h.itens.find(x => x.aq) || { g: g.id, tipo: 'rev', mods: g.mods, n: 12, aq: 1 }, st = S.st.srs, er = new Map(), M = new Set(item.mods), n = Math.max(10, Math.min(15, item.n));
  for (const l of S.st.log) if (l.k === 'card' && l.g === 0) er.set(l.id, (er.get(l.id) || 0) + 1);
  const peso = c => { const s = st[c.id]; return (s.l || 0) * 2 + (er.get(c.id) || 0) * 3; }, todos = allCards(), V = todos.filter(daTarefa(item)).map(c => [peso(c), st[c.id].i || 0, hsh(c.id + h.dia), c]).sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]).map(x => x[3]);
  const cards = [], usa = new Set(); for (const c of V) { if (cards.length >= n) break; if (usa.has(irma(c))) continue; usa.add(irma(c)); cards.push(c); } // um por estrutura: dois da mesma se entregam
  if (cards.length < n) for (const m of M) { for (const c of mistura(todos.filter(daTarefa({ ...item, aq: 0, tipo: 'novos', mods: [m] })))) { if (cards.length >= n) break; if (usa.has(irma(c)) || st[c.id]) continue; usa.add(irma(c)); cards.push(c); } }
  return { item, cards };
}
// de onde a pessoa abriu a tarefa (Início ou Guia): é para lá que Encerrar e Voltar levam
const VG = 'corpus-guia-volta';
addEventListener('hashchange', e => { let h = ''; try { h = new URL(e.oldURL).hash; } catch { return; } const v = !h || h === '#inicio' ? '#inicio' : /^#guia/.test(h) ? '#guia' : ''; if (v) try { sessionStorage.setItem(VG, v); } catch { } });
export const voltaGuia = () => { try { return sessionStorage.getItem(VG) || '#guia'; } catch { return '#guia'; } };

// ---------- ofensiva: 5 cartões acendem o dia; uma falta por semana (segunda a domingo) é folga e não quebra a sequência ----------
// Dia do Guia cumprido também acende (js/guia.js anota em `acesos` na hora).
// `acesos` guarda os dias que já passaram, porque o histórico só tem as 900 últimas respostas; o dia de hoje sai sempre do histórico (o Desfazer vale)
export const META = 5;
export function ofensiva(agora = Date.now()) {
  const H = 4 * 36e5, k = t => todayKey(new Date(t)), hoje = new Date(agora - H); hoje.setHours(12, 0, 0, 0);
  const por = {}; for (const l of S.st.log) if (l.k === 'card') { const d = k(l.t - H); por[d] = (por[d] || 0) + 1; }
  const kh = k(hoje), ac = S.st.acesos || (S.st.acesos = {}); let novo = false;
  for (const d in por) if (por[d] >= META && d < kh && !ac[d]) { ac[d] = 1; novo = true; }
  const feitos = por[kh] || 0, aceso = feitos >= META || cumpriu(agora), tem = d => d === kh ? aceso : !!ac[d], de = k(hoje.getTime() - 3650 * 864e5), todos = Object.keys(ac).filter(d => d < kh && d > de).sort(), estado = {};
  // anda do primeiro dia aceso até hoje, contando as sequências
  let n = 0, rec = 0, parou = 0, folga = '', pend = [], livre = folgas(), ini = todos[0] || (aceso ? kh : '');
  if (ini) { const [y, m, d] = ini.split('-').map(Number), x = new Date(y, m - 1, d, 12);
    for (let i = 0; i < 4000; i++, x.setDate(x.getDate() + 1)) { const q = k(x); if (q > kh) break;
      if (tem(q)) { n++; rec = Math.max(rec, n); estado[q] = 's'; pend = []; continue; } if (q === kh) break; if (!n) continue;
      if (livre(q)) { estado[q] = 'f'; pend.push(q); continue; } // folga marcada no Guia: não gasta a da semana
      const s = new Date(x); s.setDate(s.getDate() - (s.getDay() + 6) % 7); const w = k(s);
      if (folga !== w) { folga = w; estado[q] = 'f'; pend.push(q); } else { parou = n; n = 0; for (const p of pend) delete estado[p]; pend = []; } } }
  const s = new Date(hoje); s.setDate(s.getDate() - (s.getDay() + 6) % 7);
  // os últimos sete dias, com hoje no fim: na segunda-feira a semana do calendário pareceria vazia
  const sem = Array.from({ length: 7 }, (_, i) => { const d = new Date(hoje); d.setDate(d.getDate() - 6 + i); const q = k(d); return { l: 'DSTQQSS'[d.getDay()], d: q, e: estado[q] || '', h: q === kh }; });
  return { n, rec, feitos, aceso, falta: aceso ? 0 : META - feitos, parou: n ? 0 : parou, voltou: aceso && n === 1 && parou > 1, sem, folga: folga === k(s), novo, hoje: kh };
}
