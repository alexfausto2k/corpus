// Progresso: quanto estudou, onde erra e o que já leu. O detalhe (cartões, simulados, provas, desafios) fica recolhido.
import { $, esc, load, fmtMin, lastDays } from '../core.js';
import { S, totalTime, streak, dominated } from '../store.js';
import { buildBank, allCards, CATS } from '../srs.js';
import { accByTopic } from './insights.js';

export async function render(v) {
  await buildBank();
  const st = S.st, MJ = await load('data/modules.json'), days = lastDays(28), seg = days.map(d => st.days[d] || 0), tot = seg.reduce((a, b) => a + b, 0), mx = Math.max(1800, ...seg);
  const dt = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
  const erros = accByTopic(3).map(t => ({ ...t, e: t.n_ - t.ok })).filter(t => t.e > 0).sort((a, b) => b.e / b.n_ - a.e / a.n_).slice(0, 5);
  const p = m => Math.min(100, (st.theory[m.id] || {}).p || 0);
  const lidos = MJ.cats.map(c => { const ms = MJ.mods.filter(m => m.cat === c.id); return { c, n: ms.length, ok: ms.filter(m => p(m) >= 90).length, a: ms.some(m => p(m) > 0) }; }).filter(x => x.n), com = lidos.filter(x => x.a), L = com.length ? com : lidos.slice(0, 4);
  const lin = (a, b, h, x = '') => `<${h ? `a href="${h}"` : 'div'} class="lin" ${x}><b>${esc(a)}</b><span class="num">${b}</span></${h ? 'a' : 'div'}>`;
  const teo = xs => xs.map(x => lin(x.c.n, `${x.ok} de ${x.n}`, '#teoria', `data-cat="${x.c.id}"`)).join('');
  const cs = allCards(), sis = {}; for (const c of cs) { const k = CATS[c.cat], s = st.srs[c.id]; (sis[k] ||= [0, 0]); sis[k][1]++; if (s) sis[k][0]++; }
  const vistos = Object.values(sis).reduce((a, x) => a + x[0], 0), sq = streak();
  const bloco = (t, h) => h ? `<details class="mais"><summary>${t}</summary>${h}</details>` : '';
  v.innerHTML = `<h1>Progresso</h1>
  <div class="tmp"><div><p class="gg num">${fmtMin(tot)}</p><p class="mut">nas últimas quatro semanas</p></div>
    <figure><div class="brs" role="img" aria-label="Minutos de estudo por dia nas últimas quatro semanas">${seg.map((s, i) => `<i class="${s ? '' : 'z'} ${i === 27 ? 'hoje' : ''}" style="height:${s ? Math.max(4, 100 * s / mx) : 1}%" title="${dt(days[i])}: ${fmtMin(s)}"></i>`).join('')}</div><figcaption><span>${dt(days[0])}</span><span>hoje, ${fmtMin(seg[27])}</span></figcaption></figure></div>
  <div class="duas"><section><h2>Onde você mais erra</h2>${erros.length ? erros.map(t => lin(t.n.charAt(0).toUpperCase() + t.n.slice(1), `${t.e} ${t.e === 1 ? 'erro' : 'erros'} em ${t.n_}`)).join('') + '<a class="btn p" href="#simulados" style="margin-top:22px">Treinar num simulado</a>' : '<p class="mut">Aparece depois das primeiras respostas em cartões, provas e simulados.</p><a class="btn p" href="#flashcards-tudo" style="margin-top:18px">Revisar cartões</a>'}</section>
    <section><h2>Módulos lidos</h2><div id="ml">${teo(L)}</div>${L.length < lidos.length ? `<button class="btn g s" id="mt" style="margin-top:16px">Ver os ${lidos.length} sistemas</button>` : ''}</section></div>
  <section class="det"><h2>Em detalhe</h2>
    ${bloco('Resumo geral', lin('Tempo total', fmtMin(totalTime())) + lin('Dias seguidos', sq) + lin('Estruturas dominadas', dominated()) + lin('Cartões vistos', `${vistos} de ${cs.length}`))}
    ${bloco('Cartões por assunto', Object.entries(sis).map(([k, x]) => lin(k, `${x[0]} de ${x[1]}`)).join(''))}
    ${bloco('Simulados', st.quizzes.slice(0, 12).map(q => lin(q.title, `${q.ok} de ${q.n}`, q.items ? '#simulados-h' + q.id : '')).join(''))}
    ${bloco('Provas práticas', st.labRuns.slice(0, 12).map(r => lin(r.title, `${r.ok} de ${r.n}`)).join(''))}
    ${bloco('Desafios no Atlas', st.challenges.slice(0, 12).map(c => lin(c.label, `${c.score} pontos`)).join(''))}
  </section>`;
  const cat = () => v.querySelectorAll('[data-cat]').forEach(a => a.onclick = () => sessionStorage.setItem('corpus-cat', a.dataset.cat)); cat();
  const mt = $('#mt', v); if (mt) mt.onclick = () => { $('#ml', v).innerHTML = teo(lidos); mt.remove(); cat(); };
}
