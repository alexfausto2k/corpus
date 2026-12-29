// Onde um nome é explicado dentro de um resumo. Usado pelo leitor (vaiAoTermo em teoria.js), pelos geradores do índice
// (oficina/busca_termos.py e oficina/onde_resumo.py) e pela conferência (oficina/testes/termos.py): os quatro veem o mesmo lugar.
// Sem import nem DOM próprio: os geradores carregam este arquivo sozinho numa página em branco.
export const simples = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// como simples(), mas com a pontuação marcada por "|": "Rins: posição, fáscia" → " rins | posicao | fascia "
const marcado = t => ` ${String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036fºª]/g, '').replace(/[\s\-–“”"'‘’]+/g, ' ').replace(/[^a-z0-9 ]+/g, ' | ').replace(/\s+/g, ' ').trim()} `;
// singular e plural de uma palavra
const LIGA = 'de|da|do|das|dos|e|o|a|os|as|ao|aos|no|na|nos|nas|em|com|por|pelo|pela|pelos|pelas|para|sob|sobre|entre|ate|cada|um|uma|seu|sua|seus|suas|osso|ossos|musculo|musculos', ELOS = new Set(LIGA.split('|'));
const flexao = w => { if (ELOS.has(w) || w.length < 3 || /\d/.test(w)) return w; const [r, f] = [[/(ao|oes|aes|aos)$/, 'ao|oes|aes|aos'], [/(al|ais)$/, 'al|ais'], [/(el|eis)$/, 'el|eis'], [/(m|ns)$/, 'm|ns'], [/([rz])(es)?$/, '$1(?:es)?'], [/s?$/, 's?']].find(([r]) => r.test(w)); return w.replace(r, f.includes('|') ? `(?:${f})` : f); };
const QUAL = 'medial|mediais|lateral|laterais|anterior|anteriores|posterior|posteriores|superior|superiores|inferior|inferiores|maior|maiores|menor|menores|externo|externa|externos|externas|interno|interna|internos|internas|medio|media|medios|medias|longo|longa|curto|curta|profundo|profunda|superficial|superficiais|comum|comuns|proprio|propria|transverso|transversa|obliquo|obliqua|reto|cribriforme|perpendicular|palmar|plantar|do|da|dos|das|de|em';
const jaR = new Map();
function formas(n) {
  let x = jaR.get(n); if (x) return x; const W = n.split(' '), F = W.map(flexao), miolo = F.join(' (?:\\| )?'), depois = W.length < 2 ? `(?! (?:${QUAL}) )` : '';
  x = {
    ha: new RegExp(` ${miolo}(?= )`), igual: new RegExp(`^ (?:\\d+ (?:\\| )?|o |a |os |as )?${miolo}(?: \\|)? $`),
    comeca: new RegExp(`^ (?:\\d+ (?:\\| )?|o |a |os |as |osso )?${miolo}(?= )${depois}`),
    livre: new RegExp(`(?:^| \\|| (?:e|o|a|os|as|osso|ossos|musculo|musculos|um|uma|entre|com|cada|seu|sua)) ${miolo}(?= )${depois}`), // o nome por inteiro, não "tela corioide" nem "cavidade nasal"
    parte: new RegExp(` (?:${LIGA}) ${miolo}(?= )${depois}`), // "ramo do nervo x"
    junto: W.length > 1 && new RegExp(' ' + F.join(' (?:[a-z0-9]+ |\\| ){0,4}') + ' '),
  };
  jaR.set(n, x); return x;
}
// textos de um resumo, lidos uma vez só: título (3), negrito e primeira coluna (2), texto (1)
const SEL = 'h2,h3,h4,b,strong,th,td,p,li,figcaption', lidos = new WeakMap();
// "9<br>" e o número da seção colam na palavra seguinte ("6Baço")
const texto = e => { let t = e.textContent; if (e.querySelector('br')) { const c = e.cloneNode(true); c.querySelectorAll('br').forEach(b => b.replaceWith(' ')); t = c.textContent; } return e.tagName === 'H2' ? t.replace(/^\s*\d+(?=\D)/, '') : t; };
const secao = y => (y.closest('section')?.querySelector('h2')?.textContent || '').trim();
export function le(raiz) {
  let L = lidos.get(raiz); if (L && L.n === raiz.childNodes.length) return L; const T = new Map(); L = [];
  for (const e of raiz.querySelectorAll(SEL)) {
    const g = e.tagName, s = e.closest('section'); let q = T.get(s); if (q === undefined) { const h = s ? secao(e) : ''; T.set(s, q = /^\d*\s*(quest|gabarito|refer[eê]ncias?\s*(bibliogr|$)|sum[aá]rio)/i.test(h) ? 2 : !h || /revis[aã]o final|^\S?\d*\s*roteiro/i.test(h) ? 1 : 0); }
    if (e.closest('.meta') || g === 'P' && /^\s*(No )?Atlas:/.test(e.textContent)) continue; // fontes do resumo e linha de atalhos do Atlas
    const x = texto(e), t = marcado(x), nv = /^H/.test(g) ? 3 : /^(B|STRONG|TH)$/.test(g) || g === 'TD' && !e.previousElementSibling ? 2 : 1;
    // negrito que abre o parágrafo ou a célula é definição; no meio da frase, é menção
    const def = nv > 2 || g === 'TH' || g === 'TD' || !!e.parentElement && t.length > 2 && marcado(texto(e.parentElement)).startsWith(t.trimEnd());
    L.push({ e, t, s: nv > 1 && t.includes('|') ? marcado(x.replace(/\([^)]*\)/g, ' ')) : t, nv, q, def, sub: /^H[34]$/.test(g) });
  }
  L.n = raiz.childNodes.length; lidos.set(raiz, L); return L;
}
// nota de um trecho: título > negrito que define > célula > menção no texto; resumo da abertura e revisão final valem menos
const NOTA = { 3: [100, 90, 72, 46, 14], 2: [82, 64, 56, 42, 12], 1: [60, 52, 40, 34, 10] };
const nota = (x, r) => { if (!r.ha.test(x.t)) return 0; const N = NOTA[x.nv], v = r.igual.test(x.s) ? N[0] : r.comeca.test(x.t) ? N[1] : r.livre.test(x.t) ? N[2] - (x.sub ? 4 : 0) : r.parte.test(x.t) ? N[3] : N[4]; return v - (x.def || x.nv < 2 || v < 50 ? 0 : v > 80 ? 12 : 6) - (x.q && v > 16 ? Math.min(30, v - 16) : 0); };
// { e: elemento, v: nota, q: 'questões' | 'junto' | '' }. so: só a explicação (nunca as questões do fim nem o nome dentro de outro)
export function acha(raiz, nome, so) {
  const n = simples(nome); if (!n) return {}; const r = formas(n), L = le(raiz); let b = null, v = 0;
  for (const x of L) if (x.q < 2) { const k = nota(x, r); if (k > v) { v = k; b = x; } }
  if (v >= 20 || so) return v >= 16 ? { e: b.e, v, q: '' } : {};
  // o texto junta nomes ("polpa vermelha e branca"): vale o menor trecho com as palavras em ordem e quase juntas
  if (r.junto) { const J = L.filter(x => x.q < 2 && r.junto.test(x.t)).sort((a, b) => a.t.length - b.t.length)[0]; if (J) return { e: J.e, v: 19, q: 'junto' }; }
  if (b) return { e: b.e, v, q: 'dentro de outro nome' };
  for (const x of L) { const k = nota(x, r); if (k > v) { v = k; b = x; } } return b ? { e: b.e, v: 1, q: 'questões' } : {};
}
// quantas vezes o nome aparece na explicação, com peso de título e negrito (para escolher o módulo que mais fala dele)
export function peso(raiz, nome) { const r = formas(simples(nome)); let s = 0; for (const x of le(raiz)) if (x.q < 2 && nota(x, r) >= 16) s += x.nv === 3 ? 6 : x.nv === 2 ? 3 : 1; return s; }
