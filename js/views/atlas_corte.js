// Cortes no Atlas 3D: plano sagital, coronal ou horizontal que remove parte do modelo, com a seção de cada estrutura
// preenchida (tampa calculada na hora a partir da malha) e rótulos das estruturas cortadas.
import * as THREE from 'three';
import { respiro } from '../core.js';

const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
// eixos do plano para a triangulação 2D
const UV = { x: [2, 1], y: [0, 2], z: [0, 1] };

export function makeCorte(ctx) {
  const { scene, renderer, meshes, req } = ctx;
  renderer.localClippingEnabled = true;
  const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  const capG = new THREE.Group(); capG.name = 'tampas'; scene.add(capG);
  const st = { on: false, eixo: 'x', pos: 0, manter: -1 }; // manter -1: fica o lado de coordenada menor
  let cortadas = []; // [{mesh, p: Vector3, area}]
  let pend = false, vez = 0, feito = null; // feito: plano em que as tampas atuais foram calculadas
  const I3 = { x: 0, y: 1, z: 2 };
  let dBuf = new Float32Array(1024);

  function setPlane() {
    const a = AX[st.eixo];
    if (st.manter < 0) { plane.normal.copy(a).negate(); plane.constant = st.pos; } else { plane.normal.copy(a); plane.constant = -st.pos; }
  }
  // lado visto do corte: a câmera olha a face cortada vindo do lado removido
  const faceDir = () => plane.normal.clone().negate();
  const keeps = p => !st.on || plane.distanceToPoint(p) >= -0.05;

  function clipAll() {
    const want = st.on ? [plane] : null;
    scene.traverse(o => {
      if (!o.isMesh || o.parent === capG || o.userData.noclip) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) { const has = !!(m.clippingPlanes && m.clippingPlanes.length); if (has !== !!want) { m.clippingPlanes = want; if (m.userData.duas) m.forceSinglePass = true; m.version++; } }
    });
  }

  // tampas da mesma cor dividem o material (eram dezenas criados e descartados a cada passo do corte)
  const tintas = new Map(), tinta = m => { const k = m.color.getHex() + '|' + m.emissive.getHex(); let t = tintas.get(k); if (!t) { if (tintas.size > 120) { for (const x of tintas.values()) x.dispose(); tintas.clear(); } tintas.set(k, t = new THREE.MeshStandardMaterial({ color: m.color.clone().multiplyScalar(.8), roughness: 1, metalness: 0, envMapIntensity: .3, side: THREE.FrontSide, emissive: m.emissive.clone() })); } return t; };
  function clearCaps() { for (const c of [...capG.children]) { capG.remove(c); c.geometry.dispose(); } cortadas = []; feito = null; capG.position.set(0, 0, 0); capG.updateMatrixWorld(); }
  // enquanto o plano anda, as tampas prontas andam junto; as novas entram quando ficam prontas
  function acompanha() { if (!feito) return; const i = I3[feito.eixo], dv = st.pos - feito.pos; capG.position.setComponent(i, dv); capG.updateMatrixWorld(); const fd = faceDir().getComponent(i) * .5; for (const c of cortadas) c.p.setComponent(i, st.pos + fd); }

  // interseção da malha com o plano -> laços fechados (coordenadas do mundo)
  function loopsOf(m, plane) {
    const g = m.geometry, P = g.attributes.position.array, I = g.index ? g.index.array : null; if (!I) return [];
    m.updateMatrixWorld(); const inv = m.matrixWorld.clone().invert();
    const lp = plane.clone().applyMatrix4(inv); const nx = lp.normal.x, ny = lp.normal.y, nz = lp.normal.z, c = lp.constant;
    const nv = P.length / 3; let lados = 0; const d = dBuf.length >= nv ? dBuf : (dBuf = new Float32Array(nv * 2));
    for (let i = 0; i < nv; i++) { d[i] = nx * P[3 * i] + ny * P[3 * i + 1] + nz * P[3 * i + 2] + c; lados |= d[i] >= 0 ? 1 : 2; }
    if (lados !== 3) return [];
    const idx = new Map(), pts = [], adj = [];
    const ep = (a, b) => {
      const k = a < b ? a * nv + b : b * nv + a; let j = idx.get(k);
      if (j === undefined) { const t = d[a] / (d[a] - d[b]); j = pts.length / 3; pts.push(P[3 * a] + (P[3 * b] - P[3 * a]) * t, P[3 * a + 1] + (P[3 * b + 1] - P[3 * a + 1]) * t, P[3 * a + 2] + (P[3 * b + 2] - P[3 * a + 2]) * t); idx.set(k, j); adj.push([]); }
      return j;
    };
    for (let f = 0; f < I.length; f += 3) {
      const a = I[f], b = I[f + 1], cc = I[f + 2]; const sa = d[a] >= 0, sb = d[b] >= 0, sc = d[cc] >= 0;
      if (sa === sb && sb === sc) continue;
      const e = []; if (sa !== sb) e.push(ep(a, b)); if (sb !== sc) e.push(ep(b, cc)); if (sc !== sa) e.push(ep(cc, a));
      if (e.length === 2 && e[0] !== e[1]) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); }
    }
    const n = pts.length / 3; if (!n) return [];
    const seen = new Uint8Array(n), loops = [];
    const walk = (s, prev) => { const out = []; let cur = s, pv = prev; for (let guard = 0; guard < n + 2; guard++) { out.push(cur); seen[cur] = 1; const nb = adj[cur].find(x => x !== pv && !seen[x]); if (nb === undefined) break; pv = cur; cur = nb; } return out; };
    for (let s = 0; s < n; s++) {
      if (seen[s] || !adj[s].length) continue;
      let L = walk(s, -1);
      const back = adj[s].find(x => !seen[x]); if (back !== undefined) L = walk(back, s).reverse().concat(L);
      if (L.length < 3) continue;
      const first = L[0], last = L[L.length - 1];
      const closed = adj[last].includes(first);
      const W = L.map(i => new THREE.Vector3(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]).applyMatrix4(m.matrixWorld));
      if (!closed && W[0].distanceTo(W[W.length - 1]) > 3) continue; // pedaço aberto (malha não fechada): não preenche
      loops.push(W);
    }
    return loops;
  }

  const area2 = L => { let a = 0; for (let i = 0, j = L.length - 1; i < L.length; j = i++) a += (L[j].x - L[i].x) * (L[j].y + L[i].y); return a / 2; };
  const inside = (p, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
  const segDist = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y; const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };

  // calcula em fatias curtas, para o controle do corte seguir o dedo; nas capturas de figuras, de uma vez
  async function build() {
    pend = false; const my = ++vez; if (!st.on) { clearCaps(); req(); return; }
    const direto = !!document.getElementById('__cap') || ctx.parado; let t0 = performance.now(); const base = { eixo: st.eixo, pos: st.pos, manter: st.manter }, planoB = plane.clone();
    const mudou = () => my !== vez || !st.on || base.eixo !== st.eixo || base.manter !== st.manter;
    const [iu, iv] = UV[st.eixo], ie = I3[st.eixo], fd = faceDir(), sinal = fd.getComponent(ie), giro = sinal * ((iu + 1) % 3 === iv ? 1 : -1);
    const cand = meshes.filter(m => m.visible && m.material.opacity >= .5 && !m.userData.noCap);
    const list = [];
    for (const m of cand) {
      if (!direto && performance.now() - t0 > 9) { await respiro(); if (mudou()) return; t0 = performance.now(); }
      const box = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); if (!planoB.intersectsBox(box)) continue;
      const loops = loopsOf(m, planoB); if (!loops.length) continue;
      const P2 = loops.map(L => L.map(p => new THREE.Vector2(p.getComponent(iu), p.getComponent(iv))));
      const A = P2.map(L => Math.abs(area2(L)));
      const ord = A.map((a, i) => i).sort((a, b) => A[b] - A[a]);
      const depth = P2.map((L, i) => ord.filter(j => j !== i && A[j] > A[i] && inside(L[0], P2[j])).length);
      const shapes = [];
      for (const i of ord) if (depth[i] % 2 === 0) shapes.push({ c: P2[i], holes: [], a: A[i] });
      for (const i of ord) if (depth[i] % 2 === 1) { const host = shapes.filter(s => s.a > A[i] && inside(P2[i][0], s.c)).sort((a, b) => a.a - b.a)[0]; if (host) host.holes.push(P2[i]); }
      let tot = 0; const pos = []; let best = null;
      for (const s of shapes) {
        if (s.a < .5) continue;
        let tri; try { tri = THREE.ShapeUtils.triangulateShape(s.c, s.holes); } catch { continue; }
        const all = s.c.concat(...s.holes); tot += s.a;
        for (const t of tri) for (const k of t) { const q = all[k]; pos.push(q.x, q.y); }
        if (!best || s.a > best.a) best = { s, tri, all };
      }
      if (!pos.length) continue;
      // ponto do rótulo: centro de triângulo mais distante da borda (dentro da maior seção)
      let lp = null;
      if (best) {
        const edges = [best.s.c, ...best.s.holes]; let bd = -1;
        const tris = best.tri.map(t => t.map(k => best.all[k])).map(t => ({ c: new THREE.Vector2((t[0].x + t[1].x + t[2].x) / 3, (t[0].y + t[1].y + t[2].y) / 3), a: Math.abs((t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[2].x - t[0].x) * (t[1].y - t[0].y)) }));
        tris.sort((a, b) => b.a - a.a);
        for (const t of tris.slice(0, 60)) { let dm = 1e9; for (const L of edges) for (let i = 0, j = L.length - 1; i < L.length; j = i++) dm = Math.min(dm, segDist(t.c, L[i], L[j])); if (dm > bd) { bd = dm; lp = t.c; } }
      }
      // triângulos no plano, todos virados para quem olha o corte (senão a luz os escurece); a altura entra no fim
      const n = pos.length / 2, arr = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
      for (let t = 0; t < n; t += 3) {
        const ax = pos[2 * t], ay = pos[2 * t + 1], vira = ((pos[2 * t + 2] - ax) * (pos[2 * t + 5] - ay) - (pos[2 * t + 3] - ay) * (pos[2 * t + 4] - ax)) * giro < 0;
        for (let k = 0; k < 3; k++) { const o = 3 * (t + k), d = 2 * (t + (vira && k ? 3 - k : k)); arr[o + iu] = pos[d]; arr[o + iv] = pos[d + 1]; nrm[o + ie] = sinal; }
      }
      list.push({ m, arr, nrm, tot, lp });
    }
    list.sort((a, b) => b.tot - a.tot);
    if (mudou()) return; clearCaps(); feito = base; const axisVal = base.pos;
    list.forEach((it, rank) => {
      const off = .02 + .006 * rank; // estruturas menores ficam por cima das maiores
      const { arr, nrm } = it, h = axisVal + sinal * off; for (let i = ie; i < arr.length; i += 3) arr[i] = h;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.computeBoundingSphere();
      const cap = new THREE.Mesh(g, tinta(it.m.material)); cap.userData = { src: it.m, cap: true }; cap.renderOrder = 1; capG.add(cap);
      if (it.lp) { const p = new THREE.Vector3(); p.setComponent(UV[st.eixo][0], it.lp.x); p.setComponent(UV[st.eixo][1], it.lp.y); p.setComponent('xyz'.indexOf(st.eixo), axisVal); p.addScaledVector(fd, .5); cortadas.push({ mesh: it.m, p, area: it.tot }); }
    });
    acompanha(); ctx.onCaps && ctx.onCaps(cortadas);
    req(); construindo = false; if (st.pos !== base.pos) update();
  }
  // um cálculo por vez; pedido que chega no meio é atendido ao terminar
  let construindo = false;
  const update = (so = false) => { if (construindo && so) return; if (construindo) vez++; if (pend) return; pend = true; requestAnimationFrame(() => { construindo = true; build(); }); };

  return {
    st, plane, capG, keeps, faceDir,
    get cortadas() { return cortadas; },
    set(o) { const e = st.eixo, l = st.manter, on = st.on; Object.assign(st, o); setPlane(); if (e !== st.eixo || l !== st.manter || !on) { clearCaps(); ctx.onCaps && ctx.onCaps([]); clipAll(); update(); } else { acompanha(); req(); update(true); } },
    off() { if (!st.on && !capG.children.length) return; st.on = false; vez++; clipAll(); clearCaps(); ctx.onCaps && ctx.onCaps([]); req(); },
    update, clipAll,
  };
}
