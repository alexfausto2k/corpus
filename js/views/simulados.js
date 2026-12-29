// Simulados: criação personalizada, prova com cronômetro opcional, gabarito comentado e histórico.
import { $, $$, esc, toast, abas, modal, shuffle, load, respiro } from '../core.js';
import { palco } from '../palco.js';
import { frase } from '../frase.js';
import { S, save, log, master, setLast } from '../store.js';
import { erraNaProva, cartoesDe, voltaGuia } from '../srs.js';
import { guia, guias, hoje, jaSei, nomeMod } from '../guia.js';
import { generate, SYSTEMS, REGIONS, TYPES } from '../quizgen.js';
import { qHTML, imgHTML, bindQ, isRight, isAnswered, answerText, correctText, pecaQ, acendePeca, regua, placar, avisoRevi } from '../qview.js';
import { andamento, relogio, mmss, aSeguir, nomeVolta } from '../andamento.js';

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
export async function render(v, arg) { await tela(v, arg); return () => { parar && parar(); parar = null; }; }
function tela(v, arg) {
  if (arg && arg.startsWith('h')) { const q = S.st.quizzes.find(x => x.id === arg.slice(1)); if (q) return review(v, q); }
  if (/^guia(:|$)/.test(arg)) return doGuia(v, arg.slice(5));
  if (arg === 'agora') { const g = GUARDA.le(); if (g && g.qs && g.qs.length) return prova(v, g); history.replaceState(null, '', '#simulados'); }
  return builder(v);
}
// tarefa de hoje do guia de estudos: a prova já começa montada. O endereço dela vira o de quem a abriu antes de a prova entrar, para o Voltar não montar outra
const FORMATO = { t: ['mc', 'vf', 'assoc', 'clin'], p: ['img'], tp: ['mc', 'vf', 'assoc', 'clin', 'img'] };
export async function cfgGuia(mod) {
  const h = guia() && hoje(); if (!h) return null; const g = guia(), L = h.itens.filter(x => mod ? x.tipo === 'conf' && x.mods[0] === mod : x.tipo === 'sim'), x = L.find(x => !x.ok) || L[0] || { g: g.id, tipo: mod ? 'conf' : 'sim', mods: mod ? [mod] : g.mods, n: mod ? 5 : 10, feito: 0 }, dono = guias().find(y => y.id === x.g) || g;
  // conferência é sempre de teoria. Fora dela, o formato segue a prova; na reta final, alternativas mais parecidas
  return { x, title: mod ? `Conferência: ${nomeMod(mod)}` : x.mods.length === 1 ? nomeMod(x.mods[0]) : `Questões${dono.nome ? ': ' + dono.nome : ' da prova'}`, cfg: { n: mod ? 5 : Math.max(5, Math.round(x.n * (1 - (x.ok ? 0 : x.feito || 0)))), mods: x.mods, types: mod ? FORMATO.t : FORMATO[dono.tipo] || FORMATO.t, dif: ['ensaio', 'vespera'].includes(h.fase) ? 3 : 2, guia: x.g, passo: x.id, ...(mod ? { conf: mod } : {}) } };
}
const aoGuia = () => { history.replaceState(null, '', voltaGuia()); dispatchEvent(new HashChangeEvent('hashchange')); }; // troca de tela sem mudar o histórico
async function doGuia(v, mod) {
  const t = await cfgGuia(mod); if (!t) { history.replaceState(null, '', '#simulados'); return builder(v); }
  const g = GUARDA.le(); if (g && g.cfg && g.cfg.guia === t.cfg.guia && (g.cfg.conf || '') === (mod || '') && g.cfg.passo === t.cfg.passo) { history.replaceState(null, '', voltaGuia()); location.hash = 'simulados-agora'; return; } // a mesma tarefa pela metade continua de onde parou
  const tenta = types => generate({ ...t.cfg, types }); v.innerHTML = '<p class="mut" style="margin-top:20vh;text-align:center">Montando as questões…</p>';
  // módulo sem questão no formato da prova (músculos não têm foto de peça, por exemplo): completa com os outros formatos
  let qs = []; try { qs = await tenta(t.cfg.types); if (qs.length < t.cfg.n) { const tem = new Set(qs.map(q => q.id)); qs = [...qs, ...(await tenta(FORMATO.tp)).filter(q => !tem.has(q.id))].slice(0, t.cfg.n); } } catch (e) { console.error(e); if (v.isConnected) semQuestoes(v, mod, true); return; }
  if (!v.isConnected) return; if (!qs.length) return semQuestoes(v, mod);
  history.replaceState(null, '', voltaGuia()); if (await start(v, t.cfg, 0, 'fim', t.title, qs) === false && v.isConnected) aoGuia();
}
function semQuestoes(v, mod, rede) {
  v.innerHTML = `<div class="gvz"><h1>${rede ? 'As questões não carregaram' : 'Ainda não há questões'}</h1><p class="mut">${rede ? 'Abra de novo com internet.' : mod ? `O módulo ${esc(nomeMod(mod))} não tem questões para conferir. Você decide se pula a leitura.` : 'Os módulos desta tarefa ainda não têm questões no site.'}</p><div class="row">${mod && !rede ? `<button class="btn p lg" id="sei">Já sei, pular a leitura</button><a class="btn g" href="#teoria-${esc(mod)}">Ler o resumo</a>` : ''}<a class="btn g" href="${voltaGuia()}">${nomeVolta()}</a></div></div>`;
  const b = $('#sei', v); if (b) b.onclick = () => { jaSei((hoje().itens.find(x => x.tipo === 'conf' && x.mods[0] === mod) || { g: guia().id }).g, mod); location.hash = voltaGuia().slice(1); };
}
const respondidas = g => g.qs.filter((q, j) => isAnswered(q, g.ans[j] ?? undefined)).length;

const cfg = { n: 20, s: [], r: [], t: [], dif: 2, tempo: 0, modo: 'fim' };
const largo = matchMedia('(min-width:760px)'), nf = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
// quantas questões existem para a escolha (data/contagem.json, gerado por oficina/contagem.mjs)
const conta = (C, c) => { const R = c.r.flatMap(r => C.regs[r] || [r]); return C.q.reduce((t, [s, r, f, n]) => t + ((!c.s.length || c.s.includes(s)) && (!R.length || R.includes(r)) && (!c.t.length || c.t.includes(f)) ? n : 0), 0); };
// o que o painel acende: o corpo em músculos ou ossos quando a escolha cabe nele; senão, a peça do sistema escolhido
const NOCORPO = { m: { ms: ['ms'], mi: ['mi'], tr: ['tr'], cp: ['pc', 'cb'] }, o: { ms: ['ms'], mi: ['mi'], tr: ['tr'], cp: ['cr'] } }, DAREG = { neuro: 'neuroanatomia', gu: 'urinario', visc: 'digestorio', topo: 'topografica', lab2: 'cardiovascular' };
function alvo(c) {
  const m = !c.s.length || c.s.includes('muscular'), o = c.s.includes('esqueletico'), R = c.r.filter(r => NOCORPO.m[r]);
  if ((m || o) && (!c.r.length || R.length)) { const t = m ? 'm' : 'o'; return { t, q: R.length ? R.flatMap(r => NOCORPO[t][r]) : c.s.length ? Object.values(NOCORPO[t]).flat() : [] }; }
  if (o || c.r.includes('osteo')) return { t: 'o', q: ['ms', 'mi', 'tr', 'cr'] };
  const s = c.s[c.s.length - 1] || DAREG[c.r[c.r.length - 1]]; return s === 'muscular' || !s ? { t: 'm', q: [] } : { t: 'fig', q: s };
}
// o painel é o palco de Praticar: o corpo gira e acende conforme a frase
const painel = (host, ao) => { const p = palco(host, { ao: ao && (g => ao({ pc: 'cp', cb: 'cp', cr: 'cp' }[g.split('-')[0]] || g.split('-')[0])) }); return { mostra: a => p.mostra(a.t === 'fig' ? { f: a.q } : { [a.t]: a.q, n: 1 }), solta: p.solta }; };
function builder(v, tudo) {
  parar && parar(); const H = S.st.quizzes, g = GUARDA.le(); const low = L => L.map(([k, n]) => [k, n.charAt(0).toLowerCase() + n.slice(1)]);
  v.innerHTML = `<div class="cheio simu"><section><h1>Praticar</h1>${abas('simulados')}${g ? `<div class="cont"><a class="lin" href="#simulados-agora"><b>Continuar ${esc(g.title.charAt(0).toLowerCase() + g.title.slice(1))}</b><span class="num">${respondidas(g)} de ${g.qs.length}</span></a><button class="btn g s" id="larga">Descartar</button></div>` : ''}<div id="fr"></div>
    <div class="sim"><div><h2>Prontos</h2>${(tudo ? PRESETS : PRESETS.slice(0, 4)).map((p, i) => `<button class="lin" data-p="${i}"><b>${esc(p.t)}</b><span class="num">${p.cfg.n}</span></button>`).join('')}${tudo ? '' : `<button class="btn g s" id="mais">Ver os ${PRESETS.length}</button>`}</div>
    ${H.length ? `<div><h2>Feitos</h2>${H.slice(0, tudo ? 12 : 4).map(q => `<a class="lin" href="#simulados-h${q.id}"><b>${esc(q.title)}</b><span class="num">${q.ok} de ${q.n}</span></a>`).join('')}</div>` : ''}</div></section><div class="pain" id="pn"></div></div>`;
  let C = null, P = null; const pn = $('#pn', v);
  // tocar numa parte do corpo põe ou tira a região da frase
  const monta = () => { if (P || !largo.matches || !pn.isConnected) return; P = painel(pn, r => { cfg.r = cfg.r.includes(r) ? cfg.r.filter(x => x !== r) : [...cfg.r, r]; paint(); }); P.mostra(alvo(cfg)); };
  parar = () => { largo.removeEventListener('change', monta); P && P.solta(); parar = null; };
  const vivo = () => {
    P && P.mostra(alvo(cfg)); const go = $('#go', v), q = $('#qt', v); if (!C || !go) return; const n = conta(C, cfg);
    go.disabled = !n; go.textContent = n && n < cfg.n ? `Começar com ${n}` : 'Começar simulado'; q.textContent = n ? `${nf(n)} ${n === 1 ? 'questão disponível' : 'questões disponíveis'}` : 'Nenhuma questão com essa combinação';
  };
  const paint = () => {
    frase($('#fr', v), ['Quero ', { k: 'n', ops: [10, 20, 30, 50].map(n => [n, `${n} questões`]) }, ' de ', { k: 's', multi: true, vazio: 'todos os sistemas', ops: SYSTEMS.map(([k, n]) => [k, k === 'sentidos' || k === 'topografica' ? n.toLowerCase() : 'sistema ' + n.toLowerCase()]) }, ' e ', { k: 'r', multi: true, vazio: 'todas as regiões', nome: 'regiões', ops: low(REGIONS) }, ', em ', { k: 't', multi: true, vazio: 'todos os formatos', nome: 'formatos', ops: low(TYPES) }, ', nível ', { k: 'dif', ops: [[1, 'fácil'], [2, 'médio'], [3, 'difícil']] }, ', ', { k: 'tempo', ops: [[0, 'sem tempo'], [60, '1 minuto por questão'], [90, '1 minuto e meio por questão']] }, ', com gabarito ', { k: 'modo', ops: [['fim', 'no final'], ['ja', 'a cada questão']] }, '.'], cfg, paint, vivo);
    $('#fr', v).insertAdjacentHTML('beforeend', '<div class="vai"><button class="btn p lg" id="go">Começar simulado</button><span class="mut num" id="qt" role="status"></span></div>');
    $('#go', v).onclick = () => start(v, { n: cfg.n, sys: cfg.s, regs: cfg.r, types: cfg.t.length ? cfg.t : TYPES.map(t => t[0]), dif: cfg.dif }, cfg.tempo, cfg.modo, 'Simulado personalizado'); vivo();
  };
  paint(); monta(); largo.addEventListener('change', monta); load('data/contagem.json').then(c => { C = c; vivo(); }).catch(() => { });
  const m = $('#mais', v); if (m) m.onclick = () => { const y = scrollY; builder(v, true); scrollTo(0, y); };
  const lg = $('#larga', v); if (lg) lg.onclick = () => { GUARDA.apaga(); lg.parentElement.remove(); };
  $$('[data-p].lin', v).forEach(b => {
    const p = PRESETS[+b.dataset.p]; b.onclick = () => start(v, p.cfg, 0, 'fim', p.t);
    const v0 = () => P && P.mostra(alvo(cfg)); b.onpointerenter = e => { if (e.pointerType === 'mouse' && P) P.mostra(alvo({ s: p.cfg.sys, r: p.cfg.regs })); }; b.onpointerleave = v0;
  });
}

// Monta (ou recebe prontas) as questões, guarda no aparelho e abre a prova na rota própria: recarregar volta à mesma questão.
async function start(v, cfg, perQ, mode, title, prontas) {
  const velho = GUARDA.le(), n = velho ? respondidas(velho) : 0;
  if (n >= 3 && !await new Promise(ok => { let r = false; const m = modal(`<h2>Trocar de simulado?</h2><p class="mut">“${esc(velho.title)}” está com ${n} de ${velho.qs.length} respondidas e será descartado.</p><div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="ok">Começar outro</button></div>`, { onClose: () => ok(r) }); m.el.querySelector('#ok').onclick = () => { r = true; m.close(); }; })) return false;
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
    erraNaProva(qs.flatMap((q, j) => !items[j].ok && isAnswered(q, ans[j]) ? cartoesDe(q, ans[j]) : [])).then(x => { REVI = { id: rec.id, ...x }; dispatchEvent(new Event('corpus-revi')); }).catch(() => { }); // em branco não conta: quem encerrou antes não errou
    const rec = { id: Date.now().toString(36), t: Date.now(), title, n: qs.length, ok, score, dur: Math.round(gasto), cfg: g.cfg, items, qs, ans: qs.map((_, j) => ans[j] === undefined ? null : ans[j]) };
    S.st.quizzes.unshift(rec); if (S.st.quizzes.length > 40) S.st.quizzes.length = 40;
    qs.forEach((q, j) => { if (q.id.startsWith('g:m:')) master(q.id.split(':')[2], items[j].ok, { src: 'quiz' }); });
    S.st.quizzes.forEach((x, k) => { if (k >= 4) delete x.qs, delete x.ans; if (k >= 12) x.items = x.items.map(({ tema, sys, reg, ok }) => ({ tema, sys, reg, ok })); }); // limite de tamanho do documento
    log('quiz', { title, score, n: qs.length }); if (S.st.last && S.st.last.route === 'simulados-agora') S.st.last.route = 'simulados'; save();
    location.replace('#simulados-h' + rec.id);
  };
  const tr = j => { const c = classe(j); return c.replace('on', 'aq'); };
  const classe = j => `${j === i ? 'on' : ''} ${mode === 'ja' && checked[j] ? (isRight(qs[j], ans[j]) ? 'ok' : 'bad') : isAnswered(qs[j], ans[j]) ? 'a' : ''}`;
  const corrige = () => mode === 'ja' && !checked[i]; // gabarito a cada questão: o botão principal é Corrigir até corrigir
  const vai = j => { if (j < 0 || j >= qs.length) return; i = j; guarda(); paint(); scrollTo(0, 0); };
  let toque = -1e3; // o segundo toque de um toque duplo não pula a correção nem a questão seguinte
  const segue = () => { if (corrige() && isAnswered(qs[i], ans[i])) { checked[i] = true; guarda(); paint(); const f = $('#qb .fb', v), p = $('.qpe', v), d = f.getBoundingClientRect().bottom + 12 - p.getBoundingClientRect().top; if (d > 0) scrollBy({ top: d, behavior: 'smooth' }); } else if (i < qs.length - 1) vai(i + 1); else confirmEnd(); };
  // marcar não redesenha a questão: a foto não pisca e o foco fica onde estava
  const marca = a => {
    ans[i] = a; guarda();
    $$('#qb .opt', v).forEach(b => { const on = b.dataset.v !== undefined ? a === (b.dataset.v === 'true') : a === +b.dataset.i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $(`.qnav [data-j="${i}"]`, v).className = classe(i); $$('.trs i', v)[i].className = tr(i); rotulo();
  };
  const rotulo = () => { const b = $('#next', v), r = isAnswered(qs[i], ans[i]); b.textContent = corrige() && r ? 'Corrigir' : i === qs.length - 1 ? 'Finalizar' : r || !corrige() ? 'Próxima' : 'Pular'; b.classList.toggle('p', r || !corrige()); };
  const paint = () => {
    const q = qs[i]; const rev = mode === 'ja' && checked[i];
    v.innerHTML = `<div class="qwrap ${q.img ? 'cf' : ''}"><header class="qhead"><span class="num">${i + 1} de ${qs.length}</span><button class="trs" id="trs" aria-expanded="false" aria-controls="grade" aria-label="Ver todas as questões">${qs.map((_, j) => `<i class="${tr(j)}"></i>`).join('')}</button>${limit ? `<span class="rel num ${falta() < 60 ? 'low' : ''}" id="tm" role="timer">${mmss(falta())}</span>` : ''}<button class="btn g s" id="end">Encerrar</button>
    <div class="qnav" id="grade" hidden>${qs.map((_, j) => `<button aria-label="Questão ${j + 1}${isAnswered(qs[j], ans[j]) ? ', respondida' : ''}" class="${classe(j)}" data-j="${j}">${j + 1}</button>`).join('')}</div></header>
    <div id="qb">${qHTML(q, ans[i], rev)}</div>
    <footer class="qpe"><button class="btn g" id="prev" ${i ? '' : 'disabled'}>Anterior</button><button class="btn p lg" id="next"></button></footer></div>`;
    rotulo(); if (!rev) bindQ($('#qb', v), q, () => ans[i], marca);
    foto($('#qb', v), q);
    // a peça só entra depois da correção, e nunca antes: o próprio pedido do arquivo entregaria a resposta
    if (rev && !q.img) { const el = document.createElement('figure'); el.className = 'pq'; pecaQ(q.id).then(p => { const qb = $('#qb', v); if (p && qs[i] === q && qb) { qb.append(el); acendePeca(el, p); } }).catch(() => { }); }
    const gr = $('#grade', v), tb = $('#trs', v), abre = on => { gr.hidden = !on; tb.setAttribute('aria-expanded', on); if (on) $('.on', gr).focus({ preventScroll: true }); };
    tb.onclick = e => { e.stopPropagation(); abre(gr.hidden); }; $('.qwrap', v).onclick = e => { if (!gr.hidden && !gr.contains(e.target)) abre(false); }; gr.onkeydown = e => { if (e.key === 'Escape') { abre(false); tb.focus(); } };
    $$('[data-j]', v).forEach(b => b.onclick = () => vai(+b.dataset.j));
    $('#prev', v).onclick = () => vai(i - 1); $('#next', v).onclick = () => { const t = performance.now(); if (t - toque < 350) return; toque = t; segue(); }; $('#end', v).onclick = confirmEnd;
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
    m.el.querySelector('#sai').onclick = () => { location.hash = g.cfg && g.cfg.guia ? voltaGuia().slice(1) : 'simulados'; };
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

const semConf = c => { const { conf, ...r } = c || {}; return r; }; // refazer as erradas não é outra conferência
let REVI = null; // o que o último simulado pôs na revisão (vale enquanto o app está aberto)
const TN = { inervacao: 'Inervação', origem: 'Origem', insercao: 'Inserção', funcao: 'Função', acidentes: 'Acidentes ósseos', embriologia: 'Embriologia', identificacao: 'Identificação em imagem', clinica: 'Clínica e provas', relacoes: 'Relações', irrigacao: 'Irrigação', morfologia: 'Morfologia', gincana: 'Gincana', topografia: 'Topografia', localizacao: 'Localização', drenagem: 'Drenagem', geral: 'Geral' };
// onde estão os erros no corpo: os grupos dos músculos errados ou, sem músculo errado, as regiões dos ossos errados
async function errosNoCorpo(items) {
  const E = items.filter(x => !x.ok && x.qid); if (!E.length) return null; const mu = (await load('data/muscles.json')).m, g = new Set(), o = new Set();
  for (const x of E) { const [, t, id] = x.qid.split(':'); if (t === 'm' || t === 'vf') { const m = mu.find(m => m.id === id); m && g.add(m.g); } else if (t === 'as') id.split('.').forEach(i => { const m = mu.find(m => m.id === i); m && g.add(m.g); }); else if (t === 'l') { const r = { ms: 'ms', mi: 'mi', pelve: 'mi', torax: 'tr', dorso: 'tr', tr: 'tr', cabeca: 'cr', pescoco: 'tr' }[x.reg]; r && o.add(r); } }
  const D = await load('data/corpo.json'), L = [...g].filter(x => D.m[x]); return L.length ? { t: 'm', q: L } : o.size ? { t: 'o', q: [...o] } : null;
}
// a explicação costuma começar repetindo a resposta: fica só o que ela acrescenta
const resto = (c, cor) => { c = String(c || ''); cor = String(cor || ''); if (cor && c.toLowerCase().startsWith(cor.toLowerCase())) { c = c.slice(cor.length).replace(/^[\s.;,]+/, ''); c = c.replace(/^\(([^()]*)\)\.?\s*/, '$1. ').trim(); } return c.length > 2 ? c.replace(/^./, x => x.toUpperCase()) : ''; };
const curta = t => String(t || '').length <= 44;
async function review(v, q) {
  parar && parar(); const onde = await errosNoCorpo(q.items).catch(() => null); const temas = {}; for (const it of q.items) { const k = it.tema || 'geral'; (temas[k] ||= [0, 0]); temas[k][1]++; if (it.ok) temas[k][0]++; }
  // do pior para o melhor: o que revisar aparece primeiro
  const T = Object.entries(temas).sort(([, a], [, b]) => a[0] / a[1] - b[0] / b[1] || b[1] - a[1]), resp = j => q.qs ? q.ans[j] ?? undefined : undefined, vazio = j => q.qs ? !isAnswered(q.qs[j], resp(j)) : !q.items[j].ans;
  const erradas = q.items.map((it, j) => it.ok ? -1 : j).filter(j => j >= 0), certas = q.items.map((it, j) => it.ok ? j : -1).filter(j => j >= 0), texto = q.qs || q.items.some(it => it.q), branco = texto ? erradas.filter(vazio).length : 0;
  // a questão errada: a sua resposta riscada, a certa em serifa e por quê; as alternativas todas ficam a um toque
  const par = (sua, certa) => `${sua ? `<p class="sua"><span class="sr">Sua resposta: </span><s>${esc(sua)}</s></p>` : '<p class="sua">Em branco</p>'}<p class="cta ${curta(certa) ? '' : 'lo'}"><span class="sr">Resposta certa: </span>${esc(certa)}</p>`;
  const errada = j => {
    const it = q.items[j], x = q.qs && q.qs[j], a = resp(j), en = x ? x.q : it.q || '';
    return `<article data-q="${j}" tabindex="-1"><span class="n num">${j + 1}</span><div><p class="en">${esc(en)}${!x && en.length >= 200 ? '…' : ''}</p>${x && x.tipo === 'assoc' ? x.pares.map((p, k) => a && a[k] === p[1] ? '' : `<div class="as"><b>${esc(p[0])}</b>${par(a && a[k], p[1])}</div>`).join('') : par(it.ans, it.cor)}${x && x.tipo !== 'assoc' && resto(x.c, it.cor) ? `<p class="pq-t">${esc(resto(x.c, it.cor))}</p>` : ''}${x && x.o ? '<details data-in><summary>Ver as alternativas</summary></details>' : ''}</div>${x && x.img ? imgHTML(x, true) : '<figure class="pq"></figure>'}</article>`;
  };
  // prova feita hoje pelo guia: o resultado diz o que mudou no plano e leva ao passo seguinte
  const dg = q.cfg && q.cfg.guia && guias().some(x => x.id === q.cfg.guia) && Date.now() - q.t < 12 * 36e5, passo = dg ? aSeguir(q.cfg.passo, !!(q.qs && erradas.length)) : null, cf = dg && q.cfg.conf;
  v.innerHTML = `<div class="cheio res"><div class="res-a ${onde ? 'com' : ''}"><section><a class="volta" href="${dg ? voltaGuia() : '#simulados'}">${dg ? nomeVolta().replace('Voltar ao ', '').replace(/^g/, 'G') : 'Simulados'}</a>${placar(q.ok, q.n)}<p class="mut">${esc(q.title)}, ${new Date(q.t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}, ${Math.max(1, Math.round(q.dur / 60))} min${branco ? `, ${branco} em branco` : ''}</p>
  ${regua(q.items.map((it, j) => ({ ok: it.ok, vazio: !it.ok && texto && vazio(j) })))}
  <div class="row">${q.qs && erradas.length ? `<button class="btn p lg" id="err">Refazer ${erradas.length === 1 ? 'a errada' : `as ${erradas.length} erradas`}</button>` : ''}${q.cfg && !cf ? `<button class="btn ${passo ? 'g' : q.qs && erradas.length ? 'g' : 'p lg'}" id="redo">Fazer outro igual</button>` : ''}<button class="btn g" id="ai" data-ai>Explicar meus erros</button></div>${cf ? `<p class="gsg">${q.ok >= 4 ? `Você já sabe ${esc(nomeMod(cf))}. A leitura saiu do plano e ficam as revisões.` : `Vale ler ${esc(nomeMod(cf))}. A leitura continua no plano.`}</p>` : ''}${passo ? `${passo.t}<div class="row">${passo.b}</div>` : ''}<div id="rvi"></div>
  ${T.length > 1 ? `<div class="temas-r">${T.map(([k, [a, b]]) => `<div class="lin"><b>${esc(TN[k] || k.replace(/^./, x => x.toUpperCase()))}</b><span class="num">${a} de ${b}</span></div>`).join('')}</div>` : ''}</section>${onde ? '<div class="pain"></div>' : ''}</div>
  ${!texto ? '<p class="mut res-b">As questões ficam guardadas só nos 12 simulados mais recentes.</p>' : `<div class="res-b">${erradas.length ? `<h2>${erradas.length === 1 ? 'A errada' : 'Erradas'}</h2><div class="erros">${erradas.map(errada).join('')}</div>` : ''}${certas.length ? `<h2>Certas</h2><div class="certas">${certas.map(j => { const it = q.items[j], x = q.qs && q.qs[j]; return `<details data-q="${j}" ${x ? 'data-in' : ''}><summary><span class="n num">${j + 1}</span><span>${esc(x && x.img ? it.cor : x ? x.q : it.q || '')}</span></summary>${x ? '' : `<p class="cta lo">${esc(it.cor || '')}</p>`}</details>`; }).join('')}</div>` : ''}</div>`}</div>`;
  const mostraRevi = () => { if (v.isConnected && REVI && REVI.id === q.id) avisoRevi($('#rvi', v), REVI); }; mostraRevi(); addEventListener('corpus-revi', mostraRevi, { once: true });
  const acha = j => $(`.res-b [data-q="${j}"]`, v);
  $$('.erros [data-q]', v).forEach(a => { const x = q.qs && q.qs[+a.dataset.q]; if (x && x.img) foto(a, x); });
  // a questão inteira só é montada quando o estudante abre
  $$('details[data-in]', v).forEach(d => d.ontoggle = () => { if (!d.open || d.dataset.ok) return; d.dataset.ok = 1; const j = +(d.dataset.q ?? d.closest('[data-q]').dataset.q), x = q.qs[j], w = document.createElement('div'), er = !d.dataset.q; w.className = 'qint'; w.innerHTML = qHTML(er ? { ...x, img: '', q: '', c: '' } : x, resp(j), true); d.append(w); if (!er) foto(w, x); });
  $$('.regua [data-r]', v).forEach(b => b.onclick = () => { const d = acha(b.dataset.r); if (!d) return; if (d.matches('details')) d.open = true; const m = matchMedia('(prefers-reduced-motion:reduce)').matches; d.scrollIntoView({ block: 'start', behavior: m ? 'auto' : 'smooth' }); (d.querySelector('summary') && d.matches('details') ? d.querySelector('summary') : d).focus({ preventScroll: true }); });
  // as peças acendem quando chegam à tela; quem não tem render nosso fica só com o texto
  const io = new IntersectionObserver(E => E.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); pecaQ(q.items[+e.target.closest('[data-q]').dataset.q].qid).then(p => { if (p) return acendePeca(e.target, p); e.target.closest('article').classList.add('so'); }).catch(() => { }); }), { rootMargin: '0px 0px 200px' });
  $$('.erros .pq', v).forEach(f => { io.observe(f); }); let P = null, fora = false; parar = () => { fora = true; io.disconnect(); P && P.solta(); parar = null; };
  // o texto primeiro; o corpo só é montado quando o painel dele está chegando à tela (no celular ele fica depois da lista de temas)
  if (onde) { const pn = $('.res .pain', v), ip = new IntersectionObserver(E => { if (!E.some(e => e.isIntersecting)) return; ip.disconnect(); respiro().then(() => { if (fora || !v.isConnected) return; P = painel(pn); P.mostra({ t: onde.t, q: [] }).then(() => setTimeout(() => !fora && P.mostra(onde), 260)); }); }, { rootMargin: '0px 0px 160px' }); ip.observe(pn); const antes = parar; parar = () => { ip.disconnect(); antes(); }; }
  const er = $('#err', v); if (er) er.onclick = () => start(v, semConf(q.cfg), 0, 'fim', q.title.startsWith('Erros: ') ? q.title : 'Erros: ' + q.title, shuffle(erradas.map(j => { const { _opts, ...x } = q.qs[j]; return x; })));
  const rd = $('#redo', v); if (rd) rd.onclick = () => start(v, q.cfg, 0, 'fim', q.title.replace(/^Erros: /, ''));
  $('#ai', v).onclick = async () => { const { openAI } = await import('../ai.js'); const wrong = q.items.filter(x => !x.ok).slice(0, 8).map(x => `Questão: ${x.q}\nMarcada: ${x.ans || '—'}\nCorreta: ${x.cor}`).join('\n\n'); openAI(wrong ? `Explique o raciocínio correto destas questões que errei e o que devo revisar:\n\n${wrong}` : 'Acertei todas as questões deste simulado. O que devo estudar a seguir?'); };
}
