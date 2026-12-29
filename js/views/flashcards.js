// Flashcards: baralhos por sistema, repetição espaçada (SM-2), criação de cartões e baralhos.
import { $, $$, esc, ic, toast, modal, uid, abas, fonte, load, fatias, respiro } from '../core.js';
import { corpo } from '../corpo.js';
import { S, save, setLast } from '../store.js';
import { buildBank, decks, counts, sessao, treino, preview, fmtIvl, isDue, amanha, CATS, allCards, novosHoje, tarefaCartoes, maisErrados, foraDoGuia, voltaGuia } from '../srs.js';
import { pinPct } from '../pins.js';
import { judge, indice, aquece as aqueceNomes } from '../answer.js';
import { relogio, mmss, aSeguir, nomeVolta } from '../andamento.js';
import { guia, nomeMod, fezTarefa } from '../guia.js';
import { palco, ligaLista, seletor } from '../palco.js';

export async function render(v, arg) {
  await buildBank();
  if (arg === 'dez') return study(v, { id: 'dez', n: 'Sessão de 10 minutos', cards: allCards(), min: 10 });
  if (arg === 'peca') { let p; try { p = JSON.parse(sessionStorage.getItem('corpus-peca')); } catch { } const ids = new Set(p && p.ids), cs = allCards().filter(c => ids.has(c.id)); if (cs.length) return study(v, { id: 'peca', n: p.n, cards: cs, peca: true }, p.volta); return semRota(v); } // uma estrutura só (vem da ficha do Atlas)
  if (arg === 'tudo') return study(v, { id: 'tudo', n: 'Todos os pendentes', cards: allCards() });
  if (arg && arg.startsWith('g-')) { const g = arg.slice(2), M = await load('data/muscles.json'), ks = new Set(M.m.filter(m => m.g === g).map(m => m.id)); if (ks.size) return study(v, { id: arg, n: M.grupos[g].split(' · ').pop(), cards: allCards().filter(c => /^m:/.test(c.id) && ks.has(c.k)) }); } // um grupo de músculos (vem do Progresso)
  if (/^guia-/.test(arg)) return doGuia(v, arg);
  if (arg) { const d = decks().find(x => x.id === arg); if (d) return study(v, d); return semRota(v); }
  const D = decks(); await respiro(); if (v.isConnected) return home(v, D); // separar os baralhos e montar a tela em duas tarefas
}

// tarefa de hoje do guia de estudos: só os cartões dela. Sem guia ativo, a tela de Praticar
function doGuia(v, arg) {
  const [, tipo, mod = '', dia = ''] = arg.match(/^guia-(\w+):?([^:]*):?(.*)$/) || [], volta = voltaGuia();
  if (tipo === 'aquece') { const t = maisErrados(); if (t && t.cards.length) return study(v, { id: arg, n: 'Aquecimento', cards: t.cards, guia: t.item, op: null }, volta); }
  else if (tipo === 'resto' && guia()) { const cards = foraDoGuia(); if (cards.length) return study(v, { id: arg, n: 'Outras matérias', cards, resto: true }, volta); }
  else if (tipo === 'rev' || tipo === 'novos' && mod) { const t = tarefaCartoes(tipo, mod, dia); if (t) return study(v, { id: arg, n: mod ? nomeMod(mod) : 'Revisão da prova', cards: t.cards, guia: t.item, op: t.op }, volta); }
  return semRota(v);
}

// baralho que não existe mais (excluído aqui ou em outro aparelho): a tela de Praticar, com o endereço e a barra dela
const semRota = v => { history.replaceState(null, '', '#flashcards'); document.body.classList.remove('focus'); document.body.dataset.v = 'flashcards'; return home(v); };

// assuntos da tela: [título, baralhos]; os de fotos ficam na aba Prova prática (js/views/lab.js)
const GRUPOS = [['Músculos', ['ms-mus', 'mi-mus', 'tr-mus', 'cp-mus', 'inerv']], ['Ossos', ['acid-ms', 'acid-mi', 'acid-cr', 'acid-tr', 'acid', 'osteo']], ['Sistema nervoso', ['tronco', 'nervos', 'neurofn', 'embrio', 'gincana']], ['Vísceras e regiões', ['cardio', 'resp', 'diges', 'endo', 'linf', 'sent', 'irrig', 'topo']]];
export const FOTOS = ['pratica', 'pratica2', 'cadernos', 'cad-cardio', 'cad-resp', 'cad-dig', 'cad-osso', 'cad-neuro', 'cad-histo', 'cad-gu', 'pecas', 'pecas2', 'vasos'];
const CURTO = { 'ms-mus': 'Membro superior', 'mi-mus': 'Membro inferior', 'tr-mus': 'Tronco', 'cp-mus': 'Cabeça e pescoço', inerv: 'Só inervação', 'acid-ms': 'Membro superior', 'acid-mi': 'Membro inferior', 'acid-cr': 'Crânio e face', 'acid-tr': 'Coluna, tórax e pelve', acid: 'Todos os acidentes', osteo: 'Pranchas da turma', tronco: 'Tronco e cerebelo em 3D', neurofn: 'Função de cada parte', embrio: 'Embriologia', gincana: 'Gincana', cardio: 'Cardiovascular', resp: 'Respiratório', diges: 'Digestório', endo: 'Endócrino', linf: 'Linfático', irrig: 'Irrigação das vísceras', pratica: 'Todas as estações', pratica2: 'Pranchas da prática 2', cadernos: 'Fotos dos cadernos', pecas: 'Gênito-urinário', pecas2: 'Vasos, coração e respiratório', vasos: 'Revisão de vasos', 'cad-cardio': 'Cardiovascular', 'cad-resp': 'Respiratório', 'cad-dig': 'Digestório', 'cad-osso': 'Ossos e articulações', 'cad-neuro': 'Neuroanatomia', 'cad-histo': 'Histologia', 'cad-gu': 'Urinário e genital' };
const conta = d => d._t ||= tres(d.cards); // a conta de um baralho vale enquanto a tela está aberta (decks() devolve objetos novos)
export function tres(cards) { const now = Date.now(); let rv = 0, ap = 0, nw = 0; for (const c of cards) { const s = S.st.srs[c.id]; if (!s) nw++; else if (isDue(s, now)) { if (s.s === 'learn') ap++; else rv++; } } return { rv, ap, nw }; }
// uma linha por baralho: nome e, à direita, o que vence hoje ou o total
export const linha = (d, href, extra = '') => { const t = conta(d), due = t.rv + t.ap; return `<div class="dk"><a class="lin ${due ? 'due' : ''}" data-d="${esc(d.id)}" href="${href}"><b>${esc(CURTO[d.id] || d.n)}</b><span class="num">${due ? `${due} hoje` : d.cards.length}</span></a>${extra}</div>`; };
// num grupo, os baralhos com revisão vencida vêm primeiro
export const pendentes = ds => { const p = d => { const t = conta(d); return t.rv + t.ap > 0; }; return [...ds.filter(p), ...ds.filter(d => !p(d))]; };
// quantos cartões vencem hoje num grupo de baralhos, sem contar duas vezes o que está em mais de um
export const hojeEm = ds => { const m = new Map(); for (const d of ds) for (const c of d.cards) m.set(c.id, c); const t = tres([...m.values()]); return t.rv + t.ap; };
const maisCheio = ds => { let x = null, n = 0; for (const d of ds) { const t = conta(d), k = t.rv + t.ap; if (k > n) { n = k; x = d; } } return x || ds[0]; };

// o que acende para cada baralho: região dos músculos (m), do esqueleto (o) ou a figura do sistema (f)
const M = ['ms', 'mi', 'tr', 'pc', 'cb'], O = ['ms', 'mi', 'tr', 'cr'];
const CENA = { 'ms-mus': { m: 'ms' }, 'mi-mus': { m: 'mi' }, 'tr-mus': { m: 'tr' }, 'cp-mus': { m: ['cb', 'pc'], n: 1 }, inerv: { m: M }, 'acid-ms': { o: 'ms' }, 'acid-mi': { o: 'mi' }, 'acid-tr': { o: 'tr' }, 'acid-cr': { o: 'cr' }, acid: { o: O }, osteo: { o: O }, tronco: { f: 'nervoso' }, nervos: { f: 'nervoso' }, neurofn: { f: 'neuroanatomia' }, embrio: { f: 'neuroanatomia' }, gincana: { f: 'neuroanatomia' }, cardio: { f: 'cardiovascular' }, resp: { f: 'respiratorio' }, diges: { f: 'digestorio' }, endo: { f: 'endocrino' }, linf: { f: 'linfatico' }, sent: { f: 'sentidos' }, irrig: { f: 'cardiovascular' }, topo: { f: 'topografica' } };
const DO_CORPO = { m: { ms: 'ms-mus', mi: 'mi-mus', tr: 'tr-mus', pc: 'cp-mus', cb: 'cp-mus' }, o: { ms: 'acid-ms', mi: 'acid-mi', tr: 'acid-tr', cr: 'acid-cr' } };
let assunto = ''; // assunto aberto na tela estreita: voltar de um baralho devolve o mesmo

function home(v, todosD = decks()) {
  const D = todosD.filter(d => !d.aba), T = tres(allCards()), nwHoje = Math.min(T.nw, novosHoje()), tot = T.rv + T.ap + nwHoje;
  const focus = sessionStorage.getItem('corpus-focus'); sessionStorage.removeItem('corpus-focus');
  const usados = new Set([...GRUPOS.flatMap(g => g[1]), ...FOTOS]), meus = D.filter(d => !usados.has(d.id));
  const G = GRUPOS.map(([n, ids]) => [n, ids.map(id => D.find(d => d.id === id)).filter(Boolean)]); if (meus.length) G.push(['Meus baralhos', meus]);
  const curto = { 'Sistema nervoso': 'Nervoso', 'Vísceras e regiões': 'Vísceras', 'Meus baralhos': 'Meus' }, todos = G.flatMap(g => g[1]), dono = id => (G.find(g => g[1].some(d => d.id === id)) || G[0])[0];
  if (!G.some(g => g[0] === assunto)) assunto = dono(maisCheio(todos).id);
  const lin = d => linha(d, '#flashcards-' + esc(d.id), d.custom ? `<button class="btn g s" data-del="${esc(d.custom.id)}" aria-label="Excluir o baralho ${esc(d.n)}">Excluir</button>` : '');
  v.innerHTML = `<div class="prt fch"><div class="prt-a"><h1>Praticar</h1>${abas('flashcards')}
  <div class="hj"><p class="g">${tot ? `${tot} para hoje` : 'Tudo em dia por hoje'}</p>${tot ? '<a class="btn p" href="#flashcards-tudo">Revisar agora</a>' : ''}</div></div>
  <div class="prt-p"><div id="plc"></div><a class="plc-n" id="plcN" tabindex="-1" aria-hidden="true"></a></div>
  <div class="prt-b">${seletor(G.map(([n, ds]) => [n, curto[n] || n, hojeEm(ds)]), assunto)}<div class="grs">${G.map(([n, ds]) => `<section data-s="${n}" class="${n === assunto ? 'on' : ''}"><h2>${n}</h2>${pendentes(ds).map(lin).join('')}</section>`).join('')}</div>
  <div class="row cria"><button class="btn g" id="newCard">Criar cartão</button><button class="btn g" id="newDeck">Criar baralho</button></div></div></div>`;
  let cur = '';
  const nome = d => { const g = dono(d.id), t = conta(d), h = t.rv + t.ap; return `<b>${esc(CURTO[d.id] || d.n)}</b><span>${curto[g] || g}, ${h ? `${h} hoje` : `${d.cards.length} cartões`}</span>`; };
  const muda = id => {
    if (id === cur) return; const d = todos.find(x => x.id === id); if (!d) return; cur = id; P.mostra(CENA[id] || { f: 'geral' });
    $$('.prt-b [data-d]', v).forEach(a => a.classList.toggle('foco', a.dataset.d === id)); const n = $('#plcN', v); n.innerHTML = nome(d); n.href = '#flashcards-' + id; n.classList.remove('vem'); n.offsetWidth; n.classList.add('vem');
  };
  const doCorpo = (g, k) => g && DO_CORPO[k][g.split('-')[0]];
  const P = palco($('#plc', v), { ao: (g, k) => { const id = doCorpo(g, k); if (id) { muda(id); location.hash = 'flashcards-' + id; } }, passa: (g, k) => { const id = doCorpo(g, k); id && muda(id); } });
  const abre = n => { assunto = n; $$('.assu button', v).forEach(b => b.setAttribute('aria-pressed', b.dataset.a === n)); $$('.grs section', v).forEach(s => s.classList.toggle('on', s.dataset.s === n)); muda(maisCheio(G.find(g => g[0] === n)[1]).id); };
  $$('.assu button', v).forEach(b => b.onclick = () => abre(b.dataset.a)); ligaLista(v, muda); abre(assunto);
  $$('[data-del]', v).forEach(b => b.onclick = () => { const d = S.st.custom.decks.find(x => x.id === b.dataset.del); const m = modal(`<h2>Excluir “${esc(d.n)}”?</h2><p class="mut">Os cartões continuam nos outros baralhos.</p><div class="row"><span class="sp"></span><button class="btn g" data-close>Cancelar</button><button class="btn bad" id="ok">Excluir</button></div>`); m.el.querySelector('#ok').onclick = () => { S.st.custom.decks = S.st.custom.decks.filter(x => x.id !== b.dataset.del); save(); m.close(); refaz(); toast('Baralho excluído'); }; });
  const refaz = () => { P.solta(); home(v); };
  $('#newCard', v).onclick = () => cardForm(refaz);
  $('#newDeck', v).onclick = () => deckForm(refaz);
  if (focus) { try { const f = JSON.parse(focus); const c = allCards().find(c => c.k === f.key); if (c) browse({ n: 'Resultado da busca', cards: allCards().filter(x => x.k === f.key) }); } catch { } }
  fimHome = P.solta; return () => fimHome();
}
let fimHome = () => { };

// imagens já baixadas e decodificadas (a do cartão, a da resposta e as do próximo), para a troca ser imediata
const prontas = new Map();
function prepara(u) {
  if (!u) return null; let p = prontas.get(u); if (p) { prontas.delete(u); prontas.set(u, p); return p; }
  const im = new Image(); im.alt = 'Imagem do cartão'; im.draggable = false;
  p = { im, u, ok: false }; p.vai = fonte(u).then(s => { im.src = s; return im.decode(); }).then(() => { p.ok = true; }).catch(e => { if (im.naturalWidth) { p.ok = true; return; } prontas.delete(u); throw e; }); p.vai.catch(() => { });
  prontas.set(u, p); if (prontas.size > 8) prontas.delete(prontas.keys().next().value); return p;
}
// ---------- a peça do cartão: gesso com a estrutura em coral, sangrando no painel ----------
const slug = u => (String(u).match(/cv[ao]-[\w-]+/) || [''])[0];
// renders que acendem outra estrutura (o de reserva em data/pecas.json): melhor sem figura do que com a figura errada
const FALSA = { 'cva-valva-mitral': ['pericardio', 'atrio-direito', 'atrio-esquerdo', 'ventriculo-direito', 'ventriculo-esquerdo', 'sistema-conducao'], 'cva-arco-da-aorta': ['aorta-toracica', 'aorta-abdominal'], 'cva-veia-esplenica': ['veia-porta'], 'cva-lobo-inferior-do-pulmao': ['pleuras', 'pulmao-direito', 'hilo-pulmao'], 'cva-estomago': ['peritonio'] };
const PECA = new Map(), PONTO = new Map(), PARTE = new Map(), QUEBROU = new Set(); let CORPO = null, GRUPO = null;
async function ligaPecas(cards) {
  const [P, mu, cp] = await Promise.all([load('data/pecas.json'), load('data/muscles.json'), load('data/corpo.json')].map(p => p.catch(() => null)));
  if (P) for (const t in P) for (const k in P[t]) if (t === 'l' && P[t][k].pt) PONTO.set(slug(P[t][k].img), P[t][k].pt);
  GRUPO ||= new Map((mu ? mu.m : []).map(m => [m.id, m.g])); CORPO = cp;
  if (!PARTE.size) for (const c of allCards()) if (/^cva:/.test(c.id)) PARTE.set(slug(c.img), c.b);
  // o mesmo que pecaDe() do core.js, sem uma promessa por cartão
  if (P) for (const c of cards) { if (c.img || PECA.has(c.id)) continue; const [t, i] = c.id.replace(/^g:/, '').split(':'), p = (P[{ m: 'm', l: 'l', vi: 'v', n: 'n' }[t]] || {})[i]; if (p && !(FALSA[slug(p.img)] || []).includes(c.id.split(':')[1])) PECA.set(c.id, p); }
}
const plano = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)|^(glandula|arteria|parte|lobulo) |mao|pe$|\bd[aoe]s?\b/g, '').replace(/[^a-z]/g, '');
// quando o render mostra só uma parte do que se pergunta, a prancha diz qual
const parte = c => { const n = PARTE.get(slug(PECA.get(c.id).img)); if (!n || !c.name) return ''; const a = plano(n), b = plano(c.name); return a === b || a.startsWith(b) && !n.includes(',') ? '' : n; };
const arte = c => {
  if (c.img) return /cadaver\/atlas|cv[ao]-/.test(c.img) ? { t: 'peca', id: true, img: c.img, pt: /^cvo:/.test(c.id) ? c.pt || PONTO.get(slug(c.img)) : null } : { t: 'foto' };
  const p = PECA.get(c.id); return p && !QUEBROU.has(p.img) ? { t: 'peca', ...p, so: !/^l:/.test(c.id), oculta: c.cat === 'oi', leg: parte(c) } : { t: 'letra' };
};
const livre = f => (window.requestIdleCallback || (g => setTimeout(g, 120)))(f, { timeout: 1500 });
const aquece = c => { if (!c) return; const a = arte(c); if (a.t === 'peca') { [a.img, a.ap].forEach(prepara); const p = prepara(a.img); p.vai.then(() => livre(() => caixa(p)), () => { }); } else prepara(c.img); prepara(c.img2); if (a.oculta && !a.ap) gesso(c); };
// caixa do que está em coral, em frações da imagem: é o que a composição põe no centro
const CAIXA = new Map(); // por endereço da imagem: ler os pixels custa caro, então é feito uma vez e, no próximo cartão, com a tela livre
function caixa(p) {
  if (!p.cx) { const v = CAIXA.get(p.u); if (v) [p.cx, p.coral] = v; } if (p.cx) return p.cx; const w = 100, h = 80, k = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = k.getContext('2d', { willReadFrequently: true }); let a = 1, b = 1, c = 0, d = 0;
  try { x.drawImage(p.im, 0, 0, w, h); const D = x.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) { const r = D[i * 4], g = D[i * 4 + 1]; if (D[i * 4 + 3] > 128 && r > 110 && r > g * 1.42 && r > D[i * 4 + 2] * 1.55) { const X = i % w / w, Y = (i / w | 0) / h; a = Math.min(a, X); b = Math.min(b, Y); c = Math.max(c, X + 1 / w); d = Math.max(d, Y + 1 / h); } } } catch { }
  p.coral = c > a; p.cx = c > a ? [a, b, c, d] : [.3, .3, .7, .7]; CAIXA.set(p.u, [p.cx, p.coral]); return p.cx;
}
// corpo em gesso, sem nada aceso, na altura da região: a frente de origem e inserção enquanto não há o gesso da própria peça
function gesso(c) { const g = GRUPO.get(c.k), G = CORPO && CORPO.m[g]; if (!G) return null; const v = G.c && (!G.f || G.c.w * G.c.h > G.f.w * G.f.h * 1.6) ? 'c' : 'f', B = CORPO.base[v], l = G[v]; prepara(B.img); return { img: B.img, r: B.w / B.h, y: l.y + l.h / 2 }; }
const topoDe = b => parseFloat(getComputedStyle(b).getPropertyValue('--topo')) || 0;
function some(im, x, y, w, h, W, H, topo, lados = true) { // dissolve a borda que cairia no meio do painel e a que fica sob o cabeçalho
  const p = v => v.toFixed(1) + 'px', f = (i, f0, n) => `linear-gradient(${i},transparent ${p(f0)},#000 ${p(f0 + n)})`, M = [], n = Math.min(90, h * .14);
  if (topo) M.push(f('to bottom', Math.max(0, -y) + topo * .3, topo * 1.3)); else if (y > 1) M.push(f('to bottom', 0, n)); if (y + h < H - 1) M.push(f('to top', 0, n)); if (lados && x > 1) M.push(f('to right', 0, n)); if (lados && x + w < W - 1) M.push(f('to left', 0, n));
  im.style.webkitMaskImage = im.style.maskImage = M.join(',') || 'none'; im.style.webkitMaskComposite = 'source-in'; im.style.maskComposite = 'intersect';
}
function compoe(b, c, a) {
  const W = b.clientWidth, H = b.clientHeight, p = prepara(a.img); if (!W || !H || !p.ok) return; const topo = topoDe(b), util = H - topo, bx = [...caixa(p)], R = p.im.naturalWidth / p.im.naturalHeight || 1.25;
  if (a.pt) { bx[0] = Math.min(bx[0], a.pt[0]); bx[1] = Math.min(bx[1], a.pt[1]); bx[2] = Math.max(bx[2], a.pt[0]); bx[3] = Math.max(bx[3], a.pt[1]); }
  const enche = Math.max(H, W / R), cabeIn = Math.min(util, W / R), h = Math.max(cabeIn, Math.min(enche, util * .88 / (bx[3] - bx[1]), W * .9 / R / (bx[2] - bx[0]))), w = h * R;
  const poe = (t, alvo, m, ini = 0) => t >= m - ini ? Math.min(ini, Math.max(m - t, alvo)) : Math.min(m - t, Math.max(ini, alvo));
  const x = poe(w, W / 2 - (bx[0] + bx[2]) / 2 * w, W), y = h >= H ? poe(h, topo + util / 2 - (bx[1] + bx[3]) / 2 * h, H) : Math.min(H - h, Math.max(topo * .5, topo + util / 2 - (bx[1] + bx[3]) / 2 * h));
  for (const im of $$('.pca>.gs,.pca>.co', b)) { im.style.cssText = `width:${w}px;height:${h}px;left:${x}px;top:${y}px`; some(im, x, y, w, h, W, H, topo, a.pt || !/cvo-/.test(a.img)); }
  const ln = $('.ln', b); if (!ln) return; const px = x + a.pt[0] * w, py = Math.min(H - 24, Math.max(topo + 44, y + a.pt[1] * h)), pad = W < 560 ? 20 : 40, dir = px > W / 2 ? W - px > 110 : px < 110, fimL = dir ? W - pad : pad, nm = $('.nm:not(.leg)', b);
  $('.pt', b).style.cssText = `left:${px}px;top:${py}px`; ln.style.cssText = `top:${py}px;left:${Math.min(px, fimL)}px;width:${Math.abs(fimL - px)}px;transform-origin:${dir ? 0 : 100}% 0`; nm.style.cssText = `bottom:${H - py + 7}px;max-width:${Math.max(120, Math.abs(fimL - px) - 14)}px;${dir ? `right:${pad}px;text-align:right` : `left:${pad}px`}`;
}
function poePeca(b, c, a, { depois, falha } = {}) {
  const pc = $('.pca', b), L = [a.ap, a.img].filter(Boolean).map(prepara), g = a.oculta && !a.ap && gesso(c);
  if (g) { const p = prepara(g.img), f = () => { if (!pc.isConnected) return; const im = p.im; im.alt = ''; im.className = 'gz'; pc.prepend(im); const pos = () => { const W = b.clientWidth, H = b.clientHeight, h = H * 1.9, w = h * g.r, topo = topoDe(b), y = Math.min(topo * 1.4, Math.max(H - h, (H + topo) / 2 - g.y * h)); im.style.cssText = `width:${w}px;height:${h}px;left:${(W - w) / 2}px;top:${y}px`; some(im, 0, y, W, h, W, H, topo); }; pos(); b._gz = pos; }; p.ok ? f() : p.vai.then(f, () => { }); }
  const f = () => { if (!pc.isConnected) return; L.forEach((p, i) => { p.im.alt = ''; p.im.className = a.ap && !i ? 'gs' : 'co'; pc.append(p.im); }); caixa(L.at(-1)); if (a.so && L.at(-1).coral) { a.pt = null; $$('.ln,.pt,.nm:not(.leg)', b).forEach(x => x.remove()); } compoe(b, c, a); // com a estrutura já em coral a linha sobra; sem coral (câmaras do coração) é ela que aponta
    pc.classList.remove('esp'); depois && depois(); };
  L.every(p => p.ok) ? f() : Promise.all(L.map(p => p.vai)).then(f, () => pc.isConnected && falha && falha());
}
// imagem do cartão, com tarjas e alfinete em %; rev = já respondido
function foto(c, rev) {
  return `<div class="iw esp">${(c.masks || []).map((b, i) => `<span class="cmask ${i === c.hi ? 'hi' + (rev ? ' rev' : '') : ''}" style="left:${b[0]}%;top:${b[1]}%;${rev && i === c.hi ? `min-width:${b[2]}%;min-height:${b[3]}%;max-width:60%` : `width:${b[2]}%;height:${b[3]}%`}">${i === c.hi ? (rev ? esc(c.b) : '?') : ''}</span>`).join('')}${c.pin ? pinPct(c.pin[0], c.pin[1], rev ? '' : '?') : ''}</div>`;
}
// põe a imagem no lugar; a imagem ocupa o painel sem cortar nada (as tarjas dependem da proporção)
function poeImg(host, u, { clone, depois, falha } = {}) {
  const w = $('.iw', host), p = prepara(u); if (!w || !p) return;
  const f = () => { if (!w.isConnected) return; const velha = $('img', w), im = clone ? p.im.cloneNode() : p.im; velha ? velha.replaceWith(im) : w.prepend(im); w.classList.remove('esp'); depois && depois(im); };
  p.ok ? f() : p.vai.then(f, () => w.isConnected && falha && falha());
}
const cabe = (b, im) => { const r = im.naturalWidth / im.naturalHeight; if (!r) return; const W = b.clientWidth, H = b.clientHeight - topoDe(b), w = Math.min(W, H * r); im.style.width = w + 'px'; im.style.height = w / r + 'px'; };

const IDENT = /^Qual (estrutura|osso|músculo|acidente|é o nome)/; // só faz sentido digitar o nome quando a pergunta é o nome
// a pergunta em duas vozes: a estrutura e o que se pede dela. "Inervação do músculo | peitoral maior", "Fossa ilíaca (ílio) | O que se fixa aqui?"
const mai = t => t.charAt(0).toUpperCase() + t.slice(1);
function vozes(c) {
  if (c.img || c.cat === 'cu') return { f: c.f }; let m = c.f.match(/^(Origem|Inserção|Inervação|Ação) (d[oe]s? músculos?) (.+)$/); if (m) return { antes: `${m[1]} ${m[2]}`, n: m[3], q: m[1] };
  m = c.f.match(/^([^:]{3,110}): ([^:]+)$/); if (!m) return { f: c.f }; const k = m[1].match(/^([^(]+?)( \(.+\))$/); return { n: k ? k[1] : m[1], par: k ? k[2] : '', q: mai(m[2]) };
}
const pergunta = c => { const p = vozes(c); return p.f ? esc(p.f) : `${p.antes ? `<span>${esc(p.antes)}</span> ` : ''}${esc(p.n)}${p.par ? `<small>${esc(p.par)}</small>` : ''}${p.antes ? '' : `<span class="q">${esc(p.q)}</span>`}`; };
// cartão sem figura: o nome é a figura
const letra = c => { const p = vozes(c), t = p.n || p.f, n = t.length, w = Math.max(...t.split(/[\s/-]+/).map(x => x.length)); return `<h1 class="${p.f ? 'tx' : ''}" style="--w:${w};--k:${p.f ? n < 60 ? 9.5 : n < 110 ? 7.4 : n < 200 ? 6 : 5 : n < 13 ? 17 : n < 26 ? 13 : n < 50 ? 10 : 7.4}">${p.antes ? `<span>${esc(p.antes)}</span>` : ''}${esc(p.antes ? mai(t) : t)}${p.par ? `<small>${esc(p.par)}</small>` : ''}${p.q && !p.antes ? `<span>${esc(p.q)}</span>` : ''}</h1>`; };
let IDX = null, aqN = null; const listaN = () => new Set(allCards().map(c => c.cat === 'id' && IDENT.test(c.f) ? c.b : c.name || '')), nomes = () => IDX ||= indice(listaN());
// quem responde digitando: o índice fica pronto antes da primeira resposta, em fatias
const aprontaNomes = () => { if (!IDX) aqN ||= new Promise(ok => setTimeout(ok, 600)).then(() => aqueceNomes(listaN(), fatias(8))).then(nomes); };

// a resposta; em origem e inserção as duas têm o mesmo peso, primeiro a que foi pedida
const br = t => esc(t).replace(/\n(.*)/g, '<span class="pg">$1</span>');
function resposta(c) {
  const oi = c.cat === 'oi' && c.x && c.x.match(/^(Origem|Inserção): ([\s\S]+)$/), n = oi ? Math.max(c.b.length, oi[2].length) : c.b.length, k = `r ${c.img && c.b.length <= 60 ? '' : n > 170 ? 't lo' : n > 80 || oi ? 't' : 't cu'}`;
  return `${oi ? `<div class="oi"><h2>${oi[1] === 'Origem' ? 'Inserção' : 'Origem'}</h2><div class="${k}">${br(c.b)}</div><h2>${oi[1]}</h2><div class="${k}">${br(oi[2])}</div></div>` : `<div class="${k}">${br(c.b)}</div>${c.x ? `<p>${br(c.x)}</p>` : ''}`}${c.hint ? `<p>${esc(c.hint)}</p>` : ''}${c.go ? `<a class="btn g s" href="${c.go}">Ver no Atlas</a>` : ''}${c.cr && !/Atlas 3D do Corpus/.test(JSON.stringify(c.cr)) ? `<p class="credito">Imagem: ${c.cr.u ? `<a href="${esc(c.cr.u)}" target="_blank" rel="noopener">${esc(c.cr.t)}</a>` : esc(c.cr.t)}</p>` : ''}`;
}

// onde a estrutura é explicada nos resumos (campo `onde` de data/modules.json: "nome>como o resumo escreve") e no Atlas
let ONDE = null; const sac = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)|^m\. /g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export async function noResumo(c) { if (!ONDE) { ONDE = new Map(); for (const [m, L] of Object.entries((await load('data/modules.json')).onde || {})) for (const l of L) { const [n, t] = l.split('>'); ONDE.set(n, [m, t || n]); } } const n = sac(c.cat === 'nc' ? 'Nervo ' + (c.f.match(/^Nervo (.+?) \(/) || ['', ''])[1] : c.name || c.b); const x = [n, n.replace(/^osso /, '')].find(n => ONDE.has(n)); return x ? ONDE.get(x) : null; }
const SEM3D = /^(levantador-palpebra|obliquo-(inferior|superior)|reto-(medial|lateral|superior|inferior)|palmar-curto|iliopsoas)$/; // músculos que o modelo do Atlas não tem
const noAtlas = c => c.go || (/^m:/.test(c.id) && !SEM3D.test(c.k) ? '#atlas-' + c.k : '');
// quem sai do fim da sessão para ler o resumo ou ver o Atlas volta para o mesmo lugar
let FIM = null;

export async function study(v, d, volta = '#flashcards') {
  const all = d.id === 'tudo' || d.id === 'dez' ? allCards() : d.cards; await ligaPecas(all);
  let F = null, q = d.guia ? d.op ? sessao(all, d.op) : treino(all) : sessao(all, { min: d.min, cram: d.peca ? 99 : 0, foco: d.id === 'tudo' || d.id === 'dez' }), total = q.resta; if (d.peca && !total) q = treino(all); // nada vencido: treina sem mexer na agenda
  if (!d.peca && !d.guia && !d.resto) setLast(volta.slice(1) + '-' + d.id.replace(/^cv-/, volta === '#cadaver' ? '' : 'cv-'), d.n, volta === '#cadaver' ? 'Cadáver' : 'Flashcards');
  let flip = false, ro = null, res = null, typed = '', tmr = null, left = 0, tv = 0, tn = -1e3, and = 0, solta = null;
  // modo prova prática: responder digitando e, se quiser, com tempo por estação (como na prova)
  const prova = () => (S.st.settings.prova ||= { typed: false, timer: false, secs: 60 }); // lido sempre: a sincronização troca o objeto
  const digita = c => prova().typed && c.img && IDENT.test(c.f);
  const stopT = () => { if (tmr) { tmr(); tmr = null; } };
  const nova = op => { q = sessao(all, op); total = q.resta; flip = false; res = null; startT(); paint(); };
  const desfaz = () => { if (!q.desfaz()) return; if (F && F.q === q) F.certos.delete(q.atual.id); flip = false; res = null; typed = ''; startT(); paint(); };
  const opcoes = () => {
    const P = prova(), m = modal(`<div class="row"><h2 style="flex:1">${esc(d.n)}</h2><button class="btn g" data-close>Fechar</button></div><div class="ops"><label class="chk"><input type="checkbox" id="ptyped" ${P.typed ? 'checked' : ''}><span>Responder digitando nos cartões com imagem</span></label><label class="chk"><input type="checkbox" id="ptimer" ${P.timer ? 'checked' : ''}><span>Tempo de estação, ${P.secs} segundos por imagem</span></label><button class="lin" id="verT"><b>Ver todos os cartões</b><span class="num">${all.length}</span></button></div>`), L = x => m.el.querySelector(x);
    L('#ptyped').onchange = e => { prova().typed = e.target.checked; save(); if (e.target.checked) aprontaNomes(); if (!flip) paint(); }; L('#ptimer').onchange = e => { prova().timer = e.target.checked; save(); startT(); if (!flip) paint(true); };
    L('#verT').onclick = () => { m.close(); const c = q.atual; browse({ n: d.n, cards: all }, () => { if (c && c === q.atual && c.cat === 'cu' && !S.st.custom.cards.some(x => x.id === c.id)) { q.pula(); flip = false; res = null; typed = ''; startT(); paint(); } }); };
  };
  // fim: os erros por estrutura, cada um com a peça, a resposta e o trecho do resumo, e nova tentativa que não mexe na agenda;
  // sem erro (ou depois de acertar todos), o corpo acende com o que foi visto
  const fimSessao = () => {
    document.body.classList.remove('sess');
    if (q.treino && !F) F = { q, d: d.id, certos: new Set(), aberto: 0 };
    if (q.treino) { for (const id of q.certos) F.certos.add(id); if (F.q !== q) q = F.q; } else if (!F || F.q !== q) F = { q, d: d.id, certos: new Set(), aberto: 0 };
    const vivos = all.filter(x => x.cat !== 'cu' || S.st.custom.cards.some(y => y.id === x.id)), c = counts(vivos), am = amanha(vivos), H = q.hist, vis = [...new Map(H.map(h => [h.c.id, h.c])).values()], n = vis.length, er = new Map(); for (const h of H) if (h.g === 0) er.set(h.c.id, (er.get(h.c.id) || 0) + 1);
    const nome = x => { const p = vozes(x); return p.n ? [mai(p.n), p.q] : x.img ? [mai(x.b), ''] : [x.f, '']; };
    const err = vis.filter(x => er.has(x.id)).sort((a, b) => er.get(b.id) - er.get(a.id)), G = new Map(); for (const x of err) { const [a, b] = nome(x), g = G.get(a) || G.set(a, { a, L: [] }).get(a); g.L.push([x, b]); }
    const E = [...G.values()], falta = err.filter(x => !F.certos.has(x.id)), feito = g => g.L.every(([x]) => F.certos.has(x.id)), hoje = c.due, mais = d.guia && d.guia.tipo !== 'novos' ? 0 : Math.min(20, Math.max(0, c.nw)), volt = am && !d.peca ? `Amanhã ${am === 1 ? 'volta 1' : `voltam ${am}`}.` : '';
    const curta = d.min && hoje > 0, tit = falta.length ? `${falta.length} para acertar` : n ? err.length ? 'Agora você acertou todos' : `<b>${n}</b> de ${n}` : d.guia ? 'Nada por aqui agora' : !vivos.length ? 'Baralho vazio' : c.nw ? 'Tudo em dia por hoje' : 'Baralho em dia';
    const sub = n ? `${err.length ? `${n - err.length} de ${n} sem erro.` : 'Nenhum erro.'} ${curta ? `${hoje === 1 ? 'Ficou 1' : `Ficaram ${hoje}`} para outra hora.` : volt}` : d.guia ? `${d.guia.tipo === 'novos' ? `Os cartões novos de hoje de ${esc(d.n)} já foram vistos.` : 'As revisões de hoje desta prova já foram feitas.'} ${volt}` : !vivos.length ? 'Nenhum cartão combina com as categorias e regiões escolhidas.' : `${c.nw ? `${c.nw} ${c.nw === 1 ? 'cartão ainda não visto' : 'cartões ainda não vistos'} neste baralho. ` : 'Nada para revisar agora. '}${volt}`;
    const sai = `<a class="btn ${falta.length || (!n && mais) ? 'g' : 'p lg'}" href="${volta}">${falta.length ? 'Encerrar' : d.peca ? 'Voltar ao Atlas' : d.resto ? nomeVolta() : 'Voltar aos baralhos'}</a>`, outro = falta.length ? '' : curta ? '<button class="btn g" id="dez">Mais 10 minutos</button>' : mais ? `<button class="btn ${n || d.guia ? 'g' : 'p lg'}" id="cram">${n ? 'Mais' : 'Estudar'} ${mais} ${mais === 1 ? 'novo' : 'novos'}</button>` : '';
    // no guia, o que ficou feito e o passo seguinte do dia
    if (d.guia && !d.op && n) fezTarefa(d.guia);
    const passo = d.guia ? aSeguir(d.guia.id, !!falta.length) : { t: '', b: '' };
    v.innerHTML = `<div class="fse"><div class="fse-f" id="fimf"></div><div class="fse-t"><h1 class="${n && !err.length ? 'pl' : ''}">${tit}</h1><p>${sub}</p>${passo.t}
      ${E.length ? `<div class="ferr">${E.map((g, i) => `<section class="${feito(g) ? 'ok' : ''}"><button data-e="${i}" aria-expanded="false"><b>${esc(g.a)}</b><span>${feito(g) ? ic('check') + '<span class="sr">Certo agora</span>' : esc(g.L.map(x => x[1]).filter(Boolean).join(', ').toLowerCase())}</span></button><div class="fd"><div><div class="fd-i"></div></div></div></section>`).join('')}</div>` : ''}
      <footer>${falta.length ? `<button class="btn p lg" id="tenta">Tentar ${falta.length === 1 ? 'de novo' : `os ${falta.length} de novo`}</button>` : ''}${d.guia ? passo.b + (passo.item ? '' : outro) : n || !mais ? sai + outro : outro + sai}</footer></div></div>`;
    const on = (id, f) => { const b = $(id, v); if (b) b.onclick = f; }; on('#cram', () => nova(d.guia ? { guia: { novos: mais } } : { cram: mais, foco: d.id === 'tudo' || d.id === 'dez' })); on('#dez', () => nova({ min: d.min, foco: true })); on('#tenta', () => { q = treino(falta); total = 0; flip = false; res = null; and = 0; startT(); paint(); scrollTo(0, 0); });
    const f = $('#fimf', v), tira = () => { solta && solta(); solta = null; };
    const corpoTodo = () => {
      const M = {}; for (const x of vis) { const g = x.sys === 'muscular' && GRUPO.get(x.k); if (g) { const y = M[g] ||= [0, 0]; y[0]++; if (!er.has(x.id) || F.certos.has(x.id)) y[1]++; } } const tem = Object.keys(M).length, foto = tem ? null : vis.find(x => arte(x).t === 'peca');
      if (foto) return mostra(foto); f.className = 'fse-f'; f.innerHTML = '';
      corpo(f, { vistas: ['f', 'c'], folga: innerWidth < 760 ? 18 : 48, rotulo: tem ? 'Músculos vistos nesta sessão, em coral' : 'Corpo humano em gesso' }).then(k => { if (!k) return; if (!f.isConnected || f.dataset.x) return k.solta(); solta = k.solta; k.acende(Object.fromEntries(Object.entries(M).map(([g, [a, b]]) => [g, .3 + .7 * b / a]))); });
    };
    // a peça da estrutura aberta, no painel; cartão só de texto fica com o nome grande
    const mostra = x => {
      tira(); f.dataset.x = x.id; const a = { ...arte(x), oculta: false, id: false }, nm = esc(nome(x)[0]);
      if (a.t === 'foto') { f.className = 'fse-f sess-f fo'; f.innerHTML = foto(x, true); poeImg(f, x.img2 || x.img, { clone: true, depois: im => { im.className = ''; const p = () => cabe(f, im); p(); const r = new ResizeObserver(p); r.observe(f); solta = () => r.disconnect(); } }); return; }
      if (a.t === 'letra') { f.className = 'fse-f sess-f lt'; f.innerHTML = `<p>${x.grp === x.name ? '' : esc(x.grp || '')}</p><h1 style="--w:${Math.max(...nm.split(/[\s-]+/).map(t => t.length))};--k:${nm.length < 13 ? 17 : nm.length < 26 ? 13 : nm.length < 50 ? 10 : 7.4}">${nm}</h1>`; return; }
      f.className = 'fse-f sess-f at'; f.innerHTML = `<div class="pca esp"></div>${a.pt ? `<i class="ln"></i><i class="pt"></i><b class="nm">${nm}</b>` : ''}`; poePeca(f, x, a, { depois: () => { f.classList.add('rev'); if (!a.pt) f.insertAdjacentHTML('beforeend', `<b class="nm leg">${nm}</b>`); const r = new ResizeObserver(() => compoe(f, x, a)); r.observe(f); solta = () => r.disconnect(); } });
    };
    const abre = i => {
      $$('.ferr section', v).forEach((s, j) => { const on = j === i; s.classList.toggle('on', on); $('button', s).setAttribute('aria-expanded', on); if (!on) return; const b = $('.fd-i', s), g = E[j]; if (b.childElementCount) return;
        const x0 = g.L[0][0], at = noAtlas(x0); b.innerHTML = `${g.L.map(([x, p]) => `<div class="fr">${p ? `<h3>${esc(p)}</h3>` : ''}${x.img && nome(x)[0] === mai(x.b) ? '' : `<p class="r">${br(x.b)}</p>`}${x.x ? `<p>${br(x.x)}</p>` : ''}</div>`).join('')}<div class="fl"></div>`;
        const L = $('.fl', b); if (at) L.innerHTML = `<a href="${at}">Ver no Atlas</a>`; noResumo(x0).then(r => { if (!r) return; const a = document.createElement('a'); a.href = '#teoria-' + r[0]; a.textContent = 'Ler no resumo'; a.onclick = () => sessionStorage.setItem('corpus-achar', '=' + r[1]); L.prepend(a); }).catch(() => { }); });
      F.aberto = i; i >= 0 ? mostra(E[i].L[0][0]) : (tira(), delete f.dataset.x, corpoTodo());
    };
    $$('[data-e]', v).forEach(b => b.onclick = () => abre(F.aberto === +b.dataset.e && innerWidth < 760 ? -1 : +b.dataset.e));
    if (falta.length) { let i = E.findIndex((g, j) => j >= Math.max(0, F.aberto) && !feito(g)); if (i < 0) i = E.findIndex(g => !feito(g)); abre(i); } else { F.aberto = -1; corpoTodo(); }
    FIM = d.peca ? null : { hash: location.hash, F, t: Date.now() };
  };
  const foco = matchMedia('(pointer:fine)').matches;
  // frente do cartão
  const paint = manter => {
    const jaDig = manter === true && $('#ans', v)?.value || '';
    ro && ro.disconnect(); ro = null; solta && solta(); solta = null;
    const c = q.atual; if (!c) return fimSessao();
    const dig = digita(c), P = prova(), a = arte(c), anda = q.andou / Math.max(1, q.andou + q.passos); document.body.classList.add('sess');
    v.innerHTML = `<div class="sess-g crt c-${a.t}"><i class="prg" style="transform:scaleX(${and})"></i>
      ${a.t === 'letra' ? `<div class="sess-f lt"><p>${c.grp === c.name ? "" : esc(c.grp || "")}</p>${letra(c)}</div>` : a.t === 'foto' ? `<div class="sess-f fo">${foto(c)}<button class="rb zoomb" id="zoom" aria-label="Ampliar imagem">${ic('zin')}</button></div>` : `<div class="sess-f at ${a.oculta ? 'oculta' : ''}"><div class="pca esp"></div>${a.pt ? `<i class="ln"></i><i class="pt"></i><b class="nm">${a.id ? "?" : esc(c.name)}</b>` : ''}${a.leg ? `<b class="nm leg">${esc(a.leg)}</b>` : ''}${a.id ? `<button class="rb zoomb" id="zoom" aria-label="Ampliar imagem">${ic('zin')}</button>` : ''}</div>`}
      <div class="sess-t"><header><span class="num">${q.resta === 1 ? 'Último' : `Faltam ${q.resta}`}${q.treino ? ' para acertar' : ''}</span>${P.timer && c.img ? `<span class="rel num" id="pclock">${mmss(left)}</span>` : ''}<span class="sp"></span><button class="dsf" id="desf" aria-label="Desfazer a última nota" title="Desfazer a última nota (Z)" ${q.feitos ? '' : 'hidden'}>${ic('reset')}</button><button class="btn g s" id="ops">Opções</button><a class="btn g s" href="${volta}">Encerrar</a></header>
      <div class="cx" aria-live="polite">${a.t === 'letra' ? '' : `<h1 class="${c.f.length > 90 ? 'lo' : ''}">${pergunta(c)}</h1>`}</div>
      <footer>${dig ? `<form class="ansf" id="ansf" autocomplete="off"><input id="ans" placeholder="Nome da estrutura" aria-label="Sua resposta" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="done"><button class="btn p" type="submit">Conferir</button><button class="btn g" type="button" id="show">Não sei</button></form>` : `<button class="btn p lg" id="show">Mostrar resposta</button>`}</footer></div></div>`;
    const pr = $('.prg', v); pr.offsetWidth; pr.style.transform = `scaleX(${and = anda})`;
    const b = $('.sess-f', v), falha = () => {
      if (!c.img) { QUEBROU.add(a.img); if (!flip) paint(); return; } // a peça é companhia: sem ela o cartão continua, só com o texto
      stopT(); b.innerHTML = `<div class="falha"><p>A imagem não carregou.</p><div class="row"><button class="btn p" id="denovo">Tentar de novo</button><button class="btn g" id="pula">Deixar para depois</button></div></div>`; $('footer', v).innerHTML = '';
      $('#denovo', v).onclick = () => { startT(); paint(); }; $('#pula', v).onclick = () => { q.pula(); startT(); paint(); };
    };
    const segue = f => { ro = new ResizeObserver(f); ro.observe(b); };
    if (a.t === 'peca') { poePeca(b, c, a, { falha }); segue(() => { compoe(b, c, a); b._gz && b._gz(); }); }
    if (a.t === 'foto') { poeImg(b, c.img, { falha, depois: im => { im.className = ''; cabe(b, im); segue(() => { const x = $('img', b); x && cabe(b, x); }); } }); prepara(c.img2); }
    if (c.img) $('#zoom', v).onclick = () => { const m = modal(`<div class="row"><h2 style="flex:1">Imagem</h2><button class="btn g" data-close>Fechar</button></div><div class="amp">${foto(c, flip)}</div>`, { wide: true }); if (a.pt) $('.iw', m.el).insertAdjacentHTML('beforeend', pinPct(a.pt[0] * 100, a.pt[1] * 100, flip ? '' : '?')); poeImg(m.el, (flip && c.img2) || c.img, { clone: true, depois: im => { im.style.cssText = ''; im.className = ''; } }); };
    const f = $('#ansf', v); if (f) { const inp = $('#ans', v); inp.value = jaDig; if (foco) inp.focus({ preventScroll: true }); f.onsubmit = e => { e.preventDefault(); typed = inp.value.trim(); res = typed ? judge(typed, c.b, nomes()) : 'erro'; vira(); }; }
    $('#show', v).onclick = () => { if (performance.now() - tn < 350) return; if (dig) { res = 'erro'; typed = ''; } vira(); };
    $('#ops', v).onclick = opcoes; $('#desf', v).onclick = desfaz; teclado();
    const px = q.espia(); if (px) setTimeout(() => aquece(px), 60); // a do próximo já vem vindo
  };
  // verso: a pergunta e a imagem ficam onde estão, só entram a resposta e as notas
  const vira = () => {
    const c = q.atual; if (flip || !c) return; tv = performance.now(); flip = true; stopT();
    const g = $('.sess-g', v), cx = $('.cx', v), sug = res ? (res === 'ok' ? 2 : res === 'quase' ? 1 : 0) : -1;
    if (document.activeElement && g.contains(document.activeElement)) document.activeElement.blur();
    g.classList.add('verso'); $('#pclock', v)?.remove(); 
    cx.insertAdjacentHTML('beforeend', `<div class="rs">${res ? `<p class="jul ${res}">${{ ok: 'Certo', quase: 'Quase: confira o nome completo', tempo: 'Tempo esgotado', erro: typed ? 'Não é isso' : 'A resposta é' }[res]}${typed ? `<span>Você escreveu “${esc(typed)}”</span>` : ''}</p>` : ''}${resposta(c)}</div>`);
    const b = $('.sess-f', v), a = arte(c); b.classList.remove('oculta'); b.classList.add('rev'); const nm = $('.nm:not(.leg)', b); if (nm) nm.textContent = c.name || c.b;
    if (a.t === 'foto') { const w = $('.iw', b); if (w) { const t = document.createElement('div'); t.innerHTML = foto(c, true); [...w.children].forEach(x => x.tagName !== 'IMG' && x.remove()); w.append(...$('.iw', t).childNodes); if (c.img2) poeImg(b, c.img2, { depois: im => cabe(b, im) }); } }
    $('footer', v).innerHTML = q.treino || q.antes ? '<div class="notas dois"><button data-g="0">Errei</button><div><button data-g="2" class="sug">Acertei</button></div></div>' : (k => `<div class="notas">${k('Errei', 0)}<div>${k('Difícil', 1)}${k('Bom', 2)}${k('Fácil', 3)}</div></div>`)((n, k) => `<button data-g="${k}" class="${k === sug ? 'sug' : ''}">${n}<span>${fmtIvl(preview(c.id, k))}</span></button>`);
    const nt = $('.notas', v); nt.addEventListener('pointermove', () => nt.classList.add('mv'), { once: true });
    $$('[data-g]', v).forEach(b => b.onclick = () => grade(+b.dataset.g)); teclado(); gesto(g);
    const t = $('.sess-t', v); if (t.scrollHeight > t.clientHeight + 1) g.classList.add('justo'); // resposta longa: a letra aperta, a pergunta não sai do lugar
  };
  // nota por gesto, só no toque e depois da resposta: arrastar para a direita é Bom, para a esquerda é Errei; soltar perto desiste
  const gesto = g => {
    if (!matchMedia('(pointer:coarse)').matches) return; const n = document.createElement('div'); n.className = 'gst'; n.setAttribute('aria-hidden', 'true');
    n.innerHTML = `<div class="bom"><svg viewBox="0 0 24 24"><path d="m5 12.500 4.800 4.800L19 7.500"/></svg>${q.treino || q.antes ? 'Acertei' : 'Bom'}</div><div class="err"><svg viewBox="0 0 24 24"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/></svg>Errei</div>`; g.before(n);
    let id = null, x0 = 0, y0 = 0, dx = 0, on = false, vx = 0, ux = 0, ut = 0; const W = () => g.clientWidth || 1, LIM = () => Math.min(110, W() * .28);
    const poe = d => { dx = d; g.style.transform = d ? `translate3d(${d}px,0,0) rotate(${(d / W() * 5).toFixed(2)}deg)` : ''; n.className = `gst ${d > 0 ? 'd' : d < 0 ? 'e' : ''}${Math.abs(d) >= LIM() ? ' ja' : ''}`; n.style.setProperty('--k', Math.min(1, Math.abs(d) / LIM()).toFixed(3)); };
    const volta = () => { g.classList.remove('pega'); g.classList.add('solta'); poe(0); setTimeout(() => g.classList.remove('solta', 'vai'), 320); };
    g.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !e.isPrimary || !flip || e.clientX < 22 || e.clientX > innerWidth - 22) return; id = e.pointerId; x0 = ux = e.clientX; y0 = e.clientY; ut = e.timeStamp; vx = 0; on = false; });
    g.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return; const d = e.clientX - x0, h = e.clientY - y0;
      if (!on) { if (Math.abs(h) > 12 && Math.abs(h) > Math.abs(d)) { id = null; return; } if (Math.abs(d) < 12 || Math.abs(d) < Math.abs(h) * 1.3) return; on = true; x0 = e.clientX; g.classList.add('pega'); try { g.setPointerCapture(id); } catch { } return; }
      if (e.timeStamp > ut) { vx = .6 * vx + .4 * (e.clientX - ux) / (e.timeStamp - ut); ux = e.clientX; ut = e.timeStamp; } poe(d);
    });
    const fim = e => {
      if (e.pointerId !== id) return; id = null; if (!on) return; on = false; const vai = e.type === 'pointerup' && (Math.abs(dx) >= LIM() || Math.abs(dx) > 40 && Math.abs(vx) > .55 && vx * dx > 0); if (!vai) return volta();
      const c = q.atual, nota = dx > 0 ? 2 : 0; try { localStorage.setItem('corpus-gesto', 9); } catch { } g.classList.remove('pega'); g.classList.add('vai'); g.style.transform = `translate3d(${dx > 0 ? 115 : -115}%,0,0) rotate(${dx > 0 ? 7 : -7}deg)`;
      setTimeout(() => { if (g.isConnected && q.atual === c) grade(nota); if (g.isConnected) volta(); else tn = -1e3; /* a trava do toque duplo é das notas em botão: aqui o próximo cartão já aceita o toque */ }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 200);
    };
    g.addEventListener('pointerup', fim); g.addEventListener('pointercancel', fim);
    g.addEventListener('click', e => { if (Math.abs(dx) > 8) { e.preventDefault(); e.stopPropagation(); } dx = 0; }, true); // o dedo que arrastou por cima de um botão não o aperta
    // nas primeiras vezes o cartão mostra que anda para os lados
    let k = 9; try { k = +localStorage.getItem('corpus-gesto') || 0; } catch { } if (k < 2 && !matchMedia('(prefers-reduced-motion:reduce)').matches) setTimeout(() => { if (!g.isConnected || id !== null || on) return; try { localStorage.setItem('corpus-gesto', k + 1); } catch { } n.classList.add('mos', 'd'); g.classList.add('mos'); setTimeout(() => { g.classList.remove('mos'); n.classList.remove('mos'); }, 1300); }, 700);
  };
  const grade = g => {
    if (!flip || performance.now() - tv < 350) return; // o clique duplo em Mostrar resposta não pode virar nota
    tn = performance.now(); q.nota(g); flip = false; res = null; typed = ''; startT(); paint();
  };
  // o relógio da estação só anda com a tela à vista (js/andamento.js)
  function startT() {
    stopT(); const c = q.atual, P = prova(); left = P.secs; if (!P.timer || !c || !c.img || flip) return;
    tmr = relogio(d => { if (document.querySelector('.modal') || !document.querySelector('#busca')?.hidden) return; left -= d; const el = $('#pclock', v); if (el) { el.textContent = mmss(left); el.classList.toggle('low', left <= 10); } if (left <= 0) { stopT(); if (!flip) { res = 'tempo'; const inp = $('#ans', v); typed = inp ? inp.value.trim() : ''; if (typed && judge(typed, c.b, nomes()) === 'ok') res = 'ok'; vira(); } } });
  }
  // com o teclado do celular aberto, a sessão encolhe para a parte visível: imagem em cima, campo logo acima do teclado
  const vv = window.visualViewport, teclado = () => {
    const g = $('.sess-g', v); if (!g || !vv) return; const on = vv.scale < 1.05 && document.activeElement?.id === 'ans' && vv.height < g.ownerDocument.documentElement.clientHeight * .82;
    g.classList.toggle('tec', on); g.style.height = on ? vv.height + 'px' : ''; g.style.top = on ? vv.offsetTop + 'px' : ''; g.style.bottom = on ? 'auto' : '';
  };
  vv?.addEventListener('resize', teclado); vv?.addEventListener('scroll', teclado); v.addEventListener('focusout', () => setTimeout(teclado, 60));
  // teclado: espaço ou Enter mostra a resposta e depois aceita a nota sugerida (Bom); 1 a 4 dão a nota; Z desfaz
  const key = e => {
    const a = document.activeElement; if (e.repeat || e.altKey || /input|textarea/i.test(a.tagName) || document.querySelector('.modal') || !document.querySelector('#busca')?.hidden) return;
    if (e.key.toLowerCase() === 'z' && q.feitos) { e.preventDefault(); return desfaz(); }
    if (e.ctrlKey || e.metaKey || !q.atual) return;
    const vai = e.code === 'Space' || e.key === 'Enter'; if (vai && a.closest('button,a')) return;
    if (vai) { e.preventDefault(); if (flip) grade(+($('.notas .sug', v)?.dataset.g ?? 2)); else if (!digita(q.atual) && $('#show', v)) vira(); } else if (flip && (q.treino || q.antes ? '12' : '1234').includes(e.key)) grade(q.treino || q.antes ? (+e.key - 1) * 2 : +e.key - 1);
  };
  addEventListener('keydown', key);
  if (FIM && FIM.hash === location.hash && Date.now() - FIM.t < 36e5 && FIM.saiu) { F = FIM.F; q = F.q; FIM.saiu = false; fimSessao(); } else { startT(); paint(); } if (prova().typed) aprontaNomes();
  return () => { removeEventListener('keydown', key); vv?.removeEventListener('resize', teclado); vv?.removeEventListener('scroll', teclado); stopT(); ro && ro.disconnect(); solta && solta(); document.body.classList.remove('sess'); if (FIM && FIM.F === F && /^#(teoria|atlas)-/.test(location.hash)) { FIM.saiu = true; const x = () => { if (/^#(teoria|atlas)-/.test(location.hash)) return; removeEventListener('hashchange', x); if (FIM && FIM.hash !== location.hash) FIM = null; }; addEventListener('hashchange', x); } else FIM = null; };
}

export function browse(d, onClose) {
  const m = modal(`<div class="row"><h2 style="flex:1">${esc(d.n)}</h2><button class="btn g" data-close>Fechar</button></div><p class="mut sm">${d.cards.length} cartões. Toque para ver a resposta.</p><div class="list" style="max-height:62vh;overflow:auto">${d.cards.slice(0, 400).map(c => { const s = S.st.srs[c.id]; return `<details class="li" style="display:block"><summary style="cursor:pointer;display:flex;gap:16px;align-items:baseline"><span style="flex:1">${esc(c.f)}</span><span class="xs mut nowrap">${s ? (isDue(s) ? 'pendente' : 'em ' + fmtIvl(s.d - Date.now())) : 'novo'}</span></summary><div class="sm" style="padding:8px 0 4px 4px">${esc(c.b)}${c.x ? `<div class="mut xs" style="margin-top:4px">${esc(c.x)}</div>` : ''}${c.id.startsWith('u:') ? `<button class="btn g s badl" data-exc="${esc(c.id)}" style="margin-top:10px">Excluir cartão</button>` : ''}</div></details>`; }).join('')}${d.cards.length > 400 ? `<p class="mut sm">Mostrando os primeiros 400.</p>` : ''}</div>`, { wide: true, onClose });
  m.el.querySelectorAll('[data-exc]').forEach(b => b.onclick = () => { S.st.custom.cards = S.st.custom.cards.filter(c => c.id !== b.dataset.exc); delete S.st.srs[b.dataset.exc]; save(); b.closest('details').remove(); toast('Cartão excluído'); });
  return m;
}

function cardForm(done) {
  const decksN = S.st.custom.decks.map(d => d.n);
  const m = modal(`<h2>Criar flashcard</h2><p class="mut sm">Seu cartão entra na repetição espaçada como qualquer outro.</p><div class="grid" style="margin:14px 0">
  <label class="f">Frente (pergunta)<textarea class="in" id="cf"></textarea></label>
  <label class="f">Verso (resposta)<textarea class="in" id="cb"></textarea></label>
  <div class="grid g2"><label class="f">Categoria<select class="in" id="cc">${Object.entries(CATS).filter(([k]) => k !== 'cu').map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
  <label class="f">Baralho<select class="in" id="cd"><option value="">Meus cartões</option>${decksN.map(n => `<option>${esc(n)}</option>`).join('')}</select></label></div>
  <label class="f">Imagem (opcional)<input type="file" class="in" id="ci" accept="image/*"></label></div>
  <div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="cs">Salvar cartão</button></div>`);
  let indo = false; m.el.querySelector('#cs').onclick = async () => {
    if (indo) return; const f = m.el.querySelector('#cf').value.trim(), b = m.el.querySelector('#cb').value.trim();
    if (!f || !b) return toast('Preencha frente e verso');
    const card = { id: 'u:' + uid(), f, b, x: '', k: f.toLowerCase().slice(0, 40), name: f.slice(0, 60), deck: m.el.querySelector('#cd').value || 'Meus cartões', catLabel: m.el.querySelector('#cc').value };
    const file = m.el.querySelector('#ci').files[0];
    indo = true; if (file) try { card.img = await shrink(file); } catch { indo = false; return toast('Não foi possível abrir essa imagem. Tente JPG ou PNG.'); }
    if (!m.el.isConnected) return; // cancelou enquanto a foto era preparada
    S.st.custom.cards.push(card); save(); m.close(); toast('Cartão criado'); done();
  };
}
async function shrink(file) { const img = await createImageBitmap(file); const k = Math.min(1, 640 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .62); }

function deckForm(done) {
  const m = modal(`<h2>Novo baralho</h2><p class="mut sm">Combine categorias e regiões. Os cartões que você criar também podem ser colocados nele.</p><div class="grid" style="margin:14px 0">
  <label class="f">Nome<input class="in" id="dn" placeholder="Ex.: Inervação do membro inferior"></label>
  <label class="f">Categorias<div class="chips" id="dc">${Object.entries(CATS).filter(([k]) => k !== 'cu').map(([k, n]) => `<button class="chip" data-v="${k}">${n}</button>`).join('')}</div></label>
  <label class="f">Regiões (vazio = todas)<div class="chips" id="dr">${[['ms', 'Membro superior'], ['mi', 'Membro inferior'], ['tr', 'Tronco'], ['pc', 'Pescoço'], ['cb', 'Cabeça'], ['neuro', 'Neuro'], ['gu', 'Gênito-urinário'], ['torax', 'Tórax (ossos)'], ['dorso', 'Dorso (ossos)'], ['cabeca', 'Crânio'], ['pelve', 'Pelve']].map(([k, n]) => `<button class="chip" data-v="${k}">${n}</button>`).join('')}</div></label></div>
  <div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="ds">Criar baralho</button></div>`);
  m.el.querySelectorAll('.chip').forEach(b => b.onclick = () => b.classList.toggle('on'));
  m.el.querySelector('#ds').onclick = () => {
    const n = m.el.querySelector('#dn').value.trim(); if (!n) return toast('Dê um nome ao baralho');
    S.st.custom.decks.push({ id: uid(), n, cats: $$('#dc .chip.on', m.el).map(b => b.dataset.v), regs: $$('#dr .chip.on', m.el).map(b => b.dataset.v) }); save(); m.close(); toast('Baralho criado'); done();
  };
}
