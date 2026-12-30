// Vitrine do Início: uma peça 3D leve gira devagar e dá lugar à próxima. Peças em atlas/vitrine.json (oficina/vitrine.py).
// O canvas é um só e sobrevive à troca de telas: ao voltar para o Início a peça continua de onde estava.
import { esc, ic, load, baixaB64, fatias, respiro } from './core.js';
import { S, save } from './store.js';

const GIRO = 7, TEMPO = 12000, ALCANCE = 78, QUADRO = 1000 / 30; // graus por segundo, ms por peça, até quantos graus de lado o nome continua valendo, intervalo do giro lento (30 quadros por segundo bastam e poupam bateria)
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let T = null, motor = null, montando = null, geracao = 0; export const obra = { n: 0 }; const geos = new Map(), GUARDA = 3; // peças prontas na memória: a da tela, a próxima e a anterior

// enquadramento, igual no 3D e na imagem de espera: pixels por milímetro e centro da peça na tela
let mg = {}; // margens que a tela pede no CSS: --v-topo e --v-base (em px)
function quadro(q, W, H) {
  const larga = W > 560, topo = mg.topo || (larga ? 64 : 66), base = mg.base || (larga ? 118 : 84), util = H - topo - base;
  const e = q.sangra ? Math.max(H / q.h, Math.min(W * .84 / (q.r * 2), H * 1.2 / q.h)) : Math.min(util * (larga ? .92 : 1) / q.h, W * .8 / (q.r * 2));
  return { e, x: W * .52, y: q.sangra ? H * (larga ? .5 : .56) : topo + util / 2 };
}
const DIST = q => 7 * Math.max(q.h / 2, q.r);

// um motor só, mesmo com dois pedidos ao mesmo tempo; entre as etapas pesadas a tela respira
export function monta() { if (motor) return Promise.resolve(motor); if (montando) return montando; const p = montando = constroi(); const fim = () => { if (montando === p) montando = null; }; p.then(fim, fim); return p; }
async function constroi() {
  const minha = geracao, segue = async () => { await respiro(); if (minha !== geracao) throw new Error('saiu'); }; T = await import('three'); await segue();
  const cv = document.createElement('canvas'), rd = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  const larga = () => { rd.dispose(); rd.forceContextLoss(); }; try {
  rd.outputColorSpace = T.SRGBColorSpace; rd.toneMapping = T.ACESFilmicToneMapping;
  const amb = new T.Scene(), cx = new T.BoxGeometry(1, 1, 1);
  amb.add(new T.Mesh(new T.BoxGeometry(10, 8, 10), new T.MeshBasicMaterial({ color: 0x55585e, side: T.BackSide })));
  for (const [i, x, y, z, a, b, c] of [[3.2, 0, 3.9, 0, 5, .1, 5], [2.6, -4.9, 1, 1, .1, 3, 4], [1.8, 4.9, 1.5, -1, .1, 2, 3], [2.2, 0, 1, 4.9, 4, 2, .1], [1.2, 0, 1, -4.9, 3, 2, .1]]) { const m = new T.Mesh(cx, new T.MeshBasicMaterial({ color: new T.Color(i, i, i) })); m.position.set(x, y, z); m.scale.set(a, b, c); amb.add(m); }
  await segue(); const pm = new T.PMREMGenerator(rd), cena = new T.Scene(); cena.environment = pm.fromScene(amb, .04).texture; pm.dispose();
  const cam = new T.PerspectiveCamera(20, 1, 10, 20000); cena.add(new T.HemisphereLight(0xffffff, 0x8a8478, .55));
  const luz = new T.DirectionalLight(0xfff6ec, 1.5); luz.position.set(.5, .8, .4); luz.target.position.set(0, 0, -1); cam.add(luz, luz.target); cena.add(cam);
  const contra = new T.DirectionalLight(0xe8f0ff, .45); contra.position.set(-900, 400, -1200); cena.add(contra);
  const mats = [['#ecdcc4', .72, .55], ['#e2cabf', .5, .85], ['#dc6a45', .5, .85]].map(([c, r, e]) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, envMapIntensity: e, side: T.DoubleSide }));
  const eixo = new T.Group(); cena.add(eixo); await segue();
  // o sistema pode tomar o contexto de volta (memória curta, app em segundo plano): o motor é desfeito e quem estava na tela é avisado
  cv.addEventListener('webglcontextlost', () => { if (!motor || motor.cv !== cv) return; const Q = [...motor.quedas]; descarta(); Q.forEach(f => f()); });
  return motor = { cv, rd, cena, cam, mats, eixo, nitidez: nitido, quedas: new Set() };
  } catch (e) { larga(); throw e; }
}
// há janela, busca ou folha por cima da tela: o giro para até ela sair
export const coberta = () => document.body.classList.contains('travado') || !!document.querySelector('.modal-bg,.busca:not([hidden])');
export function aoCobrir(f) { const o = new MutationObserver(f); o.observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true }); return () => o.disconnect(); }
// Aparelho sem força para o 3D: vale a mediana de cada janela, fora do começo da cena e sem modelo sendo aberto,
// para um engasgo passageiro não deixar parado um aparelho bom. mede() devolve 'nitidez', 'para' ou ''.
let nitido = 2, fraco = false; // o que se descobriu vale até fechar o app, mesmo que o motor seja refeito
export function folego() {
  let L = [], soma = 0, lentas = 0, desde = 0; const zera = t => { L = []; soma = lentas = 0; desde = t; };
  return { zera, mede(t, dt, M) {
    if (obra.n || t - desde < 1500) { L = []; soma = 0; return ''; } L.push(dt); soma += dt; if (L.length < 24 && (soma < 1200 || L.length < 5)) return ''; // 24 quadros, ou 1,2 s se nem isso o aparelho consegue
    const m = L.sort((a, b) => a - b)[L.length >> 1]; L = []; soma = 0; lentas = m > 42 ? lentas + 1 : 0; if (lentas < (fraco || m > 90 ? 1 : 2)) return '';
    if (M.nitidez > 1) { nitido = 1; zera(t - 1000); return 'nitidez'; } if (m > 55) { fraco = true; return 'para'; } return '';
  } };
}
// Malha enxuta: posições de 16 bits lidas direto pela placa (a escala vai na matriz) e normais de 8 bits; 12 bytes por vértice em vez de 28.
// P: xyz + peça por vértice; esc: mm por unidade; mn: canto. As cópias que ninguém mais lê saem da memória depois do envio.
const solta = function () { this.array = null; };
export function malha(T, P, N, idx, mat, esc, mn, guarda) {
  const g = new T.BufferGeometry(), b = new T.InterleavedBuffer(P, 4), n = new T.BufferAttribute(N, 4, true), ix = new T.BufferAttribute(idx, 1); n.onUpload(solta); if (!guarda) { b.onUpload(solta); ix.onUpload(solta); }
  g.setAttribute('position', new T.InterleavedBufferAttribute(b, 3, 0, true)); g.setAttribute('dados', new T.InterleavedBufferAttribute(b, 4, 0, false)); g.setAttribute('normal', n); g.setIndex(ix);
  g.boundingSphere = new T.Sphere(new T.Vector3(.5, .5, .5), 1); // o three calcularia varrendo todos os vértices
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.scale.setScalar(esc * 65535); m.position.set(...mn); return m;
}
// normais suaves (média pela área) a partir das posições inteiras, em fatias; S é o rascunho em float, reaproveitado
export async function normais(P, idx, pausa) {
  const nv = P.length / 4, S = new Float32Array(nv * 3), N = new Int8Array(nv * 4);
  for (let i = 0; i < idx.length;) {
    for (const f = Math.min(idx.length, i + 24576); i < f; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2], x = P[a * 4], y = P[a * 4 + 1], z = P[a * 4 + 2], ux = P[b * 4] - x, uy = P[b * 4 + 1] - y, uz = P[b * 4 + 2] - z, wx = P[c * 4] - x, wy = P[c * 4 + 1] - y, wz = P[c * 4 + 2] - z, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      S[a * 3] += nx; S[a * 3 + 1] += ny; S[a * 3 + 2] += nz; S[b * 3] += nx; S[b * 3 + 1] += ny; S[b * 3 + 2] += nz; S[c * 3] += nx; S[c * 3 + 1] += ny; S[c * 3 + 2] += nz;
    } await pausa();
  }
  for (let i = 0; i < nv; i++) { const x = S[i * 3], y = S[i * 3 + 1], z = S[i * 3 + 2], l = 127 / (Math.sqrt(x * x + y * y + z * z) || 1); N[i * 4] = Math.round(x * l); N[i * 4 + 1] = Math.round(y * l); N[i * 4 + 2] = Math.round(z * l); if (!(i & 16383)) await pausa(); }
  return N;
}
// prepara o programa de desenho sem travar a tela, uma vez por tipo de material
export async function compila(M, g, k = 'v') { const F = M.feitos ||= new Set(); if (F.has(k)) return; F.add(k); await Promise.race([M.rd.compileAsync(g, M.cam, M.cena).catch(() => { }), new Promise(ok => setTimeout(ok, 1500))]); }
// espera a placa de vídeo terminar o que recebeu, sem segurar a tela: a próxima chamada que precisa de resposta dela (mudar o tamanho do canvas, o primeiro desenho) não fica presa
export async function escoa(M) { const g = M.rd.getContext(), f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!f) return; g.flush(); for (let i = 0; i < 80 && !g.isContextLost(); i++) { await new Promise(ok => setTimeout(ok, 16)); const x = g.clientWaitSync(f, 0, 0); if (x !== g.TIMEOUT_EXPIRED) break; } g.deleteSync(f); }
// põe o estilo só quando muda
export const poeT = (e, v) => { if (e._t !== v) e.style.transform = e._t = v; };
export const poeH = (e, v) => { if (e._h !== v) e.style.height = (e._h = v) + 'px'; };
export const deTexto = async s => { const out = new Uint8Array(s.length * 3 / 4 + 3), pausa = fatias(); let n = 0; for (let i = 0; i < s.length; i += 131072) { const b = atob(s.slice(i, i + 131072)); for (let k = 0; k < b.length; k++) out[n++] = b.charCodeAt(k); await pausa(); } return out.buffer.slice(0, n); };
function descarta() {
  geracao++; montando = null; for (const p of geos.values()) p.then(joga, () => { }); geos.clear(); if (!motor) return; const m = motor; motor = null; m.morto = true;
  m.aoLiberar && m.aoLiberar(); m.mats.forEach(x => x.dispose()); m.cena.environment?.dispose(); m.rd.dispose(); m.cv.remove(); return m;
}
export const joga = g => g.traverse(m => m.geometry && m.geometry.dispose());
// devolve a memória da placa de vídeo (antes de abrir o Atlas, que é pesado)
export function libera() { const m = descarta(); m && m.rd.forceContextLoss(); }
async function geometria(id, src) {
  const tem = geos.get(id); if (tem) { geos.delete(id); geos.set(id, tem); return tem; }
  const minha = motor; if (!minha) throw new Error('saiu'); obra.n++;
  const p = (async () => {
    const buf = src.startsWith('atlas/') ? await baixaB64(src) : await deTexto(src), d = new DataView(buf), f = i => d.getFloat32(i * 4, true), pausa = fatias(), g = new T.Group(), ex = Math.max(f(3), f(4), f(5)), k = [0, 1, 2].map(i => f(3 + i) / ex); let p = 24;
    for (let c = 0; c < 3; c++) {
      const nv = d.getUint32(p, true), ni = d.getUint32(p + 4, true), w = d.getUint32(p + 8, true); p += 12; if (!nv) continue;
      const q = new Uint16Array(buf, p, nv * 3), P = new Uint16Array(nv * 4); for (let i = 0; i < nv; i++) for (let j = 0; j < 3; j++) P[i * 4 + j] = Math.round(q[i * 3 + j] * k[j]); p = (p + nv * 6 + 3) & ~3;
      const idx = w ? new Uint32Array(buf.slice(p, p + ni * 4)) : new Uint16Array(buf.slice(p, p + ni * 2)); p = (p + ni * (w ? 4 : 2) + 3) & ~3; await pausa();
      g.add(malha(T, P, await normais(P, idx, pausa), idx, minha.mats[c], ex / 65535, [f(0), f(1), f(2)]));
    }
    if (motor !== minha) throw new Error('saiu'); return g;
  })().finally(() => { obra.n--; }); geos.set(id, p); p.catch(() => { if (geos.get(id) === p) geos.delete(id); });
  if (geos.size > GUARDA) { const [k, v] = geos.entries().next().value; geos.delete(k); v.then(joga, () => { }); }
  return p;
}
function camera(q, W, H, zoom = 1) {
  motor.cq = null; const { cam } = motor, f = quadro(q, W, H), D = DIST(q); cam.aspect = W / H; cam.fov = 2 * Math.atan(H / 2 / (f.e * zoom) / D) * 180 / Math.PI; cam.near = D / 4; cam.far = D * 3;
  cam.position.set(0, D * Math.sin(.07), D * Math.cos(.07)); cam.lookAt(0, 0, 0); cam.setViewOffset(W, H, W / 2 - f.x, H / 2 - f.y, W, H); cam.updateProjectionMatrix();
}
function poe(q, g, giro) { const { eixo } = motor; if (eixo.children[0] !== g) { eixo.clear(); eixo.add(g); } g.position.set(-q.c[0], -q.c[1], -q.c[2]); eixo.rotation.y = -giro * Math.PI / 180; }

let guardada = null; // {id, giro} de quando a tela saiu
// antes: promessa a esperar para só então baixar o 3D (enquanto isso fica a imagem)
export async function vitrine(host, ordem, info, antes) {
  const V = (await load('data/figuras.json'))._vitrine; let ids = ordem.filter(i => V[i]); if (!ids.length || !host.isConnected) return Object.assign(() => { }, { ordena() { } });
  if (guardada && ids.includes(guardada.id)) { const k = ids.indexOf(guardada.id); ids = ids.slice(k).concat(ids.slice(0, k)); } else guardada = null;
  let n = 0, q = V[ids[0]], giro = guardada ? guardada.giro : q.y0 - ALCANCE * .45, vel = GIRO, t0 = 0, ant = 0, raf = 0, vivo = true, pronto = false, trocando = false, zoom = 1, dedo = null, solta = 0, larg = 0, W = 0, H = 0, tampa = false; const forca = folego();
  const rede = navigator.connection || {}; let poupa = !!rede.saveData || /2g/.test(rede.effectiveType || ''); // economia de dados: fica a imagem até o estudante pedir o giro
  let parado = calmo.matches || poupa || !!S.st.settings.vitrineParada; if (calmo.matches && !guardada) giro = q.y0;
  host.classList.add('vit'); host.innerHTML = `<div class="vu"><img class="esp" alt=""></div><div class="cvs"></div><i class="ln"></i><i class="ln v"></i><i class="pt"></i><a class="nm"></a><div class="vbt"><button data-v="pausa"></button><button data-v="prox" aria-label="Próxima peça">${ic('arrowr')}</button></div>`;
  const $ = s => host.querySelector(s), esp = $('.esp'), cvs = $('.cvs'), ln = $('.ln'), lv = $('.ln.v'), pt = $('.pt'), nm = $('.nm'), bp = $('[data-v=pausa]');
  const mede = () => { W = host.clientWidth; H = host.clientHeight; const c = getComputedStyle(host), n = k => parseFloat(c.getPropertyValue(k)) || 0; mg = { topo: n('--v-topo'), base: n('--v-base'), fio: n('--v-fio') }; }; mede(); // o tamanho só é lido quando muda
  const botao = () => { bp.innerHTML = ic(parado ? 'play' : 'pausa'); bp.setAttribute('aria-label', parado ? 'Girar as peças' : 'Parar o giro'); };
  const texto = () => { const x = info(q); nm.href = '#atlas-' + q.k; nm.innerHTML = `<b>${esc(q.n)}</b><span>${x}</span>`; larg = nm.firstChild.offsetWidth; const r = document.createRange(); r.selectNodeContents(nm.firstChild); larg = r.getBoundingClientRect().width; };
  // imagem de espera no mesmo lugar em que o 3D vai aparecer
  const ap = esp.cloneNode(); ap.className = 'esp apg'; const espera = () => { const f = quadro(q, W, H), k = f.e / q.e0; esp.src = q.img; esp.style.cssText = ap.style.cssText = `width:${q.iw * k}px;height:${q.ih * k}px;left:${f.x - q.iw * k / 2}px;top:${f.y - q.ih * k / 2}px`; };
  const rotulo = () => {
    const f = quadro(q, W, H), D = DIST(q), a = -giro * Math.PI / 180, dx = q.pt[0] - q.c[0], dy = q.pt[1] - q.c[1], dz = q.pt[2] - q.c[2], X = dx * Math.cos(a) + dz * Math.sin(a), Z = -dx * Math.sin(a) + dz * Math.cos(a);
    const s = Math.sin(.07), c = Math.cos(.07), Y2 = dy * c - Z * s, Z2 = dy * s + Z * c, p = f.e * zoom * D / (D - Z2), x = f.x + X * p, y = f.y - Y2 * p, pad = W < 560 ? 20 : 48, yb = H - (mg.fio || (W < 560 ? 40 : 62));
    const sob = x < pad + larg + 8; const g = Math.abs(((giro - q.y0) % 360 + 540) % 360 - 180); host.classList.toggle('semnome', trocando || g > ALCANCE);
    // o nome fica parado embaixo; a linha corre sob ele e sobe até a estrutura
    // a altura da linha só vai de pixel em pixel (a sobra some atrás do fio de baixo): mudar altura a cada quadro refaria o layout
    poeT(ln, `translate(${pad}px,${yb}px) scaleX(${Math.max(sob ? larg : 0, x - pad)})`); poeT(lv, `translate(${x}px,${y}px)`); poeH(lv, Math.max(0, Math.ceil((sob ? yb - (W < 560 ? 34 : 42) : yb) - y))); poeT(pt, `translate(${x}px,${y}px)`); poeT(nm, `translate(${pad}px,${yb - (W < 560 ? 29 : 37)}px)`);
  };
  const desenha = () => { if (!W || !H || !motor || !geo) return; const { rd, cena, cam } = motor, r = Math.min(devicePixelRatio || 1, motor.nitidez); tamanho(rd, W, H, r); camera(q, W, H, zoom); eixo(); rd.render(cena, cam); };
  let geo = null; const eixo = () => poe(q, geo, giro);
  const visivel = () => vivo && !document.hidden && !fora && !tampa && !!motor;
  let fora = false;
  const passo = t => {
    raf = 0; if (!visivel()) return;
    // girando sozinha, metade dos quadros basta; com o dedo, na troca de peça ou no embalo, todos
    const calma = !dedo && !trocando && zoom === 1 && Math.abs(vel) < GIRO * 1.5; if (calma && ant && t - ant < QUADRO - 4) return anda();
    const real = t - (ant || t), dt = Math.min(60, real); ant = t;
    // aparelho sem força para o 3D: baixa a nitidez e, se nem assim, fica parado
    if (real > 0 && !dedo) { const f = forca.mede(t, real, motor); if (f === 'nitidez') motor.nitidez = 1; else if (f) { parado = true; botao(); } }
    if (!dedo) { const alvo = parado ? 0 : GIRO; vel += (alvo - vel) * Math.min(1, dt / 420); giro += vel * dt / 1000; }
    if (zoom !== 1) { zoom += (1 - zoom) * Math.min(1, dt / 260); if (Math.abs(1 - zoom) < .0008) zoom = 1; }
    desenha(); rotulo();
    if (!parado && !dedo && !trocando && t - t0 > TEMPO && t - solta > 6000) return troca(1);
    if (!dedo && (!parado || Math.abs(vel) > .05) || zoom !== 1) anda(); // com o dedo parado na peça, quem pede quadro é o movimento
  };
  const anda = () => { if (!raf && pronto && visivel()) raf = requestAnimationFrame(passo); };
  // troca de peça: a que sai vira uma foto que some enquanto a nova chega girando um pouco mais depressa
  async function troca(d) {
    if (trocando || !pronto) return; trocando = true; rotulo(); const id = ids[(n + d + ids.length) % ids.length];
    let g; try { g = await geometria(id, (await load('atlas/vitrine.json'))[id].src); } catch { trocando = false; t0 = performance.now(); return anda(); }
    if (!vivo || !motor) return; desenha(); const f = retira(motor.cv); cvs.append(f);
    n = Math.max(0, ids.indexOf(id)); q = V[id]; geo = g; const seco = calmo.matches; giro = parado ? q.y0 : q.y0 - ALCANCE * .45 - 16; vel = parado ? 0 : GIRO * 5; zoom = seco ? 1 : .955; desenha();
    motor.cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: seco ? 160 : 700, easing: 'cubic-bezier(0,0,.3,1)' }); const an = f.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: seco ? 'none' : 'scale(1.03)' }], { duration: seco ? 160 : 700, easing: 'cubic-bezier(.4,.14,.3,1)', fill: 'forwards' }); an.onfinish = an.oncancel = f.some; setTimeout(f.some, 1600); forca.zera(performance.now());
    t0 = performance.now(); ant = 0; setTimeout(() => { trocando = false; if (!vivo) return; texto(); rotulo(); }, seco ? 0 : 420); anda(); adianta();
  }
  const adianta = () => (window.requestIdleCallback || (f => setTimeout(f, 800)))(async () => { if (vivo && motor && !document.hidden) try { const k = ids[(n + 1) % ids.length]; await geometria(k, (await load('atlas/vitrine.json'))[k].src); } catch { } });
  if (motor && guardada) esp.classList.add('some');
  botao(); texto(); espera(); rotulo(); if (poupa) host.classList.add('viva'); // mostra o botão de girar
  const ro = new ResizeObserver(() => { mede(); espera(); rotulo(); if (pronto) desenha(); }); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { fora = !e.isIntersecting; ant = 0; anda(); }); io.observe(host);
  const volta = () => { if (document.hidden) return; ant = 0; t0 = performance.now(); forca.zera(t0); if (pronto) desenha(); anda(); }; document.addEventListener('visibilitychange', volta);
  const descobre = aoCobrir(() => { const c = coberta(); if (c === tampa) return; tampa = c; if (!c) { ant = 0; t0 = performance.now(); forca.zera(t0); anda(); } }); tampa = coberta();
  host.querySelector('.vbt').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (!pronto) { poupa = false; parado = false; botao(); return comeca(); } if (b.dataset.v === 'prox') return troca(1); parado = !parado; S.st.settings.vitrineParada = parado; save(); botao(); t0 = performance.now(); anda(); };
  // arrastar gira a peça; na vertical o dedo continua rolando a página
  cvs.onpointerdown = e => { if (!pronto || e.button) return; dedo = { x: e.clientX, t: e.timeStamp }; cvs.setPointerCapture(e.pointerId); host.classList.add('pega'); anda(); };
  cvs.onpointermove = e => { if (!dedo) return; const dx = e.clientX - dedo.x, k = -dx * .45; giro += k; vel = vel * .6 + k / Math.max(8, e.timeStamp - dedo.t) * 1000 * .4; dedo = { x: e.clientX, t: e.timeStamp }; anda(); };
  cvs.onpointerup = cvs.onpointercancel = e => { if (!dedo) return; vel = e.timeStamp - dedo.t > 90 ? 0 : Math.max(-240, Math.min(240, vel)); dedo = null; solta = performance.now(); host.classList.remove('pega'); anda(); };
  // primeira visita da sessão: a peça chega apagada e o coral acende
  let aceso = null; if (host.closest('.abre') && !guardada && !calmo.matches) { ap.src = q.img; esp.before(ap); esp.style.visibility = 'hidden'; aceso = esp.decode().catch(() => { }).then(() => { esp.style.visibility = ''; return esp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 240, easing: 'cubic-bezier(0,0,.3,1)', fill: 'backwards' }).finished.catch(() => { }).then(() => ap.remove()); }); }
  let comecou = false, quedas = 0;
  // o sistema tomou o contexto WebGL: volta a imagem, e o 3D recomeça quando a tela estiver visível
  const caiu = () => { if (!vivo) return; pronto = comecou = trocando = false; geo = null; guardada = { id: ids[n], giro }; ids = ids.slice(n).concat(ids.slice(0, n)); n = 0; q = V[ids[0]]; texto(); espera(); rotulo(); esp.classList.remove('some'); if (++quedas > 2) return;
    const de = () => { if (document.hidden) return document.addEventListener('visibilitychange', de, { once: true }); setTimeout(() => vivo && comeca(), 400); }; de(); };
  const comeca = async () => {
    if (comecou) return; comecou = true;
    try {
      const M = await monta(), g = await geometria(ids[0], (await load('atlas/vitrine.json'))[ids[0]].src); if (vivo && !M.morto) { await escoa(M); if (vivo && !M.morto && W && H) tamanho(M.rd, W, H, Math.min(devicePixelRatio || 1, M.nitidez)); } if (vivo) await compila(M, g); if (vivo && !M.morto) await escoa(M); if (!vivo) return; if (M.morto) return caiu(); geo = g; M.quedas.add(caiu);
      cvs.append(motor.cv); motor.cv.setAttribute('aria-hidden', 'true'); pronto = true; const da = guardada; if (!da && !parado) giro = q.y0 - ALCANCE * .45; else if (!da) giro = q.y0;
      desenha(); rotulo(); if (!da) motor.cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calmo.matches ? 160 : 420 }); esp.classList.add('some'); t0 = performance.now(); forca.zera(t0); if (parado) vel = 0; host.classList.add('viva'); anda(); adianta();
    } catch (e) { if (e.message === 'saiu') return vivo && caiu(); console.warn('Vitrine sem 3D:', e.message); host.classList.add('so-img'); } // sem WebGL fica a imagem
  };
  if (motor) comeca(); else { // primeira vez: a imagem de espera já está na tela; o 3D entra quando o aparelho estiver livre
    const im = esp.complete ? null : new Promise(ok => { esp.onload = esp.onerror = ok; });
    Promise.all([im, antes, aceso]).then(() => { if (vivo && !poupa) (window.requestIdleCallback || setTimeout)(() => { if (vivo && !document.hidden) comeca(); else if (vivo) document.addEventListener('visibilitychange', () => vivo && comeca(), { once: true }); }, { timeout: 1500 }); });
  }
  // nova ordem das peças seguintes (a que está na tela continua)
  const ordena = o => { const cur = ids[n]; ids = [cur, ...o.filter(i => V[i] && i !== cur)]; n = 0; if (!trocando) { texto(); rotulo(); } };
  return Object.assign(() => { vivo = false; cancelAnimationFrame(raf); descobre(); motor && motor.quedas.delete(caiu); guardada = { id: ids[n], giro }; ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', volta); }, { ordena });
}
// o canvas só muda de tamanho quando precisa, e de uma vez
export function tamanho(rd, W, H, r) { const w = Math.floor(W * r), h = Math.floor(H * r), cv = rd.domElement; if (cv.width === w && cv.height === h) return; rd.setDrawingBufferSize(W, H, r); }
// foto do canvas, para esmaecer por cima da cena nova; some() devolve a memória dela na hora
export function retira(cv) { const f = document.createElement('canvas'); f.className = 'foto'; f.width = cv.width; f.height = cv.height; f.getContext('2d').drawImage(cv, 0, 0); f.some = () => { f.remove(); f.width = f.height = 0; }; return f; }
// usado por oficina/vitrine_img.py para gerar as imagens de espera
export async function retrato(id, W, H) {
  const q = (await load('data/figuras.json'))._vitrine[id]; await monta(); geo0 = await geometria(id, (await load('atlas/vitrine.json'))[id].src);
  const { rd, cv, cam, cena } = motor, D = DIST(q), e = H / (q.h * (q.sangra ? 1 : 1.12)); rd.setPixelRatio(1); rd.setSize(W, H, false); cam.clearViewOffset(); cam.aspect = W / H; cam.fov = 2 * Math.atan(H / 2 / e / D) * 180 / Math.PI; cam.near = D / 4; cam.far = D * 3; cam.position.set(0, D * Math.sin(.07), D * Math.cos(.07)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  poe(q, geo0, q.y0 - ALCANCE * .45); rd.render(cena, cam); return { url: cv.toDataURL('image/png'), e };
}
let geo0 = null;
