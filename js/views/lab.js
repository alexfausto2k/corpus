// Laboratório Prático: fotografias de peças reais com alfinetes, modos de estudo e envio de novas peças.
import { $, $$, esc, ic, load, norm, similar, shuffle, pick, toast, modal, uid } from '../core.js';
import { S, save, log, master, setLast } from '../store.js';
import { layout, pinHTML } from '../pins.js';

let LAB = null, EXTRA = [];
const SYS = { cardiovascular: 'Cardiovascular', respiratorio: 'Respiratório', nervoso: 'Nervoso', esqueletico: 'Esquelético', digestorio: 'Digestório', urinario: 'Urinário', 'genital-masc': 'Genital masculino', 'genital-fem': 'Genital feminino', outro: 'Outros sistemas' };

// ---------- peças enviadas (banco do artifact ou, sem conta, IndexedDB local) ----------
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('corpus-lab', 1); r.onupgradeneeded = () => r.result.createObjectStore('pecas', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbAll() { try { const d = await idb(); return await new Promise(r => { const q = d.transaction('pecas').objectStore('pecas').getAll(); q.onsuccess = () => r(q.result || []); q.onerror = () => r([]); }); } catch { return []; } }
async function idbPut(o) { const d = await idb(); return new Promise((r, j) => { const t = d.transaction('pecas', 'readwrite'); t.objectStore('pecas').put(o); t.oncomplete = r; t.onerror = () => j(t.error); }); }
async function idbDel(id) { const d = await idb(); return new Promise(r => { const t = d.transaction('pecas', 'readwrite'); t.objectStore('pecas').delete(id); t.oncomplete = r; }); }

async function loadAll() {
  LAB = await load('data/lab.json');
  // peças de outros módulos (fotos da turma com legendas escritas; atlas só na versão privada)
  for (const f of ['data/lab2.json', 'data/lab3.json', 'data/lab_atlas.json', 'data/lab_tronco.json']) { try { const r = await fetch(f); if (!r.ok) continue; const x = await r.json(); Object.assign(LAB.regioes, x.regioes); LAB.pecas.push(...x.pecas.filter(p => !LAB.pecas.some(q => q.id === p.id))); Object.assign(LAB.notas, x.notas || {}); Object.assign(LAB.dicas, x.dicas || {}); } catch { } }
  const base = LAB.pecas.map(p => ({ ...p, sys: LAB.regioes[p.r].sys, rn: LAB.regioes[p.r].n, src: 'gu' }));
  EXTRA = [];
  if (S.db) {
    try { const snap = await Promise.race([S.db.collection('pecas').get(), new Promise(r => setTimeout(() => r(null), 8000))]); if (snap) snap.docs.forEach(d => { const x = d.data(); if (x && x.img && Array.isArray(x.m)) EXTRA.push({ id: 'u-' + d.id, dbid: d.id, t: String(x.t || 'Peça'), v: String(x.v || ''), rn: String(x.rn || 'Peças enviadas'), sys: String(x.sys || 'outro'), img: String(x.img).startsWith('/_blob/') || String(x.img).startsWith('https://') ? String(x.img) : '', m: x.m.map(p => ({ n: String(p.n || ''), x: +p.x, y: +p.y, note: String(p.note || '') })), src: 'db' }); }); } catch (e) { console.warn(e); }
  }
  for (const x of await idbAll()) EXTRA.push({ ...x, img: URL.createObjectURL(x.blob), src: 'local' });
  return [...base, ...EXTRA.filter(x => x.img)];
}
const note = (p, n) => (p.m.find(m => m.n === n) || {}).note || LAB.notas[n] || '';
const hint = n => LAB.dicas[n] || '';

export async function render(v, arg) {
  const all = await loadAll();
  if (arg === 'prova') return prova(v, all);
  if (arg === 'revisao') return revisao(v, all);
  if (arg === 'enviar') return enviar(v);
  const p = all.find(x => x.id === arg);
  if (p) return viewer(v, p, all);
  return library(v, all);
}

function library(v, all) {
  const seen = new Set(S.st.log.filter(l => l.k === 'lab').map(l => l.name));
  const wrong = reviewList(all).length;
  v.innerHTML = `<div class="head"><div class="t"><h1>Laboratório prático</h1><p>Fotos de peças reais com alfinetes numerados, como na bancada: amplie, revele as legendas e teste a identificação.</p></div>
  <a class="btn" href="#laboratorio-enviar">${ic('upload')}Enviar peça</a></div>
  <div class="grid g4" style="margin-bottom:8px">
    ${[['eye', 'Identificação livre', 'Abra uma peça, toque nos alfinetes e revele os nomes.', '#laboratorio-' + all[0].id], ['pin', 'Por marcador', 'Responda o nome de cada alfinete e receba a explicação.', '#laboratorio-' + all[0].id], ['clock', 'Prova prática', 'Sequência de estações com tempo, como na prova.', '#laboratorio-prova'], ['reset', 'Revisão', wrong ? `${wrong} estruturas que você errou.` : 'Repete só as estruturas que você errar.', '#laboratorio-revisao']].map(([i, t, d, h]) => `<a class="card pad mcard" href="${h}"><span class="li" style="padding:0;border:0"><span class="ic">${ic(i)}</span><b>${t}</b></span><span class="sm mut">${d}</span></a>`).join('')}
  </div>
  <div class="sec"><h2>Peças</h2><span class="sp"></span><span class="mut sm">${all.length} fotos · ${all.reduce((a, p) => a + p.m.length, 0)} alfinetes · ${seen.size} ${seen.size === 1 ? 'estrutura já respondida' : 'estruturas já respondidas'}</span></div>
  <div class="labq"><input class="in" id="lq" type="search" placeholder="Buscar peça ou estrutura (ex.: rim, aorta, pleura)" aria-label="Buscar peça ou estrutura" autocomplete="off"></div>
  <div class="chips" id="lf" style="margin-bottom:14px"><button class="chip on" data-s="">Todas</button>${[...new Set(all.map(p => p.sys))].map(s => `<button class="chip" data-s="${s}">${esc(SYS[s] || s)}</button>`).join('')}</div>
  <div id="lg"></div>
  <p class="xs mut" style="margin-top:18px">${esc(LAB.fonte)} Peças enviadas pela monitoria aparecem aqui junto com as originais.</p>`;
  // busca por peça ou estrutura e grupos recolhidos (no celular a lista inteira passava de 60 mil px)
  let fs = '', fq = ''; const abertos = new Set(); const MOSTRA = 4;
  const N = x => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const paint = () => {
    const q = N(fq).trim();
    const hit = p => !q || N(p.t + ' ' + p.rn + ' ' + p.m.map(m => m.n).join(' ')).includes(q);
    const groups = {}; for (const p of all.filter(p => (!fs || p.sys === fs) && hit(p))) (groups[p.rn] ||= []).push(p);
    const card = p => `<a class="card pc" href="#laboratorio-${esc(p.id)}"><img loading="lazy" src="${esc(p.img)}" alt="${esc(p.t)}"><div class="tx"><b>${esc(p.t)}</b><span>${p.m.length} alfinete${p.m.length > 1 ? 's' : ''}${p.src !== 'gu' ? ' · enviada' : ''}</span></div></a>`;
    const E = Object.entries(groups);
    $('#lg', v).innerHTML = E.length ? E.map(([g, ps]) => { const tudo = q || abertos.has(g) || ps.length <= MOSTRA; return `<div class="sec" style="margin-top:10px"><h3>${esc(g)}</h3><span class="sp"></span><span class="mut sm">${ps.length} foto${ps.length > 1 ? 's' : ''}</span></div><div class="pecas">${(tudo ? ps : ps.slice(0, MOSTRA)).map(card).join('')}</div>${tudo ? '' : `<button class="btn s" data-mais="${esc(g)}" style="margin-top:10px">Ver todas as ${ps.length} fotos</button>`}`; }).join('')
      : `<div class="empty"><span class="et">${ic('search')}</span><b>Nada encontrado</b><span class="sm">Tente o nome de outra estrutura ou limpe o filtro.</span></div>`;
  };
  paint();
  $('#lg', v).onclick = e => { const b = e.target.closest('[data-mais]'); if (b) { abertos.add(b.dataset.mais); paint(); } };
  $('#lq', v).oninput = e => { fq = e.target.value; paint(); };
  $('#lf', v).onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; $$('.chip', $('#lf', v)).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); fs = b.dataset.s; paint(); };
}

// ---------- palco com zoom e arraste ----------
function stage(host, p, opts = {}) {
  host.innerHTML = `<div class="stage" tabindex="0" aria-label="Fotografia da peça; use a roda do mouse ou dois dedos para ampliar"><div class="cv"><img alt="${esc(p.t)}"></div><div class="masks"></div><div class="pins"></div>
  <div class="stagebar"><button data-a="in" title="Ampliar" aria-label="Ampliar">${ic('zin')}</button><button data-a="out" title="Reduzir" aria-label="Reduzir">${ic('zout')}</button><button data-a="fit" title="Enquadrar" aria-label="Enquadrar a foto">${ic('reset')}</button><button data-a="hide" title="Esconder os números para ver a peça (tecla H)" aria-label="Esconder os números" aria-pressed="false">${ic('pin')}</button>${opts.labels !== false ? `<button data-a="lab" title="Mostrar ou ocultar legendas" aria-label="Mostrar legendas" aria-pressed="false">${ic('eye')}</button>` : ''}</div><div class="stagecap">${esc(p.v || '')}</div></div>`;
  const st = host.querySelector('.stage'), cv = st.querySelector('.cv'), img = cv.querySelector('img'), pl = st.querySelector('.pins'), mk = st.querySelector('.masks');
  let s = 1, s0 = 1, tx = 0, ty = 0, iw = 1, ih = 1; const toque = matchMedia('(pointer:coarse)').matches; const T = { show: !!opts.show, sel: null, marks: {}, only: opts.only ?? null };
  const apply = () => { cv.style.transform = `translate(${tx}px,${ty}px) scale(${s})`; st.classList.toggle('zoomed', s > s0 * 1.02); place(); };
  const place = () => {
    // legendas escritas na própria foto: tarjas que as cobrem enquanto as legendas estão ocultas
    mk.innerHTML = p.m.map((m, i) => !m.box || T.show || T.marks[i] === 'ok' || T.reveal?.[i] ? '' : `<button class="mask ${T.sel === i ? 'sel' : ''}" data-i="${i}" style="left:${tx + s * m.box[0] / 100 * iw}px;top:${ty + s * m.box[1] / 100 * ih}px;width:${s * m.box[2] / 100 * iw}px;height:${s * m.box[3] / 100 * ih}px" aria-label="Legenda oculta ${i + 1}"></button>`).join('');
    // o número fica afastado do ponto, ligado por uma linha, para não cobrir a estrutura
    const vis = p.m.map((m, i) => i).filter(i => !T.hide && !((T.only !== null && T.only !== i) || (p.m[i].box && T.show)));
    const W = st.clientWidth, H = st.clientHeight, P = vis.map(i => [tx + s * p.m[i].x / 100 * iw, ty + s * p.m[i].y / 100 * ih]);
    const B = layout(P, W, H, W < 560 ? 28 : 34);
    pl.innerHTML = vis.map((i, k) => { const m = p.m[i]; return pinHTML({ i, px: P[k][0], py: P[k][1], bx: B[k][0], by: B[k][1], W, txt: T.only !== null ? '?' : i + 1, cls: `${T.sel === i ? 'sel' : ''} ${T.marks[i] || ''}`, label: T.show || T.marks[i] === 'ok' || T.reveal?.[i] ? m.n : '', aria: `Alfinete ${i + 1}` }); }).join('');
    st.classList.toggle('nopins', !!T.hide);
  };
  const fit = () => { const W = st.clientWidth, H = st.clientHeight; s = s0 = Math.min(W / iw, H / ih); tx = (W - iw * s) / 2; ty = (H - ih * s) / 2; apply(); };
  img.onload = () => { iw = img.naturalWidth; ih = img.naturalHeight; cv.style.width = iw + 'px'; fit(); };
  img.src = p.img;
  const zoom = (f, cx = st.clientWidth / 2, cy = st.clientHeight / 2) => { const ns = Math.max(.2, Math.min(8, s * f)); tx = cx - (cx - tx) * ns / s; ty = cy - (cy - ty) * ns / s; s = ns; apply(); };
  st.addEventListener('wheel', e => { e.preventDefault(); const r = st.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  const pts = new Map(); let last = null, moved = 0, pinchD = 0;
  st.addEventListener('pointerdown', e => { if (e.target.closest('.stagebar,.pin,.pk-dot,.mask')) return; st.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; moved = 0; st.classList.add('drag'); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  st.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const r = st.getBoundingClientRect(); if (pinchD) zoom(d / pinchD, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinchD = d; return; }
    // no toque, um dedo só arrasta a foto depois de ampliar (sem ampliação, o dedo rola a página)
    if (toque && s <= s0 * 1.02) { last = [e.clientX, e.clientY]; return; }
    tx += e.clientX - last[0]; ty += e.clientY - last[1]; moved += Math.abs(e.clientX - last[0]) + Math.abs(e.clientY - last[1]); last = [e.clientX, e.clientY]; apply();
  });
  const up = e => { pts.delete(e.pointerId); if (!pts.size) st.classList.remove('drag'); pinchD = 0; if (pts.size === 1) last = [...pts.values()][0]; };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  st.querySelector('.stagebar').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'in') zoom(1.3); if (a === 'out') zoom(1 / 1.3); if (a === 'fit') fit(); if (a === 'hide') { T.hide = !T.hide; b.classList.toggle('on', !!T.hide); b.setAttribute('aria-pressed', !!T.hide); place(); } if (a === 'lab') { T.show = !T.show; b.classList.toggle('on', T.show); b.setAttribute('aria-pressed', T.show); place(); opts.onLabels && opts.onLabels(T.show); } };
  pl.addEventListener('click', e => { const b = e.target.closest('.pin,.pk-dot'); if (b && opts.onPin) opts.onPin(+b.dataset.i); });
  mk.addEventListener('click', e => { const b = e.target.closest('.mask'); if (b && opts.onPin) opts.onPin(+b.dataset.i); });
  st.addEventListener('keydown', e => { if (e.key === '+' || e.key === '=') zoom(1.2); if (e.key === '-') zoom(1 / 1.2); if (e.key === '0') fit(); if (e.key === 'h' || e.key === 'H') st.querySelector('[data-a=hide]').click(); });
  const ro = new ResizeObserver(() => iw > 1 && fit()); ro.observe(st);
  return { T, place, fit, destroy: () => ro.disconnect() };
}

// ---------- uma peça: estudo e identificação por marcador ----------
async function viewer(v, p, all) {
  setLast('laboratorio-' + p.id, p.t, `Laboratório · ${p.rn}`);
  const [mu, st] = await Promise.all([load('data/muscles.json'), load('data/structures.json')]);
  const key3d = n => { const k = norm(n); const s = Object.entries(st.s).find(([, x]) => norm(x.n) === k); return s ? s[0] : (mu.m.find(m => norm(m.n) === k) || {}).id; };
  const idx = all.indexOf(p); const prev = all[(idx - 1 + all.length) % all.length], next = all[(idx + 1) % all.length];
  let mode = 'estudo', cur = null; const done = {};
  v.innerHTML = `<div class="head" style="margin-bottom:14px"><div class="t"><a href="#laboratorio" class="btn g s" style="margin-left:-10px">${ic('arrowl')}Laboratório</a><h1 style="margin-top:6px">${esc(p.t)}</h1><p>${esc(p.rn)} · ${p.m.length} alfinete${p.m.length > 1 ? 's' : ''}${p.src === 'gu' ? ' · foto da prática' : ' · peça enviada'}</p></div>
  <div class="row"><a class="btn" href="#laboratorio-${esc(prev.id)}" aria-label="Peça anterior">${ic('arrowl')}</a><a class="btn" href="#laboratorio-${esc(next.id)}" aria-label="Próxima peça">${ic('arrowr')}</a>${p.src !== 'gu' && (S.canEdit || p.src === 'local') ? `<button class="btn" id="delp">${ic('trash')}Remover</button>` : ''}</div></div>
  <div class="lab"><div id="stg"></div><div class="card panel" id="pn"></div></div>`;
  const S2 = stage($('#stg', v), p, { onPin: i => { cur = i; S2.T.sel = i; if (mode === 'estudo') { const R = (S2.T.reveal ||= {}); const c = $('#stg .stagecap', v);
    // segundo toque no mesmo número: esconde o nome de novo
    if (R[i]) { delete R[i]; S2.T.sel = null; if (c) { c.textContent = p.v || ''; c.classList.remove('on'); } S2.place(); paint(); return; }
    R[i] = true; if (c) { c.innerHTML = `<b>${i + 1}. ${esc(p.m[i].n)}</b>${innerWidth < 1000 ? ' · <a href="#" data-goinfo style="color:inherit;text-decoration:underline">ver explicação</a>' : ''}`; c.classList.add('on'); const g = c.querySelector('[data-goinfo]'); if (g) g.onclick = e => { e.preventDefault(); $('#pn', v).scrollIntoView({ behavior: 'smooth', block: 'start' }); }; } } S2.place(); paint(); } });
  const paint = () => {
    const pn = $('#pn', v);
    const head = `<div class="seg"><button class="${mode === 'estudo' ? 'on' : ''}" data-m="estudo">Estudo livre</button><button class="${mode === 'quiz' ? 'on' : ''}" data-m="quiz">Por marcador</button></div>`;
    if (mode === 'estudo') {
      pn.innerHTML = head + (p.nota && cur === null ? `<div class="fb" style="border-left-color:var(--pr)"><b>Nota da prancha</b>${esc(p.nota)}</div>` : '') + (cur === null ? `<p class="sm mut">${p.m.some(m => m.box) ? 'As legendas escritas na foto estão cobertas. Toque numa tarja para revelar, ou use o botão do olho para mostrar todas. ' : ''}Toque em um alfinete para ver a estrutura, ou use o botão ${ic('eye')} para mostrar todas as legendas.</p><div class="list">${p.m.map((m, i) => `<button class="li" data-i="${i}" style="border-left:0;border-right:0;border-top:0;background:none;text-align:left;width:100%"><span class="ic"><b>${i + 1}</b></span><div class="tx"><b>${S2.T.show ? esc(m.n) : '•••••'}</b></div></button>`).join('')}</div>` : info(cur));
      pn.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { cur = +b.dataset.i; S2.T.sel = cur; S2.place(); paint(); });
    } else {
      const left = p.m.map((_, i) => i).filter(i => done[i] === undefined);
      if (cur === null || done[cur] !== undefined) cur = left[0] ?? null;
      S2.T.sel = cur; S2.place();
      if (cur === null) {
        const ok = Object.values(done).filter(Boolean).length;
        pn.innerHTML = head + `<div class="fb ${ok === p.m.length ? 'ok' : 'bad'}"><b>${ok} de ${p.m.length} corretas</b>Você terminou esta peça.</div><div class="row"><button class="btn p" id="again">${ic('reset')}Refazer</button><a class="btn" href="#laboratorio-${esc(next.id)}">Próxima peça${ic('arrowr')}</a></div>`;
        $('#again', pn).onclick = () => { for (const k in done) delete done[k]; S2.T.marks = {}; cur = null; paint(); };
      } else {
        pn.innerHTML = head + `<div class="row"><b>Alfinete ${cur + 1}</b><span class="sp"></span><span class="mut sm">${Object.keys(done).length}/${p.m.length}</span></div>
        <label class="f">Qual estrutura está indicada?<div class="ans"><input class="in" id="ain" autocomplete="off" placeholder="Digite o nome"><button class="btn p" id="aok">Responder</button></div></label>
        <button class="btn g s" id="amc" style="align-self:flex-start">${ic('more')}Ver alternativas</button><div id="aopts"></div>
        ${hint(p.m[cur].n) ? `<details class="sm"><summary class="mut" style="cursor:pointer">Dica</summary><p style="margin-top:6px">${esc(hint(p.m[cur].n))}</p></details>` : ''}`;
        const inp = $('#ain', pn); inp.focus();
        const submit = val => grade(cur, val);
        $('#aok', pn).onclick = () => submit(inp.value);
        inp.onkeydown = e => { if (e.key === 'Enter') submit(inp.value); };
        $('#amc', pn).onclick = () => {
          const names = [...new Set(all.filter(x => x.sys === p.sys).flatMap(x => x.m.map(m => m.n)))].filter(n => norm(n) !== norm(p.m[cur].n));
          const opts = shuffle([p.m[cur].n, ...pick(names, 4)]);
          $('#aopts', pn).innerHTML = `<div class="opts">${opts.map(o => `<button class="opt" data-o="${esc(o)}"><span>${esc(o)}</span></button>`).join('')}</div>`;
          $$('[data-o]', pn).forEach(b => b.onclick = () => submit(b.dataset.o));
        };
      }
    }
    pn.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; cur = null; S2.T.show = false; S2.T.reveal = {}; S2.T.marks = mode === 'quiz' ? {} : {}; S2.place(); paint(); });
    const k = $('[data-k3]', pn); if (k) k.onclick = () => location.hash = 'atlas-' + k.dataset.k3;
    const ai = $('[data-ai]', pn); if (ai) ai.onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Explique a estrutura "${ai.dataset.ai}" (${p.rn}): localização, função, relações anatômicas e como reconhecê-la em uma peça cadavérica.`); };
  };
  const info = (i, fb) => {
    const m = p.m[i], k3 = key3d(m.n);
    return `${fb || ''}<div><div class="xs mut">Alfinete ${i + 1}</div><h3 style="font-size:19px;margin-top:2px">${esc(m.n)}</h3></div>
    <div class="kv"><div><b>Explicação anatômica</b>${esc(note(p, m.n) || 'Sem nota cadastrada para esta estrutura.')}</div>
    <div><b>Localização</b>${esc(p.rn)} · ${esc(p.t)}${p.v ? ` (${esc(p.v)})` : ''}</div>
    ${hint(m.n) ? `<div><b>Dica para reconhecer na peça</b>${esc(hint(m.n))}</div>` : ''}</div>
    <div class="row">${k3 ? `<button class="btn s" data-k3="${k3}">${ic('cube')}Ficha no atlas 3D</button>` : ''}<button class="btn s" data-ai="${esc(m.n)}">${ic('sparkle')}Função e relações</button></div>
    ${mode === 'estudo' ? `<button class="btn g s" id="back" style="align-self:flex-start">${ic('arrowl')}Todos os alfinetes</button>` : ''}`;
  };
  const grade = (i, val) => {
    const m = p.m[i]; const ok = similar(val, m.n);
    done[i] = ok; S2.T.marks[i] = ok ? 'ok' : 'bad'; (S2.T.reveal ||= {})[i] = true; S2.place();
    log('lab', { name: m.n, ok, ans: val, peca: p.id, title: p.t }); master(norm(m.n), ok, { name: m.n, sys: p.sys, reg: 'gu', src: 'lab' });
    const pn = $('#pn', v);
    pn.innerHTML = info(i, `<div class="fb ${ok ? 'ok' : 'bad'}"><b>${ok ? 'Correto' : 'Não foi dessa vez'}</b>${ok ? 'Boa identificação.' : `Você respondeu: ${esc(val || '(em branco)')}`}</div>`) + `<button class="btn p" id="nx">${Object.keys(done).length < p.m.length ? 'Próximo alfinete' : 'Ver resultado'}${ic('arrowr')}</button>`;
    $('#nx', pn).onclick = () => { cur = null; paint(); };
    const k = $('[data-k3]', pn); if (k) k.onclick = () => location.hash = 'atlas-' + k.dataset.k3;
    const ai = $('[data-ai]', pn); if (ai) ai.onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Explique a estrutura "${m.n}": função, relações anatômicas e como reconhecê-la em uma peça.`); };
  };
  paint();
  $('#pn', v).addEventListener('click', e => { if (e.target.closest('#back')) { cur = null; S2.T.sel = null; S2.place(); paint(); } });
  const del = $('#delp', v); if (del) del.onclick = async () => {
    const m = modal(`<h2>Remover esta peça?</h2><p class="mut">${p.src === 'db' ? 'Ela deixará de aparecer para todos os estudantes.' : 'Ela será apagada deste navegador.'}</p><div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn bad" id="cf">Remover</button></div>`);
    m.el.querySelector('#cf').onclick = async () => { try { if (p.src === 'db') await S.db.doc('pecas/' + p.dbid).delete(); else await idbDel(p.id); toast('Peça removida'); m.close(); location.hash = 'laboratorio'; } catch (e) { toast('Não foi possível remover'); } };
  };
  return () => S2.destroy();
}

// ---------- estações: prova prática e revisão ----------
function reviewList(all) {
  const last = {}; for (const l of S.st.log.filter(l => l.k === 'lab')) if (!(l.name in last)) last[l.name] = l;
  const out = []; for (const [n, l] of Object.entries(last)) if (!l.ok) { const p = all.find(x => x.id === l.peca) || all.find(x => x.m.some(m => m.n === n)); if (p) out.push({ p, i: p.m.findIndex(m => m.n === n) }); }
  return out.filter(x => x.i >= 0);
}
function prova(v, all) {
  setLast('laboratorio-prova', 'Prova prática', 'Laboratório');
  const sysList = [...new Set(all.map(p => p.sys))];
  v.innerHTML = `<div class="head"><div class="t"><a href="#laboratorio" class="btn g s" style="margin-left:-10px">${ic('arrowl')}Laboratório</a><h1 style="margin-top:6px">Prova prática</h1><p>Estações em sequência: cada uma mostra uma peça com um alfinete. Digite o nome antes de o tempo acabar. O gabarito comentado aparece no final.</p></div></div>
  <div class="card pad" style="max-width:620px"><div class="grid">
  <label class="f">Sistemas<div class="chips" id="ps">${sysList.map(s => `<button class="chip on" data-s="${s}">${esc(SYS[s] || s)}</button>`).join('')}</div></label>
  <label class="f">Número de estações<div class="seg" id="pn">${[10, 20, 30].map((n, i) => `<button class="${i === 0 ? 'on' : ''}" data-n="${n}">${n}</button>`).join('')}</div></label>
  <label class="f">Tempo por estação<div class="seg" id="pt">${[[30, '30 s'], [60, '1 min'], [90, '1 min 30'], [0, 'Sem tempo']].map(([t, l], i) => `<button class="${i === 1 ? 'on' : ''}" data-t="${t}">${l}</button>`).join('')}</div></label>
  <button class="btn p lg" id="go">${ic('play')}Começar a prova</button></div></div>`;
  const segPick = id => $$('#' + id + ' button', v).forEach(b => b.onclick = () => $$('#' + id + ' button', v).forEach(x => x.classList.toggle('on', x === b)));
  segPick('pn'); segPick('pt'); $$('#ps .chip', v).forEach(b => b.onclick = () => b.classList.toggle('on'));
  $('#go', v).onclick = () => {
    const sy = $$('#ps .chip.on', v).map(b => b.dataset.s); const n = +$('#pn .on', v).dataset.n; const t = +$('#pt .on', v).dataset.t;
    const items = shuffle(all.filter(p => sy.includes(p.sys)).flatMap(p => p.m.map((_, i) => ({ p, i })))).slice(0, n);
    if (!items.length) return toast('Escolha ao menos um sistema');
    stations(v, items, t, 'Prova prática');
  };
}
function revisao(v, all) {
  const items = reviewList(all);
  setLast('laboratorio-revisao', 'Revisão do laboratório', 'Estruturas que você errou');
  if (!items.length) { v.innerHTML = `<div class="head"><div class="t"><a href="#laboratorio" class="btn g s" style="margin-left:-10px">${ic('arrowl')}Laboratório</a><h1 style="margin-top:6px">Revisão</h1></div></div><div class="card empty">${ic('check')}<div>Nada para revisar: a última resposta de cada estrutura está correta, ou você ainda não respondeu nenhuma.</div><a class="btn p" style="margin-top:12px" href="#laboratorio-prova">Fazer uma prova prática</a></div>`; return; }
  stations(v, shuffle(items), 0, 'Revisão');
}
function stations(v, items, secs, title) {
  let k = 0, timer = null, left = secs; const res = []; let S2 = null; const t0 = Date.now();
  const show = () => {
    clearInterval(timer);
    if (k >= items.length) return finish();
    const { p, i } = items[k];
    v.innerHTML = `<div class="head" style="margin-bottom:12px"><div class="t"><h1>${esc(title)}</h1><p>Estação ${k + 1} de ${items.length}</p></div><div class="row">${secs ? `<span class="timer" id="tm">${secs}s</span>` : ''}<button class="btn" id="quit">Encerrar</button></div></div>
    <div class="bar" style="margin-bottom:14px"><i style="width:${100 * k / items.length}%"></i></div>
    <div class="lab"><div id="stg"></div><div class="card panel"><b>Qual estrutura o alfinete indica?</b><div class="ans"><input class="in" id="ain" autocomplete="off" placeholder="Nome da estrutura"><button class="btn p" id="aok">Próxima</button></div><p class="xs mut">A correção aparece só no final, como na prova.</p></div></div>`;
    S2 = stage($('#stg', v), p, { labels: false, only: i });
    const inp = $('#ain', v); inp.focus();
    const go = () => { const val = inp.value; const ok = similar(val, p.m[i].n); res.push({ p, i, val, ok }); log('lab', { name: p.m[i].n, ok, ans: val, peca: p.id, title }); master(norm(p.m[i].n), ok, { name: p.m[i].n, sys: p.sys, reg: 'gu', src: 'lab' }); S2.destroy(); k++; show(); };
    $('#aok', v).onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
    $('#quit', v).onclick = () => { clearInterval(timer); finish(); };
    if (secs) { left = secs; timer = setInterval(() => { left--; const tm = $('#tm', v); if (tm) { tm.textContent = left + 's'; tm.classList.toggle('low', left <= 10); } if (left <= 0) go(); }, 1000); }
  };
  const finish = () => {
    clearInterval(timer);
    const ok = res.filter(r => r.ok).length; const sc = res.length ? Math.round(100 * ok / res.length) : 0;
    S.st.labRuns.unshift({ t: Date.now(), title, n: res.length, ok, score: sc, dur: Math.round((Date.now() - t0) / 1000) }); S.st.labRuns.length = Math.min(S.st.labRuns.length, 60); save();
    v.innerHTML = `<div class="head"><div class="t"><h1>${esc(title)}: resultado</h1><p>${ok} de ${res.length} estruturas identificadas.</p></div><div class="row"><a class="btn" href="#laboratorio">Laboratório</a><a class="btn p" href="#laboratorio-revisao">${ic('reset')}Revisar erros</a></div></div>
    <div class="card pad score" style="margin-bottom:16px"><div class="ring" style="--p:${sc}" data-v="${sc}%"></div><div><b>${sc >= 70 ? 'Bom desempenho' : 'Vale revisar'}</b><p class="mut sm">Respostas com pequenos erros de digitação e sem acento são aceitas.</p></div></div>
    <div class="grid">${res.map((r, j) => `<div class="card pad row" style="align-items:flex-start;flex-wrap:nowrap"><img src="${esc(r.p.img)}" alt="" style="width:96px;height:72px;object-fit:cover;border-radius:8px;flex:none"><div style="flex:1"><div class="row"><span class="tag ${r.ok ? 'ok' : 'bad'}">${r.ok ? 'Certo' : 'Errado'}</span><b>${esc(r.p.m[r.i].n)}</b></div><div class="sm mut" style="margin-top:4px">Sua resposta: ${esc(r.val || '(em branco)')}</div><div class="sm" style="margin-top:6px">${esc(note(r.p, r.p.m[r.i].n))}</div>${hint(r.p.m[r.i].n) ? `<div class="xs mut" style="margin-top:4px">Dica: ${esc(hint(r.p.m[r.i].n))}</div>` : ''}</div></div>`).join('')}</div>`;
  };
  show();
  return () => { clearInterval(timer); S2 && S2.destroy(); };
}

// ---------- envio de novas peças (monitoria) ----------
async function enviar(v) {
  let assets = null; try { assets = S.canEdit ? await Promise.race([window.claude?.use?.('assets'), new Promise(r => setTimeout(() => r(null), 8000))]) : null; } catch { }
  const shared = !!(assets && S.db && S.canEdit);
  v.innerHTML = `<div class="head"><div class="t"><a href="#laboratorio" class="btn g s" style="margin-left:-10px">${ic('arrowl')}Laboratório</a><h1 style="margin-top:6px">Enviar fotografia de peça</h1><p>${shared ? 'Como monitor, a peça que você enviar fica disponível para todos os estudantes que acessam a plataforma.' : 'Sem permissão de monitor nesta visualização, a peça fica salva só neste navegador. Para compartilhar com a turma, envie como dono ou editor do artifact.'}</p></div></div>
  <div class="lab"><div><div class="card pad" id="drop" style="min-height:300px;display:grid;place-items:center;text-align:center;border-style:dashed"><div>${ic('upload')}<p><b>Escolha a foto da peça</b></p><p class="sm mut">JPG, PNG ou WebP. Depois clique na imagem para posicionar cada alfinete.</p><input type="file" id="file" accept="image/jpeg,image/png,image/webp" class="in" style="max-width:320px"></div></div><div id="edit" style="position:relative;display:none"><div style="position:relative;display:inline-block;max-width:100%"><img id="eimg" style="max-width:100%;max-height:72vh;display:block;border-radius:12px;cursor:crosshair" alt="Pré-visualização da peça"><div id="epins"></div></div></div></div>
  <div class="card panel"><label class="f">Título<input class="in" id="et" placeholder="Ex.: Coração, vista anterior"></label>
  <label class="f">Sistema<select class="in" id="es">${Object.entries(SYS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
  <label class="f">Grupo / região<input class="in" id="er" placeholder="Ex.: Coração e grandes vasos"></label>
  <label class="f">Descrição da vista<input class="in" id="ev" placeholder="Ex.: Peça isolada, face esternocostal"></label>
  <div><b class="sm">Alfinetes</b><div id="elist" class="grid" style="gap:8px;margin-top:8px"><span class="sm mut">Clique na foto para adicionar.</span></div></div>
  <button class="btn p" id="esave" disabled>${ic('check')}Salvar peça</button></div></div>`;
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
      if (shared) { const a = await assets.upload(file); const id = uid(); await S.db.doc('pecas/' + id).set({ ...meta, img: '/_blob/' + a.id, assetId: a.id, t0: Date.now() }); toast('Peça publicada para a turma'); location.hash = 'laboratorio-u-' + id; }
      else { const id = 'l-' + uid(); await idbPut({ ...meta, id, blob: file, src: 'local' }); toast('Peça salva neste navegador'); location.hash = 'laboratorio-' + id; }
    } catch (e) { console.error(e); toast('Não foi possível salvar a peça'); b.disabled = false; b.innerHTML = ic('check') + 'Salvar peça'; }
  };
}
