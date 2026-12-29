// Guia de estudos: regras, planejador, dia congelado e um aluno que "vive" o plano dia a dia. node oficina/testes/guia.mjs [--mostra]
import { execFileSync } from 'node:child_process';
import { srs, store, bank } from './base.mjs';
const G = await import('../../js/guia.js'), { MODS } = await import('../../js/guia_dados.js'), { S } = store, D0 = Date; let T = new D0(2026, 11, 30, 10).getTime();
globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(T); } static now() { return T; } }; // relógio simulado
let mal = 0, bom = 0; const ok = (c, t, x) => { c ? bom++ : (mal++, console.log('FALHOU ', t, x === undefined ? '' : typeof x === 'string' ? x : JSON.stringify(x).slice(0, 300))); }, mostra = process.argv.includes('--mostra');
const dia = (n, b = T) => { const d = new D0(b); d.setHours(12); d.setDate(d.getDate() + n); return srs && `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const zera = (h = new D0(2026, 11, 30, 10).getTime()) => { T = h; Object.assign(S.st, { srs: {}, log: [], theory: {}, quizzes: [], labRuns: [], mastery: {}, days: {}, daysDev: {}, acesos: {}, guias: {}, epoch: 0, updatedAt: S.st.updatedAt + 1 }); }, todo = n => Array(7).fill(n);
const card = ['cardio-coracao', 'cardio-vasos', 'respiratorio'], mus = ['musculos-ms', 'musculos-mi', 'musculos-tronco', 'musculos-cabeca'], gu = ['gu-urinario', 'gu-masc', 'gu-fem'], ids = MODS.map(m => m.id);

// ---------- regras e contagens ----------
ok(bank.every(c => G.modsDe(c).length && G.modsDe(c).every(m => ids.includes(m))), 'todo cartão tem módulo', bank.filter(c => !G.modsDe(c).length).slice(0, 5).map(c => c.id));
try { execFileSync('node', [new URL('../guia_dados.mjs', import.meta.url).pathname, '--confere']); ok(true); } catch (e) { ok(false, 'js/guia_dados.js em dia', String(e.stdout)); }
ok(G.REGIOES.every(r => r.mods.every(m => ids.includes(m))), 'regiões só com módulos que existem');

// ---------- o que um plano precisa respeitar ----------
const nomesDe = d => d.itens.map(x => `${x.tipo}${x.aq ? '*' : ''} ${x.mods.length === 1 ? x.mods[0] : x.mods.length + ' módulos'} ${x.tipo === 'ler' ? x.de + '–' + x.ate + '%' : x.n} (${x.min} min)`).join(' | ');
function confereDia(d, cfgs, nome) {
  const min = Math.max(...cfgs.map(g => g.min[new D0(d.dia + 'T12:00').getDay()])), s = d.itens.reduce((a, x) => a + x.min, 0), n = nome + ' ' + d.dia + ': ' + nomesDe(d);
  ok(d.itens.length <= (min * .85 >= 100 ? 6 : min * .85 >= 70 ? 5 : 4), 'passos demais, ' + n); ok(s <= Math.max(3, min), 'passa do tempo declarado, ' + n); ok(d.usa === undefined || d.usa === s, 'soma dos passos, ' + n);
  ok(d.itens.every(x => x.min >= 3 && Number.isInteger(x.min) && x.n > 0), 'passo pequeno demais, ' + n); ok(min || !d.itens.some(x => !x.aq), 'folga com tarefa, ' + n); ok(new Set(d.itens.map(x => x.id)).size === d.itens.length, 'passos com o mesmo id, ' + n);
  ok(['sim', 'prat', 'conf'].every(t => d.itens.filter(x => x.tipo === t).length < 2), 'dois treinos iguais no dia, ' + n);
}
function conferePlano(p, cfgs, nome) {
  const lido = {}, nv = {}; for (const c of cfgs) for (const m of c.mods) lido[m] = (S.st.theory[m] || {}).p || 0;
  for (const d of p.dias) { confereDia(d, cfgs, nome); for (const x of d.itens) { if (x.tipo === 'ler') { ok(x.de <= lido[x.mods[0]] + 1 && x.ate > x.de, 'leitura fora de ordem, ' + nome, x); lido[x.mods[0]] = x.ate; } if (x.tipo === 'novos') { nv[x.mods[0]] = (nv[x.mods[0]] || 0) + x.n; ok(lido[x.mods[0]] >= 90 || p.leves.includes(x.mods[0]), 'cartão novo de módulo não lido, ' + nome, x); } } }
  // toda matéria: lida até o fim ou dita pelo nome
  for (const c of cfgs) for (const m of c.mods) if (!p.fora.includes(m)) { const M = MODS.find(x => x.id === m); if (!p.leves.includes(m)) ok(lido[m] >= 90, `${m} anunciado e não lido até o fim, ` + nome, lido[m]); if (c.tipo === 't' && M.nt >= 10) { const visto = bank.filter(k => S.st.srs[k.id] && G.modsDe(k)[0] === m).length; ok((nv[m] || 0) + visto >= M.nt * p.corte - 8, `${m}: cartões que faltam, ` + nome, [nv[m], M.nt]); } }
}
const P = (mods, D, min = 60, tipo = 't', x = {}) => ({ ini: dia(0), mods, prova: D === null ? '' : dia(D), min: Array.isArray(min) ? min : todo(min), tipo, ...x });
const semFds = [0, 60, 60, 60, 60, 60, 0], casos = { 'coração e respiratório, 14 dias': P(card, 14), 'músculos, 30 dias': P(mus, 30), 'músculos, 7 dias': P(mus, 7), '1 dia, 2 horas': P(card.slice(0, 1), 1, 120), '3 dias, 90 min': P(card, 3, 90), 'sem fim de semana, tp': P(card, 14, semFds, 'tp'), 'gu teórica': P(gu, 10), 'gu prática': P(gu, 14, 60, 'p'), 'sem data': P(card, null), 'só leitura': P(['esqueleto-geral', 'articulacoes', 'seccional'], 7, 40), 'tudo, 60 dias, tp': P(ids, 60, 60, 'tp'), 'tudo, 180 dias': P(ids, 180, 60, 'tp'), 'músculos, prática': P(mus, 14, 60, 'p'), '20 min': P(['cardio-coracao', 'endocrino'], 14, 20), '3 horas': P(ids.slice(0, 12), 10, 180, 'tp'), '12 módulos em 5 dias': P(ids.slice(0, 12), 5, 40), 'neuro': P(ids.slice(10, 17), 21, 60) };
for (const [n, c] of Object.entries(casos)) { zera(); const p = G.plano([c]); conferePlano(p, [c], n); if (mostra) console.log(`\n${n}: ${p.estado}, faltam ${p.faltaMin}, fora: ${p.fora.join(', ') || 'nada'}, cartões ${p.corte}, ${JSON.stringify(p.conta)}\n` + p.dias.map(d => `  ${d.dia} ${d.fase.padEnd(10)} ${String(d.usa).padStart(3)}/${d.util} ${nomesDe(d)}`).join('\n')); }
zera(); const e = (c, h) => G.plano([c], { now: h || T }).estado; ok(e(casos['coração e respiratório, 14 dias']) === 'folgado', '14 dias é folgado'); ok(e(casos['músculos, 7 dias']) === 'nao-cabe', '7 dias de músculos não cabe'); ok(e(P(card, 0)) === 'prova', 'prova hoje'); ok(e(P(card, 1)) === 'unico', 'prova amanhã'); ok(e(P(card, -1)) === 'passou', 'prova passou'); ok(e(P(card, 9, 0)) === 'sem-tempo', 'sem tempo nenhum'); ok(e(P(card, null)) === 'livre', 'sem data');
ok(JSON.stringify(G.plano([casos.neuro])) === JSON.stringify(G.plano([casos.neuro])), 'mesmo estado, mesmo plano');
{ const p = G.plano([P(card, 0)]); ok(p.dias[0].itens.length === 1 && p.dias[0].itens[0].aq, 'prova hoje: só aquecer', p.dias); }

// ---------- quando não cabe: cada saída faz o que diz ----------
for (const c of [casos['músculos, 7 dias'], casos['12 módulos em 5 dias'], P([...card, 'digestorio-tubo', 'dg-embrio'], 7, [0, 30, 30, 30, 30, 30, 30]), P(card, 1)]) {
  const O = G.opcoes(c); ok(O.length >= 2, 'há saídas', O); for (const o of O) { const p = G.plano([{ ...c, ...o.patch }]); if (o.cabe) ok(p.estado !== 'nao-cabe' && p.fora.every(m => (o.fora || []).includes(m)), `"${o.t}" cabe mesmo`, [p.estado, p.fora]); ok(!/undefined|NaN/.test(o.t + o.s), 'texto', o); if (o.id === 'fora') ok(o.fora.every(m => o.s.includes(G.nomeMod(m))), 'o que sai é nomeado', o.s); if (mostra) console.log(o.id, o.cabe, o.t, '/', o.s); }
}
ok(!G.opcoes(casos['coração e respiratório, 14 dias']).length, 'se cabe, não há o que escolher');

// ---------- viver o plano ----------
let sd = 5; const R = () => (sd = sd * 48271 % 2147483647) / 2147483647;
function faz(x, erra) {
  if (x.tipo === 'ler') S.st.theory[x.mods[0]] = { p: x.ate, t: T }; else if (x.aq) G.fezTarefa(x);
  else if (x.tipo === 'sim' || x.tipo === 'conf') S.st.quizzes.unshift({ t: T, n: x.n, ok: Math.round(x.n * (1 - erra)), cfg: { mods: x.mods, ...(x.tipo === 'conf' ? { conf: x.mods[0] } : {}) }, items: [] });
  else if (x.tipo === 'prat') for (let i = 0; i < x.n; i++) S.st.log.unshift({ t: T + i, k: 'lab', name: 'n' + i, ok: true });
  else { let L = bank.filter(G.daTarefa(x)); ok(L.length >= Math.min(x.n, 5) * .5, 'a tarefa tem cartões', [x, L.length]); L = L.slice(0, x.n); for (const c of L) { const g = R() < erra ? 0 : 2, s = S.st.srs[c.id]; T += 8000; if (x.tipo === 'rev' && s.s === 'rev' && !srs.isDue(s, T) && g) { S.st.srs[c.id] = { ...s, last: T, r: s.r + 1 }; S.st.log.unshift({ t: T, k: 'card', id: c.id, g, nw: 0 }); } else { srs.answer(c, g); if (S.st.srs[c.id].s === 'learn') { T += 1000; srs.answer(c, 2); srs.answer(c, 2); } } } }
  S.st.days[dia(0)] = (S.st.days[dia(0)] || 0) + x.min * 60; S.st.updatedAt = Math.max(T, S.st.updatedAt + 1); T += x.tipo === 'ler' ? x.min * 6e4 : 6e4;
}
function vive(nome, cfg, D, { falta = 0, erra = .15, adianta = 0, meio = 0 } = {}) {
  zera(); const id = G.cria({ nome, ...cfg() }), g = () => G.todosGuias().find(x => x.id === id); let vivido = [], avisos = 0, perdidos = 0;
  const p0 = G.plano(null); conferePlano(p0, [g()], nome + ' (criação)');
  for (let d = 0; d < D; d++) {
    T = new D0(2026, 11, 30 + d, 19).getTime(); S.st.updatedAt++; const perdeu = R() < falta; if (perdeu) { perdidos++; continue; }
    const h = G.hoje(), rm = G.remontou(); if (rm) { avisos++; ok(rm.faltou.length, 'aviso diz os dias'); G.vistoAviso(); ok(!G.remontou(), 'aviso aparece uma vez'); }
    if (!h) { ok(false, nome + ': dia sem guia', d); break; } confereDia(h, [g()], nome); if (h.folga) continue; ok(h.itens.length, nome + ': dia vazio', [dia(0), h.fase]);
    const ids0 = h.itens.map(x => x.id + x.n + x.ate).join(); vivido.push(h);
    for (const x of h.itens) { if (R() < meio) break; faz(x, erra); const y = G.hoje(); ok(y.itens.map(x => x.id + x.n + x.ate).join() === ids0, nome + ': o dia mudou no meio', [ids0, y.itens]); const z = y.itens.find(k => k.id === x.id); ok(z && z.ok, `${nome}: passo feito não ficou marcado`, z); }
    if (!meio) { const y = G.hoje(); ok(y.pronto && y.faltam === 0, nome + ': dia feito', y); }
    if (R() < adianta) { const a = G.plano(null).dias.slice(1).find(x => x.itens.length); if (a) for (const x of a.itens) if (/ler|novos/.test(x.tipo)) faz(x, erra); }
  }
  T = new D0(2026, 11, 30 + D - 1, 23).getTime(); S.st.updatedAt++; const fim = G.plano([g()], { hoje: null }), pr = G.preparo(g()), dito = new Set([...p0.fora, ...fim.fora]);
  for (const x of pr.mods) if (!dito.has(x.id)) { if (!p0.leves.includes(x.id)) ok(x.lido, `${nome}: ${x.id} foi anunciado e não foi lido`, [x, p0.estado]); if (x.total) ok(1 - x.nao / x.total >= (falta || meio ? .45 : p0.corte * .8 - .05), `${nome}: ${x.id} com poucos cartões vistos`, x); }
  if (falta > .2 && perdidos > 2 && D > 6) ok(avisos > 0, nome + ': avisou que remontou'); T = new D0(2026, 11, 30 + D, 8).getTime(); const pv = G.hoje(); ok(pv && pv.fase === 'prova' && pv.itens.length === 1, nome + ': dia da prova', pv); faz(pv.itens[0]); ok(G.hoje().pronto, 'aqueceu');
  T += 864e5; ok(!G.guia() && G.passados().length === 1, nome + ': depois da prova'); G.encerra(id, 'bem'); ok(!G.passados().length, 'encerrado');
  console.log(`${nome.padEnd(34)} ${p0.estado.padEnd(8)} ${vivido.length} dias, ${Math.round(vivido.reduce((a, h) => a + h.min, 0) / Math.max(1, vivido.length))} min por dia, ${vivido.reduce((a, h) => a + h.itens.length, 0) / Math.max(1, vivido.length) * 10 | 0}/10 passos, preparo ${Math.round(pr.pronto * 100)}%, fora ${[...dito].length}, avisos ${avisos}`);
}
const conj = { 1: [card.slice(0, 1), 90], 3: [card, 90], 7: [card, 60], 14: [[...card, 'digestorio-tubo'], 60], 30: [mus, 60], 60: [[...mus, ...card, ...gu], 60] };
for (const [D, [m, t]] of Object.entries(conj)) { vive(D + ' dias, em dia', () => P(m, +D, t), +D); if (D > 1) { vive(D + ' dias, falta 30%', () => P(m, +D, t), +D, { falta: .3 }); vive(D + ' dias, erra 40%', () => P(m, +D, t), +D, { erra: .4 }); vive(D + ' dias, adianta', () => P(m, +D, t), +D, { adianta: .5 }); vive(D + ' dias, para no meio', () => P(m, +D, t), +D, { meio: .15 }); } }
vive('14 dias, prática', () => P(gu, 14, 60, 'p'), 14); vive('14 dias, mista sem fim de semana', () => P(card, 14, semFds, 'tp'), 14); vive('10 dias, gu teórica', () => P(gu, 10), 10); vive('9 dias, só leitura', () => P(['esqueleto-geral', 'articulacoes', 'seccional'], 9, 40), 9);

// ---------- duas provas ----------
{ zera(); const a = G.cria(P(card, 9)), b = G.cria(P(['musculos-ms', 'ossos-ms'], 20)); ok(G.guias().length === 2 && G.guia().id === a, 'a mais próxima vem primeiro'); const p = G.plano(null), L = p.dias.flatMap(d => d.itens); conferePlano(p, G.guias(), 'duas provas'); ok(L.some(x => x.g === a) && L.some(x => x.g === b), 'as duas têm espaço'); ok(p.dias.slice(0, 9).some(d => d.itens.some(x => x.g === b)), 'a segunda não espera a primeira acabar'); const h = G.hoje(); ok(h.itens.length && h.min <= 60, 'um dia só para as duas', h.min); ok(Object.keys(S.st.guias).filter(k => k.endsWith(':d')).length === 2, 'dia congelado nos dois');
  G.apaga(a); ok(G.guias().length === 1 && G.hoje().itens.every(x => x.g === b), 'apagar um refaz o dia para o outro', G.hoje()); }
// mudar no meio do dia guarda o que já foi feito e não dá um segundo dia inteiro
{ zera(); const a = G.cria(P(card, 14)), h = G.hoje(); faz(h.itens[0], 0); const f = G.hoje().itens.filter(x => x.ok).map(x => x.id).join(); G.muda(a, { min: todo(90) }); const y = G.hoje(); ok(y.itens.filter(x => x.ok).map(x => x.id).join() === f, 'mudar o guia mantém o passo feito', y.itens); ok(y.min <= 90 && y.min > h.min - 5, 'e o dia cresce até o novo tempo', [h.min, y.min]); G.muda(a, { prova: dia(20) }); ok(G.vertebra(G.guia()).faltam === 20, 'prova adiada'); G.muda(a, { mods: ['endocrino'] }); ok(G.hoje().itens.every(x => x.mods[0] === 'endocrino' || x.ok), 'matéria trocada', G.hoje().itens); }
// já sei / conferência
{ zera(); for (const c of bank) if (G.modsDe(c)[0] === 'endocrino' && G.camada(c) === 't') S.st.srs[c.id] = { s: 'rev', st: 2, i: 20, e: 2.5, r: 5, l: 0, last: T - 5 * 864e5, d: T + 15 * 864e5 }; S.st.updatedAt++; const a = G.cria(P(['endocrino', 'linfatico'], 10)); const h = G.hoje(), c = h.itens.find(x => x.tipo === 'conf'); ok(c && c.mods[0] === 'endocrino', 'módulo dominado troca leitura por conferência', h.itens); faz(c, .2); ok(G.hoje().itens.find(x => x.id === c.id).ok && S.st.guias[a + ':s:endocrino'] && !S.st.guias[a + ':s:endocrino'].nao, 'quatro certas marcam já sei'); ok(!G.plano(null).dias.some(d => d.itens.some(x => x.tipo === 'ler' && x.mods[0] === 'endocrino')), 'e a leitura sai');
  zera(); for (const c of bank) if (G.modsDe(c)[0] === 'endocrino' && G.camada(c) === 't') S.st.srs[c.id] = { s: 'rev', st: 2, i: 20, e: 2.5, r: 5, l: 0, last: T - 5 * 864e5, d: T + 15 * 864e5 }; S.st.updatedAt++; G.cria(P(['endocrino', 'linfatico'], 10)); faz(G.hoje().itens.find(x => x.tipo === 'conf'), .6); G.hoje(); ok(G.plano(null).dias.some(d => d.itens.some(x => x.tipo === 'ler' && x.mods[0] === 'endocrino')), 'foi mal na conferência: a leitura volta'); }
// faltou dois dias: o aviso diz quais e para onde a matéria foi
{ zera(); G.cria(P(card, 14)); G.hoje(); T += 3 * 864e5; S.st.updatedAt++; const r = G.remontou(); ok(r && r.faltou.length === 3 && r.mudou.length && r.mudou[0].era === '2026-12-30' && r.mudou.every(x => x.dia >= dia(0) && x.item.mods.length === 1), 'aviso de remontagem', r); if (mostra) console.log(JSON.stringify(r)); G.vistoAviso(); ok(!G.remontou(), 'visto uma vez'); }
// véspera: aquecer não marca a revisão, nem o contrário
{ zera(); for (const c of bank.filter(c => G.modsDe(c)[0] === 'endocrino' && G.camada(c) === 't')) S.st.srs[c.id] = { s: 'rev', st: 2, i: 2, e: 2.5, r: 3, l: 0, last: T - 3 * 864e5, d: T - 864e5 }; S.st.theory.endocrino = { p: 100, t: T }; S.st.updatedAt++; G.cria(P(['endocrino'], 3)); T += 2 * 864e5; S.st.updatedAt++; const h = G.hoje(), a = h.itens.find(x => x.aq), r = h.itens.find(x => x.tipo === 'rev' && !x.aq); ok(h.fase === 'vespera' && a && r, 'véspera com revisão e aquecimento', h); G.fezTarefa(a); const y = G.hoje(); ok(y.itens.find(x => x.aq).ok && !y.itens.find(x => x.id === r.id).ok, 'aquecer marca só o aquecimento', y.itens); }
{ zera(); ok(G.plano([casos['músculos, prática']]).dias.some(d => d.itens.some(x => x.tipo === 'prat')), 'músculos em prova prática têm estações'); }
// 4 h, fuso e virada de ano
{ zera(new D0(2026, 11, 30, 23).getTime()); G.cria(P(card, 5)); const a = G.hoje().dia; T = new D0(2026, 11, 31, 3, 59).getTime(); ok(G.hoje().dia === a, '3h59 ainda é o mesmo dia'); T = new D0(2026, 11, 31, 4, 1).getTime(); ok(G.hoje().dia === '2026-12-31', '4h01 virou'); T = new D0(2027, 0, 1, 12).getTime(); ok(G.hoje().dia === '2027-01-01', 'virada de ano'); T = new D0(2026, 5, 1).getTime(); ok(G.hoje() && G.plano(null).dias.length, 'relógio atrasado não quebra'); }
// sem o banco: tudo sai de guia_dados.js
{ const { spawnSync } = await import('node:child_process'), r = spawnSync('node', ['--input-type=module', '-e', `globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.addEventListener=globalThis.dispatchEvent=()=>{};globalThis.document={addEventListener(){}};globalThis.setInterval=()=>0;const G=await import('${new URL('../../js/guia.js', import.meta.url)}');G.cria({prova:'2030-01-01',mods:['cardio-coracao'],min:[60,60,60,60,60,60,60],tipo:'t'},new Date(2029,11,20,10).getTime());const h=G.hoje(new Date(2029,11,20,10).getTime());console.log(h.itens.length,h.itens[0].rota);process.exit(0)`], { encoding: 'utf8' }); ok(/^\d #teoria-cardio-coracao/.test(r.stdout), 'dia montado sem o banco', r.stdout + r.stderr); }
// coluna
{ zera(); const v = (D, n = 0) => G.vertebra({ id: 'x', ini: dia(0), prova: dia(D), min: todo(60) }, T + n * 864e5); ok(v(13).nome === 'T5' && v(13).porV === 1, '13 dias: T5', v(13)); ok(v(1).nome === 'L5' && v(5).nome === 'L1' && v(6).nome === 'T12' && v(24).nome === 'C1', 'L5 é a véspera, C1 são 24 dias'); ok(v(60).porV === 3 && v(60, 59).nome === 'L5' && v(60, 57).nome === 'L5' && v(60, 56).nome === 'L4', '60 dias: três por vértebra'); ok(v(0).nome === 'Sacro' && v(0).faltam === 0, 'no dia, o sacro'); S.st.acesos = { [dia(0)]: 1 }; const w = v(13, 2); ok(w.feitas[11] && w.feitas.filter(Boolean).length === 1 && w.hoje === 13, 'dia estudado acende', w); }
// folga marcada não gasta a da semana
{ zera(new D0(2026, 11, 21, 12).getTime()); G.cria(P(card, 21, [0, 60, 60, 0, 60, 60, 0])); T = new D0(2027, 0, 4, 12).getTime(); const dd = k => { const d = new D0(2026, 11, k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }; S.st.acesos = Object.fromEntries([21, 22, 24, 25, 28, 29, 31, 32].map(k => [dd(k), 1])); const o = srs.ofensiva(T); ok(o.n === 8 && !o.folga, 'folga do guia mantém a ofensiva', [o.n, o.folga]); S.st.guias = {}; ok(srs.ofensiva(T).n < 8, 'sem o guia ela quebraria', srs.ofensiva(T).n); }
// cópia: só entra o que tem forma certa
{ const g = { gabc: { t: 5, nome: 'X', ini: '2026-12-01', prova: '2027-01-01', mods: ['cranio', 'nao-existe'], min: [9999, -3, '20', null, 5, 5, 5], tipo: 'zz' }, 'gabc:d': { t: 5, dia: '2026-12-30', fase: 'x"<', itens: [{ tipo: 'ler', mods: ['cranio'], n: 1, min: 20, de: 0, ate: 50 }, { tipo: 'mal' }, null] }, 'gabc:l:cranio': { t: 5, dia: 'ontem' }, '__proto__x': {}, gruim: { t: 1, mods: 'x' }, galto: null }, r = G.limpaGuias(g, 1000); ok(Object.keys(r).join() === 'gabc,gabc:d' && r.gabc.t === 1001 && r.gabc.mods.join() === 'cranio' && r.gabc.min.join() === '600,0,20,0,5,5,5' && r.gabc.tipo === 't' && r['gabc:d'].itens.length === 1 && r['gabc:d'].fase === 'x', 'cópia limpa', r); ok(G.limpaGuias([1]) === null && G.limpaGuias({}) === null, 'cópia sem guias'); }
console.log(mal ? `${mal} falha(s), ${bom} certas` : `tudo certo (${bom} conferências)`); process.exit(mal ? 1 : 0);
