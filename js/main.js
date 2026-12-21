// Casca do aplicativo: navegação, rotas, busca global, tema e assistente.
import { $, $$, esc, ic, load, norm, toast } from './core.js';
import { S, initLocal, connect, on, save } from './store.js';
import { buildBank, counts, allCards } from './srs.js';
import { openAI, toggleAI } from './ai.js';

const NAV = [
  ['inicio', 'Início', 'home'], ['teoria', 'Anatomia teórica', 'book'], ['laboratorio', 'Laboratório prático', 'lab'],
  ['atlas', 'Atlas 3D', 'cube'], ['flashcards', 'Flashcards', 'cards'], ['cadaver', 'Cadáver', 'layers'], ['simulados', 'Simulados', 'exam'],
  ['progresso', 'Meu progresso', 'chart'], ['biblioteca', 'Materiais e biblioteca', 'library'], ['configuracoes', 'Configurações', 'gear']
];
const VIEWS = {
  inicio: () => import('./views/dashboard.js'), teoria: () => import('./views/teoria.js'), laboratorio: () => import('./views/lab.js'),
  atlas: () => import('./views/atlas.js'), flashcards: () => import('./views/flashcards.js'), cadaver: () => import('./views/cadaver.js'), simulados: () => import('./views/simulados.js'),
  progresso: () => import('./views/progresso.js'), biblioteca: () => import('./views/biblioteca.js'), configuracoes: () => import('./views/config.js')
};

let offline = '';
initLocal();
applyTheme();
const app = $('#app');
// o assistente de IA só funciona dentro do Claude: fora dele os botões somem
document.documentElement.classList.toggle('noai', !window.claude);
if (S.st.settings.side === 'col') app.classList.add('col');

const TABS = [['inicio', 'Início', 'home'], ['teoria', 'Teoria', 'book'], ['laboratorio', 'Lab', 'lab'], ['atlas', 'Atlas 3D', 'cube'], ['flashcards', 'Flashcards', 'cards']];
function navHTML(cur, due, list = NAV) {
  return list.map(([id, n, i], k) => `${list === NAV && k === 7 ? '<div class="sep"></div>' : ''}<a href="#${id}" class="${cur === id ? 'on' : ''}"${cur === id ? ' aria-current="page"' : ''} title="${n}">${ic(i)}<span>${n}</span>${id === 'flashcards' && due ? `<em class="badge">${due > 999 ? '999+' : due}</em>` : ''}</a>`).join('');
}
let dueCount = 0;
function paintNav() {
  const cur = route().name;
  $('#nav').innerHTML = navHTML(cur, dueCount);
  // menu do celular: só o que não está na barra inferior
  $('#snav').innerHTML = navHTML(cur, dueCount, NAV.filter(n => !TABS.some(t => t[0] === n[0])));
  $('#mnav').innerHTML = TABS.map(([id, n, i]) => `<a href="#${id}" class="${cur === id ? 'on' : ''}"${cur === id ? ' aria-current="page"' : ''}><span class="pi">${ic(i)}</span>${n}${id === 'flashcards' && dueCount ? `<em>${dueCount > 999 ? '999+' : dueCount}</em>` : ''}</a>`).join('');
  $('#menuBtn').classList.toggle('on', !TABS.some(t => t[0] === cur));
  const who = S.me && S.me.name ? S.me.name : (S.st.name || 'Estudante');
  $('#sidefoot').innerHTML = `<b style="color:var(--ink);font-size:12.5px">${esc(who)}</b><br>${S.mode === 'conta' ? (S.cloud ? 'Progresso salvo na nuvem' : 'Progresso salvo na sua conta') : S.cloud ? '<a href="#configuracoes">Entrar para sincronizar</a>' : 'Progresso salvo neste navegador'}${S.canEdit ? ' · Monitor' : ''}${offline ? `<br><span style="color:var(--ok)">${offline}</span>` : ''}`;
}
const openSheet = () => { $('#sheet').classList.add('on'); $('#sheetBg').classList.add('on'); $('#menuBtn').setAttribute('aria-expanded', 'true'); setTimeout(() => { const a = $('#snav a'); a && a.focus(); }, 60); };
const closeSheet = () => { if (!$('#sheet').classList.contains('on')) return; $('#sheet').classList.remove('on'); $('#sheetBg').classList.remove('on'); $('#menuBtn').setAttribute('aria-expanded', 'false'); };
$('#menuBtn').onclick = openSheet; $('#sheetX').onclick = closeSheet;
$('#sheetBg').onclick = closeSheet; $('#snav').addEventListener('click', closeSheet);
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
$('#collapse').onclick = () => { app.classList.toggle('col'); S.st.settings.side = app.classList.contains('col') ? 'col' : 'open'; save(); };

export function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'inicio';
  const name = Object.keys(VIEWS).find(v => h === v || h.startsWith(v + '-')) || 'inicio';
  return { name, arg: h.length > name.length ? h.slice(name.length + 1) : '' };
}
let cleanup = null, token = 0;
async function render() {
  const r = route(); const my = ++token;
  if (cleanup) { try { cleanup(); } catch { } cleanup = null; }
  paintNav(); closeSheet(); gres.classList.remove('on');
  // modo foco: sessão de cartões e prova sem a barra inferior
  document.body.classList.toggle('focus', (['flashcards', 'cadaver'].includes(r.name) && !!r.arg) || (r.name === 'laboratorio' && r.arg === 'prova'));
  const v = $('#view');
  v.className = 'view' + (r.name === 'atlas' ? ' full' : '');
  app.classList.toggle('col', r.name === 'atlas' || S.st.settings.side === 'col');
  const title = NAV.find(n => n[0] === r.name)[1];
  $('#crumb').innerHTML = `Corpus <span>/</span> <b>${esc(title)}</b>`;
  document.title = `${title} · Corpus`;
  try {
    const mod = await VIEWS[r.name]();
    if (my !== token) return;
    v.innerHTML = '';
    window.scrollTo(0, 0);
    cleanup = (await mod.render(v, r.arg)) || null;
  } catch (e) { console.error(e); v.innerHTML = `<div class="card pad"><h3>Não foi possível abrir esta tela</h3><p class="mut">${esc(e.message)}</p></div>`; }
}
addEventListener('hashchange', render);

// Tema
function applyTheme() { const t = S.st.settings.theme; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t; }
export function setTheme(t) { S.st.settings.theme = t; save(); applyTheme(); }
$('#themeBtn').onclick = () => {
  const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  setTheme(cur === 'dark' ? 'light' : 'dark'); toast(cur === 'dark' ? 'Tema claro' : 'Tema escuro');
};

// Busca global
let IDX = null;
async function index() {
  if (IDX) return IDX;
  const [mu, la, ne, st, mods, man, vi, a3] = await Promise.all([load('data/muscles.json'), load('data/landmarks.json'), load('data/neuro.json'), load('data/structures.json'), load('data/modules.json'), load('atlas/manifest.json'), load('data/visceras.json'), load('data/acidentes3d.json')]);
  const rg = await load('data/regioes.json').catch(() => ({ grupos: {}, r: [] }));
  const modOf = tag => (mods.mods.find(m => JSON.stringify(m).includes(tag)) || {}).id;
  const keys3d = new Set(); Object.values(man.groups).forEach(g => g.meshes.forEach(m => keys3d.add(m.k)));
  IDX = [
    ...mu.m.map(m => ({ t: 'Músculo · ' + mu.grupos[m.g], n: 'M. ' + m.n, s: norm(m.n + ' ' + (m.lat || '')), go: keys3d.has(m.id) ? '#atlas-' + m.id : '#teoria', key: m.id, kind: 'm' })),
    ...la.l.map(l => ({ t: 'Acidente ósseo · ' + l.osso + (a3.a[l.id] ? ' · 3D' : ''), n: l.n, s: norm(l.n + ' ' + l.osso), go: a3.a[l.id] ? '#atlas-acid:' + l.id : '#flashcards', kind: a3.a[l.id] ? 'a' : 'l', key: l.id })),
    ...ne.p.map(p => ({ t: 'Neuroanatomia · ' + p.grp, n: p.n, s: norm(p.n), go: '#teoria', kind: 'n', key: p.id })),
    ...Object.entries(st.s).map(([k, v]) => ({ t: 'Atlas 3D', n: v.n, s: norm(v.n), go: '#atlas-' + k, kind: 's', key: k })),
    ...vi.v.filter(x => !(x.k3 && st.s[x.k3] && norm(st.s[x.k3].n) === norm(x.n))).map(x => ({ t: vi.grupos[x.g], n: x.n, s: norm(x.n), go: '#teoria-' + (modOf('tab:visc:' + x.g) || ''), kind: 'v' })),
    ...rg.r.map(x => ({ t: 'Topografia · ' + rg.grupos[x.g], n: x.n, s: norm(x.n), go: '#teoria-' + (modOf('tab:topo:' + x.g) || ''), kind: 'v' })),
    ...mods.mods.map(m => ({ t: 'Módulo teórico', n: m.t, s: norm(m.t), go: '#teoria-' + m.id, kind: 'mod' }))
  ];
  return IDX;
}
const gq = $('#gq'), gres = $('#gres'); let hl = 0, hits = [];
async function doSearch() {
  const q = norm(gq.value); if (!q) { gres.classList.remove('on'); return; }
  const ix = await index();
  hits = ix.map(x => ({ x, sc: x.s === q ? 0 : x.s.startsWith(q) ? 1 : x.s.includes(q) ? 2 : q.split(' ').every(w => x.s.includes(w)) ? 3 : 9 })).filter(h => h.sc < 9).sort((a, b) => a.sc - b.sc || a.x.n.length - b.x.n.length).slice(0, 12).map(h => h.x);
  hl = 0;
  gres.innerHTML = hits.length ? hits.map((h, i) => `<button data-i="${i}" class="${i === 0 ? 'hl' : ''}"><span><b>${esc(h.n)}</b></span><span class="k">${esc(h.t)}</span></button>`).join('') : '<div class="empty sm">Nada encontrado.</div>';
  gres.classList.add('on');
}
function goHit(h) { if (!h) return; gres.classList.remove('on'); gq.value = ''; gq.blur(); location.hash = h.go; if (h.kind === 'm' || h.kind === 'l' || h.kind === 'n') sessionStorage.setItem('corpus-focus', JSON.stringify({ kind: h.kind, key: h.key })); }
gq.addEventListener('input', doSearch);
gq.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hl = (hl + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(1, hits.length); $$('button', gres).forEach((b, i) => b.classList.toggle('hl', i === hl)); }
  if (e.key === 'Enter') goHit(hits[hl]);
  if (e.key === 'Escape') { gres.classList.remove('on'); gq.blur(); }
});
gres.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) goHit(hits[+b.dataset.i]); });
addEventListener('click', e => { if (!e.target.closest('.gsearch')) gres.classList.remove('on'); });
addEventListener('keydown', e => { if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); gq.focus(); } });

$('#aiBtn').onclick = () => toggleAI();

async function refreshDue() { try { await buildBank(); dueCount = counts(allCards()).due; paintNav(); } catch { } }
on(() => { paintNav(); });
// outro aparelho trouxe progresso novo: atualiza as telas de resumo (nunca no meio de uma sessão de cartões ou de uma prova)
addEventListener('corpus-sync', () => { const r = route(); if (['inicio', 'progresso', 'teoria', 'flashcards', 'cadaver', 'simulados', 'configuracoes'].includes(r.name) && !r.arg) { refreshDue(); render(); } else refreshDue(); });
render();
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
