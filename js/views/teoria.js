// Anatomia Teórica: catálogo por sistemas e leitor de módulos.
import { $, $$, esc, ic, load, loadText, toast } from '../core.js';
import { S, save, setLast, log } from '../store.js';
import { fixation, guFixation } from '../quizgen.js';
import { qHTML, bindQ, isRight } from '../qview.js';

const SECS = [['intro', 'Introdução'], ['conceitos', 'Conceitos fundamentais'], ['classif', 'Classificações'], ['loc', 'Localização e relações'], ['morf', 'Características morfológicas'], ['irr', 'Irrigação arterial'], ['ven', 'Drenagem venosa'], ['linf', 'Drenagem linfática'], ['inerv', 'Inervação'], ['clin', 'Correlações clínicas'], ['tabelas', 'Tabelas comparativas'], ['imagens', 'Imagens e modelos 3D'], ['resumo', 'Resumo dos pontos mais importantes'], ['fix', 'Questões de fixação']];

export async function render(v, arg) {
  const M = await load('data/modules.json');
  if (arg) { const m = M.mods.find(x => x.id === arg); if (m) return reader(v, m, M); }
  return catalog(v, M);
}

function catalog(v, M) {
  const done = id => (S.st.theory[id] || {}).p || 0;
  v.innerHTML = `<div class="head"><div class="t"><h1>Anatomia Teórica</h1><p>Módulos organizados por sistemas, com conceitos, classificações, relações, irrigação, inervação, correlações clínicas, tabelas e questões de fixação. Conteúdo conferido com Moore, Machado e as aulas da UFC.</p></div></div>
  <div class="chips" id="cf" style="margin-bottom:18px"><button class="chip on" data-c="">Todos</button>${M.cats.filter(c => !c.plan).map(c => `<button class="chip" data-c="${c.id}">${esc(c.n)}</button>`).join('')}</div>
  <div id="cl"></div>`;
  const paint = cf => {
    $('#cl', v).innerHTML = M.cats.filter(c => !cf || c.id === cf).map(c => {
      const mods = M.mods.filter(m => m.cat === c.id);
      if (c.plan && cf) return '';
      return `<div class="sec"><h2>${esc(c.n)}</h2><span class="sp"></span>${mods.length ? `<span class="mut sm">${mods.length} módulo${mods.length > 1 ? 's' : ''}</span>` : ''}</div>
      <div class="catgrid">${mods.length ? mods.map(m => { const p = done(m.id); return `<a class="card mcard" href="#teoria-${m.id}"><div class="row"><span class="tag pr">${esc(c.n)}</span>${p >= 90 ? `<span class="tag ok">${ic('check')}Concluído</span>` : p ? `<span class="tag">${p}% lido</span>` : ''}</div><h3>${esc(m.t)}</h3><div class="meta">${ic('book')}<span>${esc(m.aula)}</span></div><div class="meta">${ic('clock')}<span>${m.min} min de leitura</span></div>${p ? `<div class="bar" style="margin-top:4px"><i style="width:${p}%"></i></div>` : ''}</a>`; }).join('')
        : `<div class="card mcard plan"><div class="row"><span class="tag warn">Planejado</span></div><h3>Conteúdo teórico em preparação</h3><div class="meta">${c.atlas ? `${ic('cube')}<span>As estruturas deste sistema já estão no Atlas 3D.</span>` : `${ic('info')}<span>Ainda não há módulo escrito para este sistema.</span>`}</div>${c.atlas ? `<a class="btn s" href="#atlas" style="align-self:flex-start">${ic('cube')}Abrir no Atlas 3D</a>` : ''}</div>`}</div>`;
    }).join('');
  };
  paint('');
  $('#cf', v).onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; $$('.chip', $('#cf', v)).forEach(x => x.classList.toggle('on', x === b)); paint(b.dataset.c); };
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
  let html = '';
  let secs = [];
  if (m.html) {
    const body = await loadText(m.html);
    const lab = await load('data/lab.json');
    const ps = lab.pecas.filter(p => (m.lab || []).includes(p.r));
    secs = [['doc', 'Resumo completo'], ['imagens', 'Fotos das peças'], ['fix', 'Questões de prova']];
    html = `<section id="s-doc"><div class="res">${body}</div></section>
    <section id="s-imagens"><h2><span class="n">${ic('lab')}</span>Fotos das peças da prática</h2><p class="sm mut">${ps.length} fotografias reais com alfinetes, do seu Módulo Gênito-Urinário. Abra uma para estudar no Laboratório.</p><div class="gallery">${ps.map(p => `<a href="#laboratorio-${p.id}" title="${esc(p.t)}"><img loading="lazy" src="${esc(p.img)}" alt="${esc(p.t)}"></a>`).join('')}</div></section>
    <section id="s-fix"><h2><span class="n">${ic('exam')}</span>Questões de prova</h2><div class="fixq" id="fixq"></div></section>`;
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
  v.innerHTML = `<div class="head"><div class="t"><a href="#teoria" class="btn g s" style="margin-left:-10px">${ic('arrowl')}Anatomia Teórica</a><h1 style="margin-top:6px">${esc(m.t)}</h1><p>${esc(cat.n)} · ${esc(m.aula)} · ${m.min} min</p></div>
  <div class="row"><button class="btn" id="askai">${ic('sparkle')}Perguntar ao assistente</button><button class="btn ${p0 >= 90 ? '' : 'p'}" id="done">${ic('check')}${p0 >= 90 ? 'Concluído' : 'Marcar como concluído'}</button></div></div>
  <div class="reader"><nav class="toc" id="toc">${secs.map(([k, t]) => `<a href="#teoria-${m.id}" data-s="s-${k}">${esc(t)}</a>`).join('')}</nav><article class="doc" id="doc">${html}</article></div>`;
  // cortes seccionais interativos
  $$('.cortesApp', v).forEach(el => import('./cortes.js').then(m => m.mount(el)));
  // rótulos das colunas para as tabelas empilhadas no celular
  $$('table.stack', v).forEach(t => { const hs = $$('thead th', t).map(th => th.textContent.trim()); $$('tbody tr', t).forEach(tr => [...tr.children].forEach((td, i) => { if (hs[i] && !td.dataset.l) td.dataset.l = hs[i]; })); });
  $('#toc', v).onclick = e => { const a = e.target.closest('[data-s]'); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.s)?.scrollIntoView({ behavior: 'smooth' }); };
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
