// Anatomia Teórica: catálogo por sistemas e leitor de módulos.
import { $, $$, esc, ic, load, loadText, toast, tile, ring, modal, SECS as SECS0, secsOf } from '../core.js';
import { S, save, setLast, log } from '../store.js';
import { fixation, guFixation } from '../quizgen.js';
import { qHTML, bindQ, isRight } from '../qview.js';

const SECS = SECS0;

export async function render(v, arg) {
  const M = await load('data/modules.json');
  if (arg) { const m = M.mods.find(x => x.id === arg); if (m) return reader(v, m, M); }
  return catalog(v, M);
}

function catalog(v, M) {
  const done = id => Math.min(100, (S.st.theory[id] || {}).p || 0);
  const cats = M.cats.filter(c => !c.plan || M.mods.some(m => m.cat === c.id));
  const nOf = c => M.mods.filter(m => m.cat === c.id).length;
  const emAnd = M.mods.filter(m => done(m.id) > 0 && done(m.id) < 90).length, concl = M.mods.filter(m => done(m.id) >= 90).length;
  let filtro = 'todos';
  v.innerHTML = `<div class="head"><div class="t"><h1>Anatomia teórica</h1><p>${M.mods.length} módulos por sistema, conferidos com Moore, Machado e as aulas da UFC.</p></div>
    <div class="seg" id="tf" role="group" aria-label="Filtrar módulos"><button class="on" data-f="todos" aria-pressed="true">Todos</button><button data-f="and" aria-pressed="false">Em andamento${emAnd ? ` (${emAnd})` : ''}</button><button data-f="ok" aria-pressed="false">Concluídos${concl ? ` (${concl})` : ''}</button></div></div>
  <div class="teo"><nav class="rail" id="rail" aria-label="Sistemas"><button class="on" data-c="">${ic('list')}<span>Todos os sistemas</span><em>${M.mods.length}</em></button>${cats.map(c => `<button data-c="${c.id}">${tile(c.id, 'xs')}<span>${esc(c.n.replace(/^Sistema /, '').replace(/^\w/, x => x.toUpperCase()))}</span><em>${nOf(c) || ''}</em></button>`).join('')}</nav>
  <div id="cl"></div></div>`;
  const row = m => { const p = done(m.id); const secs = secsOf(m).length; const lidas = p >= 96 ? secs : Math.floor(p / 100 * secs);
    const stt = p >= 90 ? `<span class="mst ok">${ic('check')}</span>` : p ? `<span class="mst rg">${ring(p, 26, 3, '')}</span>` : '<span class="mst"></span>';
    return `<a class="mrow" href="#teoria-${m.id}">${stt}<div><b>${esc(m.t)}</b><div class="m"><span>${ic('list')}${p && p < 90 ? `${lidas} de ${secs}` : secs} seções</span><span>${ic('clock')}${m.min} min</span>${m.aula ? `<span>${ic('book')}${esc(m.aula)}</span>` : ''}</div></div>
      <div class="st">${p >= 90 ? `<span class="tag ok">${ic('check')}Concluído</span>` : p ? `<span class="bar"><i style="width:${p}%"></i></span>${p}%` : 'Não iniciado'}</div><span class="chev">${ic('chev')}</span></a>`; };
  const paint = () => {
    const keep = m => filtro === 'todos' || (filtro === 'ok' ? done(m.id) >= 90 : done(m.id) > 0 && done(m.id) < 90);
    const html = cats.map(c => {
      const mods = M.mods.filter(m => m.cat === c.id && keep(m));
      const all = M.mods.filter(m => m.cat === c.id);
      if (!mods.length && (filtro !== 'todos' || all.length)) return '';
      const gp = all.length ? Math.round(all.reduce((a, m) => a + done(m.id), 0) / all.length) : 0;
      return `<section class="grp" id="g-${c.id}"><div class="grph">${tile(c.id, 'lg')}<div><h2>${esc(c.n)}</h2><span>${all.length ? `${all.length} módulo${all.length > 1 ? 's' : ''}, ${all.filter(m => done(m.id) >= 90).length} concluído${all.filter(m => done(m.id) >= 90).length === 1 ? '' : 's'}` : 'Em preparação'}</span></div>${all.length ? `<div class="gp"><span class="bar"><i style="width:${gp}%"></i></span>${gp}%</div>` : ''}</div>
        <div class="card mlist">${mods.length ? mods.map(row).join('') : `<div class="mplan">${ic('info')}<span>Conteúdo teórico em preparação.${c.atlas ? ' As estruturas deste sistema já estão no Atlas 3D.' : ''}</span>${c.atlas ? `<a class="btn s" href="#atlas" style="margin-left:auto">${ic('cube')}Atlas 3D</a>` : ''}</div>`}</div></section>`;
    }).join('');
    $('#cl', v).innerHTML = html || `<div class="empty"><span class="et">${ic('book')}</span><b>${filtro === 'ok' ? 'Nenhum módulo concluído ainda' : 'Nenhum módulo em andamento'}</b><span class="sm">Abra um módulo e leia até o fim: o progresso é salvo sozinho.</span></div>`;
  };
  paint();
  const goCat = c => { $$('#rail button', v).forEach(x => x.classList.toggle('on', x.dataset.c === c)); const el = c ? document.getElementById('g-' + c) : null; if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); else if (!c) scrollTo({ top: 0 }); };
  $('#rail', v).onclick = e => { const b = e.target.closest('[data-c]'); if (b) goCat(b.dataset.c); };
  $('#tf', v).onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; filtro = b.dataset.f; $$('#tf button', v).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); paint(); };
  const pre = sessionStorage.getItem('corpus-cat'); sessionStorage.removeItem('corpus-cat'); if (pre) setTimeout(() => goCat(pre), 50);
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
    if (kind === 'encefalo' && en) return `<div class="card pad" style="display:flex;flex-direction:column;gap:10px;font-family:var(--fu)"><b>${ic('brain')} Encéfalo no Atlas 3D</b><span class="sm mut">Giros, sulcos, lobos e áreas funcionais em cores, hemisférios separáveis, estruturas profundas e cortes clássicos com nomes nas estruturas cortadas.</span><div class="atl"><a class="btn p s" href="#atlas-encefalo">${ic('cube')}Abrir o encéfalo</a>${en.cortes.map(c => `<a class="chip" href="#atlas-corte:${c.id}">${esc(c.n)}</a>`).join('')}</div></div>`;
    if (kind === 'atlas') return `<p class="sm mut" style="font-family:var(--fu)">Modelos 3D reais (BodyParts3D). Toque para abrir a estrutura no atlas.</p><div class="atl">${arg.split(',').filter(k => k3.has(k)).map(k => `<a class="chip" href="#atlas-${k}">${ic('cube')}${esc(nameOf(k))}</a>`).join('')}</div>`;
    return '';
  });
}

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
    <section id="s-imagens"><h2><span class="n">${ic('lab')}</span>Fotos das peças da prática</h2><p class="sm mut">${ps.length} fotografias reais com alfinetes, do seu Módulo Gênito-Urinário. Abra uma para estudar no Laboratório.</p><div class="gallery">${ps.map(p => `<a href="#laboratorio-${p.id}" title="${esc(p.t)}"><img loading="lazy" src="${esc(p.img)}" alt="${esc(p.t)}"></a>`).join('')}</div></section>
    <section id="s-fix"><h2><span class="n">${ic('exam')}</span>Questões de prova</h2><div class="fixq" id="fixq"></div></section>`;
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
      parts.push(`<section id="s-${k}"><h2><span class="n">${String(parts.length + 1).padStart(2, '0')}</span>${esc(t)}</h2>${c}</section>`);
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
      parts.push(`<section id="s-${k}"><h2><span class="n">${String(parts.length + 1).padStart(2, '0')}</span>${esc(t)}</h2>${k === 'intro' ? `<div class="lede">${await expand(m[k])}</div>` : c}</section>`);
    }
    html = parts.join('');
  }
  const p0 = (S.st.theory[m.id] || {}).p || 0;
  v.innerHTML = `<div class="head"><div class="t"><a href="#teoria" class="btn g s" style="margin-left:-10px">${ic('arrowl')}Anatomia teórica</a><h1 style="margin-top:6px">${esc(m.t)}</h1><p>${esc(cat.n)} · ${esc(m.aula)} · ${m.min} min</p></div>
  <div class="row"><button class="btn" id="askai" data-ai>${ic('sparkle')}Perguntar ao assistente</button><button class="btn ${p0 >= 90 ? '' : 'p'}" id="done">${ic('check')}${p0 >= 90 ? 'Concluído' : 'Marcar como concluído'}</button></div></div>
  <div class="reader"><nav class="toc" id="toc">${secs.map(([k, t]) => `<a href="#teoria-${m.id}" data-s="s-${k}">${esc(t)}</a>`).join('')}</nav><article class="doc" id="doc">${html}</article></div>`;
  // resumos do GU: ficam num shadow DOM com o próprio CSS, para as classes deles (.sec, .toc, .chip, .tag...) não se misturarem com as do app
  const gh = $('.gushadow', v);
  if (gh) {
    const sr = gh.attachShadow({ mode: 'open' });
    sr.innerHTML = `<link rel="stylesheet" href="css/gu_base.css"><link rel="stylesheet" href="data/gu/gu.css">${m.doc ? '<link rel="stylesheet" href="data/teoria/teoria.css">' : ''}<div class="res" lang="pt-BR">${guBody}</div>`;
    // tabelas largas rolam na horizontal dentro da própria caixa
    sr.querySelectorAll('figure.fig > svg').forEach(g => { const w = document.createElement('div'); w.className = 'sx'; g.before(w); w.append(g); });
    // figuras do atlas: tocar amplia (no celular os rótulos ficam pequenos)
    sr.querySelectorAll('figure img').forEach(im => { im.style.cursor = 'zoom-in'; im.onclick = () => { const cap = im.closest('figure').querySelector('figcaption'); const md = modal(`<div class="row"><span class="sp"></span><button class="ibtn" data-close aria-label="Fechar">${ic('x')}</button></div><div style="overflow:auto;max-height:78vh;touch-action:pinch-zoom"><img src="${im.getAttribute('src')}" alt="${esc(im.alt)}" style="width:100%;min-width:min(1000px,160vw);height:auto;display:block"></div>${cap ? `<p class="sm mut" style="margin-top:8px">${cap.innerHTML}</p>` : ''}`, { wide: true }); md.el.querySelectorAll('a.atl').forEach(a => a.addEventListener('click', () => md.close())); }; });
    sr.querySelectorAll('table').forEach(t => { if (t.parentElement.classList.contains('tblwrap')) return; const w = document.createElement('div'); w.className = 'tblwrap'; t.before(w); w.append(t); });
  }
  // cortes seccionais interativos
  $$('.cortesApp', v).forEach(el => import('./cortes.js').then(m => m.mount(el)));
  // rótulos das colunas para as tabelas empilhadas no celular
  $$('table.stack', v).forEach(t => { const hs = $$('thead th', t).map(th => th.textContent.trim()); $$('tbody tr', t).forEach(tr => [...tr.children].forEach((td, i) => { if (hs[i] && !td.dataset.l) td.dataset.l = hs[i]; })); });
  const sm = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  $('#toc', v).onclick = e => { const a = e.target.closest('[data-s]'); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.s)?.scrollIntoView({ behavior: sm() }); };
  // celular e tablet: o sumário abre numa folha
  v.insertAdjacentHTML('beforeend', `<button class="btn p tocfab" id="tocfab" aria-label="Seções do módulo">${ic('list')}Seções</button>`);
  $('#tocfab', v).onclick = async () => {
    const { modal } = await import('../core.js'); const on = $('#toc a.on', v);
    const mm = modal(`<div class="row"><h2 style="flex:1">Seções</h2><button class="ibtn" data-close aria-label="Fechar">${ic('x')}</button></div><nav class="tocsheet">${secs.map(([k, t]) => `<a href="#teoria-${m.id}" data-s="s-${k}" class="${on && on.dataset.s === 's-' + k ? 'on' : ''}">${esc(t)}</a>`).join('')}<a href="#teoria-${m.id}" data-s="top">Voltar ao topo</a></nav>`);
    mm.el.querySelector('.tocsheet').onclick = e => { const a = e.target.closest('[data-s]'); if (!a) return; e.preventDefault(); mm.close(); if (a.dataset.s === 'top') scrollTo({ top: 0, behavior: sm() }); else document.getElementById(a.dataset.s)?.scrollIntoView({ behavior: sm() }); };
  };
  const pedida = sessionStorage.getItem('corpus-sec'); sessionStorage.removeItem('corpus-sec');
  if (pedida) setTimeout(() => document.getElementById(pedida)?.scrollIntoView({ behavior: 'auto' }), 120);
  $('#done', v).onclick = () => { S.st.theory[m.id] = { p: 100, t: Date.now() }; save(); toast('Módulo marcado como concluído'); $('#done', v).classList.remove('p'); $('#done', v).innerHTML = ic('check') + 'Concluído'; };
  $('#askai', v).onclick = async () => { const { openAI } = await import('../ai.js'); openAI(`Faça uma revisão objetiva do tema "${m.t}" para a prova de anatomia, destacando o que mais cai.`); };
  // progresso de leitura
  const doc = $('#doc', v);
  const onScroll = () => {
    const r = doc.getBoundingClientRect(); const p = Math.max(0, Math.min(100, Math.round(100 * (innerHeight - r.top) / r.height)));
    const cur = S.st.theory[m.id] || { p: 0 };
    if (p > cur.p + 4) { S.st.theory[m.id] = { p: p >= 96 ? 100 : p, t: Date.now() }; save(); }
    let on = null; for (const s of $$('section', doc)) if (s.getBoundingClientRect().top < 140) on = s.id;
    $$('#toc a', v).forEach(a => a.classList.toggle('on', a.dataset.s === on));
  };
  addEventListener('scroll', onScroll, { passive: true });
  // questões de fixação
  const qs = m.html ? await guFixation(cat.id, 6) : await fixation(m.fix, 4);
  const box = $('#fixq', v);
  if (box) {
    const ans = {};
    const paint = () => {
      box.innerHTML = qs.length ? qs.map((q, i) => `<div class="card pad" data-q="${i}"><div class="row xs mut" style="margin-bottom:8px"><span class="tag">Questão ${i + 1}</span></div>${qHTML(q, ans[i], ans[i] !== undefined && (q.tipo !== 'assoc' || ans[i].every(x => x)))}</div>`).join('') + `<button class="btn" id="moreq">${ic('shuffle')}Outras questões</button>` : '<div class="mut">Sem questões para este módulo.</div>';
      $$('[data-q]', box).forEach(el => { const i = +el.dataset.q, q = qs[i]; if (ans[i] !== undefined && q.tipo !== 'assoc') return; bindQ(el, q, () => ans[i], a => { ans[i] = a; if (q.tipo !== 'assoc' || a.every(x => x)) log('fix', { ok: isRight(q, a), name: q.q.slice(0, 60) }); paint(); }); });
      const mb = $('#moreq', box); if (mb) mb.onclick = async () => { const n = m.html ? await guFixation(cat.id, 6) : await fixation(m.fix, 4); qs.splice(0, qs.length, ...n); for (const k in ans) delete ans[k]; paint(); };
    };
    paint();
  }
  return () => removeEventListener('scroll', onScroll);
}
