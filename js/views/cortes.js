// Anatomia seccional: cortes transversais gerados do modelo 3D (data/cortes.json), com exploração e treino.
import { $, $$, esc, ic, load, shuffle } from '../core.js';
import { log } from '../store.js';
import { pinca } from '../zoom.js';

const GRUPOS = [['Cabeça e pescoço', ['orbitas', 'c6']], ['Tórax', ['t4', 't6', 't8', 't10']], ['Abdome e pelve', ['t12', 'l1', 'l3', 'l5', 'pelve']], ['Membros', ['braco', 'antebraco', 'coxa', 'perna']]];
const CURTO = { orbitas: 'Órbitas', c6: 'C6', t4: 'T4', t6: 'T6', t8: 'T8', t10: 'T10', t12: 'T12', l1: 'L1', l3: 'L3', l5: 'L5', pelve: 'Quadril', braco: 'Braço', antebraco: 'Antebraço', coxa: 'Coxa', perna: 'Perna' };
const lado = s => s.side === 'D' ? ' (direito)' : s.side === 'E' ? ' (esquerdo)' : '';

export async function mount(el) {
  const D = await load('data/cortes.json'); const C = Object.fromEntries(D.c.map(c => [c.id, c]));
  const st = { id: D.c[2]?.id || D.c[0].id, labels: false, mode: 'ex', sel: null, q: null, ok: 0, n: 0 };
  el.innerHTML = `<div class="cortes">
    <div class="cgrp">${GRUPOS.map(([g, ids]) => `<div><span class="xs mut">${esc(g)}</span><div class="chips">${ids.filter(i => C[i]).map(i => `<button class="chip" data-c="${i}">${esc(CURTO[i] || C[i].id)}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="ctop"><div class="seg" id="cmode"><button data-m="ex" class="on">Explorar</button><button data-m="tr">Treinar</button></div><label class="row sm" style="gap:6px;cursor:pointer"><input type="checkbox" id="clab" style="accent-color:var(--pr)">Mostrar nomes</label></div>
    <div class="cwrap"><div class="ctit"></div><div class="cview"><div class="cjan"><svg class="csvg" role="img"></svg></div><span class="cor a">Anterior</span><span class="cor p">Posterior</span><span class="cor d">Direito</span><span class="cor e">Esquerdo</span><div class="cz"><button data-z="1.6" aria-label="Aproximar">${ic('zin')}</button><button data-z="0" aria-label="Ver o corte inteiro" hidden>${ic('zout')}</button></div></div><div class="xs cnote">Visto dos pés, como na tomografia: a direita do paciente fica à esquerda.</div></div>
    <div class="ccap" aria-live="polite"></div>
  </div>`;
  const svg = $('.csvg', el), cap = $('.ccap', el), tit = $('.ctit', el);

  function draw() {
    const c = C[st.id]; 
    svg.setAttribute('viewBox', c.vb.join(' ')); svg.setAttribute('aria-label', `Corte transversal: ${c.n}`);
    svg.innerHTML = `<g class="cs">${c.s.map((s, i) => `<path data-i="${i}" d="${s.d}" fill="${s.c}" fill-rule="evenodd"><title>${esc(s.n + lado(s))}</title></path>`).join('')}</g>`+ '<g class="cl"></g>';
    tit.innerHTML = `<b>${esc(c.n)}</b><span>${esc(c.nivel)}</span>`;
    $$('[data-c]', el).forEach(b => b.classList.toggle('on', b.dataset.c === st.id));
    lente.volta(); nomes(); paintSel();
  }
  // nomes sobre o corte: letra sempre legível, e só os que cabem sem se cobrir (aproximar mostra mais)
  function nomes() {
    const g = $('.cl', svg), c = C[st.id]; if (!g) return; if (!st.labels || st.mode !== 'ex') { g.innerHTML = ''; return; }
    const [x, y, w, h] = c.vb, px = Math.max(w / Math.max(1, svg.clientWidth), h / Math.max(1, svg.clientHeight)) / lente.s, fs = 12 * px, postos = []; g.style.fontSize = fs + 'px'; g.style.strokeWidth = 2.6 * px + 'px';
    g.innerHTML = c.s.filter(s => s.a >= 60 / lente.s ** 2).sort((a, b) => b.a - a.a).map(s => {
      const t = s.n.length > 26 ? s.n.slice(0, 25) + '…' : s.n, m = t.length * fs * .27 + 2 * px, cx = Math.min(x + w - m, Math.max(x + m, s.l[0])), r = [cx - m, s.l[1] - fs * .62, cx + m, s.l[1] + fs * .62];
      if (postos.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return ''; postos.push(r); return `<text x="${cx}" y="${s.l[1]}">${esc(t)}</text>`;
    }).join('');
  }
  function paintSel() {
    const c = C[st.id];
    const cur = st.hover ?? st.sel;
    $$('.cs path', svg).forEach(p => { const i = +p.dataset.i; p.classList.toggle('on', st.mode === 'ex' ? i === cur : !!st.q && i === st.q.i); p.classList.toggle('dim', st.mode === 'tr' && !!st.q && i !== st.q.i); });
    if (st.mode === 'ex') {
      const s = c.s[cur];
      cap.innerHTML = s ? `<b>${esc(s.n)}</b><span class="mut">${esc(lado(s).replace(/[()]/g, '').trim())}</span><a class="btn s" href="#atlas-${esc(s.k)}">${ic('cube')}Ver no Atlas 3D</a>` : `<span class="mut">Toque numa estrutura para ver o nome.</span>`;
    }
  }
  // ---------- treino: qual estrutura está destacada? ----------
  function nextQ() {
    const c = C[st.id]; const pool = c.s.map((s, i) => i).filter(i => c.s[i].a >= 40);
    // estruturas que não são músculo aparecem mais (são as que mais caem)
    const w = pool.flatMap(i => c.s[i].sy === 'mus' ? [i] : [i, i, i]);
    const i = w[Math.floor(Math.random() * w.length)], s = c.s[i];
    const names = [...new Set(c.s.map(x => x.n))].filter(n => n !== s.n);
    st.q = { i, opts: shuffle([s.n, ...shuffle(names).slice(0, 3)]), ans: null };
    paintQ(); paintSel();
  }
  function paintQ() {
    const q = st.q, s = C[st.id].s[q.i];
    cap.innerHTML = `<div class="ctq"><div class="row" style="justify-content:space-between;width:100%"><b>Qual estrutura está destacada?</b><span class="xs mut">${st.ok}/${st.n} certas</span></div><div class="copts">${q.opts.map((o, k) => `<button class="btn ${q.ans === null ? '' : o === s.n ? 'okb' : q.ans === k ? 'badb' : ''}" data-k="${k}" ${q.ans !== null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>${q.ans !== null ? `<div class="row"><span class="sm">${q.opts[q.ans] === s.n ? 'Certo!' : `Era <b>${esc(s.n)}</b>${esc(lado(s))}.`}</span><span class="sp"></span><a class="btn s g" href="#atlas-${esc(s.k)}">${ic('cube')}Atlas 3D</a><button class="btn p s" id="cnext">Próxima</button></div>` : ''}</div>`;
  }
  cap.addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if (b && st.q && st.q.ans === null) { st.q.ans = +b.dataset.k; const ok = st.q.opts[st.q.ans] === C[st.id].s[st.q.i].n; st.n++; if (ok) st.ok++; log('lab', { ok, name: C[st.id].s[st.q.i].n, title: 'Corte ' + C[st.id].n }); paintQ(); }
    if (e.target.closest('#cnext')) nextQ();
  });
  svg.addEventListener('pointermove', e => { if (st.mode !== 'ex' || e.pointerType !== 'mouse') return; const p = e.target.closest('path[data-i]'); const i = p ? +p.dataset.i : null; if (i !== st.hover) { st.hover = i; paintSel(); } });
  svg.addEventListener('pointerleave', () => { if (st.hover != null) { st.hover = null; paintSel(); } });
  // pinça, toque duplo ou botão aproximam; no toque, um vaso pequeno ao lado do dedo ganha do músculo grande embaixo dele
  let tz = 0; const lente = pinca($('.cjan', el), svg, { max: 8, muda: () => { $('[data-z="0"]', el).hidden = lente.s === 1; clearTimeout(tz); tz = setTimeout(nomes, 120); } });
  $('.cz', el).onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; +b.dataset.z ? lente.centro(+b.dataset.z) : lente.volta(); };
  let dedo = false, ini = null; svg.addEventListener('pointerdown', e => { dedo = e.pointerType !== 'mouse'; ini = [e.clientX, e.clientY]; });
  svg.addEventListener('click', e => {
    if (st.mode !== 'ex' || (ini && Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 8)) return; const L = C[st.id].s, em = (x, y) => { const p = document.elementFromPoint(x, y)?.closest?.('.csvg path[data-i]'); return p ? +p.dataset.i : null; }; let i = em(e.clientX, e.clientY);
    if (dedo) for (const r of [5, 10]) for (let k = 0; k < 8; k++) { const j = em(e.clientX + r * Math.cos(k * Math.PI / 4), e.clientY + r * Math.sin(k * Math.PI / 4)); if (j !== null && (i === null || L[j].a < L[i].a / 8)) i = j; }
    st.sel = i; paintSel();
  });
  $('.cgrp', el).onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; st.id = b.dataset.c; st.sel = null; st.hover = null; draw(); if (st.mode === 'tr') nextQ(); };
  $('#clab', el).onchange = e => { st.labels = e.target.checked; nomes(); };
  $('#cmode', el).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; st.mode = b.dataset.m; $$('#cmode button', el).forEach(x => x.classList.toggle('on', x === b)); st.sel = null; st.q = null; draw(); if (st.mode === 'tr') nextQ(); };
  draw();
}
