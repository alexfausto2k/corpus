// Tarefas do Guia de estudos: node oficina/testes/tarefas.mjs
// Para cada módulo e tipo de prova, cada tarefa tem conteúdo, e do módulo certo; revisão antecipada; sem guia, nada muda.
import fs from 'node:fs';
import { srs, store, bank } from './base.mjs';
Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener() { } }), location: { hash: '' }, sessionStorage: { getItem: () => null, setItem() { } }, HashChangeEvent: class { }, MutationObserver: class { observe() { } } }); document.documentElement = { dataset: {}, classList: { toggle() { } }, style: { setProperty() { } } }; // o que as telas pedem ao serem importadas
const G = await import('../../js/guia.js'), { MODS } = await import('../../js/guia_dados.js'), { generate } = await import('../../js/quizgen.js'), { merge } = await import('../../js/merge.js');
const lab = await import('../../js/views/lab.js'), sim = await import('../../js/views/simulados.js');
const J = f => JSON.parse(fs.readFileSync(new URL('../../data/' + f, import.meta.url))), DIA = 864e5, S = store.S; let ok = 0, ruim = 0;
const vale = (c, t) => { if (c) ok++; else { ruim++; console.log('FALHOU', t); } };
const zera = () => { store.resetAll(); Object.assign(S.st, { srs: {}, log: [], quizzes: [], labRuns: [], theory: {}, mastery: {}, guias: {}, desfeito: [] }); S.st.updatedAt = ++zera.n; }; zera.n = 1;
const k = n => { const d = new Date(Date.now() - 4 * 36e5 + n * DIA); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, C = new Map(bank.map(c => [c.id, c]));
// guia com o dia de hoje escolhido pelo teste
const guia = (mods, tipo, itens, fase = 'aprender', prova = 20) => { zera(); S.st.guias = { g1: { t: 1, nome: 'Teste', prova: k(prova), ini: k(-10), mods, min: Array(7).fill(60), tipo }, 'g1:d': { t: 1, dia: k(0), fase, util: 51, itens: itens.map((x, o) => ({ n: 10, min: 5, ...x, o })) } }; };
// módulo de uma questão, pelo cartão equivalente ou pela tabela das escritas
const modsQ = q => /^g:as/.test(q.id) ? q.id.slice(5).split('.').map(m => G.modsDe(C.get(`m:${m}:n`))) : /^g:|^gt/.test(q.id) ? [G.modsDe(C.get(srs.cartoesDe(q)[0]))] : [[G.escrita(q)]];

// peças da prova prática, como em lab.js
const base = J('lab.json'), all = []; for (const L of [base, J('lab2.json'), J('lab3.json'), J('lab_tronco.json')]) { Object.assign(base.regioes, L.regioes); for (const p of L.pecas) if (!all.some(x => x.id === p.id)) all.push({ ...p, sys: base.regioes[p.r].sys, rn: base.regioes[p.r].n }); }

const falta = { novos: [], sim: [], img: [], prat: [] }, tab = {};
for (const m of MODS) {
  const T = tab[m.id] = {};
  for (const tipo of ['t', 'p', 'tp']) {
    guia([m.id], tipo, [{ tipo: 'novos', mods: [m.id], n: 10 }, { tipo: 'sim', mods: [m.id], n: 10 }, { tipo: 'conf', mods: [m.id], n: 5 }, { tipo: 'prat', mods: [m.id], n: 10 }]);
    const u = tipo + ' ' + m.id, t = srs.tarefaCartoes('novos', m.id), n = t ? srs.queue(t.cards, t.op) : []; T['novos ' + tipo] = t.cards.length;
    vale(t && n.length === Math.min(10, t.cards.length), 'novos: quantidade ' + u); vale(n.every(c => G.modsDe(c).includes(m.id)), 'novos: módulo ' + u); vale(n.every(c => G.camada(c) !== 'b'), 'novos: foto da BlueLink ' + u); if (!n.length && tipo !== 'p') falta.novos.push(u);
    // questões: o que o motor oferece (sim com q >= 10; conf idem) nunca vem vazio
    const s = await sim.cfgGuia(''), cf = await sim.cfgGuia(m.id);
    for (const [c, nome] of [[s, 'sim'], [cf, 'conf']]) { const Q = await generate(c.cfg), X = Q.length < c.cfg.n ? await generate({ ...c.cfg, types: ['mc', 'vf', 'assoc', 'clin', 'img'] }) : Q; if (nome === 'sim') T['sim ' + tipo] = X.length; vale([...Q, ...X].every(q => modsQ(q).every(L => L.includes(m.id))), `${nome}: questão de outro módulo ${u}`); vale(new Set(Q.map(q => q.id)).size === Q.length, `${nome}: repetida ${u}`); if (m.q >= 10) vale(X.length === c.cfg.n, `${nome}: ${X.length} de ${c.cfg.n} ${u}`); else if (!X.length && nome === 'sim' && tipo === 't') falta.sim.push(m.id); }
    if (tipo === 't') { const e = lab.estacoes(all, [m.id], 10); T.prat = e.items.length; T.cad = e.items.filter(x => x.p.cad).length; vale(e.items.every(x => G.modsDe(C.get(x.p.cad ? x.p.id.slice(4) : `${x.p.src2 === 'pratica' ? 'prc' : 'lab'}:${x.p.id}:${x.i}`)).includes(m.id)), 'estações: módulo ' + m.id); vale(e.items.every(x => !x.p.cad || !/\/bl\//.test(x.p.img)), 'estações: BlueLink ' + m.id); vale(new Set(e.items.map(x => x.p.m[x.i].n)).size === e.items.length, 'estações: repetida ' + m.id); vale(e.items.length || e.sem.includes(m.id), 'estações: vazio sem aviso ' + m.id); if (m.lab >= 10) vale(e.items.length === 10, `estações: ${e.items.length} de 10 ${m.id}`); if (!e.items.length) falta.prat.push(m.id); }
  }
}
// vários módulos: nenhum fica de fora
{ const M = ['musculos-ms', 'musculos-mi', 'cranio', 'medula'], Q = await generate({ n: 40, mods: M, types: ['mc', 'vf', 'clin', 'img'] }); vale(Q.length === 40 && M.every(m => Q.some(q => modsQ(q).some(L => L.includes(m)))), 'simulado de 4 módulos'); const e = lab.estacoes(all, ['cranio', 'cardio-coracao', 'musculos-ms'], 12); vale(e.items.length === 12 && ['cranio', 'cardio-coracao', 'musculos-ms'].every(m => e.items.filter(x => G.modsDe(C.get(x.p.cad ? x.p.id.slice(4) : `${x.p.src2 === 'pratica' ? 'prc' : 'lab'}:${x.p.id}:${x.i}`)).includes(m)).length >= 4), 'estações divididas'); }
// alternativas do lugar da pergunta; erradas primeiro; nada repetido no dia seguinte
{ zera(); const vi = J('visceras.json').v, dono = {}; for (const x of vi) for (const c of [x.irr, x.fun, x.loc]) if (c) (dono[c.slice(0, 24).toLowerCase()] ||= new Set()).add(x.sys); const nomeS = new Map(vi.map(x => [x.n.toLowerCase(), x.sys])), VZ = { cardiovascular: 'respiratorio', respiratorio: 'cardiovascular', endocrino: 'linfatico', linfatico: 'endocrino' }; let fora = 0, tot = 0;
  for (const m of ['cardio-coracao', 'cardio-vasos', 'digestorio-tubo', 'endocrino', 'linfatico', 'sentidos-olho', 'respiratorio']) for (let r = 0; r < 4; r++) for (const q of await generate({ n: 40, mods: [m], types: ['mc'] })) if (/^g:vi/.test(q.id)) q.o.forEach(o => { const s = nomeS.get(o.toLowerCase()), S2 = s ? new Set([s]) : dono[o.slice(0, 24).toLowerCase()]; if (!S2) return; tot++; if (!S2.has(q.sys) && !S2.has(VZ[q.sys])) fora++; });
  vale(tot > 200 && !fora, `alternativas fora do sistema: ${fora} de ${tot}`);
  const cfg = { n: 15, mods: ['cardio-coracao', 'respiratorio', 'digestorio-tubo'], types: ['mc', 'vf', 'clin'] }, A = await generate(cfg), er = A.slice(0, 5).map(q => q.id); S.st.quizzes = [{ id: 'a', t: Date.now() - DIA, n: 15, ok: 10, cfg, items: A.map((q, i) => ({ qid: q.id, ok: i >= 5 })) }];
  let volta = 0, rep = 0; for (let r = 0; r < 10; r++) { const Q = await generate(cfg), I = new Set(Q.map(q => q.id)); vale(Q.length === 15, 'simulado inteiro no dia seguinte: ' + Q.length); volta += er.filter(i => I.has(i)).length; rep += A.slice(5).filter(q => I.has(q.id)).length; }
  vale(volta >= 44, `erradas voltam: ${volta} de 50`); vale(!rep, 'certas de ontem repetidas: ' + rep);
  const p = { n: 10, mods: ['medula'], types: ['mc', 'vf', 'clin', 'img'] }, B1 = await generate(p); S.st.quizzes = [{ id: 'b', t: Date.now() - DIA, n: B1.length, ok: B1.length, cfg: p, items: B1.map(q => ({ qid: q.id, ok: true })) }]; vale((await generate(p)).length === B1.length, 'módulo com poucas questões não fica vazio'); zera(); }
// simulado de hoje sem mods: os mesmos candidatos de antes
{ const Q = await generate({ n: 1e6, types: ['mc', 'vf', 'img', 'clin'] }), t = J('contagem.json').q.filter(x => x[2] !== 'assoc').reduce((a, x) => a + x[3], 0); vale(Math.abs(Q.length - t) <= 12, `banco inteiro: ${Q.length} e ${t}`); }

// ---------- cartões novos e revisão ----------
const M = ['cardio-coracao'], doMod = bank.filter(c => G.modsDe(c)[0] === M[0] && G.camada(c) === 't'), outros = bank.filter(c => G.modsDe(c)[0] === 'musculos-ms').slice(0, 30), agora = Date.now();
const rev = (i, d, u) => ({ s: 'rev', st: 2, i, e: 2.5, r: 5, l: 0, last: agora - u * DIA, d: agora + d * DIA });
guia(M, 't', [{ tipo: 'rev', mods: M, n: 12 }, { tipo: 'novos', mods: M, n: 7 }]);
doMod.slice(0, 8).forEach(c => S.st.srs[c.id] = rev(5, -1, 6)); outros.forEach(c => S.st.srs[c.id] = rev(5, -1, 6)); S.st.updatedAt++;
{ const t = srs.tarefaCartoes('rev'), q = srs.queue(t.cards, t.op); vale(q.length === 8 && q.every(c => doMod.includes(c)), 'revisão só com cartões da prova'); vale(srs.novosHoje() === 7, 'cota de novos do guia: ' + srs.novosHoje()); vale(srs.queue(srs.allCards(), {}).length === 8 + 30 + 7, 'sessão geral: vencidos de tudo e a cota do guia'); vale(srs.queue(srs.allCards(), { foco: true }).filter(c => !S.st.srs[c.id]).every(c => doMod.includes(c)), 'sessão geral: novos do guia na frente');
  const s = srs.sessao(t.cards, t.op); let n = 0; while (s.atual && n++ < 99) s.nota(2); vale(n === 8, 'sessão de revisão'); const u = srs.tarefaCartoes('novos', M[0]), z = srs.sessao(u.cards, u.op); vale(z.resta === 7, 'novos: ' + z.resta); while (z.atual && n++ < 99) z.nota(3); vale(srs.novosHoje() === 0, 'cota gasta'); vale(srs.sessao(...(x => [x.cards, x.op])(srs.tarefaCartoes('novos', M[0]))).resta === 0, 'tarefa feita não volta'); vale(G.hoje().pronto, 'dia pronto'); }

// revisão antecipada
guia(M, 't', [{ tipo: 'rev', mods: M, n: 30, ant: 20 }], 'vespera', 1);
doMod.slice(0, 6).forEach(c => S.st.srs[c.id] = rev(20, 15, 5)); S.st.srs[doMod[6].id] = rev(5, -1, 6); S.st.updatedAt++;
{ const t = srs.tarefaCartoes('rev'), s = srs.sessao(t.cards, t.op); vale(s.resta === 7, 'antecipada: os 6 e o vencido: ' + s.resta); const V = {}; let n = 0;
  while (s.atual && n < 50) { const c = s.atual, a = { ...S.st.srs[c.id] }, an = s.antes, g = n === 2 ? 0 : 2; n++; s.nota(g); const b = S.st.srs[c.id]; if (an && g) { vale(b.i === a.i && b.d === a.d && b.e === a.e && b.s === 'rev' && b.r === a.r + 1 && b.last > a.last, 'acerto antecipado muda só last e r'); V[c.id] = [a, b]; } if (an && !g) vale(b.s === 'learn' && b.l === a.l + 1 && b.i < a.i, 'erro antecipado segue next()'); if (!an && a.s === 'rev') vale(!g || b.i > a.i, 'vencido segue next()'); }
  vale(n === 8, 'antecipada termina: ' + n); vale(S.st.log.filter(l => l.k === 'card').length === n, 'entra no histórico'); vale(srs.ofensiva().aceso, 'acende a ofensiva');
  const [id, [a, b]] = Object.entries(V)[0], velho = JSON.parse(JSON.stringify(S.st)); velho.srs[id] = a; velho.log = velho.log.filter(l => l.id !== id); velho.updatedAt = agora - DIA; for (const [x, y] of [[S.st, velho], [velho, S.st]]) vale(merge(JSON.parse(JSON.stringify(x)), JSON.parse(JSON.stringify(y))).srs[id].last === b.last, 'mescla fica com a passada');
  const u = srs.sessao(...(x => [x.cards, x.op])(srs.tarefaCartoes('rev'))); vale(u.resta <= 1, 'não repete no mesmo dia: ' + u.resta); }
{ guia(M, 't', [{ tipo: 'rev', mods: M, n: 30, ant: 20 }], 'vespera', 1); const c = doMod[0], a = rev(20, 15, 5); S.st.srs[c.id] = { ...a }; S.st.updatedAt++; const t = srs.tarefaCartoes('rev'), s = srs.sessao(t.cards, t.op), antes = JSON.parse(JSON.stringify(S.st)); s.nota(2); const conta = JSON.parse(JSON.stringify(S.st)); s.desfaz(); vale(JSON.stringify(S.st.srs[c.id]) === JSON.stringify(a) && !S.st.log.length && s.atual === c, 'Desfazer devolve o cartão'); vale(JSON.stringify(merge(JSON.parse(JSON.stringify(S.st)), conta).srs[c.id]) === JSON.stringify(a), 'desfeita não volta da conta'); }

// aquecimento
guia(M, 't', [{ tipo: 'rev', mods: M, n: 12, aq: 1 }], 'vespera', 1);
{ const z = srs.maisErrados(); vale(z.cards.length >= 10, 'aquecer sem nada visto: ' + z.cards.length); doMod.slice(0, 30).forEach((c, i) => S.st.srs[c.id] = { ...rev(9, 3, 2), l: i === 17 ? 6 : 0 }); S.st.updatedAt++; const t = srs.maisErrados(), a = JSON.stringify(S.st.srs); vale(t.cards[0] === doMod[17] && t.cards.length >= 10 && t.cards.length <= 15, 'aquecer: o mais errado primeiro'); const s = srs.treino(t.cards); while (s.atual) s.nota(2); vale(JSON.stringify(S.st.srs) === a, 'aquecer não mexe na agenda'); G.fezTarefa(t.item); vale(G.hoje().itens.find(x => x.aq).ok, 'aquecer fica feito'); }

// sem guia: tudo como antes
zera(); outros.slice(0, 12).forEach(c => S.st.srs[c.id] = rev(5, -1, 6));
{ vale(srs.novosHoje() === 20, 'sem guia, 20 novos'); vale(srs.queue(srs.allCards(), {}).length === 32, 'sem guia, fila de sempre'); vale(srs.tarefaCartoes('rev') === null && srs.maisErrados() === null, 'sem guia, sem tarefa'); S.st.settings.newPerDay = 5; vale(srs.novosHoje() === 5, 'limite de Configurações'); S.st.settings.newPerDay = 20; const s = srs.sessao(outros.slice(0, 12), {}); const a = { ...S.st.srs[s.atual.id] }, c = s.atual; vale(!s.antes, 'sem passada antecipada'); s.nota(2); vale(S.st.srs[c.id].i > a.i, 'nota normal'); }

if (process.argv.includes('--tabela')) for (const m of MODS) console.log(m.id.padEnd(24), JSON.stringify(tab[m.id]));
console.log('sem cartões novos:', falta.novos.join(', ') || 'nenhum'); console.log('sem questões:', falta.sim.join(', ') || 'nenhum'); console.log('sem fotos nem imagens:', falta.prat.join(', ') || 'nenhum');
console.log(`${ok} certas, ${ruim} falhas`); process.exit(ruim ? 1 : 0);
