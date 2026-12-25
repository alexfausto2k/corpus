// Simulados: criação personalizada, prova com cronômetro opcional, gabarito comentado e histórico.
import { $, $$, esc, toast, abas, modal, shuffle } from '../core.js';
import { frase } from '../frase.js';
import { S, save, log, master, setLast } from '../store.js';
import { generate, SYSTEMS, REGIONS, TYPES } from '../quizgen.js';
import { qHTML, bindQ, isRight, isAnswered, answerText, correctText } from '../qview.js';
import { andamento, relogio, mmss } from '../andamento.js';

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

const GUARDA = andamento('simulado');
let parar = null; // desfaz a tela atual: relógio, teclado e caixas abertas
export async function render(v, arg) { tela(v, arg); return () => { parar && parar(); parar = null; }; }
function tela(v, arg) {
  if (arg && arg.startsWith('h')) { const q = S.st.quizzes.find(x => x.id === arg.slice(1)); if (q) return review(v, q); }
  if (arg === 'agora') { const g = GUARDA.le(); if (g && g.qs && g.qs.length) return prova(v, g); history.replaceState(null, '', '#simulados'); }
  return builder(v);
}
const respondidas = g => g.qs.filter((q, j) => isAnswered(q, g.ans[j] ?? undefined)).length;

const cfg = { n: 20, s: [], r: [], t: [], dif: 2, tempo: 0, modo: 'fim' };
function builder(v, tudo) {
  const H = S.st.quizzes, g = GUARDA.le(); const low = L => L.map(([k, n]) => [k, n.charAt(0).toLowerCase() + n.slice(1)]);
  v.innerHTML = `<h1>Praticar</h1>${abas('simulados')}${g ? `<div class="cont"><a class="lin" href="#simulados-agora"><b>Continuar ${esc(g.title.charAt(0).toLowerCase() + g.title.slice(1))}</b><span class="num">${respondidas(g)} de ${g.qs.length}</span></a><button class="btn g s" id="larga">Descartar</button></div>` : ''}<div class="sim"><section id="fr"></section><aside><h2>Prontos</h2>${(tudo ? PRESETS : PRESETS.slice(0, 5)).map((p, i) => `<button class="lin" data-p="${i}"><b>${esc(p.t)}</b><span class="num">${p.cfg.n}</span></button>`).join('')}${tudo ? '' : `<button class="btn g s" id="mais">Ver os ${PRESETS.length}</button>`}
    ${H.length ? `<h2 style="margin-top:40px">Feitos</h2>${H.slice(0, 6).map(q => `<a class="lin" href="#simulados-h${q.id}"><b>${esc(q.title)}</b><span class="num">${q.ok} de ${q.n}</span></a>`).join('')}` : ''}</aside></div>`;
  const paint = () => {
    frase($('#fr', v), ['Quero ', { k: 'n', ops: [10, 20, 30, 50].map(n => [n, `${n} questões`]) }, ' de ', { k: 's', multi: true, vazio: 'todos os sistemas', ops: SYSTEMS.map(([k, n]) => [k, k === 'sentidos' || k === 'topografica' ? n.toLowerCase() : 'sistema ' + n.toLowerCase()]) }, ' e ', { k: 'r', multi: true, vazio: 'todas as regiões', nome: 'regiões', ops: low(REGIONS) }, ', em ', { k: 't', multi: true, vazio: 'todos os formatos', nome: 'formatos', ops: low(TYPES) }, ', nível ', { k: 'dif', ops: [[1, 'fácil'], [2, 'médio'], [3, 'difícil']] }, ', ', { k: 'tempo', ops: [[0, 'sem tempo'], [60, '1 minuto por questão'], [90, '1 minuto e meio por questão']] }, ', com gabarito ', { k: 'modo', ops: [['fim', 'no final'], ['ja', 'a cada questão']] }, '.'], cfg, paint);
    $('#fr', v).insertAdjacentHTML('beforeend', '<button class="btn p lg" id="go">Começar simulado</button>');
    $('#go', v).onclick = () => start(v, { n: cfg.n, sys: cfg.s, regs: cfg.r, types: cfg.t.length ? cfg.t : TYPES.map(t => t[0]), dif: cfg.dif }, cfg.tempo, cfg.modo, 'Simulado personalizado');
  };
  paint(); const m = $('#mais', v); if (m) m.onclick = () => builder(v, true);
  const lg = $('#larga', v); if (lg) lg.onclick = () => { GUARDA.apaga(); lg.parentElement.remove(); };
  $$('aside [data-p]', v).forEach(b => b.onclick = () => { const p = PRESETS[+b.dataset.p]; start(v, p.cfg, 0, 'fim', p.t); });
}

// Monta (ou recebe prontas) as questões, guarda no aparelho e abre a prova na rota própria: recarregar volta à mesma questão.
async function start(v, cfg, perQ, mode, title, prontas) {
  const velho = GUARDA.le(), n = velho ? respondidas(velho) : 0;
  if (n >= 3 && !await new Promise(ok => { let r = false; const m = modal(`<h2>Trocar de simulado?</h2><p class="mut">“${esc(velho.title)}” está com ${n} de ${velho.qs.length} respondidas e será descartado.</p><div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="ok">Começar outro</button></div>`, { onClose: () => ok(r) }); m.el.querySelector('#ok').onclick = () => { r = true; m.close(); }; })) return;
  parar && parar(); let fora = false; parar = () => { fora = true; document.body.classList.remove('quiz'); };
  let qs = prontas;
  if (!qs) {
    v.innerHTML = '<p class="mut" style="margin-top:20vh;text-align:center">Montando o simulado…</p>'; document.body.classList.add('quiz');
    try { qs = await generate(cfg); } catch (e) { console.error(e); if (fora) return; toast('Não foi possível montar o simulado. Verifique a conexão.'); document.body.classList.remove('quiz'); return builder(v); } if (fora) return;
    if (!qs.length) { toast('Não há questões para essa combinação'); document.body.classList.remove('quiz'); return builder(v); }
    if (qs.length < cfg.n) toast(qs.length === 1 ? 'Só há 1 questão para essa escolha' : `Só há ${qs.length} questões para essa escolha`);
  }
  GUARDA.grava({ title, cfg, mode, qs, ans: [], checked: {}, i: 0, gasto: 0, limit: perQ ? perQ * qs.length : 0 });
  setLast('simulados-agora', title, `${qs.length} questões`); location.hash = 'simulados-agora';
}

function prova(v, g) {
  const { qs, mode, title } = g, ans = qs.map((_, j) => g.ans[j] ?? undefined), checked = g.checked || {}; let i = Math.min(g.i || 0, qs.length - 1), gasto = g.gasto || 0, limit = g.limit || 0, jan = null, acabou = false, avisou = false, n = 0;
  document.body.classList.add('quiz');
  const guarda = () => { if (!acabou) GUARDA.grava({ title, cfg: g.cfg, mode, qs, ans: ans.map(a => a ?? null), checked, i, gasto, limit }); };
  const falta = () => limit - gasto;
  const pausa = relogio(d => {
    if (jan || acabou) return; gasto += d; if (++n % 20 === 0) guarda(); if (!limit) return;
    const tm = $('#tm', v); if (tm) { const t = mmss(falta()); if (tm.textContent !== t) tm.textContent = t; tm.classList.toggle('low', falta() < 60); }
    if (!avisou && falta() < 60 && limit > 120) { avisou = true; toast('Falta 1 minuto'); }
    if (falta() <= 0) fimTempo();
  });
  parar = () => { guarda(); acabou = true; pausa(); document.removeEventListener('keydown', tecla); removeEventListener('pagehide', guarda); document.removeEventListener('visibilitychange', guarda); const j = jan; jan = null; j && j.close(); document.body.classList.remove('quiz'); };
  addEventListener('pagehide', guarda); document.addEventListener('visibilitychange', guarda);
  const caixa = html => { const m = modal(html, { onClose: () => { if (jan === m) jan = null; } }); return jan = m; };
  const finish = () => {
    if (acabou) return; parar(); GUARDA.apaga();
    const items = qs.map((q, j) => ({ qid: q.id, ok: isRight(q, ans[j]), tema: q.tema, sys: q.sys, reg: q.reg, q: q.q.slice(0, 200), ans: answerText(q, ans[j]), cor: correctText(q) }));
    const ok = items.filter(x => x.ok).length; const score = Math.round(100 * ok / qs.length);
    const rec = { id: Date.now().toString(36), t: Date.now(), title, n: qs.length, ok, score, dur: Math.round(gasto), cfg: g.cfg, items, qs, ans: qs.map((_, j) => ans[j] === undefined ? null : ans[j]) };
    S.st.quizzes.unshift(rec); if (S.st.quizzes.length > 40) S.st.quizzes.length = 40;
    qs.forEach((q, j) => { if (q.id.startsWith('g:m:')) master(q.id.split(':')[2], items[j].ok, { src: 'quiz' }); });
    S.st.quizzes.forEach((x, k) => { if (k >= 4) delete x.qs, delete x.ans; if (k >= 12) x.items = x.items.map(({ tema, sys, reg, ok }) => ({ tema, sys, reg, ok })); }); // limite de tamanho do documento
    log('quiz', { title, score, n: qs.length }); if (S.st.last && S.st.last.route === 'simulados-agora') S.st.last.route = 'simulados'; save();
    location.replace('#simulados-h' + rec.id);
  };
  const classe = j => `${j === i ? 'on' : ''} ${mode === 'ja' && checked[j] ? (isRight(qs[j], ans[j]) ? 'ok' : 'bad') : isAnswered(qs[j], ans[j]) ? 'a' : ''}`;
  const corrige = () => mode === 'ja' && !checked[i]; // gabarito a cada questão: o botão principal é Corrigir até corrigir
  const vai = j => { if (j < 0 || j >= qs.length) return; i = j; guarda(); paint(); scrollTo(0, 0); };
  const segue = () => { if (corrige() && isAnswered(qs[i], ans[i])) { checked[i] = true; guarda(); paint(); } else if (i < qs.length - 1) vai(i + 1); else confirmEnd(); };
  // marcar não redesenha a questão: a foto não pisca e o foco fica onde estava
  const marca = a => {
    ans[i] = a; guarda();
    $$('#qb .opt', v).forEach(b => { const on = b.dataset.v !== undefined ? a === (b.dataset.v === 'true') : a === +b.dataset.i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $(`.qnav [data-j="${i}"]`, v).className = classe(i); rotulo();
  };
  const rotulo = () => { const b = $('#next', v), r = isAnswered(qs[i], ans[i]); b.textContent = corrige() && r ? 'Corrigir' : i === qs.length - 1 ? 'Finalizar' : r || !corrige() ? 'Próxima' : 'Pular'; b.classList.toggle('p', r || !corrige()); };
  const paint = () => {
    const q = qs[i]; const rev = mode === 'ja' && checked[i];
    v.innerHTML = `<div class="qwrap"><div class="qhead"><span class="num">${i + 1} de ${qs.length}</span>${limit ? `<span class="rel num ${falta() < 60 ? 'low' : ''}" id="tm" role="timer">${mmss(falta())}</span>` : ''}<span class="sp"></span><button class="btn g s" id="end">Encerrar</button></div><i class="prg" style="width:${100 * i / qs.length}%"></i>
    <div id="qb">${qHTML(q, ans[i], rev)}</div>
    <div class="qpe"><button class="btn g" id="prev" ${i ? '' : 'disabled'}>Anterior</button><span class="sp"></span><button class="btn p" id="next"></button></div>
    <div class="qnav" aria-label="Ir para a questão">${qs.map((_, j) => `<button aria-label="Questão ${j + 1}" class="${classe(j)}" data-j="${j}">${j + 1}</button>`).join('')}</div></div>`;
    rotulo(); if (!rev) bindQ($('#qb', v), q, () => ans[i], marca);
    foto($('#qb', v), q);
    $$('[data-j]', v).forEach(b => b.onclick = () => vai(+b.dataset.j));
    $('#prev', v).onclick = () => vai(i - 1); $('#next', v).onclick = segue; $('#end', v).onclick = confirmEnd;
    const p = qs[i + 1]; if (p && p.img) new Image().src = p.img; // a próxima foto já fica pronta
  };
  // teclado: 1 a 5 (ou letra) marca, setas mudam de questão, Enter corrige ou avança
  const tecla = e => {
    if (jan || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal,.zoomf') || document.body.classList.contains('travado') || e.target.closest?.('input,select,textarea')) return;
    const q = qs[i], k = e.key.toLowerCase();
    if (e.key === 'ArrowRight') return vai(i + 1); if (e.key === 'ArrowLeft') return vai(i - 1);
    if (e.key === 'Enter') { const b = e.target.closest?.('button,a'); if (b && !b.matches('.opt')) return; e.preventDefault(); if (isAnswered(q, ans[i]) || checked[i]) segue(); return; }
    if (q.tipo === 'assoc' || (mode === 'ja' && checked[i])) return;
    const o = q.tipo === 'vf' ? { 1: 0, 2: 1, v: 0, f: 1 }[k] : /^[1-9]$/.test(k) ? k - 1 : /^[a-h]$/.test(k) ? k.charCodeAt(0) - 97 : undefined;
    const b = o !== undefined && $$('#qb .opt', v)[o]; if (b) { e.preventDefault(); b.click(); }
  };
  document.addEventListener('keydown', tecla);
  const confirmEnd = () => {
    const miss = qs.filter((q, j) => !isAnswered(q, ans[j])).length; if (!miss) return finish();
    const m = caixa(`<h2>Encerrar o simulado?</h2><p class="mut">${miss > 1 ? `${miss} questões sem resposta contam` : '1 questão sem resposta conta'} como erro. Se preferir, saia e continue depois de onde parou.</p><div class="row"><button class="btn g" id="sai">Continuar depois</button><span class="sp"></span><button class="btn" data-close>Voltar</button><button class="btn p" id="ok">Encerrar</button></div>`);
    m.el.querySelector('#sai').onclick = () => { location.hash = 'simulados'; };
    m.el.querySelector('#ok').onclick = () => { m.close(); finish(); };
  };
  const fimTempo = () => {
    let segueSem = false; const m = modal(`<h2>O tempo acabou</h2><p class="mut">${respondidas({ qs, ans })} de ${qs.length} respondidas.</p><div class="row"><button class="btn g" id="sem">Terminar sem tempo</button><span class="sp"></span><button class="btn p" data-close>Ver resultado</button></div>`, { onClose: () => { if (jan !== m) return; jan = null; if (!segueSem) finish(); } }); jan = m;
    m.el.querySelector('#sem').onclick = () => { segueSem = true; limit = 0; m.close(); guarda(); paint(); };
  };
  guarda(); paint();
}

// foto da questão: toque abre em tela cheia, com pinça e arraste (o mesmo palco das peças)
function foto(root, q) {
  const el = root.querySelector('.qimg'); if (!el) return; const b = el.querySelector('.iw'); b.setAttribute('role', 'button'); b.tabIndex = 0; b.setAttribute('aria-label', 'Ampliar a foto');
  const abre = async () => {
    const { stage } = await import('./lab.js'); if (document.querySelector('.zoomf') || !el.isConnected) return;
    const d = document.createElement('div'); d.className = 'zoomf'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Foto ampliada'); d.innerHTML = '<div class="pal"></div><button class="btn">Fechar</button>'; document.body.appendChild(d);
    const m = [...(q.pin ? [{ n: '', x: q.pin[0], y: q.pin[1] }] : []), ...(q.masks || []).map(box => ({ n: '', box }))];
    const s = stage(d.firstChild, { t: 'Peça anatômica', img: q.img, m }, { labels: false, only: q.pin ? 0 : -1, marca: q.hi });
    const fecha = () => { s.destroy(); d.remove(); removeEventListener('keydown', k, true); removeEventListener('hashchange', fecha); b.isConnected && b.focus({ preventScroll: true }); }, k = e => { if (e.key === 'Escape') { e.stopPropagation(); fecha(); } };
    addEventListener('keydown', k, true); addEventListener('hashchange', fecha); d.lastChild.onclick = fecha; d.lastChild.focus();
  };
  b.onclick = abre; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); abre(); } };
}

const TN = { inervacao: 'Inervação', origem: 'Origem', insercao: 'Inserção', funcao: 'Função', acidentes: 'Acidentes ósseos', embriologia: 'Embriologia', identificacao: 'Identificação em imagem', clinica: 'Clínica e provas', relacoes: 'Relações', irrigacao: 'Irrigação', morfologia: 'Morfologia', gincana: 'Gincana', topografia: 'Topografia', localizacao: 'Localização', drenagem: 'Drenagem', geral: 'Geral' };
function review(v, q, so = q.ok < q.n) {
  const temas = {}; for (const it of q.items) { const k = it.tema || 'geral'; (temas[k] ||= [0, 0]); temas[k][1]++; if (it.ok) temas[k][0]++; }
  // do pior para o melhor: o que revisar aparece primeiro
  const T = Object.entries(temas).sort(([, a], [, b]) => a[0] / a[1] - b[0] / b[1] || b[1] - a[1]);
  const erradas = q.items.map((it, j) => it.ok ? -1 : j).filter(j => j >= 0), branco = q.qs ? q.ans.filter((a, j) => !isAnswered(q.qs[j], a ?? undefined)).length : 0, texto = q.qs || q.items.some(it => it.q);
  v.innerHTML = `<a class="volta" href="#simulados">Simulados</a><h1>${q.ok} de ${q.n}</h1><p class="mut" style="margin:10px 0 24px">${esc(q.title)}, ${new Date(q.t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}, ${Math.max(1, Math.round(q.dur / 60))} min${branco ? `, ${branco} em branco` : ''}</p>
  <div class="row">${q.qs && erradas.length ? `<button class="btn p" id="err">Refazer ${erradas.length === 1 ? 'a errada' : `as ${erradas.length} erradas`}</button>` : ''}${q.cfg ? `<button class="btn ${q.qs && erradas.length ? 'g' : 'p'}" id="redo">Fazer outro igual</button>` : ''}<button class="btn g" id="ai" data-ai>Explicar meus erros</button></div>
  ${T.length > 1 ? `<div class="temas-r">${T.map(([k, [a, b]]) => `<div class="lin"><b>${esc(TN[k] || k.replace(/^./, x => x.toUpperCase()))}</b><span class="num">${a} de ${b}</span></div>`).join('')}</div>` : ''}
  <div class="gabt"><h2>Gabarito</h2>${texto && erradas.length && erradas.length < q.n ? `<div class="seg"><button data-so="1" class="${so ? 'on' : ''}">Erradas</button><button data-so="" class="${so ? '' : 'on'}">Todas</button></div>` : ''}</div><div class="gabq"></div>`;
  const lista = () => {
    const J = so && erradas.length ? erradas : q.items.map((_, j) => j);
    $('.gabq', v).innerHTML = !texto ? '<p class="mut">As questões ficam guardadas só nos 12 simulados mais recentes.</p>' : J.map(j => { const it = q.items[j], cab = `<p class="${it.ok ? 'ok' : 'bad'}">Questão ${j + 1}, ${it.ok ? 'certa' : it.ans || !q.qs ? 'errada' : 'em branco'}</p>`; return q.qs ? `<article data-q="${j}">${cab}${qHTML(q.qs[j], q.ans[j] === null ? undefined : q.ans[j], true)}</article>` : `<article>${cab}<p>${esc(it.q || '')}</p><p class="sm">Sua resposta: ${esc(it.ans || 'em branco')}<br>Correta: <b>${esc(it.cor || '')}</b></p></article>`; }).join('');
    if (q.qs) $$('.gabq [data-q]', v).forEach(a => foto(a, q.qs[+a.dataset.q]));
  };
  lista(); $$('[data-so]', v).forEach(b => b.onclick = () => { so = !!b.dataset.so; $$('[data-so]', v).forEach(x => x.classList.toggle('on', x === b)); lista(); });
  const er = $('#err', v); if (er) er.onclick = () => start(v, q.cfg, 0, 'fim', q.title.startsWith('Erros: ') ? q.title : 'Erros: ' + q.title, shuffle(erradas.map(j => { const { _opts, ...x } = q.qs[j]; return x; })));
  const rd = $('#redo', v); if (rd) rd.onclick = () => start(v, q.cfg, 0, 'fim', q.title.replace(/^Erros: /, ''));
  $('#ai', v).onclick = async () => { const { openAI } = await import('../ai.js'); const wrong = q.items.filter(x => !x.ok).slice(0, 8).map(x => `Questão: ${x.q}\nMarcada: ${x.ans || '—'}\nCorreta: ${x.cor}`).join('\n\n'); openAI(wrong ? `Explique o raciocínio correto destas questões que errei e o que devo revisar:\n\n${wrong}` : 'Acertei todas as questões deste simulado. O que devo estudar a seguir?'); };
}
