// Início: uma ação (os cartões de hoje), onde a leitura parou e uma figura do Atlas ligada ao estudo.
import { $, $$, esc, load, fmtMin, toast, todayKey, dayLabel, modal, suave } from '../core.js';
import { S, save, weekStats } from '../store.js';
import { buildBank, allCards, newToday, queue, isDue, ASSUNTOS, focoAtual, sistemasDoFoco } from '../srs.js';
import { estribo, muda } from '../estribo.js';
import { vitrine } from '../vitrine.js';

// O banco de cartões vem de uns 15 arquivos. Para a tela abrir sem esperar por ele, a conta de hoje sai do próprio progresso
// e do que foi anotado da última vez (total de cartões, respostas de cartões que não existem mais e peças do dia); quando o banco chega, confere.
const NOTA = 'corpus-inicio';
const nota = () => { try { return JSON.parse(localStorage.getItem(NOTA)) || {}; } catch { return {}; } };
const semBanco = () => allCards().length === S.st.custom.cards.length;
function conta(cs) {
  const st = S.st, now = Date.now(); let rv = 0, nw = 0;
  if (cs) for (const c of cs) { const s = st.srs[c.id]; if (!s) nw++; else if (isDue(s, now)) rv++; }
  if (!cs) { const A = nota(), orf = new Set(A.orf || []); let vistos = 0; for (const id in st.srs) if (!orf.has(id)) { vistos++; if (isDue(st.srs[id], now)) rv++; } nw = A.total ? Math.max(0, A.total + st.custom.cards.length - vistos) : Infinity; }
  const novos = Math.min(nw, Math.max(0, st.settings.newPerDay - newToday()));
  return { n: rv + novos, min: Math.max(1, Math.round((rv * 11 + novos * 25) / 60)) };
}
// dia vencido: o que já está marcado para os próximos sete dias, numa linha (o dia de estudo vira às 4 h)
function proximos() {
  const orf = new Set(nota().orf || []), H = 4 * 36e5, D = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - H); d.setDate(d.getDate() + i + 1); return { k: todayKey(d), n: 0 }; }), por = Object.fromEntries(D.map(d => [d.k, d]));
  for (const id in S.st.srs) if (!orf.has(id)) { const d = por[todayKey(new Date(S.st.srs[id].d - H))]; if (d) d.n++; }
  const max = Math.max(...D.map(d => d.n)); if (!max) return { ol: '', am: 0 };
  return { am: D[0].n, ol: `<ol class="prox" aria-label="Revisões marcadas para os próximos dias"><li class="hoje"><i></i><b></b><span>hoje</span></li>${D.map(d => `<li${d.n ? '' : ' class="z"'}><i style="--k:${Math.sqrt(d.n / max).toFixed(2)}"></i><b class="num">${d.n || ''}</b><span>${dayLabel(d.k)}</span></li>`).join('')}</ol>` };
}
const chamada = ({ n, min }, px = n ? 0 : proximos()) => `<h1>${n ? `${n} ${n === 1 ? 'cartão' : 'cartões'} <br>para hoje` : 'Tudo em dia'}</h1>${n ? '' : px.ol}
    <div class="ini-b">${n ? `<a class="btn p lg" href="#flashcards-tudo">Revisar agora</a>${min > 14 ? `<a class="btn lg dez" href="#flashcards-dez">Só 10 minutos</a>` : ''}<span class="mut">${min} ${min === 1 ? 'minuto' : 'minutos'}${min > 14 ? ' no total' : ''}</span>` : `<a class="btn p lg" href="#flashcards">Estudar mais</a>${px.am ? `<span class="mut">amanhã, ${px.am} ${px.am === 1 ? 'cartão' : 'cartões'}</span>` : ''}`}</div>`;

// ---------- o que você está vendo na faculdade ----------
const CHECK = '<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.500 4.800 4.800L19 7.500"/></svg></i>';
const lista = sel => `<div class="ass" role="group" aria-label="Assuntos">${ASSUNTOS.map(([k, n]) => `<button data-k="${k}" aria-pressed="${sel.has(k)}"><span>${n}</span>${CHECK}</button>`).join('')}</div>`;
const nomes = L => L.length > 2 ? `${L[0][1]} e mais ${L.length - 1}` : L.map(a => a[1]).join(', ');
// marca e desmarca, com o Estribo reagindo a cada escolha
function escolhe(raiz, sel, ao) {
  const bx = raiz.querySelector('.etb'); let t = 0;
  raiz.querySelectorAll('.ass button').forEach(b => b.onclick = () => { const k = b.dataset.k, on = !sel.has(k); on ? sel.add(k) : sel.delete(k); b.setAttribute('aria-pressed', on); ao(on && ASSUNTOS.find(a => a[0] === k)); if (on && bx) { muda(bx, 'festa'); clearTimeout(t); t = setTimeout(() => bx.isConnected && muda(bx, 'oi'), 1500); } });
}
const grava = sel => { S.st.settings.foco = ASSUNTOS.map(a => a[0]).filter(k => sel.has(k)); save(); };
const liga = e => { if (e) e.onclick = async () => { e.disabled = true; try { const { signIn } = await import('../cloud.js'); await signIn(); } catch (x) { toast('Não foi possível entrar: ' + (x.code || x.message || x)); } e.disabled = false; }; };
let pulou = false; const estreia = () => !pulou && !S.st.settings.foco && !Object.keys(S.st.srs).length && !Object.values(S.st.theory).some(t => t.p) && !S.st.quizzes.length && !S.st.labRuns.length;
function visita(v) {
  const sel = new Set(); document.body.classList.add('visita');
  v.innerHTML = `<div class="pv"><div class="pv-f"><div class="pv-e">${estribo('oi')}<p class="fala" aria-live="polite">Oi, eu sou o Estribo.</p></div></div><div class="pv-t"><h1>O que você está vendo na faculdade?</h1><p class="mut">Os cartões novos saem daqui. Dá para trocar quando quiser.</p>${lista(sel)}<footer><button class="btn p lg" disabled>Escolha um assunto</button><div><button class="btn g" id="tudo">Quero ver de tudo</button>${S.cloud && !S.uid && !S.conta ? '<button class="btn g" id="entrar">Já tenho conta</button>' : ''}</div></footer></div></div>`;
  const b = $('footer .btn.p', v), f = $('.fala', v), fim = () => { pulou = true; document.body.classList.remove('visita'); suave(() => render(v)); };
  escolhe(v, sel, a => { const n = sel.size; b.disabled = !n; b.textContent = !n ? 'Escolha um assunto' : n === 1 ? 'Começar com este' : `Começar com estes ${n}`; f.textContent = a ? n === 1 ? `${a[1]}? Boa!` : n === 2 ? 'Esses dois, então.' : 'Você está animado!' : n ? 'Sem problema.' : 'Escolha pelo menos um.'; f.classList.remove('nova'); f.offsetWidth; f.classList.add('nova'); });
  b.onclick = () => { grava(sel); fim(); }; $('#tudo', v).onclick = () => { grava(new Set()); fim(); };
  liga($('#entrar', v));
  return () => document.body.classList.remove('visita');
}
// trocar depois: a mesma lista, numa folha; o Estribo confirma o que mudou
function troca(v) {
  const sel = new Set(S.st.settings.foco || []), antes = [...sel].join(), m = modal(`<div class="tr-a"><div class="tr-e">${estribo('oi')}</div><div><h2>Mudou de assunto?</h2><p class="mut">Os cartões novos passam a sair daqui. As revisões do que você já viu continuam.</p></div></div>${lista(sel)}<div class="row"><button class="btn g" data-close>Cancelar</button><span class="sp"></span><button class="btn p" id="ok">Pronto</button></div>`), r = m.el;
  escolhe(r, sel, () => { }); r.querySelector('#ok').onclick = () => { grava(sel); m.close(); if ([...S.st.settings.foco].join() === antes) return; suave(() => render(v)); avisa(sel.size ? `Agora é ${nomes(focoAtual())}` : 'Agora é de tudo um pouco', 'As revisões continuam as mesmas'); };
}
function avisa(t, s) { document.querySelector('.eav')?.remove(); const e = document.createElement('div'); e.className = 'eav'; e.setAttribute('role', 'status'); e.innerHTML = `${estribo('festa')}<p><b>${esc(t)}</b><span>${esc(s)}</span></p>`; document.body.append(e); setTimeout(() => { e.classList.add('vai'); setTimeout(() => e.remove(), 400); }, 3600); }

export async function render(v) {
  if (estreia()) return visita(v);
  const st = S.st, falta = semBanco(), [M, F] = await Promise.all([load('data/inicio.json').catch(() => load('data/modules.json')), load('data/figuras.json').catch(() => ({}))]);
  let cs = falta ? null : allCards(), c = conta(cs);
  // leitura: o último módulo aberto, se não terminou, ou o próximo não lido
  const p = id => (st.theory[id] || {}).p || 0, ult = st.last && String(st.last.route).startsWith('teoria-') ? M.mods.find(m => 'teoria-' + m.id === st.last.route) : null;
  const emAnd = M.mods.filter(m => p(m.id) > 0 && p(m.id) < 90).sort((a, b) => st.theory[b.id].t - st.theory[a.id].t)[0];
  const sF = sistemasDoFoco(), m = (ult && p(ult.id) < 90 && (!sF.size || sF.has(ult.cat)) && ult) || (!emAnd || !sF.size || sF.has(emAnd.cat) ? emAnd : null) || M.mods.find(m => sF.has(m.cat) && p(m.id) < 90) || M.mods.find(m => p(m.id) < 90) || M.mods[0], fA = focoAtual();
  // vitrine: primeiro as peças que estão nos cartões de hoje, depois a do sistema em leitura, depois as outras
  const Z = F._vitrine || {}, doDia = () => new Set(queue(cs, { foco: true }).slice(0, Math.max(c.n, 1)).map(x => x.k)); let hoje = cs ? doDia() : new Set(nota().hoje || []);
  const ordem = () => { const peso = i => hoje.has(Z[i].k) ? 0 : Z[i].sis === m.cat ? 1 : 2; return Object.keys(Z).sort((a, b) => peso(a) - peso(b)); };
  const wk = weekStats();
  let abre = false; try { abre = !sessionStorage.getItem('corpus-abriu'); sessionStorage.setItem('corpus-abriu', 1); } catch { }
  v.innerHTML = `<div class="ini${abre ? ' chega' : ''}"><section class="ini-a"><div id="hj">${chamada(c)}</div>
    <nav class="lista" aria-label="Seguir estudando">
      <a class="lin seg-l" href="#teoria-${m.id}"${p(m.id) ? ` style="--p:${p(m.id)}%"` : ''}><span>${p(m.id) ? 'Continuar' : 'Ler'}</span><b>${esc(m.t)}</b><span class="num">${p(m.id) ? p(m.id) + '%' : m.min + ' min'}</span></a>
      <button class="lin foc" id="foc"><span>Vendo agora</span><b>${fA.length ? esc(nomes(fA)) : 'De tudo um pouco'}</b><span class="num">Trocar</span></button>
      ${wk.sec > 59 ? `<a class="lin" href="#progresso"><span>Esta semana</span><b>${fmtMin(wk.sec)} de estudo</b><span class="num"></span></a>` : ''}
      ${S.cloud && !S.uid && !S.conta ? '<button class="ini-c" id="entrar">Entrar com Google</button>' : ''}
    </nav></section><div class="peca" id="pc"></div></div>`;
  $('#foc', v).onclick = () => troca(v);
  liga($('#entrar', v));
  // o 3D (pesado) espera o banco: primeiro o que serve para estudar
  const banco = falta ? buildBank().catch(() => null) : null;
  const vt = await vitrine($('#pc', v), ordem(), q => hoje.has(q.k) ? 'Está nos cartões de hoje' : 'Ver no Atlas', banco);
  const anota = () => { const ids = new Set(cs.map(x => x.id)); try { localStorage.setItem(NOTA, JSON.stringify({ total: cs.length - S.st.custom.cards.length, orf: Object.keys(S.st.srs).filter(i => !ids.has(i)), hoje: Object.values(Z).map(z => z.k).filter(k => hoje.has(k)) })); } catch { } };
  if (banco) banco.then(b => {
    if (!b || !v.isConnected) return; cs = allCards(); const era = c.n; c = conta(cs); hoje = doDia(); anota(); if (c.n !== era || !c.n) { const h = chamada(c), x = $('#hj', v); if (x.dataset.h !== h) { x.dataset.h = h; x.innerHTML = h; } }
    vt.ordena(ordem());
  });
  else (window.requestIdleCallback || setTimeout)(anota);
  return vt;
}
