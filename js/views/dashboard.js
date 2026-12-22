// Início: uma ação (os cartões de hoje), onde a leitura parou e uma figura do Atlas ligada ao estudo.
import { $, esc, load, peca, fmtMin, toast } from '../core.js';
import { S, weekStats } from '../store.js';
import { buildBank, allCards, newToday, queue } from '../srs.js';

export async function render(v) {
  await buildBank();
  const st = S.st, M = await load('data/modules.json'), F = await load('data/figuras.json').catch(() => ({}));
  const now = Date.now(), cs = allCards(); let rv = 0, nw = 0;
  for (const c of cs) { const s = st.srs[c.id]; if (!s) nw++; else if (s.d <= now) rv++; }
  const novos = Math.min(nw, Math.max(0, st.settings.newPerDay - newToday())), n = rv + novos, min = Math.max(1, Math.round((rv * 11 + novos * 25) / 60));
  // leitura: o último módulo aberto, se não terminou, ou o próximo não lido
  const p = id => (st.theory[id] || {}).p || 0, ult = st.last && String(st.last.route).startsWith('teoria-') ? M.mods.find(m => 'teoria-' + m.id === st.last.route) : null;
  const emAnd = M.mods.filter(m => p(m.id) > 0 && p(m.id) < 90).sort((a, b) => st.theory[b.id].t - st.theory[a.id].t)[0];
  const m = (ult && p(ult.id) < 90 && ult) || emAnd || M.mods.find(m => p(m.id) < 90) || M.mods[0];
  // figura: uma estrutura que está nos cartões de hoje; se nenhuma tiver figura, a do sistema em leitura
  const hoje = new Set(queue(cs).slice(0, Math.max(n, 1)).map(c => c.k)); const cat = Object.keys(F).find(k => k === m.cat && hoje.has(F[k].k)) || Object.keys(F).find(k => hoje.has(F[k].k)), f = F[cat || m.cat];
  const wk = weekStats();
  v.innerHTML = `<div class="ini"><section class="ini-a"><div><h1>${n ? `${n} ${n === 1 ? 'cartão' : 'cartões'} <br>para hoje` : 'Tudo em dia <br>por hoje'}</h1>
    <div class="ini-b">${n ? `<a class="btn p lg" href="#flashcards-tudo">Revisar agora</a><span class="mut">${min} ${min === 1 ? 'minuto' : 'minutos'}</span>` : '<a class="btn p lg" href="#flashcards">Estudar mais</a>'}</div></div>
    <nav class="lista" aria-label="Seguir estudando">
      <a class="lin" href="#teoria-${m.id}"><span>${p(m.id) ? 'Continuar' : 'Ler'}</span><b>${esc(m.t)}</b><span class="num">${p(m.id) ? p(m.id) + '%' : m.min + ' min'}</span></a>
      ${wk.sec > 59 ? `<a class="lin" href="#progresso"><span>Esta semana</span><b>${fmtMin(wk.sec)} de estudo</b><span class="num"></span></a>` : ''}
      ${S.cloud && !S.uid ? '<button class="lin" id="entrar"><span>Conta</span><b>Entrar com Google</b><span class="num"></span></button>' : ''}
    </nav></section><div class="peca" id="pc"></div></div>`;
  peca($('#pc', v), cat || m.cat, { sub: cat ? 'Entre os cartões<br>de hoje' : 'Ver no Atlas', href: f ? '#atlas-' + f.k : '#atlas', topo: 0 });
  const e = $('#entrar', v); if (e) e.onclick = async () => { e.disabled = true; try { const { signIn } = await import('../cloud.js'); await signIn(); } catch (x) { toast('Não foi possível entrar: ' + (x.code || x.message || x)); } e.disabled = false; };
}
