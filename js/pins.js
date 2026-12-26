// Alfinetes que não cobrem a estrutura: um anel vazado no ponto exato e o número afastado, ligado por uma linha.
import { esc } from './core.js';

const DIRS = Array.from({ length: 16 }, (_, i) => i * Math.PI / 8);

// pts: [[x, y], ...] em px na tela; devolve [[bx, by], ...] (posição do número de cada alfinete)
export function layout(pts, W, H, L = 34) {
  const n = pts.length; if (!n) return [];
  const cx = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n;
  const order = pts.map((p, i) => i).sort((a, b) => Math.hypot(pts[b][0] - cx, pts[b][1] - cy) - Math.hypot(pts[a][0] - cx, pts[a][1] - cy));
  const out = new Array(n), placed = [];
  for (const i of order) {
    const [px, py] = pts[i];
    // de preferência para fora do grupo de alfinetes; se estiver no centro, para cima e para a esquerda
    const away = Math.hypot(px - cx, py - cy) > 4 ? Math.atan2(py - cy, px - cx) : -Math.PI * .75;
    let best = null, bc = Infinity;
    for (const a of DIRS) {
      const bx = px + L * Math.cos(a), by = py + L * Math.sin(a);
      let c = -1.5 * Math.cos(a - away);
      if (bx < 15 || bx > W - 15 || by < 15 || by > H - 15) c += 30;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const d = Math.hypot(bx - pts[j][0], by - pts[j][1]); if (d < 24) c += 8 * (24 - d) / 24;
        const mx = (px + bx) / 2, my = (py + by) / 2, dm = Math.hypot(mx - pts[j][0], my - pts[j][1]); if (dm < 12) c += 4;
      }
      for (const [qx, qy] of placed) { const d = Math.hypot(bx - qx, by - qy); if (d < 30) c += 12 * (30 - d) / 30; }
      if (c < bc) { bc = c; best = [bx, by]; }
    }
    out[i] = best; placed.push(best);
  }
  return out;
}

// HTML de um alfinete: anel no ponto (px, py), linha e número em (bx, by)
export function pinHTML({ i, px, py, bx, by, txt, cls = '', label = '', W = Infinity, aria = '' }) {
  const T = lugar({ px, py, bx, by, W });
  return `<span class="pk-ln ${cls}" style="left:0;top:0;width:${T.len}px;transform:${T.ln}"></span>` +
    `<button class="pk-dot ${cls}" data-i="${i}" style="left:0;top:0;transform:${T.pt}" aria-label="${esc(aria)}" tabindex="-1"></button>` +
    `<button class="pin ${cls} ${T.lft ? 'lft' : ''}" data-i="${i}" style="left:0;top:0;transform:${T.nm}" aria-label="${esc(aria)}">${txt}${label ? `<span class="lb">${esc(label)}</span>` : ''}</button>`;
}
// posições em transform, para a pinça mover os alfinetes sem refazer o HTML nem o layout; em pixels inteiros da tela, para o número não borrar
function lugar({ px, py, bx, by, W }) {
  const dx = bx - px, dy = by - py, k = globalThis.devicePixelRatio || 1, r = v => Math.round(v * k) / k;
  return { len: Math.hypot(dx, dy), ln: `translate(${px}px,${py}px) rotate(${Math.atan2(dy, dx) * 180 / Math.PI}deg)`, pt: `translate(${r(px)}px,${r(py)}px)`, nm: `translate(${r(bx)}px,${r(by)}px)`, lft: bx > W * .55 || (bx > 150 && dx < -4) };
}
// move um alfinete já montado: os três elementos de pinHTML, na ordem
export function movePin([ln, pt, nm], p) { const T = lugar(p); ln.style.transform = T.ln; pt.style.transform = T.pt; nm.style.transform = T.nm; nm.classList.toggle('lft', T.lft); }

// Todos os nomes de uma vez: vão para as margens da foto, em duas colunas, ligados ao ponto por uma linha fina
export function margem(L, W, H, dir = 62) {
  let out = ''; const alt = 28;
  for (const lado of [0, 1]) {
    const C = L.filter(p => (p.px > W / 2) === !!lado).sort((a, b) => a.py - b.py); if (!C.length) continue; const passo = Math.min(alt, (H - 24) / C.length), meio = 12 + passo / 2;
    const y = C.map(p => p.py); for (let i = 0; i < y.length; i++) y[i] = Math.max(y[i], i ? y[i - 1] + passo : meio); y[y.length - 1] = Math.min(y[y.length - 1], H - meio); for (let i = y.length - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] - passo);
    C.forEach((p, k) => { const x = lado ? W - dir : 12, dx = p.px - x, dy = p.py - y[k]; out += `<span class="pk-ln" style="left:${x}px;top:${y[k]}px;width:${Math.hypot(dx, dy)}px;transform:rotate(${Math.atan2(dy, dx) * 180 / Math.PI}deg)"></span><button class="pk-dot ${p.cls}" data-i="${p.i}" style="left:${p.px}px;top:${p.py}px" tabindex="-1" aria-label="${esc(p.n)}"></button><button class="pk-m ${p.cls} ${lado ? 'd' : ''}" data-i="${p.i}" style="${lado ? 'right' : 'left'}:${lado ? dir : 12}px;top:${y[k]}px"><b>${p.i + 1}</b> ${esc(p.n)}</button>`; });
  }
  return out;
}

// Alfinete único sobre uma imagem em % (flashcards e questões): número afastado em direção ao centro da imagem
export function pinPct(x, y, txt = '?') {
  const sx = x < 50 ? 1 : -1, sy = y < 50 ? 1 : -1, ang = Math.atan2(sy, sx) * 180 / Math.PI;
  return `<span class="pk-one" style="left:${x}%;top:${y}%">${txt ? `<span class="pk-ln" style="width:31px;transform:rotate(${ang}deg)"></span>` : ''}<span class="pk-dot"></span>${txt ? `<span class="pin" style="left:${22 * sx}px;top:${22 * sy}px">${txt}</span>` : ''}</span>`;
}
