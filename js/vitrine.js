// Vitrine do Início: uma peça 3D leve gira devagar e dá lugar à próxima. Peças em atlas/vitrine.json (oficina/vitrine.py).
// O canvas é um só e sobrevive à troca de telas: ao voltar para o Início a peça continua de onde estava.
import { esc, ic, load, baixaB64, fatias } from './core.js';
import { S, save } from './store.js';

const GIRO = 7, TEMPO = 12000, ALCANCE = 78, QUADRO = 1000 / 30; // graus por segundo, ms por peça, até quantos graus de lado o nome continua valendo, intervalo do giro lento (30 quadros por segundo bastam e poupam bateria)
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let T = null, motor = null; const geos = {};

// enquadramento, igual no 3D e na imagem de espera: pixels por milímetro e centro da peça na tela
function quadro(q, W, H) {
  const larga = W > 560, topo = larga ? 64 : 66, base = larga ? 118 : 84, util = H - topo - base;
  const e = q.sangra ? Math.max(H / q.h, Math.min(W * .84 / (q.r * 2), H * 1.2 / q.h)) : Math.min(util * (larga ? .92 : 1) / q.h, W * .8 / (q.r * 2));
  return { e, x: W * .52, y: q.sangra ? H * (larga ? .5 : .56) : topo + util / 2 };
}
const DIST = q => 7 * Math.max(q.h / 2, q.r);

export async function monta() {
  if (motor) return motor;
  T = await import('three'); if (motor) return motor;
  const cv = document.createElement('canvas'), rd = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  rd.outputColorSpace = T.SRGBColorSpace; rd.toneMapping = T.ACESFilmicToneMapping;
  const amb = new T.Scene(), cx = new T.BoxGeometry(1, 1, 1);
  amb.add(new T.Mesh(new T.BoxGeometry(10, 8, 10), new T.MeshBasicMaterial({ color: 0x55585e, side: T.BackSide })));
  for (const [i, x, y, z, a, b, c] of [[3.2, 0, 3.9, 0, 5, .1, 5], [2.6, -4.9, 1, 1, .1, 3, 4], [1.8, 4.9, 1.5, -1, .1, 2, 3], [2.2, 0, 1, 4.9, 4, 2, .1], [1.2, 0, 1, -4.9, 3, 2, .1]]) { const m = new T.Mesh(cx, new T.MeshBasicMaterial({ color: new T.Color(i, i, i) })); m.position.set(x, y, z); m.scale.set(a, b, c); amb.add(m); }
  const pm = new T.PMREMGenerator(rd), cena = new T.Scene(); cena.environment = pm.fromScene(amb, .04).texture; pm.dispose();
  const cam = new T.PerspectiveCamera(20, 1, 10, 20000); cena.add(new T.HemisphereLight(0xffffff, 0x8a8478, .55));
  const luz = new T.DirectionalLight(0xfff6ec, 1.5); luz.position.set(.5, .8, .4); luz.target.position.set(0, 0, -1); cam.add(luz, luz.target); cena.add(cam);
  const contra = new T.DirectionalLight(0xe8f0ff, .45); contra.position.set(-900, 400, -1200); cena.add(contra);
  const mats = [['#ecdcc4', .72, .55], ['#e2cabf', .5, .85], ['#dc6a45', .5, .85]].map(([c, r, e]) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, envMapIntensity: e, side: T.DoubleSide }));
  const eixo = new T.Group(); cena.add(eixo);
  return motor = { cv, rd, cena, cam, mats, eixo, nitidez: 2 };
}
export const deTexto = async s => { const out = new Uint8Array(s.length * 3 / 4 + 3), pausa = fatias(); let n = 0; for (let i = 0; i < s.length; i += 131072) { const b = atob(s.slice(i, i + 131072)); for (let k = 0; k < b.length; k++) out[n++] = b.charCodeAt(k); await pausa(); } return out.buffer.slice(0, n); };
// devolve a memória da placa de vídeo (antes de abrir o Atlas, que é pesado)
export function libera() {
  if (!motor) return; motor.aoLiberar && motor.aoLiberar(); for (const k in geos) { Promise.resolve(geos[k]).then(g => g.traverse(m => m.geometry && m.geometry.dispose())).catch(() => { }); delete geos[k]; }
  motor.mats.forEach(m => m.dispose()); motor.cena.environment?.dispose(); motor.rd.dispose(); motor.rd.forceContextLoss(); motor.cv.remove(); motor = null;
}
async function geometria(id, src) {
  if (geos[id]) return geos[id];
  return geos[id] = (async () => {
    const buf = src.startsWith('atlas/') ? await baixaB64(src) : await deTexto(src), b = { buffer: buf }, d = new DataView(buf), f = i => d.getFloat32(i * 4, true), pausa = fatias();
    if (!motor) throw new Error('saiu'); const mats = motor.mats, g = new T.Group(); let p = 24;
    for (let k = 0; k < 3; k++) {
      const nv = d.getUint32(p, true), ni = d.getUint32(p + 4, true), w = d.getUint32(p + 8, true); p += 12; if (!nv) continue;
      const q = new Uint16Array(b.buffer, p, nv * 3), pos = new Float32Array(nv * 3); for (let i = 0; i < pos.length; i++) pos[i] = f(i % 3) + q[i] / 65535 * f(3 + i % 3); p = (p + nv * 6 + 3) & ~3;
      const idx = w ? new Uint32Array(b.buffer.slice(p, p + ni * 4)) : new Uint16Array(b.buffer.slice(p, p + ni * 2)); p = (p + ni * (w ? 4 : 2) + 3) & ~3;
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(new T.BufferAttribute(idx, 1)); await pausa(); geo.computeVertexNormals(); g.add(new T.Mesh(geo, mats[k]));
    }
    return g;
  })().catch(e => { delete geos[id]; throw e; });
}
function camera(q, W, H, zoom = 1) {
  const { cam } = motor, f = quadro(q, W, H), D = DIST(q); cam.aspect = W / H; cam.fov = 2 * Math.atan(H / 2 / (f.e * zoom) / D) * 180 / Math.PI; cam.near = D / 4; cam.far = D * 3;
  cam.position.set(0, D * Math.sin(.07), D * Math.cos(.07)); cam.lookAt(0, 0, 0); cam.setViewOffset(W, H, W / 2 - f.x, H / 2 - f.y, W, H); cam.updateProjectionMatrix();
}
function poe(q, g, giro) { const { eixo } = motor; if (eixo.children[0] !== g) { eixo.clear(); eixo.add(g); } g.position.set(-q.c[0], -q.c[1], -q.c[2]); eixo.rotation.y = -giro * Math.PI / 180; }

let guardada = null; // {id, giro} de quando a tela saiu
// antes: promessa a esperar para só então baixar o 3D (enquanto isso fica a imagem)
export async function vitrine(host, ordem, info, antes) {
  const V = (await load('data/figuras.json'))._vitrine; let ids = ordem.filter(i => V[i]); if (!ids.length || !host.isConnected) return Object.assign(() => { }, { ordena() { } });
  if (guardada && ids.includes(guardada.id)) { const k = ids.indexOf(guardada.id); ids = ids.slice(k).concat(ids.slice(0, k)); } else guardada = null;
  let n = 0, q = V[ids[0]], giro = guardada ? guardada.giro : q.y0 - ALCANCE * .45, vel = GIRO, t0 = 0, ant = 0, raf = 0, vivo = true, pronto = false, trocando = false, zoom = 1, dedo = null, solta = 0, lento = 0, quadros = 0, larg = 0;
  const rede = navigator.connection || {}; let poupa = !!rede.saveData || /2g/.test(rede.effectiveType || ''); // economia de dados: fica a imagem até o estudante pedir o giro
  let parado = calmo.matches || poupa || !!S.st.settings.vitrineParada; if (calmo.matches && !guardada) giro = q.y0;
  host.classList.add('vit'); host.innerHTML = `<img class="esp" alt=""><div class="cvs"></div><i class="ln"></i><i class="ln v"></i><i class="pt"></i><a class="nm"></a><div class="vbt"><button data-v="pausa"></button><button data-v="prox" aria-label="Próxima peça">${ic('arrowr')}</button></div>`;
  const $ = s => host.querySelector(s), esp = $('.esp'), cvs = $('.cvs'), ln = $('.ln'), lv = $('.ln.v'), pt = $('.pt'), nm = $('.nm'), bp = $('[data-v=pausa]');
  const tela = () => [host.clientWidth, host.clientHeight];
  const botao = () => { bp.innerHTML = ic(parado ? 'play' : 'pausa'); bp.setAttribute('aria-label', parado ? 'Girar as peças' : 'Parar o giro'); };
  const texto = () => { const x = info(q); nm.href = '#atlas-' + q.k; nm.innerHTML = `<b>${esc(q.n)}</b><span>${x}</span>`; larg = nm.firstChild.offsetWidth; const r = document.createRange(); r.selectNodeContents(nm.firstChild); larg = r.getBoundingClientRect().width; };
  // imagem de espera no mesmo lugar em que o 3D vai aparecer
  const ap = esp.cloneNode(); ap.className = 'esp apg'; const espera = () => { const [W, H] = tela(), f = quadro(q, W, H), k = f.e / q.e0; esp.src = q.img; esp.style.cssText = ap.style.cssText = `width:${q.iw * k}px;height:${q.ih * k}px;left:${f.x - q.iw * k / 2}px;top:${f.y - q.ih * k / 2}px`; };
  const rotulo = () => {
    const [W, H] = tela(), f = quadro(q, W, H), D = DIST(q), a = -giro * Math.PI / 180, dx = q.pt[0] - q.c[0], dy = q.pt[1] - q.c[1], dz = q.pt[2] - q.c[2], X = dx * Math.cos(a) + dz * Math.sin(a), Z = -dx * Math.sin(a) + dz * Math.cos(a);
    const s = Math.sin(.07), c = Math.cos(.07), Y2 = dy * c - Z * s, Z2 = dy * s + Z * c, p = f.e * zoom * D / (D - Z2), x = f.x + X * p, y = f.y - Y2 * p, pad = W < 560 ? 20 : 48, yb = H - (W < 560 ? 40 : 62);
    const sob = x < pad + larg + 8; const g = Math.abs(((giro - q.y0) % 360 + 540) % 360 - 180); host.classList.toggle('semnome', trocando || g > ALCANCE);
    // o nome fica parado embaixo; a linha corre sob ele e sobe até a estrutura
    ln.style.transform = `translate(${pad}px,${yb}px) scaleX(${Math.max(sob ? larg : 0, x - pad)})`; lv.style.transform = `translate(${x}px,${y}px)`; lv.style.height = Math.max(0, (sob ? yb - (W < 560 ? 34 : 42) : yb) - y) + 'px'; pt.style.transform = `translate(${x}px,${y}px)`; nm.style.transform = `translate(${pad}px,${yb - (W < 560 ? 29 : 37)}px)`;
  };
  const desenha = () => { const [W, H] = tela(); if (!W || !H) return; const { rd, cv, cena, cam } = motor, r = Math.min(devicePixelRatio || 1, motor.nitidez); if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { rd.setPixelRatio(r); rd.setSize(W, H, false); } camera(q, W, H, zoom); eixo(); rd.render(cena, cam); };
  let geo = null; const eixo = () => poe(q, geo, giro);
  const visivel = () => vivo && !document.hidden && !fora;
  let fora = false;
  const passo = t => {
    raf = 0; if (!visivel()) return;
    // girando sozinha, metade dos quadros basta; com o dedo, na troca de peça ou no embalo, todos
    const calma = !dedo && !trocando && zoom === 1 && Math.abs(vel) < GIRO * 1.5; if (calma && ant && t - ant < QUADRO - 4) return anda();
    const dt = Math.min(60, t - (ant || t)); ant = t;
    // aparelho sem força para o 3D: baixa a nitidez e, se nem assim, fica parado
    if (dt > 0 && !dedo) { lento += dt; if (++quadros === 20) { const m = lento / quadros; if (m > 42 && motor.nitidez > 1) motor.nitidez = 1; else if (m > 55) { parado = true; botao(); } lento = quadros = 0; } }
    if (!dedo) { const alvo = parado ? 0 : GIRO; vel += (alvo - vel) * Math.min(1, dt / 420); giro += vel * dt / 1000; }
    if (zoom !== 1) { zoom += (1 - zoom) * Math.min(1, dt / 260); if (Math.abs(1 - zoom) < .0008) zoom = 1; }
    desenha(); rotulo();
    if (!parado && !dedo && !trocando && t - t0 > TEMPO && t - solta > 6000) return troca(1);
    if (!parado || dedo || Math.abs(vel) > .05 || zoom !== 1) anda();
  };
  const anda = () => { if (!raf && pronto && visivel()) raf = requestAnimationFrame(passo); };
  // troca de peça: a que sai vira uma foto que some enquanto a nova chega girando um pouco mais depressa
  async function troca(d) {
    if (trocando || !pronto) return; trocando = true; rotulo(); const id = ids[(n + d + ids.length) % ids.length];
    let g; try { g = await geometria(id, (await load('atlas/vitrine.json'))[id].src); } catch { trocando = false; t0 = performance.now(); return anda(); }
    if (!vivo || !motor) return; desenha(); const f = document.createElement('canvas'); f.className = 'foto'; f.width = motor.cv.width; f.height = motor.cv.height; f.getContext('2d').drawImage(motor.cv, 0, 0); cvs.append(f);
    n = Math.max(0, ids.indexOf(id)); q = V[id]; geo = g; const seco = calmo.matches; giro = parado ? q.y0 : q.y0 - ALCANCE * .45 - 16; vel = parado ? 0 : GIRO * 5; zoom = seco ? 1 : .955; desenha();
    motor.cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: seco ? 160 : 700, easing: 'cubic-bezier(0,0,.3,1)' }); const an = f.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: seco ? 'none' : 'scale(1.03)' }], { duration: seco ? 160 : 700, easing: 'cubic-bezier(.4,.14,.3,1)', fill: 'forwards' }); an.onfinish = an.oncancel = () => f.remove(); setTimeout(() => f.remove(), 1600);
    t0 = performance.now(); ant = 0; setTimeout(() => { trocando = false; if (!vivo) return; texto(); rotulo(); }, seco ? 0 : 420); anda(); adianta();
  }
  const adianta = () => (window.requestIdleCallback || (f => setTimeout(f, 800)))(async () => { if (vivo && motor) try { const k = ids[(n + 1) % ids.length]; await geometria(k, (await load('atlas/vitrine.json'))[k].src); } catch { } });
  if (motor && guardada) esp.classList.add('some');
  botao(); texto(); espera(); rotulo(); if (poupa) host.classList.add('viva'); // mostra o botão de girar
  const ro = new ResizeObserver(() => { espera(); rotulo(); if (pronto) desenha(); }); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { fora = !e.isIntersecting; ant = 0; anda(); }); io.observe(host);
  const volta = () => { ant = 0; t0 = performance.now(); anda(); }; document.addEventListener('visibilitychange', volta);
  host.querySelector('.vbt').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (!pronto) { poupa = false; parado = false; botao(); return comeca(); } if (b.dataset.v === 'prox') return troca(1); parado = !parado; S.st.settings.vitrineParada = parado; save(); botao(); t0 = performance.now(); anda(); };
  // arrastar gira a peça; na vertical o dedo continua rolando a página
  cvs.onpointerdown = e => { if (!pronto || e.button) return; dedo = { x: e.clientX, t: e.timeStamp }; cvs.setPointerCapture(e.pointerId); host.classList.add('pega'); anda(); };
  cvs.onpointermove = e => { if (!dedo) return; const dx = e.clientX - dedo.x, k = -dx * .45; giro += k; vel = vel * .6 + k / Math.max(8, e.timeStamp - dedo.t) * 1000 * .4; dedo = { x: e.clientX, t: e.timeStamp }; anda(); };
  cvs.onpointerup = cvs.onpointercancel = () => { if (!dedo) return; dedo = null; vel = Math.max(-240, Math.min(240, vel)); solta = performance.now(); host.classList.remove('pega'); anda(); };
  // primeira visita da sessão: a peça chega apagada e o coral acende
  let aceso = null; if (host.closest('.abre') && !guardada && !calmo.matches) { ap.src = q.img; esp.before(ap); esp.style.visibility = 'hidden'; aceso = esp.decode().catch(() => { }).then(() => { esp.style.visibility = ''; return esp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 240, easing: 'cubic-bezier(0,0,.3,1)', fill: 'backwards' }).finished.catch(() => { }).then(() => ap.remove()); }); }
  let comecou = false;
  const comeca = async () => {
    if (comecou) return; comecou = true;
    try {
      await monta(); geo = await geometria(ids[0], (await load('atlas/vitrine.json'))[ids[0]].src); if (!vivo || !motor) return;
      cvs.append(motor.cv); motor.cv.setAttribute('aria-hidden', 'true'); pronto = true; const da = guardada; if (!da && !parado) giro = q.y0 - ALCANCE * .45; else if (!da) giro = q.y0;
      desenha(); rotulo(); if (!da) motor.cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calmo.matches ? 160 : 420 }); esp.classList.add('some'); t0 = performance.now(); if (parado) vel = 0; host.classList.add('viva'); anda(); adianta();
    } catch (e) { console.warn('Vitrine sem 3D:', e.message); host.classList.add('so-img'); } // sem WebGL fica a imagem
  };
  if (motor) comeca(); else { // primeira vez: a imagem de espera já está na tela; o 3D entra quando o aparelho estiver livre
    const im = esp.complete ? null : new Promise(ok => { esp.onload = esp.onerror = ok; });
    Promise.all([im, antes, aceso]).then(() => { if (vivo && !poupa) (window.requestIdleCallback || setTimeout)(() => { if (vivo && !document.hidden) comeca(); else if (vivo) document.addEventListener('visibilitychange', () => vivo && comeca(), { once: true }); }, { timeout: 1500 }); });
  }
  // nova ordem das peças seguintes (a que está na tela continua)
  const ordena = o => { const cur = ids[n]; ids = [cur, ...o.filter(i => V[i] && i !== cur)]; n = 0; if (!trocando) { texto(); rotulo(); } };
  return Object.assign(() => { vivo = false; cancelAnimationFrame(raf); guardada = { id: ids[n], giro }; ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', volta); }, { ordena });
}
// usado por oficina/vitrine_img.py para gerar as imagens de espera
export async function retrato(id, W, H) {
  const q = (await load('data/figuras.json'))._vitrine[id]; await monta(); geo0 = await geometria(id, (await load('atlas/vitrine.json'))[id].src);
  const { rd, cv, cam, cena } = motor, D = DIST(q), e = H / (q.h * (q.sangra ? 1 : 1.12)); rd.setPixelRatio(1); rd.setSize(W, H, false); cam.clearViewOffset(); cam.aspect = W / H; cam.fov = 2 * Math.atan(H / 2 / e / D) * 180 / Math.PI; cam.near = D / 4; cam.far = D * 3; cam.position.set(0, D * Math.sin(.07), D * Math.cos(.07)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  poe(q, geo0, q.y0 - ALCANCE * .45); rd.render(cena, cam); return { url: cv.toDataURL('image/png'), e };
}
let geo0 = null;
