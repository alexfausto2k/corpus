// Flashcards: baralhos por sistema, repetição espaçada (SM-2), criação de cartões e baralhos.
import { $, $$, esc, ic, toast, modal, uid, abas } from '../core.js';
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

// colunas da tela: [título, baralhos]; os de fotos ficam na aba Prova prática (js/views/lab.js)
const GRUPOS = [['Músculos', ['ms-mus', 'mi-mus', 'tr-mus', 'cp-mus', 'inerv']], ['Ossos', ['acid-ms', 'acid-mi', 'acid-cr', 'acid-tr', 'acid', 'osteo']], ['Sistema nervoso', ['tronco', 'nervos', 'neurofn', 'embrio', 'gincana']], ['Vísceras e regiões', ['cardio', 'resp', 'diges', 'endo', 'linf', 'sent', 'irrig', 'topo']]];
export const FOTOS = ['pratica', 'pratica2', 'cadernos', 'cad-cardio', 'cad-resp', 'cad-dig', 'cad-osso', 'cad-neuro', 'cad-histo', 'cad-gu', 'pecas', 'pecas2', 'vasos'];
const CURTO = { 'ms-mus': 'Membro superior', 'mi-mus': 'Membro inferior', 'tr-mus': 'Tronco', 'cp-mus': 'Cabeça e pescoço', inerv: 'Só inervação', 'acid-ms': 'Membro superior', 'acid-mi': 'Membro inferior', 'acid-cr': 'Crânio e face', 'acid-tr': 'Coluna, tórax e pelve', acid: 'Todos os acidentes', osteo: 'Pranchas da turma', tronco: 'Tronco e cerebelo em 3D', neurofn: 'Função de cada parte', embrio: 'Embriologia', gincana: 'Gincana', cardio: 'Cardiovascular', resp: 'Respiratório', diges: 'Digestório', endo: 'Endócrino', linf: 'Linfático', irrig: 'Irrigação das vísceras', pratica: 'Todas as estações', pratica2: 'Pranchas da prática 2', cadernos: 'Fotos dos cadernos', pecas: 'Gênito-urinário', pecas2: 'Vasos, coração e respiratório', vasos: 'Revisão de vasos', 'cad-cardio': 'Cardiovascular', 'cad-resp': 'Respiratório', 'cad-dig': 'Digestório', 'cad-osso': 'Ossos e articulações', 'cad-neuro': 'Neuroanatomia', 'cad-histo': 'Histologia', 'cad-gu': 'Urinário e genital' };
export function tres(cards) { const now = Date.now(); let rv = 0, ap = 0, nw = 0; for (const c of cards) { const s = S.st.srs[c.id]; if (!s) nw++; else if (s.d <= now) { if (s.s === 'learn') ap++; else rv++; } } return { rv, ap, nw }; }
// uma linha por baralho: nome e, à direita, o que vence hoje ou o total
export const linha = (d, href, extra = '') => { const t = tres(d.cards), due = t.rv + t.ap; return `<div class="dk"><a class="lin ${due ? 'due' : ''}" href="${href}"><b>${esc(CURTO[d.id] || d.n)}</b><span class="num">${due ? `${due} hoje` : d.cards.length}</span></a>${extra}</div>`; };
export const colunas = G => `<div class="cols">${G.map(([n, l]) => `<section><h2>${esc(n)}</h2>${l}</section>`).join('')}</div>`;

function home(v) {
  const D = decks().filter(d => !d.aba), T = tres(allCards()), nwHoje = Math.min(T.nw, Math.max(0, S.st.settings.newPerDay - newToday())), tot = T.rv + T.ap + nwHoje;
  const focus = sessionStorage.getItem('corpus-focus'); sessionStorage.removeItem('corpus-focus');
  const usados = new Set([...GRUPOS.flatMap(g => g[1]), ...FOTOS]), meus = D.filter(d => !usados.has(d.id));
  const G = GRUPOS.map(([n, ids]) => [n, ids.map(id => D.find(d => d.id === id)).filter(Boolean).map(d => linha(d, '#flashcards-' + d.id)).join('')]);
  if (meus.length) G.push(['Meus baralhos', meus.map(d => linha(d, '#flashcards-' + esc(d.id), d.custom ? `<button class="btn g s" data-del="${esc(d.custom.id)}" aria-label="Excluir o baralho ${esc(d.n)}">Excluir</button>` : '')).join('')]);
  v.innerHTML = `<h1>Praticar</h1>${abas('flashcards')}
  <div class="hj"><p class="g">${tot ? `${tot} para hoje` : 'Tudo em dia por hoje'}</p>${tot ? '<a class="btn p" href="#flashcards-tudo">Revisar agora</a>' : ''}</div>
  ${colunas(G)}
  <div class="row" style="margin-top:36px;gap:22px"><button class="btn g" id="newCard">Criar cartão</button><button class="btn g" id="newDeck">Criar baralho</button></div>`;
  $$('[data-del]', v).forEach(b => b.onclick = () => { const d = S.st.custom.decks.find(x => x.id === b.dataset.del); const m = modal(`<h2>Excluir “${esc(d.n)}”?</h2><p class="mut">Os cartões continuam nos outros baralhos.</p><div class="row"><span class="sp"></span><button class="btn g" data-close>Cancelar</button><button class="btn bad" id="ok">Excluir</button></div>`); m.el.querySelector('#ok').onclick = () => { S.st.custom.decks = S.st.custom.decks.filter(x => x.id !== b.dataset.del); save(); m.close(); home(v); toast('Baralho excluído'); }; });
  $('#newCard', v).onclick = () => cardForm(() => home(v));
  $('#newDeck', v).onclick = () => deckForm(() => home(v));
  if (focus) { try { const f = JSON.parse(focus); const c = allCards().find(c => c.k === f.key); if (c) browse({ n: 'Resultado da busca', cards: allCards().filter(x => x.k === f.key) }); } catch { } }
}

// no artifact as imagens da aba Cadáver vêm em pacotes ("pk:arquivo:chave"); no site são arquivos comuns
const packs = {};
const imgTag = u => u.startsWith('pk:') ? `<img data-pk="${esc(u)}" alt="Imagem do cartão">` : `<img src="${esc(u)}" alt="Imagem do cartão">`;
const unpack = v => $$('img[data-pk]', v).forEach(async im => { const [, f, k] = im.dataset.pk.split(':'); try { const p = await (packs[f] ||= fetch(f).then(r => r.json())); im.src = p[k]; } catch { delete packs[f]; im.alt = 'Imagem indisponível sem internet'; } });

// imagem do cartão, com tarjas e alfinete em %; rev = já respondido
function foto(c, rev) {
  return `<div class="iw">${imgTag((rev && c.img2) || c.img)}${(c.masks || []).map((b, i) => `<span class="cmask ${i === c.hi ? 'hi' + (rev ? ' rev' : '') : ''}" style="left:${b[0]}%;top:${b[1]}%;${rev && i === c.hi ? `min-width:${b[2]}%;min-height:${b[3]}%;max-width:60%` : `width:${b[2]}%;height:${b[3]}%`}">${i === c.hi ? (rev ? esc(c.b) : '?') : ''}</span>`).join('')}${c.pin ? pinPct(c.pin[0], c.pin[1], rev ? '' : '?') : ''}</div>`;
}
// a imagem ocupa o painel sem cortar nada (as tarjas dependem da proporção)
function ajusta(v) {
  const b = $('.sess-f', v), im = b && $('img', b); if (!im) return null;
  const f = () => { const r = im.naturalWidth / im.naturalHeight; if (!r) return; const W = b.clientWidth, H = b.clientHeight, w = Math.min(W, H * r); im.style.width = w + 'px'; im.style.height = w / r + 'px'; };
  im.addEventListener('load', f); f(); const ro = new ResizeObserver(f); ro.observe(b); return ro;
}

export function study(v, d, volta = '#flashcards') {
  const all = d.id === 'tudo' ? allCards() : d.cards;
  let q = queue(all);
  setLast(volta.slice(1) + '-' + d.id.replace(/^cv-/, volta === '#cadaver' ? '' : 'cv-'), d.n, volta === '#cadaver' ? 'Cadáver' : 'Flashcards');
  let i = 0, flip = false, done = 0, ok = 0, ro = null, ant = null;
  // modo prova prática: responder digitando e, se quiser, com tempo por estação (como na prova)
  const P = (S.st.settings.prova ||= { typed: false, timer: false, secs: 60 });
  let res = null, typed = '', tmr = null, left = 0;
  const mmss = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
  const stopT = () => { if (tmr) { clearInterval(tmr); tmr = null; } };
  let tv = 0; const vira = () => { tv = performance.now(); flip = true; stopT(); paint(); };
  const opcoes = () => {
    const c = q[i];
    const m = modal(`<div class="row"><h2 style="flex:1">${esc(d.n)}</h2><button class="btn g" data-close>Fechar</button></div><div class="ops"><label class="chk"><input type="checkbox" id="ptyped" ${P.typed ? 'checked' : ''}><span>Responder digitando nos cartões com imagem</span></label><label class="chk"><input type="checkbox" id="ptimer" ${P.timer ? 'checked' : ''}><span>Tempo de estação, ${P.secs} segundos por imagem</span></label><button class="lin" id="verT"><b>Ver todos os cartões</b><span class="num">${all.length}</span></button>${ant ? '<button class="lin" id="desf"><b>Desfazer a última resposta</b><span></span></button>' : ''}</div>`);
    const L = x => m.el.querySelector(x);
    L('#ptyped').onchange = e => { P.typed = e.target.checked; save(); paint(); }; L('#ptimer').onchange = e => { P.timer = e.target.checked; save(); startT(); paint(); };
    L('#verT').onclick = () => { m.close(); browse({ n: d.n, cards: all }); };
    if (ant) L('#desf').onclick = () => { m.close(); if (ant.s) S.st.srs[ant.id] = ant.s; else delete S.st.srs[ant.id]; if (ant.k) { if (ant.m) S.st.mastery[ant.k] = ant.m; else delete S.st.mastery[ant.k]; } const lg = S.st.log.findIndex(x => x.k === 'card' && x.id === ant.id); if (lg >= 0) S.st.log.splice(lg, 1); save(); q = ant.q; i = ant.i; done--; if (ant.g >= 2) ok--; ant = null; flip = false; res = null; startT(); paint(); };
    return c;
  };
  const paint = () => {
    ro && ro.disconnect(); ro = null;
    if (i >= q.length) {
      const c = counts(all); document.body.classList.remove('sess');
      v.innerHTML = `<div class="fimc"><h1>${done ? 'Sessão concluída' : c.nw ? 'Você já viu os novos de hoje' : 'Baralho em dia'}</h1><p class="mut">${done ? `${done} ${done === 1 ? 'cartão revisado' : 'cartões revisados'}, ${ok} com “bom” ou “fácil”.` : c.nw ? `Este baralho ainda tem ${c.nw} cartões que você não viu.` : 'Nenhum cartão para revisar agora.'}</p><div class="row">${c.nw ? '<button class="btn p" id="cram">Estudar mais 20 novos</button>' : ''}<a class="btn ${c.nw ? 'g' : 'p'}" href="${volta}">Voltar aos baralhos</a></div></div>`;
      const cb = $('#cram', v); if (cb) cb.onclick = () => { q = queue(all, { cram: true }).slice(0, 20); i = 0; done = 0; ok = 0; ant = null; startT(); paint(); };
      return;
    }
    const c = q[i], dig = P.typed && c.img; document.body.classList.add('sess');
    const verso = c.img ? `<p class="mut">${esc(c.f)}</p><div class="r">${esc(c.b)}</div>` : `<p class="mut">${esc(c.f)}</p><div class="r t">${esc(c.b).replace(/\n/g, '<br>')}</div>`;
    v.innerHTML = `<div class="sess-g ${c.img ? '' : 'sem'} ${flip ? 'verso' : ''}"><i class="prg" style="width:${100 * i / q.length}%"></i>${c.img ? `<div class="sess-f ${/cadaver\/atlas|cva-|cvo-/.test(c.img) ? 'at' : 'fo'}">${foto(c, flip)}<button class="rb zoomb" id="zoom" aria-label="Ampliar imagem">${ic('zin')}</button></div>` : ''}
      <div class="sess-t"><header><span class="num">${i + 1} de ${q.length}</span>${P.timer && !flip && c.img ? `<span class="rel num ${left <= 10 ? 'low' : ''}" id="pclock">${mmss(left)}</span>` : ''}<span class="sp"></span><button class="btn g s" id="ops">Opções</button><a class="btn g s" href="${volta}">Encerrar</a></header>
      <div class="cx" ${flip ? 'aria-live="polite"' : ''}>${flip ? `${res ? `<p class="jul ${res}">${{ ok: 'Certo', quase: 'Quase: confira a grafia ou o complemento', tempo: 'Tempo esgotado', erro: 'Não é isso' }[res]}${typed ? `<span>Você escreveu “${esc(typed)}”</span>` : ''}</p>` : ''}${verso}${c.x ? `<p>${esc(c.x)}</p>` : ''}${c.hint ? `<p>${esc(c.hint)}</p>` : ''}${c.go ? `<a class="btn g s" href="${c.go}">Ver no Atlas</a>` : ''}${c.cr && !/Atlas 3D do Corpus/.test(JSON.stringify(c.cr)) ? `<p class="credito">Imagem: ${c.cr.u ? `<a href="${esc(c.cr.u)}" target="_blank" rel="noopener">${esc(c.cr.t)}</a>` : esc(c.cr.t)}</p>` : ''}`
      : `<h1>${esc(c.f)}</h1>${c.grp && !c.img ? `<p class="mut">${esc(c.grp)}</p>` : ''}`}</div>
      <footer>${flip ? `<div class="notas">${['Errei', 'Difícil', 'Bom', 'Fácil'].map((n, g) => `<button data-g="${g}" class="${res && g === (res === 'ok' ? 2 : res === 'quase' ? 1 : 0) ? 'sug' : ''}">${n}<span>${fmtIvl(preview(c.id, g))}</span></button>`).join('')}</div>`
      : dig ? `<form class="ansf" id="ansf" autocomplete="off"><input id="ans" placeholder="Nome da estrutura" aria-label="Sua resposta" autocapitalize="off" spellcheck="false"><button class="btn p" type="submit">Conferir</button><button class="btn g" type="button" id="show">Não sei</button></form>` : `<button class="btn p lg" id="show">Mostrar resposta</button>`}</footer></div></div>`;
    unpack(v); ro = ajusta(v);
    const f = $('#ansf', v); if (f) { const inp = $('#ans', v); if (matchMedia('(pointer:fine)').matches) setTimeout(() => inp.focus(), 30); f.onsubmit = e => { e.preventDefault(); typed = inp.value.trim(); res = typed ? judge(typed, c.b) : 'erro'; vira(); }; }
    const z = $('#zoom', v); if (z) z.onclick = () => { const m = modal(`<div class="row"><h2 style="flex:1">Imagem</h2><button class="btn g" data-close>Fechar</button></div><div class="amp">${foto(c, flip)}</div>`, { wide: true }); unpack(m.el); };
    const s = $('#show', v); if (s) s.onclick = () => { if (dig) { res = 'erro'; typed = ''; } vira(); };
    $('#ops', v).onclick = opcoes;
    const nt = $('.notas', v); if (nt) nt.addEventListener('pointermove', () => nt.classList.add('mv'), { once: true });
    $$('[data-g]', v).forEach(b => b.onclick = () => grade(+b.dataset.g));
  };
  const grade = g => {
    if (performance.now() - tv < 350) return; // o clique duplo em Mostrar resposta não pode virar nota
    const c = q[i]; ant = { id: c.id, s: S.st.srs[c.id] ? { ...S.st.srs[c.id] } : null, i, q: [...q], g, k: c.k, m: S.st.mastery[c.k] ? { ...S.st.mastery[c.k] } : null }; answer(c, g); done++; if (g >= 2) ok++;
    if (g === 0) q.push(c); // volta ainda nesta sessão
    i++; flip = false; res = null; typed = ''; startT(); paint();
  };
  function startT() {
    stopT(); const c = q[i]; if (!P.timer || !c || !c.img || flip) return; left = P.secs;
    tmr = setInterval(() => { if (document.querySelector('.modal')) return; left--; const el = $('#pclock', v); if (el) { el.textContent = mmss(Math.max(0, left)); el.classList.toggle('low', left <= 10); } if (left <= 0) { stopT(); if (!flip) { res = 'tempo'; const inp = $('#ans', v); typed = inp ? inp.value.trim() : ''; if (typed && judge(typed, c.b) === 'ok') res = 'ok'; vira(); } } }, 1000);
  }
  const key = e => { if (/input|textarea/i.test(document.activeElement.tagName) || document.querySelector('.modal')) return; if (e.code === 'Space' && document.activeElement.closest('button,a')) return; if (e.code === 'Space' && !flip) { e.preventDefault(); if (q[i] && !(P.typed && q[i].img)) vira(); } else if (flip && '1234'.includes(e.key)) grade(+e.key - 1); };
  addEventListener('keydown', key);
  startT(); paint();
  return () => { removeEventListener('keydown', key); stopT(); ro && ro.disconnect(); document.body.classList.remove('sess'); };
}

export function browse(d) {
  const m = modal(`<div class="row"><h2 style="flex:1">${esc(d.n)}</h2><button class="btn g" data-close>Fechar</button></div><p class="mut sm">${d.cards.length} cartões. Toque para ver a resposta.</p><div class="list" style="max-height:62vh;overflow:auto">${d.cards.slice(0, 400).map(c => { const s = S.st.srs[c.id]; return `<details class="li" style="display:block"><summary style="cursor:pointer;display:flex;gap:16px;align-items:baseline"><span style="flex:1">${esc(c.f)}</span><span class="xs mut nowrap">${s ? (s.d <= Date.now() ? 'pendente' : 'em ' + fmtIvl(s.d - Date.now())) : 'novo'}</span></summary><div class="sm" style="padding:8px 0 4px 4px">${esc(c.b)}${c.x ? `<div class="mut xs" style="margin-top:4px">${esc(c.x)}</div>` : ''}${c.id.startsWith('u:') ? `<button class="btn g s badl" data-exc="${esc(c.id)}" style="margin-top:10px">Excluir cartão</button>` : ''}</div></details>`; }).join('')}${d.cards.length > 400 ? `<p class="mut sm">Mostrando os primeiros 400.</p>` : ''}</div>`, { wide: true });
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
