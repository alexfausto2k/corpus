// Aparência: modo (automático, claro, escuro) e cor (verde, preto, azul-escuro, vermelho-escuro).
import { S, save } from './store.js';

export const MODOS = [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']];
// [id, nome, claro: fundo/painel/botão, escuro: fundo/painel/botão]
export const CORES = [
  ['verde', 'Verde', ['#f4eee3', '#1d4636', '#1f6a4c'], ['#0b0d0c', '#252a28', '#98c9ad']],
  ['preto', 'Preto', ['#f4eee3', '#2a251f', '#2f2922'], ['#0c0c0d', '#2a2a2d', '#e6d6b8']],
  ['azul', 'Azul', ['#f4eee3', '#1c3355', '#2a528f'], ['#0b0c0f', '#25282f', '#a3b8da']],
  ['vermelho', 'Vermelho', ['#f4eee3', '#571f27', '#8a2f39'], ['#0f0b0b', '#2d2526', '#dda9a4']]
];
const sistema = matchMedia('(prefers-color-scheme: dark)');
export const escuro = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : sistema.matches; };

export function aplicar() {
  const r = document.documentElement, { theme, cor } = S.st.settings;
  if (theme === 'light' || theme === 'dark') r.dataset.theme = theme; else r.removeAttribute('data-theme');
  r.dataset.cor = CORES.some(c => c[0] === cor) ? cor : 'verde';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.body).backgroundColor;
}
sistema.addEventListener('change', aplicar);
// se algo de fora (o próprio Claude, outra extensão) trocar o atributo, a escolha do estudante volta a valer
new MutationObserver(() => { const t = S.st.settings.theme; if ((t === 'light' || t === 'dark') && document.documentElement.dataset.theme !== t) aplicar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

const modos = () => `<div class="seg" role="radiogroup" aria-label="Modo">${MODOS.map(([k, n]) => `<button role="radio" aria-checked="${S.st.settings.theme === k}" class="${S.st.settings.theme === k ? 'on' : ''}" data-modo="${k}">${n}</button>`).join('')}</div>`;
const cores = g => `<div class="temas ${g ? 'gr' : ''}" role="radiogroup" aria-label="Cor">${CORES.map(([k, n, l, d]) => { const [b, p, f] = escuro() ? d : l; return `<button class="tema" role="radio" aria-checked="${(S.st.settings.cor || 'verde') === k}" data-cor="${k}"><span class="pv" style="--pb:${b};--pd:${p};--pf:${f}"></span>${n}</button>`; }).join('')}</div>`;

// desenha o seletor dentro de um elemento e o mantém atualizado
export function seletor(el, grande) {
  const paint = () => { el.innerHTML = modos() + cores(grande); };
  el.addEventListener('click', e => {
    const m = e.target.closest('[data-modo]'), c = e.target.closest('.tema'); if (!m && !c) return;
    if (m) S.st.settings.theme = m.dataset.modo; else S.st.settings.cor = c.dataset.cor;
    save(); aplicar(); paint(); (el.querySelector(m ? `[data-modo=${m.dataset.modo}]` : `[data-cor=${c.dataset.cor}]`) || el).focus({ preventScroll: true });
  });
  paint();
}

export function abrirPop(btn) {
  const velho = document.querySelector('.temapop'); if (velho) return velho._x();
  const p = document.createElement('div'); p.className = 'temapop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Aparência'); p.innerHTML = '<h3>Aparência</h3><div class="tp" style="display:grid;gap:14px"></div>';
  document.body.appendChild(p); seletor(p.querySelector('.tp'));
  const r = btn.getBoundingClientRect(); p.style.top = r.bottom + 10 + 'px'; p.style.left = Math.max(12, Math.min(innerWidth - p.offsetWidth - 12, r.right - p.offsetWidth)) + 'px';
  const fora = e => { if (!p.contains(e.target) && !btn.contains(e.target) && e.target.isConnected) p._x(); }, tecla = e => { if (e.key === 'Escape') { p._x(); btn.focus(); } };
  p._x = () => { p.remove(); btn.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', fora, true); removeEventListener('keydown', tecla); removeEventListener('hashchange', p._x); };
  addEventListener('pointerdown', fora, true); addEventListener('keydown', tecla); addEventListener('hashchange', p._x);
  btn.setAttribute('aria-expanded', 'true'); p.querySelector('[aria-checked=true]').focus();
}
