// Aparência: claro (branco e bege) ou escuro em preto, vinho ou azul; "seguir o aparelho" alterna entre o claro e o escuro escolhido.
import { load } from './core.js';
import { S, save } from './store.js';

// [id, nome, theme, cor, painel da figura, texto]
export const TEMAS = [
  ['claro', 'Claro', 'light', '', '#f4eee3', '#211c17'], ['preto', 'Preto', 'dark', 'preto', '#191918', '#efebe4'],
  ['vinho', 'Vinho', 'dark', 'vermelho', '#1c1215', '#f0e9e6'], ['azul', 'Azul', 'dark', 'azul', '#12161f', '#e9ebef']
];
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
// troca de cor com a tela inteira se dissolvendo de um tema no outro (com o 3D do Atlas aberto a troca é direta)
function dissolve(f) { if (!document.startViewTransition || document.hidden || calmo.matches || /^atlas/.test(document.body.dataset.v || '')) return f(); const r = document.documentElement; r.dataset.vai = 'tema'; const t = document.startViewTransition(f); t.ready.catch(() => { }); t.finished.catch(() => { }).finally(() => { if (r.dataset.vai === 'tema') delete r.dataset.vai; }); }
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
  el.innerHTML = `<div class="temas" role="radiogroup" aria-label="Cor do app">${TEMAS.map(t => `<button class="tema" role="radio" data-t="${t[0]}" style="--tb:${t[4]};--tx:${t[5]}"><span class="tpv"></span><span class="tn">${t[1]}</span></button>`).join('')}</div><label class="chk"><input type="checkbox" data-auto><span>Seguir o modo do aparelho</span></label>`;
  // a mesma peça sobre o fundo de cada cor
  load('data/figuras.json').then(F => { for (const p of el.querySelectorAll('.tpv')) p.innerHTML = `<img src="${F._vitrine.deltoide.img}" alt="" decoding="async">`; }).catch(() => { });
  const paint = () => { for (const t of TEMAS) { const b = el.querySelector(`[data-t=${t[0]}]`), k = on(t); b.setAttribute('aria-checked', k); b.tabIndex = k ? 0 : -1; } el.querySelector('[data-auto]').checked = S.st.settings.theme === 'auto'; };
  const troca = () => { save(); dissolve(() => { aplicar(); paint(); }); };
  const escolhe = t => { const s = S.st.settings; s.theme = t[2]; if (t[3]) s.cor = t[3]; troca(); el.querySelector(`[data-t=${t[0]}]`).focus({ preventScroll: true }); };
  el.addEventListener('click', e => { const b = e.target.closest('.tema'); if (b) escolhe(TEMAS.find(x => x[0] === b.dataset.t)); });
  el.addEventListener('keydown', e => { const b = e.target.closest('.tema'), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!b || !d) return; e.preventDefault(); escolhe(TEMAS[(TEMAS.findIndex(x => x[0] === b.dataset.t) + d + TEMAS.length) % TEMAS.length]); });
  el.addEventListener('change', e => { if (!e.target.matches('[data-auto]')) return; S.st.settings.theme = e.target.checked ? 'auto' : escuro() ? 'dark' : 'light'; troca(); });
  paint();
}

// painel que abre embaixo de um botão (conta e opções das frases); no celular sobe como folha, com o fundo escurecido
export function abrirPop(btn, html, monta) {
  const velho = document.querySelector('.pop:not(.sai)'); if (velho) { velho._x(); if (velho._b === btn) return; }
  const p = document.createElement('div'); p.className = 'pop'; p._b = btn; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', btn.getAttribute('aria-label')); p.innerHTML = html;
  const folha = innerWidth < 760, veu = folha && Object.assign(document.createElement('div'), { className: 'veu' }); if (veu) { p.classList.add('folha'); document.body.append(veu); document.body.classList.add('travado'); }
  document.body.appendChild(p); monta(p);
  if (!folha) { const r = btn.getBoundingClientRect(); const h = p.offsetHeight; p.style.top = Math.max(12, r.bottom + 10 + h > innerHeight - 12 ? Math.max(12, innerHeight - h - 12) : r.bottom + 10) + 'px'; p.style.left = Math.max(12, Math.min(innerWidth - p.offsetWidth - 12, r.left < innerWidth / 2 ? r.left : r.right - p.offsetWidth)) + 'px'; }
  else { // arrastar para baixo fecha
    let y0 = null, dy = 0; p.addEventListener('touchstart', e => { y0 = p.scrollTop <= 0 && !e.target.closest('input') ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
    p.addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); p.style.transition = 'none'; p.style.transform = dy ? `translateY(${dy}px)` : ''; }, { passive: true });
    p.addEventListener('touchend', () => { if (y0 === null) return; p.style.transition = ''; if (dy > 90) { p.style.transform = ''; p._x(); btn.focus({ preventScroll: true }); } else p.style.transform = ''; });
    veu.onclick = () => { p._x(); btn.focus({ preventScroll: true }); };
  }
  const fora = e => { if (!folha && !p.contains(e.target) && !btn.contains(e.target) && e.target.isConnected) p._x(); }, tecla = e => {
    if (e.key === 'Escape') { p._x(); btn.focus(); return; } if (e.key !== 'Tab') return;
    const f = [...p.querySelectorAll('a,button,input')].filter(x => x.tabIndex >= 0 && x.offsetWidth), i = f.indexOf(document.activeElement); // o Tab circula dentro do painel
    if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0]?.focus(); }
  };
  p._x = () => { if (veu) { document.body.classList.remove('travado'); veu.classList.add('sai'); p.classList.add('sai'); p._x = () => { }; setTimeout(() => { p.remove(); veu.remove(); }, calmo.matches ? 0 : 160); } else p.remove(); btn.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', fora, true); removeEventListener('keydown', tecla); removeEventListener('hashchange', fecha); };
  const fecha = () => p._x(); addEventListener('pointerdown', fora, true); addEventListener('keydown', tecla); addEventListener('hashchange', fecha);
  btn.setAttribute('aria-expanded', 'true'); const f = p.querySelector('a,button'); f && f.focus({ preventScroll: true });
}
