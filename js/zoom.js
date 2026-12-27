// Aproximar e arrastar figuras com o dedo, o mouse ou o teclado, e a figura em tela cheia dos resumos.
import { ic } from './core.js';

// liga pinça, roda, toque duplo e arraste a uma caixa. `alvo` é o elemento que se move dentro dela.
// Sem aproximação, um dedo continua rolando a página (a menos que `livre` seja falso).
export function pinca(caixa, alvo, { max = 6, livre = true, toque, arrasta, muda } = {}) {
  const P = new Map(); let G = null, quadro = 0, fimG = 0, s = 1, x = 0, y = 0, ini = null, andou = false, t0 = 0, ult = 0, espera = 0;
  alvo.style.transformOrigin = '0 0';
  // na foto também: sem isto o Chrome cancela o arraste começado em cima de uma <img>
  let ta = ''; const toca = v => { if (v === ta) return; ta = v; for (const e of [caixa, alvo, ...alvo.querySelectorAll('img')]) e.style.touchAction = v; }; toca(livre ? 'pan-y' : 'none');
  // geometria do alvo sem o transform
  // (medida uma vez por gesto: ler a cada movimento do dedo refazia o layout)
  const base = () => { if (G) return G; pinta(); const a = alvo.getBoundingClientRect(), b = caixa.getBoundingClientRect(); return { l: a.left - x - b.left, t: a.top - y - b.top, w: a.width / s, h: a.height / s, W: b.width, H: b.height, bl: b.left, bt: b.top }; };
  // no máximo uma pintura por quadro; durante o gesto o alvo é uma camada própria, que só estica, e volta a ficar nítido quando o dedo para
  const pinta = () => { if (!quadro) return; cancelAnimationFrame(quadro); quadro = 0; const t = s === 1 ? '' : `translate(${x}px,${y}px) scale(${s})`; if (alvo.style.transform !== t) alvo.style.transform = t; };
  const gesto = () => { if (alvo.style.willChange !== 'transform') alvo.style.willChange = 'transform'; clearTimeout(fimG); fimG = setTimeout(() => { alvo.style.willChange = ''; }, 140); };
  const poe = (b = base()) => {
    const eixo = (p, o, tam, cx) => tam * s <= cx ? (cx - tam * s) / 2 - o : Math.min(-o, Math.max(cx - tam * s - o, p));
    if (s <= 1.001) { s = 1; x = y = 0; } else { x = eixo(x, b.l, b.w, b.W); y = eixo(y, b.t, b.h, b.H); }
    quadro ||= requestAnimationFrame(pinta); if (P.size) gesto(); else pinta(); toca(livre && s === 1 ? 'pan-y' : 'none'); caixa.classList.toggle('perto', s > 1); muda && muda(s);
  };
  const para = (n, cx, cy) => { const b = base(), k = Math.min(max, Math.max(1, n)) / s; cx -= b.bl + b.l; cy -= b.bt + b.t; x = cx - (cx - x) * k; y = cy - (cy - y) * k; s *= k; poe(b); };
  const meio = () => { const [a, b] = [...P.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  const prende = id => { try { caixa.setPointerCapture(id); } catch { } };
  caixa.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button,a')) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 1) { andou = false; t0 = e.timeStamp; ini = { x: e.clientX, y: e.clientY }; } else andou = true;
    if (P.size > 1) for (const id of P.keys()) prende(id);
    G = null; G = base();
  });
  caixa.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) return;
    if (P.size === 2) { const a = meio(); p.x = e.clientX; p.y = e.clientY; const b = meio(); x += b.x - a.x; y += b.y - a.y; para(s * b.d / a.d, b.x, b.y); return; }
    if (!andou && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 8) { andou = true; if (s > 1 || !livre) prende(e.pointerId); } // só no arraste: um toque continua valendo para o que está embaixo
    if (s > 1) { x += e.clientX - p.x; y += e.clientY - p.y; poe(); } else if (andou && arrasta) arrasta(e.clientX - ini.x, e.clientY - ini.y, false);
    p.x = e.clientX; p.y = e.clientY;
  });
  const solta = e => {
    if (!P.delete(e.pointerId) || P.size) return; G = null; pinta();
    if (e.type === 'pointercancel') { arrasta && arrasta(0, 0, false); return; }
    if (andou) { if (s === 1 && arrasta) arrasta(e.clientX - ini.x, e.clientY - ini.y, true); return; }
    if (e.timeStamp - t0 > 500) return; clearTimeout(espera);
    if (e.timeStamp - ult < 300) { ult = 0; para(s > 1 ? 1 : 2.6, e.clientX, e.clientY); return; }
    ult = e.timeStamp; const alvoT = e.target; if (toque) espera = setTimeout(() => toque(alvoT, s), 310);
  };
  caixa.addEventListener('pointerup', solta); caixa.addEventListener('pointercancel', solta);
  // na página, a roda do mouse rola o texto: só aproxima com Ctrl (gesto de pinça do touchpad)
  caixa.addEventListener('wheel', e => { if (livre && !e.ctrlKey) return; e.preventDefault(); para(s * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), e.clientX, e.clientY); }, { passive: false });
  const centro = f => { const b = caixa.getBoundingClientRect(); para(s * f, b.left + b.width / 2, b.top + b.height / 2); };
  return { centro, volta: () => { s = 1; poe(); }, move: (dx, dy) => { x += dx; y += dy; poe(); }, ajusta: () => poe(), get s() { return s; }, fim: () => clearTimeout(espera) };
}

// Figura em tela cheia. `fig` é uma <img> ou um <svg>; `legenda` é HTML do próprio resumo.
export function amplia(fig, legenda = '') {
  const de = document.activeElement?.shadowRoot?.activeElement || document.activeElement, el = document.createElement('div'); el.className = 'zoom'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Figura ampliada');
  el.innerHTML = `<div class="zp"></div><button class="zx" aria-label="Fechar">${ic('x')}</button>${legenda ? `<div class="zl">${legenda}</div>` : ''}`;
  const palco = el.firstChild, c = fig.cloneNode(true), vb = fig.viewBox?.baseVal, w = vb ? vb.width : fig.naturalWidth || +fig.getAttribute('width') || 4, h = vb ? vb.height : fig.naturalHeight || +fig.getAttribute('height') || 3;
  c.removeAttribute('style'); c.removeAttribute('loading'); c.setAttribute('draggable', 'false'); palco.append(c); document.body.append(el); document.body.classList.add('travado');
  const cabe = () => { const W = palco.clientWidth, H = palco.clientHeight, k = Math.min(W / w, H / h, vb ? 9 : 2.2); c.style.width = w * k + 'px'; c.style.height = h * k + 'px'; };
  cabe();
  let aberto = true, hist = false;
  const some = () => { if (!aberto) return; aberto = false; z.fim(); el.remove(); document.body.classList.remove('travado'); removeEventListener('popstate', volta); removeEventListener('hashchange', some); removeEventListener('resize', rz); document.removeEventListener('keydown', tecla, true); de?.isConnected && de.focus?.({ preventScroll: true }); };
  const volta = () => { hist = false; some(); };
  const fecha = depois => { const h = hist; some(); if (h) { if (depois) addEventListener('popstate', depois, { once: true }); history.back(); } else depois && depois(); };
  const z = pinca(palco, c, { livre: false, max: vb ? 8 : 6, toque: (_, s) => { if (s === 1) fecha(); }, arrasta: (dx, dy, fim) => { if (fim && Math.abs(dy) > 90 && Math.abs(dy) > Math.abs(dx)) return fecha(); palco.style.transform = fim || !dy ? '' : `translateY(${dy}px)`; } });
  const rz = () => { z.volta(); cabe(); };
  const tecla = e => {
    const k = e.key; if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); fecha(); } else if (k === '+' || k === '=') z.centro(1.4); else if (k === '-') z.centro(1 / 1.4);
    else if (k.startsWith('Arrow') && z.s > 1) { e.preventDefault(); z.move(k === 'ArrowLeft' ? 70 : k === 'ArrowRight' ? -70 : 0, k === 'ArrowUp' ? 70 : k === 'ArrowDown' ? -70 : 0); }
    else if (k === 'Tab') { const f = [...el.querySelectorAll('button,a')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  };
  el.querySelector('.zx').onclick = () => fecha();
  el.querySelectorAll('a[href^="#"]').forEach(a => a.onclick = e => { e.preventDefault(); const go = a.getAttribute('href'); fecha(() => { location.hash = go; }); });
  // o botão voltar do aparelho fecha a figura, sem sair do módulo
  try { history.pushState({ zoom: 1 }, ''); hist = true; } catch { }
  addEventListener('popstate', volta); addEventListener('hashchange', some); addEventListener('resize', rz); document.addEventListener('keydown', tecla, true); el.querySelector('.zx').focus({ preventScroll: true });
}
