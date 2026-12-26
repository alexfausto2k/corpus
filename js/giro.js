// Peça 3D de Praticar: o corpo (ou o órgão) gira devagar, o que está em foco acende em coral e o nome aparece com a linha, como no Início.
// Usa o mesmo canvas da vitrine (um só contexto WebGL). Modelos em data/giro.json + atlas/giro (oficina/giro.py): cada peça tem identidade própria,
// e uma textura de estado (1 pixel por peça) diz o que está aceso ou escondido, sem trocar geometria.
//   const g = giro(host, { ao: grupo => … });  await g.mostra(cena) → false se não houver 3D (fica a imagem)
//   cena: { m: 'ms' | ['ms','tr'] | [] } · { o: 'cr' } · { f: 'cardiovascular' } · { r: 'm:deltoide' }
import { esc, ic, load, baixaB64, fatias } from './core.js';
import { S, save } from './store.js';
import { monta, deTexto } from './vitrine.js';

const GIRO = 7, NOME = 5600, LARGO = 74, QUADRO = 1000 / 30; // graus por segundo, ms por nome, até quantos graus de lado o nome vale, intervalo do giro lento
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let T = null; const suave = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;

// enquadramento por região: [y de baixo, y de cima, meia largura], em mm
const CORPO = { '': [-5, 1642, 400], ms: [790, 1642, 370], mi: [-5, 960, 240], tr: [760, 1560, 300], cb: [1395, 1645, 118], pc: [1290, 1600, 150], cr: [1410, 1645, 108] };
const CORACAO = ['coracao', 'aorta', 'arterias-coronarias', 'veia-cava-superior', 'veias-cardiacas'], VENTRE = ['esofago', 'estomago', 'figado', 'duodeno', 'pancreas', 'colo', 'vesicula-biliar', 'baco'], RINS = ['rim', 'ureter', 'bexiga', 'aorta', 'iliaca-comum', 'arteria-renal', 'veia-cava-inferior', 'veia-renal', 'suprarrenal'], AR = ['traqueia', 'bronquios', 'pulmao', 'cartilagem-tireoidea'], TRONCO = ['bulbo', 'ponte', 'mesencefalo', 'cerebelo'];
// órgãos: modelo, o que aparece, o que acende, faixa de altura opcional
const ORG = {
  cardiovascular: ['v', CORACAO, 'arterias-coronarias', [1130, 1300]], respiratorio: ['v', AR, 'traqueia'], digestorio: ['v', VENTRE, 'estomago', [945, 1290]], urinario: ['v', RINS, 'rim', [930, 1200]], endocrino: ['v', RINS, 'suprarrenal', [1020, 1200]], linfatico: ['v', ['estomago', 'baco', 'pancreas', 'duodeno'], 'baco'],
  'genital-masc': ['v', ['prostata', 'bexiga', 'glandula-seminal', 'ducto-deferente', 'testiculo', 'epididimo', 'penis', 'uretra'], 'prostata'], nervoso: ['n', TRONCO, 'cerebelo'], neuroanatomia: ['n', null, 'giro-pre-central'], sentidos: ['o', null, 'bulbo-do-olho', 'cr'], 'genital-fem': ['o', null, 'osso-do-quadril', [700, 1130]], topografica: ['m', null, 'esternocleidomastoideo', 'pc'], geral: ['o', null, 'esterno', 'tr'], articular: ['o', null, 'patela', [250, 650]], seccional: ['o', null, 'disco-intervertebral', 'tr']
};
const FICHA = { 'vi:coronaria-direita': 'cardiovascular', 'vi:aorta-ascendente-arco': ['v', CORACAO, 'aorta', [1130, 1330]], 'vi:figado': ['v', VENTRE, 'figado', [945, 1290]], 'vi:pulmao-direito': ['v', AR, 'pulmao'], 'vi:estomago': 'digestorio', 'vi:traqueia': ['v', ['traqueia', 'bronquios'], 'traqueia'], 'n:cerebelo': 'nervoso', 'n:ponte': ['n', TRONCO.slice(0, 3), 'ponte'], 'n:bulbo': ['n', TRONCO.slice(0, 3), 'bulbo'] };
const comeca = (g, L) => L.some(q => g === q || g.startsWith(q + '-'));

// o giro é em torno do meio da região (a cabeça fica à frente do eixo do corpo)
const eixoDe = (q, P, luz) => { const C = P.filter((x, i) => luz[i]).map(x => x.cx); return [...q, C.length ? (Math.min(...C.map(c => c[2])) + Math.max(...C.map(c => c[5]))) / 2 : 90]; };
const GRUPO = .58; // num grupo aceso, a estrutura do nome fica em coral cheio e as outras mais claras

// cena → { id do modelo, acesas, visíveis, enquadramento, candidatas a nome }
function resolve(s, D) {
  if (s.m !== undefined || s.o !== undefined) {
    const id = s.m !== undefined ? 'm' : 'o', L = [s[id]].flat().filter(Boolean), P = D[id].p, luz = P.map(x => L.length > 0 && !x.oc && (id === 'o' || !x.o) && comeca(x.g, L)); const reg = L.length === 1 ? L[0] : L.length && L.every(x => x === 'cb' || x === 'pc') ? 'cb' : '';
    return { id, luz, some: P.map(x => !!x.oc), q: eixoDe(CORPO[reg] || CORPO[''], P, luz), so: !L.length, chave: id + L.join('+') };
  }
  let F = s.f ? ORG[s.f] : FICHA[s.r]; if (typeof F === 'string') F = ORG[F];
  if (!F && s.r) { const k = s.r.slice(2), i = ['m', 'o'].find(i => i === s.r[0] && D[i].p.some(x => x.k === k)) || (D.o.p.some(x => x.k === k) ? 'o' : ''); F = i && [i, null, k, 'eu']; }
  if (!F) return null; const [id, ve, k, alt] = F, P = D[id].p, luz = P.map(x => x.k === k); if (!luz.includes(true)) return null;
  const some = P.map(x => ve ? !ve.includes(x.k) : !!x.oc && x.k !== k); let q;
  const caixa = f => { const C = P.filter(f).map(x => x.cx); return [0, 1, 2, 3, 4, 5].map(i => (i < 3 ? Math.min : Math.max)(...C.map(c => c[i]))); };
  if (typeof alt === 'string' && CORPO[alt]) q = eixoDe(CORPO[alt], P, luz);
  else { const c = caixa(alt === 'eu' ? x => x.k === k && x.l !== 'E' : (x, i) => !some[i]), B = alt === 'eu' ? null : Array.isArray(alt) ? alt : [c[1], c[4]], cx = (c[0] + c[3]) / 2, cz = (c[2] + c[5]) / 2;
    if (B) q = [B[0], B[1], Math.max(c[3] - c[0], c[5] - c[2]) / 2, id === 'n' || id === 'v' ? cz : 90]; else { const h = Math.max(260, (c[4] - c[1]) * 1.9), y = (c[1] + c[4]) / 2; q = [Math.max(-5, y - h / 2), Math.min(1645, y + h / 2), Math.min(330, Math.max(170, Math.hypot(cx, cz - 90) + 60)), 90]; } }
  return { id, luz, some, q, chave: id + k + (s.f || s.r) };
}

async function modelo(M, D, id) {
  const C = M.giros ||= {}; if (C[id]) return C[id];
  M.aoLiberar = () => { for (const k in C) Promise.resolve(C[k]).then(x => { x.g.traverse(m => m.geometry && m.geometry.dispose()); x.mat.dispose(); x.est.dispose(); }).catch(() => { }); };
  return C[id] = (async () => {
    const { src, p: P } = D[id], buf = src.startsWith('atlas/') ? await baixaB64(src) : await deTexto(src), d = new DataView(buf), f = i => d.getFloat32(i * 4, true), pausa = fatias(), n = P.length;
    const dados = new Uint8Array(n * 4); P.forEach((x, i) => { dados[i * 4 + 1] = 255; dados[i * 4 + 2] = x.o ? 255 : 0; dados[i * 4 + 3] = 255; });
    const est = new T.DataTexture(dados, n, 1); est.minFilter = est.magFilter = T.NearestFilter; est.needsUpdate = true;
    const mat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .55, metalness: 0, envMapIntensity: .8, side: T.DoubleSide }), cor = c => ({ value: new T.Color(c) });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { est: { value: est }, qt: { value: n }, cO: cor('#ecdcc4'), cG: cor('#e2cabf'), cC: cor('#dc6a45') });
      s.vertexShader = 'attribute float peca; uniform sampler2D est; uniform float qt; varying vec4 vE;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vE = texture2D(est, vec2((peca + .5) / qt, .5)); if (vE.g > .5) gl_Position = vec4(2., 2., 2., 1.);');
      s.fragmentShader = 'uniform vec3 cO, cG, cC; varying vec4 vE;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(mix(cG, cO, vE.b), cC, vE.r);');
    };
    const tv = P.reduce((a, x) => a + x.v, 0), qv = new Uint16Array(buf, 24, tv * 3), g = new T.Group(); let v0 = 0, i0 = 24 + tv * 6;
    // junta as peças em malhas de até 65 mil vértices: poucas chamadas de desenho e índices curtos
    for (let a = 0; a < n;) {
      let b = a, nv = 0, nt = 0; while (b < n && nv + P[b].v < 65536) { nv += P[b].v; nt += P[b].t; b++; }
      const pos = new Float32Array(nv * 3), id = new Float32Array(nv), idx = new Uint16Array(nt * 3), nor = new Float32Array(nv * 3); let v = 0, t = 0;
      for (let k = a; k < b; k++) {
        const x = P[k], I = new Uint16Array(buf, i0, x.t * 3); for (let i = 0; i < x.v * 3; i++) pos[v * 3 + i] = f(i % 3) + qv[v0 * 3 + i] / 65535 * f(3 + i % 3); id.fill(k, v, v + x.v);
        for (let i = 0; i < I.length; i += 3) { const A = (I[i] + v) * 3, B = (I[i + 1] + v) * 3, C = (I[i + 2] + v) * 3; idx[t] = I[i] + v; idx[t + 1] = I[i + 1] + v; idx[t + 2] = I[i + 2] + v; t += 3;
          const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], wx = pos[C] - pos[A], wy = pos[C + 1] - pos[A + 1], wz = pos[C + 2] - pos[A + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const q of [A, B, C]) { nor[q] += nx; nor[q + 1] += ny; nor[q + 2] += nz; } }
        v += x.v; v0 += x.v; i0 += x.t * 6; if (!(k & 7)) await pausa();
      }
      for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('peca', new T.BufferAttribute(id, 1)); geo.setIndex(new T.BufferAttribute(idx, 1)); const me = new T.Mesh(geo, mat); me.frustumCulled = false; g.add(me); a = b; await pausa();
    }
    return { id, g, mat, est, dados, P, alvo: new Float32Array(n), cur: new Float32Array(n) };
  })().catch(e => { delete C[id]; throw e; });
}

export function giro(host, { ao = null, botao = true } = {}) {
  let vivo = true, M = null, D = null, mo = null, cena = null, vez = 0, raf = 0, ant = 0, giroA = -18, vel = 0, dedo = null, solta = 0, fora = false, lento = 0, quadros = 0, Q = null, voo = null, nome = null, tNome = 0, larg = 0, vistos = [], usado = false;
  let parado = calmo.matches || !!S.st.settings.vitrineParada; const rede = navigator.connection || {}, poupa = !!rede.saveData || /2g/.test(rede.effectiveType || '');
  const el = document.createElement('div'); el.className = 'g3 peca vit semnome'; el.innerHTML = `<div class="cvs"></div><i class="ln"></i><i class="ln v"></i><i class="pt"></i><a class="nm"></a>${botao ? '<div class="vbt"><button data-v="pausa"></button></div>' : ''}`; host.append(el);
  const $ = s => el.querySelector(s), cvs = $('.cvs'), ln = $('.ln'), lv = $('.ln.v'), pt = $('.pt'), nm = $('.nm'), bp = $('[data-v]');
  const pinta = () => { if (!bp) return; bp.innerHTML = ic(parado ? 'play' : 'pausa'); bp.setAttribute('aria-label', parado ? 'Girar a peça' : 'Parar o giro'); }; pinta();
  if (bp) bp.onclick = () => { parado = !parado; S.st.settings.vitrineParada = parado; save(); pinta(); tNome = performance.now(); anda(); };
  const tela = () => [el.clientWidth, el.clientHeight];
  // câmera: px por mm e centro, a partir da caixa [baixo, cima, meia largura, centro z]
  const camera = () => {
    const [W, H] = tela(), peq = H < 420, topo = peq ? 14 : 84, base = peq ? 46 : 112, h = Q[1] - Q[0], e = Math.min((H - topo - base) / h, W * .92 / (Q[2] * 2)), Dm = 7 * Math.max(h / 2, Q[2]), x = W / 2, y = topo + (H - topo - base) / 2, { cam } = M;
    cam.aspect = W / H; cam.fov = 2 * Math.atan(H / 2 / e / Dm) * 180 / Math.PI; cam.near = Math.max(20, Dm - 900); cam.far = Dm + 900; cam.position.set(0, Dm * Math.sin(.07), Dm * Math.cos(.07)); cam.lookAt(0, 0, 0); cam.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H); cam.updateProjectionMatrix(); return { W, H, e, Dm, x, y };
  };
  const poe = () => { const { eixo } = M; if (eixo.children[0] !== mo.g) { eixo.clear(); eixo.add(mo.g); } mo.g.position.set(0, -(Q[0] + Q[1]) / 2, -Q[3]); eixo.rotation.y = -giroA * Math.PI / 180; eixo.updateMatrixWorld(true); };
  const dono = () => M && cvs.contains(M.cv);
  const desenha = () => { const [W, H] = tela(); if (!W || !H || !dono() || !mo) return null; const { rd, cv, cena: ce, cam } = M, r = Math.min(devicePixelRatio || 1, M.nitidez); if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { rd.setPixelRatio(r); rd.setSize(W, H, false); } const f = camera(); poe(); rd.render(ce, cam); return f; };
  const dif = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  const rotulo = f => {
    if (!nome || !f) { el.classList.add('semnome'); return; } const { W, H, e, Dm } = f, a = -giroA * Math.PI / 180, dx = nome.pt[0], dy = nome.pt[1] - (Q[0] + Q[1]) / 2, dz = nome.pt[2] - Q[3], X = dx * Math.cos(a) + dz * Math.sin(a), Z = -dx * Math.sin(a) + dz * Math.cos(a), s = Math.sin(.07), c = Math.cos(.07), p = e * Dm / (Dm - (dy * s + Z * c)), x = f.x + X * p, y = f.y - (dy * c - Z * s) * p;
    const peq = W < 560, pad = peq ? 20 : 40, yb = H - (peq ? 36 : 58), sob = x < pad + larg + 8; el.classList.toggle('semnome', !!voo || dif(giroA, nome.y0) > LARGO + 12 || y > yb - 4 || y < 6 || x < 4 || x > W - 4);
    ln.style.transform = `translate(${pad}px,${yb}px) scaleX(${Math.max(sob ? larg : 0, x - pad)})`; lv.style.transform = `translate(${x}px,${y}px)`; lv.style.height = Math.max(0, (sob ? yb - (peq ? 34 : 42) : yb) - y) + 'px'; pt.style.transform = `translate(${x}px,${y}px)`; nm.style.transform = `translate(${pad}px,${yb - (peq ? 29 : 37)}px)`;
  };
  // próximo nome: entre as peças acesas viradas para quem olha, uma que ainda não apareceu; sem nada aceso, a própria peça nomeada acende
  const proximo = () => {
    if (!cena || voo) return; const y = (Q[0] + Q[1]) / 2, m = (Q[1] - Q[0]) / 2, L = mo.P.map((x, i) => ({ x, i })).filter(({ x, i }) => (cena.so ? !x.o === (mo.id === 'm') : cena.luz[i]) && !cena.some[i] && Math.abs(x.pt[1] - y) < m * .96 && x.a > (cena.so ? 60 : 8)); if (!L.length) return;
    const adiante = giroA + (parado ? 0 : GIRO * NOME / 2000), perto = L.filter(({ x }) => dif(adiante, x.y0) < 46), B = perto.length ? perto : L, livres = B.filter(({ x }) => !vistos.includes(x.k)), C = livres.length ? livres : B; C.sort((a, b) => b.x.a - a.x.a);
    const esc1 = C[Math.floor(Math.random() * Math.min(C.length, 5))]; vistos.push(esc1.x.k); if (vistos.length > Math.min(14, new Set(L.map(l => l.x.k)).size - 1)) vistos.shift(); tNome = performance.now(); if (nome === esc1.x) return;
    const poeNome = () => { if (!vivo || !cena) return; nome = esc1.x; mo.P.forEach((p, i) => mo.alvo[i] = p.k === nome.k && (cena.so ? !cena.some[i] : cena.luz[i]) ? 1 : cena.luz[i] ? GRUPO : 0); nm.href = '#atlas-' + nome.k; nm.innerHTML = `<b>${esc(nome.n)}</b><span>Ver no Atlas</span>`; const r = document.createRange(); r.selectNodeContents(nm.firstChild); larg = r.getBoundingClientRect().width; anda(); };
    if (nome) { nome = null; el.classList.add('semnome'); setTimeout(poeNome, 260); } else poeNome();
  };
  const visivel = () => vivo && usado && !document.hidden && !fora && dono();
  const passo = t => {
    raf = 0; if (!visivel()) return; let luz = false; const calma = !dedo && !voo && Math.abs(vel) < GIRO * 1.5; for (let i = 0; i < mo.cur.length; i++) if (mo.cur[i] !== mo.alvo[i]) { luz = true; break; }
    if (calma && !luz && ant && t - ant < QUADRO - 4) return anda(); const dt = Math.min(60, t - (ant || t)); ant = t;
    if (dt > 0 && !dedo) { lento += dt; if (++quadros === 24) { const m = lento / quadros; if (m > 42 && M.nitidez > 1) M.nitidez = 1; else if (m > 55 && !parado) { parado = true; pinta(); } lento = quadros = 0; } }
    if (luz) { const k = 1 - Math.exp(-dt / 110); for (let i = 0; i < mo.cur.length; i++) { const a = mo.alvo[i]; let c = mo.cur[i]; if (c === a) continue; c += (a - c) * k; if (Math.abs(a - c) < .01) c = a; mo.cur[i] = c; mo.dados[i * 4] = Math.round(c * 255); } mo.est.needsUpdate = true; }
    if (voo) { const u = Math.min(1, (t - voo.t) / voo.d), k = suave(u); Q = voo.a.map((x, i) => x + (voo.b[i] - x) * k); giroA = voo.g + (voo.h - voo.g) * k; if (u === 1) { voo = null; vel = parado ? 0 : GIRO; proximo(); } }
    else if (!dedo) { vel += ((parado ? 0 : GIRO) - vel) * Math.min(1, dt / 420); giroA += vel * dt / 1000; }
    rotulo(desenha());
    if (!voo && !dedo && t - solta > 900 && (t - tNome > NOME && !parado || nome && dif(giroA, nome.y0) > LARGO)) proximo();
    if (!parado || dedo || voo || luz || Math.abs(vel) > .05) anda();
  };
  function anda() { if (!raf && visivel()) raf = requestAnimationFrame(passo); }
  // foto do que está na tela, que some enquanto o modelo novo chega
  const foto = () => { const f = document.createElement('canvas'); f.className = 'foto'; f.width = M.cv.width; f.height = M.cv.height; f.getContext('2d').drawImage(M.cv, 0, 0); cvs.append(f); const a = f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calmo.matches ? 160 : 460, easing: 'cubic-bezier(.4,.14,.3,1)', fill: 'forwards' }); a.onfinish = a.oncancel = () => f.remove(); setTimeout(() => f.remove(), 1400); };
  async function mostra(s) {
    const my = ++vez; if (poupa) return false;
    try {
      D ||= await load('data/giro.json'); const c = resolve(s, D); if (!c) return false; if (!T) T = await import('three');
      M = await monta(); const novo = await modelo(M, D, c.id); if (my !== vez || !vivo) return true; if (cena && c.chave === cena.chave && usado) return true;
      const troca = mo !== novo, estava = usado && dono(); if (troca && estava) { desenha(); foto(); }
      if (!dono()) { cvs.prepend(M.cv); M.cv.setAttribute('aria-hidden', 'true'); }
      const b = [...c.q]; if (b.length < 4) b.push(0); mo = novo; cena = c; nome = null; vistos = []; usado = true; el.classList.add('on', 'viva'); host.classList.add('com3d'); el.classList.add('semnome');
      // de que lado a região aparece melhor: a direção média das peças acesas, pelo caminho mais curto; metade do que o giro ainda vai andar fica para trás
      let sx = 0, sz = 0; mo.P.forEach((x, i) => { mo.alvo[i] = c.luz[i] ? GRUPO : 0; if (c.luz[i] && !(x.l === 'E')) { sx += Math.sin(x.y0 * Math.PI / 180) * x.a; sz += Math.cos(x.y0 * Math.PI / 180) * x.a; } mo.dados[i * 4 + 1] = c.some[i] ? 255 : 0; if (troca || !estava) mo.cur[i] = 0, mo.dados[i * 4] = 0; }); mo.est.needsUpdate = true;
      const melhor = Math.hypot(sx, sz) > 1 ? Math.atan2(sx, sz) * 180 / Math.PI : 0, corpo = c.id === 'm' || c.id === 'o', alvo = (corpo && /^[mo](ms|mi|tr|cb|pc|cr)?(\+|$)/.test(c.chave) ? -20 : Math.max(-150, Math.min(150, melhor))) - (parado ? 0 : 16);
      if (!troca && estava && !calmo.matches) { let h = giroA + ((alvo - giroA) % 360 + 540) % 360 - 180; if (corpo && dif(giroA, alvo) < 60) h = giroA + 10; voo = { t: performance.now(), d: 900, a: Q, b, g: giroA, h }; }
      else { Q = b; giroA = alvo; vel = parado ? 0 : GIRO; voo = null; if (calmo.matches) mo.cur.set(mo.alvo), mo.alvo.forEach((a, i) => mo.dados[i * 4] = a * 255); }
      ant = 0; const f = desenha(); if (troca || !estava) M.cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calmo.matches ? 160 : 460, easing: 'cubic-bezier(0,0,.3,1)' }); if (!voo) proximo(); rotulo(f); anda(); return true;
    } catch (e) { console.warn('Praticar sem 3D:', e.message); if (my === vez) { usado = false; el.classList.remove('on'); host.classList.remove('com3d'); } return false; }
  }
  const some = () => { vez++; usado = false; cena = null; el.classList.remove('on'); host.classList.remove('com3d'); };
  // em que peça a pessoa tocou
  let raio = null; const acha = ev => { if (!usado || !dono() || !mo) return null; const r = el.getBoundingClientRect(); raio ||= new T.Raycaster(); camera(); poe(); const { cam } = M; cam.updateMatrixWorld(true); raio.setFromCamera(new T.Vector2((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2), cam); for (const h of raio.intersectObject(mo.g, true)) { const i = h.object.geometry.attributes.peca.getX(h.face.a); if (!cena.some[i]) return mo.P[i]; } return null; };
  let ini = null; cvs.onpointerdown = e => { if (!usado || e.button) return; ini = { x: e.clientX, y: e.clientY, t: e.timeStamp, a: 0 }; dedo = { x: e.clientX, t: e.timeStamp }; cvs.setPointerCapture(e.pointerId); el.classList.add('pega'); if (voo) { voo = null; } anda(); };
  cvs.onpointermove = e => { if (!dedo) return; const dx = e.clientX - dedo.x, k = -dx * .45; ini.a += Math.abs(dx); giroA += k; vel = vel * .6 + k / Math.max(8, e.timeStamp - dedo.t) * 1000 * .4; dedo = { x: e.clientX, t: e.timeStamp }; anda(); };
  const larga = e => { if (!dedo) return; dedo = null; vel = Math.max(-240, Math.min(240, vel)); solta = performance.now(); el.classList.remove('pega'); if (e.type === 'pointerup' && ao && ini.a < 7 && Math.abs(e.clientY - ini.y) < 8 && e.timeStamp - ini.t < 500) { const p = acha(e); if (p && p.g) ao(p.g, mo.id); } if (!voo && !nome) proximo(); anda(); };
  cvs.onpointerup = cvs.onpointercancel = larga;
  const ro = new ResizeObserver(() => { if (usado && Q) { rotulo(desenha()); anda(); } }); ro.observe(el); const io = new IntersectionObserver(([e]) => { fora = !e.isIntersecting; ant = 0; anda(); }); io.observe(el); const volta = () => { ant = 0; anda(); }; document.addEventListener('visibilitychange', volta);
  return { mostra, some, solta() { vivo = false; vez++; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', volta); } };
}
