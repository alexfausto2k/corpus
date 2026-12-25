// Renderização e correção de uma questão (múltipla escolha, V/F, associação, imagem).
import { esc, ic, shuffle } from './core.js';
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

// reveal=true mostra gabarito comentado com explicação de cada alternativa
export function qHTML(q, a, reveal) {
  let body = '';
  const img = q.img ? `<div class="qimg"><div class="iw"><img src="${esc(q.img)}" alt="Peça anatômica" decoding="async" ${reveal ? 'loading="lazy"' : ''}>${(q.masks || []).map((b, i) => `<span class="cmask ${i === q.hi ? 'hi' : ''}" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%">${i === q.hi ? '?' : ''}</span>`).join('')}${q.pin ? pinPct(q.pin[0], q.pin[1]) : ''}</div></div>` : '';
  if (q.tipo === 'vf') {
    body = `<div class="opts">${[[true, 'Verdadeiro'], [false, 'Falso']].map(([v, t], i) => { const cls = reveal ? (v === q.v ? 'ok' : a === v ? 'bad' : '') : (a === v ? 'on' : ''); return `<button class="opt ${cls}" data-v="${v}" aria-pressed="${a === v}"><span class="L">${'VF'[i]}</span><span>${t}</span></button>`; }).join('')}</div>`;
  } else if (q.tipo === 'assoc') {
    q._opts ||= shuffle(q.pares.map(p => p[1]));
    body = `<div class="assoc">${q.pares.map((p, i) => { const v = a && a[i]; const ok = reveal ? v === p[1] : null; return `<div class="r" style="${reveal ? `border-color:var(--${ok ? 'ok' : 'bad'})` : ''}"><b class="sm">${esc(p[0])}</b><div><select class="in" data-i="${i}" aria-label="Par de ${esc(p[0])}" ${reveal ? 'disabled' : ''}><option value="">Escolha…</option>${q._opts.map(o => `<option ${v === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>${reveal && !ok ? `<div class="xs" style="color:var(--ok);margin-top:4px">Correto: ${esc(p[1])}</div>` : ''}</div></div>`; }).join('')}</div>`;
  } else {
    body = `<div class="opts">${q.o.map((o, i) => { const cls = reveal ? (i === q.a ? 'ok' : a === i ? 'bad' : '') : (a === i ? 'on' : ''); const ex = reveal && q.w && q.w[i] ? `<span class="ex">${esc(q.w[i])}</span>` : ''; return `<button class="opt ${cls}" data-i="${i}" aria-pressed="${a === i}"><span class="L">${L[i]}</span><span>${esc(o)}${ex}</span></button>`; }).join('')}</div>`;
  }
  const cm = reveal ? `<div class="fb ${isRight(q, a) ? 'ok' : 'bad'}"><b>${isRight(q, a) ? 'Resposta correta' : isAnswered(q, a) ? 'Resposta incorreta' : 'Não respondida'}</b><span style="color:var(--ink2)">${esc(q.c || '')}</span></div>` : '';
  return `<div class="qtext">${esc(q.q)}</div>${img}${body}${cm}<div class="row xs mut">${reveal && q.src ? `<span>Fonte: ${esc(q.src.replace(/^Gerada do banco \((.*)\)$/, '$1').replace(/^COMP (.*)$/, 'compilado da turma, $1'))}</span>` : ''}</div>`;
}
export function bindQ(root, q, get, set) {
  root.querySelectorAll('.opt[data-i]').forEach(b => b.onclick = () => set(+b.dataset.i));
  root.querySelectorAll('.opt[data-v]').forEach(b => b.onclick = () => set(b.dataset.v === 'true'));
  root.querySelectorAll('select[data-i]').forEach(s => s.onchange = () => { const a = [...(get() || q.pares.map(() => ''))]; a[+s.dataset.i] = s.value; const i = s.dataset.i; set(a); root.querySelector(`select[data-i="${i}"]`)?.focus(); });
}
