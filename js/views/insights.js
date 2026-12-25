// Acertos e pontos fracos, calculados só com as respostas do estudante. Usado na tela Progresso.
import { pct } from '../core.js';
import { S } from '../store.js';
import { allCards, CADAVER } from '../srs.js';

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
