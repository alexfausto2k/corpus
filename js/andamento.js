// Guarda um simulado ou uma prova prática em andamento neste aparelho, fora do estado principal do estudante.
import { esc } from './core.js';
import { hoje, nomeMod } from './guia.js';
import { voltaGuia } from './srs.js';
import { novosT, pl } from './guia_ui.js';

const K = 'corpus-andamento-', VALE = 14 * 864e5;
export const andamento = nome => ({
  le() { try { const x = JSON.parse(localStorage.getItem(K + nome)); return x && Date.now() - x.t < VALE ? x : null; } catch { return null; } },
  grava(o) { try { localStorage.setItem(K + nome, JSON.stringify({ ...o, t: Date.now() })); } catch { } },
  apaga() { try { localStorage.removeItem(K + nome); } catch { } }
});
// Relógio que só anda com a tela à vista: ligação, troca de aba ou aparelho bloqueado não gastam o tempo da prova.
export function relogio(passa) {
  let ant = Date.now(); const volta = () => { ant = Date.now(); };
  const id = setInterval(() => { const agora = Date.now(), d = Math.min(2, (agora - ant) / 1000); ant = agora; if (!document.hidden) passa(d); }, 500);
  document.addEventListener('visibilitychange', volta);
  return () => { clearInterval(id); document.removeEventListener('visibilitychange', volta); };
}
export const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------- o dia do guia: o que ficou feito e o próximo passo ----------
export const nomeTarefa = x => { const m = nomeMod(x.mods[0]); return x.aq ? 'Aquecer com os cartões que você mais errou' : x.tipo === 'ler' ? x.leve ? `Ler só a revisão final de ${m}` : `Ler ${m}` : x.tipo === 'novos' ? `${novosT(x)}, de ${m}` : x.tipo === 'conf' ? `Conferir o que você já sabe de ${m}` : x.tipo === 'sim' ? `${pl(x.n, 'questão', 'questões')}${x.mods.length === 1 ? ' de ' + m : ' da prova'}` : x.tipo === 'prat' ? `Prova prática com ${x.n} estações` : `Revisar ${pl(x.n, 'cartão', 'cartões')}`; };
export const nomeVolta = () => voltaGuia() === '#inicio' ? 'Voltar ao Início' : 'Voltar ao guia';
// passo seguinte do dia, depois do que acabou de ser feito (uma tarefa pela metade não é oferecida de novo a quem acabou de sair dela)
export function proximoPasso(agora) { const h = hoje(); if (!h || !h.itens.length) return null; const L = h.itens.filter(x => !x.ok && x.id !== agora); return { pronto: h.pronto, item: L[0] || null }; }
// t: a frase do passo seguinte; b: os botões (o principal começa o passo; fraco = já há outro botão principal na tela, e o passo vira só um link na frase)
export function aSeguir(agora, fraco = false) {
  const p = proximoPasso(agora), x = p && p.item, v = `<a class="btn ${x || fraco ? 'g' : 'p lg'}" href="${voltaGuia()}">${nomeVolta()}</a>`;
  return { t: x ? `<p class="gsg">A seguir<b>${fraco ? `<a href="${x.rota}">${esc(nomeTarefa(x))}</a>` : esc(nomeTarefa(x))}</b></p>` : p && p.pronto ? '<p class="gsg"><b>O dia de hoje está feito.</b></p>' : '', b: (x && !fraco ? `<a class="btn p lg" href="${x.rota}">Começar, ${x.min} min</a>` : '') + v, item: x };
}
