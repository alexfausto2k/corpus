// Simulados: criação personalizada, prova com cronômetro opcional, gabarito comentado e histórico.
import { $, $$, esc, toast, fmtAgo, abas } from '../core.js';
import { frase } from '../frase.js';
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

let parar = null; // para o relógio e devolve o menu, seja qual for a tela que começou o simulado
export async function render(v, arg) { tela(v, arg); return () => { parar && parar(); parar = null; }; }
function tela(v, arg) {
  if (arg && arg.startsWith('h')) { const q = S.st.quizzes.find(x => x.id === arg.slice(1)); if (q) return review(v, q); }
  return builder(v);
}

const cfg = { n: 20, s: [], r: [], t: [], dif: 2, tempo: 0, modo: 'fim' };
function builder(v, tudo) {
  const H = S.st.quizzes; const low = L => L.map(([k, n]) => [k, n.charAt(0).toLowerCase() + n.slice(1)]);
  v.innerHTML = `<h1>Praticar</h1>${abas('simulados')}<div class="sim"><section id="fr"></section><aside><h2>Prontos</h2>${(tudo ? PRESETS : PRESETS.slice(0, 5)).map((p, i) => `<button class="lin" data-p="${i}"><b>${esc(p.t)}</b><span class="num">${p.cfg.n}</span></button>`).join('')}${tudo ? '' : `<button class="btn g s" id="mais">Ver os ${PRESETS.length}</button>`}
    ${H.length ? `<h2 style="margin-top:40px">Feitos</h2>${H.slice(0, 6).map(q => `<a class="lin" href="#simulados-h${q.id}"><b>${esc(q.title)}</b><span class="num">${q.ok} de ${q.n}</span></a>`).join('')}` : ''}</aside></div>`;
  const paint = () => {
    frase($('#fr', v), ['Quero ', { k: 'n', ops: [10, 20, 30, 50].map(n => [n, `${n} questões`]) }, ' de ', { k: 's', multi: true, vazio: 'todos os sistemas', ops: SYSTEMS.map(([k, n]) => [k, k === 'sentidos' || k === 'topografica' ? n.toLowerCase() : 'sistema ' + n.toLowerCase()]) }, ' e ', { k: 'r', multi: true, vazio: 'todas as regiões', nome: 'regiões', ops: low(REGIONS) }, ', em ', { k: 't', multi: true, vazio: 'todos os formatos', nome: 'formatos', ops: low(TYPES) }, ', nível ', { k: 'dif', ops: [[1, 'fácil'], [2, 'médio'], [3, 'difícil']] }, ', ', { k: 'tempo', ops: [[0, 'sem tempo'], [60, '1 minuto por questão'], [90, '1 minuto e meio por questão']] }, ', com gabarito ', { k: 'modo', ops: [['fim', 'no final'], ['ja', 'a cada questão']] }, '.'], cfg, paint);
    $('#fr', v).insertAdjacentHTML('beforeend', '<button class="btn p lg" id="go">Começar simulado</button>');
    $('#go', v).onclick = async () => { await start(v, { n: cfg.n, sys: cfg.s, regs: cfg.r, types: cfg.t.length ? cfg.t : TYPES.map(t => t[0]), dif: cfg.dif }, cfg.tempo, cfg.modo, 'Simulado personalizado'); };
  };
  paint(); const m = $('#mais', v); if (m) m.onclick = () => builder(v, true);
  $$('aside [data-p]', v).forEach(b => b.onclick = async () => { const p = PRESETS[+b.dataset.p]; await start(v, p.cfg, 0, 'fim', p.t); });
}

async function start(v, cfg, perQ, mode, title) {
  parar && parar(); let fora = false; parar = () => { fora = true; };
  v.innerHTML = '<p class="mut" style="margin-top:20vh;text-align:center">Montando o simulado…</p>'; document.body.classList.add('quiz');
  const qs = await generate(cfg); if (fora) return;
  if (!qs.length) { toast('Não há questões para essa combinação'); document.body.classList.remove('quiz'); return builder(v); }
  setLast('simulados', title, `${qs.length} questões`);
  const ans = {}; let i = 0, t0 = Date.now(), limit = perQ ? perQ * qs.length : 0, timer = null, jan = null; const checked = {};
  parar = () => { clearInterval(timer); jan && jan.close(); document.body.classList.remove('quiz'); };
  let acabou = false;
  const finish = () => {
    if (acabou) return; acabou = true; parar();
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
    const dig = `${i + 1} de ${qs.length}`;
    v.innerHTML = `<div class="qwrap"><div class="qhead"><span class="num">${dig}</span>${limit ? `<span class="rel num" id="tm">${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</span>` : ''}<span class="sp"></span><button class="btn g s" id="end">Finalizar</button></div><i class="prg" style="width:${100 * i / qs.length}%"></i>
    <div id="qb">${qHTML(q, ans[i], rev)}</div>
    <div class="qpe"><button class="btn g" id="prev" ${i ? '' : 'disabled'}>Anterior</button><span class="sp"></span>${mode === 'ja' && !checked[i] ? `<button class="btn" id="chk" ${isAnswered(q, ans[i]) ? '' : 'disabled'}>Corrigir</button>` : ''}<button class="btn p" id="next">${i < qs.length - 1 ? 'Próxima' : 'Finalizar'}</button></div>
    <div class="qnav" aria-label="Ir para a questão">${qs.map((_, j) => `<button aria-label="Questão ${j + 1}" class="${j === i ? 'on' : ''} ${mode === 'ja' && checked[j] ? (isRight(qs[j], ans[j]) ? 'ok' : 'bad') : isAnswered(qs[j], ans[j]) ? 'a' : ''}" data-j="${j}">${j + 1}</button>`).join('')}</div></div>`;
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
    const m = jan = modal(`<h2>Finalizar simulado?</h2><p class="mut">${miss > 1 ? `${miss} questões sem resposta contam` : '1 questão sem resposta conta'} como erro.</p><div class="row"><button class="btn g" id="sai">Sair sem salvar</button><span class="sp"></span><button class="btn" data-close>Continuar</button><button class="btn p" id="ok">Finalizar</button></div>`);
    m.el.querySelector('#sai').onclick = () => { acabou = true; parar(); builder(v); };
    m.el.querySelector('#ok').onclick = () => { m.close(); finish(); };
  };
  if (limit) timer = setInterval(() => { const left = limit - Math.round((Date.now() - t0) / 1000); const tm = $('#tm', v); if (tm) { tm.textContent = `${Math.floor(Math.max(0, left) / 60)}:${String(Math.max(0, left) % 60).padStart(2, '0')}`; tm.classList.toggle('low', left < 60); } if (left <= 0) finish(); }, 1000);
  paint();
}

function review(v, q) {
  const temas = {}; for (const it of q.items) { const k = it.tema || 'geral'; (temas[k] ||= [0, 0]); temas[k][1]++; if (it.ok) temas[k][0]++; }
  const TN = { inervacao: 'Inervação', origem: 'Origem', insercao: 'Inserção', funcao: 'Função', acidentes: 'Acidentes ósseos', embriologia: 'Embriologia', identificacao: 'Identificação em imagem', clinica: 'Clínica / prova', relacoes: 'Relações', irrigacao: 'Irrigação', morfologia: 'Morfologia', gincana: 'Gincana', topografia: 'Topografia', localizacao: 'Localização', drenagem: 'Drenagem', geral: 'Geral' };
  v.innerHTML = `<a class="volta" href="#simulados">Simulados</a><h1>${q.ok} de ${q.n}</h1><p class="mut" style="margin:10px 0 24px">${esc(q.title)}, ${new Date(q.t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}, ${Math.max(1, Math.round(q.dur / 60))} min</p>
  <div class="row"><button class="btn p" id="redo">Fazer outro igual</button><button class="btn g" id="ai" data-ai>Explicar meus erros</button></div>
  <div class="temas-r">${Object.entries(temas).map(([k, [a, b]]) => `<div class="lin"><b>${esc(TN[k] || k.replace(/^./, x => x.toUpperCase()))}</b><span class="num">${a} de ${b}</span></div>`).join('')}</div>
  <h2 style="margin:48px 0 8px">Gabarito comentado</h2>
  <div class="gabq">${q.qs ? q.qs.map((x, j) => `<article><p class="${q.items[j].ok ? 'ok' : 'bad'}">Questão ${j + 1}, ${q.items[j].ok ? 'certa' : 'errada'}</p>${qHTML(x, q.ans[j] === null ? undefined : q.ans[j], true)}</article>`).join('') : q.items.map((it, j) => `<article><p class="${it.ok ? 'ok' : 'bad'}">Questão ${j + 1}, ${it.ok ? 'certa' : 'errada'}</p><p>${esc(it.q || '')}</p><p class="sm">Sua resposta: ${esc(it.ans || 'em branco')}<br>Correta: <b>${esc(it.cor || '')}</b></p></article>`).join('')}</div>`;
  $('#redo', v).onclick = () => start(v, q.cfg, 0, 'fim', q.title);
  $('#ai', v).onclick = async () => { const { openAI } = await import('../ai.js'); const wrong = q.items.filter(x => !x.ok).slice(0, 8).map(x => `Questão: ${x.q}\nMarcada: ${x.ans || '—'}\nCorreta: ${x.cor}`).join('\n\n'); openAI(wrong ? `Explique o raciocínio correto destas questões que errei e o que devo revisar:\n\n${wrong}` : 'Acertei todas as questões deste simulado. O que devo estudar a seguir?'); };
}
