// Início: "Hoje" (cartões do dia), trilha do módulo atual, sistemas e desempenho. Só dados reais do estudante.
import { esc, ic, tile, ring, load, fmtMin, fmtAgo, pct, lastDays, dayLabel, todayKey, secsOf, modal, toast } from '../core.js';
import { S, totalTime, streak, weekStats, save } from '../store.js';
import { buildBank, allCards, newToday } from '../srs.js';
import { accByTopic } from './insights.js';

const KIND = { card: ['cards', 'Flashcard'], quiz: ['exam', 'Simulado'], lab: ['lab', 'Laboratório'], '3d': ['cube', 'Atlas 3D'], theory: ['book', 'Teoria'], chal: ['trophy', 'Desafio 3D'], fix: ['check', 'Fixação'] };
const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const prog = id => Math.min(100, (S.st.theory[id] || {}).p || 0);

// cartões de hoje separados como no Anki: Revisar (verde), Aprendendo (framboesa), Novos (azul)
function hoje() {
  const now = Date.now(); let rv = 0, ap = 0, nw = 0;
  for (const c of allCards()) { const s = S.st.srs[c.id]; if (!s) nw++; else if (s.d <= now) { if (s.s === 'learn') ap++; else rv++; } }
  const nwHoje = Math.min(nw, Math.max(0, S.st.settings.newPerDay - newToday()));
  const total = rv + ap + nwHoje;
  return { rv, ap, nw: nwHoje, nwAll: nw, total, min: total ? Math.max(1, Math.round((rv * 10 + ap * 12 + nwHoje * 25) / 60)) : 0 };
}

export async function render(v) {
  await buildBank();
  const st = S.st, M = await load('data/modules.json');
  const name = (S.me && S.me.name ? S.me.name.split(' ')[0] : '') || st.name || '';
  const hr = new Date().getHours(); const hi = hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';
  const H = hoje(); const isNew = !st.log.length && !totalTime();
  const sq = streak(); const tk = todayKey();
  const todayLog = st.log.filter(l => todayKey(new Date(l.t)) === tk);
  const cats = M.cats.filter(c => M.mods.some(m => m.cat === c.id));
  const catOf = id => M.cats.find(c => c.id === id) || { n: '' };
  // módulo da trilha: o último aberto (se não terminou) ou o próximo não concluído
  const lastMod = st.last && st.last.route && st.last.route.startsWith('teoria-') ? M.mods.find(m => 'teoria-' + m.id === st.last.route) : null;
  const nm = M.mods.find(m => prog(m.id) < 90) || M.mods[0];
  const cur = lastMod && prog(lastMod.id) < 96 ? lastMod : nm;

  // ---------- trilha ----------
  const secs = secsOf(cur); const p = prog(cur.id); const nRead = p >= 96 ? secs.length : Math.min(secs.length - 1, Math.floor(p / 100 * secs.length));
  const per = Math.max(2, Math.round(cur.min / secs.length));
  const a0 = Math.max(0, Math.min(nRead - 1, secs.length - 4)), vis = secs.slice(a0, a0 + 4);
  const tc = (k, t, i) => {
    const j = a0 + i, done = j < nRead, now = j === nRead;
    const tl = done ? `<span class="tile sm s-pr">${ic('check')}</span>` : now ? tile(cur.cat, 'sm') : `<span class="tile sm">${ic('book')}</span>`;
    return `<a class="tc ${done ? 'ok' : ''} ${now ? 'now' : ''}" href="#teoria-${cur.id}" data-sec="s-${k}"><span class="nd"></span>${tl}<div><b>${esc(t)}</b><span class="m"><span>Seção ${j + 1} de ${secs.length}</span><span>${ic('clock')} ${per} min</span></span></div>${now ? `<span class="btn p s">${ic('play')}${p ? 'Retomar' : 'Começar'}</span>` : `<span class="chev">${ic('chev')}</span>`}</a>`;
  };
  const restante = Math.max(0, Math.round(cur.min * (1 - nRead / secs.length)));
  const passos = [
    { t: 'Ler: ' + nm.t, d: `${catOf(nm.cat).n} · cerca de ${nm.min} min`, go: '#teoria-' + nm.id, tl: tile(nm.cat, 'sm'), ok: st.log.some(l => l.k === 'theory') },
    { t: 'Primeira sessão de flashcards', d: `${Math.min(20, st.settings.newPerDay)} cartões novos, uns 8 min`, go: '#flashcards-tudo', tl: `<span class="tile sm s-pr">${ic('cards')}</span>`, ok: st.log.some(l => l.k === 'card') },
    { t: 'Identificar estruturas nas peças', d: 'Fotos reais do laboratório com alfinetes', go: '#laboratorio', tl: `<span class="tile sm s-lab">${ic('lab')}</span>`, ok: st.log.some(l => l.k === 'lab') },
    { t: 'Explorar o Atlas 3D', d: 'Esqueleto, músculos, órgãos e o encéfalo com sulcos e cortes', go: '#atlas', tl: `<span class="tile sm s-neuroanatomia">${ic('cube')}</span>`, ok: st.log.some(l => l.k === '3d') }
  ];
  const iPasso = Math.max(0, passos.findIndex(x => !x.ok));
  const trilha = isNew ? `<div class="trailcard"><div class="in">
      <div class="thd"><div style="flex:1"><div class="ey">Primeiros passos</div><h2>Monte sua rotina de estudo em 4 passos</h2></div></div>
      <div class="trail">${passos.map((x, i) => `<a class="tc ${x.ok ? 'ok' : ''} ${i === iPasso ? 'now' : ''}" href="${x.go}"><span class="nd"></span>${x.tl}<div><b>${esc(x.t)}</b><span class="m"><span>${esc(x.d)}</span></span></div>${i === iPasso ? `<span class="btn p s">${ic('play')}Começar</span>` : `<span class="chev">${ic('chev')}</span>`}</a>`).join('')}</div>
      <div class="tfoot"><span>Cada passo leva poucos minutos e já alimenta o seu painel.</span></div></div></div>`
    : `<div class="trailcard"><div class="in">
      <div class="thd">${tile(cur.cat, 'lg')}<div style="flex:1;min-width:0"><div class="ey">${lastMod === cur ? 'Você parou aqui · ' + esc(fmtAgo(st.last.t)) : 'Próximo módulo'}</div><h2>${esc(cur.t)}</h2></div>${ring(p, 64, 6)}</div>
      <div class="trail">${vis.map(([k, t], i) => tc(k, t, i)).join('')}</div>
      <div class="tfoot"><span>${nRead} de ${secs.length} seções lidas${restante ? `, cerca de ${restante} min restantes` : ''}</span><span class="sp"></span><a href="#teoria-${cur.id}">Ver todas${ic('chev')}</a></div>
      ${cur.fix || cur.html ? `<div class="ttest">${ic('exam')}<div><b>Ao terminar a leitura, teste o módulo</b><span>Questões de fixação com gabarito comentado</span></div><a class="btn s" href="#teoria-${cur.id}" data-sec="s-fix">Testar módulo</a></div>` : ''}</div></div>`;

  // ---------- hoje ----------
  const exam = st.settings.exam; let examHTML = '';
  if (exam && exam.d) {
    const dias = Math.ceil((new Date(exam.d + 'T12:00:00') - new Date()) / 864e5);
    if (dias >= 0) examHTML = `<div class="examc">${ic('calendar')}<div style="flex:1"><b>${esc(exam.t || 'Prova')} ${dias === 0 ? 'é hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`}</b><span>${new Date(exam.d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}${H.total ? ` · revisar ${H.total} cartões por dia mantém tudo em dia` : ''}</span></div><button class="btn g s" id="exEdit" aria-label="Alterar data da prova">${ic('edit')}</button></div>`;
  }
  if (!examHTML) examHTML = `<button class="examc" id="exEdit" style="cursor:pointer;text-align:left;width:100%;font:inherit;color:inherit">${ic('calendar')}<div style="flex:1"><b>Quando é a sua próxima prova?</b><span>Marque a data para ver a contagem regressiva aqui.</span></div>${ic('plus')}</button>`;
  const w = H.total || 1;
  const plan = [
    { t: H.rv + H.ap ? `Revisar ${H.rv + H.ap} cartões pendentes` : `Aprender ${H.nw || st.settings.newPerDay} cartões novos`, done: todayLog.filter(l => l.k === 'card').length >= Math.min(20, Math.max(1, H.rv + H.ap)), go: '#flashcards-tudo' },
    { t: 'Ler: ' + cur.t, done: todayLog.some(l => l.k === 'theory' && l.id === cur.id), go: '#teoria-' + cur.id },
    { t: 'Identificar 5 estruturas no Laboratório', done: todayLog.filter(l => l.k === 'lab').length >= 5, go: '#laboratorio' },
    { t: 'Fazer um simulado curto', done: todayLog.some(l => l.k === 'quiz'), go: '#simulados' }
  ];
  const last7 = lastDays(7);
  const hojeHTML = `<div class="card pad hoje hojec">
    <div class="row"><b style="font-size:17px">Hoje</b><span class="sp"></span>${H.total ? `<span class="sm mut">cerca de ${H.min} min</span>` : ''}</div>
    ${H.total ? `<div class="big"><span class="num">${H.total}</span><div><b>cartões para hoje</b><span>${H.rv + H.ap ? 'Comece pelas revisões; os novos vêm depois.' : 'Novos de hoje, no limite que você definiu.'}</span></div></div>
    <div class="stackbar" aria-hidden="true">${H.rv ? `<i class="r" style="width:${100 * H.rv / w}%"></i>` : ''}${H.ap ? `<i class="a" style="width:${100 * H.ap / w}%"></i>` : ''}${H.nw ? `<i class="n" style="width:${100 * H.nw / w}%"></i>` : ''}</div>
    <div class="lgd"><span class="r">Revisar <b>${H.rv}</b></span><span class="a">Aprendendo <b>${H.ap}</b></span><span class="n">Novos <b>${H.nw}</b></span></div>
    <div class="acts"><a class="btn p" href="#flashcards-tudo">${ic('play')}Começar revisão</a><a class="btn" href="#flashcards">Escolher baralho</a></div>`
    : `<div class="big"><span class="num" style="color:var(--ok)">${ic('check')}</span><div><b>Cartões em dia</b><span>${H.nwAll ? `Você já fez os novos de hoje. Ainda há ${H.nwAll} cartões novos.` : 'Nada pendente.'}</span></div></div><a class="btn" href="#flashcards">Estudar mais</a>`}
    ${examHTML}
    <div><div class="row" style="margin-bottom:2px"><b>Plano de hoje</b><span class="sp"></span><span class="sm mut">${plan.filter(x => x.done).length} de ${plan.length}</span></div>
      <div class="plan2">${plan.map(x => `<a href="${x.go}" class="${x.done ? 'done' : ''}"><span class="ck ${x.done ? 'on' : ''}">${x.done ? ic('check') : ''}</span><span class="t">${esc(x.t)}</span><span class="go">${ic('chev')}</span></a>`).join('')}</div></div>
    <div class="week">${ic('flame')}<div><b class="sm">${sq ? `${sq} dia${sq > 1 ? 's' : ''} seguido${sq > 1 ? 's' : ''}` : 'Comece sua sequência hoje'}</b><div class="xs mut">Basta 1 minuto ou uma atividade por dia</div></div>
      <div class="wd" aria-label="Últimos 7 dias">${last7.map(d => `<span class="${st.days[d] ? 'on' : ''} ${d === tk ? 'hj' : ''}" title="${dayLabel(d)}: ${fmtMin(st.days[d] || 0)}">${DIAS[new Date(d + 'T12:00:00').getDay()]}</span>`).join('')}</div></div>
    ${isNew ? `<div class="firstc"><div class="note">${ic('info')}<span>${S.mode === 'conta' ? 'Seu progresso fica salvo na sua conta.' : 'Seu progresso fica salvo neste navegador. Em Configurações você pode copiar um backup.'}</span></div></div>` : ''}
  </div>`;

  // ---------- sistemas ----------
  const sysP = c => { const ms = M.mods.filter(m => m.cat === c.id); return { n: ms.length, p: Math.round(ms.reduce((a, m) => a + prog(m.id), 0) / ms.length) }; };
  const csort = [...cats].sort((a, b) => sysP(b).p - sysP(a).p || cats.indexOf(a) - cats.indexOf(b)).slice(0, 8);
  const sistemas = `<div class="card pad"><div class="row" style="margin-bottom:14px"><b style="font-size:17px">Seus sistemas</b><span class="sm mut">${cats.length} sistemas, ${M.mods.length} módulos</span><span class="sp"></span><a class="btn g s" href="#teoria">Ver todos${ic('chev')}</a></div>
    <div class="systiles">${csort.map(c => { const q = sysP(c); return `<a class="systile" href="#teoria" data-cat="${c.id}">${tile(c.id)}<b>${esc(c.n.replace(/^Sistema /, '').replace(/^\w/, x => x.toUpperCase()))}</b><span>${q.n} módulo${q.n > 1 ? 's' : ''}</span><span class="pb">${q.p ? `<span class="bar"><i style="width:${q.p}%"></i></span>${q.p}%` : 'Não iniciado'}</span></a>`; }).join('')}</div></div>`;
  const topics = accByTopic().slice(0, 5);
  const revisao = `<div class="card pad"><div class="row" style="margin-bottom:8px"><b style="font-size:17px">Precisa de revisão</b><span class="sp"></span><span class="sm mut">taxa de acerto</span></div>
    ${topics.length ? `<div class="list">${topics.map(t => `<div style="padding:9px 0"><div class="row sm"><span>${esc(t.n)}</span><span class="sp"></span><span class="num mut">${t.ok} de ${t.n_}</span><b class="num">${t.p}%</b></div><div class="bar thin ${t.p >= 70 ? 'ok' : 'ac'}" style="margin-top:6px"><i style="width:${t.p}%"></i></div></div>`).join('')}</div><a class="btn s" href="#simulados" style="margin-top:12px">${ic('target')}Treinar num simulado</a>`
    : `<div class="empty"><span class="et">${ic('target')}</span><b>Ainda sem dados</b><span class="sm">Os temas em que você mais erra aparecem aqui depois das primeiras respostas.</span><a class="btn p s" href="#simulados">Fazer um simulado curto</a></div>`}</div>`;

  // ---------- desempenho (só depois de começar) ----------
  const wk = weekStats(); const g = st.goals;
  const days = lastDays(14); const mx = Math.max(60, ...days.map(d => st.days[d] || 0));
  const qTrend = st.quizzes.slice(0, 10).reverse();
  const desempenho = isNew ? '' : `<div class="sec"><h2>Seu desempenho</h2><span class="sp"></span><span class="mut sm">Últimos 14 dias</span></div>
  <div class="grid g3">
    <div class="card pad"><div class="row"><b>Minutos por dia</b><span class="sp"></span><span class="mut sm num">${fmtMin(days.reduce((a, d) => a + (st.days[d] || 0), 0))}</span></div>
      <div class="bars" style="margin-top:12px">${days.map(d => { const s = st.days[d] || 0; return `<div class="b" title="${d}: ${fmtMin(s)}"><i class="${s ? '' : 'z'}" style="height:${Math.max(2, 100 * s / mx)}%"></i><span>${d === tk ? 'hoje' : dayLabel(d).slice(0, 1)}</span></div>`; }).join('')}</div></div>
    <div class="card pad"><div class="row"><b>Simulados</b><span class="sp"></span><span class="mut sm">${st.quizzes.length} feitos</span></div>
      ${qTrend.length ? `<div class="bars" style="margin-top:12px">${qTrend.map(q => `<div class="b" title="${esc(q.title || 'Simulado')}: ${q.score}%"><i style="height:${Math.max(3, q.score)}%;background:${q.score >= 70 ? 'var(--ok)' : q.score >= 50 ? 'var(--warn)' : 'var(--bad)'}"></i><span class="num">${q.score}</span></div>`).join('')}</div>` : `<div class="empty" style="margin-top:12px"><b>Nenhum simulado ainda</b><span class="sm">Faça um para ver sua evolução aqui.</span><a class="btn p s" href="#simulados">Criar simulado</a></div>`}</div>
    <div class="card pad"><div class="row" style="margin-bottom:6px"><b>Metas da semana</b><span class="sp"></span><a class="btn s g" href="#configuracoes">${ic('edit')}Editar</a></div>
      ${[['Tempo de estudo', Math.round(wk.sec / 60), g.min, 'min'], ['Cartões revisados', wk.cards, g.cards, 'cartões'], ['Simulados', wk.quiz, g.quiz, 'simulados']].map(([n, a, b, u]) => `<div style="padding:8px 0"><div class="row sm"><span>${n}</span><span class="sp"></span><span class="num"><b>${a}</b> <span class="mut">de ${b} ${u}</span></span></div><div class="bar thin ${a >= b ? 'ok' : ''}" style="margin-top:6px"><i style="width:${Math.min(100, pct(a, b))}%"></i></div></div>`).join('')}
      <div style="margin-top:12px"><b class="sm">Atividades recentes</b></div>
      <div class="list">${st.log.slice(0, 4).map(l => { const [i, k] = KIND[l.k] || ['info', l.k]; return `<div class="li"><span class="ic">${ic(i)}</span><div class="tx"><b>${esc(l.title || l.name || k)}</b><span>${esc(k)}${l.score !== undefined ? ` · ${l.score}%` : ''}${l.ok !== undefined ? (l.ok ? ' · acertou' : ' · errou') : ''}</span></div><span class="mut xs nowrap">${fmtAgo(l.t)}</span></div>`; }).join('')}</div></div>
  </div>`;

  // conta: convite para entrar (site fora do Claude) ou selo de sincronizado
  const G = `<svg class="gmark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;
  let skip = 0; try { skip = +localStorage.getItem('corpus-login-skip') || 0; } catch { }
  const convite = S.cloud && !S.uid && Date.now() - skip > 5 * 864e5 ? `<div class="loginc" role="region" aria-label="Entrar">
    <div class="lc-ic">${ic('sync')}</div>
    <div class="lc-tx"><b>Seu progresso em todos os aparelhos</b><span>Entre com o Google e continue no iPad, no computador ou no celular de onde parou. O que você já estudou aqui é mantido.</span></div>
    <div class="lc-act"><button class="gbtn" id="lcIn">${G}<span>Entrar com Google</span></button><button class="btn g s" id="lcNo">Agora não</button></div></div>` : '';
  const selo = S.cloud && S.uid ? `<button class="acct" id="acct" title="Conta e sincronização"><span class="av">${esc(((S.me && (S.me.name || S.me.email)) || '?').trim()[0].toUpperCase())}</span><span class="acc-t"><b>${esc((S.me && S.me.name ? S.me.name.split(' ')[0] : 'Conectado'))}</b><span>${ic('check')}Sincronizado</span></span></button>` : '';
  v.innerHTML = `<div class="head dhead"><div class="t"><h1>${hi}${name ? ', ' + esc(name) : ''}.</h1><p>${isNew ? 'Este painel se preenche com os seus próprios resultados à medida que você estuda.' : `${H.total ? `Você tem <b>${H.total}</b> cartões para hoje` : 'Seus cartões estão em dia'}${sq ? ` e está há <b>${sq} dia${sq > 1 ? 's' : ''}</b> seguidos estudando` : ''}.`}</p></div>
    <div class="dh-act">${selo}${isNew ? '' : `<a class="btn" id="vp" href="#progresso">${ic('chart')}Ver progresso</a>`}</div></div>
  ${convite}
  <div class="dgrid">${trilha}${hojeHTML}</div>
  <div class="dgrid" style="margin-top:20px">${sistemas}${revisao}</div>
  ${desempenho}`;

  const lcIn = v.querySelector('#lcIn'); if (lcIn) lcIn.onclick = async () => { lcIn.disabled = true; lcIn.querySelector('span').textContent = 'Abrindo o Google…'; try { const { signIn } = await import('../cloud.js'); await signIn(); } catch (e) { toast('Não foi possível entrar: ' + (e.code || e.message || e)); lcIn.disabled = false; lcIn.querySelector('span').textContent = 'Entrar com Google'; } };
  const lcNo = v.querySelector('#lcNo'); if (lcNo) lcNo.onclick = () => { try { localStorage.setItem('corpus-login-skip', Date.now()); } catch { } const c = v.querySelector('.loginc'); c.classList.add('out'); setTimeout(() => c.remove(), 220); toast('Dá para entrar depois em Configurações.'); };
  const acct = v.querySelector('#acct'); if (acct) acct.onclick = () => {
    const m = modal(`<div class="row"><span class="av lg">${esc(((S.me.name || S.me.email || '?').trim()[0]).toUpperCase())}</span><div style="flex:1;min-width:0"><b>${esc(S.me.name || 'Sua conta')}</b><div class="mut sm" style="overflow:hidden;text-overflow:ellipsis">${esc(S.me.email || '')}</div></div><button class="ibtn" data-close aria-label="Fechar">${ic('x')}</button></div>
      <p class="sm mut" style="margin:14px 0">Seu progresso é salvo na nuvem e mesclado com o deste aparelho ao abrir o site, ao voltar para a aba e a cada minuto.</p>
      <div class="row"><button class="btn g" id="acOut">Sair</button><span class="sp"></span><button class="btn p" id="acSy">${ic('sync')}Sincronizar agora</button></div>`);
    m.el.querySelector('#acSy').onclick = async () => { const { syncNow } = await import('../store.js'); await syncNow(); toast('Sincronizado.'); m.close(); };
    m.el.querySelector('#acOut').onclick = async () => { const { signOut } = await import('../cloud.js'); await signOut(); m.close(); toast('Você saiu. O progresso continua neste aparelho.'); };
  };
  // seção escolhida na trilha: o leitor rola até ela
  v.querySelectorAll('[data-sec]').forEach(a => a.addEventListener('click', () => sessionStorage.setItem('corpus-sec', a.dataset.sec)));
  v.querySelectorAll('[data-cat]').forEach(a => a.addEventListener('click', () => sessionStorage.setItem('corpus-cat', a.dataset.cat)));
  v.querySelector('#exEdit').onclick = () => {
    const ex = st.settings.exam || {};
    const m = modal(`<h2>Próxima prova</h2><p class="mut sm">A data aparece no Início com a contagem regressiva.</p><div class="grid" style="margin:14px 0">
      <label class="f">Qual prova<input class="in" id="ext" value="${esc(ex.t || 'Prova prática')}" maxlength="40"></label>
      <label class="f">Data<input class="in" type="date" id="exd" value="${esc(ex.d || '')}"></label></div>
      <div class="row">${ex.d ? '<button class="btn g" id="exdel">Remover data</button>' : ''}<span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="exs">Salvar</button></div>`);
    m.el.querySelector('#exs').onclick = () => { const d = m.el.querySelector('#exd').value; if (!d) return toast('Escolha a data'); S.st.settings.exam = { d, t: m.el.querySelector('#ext').value.trim() || 'Prova' }; save(); m.close(); render(v); };
    const del = m.el.querySelector('#exdel'); if (del) del.onclick = () => { delete S.st.settings.exam; save(); m.close(); render(v); };
  };
}
