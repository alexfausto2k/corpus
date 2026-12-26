// Modo "Tronco encefálico e cerebelo" do Atlas 3D: tronco isolado (com a face inferior do diencéfalo e o cerebelo
// destacável), raízes dos nervos cranianos II a XII, coto da medula espinal e fissuras do cerebelo, com rótulos.
// A geometria extra é nossa (oficina/tronco3d.py → data/tronco.json); as malhas de base são as do BodyParts3D.
// Também gera as pranchas com alfinetes (prancha(id), chamada por oficina/tronco_pranchas.py).
import * as THREE from 'three';
import { esc, ic, load, toast, fatias } from '../core.js';
import { log } from '../store.js';

const ROMANO = { II: 'II', III: 'III', IV: 'IV', Vs: 'V', Vm: 'V', VI: 'VI', VII: 'VII', VIIi: 'VII', VIII: 'VIII', IX: 'IX', X: 'X', XI: 'XI', XII: 'XII' };
// vistas: direção da câmera (de onde se olha), o que aparece e quais âncoras viram alfinete
export const VISTAS = {
  ant: { n: 'Vista anterior', d: [0, 0, 1], cer: false },
  post: { n: 'Vista posterior (cerebelo retirado)', d: [0, 0, -1], cer: false },
  lat: { n: 'Vista lateral direita (cerebelo retirado)', d: [-1, 0, 0], cer: false },
  inf: { n: 'Vista ântero-inferior (face inferior do diencéfalo)', d: [0, -.9, .45], cer: false, ymin: 1534 },
  csup: { n: 'Cerebelo, face superior', d: [0, 1, -.001], cer: 'so' },
  cinf: { n: 'Cerebelo, face inferior', d: [0, -1, .001], cer: 'so' },
  cant: { n: 'Cerebelo, face anterior (tronco retirado)', d: [0, -.25, 1], cer: 'so' },
  cpost: { n: 'Cerebelo, face posterior', d: [0, .15, -1], cer: 'so' }
};

function mergeTubes(ramos) {
  const pos = [], nor = [], idx = []; let off = 0;
  for (const r of ramos) {
    const P = r.pts.map(p => new THREE.Vector3(...p)); if (P.length < 2) continue;
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), Math.max(6, P.length * 2), r.r, 8, false);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(i + off); off += g.attributes.position.count;
    // tampa na ponta solta (raiz cortada)
    const e = P[P.length - 1], t = P[P.length - 1].clone().sub(P[P.length - 2]).normalize(); const a = new THREE.Vector3(1, 0, 0); if (Math.abs(t.x) > .9) a.set(0, 1, 0);
    const u = a.clone().cross(t).normalize(), w = t.clone().cross(u); const c0 = off; pos.push(e.x, e.y, e.z); nor.push(t.x, t.y, t.z); off++;
    for (let k = 0; k < 8; k++) { const th = k / 8 * Math.PI * 2; const q = e.clone().addScaledVector(u, Math.cos(th) * r.r).addScaledVector(w, Math.sin(th) * r.r); pos.push(q.x, q.y, q.z); nor.push(t.x, t.y, t.z); idx.push(c0, c0 + 1 + k, c0 + 1 + (k + 1) % 8); off++; }
    g.dispose();
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  geo.computeBoundingBox(); geo.computeBoundingSphere(); return geo;
}

export function makeTronco(ctx, TR, neuro) {
  const { meshes, byKey, byId, req, scene } = ctx;
  const st = { on: false, cer: true, nervos: true, rot: true, fis: true, ventr: false, so: false, vista: null };
  const KEYS = new Set(TR.keys), VENT = new Set(TR.ventriculos), ESC = new Set(TR.escondidos);
  let NC = null; load('data/neuro.json').then(d => NC = d.nc).catch(() => { });
  const prev = { ...ctx.hooks };
  let feito = null; const extra = [];
  const linG = new THREE.Group(); linG.visible = false; scene.add(linG);
  const lMat = new THREE.MeshStandardMaterial({ color: '#1e3a66', roughness: .4, emissive: '#0b1c38', emissiveIntensity: .55 });

  const build = () => feito ||= (async () => { // em fatias, para não segurar a tela
    const pausa = fatias();
    const add = (geo, ud, cor) => {
      const m = new THREE.Mesh(geo, undefined); m.material.dispose(); m.userData = { s: 'ner', r: 'cabeca', tronco: true, ...ud, base: new THREE.Color(cor), base0: new THREE.Color(cor) }; ctx.veste(m);
      m.visible = false; scene.add(m); meshes.push(m); (byKey[ud.k] ||= []).push(m); byId[ud.id] = m; extra.push(m);
    };
    for (const nv of TR.nervos) { await pausa(); if (ctx.saiu()) return; add(mergeTubes(nv.ramos), { id: 'tr-' + nv.id + nv.lado, n: nv.n, k: 'tr-nervo-' + nv.id, side: nv.lado, nervo: nv.id, nota: nv.nota || '' }, nv.cor || '#f3e3b0'); }
    for (const mm of TR.malhas) {
      await pausa(); if (ctx.saiu()) return;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(mm.V, 3)); geo.setIndex(mm.F); geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
      add(geo, { id: 'tr-' + mm.id, n: mm.n, k: 'tr-' + mm.id, side: '', nota: mm.como }, '#e6b5a3');
    }
    for (const l of TR.linhas) {
      await pausa(); if (ctx.saiu()) return;
      const P = l.pts.map(p => new THREE.Vector3(...p)); const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), Math.max(8, P.length * 2), .45, 6, false), lMat);
      t.userData = { linha: l.id, lado: l.lado }; t.renderOrder = 2; linG.add(t);
    }
    ctx.corte && ctx.corte.clipAll();
  })();

  // ---------- visibilidade ----------
  ctx.hooks.vis = m => {
    if (st.on && neuro && neuro.st.on) { st.on = false; ctx.labels('tronco', []); linG.visible = false; panel(); }
    const d = m.userData;
    if (!st.on) return d.tronco ? false : (prev.vis ? prev.vis(m) : true);
    if (d.tronco) return d.nervo ? st.nervos && !st.so : !st.so;
    if (ESC.has(d.id)) return false;
    if (d.k === 'cerebelo') return st.cer;
    if (st.so) return false;
    if (d.k === 'ventriculos') return st.ventr && VENT.has(d.id);
    return KEYS.has(d.k);
  };
  ctx.hooks.op = (m, op) => st.on ? op : (prev.op ? prev.op(m, op) : op);
  ctx.hooks.after = () => { if (st.on) { linG.visible = st.fis && st.cer; rotulos(); } else { linG.visible = false; prev.after && prev.after(); } };
  ctx.hooks.click = (m, hit) => st.on ? false : (prev.click ? prev.click(m, hit) : false);
  ctx.hooks.tip = (m, hit) => st.on ? null : (prev.tip ? prev.tip(m, hit) : null);
  ctx.hooks.ficha = (d, temCl) => {
    if (d.tronco) {
      const row = (l, t) => t ? `<div><b>${l}</b>${esc(t)}</div>` : '';
      const nc = d.nervo && NC ? NC.find(x => x.n === ROMANO[d.nervo]) : null;
      return (nc ? row('Tipo', nc.tipo) + row('Origem aparente', nc.orig) + row('Forame', nc.forame) + row('Função', nc.f) : '') + row('Nota', d.nota) +
        `<div><b>Modelo</b><span class="xs mut">${d.nervo ? 'Raiz desenhada por nós a partir da origem aparente medida na malha do tronco; trajeto esquemático, cortado perto da origem.' : 'Geometria feita por nós.'}</span></div>`;
    }
    return prev.ficha ? prev.ficha(d, temCl) : '';
  };

  // ---------- rótulos ----------
  function rotulos() {
    if (!st.on || !st.rot) return ctx.labels('tronco', []);
    const L = [];
    for (const a of TR.ancoras) {
      const isC = a.grp === 'cereb';
      if (st.so && !isC) continue;
      const p = new THREE.Vector3(...a.p), n = a.nrm ? new THREE.Vector3(...a.nrm) : null;
      const m = a.nervo ? byId['tr-' + a.nervo + 'D'] : null;
      L.push({ p, n, t: a.n.replace(/ \((?!V|I|X)[^)]*\)/, ''), pri: a.grp === 'nervo' ? 3 : 2, cls: a.grp === 'nervo' ? '' : a.linha ? 'su' : '',
        test: () => (isC ? st.cer && (!a.linha || st.fis) : !st.so) && (!a.nervo || st.nervos) && (!m || m.visible), onClick: () => m && ctx.select(m, false) });
    }
    ctx.labels('tronco', L);
  }

  // ---------- painel ----------
  let box = null;
  function panel() {
    if (!box) { box = document.createElement('div'); box.className = 'npanel'; ctx.neu.append(box); }
    if (!st.on) {
      box.innerHTML = `<div class="ncard"><b>Tronco encefálico e cerebelo</b><p class="mut" style="margin:4px 0 12px">Tronco isolado com as raízes dos nervos cranianos (III a XII), a face inferior do diencéfalo e o cerebelo com as fissuras.</p><button class="btn p s" data-tr="go">Explorar o tronco</button></div>`;
      box.querySelector('[data-tr=go]').onclick = () => entrar(); return;
    }
    const chk = (k, t) => `<label class="nchk"><input type="checkbox" data-o="${k}" ${st[k] ? 'checked' : ''}><span>${t}</span></label>`;
    box.innerHTML = `<div class="ncard on">
      <div class="row"><b style="flex:1;font-size:17px"> Tronco e cerebelo</b><button class="btn s g" data-tr="sair">Sair do tronco</button></div>
      <div class="nsec"><span class="nl">Vistas</span><div class="nviews">${[['ant', 'Anterior'], ['post', 'Posterior'], ['lat', 'Lateral'], ['inf', 'Base (diencéfalo)'], ['csup', 'Cerebelo sup.'], ['cinf', 'Cerebelo inf.'], ['cant', 'Cerebelo ant.'], ['cpost', 'Cerebelo post.']].map(([k, n]) => `<button data-vw="${k}">${n}</button>`).join('')}</div></div>
      <div class="nsec"><span class="nl">Mostrar</span>${chk('cer', 'Cerebelo')}${chk('nervos', 'Nervos cranianos')}${chk('fis', 'Fissuras do cerebelo (linhas azuis)')}${chk('rot', 'Nomes')}${chk('ventr', 'Molde do IV ventrículo e do aqueduto')}</div>
      <details class="xs mut"><summary>Sobre o modelo</summary><p style="margin:6px 0 0">Tronco, diencéfalo e cerebelo: malhas do BodyParts3D (um indivíduo). Nervos, coto da medula e fissuras: geometria feita para o Corpus a partir dessas malhas (origens aparentes medidas na superfície; trajetos esquemáticos). A fissura prima é aproximada: a malha do cerebelo não tem as fissuras profundas.</p></details>
    </div>`;
    box.querySelectorAll('[data-o]').forEach(i => i.onchange = () => { st[i.dataset.o] = i.checked; if (i.dataset.o === 'cer' && i.checked) st.so = false; ctx.applyVis(); });
    box.querySelectorAll('[data-vw]').forEach(b => b.onclick = () => vista(b.dataset.vw));
    box.querySelector('[data-tr=sair]').onclick = () => sair();
  }
  function visBox() { const b = new THREE.Box3(); for (const m of meshes) if (m.visible) b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); const V = VISTAS[st.vista]; if (V && V.ymin) b.min.y = Math.max(b.min.y, V.ymin); return b; }
  function vista(k) {
    const V = VISTAS[k]; st.vista = k;
    if (V.cer === 'so') { st.cer = true; st.so = true; } else { st.so = false; st.cer = V.cer; }
    ctx.applyVis(); panel(); ctx.frame(visBox(), new THREE.Vector3(...V.d).normalize());
  }

  // ---------- entrar e sair ----------
  async function entrar(k) {
    if (neuro && neuro.st.on) neuro.sair();
    st.on = true; for (const s of Object.keys(ctx.sysOn)) ctx.sysOn[s] = false; ctx.sysOn.ner = true;
    await ctx.loadGroup('neuro'); if (ctx.saiu()) return; ctx.setRegion(''); await build(); if (ctx.saiu() || !st.on) return;
    ctx.applyVis(); ctx.paintSys(); panel(); ctx.v.classList.add('neuro');
    vista(k || 'ant'); if (!k) { st.cer = true; ctx.applyVis(); panel(); ctx.frame(visBox(), new THREE.Vector3(-.75, .05, .66).normalize()); }
    log('3d', { name: 'Tronco encefálico e cerebelo (modelo 3D)', view: true });
  }
  function sair() {
    st.on = false; st.so = false; ctx.labels('tronco', []); linG.visible = false;
    ctx.sysOn.esq = true; ctx.sysOn.art = true; ctx.applyVis(); ctx.paintSys(); panel(); ctx.v.classList.remove('neuro'); ctx.frame(ctx.visBox(), new THREE.Vector3(0, 0, 1));
  }

  // ---------- pranchas (alfinetes por geometria) ----------
  const ray = new THREE.Raycaster();
  async function prancha(k, w = 1000, h = 1000) {
    if (!st.on) await entrar(k);
    const { renderer, cam } = ctx; ctx.parado = true; st.rot = false; vista(k);
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    ctx.frame(visBox(), new THREE.Vector3(...VISTAS[k].d).normalize()); ctx.labels('tronco', []);
    const bg = scene.background; scene.background = new THREE.Color('#f3efe8');
    scene.updateMatrixWorld(true); renderer.render(scene, cam);
    const png = renderer.domElement.toDataURL('image/png');
    scene.background = bg;
    const vis = meshes.filter(m => m.visible).concat(linG.visible ? linG.children : []);
    const pins = [], fora = [];
    const visivel = (p, r) => { const dist = p.distanceTo(cam.position); ray.set(cam.position, p.clone().sub(cam.position).normalize()); ray.near = 0; ray.far = dist + 5; const hit = ray.intersectObjects(vis, false)[0]; return hit && hit.distance > dist - r - 1.3; };
    for (const a of TR.ancoras) {
      if (!a.vistas.includes(k)) continue;
      let cands = [new THREE.Vector3(...a.p)], r = 0;
      if (a.nervo && !a.fixo) {
        // nervo: o ponto visível do tronco principal mais perto de ~45% do comprimento
        const nv = TR.nervos.find(n => n.id === a.nervo && n.lado === 'D'); const main = a.ramo != null ? nv.ramos[a.ramo] : nv.ramos.reduce((x, y) => y.r > x.r ? y : x); r = main.r;
        const P = main.pts, n = P.length, alvo = Math.round(n * .45); cands = P.map((p, i) => [Math.abs(i - alvo), i]).filter(([, i]) => i >= Math.min(2, n - 1) && i <= n - 2).sort((x, y) => x[0] - y[0]).map(([, i]) => new THREE.Vector3(...P[i]));
      }
      if (a.linha) { const P = TR.linhas.find(l => l.id === a.linha && l.lado === 'D').pts, alvo = Math.round(P.length * (a.linha === 'fissura-prima' ? .5 : .3)); cands = P.map((q, i) => [Math.abs(i - alvo), q]).sort((x, y) => x[0] - y[0]).map(([, q]) => new THREE.Vector3(...q)); r = .45; }
      const longe = sp => pins.every(o => Math.hypot(o.x - (sp.x + 1) * 50, o.y - (1 - sp.y) * 50) > 2.2);
      const p = cands.find(q => { const sp = q.clone().project(cam); return Math.abs(sp.x) < .98 && Math.abs(sp.y) < .98 && visivel(q, r) && (!a.nervo || longe(sp)); });
      if (!p) { fora.push(a.n); continue; }
      const sp = p.clone().project(cam); pins.push({ n: a.n, x: +((sp.x + 1) / 2 * 100).toFixed(2), y: +((1 - sp.y) / 2 * 100).toFixed(2), ...(a.nota ? { note: a.nota } : {}) });
    }
    return { png, pins, fora, titulo: VISTAS[k].n };
  }

  panel();
  return { st, entrar, sair, vista, prancha };
}
