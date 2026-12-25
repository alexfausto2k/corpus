// Início: uma ação (os cartões de hoje), onde a leitura parou e uma figura do Atlas ligada ao estudo.
import { $, esc, load, fmtMin, toast } from '../core.js';
import { S, weekStats } from '../store.js';
import { buildBank, allCards, newToday, queue, isDue } from '../srs.js';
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
const chamada = ({ n, min }) => `<h1>${n ? `${n} ${n === 1 ? 'cartão' : 'cartões'} <br>para hoje` : 'Tudo em dia <br>por hoje'}</h1>
    <div class="ini-b">${n ? `<a class="btn p lg" href="#flashcards-tudo">Revisar agora</a><span class="mut">${min} ${min === 1 ? 'minuto' : 'minutos'}</span>` : '<a class="btn p lg" href="#flashcards">Estudar mais</a>'}</div>`;

export async function render(v) {
  const st = S.st, falta = semBanco(), [M, F] = await Promise.all([load('data/inicio.json').catch(() => load('data/modules.json')), load('data/figuras.json').catch(() => ({}))]);
  let cs = falta ? null : allCards(), c = conta(cs);
  // leitura: o último módulo aberto, se não terminou, ou o próximo não lido
  const p = id => (st.theory[id] || {}).p || 0, ult = st.last && String(st.last.route).startsWith('teoria-') ? M.mods.find(m => 'teoria-' + m.id === st.last.route) : null;
  const emAnd = M.mods.filter(m => p(m.id) > 0 && p(m.id) < 90).sort((a, b) => st.theory[b.id].t - st.theory[a.id].t)[0];
  const m = (ult && p(ult.id) < 90 && ult) || emAnd || M.mods.find(m => p(m.id) < 90) || M.mods[0];
  // vitrine: primeiro as peças que estão nos cartões de hoje, depois a do sistema em leitura, depois as outras
  const Z = F._vitrine || {}, doDia = () => new Set(queue(cs).slice(0, Math.max(c.n, 1)).map(x => x.k)); let hoje = cs ? doDia() : new Set(nota().hoje || []);
  const ordem = () => { const peso = i => hoje.has(Z[i].k) ? 0 : Z[i].sis === m.cat ? 1 : 2; return Object.keys(Z).sort((a, b) => peso(a) - peso(b)); };
  const wk = weekStats();
  v.innerHTML = `<div class="ini"><section class="ini-a"><div id="hj">${chamada(c)}</div>
    <nav class="lista" aria-label="Seguir estudando">
      <a class="lin" href="#teoria-${m.id}"><span>${p(m.id) ? 'Continuar' : 'Ler'}</span><b>${esc(m.t)}</b><span class="num">${p(m.id) ? p(m.id) + '%' : m.min + ' min'}</span></a>
      ${wk.sec > 59 ? `<a class="lin" href="#progresso"><span>Esta semana</span><b>${fmtMin(wk.sec)} de estudo</b><span class="num"></span></a>` : ''}
      ${S.cloud && !S.uid && !S.conta ? '<button class="lin" id="entrar"><span>Conta</span><b>Entrar com Google</b><span class="num"></span></button>' : ''}
    </nav></section><div class="peca" id="pc"></div></div>`;
  const e = $('#entrar', v); if (e) e.onclick = async () => { e.disabled = true; try { const { signIn } = await import('../cloud.js'); await signIn(); } catch (x) { toast('Não foi possível entrar: ' + (x.code || x.message || x)); } e.disabled = false; };
  // o 3D (pesado) espera o banco: primeiro o que serve para estudar
  const banco = falta ? buildBank().catch(() => null) : null;
  const vt = await vitrine($('#pc', v), ordem(), q => hoje.has(q.k) ? 'Está nos cartões de hoje' : 'Ver no Atlas', banco);
  const anota = () => { const ids = new Set(cs.map(x => x.id)); try { localStorage.setItem(NOTA, JSON.stringify({ total: cs.length - S.st.custom.cards.length, orf: Object.keys(S.st.srs).filter(i => !ids.has(i)), hoje: Object.values(Z).map(z => z.k).filter(k => hoje.has(k)) })); } catch { } };
  if (banco) banco.then(b => {
    if (!b || !v.isConnected) return; cs = allCards(); const era = c.n; c = conta(cs); hoje = doDia(); if (c.n !== era) $('#hj', v).innerHTML = chamada(c);
    vt.ordena(ordem()); anota();
  });
  else (window.requestIdleCallback || setTimeout)(anota);
  return vt;
}
