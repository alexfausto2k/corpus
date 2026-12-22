// Anatomia Teórica: catálogo por sistemas e leitor de módulos.
import { $, $$, esc, ic, load, loadText, toast, modal, SECS as SECS0, peca, sisNome, suave } from '../core.js';
import { S, save, setLast, log } from '../store.js';
import { fixation, guFixation } from '../quizgen.js';
import { qHTML, bindQ, isRight } from '../qview.js';

const SECS = SECS0;

export async function render(v, arg) {
  const M = await load('data/modules.json');
  if (arg) { const m = M.mods.find(x => x.id === arg); if (m) return reader(v, m, M); }
  return catalog(v, M);
}

const icone = (M, n) => M.icones && M.icones[n] ? `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">${M.icones[n]}</svg>` : '';
function catalog(v, M) {
  const p = id => Math.min(100, (S.st.theory[id] || {}).p || 0);
  const cats = M.cats.filter(c => M.mods.some(m => m.cat === c.id));
  const ult = S.st.last && String(S.st.last.route).startsWith('teoria-') ? (M.mods.find(m => 'teoria-' + m.id === S.st.last.route) || {}).cat : null;
  let sel = sessionStorage.getItem('corpus-cat') || ult || 'esqueletico'; if (!cats.some(c => c.id === sel)) sel = cats[0].id;
  const est = m => p(m.id) >= 90 ? 'Lido' : p(m.id) ? `${p(m.id)}% lido` : `${m.min} min`;
  const mods = c => M.mods.filter(m => m.cat === c.id).map(m => `<a class="mod" href="#teoria-${m.id}">${icone(M, m.ic)}<b>${esc(m.t)}</b><span class="num">${est(m)}</span></a>`).join('');
  const mq = matchMedia('(max-width:759px)');
  v.innerHTML = `<div class="teo"><section><h1>Teoria</h1><div id="tl"></div></section><div class="peca" id="pc"></div></div>`;
  const paint = foco => {
    const c = cats.find(x => x.id === sel);
    $('#tl', v).innerHTML = mq.matches
      ? `<div class="acc">${cats.map(x => `<button data-c="${x.id}" aria-expanded="${x.id === sel}">${icone(M, x.ic)}${esc(sisNome(x.n))}</button>${x.id === sel ? `<div class="mods">${mods(x)}</div>` : ''}`).join('')}</div>`
      : `<div class="tcol"><nav class="sis" aria-label="Sistemas">${cats.map(x => `<button data-c="${x.id}" class="${x.id === sel ? 'on' : ''}" aria-pressed="${x.id === sel}">${icone(M, x.ic)}${esc(sisNome(x.n))}</button>`).join('')}</nav><div class="mods"><h2>${esc(c ? c.n : '')}</h2>${c ? mods(c) : ''}</div></div>`;
    if (foco) $(`[data-c="${foco}"]`, v)?.focus({ preventScroll: true });
    if (sel && !mq.matches) peca($('#pc', v), sel, { topo: 76, href: '#atlas', nome: false });
  };
  $('#tl', v).onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; const id = b.dataset.c; sel = mq.matches && sel === id ? '' : id; sessionStorage.setItem('corpus-cat', id); suave(() => paint(id)); };
  const troca = () => { sel ||= cats[0].id; paint(); }; mq.addEventListener('change', troca); paint();
  return () => mq.removeEventListener('change', troca);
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
async function reader(v, m, M) {
  const cat = M.cats.find(c => c.id === m.cat);
  setLast('teoria-' + m.id, m.t, `${cat.n} · ${m.aula}`);
  log('theory', { title: m.t, id: m.id });
  let html = '', guBody = '';
  let secs = [];
  if (m.html) {
    const body = await loadText(m.html);
    const lab = await load('data/lab.json');
    const ps = lab.pecas.filter(p => (m.lab || []).includes(p.r));
    secs = [['doc', 'Resumo completo'], ['imagens', 'Fotos das peças'], ['fix', 'Questões de prova']];
    guBody = body;
    html = `<section id="s-doc"><div class="gushadow"></div></section>
    <section id="s-imagens"><h2>Fotos das peças da prática</h2><p class="sm mut">${ps.length} fotos com alfinetes.</p><div class="gallery">${ps.map(p => `<a href="#laboratorio-${p.id}" title="${esc(p.t)}"><img loading="lazy" src="${esc(p.img)}" alt="${esc(p.t)}"></a>`).join('')}</div></section>
    <section id="s-fix"><h2>Questões de prova</h2><div class="fixq" id="fixq"></div></section>`;
  } else if (m.doc) {
    // módulo com resumo completo: o texto corrido vem do HTML; ficam as tabelas geradas dos dados, as imagens e as questões
    guBody = await loadText(m.doc);
    const KEEP = new Set(['tabelas', 'imagens', 'fix']);
    const drop = SECS.filter(([k]) => m[k] && !KEEP.has(k) && k !== 'resumo');
    const dirs = drop.flatMap(([k]) => String(m[k]).match(/\[\[[^\]]+\]\]/g) || []);
    secs = [['doc', 'Resumo completo'], ...SECS.filter(([k]) => KEEP.has(k) && (m[k] || (k === 'tabelas' && dirs.length)))];
    const parts = [`<section id="s-doc"><div class="gushadow"></div></section>`];
    for (const [k, t] of secs.slice(1)) {
      const c = k === 'fix' ? `<div class="fixq" id="fixq"><div class="mut sm">Carregando questões…</div></div>` : `<div class="prose">${await expand((k === 'tabelas' ? dirs.join('\n') + '\n' : '') + (m[k] || ''))}</div>`;
      parts.push(`<section id="s-${k}"><h2>${esc(t)}</h2>${c}</section>`);
    }
    html = parts.join('');
  } else {
    secs = SECS.filter(([k]) => m[k]);
    const parts = [];
    for (const [k, t] of secs) {
      let c = '';
      if (k === 'resumo') c = `<ul class="resumo">${m.resumo.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
      else if (k === 'fix') c = `<div class="fixq" id="fixq"><div class="mut sm">Carregando questões…</div></div>`;
      else c = `<div class="prose">${await expand(m[k])}</div>`;
      parts.push(`<section id="s-${k}"><h2>${esc(t)}</h2>${k === 'intro' ? `<div class="lede">${await expand(m[k])}</div>` : c}</section>`);
    }
    html = parts.join('');
  }
  const p0 = (S.st.theory[m.id] || {}).p || 0;
  const prox = M.mods[M.mods.indexOf(m) + 1];
  v.innerHTML = `<div class="reader"><nav class="toc" id="toc" aria-label="Seções"></nav><article class="doc" id="doc"><h1>${esc(m.t)}</h1><p class="mut">${esc(m.aula || cat.n)}</p>${html}
    <footer class="fim"><button class="btn ${p0 >= 90 ? '' : 'p'}" id="done">${p0 >= 90 ? 'Lido' : 'Marcar como lido'}</button><a class="btn g" href="#flashcards${deck(m) ? '-' + deck(m) : ''}">Praticar</a><button class="btn g" id="askai" data-ai>Perguntar ao assistente</button>${prox ? `<a class="lin" href="#teoria-${prox.id}"><span>A seguir</span><b>${esc(prox.t)}</b><span class="num">${prox.min} min</span></a>` : ''}</footer></article></div>`;
  // resumos do GU: ficam num shadow DOM com o próprio CSS, para as classes deles (.sec, .toc, .chip, .tag...) não se misturarem com as do app
  const gh = $('.gushadow', v);
  if (gh) {
    const sr = gh.attachShadow({ mode: 'open' });
    sr.innerHTML = `<link rel="stylesheet" href="css/gu_base.css"><link rel="stylesheet" href="data/gu/gu.css">${m.doc ? '<link rel="stylesheet" href="data/teoria/teoria.css">' : ''}<div class="res" lang="pt-BR">${guBody}</div>`;
    // a capa do resumo: fontes vão para o fim, e somem o modo de usar e o sumário (já existe a lista de seções)
    const cp = sr.querySelector('.cover'), fo = cp && cp.querySelector('.meta');
    if (cp) cp.querySelectorAll('.box.key').forEach(b => { const t = b.querySelector('.tag'); if (t && /^como usar/i.test(t.textContent.trim())) b.remove(); });
    sr.querySelectorAll('section').forEach(x => { const h = x.querySelector('h2'); if (h && /^sum[áa]rio$/i.test(h.textContent.trim())) x.remove(); });
    if (fo) { const d = document.createElement('details'); d.className = 'fontes'; d.innerHTML = '<summary>Fontes deste resumo</summary>'; d.append(fo); sr.querySelector('.res').append(d); }
    // tabelas: no celular cada linha vira um bloco com o nome da coluna
    sr.querySelectorAll('table').forEach(t => { const hs = [...t.querySelectorAll('thead th')].map(th => th.textContent.trim()); if (!hs.length || t.querySelector('[rowspan],[colspan]')) return; t.classList.add('stack'); t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { if (i && hs.length > 2 && hs[i]) td.dataset.l = hs[i]; })); });
    // tabelas largas rolam na horizontal dentro da própria caixa
    sr.querySelectorAll('figure.fig > svg').forEach(g => { const w = document.createElement('div'); w.className = 'sx'; g.before(w); w.append(g); });
    // figuras do atlas: tocar amplia (no celular os rótulos ficam pequenos)
    sr.querySelectorAll('figure img').forEach(im => { im.style.cursor = 'zoom-in'; im.onclick = () => { const cap = im.closest('figure').querySelector('figcaption'); const md = modal(`<div class="row"><span class="sp"></span><button class="ibtn" data-close aria-label="Fechar">${ic('x')}</button></div><div style="overflow:auto;max-height:78vh;touch-action:pinch-zoom"><img src="${im.getAttribute('src')}" alt="${esc(im.alt)}" style="width:100%;min-width:min(1000px,160vw);height:auto;display:block"></div>${cap ? `<p class="sm mut" style="margin-top:8px">${cap.innerHTML}</p>` : ''}`, { wide: true }); md.el.querySelectorAll('a.atl').forEach(a => a.addEventListener('click', () => md.close())); }; });
    sr.querySelectorAll('table').forEach(t => { if (t.parentElement.classList.contains('tblwrap')) return; const w = document.createElement('div'); w.className = 'tblwrap'; t.before(w); w.append(t); });
  }
  // cortes seccionais interativos
  $$('.cortesApp', v).forEach(el => import('./cortes.js').then(m => m.mount(el)));
  // rótulos das colunas para as tabelas empilhadas no celular
  $$('table.stack', v).forEach(t => { const hs = $$('thead th', t).map(th => th.textContent.trim()); $$('tbody tr', t).forEach(tr => [...tr.children].forEach((td, i) => { if (hs[i] && hs.length > 2 && !td.dataset.l) td.dataset.l = hs[i]; })); });
  const sm = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  // sumário: as seções do próprio resumo e, depois, tabelas, imagens e questões
  const itens = [];
  if (gh) gh.shadowRoot.querySelectorAll('section h2').forEach(h => { const c = h.cloneNode(true); c.querySelectorAll('.num').forEach(x => x.remove()); const t = c.textContent.trim().split(/:| · /)[0]; if (t && !/^sum[áa]rio$/i.test(t)) itens.push([h.closest('section') || h, t]); });
  $$('#doc>section', v).forEach(x => { if (x.id !== 's-doc') { const h = x.querySelector('h2'); if (h) { const n = h.querySelector('.n'); itens.push([x, h.textContent.replace(n ? n.textContent : '', '').trim()]); } } });
  const lst = () => itens.map(([, t], i) => `<button data-i="${i}">${esc(t)}</button>`).join('');
  $('#toc', v).innerHTML = `<a class="volta" href="#teoria">${ic('arrowl')}Voltar</a><b>${esc(m.t)}</b>${lst()}`;
  const vai = i => { const y = () => itens[i][0].getBoundingClientRect().top + scrollY - (innerWidth > 1000 ? 40 : 70), t0 = scrollY; scrollTo({ top: y(), behavior: Math.abs(y() - t0) > 4000 ? 'auto' : sm() });
    // figuras que carregam no caminho mudam a altura: confere quando a rolagem para
    let n = 0; const ok = () => { if (n++ > 6 || !v.isConnected) return; if (Math.abs(y() - scrollY) > 8 && y() < document.documentElement.scrollHeight - innerHeight) scrollTo({ top: y() }); }; if ('onscrollend' in window) addEventListener('scrollend', () => { ok(); setTimeout(ok, 350); }, { once: true }); setTimeout(ok, 900); };
  $('#toc', v).onclick = e => { const b = e.target.closest('[data-i]'); if (b) vai(+b.dataset.i); };
  v.insertAdjacentHTML('afterbegin', `<div class="barl"><a class="volta" href="#teoria">${ic('arrowl')}Voltar</a><button id="tocfab">Seções</button></div>`);
  $('#tocfab', v).onclick = () => { const mm = modal(`<div class="row"><h2 style="flex:1">Seções</h2><button class="btn g" data-close>Fechar</button></div><nav class="tocsheet">${lst()}</nav>`); mm.el.querySelector('.tocsheet').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { mm.close(); vai(+b.dataset.i); } }; };
  const pedida = sessionStorage.getItem('corpus-sec'); sessionStorage.removeItem('corpus-sec');
  if (pedida) setTimeout(() => document.getElementById(pedida)?.scrollIntoView({ behavior: 'auto' }), 120);
  $('#done', v).onclick = () => { S.st.theory[m.id] = { p: 100, t: Date.now() }; save(); toast('Módulo marcado como lido'); $('#done', v).classList.remove('p'); $('#done', v).textContent = 'Lido'; };
  $('#askai', v).onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Faça uma revisão objetiva do tema "${m.t}" para a prova de anatomia, destacando o que mais cai.`); };
  // progresso de leitura
  const doc = $('#doc', v);
  const onScroll = () => {
    const r = doc.getBoundingClientRect(); const p = Math.max(0, Math.min(100, Math.round(100 * (innerHeight - r.top) / r.height)));
    const cur = S.st.theory[m.id] || { p: 0 };
    if (p > cur.p + 4) { S.st.theory[m.id] = { p: p >= 96 ? 100 : p, t: Date.now() }; save(); }
    let on = -1; itens.forEach(([el], i) => { if (el.getBoundingClientRect().top < 160) on = i; });
    $$('#toc button', v).forEach((b, i) => { const era = b.classList.contains('on'); b.classList.toggle('on', i === on); if (i === on && !era) { const t = $('#toc', v), a = b.offsetTop; if (a < t.scrollTop || a + b.offsetHeight > t.scrollTop + t.clientHeight) t.scrollTop = a - t.clientHeight / 2; } });
  };
  addEventListener('scroll', onScroll, { passive: true }); setTimeout(onScroll, 400);
  // questões de fixação
  const qs = m.html ? await guFixation(cat.id, 6) : await fixation(m.fix, 4);
  const box = $('#fixq', v);
  if (box) {
    const ans = {};
    const paint = () => {
      box.innerHTML = qs.length ? qs.map((q, i) => `<div class="qf" data-q="${i}">${qHTML(q, ans[i], ans[i] !== undefined && (q.tipo !== 'assoc' || ans[i].every(x => x)))}</div>`).join('') + `<button class="btn" id="moreq">Outras questões</button>` : '<div class="mut">Sem questões para este módulo.</div>';
      $$('[data-q]', box).forEach(el => { const i = +el.dataset.q, q = qs[i]; if (ans[i] !== undefined && q.tipo !== 'assoc') return; bindQ(el, q, () => ans[i], a => { ans[i] = a; if (q.tipo !== 'assoc' || a.every(x => x)) log('fix', { ok: isRight(q, a), name: q.q.slice(0, 60) }); paint(); }); });
      const mb = $('#moreq', box); if (mb) mb.onclick = async () => { const n = m.html ? await guFixation(cat.id, 6) : await fixation(m.fix, 4); qs.splice(0, qs.length, ...n); for (const k in ans) delete ans[k]; paint(); };
    };
    paint();
  }
  return () => removeEventListener('scroll', onScroll);
}
