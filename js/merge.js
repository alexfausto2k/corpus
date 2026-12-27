// Mescla dois estados de estudo (de dispositivos diferentes) sem perder nada de nenhum lado.
// Regras: cada item vence pelo próprio carimbo de tempo; listas viram união; o tempo de estudo é somado por dispositivo.
// A função é simétrica e idempotente: mesclar A com B e B com A dá o mesmo resultado, e repetir não muda nada.
const num = x => +x || 0;
// carimbo de um aparelho com o relógio adiantado: não vale como "mais recente"
const DIA = 864e5, futuro = t => t > Date.now() + DIA;
// o item usado por último; com hora do futuro de qualquer lado, o que tem mais respostas
const recente = (a, b, n, t = 'last') => { const x = num(a[t]), y = num(b[t]); if (x === y || futuro(x) || futuro(y)) return num(a[n]) !== num(b[n]) ? (num(a[n]) > num(b[n]) ? a : b) : x >= y ? a : b; return x > y ? a : b; };
// "Apagar tudo" em outro aparelho: do estado antigo só fica o que foi estudado depois disso
function depois(st, ep) {
  const so = (o, t) => Object.fromEntries(Object.entries(o || {}).filter(([, x]) => num(x && x[t]) > ep)), li = l => (l || []).filter(x => num(x.t) > ep), d0 = new Date(ep), d = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`;
  const nasceu = x => { const t = parseInt(String(x.id).replace(/^u:/, '').slice(0, 8), 36); return t > ep && t < ep + 3650 * DIA; }, c = st.custom || {};
  const o = { ...st, epoch: ep, srs: so(st.srs, 'last'), mastery: so(st.mastery, 'last'), theory: so(st.theory, 't'), log: li(st.log), quizzes: li(st.quizzes), challenges: li(st.challenges), labRuns: li(st.labRuns), custom: { ...c, cards: (c.cards || []).filter(nasceu), decks: (c.decks || []).filter(nasceu) }, last: num(st.last && st.last.t) > ep ? st.last : null };
  o.daysDev = Object.fromEntries(Object.entries(st.daysDev || {}).map(([k, x]) => [k, Object.fromEntries(Object.entries(x).filter(([y]) => y > d))]).filter(([, x]) => Object.keys(x).length));
  for (const k of ['acid3d', 'acidOff', 'acidRev']) o[k] = so(st[k], 't');
  return o;
}

// tempo de estudo: days = soma dos dispositivos; daysDev[dispositivo][dia] = segundos. 'legacy' guarda o que existia antes da sincronização.
export function ensureDev(st) {
  if (!st.daysDev) { st.daysDev = { legacy: { ...(st.days || {}) } }; }
  return st;
}
export function sumDays(daysDev) {
  const out = {};
  for (const d of Object.values(daysDev)) for (const [k, v] of Object.entries(d)) out[k] = (out[k] || 0) + v;
  return out;
}

function pickByTime(a, b, tf) { if (!a) return b; if (!b) return a; const f = x => futuro(tf(x)) ? 0 : tf(x); return f(b) > f(a) ? b : a; }
function unionBy(a, b, key, sort) {
  const m = new Map();
  for (const x of [...(a || []), ...(b || [])]) { const k = key(x); if (!m.has(k)) m.set(k, x); }
  const arr = [...m.values()];
  return sort ? arr.sort(sort) : arr;
}

export function merge(local, remote) {
  if (!remote) return local;
  if (!local) return remote;
  let A = { ...local }, B = { ...remote }; // só as listas e tabelas são refeitas; os itens passam como estão (copiar tudo custa caro com milhares de cartões)
  ensureDev(A); ensureDev(B);
  // "Apagar tudo" cria uma nova época: o que é anterior a ela não volta de outro aparelho; o que foi estudado depois, em qualquer um, fica
  if (num(A.epoch) > num(B.epoch)) B = depois(B, num(A.epoch)); else if (num(B.epoch) > num(A.epoch)) A = depois(A, num(B.epoch));
  const newest = num(A.updatedAt) >= num(B.updatedAt) ? A : B, other = newest === A ? B : A;
  const out = { ...other, ...newest };
  out.created = Math.min(num(A.created) || Infinity, num(B.created) || Infinity);
  if (!isFinite(out.created)) out.created = Date.now();
  // preferências (tema, cor, limite de novos): vale quem mexeu nelas por último, não quem estudou por último
  const sA = x => futuro(num(x.settingsAt)) ? 1 : num(x.settingsAt), sN = sA(other) > sA(newest) ? other : newest, sO = sN === newest ? other : newest;
  out.settings = { ...sO.settings, ...sN.settings }; out.settingsAt = num(sN.settingsAt);
  out.goals = { ...other.goals, ...newest.goals };
  out.name = sN.name || sO.name || '';
  out.last = pickByTime(A.last, B.last, x => num(x && x.t));
  out.updatedAt = Math.max(num(A.updatedAt), num(B.updatedAt));
  // repetição espaçada: vale o cartão respondido por último
  out.srs = { ...B.srs };
  for (const [id, s] of Object.entries(A.srs || {})) { const o = out.srs[id]; out.srs[id] = o ? recente(s, o, 'r') : s; }
  // histórico: união, mais recente primeiro
  out.log = unionBy(A.log, B.log, x => x.t + '|' + x.k + '|' + (x.id || x.name || ''), (x, y) => y.t - x.t).slice(0, 900);
  // tempo de estudo por dispositivo (máximo por dia dentro do mesmo dispositivo) e total somado
  out.daysDev = {};
  for (const src of [B.daysDev, A.daysDev]) for (const [dev, d] of Object.entries(src)) { const o = out.daysDev[dev] || (out.daysDev[dev] = {}); for (const [k, v] of Object.entries(d)) o[k] = Math.max(o[k] || 0, v); }
  out.days = sumDays(out.daysDev);
  out.theory = { ...B.theory };
  // o ponto de parada é o mais recente; a porcentagem lida nunca volta atrás por causa de um aparelho atrasado
  for (const [id, t] of Object.entries(A.theory || {})) { const o = out.theory[id]; if (!o) { out.theory[id] = t; continue; } const n = recente(t, o, 'p', 't'); out.theory[id] = { ...n, p: Math.max(num(t.p), num(o.p)) }; }
  // domínio por estrutura: vale o último uso
  out.mastery = { ...B.mastery };
  for (const [k, m] of Object.entries(A.mastery || {})) { const o = out.mastery[k]; out.mastery[k] = o ? recente(m, o, 'n') : m; }
  // cartões e baralhos próprios: união por id (o do estado mais recente vence). fora[id]: quando foi excluído (> 0) ou trazido de volta (< 0); sem isso o outro aparelho traria o excluído
  const fA = (A.custom || {}).fora || {}, fora = { ...((B.custom || {}).fora || {}) }; for (const id in fA) if (!fora[id] || Math.abs(fA[id]) >= Math.abs(fora[id])) fora[id] = fA[id];
  const vale = x => !(fora[x.id] > 0); for (const id in fora) if (fora[id] > 0) delete out.srs[id];
  out.custom = {
    cards: unionBy(newest.custom && newest.custom.cards, other.custom && other.custom.cards, x => x.id).filter(vale),
    decks: unionBy(newest.custom && newest.custom.decks, other.custom && other.custom.decks, x => x.id).filter(vale)
  };
  if (Object.keys(fora).length) out.custom.fora = fora;
  out.quizzes = unionBy(A.quizzes, B.quizzes, x => x.t + '|' + (x.label || x.tema || ''), (x, y) => y.t - x.t);
  out.challenges = unionBy(A.challenges, B.challenges, x => x.t + '|' + (x.label || ''), (x, y) => y.t - x.t);
  out.labRuns = unionBy(A.labRuns, B.labRuns, x => x.t + '|' + (x.label || x.id || ''), (x, y) => y.t - x.t);
  // marcações do atlas 3D: vale o carimbo mais recente de cada acidente
  for (const k of ['acid3d', 'acidOff', 'acidRev']) {
    out[k] = { ...(B[k] || {}) };
    for (const [id, x] of Object.entries(A[k] || {})) { const o = out[k][id]; out[k][id] = !o || num(x.t) >= num(o.t) ? x : o; }
  }
  return out;
}
