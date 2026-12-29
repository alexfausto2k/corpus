// Aba Cadáver: flashcards que seguem o roteiro do baralho ComprehensiveCadaver, em português.
import { $, $$, esc, abas, pecaDe } from '../core.js';
import { buildBank, decks, CADAVER, allCards, mistura } from '../srs.js';
import { study, tres, linha, pendentes, hojeEm } from './flashcards.js';
import { palco, ligaLista, seletor } from '../palco.js';

// render que representa cada baralho, sempre do nosso Atlas (nunca uma foto da BlueLink):
// 'b:Escápula' = a imagem do cartão de identificação com essa resposta; 'm:' e 'vi:' = data/pecas.json; {f} = figura da interface
const CENA = {
  fotos: 'vi:coronaria-direita', 'bl-cab': 'm:temporal-musculo', 'bl-tor': 'vi:aorta-ascendente-arco', 'bl-abd': 'vi:figado', 'bl-pel': 'm:levantador-do-anus', 'bl-ms': 'm:trapezio',
  'at-ms': 'm:deltoide', 'at-mi': 'm:gluteo-maximo', 'at-tr': 'm:diafragma', 'at-cp': 'm:platisma', 'at-ne': 'n:cerebelo', 'at-vi': 'vi:pulmao-direito',
  'ac-cr': 'b:Osso temporal', 'ac-ms': 'b:Escápula', 'ac-mi': 'b:Osso do quadril', 'ac-tr': 'b:Sacro',
  embrio: 'vi:estomago', forames: 'b:Osso esfenoide', musculos: 'm:masseter', fibras: 'n:ponte', niveis: 'n:bulbo', auton: 'vi:traqueia', clinica: 'm:esternocleidomastoideo'
};
// ossos do 3D (js/giro.js) para os baralhos de acidentes
const OSSO3 = { 'b:Osso temporal': 'o:temporal', 'b:Escápula': 'o:escapula', 'b:Osso do quadril': 'o:osso-do-quadril', 'b:Sacro': 'o:sacro', 'b:Osso esfenoide': 'o:esfenoide' };
const PARTE = [['pecas', 'Peças reais', g => /foto|peças/i.test(g)], ['atlas', 'Atlas', g => /Atlas|Acidentes|ósseos/i.test(g)], ['conteudo', 'Conteúdo', () => true]];
let parte = '';

export async function render(v, arg) {
  await buildBank();
  const D = decks().filter(d => d.aba === 'cadaver'), todos = mistura(allCards().filter(c => c.reg === 'cadaver'));
  if (arg === 'tudo') return study(v, { id: 'cv-tudo', n: 'Cadáver · tudo', cards: todos }, '#cadaver');
  const d = arg && D.find(x => x.id === 'cv-' + arg); if (d) return study(v, { ...d, n: d.n }, '#cadaver');
  if (arg) { history.replaceState(null, '', '#cadaver'); document.body.classList.remove('focus'); document.body.dataset.v = 'cadaver'; }
  const T = tres(todos), due = T.rv + T.ap, sem = n => n.replace(/^Peças · /, '');
  const grupos = [...new Set(CADAVER.map(x => x[3]))], G = PARTE.map(p => [...p, []]); for (const g of grupos) G.find(p => p[2](g))[3].push([g, D.filter(d => d.grupo === g)]);
  const L = G.filter(p => p[3].some(g => g[1].length)), doP = p => p[3].flatMap(g => g[1]), cheio = ds => ds.reduce((a, d) => { const t = tres(d.cards), n = t.rv + t.ap; return n > a[0] ? [n, d] : a; }, [0, ds[0]])[1];
  const dono = id => L.find(p => doP(p).some(d => d.id === id)); if (!L.some(p => p[0] === parte)) parte = (due ? dono(cheio(D).id) : L.find(p => p[0] === 'atlas') || L[0])[0];
  v.innerHTML = `<div class="prt cad"><div class="prt-a"><h1>Praticar</h1>${abas('cadaver')}
  <div class="hj"><p class="g">${due ? `${due} para hoje` : `${todos.length} cartões`}</p><a class="btn p" href="#cadaver-tudo">${due ? 'Revisar agora' : 'Estudar misturado'}</a></div>
  <a class="plc-n" id="plcN" tabindex="-1" aria-hidden="true"></a></div>
  <div class="prt-p"><div id="plc"></div></div>
  <div class="prt-b">${seletor(L.map(p => [p[0], p[1], hojeEm(doP(p))]), parte)}<div class="grs">${L.map(p => `<section data-s="${p[0]}" class="${p[0] === parte ? 'on' : ''}"><h2>${p[1]}</h2><div>${p[3].map(([g, ds]) => `<div>${p[3].length > 1 ? `<h3>${/Acidentes|ósseos/i.test(g) ? 'Acidentes ósseos' : 'Identificação'}</h3>` : ''}${pendentes(ds).map(d => linha({ ...d, n: sem(d.n) }, '#cadaver-' + d.id.slice(3))).join('')}</div>`).join('')}</div></section>`).join('')}</div>
  <details class="notas-f"><summary>Fontes e créditos das imagens</summary>
  <p>Roteiro de estruturas: baralho ComprehensiveCadaver, de Mark Abbott. Os textos são próprios, com os pontos principais conferidos no Moore. As imagens são do Atlas 3D do Corpus (malhas BodyParts3D, CC BY-SA 2.1 JP) ou têm licença aberta, com o crédito no cartão. As fotos de atlas comerciais ficaram de fora.</p>
  <p><b>Fotos de peças:</b> BlueLink, University of Michigan Medical School, © B. Kathleen Alsup e Glenn M. Fox, todos os direitos reservados. Usadas aqui só para estudo, sem fins comerciais, com crédito e aviso aos autores. Foram modificadas: destaques e linhas do baralho ComprehensiveCadaver, recorte e textos em português deste site. Não as copie para uso comercial nem para IA generativa. <a href="https://sites.google.com/a/umich.edu/bluelink/" target="_blank" rel="noopener">Site da BlueLink</a></p></details></div></div>`;
  const P = palco($('#plc', v)); let cur = '';
  const cena = async id => { const c = CENA[id]; if (!c) return null; if (!c.startsWith('b:')) return (await pecaDe(c))?.img; return todos.find(x => /^at-/.test(x.dk) && x.b === c.slice(2) && x.img)?.img; };
  const muda = async id => {
    if (id === cur) return; const d = D.find(x => x.id === id); if (!d) return; cur = id;
    $$('.prt-b [data-d]', v).forEach(a => a.classList.toggle('foco', a.dataset.d === id)); const n = $('#plcN', v), t = tres(d.cards), h = t.rv + t.ap; n.innerHTML = `<b class="${sem(d.n).length > 24 ? 'lo' : ''}">${esc(sem(d.n))}</b><span>${dono(id)[1]}, ${h ? `${h} hoje` : `${d.cards.length} cartões`}</span>`; n.href = '#cadaver-' + id.slice(3); n.classList.remove('vem'); n.offsetWidth; n.classList.add('vem');
    const img = await cena(id.slice(3)); if (img && cur === id) { const c = CENA[id.slice(3)]; P.mostra({ img, r: OSSO3[c] || c }); }
  };
  const abre = k => { parte = k; $$('.assu button', v).forEach(b => b.setAttribute('aria-pressed', b.dataset.a === k)); $$('.grs section', v).forEach(s => s.classList.toggle('on', s.dataset.s === k)); muda(cheio(doP(L.find(p => p[0] === k))).id); };
  $$('.assu button', v).forEach(b => b.onclick = () => abre(b.dataset.a)); ligaLista(v, muda); abre(parte);
  return P.solta;
}
