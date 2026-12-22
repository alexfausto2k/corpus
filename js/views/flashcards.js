// Flashcards: baralhos por sistema, repetição espaçada (SM-2), criação de cartões e baralhos.
import { $, $$, esc, ic, toast, modal, uid, tile, norm } from '../core.js';
import { S, save, setLast } from '../store.js';
import { buildBank, decks, counts, queue, answer, preview, fmtIvl, CATS, allCards, newToday } from '../srs.js';
import { pinPct } from '../pins.js';
import { judge } from '../answer.js';


export async function render(v, arg) {
  await buildBank();
  if (arg === 'tudo') return study(v, { id: 'tudo', n: 'Todos os pendentes', cards: allCards() });
  if (arg) { const d = decks().find(x => x.id === arg); if (d) return study(v, d); }
  return home(v);
}

// grupos e cor de cada baralho (a cor é a do sistema)
const TILE = { 'cad-cardio': 'cardiovascular', 'cad-resp': 'respiratorio', 'cad-dig': 'digestorio', 'cad-osso': 'esqueletico', 'cad-neuro': 'neuroanatomia', 'cad-histo': 'neuroanatomia', 'cad-gu': 'urinario', tronco: 'neuroanatomia', 'ms-mus': 'muscular', 'mi-mus': 'muscular', 'tr-mus': 'muscular', 'cp-mus': 'muscular', inerv: 'muscular', acid: 'esqueletico', 'acid-ms': 'esqueletico', 'acid-mi': 'esqueletico', 'acid-cr': 'esqueletico', 'acid-tr': 'esqueletico', osteo: 'esqueletico', embrio: 'neuroanatomia', neurofn: 'neuroanatomia', nervos: 'nervoso', gincana: 'neuroanatomia', cardio: 'cardiovascular', resp: 'respiratorio', diges: 'digestorio', endo: 'endocrino', linf: 'linfatico', sent: 'sentidos', topo: 'topografica', irrig: 'cardiovascular' };
const GRUPOS = [['Prova prática e peças reais', ['pratica', 'pratica2', 'cadernos', 'cad-cardio', 'cad-resp', 'cad-dig', 'cad-osso', 'cad-neuro', 'cad-histo', 'cad-gu', 'pecas', 'pecas2', 'vasos']], ['Músculos', ['ms-mus', 'mi-mus', 'tr-mus', 'cp-mus', 'inerv']], ['Ossos', ['acid-ms', 'acid-mi', 'acid-cr', 'acid-tr', 'acid', 'osteo']], ['Sistema nervoso', ['tronco', 'nervos', 'neurofn', 'embrio', 'gincana']], ['Sistemas e vísceras', ['cardio', 'resp', 'diges', 'endo', 'linf', 'sent', 'irrig', 'topo']]];
// Revisar / Aprendendo / Novos, como no Anki
export function tres(cards) { const now = Date.now(); let rv = 0, ap = 0, nw = 0; for (const c of cards) { const s = S.st.srs[c.id]; if (!s) nw++; else if (s.d <= now) { if (s.s === 'learn') ap++; else rv++; } } return { rv, ap, nw }; }
export const lgd = t => `<div class="lgd"><span class="r">Revisar <b>${t.rv}</b></span><span class="a">Aprendendo <b>${t.ap}</b></span><span class="n">Novos <b>${t.nw}</b></span></div>`;

// progresso do baralho: pendentes em destaque; sem pendência, só vistos e novos (nada de contadores zerados)
export function dkp(cards) {
  const t = tres(cards), n = cards.length, due = t.rv + t.ap; let mat = 0; for (const c of cards) { const s = S.st.srs[c.id]; if (s && s.i >= 21) mat++; } const vis = n - t.nw;
  return `<div class="dkp">${due ? `<span class="due">${due} para revisar</span>` : `<span>${vis ? `${vis} de ${n} vistos` : `${n} cartões novos`}</span>`}<span class="bar" title="${mat} maduros, ${vis} vistos, ${t.nw} novos"><i class="m" style="width:${100 * mat / n}%"></i><i class="v" style="width:${100 * (vis - mat) / n}%"></i></span></div>`;
}
export const linhaBaralho = (d, tl, href, extra = '') => { const t = tres(d.cards), due = t.rv + t.ap; return `<div class="drow">${tl}<div><b>${esc(d.n)}</b><span class="d">${esc(d.d)}</span></div>${dkp(d.cards)}<div class="acts"><button class="ibtn" data-browse="${esc(d.id)}" aria-label="Ver os cartões de ${esc(d.n)}" title="Ver cartões">${ic('eye')}</button><a class="btn ${due ? 'p' : ''} s" href="${href}" aria-label="Estudar ${esc(d.n)}">${ic('play')}<span>Estudar</span></a>${extra}</div></div>`; };

function home(v) {
  const D0 = decks(), D = D0.filter(d => !d.aba), CV = D0.filter(d => d.aba === 'cadaver'); const all = counts(allCards()); const T = tres(allCards());
  const left = Math.max(0, S.st.settings.newPerDay - newToday()); const nwHoje = Math.min(T.nw, left); const tot = T.rv + T.ap + nwHoje; const w = tot || 1;
  const focus = sessionStorage.getItem('corpus-focus'); sessionStorage.removeItem('corpus-focus');
  const tileOf = d => d.custom || d.id === 'meus' ? `<span class="tile s-pr">${ic('cards')}</span>` : TILE[d.id] ? tile(TILE[d.id]) : `<span class="tile s-lab">${ic('lab')}</span>`;
  const drow = d => linhaBaralho(d, tileOf(d), '#flashcards-' + esc(d.id), d.custom ? `<button class="ibtn" data-del="${esc(d.custom.id)}" aria-label="Excluir baralho">${ic('trash')}</button>` : '');
  const usados = new Set(GRUPOS.flatMap(g => g[1]));
  const grupos = [...GRUPOS.map(([n, ids]) => [n, ids.map(id => D.find(d => d.id === id)).filter(Boolean)]), ['Meus baralhos', D.filter(d => !usados.has(d.id))]].filter(g => g[1].length);
  v.innerHTML = `<div class="head"><div class="t"><h1>Flashcards</h1><p>Repetição espaçada: cada cartão volta no dia certo conforme a sua resposta. ${all.total} cartões gerados do banco anatômico.</p></div>
  <div class="row"><button class="btn g" id="newDeck">${ic('layers')}Novo baralho</button><button class="btn" id="newCard">${ic('plus')}Criar cartão</button></div></div>
  <div class="card pad hoje" style="margin-bottom:8px"><div class="row"><b style="font-size:17px">Hoje</b><span class="sp"></span><span class="sm mut">${all.mature} cartões maduros (intervalo de 21 dias ou mais)</span></div>
    ${tot ? `<div class="big"><span class="num">${tot}</span><div><b>cartões para hoje</b><span>Revisões primeiro; depois até ${S.st.settings.newPerDay} novos por dia (mude em Configurações).</span></div></div>
    <div class="stackbar" aria-hidden="true">${T.rv ? `<i class="r" style="width:${100 * T.rv / w}%"></i>` : ''}${T.ap ? `<i class="a" style="width:${100 * T.ap / w}%"></i>` : ''}${nwHoje ? `<i class="n" style="width:${100 * nwHoje / w}%"></i>` : ''}</div>
    ${lgd({ rv: T.rv, ap: T.ap, nw: nwHoje })}<div class="row"><a class="btn p lg" href="#flashcards-tudo">${ic('play')}Começar revisão</a></div>`
    : `<div class="big"><span class="num" style="color:var(--ok)">${ic('check')}</span><div><b>Tudo em dia</b><span>${T.nw ? `Você já fez os novos de hoje. Ainda há ${T.nw} cartões novos nos baralhos abaixo.` : 'Nenhum cartão pendente.'}</span></div></div>`}</div>
  ${CV.length ? `<a class="card pad cvlink" href="#cadaver">${tile('topografica')}<div><b>Cadáver</b><span>${CV.reduce((a, d) => a + d.cards.length, 0)} cartões em aba própria: identificação, acidentes ósseos, embriologia, forames e níveis medulares</span></div>${ic('arrowr')}</a>` : ''}
  <div class="dkbar"><input class="in" id="dkq" type="search" placeholder="Buscar baralho" aria-label="Buscar baralho"><div class="chips" id="dkg">${['Todos', ...grupos.map(g => g[0])].map((n, i) => `<button class="chip ${i ? '' : 'on'}" data-g="${esc(n)}">${esc(n)}</button>`).join('')}</div></div><div id="dkl"></div>`;
  let gsel = 'Todos';
  const lista = () => {
    const q = norm($('#dkq', v).value); const L = grupos.filter(g => gsel === 'Todos' || g[0] === gsel).map(([n, ds]) => [n, ds.filter(d => !q || norm(d.n + ' ' + d.d).includes(q))]).filter(g => g[1].length);
    $('#dkl', v).innerHTML = L.map(([n, ds]) => `<div class="sec"><h2>${esc(n)}</h2><span class="sp"></span><span class="mut sm">${ds.length} baralho${ds.length > 1 ? 's' : ''}</span></div><div class="card decklist">${ds.map(drow).join('')}</div>`).join('') || `<div class="empty" style="margin-top:16px"><b>Nenhum baralho com esse nome</b></div>`;
    $$('[data-browse]', v).forEach(b => b.onclick = () => browse(D.find(d => d.id === b.dataset.browse)));
    $$('[data-del]', v).forEach(b => b.onclick = () => { S.st.custom.decks = S.st.custom.decks.filter(d => d.id !== b.dataset.del); save(); home(v); toast('Baralho excluído'); });
  };
  $('#dkq', v).oninput = lista; $('#dkg', v).onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; gsel = b.dataset.g; $$('#dkg .chip', v).forEach(x => x.classList.toggle('on', x === b)); lista(); }; lista();
  $('#newCard', v).onclick = () => cardForm(() => home(v));
  $('#newDeck', v).onclick = () => deckForm(() => home(v));
  if (focus) { try { const f = JSON.parse(focus); const c = allCards().find(c => c.k === f.key); if (c) browse({ n: 'Resultado da busca', cards: allCards().filter(x => x.k === f.key) }); } catch { } }
}

// no artifact as imagens da aba Cadáver vêm em pacotes ("pk:arquivo:chave"); no site são arquivos comuns
const packs = {};
const imgTag = u => u.startsWith('pk:') ? `<img data-pk="${esc(u)}" alt="Imagem do cartão">` : `<img src="${esc(u)}" alt="Imagem do cartão">`;
const unpack = v => $$('img[data-pk]', v).forEach(async im => { const [, f, k] = im.dataset.pk.split(':'); try { const p = await (packs[f] ||= fetch(f).then(r => r.json())); im.src = p[k]; } catch { delete packs[f]; im.alt = 'Imagem indisponível sem internet'; } });

function cardHTML(c, flip) {
  const imgw = rev => c.img ? `<div class="imgw"><div style="position:relative;display:inline-block">${imgTag((rev && c.img2) || c.img)}${(c.masks || []).map((b, i) => `<span class="cmask ${i === c.hi ? 'hi' + (rev ? ' rev' : '') : ''}" style="left:${b[0]}%;top:${b[1]}%;${rev && i === c.hi ? `min-width:${b[2]}%;min-height:${b[3]}%;max-width:60%` : `width:${b[2]}%;height:${b[3]}%`}">${i === c.hi ? (rev ? esc(c.b) : '?') : ''}</span>`).join('')}${c.pin ? pinPct(c.pin[0], c.pin[1], rev ? '' : '?') : ''}</div></div>` : '';
  const pin = imgw(false).replace('<div class="imgw">', `<div class="imgw"><button class="zoomb" data-zoom="0" aria-label="Ampliar imagem" title="Ampliar">${ic('zin')}</button>`);
  return `<div class="fc ${flip ? 'flip' : ''} ${c.img ? 'tall' : ''}" id="fc" tabindex="0" role="button" aria-label="Virar cartão"><div class="in">
    <div class="face front"><span class="cat">${esc(CATS[c.cat] || '')} · ${esc(c.grp || '')}</span>${pin}<div class="q">${esc(c.f)}</div><div class="hintx">${ic('reset')}Toque ou pressione espaço para virar</div></div>
    <div class="face back"><span class="cat">${esc(CATS[c.cat] || '')} · ${esc(c.grp || '')}</span>${c.img ? imgw(true).replace('<div class="imgw">', `<div class="imgw"><button class="zoomb" data-zoom="1" aria-label="Ampliar imagem" title="Ampliar">${ic('zin')}</button>`) : `<div class="q" style="font-size:16px;color:var(--mut)">${esc(c.f)}</div>`}${c.img ? `<div class="q">${esc(c.b)}</div>` : `<div class="a">${esc(c.b).replace(/\n/g, '<br>')}</div>`}${c.x ? `<div class="a"><small>${esc(c.x)}</small></div>` : ''}${c.hint ? `<div class="a"><small>Dica: ${esc(c.hint)}</small></div>` : ''}${c.cr ? `<div class="credito">Imagem: ${c.cr.u ? `<a href="${esc(c.cr.u)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${esc(c.cr.t)}</a>` : esc(c.cr.t)}</div>` : ''}${c.go ? `<a class="btn s" href="${c.go}" onclick="event.stopPropagation()" style="align-self:flex-start">${ic('cube')}Ver no Atlas 3D</a>` : ''}</div>
  </div></div>`;
}

export function study(v, d, volta = '#flashcards') {
  const all = d.id === 'tudo' ? allCards() : d.cards;
  let q = queue(all); let cram = false;
  setLast(volta.slice(1) + '-' + d.id.replace(/^cv-/, volta === '#cadaver' ? '' : 'cv-'), d.n, volta === '#cadaver' ? 'Cadáver' : 'Flashcards');
  let i = 0, flip = false, done = 0, ok = 0;
  // modo prova prática: responder digitando e, se quiser, com tempo por estação (como na prova)
  const P = (S.st.settings.prova ||= { typed: false, timer: false, secs: 60 });
  const hasImg = all.some(c => c.img);
  let res = null, typed = '', tmr = null, left = 0;
  const stopT = () => { if (tmr) { clearInterval(tmr); tmr = null; } };
  const paint = () => {
    if (i >= q.length) {
      const c = counts(all);
      v.innerHTML = `<div class="study"><a href="${volta}" class="btn g s" style="align-self:flex-start">${ic('arrowl')}Baralhos</a><div class="card pad empty" style="padding:40px">${ic('check')}<h2 style="color:var(--ink)">${done ? 'Sessão concluída' : 'Nada pendente neste baralho'}</h2><p>${done ? `${done} cartões revisados, ${ok} marcados como bom ou fácil.` : 'Você está em dia.'} ${c.nw ? `Ainda há ${c.nw} cartões novos.` : ''}</p><div class="row" style="justify-content:center">${c.nw ? `<button class="btn p" id="cram">${ic('plus')}Estudar mais novos</button>` : ''}<a class="btn" href="${volta}">Outros baralhos</a></div></div></div>`;
      const cb = $('#cram', v); if (cb) cb.onclick = () => { q = queue(all, { cram: true }); i = 0; cram = true; paint(); };
      return;
    }
    const c = q[i];
    const t3 = tres(q.slice(i));
    v.innerHTML = `<div class="study"><div class="studyhd"><a href="${volta}" class="btn g s">${ic('arrowl')}Baralhos</a><div class="t"><b>${esc(d.n)}</b><span>${i + 1} de ${q.length}</span></div><i></i></div>${lgd(t3)}
    ${hasImg ? `<div class="row provabar"><label class="sm row" style="gap:6px;cursor:pointer"><input type="checkbox" id="ptyped" ${P.typed ? 'checked' : ''}>Responder digitando</label><label class="sm row" style="gap:6px;cursor:pointer"><input type="checkbox" id="ptimer" ${P.timer ? 'checked' : ''}>Tempo de estação (${P.secs} s)</label>${P.timer && !flip && c.img ? `<span class="sp"></span><span class="tag ${left <= 10 ? 'bad' : ''}" id="pclock">${left} s</span>` : ''}</div>` : ''}
    <div class="bar"><i style="width:${100 * i / q.length}%"></i></div>${cardHTML(c, flip)}
    ${flip && res ? `<div class="pres ${res}">${res === 'ok' ? `${ic('check')}<b>Certo.</b>` : res === 'quase' ? `<b>Quase.</b> Confira a grafia ou o complemento.` : res === 'tempo' ? `<b>Tempo esgotado.</b>` : `<b>Não é isso.</b>`}${typed ? ` <span class="mut">Você escreveu: ${esc(typed)}</span>` : ''}</div>` : ''}
    <div id="gr">${flip ? `<div class="grades">${[['g0', 'Errei'], ['g1', 'Difícil'], ['g2', 'Bom'], ['g3', 'Fácil']].map(([k, n], g) => `<button class="${k}" data-g="${g}"><kbd>${g + 1}</kbd>${n}<small>volta em ${fmtIvl(preview(c.id, g))}</small></button>`).join('')}</div><p class="xs mut tecl" style="text-align:center;margin-top:8px">Teclado: espaço vira o cartão · 1 a 4 avaliam</p>` : P.typed && c.img ? `<form class="ansf" id="ansf" autocomplete="off"><input id="ans" placeholder="Escreva o nome da estrutura" aria-label="Sua resposta" autocapitalize="off" spellcheck="false"><button class="btn p" type="submit">Conferir</button><button class="btn g" type="button" id="show">Não sei</button></form>` : `<button class="btn p lg" style="width:100%" id="show">Mostrar resposta</button>`}</div></div>`;
    unpack(v);
    if (flip && res) { const sug = res === 'ok' ? 2 : res === 'quase' ? 1 : 0; const b = $(`[data-g="${sug}"]`, v); if (b) b.classList.add('sug'); }
    const pt = $('#ptyped', v); if (pt) pt.onchange = () => { P.typed = pt.checked; save(); paint(); };
    const pm = $('#ptimer', v); if (pm) pm.onchange = () => { P.timer = pm.checked; save(); stopT(); startT(); paint(); };
    const f = $('#ansf', v); if (f) { const inp = $('#ans', v); setTimeout(() => inp.focus(), 30); f.onsubmit = e => { e.preventDefault(); typed = inp.value.trim(); res = typed ? judge(typed, c.b) : 'erro'; stopT(); flip = true; paint(); }; }
    $$('[data-zoom]', v).forEach(b => b.onclick = e => { e.stopPropagation(); const box = b.closest('.imgw').querySelector('div').outerHTML; modal(`<div class="row"><h2 style="flex:1">Imagem ampliada</h2><button class="ibtn" data-close aria-label="Fechar">${ic('x')}</button></div><div class="fc zoomv"><div class="imgw">${box}</div></div>`, { wide: true }); });
    $('#fc', v).onclick = () => { if (!flip && !(P.typed && c.img)) { flip = true; stopT(); paint(); } };
    const s = $('#show', v); if (s) s.onclick = () => { if (P.typed && c.img) { res = 'erro'; typed = ''; } stopT(); flip = true; paint(); };
    $$('[data-g]', v).forEach(b => b.onclick = () => grade(+b.dataset.g));
  };
  const grade = g => {
    const c = q[i]; answer(c, g); done++; if (g >= 2) ok++;
    if (g === 0) q.push(c); // volta ainda nesta sessão
    i++; flip = false; res = null; typed = ''; startT(); paint();
  };
  function startT() {
    stopT(); const c = q[i]; if (!P.timer || !c || !c.img) return; left = P.secs;
    tmr = setInterval(() => { left--; const el = $('#pclock', v); if (el) { el.textContent = left + ' s'; el.classList.toggle('bad', left <= 10); } if (left <= 0) { stopT(); if (!flip) { res = 'tempo'; const inp = $('#ans', v); typed = inp ? inp.value.trim() : ''; if (typed && judge(typed, c.b) === 'ok') res = 'ok'; flip = true; paint(); } } }, 1000);
  }
  const key = e => { if (/input|textarea/i.test(document.activeElement.tagName)) return; if (e.code === 'Space') { e.preventDefault(); if (!flip && !(P.typed && q[i]?.img)) { flip = true; stopT(); paint(); } } if (flip && '1234'.includes(e.key)) grade(+e.key - 1); };
  addEventListener('keydown', key);
  startT(); paint();
  return () => { removeEventListener('keydown', key); stopT(); };
}

export function browse(d) {
  const m = modal(`<div class="row"><h2 style="flex:1">${esc(d.n)}</h2><button class="ibtn" data-close aria-label="Fechar">${ic('x')}</button></div><p class="mut sm">${d.cards.length} cartões. Toque para ver a resposta.</p><div class="list" style="max-height:62vh;overflow:auto">${d.cards.slice(0, 400).map(c => { const s = S.st.srs[c.id]; return `<details class="li" style="display:block"><summary style="cursor:pointer;display:flex;gap:10px;align-items:center"><span class="tag">${esc(CATS[c.cat] || '')}</span><b class="sm" style="flex:1">${esc(c.f)}</b><span class="xs mut nowrap">${s ? (s.d <= Date.now() ? 'pendente' : 'em ' + fmtIvl(s.d - Date.now())) : 'novo'}</span></summary><div class="sm" style="padding:8px 0 4px 4px">${esc(c.b)}${c.x ? `<div class="mut xs" style="margin-top:4px">${esc(c.x)}</div>` : ''}</div></details>`; }).join('')}${d.cards.length > 400 ? `<p class="mut sm">Mostrando os primeiros 400.</p>` : ''}</div>`, { wide: true });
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
