// Mescla dois estados de estudo (de dispositivos diferentes) sem perder nada de nenhum lado.
// Regras: cada item vence pelo próprio carimbo de tempo; listas viram união; o tempo de estudo é somado por dispositivo.
// A função é simétrica e idempotente: mesclar A com B e B com A dá o mesmo resultado, e repetir não muda nada.
const num = x => +x || 0;
// carimbo de um aparelho com o relógio adiantado: não vale como "mais recente"
const DIA = 864e5, futuro = t => t > Date.now() + DIA;
// o item usado por último; com hora do futuro de qualquer lado, o que tem mais respostas
const recente = (a, b, n, t = 'last') => { const x = num(a[t]), y = num(b[t]); if (x === y || futuro(x) || futuro(y)) { if (num(a[n]) !== num(b[n])) return num(a[n]) > num(b[n]) ? a : b; if (x === y) return empate(a, b); } return x > y ? a : b; };
// mesmo carimbo e conteúdo diferente: os dois aparelhos têm de escolher o mesmo lado, senão um regrava a conta por cima do outro sem fim
const empate = (a, b) => a === b || JSON.stringify(a) >= JSON.stringify(b) ? a : b;
const diaDe = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// dias da ofensiva: união. 2 = trazido de uma cópia. Depois de "Apagar tudo", os anteriores que uma versão antiga do app (que não conhece este campo) devolveu à conta não valem, a não ser que a cópia ou o histórico os tragam
function dias(a, b, ep, log) {
  const o = { ...b }; for (const d in a) o[d] = Math.max(num(o[d]), num(a[d])) || 1; if (!ep) return o;
  const d0 = diaDe(ep), so = Object.keys(o).filter(d => d < d0 && num(o[d]) < 2); if (!so.length) return o;
  const tem = new Set(log.filter(x => x.k === 'card').map(x => diaDe(x.t - 4 * 36e5))); for (const d of so) if (!tem.has(d)) delete o[d]; return o;
}
// "Apagar tudo" em outro aparelho: do estado antigo só fica o que foi estudado depois disso
function depois(st, ep) {
  const so = (o, t) => Object.fromEntries(Object.entries(o || {}).filter(([, x]) => num(x && x[t]) > ep)), li = l => (l || []).filter(x => num(x.t) > ep), d = diaDe(ep);
  const nasceu = x => { const t = parseInt(String(x.id).replace(/^u:/, '').slice(0, 8), 36); return t > ep && t < ep + 3650 * DIA; }, c = st.custom || {};
  const o = { ...st, epoch: ep, srs: so(st.srs, 'last'), mastery: so(st.mastery, 'last'), theory: so(st.theory, 't'), log: li(st.log), quizzes: li(st.quizzes), challenges: li(st.challenges), labRuns: li(st.labRuns), custom: { ...c, cards: (c.cards || []).filter(nasceu), decks: (c.decks || []).filter(nasceu) }, last: num(st.last && st.last.t) > ep ? st.last : null };
  if (st.acesos) o.acesos = Object.fromEntries(Object.entries(st.acesos).filter(([y]) => y > d));
  o.daysDev = Object.fromEntries(Object.entries(st.daysDev || {}).map(([k, x]) => [k, Object.fromEntries(Object.entries(x).filter(([y]) => y > d))]).filter(([, x]) => Object.keys(x).length));
  for (const k of ['acid3d', 'acidOff', 'acidRev', 'grifos', 'guias']) if (st[k] || !['grifos', 'guias'].includes(k)) o[k] = so(st[k], 't');
  return o;
}

// respostas desfeitas: {i: cartão, t: hora da resposta, s: como o cartão era antes, k, n, m: o mesmo para o domínio, l: hora no histórico}.
// Sem isso, a resposta desfeita (mais recente) voltaria da conta ou de outro aparelho que já a tinha recebido
const DESF = 100;
function semDesfeitas(st, D) {
  const S = new Map(), M = new Map(), L = new Set(), o = { ...st, srs: { ...st.srs }, mastery: { ...st.mastery } };
  for (const d of D) { S.set(d.i + '|' + d.t, d); L.add(d.l + '|' + d.i); if (d.k) M.set(d.k + '|' + d.n, d); }
  const volta = (tab, i, m, k) => { for (let n = 0, d; n <= D.length && tab[i] && (d = m.get(i + '|' + num(tab[i].last))); n++) if (d[k]) tab[i] = d[k]; else delete tab[i]; };
  for (const d of D) { volta(o.srs, d.i, S, 's'); if (d.k) volta(o.mastery, d.k, M, 'm'); }
  o.log = (st.log || []).filter(x => x.k !== 'card' || !L.has(x.t + '|' + x.id));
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

function pickByTime(a, b, tf) { if (!a) return b; if (!b) return a; const f = x => futuro(tf(x)) ? 0 : tf(x), x = f(a), y = f(b); return x === y ? empate(a, b) : y > x ? b : a; }
// listas com hora: união, mais recente primeiro (na mesma hora, pela chave)
function unionBy(a, b, key) {
  const m = new Map();
  for (const x of [...(a || []), ...(b || [])]) { const k = key(x), o = m.get(k); m.set(k, o ? empate(o, x) : x); }
  return [...m].sort((x, y) => num(y[1].t) - num(x[1].t) || (x[0] < y[0] ? -1 : 1)).map(x => x[1]);
}
// cartões e baralhos próprios: união na ordem em que foram criados (o id começa pela hora). A foto de verdade vence a que falta ou ficou só na conta ('nuvem:')
const nota = c => !c.img ? 0 : String(c.img).startsWith('nuvem:') ? 1 : 2;
function proprios(a, b) {
  const m = new Map();
  for (const x of [...(a || []), ...(b || [])]) {
    const o = m.get(x.id); if (!o || o === x) { m.set(x.id, x); continue; }
    const { img: i, ...p } = o, { img: j, ...q } = x, v = empate(p, q) === p ? o : x, n = nota(o) - nota(x), img = n ? (n > 0 ? i : j) : i === j || i > j ? i : j;
    m.set(x.id, v.img === img ? v : { ...v, img });
  }
  return [...m.values()].sort((x, y) => x.id < y.id ? -1 : 1);
}

export function merge(local, remote) {
  if (!remote) return local;
  if (!local) return remote;
  let A = { ...local }, B = { ...remote }; // só as listas e tabelas são refeitas; os itens passam como estão (copiar tudo custa caro com milhares de cartões)
  ensureDev(A); ensureDev(B);
  let desf = null; if (A.desfeito || B.desfeito) { desf = unionBy(A.desfeito, B.desfeito, x => x.i + '|' + x.t).slice(0, DESF); A = semDesfeitas(A, desf); B = semDesfeitas(B, desf); }
  // "Apagar tudo" cria uma nova época: o que é anterior a ela não volta de outro aparelho; o que foi estudado depois, em qualquer um, fica
  if (num(A.epoch) > num(B.epoch)) B = depois(B, num(A.epoch)); else if (num(B.epoch) > num(A.epoch)) A = depois(A, num(B.epoch));
  if (desf) { const ep = Math.max(num(A.epoch), num(B.epoch)), v = x => x && num(x.last) > ep ? x : null; if (ep) desf = desf.filter(x => x.t > ep).map(x => ({ ...x, s: v(x.s), m: v(x.m) })); }
  const newest = num(A.updatedAt) >= num(B.updatedAt) ? A : B, other = newest === A ? B : A;
  const out = { ...other, ...newest };
  out.created = Math.min(num(A.created) || Infinity, num(B.created) || Infinity);
  if (!isFinite(out.created)) out.created = Date.now();
  // preferências (tema, cor, limite de novos): vale quem mexeu nelas por último, não quem estudou por último
  const sA = x => futuro(num(x.settingsAt)) ? 1 : num(x.settingsAt), pref = x => ({ settings: x.settings, name: x.name }), sD = sA(other) - sA(newest), sN = sD > 0 || !sD && sA(newest) && empate(pref(other), pref(newest)).settings === other.settings ? other : newest, sO = sN === newest ? other : newest;
  out.settings = { ...sO.settings, ...sN.settings }; out.settingsAt = num(sN.settingsAt);
  out.goals = num(A.updatedAt) !== num(B.updatedAt) || empate(newest.goals, other.goals) === newest.goals ? { ...other.goals, ...newest.goals } : { ...newest.goals, ...other.goals };
  out.name = sN.name || sO.name || '';
  out.last = pickByTime(A.last, B.last, x => num(x && x.t));
  out.updatedAt = Math.max(num(A.updatedAt), num(B.updatedAt));
  // repetição espaçada: vale o cartão respondido por último
  out.srs = { ...B.srs };
  for (const [id, s] of Object.entries(A.srs || {})) { const o = out.srs[id]; out.srs[id] = o ? recente(s, o, 'r') : s; }
  // histórico: união, mais recente primeiro
  out.log = unionBy(A.log, B.log, x => x.t + '|' + x.k + '|' + (x.id || x.name || '')).slice(0, 900);
  // tempo de estudo por dispositivo (máximo por dia dentro do mesmo dispositivo) e total somado
  out.daysDev = {};
  for (const src of [B.daysDev, A.daysDev]) for (const [dev, d] of Object.entries(src)) { const o = out.daysDev[dev] || (out.daysDev[dev] = {}); for (const [k, v] of Object.entries(d)) o[k] = Math.max(o[k] || 0, v); }
  out.days = sumDays(out.daysDev);
  if (A.acesos || B.acesos) out.acesos = dias(A.acesos, B.acesos, Math.max(num(A.epoch), num(B.epoch)), out.log);
  out.theory = { ...B.theory };
  // o ponto de parada é o mais recente; a porcentagem lida nunca volta atrás por causa de um aparelho atrasado
  for (const [id, t] of Object.entries(A.theory || {})) { const o = out.theory[id]; if (!o) { out.theory[id] = t; continue; } const n = num(t.t) === num(o.t) ? (empate({ ...t, p: 0 }, { ...o, p: 0 }).s === t.s ? t : o) : recente(t, o, 'p', 't'); out.theory[id] = { ...n, p: Math.max(num(t.p), num(o.p)) }; }
  // domínio por estrutura: vale o último uso
  out.mastery = { ...B.mastery };
  for (const [k, m] of Object.entries(A.mastery || {})) { const o = out.mastery[k]; out.mastery[k] = o ? recente(m, o, 'n') : m; }
  // fora[id]: quando foi excluído (> 0) ou trazido de volta (< 0); sem isso o outro aparelho traria o excluído
  const fA = (A.custom || {}).fora || {}, fora = { ...((B.custom || {}).fora || {}) }; for (const id in fA) if (!fora[id] || Math.abs(fA[id]) > Math.abs(fora[id]) || fA[id] === -Math.abs(fora[id])) fora[id] = fA[id];
  const vale = x => !(fora[x.id] > 0); for (const id in fora) if (fora[id] > 0) delete out.srs[id];
  out.custom = {
    cards: proprios(A.custom && A.custom.cards, B.custom && B.custom.cards).filter(vale),
    decks: proprios(A.custom && A.custom.decks, B.custom && B.custom.decks).filter(vale)
  };
  if (Object.keys(fora).length) out.custom.fora = fora;
  out.quizzes = unionBy(A.quizzes, B.quizzes, x => x.t + '|' + (x.label || x.tema || ''));
  out.challenges = unionBy(A.challenges, B.challenges, x => x.t + '|' + (x.label || ''));
  out.labRuns = unionBy(A.labRuns, B.labRuns, x => x.t + '|' + (x.label || x.id || ''));
  if (desf) out.desfeito = desf;
  // marcações do atlas 3D e grifos dos resumos: vale o carimbo mais recente de cada um
  for (const k of ['acid3d', 'acidOff', 'acidRev', ...(A.grifos || B.grifos ? ['grifos'] : [])]) {
    out[k] = { ...(B[k] || {}) };
    for (const [id, x] of Object.entries(A[k] || {})) { const o = out[k][id], d = o ? num(x.t) - num(o.t) : 1; out[k][id] = d ? (d > 0 ? x : o) : empate(x, o); }
  }
  // guias de estudo: cada linha (configuração, dia de hoje, módulo lido...) vale pelo carimbo mais novo; carimbo de relógio adiantado não ganha. O que é anterior a "Apagar tudo" não volta nem por uma versão antiga do app
  if (A.guias || B.guias) { const g = out.guias = { ...B.guias }, ep = Math.max(num(A.epoch), num(B.epoch)); for (const i in A.guias) g[i] = pickByTime(A.guias[i], g[i], x => num(x.t)); if (ep) for (const i in g) if (num(g[i].t) <= ep) delete g[i]; }
  return out;
}
