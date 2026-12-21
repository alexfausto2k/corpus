// Banco de flashcards gerado a partir dos dados anatômicos + agendamento SM-2 (com etapas de aprendizagem).
import { load, norm } from './core.js';
import { S, save, log, master } from './store.js';

export const CATS = {
  oi: 'Origem e inserção', nv: 'Inervação', fn: 'Função', ac: 'Acidentes ósseos', id: 'Identificação de estruturas',
  em: 'Embriologia do SN', ne: 'Neuroanatomia', nc: 'Nervos cranianos', px: 'Plexos e nervos', vi: 'Vísceras e vasos', tp: 'Anatomia topográfica', gt: 'Gincana (texto)', ir: 'Irrigação e drenagem', cl: 'Correlações clínicas', im: 'Questões com imagem', cv: 'Cadáver', cu: 'Meus cartões'
};
const REG = { ms: 'Membro superior', mi: 'Membro inferior', tr: 'Tronco', pc: 'Pescoço', cb: 'Cabeça' };

let bank = null;
export async function buildBank() {
  if (bank) return bank;
  const [mu, la, ne, lab, vi, a3, stc] = await Promise.all([load('data/muscles.json'), load('data/landmarks.json'), load('data/neuro.json'), load('data/lab.json'), load('data/visceras.json'), load('data/acidentes3d.json'), load('data/structures.json')]);
  const rg = await load('data/regioes.json').catch(() => ({ grupos: {}, r: [] }));
  const cards = [];
  const add = c => cards.push(c);
  for (const m of mu.m) {
    const reg = m.g.split('-')[0], grp = mu.grupos[m.g];
    const base = { reg, grp, k: m.id, sys: 'muscular', name: m.n };
    add({ ...base, id: `m:${m.id}:o`, cat: 'oi', f: `Origem (fixação proximal) do m. ${m.n}`, b: m.o, x: m.i ? `Inserção: ${m.i}` : '' });
    add({ ...base, id: `m:${m.id}:i`, cat: 'oi', f: `Inserção (fixação distal) do m. ${m.n}`, b: m.i, x: `Origem: ${m.o}` });
    add({ ...base, id: `m:${m.id}:n`, cat: 'nv', f: `Inervação do m. ${m.n}`, b: `${m.nv}${m.rz ? ` (${m.rz})` : ''}`, x: m.cl || '' });
    add({ ...base, id: `m:${m.id}:a`, cat: 'fn', f: `Ação (função) do m. ${m.n}`, b: m.a, x: m.cl || '' });
  }
  for (const l of la.l) {
    const pass = l.t === 'passa';
    add({ id: `l:${l.id}`, cat: 'ac', reg: l.reg, grp: 'Acidentes ósseos', k: l.id, sys: 'esqueletico', name: l.n,
      f: pass ? `O que passa por: ${l.n} (${l.osso})?` : l.t === 'ref' ? `${l.n} (${l.osso}): o que é e com o que se relaciona?` : `O que se fixa em: ${l.n} (${l.osso})?`, b: l.c, x: l.cl || '', go: a3.a[l.id] ? '#atlas-acid:' + l.id : '' });
  }
  // ossos do carpo: cada um é um osso (ficha em structures.json), não um acidente; o id l:<osso> mantém o progresso antigo
  for (const [k, id] of [['escafoide', 'escafoide'], ['semilunar', 'semilunar'], ['piramidal', 'piramidal'], ['pisiforme', 'pisiforme'], ['trapezio-osso', 'trapezio'], ['trapezoide', 'trapezoide'], ['capitato', 'capitato'], ['hamato', 'hamato']]) {
    const o = stc.s[k]; if (!o) continue;
    add({ id: `l:${id}`, cat: 'ac', reg: 'ms', grp: 'Ossos do carpo', k, sys: 'esqueletico', name: o.n, f: `${o.n} (osso do carpo): onde fica e com o que se articula?`, b: `${o.loc}. ${o.mor}${o.rel && !o.rel.startsWith('Ver ') ? '. ' + o.rel : ''}`, x: o.cl || '', go: '#atlas-carpo' });
  }
  for (const p of ne.p) {
    if (p.e) add({ id: `n:${p.id}:e`, cat: 'em', reg: 'neuro', grp: p.grp, k: p.id, sys: 'nervoso', name: p.n, f: `Origem embriológica: ${p.n}`, b: p.e, x: '' });
    if (p.f) add({ id: `n:${p.id}:f`, cat: 'ne', reg: 'neuro', grp: p.grp, k: p.id, sys: 'nervoso', name: p.n, f: `${p.n}: o que controla / qual a função?`, b: p.f + (p.loc ? `\nLocalização: ${p.loc}` : ''), x: p.cl || '' });
  }
  for (const v of ne.vesiculas) for (const s of v.s) add({ id: `v:${s.n}`, cat: 'em', reg: 'neuro', grp: 'Vesículas encefálicas', k: norm(s.n), sys: 'nervoso', name: s.n, f: `O que se origina do ${s.n.toLowerCase()} (vesícula do ${v.p.toLowerCase()})?`, b: `${s.d}. Cavidade: ${s.cav}.`, x: '' });
  for (const n of ne.nc) {
    add({ id: `nc:${n.n}:f`, cat: 'nc', reg: 'neuro', grp: 'Nervos cranianos', k: 'nc' + n.n, sys: 'nervoso', name: `NC ${n.n}`, f: `NC ${n.n} (${n.nome}): função e tipo`, b: `${n.tipo}. ${n.f}`, x: n.cl || '' });
    add({ id: `nc:${n.n}:o`, cat: 'nc', reg: 'neuro', grp: 'Nervos cranianos', k: 'nc' + n.n, sys: 'nervoso', name: `NC ${n.n}`, f: `NC ${n.n} (${n.nome}): origem aparente e por onde sai do crânio`, b: `${n.orig}. Sai por: ${n.forame}.`, x: '' });
  }
  for (const p of ne.plexos) for (const [n, rz, t] of p.ramos) add({ id: `px:${norm(n).replace(/ /g, '-')}`, cat: 'px', reg: 'neuro', grp: p.n, k: norm(n), sys: 'nervoso', name: n, f: `${n}: raízes e território`, b: `${rz}. ${t}`, x: '' });
  // Vísceras e grandes vasos (cardiovascular, respiratório, digestório)
  for (const x of vi.v) {
    const base = { reg: x.g.split('-')[0], grp: vi.grupos[x.g], k: x.k3 || x.id, sys: x.sys, name: x.n };
    if (x.loc) add({ ...base, id: `vi:${x.id}:loc`, cat: 'vi', f: `${x.n}: localização e relações`, b: x.loc + (x.rel ? `\n${x.rel}` : ''), x: '' });
    if (x.mor) add({ ...base, id: `vi:${x.id}:mor`, cat: 'vi', f: `${x.n}: características morfológicas`, b: x.mor, x: '' });
    if (x.irr) add({ ...base, id: `vi:${x.id}:irr`, cat: 'ir', f: `${x.n}: irrigação arterial`, b: x.irr, x: [x.ven && `Veias: ${x.ven}`, x.linf && `Linfa: ${x.linf}`].filter(Boolean).join('\n') });
    if (x.inv) add({ ...base, id: `vi:${x.id}:inv`, cat: 'vi', f: `${x.n}: inervação`, b: x.inv, x: '' });
    if (x.fun) add({ ...base, id: `vi:${x.id}:fun`, cat: 'vi', f: `${x.n}: função`, b: x.fun, x: x.cl || '' });
    if (x.cl) add({ ...base, id: `vi:${x.id}:cl`, cat: 'cl', f: `${x.n}: principal correlação clínica`, b: x.cl, x: '' });
  }
  // Anatomia topográfica: limites e conteúdo de cada região
  for (const x of rg.r) {
    const base = { reg: 'topo', grp: rg.grupos[x.g], k: x.id, sys: 'topografica', name: x.n, cat: 'tp' };
    add({ ...base, id: `tp:${x.id}:lim`, f: `${x.n}: limites`, b: x.lim, x: '' });
    add({ ...base, id: `tp:${x.id}:cont`, f: `${x.n}: o que passa ou o que contém`, b: x.cont, x: x.cl || '' });
  }
  // Identificação em fotos reais (um cartão por alfinete); peças de outros módulos e do atlas privado entram se existirem
  const extra = async f => { try { const r = await fetch(f); return r.ok ? await r.json() : null; } catch { return null; } };
  const L2 = [lab, await extra('data/lab2.json'), await extra('data/lab3.json'), await extra('data/lab_atlas.json'), await extra('data/lab_tronco.json')].filter(Boolean);
  for (const L of L2) for (const pc of L.pecas.filter(x => x.src2 !== 'pratica')) { const masks = pc.m.filter(m => m.box).map(m => m.box); pc.m.forEach((m, i) => {
    const R = L.regioes[pc.r];
    add({ id: `lab:${pc.id}:${i}`, cat: 'id', reg: L === lab ? 'gu' : pc.src2 === 'osteo' ? 'osteo' : pc.src2 === 'cadernos' ? 'cadernos' : pc.r === 'atlas-tronco' ? 'tronco' : 'lab2', grp: R ? R.n : 'Peças', sys: R ? R.sys : 'urinario', k: norm(m.n), name: m.n,
      f: 'Qual estrutura está marcada?', img: pc.img, pin: [m.x, m.y], masks, b: m.n, x: m.note || (L.notas || {})[m.n] || lab.notas[m.n] || '', hint: lab.dicas[m.n] || '' });
  }); }
  // Prova prática · Prática 2: pranchas da turma recortadas por foto, rótulos cobertos e um destacado
  const PR = await extra('data/pratica.json');
  if (PR) for (const c of PR.cards) add({ id: c.id, cat: 'id', reg: 'pratica', grp: 'Prática 2 · ' + c.grp, sys: c.sys, k: norm(c.n), name: c.n,
    f: 'Qual é o nome no rótulo destacado? Siga a linha até a estrutura.', img: c.img, masks: c.masks, hi: c.hi, b: c.n, x: c.note || '', hint: '' });
  // Gincana de neuroanatomia em texto (pública)
  const QS = await extra('data/questions.json');
  if (QS) for (const q of QS.filter(q => q.tema === 'gincana')) add({ id: 'gt:' + q.id, cat: 'gt', reg: 'neuro', grp: 'Gincana de neuroanatomia', k: norm(q.o[q.a]), sys: 'nervoso', name: q.o[q.a], f: q.q, b: q.o[q.a], x: q.c || '' });
  // Questões com imagem das aulas (gincana etc.), só na versão privada
  const CA = await extra('data/cards_atlas.json'); if (CA) for (const c of CA.cards) add(c);
  // Aba Cadáver (roteiro do baralho ComprehensiveCadaver): textos e imagens próprias, mais fotos de licença aberta com crédito
  const CV = await extra('data/cadaver.json');
  if (CV) for (const L of [CV, ...(await Promise.all((CV.pacotes || []).map(extra))).filter(Boolean)]) for (const c of L.cards) {
    const base = { reg: 'cadaver', dk: c.dk, grp: c.g, sys: c.sys || 'topografica', k: c.k || c.id, name: c.n || c.b.slice(0, 60), x: c.x || '' };
    add({ ...base, id: c.id, cat: c.img ? 'id' : 'cv', f: c.f, b: c.b, ...(c.img ? { img: c.img, img2: c.img2 || '', cr: (CV.creditos || {})[c.cr] || null } : {}), go: c.go || '' });
  }
  bank = cards;
  return cards;
}
export const allCards = () => [...(bank || []), ...S.st.custom.cards.map(c => ({ ...c, cat: 'cu', reg: c.reg || 'cu', grp: c.deck || 'Meus cartões', sys: c.sys || 'custom' }))];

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
export function decks() {
  const cs = allCards();
  const D = [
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
    { id: 'inerv', n: 'Só inervação (todos os músculos)', d: 'Revisão transversal', f: c => c.cat === 'nv' }
  ];
  for (const [id, n, d, g] of CADAVER) D.push({ id: 'cv-' + id, n, d, aba: 'cadaver', grupo: g, f: c => c.reg === 'cadaver' && c.dk === id });
  for (const d of S.st.custom.decks) D.push({ id: 'c:' + d.id, n: d.n, d: 'Baralho personalizado', custom: d, f: c => (d.cats || []).includes(c.cat) && (!d.regs || !d.regs.length || d.regs.includes(c.reg)) || (d.ids || []).includes(c.id) || (c.cat === 'cu' && c.deck === d.n) });
  if (S.st.custom.cards.length) D.push({ id: 'meus', n: 'Meus cartões', d: 'Criados por você', f: c => c.cat === 'cu' });
  return D.map(d => ({ ...d, cards: d.aba && d.grupo !== TX ? mistura(cs.filter(d.f)) : cs.filter(d.f) })).filter(d => d.cards.length || (d.id !== 'tronco' && d.aba !== 'cadaver'));
}

// ---------- SM-2 ----------
const MIN = 60e3, DAY = 864e5;
const STEPS = [1 * MIN, 10 * MIN];
export const isDue = (s, now = Date.now()) => s && s.d <= now;
export function counts(cards, now = Date.now()) {
  let nw = 0, due = 0, learn = 0, rev = 0, mature = 0;
  for (const c of cards) { const s = S.st.srs[c.id]; if (!s) nw++; else { if (s.d <= now) due++; if (s.s === 'learn') learn++; else { rev++; if (s.i >= 21) mature++; } } }
  return { nw, due, learn, rev, mature, total: cards.length };
}
export function newToday() { const k = new Date().toDateString(); return S.st.log.filter(l => l.k === 'card' && l.nw && new Date(l.t).toDateString() === k).length; }

// grade: 0 Errei, 1 Difícil, 2 Médio, 3 Fácil
export function preview(id, grade) { const s = next(S.st.srs[id], grade); return s.d - Date.now(); }
function next(prev, g) {
  const now = Date.now();
  const s = prev ? { ...prev } : { s: 'learn', st: 0, i: 0, e: 2.5, r: 0, l: 0 };
  if (s.s === 'learn') {
    if (g === 0) { s.st = 0; s.d = now + STEPS[0]; }
    else if (g === 1) { s.d = now + (s.st === 0 ? 6 * MIN : STEPS[s.st]); }
    else if (g === 2) { s.st++; if (s.st >= STEPS.length) { s.s = 'rev'; s.i = 1; s.d = now + DAY; } else s.d = now + STEPS[s.st]; }
    else { s.s = 'rev'; s.i = 4; s.d = now + 4 * DAY; }
  } else {
    if (g === 0) { s.l++; s.e = Math.max(1.3, s.e - .2); s.s = 'learn'; s.st = 0; s.i = Math.max(1, Math.round(s.i * .5)); s.d = now + STEPS[0]; }
    else {
      if (g === 1) { s.e = Math.max(1.3, s.e - .15); s.i = Math.max(s.i + 1, Math.round(s.i * 1.2)); }
      else if (g === 2) { s.i = Math.max(s.i + 1, Math.round(s.i * s.e)); }
      else { s.e += .15; s.i = Math.max(s.i + 1, Math.round(s.i * s.e * 1.3)); }
      s.i = Math.min(s.i, 365); s.d = now + s.i * DAY;
    }
  }
  s.r++; s.last = now;
  return s;
}
export function answer(card, g) {
  const wasNew = !S.st.srs[card.id];
  S.st.srs[card.id] = next(S.st.srs[card.id], g);
  master(card.k, g >= 2, { name: card.name, sys: card.sys, reg: card.reg, src: 'card' });
  log('card', { id: card.id, g, nw: wasNew ? 1 : 0, cat: card.cat, reg: card.reg, name: card.name });
}
export function fmtIvl(ms) { if (ms < 3600e3) return `${Math.max(1, Math.round(ms / 60e3))} min`; if (ms < DAY) return `${Math.round(ms / 3600e3)} h`; const d = Math.round(ms / DAY); return d < 31 ? `${d} d` : `${Math.round(d / 30)} m`; }

// Fila de estudo: vencidos primeiro, depois novos até o limite diário.
export function queue(cards, { cram = false } = {}) {
  const now = Date.now();
  const due = cards.filter(c => S.st.srs[c.id] && S.st.srs[c.id].d <= now).sort((a, b) => S.st.srs[a.id].d - S.st.srs[b.id].d);
  const left = Math.max(0, S.st.settings.newPerDay - newToday());
  const fresh = cards.filter(c => !S.st.srs[c.id]).slice(0, cram ? 50 : left);
  return [...due, ...fresh];
}
