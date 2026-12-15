// Simulados: criação personalizada, prova com cronômetro opcional, gabarito comentado e histórico.
import { $, $$, esc, ic, toast, fmtAgo } from '../core.js';
import { S, save, log, master, setLast } from '../store.js';
import { generate, SYSTEMS, REGIONS, TYPES } from '../quizgen.js';
import { qHTML, bindQ, isRight, isAnswered, answerText, correctText } from '../qview.js';

const PRESETS = [
  { t: 'Inervação do membro superior', d: '15 questões · médio', cfg: { n: 15, sys: ['muscular'], regs: ['ms'], types: ['mc', 'vf', 'assoc'], dif: 2, tema: 'inervacao' } },
  { t: 'Membro inferior completo', d: '20 questões · médio', cfg: { n: 20, sys: ['muscular', 'esqueletico'], regs: ['mi'], types: ['mc', 'vf', 'assoc'], dif: 2 } },
  { t: 'Neuroanatomia: funções e embriologia', d: '20 questões · médio', cfg: { n: 20, sys: ['nervoso'], regs: ['neuro'], types: ['mc', 'vf', 'clin', 'assoc'], dif: 2 } },
  { t: 'Prova prática de imagem (GU)', d: '15 fotos de peças reais', cfg: { n: 15, sys: ['urinario', 'genital-masc', 'genital-fem'], regs: ['gu'], types: ['img'], dif: 2 } },
  { t: 'Questões de prova · Gênito-urinário', d: '20 questões das provas T136/T137 e compilados', cfg: { n: 20, sys: ['urinario', 'genital-masc', 'genital-fem'], regs: ['gu'], types: ['clin'], dif: 2 } },
  { t: 'Cardiovascular, respiratório e digestório', d: '20 questões · médio', cfg: { n: 20, sys: ['cardiovascular', 'respiratorio', 'digestorio'], regs: ['visc'], types: ['mc', 'vf', 'clin'], dif: 2 } },
  { t: 'Endócrino, linfático e sentidos', d: '20 questões · médio', cfg: { n: 20, sys: ['endocrino', 'linfatico', 'sentidos'], regs: ['visc'], types: ['mc', 'vf', 'clin'], dif: 2 } },
  { t: 'Anatomia topográfica', d: '15 questões · limites e conteúdo', cfg: { n: 15, sys: ['topografica'], regs: ['topo'], types: ['mc'], dif: 2 } },
  { t: 'Prova prática (todas as estações)', d: '20 fotos de peças e pranchas, com os rótulos cobertos', cfg: { n: 20, sys: [], regs: ['gu', 'lab2', 'osteo', 'pratica', 'cadernos'], types: ['img'], dif: 2 } },
  { t: 'Revisão de vasos (fotos da turma)', d: '15 fotos de peças com as legendas cobertas', cfg: { n: 15, sys: ['cardiovascular'], regs: ['lab2'], types: ['img'], dif: 2 } },
  { t: 'Gincana de neuroanatomia', d: '15 questões da gincana, em texto', cfg: { n: 15, sys: ['nervoso'], regs: ['neuro'], types: ['clin'], dif: 2, tema: 'gincana' } },
  { t: 'Acidentes ósseos', d: '15 questões · difícil', cfg: { n: 15, sys: ['esqueletico'], regs: [], types: ['mc', 'clin'], dif: 3 } }
];

export async function render(v, arg) {
  if (arg && arg.startsWith('h')) { const q = S.st.quizzes.find(x => x.id === arg.slice(1)); if (q) return review(v, q); }
  return builder(v);
}

function builder(v) {
  const H = S.st.quizzes;
  v.innerHTML = `<div class="head"><div class="t"><h1>Simulados</h1><p>Monte avaliações por sistema, região e tipo de questão. Questões geradas do banco anatômico, questões clínicas comentadas e questões das provas do módulo gênito-urinário, sempre com gabarito comentado alternativa por alternativa.</p></div></div>
  <div class="grid g2" style="align-items:start">
  <div class="card pad"><h2 style="margin-bottom:14px">Simulado personalizado</h2><div class="grid">
    <label class="f">Sistemas<div class="chips" id="ss">${SYSTEMS.map(([k, n]) => `<button class="chip" data-v="${k}">${n}</button>`).join('')}</div><span class="xs mut">Nenhum marcado = todos.</span></label>
    <label class="f">Regiões<div class="chips" id="sr">${REGIONS.map(([k, n]) => `<button class="chip" data-v="${k}">${n}</button>`).join('')}</div></label>
    <label class="f">Tipos de questão<div class="chips" id="st">${TYPES.map(([k, n]) => `<button class="chip on" data-v="${k}">${n}</button>`).join('')}</div></label>
    <div class="grid g2"><label class="f">Número de questões<div class="seg" id="sn">${[10, 20, 30, 50].map((n, i) => `<button class="${i === 1 ? 'on' : ''}" data-v="${n}">${n}</button>`).join('')}</div></label>
    <label class="f">Dificuldade<div class="seg" id="sd">${[[1, 'Fácil'], [2, 'Médio'], [3, 'Difícil']].map(([n, l]) => `<button class="${n === 2 ? 'on' : ''}" data-v="${n}">${l}</button>`).join('')}</div></label></div>
    <label class="f">Cronômetro<div class="seg" id="sc">${[[0, 'Sem tempo'], [60, '1 min por questão'], [90, '1 min 30 por questão']].map(([n, l], i) => `<button class="${i === 0 ? 'on' : ''}" data-v="${n}">${l}</button>`).join('')}</div></label>
    <label class="f">Correção<div class="seg" id="sm"><button class="on" data-v="fim">No final (modo prova)</button><button data-v="ja">A cada questão (estudo)</button></div></label>
    <button class="btn p lg" id="go">${ic('play')}Gerar simulado</button>
  </div></div>
  <div class="simsug"><div class="card pad"><h2 style="margin-bottom:10px">Sugestões rápidas</h2><div class="list">${PRESETS.map((p, i) => `<button class="li" data-p="${i}" style="border-left:0;border-right:0;border-top:0;background:none;text-align:left;width:100%"><span class="ic">${ic('exam')}</span><div class="tx"><b>${esc(p.t)}</b><span>${esc(p.d)}</span></div>${ic('arrowr')}</button>`).join('')}</div></div>
  <div class="card pad" style="margin-top:16px"><h2 style="margin-bottom:10px">Histórico</h2>${H.length ? `<div class="list">${H.slice(0, 12).map(q => `<a class="li" href="#simulados-h${q.id}" style="text-decoration:none;color:inherit"><span class="ic" style="color:${q.score >= 70 ? 'var(--ok)' : q.score >= 50 ? 'var(--warn)' : 'var(--bad)'}"><b class="num">${q.score}</b></span><div class="tx"><b>${esc(q.title)}</b><span>${q.n} questões · ${Math.round(q.dur / 60)} min · ${fmtAgo(q.t)}</span></div>${ic('arrowr')}</a>`).join('')}</div>` : '<div class="empty">Nenhum simulado feito ainda.</div>'}</div></div></div>`;
  $$('#ss .chip,#sr .chip,#st .chip', v).forEach(b => b.onclick = () => b.classList.toggle('on'));
  ['sn', 'sd', 'sc', 'sm'].forEach(id => $$('#' + id + ' button', v).forEach(b => b.onclick = () => $$('#' + id + ' button', v).forEach(x => x.classList.toggle('on', x === b))));
  const sel = id => $$('#' + id + ' .chip.on', v).map(b => b.dataset.v); const one = id => $('#' + id + ' .on', v).dataset.v;
  $('#go', v).onclick = () => start(v, { n: +one('sn'), sys: sel('ss'), regs: sel('sr'), types: sel('st'), dif: +one('sd') }, +one('sc'), one('sm'), 'Simulado personalizado');
  $$('[data-p]', v).forEach(b => b.onclick = () => { const p = PRESETS[+b.dataset.p]; start(v, p.cfg, 0, 'fim', p.t); });
}

async function start(v, cfg, perQ, mode, title) {
  v.innerHTML = '<div class="empty"><span class="spin"></span><p>Montando o simulado…</p></div>';
  const qs = await generate(cfg);
  if (!qs.length) { toast('Não há questões para essa combinação'); return builder(v); }
  setLast('simulados', title, `${qs.length} questões`);
  const ans = {}; let i = 0, t0 = Date.now(), limit = perQ ? perQ * qs.length : 0, timer = null; const checked = {};
  const finish = () => {
    clearInterval(timer);
    const items = qs.map((q, j) => ({ qid: q.id, ok: isRight(q, ans[j]), tema: q.tema, sys: q.sys, reg: q.reg, q: q.q.slice(0, 200), ans: answerText(q, ans[j]), cor: correctText(q) }));
    const ok = items.filter(x => x.ok).length; const score = Math.round(100 * ok / qs.length);
    const rec = { id: Date.now().toString(36), t: Date.now(), title, n: qs.length, ok, score, dur: Math.round((Date.now() - t0) / 1000), cfg, items, qs, ans: qs.map((_, j) => ans[j] === undefined ? null : ans[j]) };
    S.st.quizzes.unshift(rec); if (S.st.quizzes.length > 40) S.st.quizzes.length = 40;
    qs.forEach((q, j) => { if (q.id.startsWith('g:m:')) master(q.id.split(':')[2], items[j].ok, { src: 'quiz' }); });
    S.st.quizzes.forEach((x, k) => { if (k >= 4) delete x.qs, delete x.ans; if (k >= 12) x.items = x.items.map(({ tema, sys, reg, ok }) => ({ tema, sys, reg, ok })); }); // limite de tamanho do documento
    log('quiz', { title, score, n: qs.length }); save();
    location.hash = 'simulados-h' + rec.id;
  };
  const paint = () => {
    const q = qs[i]; const rev = mode === 'ja' && checked[i];
    const left = limit ? Math.max(0, limit - Math.round((Date.now() - t0) / 1000)) : 0;
    v.innerHTML = `<div class="qwrap"><div class="qhead"><b>${esc(title)}</b><span class="sp"></span>${limit ? `<span class="timer" id="tm">${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</span>` : ''}<span class="tag">${i + 1} / ${qs.length}</span><button class="btn s" id="end">Finalizar</button></div>
    <div class="qnav">${qs.map((_, j) => `<button class="${j === i ? 'on' : ''} ${mode === 'ja' && checked[j] ? (isRight(qs[j], ans[j]) ? 'ok' : 'bad') : isAnswered(qs[j], ans[j]) ? 'a' : ''}" data-j="${j}">${j + 1}</button>`).join('')}</div>
    <div class="card pad" id="qb"><div class="row xs mut" style="margin-bottom:10px"><span class="tag">${esc({ mc: 'Múltipla escolha', vf: 'Verdadeiro ou falso', assoc: 'Associação' }[q.tipo] || 'Questão')}</span>${q.dif ? `<span class="tag">${['', 'Fácil', 'Médio', 'Difícil'][q.dif]}</span>` : ''}</div>${qHTML(q, ans[i], rev)}</div>
    <div class="row"><button class="btn" id="prev" ${i ? '' : 'disabled'}>${ic('arrowl')}Anterior</button><span class="sp"></span>${mode === 'ja' && !checked[i] ? `<button class="btn" id="chk" ${isAnswered(q, ans[i]) ? '' : 'disabled'}>Corrigir</button>` : ''}<button class="btn p" id="next">${i < qs.length - 1 ? 'Próxima' : 'Finalizar'}${ic('arrowr')}</button></div></div>`;
    if (!rev) bindQ($('#qb', v), q, () => ans[i], a => { ans[i] = a; paint(); });
    $$('[data-j]', v).forEach(b => b.onclick = () => { i = +b.dataset.j; paint(); });
    $('#prev', v).onclick = () => { i--; paint(); };
    $('#next', v).onclick = () => { if (i < qs.length - 1) { i++; paint(); } else confirmEnd(); };
    $('#end', v).onclick = confirmEnd;
    const c = $('#chk', v); if (c) c.onclick = () => { checked[i] = true; paint(); };
  };
  const confirmEnd = async () => {
    const miss = qs.filter((q, j) => !isAnswered(q, ans[j])).length;
    if (!miss) return finish();
    const { modal } = await import('../core.js');
    const m = modal(`<h2>Finalizar simulado?</h2><p class="mut">${miss} questão${miss > 1 ? 'ões' : ''} sem resposta conta${miss > 1 ? 'm' : ''} como erro.</p><div class="row"><span class="sp"></span><button class="btn" data-close>Continuar respondendo</button><button class="btn p" id="ok">Finalizar</button></div>`);
    m.el.querySelector('#ok').onclick = () => { m.close(); finish(); };
  };
  if (limit) timer = setInterval(() => { const left = limit - Math.round((Date.now() - t0) / 1000); const tm = $('#tm', v); if (tm) { tm.textContent = `${Math.floor(Math.max(0, left) / 60)}:${String(Math.max(0, left) % 60).padStart(2, '0')}`; tm.classList.toggle('low', left < 60); } if (left <= 0) finish(); }, 1000);
  paint();
  return () => clearInterval(timer);
}

function review(v, q) {
  const temas = {}; for (const it of q.items) { const k = it.tema || 'geral'; (temas[k] ||= [0, 0]); temas[k][1]++; if (it.ok) temas[k][0]++; }
  const TN = { inervacao: 'Inervação', origem: 'Origem', insercao: 'Inserção', funcao: 'Função', acidentes: 'Acidentes ósseos', embriologia: 'Embriologia', identificacao: 'Identificação em imagem', clinica: 'Clínica / prova', relacoes: 'Relações' };
  v.innerHTML = `<div class="head"><div class="t"><a href="#simulados" class="btn g s" style="margin-left:-10px">${ic('arrowl')}Simulados</a><h1 style="margin-top:6px">${esc(q.title)}</h1><p>${new Date(q.t).toLocaleString('pt-BR')} · ${q.n} questões · ${Math.floor(q.dur / 60)} min ${q.dur % 60} s</p></div>
  <div class="row"><button class="btn" id="redo">${ic('reset')}Novo simulado igual</button><button class="btn" id="ai">${ic('sparkle')}Explicar meus erros</button></div></div>
  <div class="card pad score" style="margin-bottom:16px"><div class="ring" style="--p:${q.score}" data-v="${q.score}%"></div><div style="flex:1;min-width:220px"><b>${q.ok} acertos de ${q.n}</b><div class="grid" style="gap:8px;margin-top:10px">${Object.entries(temas).map(([k, [a, b]]) => `<div><div class="row sm"><span>${esc(TN[k] || k)}</span><span class="sp"></span><span class="num mut">${a}/${b}</span></div><div class="bar ${a / b >= .7 ? 'ok' : 'ac'}" style="margin-top:4px"><i style="width:${Math.round(100 * a / b)}%"></i></div></div>`).join('')}</div></div></div>
  <div class="sec"><h2>Gabarito comentado</h2></div>
  <div class="grid">${q.qs ? q.qs.map((x, j) => `<div class="card pad"><div class="row xs mut" style="margin-bottom:8px"><span class="tag ${q.items[j].ok ? 'ok' : 'bad'}">Questão ${j + 1} · ${q.items[j].ok ? 'certa' : 'errada'}</span></div>${qHTML(x, q.ans[j] === null ? undefined : q.ans[j], true)}</div>`).join('') : q.items.map((it, j) => `<div class="card pad"><span class="tag ${it.ok ? 'ok' : 'bad'}">Questão ${j + 1}</span><p style="margin-top:8px">${esc(it.q)}</p><p class="sm">Sua resposta: ${esc(it.ans || '—')}<br>Correta: <b>${esc(it.cor)}</b></p></div>`).join('')}</div>`;
  $('#redo', v).onclick = () => start(v, q.cfg, 0, 'fim', q.title);
  $('#ai', v).onclick = async () => { const { openAI } = await import('../ai.js'); const wrong = q.items.filter(x => !x.ok).slice(0, 8).map(x => `Questão: ${x.q}\nMarcada: ${x.ans || '—'}\nCorreta: ${x.cor}`).join('\n\n'); openAI(wrong ? `Explique o raciocínio correto destas questões que errei e o que devo revisar:\n\n${wrong}` : 'Acertei todas as questões deste simulado. O que devo estudar a seguir?'); };
}
