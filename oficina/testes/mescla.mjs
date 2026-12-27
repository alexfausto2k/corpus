// Mescla de progresso entre aparelhos: nada estudado se perde. node oficina/testes/mescla.mjs
import { merge } from '../../js/merge.js';
const D = 864e5, N = Date.now(), J = JSON.stringify, ord = o => J(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v);
const ok = (c, t) => { console.log((c ? 'ok      ' : 'FALHOU  ') + t); if (!c) process.exitCode = 1; };
const st = o => ({ v: 1, updatedAt: N, created: N - 90 * D, name: '', settings: {}, goals: {}, srs: {}, log: [], days: {}, daysDev: {}, epoch: 0, last: null, theory: {}, mastery: {}, custom: { cards: [], decks: [] }, quizzes: [], challenges: [], labRuns: [], ...o });
const c = (last, r, x = {}) => ({ s: 'rev', st: 2, i: r, e: 2.5, r, l: 0, d: last + r * D, last, ...x }), id = t => t.toString(36) + 'abcde';
const sim = (a, b, t) => { const x = merge(a, b), y = merge(b, a); ok(ord(x) === ord(y), t + ': a ordem não importa'); ok(ord(merge(x, b)) === ord(x) && ord(merge(x, a)) === ord(x), t + ': repetir não muda'); return x; };
{ const m = sim(st({ srs: { a: c(N - 5, 3) } }), st({ updatedAt: N - 9, srs: { a: c(N - 9, 2), b: c(N, 1) } }), 'básico'); ok(m.srs.a.r === 3 && m.srs.b, 'fica a resposta mais recente de cada cartão'); }
// apagou tudo na conta há 5 dias; outro aparelho, sem entrar, estudou antes e depois disso
{ const ep = N - 5 * D, k = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const m = sim(st({ epoch: ep, srs: { z: c(N, 1) } }), st({ updatedAt: N - D, srs: { velho: c(ep - D, 4), novo: c(ep + D, 1) }, log: [{ t: ep + D, k: 'card', id: 'novo' }, { t: ep - D, k: 'card', id: 'velho' }], quizzes: [{ t: ep + 9, title: 'q' }], daysDev: { x: { [k(ep - D)]: 90, [k(ep + D)]: 60 } }, custom: { cards: [{ id: 'u:' + id(ep + D) }, { id: 'u:' + id(ep - D) }], decks: [] } }), 'apagar tudo');
  ok(m.srs.novo && m.srs.z && !m.srs.velho, 'apagar tudo: o que foi estudado depois fica, o anterior não volta'); ok(m.log.length === 1 && m.quizzes.length === 1 && m.custom.cards.length === 1 && Object.values(m.days).reduce((a, b) => a + b, 0) === 60 && m.epoch === ep, 'apagar tudo: histórico, tempo e cartões próprios'); }
// aparelho com o relógio um ano adiantado
{ const m = sim(st({ updatedAt: N + 365 * D, srs: { a: c(N + 365 * D, 3) }, last: { t: N + 365 * D, route: 'velha' } }), st({ srs: { a: c(N, 4) }, last: { t: N, route: 'nova' } }), 'relógio adiantado'); ok(m.srs.a.r === 4 && m.last.route === 'nova', 'relógio adiantado: a resposta nova vale'); }
// excluir cartão e baralho próprios
{ const k1 = { id: 'u:' + id(N - D), f: 'x' }, d1 = { id: id(N - D), n: 'b' }, a = st({ custom: { cards: [], decks: [], fora: { [k1.id]: N, [d1.id]: N } } }), b = st({ updatedAt: N + 9, srs: { [k1.id]: c(N, 1) }, custom: { cards: [k1], decks: [d1] } });
  const m = sim(a, b, 'excluir'); ok(!m.custom.cards.length && !m.custom.decks.length && !m.srs[k1.id], 'excluído não volta do outro aparelho');
  const v = merge(m, st({ custom: { cards: [k1], decks: [], fora: { [k1.id]: -(N + 5) } } })); ok(v.custom.cards.length === 1, 'cartão trazido de uma cópia volta'); }
{ const m = sim(st({ name: 'Novo', settingsAt: N, updatedAt: N - 5 }), st({ name: 'Velho', settingsAt: N - 9 }), 'nome'); ok(m.name === 'Novo', 'nome: vale a última mudança'); }
