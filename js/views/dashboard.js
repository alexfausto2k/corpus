// Dashboard: central de estudos com dados reais do estudante.
import { esc, ic, load, fmtMin, fmtAgo, pct, lastDays, dayLabel, todayKey } from '../core.js';
import { S, totalTime, streak, dominated, weekStats, save } from '../store.js';
import { buildBank, allCards, counts } from '../srs.js';
import { recommendations, overallProgress, accByTopic } from './insights.js';

const KIND = { card: ['cards', 'Flashcard'], quiz: ['exam', 'Simulado'], lab: ['lab', 'Laboratório'], '3d': ['cube', 'Atlas 3D'], theory: ['book', 'Teoria'], chal: ['trophy', 'Desafio 3D'] };

export async function render(v) {
  await buildBank();
  const st = S.st, cs = allCards(), c = counts(cs);
  const name = (S.me && S.me.name ? S.me.name.split(' ')[0] : '') || st.name || '';
  const h = new Date().getHours(); const hi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const prog = await overallProgress();
  const q5 = st.quizzes.slice(0, 5); const qAvg = q5.length ? Math.round(q5.reduce((a, q) => a + q.score, 0) / q5.length) : null;
  const wk = weekStats(); const g = st.goals;
  const days = lastDays(14); const mx = Math.max(60, ...days.map(d => st.days[d] || 0));
  const recs = await recommendations();
  const topics = accByTopic().slice(0, 6);
  const last = st.last;
  const isNew = !st.log.length && !totalTime();
  const qTrend = st.quizzes.slice(0, 10).reverse();
  const tk = todayKey(); const todayLog = st.log.filter(l => todayKey(new Date(l.t)) === tk);
  const nextMod = (await import('../core.js')).load('data/modules.json').then(M => M.mods.find(m => ((st.theory[m.id] || {}).p || 0) < 90));
  const nm = await nextMod;
  const plan = [
    { t: c.due ? `Revisar ${c.due} flashcards pendentes` : `Aprender ${Math.min(c.nw, st.settings.newPerDay)} flashcards novos`, done: todayLog.filter(l => l.k === 'card').length >= Math.min(20, Math.max(1, c.due)), go: c.due ? '#flashcards-tudo' : '#flashcards' },
    { t: nm ? `Ler: ${nm.t}` : 'Revisar um módulo teórico', done: todayLog.some(l => l.k === 'theory'), go: nm ? '#teoria-' + nm.id : '#teoria' },
    { t: 'Identificar estruturas no Laboratório', done: todayLog.filter(l => l.k === 'lab').length >= 5, go: '#laboratorio' },
    { t: 'Fazer um simulado curto', done: todayLog.some(l => l.k === 'quiz'), go: '#simulados' }
  ];

  v.innerHTML = `
  <div class="head"><div class="t"><h1>${hi}${name ? ', ' + esc(name) : ''}.</h1><p>${isNew ? 'Este é o seu painel. Ele se preenche com seus próprios resultados à medida que você estuda: nada aqui é estatística inventada.' : `Você tem <b>${c.due}</b> cartões para revisar hoje${streak() ? ` e está há <b>${streak()} dia${streak() > 1 ? 's' : ''}</b> seguidos estudando` : ''}.`}</p></div>
  <a class="btn" href="#progresso">${ic('chart')}Ver progresso completo</a></div>

  <div class="hero">
    <div class="card cont">
      <svg class="deco" viewBox="0 0 200 200"><circle cx="100" cy="100" r="90"/><circle cx="100" cy="100" r="60"/><path d="M100 10v180M10 100h180M36 36l128 128M164 36 36 164"/></svg>
      <div class="ey">${last ? 'Continue estudando · ' + esc(fmtAgo(last.t)) : 'Por onde começar'}</div>
      <h2>${last ? esc(last.title) : 'Músculos do membro superior'}</h2>
      <p>${last ? esc(last.sub || '') : 'Leia o módulo teórico, depois fixe origem, inserção, inervação e função nos flashcards e teste no simulado.'}</p>
      <a class="btn" href="#${last ? esc(last.route) : 'teoria-musculos-ms'}">${ic('play')}${last ? 'Retomar' : 'Começar agora'}</a>
      <div class="plan"><div class="ey">Plano de hoje</div>${plan.map(p => `<a href="${p.go}"><span class="ck ${p.done ? 'on' : ''}">${p.done ? ic('check') : ''}</span><span>${esc(p.t)}</span></a>`).join('')}</div>
    </div>
    <div class="kpis">
      <div class="card kpi"><span class="l">${ic('target')}Progresso geral</span><span class="v num">${prog.p}<small>%</small></span><div class="bar"><i style="width:${prog.p}%"></i></div><span class="d">${esc(prog.d)}</span></div>
      <div class="card kpi"><span class="l">${ic('clock')}Tempo estudado</span><span class="v num">${fmtMin(totalTime())}</span><span class="d">${fmtMin(st.days[todayKey()] || 0)} hoje</span></div>
      <div class="card kpi"><span class="l">${ic('flame')}Sequência</span><span class="v num">${streak()}<small>dia${streak() === 1 ? '' : 's'}</small></span><span class="d">Mínimo de 1 min ou uma atividade por dia</span></div>
      <div class="card kpi"><span class="l">${ic('check')}Estruturas dominadas</span><span class="v num">${dominated()}</span><span class="d">Acertou ao menos 2 vezes seguidas</span></div>
      <div class="card kpi"><span class="l">${ic('cards')}Flashcards pendentes</span><span class="v num">${c.due}</span><span class="d">${c.nw} novos · ${c.mature} maduros</span></div>
      <div class="card kpi"><span class="l">${ic('exam')}Simulados</span><span class="v num">${qAvg === null ? '—' : qAvg + '<small>%</small>'}</span><span class="d">${qAvg === null ? 'Nenhum feito ainda' : 'Média dos últimos ' + q5.length}</span></div>
    </div>
  </div>

  <div class="sec"><h2>Seu desempenho</h2><span class="sp"></span><span class="mut sm">Últimos 14 dias</span></div>
  <div class="grid g3">
    <div class="card pad"><div class="row"><b>Minutos por dia</b><span class="sp"></span><span class="mut sm num">${fmtMin(days.reduce((a, d) => a + (st.days[d] || 0), 0))}</span></div>
      <div class="bars" style="margin-top:12px">${days.map(d => { const s = st.days[d] || 0; return `<div class="b" title="${d}: ${fmtMin(s)}"><i class="${s ? '' : 'z'}" style="height:${Math.max(2, 100 * s / mx)}%"></i><span>${d === todayKey() ? 'hoje' : dayLabel(d).slice(0, 1)}</span></div>`; }).join('')}</div></div>
    <div class="card pad"><div class="row"><b>Acertos nos simulados</b><span class="sp"></span><span class="mut sm">${st.quizzes.length} feitos</span></div>
      ${qTrend.length ? `<div class="bars" style="margin-top:12px">${qTrend.map(q => `<div class="b" title="${esc(q.title || 'Simulado')}: ${q.score}%"><i style="height:${Math.max(3, q.score)}%;background:${q.score >= 70 ? 'var(--ok)' : q.score >= 50 ? 'var(--warn)' : 'var(--bad)'}"></i><span class="num">${q.score}</span></div>`).join('')}</div>` : `<div class="empty">${ic('exam')}<div>Faça um simulado para ver sua evolução.</div><a class="btn s" style="margin-top:10px" href="#simulados">Criar simulado</a></div>`}</div>
    <div class="card pad"><div class="row"><b>Precisa de revisão</b><span class="sp"></span><span class="mut sm">Taxa de acerto</span></div>
      ${topics.length ? `<div class="list" style="margin-top:6px">${topics.map(t => `<div style="padding:7px 0"><div class="row sm"><span>${esc(t.n)}</span><span class="sp"></span><span class="num mut">${t.ok}/${t.n_}</span></div><div class="bar ${t.p >= 70 ? 'ok' : 'ac'}" style="margin-top:5px"><i style="width:${t.p}%"></i></div></div>`).join('')}</div>` : `<div class="empty">${ic('target')}<div>Os temas com mais erros aparecem aqui depois das primeiras respostas.</div></div>`}</div>
  </div>

  <div class="grid g2" style="margin-top:16px">
    <div class="card pad"><div class="row" style="margin-bottom:6px"><b>Recomendações</b><span class="sp"></span><span class="mut xs">Calculadas a partir das suas respostas</span></div>
      <div class="grid" style="gap:8px">${recs.map(r => `<a class="rec" href="${r.go}" style="text-decoration:none;color:inherit">${ic(r.ic, 'ic')}<div><b>${esc(r.t)}</b><div class="sm mut">${esc(r.d)}</div></div></a>`).join('')}</div></div>
    <div class="card pad"><div class="row" style="margin-bottom:6px"><b>Metas da semana</b><span class="sp"></span><button class="btn s g" id="editGoals">${ic('edit')}Editar</button></div>
      ${[['Tempo de estudo', Math.round(wk.sec / 60), g.min, 'min'], ['Flashcards revisados', wk.cards, g.cards, 'cartões'], ['Simulados', wk.quiz, g.quiz, 'simulados']].map(([n, a, b, u]) => `<div style="padding:9px 0"><div class="row sm"><span>${n}</span><span class="sp"></span><span class="num"><b>${a}</b> <span class="mut">/ ${b} ${u}</span></span></div><div class="bar ${a >= b ? 'ok' : ''}" style="margin-top:6px"><i style="width:${Math.min(100, pct(a, b))}%"></i></div></div>`).join('')}
      <div class="sec" style="margin:14px 0 4px"><b class="sm">Atividades recentes</b></div>
      <div class="list">${st.log.slice(0, 5).map(l => { const [i, k] = KIND[l.k] || ['info', l.k]; return `<div class="li"><span class="ic">${ic(i)}</span><div class="tx"><b>${esc(l.title || l.name || k)}</b><span>${esc(k)}${l.score !== undefined ? ` · ${l.score}%` : ''}${l.ok !== undefined ? (l.ok ? ' · acertou' : ' · errou') : ''}</span></div><span class="mut xs nowrap">${fmtAgo(l.t)}</span></div>`; }).join('') || '<div class="mut sm" style="padding:8px 0">Nenhuma atividade ainda.</div>'}</div>
    </div>
  </div>`;

  v.querySelector('#editGoals').onclick = async () => {
    const { modal } = await import('../core.js');
    const m = modal(`<h2>Metas semanais</h2><p class="mut sm">Defina o que é realista para a sua semana.</p><div class="grid" style="margin:14px 0">
      <label class="f">Minutos de estudo<input class="in" type="number" min="10" step="10" id="gm" value="${g.min}"></label>
      <label class="f">Flashcards revisados<input class="in" type="number" min="10" step="10" id="gc" value="${g.cards}"></label>
      <label class="f">Simulados<input class="in" type="number" min="1" id="gq2" value="${g.quiz}"></label></div>
      <div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="gs">Salvar</button></div>`);
    m.el.querySelector('#gs').onclick = () => { g.min = +m.el.querySelector('#gm').value || g.min; g.cards = +m.el.querySelector('#gc').value || g.cards; g.quiz = +m.el.querySelector('#gq2').value || g.quiz; save(); m.close(); render(v); };
  };
}
