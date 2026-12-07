// Inteligência de aprendizagem: métricas e recomendações calculadas só com os resultados reais do estudante.
import { load, pct } from '../core.js';
import { S } from '../store.js';
import { allCards, counts, CATS } from '../srs.js';

const REG = { ms: 'membro superior', mi: 'membro inferior', tr: 'tronco', pc: 'pescoço', cb: 'cabeça', neuro: 'neuroanatomia', gu: 'gênito-urinário', torax: 'tórax', dorso: 'dorso', cabeca: 'cabeça', pelve: 'pelve', pescoco: 'pescoço' };
const TEMA = { inervacao: 'inervação', origem: 'origem e inserção', insercao: 'origem e inserção', funcao: 'função', acidentes: 'acidentes ósseos', embriologia: 'embriologia do SN', relacoes: 'relações anatômicas', identificacao: 'identificação em peças', clinica: 'correlações clínicas' };
const CAT2T = { oi: 'origem e inserção', nv: 'inervação', fn: 'função', ac: 'acidentes ósseos', id: 'identificação em peças', em: 'embriologia do SN', ne: 'funções do SN', nc: 'nervos cranianos', px: 'plexos e nervos', cu: 'meus cartões' };

// Cada resposta vira um evento {t, tema, reg, ok}
function events() {
  const ev = [];
  for (const q of S.st.quizzes) for (const it of q.items || []) ev.push({ t: q.t, tema: TEMA[it.tema] || it.tema || 'geral', reg: REG[it.reg] || it.reg || '', ok: !!it.ok });
  for (const l of S.st.log) {
    if (l.k === 'card') ev.push({ t: l.t, tema: CAT2T[l.cat] || 'flashcards', reg: REG[l.reg] || '', ok: l.g >= 2 });
    if (l.k === 'lab') ev.push({ t: l.t, tema: 'identificação em peças', reg: 'gênito-urinário', ok: !!l.ok });
    if (l.k === '3d' && l.ok !== undefined) ev.push({ t: l.t, tema: 'localização no atlas 3D', reg: '', ok: !!l.ok });
  }
  return ev;
}
const label = e => e.reg && e.tema !== 'identificação em peças' ? `${cap(e.tema)} · ${e.reg}` : cap(e.tema);
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

export function accByTopic(minN = 3) {
  const m = {};
  for (const e of events()) { const k = label(e); (m[k] ||= { n: k, ok: 0, n_: 0 }); m[k].n_++; if (e.ok) m[k].ok++; }
  return Object.values(m).filter(x => x.n_ >= minN).map(x => ({ ...x, p: pct(x.ok, x.n_) })).sort((a, b) => a.p - b.p);
}

export async function overallProgress() {
  const mods = (await load('data/modules.json')).mods;
  const th = mods.reduce((a, m) => a + Math.min(100, (S.st.theory[m.id] || {}).p || 0), 0) / (mods.length * 100);
  const cs = allCards(); const seen = cs.filter(c => S.st.srs[c.id]).length; const fc = cs.length ? seen / cs.length : 0;
  const mature = cs.filter(c => (S.st.srs[c.id] || {}).i >= 7).length / Math.max(1, cs.length);
  const p = Math.round(100 * (th * .35 + fc * .35 + mature * .3));
  return { p, d: `${Math.round(th * 100)}% da teoria · ${seen} de ${cs.length} cartões vistos` };
}

export async function recommendations() {
  const out = []; const c = counts(allCards()); const ev = events();
  if (c.due) out.push({ ic: 'cards', t: `Existem ${c.due} cartões para revisar`, d: 'Revisar no dia certo é o que fixa a memória de longo prazo.', go: '#flashcards' });
  const weak = accByTopic(5).filter(t => t.p < 70)[0];
  if (weak) out.push({ ic: 'alert', t: `Você está errando com frequência: ${weak.n.toLowerCase()}`, d: `${weak.ok} de ${weak.n_} acertos (${weak.p}%). Revise o tema e refaça um simulado focado.`, go: '#simulados' });
  const now = Date.now(), W = 7 * 864e5;
  const by = {}; for (const e of ev) { const k = e.tema; const w = now - e.t < W ? 'a' : now - e.t < 2 * W ? 'b' : null; if (!w) continue; (by[k] ||= { a: [0, 0], b: [0, 0] }); by[k][w][1]++; if (e.ok) by[k][w][0]++; }
  const imp = Object.entries(by).filter(([, v]) => v.a[1] >= 5 && v.b[1] >= 5).map(([k, v]) => [k, pct(...v.a) - pct(...v.b)]).sort((a, b) => b[1] - a[1])[0];
  if (imp && imp[1] >= 5) out.push({ ic: 'trend', t: `Seu desempenho em ${imp[0]} melhorou ${imp[1]} pontos`, d: 'Comparando esta semana com a anterior.', go: '#progresso' });
  const labWrong = new Set(); const labOk = new Set();
  for (const l of S.st.log.filter(l => l.k === 'lab')) { if (labOk.has(l.name) || labWrong.has(l.name)) continue; (l.ok ? labOk : labWrong).add(l.name); }
  if (labWrong.size) out.push({ ic: 'lab', t: `${labWrong.size} estrutura${labWrong.size > 1 ? 's' : ''} para revisar no laboratório`, d: 'O modo Revisão repete só as peças que você errou da última vez.', go: '#laboratorio-revisao' });
  const mods = (await load('data/modules.json')).mods;
  const next = mods.find(m => !(S.st.theory[m.id] || {}).p);
  if (next) out.push({ ic: 'book', t: `Recomendamos estudar: ${next.t}`, d: next.aula, go: '#teoria-' + next.id });
  if (!S.st.challenges.length) out.push({ ic: 'cube', t: 'Experimente o Desafio 3D', d: 'Encontre estruturas no modelo real e ganhe pontos.', go: '#atlas' });
  return out.slice(0, 4);
}
