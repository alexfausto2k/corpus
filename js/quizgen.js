// Gerador de questões a partir do banco anatômico + questões escritas (clínicas e das provas).
import { load, shuffle, pick, norm } from './core.js';

const EMB = ['Telencéfalo', 'Diencéfalo', 'Mesencéfalo', 'Metencéfalo', 'Mielencéfalo', 'Crista neural', 'Porção caudal do tubo neural'];
function embShort(e) {
  if (/crista neural/i.test(e) && !/tubo neural/i.test(e.split('.')[0])) return 'Crista neural';
  for (const k of ['Mielencéfalo', 'Metencéfalo', 'Diencéfalo', 'Telencéfalo']) if (e.includes(k)) return k;
  if (/^Mesencéfalo/.test(e)) return 'Mesencéfalo';
  if (/caudal do tubo neural/i.test(e)) return 'Porção caudal do tubo neural';
  return null;
}
const first = s => s.split(/(?<=[.;:])\s/)[0].replace(/[.;:]$/, '');
const uniqBy = (arr, f) => { const seen = new Set(); return arr.filter(x => { const k = f(x); if (seen.has(k)) return false; seen.add(k); return true; }); };

async function data() {
  const [mu, la, ne, lab, qs, gu, vi, rg] = await Promise.all(['muscles', 'landmarks', 'neuro', 'lab', 'questions', 'questions_gu', 'visceras', 'regioes'].map(n => load(`data/${n}.json`)));
  let lab2 = null, lab3 = null, pra = null; try { lab2 = await load('data/lab2.json'); } catch { } try { lab3 = await load('data/lab3.json'); } catch { } try { pra = await load('data/pratica.json'); } catch { }
  return { mu, la, ne, lab, qs, gu, vi, rg, lab2, lab3, pra };
}
function mc(base, correct, distract, explain) {
  const opts = shuffle([{ t: correct, ok: true, w: '' }, ...distract]);
  return { ...base, tipo: 'mc', o: opts.map(o => o.t), a: opts.findIndex(o => o.ok), w: opts.map(o => o.ok ? '' : o.w), c: explain };
}
function pool(mu, m, dif) {
  const reg = m.g.split('-')[0];
  if (dif >= 3) { const g = mu.m.filter(x => x.g === m.g && x.id !== m.id); if (g.length >= 4) return g; }
  if (dif >= 2) return mu.m.filter(x => x.g.split('-')[0] === reg && x.id !== m.id);
  return mu.m.filter(x => x.id !== m.id);
}
function muscleQ(mu, m, kind, dif) {
  const reg = m.g.split('-')[0];
  const base = { id: `g:m:${m.id}:${kind}`, sys: 'muscular', reg, dif, src: 'Gerada do banco (Moore)' };
  const P = pool(mu, m, dif);
  if (kind === 'nv') {
    const d = uniqBy(shuffle(P).filter(x => norm(x.nv) !== norm(m.nv)), x => norm(x.nv)).slice(0, 4).map(x => ({ t: x.nv, w: `Inerva, por exemplo, o m. ${x.n}.` }));
    return mc({ ...base, tema: 'inervacao', q: `Qual é a inervação do m. ${m.n}?` }, m.nv, d, `${m.nv}${m.rz ? ` (${m.rz})` : ''}. ${m.cl || ''}`.trim());
  }
  if (kind === 'a') {
    const d = uniqBy(shuffle(P).filter(x => norm(x.a) !== norm(m.a)), x => norm(x.a)).slice(0, 4).map(x => ({ t: first(x.a), w: `É a ação do m. ${x.n}.` }));
    return mc({ ...base, tema: 'funcao', q: `Qual é a principal ação do m. ${m.n}?` }, first(m.a), d, m.a);
  }
  if (kind === 'o') {
    const d = uniqBy(shuffle(P).filter(x => norm(x.o) !== norm(m.o)), x => norm(x.o)).slice(0, 4).map(x => ({ t: first(x.o), w: `É a origem do m. ${x.n}.` }));
    return mc({ ...base, tema: 'origem', q: `Qual é a origem (fixação proximal) do m. ${m.n}?` }, first(m.o), d, `Origem: ${m.o}. Inserção: ${m.i}.`);
  }
  // inserção reversa: qual músculo se insere ali
  const d = uniqBy(shuffle(P).filter(x => norm(x.i) !== norm(m.i)), x => x.n).slice(0, 4).map(x => ({ t: `M. ${x.n}`, w: `O m. ${x.n} se insere em: ${first(x.i)}.` }));
  return mc({ ...base, tema: 'insercao', q: `Qual músculo tem inserção (fixação distal) em: ${first(m.i).toLowerCase()}?` }, `M. ${m.n}`, d, `M. ${m.n}: ${m.i}.`);
}
function landmarkQ(la, l, dif) {
  const same = la.l.filter(x => x.id !== l.id && x.t === l.t && (dif < 2 || x.reg === l.reg));
  const src = same.length >= 4 ? same : la.l.filter(x => x.id !== l.id && x.t === l.t);
  const d = pick(src, 4).map(x => ({ t: first(x.c), w: `Corresponde a: ${x.n}.` }));
  return mc({ id: `g:l:${l.id}`, sys: 'esqueletico', reg: l.reg, tema: 'acidentes', dif, src: 'Gerada do banco (Moore)', q: l.t === 'passa' ? `O que passa por este acidente ósseo: ${l.n.toLowerCase()}${norm(l.n).includes(norm(l.osso)) ? '' : ` (${l.osso.toLowerCase()})`}?` : l.t === 'ref' ? `Qual descrição corresponde a: ${l.n.toLowerCase()} (${l.osso.toLowerCase()})?` : `O que se fixa neste acidente ósseo: ${l.n.toLowerCase()}${norm(l.n).includes(norm(l.osso)) ? '' : ` (${l.osso.toLowerCase()})`}?` }, first(l.c), d, l.c + (l.cl ? ' ' + l.cl : ''));
}
function embQ(ne, p) {
  const s = embShort(p.e); if (!s) return null;
  const d = shuffle(EMB.filter(x => x !== s)).slice(0, 4).map(x => ({ t: x, w: `${x}: ${{ 'Telencéfalo': 'hemisférios cerebrais', 'Diencéfalo': 'tálamo, hipotálamo, epitálamo, subtálamo, retina', 'Mesencéfalo': 'mesencéfalo (colículos, pedúnculos)', 'Metencéfalo': 'ponte e cerebelo', 'Mielencéfalo': 'bulbo', 'Crista neural': 'gânglios, células de Schwann, medula da suprarrenal', 'Porção caudal do tubo neural': 'medula espinal' }[x]}.` }));
  return mc({ id: `g:e:${p.id}`, sys: 'nervoso', reg: 'neuro', tema: 'embriologia', dif: 2, src: 'Gerada do banco (Machado)', q: `Qual é a origem embriológica: ${p.n.toLowerCase()}?` }, s, d, p.e);
}
function fnQ(ne, p) {
  if (!p.f || p.grp === 'Embriologia' || p.grp === 'Meninges') return null;
  const others = ne.p.filter(x => x.id !== p.id && x.f && !['Embriologia', 'Meninges', 'SNP', 'Ventrículos e líquor'].includes(x.grp));
  const d = pick(others, 4).map(x => ({ t: x.n, w: `${x.n}: ${first(x.f)}.` }));
  return mc({ id: `g:f:${p.id}`, sys: 'nervoso', reg: 'neuro', tema: 'funcao', dif: 2, src: 'Gerada do banco (Machado)', q: `Qual estrutura é responsável por: ${first(p.f).replace(/^\w/, c => c.toLowerCase())}?` }, p.n, d, p.f + (p.cl ? ' ' + p.cl : ''));
}
function ncQ(ne, n) {
  const d = pick(ne.nc.filter(x => x.n !== n.n && x.forame !== n.forame), 4).map(x => ({ t: `NC ${x.n} (${x.nome})`, w: `Sai por: ${x.forame}.` }));
  return mc({ id: `g:nc:${n.n}`, sys: 'nervoso', reg: 'neuro', tema: 'funcao', dif: 2, src: 'Gerada do banco', q: `Qual nervo craniano tem esta função: ${first(n.f).toLowerCase()}?` }, `NC ${n.n} (${n.nome})`, d, `${n.tipo}. ${n.f}. Sai do crânio por: ${n.forame}.`);
}
function vfQ(mu, m) {
  const truth = Math.random() < .5;
  const other = shuffle(mu.m.filter(x => norm(x.nv) !== norm(m.nv) && x.g.split('-')[0] === m.g.split('-')[0]))[0] || mu.m[0];
  const nv = truth ? m.nv : other.nv;
  return { id: `g:vf:${m.id}`, tipo: 'vf', sys: 'muscular', reg: m.g.split('-')[0], tema: 'inervacao', dif: 1, src: 'Gerada do banco (Moore)', q: `O m. ${m.n} é inervado por: ${nv}.`, v: truth, c: `${truth ? 'Verdadeiro' : 'Falso'}: o m. ${m.n} é inervado por ${m.nv}${m.rz ? ` (${m.rz})` : ''}.${truth ? '' : ` ${nv} inerva, por exemplo, o m. ${other.n}.`}` };
}
function imgQ(lab, pc, i, reg = 'gu') {
  const m = pc.m[i]; const R = lab.regioes[pc.r]; const dicas = lab.dicas || {}, notas = lab.notas || {};
  const names = [...new Set(lab.pecas.filter(p => lab.regioes[p.r].sys === R.sys && (p.src2 === 'osteo') === (pc.src2 === 'osteo')).flatMap(p => p.m.map(x => x.n)))].filter(n => norm(n) !== norm(m.n));
  if (names.length < 3) return null;
  // primeiro nomes da mesma região (alternativas plausíveis), depois do mesmo sistema
  const same = [...new Set(lab.pecas.filter(p => p.r === pc.r).flatMap(p => p.m.map(x => x.n)))].filter(n => norm(n) !== norm(m.n));
  const d = [...new Set([...shuffle(same).slice(0, 4), ...shuffle(names)])].slice(0, 4).map(n => ({ t: n, w: dicas[n] ? `Dica para reconhecer ${n}: ${dicas[n]}` : '' }));
  const masks = pc.m.filter(x => x.box).map(x => x.box);
  return mc({ id: `g:img:${pc.id}:${i}`, sys: R.sys, reg, tema: 'identificacao', dif: 2, src: reg === 'gu' ? 'Foto de peça real (prática UFC)' : reg === 'cadernos' ? 'Foto da turma (caderno do estudante)' : 'Foto da turma (legendas cobertas)', img: pc.img, pin: [m.x, m.y], masks, q: 'Qual estrutura está marcada na peça?' }, m.n, d, (m.note || notas[m.n] || '') + (dicas[m.n] ? ` Dica: ${dicas[m.n]}` : ''));
}
function assocQ(mu, regs) {
  const P = uniqBy(shuffle(mu.m.filter(m => !regs.length || regs.includes(m.g.split('-')[0]))), m => norm(m.nv)).slice(0, 4);
  if (P.length < 4) return null;
  return { id: 'g:as:' + P.map(m => m.id).join('.'), tipo: 'assoc', sys: 'muscular', reg: P[0].g.split('-')[0], tema: 'inervacao', dif: 2, src: 'Gerada do banco (Moore)', q: 'Associe cada músculo à sua inervação.', pares: P.map(m => [`M. ${m.n}`, m.nv]), c: P.map(m => `${m.n}: ${m.nv}${m.rz ? ` (${m.rz})` : ''}`).join(' · ') };
}

// Vísceras: irrigação, inervação, função e localização (frases inteiras, curtas o bastante para alternativas)
const brief = s => s.length <= 150 ? s : s.split(/(?<=\.)\s/)[0];
const full = s => s.replace(/\.$/, '');
// alternativas de irrigação não podem citar as mesmas artérias da resposta (evita alternativa meio certa)
const STOPW = new Set(['arteria', 'arterias', 'ramo', 'ramos', 'direita', 'esquerda', 'direito', 'esquerdo', 'superior', 'superiores', 'inferior', 'inferiores', 'parte', 'partes', 'toracica', 'abdominal', 'principal', 'depois', 'cervical', 'origem']);
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const terms = s => new Set(fold(s).split(/[^a-z0-9]+/).filter(w => w.length > 4 && !STOPW.has(w)));
const disjoint = (a, b) => { const A = terms(a); for (const w of terms(b)) if (A.has(w)) return false; return true; };
function viscQ(vi, x, kind) {
  const base = { sys: x.sys, reg: 'visc', dif: 2, src: 'Gerada do banco (Moore)' };
  const same = vi.v.filter(y => y.id !== x.id && y.sys === x.sys); const any = vi.v.filter(y => y.id !== x.id);
  const P = same.length >= 4 ? same : any;
  if (kind === 'irr') {
    if (!x.irr) return null;
    const d = uniqBy(shuffle(P).filter(y => y.irr && disjoint(y.irr, x.irr)), y => norm(y.irr)).slice(0, 4).map(y => ({ t: full(y.irr), w: `Irrigação de: ${y.n}.` }));
    return mc({ ...base, id: `g:vi:${x.id}:irr`, tema: 'irrigacao', q: `Qual é a irrigação arterial: ${x.n.toLowerCase()}?` }, full(x.irr), d, x.irr + (x.ven ? ` Veias: ${x.ven}` : ''));
  }
  if (kind === 'inv') {
    if (!x.inv) return null;
    const d = uniqBy(shuffle(any).filter(y => y.inv && norm(y.inv) !== norm(x.inv)), y => norm(y.inv)).slice(0, 4).map(y => ({ t: full(y.inv), w: `Inervação de: ${y.n}.` }));
    return mc({ ...base, id: `g:vi:${x.id}:inv`, tema: 'inervacao', q: `Qual é a inervação: ${x.n.toLowerCase()}?` }, full(x.inv), d, x.inv);
  }
  const txt = kind === 'fun' ? x.fun : x.loc; if (!txt) return null;
  const val = y => norm(kind === 'fun' ? y.fun || '' : y.loc || '');
  if (any.some(y => val(y) === norm(txt))) return null;
  const d = pick(P.filter(y => val(y)), 4).map(y => ({ t: y.n, w: `${y.n}: ${brief((kind === 'fun' ? y.fun : y.loc) || '')}` }));
  return mc({ ...base, id: `g:vi:${x.id}:${kind}`, tema: kind === 'fun' ? 'funcao' : 'localizacao', q: kind === 'fun' ? `Qual estrutura tem esta função: ${brief(txt).replace(/^\w/, c => c.toLowerCase())}` : `Qual estrutura se localiza assim: ${brief(txt).replace(/^\w/, c => c.toLowerCase())}` }, x.n, d, `${x.n}. ${txt}${x.cl ? ' ' + x.cl : ''}`);
}
function viscVF(vi, x) {
  if (!x.irr) return null;
  const truth = Math.random() < .5;
  const other = shuffle(vi.v.filter(y => y.irr && y.id !== x.id && disjoint(y.irr, x.irr)))[0];
  if (!truth && !other) return null;
  const irr = truth ? x.irr : other.irr;
  return { id: `g:vvf:${x.id}`, tipo: 'vf', sys: x.sys, reg: 'visc', tema: 'irrigacao', dif: 1, src: 'Gerada do banco (Moore)', q: `${x.n} — irrigação arterial: ${full(irr)}.`, v: truth, c: `${truth ? 'Verdadeiro' : 'Falso'}. ${x.n}: ${x.irr}${truth ? '' : ` A irrigação citada é de: ${other.n}.`}` };
}
// Anatomia topográfica: limites e conteúdo das regiões
function topoQ(rg, x, kind) {
  const base = { sys: 'topografica', reg: 'topo', dif: 2, src: 'Gerada do banco (Moore)', tema: 'topografia' };
  const same = rg.r.filter(y => y.id !== x.id && y.g === x.g), P = same.length >= 3 ? same : rg.r.filter(y => y.id !== x.id);
  if (kind === 'lim') {
    const d = pick(P, 4).map(y => ({ t: full(y.lim), w: `Limites de: ${y.n}.` }));
    return mc({ ...base, id: `g:tp:${x.id}:lim`, q: `Quais são os limites: ${x.n.toLowerCase()}?` }, full(x.lim), d, `${x.n}: ${x.lim}.${x.cl ? ' ' + x.cl : ''}`);
  }
  const d = pick(P, 4).map(y => ({ t: y.n, w: `${y.n}: ${brief(y.cont)}` }));
  return mc({ ...base, id: `g:tp:${x.id}:cont`, q: `Qual região tem este conteúdo: ${full(x.cont).replace(/^\w/, c => c.toLowerCase())}?` }, x.n, d, `${x.n}. ${x.cont}.${x.cl ? ' ' + x.cl : ''}`);
}

const REGSET = { visc: ['visc'], ms: ['ms'], mi: ['mi'], tr: ['tr', 'torax', 'dorso'], cp: ['cb', 'pc', 'cabeca', 'pescoco'], neuro: ['neuro'], gu: ['gu'], topo: ['topo'], lab2: ['lab2'], cadernos: ['cadernos'], osteo: ['osteo'], pratica: ['pratica'] };
export const SYSTEMS = [['muscular', 'Muscular'], ['esqueletico', 'Esquelético'], ['nervoso', 'Nervoso'], ['cardiovascular', 'Cardiovascular'], ['respiratorio', 'Respiratório'], ['digestorio', 'Digestório'], ['urinario', 'Urinário'], ['genital-masc', 'Genital masculino'], ['genital-fem', 'Genital feminino'], ['endocrino', 'Endócrino'], ['linfatico', 'Linfático'], ['sentidos', 'Órgãos dos sentidos'], ['topografica', 'Topografia']];
export const REGIONS = [['ms', 'Membro superior'], ['mi', 'Membro inferior'], ['tr', 'Tronco'], ['cp', 'Cabeça e pescoço'], ['visc', 'Vísceras, glândulas e sentidos'], ['topo', 'Regiões topográficas'], ['lab2', 'Fotos da turma (vasos e vísceras)'], ['pratica', 'Prática 2 (pranchas)'], ['cadernos', 'Fotos dos cadernos (peças da turma)'], ['osteo', 'Pranchas de osteologia'], ['neuro', 'Neuroanatomia'], ['gu', 'Pelve e períneo (GU)']];
export const TYPES = [['mc', 'Múltipla escolha'], ['vf', 'Verdadeiro ou falso'], ['img', 'Identificação em imagem'], ['assoc', 'Associação'], ['clin', 'Clínicas e de prova']];

// Monta um simulado. cfg = {n, sys:[], regs:[], types:[], dif, tema?}
export async function generate(cfg) {
  const D = await data(); const { mu, la, ne, lab, qs, gu, vi, rg, lab2, lab3, pra } = D;
  const dif = cfg.dif || 2; const sys = cfg.sys || []; const types = cfg.types && cfg.types.length ? cfg.types : ['mc', 'vf', 'img', 'assoc', 'clin'];
  const regs = (cfg.regs || []).flatMap(r => REGSET[r] || [r]);
  const okS = s => !sys.length || sys.includes(s); const okR = r => !regs.length || regs.includes(r);
  const okT = t => !cfg.tema || cfg.tema === t;
  const cand = [];
  if (types.includes('mc')) {
    for (const m of mu.m) if (okS('muscular') && okR(m.g.split('-')[0])) for (const k of ['nv', 'a', 'o', 'i']) cand.push(() => muscleQ(mu, m, k, dif));
    for (const l of la.l) if (okS('esqueletico') && okR(l.reg)) cand.push(() => landmarkQ(la, l, dif));
    for (const x of vi.v) if (okS(x.sys) && okR('visc')) for (const k of ['irr', 'fun', 'loc']) cand.push(() => viscQ(vi, x, k));
    if (okS('topografica') && okR('topo')) for (const x of rg.r) for (const k of ['lim', 'cont']) cand.push(() => topoQ(rg, x, k));
    if (okS('nervoso') && okR('neuro')) { for (const p of ne.p) { if (p.e) cand.push(() => embQ(ne, p)); if (p.f) cand.push(() => fnQ(ne, p)); } for (const n of ne.nc) cand.push(() => ncQ(ne, n)); }
  }
  if (types.includes('vf')) { for (const m of mu.m) if (okS('muscular') && okR(m.g.split('-')[0])) cand.push(() => vfQ(mu, m)); for (const x of vi.v) if (okS(x.sys) && okR('visc')) cand.push(() => viscVF(vi, x)); }
  if (types.includes('img')) for (const pc of lab.pecas) if (okS(lab.regioes[pc.r].sys) && okR('gu')) pc.m.forEach((_, i) => cand.push(() => imgQ(lab, pc, i)));
  if (types.includes('img') && pra) for (const c of pra.cards) if (okS(c.sys) && okR('pratica')) cand.push(() => {
    const same = [...new Set(pra.cards.filter(x => x.r === c.r).map(x => x.n))].filter(n => norm(n) !== norm(c.n)), names = [...new Set(pra.cards.filter(x => x.sys === c.sys).map(x => x.n))].filter(n => norm(n) !== norm(c.n));
    const d = [...new Set([...shuffle(same).slice(0, 4), ...shuffle(names)])].slice(0, 4).map(n => ({ t: n, w: '' }));
    return mc({ id: `g:prc:${c.id}`, sys: c.sys, reg: 'pratica', tema: 'identificacao', dif: 2, src: 'Prática 2 da turma (rótulos cobertos)', img: c.img, masks: c.masks, hi: c.hi, q: 'Qual é o nome no rótulo destacado? Siga a linha até a estrutura.' }, c.n, d, c.note || '');
  });
  if (types.includes('img') && lab2) for (const pc of lab2.pecas) { const rg2 = pc.src2 === 'osteo' ? 'osteo' : 'lab2'; if (pc.src2 !== 'pratica' && okS(lab2.regioes[pc.r].sys) && okR(rg2)) pc.m.forEach((_, i) => cand.push(() => imgQ(lab2, pc, i, rg2))); }
  if (types.includes('img') && lab3) for (const pc of lab3.pecas) if (okS(lab3.regioes[pc.r].sys) && okR('cadernos')) pc.m.forEach((_, i) => cand.push(() => imgQ(lab3, pc, i, 'cadernos')));
  if (types.includes('assoc') && okS('muscular')) for (let i = 0; i < 6; i++) cand.push(() => assocQ(mu, regs.filter(r => ['ms', 'mi', 'tr', 'cb', 'pc'].includes(r))));
  const fixed = [];
  if (types.includes('clin')) {
    for (const q of qs) if (okS(q.sys) && okR(q.reg) && (types.includes(q.tipo) || q.tipo === 'mc')) fixed.push({ ...q, src: q.src || 'Questão comentada (clínica)' });
    for (const q of gu) if (okS(q.sys) && okR('gu')) fixed.push({ ...q, reg: 'gu', tema: 'clinica', dif: 2 });
  }
  for (const q of qs) if (q.tipo !== 'mc' && types.includes(q.tipo) && okS(q.sys) && okR(q.reg)) fixed.push(q);
  const out = []; const seen = new Set();
  const nFixed = Math.min(fixed.length, Math.round(cfg.n * (types.length === 1 && types[0] === 'clin' ? 1 : .35)));
  for (const q of shuffle(fixed).slice(0, nFixed)) if (okT(q.tema)) { out.push(q); seen.add(q.id); }
  for (const f of shuffle(cand)) { if (out.length >= cfg.n) break; const q = f(); if (q && !seen.has(q.id) && okT(q.tema) && (q.tipo !== 'mc' || q.o.length >= 3)) { out.push(q); seen.add(q.id); } }
  for (const q of shuffle(fixed)) { if (out.length >= cfg.n) break; if (!seen.has(q.id)) { out.push(q); seen.add(q.id); } }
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
