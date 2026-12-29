// Grifos nos resumos: selecionar um trecho mostra "Grifar" e "Criar cartão". O grifo guarda o texto e o que vem antes dele, não a posição:
// se o resumo mudar, ele continua no lugar certo, ou some da página e fica só na lista.
//   S.st.grifos[id] = { m: módulo, s: seção, x: texto, a: até 24 letras antes, t: hora }   apagado = { t, off: 1 }
import { esc, modal, toast, uid } from './core.js';
import { S, save } from './store.js';

const MAX = 700, LONGO = 'Trecho longo demais. Selecione até um parágrafo.', LETRA = /[\p{L}\p{N}]/u, FORA = 'svg,script,style,button,input,textarea,select,.num,.fixq';
const meus = m => Object.entries(S.st.grifos || {}).filter(([, g]) => g && g.x && g.m === m);
// texto corrido de uma seção, com espaços juntados; cada letra sabe de que nó veio
function mapa(sec) {
  let N = '', bloco = null; const P = [], w = document.createTreeWalker(sec, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeType === 1 ? n.matches(FORA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP : NodeFilter.FILTER_ACCEPT });
  for (let n; n = w.nextNode();) {
    const b = n.parentElement.closest('p,li,td,th,h2,h3,h4,figcaption,div,section'), t = n.data; if (b !== bloco && N && N.at(-1) !== ' ') { N += ' '; P.push(null); } bloco = b;
    for (let i = 0; i < t.length; i++) { const e = /\s/.test(t[i]); if (e && (!N || N.at(-1) === ' ')) continue; N += e ? ' ' : t[i]; P.push([n, i]); }
  }
  return { N, P };
}
function acha({ N }, g) { const i = g.a ? N.indexOf(g.a + g.x) : -1; return i >= 0 ? i + g.a.length : N.indexOf(g.x); }
function pinta({ P }, i, f, id) {
  const L = []; for (let k = i; k < f; k++) { const p = P[k]; if (!p) continue; const u = L.at(-1); if (u && u.n === p[0]) u.f = p[1] + 1; else L.push({ n: p[0], i: p[1], f: p[1] + 1 }); }
  for (const { n, i, f } of L) { if (!n.data.slice(i, f).trim() && !n.parentElement.closest('p,li,td,th,h2,h3,h4,figcaption')) continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, f); const m = document.createElement('mark'); m.className = 'gr'; m.dataset.g = id; r.surroundContents(m); }
}
const tira = (sec, id) => sec.querySelectorAll(`mark[data-g="${id}"]`).forEach(m => { const p = m.parentNode; m.replaceWith(...m.childNodes); p.normalize(); });

// secs(): seções [elemento, nome] que aceitam grifo; vai(elemento): rola até ele
export function grifador({ m, sr, doc, secs, vai, mudou }) {
  let pop = null, tm = 0, baixo = false; const touch = matchMedia('(pointer:coarse)');
  const secDe = n => { for (const [e, s] of secs()) if (e.contains(n)) return [e, s]; return null; };
  const some = () => { if (pop) { pop.remove(); pop = null; } };
  const limpa = () => { try { (sr && sr.getSelection ? sr.getSelection() : getSelection())?.removeAllRanges(); getSelection()?.removeAllRanges(); } catch { } };
  function faixa() {
    const s = getSelection(); let r = null;
    try { if (sr && s && s.getComposedRanges) { let c; try { c = s.getComposedRanges({ shadowRoots: [sr] })[0]; } catch { c = s.getComposedRanges(sr)[0]; } if (c && !c.collapsed) { r = document.createRange(); r.setStart(c.startContainer, c.startOffset); r.setEnd(c.endContainer, c.endOffset); } } } catch { }
    if (!r || r.collapsed) { const x = sr && sr.getSelection ? sr.getSelection() : s; if (x && x.rangeCount && !x.isCollapsed) r = x.getRangeAt(0); }
    return r && !r.collapsed ? r : null;
  }
  // a seleção vira um trecho de palavras inteiras, dentro de uma seção só
  function trecho() {
    const r = faixa(); if (!r) return null; const S0 = secDe(r.startContainer) || secDe(r.endContainer); if (!S0) return null; const M = mapa(S0[0]), { N, P } = M; let i = -1, f = -1;
    for (let k = 0; k < P.length; k++) { const p = P[k]; if (!p) continue; let d; try { d = r.comparePoint(p[0], p[1]); } catch { continue; } if (d === 0 && !(p[0] === r.endContainer && p[1] >= r.endOffset)) { if (i < 0) i = k; f = k + 1; } else if (i >= 0 && d > 0) break; }
    if (i < 0) return null; while (i < f && !LETRA.test(N[i]) && N[i] !== '(') i++; while (f > i && N[f - 1] === ' ') f--; if (f <= i) return null;
    while (i > 0 && LETRA.test(N[i]) && LETRA.test(N[i - 1])) i--; while (f < N.length && LETRA.test(N[f - 1]) && LETRA.test(N[f])) f++;
    return f - i < 3 ? null : { sec: S0[0], s: S0[1], M, i, f, r, x: N.slice(i, f) };
  }
  function guarda(T) {
    if (T.x.length > MAX) return toast(LONGO);
    let { i, f, M } = T; const junta = []; // encostou num grifo que já existe: vira um só
    for (const [id, g] of meus(m.id)) if (g.s === T.s) { const k = acha(M, g); if (k >= 0 && k <= f && k + g.x.length >= i) { i = Math.min(i, k); f = Math.max(f, k + g.x.length); junta.push(id); } }
    S.st.grifos ||= {}; const t = Date.now(), id = uid(); for (const j of junta) { S.st.grifos[j] = { t, off: 1 }; tira(T.sec, j); } if (junta.length) M = mapa(T.sec);
    S.st.grifos[id] = { m: m.id, s: T.s, x: M.N.slice(i, f), a: M.N.slice(Math.max(0, i - 24), i), t }; pinta(M, i, f, id); save(); limpa(); some(); mudou && mudou();
    const L = T.sec.querySelectorAll(`mark[data-g="${id}"]`); L.forEach(x => { x.classList.add('novo'); setTimeout(() => x.classList.remove('novo'), 700); });
  }
  const apaga = id => { const g = S.st.grifos[id]; if (!g) return; S.st.grifos[id] = { t: Date.now(), off: 1 }; for (const [e] of secs()) tira(e, id); save(); some(); mudou && mudou(); };
  function mostra(rs, botoes, id = '') {
    some(); const R = [...rs].filter(x => x.width > 1); if (!R.length) return; const a = R.reduce((p, q) => q.top < p.top ? q : p), z = R.reduce((p, q) => q.bottom > p.bottom ? q : p);
    pop = document.createElement('div'); pop.className = 'gpo'; if (id) pop.dataset.g = id; pop.setAttribute('role', 'toolbar'); pop.setAttribute('aria-label', 'Trecho selecionado');
    for (const [t, ao] of botoes) { const b = document.createElement('button'); b.textContent = t; b.onpointerdown = e => e.preventDefault(); b.onclick = ao; pop.append(b); } document.body.append(pop);
    // no toque, o menu do próprio aparelho fica em cima da seleção: este vai embaixo
    const h = pop.offsetHeight, w = pop.offsetWidth, cima = a.top - h - 10 > 70, abaixo = z.bottom + h + 24 < innerHeight - (innerWidth < 760 ? 80 : 0), sob = touch.matches ? abaixo : !cima, q = sob ? z : a, x = Math.min(innerWidth - w - 12, Math.max(12, q.left + q.width / 2 - w / 2)), y = sob ? Math.min(z.bottom + (touch.matches ? 22 : 10), innerHeight - h - 12) : Math.max(70, a.top - h - 10);
    pop.style.cssText = `left:${x}px;top:${y + scrollY}px;--ox:${q.left + q.width / 2 - x}px`; pop.classList.toggle('sob', sob);
  }
  const olha = () => { if (baixo || !doc.isConnected || document.querySelector('.modal-bg')) return; const T = trecho(); if (!T) return void (pop && !pop.dataset.g && some()); mostra(T.r.getClientRects(), [['Grifar', () => guarda(T)], ['Criar cartão', () => { if (T.x.length > MAX) return toast(LONGO); const n = negritos(T); limpa(); some(); cartao(T.x, n, m); }]]); };
  const mexeu = () => { clearTimeout(tm); if (pop && !pop.dataset.g && !faixa()) some(); tm = setTimeout(olha, touch.matches ? 320 : 60); };
  const desce = e => { if (pop && pop.contains(e.target)) return; baixo = e.pointerType === 'mouse'; }, sobe = () => { if (baixo) { baixo = false; clearTimeout(tm); tm = setTimeout(olha, 20); } };
  const negritos = T => { const L = []; for (const b of T.sec.querySelectorAll('b,strong')) if (T.r.intersectsNode(b) && !b.closest(FORA)) L.push(b.textContent.replace(/\s+/g, ' ').trim()); return L; };
  // tocar num grifo: tirar ou fazer cartão
  const toca = e => {
    const k = e.composedPath().find(x => x.matches && x.matches('mark.gr')); if (!k || e.composedPath().some(x => x.matches && x.matches('a')) || faixa()) return; const id = k.dataset.g, g = S.st.grifos[id]; if (!g) return;
    const sec = secDe(k)[0], L = [...sec.querySelectorAll(`mark[data-g="${id}"]`)], nb = L.map(x => x.closest('b,strong')).filter(Boolean).map(x => x.textContent.trim());
    setTimeout(() => mostra(L.flatMap(x => [...x.getClientRects()]), [['Criar cartão', () => { some(); cartao(g.x, nb, m); }], ['Tirar grifo', () => apaga(id)]], id), 0);
  };
  const fora = e => { if (pop && !pop.contains(e.target)) some(); }, esc1 = e => { if (e.key === 'Escape' && pop) { limpa(); some(); } };
  document.addEventListener('selectionchange', mexeu); document.addEventListener('pointerdown', fora, true); document.addEventListener('pointerdown', desce, true); addEventListener('pointerup', sobe); addEventListener('keydown', esc1); doc.addEventListener('click', toca);
  return {
    quantos: () => meus(m.id).length,
    pinta(so) { for (const [e, s] of so || secs()) { const G = meus(m.id).filter(([id, g]) => g.s === s && !e.querySelector(`mark[data-g="${id}"]`)); for (const [id, g] of G) { const M = mapa(e), i = acha(M, g); if (i >= 0) pinta(M, i, i + g.x.length, id); } } },
    // outro aparelho grifou ou tirou: a página acompanha
    acerta() { const on = new Set(meus(m.id).map(x => x[0])); for (const [e] of secs()) for (const id of new Set([...e.querySelectorAll('mark.gr')].map(x => x.dataset.g))) if (!on.has(id)) tira(e, id); this.pinta(); },
    lista() {
      const ordem = secs().map(x => x[1]), pos = new Map(); for (const [e] of secs()) [...e.querySelectorAll('mark.gr')].forEach(x => pos.has(x.dataset.g) || pos.set(x.dataset.g, pos.size));
      const L = meus(m.id).sort(([a, x], [b, y]) => ordem.indexOf(x.s) - ordem.indexOf(y.s) || (pos.get(a) ?? 1e4) - (pos.get(b) ?? 1e4));
      const M = modal(`<div class="row"><h2 style="flex:1">Grifos</h2><button class="btn g" data-close>Fechar</button></div><div class="gli">${L.map(([id, g]) => `<section data-g="${esc(id)}"><button class="tx">${esc(g.x)}</button><div><button class="btn g s" data-c>Criar cartão</button><button class="btn g s" data-t>Tirar</button></div></section>`).join('')}</div>`);
      M.el.querySelector('.gli').onclick = e => { const s = e.target.closest('[data-g]'); if (!s) return; const id = s.dataset.g, g = S.st.grifos[id]; if (e.target.closest('[data-t]')) { apaga(id); s.remove(); if (!M.el.querySelector('[data-g]')) M.close(); } else if (e.target.closest('[data-c]')) { M.close(); cartao(g.x, [], m); } else if (e.target.closest('.tx')) { M.close(); for (const [x] of secs()) { const k = x.querySelector(`mark[data-g="${id}"]`); if (k) return vai(k); } toast('O resumo mudou e este trecho não está mais nele'); } };
    },
    fim() { some(); clearTimeout(tm); document.removeEventListener('selectionchange', mexeu); document.removeEventListener('pointerdown', fora, true); document.removeEventListener('pointerdown', desce, true); removeEventListener('pointerup', sobe); removeEventListener('keydown', esc1); }
  };
}

// ---------- cartão a partir do trecho: toca-se nas palavras que devem sumir ----------
const chato = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function cartao(x, negs, m) {
  const P = x.split(' ').filter(Boolean), some = new Set(), nu = t => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  // já vem escondido o primeiro termo em negrito que não seja o trecho todo
  for (const n of negs) { const q = n.split(/\s+/).map(nu).map(chato).filter(Boolean); if (!q.length || q.length >= P.length || q.length > 5) continue; const i = P.findIndex((_, i) => q.every((w, j) => P[i + j] && chato(nu(P[i + j])) === w)); if (i >= 0) { q.forEach((_, j) => some.add(i + j)); break; } }
  const M = modal(`<h2>Novo cartão</h2><p class="mut" id="gc-d">Toque no que você quer lembrar.</p><div class="lac" role="group" aria-labelledby="gc-d">${P.map((p, i) => `<button data-i="${i}" aria-pressed="${some.has(i)}">${esc(p)}</button>`).join(' ')}</div>
    <div class="esc" hidden><label class="f">Pergunta<textarea class="in" id="gc-f"></textarea></label><label class="f">Resposta<textarea class="in" id="gc-b">${esc(x)}</textarea></label></div>
    <div class="row"><button class="btn g" id="gc-m">Escrever a pergunta</button><span class="sp"></span><button class="btn p" id="gc-ok">Criar cartão</button></div>`), r = M.el, q = s => r.querySelector(s); let livre = false;
  const ve = () => { q('#gc-ok').disabled = livre ? !(q('#gc-f').value.trim() && q('#gc-b').value.trim()) : !some.size; r.querySelectorAll('.lac button').forEach(b => { const i = +b.dataset.i, on = some.has(i); b.setAttribute('aria-pressed', on); b.classList.toggle('j', on && some.has(i + 1)); b.classList.toggle('k', on && some.has(i - 1)); }); };
  q('.lac').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; some.has(i) ? some.delete(i) : some.add(i); ve(); };
  q('#gc-m').onclick = () => { livre = !livre; q('.lac').hidden = q('#gc-d').hidden = livre; q('.esc').hidden = !livre; q('#gc-m').textContent = livre ? 'Esconder palavras' : 'Escrever a pergunta'; ve(); if (livre) q('#gc-f').focus(); }; r.oninput = ve;
  let foi = false; q('#gc-ok').onclick = () => {
    if (foi) return; foi = true; let f, b;
    if (livre) { f = q('#gc-f').value.trim(); b = q('#gc-b').value.trim(); }
    else { const F = [], B = []; let ult = -2, sep = ''; P.forEach((p, i) => { if (!some.has(i)) return F.push(p); const [, a, n, z] = p.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u); if (i === ult + 1 && !sep) { const u = F.pop(); F.push(u.replace(/_____.*$/, '_____') + z); B[B.length - 1] += ' ' + n; } else { F.push(a + '_____' + z); B.push(n); } ult = i; sep = z; }); f = F.join(' '); b = B.join('; '); }
    S.st.custom.cards.push({ id: 'u:' + uid(), f, b, x: livre ? '' : x, k: chato(f).slice(0, 40), name: f.slice(0, 60), deck: 'Meus cartões', catLabel: 'fn', do: m.id }); save(); M.close(); toast('Cartão criado');
  };
  ve();
}
