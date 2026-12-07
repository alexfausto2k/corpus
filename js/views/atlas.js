// Atlas Anatômico 3D (Three.js) com malhas reais do BodyParts3D e o modo Desafio 3D.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { $, $$, esc, ic, load, norm, shuffle, toast, modal } from '../core.js';
import { S, save, log, master, setLast } from '../store.js';

const SYS = {
  esq: ['Esquelético', '#e6dccb', 'esqueleto'], art: ['Articular', '#b9d3d9', 'esqueleto'], mus: ['Muscular', '#b4544b', 'musculos'], ner: ['Nervoso', '#e6b5a3', 'neuro'], sen: ['Órgãos dos sentidos', '#eadbc8', 'neuro'],
  car: ['Cardiovascular', '#c0453a', 'visceras'], res: ['Respiratório', '#e0a3a8', 'visceras'], dig: ['Digestório', '#d6a06a', 'visceras'], uri: ['Urinário', '#d7b24a', 'visceras'], gen: ['Reprodutor', '#b783b0', 'visceras'], end: ['Endócrino', '#8fbd6c', 'visceras'], lin: ['Linfático', '#8d6fb8', 'visceras']
};
const REG = [['', 'Corpo inteiro'], ['cabeca', 'Cabeça'], ['pescoco', 'Pescoço'], ['torax', 'Tórax'], ['abdome', 'Abdome'], ['pelve', 'Pelve'], ['dorso', 'Dorso'], ['ms', 'Membro superior'], ['mi', 'Membro inferior']];
const GLABEL = { esqueleto: 'Esqueleto', musculos: 'Músculos', neuro: 'Encéfalo e nervos', visceras: 'Vísceras e vasos' };
const veinish = k => /veia|veias|porta|cava|jugular|cardiacas/.test(k);

export async function render(v, arg) {
  const [man, mu, st, ne] = await Promise.all([load('atlas/manifest.json'), load('data/muscles.json'), load('data/structures.json'), load('data/neuro.json')]);
  setLast('atlas' + (arg ? '-' + arg : ''), 'Atlas 3D', arg ? 'Estrutura selecionada' : 'Modelo anatômico interativo');
  v.innerHTML = `<div class="atlas" id="atl">
  <aside class="a3side" id="a3s">
    <div class="row"><b style="flex:1">Atlas 3D</b><button class="ibtn" data-close-side aria-label="Fechar painel">${ic('x')}</button></div>
    <div style="position:relative"><input class="in" id="a3q" placeholder="Buscar no modelo…" autocomplete="off"><div class="sres" id="a3r" style="top:46px"></div></div>
    <div><div class="xs mut" style="font-weight:620;margin-bottom:6px">SISTEMAS</div><div class="sysl" id="a3sys"></div></div>
    <div><div class="xs mut" style="font-weight:620;margin-bottom:6px">REGIÃO</div><select class="in" id="a3reg">${REG.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
    <div><div class="xs mut" style="font-weight:620;margin-bottom:6px">CAMADAS</div>
      <label class="f sm" style="font-weight:520">Opacidade dos músculos<input type="range" class="range" id="opM" min="0.1" max="1" step="0.05" value="1"></label>
      <label class="f sm" style="font-weight:520;margin-top:6px">Opacidade dos ossos<input type="range" class="range" id="opE" min="0.1" max="1" step="0.05" value="1"></label>
      <label class="row sm" style="margin-top:8px;flex-wrap:nowrap;cursor:pointer"><input type="checkbox" id="peel" style="accent-color:var(--pr);width:16px;height:16px;flex:none"><span>Ocultar ao clicar (remover camadas)</span></label>
      <button class="btn s" id="showAll" style="margin-top:8px">${ic('eye')}Mostrar tudo</button></div>
    <div class="card pad" style="padding:14px;background:var(--sf2);border:0"><b class="sm">${ic('trophy')} Desafio 3D</b><p class="xs mut" style="margin:6px 0 10px">Encontre no modelo as estruturas pedidas. Pontos, cronômetro e sequência de acertos.</p><button class="btn p s" id="chalBtn">${ic('play')}Iniciar desafio</button><div id="rank" class="xs" style="margin-top:10px"></div></div>
    <p class="xs mut">${esc(man.credit)} Modelo de um único indivíduo adulto masculino: variações anatômicas existem e algumas estruturas (nervos periféricos, linfonodos) não estão representadas.</p>
  </aside>
  <div class="a3c" id="a3c"><canvas id="cv"></canvas>
    <div class="a3tool"><button class="btn s" id="openSide">${ic('menu')}Painel</button><div class="seg" id="a3act" style="display:none"><button data-a="iso">${ic('target')}Isolar</button><button data-a="hide">${ic('eyeoff')}Ocultar</button><button data-a="tr">${ic('layers')}Transparente</button><button data-a="focus">${ic('search')}Focar</button></div></div>
    <div class="a3views" id="a3v">${[['ant', 'Ant'], ['post', 'Post'], ['latd', 'Lat D'], ['late', 'Lat E'], ['sup', 'Sup'], ['inf', 'Inf']].map(([k, n]) => `<button data-v="${k}" title="Vista ${n}">${n}</button>`).join('')}</div>
    <div class="a3tip" id="tip"></div><div class="a3load" id="a3l"><div class="card"><b>Carregando modelo 3D</b><div class="bar" style="margin-top:10px"><i id="lbar" style="width:0%"></i></div><div class="xs mut" id="ltx" style="margin-top:6px">Esqueleto</div></div></div>
  </div>
  <aside class="a3fx" id="a3f"></aside></div>`;
  const atl = $('#atl', v), cvs = $('#cv', v), host = $('#a3c', v), fx = $('#a3f', v), side = $('#a3s', v);
  atl.classList.add('nofx'); fx.style.display = 'none';
  $('#openSide', v).onclick = () => { if (innerWidth > 1100) atl.classList.toggle('noside'); else side.classList.toggle('on'); };
  side.querySelector('[data-close-side]').onclick = () => { side.classList.remove('on'); if (innerWidth > 1100) atl.classList.add('noside'); };

  // ---------- cena ----------
  const renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 5, 20000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(600, 1400, 1600); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, .55); fill.position.set(-900, 400, -1200); scene.add(fill);
  const ctr = new OrbitControls(cam, cvs); ctr.enableDamping = true; ctr.dampingFactor = .09; ctr.screenSpacePanning = true; ctr.rotateSpeed = .8; ctr.zoomSpeed = 1.1;
  let need = true; const req = () => need = true; ctr.addEventListener('change', req);
  const resize = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); req(); };
  const ro = new ResizeObserver(resize); ro.observe(host);
  let raf = 0; const loop = () => { raf = requestAnimationFrame(loop); if (ctr.update()) need = true; if (need) { renderer.render(scene, cam); need = false; } };

  // ---------- malhas ----------
  const meshes = []; const byKey = {}; const loaded = {}; const sysOn = { esq: true, art: true }; let region = '';
  const mats = {};
  const baseColor = m => { if (m.s === 'car') return veinish(m.k) ? '#3f6fb5' : m.k === 'coracao' ? '#b04a3e' : '#c4392f'; if (m.k === 'ventriculos' || m.k === 'plexo-corioide') return '#5f9fd4'; if (m.s === 'ner' && /substancia-branca|corpo-caloso|capsula|fornice|comissura/.test(m.k)) return '#f2ece4'; if (m.s === 'ner' && /nucleo|putame|globo|talamo|amigdal|hipocampo/.test(m.k)) return '#c98b86'; return SYS[m.s][1]; };
  async function loadGroup(g) {
    if (loaded[g]) return loaded[g];
    loaded[g] = (async () => {
      const info = man.groups[g]; $('#a3l', v).style.display = ''; $('#ltx', v).textContent = GLABEL[g] + ' · ' + (info.bytes / 1e6).toFixed(1) + ' MB';
      // malhas publicadas em base64 (texto), decodificadas aqui
      const res = await fetch(info.file); if (!res.ok) throw new Error('Falha ao baixar o modelo ' + g); const len = info.b64; const rd = res.body.getReader(); const chunks = []; let got = 0;
      for (; ;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); got += value.length; $('#lbar', v).style.width = Math.min(100, 100 * got / len) + '%'; }
      const raw = new Uint8Array(got); let o = 0; for (const c of chunks) { raw.set(c, o); o += c.length; }
      const bin = atob(new TextDecoder().decode(raw).trim()); const buf = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) buf[k] = bin.charCodeAt(k);
      const dv = new DataView(buf.buffer); let p = 4; const n = dv.getUint32(p, true); p += 4;
      const mn = [dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true)]; p += 12;
      const ex = [dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true)]; p += 12;
      for (let i = 0; i < n; i++) {
        const nv = dv.getUint32(p, true), ni = dv.getUint32(p + 4, true), i32 = dv.getUint8(p + 8); p += 12;
        const q = new Uint16Array(buf.buffer, p, nv * 3); p += nv * 6; p = (p + 3) & ~3;
        const pos = new Float32Array(nv * 3); for (let j = 0; j < nv * 3; j += 3) { pos[j] = mn[0] + q[j] / 65535 * ex[0]; pos[j + 1] = mn[1] + q[j + 1] / 65535 * ex[1]; pos[j + 2] = mn[2] + q[j + 2] / 65535 * ex[2]; }
        const idx = i32 ? new Uint32Array(buf.buffer.slice(p, p + ni * 4)) : new Uint16Array(buf.buffer.slice(p, p + ni * 2)); p += ni * (i32 ? 4 : 2); p = (p + 3) & ~3;
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
        const meta = info.meshes[i];
        const mat = new THREE.MeshStandardMaterial({ color: baseColor(meta), roughness: meta.s === 'esq' ? .78 : .62, metalness: 0, transparent: false, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat); mesh.userData = { ...meta, base: mat.color.clone() };
        scene.add(mesh); meshes.push(mesh); (byKey[meta.k] ||= []).push(mesh);
      }
      $('#a3l', v).style.display = 'none'; applyVis(); paintSys(); req();
    })();
    return loaded[g];
  }

  // ---------- visibilidade ----------
  const hidden = new Set(); let iso = null; const transp = new Set(); const ghost = new Set(); let opM = 1, opE = 1;
  function applyVis() {
    for (const m of meshes) {
      const d = m.userData;
      let vis = !!sysOn[d.s] && (!region || d.r === region) && !hidden.has(m.uuid);
      if (iso) vis = iso.has(m.uuid);
      if (chal && chal.sysSet && !chal.sysSet.has(d.s)) vis = false;
      m.visible = vis;
      let op = ghost.has(m.uuid) ? (d.s === 'ner' ? .05 : .1) : transp.has(m.uuid) ? .22 : d.s === 'mus' ? opM : (d.s === 'esq' || d.s === 'art') ? opE : 1;
      m.material.opacity = op; m.material.transparent = op < 1; m.material.depthWrite = op >= .99;
      m.renderOrder = op < 1 ? 2 : 0;
    }
    req();
  }
  function paintSys() {
    const cnt = {}; for (const g of Object.values(man.groups)) for (const m of g.meshes) cnt[m.s] = (cnt[m.s] || 0) + 1;
    $('#a3sys', v).innerHTML = Object.entries(SYS).filter(([k]) => cnt[k]).map(([k, [n, c, g]]) => `<label><input type="checkbox" data-s="${k}" ${sysOn[k] ? 'checked' : ''}><span class="sw" style="background:${c}"></span>${n}<span class="c">${loaded[g] ? cnt[k] : (cnt[k] + ' · ' + (man.groups[g].bytes / 1e6).toFixed(1) + ' MB')}</span></label>`).join('');
    $$('#a3sys input', v).forEach(i => i.onchange = async () => { const s = i.dataset.s; sysOn[s] = i.checked; if (i.checked) await loadGroup(SYS[s][2]); applyVis(); });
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
    const dist = Math.max(h / tv, w / (tv * cam.aspect), 110) * 1.18 + dep;
    ctr.target.copy(c); cam.position.copy(c).add(d.multiplyScalar(dist)); cam.near = Math.max(1, dist / 100); cam.far = dist * 20; cam.updateProjectionMatrix(); ctr.update(); req();
  }
  const boxOf = list => { const b = new THREE.Box3(); for (const m of list) if (m.visible || list.length < 5) b.union(m.geometry.boundingBox); return b; };
  const visBox = () => boxOf(meshes.filter(m => m.visible));
  const DIRS = { ant: [0, 0, 1], post: [0, 0, -1], latd: [-1, 0, 0], late: [1, 0, 0], sup: [0, 1, .001], inf: [0, -1, .001] };
  $('#a3v', v).onclick = e => { const b = e.target.closest('[data-v]'); if (b) frame(visBox(), new THREE.Vector3(...DIRS[b.dataset.v]).normalize()); };
  $('#a3reg', v).onchange = e => { region = e.target.value; applyVis(); frame(visBox()); };

  // ---------- seleção e ficha ----------
  let sel = null; const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
  function pickAt(x, y) { const r = cvs.getBoundingClientRect(); ptr.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam); const hit = ray.intersectObjects(meshes.filter(m => m.visible && m.material.opacity > .3), false)[0] || ray.intersectObjects(meshes.filter(m => m.visible), false)[0]; return hit ? hit.object : null; }
  function highlight() {
    for (const m of meshes) { m.material.emissive.setHex(0x000000); m.material.color.copy(m.userData.base); }
    if (sel) for (const m of group(sel)) { m.material.emissive.set('#0b6d7d'); m.material.emissive.multiplyScalar(.45); m.material.color.lerp(new THREE.Color('#3cc8da'), .62); }
    req();
  }
  const group = m => (byKey[m.userData.k] || []).filter(x => x.userData.side === m.userData.side || !m.userData.side);
  function select(m, focus) {
    sel = m; highlight(); $('#a3act', v).style.display = m ? '' : 'none';
    if (!m) { atl.classList.add('nofx'); fx.style.display = 'none'; fx.classList.remove('on'); return; }
    atl.classList.remove('nofx'); fx.style.display = ''; fx.classList.add('on');
    fx.innerHTML = ficha(m.userData); fx.querySelector('[data-x]').onclick = () => select(null);
    const ai = fx.querySelector('[data-ai]'); if (ai) ai.onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Explique a estrutura "${m.userData.n}" (${SYS[m.userData.s][0]}): localização, relações, irrigação, inervação e correlação clínica.`); };
    if (focus) frame(boxOf(group(m)));
  }
  function ficha(d) {
    const M = mu.m.find(x => x.id === d.k); const s = st.s[d.k] || {}; const r = s.ref ? ne.p.find(p => p.id === s.ref) : null;
    const side = d.side === 'D' ? 'direito' : d.side === 'E' ? 'esquerdo' : '';
    const row = (l, t) => t ? `<div><b>${l}</b>${esc(t)}</div>` : '';
    let body = '';
    if (M) body = row('Nome em latim', M.lat) + row('Sistema', 'Muscular · ' + mu.grupos[M.g]) + row('Origem', M.o) + row('Inserção', M.i) + row('Inervação', M.nv + (M.rz ? ` (${M.rz})` : '')) + row('Função', M.a) + row('Irrigação', M.ir) + row('Correlação clínica', M.cl) + row('Variação', M.var);
    else body = row('Nome em latim', s.lat) + row('Sistema', SYS[d.s][0]) + row('Localização', s.loc || (r && r.loc)) + row('Características morfológicas', s.mor) + row('Função', s.fun || (r && r.f)) + row('Origem embriológica', r && r.e) + row('Relações anatômicas', s.rel) + row('Irrigação', s.irr) + row('Inervação', s.inv) + row('Correlação clínica', s.cl || (r && r.cl)) + row('Nota', s.nota);
    if (!body.replace(/<[^>]+>/g, '').trim()) body = `<p class="sm mut">Ficha detalhada desta estrutura ainda não escrita. Use o assistente para uma explicação.</p>`;
    return `<div class="row"><span class="tag pr">${esc(SYS[d.s][0])}</span><span class="sp"></span><button class="ibtn" data-x aria-label="Fechar ficha">${ic('x')}</button></div>
    <div><h2 style="font-size:20px">${esc(M ? 'M. ' + M.n : (s.n || d.n))}</h2><div class="sm mut">${esc(d.n)}${side ? ' · lado ' + side : ''}</div></div><div class="kv">${body}</div>
    <div class="row"><button class="btn s" data-ai>${ic('sparkle')}Explicar com o assistente</button></div>`;
  }
  let down = null;
  cvs.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
  cvs.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null;
    const m = pickAt(e.clientX, e.clientY);
    if (chal) return chalClick(m);
    if (m && $('#peel', v).checked) { for (const x of group(m)) hidden.add(x.uuid); applyVis(); return; }
    select(m, false);
  });
  let tipT = 0; const tip = $('#tip', v);
  cvs.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || chal) { tip.style.display = 'none'; return; } const now = performance.now(); if (now - tipT < 70) return; tipT = now; const m = pickAt(e.clientX, e.clientY); const r = host.getBoundingClientRect(); if (m) { tip.textContent = m.userData.n; tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.style.display = 'block'; } else tip.style.display = 'none'; });
  cvs.addEventListener('pointerleave', () => tip.style.display = 'none');
  $('#a3act', v).onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b || !sel) return; const g = group(sel);
    if (b.dataset.a === 'iso') { iso = iso ? null : new Set(g.map(m => m.uuid)); b.classList.toggle('on', !!iso); applyVis(); if (iso) frame(boxOf(g)); }
    if (b.dataset.a === 'hide') { g.forEach(m => hidden.add(m.uuid)); select(null); applyVis(); }
    if (b.dataset.a === 'tr') { const on = !transp.has(g[0].uuid); g.forEach(m => on ? transp.add(m.uuid) : transp.delete(m.uuid)); applyVis(); }
    if (b.dataset.a === 'focus') frame(boxOf(g));
  };
  $('#showAll', v).onclick = () => { hidden.clear(); transp.clear(); ghost.clear(); iso = null; $$('#a3act button', v).forEach(b => b.classList.remove('on')); applyVis(); frame(visBox()); };
  $('#opM', v).oninput = e => { opM = +e.target.value; applyVis(); };
  $('#opE', v).oninput = e => { opE = +e.target.value; applyVis(); };

  // ---------- busca ----------
  const names = []; const seenN = new Set();
  for (const [g, info] of Object.entries(man.groups)) for (const m of info.meshes) { const nm = (mu.m.find(x => x.id === m.k) ? 'M. ' + mu.m.find(x => x.id === m.k).n : (st.s[m.k] || {}).n) || m.n; const id = m.k; if (!seenN.has(id)) { seenN.add(id); names.push({ k: m.k, n: nm, g, s: m.s, q: norm(nm + ' ' + m.n) }); } }
  const q = $('#a3q', v), qr = $('#a3r', v);
  q.oninput = () => { const t = norm(q.value); if (!t) return qr.classList.remove('on'); const h = names.filter(x => x.q.includes(t)).slice(0, 10); qr.innerHTML = h.length ? h.map(x => `<button data-k="${x.k}"><b>${esc(x.n)}</b><span class="k">${esc(SYS[x.s][0])}</span></button>`).join('') : '<div class="empty sm">Nada encontrado</div>'; qr.classList.add('on'); };
  qr.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; qr.classList.remove('on'); q.value = ''; goKey(b.dataset.k); side.classList.remove('on'); };
  async function goKey(k) {
    const g = Object.entries(man.groups).find(([, i]) => i.meshes.some(m => m.k === k)); if (!g) return toast('Estrutura não encontrada no modelo');
    const s = g[1].meshes.find(m => m.k === k).s; sysOn[s] = true; await loadGroup(g[0]); region = ''; $('#a3reg', v).value = ''; paintSys(); applyVis();
    const list = byKey[k] || []; const big = a => a.slice().sort((x, y) => y.geometry.boundingSphere.radius - x.geometry.boundingSphere.radius)[0];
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
  let chal = null, ctimer = null;
  const paintRank = () => { const R = [...S.st.challenges].sort((a, b) => b.score - a.score).slice(0, 5); $('#rank', v).innerHTML = R.length ? `<b>Seu ranking</b><ol style="margin:6px 0 0;padding-left:18px">${R.map(r => `<li class="num">${r.score} pts · ${esc(r.label)} · ${r.ok}/${r.n}</li>`).join('')}</ol>` : '<span class="mut">Sem desafios ainda.</span>'; };
  paintRank();
  $('#chalBtn', v).onclick = () => {
    const m = modal(`<h2>Desafio 3D</h2><p class="mut sm">O sistema pede uma estrutura; encontre-a girando e aproximando o modelo, e clique nela.</p><div class="grid" style="margin:14px 0">
    <label class="f">Conteúdo<div class="seg" id="cs">${[['esq', 'Ossos'], ['mus', 'Músculos'], ['ner', 'Encéfalo'], ['vis', 'Vísceras e vasos']].map(([k, n], i) => `<button class="${i === 0 ? 'on' : ''}" data-v="${k}">${n}</button>`).join('')}</div></label>
    <label class="f">Região<select class="in" id="cr">${REG.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
    <label class="f">Dificuldade<div class="seg" id="cd">${[['1', 'Fácil'], ['2', 'Médio'], ['3', 'Difícil']].map(([k, n], i) => `<button class="${i === 1 ? 'on' : ''}" data-v="${k}">${n}</button>`).join('')}</div><span class="xs mut">Fácil: estruturas grandes, 45 s e 3 tentativas. Médio: 30 s e 2 tentativas. Difícil: estruturas pequenas, 20 s e 1 tentativa.</span></label></div>
    <div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="cgo">${ic('play')}Começar</button></div>`);
    ['cs', 'cd'].forEach(id => m.el.querySelectorAll('#' + id + ' button').forEach(b => b.onclick = () => m.el.querySelectorAll('#' + id + ' button').forEach(x => x.classList.toggle('on', x === b))));
    m.el.querySelector('#cgo').onclick = async () => { const s = m.el.querySelector('#cs .on').dataset.v, r = m.el.querySelector('#cr').value, d = +m.el.querySelector('#cd .on').dataset.v; m.close(); await startChal(s, r, d); };
  };
  async function startChal(s, r, d) {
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
    clearInterval(ctimer);
    if (chal.i >= chal.targets.length) return endChal();
    chal.tries = [0, 3, 2, 1][chal.d]; chal.left = [0, 45, 30, 20][chal.d];
    paintChal();
    ctimer = setInterval(() => { chal.left--; paintChal(); if (chal.left <= 0) miss(true); }, 1000);
  }
  function paintChal(msg = '') {
    const t = chal.targets[chal.i]; const el = $('#chal', v); if (!el) return;
    el.innerHTML = `<div class="q"><span>Encontre (${chal.i + 1}/${chal.targets.length})</span><b>${esc(nameOf(t.k))}</b>${msg ? `<span style="color:var(--bad);margin-top:2px">${esc(msg)}</span>` : ''}</div><div class="st"><span title="Tempo" class="${chal.left <= 5 ? 'timer low' : 'timer'}">${chal.left}s</span><span title="Pontos">${chal.score} pts</span><span title="Sequência">x${chal.streak}</span><span title="Tentativas">${'●'.repeat(chal.tries)}</span></div><button class="btn s" id="cq">Sair</button>`;
    el.querySelector('#cq').onclick = () => endChal(true);
  }
  function flash(list, color) { for (const m of list) { m.material.emissive.set(color); m.material.emissive.multiplyScalar(.7); } req(); setTimeout(() => { for (const m of list) m.material.emissive.setHex(0); req(); }, 900); }
  function chalClick(m) {
    if (!chal || !m) return; const t = chal.targets[chal.i];
    if (m.userData.k === t.k) {
      chal.streak++; chal.best = Math.max(chal.best, chal.streak); chal.ok++;
      const pts = Math.round((100 + chal.left * 4) * (1 + .1 * (chal.streak - 1)) * [0, 1, 1.2, 1.5][chal.d]); chal.score += pts;
      flash(t.ms, '#1d7f55'); master(t.k, true, { name: nameOf(t.k), src: '3d' }); log('3d', { name: nameOf(t.k), ok: true });
      toast(`Correto: +${pts} pontos`); chal.i++; setTimeout(nextTarget, 500);
    } else { chal.tries--; flash([m], '#b83a35'); if (chal.tries <= 0) miss(false, m); else paintChal(`Você clicou em: ${m.userData.n}`); }
  }
  function miss(timeout, m) {
    clearInterval(ctimer); const t = chal.targets[chal.i]; chal.streak = 0;
    master(t.k, false, { name: nameOf(t.k), src: '3d' }); log('3d', { name: nameOf(t.k), ok: false });
    flash(t.ms, '#1d7f55'); frame(boxOf(t.ms));
    toast(timeout ? `Tempo esgotado. Esta é: ${nameOf(t.k)}` : `Era esta: ${nameOf(t.k)}`);
    chal.i++; setTimeout(() => { frame(visBox(), new THREE.Vector3(0, 0, 1)); nextTarget(); }, 1800);
  }
  function endChal(quit) {
    clearInterval(ctimer); const c = chal; chal = null; $('#chal', v)?.remove(); applyVis();
    if (!c) return;
    const rec = { t: Date.now(), label: c.label, score: c.score, ok: c.ok, n: quit ? c.i : c.targets.length, best: c.best, dur: Math.round((Date.now() - c.t0) / 1000) };
    if (rec.n) { S.st.challenges.unshift(rec); S.st.challenges.length = Math.min(S.st.challenges.length, 50); log('chal', { title: 'Desafio 3D · ' + c.label, score: c.score }); save(); }
    paintRank();
    if (rec.n) modal(`<h2>Desafio concluído</h2><div class="score" style="margin:14px 0"><div class="ring" style="--p:${Math.round(100 * c.ok / rec.n)}" data-v="${c.ok}/${rec.n}"></div><div><div class="kpi" style="padding:0"><span class="l">Pontuação</span><span class="v num">${c.score}</span></div><div class="sm mut">Maior sequência: ${c.best} · ${Math.floor(rec.dur / 60)} min ${rec.dur % 60} s</div><div class="sm mut">${esc(c.label)}</div></div></div><div class="row"><span class="sp"></span><button class="btn p" data-close>Fechar</button></div>`);
  }

  // ---------- início ----------
  resize(); loop();
  await loadGroup('esqueleto');
  const b = visBox(); center.copy(b.getCenter(new THREE.Vector3())); frame(b, new THREE.Vector3(0, 0, 1));
  if (arg) await goKey(arg);
  return () => { cancelAnimationFrame(raf); clearInterval(ctimer); ro.disconnect(); ctr.dispose(); renderer.dispose(); for (const m of meshes) { m.geometry.dispose(); m.material.dispose(); } };
}
