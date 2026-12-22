// Atlas Anatômico 3D (Three.js) com malhas reais do BodyParts3D e o modo Desafio 3D.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { $, $$, esc, ic, load, norm, shuffle, toast, modal, baixaB64, fatias } from '../core.js';
import { S, save, log, master, setLast } from '../store.js';
import { makeCorte } from './atlas_corte.js';
import { makeNeuro } from './atlas_neuro.js';
import { makeTronco } from './atlas_tronco.js';

const SYS = {
  esq: ['Esquelético', '#e6dccb', 'esqueleto'], art: ['Articular', '#b9d3d9', 'esqueleto'], mus: ['Muscular', '#b4544b', 'musculos'], ner: ['Nervoso', '#e6b5a3', 'neuro'], sen: ['Órgãos dos sentidos', '#eadbc8', 'neuro'],
  car: ['Cardiovascular', '#c0453a', 'visceras'], res: ['Respiratório', '#e0a3a8', 'visceras'], dig: ['Digestório', '#d6a06a', 'visceras'], uri: ['Urinário', '#d7b24a', 'visceras'], gen: ['Reprodutor', '#b783b0', 'visceras'], end: ['Endócrino', '#8fbd6c', 'visceras'], lin: ['Linfático', '#8d6fb8', 'visceras']
};
const REG = [['', 'Corpo inteiro'], ['cabeca', 'Cabeça'], ['pescoco', 'Pescoço'], ['torax', 'Tórax'], ['abdome', 'Abdome'], ['pelve', 'Pelve'], ['dorso', 'Dorso'], ['ms', 'Membro superior'], ['mi', 'Membro inferior']];
const GESSO = '#e2cabf', CORAL = '#dc6a45';
const GLABEL = { esqueleto: 'Esqueleto', musculos: 'Músculos', neuro: 'Encéfalo e nervos', visceras: 'Vísceras e vasos' };
const veinish = k => /veia|veias|porta|cava|jugular|cardiacas/.test(k);
// luz de ambiente (sala com painéis de luz), para reflexos suaves e sombreado mais natural
function ambiente(renderer) {
  const sc = new THREE.Scene(); const box = new THREE.BoxGeometry(1, 1, 1);
  sc.add(new THREE.Mesh(new THREE.BoxGeometry(10, 8, 10), new THREE.MeshBasicMaterial({ color: 0x55585e, side: THREE.BackSide })));
  const lamp = (i, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i) })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); sc.add(m); };
  lamp(3.2, 0, 3.9, 0, 5, .1, 5); lamp(2.6, -4.9, 1, 1, .1, 3, 4); lamp(1.8, 4.9, 1.5, -1, .1, 2, 3); lamp(2.2, 0, 1, 4.9, 4, 2, .1); lamp(1.2, 0, 1, -4.9, 3, 2, .1);
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(sc, .04).texture; pm.dispose(); return t;
}

export async function render(v, arg) {
  const [man, mu, st, ne, la, ac3, EN] = await Promise.all([load('atlas/manifest.json'), load('data/muscles.json'), load('data/structures.json'), load('data/neuro.json'), load('data/landmarks.json'), load('data/acidentes3d.json'), load('data/encefalo.json').catch(() => null)]);
  const TR = await load('data/tronco.json').catch(() => null);
  S.st.acid3d ||= {}; // marcações feitas pelo próprio estudante (valem mais que as calculadas)
  S.st.acidOff ||= {}; // marcações calculadas que o estudante retirou por estarem erradas: {id: {t, v}}
  S.st.acidRev ||= {}; // acidentes sinalizados para revisão: {id: {t, v, nota}}
  const LA = Object.fromEntries(la.l.map(l => [l.id, l]));
  const isOff = id => !!(S.st.acidOff[id] && S.st.acidOff[id].v);
  const acPos = () => { const o = { ...ac3.a, ...Object.fromEntries(Object.entries(S.st.acid3d).filter(([, x]) => !x.apagado).map(([k, x]) => [k, { ...x, meu: true }])) }; for (const k of Object.keys(o)) if (isOff(k) && !o[k].meu) delete o[k]; return o; };
  setLast('atlas' + (arg ? '-' + arg : ''), 'Atlas 3D', arg ? 'Estrutura selecionada' : 'Modelo anatômico interativo');
  v.innerHTML = `<div class="atlas" id="atl">
  <div class="a3c" id="a3c"><canvas id="cv" aria-label="Modelo 3D do corpo humano: arraste para girar, use a roda ou dois dedos para aproximar"></canvas><div class="a3tip" id="tip"></div><div class="a3load" id="a3l"><div><b>Carregando o modelo</b><div class="bar"><i id="lbar" style="width:0%"></i></div><span class="mut sm" id="ltx">Esqueleto</span></div></div></div>
  <aside class="a3sys" id="a3sw" aria-label="Sistemas"><div class="sysl" id="a3sys"></div></aside>
  <div class="a3pn" id="a3s"><div class="fch"><button class="btn g" data-fecha>Fechar</button></div>
    <section data-p="camadas"><div id="a3sm"></div>
      <div><input class="in" id="a3q" placeholder="Buscar no modelo" aria-label="Buscar no modelo" autocomplete="off"><div class="sres" id="a3r"></div></div>
      <label class="f">Região<select class="in" id="a3reg">${REG.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
      <label class="f">Opacidade dos músculos<input type="range" class="range" id="opM" min="0.1" max="1" step="0.05" value="1"></label>
      <label class="f">Opacidade dos ossos<input type="range" class="range" id="opE" min="0.1" max="1" step="0.05" value="1"></label>
      <div><label class="chk"><input type="checkbox" id="natu" ${S.st.settings.gesso ? 'checked' : ''}><span>Músculos em gesso</span></label>
      <label class="chk"><input type="checkbox" id="acOn"><span>Acidentes ósseos <span class="mut" id="acCnt"></span></span></label>
      <label class="chk"><input type="checkbox" id="peel"><span>Tirar camadas ao tocar</span></label></div>
      <div class="row" style="gap:20px"><button class="btn g s" id="showAll">Mostrar tudo</button></div>
      <p class="xs mut">${esc(man.credit)} Um único indivíduo adulto masculino; nervos periféricos e linfonodos não estão no modelo.</p></section>
    <section data-p="vistas"><div class="a3v" id="a3v">${[['ant', 'Anterior'], ['post', 'Posterior'], ['latd', 'Lateral direita'], ['late', 'Lateral esquerda'], ['sup', 'Superior'], ['inf', 'Inferior']].map(([k, n]) => `<button data-v="${k}">${n}</button>`).join('')}</div></section>
    <section data-p="corte"><div class="seg nseg" id="cutAx">${[['', 'Sem corte'], ['x', 'Sagital'], ['z', 'Coronal'], ['y', 'Horizontal']].map(([k, n]) => `<button data-v="${k}" class="${k ? '' : 'on'}">${n}</button>`).join('')}</div>
      <div id="cutCtl" style="display:none"><input type="range" class="range" id="cutPos" min="0" max="1" step="0.5" value="0" aria-label="Posição do corte"><div class="row" style="gap:20px;margin-top:8px"><button class="btn g s" id="cutInv">Inverter lado</button><button class="btn g s" id="cutLook">Olhar de frente</button></div><label class="chk"><input type="checkbox" id="cutLab" checked><span>Nomes das estruturas cortadas</span></label></div></section>
    <section data-p="mais"><div class="a3v" style="grid-template-columns:1fr"><button data-ir="encefalo">Encéfalo e tronco</button><button data-ir="desafio">Desafio</button></div></section>
    <section data-p="encefalo" id="a3neu"></section>
    <section data-p="desafio"><p>Encontre no modelo a estrutura pedida, contra o relógio.</p><button class="btn p" id="chalBtn" style="justify-self:start">Montar desafio</button><div id="rank"></div></section></div>
  <div class="a3bar" id="a3bar" role="toolbar" aria-label="Ferramentas do Atlas">${[['camadas', 'Camadas'], ['vistas', 'Vistas'], ['corte', 'Cortar'], ['encefalo', 'Encéfalo'], ['desafio', 'Desafio'], ['mais', 'Mais']].map(([k, n]) => `<button data-pn="${k}" aria-expanded="false">${n}</button>`).join('')}</div>
  <aside class="a3fx" id="a3f"></aside></div>`;
  const atl = $('#atl', v), cvs = $('#cv', v), host = $('#a3c', v), fx = $('#a3f', v), side = $('#a3s', v), neu = $('#a3neu', v);
  atl.classList.add('nofx'); fx.style.display = 'none';
  // painel de ferramentas: um por vez, aberto pela barra de baixo
  const painel = k => { const ab = side.classList.contains('on') && side.dataset.p === k; side.classList.toggle('on', !!k && !ab); setTimeout(() => desloca(), 0); side.dataset.p = k || ''; $$('section', side).forEach(x => x.classList.toggle('on', x.dataset.p === k)); $$('#a3bar button', v).forEach(b => { const o = b.dataset.pn === k && !ab; b.classList.toggle('on', o); b.setAttribute('aria-expanded', o); }); };
  $('#a3bar', v).onclick = e => { const b = e.target.closest('[data-pn]'); if (b) painel(b.dataset.pn); };
  side.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) painel(b.dataset.ir); });
  side.querySelector('[data-fecha]').onclick = () => painel('');
  // no celular a lista de sistemas mora dentro de Camadas
  const mqA = matchMedia('(max-width:1000px)'), lugar = () => (mqA.matches ? $('#a3sm', v) : $('#a3sw', v)).append($('#a3sys', v)); lugar(); mqA.addEventListener('change', lugar);

  // ---------- cena ----------
  const renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(); scene.environment = ambiente(renderer);
  const cam = new THREE.PerspectiveCamera(32, 1, 5, 20000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, .55));
  const key = new THREE.DirectionalLight(0xfff6ec, 1.5); key.position.set(600, 1400, 1600); cam.add(key); scene.add(cam); // luz principal acompanha a câmera
  key.position.set(.5, .8, .4); key.target.position.set(0, 0, -1); cam.add(key.target);
  const fill = new THREE.DirectionalLight(0xe8f0ff, .45); fill.position.set(-900, 400, -1200); scene.add(fill);
  const ctr = new OrbitControls(cam, cvs); ctr.enableDamping = true; ctr.dampingFactor = .09; ctr.screenSpacePanning = true; ctr.rotateSpeed = .8; ctr.zoomSpeed = 1.1;
  let need = true; const req = () => need = true; ctr.addEventListener('change', req);
  const resize = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; for (const L of Object.values(labSets)) for (const l of L) if (l.el.offsetWidth) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; } desloca(); };
  // com a ficha aberta no computador, o modelo vai um pouco para a esquerda
  const desloca = () => { const w = host.clientWidth, h = host.clientHeight; if (w > 1000 && fx.classList.contains('on')) cam.setViewOffset(w, h, Math.round(w * .1), 0, w, h); else if (w > 1000 && ((neuro && neuro.st.on) || (tronco && tronco.st.on))) cam.setViewOffset(w, h, -Math.round(w * (side.classList.contains('on') && side.dataset.p === 'encefalo' ? .127 : .06)), 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); req(); };
  new MutationObserver(desloca).observe(fx, { attributes: true, attributeFilter: ['class'] });
  const ro = new ResizeObserver(resize); ro.observe(host);
  let ultq = 0, somaq = 0, nq = 0, nit = renderer.getPixelRatio(), perdeu = false;
  cvs.addEventListener('webglcontextlost', e => { if (!v.isConnected) return; e.preventDefault(); perdeu = true; fx.style.display = 'none'; painel(''); atl.insertAdjacentHTML('beforeend', '<div class="a3load" style="pointer-events:auto;z-index:30;background:var(--fig)"><div><b>O aparelho fechou o modelo 3D</b><p class="mut" style="margin:8px 0 16px">Faltou memória. Abra de novo com menos camadas ligadas.</p><button class="btn p" data-reabre>Abrir de novo</button></div></div>'); $('[data-reabre]', v).onclick = () => window.dispatchEvent(new Event('hashchange')); });
  let raf = 0, occDirty = false, lastChg = 0;
  const loop = () => {
    if (!v.isConnected) return; raf = requestAnimationFrame(loop); if (perdeu) return; if (ctr.update()) need = true;
    // aparelho com dificuldade: baixa a nitidez enquanto o modelo se move
    const ag = performance.now(); if (need && ultq && ag - ultq < 250) { somaq += ag - ultq; if (++nq === 24) { if (somaq / nq > 40 && nit > 1) { nit = Math.max(1, nit - .5); renderer.setPixelRatio(nit); resize(); } somaq = nq = 0; } } ultq = need ? ag : 0;
    if (need) { renderer.render(scene, cam); occOk = false; occDirty = true; lastChg = performance.now(); placeLabels(); need = false; }
    else if (occDirty && performance.now() - lastChg > 160) { occDirty = false; if (Object.values(labSets).some(a => a.length)) { occPass(); placeLabels(); } }
  };
  // oclusão dos rótulos: profundidade da cena num alvo pequeno, lida quando a câmera para
  const OCC = 320, occRT = new THREE.WebGLRenderTarget(OCC, OCC), occBuf = new Uint8Array(OCC * OCC * 4); let occOk = false, occClip = null;
  const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  function occPass() {
    const hid = []; scene.traverse(o => { if (o.isMesh && o.visible && o.material && !Array.isArray(o.material) && o.material.transparent && o.material.opacity < .5) { o.visible = false; hid.push(o); } });
    const clip = corte && corte.st.on ? corte.plane : null; if (clip !== occClip) { depthMat.clippingPlanes = clip ? [clip] : null; depthMat.needsUpdate = true; occClip = clip; }
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), tm = renderer.toneMapping;
    scene.overrideMaterial = depthMat; renderer.setRenderTarget(occRT); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(scene, cam);
    renderer.readRenderTargetPixels(occRT, 0, 0, OCC, OCC, occBuf);
    renderer.setRenderTarget(null); scene.overrideMaterial = null; renderer.setClearColor(cc, ca); renderer.toneMapping = tm; hid.forEach(o => o.visible = true);
    occOk = true;
  }
  const viewZ = d => (cam.near * cam.far) / ((cam.far - cam.near) * d - cam.far);
  function occluded(p) {
    const px = Math.round((p.x + 1) / 2 * (OCC - 1)), py = Math.round((p.y + 1) / 2 * (OCC - 1)); let far = -1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = px + dx, y = py + dy; if (x < 0 || y < 0 || x >= OCC || y >= OCC) continue; const i = (y * OCC + x) * 4;
      far = Math.max(far, (occBuf[i] / 255 / 16777216 + occBuf[i + 1] / 255 / 65536 + occBuf[i + 2] / 255 / 256 + occBuf[i + 3] / 255) * 255 / 256);
    }
    if (far < 0 || far > .9999) return false; const lz = -viewZ(p.z * .5 + .5), sz = -viewZ(far); return lz > sz + 2.5 + lz * .004;
  }
  // ---------- rótulos (HTML sobre o canvas) ----------
  const labHost = document.createElement('div'); labHost.className = 'a3labs'; host.appendChild(labHost);
  const labSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); labSvg.setAttribute('class', 'a3svg'); labHost.appendChild(labSvg);
  const NAMARGEM = new Set(['giros', 'sulcos', 'tronco']); // nomes fora da peça, ligados por uma linha
  const labSets = {}; const pv = new THREE.Vector3(), cdir = new THREE.Vector3();
  function labels(name, items) {
    for (const l of labSets[name] || []) l.el.remove();
    for (const l of items) { const b = document.createElement('button'); l.mg = NAMARGEM.has(name); b.className = 'a3lab ' + (l.cls || '') + (l.mg ? ' mg' : ''); b.textContent = l.t; b.onclick = e => { e.stopPropagation(); l.onClick && l.onClick(); }; labHost.appendChild(b); l.el = b; }
    for (const l of items) { l.w = l.el.offsetWidth || l.t.length * 6.5 + 14; l.h = l.el.offsetHeight || 20; }
    labSets[name] = items; req();
  }
  function placeLabels() {
    const all = Object.values(labSets).flat(); if (!all.length) { labSvg.replaceChildren(); return; }
    const w = host.clientWidth, h = host.clientHeight, placed = [], fora = [];
    all.sort((a, b) => (b.pri || 0) - (a.pri || 0));
    for (const l of all) {
      let ok = !l.test || l.test();
      if (ok && l.n) { cdir.copy(cam.position).sub(l.p).normalize(); ok = cdir.dot(l.n) > .12; }
      if (ok && corte && corte.st.on && !l.onCut) ok = corte.keeps(l.p);
      if (ok) { pv.copy(l.p).project(cam); ok = pv.z < 1 && Math.abs(pv.x) < 1.02 && Math.abs(pv.y) < 1.02; }
      if (ok && occOk && occluded(pv)) ok = false;
      if (ok && l.mg) { l.px = (pv.x + 1) / 2 * w; l.py = (1 - pv.y) / 2 * h; fora.push(l); continue; }
      if (ok) {
        const x = Math.max(l.w / 2 + 8, Math.min(w - l.w / 2 - 8, (pv.x + 1) / 2 * w)), y = (1 - pv.y) / 2 * h, r = [x - l.w / 2 - 2, x + l.w / 2 + 2, y - 11, y + 11];
        if (w < 760 && placed.length >= 6) ok = false; else if (placed.some(q => !(r[1] < q[0] || r[0] > q[1] || r[3] < q[2] || r[2] > q[3]))) ok = false;
        else { placed.push(r); l.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
      }
      l.el.style.display = ok ? '' : 'none';
    }
    naMargem(fora, w, h);
  }
  // coloca os nomes nos dois lados da peça (no celular, em cima e embaixo) e traça a linha até o ponto
  function naMargem(L, w, h) {
    if (!L.length) { labSvg.replaceChildren(); return; }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const m of meshes) { if (!m.visible || m.material.opacity < .3) continue; const b = m.geometry.boundingBox; for (let k = 0; k < 8; k++) { pv.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld).project(cam); const X = (pv.x + 1) / 2 * w, Y = (1 - pv.y) / 2 * h; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, out = [], cel = w <= 1000, linhas = w < 760 ? 3 : 7, nomes = new Set();
    // um nome só por estrutura (as duas metades do encéfalo repetem o nome): fica o ponto mais perto da borda
    L.sort((a, b) => (b.pri || 0) - (a.pri || 0) || Math.abs(b.px - cx) - Math.abs(a.px - cx));
    L = L.filter(l => { const ok = !nomes.has(l.t); nomes.add(l.t); if (!ok) l.el.style.display = 'none'; return ok; });
    const mostra = (l, x, y, ax, ay) => { l.el.style.display = ''; l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; out.push(`<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${l.px.toFixed(1)}" y2="${l.py.toFixed(1)}"/><circle cx="${l.px.toFixed(1)}" cy="${l.py.toFixed(1)}" r="2.6"/>`); };
    if (!cel) {
      const pn = side.classList.contains('on') && w > 1000 && /camadas|encefalo/.test(side.dataset.p), e0 = pn ? (side.dataset.p === 'camadas' ? 590 : 384) : w > 1000 ? 226 : 20, d0 = w - (w > 1000 && fx.classList.contains('on') ? 384 : 24);
      for (const l of L) if (!l.lado || Math.abs(l.px - cx) > 24) l.lado = l.px < cx ? 'e' : 'd';
      for (const s of ['e', 'd']) {
        const g = L.filter(l => l.lado === s), sp = 25, ya = 92, yb = h - 100, max = Math.floor((yb - ya) / sp); g.slice(max).forEach(l => l.el.style.display = 'none');
        const G = g.slice(0, max).sort((a, b) => a.py - b.py); if (!G.length) continue; const mw = Math.max(...G.map(l => l.w));
        // nomes que se chocam formam um bloco centrado nos seus pontos
        const B = []; for (const l of G) { let b = { n: 1, m: l.py, L: [l] }; while (B.length && B.at(-1).m + (B.at(-1).n + b.n) * sp / 2 > b.m) { const a = B.pop(); b = { n: a.n + b.n, m: (a.m * a.n + b.m * b.n) / (a.n + b.n), L: a.L.concat(b.L) }; } B.push(b); }
        for (const b of B) b.L.forEach((l, i) => l.y = b.m + (i - (b.n - 1) / 2) * sp);
        let y = -1e9; for (const l of G) { l.y = Math.max(ya, l.y, y + sp); y = l.y; } let lim = yb; for (let i = G.length - 1; i >= 0; i--) { G[i].y = Math.min(G[i].y, lim); lim = G[i].y - sp; }
        const X = s === 'e' ? Math.max(e0 + mw, Math.min(x0 - 26, w * .5)) : Math.min(d0 - mw, Math.max(x1 + 26, w * .5));
        for (const l of G) mostra(l, s === 'e' ? X - l.w : X, l.y - l.h / 2, s === 'e' ? X + 6 : X - 6, l.y);
      }
    } else {
      for (const cima of [true, false]) {
        const base = cima ? Math.max(150, y0 - 14) : Math.min(h - 150, y1 + 14), teto = cima ? 76 : h - 66;
        for (const s of ['e', 'd']) {
          const g = L.filter(l => (l.py < cy) === cima && (l.px < cx) === (s === 'e')).slice(0, linhas).sort((a, b) => cima ? a.py - b.py : b.py - a.py).reverse(); let y = base;
          for (const l of g) { const yt = cima ? y - l.h : y; if (cima ? yt < teto : yt + l.h > teto) { l.el.style.display = 'none'; continue; } const x = s === 'e' ? 16 : w - 16 - l.w; mostra(l, x, yt, Math.max(x + 6, Math.min(x + l.w - 6, l.px)), cima ? yt + l.h : yt); y = cima ? yt - 7 : yt + l.h + 7; l.ok = 1; }
          L.filter(l => (l.py < cy) === cima && (l.px < cx) === (s === 'e') && !g.includes(l)).forEach(l => l.el.style.display = 'none');
        }
      }
    }
    labSvg.innerHTML = out.join('');
  }

  // ---------- malhas ----------
  const meshes = []; const byKey = {}; const byId = {}; const loaded = {}; const sysOn = { esq: true, art: true }; let region = '';
  const mats = {};
  const baseColor = m => { if (m.s === 'car') return veinish(m.k) ? '#3f6fb5' : m.k === 'coracao' ? '#b04a3e' : '#c4392f'; if (m.k === 'ventriculos' || m.k === 'plexo-corioide') return '#5f9fd4'; if (m.s === 'ner' && /substancia-branca|corpo-caloso|capsula|fornice|comissura/.test(m.k)) return '#f2ece4'; if (m.s === 'ner' && /nucleo|putame|globo|talamo|amigdal|hipocampo/.test(m.k)) return '#c98b86'; return SYS[m.s][1]; };
  const saiu = () => morto || !v.isConnected;
  async function loadGroup(g) {
    if (loaded[g]) return loaded[g];
    loaded[g] = (async () => {
      const info = man.groups[g]; $('#a3l', v).style.display = ''; $('#ltx', v).textContent = GLABEL[g] + ' · ' + (info.bytes / 1e6).toFixed(1) + ' MB';
      const buf = { buffer: await baixaB64(info.file, info.b64, got => { const b = $('#lbar', v); if (b) b.style.width = Math.min(100, 100 * got / info.b64) + '%'; }) }; if (saiu()) return; const pausa = fatias();
      const dv = new DataView(buf.buffer); let p = 4; const n = dv.getUint32(p, true); p += 4;
      const mn = [dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true)]; p += 12;
      const ex = [dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true)]; p += 12;
      for (let i = 0; i < n; i++) {
        await pausa(); if (saiu()) return; // uma fatia por vez: a tela continua respondendo
        const nv = dv.getUint32(p, true), ni = dv.getUint32(p + 4, true), i32 = dv.getUint8(p + 8); p += 12;
        const q = new Uint16Array(buf.buffer, p, nv * 3); p += nv * 6; p = (p + 3) & ~3;
        const pos = new Float32Array(nv * 3); for (let j = 0; j < nv * 3; j += 3) { pos[j] = mn[0] + q[j] / 65535 * ex[0]; pos[j + 1] = mn[1] + q[j + 1] / 65535 * ex[1]; pos[j + 2] = mn[2] + q[j + 2] / 65535 * ex[2]; }
        const idx = i32 ? new Uint32Array(buf.buffer.slice(p, p + ni * 4)) : new Uint16Array(buf.buffer.slice(p, p + ni * 2)); p += ni * (i32 ? 4 : 2); p = (p + 3) & ~3;
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
        const meta = info.meshes[i];
        const mat = new THREE.MeshStandardMaterial({ color: baseColor(meta), roughness: meta.s === 'esq' ? .72 : meta.s === 'ner' ? .58 : .5, metalness: 0, envMapIntensity: meta.s === "esq" ? .55 : .85, transparent: false, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat); mesh.userData = { ...meta, base: mat.color.clone(), base0: mat.color.clone() };
        if (meta.s === 'mus' && S.st.settings.gesso) mesh.userData.base = new THREE.Color(GESSO); mat.color.copy(mesh.userData.base);
        mesh.visible = !!sysOn[meta.s] && !region && !iso && !chal && !(neuro && neuro.st.on) && !(tronco && tronco.st.on); if (mesh.visible && i % Math.ceil(n / 5) === 0) req(); // o corpo vai aparecendo enquanto monta
        scene.add(mesh); meshes.push(mesh); (byKey[meta.k] ||= []).push(mesh); byId[meta.id] = mesh;
      }
      $('#a3l', v).style.display = 'none'; corte && corte.clipAll(); applyVis(); paintSys(); req();
    })();
    return loaded[g];
  }

  // ---------- visibilidade ----------
  const hooks = {}; let corte = null, neuro = null, tronco = null;
  const hidden = new Set(); let iso = null; const transp = new Set(); const ghost = new Set(); let opM = 1, opE = 1;
  function applyVis() {
    for (const m of meshes) {
      const d = m.userData;
      let vis = !!sysOn[d.s] && (!region || d.r === region) && !hidden.has(m.uuid);
      if (iso) vis = iso.has(m.uuid);
      if (chal && chal.sysSet && !chal.sysSet.has(d.s)) vis = false;
      if (vis && hooks.vis && !iso) vis = hooks.vis(m);
      m.visible = vis;
      let op = ghost.has(m.uuid) ? (d.s === 'ner' ? .05 : .1) : transp.has(m.uuid) ? .22 : d.s === 'mus' ? opM : (d.s === 'esq' || d.s === 'art') ? opE : 1;
      if (hooks.op) op = hooks.op(m, op);
      m.material.opacity = op; m.material.transparent = op < 1; m.material.depthWrite = op >= .99;
      m.renderOrder = op < 1 ? 2 : 0;
    }
    paintAcid(); hooks.after && hooks.after(); corte && corte.update();
    req();
  }
  function paintSys() {
    const cnt = {}; for (const g of Object.values(man.groups)) for (const m of g.meshes) cnt[m.s] = (cnt[m.s] || 0) + 1;
    $('#a3sys', v).innerHTML = Object.entries(SYS).filter(([k]) => cnt[k]).map(([k, [n, c, g]]) => `<label><input type="checkbox" data-s="${k}" ${sysOn[k] ? 'checked' : ''}>${n}</label>`).join('');
    $$('#a3sys input', v).forEach(i => i.onchange = async () => { const s = i.dataset.s, liga = i.checked; if (liga && s !== 'ner' && tronco && tronco.st.on) { tronco.sair(); } sysOn[s] = liga; paintSys(); if (liga) await loadGroup(SYS[s][2]); applyVis(); });
  }

  // ---------- câmera ----------
  const center = new THREE.Vector3(0, 900, 0); let radius = 1000;
  function frame(box, dir) {
    const c = box.getCenter(new THREE.Vector3()); const s = box.getSize(new THREE.Vector3());
    const d = (dir || cam.position.clone().sub(ctr.target)).clone().normalize();
    const up = Math.abs(d.y) > .9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(up, d).normalize(); const up2 = new THREE.Vector3().crossVectors(d, right);
    const corners = []; for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z).sub(c));
    const w = Math.max(...corners.map(p => Math.abs(p.dot(right)))), h = Math.max(...corners.map(p => Math.abs(p.dot(up2)))), dep = Math.max(...corners.map(p => Math.abs(p.dot(d))));
    const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const dist = Math.max(h / tv, w / (tv * cam.aspect), 110) * ((neuro && neuro.st.on) || (tronco && tronco.st.on) ? (host.clientWidth > 1000 ? 1.5 : 1.3) : 1.18) + dep;
    ctr.target.copy(c); cam.position.copy(c).add(d.multiplyScalar(dist)); cam.near = Math.max(1, dist / 100); cam.far = dist * 20; cam.updateProjectionMatrix(); ctr.update(); desloca();
  }
  const boxOf = list => { const b = new THREE.Box3(); for (const m of list) if (m.visible || list.length < 5) b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); return b; };
  const visBox = () => boxOf(meshes.filter(m => m.visible));
  const DIRS = { ant: [0, 0, 1], post: [0, 0, -1], latd: [-1, 0, 0], late: [1, 0, 0], sup: [0, 1, -.001], inf: [0, -1, .001] };
  $('#a3v', v).onclick = e => { const b = e.target.closest('[data-v]'); if (b) frame(visBox(), new THREE.Vector3(...DIRS[b.dataset.v]).normalize()); };
  $('#a3reg', v).onchange = e => { region = e.target.value; applyVis(); frame(visBox()); };

  // ---------- seleção e ficha ----------
  let sel = null; const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
  let lastHit = null;
  function pickAt(x, y) {
    const r = cvs.getBoundingClientRect(); ptr.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam);
    const caps = corte && corte.st.on ? corte.capG.children : [];
    const first = list => ray.intersectObjects(list, false).find(h => h.object.userData.cap || !corte || corte.keeps(h.point));
    const hit = first(meshes.filter(m => m.visible && m.material.opacity > .3).concat(caps)) || first(meshes.filter(m => m.visible));
    lastHit = hit ? hit.point.clone() : null; return hit ? (hit.object.userData.cap ? hit.object.userData.src : hit.object) : null;
  }
  function pickAcid(x, y) { if (!acG.visible) return null; const r = cvs.getBoundingClientRect(); ptr.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(acG.children.filter(c => c.visible && c.userData.acid), false)[0]; if (!h) return null; const b = pickAt(x, y); if (b && lastHit && lastHit.distanceTo(cam.position) + 2 < h.distance && !(b.userData.s === 'esq' || b.userData.s === 'art')) return null; return h.object.userData.acid; }
  function highlight() {
    for (const m of meshes) { m.material.emissive.setHex(0x000000); m.material.color.copy(m.userData.base); }
    if (sel) for (const m of group(sel)) { m.material.emissive.set('#5a1c0a'); m.material.emissive.multiplyScalar(.35); m.material.color.set(m.userData.s === 'mus' && !S.st.settings.gesso ? '#f2b04a' : CORAL); }
    corte && corte.st.on && corte.update(); req();
  }
  function showFx(html) { atl.classList.remove('nofx'); fx.style.display = ''; fx.classList.add('on'); fx.innerHTML = html; return fx; }
  function closeFx() { atl.classList.add('nofx'); fx.style.display = 'none'; fx.classList.remove('on'); }
  const group = m => (byKey[m.userData.k] || []).filter(x => x.userData.side === m.userData.side || !m.userData.side);
  function select(m, focus) {
    sel = m; highlight();
    if (!m) { atl.classList.add('nofx'); fx.style.display = 'none'; fx.classList.remove('on'); return; }
    atl.classList.remove('nofx'); fx.style.display = ''; fx.classList.add('on');
    fx.innerHTML = ficha(m.userData); fx.querySelector('[data-x]').onclick = () => select(null); hooks.fichaWire && hooks.fichaWire(fx, m.userData);
    fx.querySelectorAll('[data-acid]').forEach(b => b.onclick = () => goAcid(b.dataset.acid));
    const ai = fx.querySelector('[data-ai]'); if (ai) ai.onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Explique a estrutura "${m.userData.n}" (${SYS[m.userData.s][0]}): localização, relações, irrigação, inervação e correlação clínica.`); };
    if (focus) frame(boxOf(group(m)));
  }
  // fichas próprias de malhas que dividem a mesma chave (ex.: cada osso do carpo dentro de 'carpo'): campo nm em structures.json
  const porNome = Object.fromEntries(Object.values(st.s).filter(x => x.nm).map(x => [x.nm, x]));
  function ficha(d) {
    const M = mu.m.find(x => x.id === d.k); const s = porNome[d.n] || st.s[d.k] || {}; const r = s.ref ? ne.p.find(p => p.id === s.ref) : null;
    const side = d.side === 'D' ? 'direito' : d.side === 'E' ? 'esquerdo' : '';
    const row = (l, t) => t ? `<div><b>${l}</b>${esc(t)}</div>` : '';
    let body = '';
    const rel = M ? la.l.filter(l => l.t === 'fixa' && norm(l.c).includes(norm(M.n).split(' ').slice(0, 2).join(' '))) : [];
    const relH = rel.length ? `<div><b>Acidentes ósseos onde se fixa</b><div class="atl" style="margin-top:4px">${rel.map(l => `<button class="chip" data-acid="${l.id}">${esc(l.n)}</button>`).join('')}</div></div>` : '';
    if (M) body = relH + row('Nome em latim', M.lat) + row('Sistema', 'Muscular · ' + mu.grupos[M.g]) + row('Origem', M.o) + row('Inserção', M.i) + row('Inervação', M.nv + (M.rz ? ` (${M.rz})` : '')) + row('Função', M.a) + row('Irrigação', M.ir) + row('Correlação clínica', M.cl) + row('Variação', M.var);
    else body = row('Nome em latim', s.lat) + row('Sistema', SYS[d.s][0]) + row('Localização', s.loc || (r && r.loc)) + row('Características morfológicas', s.mor) + row('Função', s.fun || (r && r.f)) + row('Origem embriológica', r && r.e) + row('Relações anatômicas', s.rel) + row('Irrigação', s.irr) + row('Inervação', s.inv) + row('Correlação clínica', s.cl || (r && r.cl)) + row('Nota', s.nota);
    if (hooks.ficha && d.s === 'ner') { const extra = hooks.ficha(d, !!(s.cl || (r && r.cl))); if (extra) body = extra + body.replace(/<div><b>Localização<\/b>[^<]*<\/div>/, ''); }
    if (!body.replace(/<[^>]+>/g, '').trim()) body = '<p class="mut">Ficha ainda não escrita.</p>';
    const func = M ? M.a : s.fun || (r && r.f), nerv = M ? M.nv + (M.rz ? ` (${M.rz})` : '') : s.inv;
    return `<button class="btn g s fx-x" data-x>Fechar</button><div><h2 class="nome">${esc(M ? M.n : (s.n || d.n))}</h2><p class="mut" style="font-size:15px;margin-top:4px">${esc(SYS[d.s][0])}${side ? ', lado ' + side : ''}</p></div>${func ? `<p>${esc(func)}</p>` : ''}${nerv && M ? `<p>${esc(nerv)}</p>` : ''}
    <div class="ac"><button class="btn g s" data-a="iso">${iso ? 'Ver o resto' : 'Isolar'}</button><button class="btn g s" data-a="hide">Ocultar</button><button class="btn g s" data-a="tr">${transp.has((byId[d.id] || {}).uuid) ? 'Opaco' : 'Transparente'}</button><button class="btn g s" data-a="focus">Aproximar</button></div>
    <details><summary>Ficha completa</summary><div class="kv">${body}</div><button class="btn g s" data-ai style="margin-top:14px">Explicar com o assistente</button></details>`;
  }
  let down = null;
  cvs.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
  cvs.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null;
    if (marking) return markAt(e.clientX, e.clientY);
    if (!chal) { const a = pickAcid(e.clientX, e.clientY); if (a) return showAcid(a); }
    const m = pickAt(e.clientX, e.clientY);
    if (!chal && hooks.click && hooks.click(m, lastHit)) return;
    if (chal) return chalClick(m);
    if (m && $('#peel', v).checked) { for (const x of group(m)) hidden.add(x.uuid); applyVis(); return; }
    select(m, false);
  });
  let tipT = 0; const tip = $('#tip', v);
  cvs.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || chal) { tip.style.display = 'none'; return; } const now = performance.now(); if (now - tipT < 70) return; tipT = now; const a = pickAcid(e.clientX, e.clientY); const m = pickAt(e.clientX, e.clientY); const r = host.getBoundingClientRect(); const ht = !a && m && hooks.tip ? hooks.tip(m, lastHit) : null; if (a || m) { tip.textContent = a ? LA[a].n : ht || m.userData.n; tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.style.display = 'block'; } else tip.style.display = 'none'; });
  cvs.addEventListener('pointerleave', () => tip.style.display = 'none');
  fx.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || !sel) return; const g = group(sel);
    if (b.dataset.a === 'iso') { iso = iso ? null : new Set(g.map(m => m.uuid)); b.textContent = iso ? 'Ver o resto' : 'Isolar'; applyVis(); if (iso) frame(boxOf(g)); }
    if (b.dataset.a === 'hide') { g.forEach(m => hidden.add(m.uuid)); select(null); applyVis(); }
    if (b.dataset.a === 'tr') { const on = !transp.has(g[0].uuid); g.forEach(m => on ? transp.add(m.uuid) : transp.delete(m.uuid)); b.textContent = on ? 'Opaco' : 'Transparente'; applyVis(); }
    if (b.dataset.a === 'focus') frame(boxOf(g));
  });
  $('#showAll', v).onclick = () => { region = ''; $('#a3reg', v).value = ''; hidden.clear(); transp.clear(); ghost.clear(); iso = null; applyVis(); frame(visBox()); };
  $('#natu', v).onchange = e => { S.st.settings.gesso = e.target.checked; save(); for (const m of meshes) if (m.userData.s === 'mus') m.userData.base = e.target.checked ? new THREE.Color(GESSO) : m.userData.base0.clone(); highlight(); };
  $('#opM', v).oninput = e => { opM = +e.target.value; applyVis(); };
  $('#opE', v).oninput = e => { opE = +e.target.value; applyVis(); };

  // ---------- busca ----------
  const names = []; const seenN = new Set();
  for (const [g, info] of Object.entries(man.groups)) for (const m of info.meshes) { const nm = (mu.m.find(x => x.id === m.k) ? 'M. ' + mu.m.find(x => x.id === m.k).n : (st.s[m.k] || {}).n) || m.n; const id = m.k; if (!seenN.has(id)) { seenN.add(id); names.push({ k: m.k, n: nm, g, s: m.s, q: norm(nm + ' ' + m.n) }); } }
  if (EN) { const seenS = new Set(); for (const s of EN.sulcos) if (!seenS.has(s.id)) { seenS.add(s.id); names.push({ k: 'sulco:' + s.id, n: s.n, g: 'neuro', s: 'ner', q: norm(s.n + ' sulco') }); } }
  const q = $('#a3q', v), qr = $('#a3r', v);
  q.oninput = () => { const t = norm(q.value); if (!t) return qr.classList.remove('on'); const h = names.filter(x => x.q.includes(t)).slice(0, 10); qr.innerHTML = h.length ? h.map(x => `<button data-k="${x.k}"><b>${esc(x.n)}</b><span class="k">${esc(SYS[x.s][0])}</span></button>`).join('') : '<div class="empty sm">Nada encontrado</div>'; qr.classList.add('on'); };
  qr.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; qr.classList.remove('on'); q.value = ''; goKey(b.dataset.k); painel(''); };
  async function goKey(k) {
    if (k.startsWith('sulco:')) return neuro && neuro.goSulco(k.slice(6));
    if (k === 'encefalo') return neuro && neuro.entrar();
    const g = Object.entries(man.groups).find(([, i]) => i.meshes.some(m => m.k === k)); if (!g) return toast('Estrutura não encontrada no modelo'); if (tronco && tronco.st.on) tronco.sair();
    const s = g[1].meshes.find(m => m.k === k).s; sysOn[s] = true; await loadGroup(g[0]); region = ''; $('#a3reg', v).value = ''; paintSys(); applyVis();
    const list = byKey[k] || []; iso = null; for (const x of list) { hidden.delete(x.uuid); transp.delete(x.uuid); }
    const big = a => a.slice().sort((x, y) => y.geometry.boundingSphere.radius - x.geometry.boundingSphere.radius)[0];
    const b0 = big(list); const right = b0 && b0.userData.side ? list.filter(x => x.userData.side === 'D') : [];
    const m = right.length ? big(right) : b0;
    if (m) {
      const g = new Set(group(m).map(x => x.uuid)); ghost.clear();
      // deixa translúcido o que cobre a estrutura, para ela aparecer mesmo se for profunda
      for (const x of meshes) if (!g.has(x.uuid)) ghost.add(x.uuid);
      applyVis(); select(m, true); toast('Estruturas ao redor ficaram translúcidas. Use "Mostrar tudo" para restaurar.');
    }
  }

  // ---------- Desafio 3D ----------
  let chal = null, ctimer = null, espera = 0, morto = false;
  // pausa entre uma pergunta e outra: o relógio para e os toques não contam
  const depois = (fn, ms) => { clearInterval(ctimer); clearTimeout(espera); if (chal) chal.pausa = true; espera = setTimeout(() => { if (!chal || morto) return; chal.pausa = false; fn(); }, ms); };
  const soCorpo = () => { if (tronco && tronco.st.on) tronco.sair(); if (neuro && neuro.st.on) neuro.sair(); };
  const paintRank = () => { const R = [...S.st.challenges].sort((a, b) => b.score - a.score).slice(0, 5); $('#rank', v).innerHTML = R.length ? `<b>Seu ranking</b><ol style="margin:6px 0 0;padding-left:18px">${R.map(r => `<li class="num">${r.score} pts · ${esc(r.label)} · ${r.ok}/${r.n}</li>`).join('')}</ol>` : '<span class="mut">Sem desafios ainda.</span>'; };
  paintRank();
  $('#chalBtn', v).onclick = () => {
    const m = modal(`<h2>Desafio 3D</h2><p class="mut sm">O sistema pede uma estrutura; encontre-a girando e aproximando o modelo, e clique nela.</p><div class="grid" style="margin:14px 0">
    <label class="f">Conteúdo<div class="seg" id="cs">${[['esq', 'Ossos'], ['acid', 'Acidentes ósseos'], ['mus', 'Músculos'], ['ner', 'Encéfalo'], ['vis', 'Vísceras e vasos']].map(([k, n], i) => `<button class="${i === 0 ? 'on' : ''}" data-v="${k}">${n}</button>`).join('')}</div></label>
    <label class="f">Região<select class="in" id="cr">${REG.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
    <label class="f">Dificuldade<div class="seg" id="cd">${[['1', 'Fácil'], ['2', 'Médio'], ['3', 'Difícil']].map(([k, n], i) => `<button class="${i === 1 ? 'on' : ''}" data-v="${k}">${n}</button>`).join('')}</div><span class="xs mut">Fácil: estruturas grandes, 45 s e 3 tentativas. Médio: 30 s e 2 tentativas. Difícil: estruturas pequenas, 20 s e 1 tentativa.</span></label></div>
    <div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="cgo">Começar</button></div>`);
    ['cs', 'cd'].forEach(id => m.el.querySelectorAll('#' + id + ' button').forEach(b => b.onclick = () => m.el.querySelectorAll('#' + id + ' button').forEach(x => x.classList.toggle('on', x === b))));
    m.el.querySelector('#cgo').onclick = async () => { const s = m.el.querySelector('#cs .on').dataset.v, r = m.el.querySelector('#cr').value, d = +m.el.querySelector('#cd .on').dataset.v; m.close(); await startChal(s, r, d); };
  };
  async function startChal(s, r, d) {
    painel(''); soCorpo(); closeFx();
    if (s === 'acid') return startAcidChal(d);
    const sysSet = new Set(s === 'vis' ? ['car', 'res', 'dig', 'uri', 'gen', 'end', 'lin'] : s === 'esq' ? ['esq'] : s === 'mus' ? ['mus'] : ['ner']);
    for (const x of sysSet) { sysOn[x] = true; await loadGroup(SYS[x][2]); }
    if (s === 'mus') { sysOn.esq = true; }
    region = r; $('#a3reg', v).value = r; hidden.clear(); iso = null; transp.clear(); ghost.clear(); select(null); paintSys();
    const cand = Object.entries(byKey).map(([k, ms]) => ({ k, ms, r: ms[0].userData.r, s: ms[0].userData.s, size: Math.max(...ms.map(m => m.geometry.boundingSphere.radius)) })).filter(x => sysSet.has(x.s) && (!r || x.r === r));
    cand.sort((a, b) => b.size - a.size);
    const cut = d === 1 ? cand.slice(0, Math.max(8, Math.ceil(cand.length * .45))) : d === 3 ? cand.slice(Math.floor(cand.length * .35)) : cand;
    const n = d === 1 ? 8 : d === 2 ? 10 : 12;
    const targets = shuffle(cut).slice(0, n);
    if (targets.length < 3) return toast('Poucas estruturas nessa combinação; escolha outra região');
    const label = `${{ esq: 'Ossos', mus: 'Músculos', ner: 'Encéfalo', vis: 'Vísceras' }[s]}${r ? ' · ' + REG.find(x => x[0] === r)[1] : ''} · ${['', 'fácil', 'médio', 'difícil'][d]}`;
    chal = { sysSet: new Set([...sysSet, ...(s === 'mus' ? ['esq'] : [])]), targets, i: 0, score: 0, ok: 0, streak: 0, best: 0, d, label, t0: Date.now(), tries: 0 };
    applyVis(); frame(visBox(), new THREE.Vector3(0, 0, 1));
    host.insertAdjacentHTML('beforeend', `<div class="chal" id="chal"></div>`);
    nextTarget();
  }
  const nameOf = k => (mu.m.find(x => x.id === k) ? 'M. ' + mu.m.find(x => x.id === k).n : (st.s[k] || {}).n) || byKey[k][0].userData.n;
  function nextTarget() {
    clearInterval(ctimer); if (!chal || morto) return;
    if (chal.i >= chal.targets.length) return endChal();
    chal.tries = [0, 3, 2, 1][chal.d]; chal.left = [0, 45, 30, 20][chal.d];
    paintChal();
    ctimer = setInterval(() => { chal.left--; paintChal(); if (chal.left <= 0) miss(true); }, 1000);
  }
  function paintChal(msg = '') {
    const t = chal.targets[chal.i]; const el = $('#chal', v); if (!el) return;
    el.innerHTML = `<div class="q"><span>Encontre (${chal.i + 1}/${chal.targets.length})</span><b>${esc(chal.acid ? nameOfAc(t.k) : nameOf(t.k))}</b>${msg ? `<span style="color:var(--bad);margin-top:2px">${esc(msg)}</span>` : ''}</div><div class="st"><span title="Tempo" class="${chal.left <= 5 ? 'timer low' : 'timer'}">${chal.left}s</span><span title="Pontos">${chal.score} pts</span><span title="Sequência">x${chal.streak}</span><span title="Tentativas">${'●'.repeat(chal.tries)}</span></div><button class="btn s" id="cq">Sair</button>`;
    el.querySelector('#cq').onclick = () => endChal(true);
  }
  function flash(list, color) { for (const m of list) { m.material.emissive.set(color); m.material.emissive.multiplyScalar(.7); } req(); setTimeout(() => { for (const m of list) m.material.emissive.setHex(0); req(); }, 900); }
  function chalClick(m) {
    if (!chal || !m || chal.pausa) return; const t = chal.targets[chal.i];
    if (chal.acid) return acidClick(t);
    if (m.userData.k === t.k) {
      chal.streak++; chal.best = Math.max(chal.best, chal.streak); chal.ok++;
      const pts = Math.round((100 + chal.left * 4) * (1 + .1 * (chal.streak - 1)) * [0, 1, 1.2, 1.5][chal.d]); chal.score += pts;
      flash(t.ms, '#1d7f55'); master(t.k, true, { name: nameOf(t.k), src: '3d' }); log('3d', { name: nameOf(t.k), ok: true });
      toast(`Correto: +${pts} pontos`); chal.i++; depois(nextTarget, 500);
    } else { chal.tries--; flash([m], '#b83a35'); if (chal.tries <= 0) miss(false, m); else paintChal(`Você clicou em: ${m.userData.n}`); }
  }
  function miss(timeout, m) {
    clearInterval(ctimer); const t = chal.targets[chal.i]; chal.streak = 0;
    if (chal.acid) return acidMiss(t, timeout);
    master(t.k, false, { name: nameOf(t.k), src: '3d' }); log('3d', { name: nameOf(t.k), ok: false });
    flash(t.ms, '#1d7f55'); frame(boxOf(t.ms));
    toast(timeout ? `Tempo esgotado. Esta é: ${nameOf(t.k)}` : `Era esta: ${nameOf(t.k)}`);
    chal.i++; depois(() => { frame(visBox(), new THREE.Vector3(0, 0, 1)); nextTarget(); }, 1800);
  }
  function endChal(quit) {
    clearInterval(ctimer); clearTimeout(espera); const c = chal; chal = null; $('#chal', v)?.remove(); acChal = null; if (c && c.acid) hidden.clear(); applyVis();
    if (!c) return;
    const rec = { t: Date.now(), label: c.label, score: c.score, ok: c.ok, n: quit ? c.i : c.targets.length, best: c.best, dur: Math.round((Date.now() - c.t0) / 1000) };
    if (rec.n) { S.st.challenges.unshift(rec); S.st.challenges.length = Math.min(S.st.challenges.length, 50); log('chal', { title: 'Desafio 3D · ' + c.label, score: c.score }); save(); }
    paintRank();
    if (rec.n) modal(`<h2>${c.ok} de ${rec.n}</h2><p class="mut">${c.score} pontos, maior sequência ${c.best}, ${Math.floor(rec.dur / 60)} min ${rec.dur % 60} s</p><p class="mut">${esc(c.label)}</p><div class="row"><span class="sp"></span><button class="btn p" data-close>Fechar</button></div>`);
  }


  // ---------- Acidentes ósseos no modelo ----------
  const acG = new THREE.Group(); acG.visible = false; scene.add(acG);
  const acMat = new THREE.MeshStandardMaterial({ color: '#dc6a45', emissive: '#7a2410', emissiveIntensity: .35, transparent: true, opacity: .42, depthWrite: false, roughness: .5 });
  const acMatSel = new THREE.MeshStandardMaterial({ color: '#ffb020', emissive: '#8a5200', emissiveIntensity: .6, transparent: true, opacity: .75, depthWrite: false });
  const dotMat = new THREE.MeshBasicMaterial({ color: '#7a1f0c' });
  let acSel = null, acChal = null, marking = null;
  function buildAcid() {
    for (const c of [...acG.children]) { acG.remove(c); c.geometry.dispose(); }
    for (const [id, a] of Object.entries(acPos())) {
      if (!LA[id]) continue;
      const sph = new THREE.Mesh(new THREE.SphereGeometry(Math.max(3, a.r * .8), 24, 16), id === acSel ? acMatSel : acMat);
      sph.position.set(...a.p); sph.userData = { acid: id, m: a.m }; sph.renderOrder = 5; acG.add(sph);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), dotMat); dot.position.set(...a.p); dot.userData = { m: a.m, dot: id }; dot.renderOrder = 6; acG.add(dot);
    }
    $('#acCnt', v).textContent = `(${Object.keys(acPos()).filter(k => LA[k]).length} de ${la.l.length})`;
    paintAcid();
  }
  function paintAcid() {
    if (!acG) return;
    for (const c of acG.children) { const b = c.userData.m && byId[c.userData.m]; const id = c.userData.acid || c.userData.dot; c.visible = acChal ? (acChal.show === id) : (!b || (b.visible && !ghost.has(b.uuid)) || id === acSel); if (c.userData.acid) c.material = id === acSel || (acChal && acChal.show === id) ? acMatSel : acMat; }
    req();
  }
  function setAcid(on) { acG.visible = on; $('#acOn', v).checked = on; if (on && !acG.children.length) buildAcid(); paintAcid(); }
  $('#acOn', v).onchange = e => { setAcid(e.target.checked); if (e.target.checked) toast('Toque numa marcação laranja para ver o que passa ou se fixa ali'); };
  function acidFicha(id) {
    const l = LA[id], a = acPos()[id], row = (t, x) => x ? `<div><b>${t}</b>${esc(x)}</div>` : '';
    return `<button class="btn g s fx-x" data-x>Fechar</button><div><h2 class="nome">${esc(l.n)}</h2><p class="mut" style="font-size:15px;margin-top:4px">${esc(l.osso)}</p></div>
    <div class="kv">${row(l.t === 'passa' ? 'O que passa' : l.t === 'ref' ? 'O que é e com o que se relaciona' : 'O que se fixa', l.c)}${row('Correlação clínica', l.cl)}
    ${a ? `<div><b>Marcação no modelo</b><span class="xs mut">${a.meu ? 'Marcada por você (vale no lugar da marcação original).' : 'Calculada a partir do próprio modelo (' + esc(a.como || '') + '); lado direito.'}${a.solto ? ' Região aproximada entre estruturas.' : ''}</span></div>` : `<div><b>Marcação no modelo</b><span class="xs mut">${isOff(id) ? 'Marcação original retirada por você (estava errada).' : 'Ainda sem posição no modelo 3D.'}</span></div>`}${S.st.acidRev[id] && S.st.acidRev[id].v ? `<div><b>Sinalizado para revisão</b><span class="xs mut">${esc(S.st.acidRev[id].nota || 'Você marcou este acidente para conferir.')}</span></div>` : ''}</div>
    <div class="row"><button class="btn s" data-mark>${a ? (a.meu ? 'Remarcar' : 'Marcar outro ponto') : 'Marcar no modelo'}</button>${a && a.meu ? `<button class="btn s g" data-unmark>Apagar minha marcação</button>` : ''}${a && !a.meu ? `<button class="btn s g" data-off>Retirar: está errada</button>` : ''}${!a && isOff(id) ? `<button class="btn s g" data-restore>Restaurar a original</button>` : ''}<button class="btn s g" data-flag>${S.st.acidRev[id] && S.st.acidRev[id].v ? 'Tirar sinalização' : 'Sinalizar para revisão'}</button><button class="btn s" data-ai>Explicar</button></div>${revBar()}`;
  }
  let revisao = null; // modo "revisar marcações um por um"
  const revBar = () => revisao ? `<div class="row" style="margin-top:8px"><button class="btn s" data-rv="-1">Anterior</button><span class="xs mut" style="flex:1;text-align:center">Revisão ${revisao.i + 1} de ${revisao.ids.length}</span><button class="btn s" data-rv="1">Próximo</button><button class="btn s g" data-rv="0">Sair</button></div>` : '';
  function showAcid(id, focus) {
    acSel = id; select(null); paintAcid();
    atl.classList.remove('nofx'); fx.style.display = ''; fx.classList.add('on'); fx.innerHTML = acidFicha(id);
    fx.querySelector('[data-x]').onclick = () => { acSel = null; paintAcid(); select(null); };
    fx.querySelector('[data-ai]').onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Explique o acidente ósseo "${LA[id].n}" (${LA[id].osso}): onde fica, ${LA[id].t === 'passa' ? 'o que passa por ele' : LA[id].t === 'ref' ? 'com o que se articula ou se relaciona' : 'o que se fixa nele'} e a importância clínica.`); };
    fx.querySelector('[data-mark]').onclick = () => startMark(id);
    const u = fx.querySelector('[data-unmark]'); if (u) u.onclick = () => { S.st.acid3d[id] = { apagado: true, t: Date.now() }; save(); buildAcid(); showAcid(id); };
    const fo = fx.querySelector('[data-off]'); if (fo) fo.onclick = () => { S.st.acidOff[id] = { t: Date.now(), v: true }; save(); buildAcid(); showAcid(id); toast('Marcação retirada. Dá para restaurar quando quiser.'); };
    const fr = fx.querySelector('[data-restore]'); if (fr) fr.onclick = () => { S.st.acidOff[id] = { t: Date.now(), v: false }; save(); buildAcid(); showAcid(id, true); };
    fx.querySelector('[data-flag]').onclick = () => { const on = !(S.st.acidRev[id] && S.st.acidRev[id].v); S.st.acidRev[id] = { t: Date.now(), v: on, nota: on ? (prompt('O que parece errado? (opcional)') || '') : '' }; save(); showAcid(id); };
    const rb = fx.querySelector('[data-rv]'); if (rb) fx.querySelectorAll('[data-rv]').forEach(b => b.onclick = async () => { const d = +b.dataset.rv; if (!d) { revisao = null; return showAcid(id); } revisao.i = (revisao.i + d + revisao.ids.length) % revisao.ids.length; await goAcid(revisao.ids[revisao.i]); });
    log('acid3d', { name: LA[id].n });
    const a = acPos()[id];
    if (focus && a) { const c = new THREE.Vector3(...a.p); const b = new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(90, 90, 90)); const bm = byId[a.m]; frame(bm ? b.union(new THREE.Box3().setFromCenterAndSize(c, bm.geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(.5))) : b, new THREE.Vector3(...viewDir(a))); }
  }
  // direção de câmera que olha a marcação de frente (do centro do osso para o ponto)
  function viewDir(a) { const bm = byId[a.m]; if (!bm) return [0, 0, 1]; const c = bm.geometry.boundingBox.getCenter(new THREE.Vector3()); const d = new THREE.Vector3(...a.p).sub(c); d.y = 0; if (d.length() < 3) d.set(bm.userData.side === 'E' ? 1 : -1, 0, 0); d.normalize(); return [d.x, .3, d.z]; }
  async function goAcid(id) {
    soCorpo(); const a = acPos()[id]; sysOn.esq = true; sysOn.art = true; await loadGroup('esqueleto'); region = ''; $('#a3reg', v).value = ''; paintSys();
    setAcid(true); ghost.clear(); hidden.clear(); iso = null;
    if (a && byId[a.m]) { const keep = new Set((byKey[byId[a.m].userData.k] || []).filter(x => x.userData.side === byId[a.m].userData.side || !x.userData.side).map(x => x.uuid)); for (const x of meshes) if (!keep.has(x.uuid)) ghost.add(x.uuid); }
    applyVis(); showAcid(id, true);
  }
  // marcação feita pelo estudante (fica no seu progresso; "Exportar" copia para enviar à monitoria)
  function startMark(id) {
    marking = id; setAcid(true); if (mqA.matches) closeFx();
    host.insertAdjacentHTML('beforeend', `<div class="chal" id="mk"><div class="q"><span>Marcar no modelo</span><b>${esc(LA[id].n)}</b><span class="xs mut">Toque no ponto exato do osso.</span></div><button class="btn s" id="mkx">Cancelar</button></div>`);
    $('#mkx', v).onclick = () => { marking = null; $('#mk', v)?.remove(); };
  }
  function markAt(x, y) {
    const m = pickAt(x, y); if (!m || !lastHit) return toast('Toque sobre um osso');
    if (!(m.userData.s === 'esq' || m.userData.s === 'art')) return toast('Toque sobre um osso (os músculos podem ficar translúcidos pelo painel)');
    const id = marking; marking = null; $('#mk', v)?.remove();
    S.st.acid3d[id] = { m: m.userData.id, p: lastHit.toArray().map(n => Math.round(n * 10) / 10), r: 6, como: 'marcado por você', t: Date.now() };
    save(); buildAcid(); showAcid(id); toast('Marcação salva. Ela aparece só para você; use "Exportar marcações" para enviar.');
  }
  // escolher um acidente sem marcação (ou que você retirou) e tocar no osso para adicionar
  function pickAdd() {
    const P = acPos(); const falta = la.l.filter(l => !P[l.id]);
    const md = modal(`<div class="row"><h2 style="flex:1">Adicionar marcação</h2><button class="btn g" data-close>Fechar</button></div>
    <p class="sm mut">Escolha o acidente e depois toque no ponto exato do osso. ${falta.length} sem marcação.</p>
    <input class="in" id="pq" placeholder="Buscar acidente ou osso" style="margin:8px 0"><div class="atl" id="pl" style="max-height:52vh;overflow:auto"></div>`, { wide: true });
    const paint = () => { const q = norm($('#pq', md.el).value); $('#pl', md.el).innerHTML = (falta.filter(l => norm(l.n + ' ' + l.osso).includes(q)).map(l => `<button class="chip" data-p="${l.id}">${esc(l.n)} <span class="xs mut">${esc(l.osso)}</span></button>`).join('')) || '<span class="mut sm">Nenhum acidente sem marcação com esse nome.</span>'; md.el.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => { md.close(); await goAcid(b.dataset.p); startMark(b.dataset.p); }); };
    $('#pq', md.el).oninput = paint; paint();
  }
  // lista de acidentes (painel)
  side.querySelector('#showAll').insertAdjacentHTML('afterend', '<button class="btn g s" id="acList">Lista de acidentes</button>');
  $('#acList', v).onclick = () => {
    const P = acPos(); const regN = { ms: 'Membro superior', mi: 'Membro inferior', cabeca: 'Cabeça', pescoco: 'Pescoço', torax: 'Tórax', dorso: 'Dorso', pelve: 'Pelve' };
    const groups = {}; for (const l of la.l) (groups[l.reg] ||= []).push(l);
    const mine = Object.values(S.st.acid3d).filter(x => !x.apagado).length, nOff = Object.values(S.st.acidOff).filter(x => x.v).length;
    const md = modal(`<div class="row"><h2 style="flex:1">Acidentes ósseos no modelo</h2><button class="btn g" data-close>Fechar</button></div>
    <p class="sm mut">${Object.keys(P).length} marcados no modelo (lado direito). Os tracejados estão sem posição: toque neles e depois no osso. Marcação errada? Abra o acidente e use "Retirar" ou "Remarcar".</p>
    <div class="row" style="margin:8px 0"><button class="btn s p" id="acAdd">Adicionar marcação</button><button class="btn s" id="acRev">Revisar marcações uma a uma</button></div>
    ${Object.values(S.st.acidRev).some(x => x.v) ? `<h4 style="margin:12px 0 6px">Sinalizados para revisão</h4><div class="atl">${la.l.filter(l => S.st.acidRev[l.id] && S.st.acidRev[l.id].v).map(l => `<button class="chip" data-g="${l.id}">${esc(l.n)}</button>`).join('')}</div>` : ''}
    ${Object.entries(groups).map(([r, L]) => `<h4 style="margin:12px 0 6px">${esc(regN[r] || r)}</h4><div class="atl">${L.map(l => `<button class="chip ${P[l.id] ? '' : 'off'}" data-g="${l.id}" style="${P[l.id] ? '' : 'opacity:.6;border-style:dashed'}">${esc(l.n)}</button>`).join('')}</div>`).join('')}
    <div class="row" style="margin-top:14px"><span class="xs mut" style="flex:1">${mine ? mine + ' marcação(ões) sua(s)' : ''}${mine && nOff ? ' e ' : ''}${nOff ? nOff + ' retirada(s)' : ''}${mine || nOff ? '.' : 'Tracejado: ainda sem posição no modelo.'}</span>${mine || nOff || Object.values(S.st.acidRev).some(x => x.v) ? `<button class="btn s" id="acExp">Exportar marcações</button>` : ''}</div>`, { wide: true });
    md.el.querySelectorAll('[data-g]').forEach(b => b.onclick = async () => { md.close(); const id = b.dataset.g; if (acPos()[id]) await goAcid(id); else { await goAcid(id); startMark(id); } });
    md.el.querySelector('#acAdd').onclick = () => { md.close(); pickAdd(); };
    md.el.querySelector('#acRev').onclick = async () => { md.close(); const ids = la.l.filter(l => acPos()[l.id]).map(l => l.id); if (!ids.length) return; revisao = { ids, i: 0 }; await goAcid(ids[0]); };
    const ex = md.el.querySelector('#acExp'); if (ex) ex.onclick = async () => { const t = JSON.stringify({ marcacoes: S.st.acid3d, retiradas: S.st.acidOff, revisar: S.st.acidRev }); try { await navigator.clipboard.writeText(t); toast('Marcações copiadas. Cole numa mensagem para a monitoria ou para o Claude.'); } catch { modal(`<h2>Marcações</h2><textarea class="in" rows="8" style="width:100%">${esc(t)}</textarea><div class="row"><span class="sp"></span><button class="btn" data-close>Fechar</button></div>`); } };
  };
  // Desafio de acidentes: o modelo pede um acidente e você toca no lugar do osso
  async function startAcidChal(d) {
    sysOn.esq = true; await loadGroup('esqueleto'); region = ''; $('#a3reg', v).value = ''; hidden.clear(); iso = null; transp.clear(); ghost.clear(); select(null); paintSys();
    const P = acPos(); const ids = shuffle(Object.keys(P).filter(k => LA[k] && !P[k].solto)); const n = [0, 8, 10, 12][d];
    if (ids.length < 3) return toast('Poucos acidentes marcados');
    for (const x of meshes) if (x.userData.side === 'E') hidden.add(x.uuid);
    acChal = { show: null }; setAcid(true);
    chal = { acid: true, sysSet: new Set(['esq', 'art']), targets: ids.slice(0, n).map(k => ({ k, a: P[k] })), i: 0, score: 0, ok: 0, streak: 0, best: 0, d, label: 'Acidentes ósseos · ' + ['', 'fácil', 'médio', 'difícil'][d], t0: Date.now(), tries: 0 };
    applyVis(); host.insertAdjacentHTML('beforeend', `<div class="chal" id="chal"></div>`);
    acidNext();
  }
  function acidNext() {
    acChal.show = null; paintAcid();
    if (chal.i < chal.targets.length) { const a = chal.targets[chal.i].a; const bm = byId[a.m]; if (bm) frame(bm.geometry.boundingBox.clone().expandByScalar(15), new THREE.Vector3(...viewDir(a)).normalize()); }
    nextTarget();
  }
  const nameOfAc = k => LA[k] ? LA[k].n + ' (' + LA[k].osso.split(' (')[0] + ')' : k;
  function acidClick(t) {
    if (!lastHit) return; const tol = Math.max(t.a.r, 6) + [0, 12, 7, 3][chal.d]; const dist = lastHit.distanceTo(new THREE.Vector3(...t.a.p));
    if (dist <= tol) {
      chal.streak++; chal.best = Math.max(chal.best, chal.streak); chal.ok++;
      const pts = Math.round((100 + chal.left * 4) * (1 + .1 * (chal.streak - 1)) * [0, 1, 1.2, 1.5][chal.d]); chal.score += pts;
      acChal.show = t.k; paintAcid(); master('acid:' + t.k, true, { name: LA[t.k].n, src: '3d' }); log('3d', { name: LA[t.k].n, ok: true });
      clearInterval(ctimer); toast(`Correto: +${pts} pontos`); chal.i++; depois(acidNext, 900);
    } else { chal.tries--; if (chal.tries <= 0) miss(false); else paintChal(`Errou por ${Math.round(dist - tol + 1)} mm. Tente de novo.`); }
  }
  function acidMiss(t, timeout) {
    master('acid:' + t.k, false, { name: LA[t.k].n, src: '3d' }); log('3d', { name: LA[t.k].n, ok: false });
    acChal.show = t.k; paintAcid(); { const c = new THREE.Vector3(...t.a.p); frame(new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(120, 120, 120)), new THREE.Vector3(...viewDir(t.a)).normalize()); } toast(timeout ? 'Tempo esgotado. Veja onde fica (em laranja).' : 'Veja onde fica (em laranja).');
    chal.i++; depois(acidNext, 2200);
  }

  // ---------- cortes e modo neuroanatomia ----------
  const ctx = { scene, renderer, cam, meshes, byKey, byId, req, hooks, labels, highlight, select, showFx, closeFx, applyVis, paintSys, loadGroup, frame, visBox, sysOn, side, neu, painel, host, v, st, paintRank,
    setRegion: r => { region = r; $('#a3reg', v).value = r; }, setCorte };
  const lblName = m => m.userData.s === 'mus' && mu.m.find(x => x.id === m.userData.k) ? 'M. ' + mu.m.find(x => x.id === m.userData.k).n : m.userData.n.replace(/\s*\([^)]*\)/g, '');
  ctx.onCaps = list => labels('corte', $('#cutLab', v).checked ? list.slice().sort((a, b) => b.area - a.area).slice(0, 45).map(c => ({ p: c.p, t: lblName(c.mesh), cls: 'cut', onCut: true, pri: 1 + Math.min(.9, c.area / 5e4), test: () => c.mesh.visible, onClick: () => select(c.mesh, false) })) : []);
  corte = makeCorte(ctx); ctx.corte = corte;
  if (EN) neuro = makeNeuro(ctx, EN);
  tronco = TR ? makeTronco(ctx, TR, neuro) : null;
  window.__atlas = { corte, neuro, tronco, ctx }; // para testes e depuração
  function axisRange(ax) { const b = visBox(); const i = 'xyz'.indexOf(ax); return [b.min.getComponent(i), b.max.getComponent(i)]; }
  function setCorte(o, look) {
    if (!o.on) { corte.off(); } else corte.set(o);
    const ax = o.on ? corte.st.eixo : ''; $$('#cutAx button', v).forEach(b => b.classList.toggle('on', b.dataset.v === ax)); $('#cutCtl', v).style.display = ax ? '' : 'none';
    if (ax) { const [a, b] = axisRange(ax); const r = $('#cutPos', v); r.min = Math.floor(Math.min(a, corte.st.pos) - 1); r.max = Math.ceil(Math.max(b, corte.st.pos) + 1); r.value = corte.st.pos; }
    if (o.on && look) lookCut();
  }
  // olha a face cortada de frente (no corte horizontal visto de cima, a frente do corpo fica para cima na tela)
  function lookCut() { const d = corte.faceDir(); if (Math.abs(d.y) > .9) d.z = d.y > 0 ? -.001 : .001; const cb = new THREE.Box3(); for (const c of corte.capG.children) { c.geometry.computeBoundingBox(); cb.union(c.geometry.boundingBox); } frame(cb.isEmpty() ? visBox() : cb.expandByScalar(10), d.normalize()); }
  $('#cutAx', v).onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const ax = b.dataset.v; if (neuro) neuro.st.corte = null; if (!ax) return setCorte({ on: false }); const [a, c] = axisRange(ax); setCorte({ on: true, eixo: ax, pos: (a + c) / 2, manter: -1 }, true); };
  $('#cutPos', v).oninput = e => corte.set({ pos: +e.target.value });
  $('#cutInv', v).onclick = () => { corte.set({ manter: -corte.st.manter }); lookCut(); };
  $('#cutLook', v).onclick = () => lookCut();
  $('#cutLab', v).onchange = () => ctx.onCaps(corte.cortadas);

  // ---------- modo de captura (figuras dos resumos: oficina/figuras3d.py) ----------
  // Só é chamado por script; não muda nada do uso normal. Esconde a interface, deixa o canvas com fundo claro
  // e desenha rótulos com linhas-guia, apenas para os pontos da estrutura que estão visíveis no render.
  window.__corpusCapture = async (o = {}) => {
    const W = o.w || 1000, H = o.h || 700, rot = o.rotulos || [], gut = rot.length ? Math.round(W * (o.margem ?? .2)) : 0;
    if (o.sys) { for (const s of Object.keys(sysOn)) sysOn[s] = false; for (const s of o.sys) { sysOn[s] = true; await loadGroup(SYS[s][2]); } }
    hidden.clear(); transp.clear(); ghost.clear(); iso = null; select(null); region = o.regiao || '';
    const sideOk = m => !o.lado || !m.userData.side || m.userData.side === o.lado;
    const pick = (spec) => { const [k, sd, sd2] = String(spec).split('|'); return (byKey[k] || []).filter(m => (sd ? (m.userData.side === sd || m.userData.n === sd) : sideOk(m)) && (!sd2 || m.userData.side === sd2)); };
    const dest = (o.ids || []).flatMap(pick), viz = (o.viz || []).flatMap(pick);
    for (const m of meshes) if (!sideOk(m)) hidden.add(m.uuid);
    for (const k of o.ocultar || []) for (const m of pick(k)) hidden.add(m.uuid);
    if (o.isolar) iso = new Set(dest.concat(viz).map(m => m.uuid));
    if (o.fantasma) { const keep = new Set(dest.concat(viz).map(m => m.uuid)); for (const m of meshes) if (!keep.has(m.uuid) && (o.fantasma === true || o.fantasma.includes(m.userData.s))) ghost.add(m.uuid); }
    for (const k of o.transp || []) for (const m of pick(k)) transp.add(m.uuid);
    if (o.opM != null) opM = o.opM; if (o.opE != null) opE = o.opE;
    const cores = o.cores || {}; const cor = o.cor === undefined ? '#2aa6b8' : o.cor; // cor null: destaque sem mudar a cor
    if (!o.manterCores) for (const m of meshes) m.userData.base = m.userData.base0.clone(); // modo neuro: mantém as cores de lobos/giros
    if (o.palido) for (const m of meshes) if (m.userData.s !== 'esq' && m.userData.s !== 'sen') m.userData.base = new THREE.Color(o.palido); // corpo em gesso, só o destaque em cor
    if (cor) for (const m of dest) m.userData.base = new THREE.Color(cor);
    for (const [k, c] of Object.entries(cores)) for (const m of pick(k)) m.userData.base = new THREE.Color(c);
    highlight(); applyVis();
    // área do canvas: centro da imagem; as margens laterais ficam para os rótulos
    let st0 = document.getElementById('__cap'); if (!st0) { st0 = document.createElement('style'); st0.id = '__cap'; document.head.appendChild(st0); }
    st0.textContent = `html,body{overflow:hidden!important}#__capbg{position:fixed;inset:0;width:${W}px;height:${H}px;background:${o.fundo || '#f4f1ea'};z-index:2147482000}
      #a3c{position:fixed!important;left:0!important;top:0!important;width:${W}px!important;height:${H}px!important;z-index:2147482500!important;background:transparent!important}
      #a3c>:not(canvas):not(.a3labs){display:none!important}#a3c .a3labs{display:${o.rotulosApp ? 'block' : 'none'}!important}#__capsvg{position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none}`;
    if (!document.getElementById('__capbg')) { const d = document.createElement('div'); d.id = '__capbg'; document.body.appendChild(d); }
    resize();
    if (!o.corte && corte && corte.st.on) setCorte({ on: false });
    if (o.corte) { const c = o.corte; let pos = c.pos; if (c.ref && c.ref.startsWith('acid:')) pos = ac3.a[c.ref.slice(5)].p['xyz'.indexOf(c.eixo)] + (c.off || 0); else if (c.ref) { const b = boxOf(pick(c.ref)); const i = 'xyz'.indexOf(c.eixo); pos = (b.min.getComponent(i) + b.max.getComponent(i)) / 2 + (c.off || 0); } $('#cutLab', v).checked = !!c.nomes; setCorte({ on: true, eixo: c.eixo, pos, manter: c.manter || -1 }); }
    if (o.neuro && neuro) Object.assign(neuro.st, o.neuro);
    const DV = { ...DIRS, antlat: [-.6, 0, .8], antmed: [.6, 0, .8], postlat: [-.6, 0, -.8], postmed: [.6, 0, -.8], antsup: [0, .5, .86], postsup: [0, .5, -.86], antinf: [0, -.5, .86], med: [1, 0, 0] };
    const dir = Array.isArray(o.vista) ? new THREE.Vector3(...o.vista) : o.vista ? new THREE.Vector3(...DV[o.vista]) : null;
    if (dir || o.enquadrar || o.foco || dest.length) {
      const fc = o.foco && (o.foco.k.startsWith('acid:') ? (ac3.a[o.foco.k.slice(5)] && new THREE.Vector3(...ac3.a[o.foco.k.slice(5)].p)) : boxOf(pick(o.foco.k)).getCenter(new THREE.Vector3()));
      let box = fc ? new THREE.Box3().setFromCenterAndSize(fc, new THREE.Vector3(o.foco.r * 2, o.foco.r * 2, o.foco.r * 2)) : o.enquadrar ? boxOf(o.enquadrar.flatMap(pick)) : o.corte ? (() => { const cb = new THREE.Box3(); for (const c of corte.capG.children) { c.geometry.computeBoundingBox(); cb.union(c.geometry.boundingBox); } return cb.isEmpty() ? visBox() : cb; })() : dest.length && !o.todo ? boxOf(dest) : visBox();
      if (o.minBox) { const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).multiplyScalar(1.25).max(new THREE.Vector3(o.minBox, o.minBox, o.minBox)); box = new THREE.Box3().setFromCenterAndSize(c, s); }
      // o.vistas: testa várias direções e fica com a que mostra mais do destaque (cartões de identificação)
      if (o.vistas && dest.length) {
        const rw = 320, rh = Math.round(320 * H / W), rt = new THREE.WebGLRenderTarget(rw, rh), buf = new Uint8Array(rw * rh * 4), D = new Set(dest), sw = [];
        const M1 = new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide }), M0 = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
        const conta = () => { renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, rw, rh, buf); let n = 0; for (let i = 0; i < rw * rh; i++) if (buf[i * 4] > 128) n++; return n; };
        const bgc = renderer.getClearColor(new THREE.Color()), bga = renderer.getClearAlpha(); cam.aspect = W / H;
        for (const m of meshes) { sw.push([m, m.material, m.visible]); const fosco = m.material.transparent && m.material.opacity < .5; if (!D.has(m) && fosco) m.visible = false; m.material = D.has(m) ? M1 : M0; }
        o.teste = [];
        for (const w of o.vistas) { frame(box, new THREE.Vector3(...(Array.isArray(w) ? w : DV[w])).normalize()); cam.updateProjectionMatrix(); scene.updateMatrixWorld(true); const n = conta(); const v0 = meshes.map(m => m.visible); for (const m of meshes) if (!D.has(m)) m.visible = false; const t = conta(); meshes.forEach((m, i) => { m.visible = v0[i]; }); o.teste.push([w, n, t]); }
        for (const [m, mt, vi] of sw) { m.material = mt; m.visible = vi; } renderer.setRenderTarget(null); renderer.setClearColor(bgc, bga); rt.dispose(); M0.dispose(); M1.dispose();
        const best = o.teste.reduce((a, b) => b[1] * ((o.pesos || {})[b[0]] || 1) > a[1] * ((o.pesos || {})[a[0]] || 1) * 1.05 ? b : a); o.escolhida = best; dir.set(...(Array.isArray(best[0]) ? best[0] : DV[best[0]])).normalize();
      }
      if (o.zoom) { const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).multiplyScalar(1 / o.zoom / 2); box = new THREE.Box3(c.clone().sub(s), c.clone().add(s)); }
      cam.aspect = (W - 2 * gut) / H; frame(box, (dir || cam.position.clone().sub(ctr.target)).normalize()); cam.aspect = W / H; cam.updateProjectionMatrix(); // o modelo cabe no centro; as margens ficam para os rótulos
      if (o.pan) { const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1); const d = cam.position.distanceTo(ctr.target) * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); const off = r.multiplyScalar(o.pan[0] * d).add(u.multiplyScalar(o.pan[1] * d)); cam.position.add(off); ctr.target.add(off); ctr.update(); }
    }
    ctr.enableDamping = false; ctr.update(); corte && corte.update();
    await new Promise(r => setTimeout(r, 400)); renderer.render(scene, cam); scene.updateMatrixWorld(true); occPass();
    // rótulos: ponto visível da estrutura (vértices não ocultos pela profundidade) mais próximo do centro do que se vê
    const cw = W, out = [], faltam = [], idLab = [], idOf = new Map();
    for (const r of rot) {
      const [spec, txt] = Array.isArray(r) ? r : [r.k, r.t];
      if (String(spec).startsWith('acid:')) { // acidente ósseo: ponto de data/acidentes3d.json (lado direito), só se estiver à vista
        const a = ac3.a[spec.slice(5)]; let p = null;
        if (a) { const q = new THREE.Vector3(...a.p); if (!corte || !corte.st.on || corte.keeps(q)) { const dirC = cam.position.clone().sub(q).normalize(); for (const d of [0, 2, 4]) { const pp = q.clone().addScaledVector(dirC, d).project(cam); if (Math.abs(pp.x) < .97 && Math.abs(pp.y) < .97 && !occluded(pp)) { p = q.clone().project(cam); break; } } } }
        if (!p) { faltam.push(txt); if (!o.forca || !a) continue; p = new THREE.Vector3(...a.p).project(cam); }
        out.push({ t: txt, x: (p.x + 1) / 2 * cw, y: (1 - p.y) / 2 * H, lado: Array.isArray(r) ? r[2] : r.lado }); continue;
      }
      const li = idLab.length + 1; idLab.push({ t: txt, lado: Array.isArray(r) ? r[2] : r.lado, min: r.min || 30 });
      for (const m of pick(spec)) if (m.visible && m.material.opacity > .3) idOf.set(m, li);
    }
    // passe de identificação: cada estrutura rotulada numa cor; o rótulo vai no ponto mais interno da maior mancha visível
    if (idLab.length) {
      const rw = 480, rh = Math.round(480 * H / cw), rt = new THREE.WebGLRenderTarget(rw, rh), buf = new Uint8Array(rw * rh * 4), sw = [], bm = {};
      const mat = i => bm[i] ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(i * 8 / 255, 0, 0), side: THREE.DoubleSide });
      scene.traverse(x => { if (!x.isMesh || !x.visible) return; const src = x.userData.cap ? x.userData.src : x; const op = x.material && !Array.isArray(x.material) ? x.material.opacity : 1;
        if (x.material && x.material.transparent && op < .5 && !x.userData.cap) { x.visible = false; sw.push([x, null]); return; }
        const m2 = mat(idOf.get(src) || 0).clone(); m2.clippingPlanes = x.material.clippingPlanes || null; sw.push([x, x.material]); x.material = m2; });
      const bgc = renderer.getClearColor(new THREE.Color()), bga = renderer.getClearAlpha();
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, rw, rh, buf);
      renderer.setRenderTarget(null); renderer.setClearColor(bgc, bga); rt.dispose();
      for (const [x, m] of sw) { if (m === null) x.visible = true; else { x.material.dispose(); x.material = m; } }
      idLab.forEach((L, k) => {
        const id = k + 1, D = new Float32Array(rw * rh); let n = 0;
        for (let i = 0; i < rw * rh; i++) if (Math.round(buf[i * 4] / 8) === id) { D[i] = 1e9; n++; }
        if (n < L.min * (rw / 480) ** 2) { faltam.push(L.t); return; }
        // distância até a borda (chanfro 3-4, duas passadas)
        for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { const i = y * rw + x; if (!D[i]) continue; let v = D[i]; if (x && y) v = Math.min(v, D[i - rw - 1] + 4); if (y) v = Math.min(v, D[i - rw] + 3); if (y && x < rw - 1) v = Math.min(v, D[i - rw + 1] + 4); if (x) v = Math.min(v, D[i - 1] + 3); if (!x || !y || x === rw - 1) v = Math.min(v, 3); D[i] = v; }
        let bi = 0, bv = -1; for (let y = rh - 1; y >= 0; y--) for (let x = rw - 1; x >= 0; x--) { const i = y * rw + x; if (!D[i]) continue; let v = D[i]; if (x < rw - 1 && y < rh - 1) v = Math.min(v, D[i + rw + 1] + 4); if (y < rh - 1) v = Math.min(v, D[i + rw] + 3); if (y < rh - 1 && x) v = Math.min(v, D[i + rw - 1] + 4); if (x < rw - 1) v = Math.min(v, D[i + 1] + 3); if (y === rh - 1) v = Math.min(v, 3); D[i] = v; if (v > bv) { bv = v; bi = i; } }
        const px = bi % rw, py = Math.floor(bi / rw);
        out.push({ t: L.t, x: (px + .5) / rw * cw, y: (1 - (py + .5) / rh) * H, lado: L.lado });
      });
    }
    // extensão do modelo na tela (pelo mapa de profundidade), para os rótulos ficarem logo ao lado dele
    let bx0 = OCC, bx1 = -1; for (let y = 0; y < OCC; y++) for (let x = 0; x < OCC; x++) { const i = (y * OCC + x) * 4; if (occBuf[i] + occBuf[i + 1] + occBuf[i + 2] + occBuf[i + 3] < 1020) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; } }
    const mL = bx1 < 0 ? gut : bx0 / OCC * cw, mR = bx1 < 0 ? W - gut : (bx1 + 1) / OCC * cw;
    // distribuição nas margens, sem sobreposição
    const fs = o.fonte || 17, gap = fs + 9; let svg = '';
    for (const lado of ['e', 'd']) {
      const L = out.filter(l => (l.lado || (l.x < W / 2 ? 'e' : 'd')) === lado).sort((a, b) => a.y - b.y);
      let y = 0; for (const l of L) { l.ty = Math.max(l.y, y + gap, fs); y = l.ty; }
      for (let i = L.length - 1, lim = H - 6; i >= 0; i--) { L[i].ty = Math.min(L[i].ty, lim); lim = L[i].ty - gap; }
      for (const l of L) { const tw = l.t.length * fs * .55 + 14; l.ex = lado === 'e' ? Math.min(mL - 14, l.x - 10) : Math.max(mR + 14, l.x + 10); l.ex = lado === 'e' ? Math.max(l.ex, tw) : Math.min(l.ex, W - tw); }
      // desfaz cruzamentos de linhas-guia trocando as posições dos textos vizinhos
      const cruza = (a, b) => { const d = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const A = [a.x, a.y], B = [a.ex, a.ty], C = [b.x, b.y], D = [b.ex, b.ty]; return d(A, B, C) * d(A, B, D) < 0 && d(C, D, A) * d(C, D, B) < 0; };
      for (let it = 0; it < 4; it++) for (let i = 0; i + 1 < L.length; i++) for (let j = i + 1; j < Math.min(L.length, i + 4); j++) if (cruza(L[i], L[j])) { const t = L[i].ty; L[i].ty = L[j].ty; L[j].ty = t; }
      for (const l of L) {
        const ex = l.ex, tx = lado === 'e' ? ex - 6 : ex + 6;
        svg += `<path d="M${l.x.toFixed(1)},${l.y.toFixed(1)} L${ex.toFixed(1)},${l.ty.toFixed(1)}" fill="none" stroke="#2b3436" stroke-width="1.3" opacity=".85"/><circle cx="${l.x.toFixed(1)}" cy="${l.y.toFixed(1)}" r="3.6" fill="#fff" stroke="#1b2224" stroke-width="1.6"/>`;
        svg += `<text x="${tx.toFixed(1)}" y="${(l.ty + fs * .35).toFixed(1)}" text-anchor="${lado === 'e' ? 'end' : 'start'}" font-family="Figtree, Inter, Helvetica, Arial, sans-serif" font-size="${fs}" font-weight="600" fill="#1b2224" paint-order="stroke" stroke="${o.fundo || '#f4f1ea'}" stroke-width="4">${esc(l.t)}</text>`;
      }
    }
    let sv = document.getElementById('__capsvg'); if (!sv) { sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.id = '__capsvg'; document.body.appendChild(sv); }
    sv.setAttribute('width', W); sv.setAttribute('height', H); sv.setAttribute('viewBox', `0 0 ${W} ${H}`); sv.innerHTML = svg;
    if (o.rotulosApp) placeLabels();
    renderer.render(scene, cam);
    return { faltam, ok: out.map(l => l.t), escolhida: o.escolhida, pts: out.map(l => [l.x, l.y]) };
  };

  // ---------- fim da tela ----------
  let acabou = false;
  const fim = () => { if (acabou) return; acabou = true; morto = true; clearTimeout(espera); chal = null; neuro && neuro.parar(); mqA.removeEventListener('change', lugar); cancelAnimationFrame(raf); labHost.remove(); clearInterval(ctimer); ro.disconnect(); ctr.dispose(); occRT.dispose(); scene.environment?.dispose(); renderer.dispose(); for (const m of meshes) { m.geometry.dispose(); m.material.dispose(); } perdeu = true; renderer.forceContextLoss(); };
  // ---------- início ----------
  resize(); if (!arg || !/^(encefalo|tronco|corte|sulco)/.test(arg)) { center.set(0, 860, 90); frame(new THREE.Box3(new THREE.Vector3(-330, 0, -60), new THREE.Vector3(330, 1720, 240)), new THREE.Vector3(0, 0, 1)); } else sysOn.esq = sysOn.art = false;
  loop(); await loadGroup('esqueleto'); if (saiu()) { fim(); return; }
  if (!sysOn.esq) { sysOn.esq = sysOn.art = true; applyVis(); }
  const b = visBox(); center.copy(b.getCenter(new THREE.Vector3())); frame(b, new THREE.Vector3(0, 0, 1));
  if (arg && arg.startsWith('tronco') && tronco) await tronco.entrar(arg.split(':')[1]); else if (arg === 'encefalo' && neuro) await neuro.entrar(); else if (arg && arg.startsWith('corte:') && neuro) { await neuro.entrar(); neuro.corteClassico(arg.slice(6)); } else if (arg && arg.startsWith('acid:')) await goAcid(arg.slice(5)); else if (arg) await goKey(arg);
  return fim;
}
