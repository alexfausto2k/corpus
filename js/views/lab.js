// Laboratório Prático: fotografias de peças reais com alfinetes, modos de estudo e envio de novas peças.
import { $, $$, esc, ic, load, norm, shuffle, toast, modal, uid, abas, centra, fatias, respiro, fonte } from '../core.js';
import { S, save, log, master, setLast } from '../store.js';
import { frase } from '../frase.js';
import { layout, pinHTML, movePin, margem } from '../pins.js';
import { buildBank, decks, erraNaProva, allCards, voltaGuia } from '../srs.js';
import { guia, guias, hoje, modsDe, camada, nomeMod } from '../guia.js';
import { FOTOS, linha, hojeEm, pendentes } from './flashcards.js';
import { seletor } from '../palco.js';
import { judge, indice, aquece } from '../answer.js';
import { parecidos, explica } from '../quizgen.js';
import { andamento, relogio, mmss, aSeguir, nomeVolta } from '../andamento.js';
import { regua, placar, avisoRevi } from '../qview.js';

let LAB = null, EXTRA = [], MESA = { wh: {}, capa: {}, rec: {} }; // medidas e capas de data/mesa.json (oficina/mesa.py)
const SYS = { cardiovascular: 'Cardiovascular', respiratorio: 'Respiratório', nervoso: 'Nervoso', esqueletico: 'Esquelético', digestorio: 'Digestório', urinario: 'Urinário', 'genital-masc': 'Genital masculino', 'genital-fem': 'Genital feminino', outro: 'Outros sistemas' };

// ---------- peças enviadas (banco do artifact ou, sem conta, IndexedDB local) ----------
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('corpus-lab', 1); r.onupgradeneeded = () => r.result.createObjectStore('pecas', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbAll() { try { const d = await idb(); return await new Promise(r => { const q = d.transaction('pecas').objectStore('pecas').getAll(); d.close(); q.onsuccess = () => r(q.result || []); q.onerror = () => r([]); }); } catch { return []; } }
async function idbPut(o) { const d = await idb(); return new Promise((r, j) => { const t = d.transaction('pecas', 'readwrite'); t.objectStore('pecas').put(o); d.close(); t.oncomplete = r; t.onerror = () => j(t.error); }); }
async function idbDel(id) { const d = await idb(); return new Promise(r => { const t = d.transaction('pecas', 'readwrite'); t.objectStore('pecas').delete(id); d.close(); t.oncomplete = r; }); }

// as peças do app são lidas uma vez por visita; as enviadas à turma vêm do banco sem segurar a tela (cópia de até 5 minutos)
let BASE = null, ENV = null, envT = 0;
async function base() {
  const l = await load('data/lab.json'), L = { ...l, regioes: { ...l.regioes }, pecas: [...l.pecas], notas: { ...l.notas }, dicas: { ...l.dicas } }, ids = new Set(L.pecas.map(p => p.id)); // listas novas: o banco de cartões usa o original
  for (const x of await Promise.all(['data/lab2.json', 'data/lab3.json', 'data/lab_tronco.json'].map(f => load(f).catch(() => null)))) { if (!x) continue; Object.assign(L.regioes, x.regioes); for (const p of x.pecas) if (!ids.has(p.id)) { ids.add(p.id); L.pecas.push(p); } Object.assign(L.notas, x.notas || {}); Object.assign(L.dicas, x.dicas || {}); }
  MESA = await load('data/mesa.json').catch(() => MESA);
  LAB = L; return L.pecas.map(p => ({ ...p, sys: L.regioes[p.r].sys, rn: L.regioes[p.r].n, src: 'gu' }));
}
async function doBanco() {
  try {
    const snap = await S.db.collection('pecas').get();
    return snap.docs.map(d => { const x = d.data(); return x && x.img && Array.isArray(x.m) ? { id: 'u-' + d.id, dbid: d.id, t: String(x.t || 'Peça'), v: String(x.v || ''), rn: String(x.rn || 'Peças enviadas'), sys: String(x.sys || 'outro'), img: String(x.img).startsWith('/_blob/') || String(x.img).startsWith('https://') ? String(x.img) : '', m: x.m.map(p => ({ n: String(p.n || ''), x: +p.x, y: +p.y, note: String(p.note || '') })), src: 'db' } : null; }).filter(Boolean);
  } catch (e) { console.warn(e); envT = 0; return []; }
}
const URLS = new Map(); // uma URL por foto local, em vez de uma nova a cada visita
async function loadAll(arg) {
  const b = await (BASE ||= base().catch(e => { BASE = null; throw e; }));
  EXTRA = [];
  if (S.db) { if (!ENV || Date.now() - envT > 3e5) { envT = Date.now(); ENV = doBanco(); } EXTRA.push(...(await Promise.race([ENV, new Promise(r => setTimeout(() => r(null), /^u-/.test(arg) ? 8000 : 2000))]) || [])); }
  for (const x of await idbAll()) { if (!URLS.has(x.id)) URLS.set(x.id, URL.createObjectURL(x.blob)); EXTRA.push({ ...x, img: URLS.get(x.id), src: 'local' }); }
  return [...b, ...EXTRA.filter(x => x.img)];
}
const note = (p, n) => (p.m.find(m => m.n === n) || {}).note || LAB.notas[n] || '';
const hint = n => LAB.dicas[n] || '';
// a legenda da foto só aparece no teste se não citar nenhuma das estruturas pedidas
const vista = p => { const v = ' ' + norm(p.v) + ' '; return p.m.some(m => norm(m.n).split(' ').some(w => w.length > 3 && v.includes(' ' + w))) ? '' : p.v || ''; };

// ---------- correção da resposta digitada ----------
// a leitura do texto é a de js/answer.js; aqui: artéria não vale por veia ou nervo, lado trocado é erro e lado esquecido é aceito com aviso
const TIPO = [['a', /^(a\.?|arteria|ramo|r\.)\s/], ['v', /^(v\.?|veia)\s/], ['n', /^(n\.?|nervo)\s/], ['m', /^(m\.?|musculo)\s/], ['l', /^(lig\.?|ligamento)\s/], ['o', /^osso\s/]];
const semAc = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); const tipo = s => (TIPO.find(([, r]) => r.test(semAc(s))) || [])[0]; const lados = s => semAc(s).match(/\b(direit|esquerd)[oa]\b/g) || [];
// nomes de todas as peças: o nome de outra estrutura é erro, não "quase". Montado aos poucos, com a tela já pronta, e só de novo se as peças mudarem
let IX = null, ixN = null, ixK = ''; const ix = () => IX ||= indice(ixN);
function preparaIX(all) { const n = all.flatMap(p => p.m.map(m => m.n)), k = n.length + '|' + EXTRA.map(p => p.id).join(); if (k === ixK) return; ixK = k; ixN = n; IX = null; setTimeout(() => aquece(n, fatias(8)).then(() => { if (ixN === n) ix(); }), 700); }
function avalia(val, alvo) {
  if (!norm(val)) return { ok: false }; const a = tipo(val), b = tipo(alvo); if (a && b && a !== b) return { ok: false };
  const L = lados(val), M = lados(alvo), j = judge(val, alvo, ix()); if (j === 'ok') return { ok: true }; if (j !== 'quase') return { ok: false };
  const tira = s => semAc(s).replace(/\b(direit|esquerd)[oa]\b/g, ' '); if ((L.length && M.length) || judge(tira(val), tira(alvo), ix()) !== 'ok') return { ok: false };
  return { ok: true, nota: M.length ? 'faltou o lado' : '' };
}

// a ordem das peças é a da lista (por grupo), para Anterior e Próxima andarem dentro do mesmo assunto
const ordena = all => { const g = {}; for (const p of all) (g[p.rn] ||= []).push(p); return Object.values(g).flat(); };
export async function render(v, arg) {
  if (!arg) await buildBank(); // só a lista mostra os baralhos
  const all = ordena(await loadAll(arg));
  preparaIX(all);
  if (arg === 'guia') return doGuia(v, all);
  if (arg === 'prova') return prova(v, all);
  if (arg === 'agora') { if (((PROVA.le() || {}).itens || []).some(x => /^cad\//.test(x[0]))) await buildBank(); const g = retoma(all); if (g) await poeFonte(g.items); if (g) return stations(v, g.items, g.secs, g.title, g); history.replaceState(null, '', '#laboratorio-prova'); return prova(v, all); }
  if (arg === 'fim') { if (ULT) { ULT(v); return () => fimEst && fimEst(); } }
  if (arg === 'revisao') return revisao(v, all);
  if (arg === 'enviar') return enviar(v);
  const p = all.find(x => x.id === arg);
  if (p) return viewer(v, p, all);
  if (/^r-/.test(arg)) { const ps = all.filter(x => regiao(x) === arg.slice(2)); if (ps.length) return assunto(v, ps); }
  if (arg) { history.replaceState(null, '', '#laboratorio'); document.body.dataset.v = 'laboratorio'; await buildBank(); } // resultado que já não existe (página recarregada) ou peça excluída: a lista, com os baralhos
  const D = decks(); await respiro(); if (v.isConnected) return library(v, all, D);
}

const PROVA = andamento('pratica');
function retoma(all) {
  const g = PROVA.le(); if (!g || !Array.isArray(g.itens)) return null; const acha = ([id, i]) => { const p = /^cad\//.test(id) ? doCadaver(id) : all.find(x => x.id === id); return p && p.m[i] ? { p, i } : null; };
  const items = g.itens.map(acha); if (items.some(x => !x) || g.res.length >= items.length) return null; return { ...g, items, res: g.res.map((r, k) => ({ ...items[k], ...r })) };
}
// imagem de identificação do Cadáver (só as do nosso Atlas) como estação, para os módulos sem foto da turma
const CAD = new Map(), pecaCad = c => ({ id: 'cad/' + c.id, cad: 1, t: 'Atlas do Corpus', v: '', img: c.img, sys: c.sys, rn: c.grp, m: [{ n: c.b, ...(c.pt ? { x: c.pt[0] * 100, y: c.pt[1] * 100 } : {}) }] });
const doCadaver = id => { if (!CAD.size) for (const c of allCards()) if (c.img && camada(c) === 'a') CAD.set('cad/' + c.id, c); const c = CAD.get(id); return c && pecaCad(c); };
const poeFonte = L => Promise.all(L.map(async x => { if (x.p.cad) x.p.img = await fonte(x.p.img).catch(() => x.p.img); }));
const idc = r => r.p.cad ? r.p.id.slice(4) : `${r.p.src2 === 'pratica' ? 'prc' : 'lab'}:${r.p.id}:${r.i}`; // o cartão que cobra a mesma estação
const continua = all => { const g = retoma(all); return g ? `<div class="cont"><a class="lin" href="#laboratorio-agora"><b>Continuar a prova</b><span class="num">${g.res.length} de ${g.items.length}</span></a><button class="btn g s" data-larga>Descartar</button></div>` : ''; };
const ligaContinua = v => { const b = $('[data-larga]', v); if (b) b.onclick = () => { PROVA.apaga(); b.parentElement.remove(); }; };

// ---------- mesa de peças ----------
// busca, sistema e altura da página ficam guardados: voltar de uma peça devolve a mesa como estava
const LISTA = { fs: '', fq: '', y: {}, de: '' }; let ordem = null;
const N = x => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const regiao = p => p.r || 'env ' + p.rn; // as peças enviadas não têm região própria: o grupo é o nome
const fotos = n => `${n} ${n === 1 ? 'foto' : 'fotos'}`;
// a foto inteira, com as legendas escritas nela cobertas pelas mesmas tarjas do visualizador
const medida = (p, r) => { const [w, h] = MESA.wh[p.id] || [4, 5]; return r ? [w * r[2], h * r[3]] : [w, h]; };
const foto = (p, cedo, r) => { const [w, h] = medida(p, r); return `<span class="ft" style="aspect-ratio:${w}/${h}"><span${r ? ` style="width:${1e4 / r[2]}%;height:${1e4 / r[3]}%;left:${-100 * r[0] / r[2]}%;top:${-100 * r[1] / r[3]}%"` : ''}><img decoding="async" ${cedo ? 'src' : 'data-src'}="${esc(p.img)}" alt="">${p.m.map(m => m.box ? `<i style="left:${m.box[0]}%;top:${m.box[1]}%;width:${m.box[2]}%;height:${m.box[3]}%"></i>` : '').join('')}</span></span>`; };
// cada foto só baixa quando chega perto da tela (o "lazy" do navegador pedia as 50 fotos, 5 MB, logo na abertura); nas prateleiras, também conforme correm para o lado
let olhos = []; const larga = () => { olhos.forEach(o => o.disconnect()); olhos = []; };
function carrega(el) {
  larga(); const poe = im => { if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } }, olha = (L, op, f) => { const o = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); f(e.target); } }), op); olhos.push(o); L.forEach(x => o.observe(x)); };
  olha($$('.fil', el), { rootMargin: '700px 0px' }, f => { const I = $$('img[data-src]', f); f.matches('.corre') ? olha(I, { root: f, rootMargin: '0px 320px' }, poe) : I.forEach(poe); });
}
// fileiras de peças pousadas na mesma linha, com tamanhos diferentes: a área de cada foto segue o ritmo, a largura segue a proporção dela
const RITMO = [1.5, .8, 1.15, .9, .85, 1.35, .95, 1.2, .8, 1.45, 1, .9], cabem = () => innerWidth < 700 ? 2 : innerWidth < 1200 ? 3 : 5;
const item = (x, cedo, st) => `<a class="pm" href="${x.href}" style="${st}">${foto(x.p, cedo, x.rec)}<b>${esc(x.n)}</b>${x.s ? `<span>${esc(x.s)}</span>` : ''}</a>`;
const lado = (x, k) => { const [w, h] = medida(x.p, x.rec), r = RITMO[k % RITMO.length]; return Math.sqrt(w / h * (w / h < .6 ? Math.min(r, .85) : r)); }; // foto muito alta não domina a fileira
function mesa(itens, { por = cabem(), ini = 0, cedo = 0, corre = false } = {}) {
  // no celular, com tudo à vista, cada sistema é uma prateleira que corre para o lado
  if (corre) return `<div class="fil corre">${itens.map((x, k) => item(x, k < cedo, `width:${(9.6 * lado(x, ini + k)).toFixed(1)}rem`)).join('')}</div>`;
  const out = []; for (let i = 0; i < itens.length;) {
    // não deixa uma foto sozinha na última fileira
    const resta = itens.length - i, n = resta === por + 1 && por > 2 ? por - 1 : Math.min(por, resta), F = itens.slice(i, i + n), W = F.map((x, k) => lado(x, ini + i + k));
    const soma = Math.max(W.reduce((a, b) => a + b, 0), por * .86); out.push(`<div class="fil" style="--n:${n}">${F.map((x, k) => item(x, i + k < cedo, `--w:${(W[k] / soma).toFixed(4)}`)).join('')}</div>`); i += n;
  } return out.join('');
}
// o título que diz a resposta (foto de poucas estruturas) não vai embaixo da foto; na busca, quem digitou já sabe o nome
const entrega = p => { const t = norm(p.t); return p.m.length < 4 && p.m.some(m => { const n = norm(m.n); return n && t.includes(n); }); };
const umaPeca = (p, q) => { const i = q ? p.m.findIndex(m => N(m.n).includes(q)) : -1; return { p, href: '#laboratorio-' + esc(p.id), n: q || !entrega(p) ? p.t : vista(p) || p.rn, s: i >= 0 ? p.m[i].n : `${p.m.length} ${p.m.length > 1 ? 'estruturas' : 'estrutura'}` }; };
const ordCapa = ps => { const i = Object.keys(MESA.capa).indexOf(regiao(ps[0])); return i < 0 ? 99 : i; };
const capa = ps => ps.find(p => p.id === MESA.capa[regiao(ps[0])]) || ps.find(p => !p.m.some(m => m.box)) || ps[0];
// guarda a altura ao abrir uma foto; ao trocar de número de colunas (girar o aparelho), refaz as fileiras
function vida(v, paint) {
  const k = location.hash, y = LISTA.y[k]; LISTA.de = k; paint(); if (y) requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, y)));
  const sai = e => { if (e.target.closest('.pm')) LISTA.y[k] = scrollY; }; v.addEventListener('click', sai);
  let c = cabem(); const gira = () => { if (cabem() !== c) { c = cabem(); paint(); } }; addEventListener('resize', gira);
  return () => { removeEventListener('resize', gira); larga(); if (!location.hash.startsWith('#laboratorio')) LISTA.y = {}; };
}
function library(v, all, D = decks()) {
  const wrong = reviewList(all).length, fl = FOTOS.map(id => D.find(d => d.id === id)).filter(Boolean), h = hojeEm(fl), SI = [...new Set(all.map(p => p.sys))].sort((a, b) => ORD.indexOf(a) - ORD.indexOf(b));
  if (LISTA.fs && !SI.includes(LISTA.fs)) LISTA.fs = '';
  v.innerHTML = `<h1>Praticar</h1>${abas('laboratorio')}${continua(all)}
  <div class="hj"><p class="g">${all.length} peças</p><a class="btn p" href="#laboratorio-prova">Montar prova</a>${wrong ? `<a class="btn g" href="#laboratorio-revisao">Refazer ${wrong} ${wrong === 1 ? 'erro' : 'erros'}</a>` : ''}<button class="btn g" id="irf">Cartões com fotos${h ? `, ${h} hoje` : ''}</button></div>
  <div class="cab">${seletor([['', 'Tudo'], ...SI.map(s => [s, esc(SYS[s] || s)])], LISTA.fs)}<input class="in" id="lq" type="search" placeholder="Buscar peça ou estrutura" aria-label="Buscar peça ou estrutura" autocomplete="off" value="${esc(LISTA.fq)}"></div>
  <div id="lg"></div>
  <section class="cfo" id="cfo"><h2>Cartões com fotos</h2><div class="fl2">${pendentes(fl).map(d => linha(d, '#flashcards-' + d.id)).join('')}</div></section>
  <div class="row" style="margin-top:36px"><a class="btn g" href="#laboratorio-enviar">Enviar uma peça</a></div>
  <details class="notas-f"><summary>Fontes das fotos</summary><p>${esc(LAB.fonte)} Peças enviadas pela monitoria aparecem aqui junto com as originais.</p></details>`;
  ligaContinua(v);
  // sem busca, uma foto por assunto, separadas por sistema; com busca, as fotos que têm a estrutura
  const paint = () => { pinta(); carrega(v); }, pinta = () => {
    const q = N(LISTA.fq).trim(), fs = LISTA.fs, pal = q.split(/\s+/);
    ordem = all.filter(p => { if (fs && p.sys !== fs) return false; if (!q) return true; const t = N(p.t + ' ' + p.rn), T = [t, ...p.m.map(m => N(m.n))]; return T.some(x => pal.every(w => x.includes(w))); });
    const g = {}; for (const p of ordem) (g[regiao(p)] ||= []).push(p); const E = Object.values(g), el = $('#lg', v);
    if (!E.length) { el.innerHTML = '<p class="mut" style="margin:24px 0">Nenhuma peça com esse nome. Tente outra estrutura ou outro sistema.</p>'; return; }
    if (q) { el.innerHTML = `<p class="mut" role="status">${ordem.length === 1 ? '1 peça' : ordem.length + ' peças'}</p><div class="mesa">${mesa(ordem.map(p => umaPeca(p, q)))}</div>`; return; }
    let k = 0; el.innerHTML = SI.map(s => [s, E.filter(ps => ps[0].sys === s).sort((a, b) => ordCapa(a) - ordCapa(b))]).filter(x => x[1].length).map(([s, R], j) => { const L = R.map(ps => ({ p: capa(ps), rec: MESA.rec[regiao(ps[0])], href: '#laboratorio-' + (ps.length === 1 ? esc(ps[0].id) : 'r-' + esc(encodeURIComponent(regiao(ps[0])))), n: ps[0].rn, s: fotos(ps.length) })), m = mesa(L, { ini: k, cedo: j ? 0 : 5, corre: !fs && cabem() === 2 && L.length > 2 }); k += 5; return `<section class="sis-m">${fs ? '' : `<h2>${esc(SYS[s] || s)}</h2>`}<div class="mesa">${m}</div></section>`; }).join('');
  };
  $('#irf', v).onclick = () => $('#cfo', v).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  let tq; $('#lq', v).oninput = e => { clearTimeout(tq); const x = e.target.value; tq = setTimeout(() => { LISTA.fq = x; paint(); }, 120); };
  $$('.assu button', v).forEach(b => b.onclick = () => { LISTA.fs = b.dataset.a; $$('.assu button', v).forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); });
  centra($('.assu [aria-pressed=true]', v)); // só a fileira anda; a página fica onde está
  const fim = vida(v, paint); return () => { clearTimeout(tq); fim(); };
}
const ORD = ['cardiovascular', 'respiratorio', 'nervoso', 'esqueletico', 'digestorio', 'urinario', 'genital-masc', 'genital-fem', 'outro'];
// todas as fotos de um assunto
function assunto(v, ps) {
  v.innerHTML = `<a class="volta" href="#laboratorio">Peças</a><h1 class="nome">${esc(ps[0].rn)}</h1><p class="mut">${fotos(ps.length)}</p><div class="mesa as" id="lg"></div>`; ordem = null;
  return vida(v, () => { $('#lg', v).innerHTML = mesa(ps.map(p => umaPeca(p)), { cedo: 4 }); carrega(v); });
}

// ---------- palco com zoom e arraste ----------
export function stage(host, p, opts = {}) {
  host.innerHTML = `<div class="stage" tabindex="0" aria-label="Fotografia da peça; use a roda do mouse ou dois dedos para ampliar"><div class="cv"><img alt="Fotografia da peça"></div><div class="masks"></div><div class="pins"></div>
  <div class="stagebar"><button data-a="in" title="Ampliar" aria-label="Ampliar">${ic('zin')}</button><button data-a="out" title="Reduzir" aria-label="Reduzir">${ic('zout')}</button><button data-a="fit" title="Enquadrar" aria-label="Enquadrar a foto">${ic('reset')}</button><button data-a="hide" title="Esconder os números para ver a peça (tecla H)" aria-label="Esconder os números" aria-pressed="false">${ic('pin')}</button>${opts.labels !== false ? `<button data-a="lab" title="Mostrar ou ocultar legendas" aria-label="Mostrar legendas" aria-pressed="false">${ic('eye')}</button>` : ''}</div><div class="stagecap">${esc(opts.labels === false ? vista(p) : p.v || '')}</div></div>`;
  const st = host.querySelector('.stage'), cv = st.querySelector('.cv'), img = cv.querySelector('img'), pl = st.querySelector('.pins'), mk = st.querySelector('.masks');
  let s = 1, s0 = 1, tx = 0, ty = 0, iw = 1, ih = 1; const toque = matchMedia('(pointer:coarse)').matches; const T = { show: !!opts.show, sel: opts.marca ?? null, marks: {}, only: opts.only ?? null };
  // medidas guardadas: ler o tamanho a cada movimento do dedo obrigava o navegador a refazer o layout
  let la = [0, 0], R0 = null; const tam = () => la[0] ? la : [st.clientWidth, st.clientHeight], canto = () => R0 || st.getBoundingClientRect();
  let quadro = 0; // no máximo um redesenho por quadro da tela, mesmo com muitos alfinetes
  const apply = () => {
    // a foto não escapa da moldura: folga só até um quarto da tela
    const [W, H] = tam(), w = iw * s, h = ih * s; tx = w <= W ? (W - w) / 2 : Math.min(W * .25, Math.max(W * .75 - w, tx)); ty = h <= H ? (H - h) / 2 : Math.min(H * .25, Math.max(H * .75 - h, ty));
    quadro ||= requestAnimationFrame(() => { quadro = 0; cv.style.transform = `translate(${tx}px,${ty}px) scale(${s})`; st.classList.toggle('zoomed', s > s0 * 1.02); place(); });
  };
  let sm = null, sp = null; // o que está montado: enquanto for o mesmo, as peças só mudam de lugar
  const place = () => {
    // legendas escritas na própria foto: tarjas que as cobrem enquanto as legendas estão ocultas
    const tj = p.m.map((m, i) => i).filter(i => p.m[i].box && !(T.show || T.marks[i] === 'ok' || T.reveal?.[i])), km = tj + '|' + T.sel;
    if (km === sm) tj.forEach((i, k) => { const b = p.m[i].box, e = mk.children[k].style; e.left = tx + s * b[0] / 100 * iw + 'px'; e.top = ty + s * b[1] / 100 * ih + 'px'; e.width = s * b[2] / 100 * iw + 'px'; e.height = s * b[3] / 100 * ih + 'px'; });
    else sm = km, mk.innerHTML = tj.map(i => { const m = p.m[i]; return `<button class="mask ${T.sel === i ? 'sel' : ''}" data-i="${i}" style="left:${tx + s * m.box[0] / 100 * iw}px;top:${ty + s * m.box[1] / 100 * ih}px;width:${s * m.box[2] / 100 * iw}px;height:${s * m.box[3] / 100 * ih}px" aria-label="Legenda oculta ${i + 1}"></button>`; }).join('');
    // o número fica afastado do ponto, ligado por uma linha, para não cobrir a estrutura
    const [W, H] = tam(), nomes = T.show && W >= 700; // no celular os nomes aparecem na lista logo abaixo, sem tapar a foto
    const vis = p.m.map((m, i) => i).filter(i => !T.hide && p.m[i].x !== undefined && !((T.only !== null && T.only !== i) || (p.m[i].box && T.show)));
    const P = vis.map(i => [tx + s * p.m[i].x / 100 * iw, ty + s * p.m[i].y / 100 * ih]);
    st.classList.toggle('nopins', !!T.hide);
    if (nomes) { sp = null; pl.innerHTML = margem(vis.map((i, k) => ({ i, n: p.m[i].n, px: P[k][0], py: P[k][1], cls: T.sel === i ? 'sel' : '' })).filter(x => x.px > 0 && x.py > 0 && x.px < W && x.py < H), W, H); return; }
    const B = layout(P, W, H, W < 560 ? 28 : 34);
    const E = vis.map((i, k) => ({ i, px: P[k][0], py: P[k][1], bx: B[k][0], by: B[k][1], W, txt: T.only !== null ? '?' : i + 1, cls: `${T.sel === i ? 'sel' : ''} ${T.marks[i] || ''}`, label: T.marks[i] === 'ok' || T.reveal?.[i] ? p.m[i].n : '', aria: `Alfinete ${i + 1}` })), kp = W + '|' + E.map(e => [e.i, e.cls, !!e.label, e.txt]).join(';');
    if (kp === sp) { const C = pl.children; E.forEach((e, k) => movePin([C[k * 3], C[k * 3 + 1], C[k * 3 + 2]], e)); return; }
    sp = kp; pl.innerHTML = E.map(pinHTML).join('');
  };
  const fit = () => { const W = st.clientWidth, H = st.clientHeight; if (!W || !H) return; s = s0 = Math.min(W / iw, H / ih); tx = (W - iw * s) / 2; ty = (H - ih * s) / 2; apply(); };
  img.onload = () => { iw = img.naturalWidth; ih = img.naturalHeight; cv.style.width = iw + 'px'; fit(); };
  img.src = p.img;
  const zoom = (f, cx = st.clientWidth / 2, cy = st.clientHeight / 2) => { const ns = Math.max(s0, Math.min(Math.max(6, s0 * 8), s * f)); tx = cx - (cx - tx) * ns / s; ty = cy - (cy - ty) * ns / s; s = ns; apply(); };
  st.addEventListener('wheel', e => { e.preventDefault(); const r = st.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  st.addEventListener('dblclick', e => { if (e.target.closest('.stagebar,.pin,.pk-dot,.pk-m,.mask')) return; const r = st.getBoundingClientRect(); s > s0 * 1.02 ? fit() : zoom(2.5, e.clientX - r.left, e.clientY - r.top); });
  const pts = new Map(); let last = null, moved = 0, pinchD = 0;
  st.addEventListener('pointerdown', e => { if (e.target.closest('.stagebar,.pin,.pk-dot,.pk-m,.mask')) return; st.setPointerCapture(e.pointerId); R0 = st.getBoundingClientRect(); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; moved = 0; st.classList.add('drag'); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  st.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const r = canto(); if (pinchD) zoom(d / pinchD, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinchD = d; return; }
    // no toque, um dedo só arrasta a foto depois de ampliar (sem ampliação, o dedo rola a página)
    if (toque && s <= s0 * 1.02) { last = [e.clientX, e.clientY]; return; }
    tx += e.clientX - last[0]; ty += e.clientY - last[1]; moved += Math.abs(e.clientX - last[0]) + Math.abs(e.clientY - last[1]); last = [e.clientX, e.clientY]; apply();
  });
  const up = e => { pts.delete(e.pointerId); if (!pts.size) { R0 = null; st.classList.remove('drag'); } pinchD = 0; if (pts.size === 1) last = [...pts.values()][0]; };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  st.querySelector('.stagebar').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'in') zoom(1.3); if (a === 'out') zoom(1 / 1.3); if (a === 'fit') fit(); if (a === 'hide') { T.hide = !T.hide; b.classList.toggle('on', !!T.hide); b.setAttribute('aria-pressed', !!T.hide); place(); } if (a === 'lab') { T.show = !T.show; b.classList.toggle('on', T.show); b.setAttribute('aria-pressed', T.show); place(); opts.onLabels && opts.onLabels(T.show); } };
  pl.addEventListener('click', e => { const b = e.target.closest('.pin,.pk-dot,.pk-m'); if (b && opts.onPin) opts.onPin(+b.dataset.i); });
  mk.addEventListener('click', e => { const b = e.target.closest('.mask'); if (b && opts.onPin) opts.onPin(+b.dataset.i); });
  st.addEventListener('keydown', e => { if (e.key === '+' || e.key === '=') zoom(1.2); if (e.key === '-') zoom(1 / 1.2); if (e.key === '0') fit(); if (e.key === 'h' || e.key === 'H') st.querySelector('[data-a=hide]').click(); const d = s > s0 * 1.02 && { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); tx += d[0]; ty += d[1]; apply(); } });
  // o teclado do celular muda a altura do palco: quem ampliou não perde o ponto que estava vendo
  const ro = new ResizeObserver(() => { const W = st.clientWidth, H = st.clientHeight, [w0, h0] = la; la = [W, H]; R0 = null; if (iw > 1 && W && H) { if (s <= s0 * 1.02) fit(); else { tx += (W - w0) / 2; ty += (H - h0) / 2; s0 = Math.min(W / iw, H / ih); s = Math.max(s, s0); apply(); } } }); ro.observe(st);
  return { T, place, fit, destroy: () => { ro.disconnect(); cancelAnimationFrame(quadro); quadro = 1; } };
}

// ---------- uma peça: estudo e identificação por marcador ----------
let ultimoModo = 'estudo'; // quem está testando continua testando na próxima peça
async function viewer(v, p, all) {
  setLast('laboratorio-' + p.id, p.t, `Laboratório · ${p.rn}`);
  const [mu, st] = await Promise.all([load('data/muscles.json'), load('data/structures.json')]), fichas = await explica(p.m.map(m => m.n)).catch(() => ({}));
  const key3d = n => { const k = norm(n); const s = Object.entries(st.s).find(([, x]) => norm(x.n) === k); return s ? s[0] : (mu.m.find(m => norm(m.n) === k) || {}).id; };
  const fila = ordem && ordem.length > 1 && ordem.some(x => x.id === p.id) ? ordem : all, idx = fila.findIndex(x => x.id === p.id), prev = fila[(idx - 1 + fila.length) % fila.length], next = fila[(idx + 1) % fila.length];
  let mode = ultimoModo, cur = null; const done = {};
  v.innerHTML = `<div class="vz"><a class="volta" href="${esc(LISTA.de || (all.filter(x => regiao(x) === regiao(p)).length > 1 ? '#laboratorio-r-' + encodeURIComponent(regiao(p)) : '#laboratorio'))}">Peças</a><h1 id="pt" class="nome">${esc(p.t)}</h1><nav><a class="btn g s" href="#laboratorio-${esc(prev.id)}">Anterior</a><a class="btn g s" href="#laboratorio-${esc(next.id)}">Próxima</a>${p.src !== 'gu' && (S.canEdit || p.src === 'local') ? '<button class="btn g s" id="delp">Remover</button>' : ''}</nav></div>
  <div class="lab"><div id="stg"></div><div class="panel" id="pn"></div></div>`;
  let digitou = false; const abre = i => { cur = i; S2.T.sel = i; if (mode === 'estudo') { const R = (S2.T.reveal ||= {}); const c = $('#stg .stagecap', v);
    // segundo toque no mesmo número: esconde o nome de novo
    if (R[i]) { delete R[i]; S2.T.sel = null; cur = null; if (c) { c.textContent = p.v || ''; c.classList.remove('on'); } S2.place(); paint(); return; }
    R[i] = true; if (c) { c.innerHTML = `<b>${i + 1}. ${esc(p.m[i].n)}</b>${innerWidth < 1000 ? ' · <a href="#" data-goinfo style="color:inherit;text-decoration:underline">ver explicação</a>' : ''}`; c.classList.add('on'); const g = c.querySelector('[data-goinfo]'); if (g) g.onclick = e => { e.preventDefault(); $('#pn', v).scrollIntoView({ behavior: 'smooth', block: 'start' }); }; } } S2.place(); paint(); };
  const S2 = stage($('#stg', v), p, { onPin: i => abre(i), onLabels: () => { cur = null; S2.T.sel = null; S2.T.reveal = {}; const c = $('#stg .stagecap', v); c.textContent = p.v || ''; c.classList.remove('on'); S2.place(); paint(); } });
  const paint = () => {
    const pn = $('#pn', v); $('#pt', v).textContent = mode === 'quiz' ? p.rn : p.t; v.querySelector('.lab').classList.toggle('testando', mode === 'quiz');
    const head = `<div class="seg"><button class="${mode === 'estudo' ? 'on' : ''}" data-m="estudo">Estudar</button><button class="${mode === 'quiz' ? 'on' : ''}" data-m="quiz">Testar</button></div>`;
    if (mode === 'estudo') {
      pn.innerHTML = head + (p.nota && cur === null ? `<div class="fb"><b>Nota da prancha</b>${esc(p.nota)}</div>` : '') + (cur === null ? `<p class="sm mut">Toque num número${p.m.some(m => m.box) ? ' ou numa tarja' : ''} para ver o nome.</p><div class="list">${p.m.map((m, i) => `<button class="li" data-i="${i}" style="border-left:0;border-right:0;border-top:0;background:none;text-align:left;width:100%"><span class="num mut">${i + 1}</span><b>${S2.T.show || S2.T.reveal?.[i] ? esc(m.n) : 'Ver nome'}</b></button>`).join('')}</div>` : info(cur));
      pn.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { S2.T.reveal && delete S2.T.reveal[+b.dataset.i]; abre(+b.dataset.i); });
    } else {
      const left = p.m.map((_, i) => i).filter(i => done[i] === undefined);
      if (cur === null || done[cur] !== undefined) cur = left[0] ?? null;
      S2.T.sel = cur; S2.place();
      if (cur === null) {
        const ok = Object.values(done).filter(Boolean).length;
        pn.innerHTML = head + `<div class="fb ${ok === p.m.length ? 'ok' : 'bad'}"><b>${ok} de ${p.m.length} corretas</b>Você terminou esta peça.</div><div class="row"><button class="btn p" id="again">Refazer</button><a class="btn" href="#laboratorio-${esc(next.id)}">Próxima peça</a></div>`;
        $('#again', pn).onclick = () => { for (const k in done) delete done[k]; S2.T.marks = {}; cur = null; paint(); };
      } else {
        pn.innerHTML = head + `<div class="row"><b>Número ${cur + 1}</b><span class="sp"></span><span class="mut sm">${Object.keys(done).length}/${p.m.length}</span></div>
        <label class="f">Qual estrutura está indicada?<div class="ans"><input class="in" id="ain" autocomplete="off" placeholder="Digite o nome"><button class="btn p" id="aok">Responder</button></div></label>
        <button class="btn g s" id="amc" style="align-self:flex-start">Ver alternativas</button><div id="aopts"></div>
        ${hint(p.m[cur].n) ? `<details class="sm"><summary class="mut" style="cursor:pointer">Dica</summary><p style="margin-top:6px">${esc(hint(p.m[cur].n))}</p></details>` : ''}`;
        const inp = $('#ain', pn); if (matchMedia('(pointer:fine)').matches || digitou) inp.focus({ preventScroll: true }); inp.oninput = () => { digitou = true; };
        const submit = val => { if (!norm(val)) return inp.focus(); grade(cur, val); };
        $('#aok', pn).onclick = () => submit(inp.value);
        inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); submit(inp.value); } };
        $('#amc', pn).onclick = () => {
          const nomes = L => L.flatMap(x => x.m.map(m => m.n)), opts = shuffle([p.m[cur].n, ...parecidos(p.m[cur].n, nomes(all.filter(x => x.rn === p.rn)), nomes(all.filter(x => x.sys === p.sys)))]);
          $('#amc', pn).remove(); $('#aopts', pn).innerHTML = `<div class="opts">${opts.map((o, i) => `<button class="opt" data-o="${esc(o)}"><span class="L">${'ABCDE'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>`; inp.blur();
          $$('[data-o]', pn).forEach(b => b.onclick = () => submit(b.dataset.o));
        };
      }
    }
    pn.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = ultimoModo = b.dataset.m; cur = null; for (const k in done) delete done[k]; S2.T.show = false; const lb = $('#stg [data-a=lab]', v); if (lb) { lb.classList.remove('on'); lb.setAttribute('aria-pressed', 'false'); } S2.T.reveal = {}; S2.T.marks = {}; const c = $('#stg .stagecap', v); c.textContent = p.v || ''; c.classList.remove('on'); S2.place(); paint(); });
    const k = $('[data-k3]', pn); if (k) k.onclick = () => location.hash = 'atlas-' + k.dataset.k3;
    const ai = $('[data-ai]', pn); if (ai) ai.onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Explique a estrutura "${ai.dataset.ai}" (${p.rn}): localização, função, relações anatômicas e como reconhecê-la em uma peça cadavérica.`); };
  };
  const info = (i, fb) => {
    const m = p.m[i], k3 = key3d(m.n);
    return `${fb || ''}<div><div class="xs mut">Número ${i + 1}</div><h3 class="nome">${esc(m.n)}</h3></div>
    <div class="kv">${[note(p, m.n), fichas[m.n]].filter(Boolean).map(x => `<div>${esc(x)}</div>`).join('')}
    <div><b>Peça</b>${esc(p.v || p.rn)}</div>
    ${hint(m.n) ? `<div><b>Dica para reconhecer na peça</b>${esc(hint(m.n))}</div>` : ''}</div>
    <div class="row">${k3 ? `<button class="btn s" data-k3="${k3}">Ver no Atlas</button>` : ''}<button class="btn s" data-ai="${esc(m.n)}">Função e relações</button></div>
    ${mode === 'estudo' ? `<button class="btn g s" id="back" style="align-self:flex-start">Todos os números</button>` : ''}`;
  };
  const grade = (i, val) => {
    const m = p.m[i]; const { ok, nota: obs } = avalia(val, m.n);
    done[i] = ok; S2.T.marks[i] = ok ? 'ok' : 'bad'; (S2.T.reveal ||= {})[i] = true; S2.place();
    log('lab', { name: m.n, ok, ans: val, peca: p.id, title: p.t }); master(norm(m.n), ok, { name: m.n, sys: p.sys, reg: 'gu', src: 'lab' });
    const pn = $('#pn', v);
    pn.innerHTML = info(i, `<div class="fb ${ok ? 'ok' : 'bad'}"><b>${ok ? 'Correto' : 'Não foi dessa vez'}</b>${ok ? (obs ? 'Mas ' + obs + '.' : '') : `Você respondeu: ${esc(val || '(em branco)')}`}</div>`) + `<button class="btn p" id="nx">${Object.keys(done).length < p.m.length ? 'Próximo' : 'Ver resultado'}</button>`;
    $('#nx', pn).onclick = () => { cur = null; paint(); }; if (matchMedia('(pointer:fine)').matches) $('#nx', pn).focus({ preventScroll: true }); else pn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const k = $('[data-k3]', pn); if (k) k.onclick = () => location.hash = 'atlas-' + k.dataset.k3;
    const ai = $('[data-ai]', pn); if (ai) ai.onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Explique a estrutura "${m.n}": função, relações anatômicas e como reconhecê-la em uma peça.`); };
  };
  paint();
  $('#pn', v).addEventListener('click', e => { if (e.target.closest('#back')) { cur = null; S2.T.sel = null; S2.place(); paint(); } });
  const del = $('#delp', v); if (del) del.onclick = async () => {
    const m = modal(`<h2>Remover esta peça?</h2><p class="mut">${p.src === 'db' ? 'Ela deixará de aparecer para todos os estudantes.' : 'Ela será apagada deste navegador.'}</p><div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn bad" id="cf">Remover</button></div>`);
    m.el.querySelector('#cf').onclick = async () => { try { if (p.src === 'db') { await S.db.doc('pecas/' + p.dbid).delete(); ENV = null; } else await idbDel(p.id); toast('Peça removida'); m.close(); location.hash = 'laboratorio'; } catch (e) { toast('Não foi possível remover'); } };
  };
  // teclado: setas passam de número (ou de peça, nos extremos); no teste, 1 a 5 escolhe a alternativa
  const tecla = e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal') || document.body.classList.contains('travado') || e.target.closest?.('input,select,textarea')) return;
    if (mode === 'quiz') { const o = $$('[data-o]', v)[e.key - 1]; if (o) { e.preventDefault(); o.click(); } return; }
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = cur === null ? (d > 0 ? 0 : p.m.length - 1) : cur + d; if (n < 0 || n >= p.m.length) { location.hash = 'laboratorio-' + (d > 0 ? next : prev).id; return; }
    S2.T.reveal = {}; abre(n);
  };
  document.addEventListener('keydown', tecla); new Image().src = next.img;
  return () => { S2.destroy(); document.removeEventListener('keydown', tecla); };
}

// ---------- estações: prova prática e revisão ----------
function reviewList(all) {
  const last = {}; for (const l of S.st.log.filter(l => l.k === 'lab')) if (!(l.name in last)) last[l.name] = l;
  const out = []; for (const [n, l] of Object.entries(last)) if (!l.ok) { const p = all.find(x => x.id === l.peca) || all.find(x => x.m.some(m => m.n === n)); if (p) out.push({ p, i: p.m.findIndex(m => m.n === n) }); }
  return out.filter(x => x.i >= 0);
}
// tarefa de hoje do guia: estações só dos módulos dela, divididas entre eles
export function estacoes(all, mods, n) {
  const C = new Map(allCards().map(c => [c.id, c])), P = Object.fromEntries(mods.map(m => [m, []])), ult = {}; for (const l of S.st.log) if (l.k === 'lab' && !(l.name in ult)) ult[l.name] = l.ok;
  for (const p of all) p.m.forEach((_, i) => { const c = C.get(idc({ p, i })); if (c) for (const m of modsDe(c)) P[m] && P[m].push({ p, i }); });
  const sem = mods.filter(m => !P[m].length), K = Object.fromEntries(sem.map(m => [m, []])); if (sem.length) for (const c of C.values()) if (c.img && camada(c) === 'a') { const m = modsDe(c)[0]; K[m] && K[m].push({ p: pecaCad(c), i: 0 }); }
  const nota = x => { const o = ult[x.p.m[x.i].n]; return o === false ? 0 : o === undefined ? 1 : 2; }, filas = mods.map(m => { const L = P[m].length ? P[m] : K[m]; return shuffle(L).sort((a, b) => nota(a) - nota(b)); }); // primeiro o que errou, depois o que nunca caiu
  const out = [], nomes = new Set(), fotos = new Set();
  for (const rep of [0, 1]) { const F = filas.map(f => [...f]); while (out.length < n && F.some(f => f.length)) for (const f of F) { if (out.length >= n) break; let x; while (x = f.shift()) { const k = norm(x.p.m[x.i].n); if (nomes.has(k) || !rep && fotos.has(x.p.img)) continue; nomes.add(k); fotos.add(x.p.img); out.push(x); break; } } }
  return { items: shuffle(out), sem: mods.filter(m => !P[m].length && !(K[m] || []).length) };
}
async function doGuia(v, all) {
  await buildBank(); const g = guia(), h = g && hoje(); if (!h) { history.replaceState(null, '', '#laboratorio-prova'); return prova(v, all); }
  const L = h.itens.filter(x => x.tipo === 'prat'), x = L.find(x => !x.ok) || L[0] || { g: g.id, tipo: 'prat', mods: g.mods, n: 10, feito: 0 }, dono = guias().find(y => y.id === x.g) || g, velha = PROVA.le(), res = velha && velha.res ? velha.res.length : 0;
  const vai = () => { history.replaceState(null, '', voltaGuia()); location.hash = 'laboratorio-agora'; };
  if (velha && velha.guia && velha.guia.g === x.g && velha.guia.passo === x.id && retoma(all)) return vai(); // a mesma tarefa pela metade continua
  const { items, sem } = estacoes(all, x.mods, Math.max(5, Math.round(x.n * (1 - (x.ok ? 0 : x.feito || 0))))), nomes = L => L.map(nomeMod).join(', ');
  if (!items.length) { v.innerHTML = `<div class="gvz"><h1>Ainda não há fotos</h1><p class="mut">O site não tem foto nem imagem para treinar ${esc(nomes(x.mods))}. Peça ao professor ou à monitoria para ver estas peças no laboratório.</p><div class="row"><a class="btn p lg" href="${voltaGuia()}">${nomeVolta()}</a></div></div>`; return; }
  if (res >= 3 && !await new Promise(ok => { let r = false; const m = modal(`<h2>Trocar de prova?</h2><p class="mut">A prova prática em andamento está com ${res} de ${velha.itens.length} respondidas e será descartada.</p><div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="ok">Começar outra</button></div>`, { onClose: () => ok(r) }); m.el.querySelector('#ok').onclick = () => { r = true; m.close(); }; })) { if (v.isConnected) { history.replaceState(null, '', voltaGuia()); dispatchEvent(new HashChangeEvent('hashchange')); } return; }
  if (!v.isConnected) return; if (sem.length) toast('Ainda não há fotos de ' + nomes(sem));
  const title = `Prova prática${dono.nome ? ': ' + dono.nome : ''}`; PROVA.grava({ title, secs: 60, left: 60, dur: 0, itens: items.map(x => [x.p.id, x.i]), res: [], guia: { g: x.g, passo: x.id } }); setLast('laboratorio-agora', title, `${items.length} estações`); vai();
}
let fimEst = null, ULT = null; // ULT: o resultado da última prova, para quem abre uma peça e volta (endereço próprio: Voltar e Montar prova saem dele)
function prova(v, all) {
  const sysList = [...new Set(all.map(p => p.sys))], cfg = PCFG;
  v.innerHTML = `<a class="volta" href="#laboratorio">Prova prática</a>${continua(all)}<div id="fr"></div><div class="mesa mt" id="mt" aria-hidden="true"></div>`; ligaContinua(v);
  // as peças que podem cair, conforme o sistema escolhido
  const amostra = () => { const g = {}; for (const p of all) if (!cfg.s.length || cfg.s.includes(p.sys)) (g[p.sys] ||= {})[regiao(p)] ||= p; const F = Object.values(g).map(x => Object.values(x)), L = []; for (let i = 0; L.length < 12 && F.some(f => f[i]); i++) for (const f of F) f[i] && L.push(f[i]); const n = innerWidth < 700 ? 3 : 5; return mesa(L.slice(0, n).map(p => { const c = capa(all.filter(x => regiao(x) === regiao(p))); return { p: c, rec: MESA.rec[regiao(p)], href: '', n: '' }; }), { por: n, cedo: n }).replace(/<a class="pm" href=""/g, '<div class="pm"').replace(/<b><\/b><\/a>/g, '</div>'); };
  const paint = () => {
    frase($('#fr', v), ['Quero uma prova com ', { k: 'n', ops: [[10, '10 estações'], [20, '20 estações'], [30, '30 estações']] }, ' de ', { k: 's', multi: true, vazio: 'todos os sistemas', ops: sysList.map(s => [s, s === 'outro' ? 'outros sistemas' : 'sistema ' + (SYS[s] || s).toLowerCase()]) }, ', com ', { k: 't', ops: [[30, '30 segundos cada'], [60, '1 minuto cada'], [90, '1 minuto e meio cada'], [0, 'tempo livre']] }, '.'], cfg, paint);
    $('#fr', v).insertAdjacentHTML('beforeend', '<button class="btn p lg" id="go">Começar a prova</button><p class="mut" style="margin-top:18px">A correção aparece no final.</p>');
    $('#mt', v).innerHTML = amostra();
    $('#go', v).onclick = () => {
      // uma estação por foto enquanto houver fotos, e a mesma estrutura não cai duas vezes
      const P = shuffle(all.filter(p => !cfg.s.length || cfg.s.includes(p.sys)).flatMap(p => p.m.map((_, i) => ({ p, i })))), items = [], nomes = new Set(), fotos = new Set();
      for (const rep of [0, 1]) for (const x of P) { if (items.length >= cfg.n) break; const k = norm(x.p.m[x.i].n); if (nomes.has(k) || (!rep && fotos.has(x.p.img))) continue; nomes.add(k); fotos.add(x.p.img); items.push(x); }
      if (!items.length) return toast('Sem peças desse sistema');
      if (items.length < cfg.n) toast(`Só há ${items.length} estruturas para essa escolha`);
      PROVA.grava({ title: 'Prova prática', secs: cfg.t, left: cfg.t, dur: 0, itens: items.map(x => [x.p.id, x.i]), res: [] }); setLast('laboratorio-agora', 'Prova prática', `${items.length} estações`); location.hash = 'laboratorio-agora';
    };
  };
  paint();
}
const PCFG = { n: 10, t: 60, s: [] };
function revisao(v, all) {
  const items = reviewList(all);
  setLast('laboratorio-revisao', 'Revisão do laboratório', 'Estruturas que você errou');
  if (!items.length) { v.innerHTML = `<a class="volta" href="#laboratorio">Prova prática</a><h1>Nada para revisar</h1><p class="mut" style="margin:12px 0 24px">A última resposta de cada estrutura está certa, ou você ainda não respondeu nenhuma.</p><a class="btn p" href="#laboratorio-prova">Montar prova</a>`; return; }
  return stations(v, shuffle(items), 0, 'Revisão');
}
// g: prova retomada de onde parou. A revisão de erros não precisa ser guardada: o que falta acertar já está no registro.
function stations(v, items, secs, title, g) {
  fimEst && fimEst(); const res = g ? g.res : [], salva = !!g, dg = g && g.guia && guias().some(x => x.id === g.guia.g) ? g.guia : null; let k = res.length, k0 = k, left = g && g.left > 0 ? g.left : secs, dur = g ? g.dur || 0 : 0, S2 = null, jan = null, acabou = false, n = 0;
  const guarda = () => { if (salva && !acabou && res.length < items.length) PROVA.grava({ title, secs, left, dur, itens: items.map(x => [x.p.id, x.i]), res: res.map(({ val, ok, nota }) => ({ val, ok, nota })), ...(dg ? { guia: dg } : {}) }); };
  let go = () => { };
  const pausa = relogio(d => {
    if (jan || acabou) return; dur += d; if (++n % 10 === 0) guarda(); if (!secs) return; left -= d;
    const tm = $('#tm', v); if (tm) { const t = mmss(left); if (tm.textContent !== t) tm.textContent = t; tm.classList.toggle('low', left <= 10); } if (left <= 0) go();
  });
  addEventListener('pagehide', guarda); document.addEventListener('visibilitychange', guarda);
  setTimeout(() => buildBank().catch(() => { }), 1500); // no fim, os erros viram revisão: o banco já estará pronto
  const limpa = () => { guarda(); acabou = true; pausa(); removeEventListener('pagehide', guarda); document.removeEventListener('visibilitychange', guarda); const j = jan; jan = null; j && j.close(); S2 && S2.destroy(); vv?.removeEventListener('resize', teclado); vv?.removeEventListener('scroll', teclado); document.body.classList.remove('sess'); fimEst = null; };
  // teclado do celular aberto: a estação encolhe para a parte visível, com a foto em cima e o campo logo acima das teclas
  const vv = window.visualViewport, teclado = () => {
    const g = $('.est', v); if (!g || !vv) return; const on = vv.scale < 1.05 && document.activeElement?.id === 'ain' && vv.height < document.documentElement.clientHeight * .82;
    g.classList.toggle('tec', on); g.style.height = on ? vv.height + 'px' : ''; g.style.top = on ? vv.offsetTop + 'px' : ''; g.style.bottom = on ? 'auto' : '';
  };
  vv?.addEventListener('resize', teclado); vv?.addEventListener('scroll', teclado);
  fimEst = limpa;
  const show = () => {
    if (k >= items.length) return finish();
    const { p, i } = items[k]; document.body.classList.add('sess'); S2 && S2.destroy();
    v.innerHTML = `<div class="sess-g est"><div class="sess-f fo" id="stg"></div><div class="sess-t"><header><span class="num">${k + 1} de ${items.length}</span><span class="trs" aria-hidden="true">${items.map((_, j) => `<i class="${j < k ? 'a' : j === k ? 'aq' : ''}"></i>`).join('')}</span>${secs ? `<span class="rel num ${left <= 10 ? 'low' : ''}" id="tm" role="timer">${mmss(left)}</span>` : ''}<button class="btn g s" id="quit">Encerrar</button></header>
      <form class="ansf"><h1>Que estrutura está ${p.m[i].x === undefined && !p.m[i].box ? 'em destaque' : 'marcada'}?</h1><input id="ain" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Nome da estrutura" aria-label="Sua resposta"><button class="btn lg" id="aok">Pular</button></form></div></div>`;
    S2 = stage($('#stg', v), p, { labels: false, only: i });
    const inp = $('#ain', v), bt = $('#aok', v); if (matchMedia('(pointer:fine)').matches || k > k0) inp.focus({ preventScroll: true });
    inp.onblur = () => setTimeout(teclado, 60); teclado();
    inp.oninput = () => { const t = !!inp.value.trim(); bt.textContent = t ? 'Responder' : 'Pular'; bt.classList.toggle('p', t); };
    inp.onkeydown = e => { if (e.key === 'Enter' && !inp.value.trim()) e.preventDefault(); }; // Enter vazio não pula a estação sem querer
    go = () => { go = () => { }; const val = inp.value.trim(), { ok, nota: obs } = avalia(val, p.m[i].n); res.push({ p, i, val, ok, nota: obs }); log('lab', { name: p.m[i].n, ok, ans: val, peca: p.id, title }); master(norm(p.m[i].n), ok, { name: p.m[i].n, sys: p.sys, reg: 'gu', src: 'lab' }); k++; left = secs; guarda(); show(); };
    const t0 = performance.now(); $('.ansf', v).onsubmit = e => { e.preventDefault(); if (inp.value.trim() || performance.now() - t0 > 450) go(); }; // o segundo toque de um toque duplo em Responder não pula a estação seguinte
    $('#quit', v).onclick = () => {
      const f = items.length - res.length, m = jan = modal(`<h2>Encerrar?</h2><p class="mut">${f === 1 ? 'Falta 1 estação' : `Faltam ${f} estações`}.${salva ? ' Se preferir, saia e continue depois de onde parou.' : ''}</p><div class="row">${salva ? '<button class="btn g" id="sai">Continuar depois</button>' : ''}<span class="sp"></span><button class="btn" data-close>Voltar</button><button class="btn p" id="ok">Encerrar</button></div>`, { onClose: () => { if (jan === m) jan = null; } });
      m.el.querySelector('#ok').onclick = () => { m.close(); finish(); }; const s = m.el.querySelector('#sai'); if (s) s.onclick = () => { location.hash = dg ? voltaGuia().slice(1) : 'laboratorio'; };
    };
    const nx = items[k + 1]; if (nx) new Image().src = nx.p.img;
  };
  const finish = () => {
    if (acabou) return; limpa(); history.replaceState(null, '', '#laboratorio-fim'); if (salva) { PROVA.apaga(); if (S.st.last && S.st.last.route === 'laboratorio-agora') S.st.last.route = 'laboratorio-prova'; }
    const run = { t: Date.now(), title, n: res.length, ok: 0, score: 0, dur: Math.round(dur), ...(dg ? { guia: dg.g } : {}) }; const soma = () => { run.ok = res.filter(r => r.ok).length; run.score = res.length ? Math.round(100 * run.ok / res.length) : 0; };
    soma(); if (res.length) S.st.labRuns.unshift(run); S.st.labRuns.length = Math.min(S.st.labRuns.length, 60); save(); scrollTo(0, 0); let rv = null;
    erraNaProva(res.filter(r => !r.ok).map(idc)).then(x => { rv = x; avisoRevi($('#view #rvi'), rv); }).catch(() => { });
    const pinta = v => {
      const ok = run.ok, er = res.length - ok, L = res.map((r, j) => [r, j]), passo = dg && aSeguir(dg.passo, er > 0);
      v.innerHTML = `<div class="cheio res"><div class="res-a"><section><a class="volta" href="${dg ? voltaGuia() : '#laboratorio'}">${dg ? nomeVolta().replace('Voltar ao ', '').replace(/^g/, 'G') : 'Prova prática'}</a>${res.length ? placar(ok, res.length) : '<h1>Prova encerrada</h1>'}<p class="mut">${res.length ? `${title}, ${Math.max(1, Math.round(dur / 60))} min` : 'Nenhuma estação respondida.'}</p>${res.length ? regua(res.map(r => ({ ok: r.ok, vazio: !r.ok && !r.val }))) : ''}
      <div class="row">${er ? `<button class="btn p lg" id="rfz">Refazer ${er === 1 ? 'a errada' : `as ${er} erradas`}</button>` : ''}${dg ? '' : `<a class="btn ${er ? 'g' : 'p lg'}" href="#laboratorio${er ? '' : '-prova'}">${er ? 'Voltar às peças' : 'Montar prova'}</a>`}</div>${passo ? `${passo.t}<div class="row">${passo.b}</div>` : ''}<div id="rvi"></div></section></div>
      ${res.length ? `<div class="res-b">${er ? `<h2>${er === 1 ? 'A errada' : 'Erradas'}</h2><div class="erros">${L.filter(([r]) => !r.ok).map(([r, j]) => { const m = r.p.m[r.i], nt = note(r.p, m.n) || hint(m.n); return `<article data-q="${j}" tabindex="-1"><span class="n num">${j + 1}</span><div>${r.val ? `<p class="sua"><span class="sr">Você escreveu: </span><s>${esc(r.val)}</s></p>` : '<p class="sua">Sem resposta</p>'}<p class="cta ${m.n.length > 44 ? 'lo' : ''}"><span class="sr">Resposta certa: </span>${esc(m.n)}</p>${nt ? `<p class="pq-t">${esc(nt)}</p>` : ''}${r.val ? `<button class="btn g s" data-v="${j}">Contar como certa</button>` : ''}</div>${r.p.cad ? '<span' : `<a href="#laboratorio-${esc(r.p.id)}" aria-label="Abrir a peça"`} class="rec" data-bg="${esc(r.p.img)}" style="background-position:${m.x ?? 50}% ${m.y ?? 50}%">${m.x === undefined ? '' : `<i style="left:${m.x}%;top:${m.y}%"></i>`}${r.p.cad ? '</span>' : '</a>'}</article>`; }).join('')}</div>` : ''}
      ${ok ? `<h2>Certas</h2><div class="certas">${L.filter(([r]) => r.ok).map(([r, j]) => `<${r.p.cad ? 'div' : 'a'} class="lin" data-q="${j}" ${r.p.cad ? 'tabindex="-1"' : `href="#laboratorio-${esc(r.p.id)}"`}><span class="n num">${j + 1}</span><b>${esc(r.p.m[r.i].n)}</b>${r.nota ? `<span>${esc(r.nota)}</span>` : ''}</${r.p.cad ? 'div' : 'a'}>`).join('')}</div>` : ''}</div>` : ''}</div>`;
      $$('.regua [data-r]', v).forEach(b => b.onclick = () => { const d = $(`.res-b [data-q="${b.dataset.r}"]`, v); d.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); d.focus({ preventScroll: true }); });
      // as fotos das erradas só baixam ao chegar perto da tela
      const io = new IntersectionObserver(E => E.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.style.backgroundImage = `url("${e.target.dataset.bg}")`; }), { rootMargin: '600px 0px' }); $$('.rec', v).forEach(e => io.observe(e));
      const rf = $('#rfz', v); if (rf) rf.onclick = () => stations(v, shuffle(res.filter(r => !r.ok).map(({ p, i }) => ({ p, i }))), 0, 'Revisão');
      // o corretor não conhece todos os sinônimos: o estudante pode validar a própria resposta
      $$('[data-v]', v).forEach(b => b.onclick = () => { const r = res[+b.dataset.v], m = r.p.m[r.i]; r.ok = true; r.nota = ''; soma(); master(norm(m.n), true, { name: m.n, sys: r.p.sys, reg: 'gu', src: 'lab' }); const l = S.st.log.find(l => l.k === 'lab' && l.name === m.n); if (l) l.ok = true; save(); const id = idc(r); if (rv && rv.ids.includes(id)) { rv.tira([id]); rv.ids = rv.ids.filter(x => x !== id); } pinta(v); }); avisoRevi($('#rvi', v), rv);
    };
    ULT = pinta; pinta(v);
  };
  show(); return () => fimEst && fimEst();
}

// ---------- envio de novas peças (monitoria) ----------
async function enviar(v) {
  let assets = null; try { assets = S.canEdit ? await Promise.race([window.claude?.use?.('assets'), new Promise(r => setTimeout(() => r(null), 8000))]) : null; } catch { }
  const shared = !!(assets && S.db && S.canEdit);
  v.innerHTML = `<div class="head"><div class="t"><a href="#laboratorio" class="volta">Peças</a><h1>Enviar uma peça</h1><p>${shared ? 'Como monitor, a peça que você enviar fica disponível para todos os estudantes que usam o Corpus.' : 'A peça fica salva só neste navegador. Para compartilhar com a turma, envie como dono ou editor do artifact.'}</p></div></div>
  <div class="lab"><div><div id="drop" style="min-height:300px;display:grid;place-items:center;text-align:center;background:var(--fig)"><div><p><b>Escolha a foto da peça</b></p><p class="sm mut">JPG, PNG ou WebP. Depois clique na imagem para posicionar cada alfinete.</p><input type="file" id="file" accept="image/jpeg,image/png,image/webp" class="in" style="max-width:320px"></div></div><div id="edit" style="position:relative;display:none"><div style="position:relative;display:inline-block;max-width:100%"><img id="eimg" style="max-width:100%;max-height:72vh;display:block;border-radius:12px;cursor:crosshair" alt="Pré-visualização da peça"><div id="epins"></div></div></div></div>
  <div class="panel"><label class="f">Título<input class="in" id="et" placeholder="Ex.: Coração, vista anterior"></label>
  <label class="f">Sistema<select class="in" id="es">${Object.entries(SYS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
  <label class="f">Grupo / região<input class="in" id="er" placeholder="Ex.: Coração e grandes vasos"></label>
  <label class="f">Descrição da vista<input class="in" id="ev" placeholder="Ex.: Peça isolada, face esternocostal"></label>
  <div><b class="sm">Alfinetes</b><div id="elist" class="grid" style="gap:8px;margin-top:8px"><span class="sm mut">Clique na foto para adicionar.</span></div></div>
  <button class="btn p" id="esave" disabled>Salvar peça</button></div></div>`;
  let file = null; const pins = [];
  const paintPins = () => {
    $('#epins', v).innerHTML = pins.map((p, i) => `<span class="pin" style="left:${p.x}%;top:${p.y}%;pointer-events:none">${i + 1}</span>`).join('');
    $('#elist', v).innerHTML = pins.length ? pins.map((p, i) => `<div class="row" style="flex-wrap:nowrap"><span class="tag">${i + 1}</span><input class="in" data-n="${i}" value="${esc(p.n)}" placeholder="Nome da estrutura"><button class="ibtn" data-d="${i}" aria-label="Remover alfinete">${ic('trash')}</button></div><input class="in" data-o="${i}" value="${esc(p.note)}" placeholder="Explicação (opcional)" style="font-size:14px">`).join('') : '<span class="sm mut">Clique na foto para adicionar.</span>';
    $$('[data-n]', v).forEach(e => e.oninput = () => pins[+e.dataset.n].n = e.value);
    $$('[data-o]', v).forEach(e => e.oninput = () => pins[+e.dataset.o].note = e.value);
    $$('[data-d]', v).forEach(e => e.onclick = () => { pins.splice(+e.dataset.d, 1); paintPins(); });
    $('#esave', v).disabled = !(file && pins.length);
  };
  $('#file', v).onchange = e => { file = e.target.files[0]; if (!file) return; if (file.size > 15e6) { toast('Imagem muito grande (máx. 15 MB)'); file = null; return; } $('#drop', v).style.display = 'none'; $('#edit', v).style.display = 'block'; $('#eimg', v).src = URL.createObjectURL(file); paintPins(); };
  $('#eimg', v).onclick = e => { const r = e.target.getBoundingClientRect(); pins.push({ n: '', note: '', x: +(100 * (e.clientX - r.left) / r.width).toFixed(1), y: +(100 * (e.clientY - r.top) / r.height).toFixed(1) }); paintPins(); $(`[data-n="${pins.length - 1}"]`, v).focus(); };
  $('#esave', v).onclick = async () => {
    const meta = { t: $('#et', v).value.trim() || 'Peça sem título', sys: $('#es', v).value, rn: $('#er', v).value.trim() || 'Peças enviadas', v: $('#ev', v).value.trim(), m: pins.filter(p => p.n.trim()).map(p => ({ n: p.n.trim(), x: p.x, y: p.y, note: p.note.trim() })) };
    if (!meta.m.length) return toast('Dê nome a pelo menos um alfinete');
    const b = $('#esave', v); b.disabled = true; b.innerHTML = '<span class="spin"></span>Salvando…';
    try {
      if (shared) { const a = await assets.upload(file); const id = uid(); await S.db.doc('pecas/' + id).set({ ...meta, img: '/_blob/' + a.id, assetId: a.id, t0: Date.now() }); ENV = null; toast('Peça publicada para a turma'); location.hash = 'laboratorio-u-' + id; }
      else { const id = 'l-' + uid(); await idbPut({ ...meta, id, blob: file, src: 'local' }); toast('Peça salva neste navegador'); location.hash = 'laboratorio-' + id; }
    } catch (e) { console.error(e); toast('Não foi possível salvar a peça'); b.disabled = false; b.textContent = 'Salvar peça'; }
  };
}
