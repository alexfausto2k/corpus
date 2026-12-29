// Estribo, o mini esqueleto do Corpus: SVG próprio, em grupos que o CSS anima (classe .etb em css/app.css). estribo('oi') devolve o HTML.
//   poses: oi · festa · le · dorme · aflito · desmonta      muda(el, pose) troca a pose de um que já está na tela, com um pulinho
// Só transform e opacity; com "reduzir movimento" ele fica parado na pose.
const B = '#fbf5ea', S = '#e3d6c1', O = '#33291f', C = '#e4724c';
const L = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, fora = (d, w = 11) => L(d, w + 7, O), dentro = (d, w = 11) => L(d, w, B);
const no = (x, y, r = 7.5) => [`<circle cx="${x}" cy="${y}" r="${r + 3.5}" fill="${O}"/>`, `<circle cx="${x}" cy="${y}" r="${r}" fill="${B}"/>`];
const dedos = (b, c, f) => { const t = Math.atan2(c[1] - b[1], c[0] - b[0]); return [-.75, 0, .75].map(k => { const d = `M${c}L${(c[0] + Math.cos(t + k) * 17).toFixed(1)} ${(c[1] + Math.sin(t + k) * 17).toFixed(1)}`; return f ? dentro(d, 6) : fora(d, 6); }).join(''); };
// braço: ombro, cotovelo e mão; o antebraço é um grupo à parte, que gira no cotovelo
const braco = (k, a, b, c, mao) => { const n = no(...b), m = no(...c, mao ? 8.5 : 7), u = `M${a}L${b}`, f = `M${b}L${c}`; return `<g class="b b${k}" style="transform-origin:${a[0]}px ${a[1]}px">${fora(u, 9)}<g class="ab" style="transform-origin:${b[0]}px ${b[1]}px">${n[0]}${fora(f, 9)}${m[0]}${mao ? dedos(b, c, 0) : ''}${dentro(f, 9)}${m[1]}${mao ? dedos(b, c, 1) : ''}</g>${dentro(u, 9)}${n[1]}</g>`; };
const perna = (k, j, p, s) => { const d = `M${j}L${p}`, q = `M${p[0] - 3 * s} ${p[1] + 5}h${19 * s}`; return `<g class="p p${k}" style="transform-origin:${j[0]}px ${j[1]}px">${fora(d, 9)}${fora(q, 11)}${dentro(d, 9)}${dentro(q, 11)}${no(...j, 6.5).join('')}</g>`; };
const coracao = (l, x = 120, y = 203, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="co">${l > .6 ? `<g class="luz"><circle r="30" fill="${C}" opacity=".16"/><circle r="21" fill="${C}" opacity=".2"/></g>` : ''}<path d="M0 13C-9 6-14 1-14-6c0-5 3.500-8 7.500-8C-3.500-14-1-12 0-9.500 1-12 3.500-14 6.500-14c4 0 7.500 3 7.500 8C14 1 9 6 0 13Z" fill="${l > .6 ? C : l > .2 ? '#d9a893' : '#cfc4b2'}" stroke="${O}" stroke-width="3.500" stroke-linejoin="round"/>${l > .6 ? '<path d="M-8-7.500c.5-2 1.800-2.800 3.200-2.800" stroke="#ffd9cb" stroke-width="2.600" fill="none" stroke-linecap="round"/>' : ''}</g></g>`;
const OLHO = {
  normal: x => `<ellipse cx="${x}" cy="101" rx="17" ry="20" fill="${O}"/><g class="pu"><circle cx="${x - 4}" cy="93" r="6" fill="#fff"/><circle cx="${x + 5}" cy="107" r="2.800" fill="#fff" opacity=".85"/></g>`,
  feliz: x => L(`M${x - 15} 106q15-24 30 0`, 8, O), dorme: x => L(`M${x - 15} 100q15 14 30 0`, 7, O),
  baixo: x => `<ellipse cx="${x}" cy="102" rx="17" ry="19" fill="${O}"/><g class="pu"><circle cx="${x}" cy="111" r="5.500" fill="#fff"/></g>`,
  aflito: (x, s) => `<ellipse cx="${x}" cy="103" rx="16" ry="19" fill="${O}"/><g class="pu"><circle cx="${x - 3}" cy="96" r="7" fill="#fff"/><circle cx="${x + 5}" cy="110" r="3.500" fill="#fff"/></g>${L(`M${x - 13 * s} 74l${24 * s} -7`, 5, O)}`
};
const BOCA = { sorri: L('M100 137q20 15 40 0', 5, O) + L('M110 139.500v6M120 142v6.500M130 139.500v6', 3.5, O), aberta: `<path d="M99 134h42c0 14-8 22-21 22s-21-8-21-22Z" fill="${O}"/><path d="M106 136h28v5h-28z" fill="${B}"/><path d="M111 150c3-4 15-4 18 0-3 5-15 5-18 0Z" fill="${C}"/>`, torta: L('M104 145q8-9 16 0t16 0', 5, O), reta: L('M106 141h28', 5, O) + L('M114 141v5M126 141v5', 3, O) };
const cabeca = (e, b, rot = 0, dy = 0) => `<g transform="translate(0 ${dy}) rotate(${rot} 120 150)"><g class="ca">
<path d="M120 20c-45 0-78 30-78 71 0 22 9 38 25 48 5 3 7 7 7 12v6c0 7 5 12 12 12h68c7 0 12-5 12-12v-6c0-5 2-9 7-12 16-10 25-26 25-48 0-41-33-71-78-71Z" fill="${B}" stroke="${O}" stroke-width="5.500" stroke-linejoin="round"/>
<path d="M66 37C50 49 44.500 68 44.800 91c0 21 8.500 36 24 45.500 5.500 3.500 8 8 8 14v6.500c0 5 3.500 9.200 9 9.200h16c-10-3-14-9-15-19-1-8-4-13-10-18C62 117 54 99 54 79c0-17 4-31 12-42Z" fill="${S}"/>${L('M139 34c13 3 24 9 31 18', 6, '#fff')}
<g class="ol">${OLHO[e](88, 1)}${OLHO[e](152, -1)}</g><path d="M120 116c-3 0-7 6-7 9s4 3.500 7 1c3 2.500 7 2 7-1s-4-9-7-9Z" fill="${O}"/>
<ellipse cx="65" cy="124" rx="9" ry="5.500" fill="${C}" opacity=".45"/><ellipse cx="175" cy="124" rx="9" ry="5.500" fill="${C}" opacity=".45"/>${BOCA[b]}</g></g>`;
const tronco = l => { const R = ['M120 180c-16-4-31 0-34 10', 'M120 196c-17-3-34 1-36 13', 'M120 212c-14-2-27 2-29 12'], e = d => `<g transform="matrix(-1 0 0 1 240 0)">${d}</g>`, f = R.map(d => fora(d, 8)).join(''), g = R.map(d => dentro(d, 8)).join(''); return `<g class="tr">${fora('M120 172V244', 12)}${f}${e(f)}${fora('M102 246q18 14 36 0', 13)}${dentro('M120 172V244', 12)}${g}${e(g)}${dentro('M102 246q18 14 36 0', 13)}${coracao(l)}</g>`; };
const folha = L('M130 232c9-4 18-5 27-4M130 243c9-4 18-5 27-4', 3, O);
const livro = `<g class="li"><path d="M66 222l54 12 54-12v44l-54 13-54-13Z" fill="${C}" stroke="${O}" stroke-width="5" stroke-linejoin="round"/><path d="M73 217c18-3 36 0 47 9 11-9 29-12 47-9v38c-18-3-36 0-47 9-11-9-29-12-47-9Z" fill="#fffefb" stroke="${O}" stroke-width="4.500" stroke-linejoin="round"/><g opacity=".75">${L('M120 226v38M83 228c9-1 18 0 27 4M83 239c9-1 18 0 27 4', 3, O)}${folha}</g><g class="pg"><path d="M120 226c11-9 29-12 47-9v38c-18-3-36 0-47 9Z" fill="#fffefb" stroke="${O}" stroke-width="3.500" stroke-linejoin="round"/></g></g>`;
const sombra = `<ellipse class="so" cx="120" cy="294" rx="42" ry="4.500" fill="${O}" opacity=".13"/>`, pes = a => perna(1, [110, 256], [110 - a, 281], -1) + perna(2, [130, 256], [130 + a, 281], 1);
const P = {
  oi: () => pes(4) + braco(1, [90, 186], [64, 206], [72, 232], 1) + braco(2, [150, 186], [184, 190], [202, 156], 1) + tronco(1) + cabeca('normal', 'sorri', -4),
  festa: () => perna(1, [108, 254], [88, 274], -1) + perna(2, [132, 254], [152, 274], 1) + braco(1, [90, 186], [52, 176], [34, 146], 1) + braco(2, [150, 186], [188, 176], [206, 146], 1) + tronco(1) + cabeca('feliz', 'aberta', 3),
  le: () => pes(18) + tronco(1) + livro + braco(1, [90, 190], [58, 214], [72, 246], 0) + braco(2, [150, 190], [182, 214], [168, 246], 0) + cabeca('baixo', 'sorri', 0, 6),
  dorme: () => pes(16) + braco(1, [90, 190], [72, 216], [100, 232], 0) + braco(2, [150, 190], [168, 216], [140, 232], 0) + tronco(.4) + cabeca('dorme', 'reta', 9, 5),
  aflito: () => pes(0) + braco(1, [90, 186], [62, 200], [82, 168], 1) + braco(2, [150, 186], [178, 200], [158, 168], 1) + tronco(.4) + cabeca('aflito', 'torta', 0, -6),
  desmonta: () => `<g class="os o1">${fora('M46 268L104 278', 10)}${dentro('M46 268L104 278', 10)}${no(46, 268).join('')}</g><g class="os o2">${fora('M196 262L132 280', 10)}${dentro('M196 262L132 280', 10)}${no(196, 262).join('')}</g><g class="os o3">${fora('M62 282h40', 9)}${dentro('M62 282h40', 9)}</g><g class="os o4">${[0, 1, 2].map(i => fora(`M${146 + i * 16} 280q9-15 20 0`, 6) + dentro(`M${146 + i * 16} 280q9-15 20 0`, 6)).join('')}</g><g transform="translate(-6 98)"><g class="cai">${cabeca('normal', 'reta', -13)}</g></g><g class="os o5">${coracao(0, 204, 238, .9)}</g>`
};
const FORA = {
  festa: `<g class="cf">${[[60, 60, 20], [186, 40, -15], [36, 110, 40], [208, 104, 10], [92, 14, 0], [156, 8, 30], [20, 70, 60], [226, 66, -40], [120, 0, 15]].map(([x, y, r], i) => `<g style="--x:${(x - 120) * .5}px;--d:${i * 70}ms"><rect x="${x - 6}" y="${y}" width="${i % 2 ? 9 : 13}" height="7" rx="2.500" fill="${i % 3 ? C : '#d8b98a'}" transform="rotate(${r} ${x} ${y})"/></g>`).join('')}</g>`,
  dorme: `<g fill="none" stroke="#a08c6c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path class="z" d="M200 46h12l-12 14h12"/><path class="z z2" d="M200 46h12l-12 14h12"/><path class="z z3" d="M200 46h12l-12 14h12"/></g>`,
  aflito: `<path class="go" d="M207 44c7 9 9 14 9 18a8.500 8.500 0 0 1-17 0c0-4 2-9 8-18Z" fill="#a9c4d4" stroke="${O}" stroke-width="4"/>`
};
const dentroSvg = p => `${p === 'festa' ? FORA.festa : ''}${sombra}<g class="eu">${P[p]()}</g>${p === 'festa' ? '' : FORA[p] || ''}`;
export const estribo = (p = 'oi', cl = '') => `<svg class="etb ${p} ${cl}" viewBox="0 0 240 300" role="img" aria-label="Estribo, o mini esqueleto">${dentroSvg(p)}</svg>`;
export function muda(el, p) { if (!el || el.classList.contains(p)) return; el.setAttribute('class', `etb ${p} troca`); el.innerHTML = dentroSvg(p); }
