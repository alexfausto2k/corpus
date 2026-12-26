// O corpo que acende: gesso de frente e de costas, com uma camada em coral por grupo de músculos (tipo 'm') ou região do esqueleto (tipo 'o').
// Imagens e quadro em data/corpo.json (oficina/corpo_mapa.py). Só opacidade e transform: leve em qualquer aparelho, sem WebGL.
//   const c = await corpo(host, { tipo: 'm', vistas: ['f', 'c'], ao: id => … });
//   c.acende(['ms-peitoral']) ou c.acende({ 'ms-peitoral': .4 }) ou c.acende('ms')   → prefixo vale para o grupo inteiro
//   c.foca('ms') aproxima a região; c.foca('') volta ao corpo inteiro; c.vira('c') troca a vista (com uma vista só na tela)
import { load } from './core.js';
const alfa = new Map(); // imagem reduzida de cada camada, para saber em que músculo o dedo tocou
async function mapa(l) {
  if (alfa.has(l.img)) return alfa.get(l.img); const im = new Image(); im.src = l.img; await im.decode();
  const s = Math.min(1, 120 / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * s)), h = Math.max(1, Math.round(im.height * s)), k = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = k.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, r = { w, h, a: Uint8Array.from({ length: w * h }, (_, i) => d[i * 4 + 3]) }; alfa.set(l.img, r); return r;
}
export async function corpo(host, { tipo = 'm', vistas = ['f'], ao = null, passa = null, folga = 24, rotulo = 'Corpo humano em gesso' } = {}) {
  const D = await load('data/corpo.json').catch(() => null); if (!D || !host.isConnected) return null;
  const G = D[tipo], base = v => D.base[(tipo === 'o' ? 'o' : '') + v]; let foco = '', aceso = {}, vis = [...vistas];
  host.classList.add('corpo'); host.innerHTML = `<div class="cp-q" role="img" aria-label="${rotulo}"></div>`; const Q = host.firstElementChild, faces = {};
  const face = v => { if (faces[v]) return faces[v]; const b = base(v), e = document.createElement('div'); e.className = 'cp-f'; e.innerHTML = `<img src="${b.img}" width="${b.w}" height="${b.h}" alt="" draggable="false" decoding="async">`; Q.append(e); return faces[v] = { e, b, c: {} }; };
  const ids = q => Object.keys(G).filter(g => g === q || g.startsWith(q + '-'));
  const camada = (f, v, g) => { if (f.c[g] || !G[g] || !G[g][v]) return f.c[g]; const l = G[g][v], i = document.createElement('img'); i.className = 'cp-c'; i.alt = ''; i.draggable = false; i.src = l.img; i.style.cssText = `left:${l.x * 100}%;top:${l.y * 100}%;width:${l.w * 100}%;height:${l.h * 100}%`; f.e.append(i); return f.c[g] = i; };
  // cria as camadas que faltam, mede uma vez só (para a transição começar do zero) e então acende
  const pinta = () => { const L = []; let nova = false; for (const v of vis) { const f = face(v); for (const g of new Set([...Object.keys(f.c), ...Object.keys(aceso)])) { const tinha = f.c[g], i = aceso[g] ? camada(f, v, g) : tinha; if (i) { L.push([i, aceso[g] || 0]); nova ||= !tinha; } } } if (nova) Q.offsetWidth; for (const [i, o] of L) i.style.opacity = o; };
  const quadro = () => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return; const n = vis.length, larg = vis.map(v => face(v).b.w / face(v).b.h), vao = n > 1 ? .04 : 0, tot = larg.reduce((a, b) => a + b, 0) + vao * (n - 1);
    let bx = [0, 0, tot, 1]; // caixa a enquadrar, em alturas do corpo
    if (foco) { const v = vis[0], L = ids(foco).map(g => G[g][v]).filter(Boolean); if (L.length) { const x0 = Math.min(...L.map(l => l.x)), y0 = Math.min(...L.map(l => l.y)), x1 = Math.max(...L.map(l => l.x + l.w)), y1 = Math.max(...L.map(l => l.y + l.h)); bx = [x0 * larg[0], y0, x1 * larg[0], y1]; } }
    const s = Math.min((W - folga * 2) / (bx[2] - bx[0]), (H - folga * 2) / (bx[3] - bx[1])), tx = W / 2 - (bx[0] + bx[2]) / 2 * s, ty = H / 2 - (bx[1] + bx[3]) / 2 * s;
    // o corpo é montado no tamanho de corpo inteiro e a aproximação é só transform
    const s0 = Math.min((W - folga * 2) / tot, H - folga * 2); Q.style.height = s0 + 'px'; Q.style.width = tot * s0 + 'px'; Q.style.transform = `translate(${tx}px,${ty}px) scale(${s / s0})`;
    let x = 0; for (const v in faces) { const k = vis.indexOf(v), e = faces[v].e; e.classList.toggle('fora', k < 0); if (k < 0) continue; e.style.cssText = `left:${x * s0}px;width:${larg[k] * s0}px`; x += larg[k] + vao; }
  };
  const acha = async ev => {
    for (const v of vis) {
      const r = faces[v].e.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height; if (x < 0 || y < 0 || x > 1 || y > 1) continue; let perto = null;
      for (const g in G) { const l = G[g][v]; if (!l) continue; const a = (x - l.x) / l.w, b = (y - l.y) / l.h; if (a < -.05 || b < -.05 || a > 1.05 || b > 1.05) continue; const m = await mapa(l).catch(() => null); if (!m) continue; const cx = Math.round(a * m.w), cy = Math.round(b * m.h);
        for (let d = 0; d <= 3 && !(perto && perto.d <= d); d++) for (const [i, j] of d ? [[d, 0], [-d, 0], [0, d], [0, -d]] : [[0, 0]]) { const X = cx + i, Y = cy + j; if (X >= 0 && Y >= 0 && X < m.w && Y < m.h && m.a[Y * m.w + X] > 90) { perto = { g, d }; break; } } }
      return perto && perto.g;
    } return null;
  };
  if (ao) { host.classList.add('toca'); host.addEventListener('click', async e => { if (e.target.closest('button,a')) return; const g = await acha(e); g && ao(g); }); }
  if (passa && matchMedia('(hover:hover)').matches) { let ult = null, pend = false; host.addEventListener('pointermove', e => { if (pend) return; pend = true; requestAnimationFrame(async () => { const g = await acha(e); pend = false; if (g !== ult) passa(ult = g); }); }); host.addEventListener('pointerleave', () => { if (ult !== null) passa(ult = null); }); }
  vis.forEach(face); quadro(); const ro = new ResizeObserver(quadro); ro.observe(host); requestAnimationFrame(() => host.classList.add('pronto'));
  return {
    grupos: Object.keys(G), nivel: () => ({ ...aceso }),
    acende(q) { aceso = {}; const p = typeof q === 'string' ? [q] : q; if (Array.isArray(p)) p.filter(Boolean).forEach(x => ids(x).forEach(g => aceso[g] = 1)); else if (p) for (const x in p) ids(x).forEach(g => aceso[g] = p[x]); pinta(); },
    foca(q) { foco = q || ''; quadro(); }, vira(v) { vis = [v]; face(v); quadro(); pinta(); }, vista: () => vis[0],
    // vista em que o grupo aparece mais
    melhor(q) { const a = v => ids(q).reduce((s, g) => s + (G[g][v] ? G[g][v].w * G[g][v].h : 0), 0); return a('c') > a('f') * 1.15 ? 'c' : 'f'; },
    solta() { ro.disconnect(); }
  };
}
