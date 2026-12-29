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
// ---------- estados aleatórios ----------
let sd = 7; const R = () => (sd = sd * 48271 % 2147483647) / 2147483647, ri = n => Math.floor(R() * n), um = l => l[ri(l.length)], talvez = (p, f) => R() < p ? f() : undefined;
// curto: poucos horários possíveis, para haver muitos empates com conteúdo diferente
function sorteia({ curto = false, epoca = false, fora = false, futuro = false } = {}) {
  const t = () => futuro && R() < .1 ? N + (300 + ri(60)) * D : curto ? N - ri(4) * D : N - Math.floor(R() * 60 * D), tab = (p, n, f) => Object.fromEntries(Array.from({ length: ri(n) }, () => [p + ri(n), f()])), lis = (n, f) => Array.from({ length: ri(n) }, f).sort((a, b) => b.t - a.t);
  const ids = Array.from({ length: 6 }, (_, i) => 'u:' + id(N - i * 9 * D)), T = t();
  return st({ updatedAt: t(), created: t(), name: um(['Ana', 'Bia', 'Caio']), settingsAt: t(), settings: { theme: um(['auto', 'claro']), cor: um(['preto', 'azul']), newPerDay: ri(40) }, goals: { min: ri(300), cards: 5, quiz: 1 }, epoch: epoca ? um([0, 0, N - 20 * D, N - 5 * D]) : 0,
    srs: tab('m', 9, () => c(t(), ri(9), { e: 1 + ri(20) / 10 })), mastery: tab('k', 9, () => ({ ok: ri(5), n: ri(9), st: ri(3), last: t(), name: 'n' + ri(3) })), theory: tab('t', 5, () => ({ p: ri(100), t: t(), s: 's' + ri(4) })),
    log: lis(9, () => ({ t: t(), k: um(['card', 'quiz']), id: 'm' + ri(3), g: ri(4) })), quizzes: lis(4, () => ({ t: t(), label: 'q' + ri(2), ok: ri(9) })), challenges: lis(3, () => ({ t: t(), label: 'd', score: ri(99) })), labRuns: lis(3, () => ({ t: t(), title: 'x', ok: ri(9) })),
    daysDev: tab('dev', 4, () => tab('2026-12-0', 5, () => ri(900))), last: { t: T, route: '#' + ri(9) }, acid3d: tab('a', 3, () => ({ t: t(), p: [ri(9)] })),
    ...(curto || R() < .8 ? { guias: tab('g', 3, () => futuro ? { t: N - ri(60) * D, v: ri(3) } : { t: t(), v: ri(3) }) } : {}),
    custom: { cards: ids.filter(() => R() < .4).map(i => ({ id: i, f: 'f' + i, b: 'v', ...(R() < .5 ? { img: 'data:' + i } : R() < .3 ? { img: 'nuvem:' + i } : {}) })), decks: [], ...(fora ? { fora: Object.fromEntries(ids.filter(() => R() < .2).map(i => [i, (R() < .5 ? 1 : -1) * t()])) } : {}) } });
}
const cp = o => JSON.parse(J(o)); // cada aparelho tem a sua cópia
const difere = (a, b) => Object.keys({ ...a, ...b }).filter(k => ord(a[k]) !== ord(b[k]));
function lei(nome, n, op, f) { const M = {}; let e = 0, ex = ''; for (let i = 0; i < n; i++) { const l = [sorteia(op), sorteia(op), sorteia(op)], d = f(...l); if (d.length) { e++; d.forEach(k => M[k] = (M[k] || 0) + 1); ex ||= d.map(k => k).join(); } } ok(!e, `${nome} (${n} casos)${e ? `: ${e} falharam, em ${J(M)}` : ''}`); }
const com = (a, b) => difere(merge(cp(a), cp(b)), merge(cp(b), cp(a))), idem = (a, b) => { const x = merge(cp(a), cp(b)); return [...difere(merge(cp(x), cp(b)), x), ...difere(merge(cp(a), cp(x)), x), ...difere(merge(cp(x), cp(x)), x)]; }, asso = (a, b, c) => difere(merge(merge(cp(a), cp(b)), cp(c)), merge(cp(a), merge(cp(b), cp(c))));
for (const [n, op] of [['horários soltos', {}], ['horários empatados', { curto: true }], ['com exclusões', { fora: true, curto: true }], ['com apagar tudo', { epoca: true }], ['com relógio adiantado', { futuro: true }]]) { lei('a ordem não importa, ' + n, 3000, op, com); lei('repetir não muda, ' + n, 3000, op, idem); }
for (const [n, op] of [['horários soltos', {}], ['horários empatados', { curto: true }]]) lei('o agrupamento não importa, ' + n, 3000, op, asso);
lei('nada se perde', 3000, {}, (a, b) => { const m = merge(cp(a), cp(b)), f = []; for (const s of [a, b]) { for (const k of ['srs', 'mastery']) for (const i in s[k]) if (!(m[k][i] && m[k][i].last >= s[k][i].last)) f.push(k); for (const i in s.theory) if (!(m.theory[i].p >= s.theory[i].p)) f.push('theory'); for (const k of ['log', 'quizzes', 'challenges', 'labRuns']) if (s[k].some(x => !m[k].some(y => y.t === x.t))) f.push(k); for (const d in s.daysDev) for (const k in s.daysDev[d]) if (m.daysDev[d][k] < s.daysDev[d][k]) f.push('days'); for (const x of s.custom.cards) { const y = m.custom.cards.find(z => z.id === x.id); if (!y || /^data:/.test(x.img || '') && y.img !== x.img) f.push('cards'); } } return f; });
const EV = {}, comDesf = o => { const s = sorteia(o); for (const i in s.srs) if (R() < .4) { const t = N - ri(4) * D; (s.desfeito ||= []).push(EV[i + t] ||= { i, t, s: R() < .7 ? c(t - (4 + ri(9)) * D, 1) : null, k: 'k' + ri(9), n: t, m: null, l: t }); } return s; }; // cada resposta desfeita é uma só, igual em todos os aparelhos
{ let e = 0; for (let i = 0; i < 3000; i++) { const o = { curto: true, epoca: i % 2 > 0 }, a = comDesf(o), b = comDesf(o); e += !!(com(a, b).length + idem(a, b).length); } ok(!e, 'respostas desfeitas: ordem e repetição não importam (3000 casos) ' + (e || '')); }
// ---------- "Desfazer" uma resposta que a conta ou o outro aparelho já recebeu ----------
{ const t0 = N - 5 * D, t1 = N - 3000, t2 = N - 2000, velho = c(t0, 3), r1 = c(t1, 4), r2 = c(t2, 5), dz = (t, s, m) => ({ i: 'a', t, s, k: 'ka', n: t, m, l: t }), ma = (last, n) => ({ ok: 1, n, st: 1, last });
  const com1 = st({ srs: { a: r1 }, mastery: { ka: ma(t1, 4) }, log: [{ t: t1, k: 'card', id: 'a' }] }), com2 = st({ srs: { a: r2 }, mastery: { ka: ma(t2, 5) }, log: [{ t: t2, k: 'card', id: 'a' }, { t: t1, k: 'card', id: 'a' }] });
  const x = st({ updatedAt: N - 9, srs: { a: velho }, mastery: { ka: ma(t0, 3) }, desfeito: [dz(t1, velho, ma(t0, 3))] }), m = sim(x, com1, 'desfazer'); ok(m.srs.a.r === 3 && m.mastery.ka.n === 3 && !m.log.length, 'desfeita não volta da conta');
  const x2 = st({ srs: { a: velho }, mastery: { ka: ma(t0, 3) }, desfeito: [dz(t2, r1, ma(t1, 4)), dz(t1, velho, ma(t0, 3))] }); ok(sim(x2, com2, 'desfazer duas').srs.a.r === 3 && sim(x2, com1, 'desfazer duas, aparelho na primeira').srs.a.r === 3, 'duas desfeitas seguidas');
  const semHist = merge(st({ srs: { a: r1 }, desfeito: [dz(t1, velho, null)] }), com1); ok(semHist.srs.a.r === 3, 'desfeita que uma versão antiga trouxe de volta: o cartão volta ao que era, não some');
  const n = sim(st({ desfeito: [dz(t1, null, null)] }), com1, 'desfazer cartão novo'); ok(!n.srs.a && !n.mastery.ka, 'cartão novo desfeito continua novo');
  ok(sim(x, com2, 'respondeu depois').srs.a.r === 5, 'resposta dada depois, em outro aparelho, fica');
  const z = sim(st({ epoch: N - D, desfeito: [] }), x, 'desfazer e apagar tudo'); ok(!z.srs.a && z.desfeito.every(d => !d.s), 'desfazer não traz de volta o que foi apagado'); }
// ---------- ofensiva: dias acesos ----------
{ const k = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, ac = (...n) => Object.fromEntries(n.map(i => [k(N - i * D), 1])), li = m => Object.keys(m.acesos || {}).sort().join();
  const m = sim(st({ acesos: ac(1, 3) }), st({ updatedAt: N - 5, acesos: ac(2, 3) }), 'dias acesos'); ok(li(m) === li({ acesos: ac(1, 2, 3) }), 'dias acesos: união'); ok(li(sim(st({ acesos: ac(4) }), st({ updatedAt: N + 5 }), 'versão sem ofensiva')) === li({ acesos: ac(4) }), 'aparelho de versão sem ofensiva não tira os dias');
  const ep = N - 5 * D, a = st({ epoch: ep, acesos: ac(1) }); ok(li(sim(a, st({ acesos: ac(9, 8, 2) }), 'dias e apagar tudo')) === li({ acesos: ac(1, 2) }), 'apagar tudo: dias anteriores não voltam');
  ok(li(sim(a, st({ epoch: ep, updatedAt: N + 9, acesos: ac(9, 8, 2) }), 'dias devolvidos por versão antiga')) === li({ acesos: ac(1, 2) }), 'apagar tudo: dias que a versão antiga devolve à conta não voltam');
  const cp = Object.fromEntries(Object.keys(ac(9, 8)).map(d => [d, 2])); ok(li(sim(a, st({ epoch: ep, acesos: cp }), 'dias de uma cópia')) === li({ acesos: ac(1, 9, 8) }), 'cópia feita antes de apagar traz os dias de volta');
  const t = N - 9 * D; ok(li(sim(a, st({ epoch: ep, acesos: ac(9), log: [{ t: t + 4 * 36e5, k: 'card', id: 'x' }] }), 'dias no histórico')) === li({ acesos: ac(1, 9) }), 'dia que está no histórico fica'); }
// ---------- grifos: vale o carimbo mais recente de cada um; tirar num aparelho tira no outro ----------
{ const g = (x, t) => ({ m: 'a', s: 'S', x, a: '', t }), m = sim(st({ grifos: { p: g('um', N - 9), q: { t: N, off: 1 } } }), st({ updatedAt: N + 5, grifos: { q: g('dois', N - 5), r: g('tres', N) } }), 'grifos');
  ok(m.grifos.p.x === 'um' && m.grifos.q.off && m.grifos.r.x === 'tres', 'grifos: união, e o que foi tirado não volta'); ok(sim(st({ grifos: { p: g('um', N) } }), st({ updatedAt: N + 5 }), 'versão sem grifos').grifos.p.x === 'um', 'aparelho sem grifos não apaga os do outro');
  const z = sim(st({ epoch: N - 5 }), st({ grifos: { p: g('um', N - 50), q: g('dois', N) } }), 'grifos e apagar tudo'); ok(!z.grifos.p && z.grifos.q, 'apagar tudo: grifo antigo não volta'); }
// guias de estudo
{ const g = (t, x = {}) => ({ t, ...x }), m = sim(st({ guias: { a: g(N - 5, { v: 1 }), 'a:l:x': g(N - 5) } }), st({ updatedAt: N - 9, guias: { a: g(N - 3, { v: 2 }), 'a:d': g(N - 4) } }), 'guias'); ok(m.guias.a.v === 2 && m.guias['a:l:x'] && m.guias['a:d'], 'guias: vale a mudança mais nova e nada se perde'); }
{ const m = sim(st({ guias: { a: { t: N - 1, off: 1 } } }), st({ updatedAt: N + 5, guias: { a: { t: N - 9, v: 1 } } }), 'guia apagado'); ok(m.guias.a.off, 'guia apagado não volta do outro aparelho'); }
{ const ep = N - 5 * D, m = sim(st({ epoch: ep }), st({ updatedAt: N, epoch: ep, guias: { a: { t: ep - 9 }, b: { t: ep + 9 } } }), 'guia e apagar tudo'); ok(!m.guias.a && m.guias.b, 'apagar tudo: guia anterior não volta nem por versão antiga'); }
{ const m = sim(st({ guias: { a: { t: N + 90 * D, v: 1 } } }), st({ guias: { a: { t: N, v: 2 } } }), 'guia com relógio adiantado'); ok(m.guias.a.v === 2, 'guia: carimbo do futuro não ganha'); }
