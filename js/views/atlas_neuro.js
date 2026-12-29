// Modo Neuroanatomia do Atlas 3D: encéfalo em alta resolução com cores por lobo, giro e área funcional,
// hemisférios separáveis, camadas profundas, sulcos traçados a partir do próprio modelo, rótulos, cortes clássicos
// e desafio dos sulcos. Conteúdo em data/encefalo.json (oficina/sulcos.py e oficina/encefalo_conteudo.py).
import * as THREE from 'three';
import { $, $$, esc, ic, toast, shuffle, modal, fatias } from '../core.js';
import { S, save, log, master } from '../store.js';

const GPAL = ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f', '#edc948', '#b07aa1', '#ff9da7', '#9c755f', '#86bcb6', '#d37295', '#a0cbe8', '#ffbe7d', '#8cd17d', '#b6992d', '#499894', '#d4a6c8', '#f1ce63'];
const NEUTRO = '#d6d1cb';

export function makeNeuro(ctx, EN) {
  const { meshes, byKey, byId, req, scene } = ctx;
  const st = { on: false, cor: 'natural', hemi: 'ambos', sep: 0, cam: new Set(EN.camadas.map(c => c.id).filter(id => id !== 'optica')), opC: 1, sulcos: true, rotG: true, rotS: false, foco: null, sel: null, corte: null };
  const layerOf = {}; for (const c of EN.camadas) for (const k of c.ks) layerOf[k] = c.id;
  const CORTEX = EN.camadas.find(c => c.id === 'cortex').ks;
  const lobeOf = {}; for (const [id, L] of Object.entries(EN.lobos)) for (const k of L.ks) lobeOf[k] = id;
  const matchK = (x, d) => Array.isArray(x) ? x[0] === d.k && x[1] === d.n : x === d.k;
  const areaOf = d => EN.areas.find(a => a.ks.some(x => matchK(x, d)));
  const SUL = {}; for (const s of EN.sulcos) (SUL[s.id] ||= []).push(s);
  const nomeK = k => (ctx.st.s[k] || {}).n || (byKey[k] && byKey[k][0].userData.n) || k;
  const curto = n => n.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();

  // ---------- cores ----------
  function giroCor(d) { let i = CORTEX.indexOf(d.k); if (d.k === 'giro-temporal-superior' && /posterior/.test(d.n)) i = CORTEX.length; return GPAL[i % GPAL.length]; }
  function colorFor(d) {
    if (!CORTEX.includes(d.k)) return null;
    if (st.cor === 'lobos') return lobeOf[d.k] ? EN.lobos[lobeOf[d.k]].cor : NEUTRO;
    if (st.cor === 'giros') return giroCor(d);
    if (st.cor === 'funcional') { const a = areaOf(d); return a ? a.cor : NEUTRO; }
    return null;
  }
  function paint() {
    for (const m of meshes) { if (m.userData.s !== 'ner') continue; const c = st.on ? colorFor(m.userData) : null; m.userData.base = c ? new THREE.Color(c) : m.userData.base0.clone(); }
    ctx.highlight();
  }
  function legenda() {
    if (st.cor === 'natural') return '<p class="xs mut" style="margin:6px 0 0">Cores próximas do encéfalo real: córtex (substância cinzenta) e substância branca. Num corte, a cinzenta envolve a branca.</p>';
    let it = [];
    if (st.cor === 'lobos') it = Object.entries(EN.lobos).map(([id, L]) => ({ id, n: L.n, cor: L.cor }));
    if (st.cor === 'funcional') it = EN.areas.map(a => ({ id: a.id, n: a.n, cor: a.cor }));
    if (st.cor === 'giros') { const seen = new Set(); for (const m of meshes) { const d = m.userData; if (!CORTEX.includes(d.k)) continue; const key = d.k + (d.k === 'giro-temporal-superior' ? d.n : ''); if (seen.has(key)) continue; seen.add(key); it.push({ id: 'g:' + key, n: curto(d.k === 'giro-temporal-superior' ? d.n : nomeK(d.k)), cor: giroCor(d) }); } }
    return `<div class="nleg">${it.map(x => `<button data-foco="${esc(x.id)}" class="${st.foco === x.id ? 'on' : ''}"><span class="sw" style="background:${x.cor}"></span>${esc(x.n)}</button>`).join('')}</div><p class="xs mut" style="margin:4px 0 0">Toque num item para mostrar só ele; toque de novo para ver tudo.</p>`;
  }
  function focoSet() {
    if (!st.foco) return null; const f = st.foco;
    if (f.startsWith('g:')) { const key = f.slice(2); return d => d.k + (d.k === 'giro-temporal-superior' ? d.n : '') === key; }
    if (EN.lobos[f]) return d => lobeOf[d.k] === f;
    const a = EN.areas.find(x => x.id === f); if (a) return d => a.ks.some(x => matchK(x, d));
    return null;
  }

  // ---------- visibilidade (ganchos chamados por applyVis do atlas) ----------
  ctx.hooks.vis = m => {
    if (!st.on) return true; const d = m.userData;
    if (d.s === 'sen') return false;
    if (d.s !== 'ner') return true;
    const L = layerOf[d.k]; if (!L || !st.cam.has(L)) return false;
    if (st.hemi !== 'ambos' && d.side && d.side !== st.hemi) return false;
    const f = focoSet(); if (f && CORTEX.includes(d.k) && !f(d)) return false;
    return true;
  };
  ctx.hooks.op = (m, op) => (st.on && m.userData.s === 'ner' && CORTEX.includes(m.userData.k)) ? Math.min(op, st.opC) : op;
  ctx.hooks.after = () => { if (st.on) { visSulcos(); rotulos(); } };

  // ---------- hemisférios ----------
  function applySep() {
    const s = st.on ? st.sep : 0;
    for (const m of meshes) if (m.userData.s === 'ner' || m.userData.s === 'sen') { const sd = m.userData.side; m.position.x = sd === 'D' ? -s : sd === 'E' ? s : 0; m.updateMatrix(); m.updateMatrixWorld(true); }
    for (const t of sulG.children) { t.position.x = t.userData.lado === 'D' ? -s : s; t.updateMatrixWorld(); }
    if (ctx.corte.st.on) ctx.corte.update(); rotulos(); req();
  }

  // ---------- sulcos ----------
  const sulG = new THREE.Group(); sulG.visible = false; scene.add(sulG);
  const sMat = new THREE.MeshStandardMaterial({ color: '#1e3a66', roughness: .4, emissive: '#0b1c38', emissiveIntensity: .55 });
  const sMatSel = new THREE.MeshStandardMaterial({ color: '#ffb020', roughness: .4, emissive: '#8a5200', emissiveIntensity: .7 });
  const sulPts = EN.sulcos.map(s => ({ s, P: s.pts.map(p => new THREE.Vector3(...p)) }));
  let feitos = null; const buildSulcos = () => feitos ||= (async () => { // aos poucos: de uma vez, segurava a tela ao entrar no encéfalo
    const pausa = fatias();
    for (const { s, P } of sulPts) {
      await pausa(); if (ctx.saiu()) return;
      const curve = new THREE.CatmullRomCurve3(P, false, 'centripetal');
      const t = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, P.length * 2), s.face === 'profundo' ? .45 : .6, 6, false), sMat);
      t.userData = { sulco: s.id, lado: s.lado }; t.renderOrder = 2; sulG.add(t);
    }
    ctx.corte.clipAll();
  })();
  const hemiOk = lado => st.hemi === 'ambos' || st.hemi === lado;
  const sulcoVis = s => st.on && st.sulcos && st.cam.has('cortex') && hemiOk(s.lado) && !st.foco;
  function visSulcos() {
    sulG.visible = st.on && st.sulcos;
    for (const t of sulG.children) { const s = EN.sulcos.find(x => x.id === t.userData.sulco && x.lado === t.userData.lado); t.visible = sulcoVis(s); t.material = st.sel && st.sel.id === s.id ? sMatSel : sMat; }
    req();
  }
  function perto(p, maxd = 2.8) {
    let best = null, bd = maxd;
    for (const { s, P } of sulPts) {
      if (!sulcoVis(s)) continue; const dx = s.lado === 'D' ? -st.sep : st.sep;
      for (const q of P) { const d = Math.hypot(q.x + dx - p.x, q.y - p.y, q.z - p.z); if (d < bd) { bd = d; best = s; } }
    }
    return best;
  }
  const distSulco = (s, p) => { const dx = s.lado === 'D' ? -st.sep : st.sep; let bd = 1e9; for (const q of sulPts.find(x => x.s === s).P) bd = Math.min(bd, Math.hypot(q.x + dx - p.x, q.y - p.y, q.z - p.z)); return bd; };

  // ---------- rótulos ----------
  let rotT = 0;
  function rotulos() {
    if (!st.on) { ctx.labels('giros', []); ctx.labels('sulcos', []); return; }
    const now = performance.now(); if (now - rotT < 60) { clearTimeout(rotulos.t); rotulos.t = setTimeout(rotulos, 80); return; } rotT = now;
    const medialOculto = (n, lado) => st.hemi === 'ambos' && st.sep < 10 && (lado === 'D' ? n.x > .45 : n.x < -.45);
    const G = [];
    if (st.rotG) for (const [key, a] of Object.entries(EN.rotulos)) {
      const [id, lado0] = key.split(':'); const m = byId[id]; if (!m) continue;
      const lado = lado0 || m.userData.side; if (!hemiOk(lado)) continue;
      const dx = lado === 'D' ? -st.sep : lado === 'E' ? st.sep : 0;
      const p = new THREE.Vector3(a[0] + dx, a[1], a[2]), n = new THREE.Vector3(a[3], a[4], a[5]);
      const nome = m.userData.k === 'giro-temporal-superior' ? curto(m.userData.n) : curto(nomeK(m.userData.k));
      G.push({ p, n, t: nome, pri: 2, test: () => m.visible && m.material.opacity > .45 && !medialOculto(n, lado), onClick: () => ctx.select(m, false) });
    }
    ctx.labels('giros', G);
    const Sx = [];
    if (st.rotS && st.sulcos) for (const { s, P } of sulPts) {
      if (s.face === 'profundo') continue; const dx = s.lado === 'D' ? -st.sep : st.sep;
      const q = P[Math.floor(P.length / 2)]; const p = new THREE.Vector3(q.x + dx, q.y, q.z), n = new THREE.Vector3(...s.nrm);
      Sx.push({ p, n, t: s.n.replace(/ \(.*\)/, ''), cls: 'su', pri: 3, test: () => sulcoVis(s) && !medialOculto(n, s.lado), onClick: () => fichaSulco(s.id, s.lado) });
    }
    ctx.labels('sulcos', Sx);
  }

  // ---------- fichas ----------
  ctx.hooks.ficha = (d, temCl) => {
    const g = EN.giros[d.k]; if (!g) return '';
    const row = (l, t) => t ? `<div><b>${l}</b>${t}</div>` : '';
    const lims = Object.entries(SUL).filter(([, L]) => L[0].separa.includes(d.k)).map(([id, L]) => `<button class="chip" data-sulco="${id}">${esc(L[0].n)}</button>`).join('');
    const a = areaOf(d);
    return row('Lobo', esc(EN.lobos[g.lobo] ? EN.lobos[g.lobo].n : '')) + row('Posição e limites', esc(g.d)) + (lims ? `<div><b>Sulcos que o limitam (traçados no modelo)</b><div class="atl" style="margin-top:4px">${lims}</div></div>` : '') +
      row('Áreas de Brodmann', esc(g.ba)) + (a ? row('Área funcional', esc(a.n)) : '') + row('Irrigação', esc(g.irr)) + (temCl ? '' : row('Correlação clínica', esc(g.cl || '')));
  };
  ctx.hooks.fichaWire = (fx, d) => { fx.querySelectorAll('[data-sulco]').forEach(b => b.onclick = () => fichaSulco(b.dataset.sulco, d.side || 'D')); };
  function fichaSulco(id, lado) {
    const L = SUL[id]; if (!L) return; const s = L.find(x => x.lado === lado) || L[0]; const f = EN.fichas_sulcos[id] || {};
    st.sel = s; visSulcos(); ctx.select(null);
    const sep = s.separa.map(k => `<button class="chip" data-giro="${k}">${esc(curto(nomeK(k)))}</button>`).join('');
    const fx = ctx.showFx(`<button class="btn g s fx-x" data-x>Fechar</button><div><h2 class="nome">${esc(s.n)}</h2><p class="mut" style="font-size:15px;margin-top:4px">Face ${esc({ superolateral: 'súpero-lateral', medial: 'medial', inferior: 'inferior', profundo: 'da ínsula (profundo)' }[s.face] || s.face)} · lado ${s.lado === 'D' ? 'direito' : 'esquerdo'}</p></div>
      <div class="kv"><div><b>Separa</b><div class="atl" style="margin-top:4px">${sep}</div></div>${f.d ? `<div><b>Descrição</b>${esc(f.d)}</div>` : ''}${f.cl ? `<div><b>Correlação clínica</b>${esc(f.cl)}</div>` : ''}
      </div><details><summary>Como foi traçado</summary><p class="mut" style="font-size:15px;margin-top:6px">${s.face === 'profundo' ? 'Borda da malha da ínsula onde ela encosta nos opérculos.' : 'Fronteira, na superfície do modelo, entre os giros que ele separa (cada giro do BodyParts3D é uma malha própria).'}</p></details>
      <div class="row"><button class="btn g s" data-ai>Explicar com o assistente</button></div>`);
    fx.querySelector('[data-x]').onclick = () => { st.sel = null; visSulcos(); ctx.closeFx(); };
    fx.querySelectorAll('[data-giro]').forEach(b => b.onclick = () => { const m = (byKey[b.dataset.giro] || []).find(x => x.userData.side === s.lado || !x.userData.side); if (m) { st.sel = null; visSulcos(); ctx.select(m, false); } });
    fx.querySelector('[data-ai]').onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Explique o ${s.n}: onde fica, o que separa, como identificá-lo no cérebro e a importância clínica.`); };
    log('3d', { name: s.n, view: true });
  }

  // ---------- clique e dica (ganchos) ----------
  ctx.hooks.click = (m, hit) => {
    if (chal) { chalClick(hit); return true; }
    if (!st.on || !hit || !st.sulcos) return false;
    const s = perto(hit, 2.2); if (s) { fichaSulco(s.id, s.lado); return true; }
    if (st.sel) { st.sel = null; visSulcos(); }
    return false;
  };
  ctx.hooks.tip = (m, hit) => { if (!st.on || !hit || chal) return null; const s = perto(hit, 2.2); return s ? s.n : null; };

  // ---------- cortes clássicos ----------
  function posCorte(c) {
    let list = byKey[c.ref[0]] || []; if (c.ref[1]) list = list.filter(m => m.userData.n === c.ref[1] || m.userData.side === c.ref[1]);
    if (!list.length) return null; const b = new THREE.Box3(); for (const m of list) b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
    const i = 'xyz'.indexOf(c.eixo); if (c.off === 'topo+8') return b.max.getComponent(i) + 8;
    return (b.min.getComponent(i) + b.max.getComponent(i)) / 2 + (+c.off || 0);
  }
  function corteClassico(id) {
    id = id.replace(/^sagital-/, ''); const c = EN.cortes.find(x => x.id === id); if (!c) return toast('Corte não encontrado'); const pos = posCorte(c); if (pos == null) return;
    st.corte = id; const lado = st.hemi === 'E' ? 'E' : 'D';
    // cortes sagitais do lado esquerdo invertem o lado mantido
    const manter = c.eixo === 'x' && lado === 'E' ? -c.manter : c.manter;
    const pos2 = c.eixo === 'x' && lado === 'E' && c.ref[1] === 'D' ? posCorte({ ...c, ref: [c.ref[0], 'E'] }) : pos;
    ctx.setCorte({ on: true, eixo: c.eixo, pos: pos2, manter }, true);
    panel();
  }

  // ---------- painel ----------
  const espQ = new Set(), noQuadro = f => { if (espQ.has(f)) return; espQ.add(f); requestAnimationFrame(() => { espQ.delete(f); if (!ctx.saiu()) f(); }); }; // no máximo uma vez por quadro
  let box = null;
  function panel() {
    if (!box) { box = document.createElement('div'); box.className = 'npanel'; ctx.neu.append(box); }
    if (!st.on) {
      box.innerHTML = `<div class="ncard"><b>Neuroanatomia</b><p class="mut" style="margin:4px 0 12px">Encéfalo em alta resolução: giros, sulcos, lobos, áreas funcionais, estruturas profundas e cortes.</p><button class="btn p s" data-nr="go">Explorar o encéfalo</button></div>`;
      box.querySelector('[data-nr=go]').onclick = () => entrar(); return;
    }
    const seg = (id, opts, cur) => `<div class="seg nseg" data-g="${id}">${opts.map(([k, n]) => `<button data-v="${k}" class="${cur === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const cortes = EN.cortes.map(c => `<button class="chip ${st.corte === c.id ? 'on' : ''}" data-ct="${c.id}">${esc(c.n)}</button>`).join('');
    const cd = st.corte ? EN.cortes.find(c => c.id === st.corte) : null;
    box.innerHTML = `<div class="ncard on">
      <div class="row"><b style="flex:1;font-size:17px"> Encéfalo</b><button class="btn s g" data-nr="sair">Sair do encéfalo</button></div>
      <div class="nsec"><span class="nl">Cores</span>${seg('cor', [['natural', 'Natural'], ['lobos', 'Lobos'], ['giros', 'Giros'], ['funcional', 'Áreas']], st.cor)}${legenda()}</div>
      <div class="nsec"><span class="nl">Hemisférios</span>${seg('hemi', [['ambos', 'Ambos'], ['D', 'Direito'], ['E', 'Esquerdo']], st.hemi)}
        <label class="f sm" style="font-weight:520;margin-top:8px">Afastar os hemisférios<input type="range" class="range" id="nsep" min="0" max="45" step="1" value="${st.sep}"></label></div>
      <div class="nsec"><span class="nl">Vistas</span><div class="nviews">${[['lat', 'Lateral'], ['med', 'Medial'], ['sup', 'Superior'], ['inf', 'Inferior (base)'], ['ant', 'Anterior'], ['post', 'Posterior']].map(([k, n]) => `<button data-vw="${k}">${n}</button>`).join('')}</div></div>
      <div class="nsec"><span class="nl">Mostrar</span>
        <label class="nchk"><input type="checkbox" data-o="sulcos" ${st.sulcos ? 'checked' : ''}><span>Sulcos (linhas azuis)</span></label>
        <label class="nchk"><input type="checkbox" data-o="rotS" ${st.rotS ? 'checked' : ''}><span>Nomes dos sulcos</span></label>
        <label class="nchk"><input type="checkbox" data-o="rotG" ${st.rotG ? 'checked' : ''}><span>Nomes dos giros</span></label></div>
      <div class="nsec"><span class="nl">Camadas</span>${EN.camadas.map(c => `<label class="nchk"><input type="checkbox" data-cam="${c.id}" ${st.cam.has(c.id) ? 'checked' : ''}><span>${esc(c.n)}</span></label>`).join('')}
        <label class="f sm" style="font-weight:520;margin-top:6px">Opacidade do córtex<input type="range" class="range" id="nopc" min="0.08" max="1" step="0.02" value="${st.opC}"></label>
        <button class="btn s" data-nr="profundas" style="margin-top:6px">Ver estruturas profundas</button></div>
      <div class="nsec"><span class="nl">Cortes clássicos</span><div class="atl">${cortes}</div>${cd ? `<p class="xs mut" style="margin:6px 0 0">${esc(cd.d)}</p>` : '<p class="xs mut" style="margin:6px 0 0">Ou use o controle de corte livre em Cortar.</p>'}</div>
      <div class="nsec"><span class="nl">Desafio</span><button class="btn s" data-nr="chal">Desafio dos sulcos</button></div>
      <details class="xs mut"><summary>Limites do modelo</summary><p style="margin:6px 0 0">${Object.entries(EN.faltam).map(([k, t]) => `<b>${esc(k.replace(/-/g, ' '))}</b>: ${esc(t)}.`).join(' ')} Os sulcos traçados são a fronteira entre as malhas dos giros do modelo (um único indivíduo).</p></details>
    </div>`;
    box.querySelectorAll('.nseg').forEach(sg => sg.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const g = sg.dataset.g; st[g] = b.dataset.v; if (g === 'cor') { st.foco = null; paint(); } ctx.applyVis(); panel(); if (g === 'hemi') { ctx.corte.update(); } });
    box.querySelectorAll('[data-foco]').forEach(b => b.onclick = () => { st.foco = st.foco === b.dataset.foco ? null : b.dataset.foco; ctx.applyVis(); panel(); });
    box.querySelector('#nsep').oninput = e => { st.sep = +e.target.value; noQuadro(applySep); };
    box.querySelector('#nopc').oninput = e => { st.opC = +e.target.value; noQuadro(ctx.applyVis); };
    box.querySelectorAll('[data-o]').forEach(i => i.onchange = () => { st[i.dataset.o] = i.checked; visSulcos(); rotulos(); });
    box.querySelectorAll('[data-cam]').forEach(i => i.onchange = () => { i.checked ? st.cam.add(i.dataset.cam) : st.cam.delete(i.dataset.cam); ctx.applyVis(); });
    box.querySelectorAll('[data-vw]').forEach(b => b.onclick = () => vista(b.dataset.vw));
    box.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { if (st.corte === b.dataset.ct) { st.corte = null; ctx.setCorte({ on: false }); panel(); } else corteClassico(b.dataset.ct); });
    box.querySelector('[data-nr=sair]').onclick = () => sair();
    box.querySelector('[data-nr=profundas]').onclick = () => { st.opC = .1; st.sulcos = false; st.rotG = false; st.cam.delete('branca'); ctx.applyVis(); visSulcos(); rotulos(); panel(); toast('Córtex translúcido e substância branca oculta: núcleos da base, tálamo, ventrículos e sistema límbico'); };
    box.querySelector('[data-nr=chal]').onclick = () => startChal();
  }
  // face medial = corte sagital mediano: corpo caloso, diencéfalo, tronco e cerebelo aparecem cortados ao meio
  function corteMedial(lado) {
    if (st.sep >= 20 || ctx.corte.st.on) return;
    st.hemi = lado; const c = EN.cortes.find(x => x.id === 'mediano'); st.corte = 'mediano';
    ctx.setCorte({ on: true, eixo: 'x', pos: posCorte(c), manter: lado === 'D' ? -1 : 1 }); ctx.applyVis(); panel();
    toast('Face medial: corte sagital mediano de um hemisfério');
  }
  function brainBox() { const b = new THREE.Box3(); for (const m of meshes) if (m.visible && m.userData.s === 'ner') b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); return b; }
  function vista(k) {
    const lado = st.hemi === 'E' ? 'E' : 'D'; const sx = lado === 'D' ? -1 : 1;
    if (k === 'med') corteMedial(lado);
    const D = { lat: [sx, 0, 0], med: [-sx, 0, 0], sup: [0, 1, -.001], inf: [0, -1, .001], ant: [0, 0, 1], post: [0, 0, -1] }[k];
    ctx.frame(brainBox(), new THREE.Vector3(...D).normalize());
  }

  // ---------- entrar e sair ----------
  async function entrar() {
    st.on = true;
    for (const k of Object.keys(ctx.sysOn)) ctx.sysOn[k] = false; ctx.sysOn.ner = true;
    await ctx.loadGroup('neuro'); if (ctx.saiu()) return; ctx.setRegion('');
    await buildSulcos(); if (ctx.saiu() || !st.on) return; paint(); applySep(); ctx.applyVis(); ctx.paintSys(); panel(); ctx.v.classList.add('neuro');
    ctx.frame(brainBox(), new THREE.Vector3(-1, .18, .22).normalize());
    log('3d', { name: 'Encéfalo (modo neuroanatomia)', view: true });
  }
  function sair() {
    endChal(true); st.on = false; st.foco = null; st.sel = null; st.corte = null; st.hemi = 'ambos'; st.sep = 0;
    ctx.sysOn.esq = true; ctx.sysOn.art = true;
    paint(); applySep(); sulG.visible = false; rotulos(); ctx.setCorte({ on: false });
    ctx.applyVis(); ctx.paintSys(); panel(); ctx.v.classList.remove('neuro'); ctx.frame(ctx.visBox(), new THREE.Vector3(0, 0, 1));
  }
  // a busca pediu uma estrutura com o encéfalo aberto: liga a camada dela; o que não é deste modo sai dele
  function mostraK(k) {
    const L = layerOf[k]; if (!L) return false; st.cam.add(L); st.foco = null; if (st.hemi === 'E') st.hemi = 'ambos'; if (L === 'cortex') st.opC = 1; panel(); return true;
  }
  function goSulco(id) { if (!SUL[id] && SUL['sulco-' + id]) id = 'sulco-' + id; const go = () => { const s = (SUL[id] || []).find(x => x.lado === 'D') || (SUL[id] || [])[0]; if (!s) return toast('Sulco não encontrado'); st.sulcos = true; st.foco = null; if (s.face === 'medial') corteMedial('D'); ctx.applyVis(); panel(); fichaSulco(id, s.lado); const P = sulPts.find(x => x.s === s).P; const b = new THREE.Box3().setFromPoints(P).expandByScalar(25); const dir = new THREE.Vector3(...s.nrm); if (dir.lengthSq() < .1) dir.set(-1, 0, 0); ctx.frame(b, dir.normalize()); }; return st.on ? go() : entrar().then(() => { if (!ctx.saiu()) go(); }); }

  // ---------- desafio dos sulcos ----------
  let chal = null, tmr = null;
  function startChal() {
    ctx.painel(''); st.sel = null; ctx.select(null);
    endChal(true);
    const alvos = shuffle(EN.sulcos.filter(s => s.lado === 'D' && s.face !== 'profundo')).slice(0, 10);
    // o que a pessoa tinha montado (cores, nomes, hemisférios, corte) volta quando o desafio acaba
    const antes = { hemi: st.hemi, sulcos: st.sulcos, rotS: st.rotS, rotG: st.rotG, foco: st.foco, cor: st.cor, opC: st.opC, cam: new Set(st.cam), corte: st.corte, livre: ctx.corte.st.on && !st.corte ? { ...ctx.corte.st } : null };
    if (ctx.corte.st.on) { st.corte = null; ctx.setCorte({ on: false }); } st.cam.add('cortex');
    st.hemi = 'D'; st.sulcos = false; st.rotS = false; st.rotG = false; st.foco = null; st.cor = 'natural'; st.opC = 1; paint(); ctx.applyVis(); visSulcos(); rotulos(); panel();
    chal = { alvos, i: 0, score: 0, ok: 0, streak: 0, t0: Date.now(), antes }; ctx.guarda();
    ctx.host.insertAdjacentHTML('beforeend', '<div class="chal jogo" id="nchal"></div>'); prox();
  }
  let espera = 0; const depois = ms => { clearInterval(tmr); chal.pausa = true; clearTimeout(espera); espera = setTimeout(() => { if (chal) { chal.pausa = false; prox(); } }, ms); };
  function parar() { clearInterval(tmr); clearTimeout(espera); chal = null; }
  function prox() {
    clearInterval(tmr); if (!chal) return; if (chal.i >= chal.alvos.length) return endChal();
    chal.left = 40; chal.tries = 2; pintaChal();
    const s = chal.alvos[chal.i]; vista(s.face === 'medial' ? 'med' : s.face === 'inferior' ? 'inf' : 'lat');
    tmr = setInterval(() => { if (document.hidden || document.querySelector('.modal-bg')) return; chal.left--; pintaChal(); if (chal.left <= 0) erro(true); }, 1000);
  }
  function pintaChal(msg = '') {
    const el = $('#nchal', ctx.v); if (!el) return; const s = chal.alvos[chal.i];
    el.innerHTML = `<div class="q"><span class="num">Toque sobre o sulco, ${chal.i + 1} de ${chal.alvos.length} · ${chal.tries} ${chal.tries === 1 ? 'tentativa' : 'tentativas'}</span><b>${esc(s.n)}</b><span class="msg" role="status">${esc(msg)}</span></div><div class="st"><span class="${chal.left <= 5 ? 'timer low' : 'timer'}">${chal.left} s</span><span>${chal.score} pontos</span>${chal.streak > 1 ? `<span>${chal.streak} seguidas</span>` : ''}</div><div class="acs"><button class="btn g s" id="ncn">Não sei</button><button class="btn g s" id="ncq">Sair</button></div>`;
    el.querySelector('#ncn').onclick = () => { if (!chal.pausa) erro(false); };
    el.querySelector('#ncq').onclick = () => endChal(true);
  }
  function mostra(s) { st.sel = s; st.sulcos = true; visSulcos(); const c = chal; setTimeout(() => { if (!c || chal !== c) return; st.sulcos = false; st.sel = null; visSulcos(); }, 1500); }
  function chalClick(hit) {
    if (!hit || !chal || chal.pausa) return; const s = chal.alvos[chal.i]; const d = distSulco(s, hit);
    if (d <= 4.5) {
      chal.streak++; chal.melhor = Math.max(chal.melhor || 0, chal.streak); chal.ok++; const pts = Math.round((100 + chal.left * 4) * (1 + .1 * (chal.streak - 1))); chal.score += pts;
      master('sulco:' + s.id, true, { name: s.n, src: '3d' }); log('3d', { name: s.n, ok: true }); toast(`Correto: +${pts} pontos`); mostra(s); clearInterval(tmr); chal.i++; depois(1200);
    } else { chal.tries--; const o = perto(hit, 6); if (chal.tries <= 0) erro(false); else pintaChal(o && o.id !== s.id ? `Esse é o ${o.n}` : `Longe ${Math.round(d)} mm. Tente de novo.`); }
  }
  function erro(timeout) {
    clearInterval(tmr); const s = chal.alvos[chal.i]; chal.streak = 0; master('sulco:' + s.id, false, { name: s.n, src: '3d' }); log('3d', { name: s.n, ok: false });
    toast(timeout ? 'Tempo esgotado. Veja o sulco em laranja.' : 'Veja o sulco em laranja.'); mostra(s); chal.i++; depois(1900);
  }
  function endChal(quit) {
    clearInterval(tmr); clearTimeout(espera); $('#nchal', ctx.v)?.remove(); if (!chal) return; const c = chal; chal = null;
    const { corte, livre, ...a } = c.antes; Object.assign(st, a); st.sel = null; if (ctx.corte.st.on) { st.corte = null; ctx.setCorte({ on: false }); }
    paint(); ctx.applyVis(); if (corte) corteClassico(corte); else if (livre) ctx.setCorte(livre); panel(); ctx.frame(brainBox(), new THREE.Vector3(-1, .18, .22).normalize());
    const n = quit ? c.i : c.alvos.length; if (!n) return;
    S.st.challenges.unshift({ t: Date.now(), label: 'Sulcos do cérebro', score: c.score, ok: c.ok, n, best: c.melhor || 0, dur: Math.round((Date.now() - c.t0) / 1000) }); S.st.challenges.length = Math.min(S.st.challenges.length, 50); save();
    log('chal', { title: 'Desafio 3D · Sulcos do cérebro', score: c.score }); ctx.paintRank && ctx.paintRank();
    if (!quit) { const m = modal(`<h2>Desafio dos sulcos</h2><p class="sm">Você acertou <b>${c.ok} de ${n}</b> e fez <b>${c.score}</b> pontos.</p><div class="row" style="margin-top:18px;gap:12px 20px"><button class="btn p" data-denovo>Jogar de novo</button><button class="btn g" data-close>Fechar</button></div>`); m.el.querySelector('[data-denovo]').onclick = () => { m.close(); startChal(); }; }
  }

  panel();
  return { st, mostra: mostraK, desafio: startChal, jogando: () => !!chal, para: () => endChal(true), parar, entrar, sair, goSulco, corteClassico, nomes: () => Object.values(SUL).map(L => L[0]) };
}
