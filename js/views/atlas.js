// Atlas Anatômico 3D (Three.js) com malhas reais do BodyParts3D e o modo Desafio 3D.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { $, $$, esc, ic, load, norm, shuffle, toast, modal, baixaB64, fatias, respiro } from '../core.js';
import { S, save, log, master, setLast } from '../store.js';
import { isDue } from '../srs.js';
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
// ícones de linha da barra e das ações da ficha
const ICO = {
  buscar: ic('search'), camadas: ic('layers'), vistas: ic('eye'), encefalo: ic('sys-neuro'), desafio: ic('target'),
  corte: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 4.800a7.500 7.500 0 0 0 0 14.400ZM15 4.900a7.500 7.500 0 0 1 0 14.200"/><path d="M12.250 2v20" stroke-dasharray="2.500 2.500"/></svg>',
  iso: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3.500"/></svg>',
  acid: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c4-4.500 6.500-7.800 6.500-11a6.500 6.500 0 0 0-13 0c0 3.200 2.500 6.500 6.500 11Z"/><circle cx="12" cy="10" r="2.300"/></svg>',
  hide: ic('eyeoff'), focus: ic('zin'), tr: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9.500" cy="12" r="6"/><path d="M13.500 6.600a6 6 0 1 1 0 10.800" stroke-dasharray="2.400 2.400"/></svg>'
};
const FERR = { buscar: 'Buscar', camadas: 'Camadas', vistas: 'Vistas', corte: 'Cortar', encefalo: 'Encéfalo', desafio: 'Desafio' };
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
  if (history.state?.peca) arg = history.state.peca;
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
  <div class="a3c" id="a3c"><canvas id="cv" role="img" aria-label="Modelo 3D do corpo humano: arraste para girar, use a roda ou dois dedos para aproximar"></canvas><div class="a3tip" id="tip"></div><div class="a3load" id="a3l" role="status"></div></div>
  <aside class="a3sys" id="a3sw" aria-label="Sistemas"><div class="sysl" id="a3sys"></div></aside>
  <div class="a3pn" id="a3s"><div class="fch"><h2 id="a3t"></h2><button class="btn g s" data-fecha>Fechar</button></div><div class="rol">
    <section data-p="buscar"><div><input class="in" id="a3q" type="search" enterkeyhint="search" placeholder="Nome da estrutura" aria-label="Buscar estrutura no modelo" autocomplete="off" autocorrect="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="a3r"><div class="sres" id="a3r" role="listbox" aria-label="Resultados"></div></div></section>
    <section data-p="camadas"><div id="a3sm"></div>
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
    <section data-p="encefalo" id="a3neu"></section>
    <section data-p="desafio" id="a3des"></section></div></div>
  <button class="a3vt" id="a3vt" hidden>Mostrar tudo</button><div class="a3bar" id="a3bar" role="toolbar" aria-label="Ferramentas do Atlas">${[['buscar'], ['camadas', 'vistas', 'corte'], ['encefalo', 'desafio']].map(g => `<div role="group">${g.map(k => `<button data-pn="${k}" aria-expanded="false">${ICO[k]}<span>${FERR[k]}</span></button>`).join('')}</div>`).join('')}</div>
  <aside class="a3fx" id="a3f" aria-label="Ficha da estrutura" aria-live="polite"><div class="rol"></div></aside></div>`;
  const atl = $('#atl', v), cvs = $('#cv', v), host = $('#a3c', v), fx = $('#a3f', v), side = $('#a3s', v), neu = $('#a3neu', v);
  atl.classList.add('nofx'); fx.style.display = 'none';
  let armado = false; // os botões só valem depois da montagem, que é feita em pedaços
  let montando = false; // desafio sendo preparado
  // painel de ferramentas: um por vez, aberto pela barra de baixo
  const painel = k => {
    if (k && montando) return; if (/buscar|encefalo|desafio/.test(k) && v.querySelector('.chal .st')) return toast('Saia do desafio para usar esta ferramenta');
    const ab = side.classList.contains('on') && side.dataset.p === k, vai = !!k && !ab, foco = side.contains(document.activeElement), antes = side.dataset.p;
    side.classList.toggle('on', vai); side.dataset.p = k || ''; if (vai) side.lastElementChild.scrollTop = 0; $$('section', side).forEach(x => x.classList.toggle('on', x.dataset.p === k));
    $$('#a3bar button', v).forEach(b => { const o = vai && b.dataset.pn === k; b.classList.toggle('on', o); b.setAttribute('aria-expanded', o); });
    if (vai) { // o painel nasce do botão que o abriu
      $('#a3t', v).textContent = FERR[k]; const b = $(`#a3bar [data-pn="${k}"]`, v).getBoundingClientRect(), x = b.left + b.width / 2 - atl.getBoundingClientRect().left;
      side.style.left = ''; if (!mqA.matches && !/camadas|encefalo/.test(k)) side.style.left = Math.max(0, b.left - 16) + 'px';
      side.style.setProperty('--ox', Math.max(0, Math.min(side.offsetWidth, x - side.offsetLeft)) + 'px');
    }
    if (vai && k === 'desafio') paintDes(); if (vai && k === 'buscar') { q.focus({ preventScroll: true }); q.select(); } else if (!vai && foco) $(`#a3bar [data-pn="${antes}"]`, v)?.focus({ preventScroll: true });
    if (vai) guarda(); desloca();
  };
  // o "voltar" do aparelho fecha a ficha ou o painel antes de sair do Atlas (telas de toque pequenas)
  const aberto = () => side.classList.contains('on') || fx.classList.contains('on');
  function guarda() { try { if (!mqA.matches || history.state?.atlas === 'aberto') return; history.replaceState({ ...history.state, atlas: 'base' }, ''); history.pushState({ atlas: 'aberto' }, ''); } catch { } }
  const fecha = () => { if (side.classList.contains('on')) painel(''); else fechaFicha(); };
  const aoVoltar = e => { if (!v.isConnected || e.state?.atlas !== 'base') return; if (document.querySelector('.modal-bg')) return; const jogo = armado && (!!chal || !!(neuro && neuro.jogando()));
    if (aberto()) { fecha(); if (jogo) guarda(); } else if (jogo) { chal ? endChal(true) : neuro.para(); } else if (armado && marking) showAcid(marking); else history.back(); }; // no desafio, encerra e mostra o resultado, em vez de sair do Atlas e perder os pontos
  addEventListener('popstate', aoVoltar);
  const aoTeclar = e => { if (e.key === 'Escape' && !document.querySelector('.modal-bg,.busca:not([hidden]),.pop') && aberto()) { e.preventDefault(); fecha(); } };
  document.addEventListener('keydown', aoTeclar);
  $('#a3bar', v).onclick = e => { const b = e.target.closest('[data-pn]'); if (b && armado) painel(b.dataset.pn); };
  side.querySelector('[data-fecha]').onclick = () => painel('');
  // no celular a lista de sistemas mora dentro de Camadas
  const mqD = matchMedia('(max-height:500px) and (min-width:560px)');
  const mqA = matchMedia('(max-width:1000px)'), lugar = () => (mqA.matches ? $('#a3sm', v) : $('#a3sw', v)).append($('#a3sys', v)); lugar(); mqA.addEventListener('change', lugar);
  // abrir o contexto, a luz de ambiente e o tamanho são pedaços separados: juntos, seguravam a tela
  const cede = async () => { await respiro(); if (v.isConnected) return false; mqA.removeEventListener('change', lugar); removeEventListener('popstate', aoVoltar); document.removeEventListener('keydown', aoTeclar); return true; };

  // ---------- cena ----------
  if (await cede()) return; const renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.debug.checkShaderErrors = false; // a conferência obriga a esperar a compilação
  const larga = () => { renderer.dispose(); renderer.forceContextLoss(); };
  if (await cede()) return larga(); const scene = new THREE.Scene(); scene.environment = ambiente(renderer); if (await cede()) return larga();
  const cam = new THREE.PerspectiveCamera(32, 1, 5, 20000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, .55));
  const key = new THREE.DirectionalLight(0xfff6ec, 1.5); key.position.set(600, 1400, 1600); cam.add(key); scene.add(cam); // luz principal acompanha a câmera
  key.position.set(.5, .8, .4); key.target.position.set(0, 0, -1); cam.add(key.target);
  const fill = new THREE.DirectionalLight(0xe8f0ff, .45); fill.position.set(-900, 400, -1200); scene.add(fill);
  const ctr = new OrbitControls(cam, cvs); ctr.enableDamping = true; ctr.dampingFactor = .09; ctr.screenSpacePanning = true; ctr.rotateSpeed = .8; ctr.zoomSpeed = 1.1;
  let need = true; const req = () => need = true; ctr.addEventListener('change', req);
  const tam = { w: 1, h: 1, side: 0, fx: 0 }; // medidas guardadas: ler a página a cada quadro obrigava a refazer o layout
  const resize = () => { const w = tam.w = host.clientWidth, h = tam.h = host.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; for (const L of Object.values(labSets)) for (const l of L) if (l.el.offsetWidth) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; } desloca(true); };
  // o que está aberto por cima não cobre o modelo: ele se desloca (e, no celular, encolhe) para a parte livre da tela.
  // enq guarda quanto da tela o último enquadramento ocupa; nas capturas de figuras nada disso se aplica
  const captura = () => !!document.getElementById('__cap') || !!ctx?.parado, calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let ctx = null, voo = null, enq = null; const pos0 = { x: 0, y: 0, z: 1 }, alvo = { x: 0, y: 0, z: 1 };
  const aplica = () => { const { w, h } = tam; cam.zoom = pos0.z; if (pos0.x || pos0.y) cam.setViewOffset(w, h, Math.round(pos0.x), Math.round(pos0.y), w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); req(); };
  // largura do que está à vista, em pontos da tela, no último enquadramento (sem o zoom da área livre)
  function largura() { const b = visBox(); if (b.isEmpty()) return 0; const e = (voo ? voo.p1.clone().sub(voo.t1) : cam.position.clone().sub(ctr.target)), dr = new THREE.Vector3(e.z, 0, -e.x).normalize(), s = b.getSize(new THREE.Vector3()); return (Math.abs(dr.x) * s.x + Math.abs(dr.z) * s.z) / (2 * e.length() * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) * tam.h; }
  function desloca(ja) {
    const w = host.clientWidth, h = host.clientHeight, fic = fx.classList.contains('on'), pn = side.classList.contains('on'); let x = 0, y = 0, z = 1;
    tam.side = pn ? side.offsetHeight : 0; tam.fx = fic ? fx.offsetHeight : 0; const enc = (neuro && neuro.st.on) || (tronco && tronco.st.on);
    if (w > 1000) { if (fic && enc) { const e0 = pn && /camadas|encefalo/.test(side.dataset.p) ? 384 : 226, livre = w - 384 - e0; x = tronco && tronco.st.on ? w * .1 : (384 - e0) / 2; const l = ghost.size ? 0 : largura(); if (l) z = Math.min(1, Math.max(livre - 2 * (pn ? 126 : 156), livre * .5) / l); } // sobra lugar para os nomes dos dois lados
      else if (fic) { x = w * .1; if (enq) z = Math.min(1, Math.max(.35, Math.min(w * .4 - 60, w * .6 - 410) / (w / 2)) / enq.w); } else if (pn && side.dataset.p === 'camadas' && !enc) x = -w * .12; else if (enc) x = -w * (pn && side.dataset.p === 'encefalo' ? .127 : .06); }
    else if (w >= 760) { const d = (fic ? 320 : 0) - (pn ? 330 : 0); x = d / 2; if (enq && d) z = Math.min(1, (w - (fic ? 320 : 0) - (pn ? 330 : 0)) / w * .94 / enq.w); }
    else {
      const f = !captura() && (pn ? side : fic ? fx : null), c = f ? null : v.querySelector('.chal');
      const a = f ? 72 : c && !captura() ? c.offsetTop + c.offsetHeight : 0, b = f ? h - f.offsetHeight : c && a && !c.matches('#mk') ? h - 78 : h;
      if (a || b < h) { y = h / 2 - (a + b) / 2; if (enq) z = Math.min(1, Math.max(.2, (b - a) / h * .94 / enq.h), .96 / enq.w); }
    }
    // o cartão do desafio fica no alto: a peça desce e encolhe para não ficar atrás dele
    if (w >= 760 && !captura()) { const c = v.querySelector('.chal:not(#mk)'); if (c) { const a = c.offsetTop + c.offsetHeight + 8, b = h - 84; y = h / 2 - (a + b) / 2; if (enq) z = Math.min(z, Math.max(.2, (b - a) / h * .96 / enq.h)); } }
    // celular deitado: o cartão vai para o lado e a peça usa a altura toda
    if (mqD.matches && !captura()) { const c = v.querySelector('.chal.jogo'); if (c) { const L = c.offsetWidth + 24, a = 64, b = h - 78; x = -L / 2; y = h / 2 - (a + b) / 2; z = enq ? Math.min(1, Math.max(.2, (b - a) / h * .96 / enq.h), (w - L) / w * .94 / enq.w) : 1; } }
    Object.assign(alvo, { x, y, z }); if (ja === true || !pronto || calmo.matches || captura()) { Object.assign(pos0, alvo); aplica(); } else req();
  }
  let pronto = false;
  const ro = new ResizeObserver(resize); ro.observe(host); const rf = new ResizeObserver(() => desloca()); rf.observe(fx); rf.observe(side);
  let ultq = 0, somaq = 0, nq = 0, nit = renderer.getPixelRatio(), perdeu = false;
  const reabre = () => window.dispatchEvent(new Event('hashchange')), voltou = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', voltou); if (perdeu && !acabou && v.isConnected) reabre(); };
  cvs.addEventListener('webglcontextlost', e => { if (!v.isConnected || acabou) return; e.preventDefault(); perdeu = true; if (document.hidden) document.addEventListener('visibilitychange', voltou); // o sistema soltou o modelo com o app em segundo plano: reabre sozinho na volta
    fx.style.display = 'none'; painel(''); atl.insertAdjacentHTML('beforeend', '<div class="a3load" style="pointer-events:auto;z-index:30;background:var(--fig)"><div><b>O aparelho fechou o modelo 3D</b><p class="mut" style="margin:8px 0 16px">Faltou memória. Abra de novo com menos camadas ligadas.</p><button class="btn p" data-reabre>Abrir de novo</button></div></div>'); $('[data-reabre]', v).onclick = reabre; });
  let acabou = false, ocupado = false, raf = 0, occDirty = false, lastChg = 0;
  const loop = () => {
    if (!v.isConnected) return fim(); // saiu da tela, mesmo no meio do carregamento: solta tudo
    raf = requestAnimationFrame(loop); if (perdeu || ocupado) return; if (voo) anda(); if (ctr.update()) need = true;
    if (Math.abs(pos0.x - alvo.x) + Math.abs(pos0.y - alvo.y) + Math.abs(pos0.z - alvo.z) * 300 > .6) { for (const k in alvo) pos0[k] += (alvo[k] - pos0[k]) * .24; aplica(); } else if (pos0.x !== alvo.x || pos0.y !== alvo.y || pos0.z !== alvo.z) { Object.assign(pos0, alvo); aplica(); }
    // aparelho com dificuldade: baixa a nitidez enquanto o modelo se move
    const ag = performance.now(); if (need && ultq && ag - ultq < 250 && !cargas.size) { somaq += ag - ultq; if (++nq === 24) { if (somaq / nq > 40 && nit > 1) { nit = Math.max(1, nit - .5); renderer.setPixelRatio(nit); resize(); } somaq = nq = 0; } } ultq = need ? ag : 0;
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
    // aproveita os botões que já existem (o corte e as camadas refazem a lista o tempo todo)
    const sobra = new Map(), novos = []; for (const l of labSets[name] || []) (sobra.get(l.t + '|' + (l.cls || '')) || sobra.set(l.t + '|' + (l.cls || ''), []).get(l.t + '|' + (l.cls || ''))).push(l);
    for (const l of items) {
      l.mg = NAMARGEM.has(name); const o = sobra.get(l.t + '|' + (l.cls || ''))?.pop();
      if (o) { l.el = o.el; l.w = o.w; l.h = o.h; l.wn = o.wn; l.mx = o.mx; } else { const b = document.createElement('button'); b.className = 'a3lab ' + (l.cls || '') + (l.mg ? ' mg' : ''); b.textContent = l.t; labHost.appendChild(b); l.el = b; novos.push(l); }
      l.el.onclick = e => { e.stopPropagation(); l.onClick && l.onClick(); };
    }
    for (const L of sobra.values()) for (const l of L) l.el.remove();
    for (const l of novos) { l.w = l.el.offsetWidth || l.t.length * 6.5 + 14; l.h = l.el.offsetHeight || 20; l.wn = l.w; }
    labSets[name] = items; req();
  }
  function placeLabels() {
    const all = Object.values(labSets).flat(); if (!all.length) { if (labSvg.firstChild) labSvg.replaceChildren(); return; }
    const { w, h } = tam, placed = [], fora = [];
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
    if (!L.length) { if (labSvg.firstChild) labSvg.replaceChildren(); return; }
    const chao = w < 760 && !captura() ? h - (side.classList.contains('on') ? tam.side - 52 : fx.classList.contains('on') ? tam.fx - 52 : 0) : h;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const m of meshes) { if (!m.visible || (w <= 1000 && m.material.opacity < .3)) continue; const b = m.geometry.boundingBox; for (let k = 0; k < 8; k++) { pv.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld).project(cam); const X = (pv.x + 1) / 2 * w, Y = (1 - pv.y) / 2 * h; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, out = [], cel = w <= 1000, linhas = w < 760 ? 3 : 7, nomes = new Set();
    // um nome só por estrutura (as duas metades do encéfalo repetem o nome): fica o ponto mais perto da borda
    L.sort((a, b) => (b.pri || 0) - (a.pri || 0) || Math.abs(b.px - cx) - Math.abs(a.px - cx));
    L = L.filter(l => { const ok = !nomes.has(l.t); nomes.add(l.t); if (!ok) l.el.style.display = 'none'; return ok; });
    const mostra = (l, x, y, ax, ay) => { l.el.style.display = ''; l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; out.push([ax.toFixed(1), ay.toFixed(1), l.px.toFixed(1), l.py.toFixed(1)]); };
    if (!cel) {
      const pn = side.classList.contains('on') && w > 1000 && /camadas|encefalo/.test(side.dataset.p), e0 = pn ? (side.dataset.p === 'camadas' ? 590 : 384) : w > 1000 ? 226 : 20, d0 = w - (w > 1000 && fx.classList.contains('on') ? 400 : 24);
      for (const l of L) if (!l.lado || Math.abs(l.px - cx) > 24) l.lado = l.px < cx ? 'e' : 'd';
      for (const s of ['e', 'd']) {
        const g = L.filter(l => l.lado === s), ya = 80, yb = h - 88, vao = Math.max(110, Math.floor((s === 'e' ? x0 - 26 - e0 : d0 - x1 - 26) / 10) * 10); let soma = 0;
        // nome maior que o vão ao lado da peça quebra em linhas, em vez de cobrir o modelo
        for (const l of g) { const mx = l.wn > vao + (fx.classList.contains('on') ? 0 : 40) && g.length * 25 < (yb - ya) * .8 ? vao : 0; if (mx !== (l.mx || 0)) { l.mx = mx; l.el.style.cssText += mx ? `;white-space:normal;width:max-content;max-width:${mx}px;text-align:${s === 'e' ? 'right' : 'left'}` : ';white-space:;width:;max-width:;text-align:'; l.el.style.display = ''; l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; } }
        const G = g.filter(l => { soma += l.h + 5; if (soma > yb - ya) l.el.style.display = 'none'; return soma <= yb - ya; }).sort((a, b) => a.py - b.py); if (!G.length) continue; const mw = Math.max(...G.map(l => l.w));
        // nomes que se chocam formam um bloco centrado nos seus pontos
        const B = []; for (const l of G) { let b = { n: 1, t: l.h + 5, m: l.py, L: [l] }; while (B.length && B.at(-1).m + (B.at(-1).t + b.t) / 2 > b.m) { const a = B.pop(); b = { n: a.n + b.n, t: a.t + b.t, m: (a.m * a.n + b.m * b.n) / (a.n + b.n), L: a.L.concat(b.L) }; } B.push(b); }
        for (const b of B) { let y = b.m - b.t / 2; for (const l of b.L) { const p = l.h + 5; l.y = y + p / 2; y += p; } }
        let y = ya; for (const l of G) { const p = (l.h + 5) / 2; l.y = Math.max(l.y, y + p); y = l.y + p; } let lim = yb; for (let i = G.length - 1; i >= 0; i--) { const p = (G[i].h + 5) / 2; G[i].y = Math.min(G[i].y, lim - p); lim = G[i].y - p; }
        const X = s === 'e' ? Math.max(e0 + mw, Math.min(x0 - 26, w * .5)) : Math.min(d0 - mw, Math.max(x1 + 26, w * .5));
        for (const l of G) mostra(l, s === 'e' ? X - l.w : X, l.y - l.h / 2, s === 'e' ? X + 6 : X - 6, l.y);
      }
    } else {
      const tab = w >= 760 && !captura(), me = tab && side.classList.contains('on') ? 376 : 16, md = tab && fx.classList.contains('on') ? 330 : 16;
      for (const cima of [true, false]) {
        const base = cima ? Math.max(chao < h ? 110 : 150, y0 - 14) : Math.min(chao - (chao < h ? 70 : 150), y1 + 14), teto = cima ? 76 : chao - (chao < h || captura() ? 66 : 92);
        for (const s of ['e', 'd']) {
          const g = L.filter(l => (l.py < cy) === cima && (l.px < cx) === (s === 'e')).slice(0, linhas).sort((a, b) => cima ? a.py - b.py : b.py - a.py).reverse(); let y = base;
          for (const l of g) { const yt = cima ? y - l.h : y; if (cima ? yt < teto : yt + l.h > teto) { l.el.style.display = 'none'; continue; } const x = s === 'e' ? me : w - md - l.w; mostra(l, x, yt, Math.max(x + 6, Math.min(x + l.w - 6, l.px)), cima ? yt + l.h : yt); y = cima ? yt - 7 : yt + l.h + 7; l.ok = 1; }
          L.filter(l => (l.py < cy) === cima && (l.px < cx) === (s === 'e') && !g.includes(l)).forEach(l => l.el.style.display = 'none');
        }
      }
    }
    while (labSvg.children.length > out.length * 2) labSvg.lastChild.remove();
    out.forEach(([a, b, c, d], i) => { let l = labSvg.children[i * 2], o = labSvg.children[i * 2 + 1]; if (!l) { l = labSvg.appendChild(document.createElementNS(labSvg.namespaceURI, 'line')); o = labSvg.appendChild(document.createElementNS(labSvg.namespaceURI, 'circle')); o.setAttribute('r', '2.6'); } l.setAttribute('x1', a); l.setAttribute('y1', b); l.setAttribute('x2', c); l.setAttribute('y2', d); o.setAttribute('cx', c); o.setAttribute('cy', d); });
  }

  // ---------- malhas ----------
  const meshes = []; const byKey = {}; const byId = {}; const loaded = {}; const sysOn = { esq: true, art: true }; let region = '';
  const mats = {};
  const baseColor = m => { if (m.s === 'car') return veinish(m.k) ? '#3f6fb5' : m.k === 'coracao' ? '#b04a3e' : '#c4392f'; if (m.k === 'ventriculos' || m.k === 'plexo-corioide') return '#5f9fd4'; if (m.s === 'ner' && /substancia-branca|corpo-caloso|capsula|fornice|comissura/.test(m.k)) return '#f2ece4'; if (m.s === 'ner' && /nucleo|putame|globo|talamo|amigdal|hipocampo/.test(m.k)) return '#c98b86'; return SYS[m.s][1]; };
  const saiu = () => morto || !v.isConnected;
  // aviso de carregamento: no meio da tela ao abrir; depois, uma faixa pequena que não tapa o modelo
  const cargas = new Map(), ab = new AbortController();
  function pintaCarga() {
    const el = $('#a3l', v); if (!el) return; const L = [...cargas.values()]; el.style.display = L.length ? '' : 'none'; if (!L.length) { el.innerHTML = ''; return; }
    el.classList.toggle('mini', meshes.length > 200); const c = L.find(x => x.erro) || L[0], ch = c.g + (c.erro ? '!' : '');
    if (el.dataset.c !== ch || !el.firstChild) {
      el.dataset.c = ch; el.innerHTML = c.erro ? `<div><b>Não deu para baixar</b><p class="mut sm">${esc(GLABEL[c.g])}. Confira a internet.</p><button class="btn p s" data-tenta>Tentar de novo</button></div>`
        : `<div><b>${meshes.length > 200 ? esc(GLABEL[c.g]) : 'Carregando o modelo'}</b><div class="bar"><i id="lbar"></i></div><span class="mut sm" id="ltx">${meshes.length > 200 ? '' : esc(GLABEL[c.g]) + ' · '}${(man.groups[c.g].bytes / 1e6).toFixed(1).replace('.', ',')} MB</span></div>`;
      const b = el.querySelector('[data-tenta]'); if (b) b.onclick = () => c.tenta();
    }
    const b = el.querySelector('#lbar'); if (b) b.style.width = Math.min(100, c.p * 100).toFixed(1) + '%';
  }
  const semNormal = function (r, out) { const n = this.geometry.attributes.normal; delete this.geometry.attributes.normal; THREE.Mesh.prototype.raycast.call(this, r, out); if (n) this.geometry.attributes.normal = n; };
  const solta = function () { this.array = null; }; // as normais só servem à placa de vídeo: saem da memória depois de enviadas
  // ---------- lotes ----------
  // As peças continuam sendo malhas separadas (toque, corte, caixa, cor), mas ficam num grupo que não é desenhado. Quem desenha
  // é o corpo: todas as peças num só par de buffers na placa (`B`), em que cada trecho seguido com o mesmo material é uma chamada.
  // Os materiais são os mesmos, então a imagem não muda. Os buffers crescem a cada grupo baixado; as peças sobem em remessas.
  let nPid = 0; const LOTE = 33000, gl = renderer.getContext(), B = { v: 0, i: 0, p: null, n: null, x: null }, doCorpo = [], pecas = new THREE.Group(); pecas.visible = false; pecas.matrixWorldAutoUpdate = false; scene.add(pecas);
  const poeB = (b, o, a) => { gl.bindBuffer(gl.COPY_WRITE_BUFFER, b); gl.bufferSubData(gl.COPY_WRITE_BUFFER, o, a); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); }; // COPY_WRITE: não mexe no que o three deixou ligado
  const malhaB = (m, sem) => { m.userData.lote = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = sem; scene.add(m); return m; }, nada = () => { };
  const corpo = malhaB(new THREE.Mesh(new THREE.BufferGeometry(), []), nada), corpoM = corpo.material, livres = []; corpo.visible = false;
  // reserva lugar para mais nv vértices e ni índices e devolve onde eles começam
  function cresce(nv, ni) {
    const v0 = B.v, i0 = B.i; B.v += nv; B.i += ni;
    for (const [k, ant, tot] of [['p', v0 * 12, B.v * 12], ['n', v0 * 8, B.v * 8], ['x', i0 * 4, B.i * 4]]) {
      const b = gl.createBuffer(); if (k === 'x') { const va = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bindVertexArray(va); } // o primeiro uso decide o tipo: índice nasce como índice
      gl.bindBuffer(gl.COPY_WRITE_BUFFER, b); gl.bufferData(gl.COPY_WRITE_BUFFER, tot, gl.STATIC_DRAW);
      if (B[k]) { gl.bindBuffer(gl.COPY_READ_BUFFER, B[k]); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, ant); gl.bindBuffer(gl.COPY_READ_BUFFER, null); }
      gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); B[k] = b;
    }
    const at = (b, t, n, by, c) => new THREE.GLBufferAttribute(b, t, n, by, c), nor = at(B.n, gl.SHORT, 4, 2, B.v); nor.normalized = true;
    for (const [m, nome] of [[corpo, 'normal'], [veus[0], 'nv']]) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', at(B.p, gl.FLOAT, 3, 4, B.v)); g.setAttribute(nome, nor); g.setIndex(at(B.x, gl.UNSIGNED_INT, 1, 4, B.i));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 860, 90), 1000); const v = m.geometry; if (m === corpo) m.geometry = g; else { g.setDrawRange(0, 0); for (const x of veus) x.geometry = g; } v.dispose(); // o descarte apaga também os buffers antigos
    }
    return { v0, i0 };
  }
  const novoLote = (R, tv, ti) => ({ R, tv, v: 0, i: 0, v0: R.v0 + R.v, i0: R.i0 + R.i, pos: new Float32Array(tv * 3), nor: new Int16Array(tv * 4), idx: new Uint32Array(ti), pecas: [] });
  function fechaLote(L) { poeB(B.p, L.v0 * 12, L.pos); poeB(B.n, L.v0 * 8, L.nor); poeB(B.x, L.i0 * 4, L.idx); doCorpo.push(...L.pecas); L.R.v += L.v; L.R.i += L.i; L.pos = L.nor = L.idx = null; }
  // ---------- véu: as peças translúcidas (ao redor da escolhida, opacidade) ----------
  // Precisam sair uma a uma de trás para a frente, e eram ~900 chamadas. Aqui saem em ordem numa chamada só (multi_draw):
  // cor, brilho, opacidade e acabamento de cada peça vêm de uma textura, e o número da peça vai na 4ª casa da normal.
  // As que pedem costas e frente (opacidade média) vão em chamadas diretas. Peça solta (encéfalo) no meio da ordem divide o véu.
  const multi = gl.getExtension('WEBGL_multi_draw'), LP = 1024, est = new Float32Array(LP * 8), estM = [], estT = new THREE.DataTexture(est, 2, LP, THREE.RGBAFormat, THREE.FloatType); estT.needsUpdate = true;
  const veuM = new THREE.MeshStandardMaterial({ metalness: 0, side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true });
  const troca = (t, a, b) => { if (!t.includes(a)) console.warn('atlas: véu', a); return t.replaceAll(a, b); }, CH = THREE.ShaderChunk;
  veuM.onBeforeCompile = sh => {
    sh.uniforms.estT = { value: estT };
    sh.vertexShader = 'attribute vec4 nv;\nuniform highp sampler2D estT;\nflat varying vec4 vA, vB;\n' + troca(troca(sh.vertexShader, '#include <beginnormal_vertex>', troca(CH.beginnormal_vertex, 'vec3( normal )', 'nv.xyz')), '#include <begin_vertex>', '#include <begin_vertex>\nint pid = int( nv.w * 32767.0 + 0.5 ); vA = texelFetch( estT, ivec2( 0, pid ), 0 ); vB = texelFetch( estT, ivec2( 1, pid ), 0 );');
    let f = 'flat varying vec4 vA, vB;\n' + sh.fragmentShader; // vB.a: 0/1 = acabamento (0 osso, 1 mole), +2 = costas e frente
    f = troca(f, 'vec4( diffuse, opacity )', 'vA'); f = troca(f, 'totalEmissiveRadiance = emissive', 'totalEmissiveRadiance = vB.rgb');
    f = troca(f, '#include <roughnessmap_fragment>', troca(CH.roughnessmap_fragment, 'roughnessFactor = roughness', 'roughnessFactor = mod( vB.a, 2.0 ) > 0.5 ? 0.5 : 0.72'));
    f = troca(f, '#include <envmap_physical_pars_fragment>', troca(CH.envmap_physical_pars_fragment, 'envMapIntensity', '( mod( vB.a, 2.0 ) > 0.5 ? 0.85 : 0.55 )'));
    f = troca(f, '#include <normal_fragment_begin>', troca(CH.normal_fragment_begin, 'gl_FrontFacing ? 1.0 : - 1.0', '( vB.a > 1.5 ? dot( vNormal, cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ) >= 0.0 : gl_FrontFacing ) ? 1.0 : - 1.0'));
    sh.fragmentShader = f;
  };
  // o three prepara programa, buffers e luzes com uma chamada vazia; as peças do trecho são desenhadas logo depois, com tudo ainda ligado
  const fila = [], cont = new Int32Array(LP), desl = new Int32Array(LP);
  function desenhaVeu() {
    let n = 0; const T = gl.TRIANGLES, U = gl.UNSIGNED_INT, solta1 = () => { if (!n) return; if (multi) multi.multiDrawElementsWEBGL(T, cont, 0, U, desl, 0, n); else for (let k = 0; k < n; k++) gl.drawElements(T, cont[k], U, desl[k]); n = 0; };
    let cull = false; for (let k = this.de; k < this.ate; k++) {
      const m = fila[k][1], { i0, ni } = m.lote; if (!m.material.userData.duas) { if (cull) { gl.disable(gl.CULL_FACE); cull = false; } cont[n] = ni; desl[n++] = i0 * 4; continue; }
      solta1(); if (!cull) { gl.enable(gl.CULL_FACE); cull = true; } gl.cullFace(gl.FRONT); gl.drawElements(T, ni, U, i0 * 4); gl.cullFace(gl.BACK); gl.drawElements(T, ni, U, i0 * 4);
    }
    if (cull) gl.disable(gl.CULL_FACE); solta1();
  }
  const novoVeu = () => { const m = malhaB(new THREE.Mesh(veus.length ? veus[0].geometry : new THREE.BufferGeometry(), veuM), nada); m.onAfterRender = desenhaVeu; m.visible = false; veus.push(m); return m; }, veus = []; novoVeu();
  // posições, normais (média pela área, como computeVertexNormals), caixa e esfera de uma peça, direto nos arrays
  let nTmp = new Float32Array(30000);
  function decodifica(q, I, mn, ex, pos, n16) {
    const n3 = q.length, N = nTmp.length < n3 ? (nTmp = new Float32Array(n3)) : nTmp; N.fill(0, 0, n3); let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let j = 0; j < n3; j += 3) {
      pos[j] = mn[0] + q[j] / 65535 * ex[0]; pos[j + 1] = mn[1] + q[j + 1] / 65535 * ex[1]; pos[j + 2] = mn[2] + q[j + 2] / 65535 * ex[2]; const x = pos[j], y = pos[j + 1], z = pos[j + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    for (let j = 0; j < I.length; j += 3) {
      const a = I[j] * 3, b = I[j + 1] * 3, c = I[j + 2] * 3, bx = pos[b], by = pos[b + 1], bz = pos[b + 2], ux = pos[c] - bx, uy = pos[c + 1] - by, uz = pos[c + 2] - bz, wx = pos[a] - bx, wy = pos[a + 1] - by, wz = pos[a + 2] - bz, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
    }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; let r = 0;
    for (let j = 0, k = 0; j < n3; j += 3, k += 4) { const l = Math.sqrt(N[j] * N[j] + N[j + 1] * N[j + 1] + N[j + 2] * N[j + 2]) || 1; n16[k] = Math.round(N[j] / l * 32767); n16[k + 1] = Math.round(N[j + 1] / l * 32767); n16[k + 2] = Math.round(N[j + 2] / l * 32767); const x = pos[j] - cx, y = pos[j + 1] - cy, z = pos[j + 2] - cz, d = x * x + y * y + z * z; if (d > r) r = d; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(I, 1));
    geo.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), Math.sqrt(r)); return geo;
  }
  const visao = new THREE.Frustum(), mvp = new THREE.Matrix4(), ordem = new Map(), FURO = 9000, zv = new THREE.Vector3();
  // antes de cada desenho: lê visibilidade e material das peças e refaz os trechos do corpo e a fila do véu
  function monta(c) {
    c.updateWorldMatrix(true, false); visao.setFromProjectionMatrix(mvp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); fila.length = 0;
    const G = corpo.geometry.groups, M = corpoM; let n = 0, u = null, um = null; M.length = 0; ordem.clear();
    for (const m of doCorpo) {
      const mt = m.material; if (!m.visible) { u = null; continue; } if (!visao.intersectsSphere(m.geometry.boundingSphere)) { if (mt.transparent) u = null; continue; } // fora da tela não corta o trecho
      if (mt.transparent) { u = null; fila.push([zv.copy(m.geometry.boundingSphere.center).applyMatrix4(mvp).z, m]); continue; }
      const { i0, ni } = m.lote; if (u && um === mt && i0 - u.start - u.count <= FURO) { u.count = i0 + ni - u.start; continue; }
      let k = ordem.get(mt); if (k === undefined) { k = M.length; M.push(mt); ordem.set(mt, k); }
      u = G[n] = livres[n] ||= { start: 0, count: 0, materialIndex: 0 }; n++; um = mt; u.start = i0; u.count = ni; u.materialIndex = k;
    }
    G.length = n; corpo.visible = n > 0; let q = 0;
    if (fila.length) {
      for (const m of meshes) if (!m.lote && m.visible && m.material.transparent) fila.push([zv.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld).applyMatrix4(mvp).z, m]);
      fila.sort((a, b) => b[0] - a[0]); let w = null, muda = false;
      for (let k = 0; k < fila.length; k++) {
        const m = fila[k][1]; if (!m.lote) { m.renderOrder = 2 + k * 1e-5; w = null; continue; }
        if (!w) { w = veus[q] || novoVeu(); q++; w.de = k; w.renderOrder = 2 + k * 1e-5; w.visible = true; } w.ate = k + 1;
        const mt = m.material; if (estM[m.pid] !== mt) { estM[m.pid] = mt; muda = true; const o = m.pid * 8; mt.color.toArray(est, o); est[o + 3] = mt.opacity; mt.emissive.toArray(est, o + 4); est[o + 7] = (m.userData.s === 'esq' ? 0 : 1) + (mt.userData.duas ? 2 : 0); }
      }
      if (muda) estT.needsUpdate = true;
    }
    for (; q < veus.length; q++) veus[q].visible = false;
    montaAcid(c);
  }
  { const cru = renderer.render; renderer.render = (s, c) => { if (s === scene) monta(c); cru.call(renderer, s, c); }; }
  async function loadGroup(g) {
    if (loaded[g]) return loaded[g];
    loaded[g] = (async () => {
      const info = man.groups[g], c = { g, p: 0 }; cargas.set(g, c); let ab0;
      for (; ;) {
        c.erro = false; c.p = 0; pintaCarga();
        try { ab0 = await baixaB64(info.file, info.b64, got => { if (saiu()) throw new Error('saiu'); c.p = .8 * got / info.b64; pintaCarga(); }, ab.signal); if (ab0.byteLength < info.bytes) throw new Error('arquivo incompleto'); break; }
        catch (e) { if (saiu()) return; console.warn('atlas:', g, e.message); c.erro = true; pintaCarga(); await new Promise(ok => { c.tenta = ok; ab.signal.addEventListener('abort', ok, { once: true }); }); if (saiu()) return; }
      }
      if (saiu()) return; const pausa = fatias(), buf = { buffer: ab0 };
      const dv = new DataView(buf.buffer); let p = 4; const n = dv.getUint32(p, true); p += 4;
      const mn = [dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true)]; p += 12;
      const ex = [dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true)]; p += 12;
      // tamanho de cada peça, para já saber quais cabem no mesmo lote (o encéfalo fica solto: os hemisférios se afastam)
      const H = []; for (let i = 0, k = p; i < n; i++) { const nv = dv.getUint32(k, true), ni = dv.getUint32(k + 4, true), i32 = dv.getUint8(k + 8), v0 = k + 12, i0 = (v0 + nv * 6 + 3) & ~3; k = (i0 + ni * (i32 ? 4 : 2) + 3) & ~3; H.push({ nv, ni, i32, v0, i0 }); }
      let L = null, R = null; if (g !== 'neuro') { let tv = 0, ti = 0; for (const h of H) { tv += h.nv; ti += h.ni; } R = { ...cresce(tv, ti), v: 0, i: 0 }; }
      for (let i = 0; i < n; i++) {
        await pausa(); if (saiu()) return; // uma fatia por vez: a tela continua respondendo
        const { nv, ni, i32, v0, i0 } = H[i], q = new Uint16Array(ab0, v0, nv * 3), I = new (i32 ? Uint32Array : Uint16Array)(ab0, i0, ni);
        if (R && !L) { let tv = 0, ti = 0; for (let k = i; k < n && (k === i || tv + H[k].nv <= LOTE); k++) { tv += H[k].nv; ti += H[k].ni; } L = novoLote(R, tv, ti); }
        const base = L ? L.v : 0, pos = L ? L.pos.subarray(base * 3, (base + nv) * 3) : new Float32Array(nv * 3), n16 = L ? L.nor.subarray(base * 4, (base + nv) * 4) : new Int16Array(nv * 4), geo = decodifica(q, I, mn, ex, pos, n16);
        const meta = info.meshes[i], cor = new THREE.Color(baseColor(meta));
        const mesh = new THREE.Mesh(geo, undefined); mesh.material.dispose(); mesh.matrixAutoUpdate = false; mesh.raycast = semNormal; mesh.userData = { ...meta, base: cor, base0: cor.clone() };
        if (meta.s === 'mus' && S.st.settings.gesso) mesh.userData.base = new THREE.Color(GESSO); veste(mesh);
        mesh.visible = !!sysOn[meta.s] && !region && !iso && !chal && !ghost.size && !(neuro && neuro.st.on) && !(tronco && tronco.st.on);
        if (L) {
          const vb = L.v0 + base, idx = L.idx, li = L.i, pid = mesh.pid = nPid++; for (let j = 0; j < ni; j++) idx[li + j] = I[j] + vb; for (let j = 3; j < nv * 4; j += 4) n16[j] = pid; mesh.lote = { i0: L.i0 + li, ni }; L.pecas.push(mesh); L.v += nv; L.i += ni; pecas.add(mesh);
          if (L.v === L.tv) { fechaLote(L); L = null; req(); } // o corpo vai aparecendo enquanto monta
        } else { geo.setAttribute('normal', new THREE.BufferAttribute(n16, 4, true).onUpload(solta)); scene.add(mesh); }
        meshes.push(mesh); (byKey[meta.k] ||= []).push(mesh); byId[meta.id] = mesh; if (i % 12 === 0) { c.p = .8 + .2 * i / n; pintaCarga(); }
      }
      cargas.delete(g); pintaCarga(); if (g === 'neuro') prepara(.1); applyVis(); paintSys(); req();
    })();
    return loaded[g];
  }
  // ---------- materiais ----------
  // um material para cada combinação de acabamento, cor, brilho e opacidade (eram ~940, um por malha):
  // a placa troca muito menos de estado. cor/em: destaque da seleção; op: opacidade (applyVis)
  const cacheMat = new Map();
  // na passada das costas o three inverte o sentido da frente: o lado sai da própria geometria, não de gl_FrontFacing
  const LADO = THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', 'dot( vNormal, cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ) < 0.0 ? - 1.0 : 1.0');
  const novoMat = (aca, op) => new THREE.MeshStandardMaterial({ roughness: { t: .55, o: .72, n: .58, m: .5 }[aca], metalness: 0, envMapIntensity: { t: .8, o: .55, n: .85, m: .85 }[aca], side: THREE.DoubleSide, opacity: op, transparent: op < 1, depthWrite: op >= .99, forceSinglePass: true });
  // manda compilar antes de precisar (a placa compila enquanto as malhas baixam): sem isso, o primeiro quadro e a primeira busca engasgam
  const provas = [], prepara = op => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(12), 4, true)); const m = new THREE.Mesh(g, novoMat('o', op)); provas.push(m); renderer.compile(m, cam, scene); };
  function veste(m) {
    const d = m.userData, op = d.op ?? 1, cor = (d.cor || d.base).getHex(), em = d.em || ''; if (d.vCor === cor && d.vOp === op && d.vEm === em && m.material === d.vMat) return;
    const aca = d.tronco ? 't' : d.s === 'esq' ? 'o' : d.s === 'ner' ? 'n' : 'm', k = aca + cor + '|' + op + '|' + em; let mt = cacheMat.get(k);
    if (!mt) {
      if (cacheMat.size > 160) { const uso = new Set(meshes.map(x => x.material)); for (const [q, x] of cacheMat) if (!uso.has(x)) { x.dispose(); cacheMat.delete(q); } }
      // translúcido: o three desenha cada malha em duas passadas (costas e frente) e refaz o programa a cada uma, o que custava
      // 30 ms por quadro. Nas quase invisíveis basta uma passada; nas outras ficam as duas, com o mesmo programa dos dois lados
      mt = novoMat(aca, op);
      mt.color.setHex(cor); if (em) { const [c, f] = em.split('*'); mt.emissive.set(c).multiplyScalar(+f); } cacheMat.set(k, mt);
      if (op < 1 && op > .3) { mt.userData.duas = true; Object.defineProperty(mt, 'needsUpdate', { set() { } }); mt.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', LADO); setTimeout(() => { mt.forceSinglePass = false; req(); }); }; }
    }
    const corta = !!(corte && corte.st.on); if (corta !== !!(mt.clippingPlanes && mt.clippingPlanes.length)) { mt.clippingPlanes = corta ? [corte.plane] : null; if (mt.userData.duas) mt.forceSinglePass = true; mt.version++; }
    m.material = mt; d.vCor = cor; d.vOp = op; d.vEm = em; d.vMat = mt;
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
      d.op = op; veste(m);
      m.renderOrder = op < 1 ? 2 : 0;
    }
    paintAcid(); hooks.after && hooks.after(); corte && corte.st.on && corte.update();
    $('#a3vt', v).hidden = !!chal || !(region || iso || hidden.size || transp.size || ghost.size); req();
  }
  function paintSys() {
    const cx = $('#a3sys', v); if (cx.children.length) { $$('input', cx).forEach(i => i.checked = !!sysOn[i.dataset.s]); return; } // não refaz a lista: quem usa teclado perderia o lugar
    const cnt = {}; for (const g of Object.values(man.groups)) for (const m of g.meshes) cnt[m.s] = (cnt[m.s] || 0) + 1;
    cx.innerHTML = Object.entries(SYS).filter(([k]) => cnt[k]).map(([k, [n]]) => `<label><input type="checkbox" data-s="${k}" ${sysOn[k] ? 'checked' : ''}>${n}</label>`).join('');
    $$('input', cx).forEach(i => i.onchange = async () => { const s = i.dataset.s, liga = i.checked; if (liga && s !== 'ner' && tronco && tronco.st.on) { tronco.sair(); } sysOn[s] = liga; paintSys(); if (liga) await loadGroup(SYS[s][2]); if (!saiu()) applyVis(); });
  }

  // ---------- câmera ----------
  const center = new THREE.Vector3(0, 900, 0); let radius = 1000;
  function frame(box, dir, folga = 1) {
    if (box.isEmpty()) return; const de = [cam.position.clone(), ctr.target.clone()]; if (voo) { cam.position.copy(voo.p1); ctr.target.copy(voo.t1); } voo = null;
    const c = box.getCenter(new THREE.Vector3()); const s = box.getSize(new THREE.Vector3());
    const d = (dir || cam.position.clone().sub(ctr.target)).clone().normalize();
    const up = Math.abs(d.y) > .9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(up, d).normalize(); const up2 = new THREE.Vector3().crossVectors(d, right);
    const corners = []; for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z).sub(c));
    const w = Math.max(...corners.map(p => Math.abs(p.dot(right)))), h = Math.max(...corners.map(p => Math.abs(p.dot(up2)))), dep = Math.max(...corners.map(p => Math.abs(p.dot(d))));
    const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const dist = Math.max(h / tv, w / (tv * cam.aspect), 110) * ((neuro && neuro.st.on) || (tronco && tronco.st.on) ? (host.clientWidth > 1000 ? 1.5 : 1.3) : 1.18 * folga) + dep;
    ctr.target.copy(c); cam.position.copy(c).add(d.multiplyScalar(dist)); cam.near = Math.max(1, dist / 100); cam.far = dist * 20; enq = { h: h / (tv * (dist - dep)), w: w / (tv * cam.aspect * (dist - dep)) }; cam.updateProjectionMatrix(); ctr.update();
    // vai até lá girando em volta da peça, em vez de saltar
    if (pronto && !calmo.matches && !captura()) {
      const a = de[0].clone().sub(de[1]), b = cam.position.clone().sub(c); voo = { ini: performance.now(), p1: cam.position.clone(), t1: c.clone(), t0: de[1], d0: a.length(), d1: b.length(), a: a.clone().normalize(), q: new THREE.Quaternion().setFromUnitVectors(a.normalize(), b.normalize()), near: cam.near, far: cam.far };
      cam.near = Math.max(1, Math.min(voo.d0, voo.d1) / 100); cam.far = Math.max(voo.d0, voo.d1) * 20; cam.position.copy(de[0]); ctr.target.copy(de[1]); req();
    }
    desloca(); cam.updateProjectionMatrix();
  }
  const qi = new THREE.Quaternion(), qa = new THREE.Quaternion();
  function anda() {
    const u = Math.min(1, (performance.now() - voo.ini) / 420), e = u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2; ctr.target.lerpVectors(voo.t0, voo.t1, e);
    if (u >= 1) { cam.position.copy(voo.p1); cam.near = voo.near; cam.far = voo.far; cam.updateProjectionMatrix(); voo = null; }
    else cam.position.copy(voo.a).applyQuaternion(qa.slerpQuaternions(qi, voo.q, e)).multiplyScalar(voo.d0 * (voo.d1 / voo.d0) ** e).add(ctr.target);
    need = true;
  }
  ctr.addEventListener('start', () => { voo = null; }); // o dedo manda: o movimento automático para onde estiver
  const boxOf = list => { const b = new THREE.Box3(); for (const m of list) if (m.visible || list.length < 5) b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); return b; };
  const visBox = () => boxOf(meshes.filter(m => m.visible));
  const DIRS = { ant: [0, 0, 1], post: [0, 0, -1], latd: [-1, 0, 0], late: [1, 0, 0], sup: [0, 1, -.001], inf: [0, -1, .001] };
  $('#a3v', v).onclick = e => { const b = e.target.closest('[data-v]'); if (b) frame(visBox(), new THREE.Vector3(...DIRS[b.dataset.v]).normalize()); };
  $('#a3reg', v).onchange = e => { region = e.target.value; applyVis(); frame(visBox()); };

  // ---------- seleção e ficha ----------
  const AMBAR = new THREE.Color('#f2b04a'), CORALC = new THREE.Color(CORAL);
  let sel = null, selTodo = false, selParte = false; // selParte: a busca pediu uma parte pelo nome (arco da aorta, cabeça longa...)
  const ray = new THREE.Raycaster(), pr = new THREE.Vector3(); ray.layers.enable(1); const ptr = new THREE.Vector2();
  let lastHit = null;
  // primeira superfície no caminho do raio: caixas em ordem de distância, e só abre os triângulos das que podem ganhar
  function raio(o, d, lista, corta) {
    const F = [], ix = 1 / d.x, iy = 1 / d.y, iz = 1 / d.z; let bt = Infinity, bo = null;
    for (const m of lista) {
      const g = m.geometry, e = m.matrixWorld.elements, b = g.boundingBox || (g.computeBoundingBox(), g.boundingBox), x = o.x - e[12], y = o.y - e[13], z = o.z - e[14];
      const a0 = (b.min.x - x) * ix, a1 = (b.max.x - x) * ix, b0 = (b.min.y - y) * iy, b1 = (b.max.y - y) * iy, c0 = (b.min.z - z) * iz, c1 = (b.max.z - z) * iz;
      const t0 = Math.max(Math.min(a0, a1), Math.min(b0, b1), Math.min(c0, c1), 0), t1 = Math.min(Math.max(a0, a1), Math.max(b0, b1), Math.max(c0, c1)); if (t1 < t0 - 1e-3) continue; F.push([t0 || 0, m, x, y, z]);
    }
    F.sort((a, b) => a[0] - b[0]);
    for (const [t0, m, x, y, z] of F) {
      if (t0 > bt + 1e-3) break; const g = m.geometry, P = g.attributes.position.array, I = g.index && g.index.array, n = I ? I.length : P.length / 3, cap = !!m.userData.cap, frente = m.material.side === THREE.FrontSide;
      for (let i = 0; i < n; i += 3) {
        const a = (I ? I[i] : i) * 3, b = (I ? I[i + 1] : i + 1) * 3, c = (I ? I[i + 2] : i + 2) * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, wx = P[c] - ax, wy = P[c + 1] - ay, wz = P[c + 2] - az;
        const px = d.y * wz - d.z * wy, py = d.z * wx - d.x * wz, pz = d.x * wy - d.y * wx, det = ux * px + uy * py + uz * pz; if (det === 0 || (frente && det < 0)) continue;
        const f = 1 / det, sx = x - ax, sy = y - ay, sz = z - az, k = (sx * px + sy * py + sz * pz) * f; if (k < 0 || k > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, l = (d.x * qx + d.y * qy + d.z * qz) * f; if (l < 0 || k + l > 1) continue;
        const t = (wx * qx + wy * qy + wz * qz) * f; if (t < 0 || t >= bt) continue; if (corta && !cap && !corte.keeps(pr.copy(o).addScaledVector(d, t))) continue; bt = t; bo = m;
      }
    }
    return bo && { object: bo, distance: bt, point: o.clone().addScaledVector(d, bt) };
  }
  function pickAt(x, y) {
    const r = cvs.getBoundingClientRect(); ptr.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam);
    const caps = corte && corte.st.on ? corte.capG.children : [], first = list => raio(ray.ray.origin, ray.ray.direction, list, corte && corte.st.on);
    const hit = first(meshes.filter(m => m.visible && m.material.opacity > .3).concat(caps)) || first(meshes.filter(m => m.visible));
    lastHit = hit ? hit.point.clone() : null; return hit ? (hit.object.userData.cap ? hit.object.userData.src : hit.object) : null;
  }
  function pickAcid(x, y) { if (!acG.visible) return null; const r = cvs.getBoundingClientRect(); ptr.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(acG.children.filter(c => c.visible && c.userData.acid), false)[0]; if (!h) return null; const b = pickAt(x, y); if (b && lastHit && lastHit.distanceTo(cam.position) + 2 < h.distance && !(b.userData.s === 'esq' || b.userData.s === 'art')) return null; return h.object.userData.acid; }
  function highlight() {
    const G = sel ? new Set(group(sel)) : null;
    for (const m of meshes) { const d = m.userData, on = G && G.has(m); d.em = on ? '#5a1c0a*.35' : ''; d.cor = on ? (d.s === 'mus' && !S.st.settings.gesso ? AMBAR : CORALC) : null; veste(m); }
    corte && corte.st.on && corte.update(); req();
  }
  let abriu = 0;
  function showFx(html) { fimMarca(); if (mqC.matches) painel(''); if (!fx.classList.contains('on')) abriu = performance.now(); atl.classList.remove('nofx'); fx.style.display = ''; fx.classList.add('on'); const ro = fx.firstElementChild; ro.innerHTML = html; ro.scrollTop = 0; guarda(); desloca(); return fx; }
  function closeFx() { const tecla = fx.contains(document.activeElement) && document.activeElement.matches(':focus-visible'); atl.classList.add('nofx'); fx.style.display = 'none'; fx.classList.remove('on'); desloca(); if (tecla) $('#a3bar button', v).focus({ preventScroll: true }); } // quem usa teclado não perde o lugar
  // fechar a ficha também desfaz o "ao redor translúcido" que a busca liga
  function fechaFicha() { const x = fx.querySelector('[data-x]'); x ? x.click() : closeFx(); }
  // ossos e discos em série (vértebras, costelas, falanges...): o toque escolhe um só; a busca pelo conjunto, todos
  const group = m => (byKey[m.userData.k] || []).filter(x => (x.userData.side === m.userData.side || !m.userData.side) && (x.userData.n === m.userData.n || (m === sel && selTodo) || !(m === sel && selParte) && !/^(esq|art)$/.test(m.userData.s)));
  function select(m, focus, todo = false, parte = false) {
    if (acOsso) setAcid(acOsso.antes); sel = m; selTodo = todo; selParte = parte; highlight(); if (!m) return closeFx();
    if (ghost.size && ghost.has(m.uuid)) { ghost.clear(); const g = new Set(group(m)); for (const x of meshes) if (!g.has(x)) ghost.add(x.uuid); applyVis(); } // com o resto translúcido, a vez passa para a nova estrutura
    showFx(ficha(m.userData)); estuda(m.userData); fx.querySelector('[data-x]').onclick = () => { ghost.clear(); select(null); applyVis(); }; hooks.fichaWire && hooks.fichaWire(fx, m.userData);
    fx.querySelectorAll('[data-acid]').forEach(b => b.onclick = () => goAcid(b.dataset.acid));
    const ai = fx.querySelector('[data-ai]'); if (ai) ai.onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Explique a estrutura "${m.userData.n}" (${SYS[m.userData.s][0]}): localização, relações, irrigação, inervação e correlação clínica.`); };
    if (focus) frame(boxOf(group(m)), null, 1.25);
  }
  // da peça para o estudo: os cartões dela e o trecho do resumo (só aparece o que existe). Os ids saem dos dados, sem montar o banco
  const visc = load('data/visceras.json').catch(() => ({ v: [] })), fc = import('./flashcards.js').catch(() => null); let vis_ = { v: [] }; visc.then(x => { vis_ = x; }); fc.then(f => f && f.noResumo({ name: '' })).catch(() => { });
  const idsDe = (d, s, M) => {
    if (M) return ['o', 'i', 'n', 'a'].map(x => `m:${M.id}:${x}`); const p = ne.p.find(p => p.id === (s.ref || d.k)), n = p ? [p.e && `n:${p.id}:e`, p.f && `n:${p.id}:f`].filter(Boolean) : [];
    const x = vis_.v.filter(x => (x.k3 || x.id) === d.k).flatMap(x => ['loc', 'mor', 'irr', 'inv', 'fun', 'cl'].filter(c => x[c]).map(c => `vi:${x.id}:${c}`)); return [...n, ...x, ...(sel && d.s === 'esq' ? acidentesDe(sel).map(a => 'l:' + a.l.id) : [])];
  };
  // quem sai daqui para treinar ou ler e usa o Voltar do aparelho reencontra esta peça, mesmo que tenha entrado no Atlas por outra
  const chaveDe = d => selParte || !selTodo && /^(esq|art)$/.test(d.s) ? `malha:${d.k}:${d.n}` : d.k, lugarDaPeca = d => { if (d.tronco) return; try { history.replaceState({ ...history.state, peca: chaveDe(d) }, ''); } catch { } };
  function estuda(d) {
    const el = fx.querySelector('.est-f'); if (!el) return; const M = mu.m.find(x => x.id === d.k), s = (selTodo && st.s[d.k]) || porNome[d.n] || st.s[d.k] || {}, n = M ? M.n : s.n || d.n, ids = idsDe(d, s, M), hoje = ids.filter(i => isDue(S.st.srs[i])).length;
    if (ids.length) { const b = document.createElement('a'); b.className = 'lin'; b.href = '#flashcards-peca'; b.innerHTML = `<b>Treinar</b><span class="num">${ids.length} ${ids.length === 1 ? 'cartão' : 'cartões'}${hoje ? `, ${hoje} para hoje` : ''}</span>`; b.onclick = () => { lugarDaPeca(d); sessionStorage.setItem('corpus-peca', JSON.stringify({ n, ids, volta: '#atlas-' + encodeURI(chaveDe(d)) })); }; el.append(b); }
    fc.then(f => f && f.noResumo({ name: n })).then(async r => { if (!r || !el.isConnected) return; const m = (await load('data/modules.json')).mods.find(m => m.id === r[0]); if (!m || !el.isConnected) return; const a = document.createElement('a'); a.className = 'lin'; a.href = '#teoria-' + r[0]; a.innerHTML = `<b>Ler no resumo</b><span>${esc(m.t)}</span>`; a.onclick = () => { lugarDaPeca(d); sessionStorage.setItem('corpus-achar', '=' + r[1]); }; el.append(a); }).catch(() => { });
  }
  // fichas próprias de malhas que dividem a mesma chave (ex.: cada osso do carpo dentro de 'carpo'): campo nm em structures.json
  const porNome = Object.fromEntries(Object.values(st.s).filter(x => x.nm).map(x => [x.nm, x]));
  function ficha(d) {
    const M = mu.m.find(x => x.id === d.k); const s = (selTodo && st.s[d.k]) || porNome[d.n] || st.s[d.k] || {}; const r = s.ref ? ne.p.find(p => p.id === s.ref) : null;
    const side = d.side === 'D' ? 'direito' : d.side === 'E' ? 'esquerdo' : '';
    const row = (l, t) => t ? `<div><b>${l}</b>${esc(t)}</div>` : '';
    let body = '';
    const rel = M ? la.l.filter(l => l.t === 'fixa' && norm(l.c).includes(norm(M.n).split(' ').slice(0, 2).join(' '))) : [];
    const relH = rel.length ? `<div><b>Acidentes ósseos onde se fixa</b><div class="atl" style="margin-top:4px">${rel.map(l => `<button class="chip" data-acid="${l.id}">${esc(l.n)}</button>`).join('')}</div></div>` : '';
    if (M) body = relH + row('Nome em latim', M.lat) + row('Sistema', 'Muscular · ' + mu.grupos[M.g]) + row('Origem', M.o) + row('Inserção', M.i) + row('Inervação', M.nv + (M.rz ? ` (${M.rz})` : '')) + row('Função', M.a) + row('Irrigação', M.ir) + row('Correlação clínica', M.cl) + row('Variação', M.var);
    else body = row('Nome em latim', s.lat) + row('Sistema', SYS[d.s][0]) + row('Localização', s.loc || (r && r.loc)) + row('Características morfológicas', s.mor) + row('Função', s.fun || (r && r.f)) + row('Origem embriológica', r && r.e) + row('Relações anatômicas', s.rel) + row('Irrigação', s.irr) + row('Inervação', s.inv) + row('Correlação clínica', s.cl || (r && r.cl)) + row('Nota', s.nota);
    if (hooks.ficha && d.s === 'ner') { const extra = hooks.ficha(d, !!(s.cl || (r && r.cl))); if (extra) body = extra + body.replace(/<div><b>Localização<\/b>[^<]*<\/div>/, ''); }
    if (!body.replace(/<[^>]+>/g, '').trim()) body = '<p class="mut">Ficha ainda não escrita.</p>';
    const ac = (a, n) => `<button data-a="${a}">${ICO[a]}<span>${n}</span></button>`, fato = (t, x) => x ? `<div><dt>${t}</dt><dd>${esc(x)}</dd></div>` : '';
    const func = M ? M.a : s.fun || (r && r.f) || s.loc || (EN && EN.giros[d.k] || {}).d, nerv = M ? M.nv + (M.rz ? ` (${M.rz})` : '') : s.inv;
    const nAc = sel ? acidentesDe(sel).length : 0;
    return `<button class="btn g s fx-x" data-x>Fechar</button><div><h2 class="nome">${esc(M ? M.n : (s.n || d.n))}</h2><p class="mut" style="font-size:15px;margin-top:4px">${!M && !selTodo && s.n && s.n !== d.n && (selParte || /^(esq|art)$/.test(d.s)) || M && selParte && M.n !== d.n ? esc(d.n) + '. ' : ''}${esc(SYS[d.s][0])}${side ? ', lado ' + side : ''}</p></div>${func ? `<dl class="fatos">${fato(M ? 'Ação' : s.fun || (r && r.f) ? 'Função' : 'Localização', func)}${M ? fato('Inervação', nerv) : ''}</dl>` : ''}<div class="est-f"></div>
    <div class="ac">${ac('iso', iso ? 'Ver o resto' : 'Isolar')}${ac('hide', 'Ocultar')}${ac('tr', transp.has((byId[d.id] || {}).uuid) ? 'Opaco' : 'Translúcido')}${ac('focus', 'Aproximar')}${nAc ? `<button data-a="acid" class="lac">${ICO.acid}<span>Acidentes ósseos</span><i class="num">${nAc}</i></button>` : ''}</div>
    <details><summary>Ficha completa</summary><div class="kv">${body}</div><button class="btn g s" data-ai style="margin-top:14px">Explicar com o assistente</button></details>`;
  }
  // toque simples escolhe; arrasto e gesto de dois dedos não; dois toques seguidos aproximam da estrutura
  let down = null, ult = null; const dedos = new Set(), mqC = matchMedia('(max-width:759px)');
  const perto = (a, e, d) => Math.hypot(e.clientX - a.x, e.clientY - a.y) <= d;
  cvs.addEventListener('pointerdown', e => { if (e.isPrimary) dedos.clear(); dedos.add(e.pointerId); down = dedos.size > 1 || e.button > 0 ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp, tol: e.pointerType === 'mouse' ? 5 : 10 }; if (dedos.size > 1) ult = null; });
  cvs.addEventListener('pointermove', e => { if (down && !perto(down, e, down.tol)) down = null; });
  cvs.addEventListener('pointercancel', e => { dedos.delete(e.pointerId); down = null; });
  addEventListener('pointerup', solto); addEventListener('pointercancel', solto); function solto(e) { dedos.delete(e.pointerId); }
  const segundo = e => ult && e.timeStamp - ult.t < 360 && perto(ult, e, 28);
  const aproxima = () => { ult = null; if (chal || marking) return; if (sel) frame(boxOf(group(sel)), null, 1.25); else if (acSel) showAcid(acSel, true); };
  cvs.addEventListener('pointerup', e => {
    dedos.delete(e.pointerId); const d = down; down = null; if (!d || e.timeStamp - d.t > 700) return;
    if (segundo(e) && (sel || acSel)) return aproxima();
    ult = { x: e.clientX, y: e.clientY, t: e.timeStamp }; toca(e);
  });
  // no celular a ficha pode subir por baixo do dedo: o segundo toque ainda vale para o modelo e nenhum botão é apertado sem querer
  fx.addEventListener('pointerup', e => { if (mqC.matches && segundo(e)) aproxima(); }, true);
  fx.addEventListener('click', e => { if (mqC.matches && e.detail && performance.now() - abriu < 380) { e.stopPropagation(); e.preventDefault(); } }, true);
  function toca(e) {
    if (marking) return markAt(e.clientX, e.clientY);
    if (!chal) { const a = pickAcid(e.clientX, e.clientY); if (a) return acOsso ? entraAcid(a) : showAcid(a); }
    const m = pickAt(e.clientX, e.clientY);
    if (acOsso && m && acOsso.g.includes(m)) { const a = acPerto(); if (a) return entraAcid(a); return listaOsso(); } // no próprio osso, vale a marca mais próxima do toque
    if (!chal && hooks.click && hooks.click(m, lastHit)) return;
    if (chal) return chalClick(m);
    if (m && $('#peel', v).checked) { for (const x of group(m)) hidden.add(x.uuid); applyVis(); return; }
    if (!m && ghost.size) return fechaFicha();
    if (!m && acSel) return fechaFicha();
    select(m, false);
  }
  let tipT = 0; const tip = $('#tip', v);
  cvs.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || chal) { tip.style.display = 'none'; return; } const now = performance.now(); if (now - tipT < 70) return; tipT = now; const a = pickAcid(e.clientX, e.clientY); const m = pickAt(e.clientX, e.clientY); const r = host.getBoundingClientRect(); const ht = !a && m && hooks.tip ? hooks.tip(m, lastHit) : null; if (a || m) { tip.textContent = a ? LA[a].n : ht || m.userData.n; tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.style.display = 'block'; } else tip.style.display = 'none'; });
  cvs.addEventListener('pointerleave', () => tip.style.display = 'none');
  fx.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || !sel) return; const g = group(sel);
    if (b.dataset.a === 'iso') { iso = iso ? null : new Set(g.map(m => m.uuid)); b.lastElementChild.textContent = iso ? 'Ver o resto' : 'Isolar'; applyVis(); if (iso) frame(boxOf(g)); }
    if (b.dataset.a === 'hide') { g.forEach(m => hidden.add(m.uuid)); select(null); applyVis(); }
    if (b.dataset.a === 'tr') { const on = !transp.has(g[0].uuid); g.forEach(m => on ? transp.add(m.uuid) : transp.delete(m.uuid)); b.lastElementChild.textContent = on ? 'Opaco' : 'Translúcido'; applyVis(); }
    if (b.dataset.a === 'focus') frame(boxOf(g));
    if (b.dataset.a === 'acid') abreOsso(sel);
  });
  $('#a3vt', v).onclick = $('#showAll', v).onclick = () => { if (acOsso) fechaFicha(); if (ghost.size) closeFx(), sel = acSel = null, highlight(); region = ''; $('#a3reg', v).value = ''; if (!chal?.acid) hidden.clear(); transp.clear(); ghost.clear(); iso = null; applyVis(); frame(visBox()); };
  $('#natu', v).onchange = e => { S.st.settings.gesso = e.target.checked; save(); for (const m of meshes) if (m.userData.s === 'mus') m.userData.base = e.target.checked ? new THREE.Color(GESSO) : m.userData.base0.clone(); highlight(); };
  let pedeOp = 0; const opVis = () => { if (!pedeOp) pedeOp = requestAnimationFrame(() => { pedeOp = 0; applyVis(); }); };
  $('#opM', v).oninput = e => { opM = +e.target.value; opVis(); };
  $('#opE', v).oninput = e => { opE = +e.target.value; opVis(); };

  // ---------- busca ----------
  // nomes antigos e populares que o estudante ainda encontra em livro, prova e serviço
  const SIN = { escapula: 'omoplata', patela: 'rotula', fibula: 'peronio perone', ulna: 'cubito', 'osso-do-quadril': 'iliaco ilio isquio pubis coxal bacia pelve', zigomatico: 'malar', talus: 'astragalo', atlas: 'c1', axis: 'c2', mandibula: 'queixo', 'triceps-sural': 'aquiles panturrilha calcanear', gastrocnemio: 'gemeos panturrilha', 'fibular-longo': 'peroneiro', 'fibular-curto': 'peroneiro', 'fibular-terceiro': 'peroneiro', esternocleidomastoideo: 'ecom', 'latissimo-do-dorso': 'grande dorsal', 'peitoral-maior': 'grande peitoral', 'gluteo-maximo': 'grande gluteo', 'levantador-do-anus': 'elevador assoalho pelvico', 'levantador-da-escapula': 'elevador', 'reto-femoral': 'quadriceps', 'vasto-lateral': 'quadriceps', 'vasto-medial': 'quadriceps', 'vasto-intermedio': 'quadriceps', 'biceps-femoral': 'isquiotibiais', semitendineo: 'isquiotibiais', semimembranaceo: 'isquiotibiais', supraespinal: 'manguito rotador supraespinhal', infraespinal: 'manguito rotador infraespinhal', 'redondo-menor': 'manguito rotador', subescapular: 'manguito rotador', 'psoas-maior': 'iliopsoas', iliaco: 'iliopsoas', 'bulbo-do-olho': 'globo ocular', bulbo: 'medula oblonga', pineal: 'epifise', hipofise: 'pituitaria', suprarrenal: 'adrenal', 'corpo-amigdaloide': 'amigdala', putame: 'putamen', 'jejuno-ileo': 'intestino delgado', colo: 'intestino grosso colon', 'glandula-seminal': 'vesicula seminal', esofago: 'esofagico', cerebelo: 'fossa posterior' };
  const MU = new Map(mu.m.map(x => [x.id, x])), nomeMu = k => { const x = MU.get(k); return x && 'M. ' + x.n; };
  let names = null;
  function indice() {
    if (names) return names; names = []; const ja = new Set(), poe = (k, n, t, ...extra) => { if (ja.has(k)) return; ja.add(k); names.push({ k, n, t, q: norm(n).split(' '), x: norm(extra.join(' ')).split(' ') }); };
    poe('encefalo', 'Encéfalo', 'Giros, sulcos e lobos', 'cerebro'); if (TR) poe('tronco', 'Tronco encefálico', 'Nervos cranianos e cerebelo', 'mesencefalo ponte bulbo');
    for (const info of Object.values(man.groups)) for (const m of info.meshes) { const M = MU.get(m.k), s0 = st.s[m.k] || {}; poe(m.k, nomeMu(m.k) || s0.n || m.n, SYS[m.s][0], (M || s0).lat || '', SIN[m.k] || ''); }
    // cada peça de um conjunto pelo próprio nome (escafoide, vértebra T7, 5ª costela, cabeça longa...)
    for (const info of Object.values(man.groups)) for (const m of info.meshes) if (norm(m.n) !== norm(nomeMu(m.k) || (st.s[m.k] || {}).n || m.n)) poe('malha:' + m.k + ':' + m.n, m.n, SYS[m.s][0], m.n.replace(/(\d+)[ºª]/g, '$1'));
    if (EN) for (const s of EN.sulcos) poe('sulco:' + s.id, s.n, 'Sulco');
    const P = acPos(); for (const l of la.l) if (P[l.id]) poe('acid:' + l.id, l.n, l.osso, l.osso);
    return names;
  }
  const lev = (a, b, lim) => { if (Math.abs(a.length - b.length) > lim) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };
  // nota de cada palavra digitada: igual, começo, meio, parecida (erro de digitação); menor é melhor
  const nota = (w, W) => { let r = 99; for (const p of W) { if (!p) continue; if (p === w) return 0; if (p.startsWith(w)) r = Math.min(r, 1); else if (w.length > 2 && p.includes(w)) r = Math.min(r, 3); else if (w.length > 3) { const lim = w.length > 6 ? 2 : 1, d = Math.min(lev(w, p, lim), lev(w, p.slice(0, w.length), lim)); if (d <= lim) r = Math.min(r, 4 + d); } } return r; };
  function acha(txt) {
    const W = norm(txt).split(' ').filter(Boolean); if (!W.length) return [];
    const L = []; for (const x of indice()) { let s = 0; for (const w of W) { s += Math.min(nota(w, x.q), nota(w, x.x) + 1.5); if (s > 90) break; } if (s < 90) L.push([s + (x.q[0].startsWith(W[0]) ? 0 : .6) + x.q.length * .12 + x.n.length * .01 + (x.k.startsWith('malha') ? 1.3 : x.k.startsWith('acid') ? .5 : 0), x]); }
    L.sort((a, b) => a[0] - b[0]); const exato = L.length && L[0][0] < 4 * W.length; return L.filter(l => !exato || l[0] < 4 * W.length + 1).slice(0, 8).map(l => l[1]);
  }
  const q = $('#a3q', v), qr = $('#a3r', v); let hits = [], hi = 0;
  const marca = () => $$('button', qr).forEach((b, i) => { b.setAttribute('aria-selected', i === hi); if (i === hi) { q.setAttribute('aria-activedescendant', b.id); b.scrollIntoView({ block: 'nearest' }); } });
  q.oninput = () => { hits = acha(q.value); hi = 0; const on = !!norm(q.value); qr.classList.toggle('on', on); q.setAttribute('aria-expanded', on); qr.innerHTML = hits.map((x, i) => `<button role="option" id="a3o${i}" tabindex="-1" data-i="${i}"><b>${esc(x.n)}</b><span class="k">${esc(x.t)}</span></button>`).join('') || (on ? '<p class="mut" role="status" style="padding:10px 0">Nada com esse nome no modelo.</p>' : ''); marca(); };
  const vaiHit = (x, tecla) => { if (!x) return; q.value = ''; q.oninput(); q.blur(); painel(''); Promise.resolve(goKey(x.k)).then(() => { if (tecla) fx.querySelector('[data-x]')?.focus({ preventScroll: true }); }); };
  q.onkeydown = e => { if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) { e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; marca(); } if (e.key === 'Enter') { e.preventDefault(); vaiHit(hits[hi], true); } };
  qr.onclick = e => { const b = e.target.closest('[data-i]'); if (b) vaiHit(hits[+b.dataset.i], !e.detail); };
  async function goKey(k) {
    if (k.startsWith('sulco:')) return neuro && neuro.goSulco(k.slice(6));
    if (k === 'encefalo') return neuro && neuro.entrar();
    if (k === 'tronco') return tronco && tronco.entrar();
    if (k.startsWith('acid:')) return goAcid(k.slice(5));
    let nome = ''; if (k.startsWith('malha:')) [, k, nome] = k.split(':');
    const g = Object.entries(man.groups).find(([, i]) => i.meshes.some(m => m.k === k)); if (!g) return toast('Estrutura não encontrada no modelo'); if (tronco && tronco.st.on) tronco.sair(); if (neuro && neuro.st.on && !neuro.mostra(k)) neuro.sair();
    const s = g[1].meshes.find(m => m.k === k).s; sysOn[s] = true; paintSys(); await loadGroup(g[0]); if (saiu()) return; region = ''; $('#a3reg', v).value = ''; paintSys(); applyVis();
    const list = (byKey[k] || []).filter(x => !nome || x.userData.n === nome); iso = null; acSel = null; setAcid(false); for (const x of list) { hidden.delete(x.uuid); transp.delete(x.uuid); }
    const big = a => a.slice().sort((x, y) => y.geometry.boundingSphere.radius - x.geometry.boundingSphere.radius)[0];
    const b0 = big(list); const right = b0 && b0.userData.side ? list.filter(x => x.userData.side === 'D') : [];
    const m = right.length ? big(right) : b0;
    if (m && corte.st.on && !corte.keeps(m.geometry.boundingBox.getCenter(vz).applyMatrix4(m.matrixWorld))) tiraCorte();
    if (m) {
      sel = m; selTodo = !nome; selParte = !!nome; const g = new Set((nome ? right.length ? right : list : group(m)).map(x => x.uuid)); ghost.clear();
      // deixa translúcido o que cobre a estrutura, para ela aparecer mesmo se for profunda
      for (const x of meshes) if (!g.has(x.uuid)) ghost.add(x.uuid);
      applyVis(); select(m, true, !nome, !!nome);
    }
  }

  // ---------- Desafio 3D ----------
  let chal = null, ctimer = null, espera = 0, morto = false;
  // pausa entre uma pergunta e outra: o relógio para e os toques não contam
  const depois = (fn, ms) => { clearInterval(ctimer); clearTimeout(espera); if (chal) chal.pausa = true; espera = setTimeout(() => { if (!chal || morto) return; chal.pausa = false; fn(); }, ms); };
  const soCorpo = () => { if (tronco && tronco.st.on) tronco.sair(); if (neuro && neuro.st.on) neuro.sair(); };
  // o que a pessoa escolheu por último fica guardado neste aparelho
  const DN = ['', 'fácil', 'médio', 'difícil'], DQ = [0, 8, 10, 12], DT = [0, 45, 30, 20], DV = [0, 3, 2, 1], CONT = [['esq', 'Ossos'], ['acid', 'Acidentes ósseos'], ['mus', 'Músculos'], ['ner', 'Encéfalo'], ['vis', 'Vísceras e vasos'], ['sul', 'Sulcos do cérebro']];
  const DS = { esq: ['esq'], mus: ['mus'], ner: ['ner'], vis: ['car', 'res', 'dig', 'uri', 'gen', 'end', 'lin'] };
  const cfg = { s: 'esq', r: '', o: '', d: 2, t: true }; try { Object.assign(cfg, JSON.parse(localStorage.getItem('corpus-desafio') || '{}')); } catch { }
  if (!CONT.some(c => c[0] === cfg.s)) cfg.s = 'esq'; if (!DN[cfg.d] || cfg.d < 1) cfg.d = 2; if (!REG.some(x => x[0] === cfg.r)) cfg.r = '';
  const infoDe = {}; for (const g of Object.values(man.groups)) for (const m of g.meshes) infoDe[m.id] = m;
  // acidentes que podem ser pedidos: [id, osso]; espaços entre músculos (FORA) não são acidente de osso
  const acPede = (r, o) => Object.entries(acPos()).filter(([k, a]) => LA[k] && !a.solto && !FORA.has(k) && infoDe[a.m]?.s === 'esq' && (!r || LA[k].reg === r) && (!o || infoDe[a.m].k === o)).map(([k, a]) => [k, infoDe[a.m].k]);
  const ossoN = k => ((st.s[k] || {}).n || nameOf(k)).replace(/^Osso (?!do)/, '').replace(/ \(visão geral\)$/, '').replace(/^./, c => c.toUpperCase());
  const ossosDe = r => { const c = new Map(); for (const [, o] of acPede(r)) c.set(o, (c.get(o) || 0) + 1); return [...c].map(([k, n]) => [k, ossoN(k), n]).sort((a, b) => a[1].localeCompare(b[1], 'pt')); };
  const quantos = (s, r, o) => { if (s === 'acid') return acPede(r, o).length; const K = new Set(); for (const g of Object.values(man.groups)) for (const m of g.meshes) if (!m.tronco && DS[s]?.includes(m.s) && (!r || m.r === r)) K.add(m.k); return K.size; };
  const rotulo = c => c.s === 'sul' ? 'Sulcos do cérebro' : [CONT.find(x => x[0] === c.s)[1].replace(' e vasos', ''), c.s === 'acid' && c.o ? ossoN(c.o) : c.r ? REG.find(x => x[0] === c.r)[1] : '', DN[c.d], c.t ? '' : 'sem tempo'].filter(Boolean).join(' · ');
  function paintDes() {
    const D = $('#a3des', v); if (!D) return; const ac = cfg.s === 'acid', sul = cfg.s === 'sul';
    if (!sul && cfg.r && quantos(cfg.s, cfg.r) < (ac ? 1 : 3)) cfg.r = ''; const O = ac ? ossosDe(cfg.r) : []; if (cfg.o && ac && !O.some(x => x[0] === cfg.o)) cfg.o = '';
    const n = sul ? 0 : quantos(cfg.s, cfg.r, ac ? cfg.o : ''), q = Math.min(DQ[cfg.d], n), rot = rotulo(cfg), R = S.st.challenges.filter(x => x.score > 0).sort((a, b) => b.score - a.score), rec = R.find(x => x.label === rot);
    const foco = D.contains(document.activeElement) && document.activeElement.dataset.f, seg = (id, L, at) => `<div class="seg nseg" role="group" id="${id}">${L.map(([k, t]) => `<button data-f="${id}${k}" data-v="${k}" class="${String(k) === String(at) ? 'on' : ''}" aria-pressed="${String(k) === String(at)}">${t}</button>`).join('')}</div>`;
    D.innerHTML = `<div class="dcamp"><span class="nl">O que procurar</span>${seg('ds', CONT, cfg.s)}</div>
      ${sul ? '' : `<label class="f">Região<select class="in" data-f="dr" id="dr">${REG.map(([k, t]) => { const x = quantos(cfg.s, k); return `<option value="${k}" ${k === cfg.r ? 'selected' : ''} ${x >= (ac ? 1 : 3) ? '' : 'disabled'}>${t}</option>`; }).join('')}</select></label>
      ${ac ? `<label class="f">Osso<select class="in" data-f="do" id="do"><option value="">Todos${cfg.r ? ' da região' : ''}</option>${O.map(([k, t, x]) => `<option value="${esc(k)}" ${k === cfg.o ? 'selected' : ''}>${esc(t)} (${x})</option>`).join('')}</select></label>` : ''}
      <div class="dcamp"><span class="nl">Dificuldade</span>${seg('dd', [[1, 'Fácil'], [2, 'Médio'], [3, 'Difícil']], cfg.d)}</div>
      <label class="chk"><input type="checkbox" data-f="dt" id="dt" ${cfg.t ? 'checked' : ''}><span>Contra o relógio</span></label>`}
      <div class="dgo"><button class="btn p" data-f="go" id="dgo">Começar</button><span class="mut num">${sul ? '10 sulcos' : `${!(ac && cfg.o) && n < q * 2 ? 'até ' : ''}${q} ${q === 1 ? 'pergunta' : 'perguntas'}, ${cfg.t ? DT[cfg.d] + ' s cada' : 'sem tempo'}`}</span></div>
      ${rec ? `<p class="num">Seu recorde aqui: <b>${rec.score} pontos</b>, ${rec.ok} de ${rec.n}</p>` : ''}
      ${R.length ? `<div class="dcamp"><span class="nl">Melhores</span><ol class="drk">${R.slice(0, 5).map(x => `<li><span>${esc(x.label)}</span><i class="num">${x.score}</i></li>`).join('')}</ol></div>` : ''}`;
    const muda = o => { Object.assign(cfg, o); try { localStorage.setItem('corpus-desafio', JSON.stringify(cfg)); } catch { } paintDes(); };
    D.querySelectorAll('#ds button').forEach(b => b.onclick = () => muda({ s: b.dataset.v })); D.querySelectorAll('#dd button').forEach(b => b.onclick = () => muda({ d: +b.dataset.v }));
    const on = (id, f) => { const e = $('#' + id, D); if (e) e.onchange = () => muda(f(e)); }; on('dr', e => ({ r: e.value, o: '' })); on('do', e => ({ o: e.value })); on('dt', e => ({ t: e.checked }));
    $('#dgo', D).onclick = () => comeca({ ...cfg }); if (foco) D.querySelector(`[data-f="${foco}"]`)?.focus({ preventScroll: true });
  }
  const paintRank = () => { if (side.classList.contains('on') && side.dataset.p === 'desafio') paintDes(); };
  async function comeca(c, so) {
    if (montando || chal) return; montando = true; painel(''); fimMarca(); const av = setTimeout(() => { if (montando && !saiu()) toast('Preparando o desafio'); }, 700);
    try {
      if (c.s === 'sul') { if (!neuro) return toast('O encéfalo não abriu neste aparelho'); if (tronco && tronco.st.on) tronco.sair(); closeFx(); if (!neuro.st.on) await neuro.entrar(); if (!saiu()) { painel(''); neuro.desafio(); } return; }
      soCorpo(); closeFx(); if (acOsso) setAcid(acOsso.antes); const antes = { sys: { ...sysOn }, region, ac: acG.visible }; if (corte.st.on) setCorte({ on: false });
      await (c.s === 'acid' ? comecaAcid : comecaPeca)(c, so, antes);
    } finally { montando = false; clearTimeout(av); }
  }
  const novo = (c, targets, sys, antes) => { chal = { c, acid: c.s === 'acid', sysSet: new Set(sys), targets, i: 0, score: 0, ok: 0, streak: 0, best: 0, d: c.d, label: rotulo(c), t0: Date.now(), tries: 0, err: [], antes }; $('#chal', v)?.remove(); host.insertAdjacentHTML('beforeend', '<div class="chal jogo" id="chal"></div>'); guarda(); };
  const desfaz = antes => { for (const k of Object.keys(sysOn)) sysOn[k] = !!antes.sys[k]; region = antes.region; $('#a3reg', v).value = region; hidden.clear(); iso = null; paintSys(); setAcid(antes.ac); applyVis(); };
  async function comecaPeca(c, so, antes) {
    const s = c.s, r = c.r, d = c.d, sysSet = new Set(DS[s]);
    for (const x of sysSet) { sysOn[x] = true; await loadGroup(SYS[x][2]); if (saiu()) return; }
    if (s === 'mus') { sysOn.esq = true; }
    region = r; $('#a3reg', v).value = r; hidden.clear(); iso = null; transp.clear(); ghost.clear(); select(null); paintSys(); setAcid(false);
    let cand = Object.entries(byKey).filter(([, ms]) => !ms[0].userData.tronco).map(([k, ms]) => ({ k, ms, r: ms[0].userData.r, s: ms[0].userData.s, size: Math.max(...ms.map(m => m.geometry.boundingSphere.radius)) })).filter(x => sysSet.has(x.s) && (!r || x.r === r));
    const alc = await alcancaveis(cand, sysSet, s === 'mus', r); if (saiu()) return; cand = cand.filter(x => alc.has(x.k)); // só pede o que dá para tocar sem tirar camadas
    cand.forEach(x => x.dir = alc.get(x.k)); if (so) cand = cand.filter(x => so.includes(x.k)); else cand.sort((a, b) => b.size - a.size);
    const cut = so ? cand : d === 1 ? cand.slice(0, Math.max(8, Math.ceil(cand.length * .45))) : d === 3 && cand.length > 12 ? cand.slice(Math.min(Math.floor(cand.length * .35), cand.length - 12)) : cand;
    const targets = shuffle(cut).slice(0, so ? 99 : DQ[d]);
    if (!targets.length || (!so && targets.length < 3)) { desfaz(antes); return toast('Poucas estruturas nessa combinação; escolha outra região'); }
    novo(c, targets, [...sysSet, ...(s === 'mus' ? ['esq'] : [])], antes); applyVis(); nextTarget(); desloca(); frame(visBox(), new THREE.Vector3(0, 0, 1));
  }
  // desenha a cena em cores de identificação, de várias direções, e devolve as estruturas que aparecem por fora
  async function alcancaveis(cand, sysSet, comOsso, r) {
    const N = 400, rt = new THREE.WebGLRenderTarget(N, N), buf = new Uint8Array(N * N * 4), idx = new Map(), tr = [], px = new Uint32Array(1024), n = new Uint32Array(1024), pd = [], c2 = new THREE.PerspectiveCamera(32, 1, 5, 20000), box = new THREE.Box3(), mats = [];
    const mt = i => mats[i] ||= new THREE.MeshBasicMaterial({ color: new THREE.Color((i % 32) * 8 / 255, (i >> 5) * 8 / 255, 0), side: THREE.DoubleSide, toneMapped: false });
    cand.forEach((x, i) => x.ms.forEach(m => idx.set(m, i + 1)));
    for (const m of meshes) { const d = m.userData, vis = (sysSet.has(d.s) || (comOsso && d.s === 'esq')) && !d.tronco && (!r || d.r === r); tr.push([m, m.material, m.visible]); m.visible = vis; if (vis) { m.material = mt(idx.get(m) || 0); box.union(m.geometry.boundingBox); } }
    const fora = scene.children.filter(o => !o.isMesh && !o.isLight && o.visible && o !== cam); fora.forEach(o => o.visible = false);
    const bg = renderer.getClearColor(new THREE.Color()), ba = renderer.getClearAlpha(), ce = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() / 2; ocupado = true;
    const alto = box.max.y - box.min.y, passo = r || alto < 500 ? [0] : [-.36, -.12, .12, .36]; // corpo inteiro: quatro faixas de altura, para as peças pequenas contarem
    for (const dy of passo) for (const d of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, .01], [0, -1, .01]]) {
      if (passo.length > 1 && Math.abs(d[1]) > .5 && dy !== (d[1] > 0 ? .36 : -.36)) continue; const m = ce.clone(); m.y += alto * dy; const raio = passo.length > 1 ? alto * .15 : R;
      c2.position.copy(m).addScaledVector(new THREE.Vector3(...d), raio / Math.tan(16 * Math.PI / 180) + 40); c2.lookAt(m); c2.updateMatrixWorld(); await respiro(); if (saiu()) return new Map(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, c2); renderer.readRenderTargetPixels(rt, 0, 0, N, N, buf); renderer.setRenderTarget(null); renderer.setClearColor(bg, ba);
      n.fill(0); for (let i = 0; i < buf.length; i += 4) n[(((buf[i] + 4) >> 3) + 32 * ((buf[i + 1] + 4) >> 3)) & 1023]++; for (let k = 1; k < 1024; k++) if (n[k] > px[k]) { px[k] = n[k]; pd[k] = d; }
    }
    ocupado = false; rt.dispose(); mats.forEach(m => m && m.dispose()); fora.forEach(o => o.visible = true); for (const [m, a, b] of tr) { m.material = a; m.visible = b; }
    return new Map(cand.map((x, i) => [x.k, px[i + 1] >= 40 && pd[i + 1]]).filter(x => x[1])); // e o lado de onde cada uma melhor se vê
  }
  const nameOf = k => (mu.m.find(x => x.id === k) ? 'M. ' + mu.m.find(x => x.id === k).n : (st.s[k] || {}).n) || byKey[k][0].userData.n;
  function nextTarget() {
    clearInterval(ctimer); if (!chal || morto) return;
    if (chal.i >= chal.targets.length) return endChal();
    chal.tries = DV[chal.d]; chal.left = DT[chal.d]; chal.fase = ''; paintChal();
    if (chal.c.t) ctimer = setInterval(() => { if (document.hidden || document.querySelector('.modal-bg')) return; chal.left--; relogio(); if (chal.left <= 0) miss(true); }, 1000); // o tempo não corre com o app escondido
  }
  const nomeAlvo = t => chal.acid ? nameOfAc(t.k) : nameOf(t.k);
  function relogio() { const t = $('#chal .timer', v), b = $('#chal .tp i', v); if (t) { t.textContent = chal.left + ' s'; t.classList.toggle('low', chal.left <= 5); } if (b) b.style.transform = `scaleX(${chal.left / DT[chal.d]})`; }
  // fase: '' procurando, 'ok' acertou, 'ma' mostrando onde fica
  function paintChal(msg = '', fase = '') {
    const t = chal.targets[Math.min(chal.i, chal.targets.length - 1)], el = $('#chal', v); if (!el) return; chal.fase = fase; const n = t === undefined ? 0 : chal.i + 1, ma = fase === 'ma';
    el.innerHTML = `${chal.c.t ? '<div class="tp"><i></i></div>' : ''}<div class="q"><span class="num">${ma ? 'Fica aqui' : fase ? 'Certo' : 'Encontre'}, ${n} de ${chal.targets.length}${fase ? '' : ` · ${chal.tries} ${chal.tries === 1 ? 'tentativa' : 'tentativas'}`}</span><b>${esc(nomeAlvo(t))}</b><span class="msg ${fase}" role="status">${esc(msg)}</span></div>
      <div class="st">${chal.c.t && !fase ? '<span class="timer"></span>' : ''}<span>${chal.score} pontos</span>${chal.streak > 1 ? `<span>${chal.streak} seguidas</span>` : ''}</div>
      <div class="acs">${ma ? '<button class="btn p s" data-prox>Próxima</button>' : `<button class="btn g s" data-nao ${fase ? 'disabled' : ''}>Não sei</button>`}<button class="btn g s" data-sai>Sair</button></div>`;
    relogio(); el.querySelector('[data-sai]').onclick = () => endChal(true); const nao = el.querySelector('[data-nao]'), px = el.querySelector('[data-prox]');
    if (nao) nao.onclick = () => { if (!chal.pausa) miss(false); }; if (px) px.onclick = () => { clearTimeout(espera); chal.pausa = false; const f = chal.segue; chal.segue = null; f && f(); };
  }
  const pontua = () => { chal.streak++; chal.best = Math.max(chal.best, chal.streak); chal.ok++; const p = Math.round((100 + (chal.c.t ? chal.left * 4 : 0)) * (1 + .1 * (chal.streak - 1)) * [0, 1, 1.2, 1.5][chal.d]); chal.score += p; return `+${p} pontos`; };
  // depois do erro a resposta fica na tela até tocar em Próxima; com relógio, segue sozinho em 5 s
  const mostraErro = (msg, segue) => { clearInterval(ctimer); const t = chal.targets[chal.i]; chal.streak = 0; chal.err.push(t.k); paintChal(msg, 'ma'); chal.segue = () => { chal.i++; segue(); }; chal.pausa = true; clearTimeout(espera); if (chal.c.t) depois(() => { const f = chal.segue; chal.segue = null; f && f(); }, 5000); };
  function flash(list, color, ms = 900) { for (const m of list) { m.userData.em = color + '*.7'; veste(m); } req(); setTimeout(() => { if (morto) return; for (const m of list) { m.userData.em = ''; veste(m); } req(); }, ms); }
  function chalClick(m) {
    if (!chal || !m || chal.pausa) return; const t = chal.targets[chal.i];
    if (chal.acid) return acidClick(t);
    if (m.userData.k === t.k) {
      clearInterval(ctimer); const p = pontua(); flash(t.ms, '#1d7f55'); master(t.k, true, { name: nameOf(t.k), src: '3d' }); log('3d', { name: nameOf(t.k), ok: true });
      paintChal(p, 'ok'); depois(() => { chal.i++; nextTarget(); }, 800);
    } else { chal.tries--; flash([m], '#b83a35'); if (chal.tries <= 0) miss(false, m); else paintChal(`Essa é: ${m.userData.n}`); relogio(); }
  }
  function miss(timeout, m) {
    if (!chal || chal.pausa) return; const t = chal.targets[chal.i];
    if (chal.acid) return acidMiss(t, timeout);
    master(t.k, false, { name: nameOf(t.k), src: '3d' }); log('3d', { name: nameOf(t.k), ok: false });
    mostraErro(timeout ? 'Tempo esgotado' : m ? `Você tocou em: ${m.userData.n}` : '', () => { apaga(); frame(visBox(), new THREE.Vector3(0, 0, 1)); nextTarget(); });
    // acende um lado só, com o resto translúcido, visto de onde ela melhor aparece
    const L = t.ms.filter(x => x.userData.side === (t.dir[0] > .5 ? 'E' : 'D')), g = L.length ? L : t.ms, G = new Set(g), pinta = c => { for (const x of g) { x.userData.em = c ? '#5a1c0a*.35' : ''; x.userData.cor = c; } applyVis(); };
    const apaga = () => { chal && (chal.apaga = null); if (morto) return; ghost.clear(); pinta(null); }; chal.apaga = apaga;
    ghost.clear(); for (const x of meshes) if (!G.has(x)) ghost.add(x.uuid); pinta(chal.c.s === 'mus' && !S.st.settings.gesso ? AMBAR : CORALC); frame(boxOf(g), new THREE.Vector3(...t.dir), 1.6);
  }
  function endChal(quit, mudo) {
    clearInterval(ctimer); clearTimeout(espera); const c = chal; chal = null; if (!c) return; c.apaga && c.apaga(); $('#chal', v)?.remove(); acChal = null; desfaz(c.antes); desloca(); frame(visBox());
    const feitas = c.ok + c.err.length, ant = S.st.challenges.filter(x => x.label === c.label).reduce((a, x) => Math.max(a, x.score), 0);
    const rec = { t: Date.now(), label: c.label, score: c.score, ok: c.ok, n: feitas, best: c.best, dur: Math.round((Date.now() - c.t0) / 1000) };
    if (rec.n) { S.st.challenges.unshift(rec); S.st.challenges.length = Math.min(S.st.challenges.length, 50); log('chal', { title: 'Desafio 3D · ' + c.label, score: c.score }); save(); }
    paintRank(); if (!rec.n || mudo) return; const nome = k => c.acid ? nameOfAc(k, c.c) : nameOf(k);
    const m = modal(`<h2>${c.ok} de ${rec.n}</h2><p class="mut num">${esc(c.label)}</p><p class="num" style="margin-top:10px"><b>${c.score} pontos</b>${c.best > 1 ? `, ${c.best} seguidas` : ''}, ${Math.floor(rec.dur / 60)} min ${rec.dur % 60} s${c.score > ant && ant ? '. Novo recorde.' : ''}</p>
      ${c.err.length ? `<div class="derr"><span class="nl">Para rever no modelo</span><div class="acl">${c.err.map(k => `<button data-er="${esc(k)}"><span>${esc(nome(k))}</span></button>`).join('')}</div></div>` : ''}
      <div class="row" style="margin-top:18px;gap:12px 20px"><button class="btn p" data-denovo>Jogar de novo</button>${c.err.length ? '<button class="btn g" data-erros>Refazer os erros</button>' : ''}<button class="btn g" data-close>Fechar</button></div>`);
    const fecha = f => () => { m.close(); f(); };
    m.el.querySelector('[data-denovo]').onclick = fecha(() => comeca(c.c)); const e = m.el.querySelector('[data-erros]'); if (e) e.onclick = fecha(() => comeca(c.c, c.err));
    m.el.querySelectorAll('[data-er]').forEach(b => b.onclick = fecha(() => c.acid ? goAcid(b.dataset.er) : goKey(b.dataset.er)));
  }


  // ---------- Acidentes ósseos no modelo ----------
  const acG = new THREE.Group(); acG.visible = false; scene.add(acG);
  const acMat = new THREE.MeshStandardMaterial({ color: '#dc6a45', emissive: '#7a2410', emissiveIntensity: .35, transparent: true, opacity: .42, depthWrite: false, roughness: .5 });
  const acMatSel = new THREE.MeshStandardMaterial({ color: '#ffb020', emissive: '#8a5200', emissiveIntensity: .6, transparent: true, opacity: .75, depthWrite: false });
  const dotMat = new THREE.MeshBasicMaterial({ color: '#7a1f0c' });
  let acSel = null, acChal = null, marking = null;
  let acOsso = null; // osso em exame: { m, g, L, ids, antes }
  // as marcações comuns saem em três chamadas (eram duas por acidente): bolinhas atrás da escolhida, na frente dela e pontos.
  // As malhas de acG guardam estado e recebem o toque; só a escolhida é desenhada por si (camada 0)
  const acEsf = new THREE.SphereGeometry(1, 24, 16), acPt = new THREE.SphereGeometry(1.4, 10, 8), poeAc = (m, p) => { m.position.set(...p); m.layers.set(1); m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); };
  acG.matrixWorldAutoUpdate = false; const acI = new THREE.Group(); scene.add(acI); let acL = null; const vz = new THREE.Vector3();
  function montaAcid(c) {
    acI.visible = acG.visible && acG.children.length > 0; if (!acI.visible) return; const n = acG.children.length / 2;
    if (!acL || acL[0].instanceMatrix.count < n) { if (acL) for (const x of acL) { acI.remove(x); x.dispose(); } acL = [[acEsf, acMat, 5], [acEsf, acMat, 5.2], [acPt, dotMat, 6]].map(([g, m, o]) => { const x = new THREE.InstancedMesh(g, m, n + 40); x.renderOrder = o; x.userData.lote = true; x.frustumCulled = false; x.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 860, 90), 1000); x.raycast = () => { }; acI.add(x); return x; }); }
    const E = []; let zs = -Infinity; for (const x of acL) x.count = 0;
    for (const m of acG.children) { if (!m.visible) continue; if (m.userData.dot) { acL[2].setMatrixAt(acL[2].count++, m.matrixWorld); continue; } const z = vz.copy(m.position).applyMatrix4(mvp).z; if (m.layers.mask & 1) zs = z; else E.push([z, m]); }
    E.sort((a, b) => b[0] - a[0]); for (const [z, m] of E) { const x = acL[z >= zs ? 0 : 1]; x.setMatrixAt(x.count++, m.matrixWorld); }
    for (const x of acL) { x.visible = x.count > 0; x.instanceMatrix.needsUpdate = true; }
  }
  function buildAcid() {
    acG.clear();
    for (const [id, a] of Object.entries(acPos())) {
      if (!LA[id]) continue;
      const sph = new THREE.Mesh(acEsf, id === acSel ? acMatSel : acMat);
      sph.scale.setScalar(Math.max(3, a.r * .8)); poeAc(sph, a.p); sph.userData = { acid: id, m: a.m }; sph.renderOrder = 5.1; acG.add(sph);
      const dot = new THREE.Mesh(acPt, dotMat); poeAc(dot, a.p); dot.userData = { m: a.m, dot: id }; dot.renderOrder = 6; acG.add(dot);
    }
    $('#acCnt', v).textContent = `(${Object.keys(acPos()).filter(k => LA[k]).length} de ${la.l.length})`;
    paintAcid();
  }
  function paintAcid() {
    if (!acG) return;
    for (const c of acG.children) { const b = c.userData.m && byId[c.userData.m]; const id = c.userData.acid || c.userData.dot; c.visible = acChal ? (acChal.show === id) : (!b || (b.visible && !ghost.has(b.uuid)) || id === acSel) && (!acOsso || acOsso.ids.has(id)); if (c.userData.acid) { const on = id === acSel || (acChal && acChal.show === id); c.material = on ? acMatSel : acMat; c.layers.set(on ? 0 : 1); } }
    req();
  }
  function setAcid(on) { acOsso = null; acG.visible = on; $('#acOn', v).checked = on; if (on && !acG.children.length) buildAcid(); paintAcid(); }
  $('#acOn', v).onchange = e => { const on = e.target.checked; if (acOsso) fechaFicha(); setAcid(on); if (on) toast('Toque numa marcação laranja para ver o que passa ou se fixa ali'); };
  function acidFicha(id) {
    const l = LA[id], a = acPos()[id], row = (t, x) => x ? `<div><b>${t}</b>${esc(x)}</div>` : '';
    return `<button class="btn g s fx-x" data-x>Fechar</button>${acOsso ? `<button class="volta osso" data-osso>${ic('arrowl')}${esc(acOsso.nome)}</button>` : ''}<div><h2 class="nome">${esc(l.n)}</h2><p class="mut" style="font-size:15px;margin-top:4px">${esc(l.osso)}</p></div>
    <div class="kv">${row(l.t === 'passa' ? 'O que passa' : l.t === 'ref' ? 'O que é e com o que se relaciona' : 'O que se fixa', l.c)}${row('Correlação clínica', l.cl)}
    </div><details ${a ? '' : 'open'}><summary>Marcação no modelo</summary><div class="kv">${a ? `<div><span class="xs mut">${a.meu ? 'Marcada por você (vale no lugar da marcação original).' : 'Calculada a partir do próprio modelo (' + esc(a.como || '') + '); lado direito.'}${a.solto ? ' Região aproximada entre estruturas.' : ''}</span></div>` : `<div><span class="xs mut">${isOff(id) ? 'Marcação original retirada por você (estava errada).' : 'Ainda sem posição no modelo 3D.'}</span></div>`}${S.st.acidRev[id] && S.st.acidRev[id].v ? `<div><b>Sinalizado para revisão</b><span class="xs mut">${esc(S.st.acidRev[id].nota || 'Você marcou este acidente para conferir.')}</span></div>` : ''}</div>
    <div class="row" style="margin-top:12px"><button class="btn s" data-mark>${a ? (a.meu ? 'Remarcar' : 'Marcar outro ponto') : 'Marcar no modelo'}</button>${a && a.meu ? `<button class="btn s g" data-unmark>Apagar minha marcação</button>` : ''}${a && !a.meu ? `<button class="btn s g" data-off>Retirar: está errada</button>` : ''}${!a && isOff(id) ? `<button class="btn s g" data-restore>Restaurar a original</button>` : ''}<button class="btn s g" data-flag>${S.st.acidRev[id] && S.st.acidRev[id].v ? 'Tirar sinalização' : 'Sinalizar para revisão'}</button></div></details><button class="btn g s" data-ai style="justify-self:start">Explicar com o assistente</button>${revBar()}`;
  }
  let revisao = null; // modo "revisar marcações um por um"
  const revBar = () => revisao ? `<div class="row" style="margin-top:8px"><button class="btn s" data-rv="-1">Anterior</button><span class="xs mut" style="flex:1;text-align:center">Revisão ${revisao.i + 1} de ${revisao.ids.length}</span><button class="btn s" data-rv="1">Próximo</button><button class="btn s g" data-rv="0">Sair</button></div>` : '';
  function showAcid(id, focus) {
    acSel = id; sel = null; highlight(); paintAcid(); const det = !!revisao || (focus !== true && !!fx.querySelector('details[open] [data-mark]')); showFx(acidFicha(id)); if (det) fx.querySelector('details').open = true;
    fx.querySelector('[data-x]').onclick = () => { acSel = null; revisao = null; ghost.clear(); select(null); applyVis(); };
    fx.querySelector('[data-ai]').onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Explique o acidente ósseo "${LA[id].n}" (${LA[id].osso}): onde fica, ${LA[id].t === 'passa' ? 'o que passa por ele' : LA[id].t === 'ref' ? 'com o que se articula ou se relaciona' : 'o que se fixa nele'} e a importância clínica.`); };
    const vo = fx.querySelector('[data-osso]'); if (vo) vo.onclick = () => { listaOsso(); frame(boxOf(acOsso.g), null, 1.25); };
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
  // ---------- acidentes de um osso só (regras em doOsso(), no fim do arquivo) ----------
  // numa série aberta pela busca (todas as costelas), junta o que há em cada osso dela
  // o que o estudante retirou continua na lista, sem posição, para poder ser restaurado
  function acidentesDe(m, G = group(m)) {
    const A = acPos(), P = { ...ac3.a, ...A }, J = new Map(), nomes = new Map(G.map(x => [x.userData.n, x.userData])); if (m.userData.s !== 'esq') return [];
    for (const d of nomes.values()) for (const x of doOsso(d, la.l, P, i => (byId[i] || {}).userData)) { if (x.onde && !A[x.l.id]) x.onde = '', x.aqui = false; const y = J.get(x.l.id); if (!y) J.set(x.l.id, x); else y.aqui ||= x.aqui; }
    return [...J.values()].sort((a, b) => (b.aqui - a.aqui) || (!!b.onde - !!a.onde));
  }
  function abreOsso(m) {
    const antes = acG.visible, d = m.userData, L = acidentesDe(m), todo = selTodo, nome = todo || !group(m).some(x => x.userData.n !== fx.querySelector('h2').textContent) || (byKey[d.k] || []).every(x => x.userData.n === d.n) ? fx.querySelector('h2').textContent : d.n; if (!L.length) return;
    const g0 = group(m), dir = d.side === 'E' ? (byKey[d.k] || []).filter(x => (todo || x.userData.n === d.n) && x.userData.side === 'D') : [], g = dir.length ? dir : g0; // as marcas são do lado direito
    iso = null; hidden.clear(); transp.clear(); setAcid(true); acOsso = { m: g[0], nome, todo, g, L, ids: new Set(L.filter(x => x.aqui).map(x => x.l.id)), antes, outro: dir.length > 0 }; region = ''; $('#a3reg', v).value = '';
    listaOsso(); frame(boxOf(g), null, 1.25);
  }
  const contaOsso = () => { acOsso.L = acidentesDe(acOsso.m, acOsso.g); acOsso.ids = new Set(acOsso.L.filter(x => x.aqui).map(x => x.l.id)); }; // as marcas podem ter mudado desde a abertura
  const realca = (...ms) => { const t = new Set([...acOsso.g, ...ms]); ghost.clear(); for (const x of meshes) if (!t.has(x)) ghost.add(x.uuid); applyVis(); };
  function listaOsso() {
    contaOsso(); const { m, L, outro, nome, todo } = acOsso; acSel = null; sel = null; highlight(); realca(); paintAcid();
    showFx(`<button class="btn g s fx-x" data-x>Fechar</button><button class="volta osso" data-ficha>${ic('arrowl')}Ficha do osso</button><div><h2 class="nome">${esc(nome)}</h2><p class="mut" style="font-size:15px;margin-top:4px">${L.length} ${L.length > 1 ? 'acidentes ósseos' : 'acidente ósseo'}${outro ? ', no lado direito' : ''}</p></div>
    <div class="acl">${L.map(({ l, onde, aqui }) => `<button data-ac="${l.id}"><span>${esc(l.n)}</span>${aqui ? '' : `<i>${onde ? esc(byId[onde].userData.n) : 'Sem posição'}</i>`}</button>`).join('')}</div>${acPede('', m.userData.k).length ? '<button class="btn" data-des style="justify-self:start">Desafio deste osso</button>' : ''}`);
    const ds = fx.querySelector('[data-des]'); if (ds) ds.onclick = () => { Object.assign(cfg, { s: 'acid', r: '', o: m.userData.k }); fechaFicha(); painel('desafio'); };
    fx.querySelector('[data-x]').onclick = () => { ghost.clear(); select(null); applyVis(); };
    fx.querySelector('[data-ficha]').onclick = () => { ghost.clear(); select(m, false, todo); applyVis(); };
    fx.querySelectorAll('[data-ac]').forEach(b => b.onclick = () => entraAcid(b.dataset.ac));
  }
  function entraAcid(id) { const a = acPos()[id], b = a && byId[a.m]; realca(...(b ? [b] : [])); acOsso.ids = new Set(acOsso.L.filter(x => x.aqui || x.l.id === id).map(x => x.l.id)); showAcid(id, true); }
  function acPerto() { let q = null, d = 14; const P = acPos(); for (const id of acOsso.ids) if (P[id]) { const x = lastHit.distanceTo(vz.set(...P[id].p)) - P[id].r * .8; if (x < d) { d = x; q = id; } } return q; }
  // direção de câmera que olha a marcação de frente (do centro do osso para o ponto)
  function viewDir(a) { const bm = byId[a.m]; if (!bm) return [0, 0, 1]; const c = bm.geometry.boundingBox.getCenter(new THREE.Vector3()); const d = new THREE.Vector3(...a.p).sub(c); d.y = 0; if (d.length() < 3) d.set(bm.userData.side === 'E' ? 1 : -1, 0, 0); d.normalize();
    // de frente se der; senão, a direção mais próxima da qual o próprio osso não cobre a marca (forames da base, face interna...)
    const p = new THREE.Vector3(...a.p), livre = new THREE.Raycaster(), c0 = new THREE.Vector3(d.x, .3, d.z).normalize(), C = [c0];
    for (const y of [.3, 0, .8, -.5, 1.8, -1.2, -2.6]) for (let k = 0; k < 12; k++) { const g = k * Math.PI / 6; C.push(new THREE.Vector3(Math.sin(g), y, Math.cos(g)).normalize()); }
    C.sort((x, y) => y.dot(c0) - x.dot(c0));
    const cobre = x => { livre.set(p.clone().addScaledVector(x, a.r * .6 + 1.5), x); livre.far = 260; return livre.intersectObject(bm, false).length; };
    const v = C.find(x => !cobre(x)) || c0; return [v.x, v.y, v.z]; }
  async function goAcid(id) {
    if (!LA[id]) return toast('Acidente ósseo não encontrado'); if (chal) endChal(true, true); soCorpo(); const a = acPos()[id]; sysOn.esq = true; sysOn.art = true; await loadGroup('esqueleto'); region = ''; $('#a3reg', v).value = ''; paintSys();
    if (saiu()) return; if (corte.st.on && a && !corte.keeps(vz.set(...a.p))) tiraCorte(); acSel = id; setAcid(true); ghost.clear(); hidden.clear(); transp.clear(); iso = null;
    if (a && byId[a.m]) { const keep = new Set((byKey[byId[a.m].userData.k] || []).filter(x => x.userData.side === byId[a.m].userData.side || !x.userData.side).map(x => x.uuid)); for (const x of meshes) if (!keep.has(x.uuid)) ghost.add(x.uuid); }
    applyVis(); showAcid(id, true);
  }
  // marcação feita pelo estudante (fica no seu progresso; "Exportar" copia para enviar à monitoria)
  function fimMarca() { marking = null; $$('#mk', v).forEach(x => x.remove()); } // abrir outra coisa desiste da marcação
  function startMark(id) {
    marking = id; if (!acOsso) setAcid(true); fimMarca(); marking = id; closeFx(); guarda();
    host.insertAdjacentHTML('beforeend', `<div class="chal" id="mk"><div class="q"><span>Marcar no modelo</span><b>${esc(LA[id].n)}</b><span class="xs mut">Toque no ponto exato do osso.</span></div><button class="btn s" id="mkx">Cancelar</button></div>`);
    $('#mkx', v).onclick = () => showAcid(id);
  }
  function markAt(x, y) {
    const m = pickAt(x, y); if (!m || !lastHit) return toast('Toque sobre um osso');
    if (!(m.userData.s === 'esq' || m.userData.s === 'art')) return toast('Toque sobre um osso (os músculos podem ficar translúcidos pelo painel)');
    const id = marking; fimMarca();
    S.st.acid3d[id] = { m: m.userData.id, p: lastHit.toArray().map(n => Math.round(n * 10) / 10), r: 6, como: 'marcado por você', t: Date.now() };
    save(); buildAcid(); if (acOsso) { contaOsso(); acOsso.ids.add(id); realca(m); } showAcid(id); toast('Marcação salva. Ela aparece só para você; use "Exportar marcações" para enviar.');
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
  // Desafio de acidentes: o modelo pede um acidente e você toca no lugar do osso. Com um osso escolhido, só ele fica na tela
  async function comecaAcid(c, so, antes) {
    sysOn.esq = true; await loadGroup('esqueleto'); if (saiu()) return; region = ''; $('#a3reg', v).value = ''; hidden.clear(); iso = null; transp.clear(); ghost.clear(); select(null); paintSys();
    const P = acPos(), ids = so ? so.filter(k => P[k]) : shuffle(acPede(c.r, c.o).map(x => x[0]));
    for (const x of meshes) { const d = x.userData; if (d.side === 'E' || (c.o && !(d.s === 'esq' && d.k === c.o))) hidden.add(x.uuid); }
    if (!c.o && c.r) { const O = new Set(acPede(c.r).map(x => x[1])); for (const x of meshes) if (!(x.userData.s === 'esq' && O.has(x.userData.k))) hidden.add(x.uuid); } // só os ossos da região: um não cobre o do outro
    applyVis();
    // só entra o que dá para tocar: de alguma direção o ponto não pode estar atrás de outro osso (ex.: cavidade glenoidal sob a cabeça do úmero)
    const vis = meshes.filter(m => m.visible), lado = a => { const p = new THREE.Vector3(...a.p); for (const d of [viewDir(a), [0, 0, 1], [0, 0, -1], [-1, 0, 0], [-.7, .2, .7], [-.7, .2, -.7], [0, 1, .2], [0, -1, .2], [1, 0, 0], [0, -.7, .7], [0, -.7, -.7]]) { const u = new THREE.Vector3(...d).normalize(); const h = raio(p.clone().addScaledVector(u, 900), u.clone().negate(), vis); if (h && h.point.distanceTo(p) <= Math.max(a.r, 6) + 2) return u; } return null; };
    const targets = []; for (const k of ids) { const dir = lado(P[k]); if (dir) targets.push({ k, a: P[k], dir }); if (targets.length === (so ? 99 : DQ[c.d])) break; }
    if (!targets.length) { desfaz(antes); return toast('Nenhum acidente dá para tocar nessa combinação'); }
    acChal = { show: null }; setAcid(true); novo(c, targets, ['esq', 'art'], antes); applyVis(); acidNext(true);
  }
  // no fácil o osso já vem virado para o ponto; no médio e no difícil vem de frente e é a pessoa quem procura o lado
  function acidNext(volta) {
    acChal.show = null; paintAcid(); const t = chal.targets[chal.i], ant = chal.osso;
    if (t) { const bm = byId[t.a.m], k = bm && bm.userData.k, B = chal.c.o ? meshes.filter(m => m.visible) : [bm]; chal.osso = t.a.m; if (bm && (chal.d === 1 || volta || (!chal.c.o && ant !== t.a.m))) frame(boxOf(B).expandByScalar(chal.c.o ? 4 : 15), chal.d === 1 ? t.dir.clone() : new THREE.Vector3(k === 'escapula' ? -.25 : 0, .05, 1).normalize()); }
    nextTarget(); if (volta === true) desloca();
  }
  const nameOfAc = (k, c = chal && chal.c) => { if (!LA[k]) return k; const o = LA[k].osso.split(' (')[0]; return (c && c.o) || norm(LA[k].n).includes(norm(o).replace(/^osso (do )?/, '')) ? LA[k].n : LA[k].n + ' (' + o + ')'; };
  // o que a pessoa tocou, se foi em cima de outro acidente marcado
  function outroAc(t) { let q = '', d = 1e9; for (const [k, a] of Object.entries(acPos())) { if (k === t.k || !LA[k] || FORA.has(k)) continue; const x = lastHit.distanceTo(vz.set(...a.p)); if (x <= Math.max(a.r, 6) + 2 && x < d) { d = x; q = LA[k].n; } } return q; }
  function acidClick(t) {
    if (!lastHit) return; const tol = Math.max(t.a.r, 6) + [0, 12, 7, 3][chal.d]; const dist = lastHit.distanceTo(new THREE.Vector3(...t.a.p));
    if (dist <= tol) {
      clearInterval(ctimer); const p = pontua(); acChal.show = t.k; paintAcid(); req(); master('acid:' + t.k, true, { name: LA[t.k].n, src: '3d' }); log('3d', { name: LA[t.k].n, ok: true });
      paintChal(p, 'ok'); depois(() => { chal.i++; acidNext(); }, 1000);
    } else { const o = outroAc(t); chal.tries--; if (chal.tries <= 0) miss(false, o); else paintChal(o ? `Aí fica: ${o}` : `Passou a ${Math.round(dist)} mm`); }
  }
  function acidMiss(t, timeout) {
    const o = !timeout && lastHit && chal.tries <= 0 ? outroAc(t) : '';
    master('acid:' + t.k, false, { name: LA[t.k].n, src: '3d' }); log('3d', { name: LA[t.k].n, ok: false });
    acChal.show = t.k; paintAcid(); mostraErro(timeout ? 'Tempo esgotado' : o ? `Você tocou em: ${o}` : '', () => acidNext(true));
    const c = new THREE.Vector3(...t.a.p); frame(new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(120, 120, 120)), t.dir.clone());
  }

  // ---------- cortes e modo neuroanatomia ----------
  ctx = { goKey, saiu, scene, renderer, cam, meshes, byKey, byId, req, hooks, labels, highlight, select, showFx, closeFx, applyVis, paintSys, loadGroup, frame, visBox, sysOn, side, neu, painel, guarda, host, v, st, paintRank,
    veste, setRegion: r => { fimMarca(); if (ghost.size) { fechaFicha(); ghost.clear(); } region = r; $('#a3reg', v).value = r; }, setCorte };
  const lblName = m => m.userData.s === 'mus' && mu.m.find(x => x.id === m.userData.k) ? 'M. ' + mu.m.find(x => x.id === m.userData.k).n : m.userData.n.replace(/\s*\([^)]*\)/g, '');
  ctx.onCaps = list => labels('corte', $('#cutLab', v).checked ? list.slice().sort((a, b) => b.area - a.area).slice(0, 45).map(c => ({ p: c.p, t: lblName(c.mesh), cls: 'cut', onCut: true, pri: 1 + Math.min(.9, c.area / 5e4), test: () => c.mesh.visible && !(neuro && neuro.jogando()), onClick: () => select(c.mesh, false) })) : []);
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
  const tiraCorte = () => { if (neuro) neuro.st.corte = null; setCorte({ on: false }); }; // a busca não pode levar a uma peça que o corte escondeu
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
    for (const m of dest) if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals(); // os recortes da oficina copiam a geometria da peça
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
      scene.traverse(x => { if (!x.isMesh || !x.visible || x.userData.lote) return; const src = x.userData.cap ? x.userData.src : x; const op = x.material && !Array.isArray(x.material) ? x.material.opacity : 1;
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
  function fim() { if (acabou) return; acabou = true; morto = true; clearTimeout(espera); chal = null; neuro && neuro.parar(); mqA.removeEventListener('change', lugar); cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', voltou); labHost.remove(); clearInterval(ctimer); ro.disconnect(); rf.disconnect(); ab.abort(); removeEventListener('popstate', aoVoltar); document.removeEventListener('keydown', aoTeclar); removeEventListener('pointerup', solto); removeEventListener('pointercancel', solto); ctr.dispose(); occRT.dispose(); scene.environment?.dispose(); renderer.dispose(); for (const m of [...meshes, ...provas, corpo, veus[0]]) m.geometry.dispose(); for (const m of provas) m.material.dispose(); for (const m of cacheMat.values()) m.dispose(); veuM.dispose(); estT.dispose(); perdeu = true; renderer.forceContextLoss(); if (window.__atlas?.ctx === ctx) window.__atlas = window.__corpusCapture = null; /* senão as malhas ficavam na memória com o Atlas fechado */ }
  // ---------- início ----------
  // abre perto, do crânio às coxas, de três quartos; o corpo inteiro está em Vistas
  const entrada = () => frame(new THREE.Box3(new THREE.Vector3(-190, 890, 20), new THREE.Vector3(190, 1735, 120)), new THREE.Vector3(-.34, .03, 1).normalize(), .97);
  const vez = async () => { await respiro(); if (saiu()) fim(); return saiu(); };
  if (await vez()) return; resize(); if (await vez()) return; if (!arg || !/^(encefalo|tronco|corte|sulco)/.test(arg)) { center.set(0, 860, 90); entrada(); } else sysOn.esq = sysOn.art = false;
  armado = true; loop(); if (await vez()) return; prepara(1); await loadGroup('esqueleto'); if (saiu()) { fim(); return; }
  if (!sysOn.esq) { sysOn.esq = sysOn.art = true; applyVis(); }
  const b = visBox(); center.copy(b.getCenter(new THREE.Vector3())); entrada(); pronto = true;
  setTimeout(() => { if (!saiu() && !perdeu) renderer.compile(veus[0], cam, scene); }, 1200); setTimeout(() => { if (!saiu()) indice(); }, 2200);
  if (arg && arg.startsWith('tronco') && tronco) await tronco.entrar(arg.split(':')[1]); else if (arg === 'encefalo' && neuro) await neuro.entrar(); else if (arg && arg.startsWith('corte:') && neuro) { await neuro.entrar(); neuro.corteClassico(arg.slice(6)); } else if (arg === 'desafio') painel('desafio'); else if (/^desafio:/.test(arg || '')) { const [, s, r = ''] = arg.split(':'); if (CONT.some(c => c[0] === s)) Object.assign(cfg, { s, r: REG.some(x => x[0] === r) ? r : '', o: '' }); painel('desafio'); } else if (arg && arg.startsWith('acid:')) await goAcid(arg.slice(5)); else if (arg) await goKey(arg);
  if (saiu()) fim(); return fim;
}

// Acidentes ósseos de um osso só (botão "Acidentes" da ficha do osso no Atlas).
// A posição vem de data/acidentes3d.json, marcada em um osso do lado direito; aqui se diz a que osso cada acidente pertence.
//   doOsso(d, L, pos, info) → [{ l: acidente, onde: id da malha marcada | '', aqui: true se a marca está neste osso ou na borda dele }]
// espaços e canais entre músculos: ficam perto do osso, mas não são acidentes dele
const FORA = new Set(['espaco-quadrangular', 'espaco-triangular', 'intervalo-triangular', 'fossa-cubital', 'tunel-do-carpo', 'canal-ulnar', 'tabaqueira-anatomica', 'lacuna-musculos', 'lacuna-vasos', 'canal-dos-adutores', 'hiato-dos-adutores', 'fossa-poplitea', 'tunel-do-tarso']);
// acidentes na junção de dois ou mais ossos: os outros ossos além do marcado (chave ou nome da malha)
const JUNTO = {
  'forame-lacerado': ['esfenoide', 'occipital'], 'forame-jugular': ['occipital'], 'fissura-orbital-inferior': ['esfenoide'], 'forames-etmoidais': ['frontal'], 'forame-cego': ['etmoide'], 'fossa-saco-lacrimal': ['maxila'], 'arco-zigomatico': ['temporal'],
  bregma: ['parietal'], lambda: ['parietal'], pterio: ['frontal', 'parietal', 'temporal'], 'face-auricular': ['osso-do-quadril'], 'angulo-esterno': ['Corpo do esterno'], 'cuneiforme-medial': ['1º metatarsal']
};
// ossos em série: o acidente existe em todos estes, mas a marca fica em um só
const vert = d => /^vertebras-/.test(d.k), costela = d => d.k === 'costelas' ? parseInt(d.n) : 0;
const SERIE = {
  'forame-transversario': d => d.k === 'vertebras-cervicais' && d.n !== 'Vértebra C7' || d.k === 'atlas' || d.k === 'axis', 'forame-intervertebral': d => vert(d) || d.k === 'axis', 'canal-vertebral': d => vert(d) || d.k === 'atlas' || d.k === 'axis',
  'processos-espinhosos-c7-t12': d => d.n === 'Vértebra C7' || d.k === 'vertebras-toracicas',
  'cabeca-costela': d => costela(d) > 0, 'tuberculo-costela': d => costela(d) > 0 && costela(d) < 11, 'angulo-costela': d => costela(d) > 2 && costela(d) < 10, 'sulco-da-costela': d => costela(d) > 2 && costela(d) < 10,
  'base-metacarpal': d => d.k === 'metacarpais', 'corpo-metacarpal': d => d.k === 'metacarpais', 'cabeca-metacarpal': d => d.k === 'metacarpais',
  'base-falange': d => d.k === 'falanges-mao', 'corpo-falange': d => d.k === 'falanges-mao', 'cabeca-falange': d => d.k === 'falanges-mao' && !/distal/.test(d.n), 'tuberosidade-falange-distal': d => d.k === 'falanges-mao' && /distal/.test(d.n)
};
// ainda sem posição no modelo
const SEM = { 'forame-espinhoso': 'esfenoide', 'canal-carotico': 'temporal', 'meato-acustico-interno': 'temporal', 'forame-nutricio-clavicula': 'clavicula', 'forame-nutricio-ulna': 'ulna', 'forame-nutricio-radio': 'radio', 'ossos-sesamoides-mao': '1º metacarpal' };
const eh = (d, q) => d.k === q || d.n === q;
function doOsso(d, L, pos, info) {
  if (d.s !== 'esq') return []; const R = [];
  for (const l of L) {
    if (FORA.has(l.id)) continue; const p = pos[l.id], m = p && info(p.m), dele = m && m.k === d.k && m.n === d.n; let sim, aqui = true;
    if (SERIE[l.id]) { sim = SERIE[l.id](d); aqui = !!dele; }
    else sim = dele || (JUNTO[l.id] || []).some(q => eh(d, q)) || !p && SEM[l.id] && eh(d, SEM[l.id]);
    if (sim) R.push({ l, onde: p ? p.m : '', aqui: !!p && aqui });
  }
  return R.sort((a, b) => (b.aqui - a.aqui) || (!!b.onde - !!a.onde));
}
