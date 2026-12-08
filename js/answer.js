// Corrige a resposta digitada (modo prova prática): tolera acentos, abreviações (A., V., N., M.),
// artigos, ordem das palavras e pequenos erros de digitação.
const ABR = [[/\ba\.\s*/g, 'arteria '], [/\baa\.\s*/g, 'arterias '], [/\bv\.\s*/g, 'veia '], [/\bvv\.\s*/g, 'veias '], [/\bn\.\s*/g, 'nervo '], [/\bnn\.\s*/g, 'nervos '], [/\bm\.\s*/g, 'musculo '], [/\bmm\.\s*/g, 'musculos '], [/\blig\.\s*/g, 'ligamento '], [/\br\.\s*/g, 'ramo ']];
const STOP = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'o', 'a', 'os', 'as', 'no', 'na', 'em']);
const GEN = /^(arteria|arterias|veia|veias|nervo|nervos|musculo|musculos|ligamento|osso|ramo|ramos|seio|tronco)\s+/;

const base = s => {
  let t = String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  for (const [r, v] of ABR) t = t.replace(r, v);
  return t.replace(/[^a-z0-9()\s-]/g, ' ').replace(/-/g, ' ');
};
const toks = s => base(s).replace(/[()]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w));

// formas aceitas: com e sem o que está entre parênteses, ou o parêntese no lugar da palavra anterior
function variants(ans) {
  const b = base(ans), out = new Set([b.replace(/[()]/g, ' ')]);
  const m = b.match(/^(.*?)\s*\(([^)]*)\)\s*(.*)$/);
  if (m) { out.add(`${m[1]} ${m[3]}`); out.add(`${m[2]} ${m[3]}`); const pre = m[1].trim().split(/\s+/); out.add(`${pre.slice(0, -1).join(' ')} ${m[2]} ${m[3]}`); }
  return [...out].map(v => v.split(/\s+/).filter(w => w && !STOP.has(w)).join(' ')).filter(Boolean);
}

function lev(a, b) {
  const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n);
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n];
}
const ratio = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);

const LADO = new Set(['direita', 'esquerda', 'direito', 'esquerdo']);
const GENW = new Set(['arteria', 'arterias', 'veia', 'veias', 'nervo', 'nervos', 'musculo', 'musculos', 'ligamento', 'osso', 'ramo', 'ramos']);
const tokOk = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && ratio(a, b) >= .8 && a.slice(0, 2) === b.slice(0, 2));

// devolve 'ok', 'quase' ou 'erro'
export function judge(typed, ans) {
  const T = toks(typed.replace(/^\s*([avnm])\s+/i, (_, c) => ({ a: 'artéria ', v: 'veia ', n: 'nervo ', m: 'músculo ' })[c.toLowerCase()]));
  if (!T.length) return 'erro';
  let best = 'erro';
  for (const v of variants(ans)) {
    const A = v.split(' ');
    const miss = A.filter((a, i) => !T.some(t => tokOk(a, t)) && !(i === 0 && GENW.has(a)));
    const extra = T.filter(t => !A.some(a => tokOk(a, t)) && !GENW.has(t));
    let r = 'erro';
    if (!miss.length && !extra.length) r = 'ok';
    else if (miss.every(w => LADO.has(w)) && extra.every(w => LADO.has(w))) r = 'quase';
    else if (!miss.length && extra.length === 1) r = 'quase';
    if (r === 'ok') return 'ok'; if (r === 'quase') best = 'quase';
  }
  return best;
}
