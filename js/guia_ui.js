// Guia de estudos: o que o Início e a tela do Guia mostram igual (textos, passos do dia) e a coluna.
// A coluna: cada vértebra é um dia (ou alguns, quando a prova está longe) e o sacro é a prova. Dia estudado acende em coral.
// Imagens e contornos em data/coluna-h.json (deitada) e data/coluna-v.json (em pé), de oficina/coluna.py.
//   coluna(modo, d) → HTML de um <svg>;  d = { feitas:[bool ×24], hoje: 0 a 23 (24 = dia da prova), parte: 0 a 1, ini, nome }
//   quadro(host, d) → deitada, enquadra de quatro vértebras antes de hoje até o sacro e liga os nomes;  painel(host, d) → em pé, com as matérias ao lado
import { load, esc, todayKey } from './core.js';
import { ASSUNTOS } from './srs.js';
import { vertebra, proximoDia, guias, REGIOES } from './guia.js';

export const dados = m => load(`data/coluna-${m}.json`);
const calmo = matchMedia('(prefers-reduced-motion: reduce)'); let seq = 0;
export function desenho(D, modo, d, cl = '') {
  const id = 'cg' + (++seq), V = D.v, dt = modo === 'h', i0 = d.ini > 0 && d.ini < 25 ? V[d.ini].b : null, corte = i0 ? i0[dt ? 0 : 1] : 0, fim = d.hoje >= 24, cheias = V.filter((_, i) => i === 24 ? d.sacro : d.feitas[i] && (i !== d.hoje || d.parte >= 1));
  const cp = (k, dentro) => `<clipPath id="${id}${k}">${dentro}</clipPath>`, us = (r, k, a = '') => `<use href="#${id}${r}" clip-path="url(#${id}${k})"${a}/>`, h = !fim && V[d.hoje], p = h && d.parte > 0 && d.parte < 1 ? Math.max(.18, d.parte) : 0;
  const re = h && (dt ? `x="${h.b[0]}" y="0" width="${((h.b[2] - h.b[0]) * p).toFixed(1)}" height="${D.h}"` : `x="0" y="${h.b[1]}" width="${D.w}" height="${((h.b[3] - h.b[1]) * p).toFixed(1)}"`);
  return `<svg class="col ${modo} ${cl}" viewBox="0 0 ${D.w} ${D.h}" ${d.nome ? `role="img" aria-label="${esc(d.nome)}"` : 'aria-hidden="true"'}><defs><image id="${id}g" href="${D.gesso}" width="${D.w}" height="${D.h}"/><image id="${id}c" href="${D.coral}" width="${D.w}" height="${D.h}"/>${corte ? cp('a', `<rect width="${dt ? corte : D.w}" height="${dt ? D.h : corte}"/>`) + cp('d', dt ? `<rect x="${corte}" width="${D.w}" height="${D.h}"/>` : `<rect y="${corte}" width="${D.w}" height="${D.h}"/>`) : ''}${cp('f', `<path d="${cheias.map(v => v.d).join('')}"/>`)}${h ? cp('h', `<path d="${h.d}"/>`) + cp('p', `<rect ${re}/>`) : ''}</defs>${corte ? us('g', 'a', ' opacity=".32"') + us('g', 'd') : `<use href="#${id}g"/>`}${cheias.length ? us('c', 'f') : ''}${h ? `<g class="col-h" clip-path="url(#${id}p)">${us('c', 'h')}</g>${us('c', 'h', ' class="col-n"')}` : ''}<path class="col-m" d=""/></svg>`;
}
// põe a coluna deitada num lugar que já nasce do tamanho certo (`molde`): guia curto mostra só o trecho dele, maior
const COMECO = [0,27,63,86,112,136,160,182,211,250,281,326,379,430,488], corta = d => d.ini > 3 ? COMECO[Math.min(14, d.ini)] : 0; // onde cada vértebra começa em data/coluna-h.json
export const molde = d => `style="aspect-ratio:${((1320 - corta(d)) / 220).toFixed(2)}"`;
export async function poe(host, d) { const D = await dados('h').catch(() => null); if (!D || !host.isConnected) return null; host.style.aspectRatio = ((D.w - corta(d)) / D.h).toFixed(2); host.innerHTML = desenho(D, 'h', d).replace(/viewBox="0 0 (\d+)/, (_, w) => `viewBox="${corta(d)} 0 ${w - corta(d)}`); return D; }
// a vértebra do dia completa o coral
export function completa(host) { const n = host.querySelector('.col-n'); if (!n) return; n.style.opacity = 1; n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calmo.matches ? 160 : 700, easing: 'cubic-bezier(0,0,.3,1)' }); }

const liga = (x0, y0, x1, y1, c = '') => `<i class="lig ${c}" style="left:${Math.min(x0, x1).toFixed(1)}px;top:${Math.min(y0, y1).toFixed(1)}px;width:${Math.max(1, Math.abs(x1 - x0)).toFixed(1)}px;height:${Math.max(1, Math.abs(y1 - y0)).toFixed(1)}px"></i>`;
const nome = (st, n, s, cl = '') => `<div class="nmv ${cl}" style="${st}"><b>${esc(n)}</b>${s ? `<span>${esc(s)}</span>` : ''}</div>`;
const some = f => { let raf = 0; return () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(f); }; };
function monta(host, modo, d, arruma) {
  let vivo = true, D = null; const ro = new ResizeObserver(some(() => vivo && D && arruma(D)));
  const p = dados(modo).then(x => { if (!vivo || !host.isConnected) return; D = x; host.innerHTML = `<div class="qdr">${desenho(D, modo, d)}</div><div class="nms"></div>`; arruma(D); host.classList.add('on'); ro.observe(host); }).catch(() => { });
  return { p, solta() { vivo = false; ro.disconnect(); }, marca(i) { const m = host.querySelector('.col-m'); if (m) m.setAttribute('d', D && D.v[i] ? D.v[i].d : ''); }, completa: () => completa(host) };
}
// deitada: hoje embaixo, à esquerda; a prova na outra ponta
export function quadro(host, d) {
  return monta(host, 'h', d, D => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return; const M = parseFloat(getComputedStyle(host).getPropertyValue('--lado')) || 20, topo = Math.min(H * .28, parseFloat(getComputedStyle(host).getPropertyValue('--top')) || 72), fim = d.hoje >= 24;
    const a = D.v[Math.max(0, Math.min(d.hoje, 23) - 4, Math.min(d.ini || 0, 19))].b[0], dir = D.w, rem = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, pe = 78 * rem; // lugar dos nomes embaixo
    let k = (W - 2 * M) / (dir - a); const teto = (H - topo - pe) / D.h; if (k > teto) k = teto; const larg = D.w * k, alt = D.h * k, x0 = W - M - larg, y0 = topo + Math.max(0, (H - topo - pe - alt) / 2);
    host.querySelector('.qdr').style.cssText = `left:${x0}px;top:${y0}px;width:${larg}px;height:${alt}px`; const base = Math.min(H - 34 * rem, y0 + alt + 40 * rem); let o = '';
    if (!fim) { const c = D.v[d.hoje].c, px = x0 + c[0] * k, py = y0 + c[1] * k; o += `<i class="pto" style="left:${px}px;top:${py}px"></i>` + liga(px, py, px, base) + (px - M > 54 * rem ? liga(M, base, px, base) + nome(`left:${M}px;top:${base}px;max-width:${W * .56}px`, d.rot || 'Hoje', d.sub, 'sobre') : liga(px, base, px + 74 * rem, base) + nome(`left:${px + 8}px;top:${base}px;max-width:${W * .5}px`, d.rot || 'Hoje', d.sub, 'sobre')); }
    const s = D.v[24], sx = x0 + s.c[0] * k, sy = y0 + s.b[3] * k; o += (fim ? '' : liga(sx, sy + 3, sx, base, 'q')) + `<div class="nmv prv" style="right:${M}px;top:${base}px"><span>${esc(d.prova || '')}</span></div>`;
    host.querySelector('.nms').innerHTML = o;
  });
}
// em pé: hoje e a prova à esquerda, as matérias à direita, na altura das suas vértebras. blocos: [{ de, ate, n, s, foi }]
export function painel(host, d) {
  return monta(host, 'v', d, D => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return; const topo = 92, h = Math.min(H - topo - 44, 1100), k = h / D.h, w = D.w * k, x = Math.max(210, W * .37 - w / 4), y = topo + (H - topo - 44 - h) / 2, M = Math.min(48, W * .06);
    host.querySelector('.qdr').style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; let o = ''; const lx = x + w + 40;
    const marca = (i, n, s) => { const c = D.v[i].c, px = x + c[0] * k, py = y + c[1] * k; o += `<i class="pto" style="left:${px}px;top:${py}px"></i>` + liga(M, py, px, py) + nome(`left:${M}px;top:${py}px;max-width:${x - M - 8}px`, n, s, 'sobre'); return py; };
    if (d.hoje < 24) { const a = D.v[d.hoje].c[1] * k, b = D.v[24].c[1] * k; if (b - a > 74) marca(d.hoje, d.rot || 'Hoje', d.sub); else { const c = D.v[d.hoje].c, px = x + c[0] * k, py = y + c[1] * k, up = y + b - 92; o += `<i class="pto" style="left:${px}px;top:${py}px"></i>` + liga(M, up, x - 14, up) + liga(x - 14, up, x - 14, py) + liga(x - 14, py, px, py) + nome(`left:${M}px;top:${up}px;max-width:${x - M - 8}px`, d.rot || 'Hoje', d.sub, 'sobre'); } }
    marca(24, 'Prova', d.prova);
    // nomes das matérias: um embaixo do outro, sem se encostar
    let ant = 0; for (const b of d.blocos || []) { const ya = y + D.v[b.de].b[1] * k + 3, yb = y + (D.v[b.ate].b[1] + (D.v[b.ate].b[3] - D.v[b.ate].b[1]) * .6) * k, ty = Math.max((ya + yb) / 2 - 22, ant); ant = ty + 48; o += liga(lx, ya, lx, yb, 'q') + nome(`left:${lx + 18}px;top:${ty}px;max-width:${W - lx - 34}px`, b.n, b.s, 'p' + (b.foi ? ' f' : '')); }
    host.querySelector('.nms').innerHTML = o;
  });
}

// ---------- datas: o dia de estudo vira às 4 h ----------
export const hojeK = (now = Date.now()) => todayKey(new Date(now - 4 * 36e5)), dataDe = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const soma = (k, n) => { const d = dataDe(k); d.setDate(d.getDate() + n); return todayKey(d); }, entre = (a, b) => Math.round((dataDe(b) - dataDe(a)) / 864e5);
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const porExtenso = k => { const d = dataDe(k); return `${d.getDate() === 1 ? '1º' : d.getDate()} de ${MESES[d.getMonth()]}`; }, comSemana = k => `${SEMANA[dataDe(k).getDay()]}, ${porExtenso(k)}`, curta = k => { const d = dataDe(k); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };
export const Maius = t => t.charAt(0).toUpperCase() + t.slice(1), diaCurto = k => { const h = entre(hojeK(), k); return h === 0 ? 'Hoje' : `${Maius(SEM[dataDe(k).getDay()])} ${dataDe(k).getDate()}`; };
export const lista = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1], pl = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
export const tempo = m => { m = Math.round(m); return m < 60 ? pl(m, 'minuto', 'minutos') : `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${String(m % 60).padStart(2, '0')}` : ''}`; }, minu = m => m < 60 ? `${Math.max(1, Math.round(m))} min` : tempo(m);

// ---------- matérias ----------
export const modulos = () => load('data/inicio.json').catch(() => load('data/modules.json')).then(M => M.mods);
// os assuntos da primeira visita e, à parte, os cortes, que não são de nenhum deles
export const MATERIAS = [...ASSUNTOS.map(([k, n, c, extra]) => [k, n, [...c, ...(extra || [])]]), ['cortes', 'Anatomia seccional', ['seccional']]];
export const modsDaMateria = (M, a) => M.filter(m => a[2].includes(m.cat)).map(m => m.id);
const min1 = t => /^[A-ZÀ-Ú]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
// o conteúdo em poucas palavras: matérias inteiras pelo nome delas, depois os resumos soltos
export function partesDe(M, mods) {
  const falta = new Set(mods), out = []; for (const a of MATERIAS) { const L = modsDaMateria(M, a); if (L.length && L.every(i => falta.has(i))) { out.push(min1(a[1])); L.forEach(i => falta.delete(i)); } }
  for (const x of REGIOES) if (x.mods.every(i => mods.includes(i)) && x.mods.some(i => falta.has(i))) { out.push(min1(x.n)); x.mods.forEach(i => falta.delete(i)); }
  const r = M.filter(m => falta.has(m.id)).map(m => min1(m.t)); return r.length > 2 || (r.length > 1 && out.length > 1) ? [...out, pl(r.length, 'resumo', out.length ? 'outros resumos' : 'resumos')] : [...out, ...r];
}
export const nomeDe = (M, g) => Maius(lista(partesDe(M, g.mods)));

// ---------- o dia ----------
const ate = i => i.leve ? 'Ler só a revisão final' : i.de > 0 && i.ate >= 100 ? 'Terminar o resumo' : i.de > 0 ? `Continuar o resumo até ${i.ate}%` : i.ate && i.ate < 100 ? i.ate === 50 ? 'Ler metade do resumo' : `Ler o resumo até ${i.ate}%` : 'Ler o resumo';
// cartões novos de um passo: só fotos, só texto ou os dois
export const novosT = i => i.so === 'P' ? pl(i.n, 'foto nova', 'fotos novas') : pl(i.n, 'cartão novo', 'cartões novos') + (i.nf ? `, ${i.nf} com foto` : '');
export const passoT = i => ({ rev: () => i.aq ? `Rever ${pl(i.n, 'cartão', 'cartões')} dos mais difíceis` : `Revisar ${pl(i.n, 'cartão', 'cartões')}`, ler: () => ate(i), novos: () => `Ver ${novosT(i)}`, sim: () => `Responder ${pl(i.n, 'questão', 'questões')}`, prat: () => `Identificar ${pl(i.n, 'peça', 'peças')} nas fotos`, conf: () => `Conferir com ${pl(i.n || 5, 'questão', 'questões')}` }[i.tipo] || (() => ''))();
const temMod = i => i.mods && i.mods.length === 1 && ['ler', 'novos', 'conf'].includes(i.tipo);
export const CHECK = '<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.800 4.800L19 7.500"/></svg></i>';
// de que é o dia: o resumo que se lê ou os cartões novos; nos outros, o que se faz nele
export const donoDoDia = d => { if (d.assunto) return d.assunto; const i = d.itens.find(x => x.tipo === 'ler') || d.itens.find(x => x.tipo === 'novos') || d.itens.find(x => x.tipo === 'conf'); return i ? i.mods[0] : null; };
// véspera de guia criado em cima da hora tem matéria: aí não é dia de revisão leve
export const soRevisao = d => !d.itens.some(i => ['ler', 'novos', 'conf'].includes(i.tipo));
export function tituloDoDia(M, d) {
  if (d.fase === 'folga') return 'Folga'; if (d.fase === 'prova') return 'Prova'; if (d.fase === 'vespera' && d.itens.length && soRevisao(d)) return 'Véspera: só revisão leve'; const m = donoDoDia(d), t = m && M.find(x => x.id === m); if (t) return t.t;
  const tem = k => d.itens.some(i => i.tipo === k), S1 = tem('sim'), P1 = tem('prat'); return S1 && P1 ? 'Simulado e prova prática' : S1 ? 'Simulado' : P1 ? 'Prova prática' : d.itens.length ? 'Revisão' : 'Dia livre';
}
// dia de várias provas: antes dos passos de cada uma, a data dela; as revisões, que são de todas, abrem o dia sem título
const provasDo = itens => new Set(itens.flatMap(i => i.q ? Object.keys(i.q) : [i.g]));
const cabProva = (i, a, L) => { const k = x => x ? x.q ? x.tipo === 'rev' ? '' : '*' : x.g : ''; if (!k(i) || k(i) === k(a)) return ''; const g = L.find(x => x.id === i.g), igual = g && L.filter(x => x.prova === g.prova).length > 1; return `<li class="gpr">${i.q ? Object.keys(i.q).length > 2 ? 'Para todas as provas' : 'Para as duas provas' : !g ? '' : igual ? esc(g.nome) : g.prova ? `Prova de ${porExtenso(g.prova)}` : 'Prova sem data'}</li>`; };
export function passos(M, itens, { nomes = true, links = true } = {}) {
  const L = provasDo(itens).size > 1 ? guias() : null, prox = itens.findIndex(i => !i.ok && i.rota); return `<ol class="pas" aria-label="Passos do dia">${itens.map((i, n) => { const m = nomes && temMod(i) && M.find(x => x.id === i.mods[0]), r = links && i.rota, t = r ? 'a' : 'div', meio = !i.ok && i.feito > 0 && i.feito < 1; return `${L ? cabProva(i, itens[n - 1], L) : ''}<li><${t} class="lin${i.ok ? ' ok' : ''}${n === prox && links ? ' prx' : ''}"${r ? ` href="${esc(i.rota)}"` : ''}>${CHECK}<b>${esc(passoT(i))}${m ? `<small>${esc(m.t)}</small>` : ''}${i.ok ? '<span class="sr">, feito</span>' : ''}</b><span class="num">${meio ? `${Math.round(i.feito * 100)}%` : minu(i.min)}</span></${t}></li>`; }).join('')}</ol>`;
}

// ---------- a coluna de um guia ----------
export function colunaDe(g, now = Date.now(), H = null) {
  const v = vertebra(g, now); if (!v || !g.prova) return null; const pv = v.porV || 1, parte = H && H.itens.length ? H.pronto ? 1 : H.itens.reduce((a, i) => a + Math.min(1, i.feito || 0) * i.min, 0) / Math.max(1, H.itens.reduce((a, i) => a + i.min, 0)) : 0, f = v.faltam, n = v.feitas.filter(Boolean).length;
  return { feitas: v.feitas, hoje: v.hoje, ini: v.ini, parte, sacro: f <= 0, porV: pv, faltam: f, vert: v.nome, prova: `Prova, ${curta(g.prova)}`, nome: `${f <= 0 ? 'Dia da prova' : f === 1 ? 'Amanhã é a prova' : `${f} dias para a prova`}. ${n ? pl(n, 'vértebra acesa', 'vértebras acesas') : 'Nenhuma vértebra acesa ainda'}${f > 0 ? `. Hoje, ${v.nome}` : ''}.` };
}
export const indiceDo = (g, k, pv) => 24 - Math.ceil(entre(k, g.prova) / pv);
// o que se faz naquele dia com o assunto dele, em poucas palavras
// e o resto do dia junto, para a linha dizer de onde vêm os minutos: os outros cartões somados e a outra leitura
export const resumoDoDia = d => {
  const m = donoDoDia(d); if (!m) return ''; const meu = i => i.mods[0] === m && ['ler', 'novos', 'conf'].includes(i.tipo), O = d.itens.filter(i => !meu(i)), n = O.filter(i => ['rev', 'novos'].includes(i.tipo)).reduce((a, i) => a + i.n, 0), l = O.find(i => i.tipo === 'ler');
  const nv = d.itens.some(i => meu(i) && i.tipo === 'novos'); return Maius([...d.itens.filter(meu).map(i => i.tipo === 'novos' ? novosT({ ...i, nf: 0 }) : min1(passoT(i))), l ? l.leve ? 'revisão final de outro resumo' : l.de > 0 ? 'terminar outro resumo' : 'começar outro resumo' : '', n ? `${nv ? n : pl(n, 'cartão', 'cartões')} de antes` : '', ...O.map(i => i.tipo === 'sim' ? pl(i.n, 'questão', 'questões') : i.tipo === 'prat' ? `${pl(i.n, 'peça', 'peças')} nas fotos` : '')].filter(Boolean).join(', '));
};
// o próximo dia com o que fazer: "Amanhã: Grandes vasos, aorta e sistema porta, 34 minutos."
export const oQueVem = () => { const d = proximoDia(); return !d ? '' : d.fase === 'prova' ? d.t + '.' : `${d.quando}: ${d.fase === 'vespera' ? 'revisão leve' : d.o}, ${tempo(d.min)}.`; };
// lista longa de resumos: dois e "e mais N", que abre o resto no lugar
export const nomesDe = (M, F) => { const n = F.map(i => (M.find(m => m.id === i) || {}).t || i); return n.length < 4 ? esc(n.join('; ')) : `${esc(n.slice(0, 2).join('; '))}<span hidden>; ${esc(n.slice(2).join('; '))}</span> <button class="emn" aria-expanded="false">e mais ${n.length - 2}</button>`; };
addEventListener('click', e => { const b = e.target.closest?.('.emn'); if (!b) return; const s = b.previousElementSibling; s.hidden = false; s.tabIndex = -1; b.remove(); s.focus({ preventScroll: true }); });
