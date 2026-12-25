// Progresso: quanto estudou, se está lembrando e o que treinar agora. O detalhe fica recolhido.
import { $, esc, load, fmtMin, lastDays, sisNome } from '../core.js';
import { S, totalTime, streak, dominated, weekStats } from '../store.js';
import { buildBank, allCards, CATS } from '../srs.js';
import { accByTopic, retencao, respondeu } from './insights.js';

const horas = s => s % 3600 ? fmtMin(s) : `${s / 3600} h`;
// teto do gráfico: um número redondo logo acima do maior dia
const teto = s => [1800, 3600, 5400, 7200, 10800, 14400, 21600, 28800, 43200].find(x => x >= s) || Math.ceil(s / 14400) * 14400;

export async function render(v) {
  await buildBank();
  const st = S.st, MJ = await load('data/modules.json'), p = m => Math.min(100, (st.theory[m.id] || {}).p || 0), total = totalTime();
  if (total < 60 && !respondeu() && !MJ.mods.some(m => p(m) > 0)) {
    v.innerHTML = '<h1>Progresso</h1><p class="vaz">Seu tempo de estudo, o que você lembra e onde erra aparecem aqui depois da primeira revisão.</p><a class="btn p lg" href="#flashcards-tudo">Começar a revisar</a>'; return;
  }
  const days = lastDays(28), seg = days.map(d => st.days[d] || 0), tot = seg.reduce((a, b) => a + b, 0), mx = teto(Math.max(...seg)), est = seg.filter(s => s >= 60).length;
  const dt = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
  const T = accByTopic(3), erros = T.map(t => ({ ...t, e: t.n_ - t.ok })).filter(t => t.e > 0).sort((a, b) => (b.e + 1) / (b.n_ + 2) - (a.e + 1) / (a.n_ + 2)).slice(0, 5);
  const lidos = MJ.cats.map(c => { const ms = MJ.mods.filter(m => m.cat === c.id); return { c, n: ms.length, ok: ms.filter(m => p(m) >= 90).length, a: ms.some(m => p(m) > 0) }; }).filter(x => x.n), com = lidos.filter(x => x.a), L = com.length ? com : lidos.slice(0, 4);
  const lin = (a, b, h, x = '') => `<${h ? `a href="${esc(h)}"` : 'div'} class="lin" ${x}><b>${esc(a)}</b><span class="num">${esc(b)}</span></${h ? 'a' : 'div'}>`;
  const teo = xs => xs.map(x => lin(sisNome(x.c.n), `${x.ok} de ${x.n}`, '#teoria', `data-cat="${x.c.id}"`)).join('');
  const cs = allCards(), sis = {}; for (const c of cs) { const k = CATS[c.cat]; (sis[k] ||= [0, 0]); sis[k][1]++; if (st.srs[c.id]) sis[k][0]++; }
  const vistos = Object.values(sis).reduce((a, x) => a + x[0], 0), sq = streak(), R = retencao(), pior = erros[0];
  const bloco = (t, h) => h ? `<details class="mais"><summary>${t}</summary>${h}</details>` : '';
  const hoje = `hoje, ${fmtMin(seg[27])}`, num = (a, b) => `<div><dt>${b}</dt><dd class="num">${a}</dd></div>`;
  v.innerHTML = `<h1>Progresso</h1>
  <div class="tmp"><div><p class="gg num">${fmtMin(tot)}</p><p class="mut">nas últimas quatro semanas</p></div>
    <figure><div class="brs" role="img" aria-label="Tempo de estudo por dia nas últimas quatro semanas: ${est} ${est === 1 ? 'dia' : 'dias'} com estudo, ${fmtMin(Math.max(...seg))} no maior.">${[mx, mx / 2].map((s, i) => `<span class="gr" data-h="${horas(s)}" style="bottom:${i ? 50 : 100}%"></span>`).join('')}${seg.map((s, i) => `<i class="${s ? '' : 'z'} ${i === 27 ? 'hoje' : ''}" data-d="${i}"><b style="height:${s ? Math.max(3, 100 * s / mx) : 0}%"></b></i>`).join('')}</div><figcaption><span>${dt(days[0])}</span><span id="dia">${hoje}</span></figcaption></figure></div>
  <dl class="nums">${num(fmtMin(weekStats().sec), 'nesta semana')}${num(sq, sq === 1 ? 'dia seguido' : 'dias seguidos')}${R.n >= 5 ? num(R.p + '%', 'dos cartões revistos você lembrou') : ''}</dl>
  <div class="duas"><section><h2>Onde você mais erra</h2>${pior ? erros.map(t => lin(t.n, `${t.e} ${t.e === 1 ? 'erro' : 'erros'} em ${t.n_}`, t.go)).join('') + `<a class="btn p" href="${pior.go}">Treinar o primeiro</a>` : `<p class="mut">${T.length ? 'Nenhum erro nas últimas respostas.' : 'Aparece quando um assunto tiver três respostas.'}</p><a class="btn p" href="${T.length ? '#simulados' : '#flashcards-tudo'}">${T.length ? 'Fazer um simulado' : 'Revisar cartões'}</a>`}</section>
    <section><h2>Módulos lidos</h2><div id="ml">${teo(L)}</div>${L.length < lidos.length ? `<button class="btn g s" id="mt">Ver os ${lidos.length} sistemas</button>` : ''}</section></div>
  <section class="det"><h2>Em detalhe</h2>
    ${bloco('Resumo geral', lin('Tempo total', fmtMin(total)) + lin('Estruturas dominadas', dominated()) + lin('Cartões vistos', `${vistos} de ${cs.length}`))}
    ${bloco('Cartões por assunto', Object.entries(sis).map(([k, x]) => lin(k, `${x[0]} de ${x[1]}`)).join(''))}
    ${bloco('Simulados', st.quizzes.slice(0, 12).map(q => lin(q.title, `${q.ok} de ${q.n}`, q.items ? '#simulados-h' + q.id : '')).join(''))}
    ${bloco('Provas práticas', st.labRuns.slice(0, 12).map(r => lin(r.title, `${r.ok} de ${r.n}`)).join(''))}
    ${bloco('Desafios no Atlas', st.challenges.slice(0, 12).map(c => lin(c.label, `${c.score} pontos`)).join(''))}
  </section>`;
  // passar o dedo ou o mouse no gráfico mostra o dia
  const B = $('.brs', v), dia = $('#dia', v), ver = e => { const r = B.getBoundingClientRect(), i = Math.max(0, Math.min(27, Math.floor((e.clientX - r.left) / r.width * 28))); B.querySelector('.v')?.classList.remove('v'); B.querySelector(`[data-d="${i}"]`).classList.add('v'); dia.textContent = `${i === 27 ? 'hoje' : dt(days[i])}, ${fmtMin(seg[i])}`; };
  B.onpointermove = B.onpointerdown = ver; B.onpointerleave = e => { if (e.pointerType !== 'mouse') return; B.querySelector('.v')?.classList.remove('v'); dia.textContent = hoje; };
  const cat = () => v.querySelectorAll('[data-cat]').forEach(a => a.onclick = () => sessionStorage.setItem('corpus-cat', a.dataset.cat)); cat();
  const mt = $('#mt', v); if (mt) mt.onclick = () => { $('#ml', v).innerHTML = teo(lidos); mt.remove(); cat(); $(`#ml .lin`, v).focus({ preventScroll: true }); };
}
