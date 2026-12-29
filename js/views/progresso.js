// Progresso: o corpo acende com o que o estudante já fixou. Tocar numa região mostra o que falta nela. Erros, tempo e histórico vêm depois.
// O critério de "fixado" está em insights.js (dominio). O lugar aberto (região ou grupo) fica em history.state.pg: Voltar e sincronização o preservam.
import { $, $$, esc, load, fmtMin, lastDays, sisNome, ic, respiro } from '../core.js';
import { S, totalTime, weekStats } from '../store.js';
import { buildBank, allCards, CATS, ofensiva } from '../srs.js';
import { accByTopic, retencao, respondeu, dominio, soma } from './insights.js';
import { corpo } from '../corpo.js';

const horas = s => s % 3600 ? fmtMin(s) : `${s / 3600} h`;
// teto do gráfico: um número redondo logo acima do maior dia
const teto = s => [1800, 3600, 5400, 7200, 10800, 14400, 21600, 28800, 43200].find(x => x >= s) || Math.ceil(s / 14400) * 14400;
const TIPO = {
  m: { nome: 'Músculos', de: 'músculos', um: ['músculo começado', 'músculos começados'], vazio: 'Acenda o corpo', tudo: '#flashcards-tudo', ir: 'Começar a revisar', regs: [['ms', 'Membro superior', 'ms-mus'], ['mi', 'Membro inferior', 'mi-mus'], ['tr', 'Tronco', 'tr-mus'], ['pc', 'Pescoço', 'cp-mus'], ['cb', 'Cabeça', 'cp-mus']] },
  o: { nome: 'Ossos', de: 'ossos e acidentes', um: ['acidente ósseo começado', 'acidentes ósseos começados'], vazio: 'Acenda o esqueleto', tudo: '#flashcards-acid', ir: 'Começar pelos ossos', regs: [['ms', 'Membro superior', 'acid-ms'], ['mi', 'Membro inferior', 'acid-mi'], ['tr', 'Coluna, tórax e pelve', 'acid-tr'], ['cr', 'Crânio e face', 'acid-cr']] }
};
const junta = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
const lin = (a, b, h, x = '') => `<${h ? `a href="${esc(h)}"` : 'div'} class="lin" ${x}><b>${esc(a)}</b><span class="num">${esc(b)}</span></${h ? 'a' : 'div'}>`;

export async function render(v) {
  await buildBank();
  await respiro(); const D = await dominio(); await respiro(); const novato = !respondeu() && !Object.keys(S.st.srs).length;
  v.innerHTML = `<div class="pgr"><section class="pg-a" id="pa"></section><div class="pg-b"><div class="pgc" id="pc"></div><p class="pg-n" id="pn"></p></div></div><div class="pg-d" id="pd"></div>`;
  const pa = $('#pa', v), pn = $('#pn', v), aqui = () => history.state && history.state.pg || { t: 'm' };
  let e = aqui(), c = null, tipo = '';
  const doGrupo = (t, g) => D[t].filter(x => x.g === g), daReg = (t, r) => D[t].filter(x => x.reg === r), grupos = (t, r) => [...new Map(daReg(t, r).map(x => [x.g, x.gn]))].sort((a, b) => a[1].startsWith('Passagens') - b[1].startsWith('Passagens'));
  // quem abre uma região acrescenta um passo ao histórico: o Voltar do aparelho fecha a região antes de sair da tela
  const vai = (n, troca) => { history[troca ? 'replaceState' : 'pushState']({ pg: n }, ''); e = n; pinta(true); };
  const volta = () => e.via ? history.back() : vai({ t: e.t }, true);
  const luzes = () => { const o = {}; if (e.t === 'o') for (const [r] of TIPO.o.regs) o[r] = soma(daReg('o', r)).luz; else for (const g of new Set(D.m.map(x => x.g))) o[g] = soma(doGrupo('m', g)).luz; for (const k in o) o[k] = o[k] ? .12 + .88 * o[k] : 0; return o; };
  const acende = () => { if (!c) return; c.acende(e.g ? [e.t === 'o' ? e.r : e.g] : e.r ? [e.r] : luzes()); };
  const chave = x => `data-e='${esc(JSON.stringify(x))}'`;
  function painel() {
    const T = TIPO[e.t], outro = e.t === 'm' ? 'o' : 'm';
    if (!e.r) {
      const s = soma(D[e.t]), vazio = !s.visto;
      return `<h1 class="${vazio ? 'apag' : ''}">${vazio ? T.vazio : `<b class="num">${s.ok || s.visto}</b> <span>${s.ok ? `de ${s.n} ${T.de}` : T.um[+(s.visto > 1)]}</span>`}</h1>
        <p class="pg-s">${vazio ? 'Cada região ganha cor quando você ainda lembra dela dias depois.' : s.ok ? 'que você lembra dias depois de estudar' : 'A cor firma quando você lembrar deles dias depois.'}</p>
        ${vazio ? `<a class="btn p lg" href="${T.tudo}">${T.ir}</a>` : `<nav class="pg-l" aria-label="Regiões">${T.regs.map(([r, n]) => { const x = soma(daReg(e.t, r)); return `<button class="lin" ${chave({ t: e.t, r, via: 1 })}><b>${n}</b><span class="num">${x.ok} de ${x.n}</span></button>`; }).join('')}</nav>`}
        ${novato ? '' : `<div class="seg pg-t">${['m', 'o'].map(t => `<button class="${t === e.t ? 'on' : ''}" aria-pressed="${t === e.t}" data-t="${t}">${TIPO[t].nome}</button>`).join('')}</div>`}`;
    }
    const R = T.regs.find(x => x[0] === e.r), L = e.g ? doGrupo(e.t, e.g) : daReg(e.t, e.r), s = soma(L), G = grupos(e.t, e.r);
    const cab = `<button class="volta" id="vt">${ic('arrowl')}${e.g && e.via === 2 ? R[1] : 'Corpo inteiro'}</button><h1 class="nome">${esc(e.g ? L[0].gn : R[1])}</h1><p class="pg-s num">${s.ok} de ${s.n} ${T.de}${s.rever ? `, ${s.rever} ${s.rever === 1 ? 'cartão' : 'cartões'} para rever hoje` : ''}</p><a class="btn p" href="#flashcards-${e.t === 'm' && e.g ? 'g-' + e.g : R[2]}">${e.t === 'm' && e.g ? 'Treinar este grupo' : `Treinar ${/^(ms|mi|tr|pc)$/.test(e.r) && !(e.t === 'o' && e.r === 'tr') ? 'o ' : ''}${R[2] === 'cp-mus' ? 'cabeça e pescoço' : R[1].toLowerCase()}`}</a>`.replace('Treinar o cabeça', 'Treinar cabeça');
    if (!e.g) return cab + `<nav class="pg-l" aria-label="Grupos">${G.map(([g, n]) => { const x = soma(doGrupo(e.t, g)); return `<button class="lin" ${chave({ t: e.t, r: e.r, g, via: 2 })}><b>${esc(n)}</b><span class="num">${x.ok} de ${x.n}</span></button>`; }).join('')}</nav>`;
    const falta = L.filter(x => !x.sabe), sabe = L.filter(x => x.sabe);
    return cab + (falta.length ? `<h2>Falta</h2><div class="pg-f">${falta.map(x => `<button class="lin" data-k="${esc(x.k)}"><b>${esc(x.n)}</b><span>${x.falta.length && x.falta.length < 4 && x.falta[0] ? esc(junta(x.falta)) : x.visto ? 'começado' : ''}</span></button>`).join('')}</div>` : '') + (sabe.length ? `<h2>${falta.length ? 'Já sabe' : 'Você sabe todos'}</h2><p class="pg-ok">${esc(junta(sabe.map((x, i) => i ? x.n[0].toLowerCase() + x.n.slice(1) : x.n)))}.</p>` : '');
  }
  async function pinta(anda) {
    pa.innerHTML = `<div class="${anda ? 'pg-in' : ''}">${painel()}</div>`; pn.textContent = '';
    const vt = $('#vt', pa); if (vt) { vt.onclick = volta; if (anda) vt.focus({ preventScroll: true }); }
    if (anda && innerWidth < 1001 && scrollY > 40) scrollTo({ top: 0, behavior: 'smooth' });
    if (tipo !== e.t) {
      const t = tipo = e.t; c && c.solta(); c = null; const velho = $('#pc', v), h = velho.cloneNode(false); velho.replaceWith(h);
      const nome = g => { const [n, s] = t === 'o' ? [TIPO.o.regs.find(x => x[0] === g)[1], soma(daReg('o', g))] : [doGrupo('m', g)[0].gn, soma(doGrupo('m', g))]; pn.innerHTML = `<b>${esc(n)}</b> <span class="num">${s.ok} de ${s.n}</span>`; };
      const k = await corpo(h, { tipo: t, vistas: ['f', 'c'], folga: 16, rotulo: t === 'm' ? 'Corpo de frente e de costas: os músculos que você já sabe estão em cor' : 'Esqueleto de frente e de costas: as regiões que você já sabe estão em cor', ao: g => vai(t === 'o' ? { t, r: g, via: 1 } : { t, r: g.split('-')[0], g, via: 1 }, !!e.r), passa: g => { pn.classList.toggle('v', !!g && g !== e.g); if (g) nome(g); } });
      if (tipo !== t || !h.isConnected) return k && k.solta(); c = k;
    }
    acende();
  }
  pa.onclick = ev => {
    const b = ev.target.closest('[data-e],[data-t],[data-k]'); if (!b) return;
    if (b.dataset.e) vai(JSON.parse(b.dataset.e)); else if (b.dataset.t) { if (b.dataset.t !== e.t) { vai({ t: b.dataset.t }, true); $('.pg-t .on', pa)?.focus({ preventScroll: true }); } }
    else { sessionStorage.setItem('corpus-focus', JSON.stringify({ kind: e.t, key: b.dataset.k })); location.hash = '#flashcards'; }
  };
  // passar pela lista acende a região no corpo
  const so = matchMedia('(hover:hover)').matches; if (so) { pa.onpointerover = ev => { const b = ev.target.closest('[data-e]'); if (!b || !c) return; const x = JSON.parse(b.dataset.e); c.acende([x.t === 'm' && x.g || x.r]); }; pa.onpointerout = ev => { if (ev.target.closest('[data-e]') && !ev.relatedTarget?.closest?.('[data-e]')) acende(); }; }
  const pop = () => { if (!v.isConnected || !/^#progresso$/.test(location.hash)) return; e = aqui(); pinta(true); }; addEventListener('popstate', pop);
  pinta(); if (!novato || totalTime() >= 60) { await respiro(); if (v.isConnected) await detalhe($('#pd', v), D); }
  return () => { removeEventListener('popstate', pop); c && c.solta(); };
}

// segundo plano: onde erra, sistemas que não aparecem no corpo, tempo e histórico
async function detalhe(v, D) {
  const st = S.st, MJ = await load('data/modules.json'), p = m => Math.min(100, (st.theory[m.id] || {}).p || 0), total = totalTime();
  const days = lastDays(28), seg = days.map(d => st.days[d] || 0), tot = seg.reduce((a, b) => a + b, 0), mx = teto(Math.max(...seg)), est = seg.filter(s => s >= 60).length;
  const dt = d => `${+d.slice(8)} de ${['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][d.slice(5, 7) - 1]}`;
  const T = accByTopic(3), erros = T.map(t => ({ ...t, e: t.n_ - t.ok })).filter(t => t.e > 0).sort((a, b) => (b.e + 1) / (b.n_ + 2) - (a.e + 1) / (a.n_ + 2)).slice(0, 5), pior = erros[0]; await respiro();
  const lidos = MJ.cats.map(c => { const ms = MJ.mods.filter(m => m.cat === c.id); return { c, n: ms.length, ok: ms.filter(m => p(m) >= 90).length }; }).filter(x => x.n);
  const cs = allCards(), sis = {}; for (const c of cs) { const k = CATS[c.cat]; (sis[k] ||= [0, 0]); sis[k][1]++; if (st.srs[c.id]) sis[k][0]++; }
  const vistos = Object.values(sis).reduce((a, x) => a + x[0], 0), sq = ofensiva().n, R = retencao();
  const bloco = (t, h) => h ? `<details class="mais"><summary>${t}</summary>${h}</details>` : '', hoje = `hoje, ${fmtMin(seg[27])}`, num = (a, b) => `<div><dt>${b}</dt><dd class="num">${a}</dd></div>`;
  const sim = D.fora.filter(f => f.visto), nao = D.fora.filter(f => !f.visto);
  v.innerHTML = `<div class="duas"><section><h2>Onde você mais erra</h2>${pior ? erros.map(t => lin(t.n, `${t.e} ${t.e === 1 ? 'erro' : 'erros'} em ${t.n_}`, t.go)).join('') + `<a class="btn" href="${pior.go}">Treinar o primeiro</a>` : `<p class="mut">${T.length ? 'Nenhum erro nas últimas respostas.' : 'Aparece quando um assunto tiver três respostas.'}</p>`}</section>
    <section><h2>Órgãos, nervos e regiões</h2>${sim.map(f => lin(f.nome, `${f.ok} de ${f.n}`, '#flashcards-' + f.d)).join('')}${nao.length ? `<p class="zer">${sim.length ? 'Sem começar: ' : ''}${nao.map((f, i) => `<a href="#flashcards-${f.d}">${sim.length || i ? f.nome[0].toLowerCase() + f.nome.slice(1) : f.nome}</a>`).join(', ')}.</p>` : ''}</section></div>
  <section class="tmp"><h2>Tempo de estudo</h2><div class="tmp-n"><p class="gg num">${fmtMin(tot)}</p><p class="mut">em quatro semanas</p></div>
    <figure><div class="brs" role="img" aria-label="Tempo de estudo por dia nas últimas quatro semanas: ${est} ${est === 1 ? 'dia' : 'dias'} com estudo, ${fmtMin(Math.max(...seg))} no maior.">${[mx, mx / 2].map((s, i) => `<span class="gr" data-h="${horas(s)}" style="bottom:${i ? 50 : 100}%"></span>`).join('')}${seg.map((s, i) => `<i class="${i === 27 ? 'hoje' : ''}" data-d="${i}"><b style="height:${s ? Math.max(3, 100 * s / mx) : 0}%"></b></i>`).join('')}</div><figcaption><span>${dt(days[0])}</span><span id="dia">${hoje}</span></figcaption></figure>
  <dl class="nums">${num(fmtMin(weekStats().sec), 'nesta semana')}${num(sq, sq === 1 ? 'dia seguido' : 'dias seguidos')}${R.n >= 5 ? num(R.p + '%', 'dos cartões revistos você lembrou') : ''}</dl></section>
  <section class="det">
    ${bloco('Módulos lidos', lidos.map(x => lin(sisNome(x.c.n), `${x.ok} de ${x.n}`, '#teoria', `data-cat="${x.c.id}"`)).join(''))}
    ${bloco('Cartões por assunto', lin('Todos', `${vistos} de ${cs.length}`) + Object.entries(sis).map(([k, x]) => lin(k, `${x[0]} de ${x[1]}`)).join(''))}
    ${bloco('Simulados', st.quizzes.slice(0, 12).map(q => lin(q.title, `${q.ok} de ${q.n}`, q.items ? '#simulados-h' + q.id : '')).join(''))}
    ${bloco('Provas práticas', st.labRuns.slice(0, 12).map(r => lin(r.title, `${r.ok} de ${r.n}`)).join(''))}
    ${bloco('Desafios no Atlas', st.challenges.slice(0, 12).map(c => lin(c.label, `${c.score} pontos`)).join(''))}
    <p class="mut">Tempo total: <span class="num">${fmtMin(total)}</span></p>
  </section>`;
  // passar o dedo ou o mouse no gráfico mostra o dia
  const B = $('.brs', v), dia = $('#dia', v), ver = e => { const r = B.getBoundingClientRect(), i = Math.max(0, Math.min(27, Math.floor((e.clientX - r.left) / r.width * 28))); B.querySelector('.v')?.classList.remove('v'); B.querySelector(`[data-d="${i}"]`).classList.add('v'); dia.textContent = `${i === 27 ? 'hoje' : dt(days[i])}, ${fmtMin(seg[i])}`; };
  B.onpointermove = B.onpointerdown = ver; B.onpointerleave = e => { if (e.pointerType !== 'mouse') return; B.querySelector('.v')?.classList.remove('v'); dia.textContent = hoje; };
  $$('[data-cat]', v).forEach(a => a.onclick = () => sessionStorage.setItem('corpus-cat', a.dataset.cat));
}
