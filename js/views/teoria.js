// Anatomia Teórica: catálogo por sistemas e leitor de módulos.
import { grifador } from '../grifo.js';
import { $, $$, esc, ic, load, loadText, toast, modal, SECS as SECS0, sisNome, fatias, fonte } from '../core.js';
import { S, save, setLast, log } from '../store.js';
import { fixation, guFixation } from '../quizgen.js';
import { qHTML, bindQ, isRight } from '../qview.js';
import { amplia } from '../zoom.js';
import { corpo as figCorpo } from '../corpo.js';
import { palco } from '../palco.js';
import { acha } from '../achar.js';
import { giro } from '../giro.js';
import { guia, hoje, adiantada, leuAdiantada } from '../guia.js';
import { voltaGuia } from '../srs.js';
import { aSeguir } from '../andamento.js';
import { PECAS, pecaDaSecao, cenaDoIndice } from './teoria_pecas.js';

const SECS = SECS0;

export async function render(v, arg) {
  const M = await load('data/modules.json');
  if (arg) { const m = M.mods.find(x => x.id === arg); if (m) return reader(v, m, M); history.replaceState(history.state, '', '#teoria'); document.body.dataset.v = 'teoria'; } // endereço antigo ou errado: abre o índice
  return catalog(v, M);
}

const icone = (M, n) => M.icones && M.icones[n] ? `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">${M.icones[n]}</svg>` : '';

// ---------- a peça que acende ----------
// Em 3D (js/palco.js, js/giro.js); por baixo, a camada de imagem, para enquanto ele não chega e para o que ele não tem.
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
// Imagem: o gesso é a própria figura com o coral apagado (filtro #gesso); o coral entra por cima. Uma peça por vez, troca no lugar.
const GESSO = '<svg class="sr" aria-hidden="true"><filter id="gesso" color-interpolation-filters="sRGB"><feColorMatrix values="1 0 0 0 0 .968 0 0 0 0 .945 0 0 0 0 0 0 0 1 0"/></filter></svg>';
const mapaCorpo = q => { const [tp, g] = [q[0], q.slice(2)]; return { tp, gs: g.split('+') }; };
async function daPeca(q) {
  if (q.startsWith('f:')) { const f = (await load('data/figuras.json'))[q.slice(2)]; return f && { ...f, src: f.img, n: '', fig: true }; }
  const c = (await load('data/cadaver.json')).cards.find(x => x.id === 'cva:' + q); return c && { src: await fonte(c.img), w: 800, h: 640, n: c.n, go: c.go };
}
// posição de uma figura de sistema no painel: a que tem corte sangra pela borda; as outras cabem inteiras
function assenta(host, f, els) {
  const pos = () => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return; const R = f.w / f.h, [ct, cb] = f.corte || [], pd = f.corte ? 0 : W < 480 ? 14 : 44; let h = Math.min(H - pd * 2, (W - pd * 2) / R), y = (H - h) / 2;
    if (f.corte) { h = Math.min(H * 2.4, Math.max(H, W * .5 / R), W * (ct && cb ? 1.05 : .94) / R); y = ct && cb ? Math.min(0, Math.max(H - h, H * .5 - f.pt[1] * h)) : ct ? 0 : Math.max(0, H - h); if (!cb && h > H - 28) h = H - 28; }
    els.forEach(i => i.style.cssText = `width:${h * R}px;height:${h}px;left:${(W - h * R) / 2}px;top:${y}px`);
  };
  pos(); const ro = new ResizeObserver(pos); ro.observe(host); return () => ro.disconnect();
}
// camada de imagem do palco: mostra(q) termina com a figura carregada e à vista, e falha se ela não vier
function imagens(host, { vistas = null, perto = false, nomes = true } = {}) {
  let vez = 0, cur = null, qAtual, indo = null; const tira = o => { if (!o) return; o.el.classList.remove('viva'); setTimeout(() => { o.solta && o.solta(); o.el.remove(); }, 260); };
  const mostra = q => { if (q !== qAtual) { qAtual = q; indo = poe(q, ++vez); indo.catch(() => { if (qAtual === q) qAtual = undefined; }); } return indo; };
  const poe = async (q, n) => {
    const co = /^[mo]\./.test(q) ? mapaCorpo(q) : null, passou = () => n !== vez || !host.isConnected;
    if (co && cur && cur.c && cur.tp === co.tp) { acendeCorpo(cur, co); return; }
    const el = document.createElement('div'); el.className = 'pza'; const novo = { el };
    try {
      if (co) { const h = document.createElement('div'); el.append(h); host.append(el); h.className = 'corpao'; const vs = vistas || [vistaDe(co)]; novo.tp = co.tp; novo.c = await figCorpo(h, { tipo: co.tp, vistas: vs, folga: vistas ? 34 : perto ? 12 : 20 }); novo.solta = () => novo.c && novo.c.solta(); if (!novo.c && !passou()) throw new Error('sem figura'); if (novo.c) acendeCorpo(novo, co); }
      else {
        const f = await daPeca(q); if (!f) throw new Error('sem figura'); if (passou()) return; const g = new Image(), c = new Image(); g.className = 'apag'; c.className = 'aceso'; g.alt = c.alt = ''; g.src = c.src = f.src; await g.decode(); if (passou()) return;
        el.append(g, c); if (nomes && f.n) el.insertAdjacentHTML('beforeend', `<a class="pznm" href="${f.go || '#atlas'}">${esc(f.n)}</a>`); host.append(el);
        if (f.fig) { el.classList.add('fig', ...(f.corte ? [f.corte[0] && 'ct'].filter(Boolean) : [])); novo.solta = assenta(el, f, [g, c]); }
      }
    } catch (e) { el.remove(); throw e; }
    if (passou()) { novo.solta && novo.solta(); el.remove(); return; }
    tira(cur); cur = novo; el.offsetWidth; el.classList.add('viva');
  };
  const vistaDe = ({ gs }) => gs.some(g => /ms-(dorso|escapular|post-ext)|mi-(glutea|post-coxa)|tr-dorso/.test(g)) ? 'c' : 'f';
  const acendeCorpo = (o, co) => { if (!o.c) return; if (!vistas) { const f = vistaDe(co); if (o.c.vista() !== f) o.c.vira(f); } if (perto) { o.el.classList.toggle('alto', !/^mi/.test(co.gs[0])); o.el.classList.toggle('baixo', /^mi/.test(co.gs[0])); } requestAnimationFrame(() => o.c.acende(co.gs)); };
  return { mostra, limpa() { vez++; qAtual = undefined; tira(cur); cur = null; }, solta() { vez++; cur && cur.solta && cur.solta(); } };
}

// ---------- espiar a peça sem sair da leitura ----------
// Link do Atlas no texto: a peça abre por cima (folha no celular, painel no canto nas outras telas), com um fato e "Abrir no Atlas".
// Estrutura sem peça própria (cortes, sulcos, vistas) segue o link, como antes.
const cenaDe = (k, D) => { if (!D) return null; const tem = i => D[i].p.some(x => x.k === k); const area = Math.max(0, ...D.m.p.filter(x => x.k === k && !x.o).map(x => x.a)); return area > 10 ? { r: 'm:' + k } : area ? null /* músculo profundo: o modelo é uma casca, então fica a imagem dele */ : tem('o') ? { r: 'o:' + k } : tem('v') ? { c: ['v', null, k, 'eu'] } : tem('n') ? { c: ['n', null, k, null] } : null; };
async function fatoDe(k) {
  const J = f => load('data/' + f + '.json').catch(() => null), corta = t => { t = String(t || '').split(/\n|(?<=[^.]{40}\.) /)[0]; return t.length > 130 ? t.slice(0, 127).replace(/[\s,;]+\S*$/, '') + '…' : t; };
  if (k.startsWith('acid:')) { const l = (await J('landmarks')).l.find(l => l.id === k.slice(5)); return l && { n: l.n, t: { passa: 'O que passa', fixa: 'O que se fixa' }[l.t] || l.osso, x: corta(l.c) }; }
  const [mu, vi, st, ne] = await Promise.all(['muscles', 'visceras', 'structures', 'neuro'].map(J)), m = mu && mu.m.find(m => m.id === k); if (m) return { n: m.n, t: 'Inervação', x: m.nv + (m.rz ? ` (${m.rz})` : '') };
  const s = (st && st.s[k]) || {}, p = ne && ne.p.find(p => p.id === (s.ref || k)), x = vi && vi.v.find(x => (x.k3 || x.id) === k); const f = s.fun || (p && p.f) || (x && x.fun), n = s.n || (p && p.n) || (x && x.n); return n ? f ? { n, t: 'Função', x: corta(f) } : { n, t: 'Onde fica', x: corta(s.loc || (x && x.loc) || '') } : null;
}
let ESP = null; // o que está aberto
// no celular a folha tem a própria entrada no histórico: quem segue dela para o Atlas ocupa essa entrada, senão o Voltar precisaria de um toque a mais, sem efeito
const segueLink = h => { if (ESP && ESP.hist) location.replace(h); else location.hash = h; };
export const fechaEspia = () => ESP && ESP.fecha();
async function espia(a, k, pausaTela) {
  const cel = matchMedia('(max-width:759px)').matches, tres = !calmo.matches && giro.capaz(), [D, P, f] = await Promise.all([tres ? load('data/giro.json').catch(() => null) : null, load('data/pecas.json').catch(() => null), fatoDe(k)]);
  const ac = k.startsWith('acid:'), img = P && (ac ? P.l[k.slice(5)] : P.m[k] || P.v[k] || P.n[k]) || null, cena = ac ? null : cenaDe(k, D); if (!f || !cena && !img) return false; if (!a.isConnected) return true;
  if (!ESP) {
    const el = document.createElement('div'); el.className = 'esp'; el.setAttribute('role', 'dialog'); el.innerHTML = '<div class="esp-p"></div><header><h2></h2><button class="btn g s">Fechar</button></header><footer><p><span></span><b></b></p><a class="btn g s">Abrir no Atlas</a></footer>'; document.body.append(el);
    const E = ESP = { el, pl: null, vez: 0, a: null, hist: false, hash: location.hash, fecha(volta) {
      if (ESP !== E) return; ESP = null; E.vez++; E.a && E.a.classList.remove('esp-a'); E.pl && E.pl.solta(); removeEventListener('popstate', pop); removeEventListener('hashchange', sai); removeEventListener('keydown', tecla); document.body.classList.remove('espiando'); el.classList.add('vai'); setTimeout(() => el.remove(), 260); E.pausa(false);
      if (E.hist && volta !== 'pop' && location.hash === E.hash && history.state?.espia) history.back(); if (volta === true && E.a && E.a.isConnected) E.a.focus({ preventScroll: true });
    } };
    E.pausa = pausaTela; const pop = () => E.fecha('pop'), sai = () => { if (location.hash !== E.hash) E.fecha('pop'); }, tecla = e => { if (e.key === 'Escape' && !document.querySelector('.modal-bg,.zoom')) E.fecha(true); };
    addEventListener('hashchange', sai); addEventListener('keydown', tecla); el.querySelector('button').onclick = () => E.fecha(true); el.querySelector('footer a').onclick = e => { if (!E.hist || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); segueLink(e.currentTarget.getAttribute('href')); };
    if (cel) { history.pushState({ ...history.state, espia: 1 }, ''); E.hist = true; addEventListener('popstate', pop);
      // puxar para baixo fecha; a peça tem o próprio gesto de girar
      const h = el.querySelector('header'); let y0 = null; h.onpointerdown = e => { if (e.target.closest('button')) return; y0 = e.clientY; h.setPointerCapture(e.pointerId); el.style.transition = 'none'; }; h.onpointermove = e => { if (y0 !== null) el.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; };
      h.onpointerup = h.onpointercancel = e => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; el.style.transition = ''; if (d > 70 && e.type === 'pointerup') E.fecha(true); else el.style.transform = ''; };
    }
    document.body.classList.add('espiando'); el.offsetWidth; el.classList.add('on'); pausaTela(true);
  }
  const E = ESP, n = ++E.vez, el = E.el, q = s => el.querySelector(s); E.a && E.a.classList.remove('esp-a'); E.a = a; a.classList.add('esp-a');
  el.setAttribute('aria-label', f.n); q('h2').textContent = f.n; q('footer span').textContent = f.x ? f.t : ''; q('footer b').textContent = f.x; q('footer a').href = '#atlas-' + k;
  const r = a.getBoundingClientRect(), livre = cel ? innerHeight - el.offsetHeight - 24 : innerHeight; if (r.bottom > livre) scrollBy({ top: r.bottom - livre + 40, behavior: calmo.matches ? 'auto' : 'smooth' }); // a linha tocada continua à vista
  const h = q('.esp-p'), poeImg = async () => { if (!img) return; const im = new Image(); im.alt = ''; im.src = await fonte(img.img); await im.decode().catch(() => { }); if (E.vez !== n || h.classList.contains('com3d')) return; h.querySelectorAll('.esp-i').forEach(x => x.remove()); const w = document.createElement('div'); w.className = 'esp-i'; w.append(im); if (ac && img.pt) w.insertAdjacentHTML('beforeend', `<i style="left:${img.pt[0] * 100}%;top:${img.pt[1] * 100}%"></i>`); h.append(w); };
  poeImg(); if (!cena) { if (E.pl) { E.pl.solta(); E.pl = null; h.querySelectorAll('.g3').forEach(x => x.remove()); h.classList.remove('com3d'); } return true; }
  E.pl ||= giro(h, { botao: false, nomes: false, topo: cel ? 52 : 60, fundo: cel ? 74 : 84, ritmo: 9 }); h.style.setProperty('--n', 0);
  E.pl.mostra(cena).then(ok => { if (ok && E.vez === n) setTimeout(() => E.vez === n && h.querySelectorAll('.esp-i').forEach(x => x.remove()), 400); }).catch(() => { });
  return true;
}

function catalog(v, M) {
  const th = id => S.st.theory[id] || {}, p = id => Math.min(100, th(id).p || 0);
  const cats = M.cats.filter(c => M.mods.some(m => m.cat === c.id)), noMeio = m => m && p(m.id) < 90 && (p(m.id) > 0 || th(m.id).s !== undefined);
  // onde a pessoa parou: o último módulo aberto; se ele já foi lido, o mais recente ainda pela metade
  const ultM = S.st.last && M.mods.find(m => 'teoria-' + m.id === S.st.last.route), segue = noMeio(ultM) ? ultM : M.mods.filter(noMeio).sort((a, b) => (th(b.id).t || 0) - (th(a.id).t || 0))[0];
  let sel = sessionStorage.getItem('corpus-cat') || (ultM || {}).cat || 'esqueletico'; if (!cats.some(c => c.id === sel)) sel = cats[0].id;
  const est = m => p(m.id) >= 90 ? 'Lido' : p(m.id) ? `${p(m.id)}% lido` : `${m.min} min`;
  const mq = matchMedia('(max-width:1000px)'), baixo = matchMedia('(max-width:759px),(max-width:1000px) and (max-height:912px)'); // painel baixo: a peça fica entre a barra de cima e o nome
  v.innerHTML = `${GESSO}<div class="teo"><h1 class="sr">Teoria</h1><nav class="sis" aria-label="Sistemas">${cats.map(x => `<button data-c="${x.id}">${icone(M, x.ic)}<span>${esc(sisNome(x.n))}</span></button>`).join('')}</nav><section class="teo-m" id="tl"></section><div class="teo-p" id="pc" data-peca></div></div>`;
  let pl; const lista = c => M.mods.filter(m => m.cat === c);
  // a região acesa em repouso é a do próximo módulo a ler
  const alvo = () => { const L = lista(sel); return L.find(m => m === segue) || L.find(m => p(m.id) < 90) || L[0]; };
  const acende = m => pl.mostra(cenaDoIndice(m || alvo(), mq.matches), !calmo.matches);
  const paint = () => {
    const c = cats.find(x => x.id === sel), nm = sisNome(c.n);
    $('#tl', v).innerHTML = `<h2 class="nomao">${esc(nm)}</h2>${segue ? `<a class="segue" href="#teoria-${segue.id}"><span class="btn p">Continuar</span><span><b>${esc(segue.t)}</b><span class="num">${p(segue.id) ? p(segue.id) + '% lido' : segue.min + ' min'}</span></span></a>` : ''}<div class="mods">${lista(sel).map(m => `<a class="mod" data-m="${m.id}" href="#teoria-${m.id}">${icone(M, m.ic)}<b>${esc(m.t)}</b><span class="num">${est(m)}</span></a>`).join('')}</div>`;
    clearTimeout(tP); $$('.sis button', v).forEach(b => { const on = b.dataset.c === sel; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    acende();
  };
  const monta = () => {
    const pc = $('#pc', v); pl && pl.solta(); pc.innerHTML = ''; pc.classList.remove('com3d'); 
    pl = palco(pc, { base: imagens(pc, mq.matches ? { nomes: false, perto: true } : { nomes: false, vistas: ['f', 'c'] }), ...(baixo.matches ? { topo: 72, fundo: 58 } : {}) }); if (giro.herdeiro()) pc.dataset.vivo = ''; // de volta do módulo: a mesma peça segue daqui
  };
  $('.sis', v).onclick = e => { const b = e.target.closest('[data-c]'); if (!b || b.dataset.c === sel) return; sel = b.dataset.c; sessionStorage.setItem('corpus-cat', sel); paint(); if (mq.matches) scrollTo({ top: 0, behavior: 'auto' }); };
  // passar o ponteiro ou focar um módulo leva a peça até a região dele; atravessar a lista depressa não a move
  const tl = $('#tl', v); let tP = 0; const leva = (m, ms) => { clearTimeout(tP); if (ms) tP = setTimeout(() => acende(m), ms); else acende(m); }, passa = (e, ms) => { const a = e.target.closest?.('[data-m]'); a ? leva(M.mods.find(m => m.id === a.dataset.m), ms) : leva(null, 200); };
  if (matchMedia('(hover:hover)').matches) { tl.addEventListener('pointerover', e => passa(e, 60)); tl.addEventListener('pointerleave', () => leva(null, 200)); }
  tl.addEventListener('focusin', e => { if (e.target.matches?.('a:focus-visible')) passa(e, 0); }); tl.addEventListener('focusout', e => { if (!tl.contains(e.relatedTarget)) leva(null, 200); });
  const troca = () => { monta(); acende(); }; mq.addEventListener('change', troca); baixo.addEventListener('change', troca); monta(); paint();
  return () => { clearTimeout(tP); mq.removeEventListener('change', troca); baixo.removeEventListener('change', troca); pl.solta(); };
}

// ---------- tabelas geradas do banco ----------
async function expand(html) {
  if (!html || !html.includes('[[')) return html || '';
  const [mu, la, ne, st, man, lab, vi, a3, rg, en] = await Promise.all(['muscles', 'landmarks', 'neuro', 'structures'].map(n => load(`data/${n}.json`)).concat([load('atlas/manifest.json'), load('data/lab.json'), load('data/visceras.json'), load('data/acidentes3d.json').catch(() => ({ a: {} })), load('data/regioes.json').catch(() => ({ grupos: {}, r: [] })), load('data/encefalo.json').catch(() => null)]));
  const k3 = new Set(); Object.values(man.groups).forEach(g => g.meshes.forEach(m => k3.add(m.k)));
  const nameOf = k => (mu.m.find(m => m.id === k) || {}).n || (st.s[k] || {}).n || k;
  return html.replace(/\[\[(\w+):?([^\]]*)\]\]/g, (_, kind, arg) => {
    const [sub, rest = ''] = arg.split(/:(.*)/s);
    if (kind === 'tab' && sub === 'muscles') return rest.split(',').map(g => `<h4 style="font-family:var(--fu);margin:18px 0 4px">${esc(mu.grupos[g] || g)}</h4><div class="scroll"><table class="t stack mtab"><thead><tr><th>Músculo</th><th>Origem</th><th>Inserção</th><th>Inervação</th><th>Ação</th></tr></thead><tbody>${mu.m.filter(m => m.g === g).map(m => `<tr><td>${k3.has(m.id) ? `<a href="#atlas-${m.id}" title="Ver no Atlas 3D">${esc(m.n)}</a>` : esc(m.n)}${m.lat ? `<span class="rz">${esc(m.lat)}</span>` : ''}</td><td>${esc(m.o)}</td><td>${esc(m.i)}</td><td>${esc(m.nv)}<span class="rz">${esc(m.rz || '')}</span></td><td>${esc(m.a)}${m.cl ? `<div class="xs mut" style="margin-top:4px">${esc(m.cl)}</div>` : ''}${m.var ? `<div class="xs" style="margin-top:4px;color:var(--warn)">Variação: ${esc(m.var)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>`).join('');
    if (kind === 'tab' && sub === 'landmarks') { const regs = rest.split(','); return `<div class="scroll"><table class="t stack"><thead><tr><th>Acidente</th><th>Osso</th><th>Tipo</th><th>Conteúdo</th></tr></thead><tbody>${la.l.filter(l => regs.includes(l.reg)).map(l => `<tr><td>${a3.a[l.id] ? `<a href="#atlas-acid:${l.id}" title="Ver no Atlas 3D"><b>${esc(l.n)}</b></a>` : `<b>${esc(l.n)}</b>`}</td><td>${esc(l.osso)}</td><td><span class="tag ${l.t === 'passa' ? 'pr' : l.t === 'ref' ? '' : 'ac'}">${l.t === 'passa' ? 'O que passa' : l.t === 'ref' ? 'O que é' : 'O que se fixa'}</span></td><td>${esc(l.c)}${l.cl ? `<div class="xs mut" style="margin-top:4px">${esc(l.cl)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>`; }
    if (kind === 'tab' && sub === 'neuro') return `<div class="scroll"><table class="t stack"><thead><tr><th>Estrutura</th><th>Origem embriológica</th><th>O que controla / função</th><th>Clínica</th></tr></thead><tbody>${ne.p.filter(p => p.grp === rest).map(p => `<tr><td><b>${esc(p.n)}</b>${p.loc ? `<div class="xs mut">${esc(p.loc)}</div>` : ''}</td><td>${esc(p.e || '—')}</td><td>${esc(p.f || '')}</td><td class="sm">${esc(p.cl || '')}</td></tr>`).join('')}</tbody></table></div>`;
    if (kind === 'tab' && sub === 'nc') return `<div class="scroll"><table class="t stack"><thead><tr><th>Par</th><th>Tipo</th><th>Origem aparente</th><th>Saída do crânio</th><th>Função</th></tr></thead><tbody>${ne.nc.map(n => `<tr><td><b>${n.n} · ${esc(n.nome)}</b></td><td>${esc(n.tipo)}</td><td>${esc(n.orig)}</td><td>${esc(n.forame)}</td><td>${esc(n.f)}${n.cl ? `<div class="xs mut" style="margin-top:4px">${esc(n.cl)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
    if (kind === 'tab' && sub === 'plexo') { const p = ne.plexos.find(x => x.id === rest); return p ? `<h4 style="font-family:var(--fu);margin:14px 0 4px">${esc(p.n)} (${esc(p.rz)})</h4><div class="scroll"><table class="t stack"><thead><tr><th>Nervo</th><th>Raízes</th><th>Território</th></tr></thead><tbody>${p.ramos.map(r => `<tr><td><b>${esc(r[0])}</b></td><td class="nowrap">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>` : ''; }
    if (kind === 'tab' && sub === 'vesiculas') return `<div class="scroll"><table class="t stack"><thead><tr><th>Vesícula primária</th><th>Secundária</th><th>Derivados no adulto</th><th>Cavidade</th></tr></thead><tbody>${ne.vesiculas.flatMap(x => x.s.map((s, i) => `<tr><td>${i ? '' : `<b>${esc(x.p)}</b>`}</td><td><b>${esc(s.n)}</b></td><td>${esc(s.d)}</td><td>${esc(s.cav)}</td></tr>`)).join('')}</tbody></table></div>`;
    if (kind === 'tab' && sub === 'topo') return `<h4 style="font-family:var(--fu);margin:18px 0 4px">${esc(rg.grupos[rest] || rest)}</h4><div class="scroll"><table class="t stack"><thead><tr><th>Região</th><th>Limites</th><th>Conteúdo</th><th>Clínica</th></tr></thead><tbody>${rg.r.filter(x => x.g === rest).map(x => `<tr><td><b>${esc(x.n)}</b></td><td>${esc(x.lim)}</td><td>${esc(x.cont)}</td><td class="sm">${esc(x.cl || '')}</td></tr>`).join('')}</tbody></table></div>`;
    if (kind === 'tab' && sub === 'visc') { const L = vi.v.filter(x => x.g === rest); const cell = (...a) => a.filter(Boolean).join('<br>'); return `<h4 style="font-family:var(--fu);margin:18px 0 4px">${esc(vi.grupos[rest] || rest)}</h4><div class="scroll"><table class="t stack"><thead><tr><th>Estrutura</th><th>Localização e relações</th><th>Irrigação e drenagem</th><th>Inervação</th><th>Função e clínica</th></tr></thead><tbody>${L.map(x => `<tr><td>${x.k3 && k3.has(x.k3) ? `<a href="#atlas-${x.k3}"><b>${esc(x.n)}</b></a>` : `<b>${esc(x.n)}</b>`}</td><td>${cell(esc(x.loc || ''), x.rel ? `<span class="xs mut">${esc(x.rel)}</span>` : '')}</td><td>${cell(esc(x.irr || '—'), x.ven ? `<span class="xs mut">Veias: ${esc(x.ven)}</span>` : '', x.linf ? `<span class="xs mut">Linfa: ${esc(x.linf)}</span>` : '')}</td><td>${esc(x.inv || '—')}</td><td>${cell(esc(x.fun || ''), x.cl ? `<span class="xs mut">${esc(x.cl)}</span>` : '')}</td></tr>`).join('')}</tbody></table></div>`; }
    if (kind === 'cortes') return '<div class="cortesApp"></div>';
    if (kind === 'tab' && sub === 'giros' && en) {
      const lims = k => [...new Map(en.sulcos.filter(x => x.separa.includes(k)).map(x => [x.id, x])).values()].map(x => `<a href="#atlas-sulco:${x.id}">${esc(x.n.replace(/ \(.*\)/, ''))}</a>`).join(', ');
      return `<div class="scroll"><table class="t stack"><thead><tr><th>Giro</th><th>Lobo</th><th>Posição e limites</th><th>Áreas de Brodmann</th><th>Irrigação</th></tr></thead><tbody>${Object.entries(en.giros).map(([k, g]) => `<tr><td>${k3.has(k) ? `<a href="#atlas-${k}"><b>${esc(nameOf(k))}</b></a>` : `<b>${esc(nameOf(k))}</b>`}</td><td>${esc((en.lobos[g.lobo] || {}).n || '')}</td><td>${esc(g.d)}${lims(k) ? `<div class="xs mut" style="margin-top:4px">Sulcos: ${lims(k)}</div>` : ''}</td><td>${esc(g.ba || '—')}</td><td>${esc(g.irr || '')}${g.cl ? `<div class="xs mut" style="margin-top:4px">${esc(g.cl)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
    }
    if (kind === 'tab' && sub === 'sulcos' && en) {
      const S = [...new Map(en.sulcos.map(x => [x.id, x])).values()];
      return `<div class="scroll"><table class="t stack"><thead><tr><th>Sulco</th><th>Separa</th><th>Descrição e clínica</th></tr></thead><tbody>${S.map(x => { const f = en.fichas_sulcos[x.id] || {}; return `<tr><td><a href="#atlas-sulco:${x.id}"><b>${esc(x.n)}</b></a></td><td>${x.separa.map(k => esc(nameOf(k))).join('; ')}</td><td>${esc(f.d || '')}${f.cl ? `<div class="xs mut" style="margin-top:4px">${esc(f.cl)}</div>` : ''}</td></tr>`; }).join('')}</tbody></table></div><p class="xs mut" style="font-family:var(--fu)">Não traçados no modelo 3D: ${Object.entries(en.faltam).map(([k, t]) => `${esc(k.replace(/-/g, ' '))} (${esc(t)})`).join('; ')}.</p>`;
    }
    if (kind === 'encefalo' && en) return `<div class="enc"><h4>Encéfalo no Atlas</h4><div class="atl"><a class="chip" href="#atlas-encefalo">Encéfalo inteiro</a>${en.cortes.map(c => `<a class="chip" href="#atlas-corte:${c.id}">${esc(c.n)}</a>`).join('')}</div></div>`;
    if (kind === 'atlas') return `<p class="sm mut" style="font-family:var(--fu)">Abrir no Atlas:</p><div class="atl">${arg.split(',').filter(k => k3.has(k)).map(k => `<a class="chip" href="#atlas-${k}">${esc(nameOf(k))}</a>`).join('')}</div>`;
    return '';
  });
}

// baralho que corresponde ao módulo, para o botão Praticar
const DECK = { 'musculos-ms': 'ms-mus', 'musculos-mi': 'mi-mus', 'musculos-tronco': 'tr-mus', 'musculos-cabeca': 'cp-mus', 'ossos-ms': 'acid-ms', 'ossos-mi': 'acid-mi', 'coluna-torax': 'acid-tr', cranio: 'acid-cr', 'tronco-cerebelo': 'tronco', 'diencefalo-telencefalo': 'neurofn', snp: 'nervos', 'nervos-mi': 'nervos', 'sn-organizacao': 'embrio', medula: 'neurofn' };
const CATD = { cardiovascular: 'cardio', respiratorio: 'resp', digestorio: 'diges', endocrino: 'endo', linfatico: 'linf', sentidos: 'sent', topografica: 'topo', urinario: 'pecas', 'genital-masc': 'pecas', 'genital-fem': 'pecas' };
const deck = m => DECK[m.id] || CATD[m.cat] || '';
// próximo passo: o módulo seguinte na ordem do catálogo que ainda não foi lido (se já leu tudo, o seguinte)
function seguinte(M, m) {
  const L = M.cats.flatMap(c => M.mods.filter(x => x.cat === c.id)), i = L.indexOf(m), R = [...L.slice(i + 1), ...L.slice(0, i)];
  return R.find(x => ((S.st.theory[x.id] || {}).p || 0) < 90) || R[0];
}
// estilos dos resumos: lidos uma vez e reaproveitados, para o texto já nascer formatado
const folhas = {};
const folha = u => folhas[u] ||= loadText(u).then(t => { const f = new CSSStyleSheet(); f.replaceSync(t); return f; });
const CSSR = ['css/gu_base.css', 'data/gu/gu.css', 'data/teoria/teoria.css'];
async function vestir(sr) { try { sr.adoptedStyleSheets = await Promise.all(CSSR.map(folha)); } catch { sr.innerHTML = CSSR.map(u => `<link rel="stylesheet" href="${u}">`).join(''); } }
// no celular cada linha da tabela vira um bloco com o nome da coluna
function empilha(t, minimo) {
  const hs = [...t.querySelectorAll('thead th')].map(th => th.textContent.trim()); if (!hs.length) return false;
  if (hs.length > minimo) t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { if (i && hs[i]) td.dataset.l = hs[i]; })); return true;
}

// altura de cada seção já medida neste aparelho: ao reabrir no meio do resumo, o que ficou para trás ocupa o lugar certo sem ser montado de uma vez
const ALT = 'corpus-alturas', alturas = () => { try { return JSON.parse(localStorage.getItem(ALT)) || {}; } catch { return {}; } };

let IDA = null; // de onde se foi ao Atlas nesta visita: o Voltar cai no mesmo ponto, mesmo no começo ou no fim do resumo, que não ficam guardados no progresso

async function reader(v, m, M) {
  const cat = M.cats.find(c => c.id === m.cat);
  setLast('teoria-' + m.id, m.t, `${cat.n} · ${m.aula}`);
  log('theory', { title: m.t, id: m.id });
  const url = m.html || m.doc, sr = url ? document.createElement('div').attachShadow({ mode: 'open' }) : null;
  // o palco da peça: ao lado (computador) ou na abertura (celular)
  const pecas = PECAS[m.id], larga = matchMedia('(min-width:1001px)'), cel = matchMedia('(max-width:759px)'); let pl = null, plOnde = null, posta = null, rolando = false, sai = false;
  // sem 3D e sem imagem desta peça, o módulo abre direto no título
  const abre = `<header class="abre${m.t.length > 45 ? ' longo' : ''}">${pecas && pecas._ && (pecas._.q || !calmo.matches && giro.capaz()) ? '<div class="abre-p" id="ap" data-peca></div>' : ''}<h1>${esc(m.t)}</h1><p class="mut">${esc(m.aula || cat.n)}<span class="num" id="anda"></span></p></header>`, lado = pecas ? '<aside class="faixa" id="lado" data-peca="faixa" aria-label="Peça desta seção"></aside>' : '';
  const para = () => pl && pl.pausa(!!ESP || rolando || sai && larga.matches); // 'sai' só vale para a peça ao lado do texto
  const armaPeca = () => {
    const onde = larga.matches ? $('#lado', v) : cel.matches ? $('#ap', v) : null; if (plOnde === onde) return;
    pl && pl.solta(); if (plOnde) { plOnde.innerHTML = ''; plOnde.classList.remove('com3d'); } plOnde = onde; pl = posta = null; if (!onde) return;
    const modelos = [...new Set(Object.values(pecas).filter(Boolean).map(c => c.c ? c.c[0] : c.m ? 'm' : c.o ? 'o' : '').filter(Boolean))]; // os que este módulo ainda vai usar
    pl = palco(onde, { base: imagens(onde, larga.matches ? {} : { nomes: false, perto: true }), proximos: modelos, ritmo: 4, fixo: true, ...(larga.matches ? {} : { nomes: false, topo: 14, fundo: 14 }) }); para();
  };
  // vindo do índice com a peça girando, ela continua aqui sem esperar o texto
  if (pecas && pecas._ && !calmo.matches && giro.herdeiro()) {
    v.innerHTML = `${GESSO}<div class="barl"></div><div class="reader peca3"><nav class="toc"></nav><article class="doc">${abre}</article>${lado}</div>`; armaPeca();
    if (pl && pl.quente(pecas._)) { posta = { c: pecas._, tres: true }; plOnde.dataset.vivo = ''; pl.mostra(pecas._); }
  }
  let corpo = ''; if (url) try { [corpo] = await Promise.all([loadText(url), vestir(sr)]); } catch (e) { pl && pl.solta(); throw e; }
  if (!v.isConnected) { pl && pl.solta(); return null; } // a pessoa saiu antes de o texto chegar: nada aqui pode mexer na tela nova
  // o texto aparece na hora; tabelas, fotos e questões entram depois, abaixo dele
  const partes = [], questoes = '<div class="fixq" id="fixq"><div class="mut sm">Carregando questões…</div></div>';
  if (m.html) partes.push(['imagens', 'Fotos das peças', async () => { const lab = await load('data/lab.json'); return `<div class="gallery">${lab.pecas.filter(p => (m.lab || []).includes(p.r)).map(p => `<a href="#laboratorio-${p.id}" title="${esc(p.t)}"><img loading="lazy" src="${esc(p.img)}" alt="${esc(p.t)}"></a>`).join('')}</div>`; }], ['fix', 'Questões de prova']);
  else {
    // com resumo completo, os campos de texto do módulo saem e ficam só as tabelas deles
    const fica = new Set(['tabelas', 'imagens', 'fix']), dirs = m.doc ? SECS.filter(([k]) => m[k] && !fica.has(k) && k !== 'resumo').flatMap(([k]) => String(m[k]).match(/\[\[[^\]]+\]\]/g) || []).join('\n') : '';
    for (const [k, t] of SECS) if (m.doc ? fica.has(k) && (m[k] || (k === 'tabelas' && dirs)) : m[k]) partes.push([k, String(m[k]).includes('[[cortes]]') || (k === 'tabelas' && dirs.includes('[[cortes]]')) ? 'Cortes para explorar' : t, k === 'fix' ? null : k === 'resumo' ? () => `<ul class="resumo">${m.resumo.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : async () => `<div class="${k === 'intro' ? 'lede' : 'prose'}">${await expand((k === 'tabelas' && dirs ? dirs + '\n' : '') + (m[k] || ''))}</div>`]);
  }
  // leitura de hoje do guia de estudos: onde começa e até onde vai (de e ate em % do resumo). Sem guia, ou em outro módulo, nada muda
  const parte = (guia() && hoje()?.itens.find(x => x.tipo === 'ler' && x.mods[0] === m.id) || guia() && adiantada(m.id)) || null, sobe = parte ? voltaGuia() : '#teoria';
  const prox = seguinte(M, m), lido = () => ((S.st.theory[m.id] || {}).p || 0) >= 90;
  v.innerHTML = `${pecas ? GESSO : ''}<div class="barl"><a class="volta" href="${sobe}">${ic('arrowl')}Voltar</a><button class="cme" hidden>Ir ao começo</button><button id="tocfab" aria-haspopup="dialog"><span>Seções</span>${ic('chev')}</button></div><div class="reader${pecas ? ' peca3' : ''}"><nav class="toc" id="toc" aria-label="Seções"></nav><article class="doc" id="doc">${abre}${url ? '<section id="s-doc"></section>' : ''}${partes.map(([k, t, f]) => `<section id="s-${k}"><h2>${esc(t)}</h2>${f ? '<div data-pt></div>' : questoes}</section>`).join('')}
    <footer class="fim"><a class="btn p" href="#flashcards${deck(m) ? '-' + deck(m) : ''}">Praticar</a><button class="btn g" id="done"></button><button class="btn g" id="askai" data-ai>Perguntar ao assistente</button>${parte ? '<div class="gfim" id="gfim"></div>' : prox ? `<a class="lin" href="#teoria-${prox.id}"><span>A seguir</span><b>${esc(prox.t)}</b><span class="num">${prox.min} min</span></a>` : ''}</footer></article>${lado}</div>`;
  if (plOnde) { $('#' + plOnde.id, v).replaceWith(plOnde); $('.abre', v).classList.add('ja'); } // a peça que já girava volta para o lugar dela
  let adiadas = [], medidas = false, chaveAlt = () => ''; const secs = [];
  if (url) {
    // resumo num shadow DOM com o próprio CSS, para as classes dele (.sec, .toc, .chip, .tag...) não se misturarem com as do app
    const gh = sr.host; gh.className = 'gushadow'; const res = document.createElement('div'); res.className = 'res'; res.lang = 'pt-BR'; res.innerHTML = corpo;
    // a capa do resumo: fontes vão para o fim, e somem o modo de usar e o sumário (já existe a lista de seções)
    const cp = res.querySelector('.cover'), fo = cp && cp.querySelector('.meta');
    if (cp) cp.querySelectorAll('.box.key').forEach(b => { const t = b.querySelector('.tag'); if (t && /^como usar/i.test(t.textContent.trim())) b.remove(); });
    res.querySelectorAll('section').forEach(x => { const h = x.querySelector('h2'); if (h && /^sum[áa]rio$/i.test(h.textContent.trim())) x.remove(); });
    if (fo) { const d = document.createElement('details'); d.className = 'fontes'; d.innerHTML = '<summary>Fontes deste resumo</summary>'; d.append(fo); res.append(d); }
    res.querySelectorAll('table').forEach(t => { if (!t.querySelector('[rowspan],[colspan]') && empilha(t, 2)) t.classList.add('stack'); if (t.parentElement.classList.contains('tblwrap')) return; const w = document.createElement('div'); w.className = 'tblwrap'; t.before(w); w.append(t); });
    res.querySelectorAll('figure.fig > svg').forEach(g => { const w = document.createElement('div'); w.className = g.viewBox.baseVal.width < 500 ? 'sx es' : 'sx'; g.before(w); w.append(g); }); // es: esquema em pé, desenhado para meia coluna
    // tocar na figura abre em tela cheia
    res.querySelectorAll('figure img,figure .sx').forEach(x => { x.classList.add('amp'); x.tabIndex = 0; x.setAttribute('role', 'button'); x.setAttribute('aria-label', 'Ampliar figura: ' + (x.alt || x.firstElementChild?.getAttribute('aria-label') || '').slice(0, 160)); });
    // a figura já ocupa o lugar dela antes de carregar, e nenhuma passa de 620 px de altura
    res.querySelectorAll('figure img[height]').forEach(i => { i.style.maxWidth = `min(100%,${Math.round((i.closest('.sm') ? 420 : 620) * i.getAttribute('width') / i.getAttribute('height'))}px)`; });
    const abre = x => amplia(x.matches('img') ? x : x.firstElementChild, x.closest('figure').querySelector('figcaption')?.innerHTML);
    res.onclick = e => {
      const x = e.target.closest('.amp'), a = e.target.closest('a[href^="#"]'); if (x) return abre(x); if (!a) return;
      // ligação para um ponto do próprio resumo: rola até lá, sem trocar de tela
      const k = a.getAttribute('href').slice(1), al = k && res.querySelector('#' + CSS.escape(k)); if (al) { e.preventDefault(); solta(); scrollTo({ top: al.getBoundingClientRect().top + scrollY - folga(), behavior: sm() }); } else if (k === 'teoria-' + m.id) { e.preventDefault(); scrollTo({ top: 0, behavior: sm() }); }
    };
    res.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.amp')) { e.preventDefault(); abre(e.target); } };
    // o que está longe do começo só é medido depois que o texto já está na tela
    adiadas = [...res.querySelectorAll('section')].slice(2); adiadas.forEach(x => x.classList.add('adia')); secs.push(...adiadas);
    sr.append(res); $('#s-doc', v).append(gh);
    chaveAlt = () => [corpo.length, res.clientWidth, getComputedStyle(res).fontSize].join(); const a = alturas()[m.id]; if (a && a.h.length === secs.length && a.k === chaveAlt()) { medidas = true; secs.forEach((x, i) => { x.style.containIntrinsicSize = `auto ${a.h[i]}px`; }); }
  }
  const doc = $('#doc', v), toc = $('#toc', v), sm = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', folga = () => innerWidth > 1000 ? 40 : 76;
  const solta = (ate = adiadas.length) => { for (const x of adiadas.splice(0, ate)) x.classList.remove('adia'); };
  // sumário: as seções do próprio resumo e, depois, tabelas, imagens e questões
  const itens = [];
  if (url) sr.querySelectorAll('section h2').forEach(h => { const c = h.cloneNode(true); c.querySelectorAll('.num').forEach(x => x.remove()); const T = c.textContent.trim(), t = T.split(/:| · /)[0]; h.dataset.t = T; if (t) itens.push([h.closest('section'), t, true, T]); });
  itens.forEach(x => { if (itens.some(y => y !== x && y[1] === x[1])) x[4] = 1; }); itens.forEach(x => { if (x[4]) x[1] = x[3]; }); // duas seções do mesmo tema (Fígado: …, Fígado: …): o nome inteiro as distingue
  $$('#doc>section', v).forEach(x => { if (x.id !== 's-doc') itens.push([x, x.querySelector('h2').textContent.trim(), false]); });
  const lst = on => itens.map(([, t], i) => `<button data-i="${i}"${i === on ? ' class="on" aria-current="true"' : ''}>${esc(t)}</button>`).join('');
  toc.innerHTML = `<a class="volta" href="${sobe}">${ic('arrowl')}Voltar</a><b>${esc(m.t)}</b><button class="cme" hidden>Ir ao começo</button>${lst()}<button class="grf" hidden>Grifos <span class="num"></span></button>`;
  const topoDe = i => itens[i][0].getBoundingClientRect().top + scrollY;
  // tabelas, fotos e cortes, na ordem da página
  // grifos do estudante (js/grifo.js): os do resumo já entram pintados, os das tabelas quando elas chegam
  const pintaG = () => { const n = gf.quantos(), b = $('.toc .grf', v); if (b) { b.hidden = !n; b.lastElementChild.textContent = n; } };
  const gf = grifador({ m, sr, doc, secs: () => itens.filter(x => x[0].id !== 's-fix').map(x => [x[0], x[2] ? x[3] : '#' + x[0].id]), mudou: () => pintaG(), vai: k => { solta(); requestAnimationFrame(() => scrollTo({ top: k.getBoundingClientRect().top + scrollY - innerHeight * .35, behavior: sm() })); } });
  gf.pinta(); pintaG(); $('.toc .grf', v).onclick = () => gf.lista(); const sincG = () => { gf.acerta(); pintaG(); }; addEventListener('corpus-sync', sincG);
  const cheio = (async () => {
    for (const [k, , f] of partes) {
      if (!f) continue; const el = $(`#s-${k}>[data-pt]`, v); if (!el) return; let h; try { h = await f(); } catch (e) { console.warn(e); h = '<p class="mut">Esta parte não carregou. Abra o módulo de novo com internet.</p>'; }
      el.outerHTML = h; const s = $('#s-' + k, v); if (!s) return;
      $$('table.stack', s).forEach(t => empilha(t, 2)); await Promise.all($$('.cortesApp', s).map(el => import('./cortes.js').then(x => x.mount(el)))).catch(e => console.warn(e)); if (doc.isConnected) gf.pinta([[s, '#' + s.id]]);
    }
  })();
  const vai = async i => {
    solta(); if (!itens[i][2]) await cheio; if (!v.isConnected) return;
    const y = Math.max(0, topoDe(i) - folga()); scrollTo({ top: y, behavior: Math.abs(y - scrollY) > 4000 ? 'auto' : sm() });
  };
  toc.onclick = e => { const b = e.target.closest('[data-i]'); if (b) vai(+b.dataset.i); };
  let atual = -1;
  $('#tocfab', v).onclick = () => { const mm = modal(`<div class="row"><h2 style="flex:1">Seções</h2><button class="btn g" data-close>Fechar</button></div><nav class="tocsheet">${gf.quantos() ? `<button class="grf">Grifos <span class="num">${gf.quantos()}</span></button>` : ''}${lst(atual)}</nav>`); const bg = mm.el.querySelector('.grf'); if (bg) bg.onclick = () => { mm.close(); gf.lista(); }; mm.el.querySelector('.on')?.scrollIntoView({ block: 'center' }); mm.el.querySelector('.tocsheet').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { mm.close(); vai(+b.dataset.i); } }; };
  // o fim da parte de hoje: um traço no próprio texto, com o passo seguinte. Fica em shadow DOM para não entrar no texto dos grifos nem da busca
  let marco = null, ateOnde = '', salto = false;
  const pintaPasso = () => {
    if (!parte) return; leuAdiantada(m.id); const p = aSeguir(parte.id, !lido()), f = $('#gfim', v); if (f) f.innerHTML = p.t + `<div class="row">${p.b}</div>`;
    if (marco) marco.shadowRoot.innerHTML = `<style>:host{display:block;margin:36px 0;padding:18px 0 22px;border-top:2px solid var(--dot);border-bottom:1px solid var(--line);font:450 .9375rem/1.5 var(--fu);color:var(--mut)}p{margin:0}b{display:block;margin-top:14px;color:var(--ink);font-weight:600;font-size:1.0625rem}div{display:flex;flex-wrap:wrap;gap:6px 24px;margin-top:6px}a{color:var(--ink);font-weight:600;text-decoration:underline;text-decoration-color:var(--dot);text-underline-offset:4px;padding:10px 0}@media print{:host{display:none}}</style><p>Por hoje, a leitura vai até aqui.</p>${p.t}<div>${p.b}</div>`;
  };
  // leitura curta: a porcentagem do plano foi medida no celular; em outra largura vale onde o título está de fato
  const largo0 = parte ? parte.ate - parte.de : 0; let passo = 1;
  const mira = () => {
    if (!parte || !parte.leve) return; const D = doc.getBoundingClientRect(), T = [...(sr ? sr.querySelectorAll('h1,h2,h3') : []), ...$$('#doc>section:not(#s-doc) h2', v)].filter(x => x.offsetHeight), i = T.findIndex(x => /revis[aã]o final|resumo final|pontos que mais caem|mapa-mestre/i.test(x.textContent)); if (i < 0) return;
    const f = T.slice(i + 1).find(x => /quest(ão|ões)|respostas|gabarito/i.test(x.textContent)), y = x => 100 * (x.getBoundingClientRect().top - D.top) / D.height; parte.de = y(T[i]); parte.ate = f ? y(f) : 100; passo = Math.max(1, Math.min(3, largo0 / Math.max(1, parte.ate - parte.de)));
  };
  const vaiDe = () => { mira(); const D = doc.getBoundingClientRect(); scrollTo({ top: D.top + scrollY + parte.de / 100 * D.height - (parte.leve ? folga() : innerHeight), behavior: 'auto' }); if (parte.leve) { pAnt = Math.round(100 * (innerHeight - doc.getBoundingClientRect().top) / D.height); r0 = parte.de; c0 = (S.st.theory[m.id] || { p: 0 }).p; so = true; } }; // na leitura curta a revisão final abre no alto da tela, e só ela conta
  const poeMarco = () => {
    if (!parte || parte.ok || parte.ate >= 96 || marco || !doc.isConnected) return; mira(); const D = doc.getBoundingClientRect(), pct = y => 100 * (y - D.top) / D.height;
    const B = [...(sr ? sr.querySelectorAll('section>*') : []), ...$$('#doc>section:not(#s-doc)>*', v)].filter(e => e.offsetHeight && !/^(STYLE|LINK)$/.test(e.tagName)); let e = null, k = 1e9;
    for (const x of B) { const y = pct(x.getBoundingClientRect().bottom), d = y < parte.ate - 4 ? 1e6 + parte.ate - y : Math.abs(y - parte.ate); if (d < k && !/^H\d$/.test(x.tagName)) { k = d; e = x; } } // entre dois blocos, nunca no meio de um, nem entre o título e o texto dele
    if (!e || e === B[B.length - 1]) return; marco = document.createElement('div'); marco.attachShadow({ mode: 'open' }); e.after(marco);
    const s = e.closest('section'), i = itens.find(x => x[0] === s); ateOnde = i ? i[1] : ''; pintaFim();
  };
  const pintaFim = () => { const b = $('#done', v); b.textContent = lido() ? 'Lido' : 'Marcar como lido'; b.disabled = lido(); const q = Math.min(100, (S.st.theory[m.id] || {}).p || 0); $('#anda', v).textContent = q >= 90 ? 'Lido' : parte && parte.leve && !parte.ok ? `Hoje, ${parte.min} min, só a revisão final` : ateOnde ? `${q ? q + '% lido. ' : ''}Hoje, ${parte.min} min, até ${ateOnde}` : q ? q + '% lido' : m.min + ' min'; pintaPasso(); };
  pintaFim(); $('#done', v).onclick = () => { S.st.theory[m.id] = { p: 100, t: Date.now() }; save(); toast('Módulo marcado como lido'); pintaFim(); };
  $('#askai', v).onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Faça uma revisão objetiva do tema "${m.t}" para a prova de anatomia, destacando o que mais cai.`); };

  // ---------- a peça que acompanha a leitura ----------
  // No computador ela fica ao lado e muda com a seção; no celular abre o módulo; no iPad em pé não há lugar, e nada é baixado.
  // A leitura vem primeiro: nenhum quadro enquanto a página rola, e a troca só depois que a rolagem assenta. O 3D é baixado com o resumo já todo medido, a não ser que venha pronto do índice.
  let tPeca = 0, tRola = 0, montado = false;
  const pecaDe = i => i < 0 ? pecas._ || null : itens[i] && itens[i][2] ? pecaDaSecao(m.id, itens[i][0].querySelector('h2').dataset.t) : null;
  const poePeca = () => {
    if (!pecas || foi || ESP || !doc.isConnected) return; armaPeca(); if (!plOnde || plOnde.getBoundingClientRect().bottom <= 0) return;
    const c = larga.matches ? pecaDe(atual) : pecas._ || null, tres = !calmo.matches && (montado || !!c && pl.quente(c)); if (posta && posta.c === c && (posta.tres || !tres)) return; posta = { c, tres }; pl.mostra(c, tres);
  };
  const acompanha = () => { if (rolando) return; clearTimeout(tPeca); tPeca = setTimeout(poePeca, 60); };
  const rolou = () => { if (!rolando) { rolando = true; clearTimeout(tPeca); para(); } clearTimeout(tRola); tRola = setTimeout(() => { rolando = false; para(); poePeca(); marca(); }, 180); };
  // girar o aparelho ou mudar a janela de largura refaz as linhas: o trecho que estava no alto da tela continua lá
  let ancora = null, largura = innerWidth; const marca = () => { if (foi || !doc.isConnected || scrollY < 40) { ancora = null; return; } const r = doc.getBoundingClientRect(), x = r.left + r.width / 3, y = folga() + 10; let e = document.elementFromPoint(x, y); if (e?.shadowRoot) e = e.shadowRoot.elementFromPoint(x, y); e = e?.closest('p,li,tr,h2,h3,h4,figure,.box'); if (!e) { ancora = null; return; } const b = e.getBoundingClientRect(); ancora = { e, f: (y - b.top) / b.height }; };
  const vira = () => { if (innerWidth === largura) return; largura = innerWidth; const a = ancora; if (!a || foi) return; requestAnimationFrame(() => { if (foi || !a.e.isConnected) return; const b = a.e.getBoundingClientRect(); scrollTo({ top: scrollY + b.top + a.f * b.height - folga() - 10, behavior: 'auto' }); ancora = a; }); };
  larga.addEventListener('change', acompanha); cel.addEventListener('change', acompanha);
  // esquema ou tabela larga passando ao lado da peça: ela dá lugar a eles, e enquanto houver algum na tela o toque é deles
  const vigia = (classe, margem, ao) => { const L = new Set(), o = new IntersectionObserver(E => { E.forEach(e => e.isIntersecting ? L.add(e.target) : L.delete(e.target)); $('#lado', v)?.classList.toggle(classe, L.size > 0); ao && ao(L.size > 0); }, { rootMargin: margem }); return o; };
  const olha = [vigia('sai', '-12% 0px -14%', x => { sai = x; para(); }), vigia('cede', '0px')];
  if (pecas && sr) new Set([...sr.querySelectorAll('figure.fig .sx:not(.es)')].map(x => x.closest('figure.fig'))).forEach(f => olha.forEach(o => o.observe(f))); // sem :has(), que o iOS 15.0 a 15.3 recusa com erro
  const tabs = $('#s-tabelas', v); if (pecas && tabs) olha.forEach(o => o.observe(tabs));

  // links do Atlas no texto abrem a peça por cima da leitura
  const espiando = on => { if (on) { pl && pl.pausa(true); return; } posta = null; if (doc.isConnected && !foi) { para(); acompanha(); } };
  doc.addEventListener('click', e => {
    const a = e.composedPath().find(x => x.matches && x.matches('a[href^="#atlas-"]')); if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || a.closest('.abre-p,.g3')) return;
    const k = decodeURIComponent(a.getAttribute('href').slice(7)); if (/^(corte|sulco|tronco):|^encefalo$/.test(k)) return; e.preventDefault(); const vai = () => { if (doc.isConnected) segueLink('#atlas-' + k); }; espia(a, k, espiando).then(ok => { if (!ok) vai(); else if (!e.detail && ESP) ESP.el.querySelector('button').focus({ preventScroll: true }); /* aberta pelo teclado: o foco entra nela */ }, vai);
  });

  // ---------- progresso e ponto de parada ----------
  // theory[id] = { p: % lida, t: quando, s: ponto de parada (opcional) = seção + fração dela, que vale em qualquer largura de tela }
  const fimDe = i => i + 1 < itens.length ? topoDe(i + 1) : doc.getBoundingClientRect().bottom + scrollY;
  const ponto = () => { const y = scrollY + folga() + 1; let i = -1; itens.forEach((_, k) => { if (topoDe(k) <= y) i = k; }); if (i < 0) return -1 + Math.min(.999, y / topoDe(0)); const a = topoDe(i); return i + Math.min(.999, (y - a) / Math.max(1, fimDe(i) - a)); };
  const irAo = s => { const i = Math.floor(s), a = i < 0 ? 0 : topoDe(i); scrollTo({ top: a + (s - i) * ((i < 0 ? topoDe(0) : fimDe(i)) - a) - folga(), behavior: 'auto' }); };
  let pronto = false, mexeu = false, tGuarda = 0, quadro = 0, parada, foi = false; // parada: último ponto visto (undefined = começo ou fim)
  const guarda = () => {
    clearTimeout(tGuarda); if (!mexeu || !pronto) return; mexeu = false;
    const c = S.st.theory[m.id] || { p: 0 }, s = parada;
    if (c.s === s || (!c.p && s === undefined)) return; const { s: _, ...r } = c; S.st.theory[m.id] = s === undefined ? { ...r, t: Date.now() } : { ...r, s, t: Date.now() }; save();
  };
  let pAnt = NaN, r0 = 0, c0 = 0, so = false; // salto (sumário, tecla End): o que foi pulado não conta como lido; dali em diante conta só o que passar pela tela
  const mede = () => {
    quadro = 0; if (foi || !doc.isConnected) return; const r = doc.getBoundingClientRect(), p = Math.max(0, Math.min(100, Math.round(100 * (innerHeight - r.top) / r.height)));
    const c = S.st.theory[m.id] || { p: 0 };
    if (pronto) parada = scrollY + innerHeight > document.documentElement.scrollHeight - innerHeight * .6 || scrollY < innerHeight * .8 ? undefined : +ponto().toFixed(3);
    if (!(Math.abs(p - pAnt) <= 12)) { r0 = p; c0 = c.p; so = false; } pAnt = p; const q = !so && r0 <= c.p + 12 ? p : c0 + Math.round((p - r0) * (so ? passo : 1));
    if (pronto && q > c.p + 4) { S.st.theory[m.id] = { ...c, p: q >= 96 ? 100 : q, t: Date.now() }; save(); pintaFim(); }
    let on = -1; itens.forEach(([el], i) => { if (el.getBoundingClientRect().top < 160) on = i; }); if (pronto && scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 4) on = itens.length - 1;
    if (!cme.hidden && (scrollY < innerHeight || Math.abs(scrollY - de) > innerHeight * 3)) mostraCme(false);
    if (on === atual) return; atual = on; acompanha(); $('#tocfab span', v).textContent = on < 0 ? 'Seções' : itens[on][1];
    $$('[data-i]', toc).forEach((b, i) => { b.classList.toggle('on', i === on); i === on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); if (i === on) { const a = b.offsetTop; if (a < toc.scrollTop || a + b.offsetHeight > toc.scrollTop + toc.clientHeight) toc.scrollTop = a - toc.clientHeight / 2; } });
  };
  const rola = () => { mexeu = true; quadro ||= requestAnimationFrame(mede); clearTimeout(tGuarda); tGuarda = setTimeout(guarda, 2000); };
  // ao reabrir um módulo começado, volta ao ponto; "Ir ao começo" fica à mão enquanto se está perto dele
  const cme = $('.cme', v); let de = 0; const mostraCme = x => { $$('.cme', v).forEach(b => b.hidden = !x); v.querySelector('.barl').classList.toggle('volt', x); };
  $$('.cme', v).forEach(b => b.onclick = () => { mostraCme(false); scrollTo({ top: 0, behavior: 'auto' }); });
  const volta = () => {
    const ida = IDA && IDA.id === m.id && Date.now() - IDA.t < 36e5 ? IDA : null; IDA = null; const c = ida ? { p: 0, ...S.st.theory[m.id], s: ida.s } : S.st.theory[m.id] || (parte ? { p: 0 } : null); if (!c) return; const alt = innerHeight, dH = () => doc.getBoundingClientRect().height;
    if (c.s !== undefined) { const i = Math.floor(c.s); if (i >= itens.length) return; const k = i < 0 ? 0 : adiadas.indexOf(itens[i][0]) + 2; if (i >= 0 && !(medidas && itens[i][2])) solta(itens[i][2] ? k : undefined); irAo(c.s); if (i >= 0 && !itens[i][2]) cheio.then(() => { if (doc.isConnected && !tocou) irAo(c.s); }); }
    else if (c.p > 8 && c.p < 90) { solta(); scrollTo(0, doc.getBoundingClientRect().top + scrollY + c.p / 100 * dH() - alt); } // progresso antigo: só a porcentagem
    mira(); const aqui = 100 * (alt - doc.getBoundingClientRect().top) / dH(); if (parte && !parte.ok && !ida && parte.de > 8 && (parte.leve ? aqui < parte.de + 1 || aqui > parte.ate : aqui < parte.de - 6)) { solta(); salto = true; vaiDe(); } // parou antes do ponto em que a parte de hoje começa
    if (scrollY < alt * .5) return; de = scrollY; mostraCme(true); const y = scrollY; document.fonts?.ready.then(() => { if (doc.isConnected && !tocou && !salto && c.s !== undefined && Math.abs(scrollY - y) < 3) { irAo(c.s); de = scrollY; } });
  };
  // veio da busca global atrás de um nome (ou '#corte'): abre onde ele aparece, primeiro em título, depois em negrito, depois no texto
  const vaiAoTermo = () => {
    const x = sessionStorage.getItem('corpus-achar'); sessionStorage.removeItem('corpus-achar'); if (!x) return false;
    const leva = e => { const f = () => { const b = e.getBoundingClientRect(); scrollTo({ top: Math.max(0, b.top + scrollY - Math.max(folga() + 12, innerHeight * .28)), behavior: 'auto' }); }; f(); document.fonts?.ready.then(() => { if (doc.isConnected && !tocou) f(); }); };
    if (x[0] === '#') { cheio.then(() => { const b = doc.isConnected && !tocou && $(`[data-c="${x.slice(1)}"]`, doc); if (b) { solta(); b.click(); leva(b.closest('.cortes')); } }); return true; }
    const so = x[0] === '=', { e } = acha(sr || doc, so ? x.slice(1) : x, so); // a explicação antes das questões do fim; com '=', sem explicação abre do começo
    if (!e) return false;
    solta(); leva(e); e.animate?.([{ background: 'color-mix(in srgb,var(--dot) 34%,transparent)' }, { background: 'transparent' }], { duration: 2600, easing: 'ease-out' }); return true;
  };
  // ao sair, guarda antes que o navegador mude a rolagem (fechar uma figura ampliada não conta como sair)
  const saindo = () => { if (decodeURIComponent(location.hash) !== '#teoria-' + m.id) { lembra(); guarda(); foi = true; } };
  const lembra = () => { if (!foi && doc.isConnected && /^#atlas(-|$)/.test(location.hash)) IDA = { id: m.id, s: ponto(), t: Date.now() }; };
  let tocou = false; const toque = () => { tocou = true; };
  const escondeu = () => { if (document.hidden) guarda(); };
  // impressão: tudo medido e todas as figuras carregadas
  const imprime = () => { solta(); [...$$('img', v), ...(sr ? sr.querySelectorAll('img') : [])].forEach(i => i.loading = 'eager'); };
  addEventListener('scroll', rola, { passive: true }); addEventListener('beforeprint', imprime); document.addEventListener('visibilitychange', escondeu); addEventListener('popstate', saindo); for (const t of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(t, toque, { passive: true });
  addEventListener('scroll', rolou, { passive: true }); addEventListener('resize', vira); vaiAoTermo() || volta(); requestAnimationFrame(() => setTimeout(() => { mede(); acompanha(); }));
  (async () => { await new Promise(ok => setTimeout(ok, 450)); const vez = fatias(8); while (adiadas.length && doc.isConnected) { const x = adiadas[0]; solta(1); x.getBoundingClientRect(); await vez(); } montado = true; acompanha(); await cheio; if (salto && !tocou && doc.isConnected) { vaiDe(); de = scrollY; } /* com as tabelas no lugar, a porcentagem é a definitiva */ poeMarco(); pronto = true; rola(); await document.fonts?.ready; if (doc.isConnected && secs.length && !adiadas.length) { const A = alturas(), h = secs.map(x => +x.getBoundingClientRect().height.toFixed(1)); A[m.id] = { k: chaveAlt(), h }; try { localStorage.setItem(ALT, JSON.stringify(A)); } catch { } } })();

  // ---------- questões ----------
  (async () => {
    const box = $('#fixq', v); if (!box) return; const pega = () => m.html ? guFixation(cat.id, 6) : fixation(m.fix, 4); let qs = await pega(), ans = {};
    const paint = () => {
      box.innerHTML = qs.length ? qs.map((q, i) => `<div class="qf" data-q="${i}">${qHTML(q, ans[i], ans[i] !== undefined && (q.tipo !== 'assoc' || ans[i].every(x => x)))}</div>`).join('') + `<button class="btn" id="moreq">Outras questões</button>` : '<div class="mut">Sem questões para este módulo.</div>';
      $$('[data-q]', box).forEach(el => { const i = +el.dataset.q, q = qs[i]; if (ans[i] !== undefined && q.tipo !== 'assoc') return; bindQ(el, q, () => ans[i], a => { ans[i] = a; if (q.tipo !== 'assoc' || a.every(x => x)) log('fix', { ok: isRight(q, a), name: q.q.slice(0, 60) }); paint(); }); });
      const mb = $('#moreq', box); if (mb) mb.onclick = async () => { qs = await pega(); ans = {}; paint(); $('.qf', box)?.scrollIntoView({ block: 'nearest' }); };
    };
    paint();
  })().catch(e => { console.warn(e); const b = $('#fixq', v); if (b) b.innerHTML = '<p class="mut">As questões não carregaram. Abra o módulo de novo com internet.</p>'; });
  return () => { gf.fim(); removeEventListener('corpus-sync', sincG); if (!foi) { lembra(); guarda(); } foi = true; removeEventListener('popstate', saindo); clearTimeout(tGuarda); cancelAnimationFrame(quadro); clearTimeout(tPeca); clearTimeout(tRola); olha.forEach(o => o.disconnect()); larga.removeEventListener('change', acompanha); cel.removeEventListener('change', acompanha); removeEventListener('scroll', rolou); removeEventListener('resize', vira); pl && pl.solta(); removeEventListener('scroll', rola); removeEventListener('beforeprint', imprime); document.removeEventListener('visibilitychange', escondeu); for (const t of ['wheel', 'touchstart', 'pointerdown', 'keydown']) removeEventListener(t, toque); };
}
