// node oficina/testes/ofensiva.mjs: regras da ofensiva (5 cartões por dia, uma folga por semana, dia vira às 4 h)
globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } }; globalThis.addEventListener = () => { }; globalThis.dispatchEvent = () => { }; globalThis.document = { addEventListener() { }, hidden: false, visibilityState: 'hidden', documentElement: { dataset: {} }, querySelector: () => null }; globalThis.matchMedia = () => ({ matches: false, addEventListener() { } }); globalThis.location = { hash: '' }; globalThis.setInterval = () => 0;
const { S } = await import('../../js/store.js'), { ofensiva } = await import('../../js/srs.js');
let mal = 0; const t = (dia, h = 12) => new Date(2026, 11, dia, h).getTime();
const caso = (nome, dias, agora, quer, extra) => { S.st.acesos = {}; S.st.log = Object.entries(dias).flatMap(([d, n]) => Array.from({ length: n }, (_, i) => ({ k: 'card', id: 'c' + i, t: t(+d) + i }))); extra && extra(); const o = ofensiva(agora), r = Object.fromEntries(Object.keys(quer).map(k => [k, o[k]])), ok = JSON.stringify(r) === JSON.stringify(quer); if (!ok) mal++; console.log(ok ? 'ok     ' : 'ERRADO ', nome, ok ? '' : JSON.stringify(r) + ' quer ' + JSON.stringify(quer)); };
// dezembro de 2026: dia 14 é segunda
caso('nunca estudou', {}, t(16), { n: 0, falta: 5, rec: 0, parou: 0 });
caso('4 cartões não acendem', { 16: 4 }, t(16), { n: 0, falta: 1, aceso: false });
caso('5 acendem o primeiro dia', { 16: 5 }, t(16), { n: 1, aceso: true, rec: 1 });
caso('hoje ainda não feito não quebra', { 14: 5, 15: 9 }, t(16), { n: 2, aceso: false, parou: 0 });
caso('uma falta na semana é folga', { 14: 5, 16: 5 }, t(16), { n: 2, folga: true });
caso('duas faltas na semana quebram', { 14: 5, 15: 5 }, t(18), { n: 0, parou: 2, rec: 2 });
caso('folga de cada semana é própria', { 15: 5, 17: 5, 18: 5, 19: 5, 20: 5, 22: 5 }, t(22), { n: 6, parou: 0 });
caso('voltou depois de quebrar', { 14: 5, 15: 5, 20: 5 }, t(20), { n: 1, voltou: true, rec: 2 });
caso('2 da manhã ainda é o dia anterior', { 14: 5 }, t(15, 2), { n: 1, aceso: true });
caso('dia guardado vale sem histórico', { 16: 5 }, t(16), { n: 3 }, () => { S.st.acesos = { '2026-12-14': 1, '2026-12-15': 1 }; });
caso('dia de relógio errado (1970) não apaga a sequência', { 16: 5 }, t(16), { n: 2 }, () => { S.st.acesos = { '1970-01-01': 1, '2026-12-15': 1 }; });
caso('virada do ano', { 30: 5, 31: 5, 32: 5 }, t(32), { n: 3, hoje: '2027-01-01' });
console.log(mal ? mal + ' errado(s)' : 'tudo certo'); process.exit(mal ? 1 : 0);
