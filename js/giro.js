// Peça 3D de Praticar: o corpo (ou o órgão) gira devagar, o que está em foco acende em coral e o nome aparece com a linha, como no Início.
// Usa o mesmo canvas da vitrine (um só contexto WebGL). Modelos em data/giro.json + atlas/giro (oficina/giro.py): cada peça tem identidade própria,
// e uma textura de estado (1 pixel por peça) diz o que está aceso ou escondido, sem trocar geometria.
//   const g = giro(host, { ao: grupo => … });  await g.mostra(cena) → false se não houver 3D (fica a imagem)
//   cena: { m: 'ms' | ['ms','tr'] | [] } · { o: 'cr' } · { f: 'cardiovascular' } · { r: 'm:deltoide' }
import { esc, ic, load, baixaB64, fatias } from './core.js';
import { S, save } from './store.js';
import { monta, deTexto, obra, folego, coberta, aoCobrir, malha, normais, compila, joga, poeT, poeH, tamanho, retira } from './vitrine.js';

const GIRO = 7, NOME = 5600, LARGO = 74, QUADRO = 1000 / 30; // graus por segundo, ms por nome, até quantos graus de lado o nome vale, intervalo do giro lento
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let T = null, D = null; const suave = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;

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

// modelos prontos: em Praticar cabem os quatro (uns 10 MB no total, contando a placa de vídeo); um minuto depois de sair fica só o último
const MOD = new Map(); let telas = 0, tSai = 0; const DEPOIS = { m: 'o', o: 'n', n: 'v', v: 'm' };
const solta1 = p => p.then(x => { joga(x.g); x.est.dispose(); }, () => { }), limpa = () => { MOD.forEach(solta1); MOD.clear(); };
function modelo(id) {
  const tem = MOD.get(id); if (tem) { MOD.delete(id); MOD.set(id, tem); return tem; }
  obra.n++; const p = abre(id).finally(() => { obra.n--; }); MOD.set(id, p); p.then(() => { p.ok = true; }, () => { if (MOD.get(id) === p) MOD.delete(id); });
  return p;
}
const enxuga = () => { if (!telas) for (const [k, p] of [...MOD].slice(0, -1)) { MOD.delete(k); solta1(p); } };
// lê o arquivo de empacota() (oficina/giro.py) direto para os vetores que vão à placa, em malhas de até 65 mil vértices
async function abre(id) {
  const { src, tam, p: P } = D[id], [buf, three] = await Promise.all([src.startsWith('atlas/') ? baixaB64(src, tam) : deTexto(src), import('three')]); T = three;
  const u = new Uint8Array(buf), d = new DataView(buf), pausa = fatias(), n = P.length, dados = new Uint8Array(n * 4), g = new T.Group(), mn = [0, 4, 8].map(i => d.getFloat32(i, true)), esc1 = d.getFloat32(12, true) / 65534, tv = P.reduce((a, x) => a + x.v, 0), tt = P.reduce((a, x) => a + x.t, 0), partes = [];
  P.forEach((x, i) => { dados[i * 4 + 1] = 255; dados[i * 4 + 2] = x.o ? 255 : 0; dados[i * 4 + 3] = 255; });
  let o = 16, c = 16 + tv * 6, longe = c + tt * 3, x = 0, y = 0, z = 0; const A = tv * 3;
  for (let a = 0; a < n;) {
    let b = a, nv = 0, nt = 0; const ini = []; while (b < n && nv + P[b].v < 65536) { ini.push(nt); nv += P[b].v; nt += P[b].t; b++; } ini.push(nt);
    const V = new Uint16Array(nv * 4), I = new Uint16Array(nt * 3); let v = 0, t = 0;
    for (let k = a; k < b; k++) {
      const fv = v + P[k].v, ft = t + P[k].t * 3; let h = v;
      for (let i = v; i < fv; i++, o++) { const e = u[o] | u[o + A] << 8, f = u[o + tv] | u[o + tv + A] << 8, j = u[o + tv * 2] | u[o + tv * 2 + A] << 8; x += e >> 1 ^ -(e & 1); y += f >> 1 ^ -(f & 1); z += j >> 1 ^ -(j & 1); V[i * 4] = x << 1; V[i * 4 + 1] = y << 1; V[i * 4 + 2] = z << 1; V[i * 4 + 3] = k; }
      for (; t < ft; t++) { let q = u[c++]; if (q === 255) { q = u[longe] | u[longe + 1] << 8; longe += 2; } I[t] = h - q; if (!q) h++; }
      v = fv; if (!(k & 7)) await pausa();
    }
    const me = malha(T, V, await normais(V, I, pausa), I, null, esc1, mn, id === 'm' || id === 'o'); g.add(me); partes.push({ me, a, b, ini, V: id === 'm' || id === 'o' ? V : null, I }); if (!partes.at(-1).V) partes.at(-1).I = null; a = b; await pausa();
  }
  const est = new T.DataTexture(dados, n, 1); est.minFilter = est.magFilter = T.NearestFilter; est.needsUpdate = true;
  return { id, g, est, dados, P, partes, mn, esc1, alvo: new Float32Array(n), cur: new Float32Array(n) };
}
// um material só para todos os modelos: trocar de modelo muda a textura de estado, não o programa de desenho
function tinta(M) {
  if (M.tinta) return M.tinta; const cor = c => ({ value: new T.Color(c) }), u = { est: { value: null }, qt: { value: 1 }, cO: cor('#ecdcc4'), cG: cor('#e2cabf'), cC: cor('#dc6a45') }, mat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .55, metalness: 0, envMapIntensity: .8, side: T.DoubleSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec4 dados; uniform sampler2D est; uniform float qt; varying vec4 vE;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vE = texture2D(est, vec2((dados.w + .5) / qt, .5)); if (vE.g > .5) gl_Position = vec4(2., 2., 2., 1.);');
    s.fragmentShader = 'uniform vec3 cO, cG, cC; varying vec4 vE;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(mix(cG, cO, vE.b), cC, vE.r);');
  };
  M.aoLiberar = () => { limpa(); mat.dispose(); }; return M.tinta = { mat, u };
}
let quedas = 0; // contextos WebGL perdidos nesta sessão: depois de alguns, ficam as imagens
const rede = navigator.connection || {}, poupa = !!rede.saveData || /2g/.test(rede.effectiveType || '');
// baixar antes da hora: só com rede farta (a mesma regra de js/offline.js) ou se o arquivo já está guardado no aparelho
const farta = () => rede.type ? /wifi|ethernet/.test(rede.type) : matchMedia('(hover:hover) and (pointer:fine)').matches;
const guardado = async u => { try { return !!await caches.match(new URL(u, document.baseURI), { ignoreSearch: true }); } catch { return false; } };

export function giro(host, { ao = null, botao = true, aoCair = null } = {}) {
  telas++; clearTimeout(tSai); let vivo = true, M = null, mo = null, cena = null, vez = 0, raf = 0, ant = 0, giroA = -18, vel = 0, dedo = null, solta = 0, fora = false, tampa = false, W = 0, H = 0, cam0 = null, mudou = false, tAd = 0, Q = null, voo = null, nome = null, tNome = 0, larg = 0, vistos = [], usado = false;
  let parado = calmo.matches || !!S.st.settings.vitrineParada; const forca = folego();
  const el = document.createElement('div'); el.className = 'g3 peca vit semnome'; el.innerHTML = `<div class="cvs"></div><i class="ln"></i><i class="ln v"></i><i class="pt"></i><a class="nm"></a>${botao ? '<div class="vbt"><button data-v="pausa"></button></div>' : ''}`; host.append(el);
  const $ = s => el.querySelector(s), cvs = $('.cvs'), ln = $('.ln'), lv = $('.ln.v'), pt = $('.pt'), nm = $('.nm'), bp = $('[data-v]');
  const pinta = () => { if (!bp) return; bp.innerHTML = ic(parado ? 'play' : 'pausa'); bp.setAttribute('aria-label', parado ? 'Girar a peça' : 'Parar o giro'); }; pinta();
  if (bp) bp.onclick = () => { parado = !parado; S.st.settings.vitrineParada = parado; save(); pinta(); tNome = performance.now(); anda(); };
  const mede = () => { W = el.clientWidth; H = el.clientHeight; }; mede(); // o tamanho só é lido quando muda
  // câmera: px por mm e centro, a partir da caixa [baixo, cima, meia largura, centro z]
  const camera = () => {
    if (cam0 && M.cq === cam0 && cam0.Q === Q && cam0.W === W && cam0.H === H) return cam0;
    const peq = H < 420, topo = peq ? 14 : 84, base = peq ? 46 : 112, h = Q[1] - Q[0], e = Math.min((H - topo - base) / h, W * .92 / (Q[2] * 2)), Dm = 7 * Math.max(h / 2, Q[2]), x = W / 2, y = topo + (H - topo - base) / 2, { cam } = M;
    cam.aspect = W / H; cam.fov = 2 * Math.atan(H / 2 / e / Dm) * 180 / Math.PI; cam.near = Math.max(20, Dm - 900); cam.far = Dm + 900; cam.position.set(0, Dm * Math.sin(.07), Dm * Math.cos(.07)); cam.lookAt(0, 0, 0); cam.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H); cam.updateProjectionMatrix(); cam0 = M.cq = { W, H, e, Dm, x, y, Q }; recorta(); return cam0;
  };
  // só vai à placa o trecho do corpo que cabe na tela: as peças estão de baixo para cima no arquivo, então é um intervalo por malha
  const recorta = () => {
    const { e, Dm, y } = cam0, m = 1 + 330 / Dm, c = (Q[0] + Q[1]) / 2, lo = c - (H - y) / e * m - 40, hi = c + y / e * m + 40;
    for (const { me, a, b, ini } of mo.partes) { let i = a, j = b - 1; const fora = k => cena.some[k] || mo.P[k].cx[4] < lo || mo.P[k].cx[1] > hi; while (i < b && fora(i)) i++; while (j > i && fora(j)) j--; me.visible = i < b; if (i < b) me.geometry.setDrawRange(ini[i - a] * 3, (ini[j - a + 1] - ini[i - a]) * 3); }
  };
  const poe = () => { const { eixo } = M; if (eixo.children[0] !== mo.g) { eixo.clear(); eixo.add(mo.g); } mo.g.position.set(0, -(Q[0] + Q[1]) / 2, -Q[3]); eixo.rotation.y = -giroA * Math.PI / 180; };
  const dono = () => M && !M.morto && M.cv.parentNode === cvs;
  const desenha = () => { if (!W || !H || !dono() || !mo) return null; const { rd, cena: ce, cam } = M; tamanho(rd, W, H, Math.min(devicePixelRatio || 1, M.nitidez)); const f = camera(); poe(); rd.render(ce, cam); return f; };
  const dif = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  const rotulo = f => {
    if (!nome || !f) { el.classList.add('semnome'); return; } const { e, Dm } = f, a = -giroA * Math.PI / 180, dx = nome.pt[0], dy = nome.pt[1] - (Q[0] + Q[1]) / 2, dz = nome.pt[2] - Q[3], X = dx * Math.cos(a) + dz * Math.sin(a), Z = -dx * Math.sin(a) + dz * Math.cos(a), s = Math.sin(.07), c = Math.cos(.07), p = e * Dm / (Dm - (dy * s + Z * c)), x = f.x + X * p, y = f.y - (dy * c - Z * s) * p;
    const peq = W < 560, pad = peq ? 20 : 40, yb = H - (peq ? 36 : 58), sob = x < pad + larg + 8; el.classList.toggle('semnome', !!voo || dif(giroA, nome.y0) > LARGO + 12 || y > yb - 4 || y < 6 || x < 4 || x > W - 4);
    poeT(ln, `translate(${pad}px,${yb}px) scaleX(${Math.max(sob ? larg : 0, x - pad)})`); poeT(lv, `translate(${x}px,${y}px)`); poeH(lv, Math.max(0, Math.ceil((sob ? yb - (peq ? 34 : 42) : yb) - y))); poeT(pt, `translate(${x}px,${y}px)`); poeT(nm, `translate(${pad}px,${yb - (peq ? 29 : 37)}px)`);
  };
  // próximo nome: entre as peças acesas viradas para quem olha, uma que ainda não apareceu; sem nada aceso, a própria peça nomeada acende
  const proximo = () => {
    if (!cena || voo) return; const y = (Q[0] + Q[1]) / 2, m = (Q[1] - Q[0]) / 2, L = mo.P.map((x, i) => ({ x, i })).filter(({ x, i }) => (cena.so ? !x.o === (mo.id === 'm') : cena.luz[i]) && !cena.some[i] && Math.abs(x.pt[1] - y) < m * .96 && x.a > (cena.so ? 60 : 8)); if (!L.length) return;
    const adiante = giroA + (parado ? 0 : GIRO * NOME / 2000), perto = L.filter(({ x }) => dif(adiante, x.y0) < 46), B = perto.length ? perto : L, livres = B.filter(({ x }) => !vistos.includes(x.k)), C = livres.length ? livres : B; C.sort((a, b) => b.x.a - a.x.a);
    const esc1 = C[Math.floor(Math.random() * Math.min(C.length, 5))]; vistos.push(esc1.x.k); if (vistos.length > Math.min(14, new Set(L.map(l => l.x.k)).size - 1)) vistos.shift(); tNome = performance.now(); if (nome === esc1.x) return;
    const daqui = cena, poeNome = () => { if (!vivo || cena !== daqui) return; /* a cena mudou enquanto o nome antigo saía */ nome = esc1.x; mo.P.forEach((p, i) => mo.alvo[i] = p.k === nome.k && (cena.so ? !cena.some[i] : cena.luz[i]) ? 1 : cena.luz[i] ? GRUPO : 0); mudou = true; nm.href = '#atlas-' + nome.k; nm.innerHTML = `<b>${esc(nome.n)}</b><span>Ver no Atlas</span>`; const r = document.createRange(); r.selectNodeContents(nm.firstChild); larg = r.getBoundingClientRect().width; anda(); };
    if (nome) { nome = null; el.classList.add('semnome'); setTimeout(poeNome, 260); } else poeNome();
  };
  const visivel = () => vivo && usado && !document.hidden && !fora && !tampa && dono();
  const passo = t => {
    raf = 0; if (!visivel()) return; const luz = mudou, calma = !dedo && !voo && Math.abs(vel) < GIRO * 1.5;
    if (calma && !luz && ant && t - ant < QUADRO - 4) return anda(); const real = t - (ant || t), dt = Math.min(60, real); ant = t;
    if (real > 0 && !dedo && !voo) { const f = forca.mede(t, real, M); if (f === 'nitidez') M.nitidez = 1; else if (f && !parado) { parado = true; pinta(); } }
    if (luz) { mudou = false; const k = 1 - Math.exp(-dt / 110); for (let i = 0; i < mo.cur.length; i++) { const a = mo.alvo[i]; let c = mo.cur[i]; if (c === a) continue; c += (a - c) * k; if (Math.abs(a - c) < .01) c = a; else mudou = true; mo.cur[i] = c; mo.dados[i * 4] = Math.round(c * 255); } mo.est.needsUpdate = true; }
    if (voo) { const u = Math.min(1, (t - voo.t) / voo.d), k = suave(u); Q = voo.a.map((x, i) => x + (voo.b[i] - x) * k); giroA = voo.g + (voo.h - voo.g) * k; if (u === 1) { voo = null; vel = parado ? 0 : GIRO; proximo(); } }
    else if (!dedo) { vel += ((parado ? 0 : GIRO) - vel) * Math.min(1, dt / 420); giroA += vel * dt / 1000; }
    rotulo(desenha());
    if (!voo && !dedo && t - solta > 900 && (t - tNome > NOME && !parado || nome && dif(giroA, nome.y0) > LARGO)) proximo();
    if (voo || mudou || !dedo && (!parado || Math.abs(vel) > .05)) anda(); // com o dedo parado na peça, quem pede quadro é o movimento
  };
  function anda() { if (!raf && visivel()) raf = requestAnimationFrame(passo); }
  // foto do que está na tela, que some enquanto o modelo novo chega
  const foto = () => { const f = retira(M.cv); cvs.append(f); const a = f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calmo.matches ? 160 : 460, easing: 'cubic-bezier(.4,.14,.3,1)', fill: 'forwards' }); a.onfinish = a.oncancel = f.some; setTimeout(f.some, 1400); };
  // o próximo modelo provável fica pronto enquanto nada acontece
  const adianta = () => { clearTimeout(tAd); tAd = setTimeout(async () => { let id = mo && DEPOIS[mo.id]; if (!id || !visivel() || dedo || voo || MOD.size > 3) return; while (MOD.has(id)) id = DEPOIS[id]; if ((farta() || await guardado(D[id].src)) && visivel()) modelo(id).catch(() => { }); }, 2500); };
  // o sistema tomou o contexto WebGL: ficam as imagens, e o 3D recomeça com a tela visível
  const some = () => { vez++; usado = false; cena = null; el.classList.remove('on'); host.classList.remove('com3d'); };
  const caiu = () => { if (!vivo) return; some(); mo = null; M = null; voo = null; dedo = null; quedas++; const de = () => { if (document.hidden) return document.addEventListener('visibilitychange', de, { once: true }); setTimeout(() => vivo && aoCair && aoCair(), 400); }; de(); };
  async function mostra(s) {
    const my = ++vez; if (poupa || quedas > 3) return false;
    try {
      D ||= await load('data/giro.json'); const c = resolve(s, D); if (!c) return false;
      const [m1, novo] = await Promise.all([monta(), modelo(c.id)]); if (my !== vez || !vivo) return true; if (M !== m1) { M = m1; M.quedas.add(caiu); } const { mat, u } = tinta(m1); for (const p of novo.partes) p.me.material = mat; if (!u.est.value) { u.est.value = novo.est; u.qt.value = novo.P.length; }
      await compila(m1, novo.g, 'g'); if (my !== vez || !vivo) return true; if (m1.morto) throw new Error('saiu'); if (cena && c.chave === cena.chave && usado) return true;
      const troca = mo !== novo, estava = usado && dono(); if (troca && estava) { desenha(); foto(); }
      if (!dono()) { cvs.prepend(M.cv); M.cv.setAttribute('aria-hidden', 'true'); }
      const b = [...c.q]; if (b.length < 4) b.push(0); u.est.value = novo.est; u.qt.value = novo.P.length; cam0 = null; mede(); mudou = true; mo = novo; cena = c; nome = null; vistos = []; usado = true; el.classList.add('on', 'viva'); host.classList.add('com3d'); el.classList.add('semnome');
      // de que lado a região aparece melhor: a direção média das peças acesas, pelo caminho mais curto; metade do que o giro ainda vai andar fica para trás
      let sx = 0, sz = 0; mo.P.forEach((x, i) => { mo.alvo[i] = c.luz[i] ? GRUPO : 0; if (c.luz[i] && !(x.l === 'E')) { sx += Math.sin(x.y0 * Math.PI / 180) * x.a; sz += Math.cos(x.y0 * Math.PI / 180) * x.a; } mo.dados[i * 4 + 1] = c.some[i] ? 255 : 0; if (troca || !estava) mo.cur[i] = 0, mo.dados[i * 4] = 0; }); mo.est.needsUpdate = true;
      const melhor = Math.hypot(sx, sz) > 1 ? Math.atan2(sx, sz) * 180 / Math.PI : 0, corpo = c.id === 'm' || c.id === 'o', alvo = (corpo && /^[mo](ms|mi|tr|cb|pc|cr)?(\+|$)/.test(c.chave) ? -20 : Math.max(-150, Math.min(150, melhor))) - (parado ? 0 : 16);
      if (!troca && estava && !calmo.matches) { let h = giroA + ((alvo - giroA) % 360 + 540) % 360 - 180; if (corpo && dif(giroA, alvo) < 60) h = giroA + 10; voo = { t: performance.now(), d: 900, a: Q, b, g: giroA, h }; }
      else { Q = b; giroA = alvo; vel = parado ? 0 : GIRO; voo = null; if (calmo.matches) mo.cur.set(mo.alvo), mo.alvo.forEach((a, i) => mo.dados[i * 4] = a * 255); }
      ant = 0; forca.zera(performance.now()); const f = desenha(); if (troca || !estava) M.cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calmo.matches ? 160 : 460, easing: 'cubic-bezier(0,0,.3,1)' }); if (!voo) proximo(); rotulo(f); anda(); adianta(); return true;
    } catch (e) { if (!vivo) return true; if (e.message !== 'saiu') console.warn('Praticar sem 3D:', e.message); if (my === vez) { usado = false; el.classList.remove('on'); host.classList.remove('com3d'); } return false; }
  }
  // em que peça a pessoa tocou
  const acha = ev => {
    if (!usado || !dono() || !mo || !mo.partes[0].V) return null; const r = el.getBoundingClientRect(), { cam, eixo } = M; camera(); poe(); eixo.updateMatrixWorld(true); cam.updateMatrixWorld(true);
    const raio = new T.Raycaster(); raio.setFromCamera(new T.Vector2((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2), cam); const { origin: o, direction: d } = raio.ray.applyMatrix4(mo.g.matrixWorld.clone().invert()), O = [o.x, o.y, o.z], R = [d.x, d.y, d.z];
    // primeiro as caixas das peças; só nas atravessadas, os triângulos
    const caixa = c => { let a = -1e9, b = 1e9; for (let i = 0; i < 3; i++) { const p = (c[i] - 1.5 - O[i]) / R[i], q = (c[i + 3] + 1.5 - O[i]) / R[i]; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } return a <= b; };
    const [ox, oy, oz] = O.map((v, i) => (v - mo.mn[i]) / mo.esc1), [dx, dy, dz] = R; let perto = Infinity, qual = null;
    for (const { a, b, ini, V, I } of mo.partes) for (let k = a; k < b; k++) { if (cena.some[k] || !caixa(mo.P[k].cx)) continue;
      for (let i = ini[k - a] * 3, f = ini[k - a + 1] * 3; i < f; i += 3) {
        const A = I[i] * 4, B = I[i + 1] * 4, C = I[i + 2] * 4, x = V[A], y = V[A + 1], z = V[A + 2], e1 = V[B] - x, e2 = V[B + 1] - y, e3 = V[B + 2] - z, f1 = V[C] - x, f2 = V[C + 1] - y, f3 = V[C + 2] - z, px = dy * f3 - dz * f2, py = dz * f1 - dx * f3, pz = dx * f2 - dy * f1, det = e1 * px + e2 * py + e3 * pz; if (!det) continue;
        const tx = ox - x, ty = oy - y, tz = oz - z, w = (tx * px + ty * py + tz * pz) / det; if (w < 0 || w > 1) continue; const qx = ty * e3 - tz * e2, qy = tz * e1 - tx * e3, qz = tx * e2 - ty * e1, s = (dx * qx + dy * qy + dz * qz) / det; if (s < 0 || w + s > 1) continue; const t = (f1 * qx + f2 * qy + f3 * qz) / det; if (t > 0 && t < perto) { perto = t; qual = mo.P[k]; }
      } }
    return qual;
  };
  let ini = null; cvs.onpointerdown = e => { if (!usado || e.button) return; ini = { x: e.clientX, y: e.clientY, t: e.timeStamp, a: 0 }; dedo = { x: e.clientX, t: e.timeStamp }; cvs.setPointerCapture(e.pointerId); el.classList.add('pega'); if (voo) { voo = null; } anda(); };
  cvs.onpointermove = e => { if (!dedo) return; const dx = e.clientX - dedo.x, k = -dx * .45; ini.a += Math.abs(dx); giroA += k; vel = vel * .6 + k / Math.max(8, e.timeStamp - dedo.t) * 1000 * .4; dedo = { x: e.clientX, t: e.timeStamp }; anda(); };
  const larga = e => { if (!dedo) return; vel = e.timeStamp - dedo.t > 90 ? 0 : Math.max(-240, Math.min(240, vel)); dedo = null; /* dedo que parou antes de soltar não dá embalo */ solta = performance.now(); el.classList.remove('pega'); if (e.type === 'pointerup' && ao && ini.a < 7 && Math.abs(e.clientY - ini.y) < 8 && e.timeStamp - ini.t < 500) { const p = acha(e); if (p && p.g) ao(p.g, mo.id); } if (!voo && !nome) proximo(); anda(); };
  cvs.onpointerup = cvs.onpointercancel = larga;
  const ro = new ResizeObserver(() => { mede(); if (usado && Q) { rotulo(desenha()); anda(); } }); ro.observe(el); const io = new IntersectionObserver(([e]) => { fora = !e.isIntersecting; ant = 0; anda(); }); io.observe(el); const volta = () => { if (document.hidden) return; ant = 0; forca.zera(performance.now()); if (usado && Q) rotulo(desenha()); anda(); }; document.addEventListener('visibilitychange', volta);
  const descobre = aoCobrir(() => { const c = coberta(); if (c === tampa) return; tampa = c; if (!c) { ant = 0; tNome = performance.now(); forca.zera(tNome); anda(); } }); tampa = coberta();
  // o modelo da cena já está na memória: o 3D entra na hora, sem precisar das imagens
  const quente = s => { try { if (poupa || quedas > 3 || !D) return false; const c = resolve(s, D); return !!c && !!MOD.get(c.id)?.ok; } catch { return false; } };
  return { mostra, some, quente, solta() { if (vivo && !--telas) { clearTimeout(tSai); tSai = setTimeout(enxuga, 60000); } vivo = false; vez++; cancelAnimationFrame(raf); clearTimeout(tAd); descobre(); M && M.quedas.delete(caiu); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', volta); } };
}
