// Aba Cadáver: flashcards que seguem o roteiro do baralho ComprehensiveCadaver, em português.
import { $, $$, esc, ic, tile } from '../core.js';
import { buildBank, decks, CADAVER, allCards, mistura } from '../srs.js';
import { study, browse, tres, lgd } from './flashcards.js';

const COR = { fotos: 'neuroanatomia', 'at-ne': 'neuroanatomia', 'at-vi': 'cardiovascular', 'bl-tor': 'cardiovascular', 'bl-abd': 'digestorio', 'bl-pel': 'urinario', embrio: 'topografica', fibras: 'nervoso', niveis: 'nervoso', auton: 'nervoso', clinica: 'topografica', forames: 'esqueletico', musculos: 'muscular' };

export async function render(v, arg) {
  await buildBank();
  const D = decks().filter(d => d.aba === 'cadaver'), todos = mistura(allCards().filter(c => c.reg === 'cadaver'));
  if (arg === 'tudo') return study(v, { id: 'cv-tudo', n: 'Cadáver · tudo', cards: todos }, '#cadaver');
  const d = arg && D.find(x => x.id === 'cv-' + arg); if (d) return study(v, { ...d, n: `${d.grupo.startsWith('Conteúdo') ? '' : d.grupo + ' · '}${d.n}` }, '#cadaver');
  const T = tres(todos), nome = id => id.slice(3);
  const cor = id => COR[id] || (id.startsWith('ac-') ? 'esqueletico' : id.startsWith('at-') ? 'muscular' : 'topografica');
  const row = d => { const t = tres(d.cards), id = nome(d.id); return `<div class="drow">${tile(cor(id))}<div><b>${esc(d.n)}</b><span class="d">${esc(d.d)} · ${d.cards.length} cartões</span></div>${lgd(t)}<div class="acts"><a class="btn ${t.rv + t.ap ? 'p' : ''} s" href="#cadaver-${id}">${ic('play')}Estudar</a><button class="btn s g" data-browse="${d.id}">Ver cartões</button></div></div>`; };
  const G = [...new Set(CADAVER.map(x => x[3]))].map(g => [g, D.filter(d => d.grupo === g)]).filter(g => g[1].length);
  v.innerHTML = `<div class="head"><div class="t"><h1>Cadáver</h1><p>${todos.length} cartões em português que seguem o roteiro do baralho ComprehensiveCadaver. Nos cartões com imagem dá para responder digitando e marcar tempo de estação, como na prova.</p></div></div>
  <div class="card pad hoje" style="margin-bottom:8px"><div class="row"><div style="flex:1;min-width:200px">${lgd(T)}</div><a class="btn p" href="#cadaver-tudo">${ic('play')}Estudar tudo misturado</a></div></div>
  ${G.map(([g, ds]) => `<div class="sec"><h2>${esc(g)}</h2><span class="sp"></span><span class="mut sm">${ds.reduce((a, d) => a + d.cards.length, 0)} cartões</span></div><div class="card decklist">${ds.map(row).join('')}</div>`).join('')}
  <p class="xs mut" style="margin-top:18px;max-width:70ch">Roteiro de estruturas: baralho ComprehensiveCadaver, de Mark Abbott. Os textos são próprios, com os pontos principais conferidos no Moore. As imagens são do Atlas 3D do Corpus (malhas BodyParts3D, CC BY-SA 2.1 JP) ou têm licença aberta, com o crédito no cartão. As fotos de atlas comerciais ficaram de fora.</p>
  <p class="xs mut" style="max-width:70ch"><b>Fotos de peças:</b> BlueLink, University of Michigan Medical School, © B. Kathleen Alsup e Glenn M. Fox, todos os direitos reservados. Usadas aqui só para estudo, sem fins comerciais, com crédito e aviso aos autores. Foram modificadas: destaques e linhas do baralho ComprehensiveCadaver, recorte e textos em português deste site. Não as copie para uso comercial nem para IA generativa. <a href="https://sites.google.com/a/umich.edu/bluelink/" target="_blank" rel="noopener">Site da BlueLink</a></p>`;
  $$('[data-browse]', v).forEach(b => b.onclick = () => browse(D.find(d => d.id === b.dataset.browse)));
}
