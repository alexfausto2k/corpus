// Flashcards: baralhos por sistema, repetição espaçada (SM-2), criação de cartões e baralhos.
import { $, $$, esc, ic, toast, modal, uid, abas, fonte } from '../core.js';
import { S, save, setLast } from '../store.js';
import { buildBank, decks, counts, sessao, preview, fmtIvl, isDue, amanha, CATS, allCards, newToday } from '../srs.js';
import { pinPct } from '../pins.js';
import { judge, indice } from '../answer.js';
import { palco, ligaLista, seletor } from '../palco.js';

export async function render(v, arg) {
  await buildBank();
  if (arg === 'tudo') return study(v, { id: 'tudo', n: 'Todos os pendentes', cards: allCards() });
  if (arg) { const d = decks().find(x => x.id === arg); if (d) return study(v, d); }
  return home(v);
}

// assuntos da tela: [título, baralhos]; os de fotos ficam na aba Prova prática (js/views/lab.js)
const GRUPOS = [['Músculos', ['ms-mus', 'mi-mus', 'tr-mus', 'cp-mus', 'inerv']], ['Ossos', ['acid-ms', 'acid-mi', 'acid-cr', 'acid-tr', 'acid', 'osteo']], ['Sistema nervoso', ['tronco', 'nervos', 'neurofn', 'embrio', 'gincana']], ['Vísceras e regiões', ['cardio', 'resp', 'diges', 'endo', 'linf', 'sent', 'irrig', 'topo']]];
export const FOTOS = ['pratica', 'pratica2', 'cadernos', 'cad-cardio', 'cad-resp', 'cad-dig', 'cad-osso', 'cad-neuro', 'cad-histo', 'cad-gu', 'pecas', 'pecas2', 'vasos'];
const CURTO = { 'ms-mus': 'Membro superior', 'mi-mus': 'Membro inferior', 'tr-mus': 'Tronco', 'cp-mus': 'Cabeça e pescoço', inerv: 'Só inervação', 'acid-ms': 'Membro superior', 'acid-mi': 'Membro inferior', 'acid-cr': 'Crânio e face', 'acid-tr': 'Coluna, tórax e pelve', acid: 'Todos os acidentes', osteo: 'Pranchas da turma', tronco: 'Tronco e cerebelo em 3D', neurofn: 'Função de cada parte', embrio: 'Embriologia', gincana: 'Gincana', cardio: 'Cardiovascular', resp: 'Respiratório', diges: 'Digestório', endo: 'Endócrino', linf: 'Linfático', irrig: 'Irrigação das vísceras', pratica: 'Todas as estações', pratica2: 'Pranchas da prática 2', cadernos: 'Fotos dos cadernos', pecas: 'Gênito-urinário', pecas2: 'Vasos, coração e respiratório', vasos: 'Revisão de vasos', 'cad-cardio': 'Cardiovascular', 'cad-resp': 'Respiratório', 'cad-dig': 'Digestório', 'cad-osso': 'Ossos e articulações', 'cad-neuro': 'Neuroanatomia', 'cad-histo': 'Histologia', 'cad-gu': 'Urinário e genital' };
export function tres(cards) { const now = Date.now(); let rv = 0, ap = 0, nw = 0; for (const c of cards) { const s = S.st.srs[c.id]; if (!s) nw++; else if (isDue(s, now)) { if (s.s === 'learn') ap++; else rv++; } } return { rv, ap, nw }; }
// uma linha por baralho: nome e, à direita, o que vence hoje ou o total
export const linha = (d, href, extra = '') => { const t = tres(d.cards), due = t.rv + t.ap; return `<div class="dk"><a class="lin ${due ? 'due' : ''}" data-d="${esc(d.id)}" href="${href}"><b>${esc(CURTO[d.id] || d.n)}</b><span class="num">${due ? `${due} hoje` : d.cards.length}</span></a>${extra}</div>`; };
// num grupo, os baralhos com revisão vencida vêm primeiro
export const pendentes = ds => { const p = d => { const t = tres(d.cards); return t.rv + t.ap > 0; }; return [...ds.filter(p), ...ds.filter(d => !p(d))]; };
// quantos cartões vencem hoje num grupo de baralhos, sem contar duas vezes o que está em mais de um
export const hojeEm = ds => { const m = new Map(); for (const d of ds) for (const c of d.cards) m.set(c.id, c); const t = tres([...m.values()]); return t.rv + t.ap; };
const maisCheio = ds => { let x = null, n = 0; for (const d of ds) { const t = tres(d.cards), k = t.rv + t.ap; if (k > n) { n = k; x = d; } } return x || ds[0]; };

// o que acende para cada baralho: região dos músculos (m), do esqueleto (o) ou a figura do sistema (f)
const M = ['ms', 'mi', 'tr', 'pc', 'cb'], O = ['ms', 'mi', 'tr', 'cr'];
const CENA = { 'ms-mus': { m: 'ms' }, 'mi-mus': { m: 'mi' }, 'tr-mus': { m: 'tr' }, 'cp-mus': { m: ['cb', 'pc'], n: 1 }, inerv: { m: M }, 'acid-ms': { o: 'ms' }, 'acid-mi': { o: 'mi' }, 'acid-tr': { o: 'tr' }, 'acid-cr': { o: 'cr' }, acid: { o: O }, osteo: { o: O }, tronco: { f: 'nervoso' }, nervos: { f: 'nervoso' }, neurofn: { f: 'neuroanatomia' }, embrio: { f: 'neuroanatomia' }, gincana: { f: 'neuroanatomia' }, cardio: { f: 'cardiovascular' }, resp: { f: 'respiratorio' }, diges: { f: 'digestorio' }, endo: { f: 'endocrino' }, linf: { f: 'linfatico' }, sent: { f: 'sentidos' }, irrig: { f: 'cardiovascular' }, topo: { f: 'topografica' } };
const DO_CORPO = { m: { ms: 'ms-mus', mi: 'mi-mus', tr: 'tr-mus', pc: 'cp-mus', cb: 'cp-mus' }, o: { ms: 'acid-ms', mi: 'acid-mi', tr: 'acid-tr', cr: 'acid-cr' } };
let assunto = ''; // assunto aberto na tela estreita: voltar de um baralho devolve o mesmo

function home(v) {
  const D = decks().filter(d => !d.aba), T = tres(allCards()), nwHoje = Math.min(T.nw, Math.max(0, S.st.settings.newPerDay - newToday())), tot = T.rv + T.ap + nwHoje;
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
  const nome = d => { const g = dono(d.id), t = tres(d.cards), h = t.rv + t.ap; return `<b>${esc(CURTO[d.id] || d.n)}</b><span>${curto[g] || g}, ${h ? `${h} hoje` : `${d.cards.length} cartões`}</span>`; };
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
  if (!u) return null; let p = prontas.get(u); if (p) return p;
  const im = new Image(); im.alt = 'Imagem do cartão'; im.draggable = false;
  p = { im, ok: false }; p.vai = fonte(u).then(s => { im.src = s; return im.decode(); }).then(() => { p.ok = true; }).catch(e => { if (im.naturalWidth) { p.ok = true; return; } prontas.delete(u); throw e; }); p.vai.catch(() => { });
  prontas.set(u, p); if (prontas.size > 8) prontas.delete(prontas.keys().next().value); return p;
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
const cabe = (b, im) => { const r = im.naturalWidth / im.naturalHeight; if (!r) return; const W = b.clientWidth, H = b.clientHeight, w = Math.min(W, H * r); im.style.width = w + 'px'; im.style.height = w / r + 'px'; };

const IDENT = /^Qual (estrutura|osso|músculo|acidente|é o nome)/; // só faz sentido digitar o nome quando a pergunta é o nome
// "Fossa ilíaca: o que se fixa aqui?": o nome numa linha e o pedido na outra
const pergunta = c => { const m = !c.img && c.cat !== 'cu' && c.f.match(/^([^:]{3,110}): ([^:]+)$/); return m ? `${esc(m[1])}<span>${esc(m[2].charAt(0).toUpperCase() + m[2].slice(1))}</span>` : esc(c.f); };
let IDX = null; const nomes = () => IDX ||= indice(new Set(allCards().map(c => c.cat === 'id' && IDENT.test(c.f) ? c.b : c.name || '')));

export function study(v, d, volta = '#flashcards') {
  const all = d.id === 'tudo' ? allCards() : d.cards;
  let q = sessao(all), total = q.resta;
  setLast(volta.slice(1) + '-' + d.id.replace(/^cv-/, volta === '#cadaver' ? '' : 'cv-'), d.n, volta === '#cadaver' ? 'Cadáver' : 'Flashcards');
  let flip = false, ro = null, res = null, typed = '', tmr = null, left = 0, tv = 0;
  // modo prova prática: responder digitando e, se quiser, com tempo por estação (como na prova)
  const prova = () => (S.st.settings.prova ||= { typed: false, timer: false, secs: 60 }); // lido sempre: a sincronização troca o objeto
  const digita = c => prova().typed && c.img && IDENT.test(c.f);
  const mmss = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
  const stopT = () => { if (tmr) { clearInterval(tmr); tmr = null; } };
  const nova = op => { q = sessao(all, op); total = q.resta; flip = false; res = null; startT(); paint(); };
  const desfaz = () => { if (!q.desfaz()) return; flip = false; res = null; typed = ''; startT(); paint(); };
  const opcoes = () => {
    const P = prova(), m = modal(`<div class="row"><h2 style="flex:1">${esc(d.n)}</h2><button class="btn g" data-close>Fechar</button></div><div class="ops"><label class="chk"><input type="checkbox" id="ptyped" ${P.typed ? 'checked' : ''}><span>Responder digitando nos cartões com imagem</span></label><label class="chk"><input type="checkbox" id="ptimer" ${P.timer ? 'checked' : ''}><span>Tempo de estação, ${P.secs} segundos por imagem</span></label><button class="lin" id="verT"><b>Ver todos os cartões</b><span class="num">${all.length}</span></button></div>`), L = x => m.el.querySelector(x);
    L('#ptyped').onchange = e => { prova().typed = e.target.checked; save(); if (!flip) paint(); }; L('#ptimer').onchange = e => { prova().timer = e.target.checked; save(); startT(); if (!flip) paint(); };
    L('#verT').onclick = () => { m.close(); browse({ n: d.n, cards: all }); };
  };
  const fimSessao = () => {
    document.body.classList.remove('sess');
    const c = counts(all), am = amanha(all), H = q.hist, n = new Set(H.map(h => h.c.id)).size, err = [...new Map(H.filter(h => h.g === 0).map(h => [h.c.id, h.c])).values()], mais = Math.min(20, c.nw);
    const volt = am ? `Amanhã ${am === 1 ? 'volta 1' : `voltam ${am}`}.` : '';
    v.innerHTML = `<div class="fimc"><h1>${n ? 'Sessão concluída' : !all.length ? 'Baralho vazio' : c.nw ? 'Tudo em dia por hoje' : 'Baralho em dia'}</h1><p class="mut">${n ? `${n} ${n === 1 ? 'cartão' : 'cartões'}, ${n - err.length} sem erro. ${volt}` : !all.length ? 'Nenhum cartão combina com as categorias e regiões escolhidas.' : `${c.nw ? `${c.nw} ${c.nw === 1 ? 'cartão ainda não visto' : 'cartões ainda não vistos'} neste baralho. ` : 'Nada para revisar agora. '}${volt}`}</p><div class="row"><a class="btn ${n || !mais ? 'p' : 'g'}" href="${volta}">Voltar aos baralhos</a>${err.length ? `<button class="btn g" id="errei">Rever ${err.length === 1 ? 'o que errei' : `os ${err.length} que errei`}</button>` : ''}${mais ? `<button class="btn ${n ? 'g' : 'p'}" id="cram">Estudar mais ${mais} ${mais === 1 ? 'novo' : 'novos'}</button>` : ''}</div></div>`;
    const cb = $('#cram', v), e = $('#errei', v); if (cb) cb.onclick = () => nova({ cram: mais }); if (e) e.onclick = () => browse({ n: 'O que você errou', cards: err });
  };
  const foco = matchMedia('(pointer:fine)').matches;
  // frente do cartão
  const paint = () => {
    ro && ro.disconnect(); ro = null;
    const c = q.atual; if (!c) return fimSessao();
    const dig = digita(c), P = prova(); document.body.classList.add('sess');
    v.innerHTML = `<div class="sess-g crt ${c.img ? '' : 'sem'}"><i class="prg" style="width:${100 * (total - q.resta) / total}%"></i>${c.img ? `<div class="sess-f ${/cadaver\/atlas|cva-|cvo-/.test(c.img) ? 'at' : 'fo'}">${foto(c)}<button class="rb zoomb" id="zoom" aria-label="Ampliar imagem">${ic('zin')}</button></div>` : ''}
      <div class="sess-t"><header><span class="num">${q.resta === 1 ? 'Último' : `Faltam ${q.resta}`}</span>${P.timer && c.img ? `<span class="rel num" id="pclock">${mmss(left)}</span>` : ''}<span class="sp"></span><button class="dsf" id="desf" aria-label="Desfazer a última nota" title="Desfazer a última nota (Z)" ${q.feitos ? '' : 'hidden'}>${ic('reset')}</button><button class="btn g s" id="ops">Opções</button><a class="btn g s" href="${volta}">Encerrar</a></header>
      <div class="cx" aria-live="polite"><h1 class="${c.f.length > 90 ? 'lo' : ''}">${pergunta(c)}</h1>${c.grp && !c.img ? `<p class="mut">${esc(c.grp)}</p>` : ''}</div>
      <footer>${dig ? `<form class="ansf" id="ansf" autocomplete="off"><input id="ans" placeholder="Nome da estrutura" aria-label="Sua resposta" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="done"><button class="btn p" type="submit">Conferir</button><button class="btn g" type="button" id="show">Não sei</button></form>` : `<button class="btn p lg" id="show">Mostrar resposta</button>`}</footer></div></div>`;
    if (c.img) {
      const b = $('.sess-f', v), falha = () => {
        stopT(); b.innerHTML = `<div class="falha"><p>A imagem não carregou.</p><div class="row"><button class="btn p" id="denovo">Tentar de novo</button><button class="btn g" id="pula">Deixar para depois</button></div></div>`; $('footer', v).innerHTML = '';
        $('#denovo', v).onclick = () => { startT(); paint(); }; $('#pula', v).onclick = () => { q.pula(); startT(); paint(); };
      };
      poeImg(b, c.img, { falha, depois: im => { cabe(b, im); ro = new ResizeObserver(() => { const x = $('img', b); x && cabe(b, x); }); ro.observe(b); } });
      prepara(c.img2);
      $('#zoom', v).onclick = () => { const m = modal(`<div class="row"><h2 style="flex:1">Imagem</h2><button class="btn g" data-close>Fechar</button></div><div class="amp">${foto(c, flip)}</div>`, { wide: true }); poeImg(m.el, (flip && c.img2) || c.img, { clone: true, depois: im => { im.style.cssText = ''; } }); };
    }
    const f = $('#ansf', v); if (f) { const inp = $('#ans', v); if (foco) inp.focus({ preventScroll: true }); f.onsubmit = e => { e.preventDefault(); typed = inp.value.trim(); res = typed ? judge(typed, c.b, nomes()) : 'erro'; vira(); }; }
    $('#show', v).onclick = () => { if (dig) { res = 'erro'; typed = ''; } vira(); };
    $('#ops', v).onclick = opcoes; $('#desf', v).onclick = desfaz; teclado();
    const px = q.espia(); if (px && px.img) setTimeout(() => { prepara(px.img); prepara(px.img2); }, 60); // a do próximo já vem vindo
  };
  // verso: a pergunta e a imagem ficam onde estão, só entram a resposta e as notas
  const vira = () => {
    const c = q.atual; if (flip || !c) return; tv = performance.now(); flip = true; stopT();
    const g = $('.sess-g', v), cx = $('.cx', v), txt = !c.img || c.b.length > 60, br = t => esc(t).replace(/\n(.*)/g, '<span class="pg">$1</span>'), sug = res ? (res === 'ok' ? 2 : res === 'quase' ? 1 : 0) : -1;
    if (document.activeElement && g.contains(document.activeElement)) document.activeElement.blur();
    g.classList.add('verso'); $('#pclock', v)?.remove(); $('.cx>.mut', v)?.remove();
    cx.insertAdjacentHTML('beforeend', `<div class="rs">${res ? `<p class="jul ${res}">${{ ok: 'Certo', quase: 'Quase: confira o nome completo', tempo: 'Tempo esgotado', erro: typed ? 'Não é isso' : 'A resposta é' }[res]}${typed ? `<span>Você escreveu “${esc(typed)}”</span>` : ''}</p>` : ''}<div class="r ${txt ? 't' : ''} ${c.b.length > 170 ? 'lo' : ''}">${br(c.b)}</div>${c.x ? `<p>${br(c.x)}</p>` : ''}${c.hint ? `<p>${esc(c.hint)}</p>` : ''}${c.go ? `<a class="btn g s" href="${c.go}">Ver no Atlas</a>` : ''}${c.cr && !/Atlas 3D do Corpus/.test(JSON.stringify(c.cr)) ? `<p class="credito">Imagem: ${c.cr.u ? `<a href="${esc(c.cr.u)}" target="_blank" rel="noopener">${esc(c.cr.t)}</a>` : esc(c.cr.t)}</p>` : ''}</div>`);
    if (c.img) { const b = $('.sess-f', v), w = $('.iw', b); if (w) { const t = document.createElement('div'); t.innerHTML = foto(c, true); [...w.children].forEach(x => x.tagName !== 'IMG' && x.remove()); w.append(...$('.iw', t).childNodes); if (c.img2) poeImg(b, c.img2, { depois: im => cabe(b, im) }); } }
    $('footer', v).innerHTML = `<div class="notas">${['Errei', 'Difícil', 'Bom', 'Fácil'].map((n, k) => `<button data-g="${k}" class="${k === sug ? 'sug' : ''}">${n}<span>${fmtIvl(preview(c.id, k))}</span></button>`).join('')}</div>`;
    const nt = $('.notas', v); nt.addEventListener('pointermove', () => nt.classList.add('mv'), { once: true });
    $$('[data-g]', v).forEach(b => b.onclick = () => grade(+b.dataset.g)); teclado();
    const t = $('.sess-t', v), r = $('.rs', v), falta = r.getBoundingClientRect().bottom - $('footer', v).getBoundingClientRect().top; if (falta > 0) t.scrollTop = Math.min(t.scrollTop + falta, r.offsetTop - 12); // resposta longa: começa no topo
  };
  const grade = g => {
    if (!flip || performance.now() - tv < 350) return; // o clique duplo em Mostrar resposta não pode virar nota
    q.nota(g); flip = false; res = null; typed = ''; startT(); paint();
  };
  function startT() {
    stopT(); const c = q.atual, P = prova(); left = P.secs; if (!P.timer || !c || !c.img || flip) return;
    tmr = setInterval(() => { if (document.querySelector('.modal')) return; left--; const el = $('#pclock', v); if (el) { el.textContent = mmss(Math.max(0, left)); el.classList.toggle('low', left <= 10); } if (left <= 0) { stopT(); if (!flip) { res = 'tempo'; const inp = $('#ans', v); typed = inp ? inp.value.trim() : ''; if (typed && judge(typed, c.b, nomes()) === 'ok') res = 'ok'; vira(); } } }, 1000);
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
    if (vai) { e.preventDefault(); if (flip) grade(+($('.notas .sug', v)?.dataset.g ?? 2)); else if (!digita(q.atual) && $('#show', v)) vira(); } else if (flip && '1234'.includes(e.key)) grade(+e.key - 1);
  };
  addEventListener('keydown', key);
  startT(); paint();
  return () => { removeEventListener('keydown', key); vv?.removeEventListener('resize', teclado); vv?.removeEventListener('scroll', teclado); stopT(); ro && ro.disconnect(); document.body.classList.remove('sess'); };
}

export function browse(d) {
  const m = modal(`<div class="row"><h2 style="flex:1">${esc(d.n)}</h2><button class="btn g" data-close>Fechar</button></div><p class="mut sm">${d.cards.length} cartões. Toque para ver a resposta.</p><div class="list" style="max-height:62vh;overflow:auto">${d.cards.slice(0, 400).map(c => { const s = S.st.srs[c.id]; return `<details class="li" style="display:block"><summary style="cursor:pointer;display:flex;gap:16px;align-items:baseline"><span style="flex:1">${esc(c.f)}</span><span class="xs mut nowrap">${s ? (isDue(s) ? 'pendente' : 'em ' + fmtIvl(s.d - Date.now())) : 'novo'}</span></summary><div class="sm" style="padding:8px 0 4px 4px">${esc(c.b)}${c.x ? `<div class="mut xs" style="margin-top:4px">${esc(c.x)}</div>` : ''}${c.id.startsWith('u:') ? `<button class="btn g s badl" data-exc="${esc(c.id)}" style="margin-top:10px">Excluir cartão</button>` : ''}</div></details>`; }).join('')}${d.cards.length > 400 ? `<p class="mut sm">Mostrando os primeiros 400.</p>` : ''}</div>`, { wide: true });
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
  m.el.querySelector('#cs').onclick = async () => {
    const f = m.el.querySelector('#cf').value.trim(), b = m.el.querySelector('#cb').value.trim();
    if (!f || !b) return toast('Preencha frente e verso');
    const card = { id: 'u:' + uid(), f, b, x: '', k: f.toLowerCase().slice(0, 40), name: f.slice(0, 60), deck: m.el.querySelector('#cd').value || 'Meus cartões', catLabel: m.el.querySelector('#cc').value };
    const file = m.el.querySelector('#ci').files[0];
    if (file) card.img = await shrink(file);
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
