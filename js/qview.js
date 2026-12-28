// Renderização e correção de uma questão (múltipla escolha, V/F, associação, imagem).
import { esc, ic, shuffle, load, pecaDe, fonte } from './core.js';
import { pinPct } from './pins.js';

const L = 'ABCDEFGH';
export function isAnswered(q, a) { if (a === undefined || a === null) return false; if (q.tipo === 'assoc') return a.length === q.pares.length && a.every(x => x !== undefined && x !== ''); return true; }
export function isRight(q, a) {
  if (!isAnswered(q, a)) return false;
  if (q.tipo === 'vf') return a === q.v;
  if (q.tipo === 'assoc') return q.pares.every((p, i) => a[i] === p[1]);
  return a === q.a;
}
export function answerText(q, a) { if (a === undefined) return ''; if (q.tipo === 'vf') return a ? 'Verdadeiro' : 'Falso'; if (q.tipo === 'assoc') return q.pares.map((p, i) => `${p[0]} → ${a[i] || '—'}`).join('; '); return q.o[a]; }
export function correctText(q) { if (q.tipo === 'vf') return q.v ? 'Verdadeiro' : 'Falso'; if (q.tipo === 'assoc') return q.pares.map(p => `${p[0]} → ${p[1]}`).join('; '); return q.o[q.a]; }

// foto da questão, com o alfinete e as tarjas
export const imgHTML = (q, lazy) => q.img ? `<div class="qimg"><div class="iw"><img src="${esc(q.img)}" alt="Peça anatômica" decoding="async" ${lazy ? 'loading="lazy"' : ''}>${(q.masks || []).map((b, i) => `<span class="cmask ${i === q.hi ? 'hi' : ''}" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%">${i === q.hi ? '?' : ''}</span>`).join('')}${q.pin ? pinPct(q.pin[0], q.pin[1]) : ''}</div></div>` : '';
// no gabarito a letra dá lugar a um sinal: certo e errado se distinguem sem depender da cor
const sinal = (cls, l) => `<span class="L">${cls === 'ok' ? ic('check') + '<span class="sr">Certa: </span>' : cls === 'bad' ? ic('x') + '<span class="sr">Sua resposta, errada: </span>' : l}</span>`;

// reveal=true mostra gabarito comentado com explicação de cada alternativa
export function qHTML(q, a, reveal) {
  let body = '';
  const img = imgHTML(q, reveal);
  if (q.tipo === 'vf') {
    body = `<div class="opts">${[[true, 'Verdadeiro'], [false, 'Falso']].map(([v, t], i) => { const cls = reveal ? (v === q.v ? 'ok' : a === v ? 'bad' : '') : (a === v ? 'on' : ''); return `<button class="opt ${cls}" data-v="${v}" aria-pressed="${a === v}">${sinal(cls, 'VF'[i])}<span><span class="tx">${t}</span></span></button>`; }).join('')}</div>`;
  } else if (q.tipo === 'assoc') {
    q._opts ||= shuffle(q.pares.map(p => p[1]));
    body = `<div class="assoc">${q.pares.map((p, i) => { const v = a && a[i]; const ok = reveal ? v === p[1] : null; return `<div class="r" style="${reveal ? `border-color:var(--${ok ? 'ok' : 'bad'})` : ''}"><b class="sm">${esc(p[0])}</b><div>${reveal ? `<div class="in ${ok ? 'ok' : 'bad'}" style="height:auto"><span class="sr">Par de ${esc(p[0])}: </span>${esc(v || 'Em branco')}</div>` : `<select class="in" data-i="${i}" aria-label="Par de ${esc(p[0])}"><option value="">Escolha…</option>${q._opts.map(o => `<option ${v === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`}${reveal && !ok ? `<div class="xs" style="color:var(--ok);margin-top:4px">Correto: ${esc(p[1])}</div>` : ''}</div></div>`; }).join('')}</div>`;
  } else {
    body = `<div class="opts">${q.o.map((o, i) => { const cls = reveal ? (i === q.a ? 'ok' : a === i ? 'bad' : '') : (a === i ? 'on' : ''); const ex = reveal && q.w && q.w[i] ? `<span class="ex">${esc(q.w[i])}</span>` : ''; return `<button class="opt ${cls}" data-i="${i}" aria-pressed="${a === i}">${sinal(cls, L[i])}<span><span class="tx">${esc(o)}</span>${ex}</span></button>`; }).join('')}</div>`;
  }
  const cm = reveal ? `<div class="fb ${isRight(q, a) ? 'ok' : 'bad'}"><b>${isRight(q, a) ? 'Resposta correta' : isAnswered(q, a) ? 'Resposta incorreta' : 'Não respondida'}</b><span style="color:var(--ink2)">${esc(q.c || '')}</span></div>` : '';
  const n = q.q.length; return `<div class="qtext ${n > 260 ? 'xl' : n > 130 ? 'lo' : ''}">${esc(q.q)}</div>${img}<div class="qop">${body}${cm}<div class="row xs mut">${reveal && q.src ? `<span>Fonte: ${esc(q.src.replace(/^Gerada do banco \((.*)\)$/, '$1').replace(/^COMP (.*)$/, 'compilado da turma, $1'))}</span>` : ''}</div></div>`;
}
export function bindQ(root, q, get, set) {
  root.querySelectorAll('.opt[data-i]').forEach(b => b.onclick = () => set(+b.dataset.i));
  root.querySelectorAll('.opt[data-v]').forEach(b => b.onclick = () => set(b.dataset.v === 'true'));
  root.querySelectorAll('select[data-i]').forEach(s => s.onchange = () => { const a = [...(get() || q.pares.map(() => ''))]; a[+s.dataset.i] = s.value; const i = s.dataset.i; set(a); root.querySelector(`select[data-i="${i}"]`)?.focus(); });
}

// ---------- a peça da resposta e a régua ----------
// Renders ligados a outra estrutura (átrio direito → valva mitral) ficam de fora até terem figura própria: melhor nenhuma peça que a peça errada.
const SEMELHANTE = { 'bulbo-olho': 1, bronquios: 1, 'intestino-grosso': 1 }, TROCADA = { 'triceps-sural': 1, 'levantador-do-anus': 1, occipitofrontal: 1 };
export async function pecaQ(qid) {
  const [g, t, i] = String(qid || '').split(':'); if (g !== 'g' || !i) return null; const k = { m: 'm', vf: 'm', l: 'l', vi: 'vi', vvf: 'vi', f: 'n', e: 'n' }[t]; if (!k) return null;
  const p = await pecaDe(`${k}:${i}`); if (!p || (k !== 'm' && k !== 'l' ? !p.img.includes(i) && !SEMELHANTE[i] : TROCADA[i] && !p.img.includes(i))) return null;
  const [arq, lista] = { m: ['muscles', 'm'], l: ['landmarks', 'l'], vi: ['visceras', 'v'], n: ['neuro', 'p'] }[k], x = (await load(`data/${arq}.json`))[lista].find(x => x.id === i); return x ? { ...p, id: i, n: x.n } : null;
}
// o gesso chega primeiro (quando há a versão sem a estrutura) e o coral acende por cima
export async function acendePeca(el, p, nome = true) {
  const [a, b] = await Promise.all([p.ap ? fonte(p.ap).catch(() => '') : '', fonte(p.img)]); if (!b || !el.isConnected) return;
  el.innerHTML = `<div class="pq-i">${a ? `<img src="${esc(a)}" alt="">` : ''}<img class="cor" src="${esc(b)}" alt="${esc(p.n)}, em coral" width="800" height="640" decoding="async"></div>${nome ? `<figcaption class="nome">${esc(p.n)}</figcaption>` : ''}`;
  await el.querySelector('.cor').decode().catch(() => { }); requestAnimationFrame(() => el.classList.add('acesa'));
}
// um traço por questão; o erro é mais alto e em coral, o que ficou em branco é vazado. Cada traço leva à questão (data-r).
export const regua = L => `<div class="regua" style="--n:${L.length}">${L.map((x, j) => `<button data-r="${j}" class="${x.ok ? '' : x.vazio ? 'er nula' : 'er'}" aria-label="${j + 1}, ${x.ok ? 'certa' : x.vazio ? 'em branco' : 'errada'}"><i></i></button>`).join('')}</div>`;
export const placar = (ok, n) => `<h1 class="placar"><b>${ok}</b> de ${n}</h1>`;

// linha do resultado: o que a prova pôs na revisão, com volta
export function avisoRevi(el, x) {
  if (!el || !x) return; const n = x.ids.length; if (!n) { el.innerHTML = ''; return; }
  el.innerHTML = `<p class="rvi">${n === 1 ? '1 erro entrou' : `${n} erros entraram`} na revisão de hoje. <a href="#flashcards-tudo">Revisar agora</a> <button>Desfazer</button></p>`;
  el.querySelector('button').onclick = () => { x.tira(); x.ids = []; el.innerHTML = '<p class="rvi">Os erros saíram da revisão.</p>'; };
}
