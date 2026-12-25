// Aba Cadáver: flashcards que seguem o roteiro do baralho ComprehensiveCadaver, em português.
import { esc, abas } from '../core.js';
import { buildBank, decks, CADAVER, allCards, mistura } from '../srs.js';
import { study, tres, linha, colunas, pendentes } from './flashcards.js';

export async function render(v, arg) {
  await buildBank();
  const D = decks().filter(d => d.aba === 'cadaver'), todos = mistura(allCards().filter(c => c.reg === 'cadaver'));
  if (arg === 'tudo') return study(v, { id: 'cv-tudo', n: 'Cadáver · tudo', cards: todos }, '#cadaver');
  const d = arg && D.find(x => x.id === 'cv-' + arg); if (d) return study(v, { ...d, n: d.n }, '#cadaver');
  const T = tres(todos), due = T.rv + T.ap, CN = { 'Identificação · Atlas 3D': 'Identificação no Atlas' };
  const G = [...new Set(CADAVER.map(x => x[3]))].map(g => [CN[g] || g, pendentes(D.filter(d => d.grupo === g)).map(d => linha({ ...d, n: d.n.replace(/^Peças · /, '') }, '#cadaver-' + d.id.slice(3))).join('')]).filter(g => g[1]);
  v.innerHTML = `<h1>Praticar</h1>${abas('cadaver')}
  <div class="hj"><p class="g">${due ? `${due} para hoje` : `${todos.length} cartões`}</p><a class="btn p" href="#cadaver-tudo">${due ? 'Revisar agora' : 'Estudar misturado'}</a></div>
  ${colunas(G)}
  <details class="notas-f"><summary>Fontes e créditos das imagens</summary>
  <p class="xs mut" style="margin-top:18px;max-width:70ch">Roteiro de estruturas: baralho ComprehensiveCadaver, de Mark Abbott. Os textos são próprios, com os pontos principais conferidos no Moore. As imagens são do Atlas 3D do Corpus (malhas BodyParts3D, CC BY-SA 2.1 JP) ou têm licença aberta, com o crédito no cartão. As fotos de atlas comerciais ficaram de fora.</p>
  <p class="xs mut" style="max-width:70ch"><b>Fotos de peças:</b> BlueLink, University of Michigan Medical School, © B. Kathleen Alsup e Glenn M. Fox, todos os direitos reservados. Usadas aqui só para estudo, sem fins comerciais, com crédito e aviso aos autores. Foram modificadas: destaques e linhas do baralho ComprehensiveCadaver, recorte e textos em português deste site. Não as copie para uso comercial nem para IA generativa. <a href="https://sites.google.com/a/umich.edu/bluelink/" target="_blank" rel="noopener">Site da BlueLink</a></p></details>`;
}
