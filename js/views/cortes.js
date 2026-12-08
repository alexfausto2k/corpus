// Anatomia seccional: cortes transversais gerados do modelo 3D (data/cortes.json), com exploração e treino.
import { $, $$, esc, ic, load, shuffle } from '../core.js';
import { log } from '../store.js';

const GRUPOS = [['Cabeça e pescoço', ['orbitas', 'c6']], ['Tórax', ['t4', 't6', 't8', 't10']], ['Abdome e pelve', ['t12', 'l1', 'l3', 'l5', 'pelve']], ['Membros', ['braco', 'antebraco', 'coxa', 'perna']]];
const CURTO = { orbitas: 'Órbitas', c6: 'C6', t4: 'T4', t6: 'T6', t8: 'T8', t10: 'T10', t12: 'T12', l1: 'L1', l3: 'L3', l5: 'L5', pelve: 'Quadril', braco: 'Braço', antebraco: 'Antebraço', coxa: 'Coxa', perna: 'Perna' };
const lado = s => s.side === 'D' ? ' (direito)' : s.side === 'E' ? ' (esquerdo)' : '';

export async function mount(el) {
  const D = await load('data/cortes.json'); const C = Object.fromEntries(D.c.map(c => [c.id, c]));
  const st = { id: D.c[2]?.id || D.c[0].id, labels: false, mode: 'ex', sel: null, q: null, ok: 0, n: 0 };
  el.innerHTML = `<div class="cortes">
    <div class="cgrp">${GRUPOS.map(([g, ids]) => `<div><span class="xs mut">${esc(g)}</span><div class="chips">${ids.filter(i => C[i]).map(i => `<button class="chip" data-c="${i}">${esc(CURTO[i] || C[i].id)}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="ctop"><div class="seg" id="cmode"><button data-m="ex" class="on">Explorar</button><button data-m="tr">Treinar</button></div><label class="row sm" style="gap:6px;cursor:pointer"><input type="checkbox" id="clab" style="accent-color:var(--pr)">Mostrar nomes</label></div>
    <div class="cwrap"><div class="ctit"></div><div class="cview"><svg class="csvg" role="img"></svg><span class="cor a">Anterior</span><span class="cor p">Posterior</span><span class="cor d">Direito</span><span class="cor e">Esquerdo</span></div><div class="xs cnote">Visto dos pés, como na tomografia: o lado direito do paciente fica à esquerda.</div></div>
    <div class="ccap" aria-live="polite"></div>
  </div>`;
  const svg = $('.csvg', el), cap = $('.ccap', el), tit = $('.ctit', el);

  function draw() {
    const c = C[st.id]; const [x, y, w, h] = c.vb; const fs = Math.max(w, h) / 55;
    svg.setAttribute('viewBox', c.vb.join(' ')); svg.setAttribute('aria-label', `Corte transversal: ${c.n}`);
    const big = c.s.map((s, i) => [s, i]).filter(([s]) => s.a >= 60);
    svg.innerHTML = `<g class="cs">${c.s.map((s, i) => `<path data-i="${i}" d="${s.d}" fill="${s.c}" fill-rule="evenodd"><title>${esc(s.n + lado(s))}</title></path>`).join('')}</g>` +
      (st.labels && st.mode === 'ex' ? `<g class="cl" style="font-size:${fs}px">${big.map(([s]) => `<text x="${s.l[0]}" y="${s.l[1]}">${esc(s.n.length > 26 ? s.n.slice(0, 25) + '…' : s.n)}</text>`).join('')}</g>` : '');
    tit.innerHTML = `<b>${esc(c.n)}</b><span>${esc(c.nivel)}</span>`;
    $$('[data-c]', el).forEach(b => b.classList.toggle('on', b.dataset.c === st.id));
    paintSel();
  }
  function paintSel() {
    const c = C[st.id];
    const cur = st.hover ?? st.sel;
    $$('.cs path', svg).forEach(p => { const i = +p.dataset.i; p.classList.toggle('on', st.mode === 'ex' ? i === cur : !!st.q && i === st.q.i); p.classList.toggle('dim', st.mode === 'tr' && !!st.q && i !== st.q.i); });
    if (st.mode === 'ex') {
      const s = c.s[cur];
      cap.innerHTML = s ? `<b>${esc(s.n)}</b><span class="mut">${esc(lado(s).replace(/[()]/g, '').trim())}</span><a class="btn s" href="#atlas-${esc(s.k)}">${ic('cube')}Ver no Atlas 3D</a>` : `<span class="mut">Toque ou passe o mouse sobre uma estrutura para ver o nome.</span>`;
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
  svg.addEventListener('click', e => { if (st.mode !== 'ex') return; const p = e.target.closest('path[data-i]'); st.sel = p ? +p.dataset.i : null; paintSel(); });
  $('.cgrp', el).onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; st.id = b.dataset.c; st.sel = null; st.hover = null; draw(); if (st.mode === 'tr') nextQ(); };
  $('#clab', el).onchange = e => { st.labels = e.target.checked; draw(); };
  $('#cmode', el).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; st.mode = b.dataset.m; $$('#cmode button', el).forEach(x => x.classList.toggle('on', x === b)); st.sel = null; st.q = null; draw(); if (st.mode === 'tr') nextQ(); };
  draw();
}
