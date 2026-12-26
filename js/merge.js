// Mescla dois estados de estudo (de dispositivos diferentes) sem perder nada de nenhum lado.
// Regras: cada item vence pelo próprio carimbo de tempo; listas viram união; o tempo de estudo é somado por dispositivo.
// A função é simétrica e idempotente: mesclar A com B e B com A dá o mesmo resultado, e repetir não muda nada.
const num = x => +x || 0;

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

function pickByTime(a, b, tf) { if (!a) return b; if (!b) return a; return tf(b) > tf(a) ? b : a; }
function unionBy(a, b, key, sort) {
  const m = new Map();
  for (const x of [...(a || []), ...(b || [])]) { const k = key(x); if (!m.has(k)) m.set(k, x); }
  const arr = [...m.values()];
  return sort ? arr.sort(sort) : arr;
}

export function merge(local, remote) {
  if (!remote) return local;
  if (!local) return remote;
  const A = { ...local }, B = { ...remote }; // só as listas e tabelas são refeitas; os itens passam como estão (copiar tudo custa caro com milhares de cartões)
  // "Apagar tudo" cria uma nova época: a época mais recente vence inteira (senão o outro aparelho traria tudo de volta)
  if (num(A.epoch) !== num(B.epoch)) return num(A.epoch) > num(B.epoch) ? A : B;
  ensureDev(A); ensureDev(B);
  const newest = num(A.updatedAt) >= num(B.updatedAt) ? A : B, other = newest === A ? B : A;
  const out = { ...other, ...newest };
  out.created = Math.min(num(A.created) || Infinity, num(B.created) || Infinity);
  if (!isFinite(out.created)) out.created = Date.now();
  // preferências (tema, cor, limite de novos): vale quem mexeu nelas por último, não quem estudou por último
  const sN = num(other.settingsAt) > num(newest.settingsAt) ? other : newest, sO = sN === newest ? other : newest;
  out.settings = { ...sO.settings, ...sN.settings }; out.settingsAt = num(sN.settingsAt);
  out.goals = { ...other.goals, ...newest.goals };
  out.name = newest.name || other.name || '';
  out.last = pickByTime(A.last, B.last, x => num(x && x.t));
  out.updatedAt = Math.max(num(A.updatedAt), num(B.updatedAt));
  // repetição espaçada: vale o cartão respondido por último
  out.srs = { ...B.srs };
  for (const [id, s] of Object.entries(A.srs || {})) { const o = out.srs[id]; out.srs[id] = !o ? s : (num(s.last) > num(o.last) || (num(s.last) === num(o.last) && num(s.r) >= num(o.r))) ? s : o; }
  // histórico: união, mais recente primeiro
  out.log = unionBy(A.log, B.log, x => x.t + '|' + x.k + '|' + (x.id || x.name || ''), (x, y) => y.t - x.t).slice(0, 900);
  // tempo de estudo por dispositivo (máximo por dia dentro do mesmo dispositivo) e total somado
  out.daysDev = {};
  for (const src of [A.daysDev, B.daysDev]) for (const [dev, d] of Object.entries(src)) { const o = out.daysDev[dev] || (out.daysDev[dev] = {}); for (const [k, v] of Object.entries(d)) o[k] = Math.max(o[k] || 0, v); }
  out.days = sumDays(out.daysDev);
  out.theory = { ...B.theory };
  // o ponto de parada é o mais recente; a porcentagem lida nunca volta atrás por causa de um aparelho atrasado
  for (const [id, t] of Object.entries(A.theory || {})) { const o = out.theory[id]; if (!o) { out.theory[id] = t; continue; } const n = num(t.t) > num(o.t) || (num(t.t) === num(o.t) && num(t.p) >= num(o.p)) ? t : o; out.theory[id] = { ...n, p: Math.max(num(t.p), num(o.p)) }; }
  // domínio por estrutura: vale o último uso
  out.mastery = { ...B.mastery };
  for (const [k, m] of Object.entries(A.mastery || {})) { const o = out.mastery[k]; out.mastery[k] = !o ? m : num(m.last) >= num(o.last) ? m : o; }
  // cartões e baralhos próprios: união por id (o do estado mais recente vence)
  out.custom = {
    cards: unionBy(newest.custom && newest.custom.cards, other.custom && other.custom.cards, x => x.id),
    decks: unionBy(newest.custom && newest.custom.decks, other.custom && other.custom.decks, x => x.id)
  };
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
