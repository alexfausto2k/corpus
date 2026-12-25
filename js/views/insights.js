// Acertos e pontos fracos, calculados só com as respostas do estudante. Usado na tela Progresso.
import { pct, load } from '../core.js';
import { S } from '../store.js';
import { allCards, isDue, CADAVER } from '../srs.js';

const REG = { ms: 'membro superior', mi: 'membro inferior', tr: 'tronco', tronco: 'tronco', pc: 'pescoço', pescoco: 'pescoço', cb: 'cabeça', cabeca: 'cabeça', neuro: 'neuroanatomia', torax: 'tórax', dorso: 'dorso', pelve: 'pelve', gu: 'gênito-urinário' };
const SIS = { cardiovascular: 'cardiovascular', respiratorio: 'respiratório', digestorio: 'digestório', endocrino: 'endócrino', linfatico: 'linfático', sentidos: 'órgãos dos sentidos', urinario: 'gênito-urinário', 'genital-masc': 'gênito-urinário', 'genital-fem': 'gênito-urinário' };
const TEMA = { inervacao: 'inervação', origem: 'origem e inserção', insercao: 'origem e inserção', funcao: 'função', acidentes: 'acidentes ósseos', embriologia: 'embriologia', relacoes: 'relações', localizacao: 'localização e relações', morfologia: 'morfologia', irrigacao: 'irrigação e drenagem', drenagem: 'irrigação e drenagem', clinica: 'clínica', topografia: 'anatomia topográfica', gincana: 'gincana de neuroanatomia', identificacao: 'identificação em fotos', atlas: 'localização no Atlas', nc: 'nervos cranianos', px: 'plexos e nervos', cu: 'meus cartões' };
const CAT = { oi: 'origem', nv: 'inervacao', fn: 'funcao', ac: 'acidentes', id: 'identificacao', em: 'embriologia', ne: 'funcao', nc: 'nc', px: 'px', tp: 'topografia', gt: 'gincana', im: 'gincana', ir: 'irrigacao', cl: 'clinica', cu: 'cu' };
const VI = { loc: 'localizacao', mor: 'morfologia', inv: 'inervacao', fun: 'funcao' };
const SOZINHO = ['gincana', 'identificacao', 'atlas', 'nc', 'px', 'cu', 'topografia']; // o tema já diz tudo, sem região

// Cada resposta vira {t, tema, reg, sys, ok}. Só "Errei" conta como erro: "Difícil" quer dizer que lembrou.
function respostas() {
  const ev = [], C = new Map(allCards().map(c => [c.id, c]));
  for (const q of S.st.quizzes) for (const it of q.items || []) ev.push({ t: q.t, tema: it.tema || 'geral', reg: it.reg, sys: it.sys, ok: !!it.ok });
  for (const l of S.st.log) {
    if (l.k === 'card') { const c = C.get(l.id) || {}; ev.push({ t: l.t, tema: l.cat === 'vi' ? VI[String(l.id).split(':').pop()] || 'localizacao' : CAT[l.cat] || 'cu', reg: l.reg, sys: c.sys, dk: l.reg === 'cadaver' ? c.dk || String(l.id) : '', ok: l.g > 0 }); }
    if (l.k === 'lab') ev.push({ t: l.t, tema: 'identificacao', ok: !!l.ok });
    if (l.k === '3d' && l.ok !== undefined) ev.push({ t: l.t, tema: 'atlas', ok: !!l.ok });
  }
  return ev.sort((a, b) => b.t - a.t);
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
function nome(e) {
  if (e.dk) { const d = CADAVER.find(d => d[0] === e.dk); return 'Cadáver · ' + (d ? d[1].replace(/^Peças · /, '') + (d[3] === 'Acidentes ósseos' ? ', ossos' : '') : 'todos'); }
  const t = TEMA[e.tema] || e.tema.replace(/-/g, ' '); if (SOZINHO.includes(e.tema)) return cap(t);
  const r = REG[e.reg] || SIS[e.sys]; return cap(t) + (r ? ' · ' + r : '');
}
// onde treinar cada tema: [rota, texto do botão]
const DECK = { ms: 'ms-mus', mi: 'mi-mus', tr: 'tr-mus', tronco: 'tr-mus', pc: 'cp-mus', cb: 'cp-mus', cabeca: 'cp-mus', pescoco: 'cp-mus' };
const OSSO = { ms: 'acid-ms', mi: 'acid-mi', cabeca: 'acid-cr', pescoco: 'acid-cr', torax: 'acid-tr', dorso: 'acid-tr', pelve: 'acid-tr' };
const VISC = { cardiovascular: 'cardio', respiratorio: 'resp', digestorio: 'diges', endocrino: 'endo', linfatico: 'linf', sentidos: 'sent' };
function treino(e) {
  if (e.dk) return CADAVER.some(d => d[0] === e.dk) ? '#cadaver-' + e.dk : '#cadaver';
  const fixo = { identificacao: '#laboratorio', atlas: '#atlas', nc: '#flashcards-nervos', px: '#flashcards-nervos', topografia: '#flashcards-topo', gincana: '#flashcards-gincana', cu: '#flashcards-meus' }[e.tema]; if (fixo) return fixo;
  if (e.tema === 'acidentes') return '#flashcards-' + (OSSO[e.reg] || 'acid');
  if (VISC[e.sys]) return '#flashcards-' + VISC[e.sys];
  if (e.reg === 'neuro') return '#flashcards-' + (e.tema === 'embriologia' ? 'embrio' : 'neurofn');
  if (['inervacao', 'origem', 'insercao', 'funcao'].includes(e.tema) && DECK[e.reg]) return '#flashcards-' + DECK[e.reg];
  return '#simulados';
}

// Acertos por tema nas últimas `max` respostas de cada um, para que quem melhorou saia da lista.
export function accByTopic(minN = 3, max = 20) {
  const m = {};
  for (const e of respostas()) { const k = nome(e), x = m[k] ||= { n: k, ok: 0, n_: 0, go: treino(e) }; if (x.n_ >= max) continue; x.n_++; if (e.ok) x.ok++; }
  return Object.values(m).filter(x => x.n_ >= minN).map(x => ({ ...x, p: pct(x.ok, x.n_) })).sort((a, b) => a.p - b.p);
}
// Retenção: dos cartões já vistos que voltaram nas últimas quatro semanas, quantos foram lembrados.
export function retencao(dias = 28) {
  const t0 = Date.now() - dias * 864e5, L = S.st.log.filter(l => l.k === 'card' && !l.nw && l.t >= t0), ok = L.filter(l => l.g > 0).length;
  return { n: L.length, ok, p: pct(ok, L.length) };
}
export const respondeu = () => S.st.log.some(l => ['card', 'lab'].includes(l.k) || (l.k === '3d' && l.ok !== undefined)) || S.st.quizzes.length > 0;

// ---------- o que já está fixado (o corpo que acende na tela Progresso) ----------
// Um cartão está fixado quando o próximo retorno está a 6 dias ou mais: no mesmo dia o máximo é 5, então só chega lá quem lembrou em outro dia.
// Uma estrutura está dominada com mais da metade dos cartões fixados (músculo: 3 de origem, inserção, inervação e ação),
// ou com 4 respostas fora dos cartões (Atlas, simulado, peças), 80% certas e as 3 últimas seguidas.
const fixado = s => !!s && s.s === 'rev' && s.i >= 6;
const ROT = { o: 'origem', i: 'inserção', n: 'inervação', a: 'ação' };
function estrutura(n, k, cs, extra) {
  const st = S.st, now = Date.now(); let fx = 0, visto = 0, r = 0, rever = 0; const falta = [];
  for (const c of cs) { const s = st.srs[c.id]; if (s) { visto++; r += s.r || 0; if (isDue(s, now)) rever++; } if (fixado(s)) fx++; else falta.push(ROT[c.id.split(':')[2]] || ''); }
  const fora = [[st.mastery[k], r], [extra && st.mastery[extra], 0]].some(([m, dos]) => m && m.n - dos >= 4 && m.ok / m.n >= .8 && m.st >= 3);
  return { n, k, sabe: fora || (cs.length > 0 && fx >= Math.floor(cs.length / 2) + 1), visto: visto > 0 || !!st.mastery[k] || !!(extra && st.mastery[extra]), falta, rever, parte: fx / cs.length || 0 };
}
export const soma = L => ({ ok: L.filter(x => x.sabe).length, n: L.length, visto: L.filter(x => x.visto).length, rever: L.reduce((a, x) => a + x.rever, 0), luz: L.length ? L.reduce((a, x) => a + (x.sabe ? 1 : x.visto ? .2 + .5 * x.parte : 0), 0) / L.length : 0 });
const FORA = [['Cardiovascular', c => c.sys === 'cardiovascular' && /^vi:/.test(c.id), 'cardio'], ['Respiratório', c => c.sys === 'respiratorio' && /^vi:/.test(c.id), 'resp'], ['Digestório', c => c.sys === 'digestorio' && /^vi:/.test(c.id), 'diges'], ['Endócrino', c => c.sys === 'endocrino' && /^vi:/.test(c.id), 'endo'], ['Linfático', c => c.sys === 'linfatico' && /^vi:/.test(c.id), 'linf'], ['Órgãos dos sentidos', c => c.sys === 'sentidos' && /^vi:/.test(c.id), 'sent'], ['Encéfalo e medula', c => /^n:/.test(c.id), 'neurofn'], ['Nervos cranianos e plexos', c => /^(nc|px):/.test(c.id), 'nervos'], ['Regiões', c => /^tp:/.test(c.id), 'topo']];
const OR = { ms: 'ms', mi: 'mi', cabeca: 'cr', pescoco: 'cr', dorso: 'tr', torax: 'tr', pelve: 'tr' };
// {m, o}: listas de estruturas com região (reg) e grupo (g, gn); fora: sistemas que não aparecem no corpo
export async function dominio() {
  const [mu, la] = await Promise.all([load('data/muscles.json'), load('data/landmarks.json')]), por = new Map(), fora = FORA.map(([n, , d]) => ({ n, d, m: new Map() }));
  for (const c of allCards()) {
    if (/^[ml]:/.test(c.id)) { const k = c.id.split(':').slice(0, 2).join(':'); por.has(k) ? por.get(k).push(c) : por.set(k, [c]); continue; }
    const i = c.reg === 'cadaver' ? -1 : FORA.findIndex(x => x[1](c)); if (i >= 0) { const M = fora[i].m; M.has(c.k) ? M.get(c.k).push(c) : M.set(c.k, [c]); }
  }
  const m = mu.m.map(x => ({ ...estrutura(x.n, x.id, por.get('m:' + x.id) || []), reg: x.g.split('-')[0], g: x.g, gn: mu.grupos[x.g].split(' · ').pop() }));
  const osso = l => l.osso.replace(/\s*\(.*$/, ''), vezes = {}, ids = new Set(la.l.map(l => l.id)); for (const l of la.l) vezes[osso(l)] = (vezes[osso(l)] || 0) + 1;
  const o = la.l.map(l => { const b = vezes[osso(l)] > 1 ? osso(l) : 'Passagens e outros'; return { ...estrutura(l.n, l.id, por.get('l:' + l.id) || [], 'acid:' + l.id), reg: OR[l.reg], g: OR[l.reg] + '|' + b, gn: b }; });
  for (const [k, [c]] of por) if (k.startsWith('l:') && !ids.has(k.slice(2))) o.push({ ...estrutura(c.name, c.k, [c]), reg: OR[c.reg], g: OR[c.reg] + '|Carpo', gn: 'Carpo' });
  return { m, o, fora: fora.map(f => ({ ...soma([...f.m].map(([k, cs]) => estrutura(cs[0].name, k, cs))), nome: f.n, d: f.d })) };
}
