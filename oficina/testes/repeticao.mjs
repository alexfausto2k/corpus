// Simula 60 dias de estudo (20 novos por dia, 8 s por cartão, uma sessão por dia à noite) e confere as regras da sessão.
import { srs, store, bank } from './base.mjs';
const { S } = store, D0 = Date, DAY = 864e5; let T = new D0(2026, 0, 5, 21, 0).getTime();
globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(T); } static now() { return T; } };
let sd = 11; const rnd = () => (sd = sd * 48271 % 2147483647) / 2147483647;
const ok = (c, t) => { if (!c) { console.log('FALHOU: ' + t); process.exitCode = 1; } };
const carga = [], min = [], novos = []; let par = 0, volta = [], tot = 0, erros = 0, revs = 0, revErro = 0;
S.st.settings.newPerDay = 20;
for (let d = 0; d < 60; d++) {
  T = new D0(2026, 0, 5 + d, 21, 0).getTime() + Math.round((rnd() - .5) * 4 * 36e5); // horário varia até 2 h para cada lado
  const s = srs.sessao(bank); let n = 0, ant = null, res = s.resta, ultimo = {}; const t0 = T;
  while (s.atual) {
    const c = s.atual, p = S.st.srs[c.id]; let g;
    if (ultimo[c.id]) volta.push((T - ultimo[c.id].t) / 6e4 / (ultimo[c.id].g ? 1 : 1));
    if (!p) { const x = rnd(); g = x < .25 ? 0 : x < .4 ? 1 : x < .92 ? 2 : 3; } else if (p.s === 'learn') { const x = rnd(); g = x < .12 ? 0 : x < .2 ? 1 : 2; }
    else { revs++; const x = rnd(), falha = 1 - .9 ** Math.max(.3, (T - p.last) / DAY / p.i); if (x < falha) { g = 0; revErro++; } else g = x < falha + .12 ? 1 : x < .9 ? 2 : 3; }
    if (ant && ant.k === c.k && s.resta > 4) par++; ultimo[c.id] = { t: T, g }; ant = c; T += 8000; n++; if (g === 0) erros++;
    const pv = srs.preview(c.id, g); s.nota(g); const nv = S.st.srs[c.id]; ok(nv.s === 'learn' ? Math.abs(pv - (nv.d - T)) < 2 : pv === nv.i * DAY, 'o botão mostra o mesmo prazo que é gravado'); ok(s.resta <= res, 'restantes nunca sobe'); res = s.resta; if (n > 900) break;
  }
  tot += n; carga.push(n); min.push(Math.round((T - t0) / 6e4)); novos.push(srs.newToday()); ok(srs.newToday() <= 20, 'limite de novos'); ok(srs.sessao(bank).resta === 0, 'nada pendente depois da sessão');
}
const barra = l => l.map(x => ' ▁▂▃▄▅▆▇█'[Math.min(8, Math.ceil(x / Math.max(...l) * 8))]).join('');
console.log('cartões por dia', barra(carga)); for (let i = 0; i < 60; i += 10) console.log(`dias ${i + 1}-${i + 10}:`, carga.slice(i, i + 10).join(' '));
console.log(`média ${Math.round(tot / 60)}, últimos 20 dias ${Math.round(carga.slice(40).reduce((a, b) => a + b) / 20)}, maior ${Math.max(...carga)}; minutos no dia 60: ${min[59]}; erro em revisão ${Math.round(100 * revErro / revs)}%; irmãos seguidos ${par}`);
volta.sort((a, b) => a - b); console.log(`volta na mesma sessão: mediana ${volta[volta.length >> 1].toFixed(1)} min`);
// intervalos típicos
for (const g of [1, 2, 3]) { let p = null, t = T, l = []; for (let k = 0; k < 9; k++) { p = srs.next(p, p && p.s === 'learn' ? 2 : p ? g : 2, 'x'); if (p.s === 'rev') { l.push(p.i); T = p.d + 36e5 * 12; } else T = p.d; } console.log(['', 'Difícil', 'Bom', 'Fácil'][g], l.join(' → ')); T = t; }
{ const l = srs.next({ s: 'rev', st: 2, i: 40, e: 2.5, r: 6, l: 0, d: T, last: T - 40 * DAY }, 0, 'y'); T += 6e5; const v = srs.next(l, 2, 'y'); console.log(`esquecido aos 40 dias: volta em 10 min e depois em ${v.i} dias`); }
// depois da meia-noite ainda é o mesmo dia; às 4 h vira
const zera = () => { S.st.srs = {}; S.st.log = []; S.st.mastery = {}; }, deck = id => srs.decks().find(d => d.id === id).cards;
zera(); T = new D0(2026, 4, 10, 23, 50).getTime(); let s = srs.sessao(deck('ms-mus')); ok(s.resta === 20, '20 novos'); for (let i = 0; i < 12; i++) s.nota(3);
T = new D0(2026, 4, 11, 0, 30).getTime(); ok(srs.sessao(deck('cardio')).resta === 8, 'limite vale entre baralhos e depois da meia-noite'); T = new D0(2026, 4, 11, 4, 1).getTime(); ok(srs.sessao(deck('cardio')).resta === 20, 'às 4 h começa outro dia');
// desfazer devolve tudo como estava, várias vezes
zera(); const foto = () => JSON.stringify([S.st.srs, S.st.mastery, S.st.log.length]); s = srs.sessao(deck('mi-mus')); const F = []; for (const g of [2, 0, 1, 3, 2, 0]) { F.push([foto(), s.atual.id, s.resta]); s.nota(g); T += 9000; } while (F.length) { const [f, id, r] = F.pop(); s.desfaz(); ok(f === foto() && id === s.atual.id && r === s.resta, 'desfazer'); } ok(!s.desfaz(), 'nada a desfazer');
// quem sai no meio: a conta das telas (tres/counts/isDue) é a mesma da sessão que abre em seguida; nas vísceras a mesma estrutura não vem seguida
zera(); { const cs = deck('cardio'); s = srs.sessao(cs); const v = []; for (const g of [0, 2, 1, 3, 0, 2, 3]) { v.push(s.atual.id.split(':')[1]); s.nota(g); T += 9000; } ok(v.every((x, i) => !i || x !== v[i - 1]), 'vísceras: estruturas alternadas'); const n = srs.counts(cs).due + 20 - srs.newToday(); ok(n === srs.sessao(cs).resta, 'a conta de hoje bate com a sessão'); }
console.log(process.exitCode ? 'com falhas' : 'todas as regras passaram'); process.exit();
