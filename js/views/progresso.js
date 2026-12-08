// Meu Progresso: domínio por sistema, repetição espaçada, histórico de simulados, laboratório e Desafio 3D.
import { esc, ic, load, fmtMin, fmtAgo, pct, lastDays, todayKey } from '../core.js';
import { S, totalTime, streak, dominated } from '../store.js';
import { buildBank, allCards, counts, CATS } from '../srs.js';
import { accByTopic } from './insights.js';

export async function render(v) {
  await buildBank();
  const st = S.st; const cs = allCards(); const mods = (await load('data/modules.json')).mods;
  const days = lastDays(84); const mx = Math.max(300, ...days.map(d => st.days[d] || 0));
  const bySys = {}; for (const c of cs) { const k = CATS[c.cat]; (bySys[k] ||= { t: 0, seen: 0, mat: 0 }); bySys[k].t++; const s = st.srs[c.id]; if (s) { bySys[k].seen++; if (s.i >= 21) bySys[k].mat++; } }
  const topics = accByTopic(3);
  const dom = Object.values(st.mastery).filter(m => m.st >= 2 && m.ok / m.n >= .7).sort((a, b) => (b.last || 0) - (a.last || 0)).slice(0, 18);
  v.innerHTML = `<div class="head"><div class="t"><h1>Meu progresso</h1><p>Tudo aqui vem das suas respostas e do tempo que você passou estudando nesta plataforma.</p></div></div>
  <div class="grid g4"><div class="card kpi"><span class="l">${ic('clock')}Tempo total</span><span class="v num">${fmtMin(totalTime())}</span></div><div class="card kpi"><span class="l">${ic('flame')}Sequência atual</span><span class="v num">${streak()}<small>${streak() === 1 ? 'dia' : 'dias'}</small></span></div><div class="card kpi"><span class="l">${ic('check')}Estruturas dominadas</span><span class="v num">${dominated()}</span></div><div class="card kpi"><span class="l">${ic('cards')}Cartões revisados</span><span class="v num">${st.log.filter(l => l.k === 'card').length}</span></div></div>
  <div class="sec"><h2>Constância</h2><span class="sp"></span><span class="mut sm">12 semanas</span></div>
  <div class="card pad"><div style="display:flex;gap:4px;overflow-x:auto" role="img" aria-label="Dias estudados nas últimas 12 semanas">${Array.from({ length: 12 }, (_, w) => `<div style="display:grid;gap:4px;grid-template-rows:repeat(7,16px);flex:none;width:16px">${days.slice(w * 7, w * 7 + 7).map(d => { const s = st.days[d] || 0; const a = s ? .18 + .82 * Math.min(1, s / mx) : 0; return `<div title="${d}: ${fmtMin(s)}" style="width:16px;height:16px;border-radius:4px;background:${s ? `color-mix(in oklab,var(--pr) ${Math.round(a * 100)}%,var(--sf2))` : 'var(--sf2)'};${d === todayKey() ? 'outline:1.5px solid var(--ac)' : ''}"></div>`; }).join('')}</div>`).join('')}</div><div class="row xs mut" style="margin-top:10px"><span>Cada quadrado é um dia; mais escuro, mais tempo de estudo.</span></div></div>
  <div class="grid g2" style="margin-top:16px;align-items:start">
    <div class="card pad"><h2 style="margin-bottom:10px">Flashcards por categoria</h2>${Object.entries(bySys).map(([k, x]) => `<div style="padding:7px 0"><div class="row sm"><span>${esc(k)}</span><span class="sp"></span><span class="num mut">${x.seen}/${x.t} vistos · ${x.mat} maduros</span></div><div class="bar" style="margin-top:5px;position:relative"><i style="width:${pct(x.seen, x.t)}%;opacity:.45"></i><i style="width:${pct(x.mat, x.t)}%;position:absolute;left:0;top:0;background:var(--ok)"></i></div></div>`).join('')}</div>
    <div class="card pad"><h2 style="margin-bottom:10px">Acerto por tema</h2>${topics.length ? topics.map(t => `<div style="padding:7px 0"><div class="row sm"><span>${esc(t.n)}</span><span class="sp"></span><span class="num mut">${t.p}% · ${t.ok}/${t.n_}</span></div><div class="bar ${t.p >= 70 ? 'ok' : 'ac'}" style="margin-top:5px"><i style="width:${t.p}%"></i></div></div>`).join('') : '<div class="empty">Responda flashcards, simulados ou o laboratório para ver os temas.</div>'}</div>
  </div>
  <div class="grid g2" style="margin-top:16px;align-items:start">
    <div class="card pad"><h2 style="margin-bottom:10px">Teoria</h2>${mods.map(m => { const p = (st.theory[m.id] || {}).p || 0; return `<a href="#teoria-${m.id}" style="display:block;padding:6px 0;text-decoration:none;color:inherit"><div class="row sm"><span>${esc(m.t)}</span><span class="sp"></span><span class="num mut">${p}%</span></div><div class="bar ${p >= 90 ? 'ok' : ''}" style="margin-top:5px"><i style="width:${p}%"></i></div></a>`; }).join('')}</div>
    <div class="grid">
      <div class="card pad"><h2 style="margin-bottom:6px">Simulados</h2>${st.quizzes.length ? `<div class="scroll"><table class="t"><thead><tr><th>Simulado</th><th>Nota</th><th>Quando</th></tr></thead><tbody>${st.quizzes.slice(0, 10).map(q => `<tr><td>${q.qs ? `<a href="#simulados-h${q.id}">${esc(q.title)}</a>` : esc(q.title)}</td><td class="num"><b>${q.score}%</b> <span class="mut">${q.ok}/${q.n}</span></td><td class="mut nowrap">${fmtAgo(q.t)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="mut sm">Nenhum ainda.</div>'}</div>
      <div class="card pad"><h2 style="margin-bottom:6px">Laboratório</h2>${st.labRuns.length ? `<div class="scroll"><table class="t"><thead><tr><th>Sessão</th><th>Acertos</th><th>Quando</th></tr></thead><tbody>${st.labRuns.slice(0, 8).map(r => `<tr><td>${esc(r.title)}</td><td class="num"><b>${r.score}%</b> <span class="mut">${r.ok}/${r.n}</span></td><td class="mut nowrap">${fmtAgo(r.t)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="mut sm">${st.log.filter(l => l.k === 'lab').length} respostas por marcador; nenhuma prova prática ainda.</div>`}</div>
      <div class="card pad"><h2 style="margin-bottom:6px">Desafio 3D</h2>${st.challenges.length ? `<div class="scroll"><table class="t"><thead><tr><th>Desafio</th><th>Pontos</th><th>Acertos</th><th>Quando</th></tr></thead><tbody>${st.challenges.slice(0, 8).map(c => `<tr><td>${esc(c.label)}</td><td class="num"><b>${c.score}</b></td><td class="num">${c.ok}/${c.n}</td><td class="mut nowrap">${fmtAgo(c.t)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="mut sm">Nenhum ainda.</div>'}</div>
    </div>
  </div>
  <div class="sec"><h2>Estruturas dominadas recentemente</h2></div>
  <div class="chips">${dom.length ? dom.map(m => `<span class="chip">${ic('check')}${esc(m.name || '')}</span>`).join('') : '<span class="mut sm">Acerte a mesma estrutura duas vezes seguidas (em flashcards, laboratório, atlas ou simulado) para ela aparecer aqui.</span>'}</div>`;
}
