// Aparência: claro (branco e bege) ou escuro em preto, vinho ou azul; "seguir o aparelho" alterna entre o claro e o escuro escolhido.
import { S, save } from './store.js';

// [id, nome, theme, cor, fundo, painel]
export const TEMAS = [
  ['claro', 'Claro', 'light', '', '#fffefb', '#f4eee3'], ['preto', 'Preto', 'dark', 'preto', '#0d0d0d', '#1b1b1a'],
  ['vinho', 'Vinho', 'dark', 'vermelho', '#110a0c', '#2a191e'], ['azul', 'Azul', 'dark', 'azul', '#0a0d13', '#1a202c']
];
const COR = c => ['azul', 'vermelho'].includes(c) ? c : 'preto'; // o verde saiu em dez/2026
const sistema = matchMedia('(prefers-color-scheme: dark)');
export const escuro = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : sistema.matches; };

export function aplicar() {
  const r = document.documentElement, { theme, cor } = S.st.settings;
  if (theme === 'light' || theme === 'dark') r.dataset.theme = theme; else r.removeAttribute('data-theme');
  r.dataset.cor = COR(cor);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.body).backgroundColor;
}
sistema.addEventListener('change', aplicar);
// se algo de fora (o próprio Claude, outra extensão) trocar o atributo, a escolha do estudante volta a valer
new MutationObserver(() => { const t = S.st.settings.theme; if ((t === 'light' || t === 'dark') && document.documentElement.dataset.theme !== t) aplicar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// desenha o seletor dentro de um elemento e o mantém atualizado
export function seletor(el) {
  // lê sempre de S.st: a sincronização troca o objeto do estado com o painel aberto
  const on = t => escuro() ? t[2] === 'dark' && t[3] === COR(S.st.settings.cor) : t[2] === 'light';
  const paint = () => { el.innerHTML = `<div class="temas" role="radiogroup" aria-label="Cor do app">${TEMAS.map(t => `<button class="tema" role="radio" aria-checked="${on(t)}" tabindex="${on(t) ? 0 : -1}" data-t="${t[0]}"><span class="pv" style="background:linear-gradient(90deg,${t[4]} 50%,${t[5]} 50%)"></span>${t[1]}</button>`).join('')}</div><label class="chk"><input type="checkbox" data-auto ${S.st.settings.theme === 'auto' ? 'checked' : ''}><span>Seguir o modo do aparelho</span></label>`; };
  const escolhe = t => { const s = S.st.settings; s.theme = t[2]; if (t[3]) s.cor = t[3]; save(); aplicar(); paint(); el.querySelector(`[data-t=${t[0]}]`).focus({ preventScroll: true }); };
  el.addEventListener('click', e => { const b = e.target.closest('.tema'); if (b) escolhe(TEMAS.find(x => x[0] === b.dataset.t)); });
  el.addEventListener('keydown', e => { const b = e.target.closest('.tema'), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!b || !d) return; e.preventDefault(); escolhe(TEMAS[(TEMAS.findIndex(x => x[0] === b.dataset.t) + d + TEMAS.length) % TEMAS.length]); });
  el.addEventListener('change', e => { if (!e.target.matches('[data-auto]')) return; S.st.settings.theme = e.target.checked ? 'auto' : escuro() ? 'dark' : 'light'; save(); aplicar(); paint(); el.querySelector('[data-auto]').focus({ preventScroll: true }); });
  paint();
}

// painel que abre embaixo de um botão (conta e aparência)
export function abrirPop(btn, html, monta) {
  const velho = document.querySelector('.pop'); if (velho) { velho._x(); if (velho._b === btn) return; }
  const p = document.createElement('div'); p.className = 'pop'; p._b = btn; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', btn.getAttribute('aria-label')); p.innerHTML = html;
  document.body.appendChild(p); monta(p);
  const r = btn.getBoundingClientRect(); const h = p.offsetHeight; p.style.top = Math.max(12, r.bottom + 10 + h > innerHeight - 12 ? Math.max(12, innerHeight - h - 12) : r.bottom + 10) + 'px'; p.style.left = Math.max(12, Math.min(innerWidth - p.offsetWidth - 12, r.left < innerWidth / 2 ? r.left : r.right - p.offsetWidth)) + 'px';
  const fora = e => { if (!p.contains(e.target) && !btn.contains(e.target) && e.target.isConnected) p._x(); }, tecla = e => {
    if (e.key === 'Escape') { p._x(); btn.focus(); return; } if (e.key !== 'Tab') return;
    const f = [...p.querySelectorAll('a,button,input')].filter(x => x.tabIndex >= 0 && x.offsetWidth), i = f.indexOf(document.activeElement); // o Tab circula dentro do painel
    if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0]?.focus(); }
  };
  p._x = () => { p.remove(); btn.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', fora, true); removeEventListener('keydown', tecla); removeEventListener('hashchange', p._x); };
  addEventListener('pointerdown', fora, true); addEventListener('keydown', tecla); addEventListener('hashchange', p._x);
  btn.setAttribute('aria-expanded', 'true'); const f = p.querySelector('a,button'); f && f.focus({ preventScroll: true });
}
