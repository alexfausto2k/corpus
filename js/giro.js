// Peça 3D de Praticar: o corpo (ou o órgão) gira devagar, o que está em foco acende em coral e o nome aparece com a linha, como no Início.
// Usa o mesmo canvas da vitrine (um só contexto WebGL). Modelos em data/giro.json + atlas/giro (oficina/giro.py): cada peça tem identidade própria,
// e uma textura de estado (1 pixel por peça) diz o que está aceso ou escondido, sem trocar geometria.
//   const g = giro(host, { ao: grupo => … });  await g.mostra(cena) → false se não houver 3D (fica a imagem)
//   cena: { m: 'ms' | ['ms','tr'] | [] } · { o: 'cr' } · { f: 'cardiovascular' } · { r: 'm:deltoide' } · { c: [modelo, visíveis|null, acesas, enquadramento, ângulo?, translúcidas?] }
//     enquadramento: null, região de CORPO, 'eu' (a própria peça), [y0, y1], [y0, y1, meia largura] ou [y0, y1, meia largura, centro z, centro x], e um sexto número: a inclinação da câmera em graus (padrão 4; negativo = vista dos pés); ângulo: 0 = frente, 180 = costas
//     translúcidas: peças de contexto que deixam ver o que está por dentro; as marcadas com f: 1 em data/giro.json (esqueleto de r, cérebro de h) já são assim quando não estão acesas
//   opções: ao, botao, aoCair · topo, fundo (px livres em cima e embaixo) · nomes · fixo (um nome só) · ritmo (graus/s) · proximos (modelos a adiantar)
//   pausa(bool) para o desenho sem mexer na preferência; herdeiro() diz, na hora, se a próxima cena continua a pose da tela que saiu
// Além dos quatro (m o v n), há modelos que só a Teoria pede (r = nervos do corpo, h = cabeça: vasos, dura-máter e nervos cranianos; e outros em data/giro.json). Peça com na: 1 não existe no Atlas: o nome sai sem link.
// Movimento: os modelos estão nas mesmas coordenadas do corpo, então a câmera voa de qualquer cena a qualquer outra (mola, que aceita desvio no meio do caminho);
// quando muda o modelo ou o que está visível, a cena antiga se dissolve na nova, no mesmo canvas e com a mesma câmera.
import { esc, ic, load, baixaB64, fatias } from './core.js';
import { S, save } from './store.js';
import { monta, deTexto, obra, folego, coberta, aoCobrir, malha, normais, compila, joga, poeT, poeH, tamanho, retira } from './vitrine.js';

const GIRO = 7, NOME = 5600, LARGO = 74, SOME = 100, QUADRO = 1000 / 30; // graus por segundo, ms por nome, até quantos graus de lado o nome vale e em quantos ele se apaga, intervalo do giro lento
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let T = null, D = null; const suave = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;

// enquadramento por região: [y de baixo, y de cima, meia largura], em mm
const CORPO = { '': [-5, 1642, 400], ms: [790, 1642, 370], mi: [-5, 960, 240], tr: [760, 1560, 300], cb: [1395, 1645, 118], pc: [1290, 1600, 150], cr: [1410, 1645, 108] };
const CORACAO = ['coracao', 'aorta', 'arterias-coronarias', 'veia-cava-superior', 'veias-cardiacas'], VENTRE = ['esofago', 'estomago', 'figado', 'duodeno', 'pancreas', 'colo', 'vesicula-biliar', 'baco'], RINS = ['rim', 'ureter', 'bexiga', 'aorta', 'iliaca-comum', 'arteria-renal', 'veia-cava-inferior', 'veia-renal', 'suprarrenal'], AR = ['traqueia', 'bronquios', 'pulmao', 'cartilagem-tireoidea'], TRONCO = ['bulbo', 'ponte', 'mesencefalo', 'cerebelo'];
// órgãos: modelo, o que aparece, o que acende, faixa de altura opcional
const ORG = {
  cardiovascular: ['v', CORACAO, 'arterias-coronarias', [1130, 1300]], respiratorio: ['v', AR, 'traqueia'], digestorio: ['v', VENTRE, 'estomago', [945, 1290]], urinario: ['v', RINS, 'rim', [930, 1200]], endocrino: ['v', RINS, 'suprarrenal', [1020, 1200]], linfatico: ['v', ['estomago', 'baco', 'pancreas', 'duodeno'], 'baco'],
  'genital-masc': ['v', ['prostata', 'bexiga', 'glandula-seminal', 'ducto-deferente', 'testiculo', 'epididimo', 'penis', 'uretra'], 'prostata'], nervoso: ['n', TRONCO, 'cerebelo'], neuroanatomia: ['n', null, 'giro-pre-central'], sentidos: ['o', null, 'bulbo-do-olho', 'cr'], 'genital-fem': ['g', ['osso-do-quadril', 'quadril-direito', 'sacro', 'coccix', 'fundo-do-utero', 'corpo-do-utero', 'istmo-do-utero', 'colo-do-utero', 'corno-do-utero', 'infundibulo-da-tuba', 'fimbrias-da-tuba', 'ampola-da-tuba', 'istmo-da-tuba', 'ovario', 'vagina', 'fornice-da-vagina', 'bexiga'], ['fundo-do-utero', 'corpo-do-utero', 'istmo-do-utero', 'colo-do-utero', 'ovario'], [758, 956, 142, 88, 0], 0, ['osso-do-quadril', 'quadril-direito']], topografica: ['m', null, 'esternocleidomastoideo', 'pc'], geral: ['o', null, 'esterno', 'tr'], articular: ['o', null, 'patela', [250, 650]], seccional: ['o', null, 'disco-intervertebral', 'tr']
};
const FICHA = { 'vi:coronaria-direita': 'cardiovascular', 'vi:aorta-ascendente-arco': ['v', CORACAO, 'aorta', [1130, 1330]], 'vi:figado': ['v', VENTRE, 'figado', [945, 1290]], 'vi:pulmao-direito': ['v', AR, 'pulmao'], 'vi:estomago': 'digestorio', 'vi:traqueia': ['v', ['traqueia', 'bronquios'], 'traqueia'], 'n:cerebelo': 'nervoso', 'n:ponte': ['n', TRONCO.slice(0, 3), 'ponte'], 'n:bulbo': ['n', TRONCO.slice(0, 3), 'bulbo'] };
const mola = (x, v, b, w, dt) => { const d = x - b, j = (v + w * d) * dt, e = Math.exp(-w * dt); return [b + (d + j) * e, (v - w * j) * e]; }, WC = 9, WA = 6, DISS = 480, PUXA = 100, FOLGA = 50, HERDA = 2500; // mola crítica; força da câmera e do giro (1/s), ms da dissolução, ms da partida macia, graus em que o ângulo ainda serve (menos, se a cena pede um lado), ms em que a pose vale para a próxima tela
const INC = .07 * 180 / Math.PI, BAL = 16, CLARO = 1.1; // inclinação padrão da câmera; cena vista muito de cima ou de baixo não gira: balança até BAL graus de cada lado, para a frente do corpo ficar sempre em cima (convenção radiológica)
const quadro6 = q => { const b = [...q]; while (b.length < 5) b.push(0); b[5] ??= INC; return b; }, deitada = q => Math.abs(q[5]) > 20;
const comeca = (g, L) => L.some(q => g === q || g.startsWith(q + '-'));

// o giro é em torno do meio da região (a cabeça fica à frente do eixo do corpo)
// quadro: [y de baixo, y de cima, meia largura, centro z, centro x]; os órgãos fora do meio do corpo giram em torno do próprio centro
const quadroDe = (P, luz) => { const C = P.filter((x, i) => luz[i]).map(x => x.cx), a = Math.min(...C.map(c => c[1])), b = Math.max(...C.map(c => c[4])), f = Math.max(40, (b - a) * .14), h = Math.max(260, b - a + f * 2), y = (a + b) / 2; return [Math.max(-5, y - h / 2), Math.min(1645, y + h / 2), Math.max(...C.map(c => Math.max(-c[0], c[3]))) + 30]; };
const eixoDe = (q, P, luz) => { const C = P.filter((x, i) => luz[i]).map(x => x.cx); return [...q, C.length ? (Math.min(...C.map(c => c[2])) + Math.max(...C.map(c => c[5]))) / 2 : 90]; };
const GRUPO = .58; // num grupo aceso, a estrutura do nome fica em coral cheio e as outras mais claras

// cena → { id do modelo, acesas, visíveis, enquadramento, candidatas a nome }
function resolve(s, D) {
  if (s.m !== undefined || s.o !== undefined) {
    const id = s.m !== undefined ? 'm' : 'o', L = [s[id]].flat().filter(Boolean), P = D[id].p, luz = P.map(x => L.length > 0 && !x.oc && (id === 'o' || !x.o) && comeca(x.g, L)); const reg = L.length === 1 ? L[0] : L.length && L.every(x => x === 'cb' || x === 'pc') ? 'cb' : '';
    return { id, luz, some: P.map(x => !!x.oc), q: eixoDe((reg || !L.length) && CORPO[reg] || (L.every(x => CORPO[x]) ? CORPO[''] : quadroDe(P, luz)), P, luz), so: !L.length, frente: L.every(x => x in CORPO), chave: id + L.join('+') };
  }
  let F = s.c || (s.f ? ORG[s.f] : FICHA[s.r]); if (typeof F === 'string') F = ORG[F];
  if (!F && s.r) { const k = s.r.slice(2), i = ['m', 'o'].find(i => i === s.r[0] && D[i].p.some(x => x.k === k)) || (D.o.p.some(x => x.k === k) ? 'o' : ''); F = i && [i, null, k, 'eu']; }
  if (!F) return null; const [id, ve, k, alt, ang, tr] = F, K = [k].flat(), P = D[id].p, luz = P.map(x => K.includes(x.k)); if (!luz.includes(true)) return null;
  const some = P.map(x => ve ? !ve.includes(x.k) && !ve.includes(x.g) : !!x.oc && !K.includes(x.k)), veu = P.some((x, i) => !some[i] && (x.f && !luz[i] || tr && tr.includes(x.k))) ? P.map((x, i) => !!(x.f && !luz[i] || tr && tr.includes(x.k))) : null; let q; const corpo = id === 'm' || id === 'o';
  const caixa = f => { const C = P.filter(f).map(x => x.cx); return [0, 1, 2, 3, 4, 5].map(i => (i < 3 ? Math.min : Math.max)(...C.map(c => c[i]))); };
  if (typeof alt === 'string' && CORPO[alt]) q = eixoDe(CORPO[alt], P, luz);
  else { const c = caixa(alt === 'eu' ? x => K.includes(x.k) && x.l !== 'E' : (x, i) => !some[i]), B = alt === 'eu' ? null : Array.isArray(alt) ? alt : [c[1], c[4]], cx = (c[0] + c[3]) / 2, cz = (c[2] + c[5]) / 2;
    if (B) q = [B[0], B[1], (B[2] || Math.max(c[3] - c[0], c[5] - c[2], id === 'v' ? Math.hypot(c[3] - c[0], c[5] - c[2]) * .92 : 0) / 2), ...(B.length > 3 ? B.slice(3) : corpo ? [90, 0] : [cz, cx])]; else { const h = Math.max(260, (c[4] - c[1]) * 1.9), y = (c[1] + c[4]) / 2; q = [Math.max(-5, y - h / 2), Math.min(1645, y + h / 2), Math.min(330, Math.max(170, Math.hypot(cx, cz - 90) + 60)), 90]; } }
  return { id, luz, some, veu, ordem: D[id].fino && K, q, ang, frente: !!s.c && (corpo || id === 'r') && K.length > 3, chave: s.c ? 'c' + JSON.stringify(F) : id + K + (s.f || s.r) };
}

// modelos prontos: em Praticar cabem os quatro (uns 10 MB no total, contando a placa de vídeo); um minuto depois de sair fica só o último
const VEU = .3; // quanto pesa o contexto translúcido
const MOD = new Map(); let telas = 0, tSai = 0; const DEPOIS = { m: 'o', o: 'n', n: 'v', v: 'm' };
const solta1 = p => p.then(x => { joga(x.g); x.est.dispose(); }, () => { }), limpa = () => { MOD.forEach(solta1); MOD.clear(); };
function modelo(id) {
  const tem = MOD.get(id); if (tem) { MOD.delete(id); MOD.set(id, tem); return tem; }
  obra.n++; const p = abre(id).finally(() => { obra.n--; }); MOD.set(id, p); p.then(x => { p.ok = x; }, () => { if (MOD.get(id) === p) MOD.delete(id); });
  return p;
}
// pose da tela que acabou de sair, para a próxima continuar dali
let ULT = null; const herdeiro = () => !!ULT && performance.now() - ULT.t < HERDA && !ULT.M.morto && ULT.M.cv.parentNode === ULT.cvs && MOD.get(ULT.mo.id)?.ok === ULT.mo;
const enxuga = () => { ULT?.sai?.copia?.dispose(); ULT = null; if (!telas) for (const [k, p] of [...MOD].slice(0, -1)) { MOD.delete(k); solta1(p); } };
// lê o arquivo de empacota() (oficina/giro.py) direto para os vetores que vão à placa, em malhas de até 65 mil vértices
async function abre(id) {
  const { src, tam, p: P } = D[id], [buf, three] = await Promise.all([src.startsWith('atlas/') ? baixaB64(src, tam) : deTexto(src), import('three')]); T = three;
  const u = new Uint8Array(buf), d = new DataView(buf), pausa = fatias(), n = P.length, dados = new Uint8Array(n * 4), g = new T.Group(), mn = [0, 4, 8].map(i => d.getFloat32(i, true)), esc1 = d.getFloat32(12, true) / 65534, tv = P.reduce((a, x) => a + x.v, 0), tt = P.reduce((a, x) => a + x.t, 0), partes = [];
  P.forEach((x, i) => { dados[i * 4 + 1] = 255; dados[i * 4 + 2] = x.o ? 255 : 0; dados[i * 4 + 3] = x.e ?? 255; }); // e: tom da peça (255 = cheio)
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
  if (M.tinta) return M.tinta; const cor = c => ({ value: new T.Color(c) }), u = { est: { value: null }, qt: { value: 1 }, op: { value: 1 }, cl: { value: 1 }, cO: cor('#ecdcc4'), cG: cor('#e2cabf'), cC: cor('#dc6a45'), fase: { value: 0 } }, mat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .55, metalness: 0, envMapIntensity: .8, side: T.DoubleSide, blending: T.NoBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }); // a mistura só liga na dissolução; não muda o programa de desenho
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec4 dados; uniform sampler2D est; uniform float qt, fase; varying vec4 vE;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vE = texture2D(est, vec2((dados.w + .5) / qt, .5)); if (vE.g > .75 || fase > .5 && (fase < 1.5) == (vE.g > .25)) gl_Position = vec4(2., 2., 2., 1.);');
    s.fragmentShader = 'uniform float op, cl, fase; uniform vec3 cO, cG, cC; varying vec4 vE;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(mix(cG, cO, vE.b), cC, vE.r) * vE.a * cl;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor *= op * (1. + vE.r * step(1.5, fase));');
  };
  M.aoLiberar = () => { limpa(); mat.dispose(); }; return M.tinta = { mat, u };
}
let semGL = false, quedas = 0; // aparelho sem WebGL; contextos WebGL perdidos nesta sessão: depois de alguns, ficam as imagens
const rede = navigator.connection || {}, poupa = !!rede.saveData || /2g/.test(rede.effectiveType || '');
// baixar antes da hora: só com rede farta (a mesma regra de js/offline.js) ou se o arquivo já está guardado no aparelho
const farta = () => rede.type ? /wifi|ethernet/.test(rede.type) : matchMedia('(hover:hover) and (pointer:fine)').matches;
const guardado = async u => { try { return !!await caches.match(new URL(u, document.baseURI), { ignoreSearch: true }); } catch { return false; } };

export function giro(host, { ao = null, botao = true, aoCair = null, topo: tp = null, fundo = null, nomes = true, fixo = false, ritmo = GIRO, proximos = null } = {}) {
  telas++; clearTimeout(tSai); let vivo = true, M = null, mo = null, cena = null, vez = 0, raf = 0, ant = 0, giroA = -18, vel = 0, dedo = null, solta = 0, fora = false, tampa = false, W = 0, H = 0, cam0 = null, mudou = false, tAd = 0, Q = null, voo = null, nome = null, tNome = 0, larg = 0, vistos = [], usado = false;
  let parado = calmo.matches || !!S.st.settings.vitrineParada; const forca = folego();
  const el = document.createElement('div'); el.className = 'g3 peca vit semnome'; el.innerHTML = `<div class="cvs"></div><i class="ln"></i><i class="ln v"></i><i class="pt"></i><a class="nm"></a>${botao ? '<div class="vbt"><button data-v="pausa"></button></div>' : ''}`; host.append(el);
  const $ = s => el.querySelector(s), cvs = $('.cvs'), ln = $('.ln'), lv = $('.ln.v'), pt = $('.pt'), nm = $('.nm'), bp = $('[data-v]');
  const pinta = () => { if (!bp) return; bp.innerHTML = ic(parado ? 'play' : 'pausa'); bp.setAttribute('aria-label', parado ? 'Girar a peça' : 'Parar o giro'); }; pinta();
  if (bp) bp.onclick = () => { parado = !parado; S.st.settings.vitrineParada = parado; save(); pinta(); tNome = performance.now(); anda(); };
  const mede = () => { W = el.clientWidth; H = el.clientHeight; }; mede(); // o tamanho só é lido quando muda
  const MO = () => mo, CE = () => cena; let sai = null, tAc = 0, rumo = '', lado = 1, desvio = false, detido = false, sobe = null, espera = []; // cena que sai na dissolução; quando o coral mudou; para onde a câmera já foi; ainda sem a cena nova; pausado por quem usa; malha a enviar à placa; quem aguarda o fim da pausa
  const acaba = () => { sai && sai.copia && sai.copia.dispose(); sai = null; }, acorda = () => { espera.splice(0).forEach(f => f()); if (sobe) { const f = sobe.ok; sobe = null; f(); } };
  // câmera: px por mm e centro, a partir do quadro Q
  const camera = () => {
    if (cam0 && M.cq === cam0 && cam0.Q === Q && cam0.W === W && cam0.H === H) return cam0;
    const peq = H < 420, topo = tp ?? (peq ? 14 : 84), base = fundo ?? (peq ? 46 : 112), h = Q[1] - Q[0], e = Math.min((H - topo - base) / h, W * .92 / (Q[2] * 2)), Dm = 7 * Math.max(h / 2, Q[2]), x = W / 2, y = topo + (H - topo - base) / 2, { cam } = M;
    cam.aspect = W / H; cam.fov = 2 * Math.atan(H / 2 / e / Dm) * 180 / Math.PI; cam.near = Math.max(20, Dm - 900); cam.far = Dm + 900; const inc = Q[5] * Math.PI / 180; cam.position.set(0, Dm * Math.sin(inc), Dm * Math.cos(inc)); cam.lookAt(0, 0, 0); cam.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H); cam.updateProjectionMatrix(); cam0 = M.cq = { W, H, e, Dm, x, y, Q }; recorta(); return cam0;
  };
  // só vai à placa o trecho do corpo que cabe na tela: as peças estão de baixo para cima no arquivo, então é um intervalo por malha
  const recorta = (mo = MO(), cena = CE()) => {
    const { e, Dm, y } = cam0, m = 1 + 330 / Dm, c = (Q[0] + Q[1]) / 2, tudo = Math.abs(Q[5]) > 8, lo = tudo ? -1e9 : c - (H - y) / e * m - 40, hi = tudo ? 1e9 : c + y / e * m + 40; // câmera inclinada: a altura já não diz o que cabe na tela
    for (const { me, a, b, ini } of mo.partes) { let i = a, j = b - 1; const fora = k => cena.some[k] || mo.P[k].cx[4] < lo || mo.P[k].cx[1] > hi; while (i < b && fora(i)) i++; while (j > i && fora(j)) j--; me.visible = i < b; if (i < b) me.geometry.setDrawRange(ini[i - a] * 3, (ini[j - a + 1] - ini[i - a]) * 3); }
  };
  const poe = (mo = MO()) => { const { eixo } = M; if (eixo.children[0] !== mo.g) { eixo.clear(); eixo.add(mo.g); } mo.g.position.set(-Q[4], -(Q[0] + Q[1]) / 2, -Q[3]); eixo.rotation.y = -giroA * Math.PI / 180; };
  const dono = () => M && !M.morto && M.cv.parentNode === cvs;
  const desenha = () => { if (!W || !H || !dono() || !mo) return null; const { rd, cena: ce, cam } = M; tamanho(rd, W, H, Math.min(devicePixelRatio || 1, M.nitidez)); const f = camera(), { mat, u } = M.tinta; u.cl.value = 1 + CLARO * Math.max(0, Math.abs(Math.sin(Q[5] * Math.PI / 180)) - .07); // a face vista de baixo fica longe da luz: compensa
    if (!sai && !cena.veu) { poe(); rd.render(ce, cam); return f; }
    // contexto translúcido: primeiro o que é cheio, depois só a frente do contexto, por cima, com peso VEU
    const veu = p => { u.fase.value = 2; mat.colorWrite = false; rd.render(ce, cam); mat.colorWrite = true; mat.blending = T.CustomBlending; mat.blendDst = T.OneMinusSrcAlphaFactor; u.op.value = VEU * p; rd.render(ce, cam); mat.blending = T.NoBlending; mat.blendDst = T.OneFactor; u.op.value = 1; u.fase.value = 0; };
    if (!sai) { poe(); rd.autoClear = false; rd.clear(); u.fase.value = 1; rd.render(ce, cam); veu(1); rd.autoClear = true; return f; }
    // dissolução exata: cada modelo só com a frente dele (profundidade antes), pesos que somam 1
    const w = Math.min(1, sai.u), k = w * w * (3 - 2 * w); rd.autoClear = false; rd.clear();
    const L = [[sai.mo, sai.cena, sai.copia || sai.mo.est, 1 - k], [mo, cena, mo.est, k]]; if (cena.veu && !sai.cena.veu) L.reverse(); /* a cena com véu vai primeiro, para ele não cobrir a outra */
    for (const [m, ce1, est, p] of L) { poe(m); recorta(m, ce1); u.est.value = est; u.qt.value = m.P.length; u.op.value = p; u.fase.value = ce1.veu ? 1 : 0; rd.clearDepth(); mat.colorWrite = false; rd.render(ce, cam); mat.colorWrite = true; mat.blending = T.CustomBlending; rd.render(ce, cam); mat.blending = T.NoBlending; if (ce1.veu) veu(p); }
    if (cena.veu && !sai.cena.veu) recorta(); u.op.value = 1; rd.autoClear = true; return f; };
  // envia uma malha à placa com um triângulo invisível; o quadro de verdade vem logo depois, no mesmo passo
  const envia = (m, p) => { const { rd, cena: ce, cam } = M, { mat, u } = M.tinta; camera(); poe(m); for (const x of m.partes) x.me.visible = x === p; p.me.geometry.setDrawRange(0, 3); u.est.value = m.est; u.qt.value = m.P.length; mat.colorWrite = false; rd.render(ce, cam); mat.colorWrite = true; u.est.value = mo.est; u.qt.value = mo.P.length; p.la = true; };
  const longe = n => n.li ? 0 : dif(giroA, n.y0); // li: 1 = peça que se vê de qualquer lado, por entre o contexto translúcido
  const dif = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  // velocidade que o giro procura: constante, ou o vaivém das cenas deitadas (de volta mais depressa se o dedo levou longe)
  const gira = () => { if (parado) return 0; if (!deitada(voo ? voo.b : Q)) return ritmo; const d = ((giroA + 180) % 360 + 360) % 360 - 180, a = Math.abs(d); if (a > BAL) lado = -Math.sign(d); return lado * ritmo * (1 + Math.max(0, a - BAL * 1.5) / 12); };
  const rotulo = f => {
    if (!nome || !f) { el.classList.add('semnome'); return; } const { e, Dm } = f, a = -giroA * Math.PI / 180, dx = nome.pt[0] - Q[4], dy = nome.pt[1] - (Q[0] + Q[1]) / 2, dz = nome.pt[2] - Q[3], X = dx * Math.cos(a) + dz * Math.sin(a), Z = -dx * Math.sin(a) + dz * Math.cos(a), s = Math.sin(Q[5] * Math.PI / 180), c = Math.cos(Q[5] * Math.PI / 180), p = e * Dm / (Dm - (dy * s + Z * c)), x = f.x + X * p, y = f.y - (dy * c - Z * s) * p;
    const peq = innerWidth < 760, pad = W < 560 ? 20 : 40, yb = H - (peq ? 36 : 74), sob = x < pad + larg + 8; el.classList.toggle('semnome', !!voo && !voo.p || longe(nome) > (parado ? SOME + 12 : SOME) /* parada de frente, a peça lateral (rim) mostra o ponto na borda */ || y > yb - (sob ? peq ? 36 : 46 : 4) || y < 6 || x < 4 || x > W - 4);
    poeT(ln, `translate(${pad}px,${yb}px) scaleX(${Math.max(sob ? larg : 0, x - pad)})`); poeT(lv, `translate(${x}px,${y}px)`); poeH(lv, Math.max(0, Math.ceil((sob ? yb - (peq ? 34 : 42) : yb) - y))); poeT(pt, `translate(${x}px,${y}px)`); poeT(nm, `translate(${pad}px,${yb - (peq ? 29 : 37)}px)`);
  };
  // próximo nome: entre as peças acesas viradas para quem olha, uma que ainda não apareceu; sem nada aceso, a própria peça nomeada acende
  const meio = () => !nomes || new Set(mo.P.filter((x, i) => cena.luz[i]).map(x => x.k)).size === 1 ? 1 : GRUPO; // sem nome a destacar, tudo o que está aceso fica em coral cheio
  const proximo = () => {
    if (!nomes || !cena || desvio || sai || voo && !voo.p || fixo && nome && longe(nome) < SOME) return; const y = (Q[0] + Q[1]) / 2, m = (Q[1] - Q[0]) / 2, L0 = mo.P.map((x, i) => ({ x, i })).filter(({ x, i }) => (cena.so ? !x.o === (mo.id === 'm') : cena.luz[i]) && !cena.some[i] && Math.abs(x.pt[1] - y) < m * .96 && (!fixo || !nome || x.k === nome.k)), L1 = L0.filter(({ x }) => x.a > (cena.so ? 60 : D[mo.id].fino ? 0 : 8)), L = L1.length || cena.so ? L1 : L0; /* só há peças pequenas (mesencéfalo, epidídimo): vale qualquer uma */ if (!L.length) return;
    const adiante = giroA + (parado ? 0 : ritmo * NOME / 2000), perto = L.filter(({ x }) => dif(adiante, x.y0) < 46), B = perto.length ? perto : L, livres = B.filter(({ x }) => !vistos.includes(x.k)), C = perto.length && livres.length ? livres : B; C.sort((a, b) => perto.length ? b.x.a - a.x.a : dif(giroA, a.x.y0) - dif(giroA, b.x.y0)); // nada de frente: a mais próxima, sempre a mesma (sortear aqui trocava de nome sem parar com o giro em pausa)
    if (fixo && cena.ordem) { const o = x => cena.ordem.indexOf(x.k); const fora = x => Math.abs(Q[4]) > 20 && x.pt[0] * Q[4] < 0; /* quadro de um lado só: o nome vai na peça desse lado */ C.splice(0, C.length, ...L.sort((a, b) => o(a.x) - o(b.x) || fora(a.x) - fora(b.x) || dif(giroA, a.x.y0) - dif(giroA, b.x.y0) || Math.abs(a.x.pt[1] - y) - Math.abs(b.x.pt[1] - y))); } // nos modelos r e h o nome é o da primeira peça acesa da cena, a que dá o título
    const esc1 = C[fixo || !perto.length ? 0 : Math.floor(Math.random() * Math.min(C.length, 5))]; vistos.push(esc1.x.k); if (vistos.length > Math.min(14, new Set(L.map(l => l.x.k)).size - 1)) vistos.shift(); tNome = performance.now(); if (nome === esc1.x) return;
    const daqui = cena, titulo = esc1.x.n.replace(W < 560 ? / \(.*\)$/ : / \(visão geral\)$/, ''), poeNome = () => { if (!vivo || cena !== daqui || desvio) return; /* a cena mudou enquanto o nome antigo saía */ nome = esc1.x; mo.P.forEach((p, i) => mo.alvo[i] = p.k === nome.k && (cena.so ? !cena.some[i] : cena.luz[i]) ? 1 : cena.luz[i] ? meio() : 0); mudou = true; nome.na ? nm.removeAttribute('href') : nm.href = '#atlas-' + nome.k; nm.innerHTML = `<b>${esc(titulo)}</b>${nome.na ? '' : '<span>Ver no Atlas</span>'}`; const r = document.createRange(); r.selectNodeContents(nm.firstChild); larg = r.getBoundingClientRect().width; const cabe = W - (W < 560 ? 36 : 80), b = nm.firstChild; if (larg > cabe && cabe > 0) { b.style.fontSize = parseFloat(getComputedStyle(b).fontSize) * cabe / larg + 'px'; larg = cabe; } /* painel estreito: o nome encolhe, não corta */ anda(); };
    if (nome) { nome = null; el.classList.add('semnome'); setTimeout(poeNome, 260); } else poeNome();
  };
  const visivel = () => vivo && usado && !detido && !document.hidden && !fora && !tampa && dono();
  const passo = t => {
    raf = 0; if (!visivel()) return; const luz = mudou, calma = !dedo && !voo && !sai && !sobe && Math.abs(vel) < ritmo * 1.5;
    if (calma && !luz && ant && t - ant < QUADRO - 4) return anda(); const real = t - (ant || t), dt = Math.min(voo || sai ? 100 : 60, real); ant = t;
    if (real > 0 && !dedo && !voo && !sai && !sobe) { const f = forca.mede(t, real, M); if (f === 'nitidez') M.nitidez = 1; else if (f && !parado) { parado = true; pinta(); } }
    if (luz) { mudou = false; const k0 = 1 - Math.exp(-dt / 90), k1 = t - tAc < 160 ? 0 : 1 - Math.exp(-dt / 160); for (let i = 0; i < mo.cur.length; i++) { const a = mo.alvo[i]; let c = mo.cur[i]; if (c === a) continue; const k = a > c ? k1 : k0; if (!k) { mudou = true; continue; } c += (a - c) * k; if (Math.abs(a - c) < .01) c = a; else mudou = true; mo.cur[i] = c; mo.dados[i * 4] = Math.round(c * 255); } mo.est.needsUpdate = true; }
    if (sai) { sai.u += dt / DISS; if (sai.u >= 1) { acaba(); apara(); cam0 = null; forca.zera(t); M.tinta.u.est.value = mo.est; M.tinta.u.qt.value = mo.P.length; if (!voo && !nome && !dedo) proximo(); } }
    if (voo && t >= voo.de) { const g = gira(); voo.h += g * dt / 1000; const kp = 1 - Math.exp(-dt / PUXA); voo.f = voo.f.map((x, i) => x + (voo.b[i] - x) * kp); voo.i += (voo.h - voo.i) * kp; Q = Q.map((x, i) => { const [p, v] = mola(x, voo.v[i], voo.f[i], WC, dt / 1000); voo.v[i] = v; return p; }); if (!voo.livre) [giroA, vel] = mola(giroA, vel, voo.i, WA, dt / 1000);
      const d = Math.max(...Q.map((x, i) => Math.abs(x - voo.b[i]))), g1 = voo.livre || Math.abs(giroA - voo.h) < 3.4; if (!voo.p && d < 12 && g1 && !sai && !desvio && !dedo) { voo.p = true; proximo(); } if (d < .5 && g1 && !sai && Math.max(...voo.v.map(Math.abs)) < 4) { const p = voo.p; Q = voo.b; voo = null; if (!p && !dedo) proximo(); } }
    if ((!voo || voo.livre || t < voo.de) && !dedo) { vel += (gira() - vel) * Math.min(1, dt / 420); giroA += vel * dt / 1000; }
    if (sobe) { const x = sobe; sobe = null; envia(x.m, x.p); x.ok(); }
    rotulo(desenha());
    if (!voo && !dedo && t - solta > 900 && (t - tNome > NOME && !parado || nome && longe(nome) > LARGO)) proximo();
    if (voo || sai || mudou || !dedo && (!parado || Math.abs(vel) > .05) || sobe) anda(); // com o dedo parado na peça, quem pede quadro é o movimento
  };
  function anda() { if (!raf && visivel()) raf = requestAnimationFrame(passo); }
  // foto do que está na tela, que some enquanto o modelo novo chega
  const foto = (ms = 160) => { const f = retira(M.cv); cvs.append(f); const a = f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.4,.14,.3,1)', fill: 'forwards' }); a.onfinish = a.oncancel = f.some; setTimeout(f.some, 1400); };
  // na Teoria são mais de quatro modelos: saem os mais antigos assim que a cena nova está inteira na tela
  const apara = () => { if (telas === 1 && !sai) for (const k of [...MOD.keys()]) { if (MOD.size <= 4) break; const p = MOD.get(k); if (k !== mo?.id && p.ok) { MOD.delete(k); solta1(p); } } };
  // o próximo modelo provável fica pronto enquanto nada acontece
  const adianta = () => { clearTimeout(tAd); tAd = setTimeout(async () => { if (!mo || !visivel() || dedo || voo) return; let id = DEPOIS[mo.id]; if (proximos) id = MOD.size < 4 ? proximos.find(i => !MOD.has(i)) : ''; else if (MOD.size < 4) while (MOD.has(id)) id = DEPOIS[id]; if (!id || MOD.has(id)) return; if ((farta() || await guardado(D[id].src)) && visivel()) modelo(id).then(() => proximos && adianta(), () => { }); }, 2500); };
  // o sistema tomou o contexto WebGL: ficam as imagens, e o 3D recomeça com a tela visível
  const some = () => { vez++; acaba(); acorda(); voo = null; rumo = ''; desvio = false; nome = null; usado = false; cena = null; el.classList.remove('on'); host.classList.remove('com3d'); };
  const caiu = () => { if (!vivo) return; some(); mo = null; M = null; dedo = null; quedas++; const de = () => { if (document.hidden) return document.addEventListener('visibilitychange', de, { once: true }); setTimeout(() => vivo && aoCair && aoCair(), 400); }; de(); };
  // de que lado a cena aparece melhor: o ângulo pedido, a frente nas regiões do corpo ou a direção média das peças acesas; metade do que o giro ainda vai andar fica para trás
  const alvoDe = c => { const atras = parado ? 0 : ritmo * 16 / GIRO; if (Number.isFinite(c.ang)) return c.ang - atras; if (c.frente) return -20 - atras; let sx = 0, sz = 0; D[c.id].p.forEach((x, i) => { if (c.luz[i] && x.l !== 'E') { sx += Math.sin(x.y0 * Math.PI / 180) * x.a; sz += Math.cos(x.y0 * Math.PI / 180) * x.a; } }); const melhor = Math.hypot(sx, sz) > 1 ? Math.atan2(sx, sz) * 180 / Math.PI : 0; return Math.max(-150, Math.min(150, melhor)) - atras; };
  // assume o canvas, a cena, a câmera e a velocidade da tela que saiu, já desenhados no lugar novo
  const herda = () => { const u = ULT; ULT = null; ({ M, mo, cena, Q, giroA, vel, voo, sai } = u); M.quedas.add(caiu); const antes = M.cq?.e; mede(); cam0 = null; usado = desvio = true; cvs.prepend(M.cv); M.cv.setAttribute('aria-hidden', 'true'); el.style.transition = 'none'; el.classList.add('on', 'viva'); host.classList.add('com3d'); desenha(); document.documentElement.style.setProperty('--pesc', antes && cam0 ? Math.max(.6, Math.min(1.7, antes / cam0.e)).toFixed(3) : 1); /* painel de outra largura: o CSS leva a peça do tamanho que ela tinha ao novo */ el.offsetWidth; el.style.transition = ''; if (parado) vel = 0; return !voo && document.documentElement.dataset.vai !== undefined ? 160 : 0; };
  // a câmera sai já para a cena nova, mesmo que o modelo dela ainda esteja chegando; se já ia a outro lugar, desvia com a velocidade que tinha
  const parte = (c, em = 0) => { const b = quadro6(c.q), folga = Number.isFinite(c.ang) ? 20 : FOLGA; const d = ((alvoDe(c) - giroA) % 360 + 540) % 360 - 180, h = giroA + (Math.abs(d) <= folga ? 0 : d - Math.sign(d) * folga); voo = { b, h, de: performance.now() + em, v: voo ? voo.v : [0, 0, 0, 0, 0, 0], f: voo ? voo.f : Q, i: voo ? voo.i : giroA }; nome = null; el.classList.add('semnome'); ant ||= performance.now(); anda(); };
  // outro modelo numa altura do corpo que nem aparece neste quadro (do coração ao encéfalo): no caminho o painel ficaria vazio, então uma cena se apaga enquanto a outra acende, cada uma no seu lugar
  const salta = c => { if (!mo || !Q || c.id === mo.id) return false; const [a, b] = quadro6(c.q), f = (Q[1] - Q[0]) * .15; return a > Q[1] - f || b < Q[0] + f; };
  async function mostra(s) {
    const my = ++vez; if (poupa || quedas > 3) return false;
    try {
      D ||= await load('data/giro.json'); const c = resolve(s, D); if (!c) return false; const em = !usado && herdeiro() ? herda() : 0, ja = usado && dono() && !calmo.matches; if (ja && c.chave !== rumo) { if (salta(c)) { nome = null; el.classList.add('semnome'); } else parte(c, em); mo.alvo.fill(0); mudou = desvio = true; anda(); } rumo = c.chave;
      const [m1, novo] = await Promise.all([monta(), modelo(c.id)]); if (my !== vez || !vivo) return true; if (M !== m1) { M = m1; M.quedas.add(caiu); } const { mat, u } = tinta(m1); for (const p of novo.partes) p.me.material = mat; if (!u.est.value) { u.est.value = novo.est; u.qt.value = novo.P.length; }
      await compila(m1, novo.g, 'g'); if (my !== vez || !vivo) return true; if (m1.morto) throw new Error('saiu'); const segue = () => my === vez && vivo;
      // espera a dissolução em curso e manda o modelo novo à placa, uma malha por quadro
      const muda = () => mo && cena && (novo !== mo || c.some.some((x, i) => x !== cena.some[i] || !x && !!c.veu?.[i] !== !!cena.veu?.[i])); while (sai && muda()) { if (detido) await new Promise(ok => espera.push(ok)); else if (!visivel()) acaba(); else await new Promise(ok => requestAnimationFrame(ok)); if (!segue()) return true; }
      if (mo && novo !== mo && !calmo.matches) for (const p of novo.partes) if (!p.la && visivel()) { await new Promise(ok => { acorda(); sobe = { m: novo, p, ok }; anda(); }); if (!segue()) return true; }
      while (detido) { await new Promise(ok => espera.push(ok)); if (!segue()) return true; }
      if (cena && c.chave === cena.chave && usado && !desvio) return true;
      const troca = mo !== novo, estava = usado && dono(), outra = estava && muda(), seco = calmo.matches, leve = !seco && M.nitidez === 1, pula = outra && salta(c), tira = estava && (seco || outra && leve || pula); // aparelho fraco: foto que some, no lugar de desenhar as duas cenas
      if (tira) { desenha(); foto(seco ? 160 : 240); } else if (outra) { let copia = null; if (!troca) { copia = new T.DataTexture(mo.dados.slice(), mo.P.length, 1); copia.minFilter = copia.magFilter = T.NearestFilter; copia.needsUpdate = true; } sai = { mo, cena, copia, u: 0 }; }
      if (!dono()) { cvs.prepend(M.cv); M.cv.setAttribute('aria-hidden', 'true'); }
      const b = quadro6(c.q); u.est.value = novo.est; u.qt.value = novo.P.length; cam0 = null; mede(); tAc = performance.now(); desvio = false; mudou = true; mo = novo; cena = c; nome = null; vistos = []; usado = true; el.classList.add('on', 'viva'); host.classList.add('com3d'); el.classList.add('semnome');
      const cheio = meio(); mo.P.forEach((x, i) => { mo.alvo[i] = c.luz[i] ? cheio : 0; mo.dados[i * 4 + 1] = c.some[i] ? 255 : c.veu?.[i] ? 128 : 0; /* 128: translúcida */ if (troca || !estava) mo.cur[i] = 0, mo.dados[i * 4] = 0; }); mo.est.needsUpdate = true; for (const p of mo.partes) p.la = true;
      if (!estava || seco || pula) { Q = b; giroA = alvoDe(c); vel = parado ? 0 : ritmo; voo = null; if (calmo.matches) mo.cur.set(mo.alvo), mo.alvo.forEach((a, i) => mo.dados[i * 4] = a * 255); }
      if (!estava) ant = 0; forca.zera(performance.now()); const f = desenha(); if (!estava || tira) M.cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: seco ? 160 : tira ? 240 : 460, easing: 'cubic-bezier(0,0,.3,1)' }); if (!voo) proximo(); rotulo(f); anda(); apara(); adianta(); return true;
    } catch (e) { if (/WebGL context/.test(e.message)) semGL = true; if (!vivo) return true; if (e.message !== 'saiu') console.warn('Peça sem 3D:', e.message); if (my === vez) { acaba(); usado = false; el.classList.remove('on'); host.classList.remove('com3d'); } return false; }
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
  let ini = null; cvs.onpointerdown = e => { if (!usado || e.button) return; ini = { x: e.clientX, y: e.clientY, t: e.timeStamp, a: 0 }; dedo = { x: e.clientX, t: e.timeStamp }; cvs.setPointerCapture(e.pointerId); el.classList.add('pega'); if (voo) voo.livre = true; anda(); };
  cvs.onpointermove = e => { if (!dedo) return; const dx = e.clientX - dedo.x, k = -dx * .45; ini.a += Math.abs(dx); giroA += k; vel = vel * .6 + k / Math.max(8, e.timeStamp - dedo.t) * 1000 * .4; dedo = { x: e.clientX, t: e.timeStamp }; anda(); };
  const larga = e => { if (!dedo) return; vel = e.timeStamp - dedo.t > 90 ? 0 : Math.max(-240, Math.min(240, vel)); dedo = null; /* dedo que parou antes de soltar não dá embalo */ solta = performance.now(); el.classList.remove('pega'); if (e.type === 'pointerup' && ao && ini.a < 7 && Math.abs(e.clientY - ini.y) < 8 && e.timeStamp - ini.t < 500) { const p = acha(e); if (p && p.g) ao(p.g, mo.id); } if (!voo && !nome) proximo(); anda(); };
  cvs.onpointerup = cvs.onpointercancel = larga;
  const ro = new ResizeObserver(() => { mede(); if (usado && Q) { rotulo(desenha()); anda(); } }); ro.observe(el); const io = new IntersectionObserver(([e]) => { fora = !e.isIntersecting; ant = 0; anda(); }); io.observe(el); const volta = () => { if (document.hidden || detido) return; ant = 0; forca.zera(performance.now()); if (usado && Q) rotulo(desenha()); anda(); }; document.addEventListener('visibilitychange', volta);
  const descobre = aoCobrir(() => { const c = coberta(); if (c === tampa) return; tampa = c; if (!c) { ant = 0; tNome = performance.now(); forca.zera(tNome); anda(); } }); tampa = coberta();
  // o modelo da cena já está na memória: o 3D entra na hora, sem precisar das imagens
  const quente = s => { try { if (poupa || quedas > 3 || !D) return false; const c = resolve(s, D); return !!c && !!MOD.get(c.id)?.ok; } catch { return false; } };
  const pausa = x => { if (detido === !!x) return; detido = !!x; if (detido) { cancelAnimationFrame(raf); raf = 0; return; } ant = 0; if (!voo) vel = 0; tNome = performance.now(); forca.zera(tNome); acorda(); anda(); };
  return { mostra, some, quente, herdeiro, pausa, solta() { if (vivo && usado && dono()) ULT = { M, mo, cena, Q, giroA, vel: dedo ? 0 : vel, voo, sai, cvs, t: performance.now() }; acorda(); if (vivo && !--telas) { clearTimeout(tSai); tSai = setTimeout(enxuga, 60000); } vivo = false; vez++; cancelAnimationFrame(raf); clearTimeout(tAd); descobre(); M && M.quedas.delete(caiu); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', volta); } };
}
giro.herdeiro = herdeiro; giro.capaz = () => !poupa && !semGL && quedas <= 3;
