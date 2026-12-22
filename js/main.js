// Casca do aplicativo: navegação, rotas, busca global, tema e assistente.
import { $, $$, esc, ic, load, norm, toast, peca } from './core.js';
import { aplicar as aplicarTema, abrirPop, seletor } from './tema.js';
import { S, initLocal, connect, on, save } from './store.js';
import { buildBank, counts, allCards } from './srs.js';
import { openAI, toggleAI } from './ai.js';

const NAV = [['inicio', 'Início', 'home'], ['teoria', 'Teoria', 'book'], ['praticar', 'Praticar', 'cards'], ['atlas', 'Atlas', 'cube'], ['progresso', 'Progresso', 'chart']];
const PRATICA = ['flashcards', 'laboratorio', 'cadaver', 'simulados'];
const TIT = { inicio: 'Início', teoria: 'Teoria', flashcards: 'Flashcards', laboratorio: 'Prova prática', cadaver: 'Cadáver', simulados: 'Simulados', atlas: 'Atlas', progresso: 'Progresso', biblioteca: 'Biblioteca', configuracoes: 'Configurações' };
const VIEWS = {
  inicio: () => import('./views/dashboard.js'), teoria: () => import('./views/teoria.js'), laboratorio: () => import('./views/lab.js'),
  atlas: () => import('./views/atlas.js'), flashcards: () => import('./views/flashcards.js'), cadaver: () => import('./views/cadaver.js'), simulados: () => import('./views/simulados.js'),
  progresso: () => import('./views/progresso.js'), biblioteca: () => import('./views/biblioteca.js'), configuracoes: () => import('./views/config.js')
};

let offline = '';
initLocal();
aplicarTema();
const app = $('#app');
// o assistente de IA só funciona dentro do Claude: fora dele os botões somem
document.documentElement.classList.toggle('noai', !window.claude);
let dueCount = 0;
// pílula atrás da aba ativa: desliza até a nova posição
function pilula(anda) {
  for (const nav of [$('#nav'), $('#mnav')]) {
    const p = nav.querySelector('.pil'), a = nav.querySelector('a.on'); if (!p) continue; if (!a || !a.offsetWidth) { p.style.opacity = a ? p.style.opacity : 0; continue; }
    const novo = !p.dataset.ok; if (!anda || novo) p.style.transition = 'none'; p.style.width = a.offsetWidth + 'px'; p.style.height = a.offsetHeight + 'px'; p.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`; p.style.opacity = 1; p.dataset.ok = 1; if (!anda || novo) { p.offsetWidth; p.style.transition = ''; }
  }
}
function paintNav() {
  const r = route().name, cur = PRATICA.includes(r) ? 'praticar' : r;
  const N = $('#nav'), B = $('#mnav');
  if (!N.children.length) {
    N.innerHTML = '<i class="pil"></i>' + NAV.map(([id, n]) => `<a href="#${id === 'praticar' ? 'flashcards' : id}" data-n="${id}">${n}</a>`).join('');
    B.innerHTML = '<i class="pil"></i>' + NAV.map(([id, n, i]) => `<a href="#${id === 'praticar' ? 'flashcards' : id}" data-n="${id}"><span class="ics">${ic(i)}${ic(i + '-c')}</span>${n}</a>`).join('');
    new ResizeObserver(() => pilula(false)).observe(N); new ResizeObserver(() => pilula(false)).observe(B); document.fonts?.ready.then(() => pilula(false));
  }
  for (const a of $$('#nav a,#mnav a')) { const on = a.dataset.n === cur; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
  pilula(true);
  $('#ctaBtn').textContent = ((S.me && (S.me.name || S.me.email)) || S.st.name || 'E').trim()[0].toUpperCase();
}
// conta: quem está usando, onde o progresso fica salvo, aparência e as telas menos usadas
$('#ctaBtn').onclick = e => {
  const quem = (S.me && (S.me.name || S.me.email)) || S.st.name || 'Estudante', onde = S.mode === 'conta' ? (S.cloud ? 'Progresso salvo na nuvem' : 'Progresso salvo na sua conta') : 'Progresso salvo só neste navegador';
  abrirPop(e.currentTarget, `<div class="pq"><b>${esc(quem)}</b><span>${onde}${offline ? `<br>${offline}` : ''}</span></div>${S.cloud ? (S.uid ? '<div class="row"><button class="btn s" data-c="sync">Sincronizar</button><button class="btn g s" data-c="sair">Sair</button></div>' : '<button class="btn p" data-c="entrar">Entrar com Google</button>') : ''}<div id="popT"></div><nav><a href="#biblioteca">Biblioteca</a><a href="#configuracoes">Configurações</a></nav>`, p => {
    seletor(p.querySelector('#popT'));
    p.addEventListener('click', async ev => {
      const c = ev.target.closest('[data-c]')?.dataset.c; if (ev.target.closest('nav a')) return p._x(); if (!c) return;
      try {
        if (c === 'sync') { const { syncNow } = await import('./store.js'); await syncNow(); toast('Progresso sincronizado'); }
        const m = c === 'sync' ? null : await import('./cloud.js');
        if (c === 'entrar') await m.signIn(); if (c === 'sair') { await m.signOut(); toast('Você saiu. O progresso continua neste aparelho.'); }
      } catch (x) { toast('Não foi possível: ' + (x.code || x.message || x)); } p._x && p.isConnected && p._x();
    });
  });
};

export function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'inicio';
  if (h === 'praticar') return { name: 'flashcards', arg: '' };
  const name = Object.keys(VIEWS).find(v => h === v || h.startsWith(v + '-')) || 'inicio';
  return { name, arg: h.length > name.length ? h.slice(name.length + 1) : '' };
}
let cleanup = null, token = 0, antes = null;
const ORDEM = ['inicio', 'teoria', 'flashcards', 'laboratorio', 'cadaver', 'simulados', 'atlas', 'progresso'];
// Troca de tela: a nova é montada antes de aparecer e entra com um deslize curto na direção do menu.
function render(ev) {
  const r = route(), my = ++token, de = antes, raiz = document.documentElement; antes = r;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pesada = r.name === 'atlas' || (de && de.name === 'atlas'); // com o 3D do Atlas, fotografar a tela trava alguns aparelhos
  if (!de || !ev || calmo || pesada || document.hidden || !document.startViewTransition) { const p = pinta(r, my); if (de && ev && !calmo) $('#view').classList.add('entra'); return p; }
  const lado = de.name === r.name ? (!!r.arg - !!de.arg) : Math.sign(ORDEM.indexOf(r.name) - ORDEM.indexOf(de.name));
  raiz.dataset.vai = lado > 0 ? 'dir' : lado < 0 ? 'esq' : 'fica';
  const t = document.startViewTransition(() => Promise.race([pinta(r, my), new Promise(ok => setTimeout(ok, 320))]));
  t.ready.catch(() => { }); t.updateCallbackDone.catch(() => { }); t.finished.catch(() => { }).finally(() => { if (my === token) delete raiz.dataset.vai; });
}
async function pinta(r, my) {
  if (cleanup) { try { cleanup(); } catch { } cleanup = null; }
  paintNav(); fechaBusca();
  // modo foco: sessão de cartões e prova sem a barra inferior
  document.body.classList.toggle('focus', ['flashcards', 'cadaver'].includes(r.name) && !!r.arg); document.body.classList.remove('sess', 'quiz');
  // cada rota ganha um #view novo: o que ainda estava carregando na tela anterior escreve num elemento que já saiu
  const velho = $('#view'), v = velho.cloneNode(false); velho.replaceWith(v);
  v.className = 'view' + (r.name === 'atlas' ? ' full' : '');
  document.body.dataset.v = r.name + (r.arg ? '-x' : '');
  document.title = `${TIT[r.name]} · Corpus`;
  try {
    if (r.name === 'atlas') { const { libera } = await import('./vitrine.js'); libera(); }
    const mod = await VIEWS[r.name]();
    if (my !== token) return;
    v.innerHTML = '';
    window.scrollTo(0, 0);
    const fim = (await mod.render(v, r.arg)) || null;
    if (my !== token) { fim && fim(); return; }
    cleanup = fim;
  } catch (e) { if (my !== token) return; console.error(e); v.innerHTML = `<h1>Esta tela não abriu</h1><p class="mut" style="margin:12px 0 20px">${esc(e.message)}</p><button class="btn p" onclick="location.reload()">Tentar de novo</button>`; }
}
addEventListener('hashchange', render);

addEventListener('corpus-sync', aplicarTema);

// Busca global
let IDX = null;
async function index() {
  if (IDX) return IDX;
  const [mu, la, ne, st, mods, man, vi, a3] = await Promise.all([load('data/muscles.json'), load('data/landmarks.json'), load('data/neuro.json'), load('data/structures.json'), load('data/modules.json'), load('atlas/manifest.json'), load('data/visceras.json'), load('data/acidentes3d.json')]);
  const rg = await load('data/regioes.json').catch(() => ({ grupos: {}, r: [] }));
  const modOf = tag => (mods.mods.find(m => JSON.stringify(m).includes(tag)) || {}).id;
  const keys3d = new Set(); Object.values(man.groups).forEach(g => g.meshes.forEach(m => keys3d.add(m.k)));
  IDX = [
    ...mu.m.map(m => ({ t: 'Músculo, ' + mu.grupos[m.g].toLowerCase(), n: 'M. ' + m.n, s: norm(m.n + ' ' + (m.lat || '')), go: keys3d.has(m.id) ? '#atlas-' + m.id : '#teoria', key: m.id, kind: 'm', fg: 'muscular' })),
    ...la.l.map(l => ({ t: 'Acidente ósseo, ' + l.osso.toLowerCase(), n: l.n, s: norm(l.n + ' ' + l.osso), go: a3.a[l.id] ? '#atlas-acid:' + l.id : '#flashcards', kind: a3.a[l.id] ? 'a' : 'l', key: l.id, fg: 'esqueletico' })),
    ...ne.p.map(p => ({ t: p.grp, n: p.n, s: norm(p.n), go: '#teoria', kind: 'n', key: p.id, fg: 'nervoso' })),
    ...Object.entries(st.s).map(([k, v]) => ({ t: 'Atlas 3D', n: v.n, s: norm(v.n), go: '#atlas-' + k, kind: 's', key: k })),
    ...vi.v.filter(x => !(x.k3 && st.s[x.k3] && norm(st.s[x.k3].n) === norm(x.n))).map(x => ({ fg: (mods.mods.find(m => m.id === modOf('tab:visc:' + x.g)) || {}).cat, t: vi.grupos[x.g], n: x.n, s: norm(x.n), go: '#teoria-' + (modOf('tab:visc:' + x.g) || ''), kind: 'v' })),
    ...rg.r.map(x => ({ fg: 'topografica', t: rg.grupos[x.g], n: x.n, s: norm(x.n), go: '#teoria-' + (modOf('tab:topo:' + x.g) || ''), kind: 'v' })),
    ...mods.mods.map(m => ({ fg: m.cat, t: 'Teoria', n: m.t, s: norm(m.t), go: '#teoria-' + m.id, kind: 'mod' }))
  ];
  return IDX;
}
const gq = $('#gq'), gres = $('#gres'), bus = $('#busca'); let hl = 0, hits = [], volta = null;
function abreBusca() { volta = document.activeElement; bus.hidden = false; document.body.classList.add('travado'); gq.value = ''; hits = []; gres.innerHTML = ''; gq.focus(); index().catch(() => { }); figBusca = ''; mostraFig('geral'); }
let figBusca = ''; function mostraFig(c) { if (!c || c === figBusca) return; figBusca = c; peca($('#busP'), c, { nome: false }); }
function fechaBusca() { if (bus.hidden) return; bus.hidden = true; document.body.classList.remove('travado'); volta && volta.isConnected && volta.focus({ preventScroll: true }); }
async function doSearch() {
  const q = norm(gq.value); if (!q) { hits = []; gres.innerHTML = ''; return; }
  const ix = await index(); if (q !== norm(gq.value)) return;
  hits = ix.map(x => ({ x, sc: x.s === q ? 0 : x.s.startsWith(q) ? 1 : x.s.includes(q) ? 2 : q.split(' ').every(w => x.s.includes(w)) ? 3 : 9 })).filter(h => h.sc < 9).sort((a, b) => a.sc - b.sc || a.x.n.length - b.x.n.length).slice(0, 12).map(h => h.x);
  hl = 0; if (hits[0]) mostraFig(hits[0].fg);
  gres.innerHTML = hits.length ? hits.map((h, i) => `<button data-i="${i}" class="lin ${i === 0 ? 'hl' : ''}"><b>${esc(h.n)}</b><span>${esc(h.t)}</span></button>`).join('') : '<p class="mut">Nada encontrado. Tente outra grafia ou só uma parte do nome.</p>';
}
function goHit(h) { if (!h) return; fechaBusca(); location.hash = h.go; if (h.go === '#flashcards') sessionStorage.setItem('corpus-focus', JSON.stringify({ kind: h.kind, key: h.key })); }
gq.addEventListener('input', doSearch);
bus.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hl = (hl + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(1, hits.length); $$('button', gres).forEach((b, i) => { b.classList.toggle('hl', i === hl); if (i === hl) b.scrollIntoView({ block: 'nearest' }); }); }
  if (e.key === 'Enter' && e.target === gq) goHit(hits[hl]);
  if (e.key === 'Escape') fechaBusca();
  if (e.key === 'Tab') { const f = $$('input,button', bus); if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
});
gres.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) goHit(hits[+b.dataset.i]); });
$('#busBtn').onclick = abreBusca; $('#busX').onclick = fechaBusca;
addEventListener('keydown', e => { if (e.key === '/' && bus.hidden && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); abreBusca(); } });

$('#aiBtn').onclick = () => toggleAI();

async function refreshDue() { try { await buildBank(); dueCount = counts(allCards()).due; paintNav(); } catch { } }
on(() => { paintNav(); });
// outro aparelho trouxe progresso novo: atualiza as telas de resumo (nunca no meio de uma sessão de cartões ou de uma prova)
addEventListener('corpus-sync', () => { const r = route(); if (['inicio', 'progresso', 'teoria', 'flashcards', 'cadaver', 'simulados', 'configuracoes'].includes(r.name) && !r.arg && !document.body.matches('.quiz,.sess')) { refreshDue(); render(); } else refreshDue(); });
render();
// deixa as outras telas prontas, para a troca ser imediata
setTimeout(() => (window.requestIdleCallback || (f => f()))(async () => { for (const k of ['teoria', 'flashcards', 'laboratorio', 'cadaver', 'simulados', 'progresso']) try { await VIEWS[k](); } catch { } }), 1200);
refreshDue(); setInterval(refreshDue, 60000);
// App instalável e offline (só fora do Claude, ex.: GitHub Pages)
if ('serviceWorker' in navigator && !window.claude && location.protocol === 'https:') {
  const hadCtl = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
    r.update().catch(() => { }); setInterval(() => r.update().catch(() => { }), 30 * 60000);
    // quando sai uma versão nova, recarrega uma vez para usá-la
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtl && !reloaded) { reloaded = true; location.reload(); } });
    const upd = () => { offline = navigator.serviceWorker.controller ? 'Pronto para usar sem internet' : 'Salvando para usar sem internet…'; paintNav(); };
    upd(); navigator.serviceWorker.addEventListener('controllerchange', upd);
    navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.t === 'pronto') { offline = 'Pronto para usar sem internet'; paintNav(); } if (e.data && e.data.t === 'progresso') { offline = `Salvando para usar sem internet… ${e.data.p}%`; paintNav(); } });
  }).catch(() => { });
}
connect().then(() => { refreshDue(); if (route().name === 'inicio') render(); });
export { openAI, refreshDue };
