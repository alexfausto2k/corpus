// Montador em frase: "Quero [20 questões] de [sistema muscular]…". Cada parte sublinhada abre as opções.
import { esc } from './core.js';
import { abrirPop } from './tema.js';

// partes: texto solto ou {k, ops: [[valor, rótulo]], multi, vazio}; cfg guarda as escolhas; muda() redesenha; vivo() avisa cada marca com a lista ainda aberta
export function frase(el, partes, cfg, muda, vivo) {
  const rot = p => { if (!p.multi) return (p.ops.find(o => o[0] === cfg[p.k]) || p.ops[0])[1]; const L = p.ops.filter(o => cfg[p.k].includes(o[0])).map(o => o[1]); return !L.length || L.length === p.ops.length ? p.vazio : L.length < 3 ? L.join(' e ') : `${L.length} ${p.nome || 'sistemas'}`; };
  el.innerHTML = `<p class="frase">${partes.map((p, i) => typeof p === 'string' ? esc(p) : `<button data-p="${i}" aria-haspopup="dialog" aria-label="Trocar: ${esc(rot(p))}">${esc(rot(p))}</button>`).join('')}</p>`;
  el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    const p = partes[+b.dataset.p], on = v => p.multi ? cfg[p.k].includes(v) : cfg[p.k] === v;
    abrirPop(b, `<div class="opc" role="${p.multi ? 'group' : 'radiogroup'}">${p.ops.map(([v, n], j) => `<button data-j="${j}" role="${p.multi ? 'checkbox' : 'radio'}" aria-checked="${on(v)}">${esc(n)}</button>`).join('')}</div>${p.multi ? `<button class="btn g s" data-lim>Usar ${esc(p.vazio)}</button>` : ''}`, pop => {
      const fecha = () => { pop._x(); muda(); el.querySelector(`[data-p="${b.dataset.p}"]`)?.focus({ preventScroll: true }); };
      const x0 = pop.addEventListener.bind(pop); x0('click', e => {
        const o = e.target.closest('[data-j]'); if (e.target.closest('[data-lim]')) { cfg[p.k] = []; return fecha(); } if (!o) return; const v = p.ops[+o.dataset.j][0];
        if (!p.multi) { cfg[p.k] = v; return fecha(); }
        cfg[p.k] = on(v) ? cfg[p.k].filter(y => y !== v) : [...cfg[p.k], v]; o.setAttribute('aria-checked', on(v)); b.textContent = rot(p); b.setAttribute('aria-label', 'Trocar: ' + rot(p)); vivo && vivo();
      });
    });
  });
}
