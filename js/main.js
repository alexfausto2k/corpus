// Casca do aplicativo: navegação, rotas, busca global, tema e assistente.
import { $, $$, esc, ic, toast, peca, centra } from './core.js';
import { indice, procura, figura, recentes, lembra } from './busca.js';
import { aplicar as aplicarTema, abrirPop, seletor } from './tema.js';
import { S, initLocal, connect, on } from './store.js';
import { buildBank, separa } from './srs.js';
import { preparaLogin } from './cloud.js';

const NAV = [['inicio', 'Início', 'home'], ['guia', 'Guia', 'coluna'], ['teoria', 'Teoria', 'book'], ['praticar', 'Praticar', 'cards'], ['atlas', 'Atlas', 'cranio'], ['progresso', 'Progresso', 'chart']];
const PRATICA = ['flashcards', 'laboratorio', 'cadaver', 'simulados'];
const TIT = { inicio: 'Início', guia: 'Guia de estudos', teoria: 'Teoria', flashcards: 'Flashcards', laboratorio: 'Prova prática', cadaver: 'Cadáver', simulados: 'Simulados', atlas: 'Atlas', progresso: 'Progresso', biblioteca: 'Biblioteca', configuracoes: 'Configurações' };
const VIEWS = {
  inicio: () => import('./views/dashboard.js'), guia: () => import('./views/guia.js'), teoria: () => import('./views/teoria.js'), laboratorio: () => import('./views/lab.js'),
  atlas: () => import('./views/atlas.js'), flashcards: () => import('./views/flashcards.js'), cadaver: () => import('./views/cadaver.js'), simulados: () => import('./views/simulados.js'),
  progresso: () => import('./views/progresso.js'), biblioteca: () => import('./views/biblioteca.js'), configuracoes: () => import('./views/config.js')
};

let off = null; // js/offline.js, carregado depois da primeira tela
initLocal();
aplicarTema();
const app = $('#app');
// o assistente de IA só funciona dentro do Claude: fora dele os botões somem
document.documentElement.classList.toggle('noai', !window.claude);
// Segurar e arrastar na barra de baixo: a cápsula cresce, estica conforme o dedo se afasta e a aba sob ele acende.
// A tela só troca ao soltar. Soltar bem acima da barra, ou o sistema tomar o gesto, desiste e volta para a aba de antes.
// Quem anima é o CSS (só transform e opacity): aqui só entra o destino, então não há trabalho por quadro.
let arrasta = null;
function arrastaAbas(C) {
  const N = C.parentElement, A = $$('a', C); let espera = 0, come = -1e9;
  const pos = e => (e.clientX - N.getBoundingClientRect().left - C.offsetLeft) / C.offsetWidth; // 0 a 1, sem contar o quanto a cápsula cresceu
  const perto = x => Math.max(0, Math.min(A.length - 1, Math.floor(x * A.length)));
  const acende = i => {
    const g = arrasta, d = Math.min(1, Math.abs(g.x - g.x0) * 1.2); C.style.transform = `scale(${(1.036 + .026 * d).toFixed(4)},${(1.044 - .026 * d).toFixed(4)})`;
    if (g.i === i) return; if (g.i >= 0 && i >= 0) navigator.vibrate?.(6); g.i = i; A.forEach((a, j) => a.classList.toggle('sob', j === i)); if (i >= 0) baixa(VIEWS[A[i].hash.slice(1)] ? A[i].hash.slice(1) : 'inicio').catch(() => { });
  };
  const pega = () => {
    const g = arrasta; if (!g || g.pego) return; clearTimeout(espera); g.pego = true; try { C.setPointerCapture(g.id); } catch { }
    C.classList.add('pega'); acende(perto(g.x));
  };
  const larga = vai => {
    const g = arrasta; if (!g) return; clearTimeout(espera); arrasta = null; if (!g.pego) return;
    come = performance.now(); C.classList.remove('pega'); C.style.transform = ''; A.forEach(a => a.classList.remove('sob'));
    const a = vai && !g.fora && C.offsetWidth ? A[g.i] : null; if (!a) return;
    A.forEach(b => b.classList.toggle('on', b === a)); if (location.hash !== a.hash) location.hash = a.hash;
  };
  const desce = e => {
    come = -1e9; if (arrasta) return larga(false); if (!e.isPrimary || e.button || e.ctrlKey || e.metaKey) return; const x = pos(e);
    arrasta = { id: e.pointerId, x, x0: x, px: e.clientX, i: -1, i0: A.findIndex(a => a.classList.contains('on')) }; espera = setTimeout(pega, 150);
  };
  C.addEventListener('pointerdown', desce);
  C.addEventListener('pointermove', e => {
    const g = arrasta; if (!g || e.pointerId !== g.id) return; if (!C.offsetWidth) return larga(false); g.x = pos(e); if (Math.abs(e.clientX - g.px) > 8) pega(); if (!g.pego) return;
    g.fora = N.getBoundingClientRect().top - e.clientY > 90; acende(g.fora ? g.i0 : perto(g.x));
  });
  addEventListener('pointerup', e => { if (arrasta && e.pointerId === arrasta.id) larga(true); });
  for (const t of ['pointercancel', 'lostpointercapture']) C.addEventListener(t, e => { if (arrasta && e.pointerId === arrasta.id && (t === 'pointercancel' || (arrasta.pego && e.target === C))) larga(false); }); // a captura do link, que passa para a cápsula, também avisa aqui
  // durante a troca de tela a barra é uma foto e não recebe o toque: corta a animação e atende
  addEventListener('pointerdown', e => {
    if (!emCurso || !C.offsetWidth || C.contains(e.target)) return; const b = C.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return; emCurso.skipTransition(); desce(e); pega();
  }, true);
  addEventListener('touchstart', e => { if (arrasta && arrasta.pego && !C.contains(e.target)) e.preventDefault(); }, { passive: false });
  C.addEventListener('click', e => { if (e.detail && performance.now() - come < 400) { e.preventDefault(); e.stopPropagation(); } }, true); // o toque que vem depois de soltar não vale outra vez
  C.addEventListener('contextmenu', e => { if (arrasta || performance.now() - come < 400) e.preventDefault(); }); C.addEventListener('dragstart', e => e.preventDefault());
  addEventListener('blur', () => larga(false)); document.addEventListener('visibilitychange', () => document.hidden && larga(false)); addEventListener('resize', () => larga(false));
}
// pílula atrás da aba ativa: desliza até a nova posição
function pilula(anda) {
  for (const nav of [$('#nav')]) {
    const p = nav.querySelector('.pil'), a = nav.querySelector('a.on'); if (!p) continue; if (!a || !a.offsetWidth) { p.style.opacity = a ? p.style.opacity : 0; continue; }
    const novo = !p.dataset.ok; if (!anda || novo) p.style.transition = 'none'; p.style.width = a.offsetWidth + 'px'; p.style.height = a.offsetHeight + 'px'; p.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`; p.style.opacity = 1; p.dataset.ok = 1; if (!anda || novo) { p.offsetWidth; p.style.transition = ''; }
  }
}
function paintNav() {
  const r = route().name, cur = PRATICA.includes(r) ? 'praticar' : r;
  const N = $('#nav'), B = $('#mnav');
  if (!N.children.length) {
    N.innerHTML = '<i class="pil"></i>' + NAV.map(([id, n]) => `<a href="#${id === 'praticar' ? 'flashcards' : id}" data-n="${id}">${n}</a>`).join('');
    B.innerHTML = '<div class="cps">' + NAV.map(([id, n, i]) => `<a draggable="false" href="#${id === 'praticar' ? 'flashcards' : id}" data-n="${id}"><span class="ics">${ic(i)}${ic(i + '-c')}</span>${n}</a>`).join('') + '</div>'; arrastaAbas(B.firstChild);
    new ResizeObserver(() => pilula(false)).observe(N); document.fonts?.ready.then(() => pilula(false));
  }
  for (const a of $$('#nav a,#mnav a')) { const on = a.dataset.n === cur; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
  pilula(true); letra();
}
function letra() { const b = $('#ctaBtn'), l = (((S.me && (S.me.name || S.me.email)) || S.st.name || '').trim()[0] || 'E').toUpperCase(); if (b.textContent !== l) b.textContent = l; }
// o que já está salvo para usar sem internet
function semNet() {
  const g = off && off.guardado; if (!g || !g.essencial) return off ? 'Salvando para usar sem internet…' : ''; if (g.tudo) return 'Pronto para usar sem internet'; if (g.lotou) return 'Textos e cartões prontos para usar sem internet. Falta espaço para o resto.';
  return g.pedido ? `Salvando fotos e Atlas… faltam ${g.mb} MB` : 'Textos e cartões prontos para usar sem internet';
}
let contaPop = null;
// conta: quem está usando, onde o progresso fica salvo, aparência e as telas menos usadas
$('#ctaBtn').onclick = e => {
  const quem = (S.me && (S.me.name || S.me.email)) || S.st.name || 'Estudante', onde = S.semEspaco && S.mode !== 'conta' ? 'Este navegador não está guardando o progresso' : S.mode === 'conta' ? (S.cloud ? 'Progresso salvo na nuvem' : 'Progresso salvo na sua conta') : 'Progresso salvo só neste navegador';
  abrirPop(e.currentTarget, `<div class="pq"><b>${esc(quem)}</b><span>${onde}</span><span id="popO">${semNet()}</span></div>${S.cloud ? (S.uid ? '<div class="row"><button class="btn s" data-c="sync">Sincronizar</button><button class="btn g s" data-c="sair">Sair</button></div>' : '<button class="btn p" data-c="entrar">Entrar com Google</button>') : ''}${off && off.guardado.essencial && off.guardado.falta && !off.guardado.pedido ? `<button class="btn g s" data-c="tudo">Salvar fotos e Atlas (${off.guardado.mb} MB)</button>` : ''}<div id="popT"></div><nav><a href="#biblioteca">Biblioteca</a><a href="#configuracoes">Configurações</a></nav>`, p => {
    seletor(p.querySelector('#popT')); if (S.cloud && !S.uid) preparaLogin();
    removeEventListener('corpus-offline', contaPop); contaPop = () => { if (p.isConnected) p.querySelector('#popO').textContent = semNet(); }; addEventListener('corpus-offline', contaPop); // um ouvinte só, o do menu aberto agora
    p.addEventListener('click', async ev => {
      const c = ev.target.closest('[data-c]')?.dataset.c; if (ev.target.closest('nav a')) return p._x(); if (!c) return;
      if (c === 'tudo') { ev.target.closest('[data-c]').remove(); off.enche(true); return p.querySelector('#popO').textContent = semNet(); }
      try {
        if (c === 'sync') { const { syncNow } = await import('./store.js'); await syncNow(); toast(S.sync === false ? 'Sem conexão. O progresso está salvo neste aparelho.' : 'Progresso sincronizado'); }
        const m = c === 'sync' ? null : await import('./cloud.js');
        if (c === 'entrar') await m.signIn(); if (c === 'sair') { await m.signOut(); toast('Você saiu. O progresso continua neste aparelho.'); }
      } catch (x) { toast('Não foi possível: ' + (x.code || x.message || x)); } p._x && p.isConnected && p._x();
    });
  });
};

export function route() {
  let h; try { h = decodeURIComponent(location.hash.slice(1)) || 'inicio'; } catch { h = 'inicio'; }
  if (h === 'praticar') return { name: 'flashcards', arg: '' };
  const name = Object.keys(VIEWS).find(v => h === v || h.startsWith(v + '-')) || 'inicio';
  return { name, arg: h.length > name.length ? h.slice(name.length + 1) : '' };
}
let cleanup = null, token = 0, antes = null, indo = -1, emCurso = null;
const ORDEM = ['inicio', 'guia', 'teoria', 'flashcards', 'laboratorio', 'cadaver', 'simulados', 'atlas', 'progresso'];
// telas já baixadas: a troca para elas começa no mesmo instante, sem ceder um quadro (com o 3D do Início girando, cada espera custa um quadro inteiro)
const baixadas = {}, baixa = async n => baixadas[n] ||= await VIEWS[n]();
const espere = ms => new Promise(ok => setTimeout(ok, ms));
// A peça viaja: a figura tocada (ou a figura da tela) vai até a figura da tela nova. Quem quiser escolher o elemento marca com data-peca.
const PECA = '[data-peca],.sess-f,.peca,.corpo'; let toque = null, levadas = [];
const cabe = e => { const b = e.getBoundingClientRect(); return b.width > 60 && b.height > 60 && b.bottom > 40 && b.top < innerHeight - 40 && getComputedStyle(e).visibility !== 'hidden'; };
const acha = r => r ? $$(PECA, r).find(cabe) : null;
const solta = () => { for (const e of levadas) e.style.viewTransitionName = ''; levadas = []; };
// quem viaja é a moldura que recorta a figura: o corpo é maior que o painel e, solto, passaria por cima do texto
const moldura = e => { for (let p = e && e.parentElement; p && p.id !== 'view'; p = p.parentElement) if (/hidden|clip/.test(getComputedStyle(p).overflowY)) return moldura(p); return e; };
const leva = e => { if (e) { e.style.viewTransitionName = 'peca'; levadas.push(e); } };
// quem toca num link já começa a baixar a tela de destino
const adianta = e => { const a = e.target.closest?.('a[href^="#"]'); if (!a) return; const h = a.getAttribute('href').slice(1), n = Object.keys(VIEWS).find(x => h === x || h.startsWith(x + '-')); if (n) baixa(n).catch(() => { }); };
addEventListener('pointerdown', adianta, { capture: true, passive: true }); addEventListener('pointerover', adianta, { capture: true, passive: true });
addEventListener('click', e => { toque = { el: e.target.closest?.('#view a,#view button'), t: performance.now() }; }, true);
// Troca de tela: o menu responde na hora, a tela antiga segue viva enquanto o código da nova chega, e só então a foto é tirada.
function render(ev) {
  if (!ev && indo === token) return Promise.resolve(); // já há uma troca a caminho: a atualização em segundo plano não a atropela
  const r = route(), my = ++token, de = antes, raiz = document.documentElement;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pesada = r.name === 'atlas' || (de && de.name === 'atlas'); // com o 3D do Atlas, fotografar a tela trava alguns aparelhos
  const pressa = !!emCurso; if (pressa && ev) { emCurso.skipTransition(); emCurso = null; solta(); delete raiz.dataset.vai; delete raiz.dataset.par; } // toques seguidos: corta a animação anterior e pinta na hora
  if (!de || !ev || pressa || calmo || pesada || document.hidden || !document.startViewTransition) { const p = pinta(r, my, ev); if (de && ev) $('#view').classList.add('entra'); return p; }
  indo = my; const lado = de.name === r.name ? (!!r.arg - !!de.arg) : Math.sign(ORDEM.indexOf(r.name) - ORDEM.indexOf(de.name));
  const nasce = toque && performance.now() - toque.t < 1500 && toque.el; toque = null; paintNav();
  const vai = () => {
    if (my !== token) return; // outro toque chegou antes: vale o último
    solta(); delete raiz.dataset.par; raiz.dataset.vai = lado > 0 ? 'dir' : lado < 0 ? 'esq' : 'fica'; const velha = moldura((nasce && nasce.isConnected && acha(nasce)) || acha($('#view'))), y0 = velha && velha.getBoundingClientRect().top; leva(velha);
    if (!de.arg && cleanup) { try { cleanup(); } catch { } cleanup = null; } // o 3D da tela que sai para no último quadro: a foto não disputa a placa de vídeo com ele
    const t = document.startViewTransition(async () => {
      if (my !== token) return; let deu = false; const teto = espere(180).then(() => { deu = true; }); // com a tela congelada, nunca mais que isto
      await Promise.race([pinta(r, my, ev), teto]); if (my !== token) return;
      const a = moldura(acha($('#view'))), im = a && (a.matches('img') ? a : a.querySelector('img')); if (im && im.src && !deu) await Promise.race([im.decode().catch(() => { }), teto]); 
      // as duas molduras só viram uma quando estão na mesma altura; senão uma atravessaria o texto da outra tela, e cada figura apaga e acende no seu lugar
      if (my === token && a && velha && Math.abs(a.getBoundingClientRect().top - y0) < 40) { leva(a); raiz.dataset.par = 'vivo' in a.dataset && a.classList.contains('com3d') ? 'vivo' : a.dataset.peca || ''; } // 'vivo': a mesma peça 3D segue girando na tela nova
    });
    emCurso = t; t.ready.catch(() => { }); t.updateCallbackDone.catch(() => { }); t.finished.catch(() => { }).finally(() => { if (emCurso === t) { emCurso = null; delete raiz.dataset.vai; delete raiz.dataset.par; solta(); } });
  };
  return baixadas[r.name] ? vai() : Promise.race([baixa(r.name).catch(() => { }), espere(400)]).then(vai);
}
async function pinta(r, my, ev) {
  if (my !== token) return; antes = r; indo = -1;
  const y = ev ? 0 : scrollY; // sem evento é só atualização: não fecha a busca nem volta ao topo
  if (cleanup) { try { cleanup(); } catch { } cleanup = null; }
  paintNav(); if (ev) fechaBusca();
  // modo foco: sessão de cartões e prova sem a barra inferior
  document.body.classList.toggle('focus', ['flashcards', 'cadaver'].includes(r.name) && !!r.arg); document.body.classList.remove('sess', 'quiz', 'visita');
  // cada rota ganha um #view novo: o que ainda estava carregando na tela anterior escreve num elemento que já saiu
  const velho = $('#view'), v = velho.cloneNode(false); velho.replaceWith(v);
  v.className = 'view' + (r.name === 'atlas' ? ' full' : '');
  document.body.dataset.v = r.name + (r.arg ? '-x' : '');
  document.title = `${TIT[r.name]} · Corpus`;
  try {
    if (r.name === 'atlas') { const { libera } = await import('./vitrine.js'); if (my !== token) return; libera(); } // quem já saiu do Atlas não apaga o 3D da tela nova
    const mod = baixadas[r.name] || await baixa(r.name);
    if (my !== token) return;
    v.innerHTML = '';
    if (ev) window.scrollTo(0, 0);
    const fim = (await mod.render(v, r.arg)) || null;
    if (my !== token) { fim && fim(); return; }
    cleanup = fim; centra($('.abas .on', v)); if (y) window.scrollTo(0, y);
    if (ev && document.activeElement === document.body && bus.hidden) v.focus({ preventScroll: true }); // teclado e leitor de tela seguem na tela nova
  } catch (e) { if (my !== token || off && off.recarrega()) return; console.error(e); v.innerHTML = `<h1>Esta tela não abriu</h1><p class="mut" style="margin:12px 0 20px">${esc(e.message)}</p><button class="btn p" onclick="location.reload()">Tentar de novo</button>`; }
}
// ao trocar de tela, se há versão nova pronta e nada em andamento, ela entra agora; senão a troca segue normal
addEventListener('hashchange', ev => { if (off && off.temNova()) off.atualiza().then(foi => { if (!foi) render(ev); }); else render(ev); });

addEventListener('corpus-sync', aplicarTema);

// Busca global
const gq = $('#gq'), gres = $('#gres'), bus = $('#busca'), busP = $('#busP'); let hl = 0, hits = [], volta = null;
function abreBusca() { volta = document.activeElement; bus.hidden = false; document.body.classList.add('travado'); gq.value = ''; hits = []; gres.innerHTML = ''; busP.innerHTML = ''; figQ = ''; gq.focus(); indice().catch(() => { }); doSearch(); }
function fechaBusca() { if (bus.hidden) return; bus.hidden = true; clearTimeout(figT); figN++; document.body.classList.remove('travado'); volta && volta.isConnected && volta.focus({ preventScroll: true }); }
// a peça do item escolhido: espera a mão parar, carrega e só então troca, para não piscar nem atrasar a digitação
let figQ = '', figT = 0, figN = 0;
function mostraFig(h, ms = 70) {
  const q = h.pc || (h.kind === 's' ? h.key : '') || h.fg || 'geral'; clearTimeout(figT); if (q === figQ) return; const my = ++figN;
  figT = setTimeout(async () => {
    const e = document.createElement('div'); let f = await figura(h).catch(() => ({ fg: h.fg })); if (my !== figN) return;
    if (f.src) { const im = new Image(); im.alt = ''; im.src = f.src; try { await im.decode(); } catch { f = { fg: h.fg || 'geral' }; } if (my !== figN) return; if (f.src) { e.className = 'bpc'; e.append(im); e.insertAdjacentHTML('beforeend', `<p class="nome ${f.n === h.n || h.n.includes(f.n) ? '' : 'dif'}">${esc(f.n.replace(/^M\. /, ''))}</p>`); } }
    if (!f.src) e.className = 'bpc peca'; busP.append(e); if (!f.src) await peca(e, f.fg || 'geral', { nome: false }); if (my !== figN && busP.childElementCount > 1) return e.remove();
    figQ = q; e.offsetWidth; e.classList.add('v'); for (const o of [...busP.children]) if (o !== e) { o.classList.remove('v'); setTimeout(() => o.remove(), 260); }
  }, ms);
}
function marca(i, rola) { hl = i; $$('button', gres).forEach((b, j) => { b.classList.toggle('hl', j === i); b.setAttribute('aria-selected', j === i); if (j === i) { if (rola) b.scrollIntoView({ block: 'nearest' }); gq.setAttribute('aria-activedescendant', b.id); } }); if (hits[i]) mostraFig(hits[i]); }
async function doSearch() {
  const q = gq.value.trim(); let ix; try { ix = await indice(); } catch { gres.innerHTML = '<p class="mut">A busca precisa de internet na primeira vez.</p>'; return; } if (q !== gq.value.trim() || bus.hidden) return;
  hits = q ? procura(ix, q) : recentes(ix, S.st.log); hl = 0;
  if (hits[0]) mostraFig(hits[0], q ? 70 : 0); else if (!q) mostraFig({ fg: 'geral' }, 0);
  gq.setAttribute('aria-expanded', !!hits.length); hits.length ? gq.setAttribute('aria-activedescendant', 'r0') : gq.removeAttribute('aria-activedescendant');
  gres.innerHTML = hits.length ? `${q ? '' : '<h2 id="rct">Vistas há pouco</h2>'}<div role="listbox" aria-label="${q ? 'Resultados' : 'Vistas há pouco'}">${hits.map((h, i) => `<button data-i="${i}" id="r${i}" role="option" aria-selected="${i === 0}" class="lin ${i === 0 ? 'hl' : ''}"><b>${esc(h.n)}</b><span>${esc(h.t)}</span></button>`).join('')}</div>` : q ? '<p class="mut">Nada encontrado. Tente só uma parte do nome.</p>' : '';
}
function goHit(h) { if (!h) return; lembra(h); fechaBusca(); if (h.go === '#flashcards') sessionStorage.setItem('corpus-focus', JSON.stringify({ kind: h.kind, key: h.key })); if (h.ach) sessionStorage.setItem('corpus-achar', h.ach); if (location.hash === h.go) { if (history.state?.peca) history.replaceState({ ...history.state, peca: null }, ''); render({}); } else location.hash = h.go; }
gq.addEventListener('input', doSearch);
bus.addEventListener('keydown', e => {
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) { e.preventDefault(); marca((hl + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length, true); }
  if (e.key === 'Enter' && e.target === gq) { e.preventDefault(); goHit(hits[hl]); } // senão o mesmo Enter aciona o botão da busca, que recebe o foco de volta
  if (e.key === 'Escape') fechaBusca();
  if (e.key === 'Tab') { const f = $$('input,button', bus).filter(x => x.offsetWidth); if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
});
gres.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) goHit(hits[+b.dataset.i]); });
gres.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('button[data-i]'); if (b && +b.dataset.i !== hl) marca(+b.dataset.i); });
$('#busBtn').onclick = abreBusca; $('#busX').onclick = fechaBusca;
addEventListener('keydown', e => { if (e.key === '/' && bus.hidden && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); abreBusca(); } });

// "Pular para o conteúdo": move o foco sem mexer no endereço (o #view levava ao Início)
$('.skip').onclick = e => { e.preventDefault(); const x = $('#view'); x.focus(); x.scrollIntoView({ block: 'start' }); };
$('#aiBtn').onclick = async () => (await import('./ai.js')).toggleAI();

// outro aparelho trouxe progresso novo: atualiza as telas de resumo (nunca no meio de uma sessão de cartões ou de uma prova)
const refaz = () => { const r = route(); if (['inicio', 'guia', 'progresso', 'teoria', 'flashcards', 'cadaver', 'simulados', 'configuracoes'].includes(r.name) && !r.arg && !document.body.matches('.quiz,.sess') && !document.activeElement?.matches('#view input,#view textarea') && !document.querySelector('.modal')) render(); };
on(letra); addEventListener('corpus-sync', refaz);
// de volta depois de um tempo: a conta de cartões do Início já mudou
let saiu = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) saiu = Date.now(); else if (saiu && Date.now() - saiu > 10 * 60000 && (route().name === 'inicio' || location.hash === '#guia')) render(); });

const ocioso = (f, ms = 0) => setTimeout(() => (window.requestIdleCallback || (g => g()))(f, { timeout: 5000 }), ms);
render().then(() => {
  // com a primeira tela pronta: o banco de cartões, as outras telas (para a troca ser imediata), a conta e o uso sem internet
  ocioso(async () => {
    await buildBank().then(separa).catch(() => { });
    for (const k of ['guia', 'flashcards', 'teoria', 'laboratorio', 'cadaver', 'simulados', 'progresso', 'biblioteca', 'configuracoes']) try { await baixa(k); } catch { }
    ocioso(() => { for (const u of ['css/gu_base.css', 'data/gu/gu.css', 'data/teoria/teoria.css']) fetch(u).catch(() => { }); });
  }, 100);
  // a conta Claude ou Google: quem já entrou neste aparelho sincroniza logo; quem nunca entrou não gasta dados com isso na abertura
  connect().then(mudou => { if (mudou) dispatchEvent(new Event('corpus-sync')); else letra(); });
  if (S.cloud && (S.conta !== false || !navigator.connection?.saveData)) ocioso(() => preparaLogin(), S.conta ? 300 : S.conta === null ? 2500 : 9000);
  if ('serviceWorker' in navigator && !window.claude && location.protocol === 'https:') ocioso(async () => { off = await import('./offline.js'); off.liga(); }, 1500);
});
