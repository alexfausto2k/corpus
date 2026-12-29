// Busca global: índice de tudo que tem nome no Corpus e ordenação por relevância.
// Aceita sem acento, abreviação (m., n., a., v., lig., NC), plural, latim próximo do português e um erro de digitação.
import { load, norm, fatias, fonte, pecaDe } from './core.js';

const TIPOS = { m: 'musculo', mm: 'musculo', musculos: 'musculo', musculus: 'musculo', n: 'nervo', nn: 'nervo', nervos: 'nervo', nervus: 'nervo', a: 'arteria', aa: 'arteria', arterias: 'arteria', v: 'veia', vv: 'veia', veias: 'veia', vena: 'veia', lig: 'ligamento', ligg: 'ligamento', ligamentos: 'ligamento', ossos: 'osso', os: 'osso', par: 'nervo' };
const GENERO = new Set(['musculo', 'nervo', 'arteria', 'veia', 'ligamento', 'osso']);
const VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'o', 'e', 'em', 'com', 'the', 'of']);
const ROM = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
// nomes antigos ou populares → termo do Corpus
const SIN = { omoplata: 'escapula', peronio: 'fibula', perone: 'fibula', peroneiro: 'fibular', rotula: 'patela', cubito: 'ulna', cubital: 'ulnar', trompa: 'tuba uterina', amigdala: 'tonsila', faringea: 'faringe', gemeo: 'gastrocnemio', gemeos: 'gastrocnemio', panturrilha: 'gastrocnemio soleo', tornozelo: 'talus', costureiro: 'sartorio', supraespinhoso: 'supraespinal', supraespinhal: 'supraespinal', infraespinhoso: 'infraespinal', infraespinhal: 'infraespinal', supinator: 'supinador', aquiles: 'calcaneo', pomo: 'laringea', bacia: 'quadril pelve', ciatico: 'isquiatico', cerebro: 'telencefalo', barriga: 'abdome', renal: 'rim', cardiaco: 'coracao', hepatico: 'figado', triangulo: 'trigono', ecm: 'esternocleidomastoideo', willis: 'circulo arterial willis', lcr: 'liquor', timpano: 'timpanica', corda: 'prega', cordas: 'prega', ouvido: 'orelha', punho: 'carpo', ilio: 'quadril' };
// expressões inteiras → como aparecem no Corpus
const FRASE = { 'intestino delgado': 'jejuno ileo', 'sistema nervoso autonomo': 'sna' };
// conjuntos que se procuram pelo nome do grupo
const GRUPO = { 'quadriceps femoral': ['reto-femoral', 'vasto-lateral', 'vasto-medial', 'vasto-intermedio'], 'manguito rotador': ['supraespinal', 'infraespinal', 'redondo-menor', 'subescapular'], 'isquiotibiais jarrete': ['biceps-femoral', 'semitendineo', 'semimembranaceo'], 'pata de ganso': ['sartorio', 'gracil', 'semitendineo'] };
const limpa = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// forma aproximada: junta grafias (qu/ch/c, ph/f, y/i, dobradas, s- e es-) e tira o plural
const jaSom = new Map(), som = w => { let x = jaSom.get(w); if (x === undefined) { if (jaSom.size > 5000) jaSom.clear(); jaSom.set(w, x = soa(w)); } return x; };
const soa = w => { let x = w.replace(/ph/g, 'f').replace(/th/g, 't').replace(/y/g, 'i').replace(/k|ch|qu/g, 'c').replace(/ae|oe/g, 'e').replace(/z/g, 's').replace(/(.)\1+/g, '$1').replace(/^e(?=s[bcdfgmpqtv])/, ''); if (x.length > 3) x = x.replace(/(oes|aes|aos)$/, 'ao').replace(/ais$/, 'al').replace(/eis$/, 'el').replace(/ns$/, 'm').replace(/([aeio])s$/, '$1'); return x; };
function partes(txt, busca) {
  const L = limpa(txt).split(' ').filter(Boolean), out = [];
  L.forEach((w, i) => { if (VAZIAS.has(w)) return; if (w.length < 3 && TIPOS[w]) { if (i || L.length < 2) { if (busca && L.length < 2) out.push(w); else if (w === 'v') out.push(w); return; } out.push(TIPOS[w]); return; } out.push(TIPOS[w] || w); });
  return out;
}
// distância de edição com troca de letras vizinhas, limitada
function dist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9; let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; let min = i; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); min = Math.min(min, c[j]); } if (min > max) return 9; p2 = p; p = c; }
  return p[b.length];
}
// duas letras vizinhas trocadas de lugar e mais nada ("bicpes", "ulan", "rmi")
const trocada = (a, b) => { if (a.length !== b.length || a.length < 3) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return i < a.length - 1 && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); };
const comum = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
// quanto custa casar uma palavra digitada com uma palavra do nome (0 = igual)
function custo(q, w) {
  if (q === w.t) return 0; const s = som(q); if (s === w.s) return .4; if (w.t.startsWith(q)) return 1; if (s.length > 1 && w.s.startsWith(s)) return 1.2;
  if (trocada(q, w.t) || trocada(s, w.s)) return 2.2; if (q.length > 3 && w.t.includes(q)) return 2.4; const n = Math.min(s.length, w.s.length); if (n < 4) return 9;
  const d = dist(s, w.s, n > 7 ? 2 : 1); if (d < 9) return 2 + d; if (s.length > 4 && s.length < w.s.length) { const k = dist(s, w.s.slice(0, s.length), 1); if (k < 9) return 3.4; }
  const c = comum(s, w.s); return c >= 4 && c >= n * .62 ? 3.6 : 9;
}
const SIS = { mus: 'muscular', esq: 'esqueletico', ner: 'nervoso', car: 'cardiovascular', dig: 'digestorio', art: 'articular', gen: 'genital-masc', res: 'respiratorio', uri: 'urinario', end: 'endocrino', lin: 'linfatico', sen: 'sentidos' };
const PESO = { mod: 0, g: .3, f: .45, m: .1, nc: .1, s: .2, v: .3, a: .5, l: .6, n: .4, b: .35 };

// memória do custo de cada palavra digitada contra cada palavra do índice: as mesmas se repetem centenas de vezes
const memo = new Map(); function preco(q, w) { let M = memo.get(q); if (!M) { if (memo.size > 60) memo.clear(); memo.set(q, M = new Map()); } let x = M.get(w.t); if (x === undefined) M.set(w.t, x = custo(q, w)); return x; }

let IDX = null;
export function indice() { return IDX ||= monta().catch(e => { IDX = null; throw e; }); }
async function monta() {
  const [mu, la, ne, st, mods, man, vi, a3] = await Promise.all([load('data/muscles.json'), load('data/landmarks.json'), load('data/neuro.json'), load('data/structures.json'), load('data/modules.json'), load('atlas/manifest.json'), load('data/visceras.json'), load('data/acidentes3d.json')]);
  const rg = await load('data/regioes.json').catch(() => ({ grupos: {}, r: [] })), en = await load('data/encefalo.json').catch(() => ({ sulcos: [] })), lab = await load('data/lab.json').catch(() => ({ pecas: [] }));
  const txt = mods.mods.map(m => [m, JSON.stringify(m)]), modOf = tag => (txt.find(x => x[1].includes(tag)) || [{}])[0];
  const malhas = Object.values(man.groups).flatMap(g => g.meshes), sis = Object.fromEntries(malhas.map(m => [m.k, SIS[m.s]])), k3 = new Set(malhas.map(m => m.k)), IX = [], ja = new Map(), pausa = fatias(8); // uns 2 mil nomes, em fatias curtas
  // onde o resumo explica cada estrutura, e com que nome (campo onde, de oficina/onde_resumo.py)
  const onde = new Map(Object.entries(mods.onde || {}).flatMap(([m, L]) => L.map(l => { const [n, t] = l.split('>'); return [n, [m, t || n]]; })));
  // o mesmo nome com o mesmo destino entra uma vez só
  const add = x => { if (x.kind === 'v' && x.go.startsWith('#teoria-')) { const n = x.n.replace(/\s*\([^)]*\)/g, ''), o = onde.get(limpa(n)); if (o) x.go = '#teoria-' + o[0]; x.ach = '=' + (o ? o[1] : n); } const k = limpa(x.n.replace(/^(M|N|A|V)\. |^Osso /, '')) + (x.kind === 'mod' ? '|mod' : x.kind === 'a' || x.kind === 'l' ? '|' + x.t : ''); if (ja.has(k)) return; ja.set(k, 1); const f = s => [...new Set(partes(s))].map(t => ({ t, s: som(t) })); IX.push({ ...x, c: limpa(x.n), w: f(x.n), w2: f(`${x.al || ''} ${x.gen || ''}`) }); };
  add({ fg: 'geral', t: 'Prova e cronograma', n: 'Guia de estudos', al: 'prova cronograma plano calendario organizar', go: '#guia', kind: 'mod' });
  for (const m of mods.mods) { await pausa(); add({ fg: m.cat, t: 'Teoria', n: m.t, go: '#teoria-' + m.id, kind: 'mod' }); }
  for (const [g, n] of Object.entries(mu.grupos)) { await pausa(); const c = n.split(' · ').pop(); add({ fg: 'muscular', t: 'Teoria', n: 'Músculos: ' + c.charAt(0).toLowerCase() + c.slice(1), go: '#teoria-musculos-' + ({ ms: 'ms', mi: 'mi', tr: 'tronco' }[g.split('-')[0]] || 'cabeca'), kind: 'g' }); }
  for (const m of mu.m) { await pausa(); add({ t: 'Músculo ' + { ms: 'do membro superior', mi: 'do membro inferior', tr: 'do tronco', pc: 'do pescoço', cb: 'da cabeça' }[m.g.split('-')[0]], n: 'M. ' + m.n, al: (m.lat || '').replace(/^\S+\s/, '') + ' ' + Object.keys(GRUPO).filter(g => GRUPO[g].includes(m.id)).join(' '), gen: 'musculo', go: k3.has(m.id) ? '#atlas-' + m.id : '#flashcards', key: m.id, kind: 'm', fg: 'muscular', pc: 'm:' + m.id }); }
  for (const n of ne.nc) { await pausa(); add({ t: 'Nervo craniano', n: `Nervo ${n.nome.toLowerCase()} (NC ${n.n})`, al: `nc par craniano ${ROM.indexOf(n.n.toLowerCase()) + 1}`, gen: 'nervo', go: '#flashcards', key: 'nc' + n.n, kind: 'nc', fg: 'nervoso' }); }
  for (const p of ne.plexos) for (const [n] of p.ramos) { await pausa(); add({ t: p.n, n, al: p.n, gen: /nervo/i.test(n) ? 'nervo' : '', go: '#flashcards', key: norm(n), kind: 'nc', fg: 'nervoso' }); }
  for (const [k, v] of Object.entries(st.s)) if (k3.has(k)) { await pausa(); add({ t: 'Atlas', n: v.n, al: v.lat, go: '#atlas-' + k, kind: 's', key: k, fg: sis[k] }); }
  for (const x of vi.v) { await pausa(); const m = modOf('tab:visc:' + x.g); add({ fg: m.cat, t: vi.grupos[x.g], n: x.n, go: x.k3 && k3.has(x.k3) ? '#atlas-' + x.k3 : '#teoria-' + (m.id || ''), kind: 'v', pc: 'vi:' + x.id }); }
  for (const p of ne.p) { await pausa(); add({ t: p.grp, n: p.n, go: '#flashcards', kind: 'n', key: p.id, fg: 'nervoso', pc: 'n:' + p.id }); }
  for (const l of la.l) { await pausa(); add({ t: 'Acidente ósseo, ' + l.osso.toLowerCase(), n: l.n, al: l.osso, go: a3.a[l.id] ? '#atlas-acid:' + l.id : '#flashcards', kind: a3.a[l.id] ? 'a' : 'l', key: l.id, fg: 'esqueletico', pc: 'l:' + l.id }); }
  for (const x of rg.r) { await pausa(); const m = modOf('tab:topo:' + x.g); add({ fg: 'topografica', t: rg.grupos[x.g], n: x.n, go: '#teoria-' + (m.id || ''), kind: 'v' }); }
  for (const s of en.sulcos || []) { await pausa(); add({ t: 'Sulco do cérebro', n: s.n, go: '#atlas-sulco:' + s.id, kind: 'a', fg: 'nervoso' }); }
  // peça de um conjunto (escafoide, vértebra T7, 5ª costela): abre ela, não o conjunto inteiro
  const nome1 = {}, varias = new Set(malhas.filter(m => (nome1[m.k] ??= m.n) !== m.n).map(m => m.k));
  for (const m of malhas) if (m.n) { await pausa(); add({ t: 'Atlas', n: m.n.replace(/ \((direit|esquerd)[oa]\)$/, ''), go: '#atlas-' + (varias.has(m.k) ? `malha:${m.k}:${encodeURIComponent(m.n)}` : m.k), kind: 's', key: m.k, fg: SIS[m.s] }); }
  for (const p of lab.pecas) for (const x of p.m) { await pausa(); add({ t: 'Foto de peça', n: x.n, go: '#laboratorio-' + p.id, kind: 'f' }); }
  // o que só existe no texto dos resumos (bx, de oficina/busca_termos.py): abre o módulo no lugar onde o nome aparece ("nome>como o resumo escreve")
  for (const m of mods.mods) for (const x of m.bx || []) { const [r, corte] = x.split('#'), [n0, al] = r.split('='), [n, no] = n0.split('>'); await pausa(); add({ t: 'Teoria, ' + m.t.charAt(0).toLowerCase() + m.t.slice(1), n, al, gen: partes(n)[0], go: '#teoria-' + m.id, kind: 'b', fg: m.cat, ach: corte ? '#' + corte : no || n }); }
  return IX;
}

export function procura(IX, texto, max = 12) {
  let c = limpa(texto); if (!c) return []; if (FRASE[c]) c = texto = FRASE[c];
  let q = partes(texto, true); if (!q.length) q = [c]; const alt = q.flatMap(w => SIN[w] ? SIN[w].split(' ') : [w]), R = [];
  for (const x of IX) {
    let melhor = 1e9;
    for (const Q of alt.join() === q.join() ? [q] : [q, alt]) {
      let sc = 0, usadas = new Set(), falhou = 0;
      for (const w of Q) {
        let m = 9, i0 = -1; x.w.forEach((y, i) => { const k = preco(w, y); if (k < m) { m = k; i0 = i; } });
        if (m > 1) for (const y of x.w2) { const k = preco(w, y) + (GENERO.has(w) ? 0 : .9); if (k < m) { m = k; i0 = -1; } }
        if (m >= 9) { if (GENERO.has(w) && Q.length > 1) m = 3; else { falhou = 1; break; } } // "nervo x" ainda acha "x" de outro tipo, mais embaixo
        if (i0 >= 0) usadas.add(i0); sc += m;
      }
      if (falhou) continue; const sobra = x.w.filter((y, i) => !usadas.has(i) && !GENERO.has(y.t) && !(x.kind === 'nc' && /^(nc|[ivx]+)$/.test(y.t))).length;
      sc = sc / Q.length + sobra * .22 + (Q === q ? 0 : .3); melhor = Math.min(melhor, sc);
    }
    if (melhor > 1e8) continue; if (x.c === c) melhor -= 1; else if (x.c.startsWith(c)) melhor -= .25; R.push([melhor + PESO[x.kind], x]);
  }
  R.sort((a, b) => a[0] - b[0] || a[1].n.length - b[1].n.length || a[1].n.localeCompare(b[1].n, 'pt'));
  // aproximações só aparecem quando não há nada bem melhor
  const lim = R.length && R[0][0] < 1.6 ? 3 : 99; return R.filter(r => r[0] <= lim).slice(0, max).map(r => r[1]);
}

// peça de um resultado: o render da própria estrutura (fichas ou imagens do Atlas da aba Cadáver); n é o nome do que está em coral; sem render, {fg} diz de que sistema é a figura
let ATL = null;
const atlas = () => ATL ||= load('data/cadaver.json').then(d => { const k = new Map(), img = new Map(); for (const c of d.cards) if (c.img && /^(at|ac)-/.test(c.dk)) { img.set(c.img, c.n); if (c.dk.startsWith('at-')) (k.get(c.k) || k.set(c.k, []).get(c.k)).push(c); } return { k, img }; }).catch(() => { ATL = null; return { k: new Map(), img: new Map() }; });
export async function figura(h) {
  let p = h.pc ? await pecaDe(h.pc) : null; const A = p || h.kind === 's' ? await atlas() : null;
  if (p) return { src: await fonte(p.img), n: A.img.get(p.img) || h.n }; // a ficha pode usar a imagem de uma parte (coração → valva mitral): a legenda diz qual
  if (A) { const L = A.k.get(h.key) || [], n = norm(h.n); p = L.find(c => norm(c.n) === n) || L[0]; }
  return p ? { src: await fonte(p.img), n: p.n } : { fg: h.fg || 'geral' };
}
// abertas há pouco pela busca e, depois delas, as dos últimos cartões
const REC = 'corpus-busca';
const guardadas = () => { try { const l = JSON.parse(localStorage.getItem(REC)); return Array.isArray(l) ? l : []; } catch { return []; } };
const id = h => h.go + '|' + h.n;
export function lembra(h) { try { localStorage.setItem(REC, JSON.stringify([id(h), ...guardadas().filter(x => x !== id(h))].slice(0, 8))); } catch { } }
export function recentes(IX, log, max = 7) {
  const M = new Map(IX.map(h => [id(h), h])), P = new Map(IX.filter(h => h.pc).map(h => [h.pc, h])), L = guardadas().map(x => M.get(x)).filter(Boolean).slice(0, 4);
  for (const l of log) { if (L.length >= max) break; const h = l.k === 'card' && P.get(String(l.id).split(':').slice(0, 2).join(':')); if (h && !L.includes(h)) L.push(h); }
  return L;
}
