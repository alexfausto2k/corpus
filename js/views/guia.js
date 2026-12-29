// Guia de estudos: criar (uma pergunta por tela), o caminho até a prova, o dia aberto, o que mudou e o depois. O plano vem todo de js/guia.js; aqui só tela.
// Rotas: #guia · #guia-AAAA-MM-DD (um dia) · #guia-g… (outra prova) · #guia-novo[:passo] · #guia-mudar[:g…] · #guia-fim[:g…]
import { $, $$, esc, ic, load, toast, suave, modal, respiro } from '../core.js';
import { S, save } from '../store.js';
import { buildBank, ASSUNTOS } from '../srs.js';
import { estribo, muda as pose } from '../estribo.js';
import { palco } from '../palco.js';
import { cenaDoIndice } from './teoria_pecas.js';
import { cria, muda, encerra, parteDe, vaiAdiantar, apaga, adia, plano, hoje, opcoesAos, temBanco, remontou, vistoAviso, estudou, preparo, resumo, jaSei, guias, passados, REGIOES } from '../guia.js';
import { MESES, SEM, SEMANA, MATERIAS, modulos, modsDaMateria, partesDe, nomeDe, hojeK, dataDe, soma, entre, porExtenso, comSemana, curta, Maius, diaCurto, lista, pl, tempo, minu, CHECK, passos, tituloDoDia, resumoDoDia, donoDoDia, soRevisao, colunaDe, indiceDo, quadro, painel, poe, novosT, oQueVem, nomesDe } from '../guia_ui.js';

const RASC = 'corpus-guia-novo', FEZ = 'corpus-guia-fez', PASSOS = ['data', 'materias', 'tipo', 'tempo', 'conferir'];
const largo = matchMedia('(min-width:1001px) and (min-height:521px)'), vai = r => { TROCA = true; location.replace('#' + r); return null; };
// quantas telas de criar (ou mudar) há no histórico até a que está aberta: ao terminar, volta-se tudo de uma vez, senão o Voltar passava uma vez por cada pergunta já respondida
let VEIO = '', AQUI = '', ULT = 0, TROCA = false; addEventListener('hashchange', () => { if (!/^#guia/.test(location.hash)) AQUI = ''; });
const anotaRota = arg => { const h = '#guia' + (arg && '-' + arg); if (h !== AQUI && !/^(mudar|ajustar)/.test(arg)) { VEIO = AQUI; AQUI = h; } };
const fundo = aba => { const s = history.state || {}; let d = s.gd; if (aba) d = 0; else if (d === undefined) d = VEIO === '#guia' ? 1 : /^#guia-novo/.test(VEIO) ? ULT + (TROCA ? 0 : 1) : 0; TROCA = false; if (s.gd !== d) history.replaceState({ ...s, gd: d }, ''); return ULT = d; };
const aoGuia = d => { const ir = () => { if (location.hash !== '#guia') location.replace('#guia'); }; if (!d) return ir(); addEventListener('popstate', ir, { once: true }); history.go(-d); };
// o rascunho de um guia novo fica no aparelho por duas semanas, mesmo com o app fechado; o de mudar um guia vale só enquanto o app está aberto
const caixa = f => { try { return f(); } catch { return null; } }, leDe = c => caixa(() => JSON.parse(c.getItem(RASC)));
const le = () => { const e = leDe(sessionStorage); if (e) return e; const r = leDe(localStorage); if (!r || !Array.isArray(r.mods) || !Array.isArray(r.min) || Date.now() - r.t > 14 * 864e5) return null; if (r.prova && r.prova < hojeK()) r.prova = ''; return r; };
const guarda = r => caixa(() => r.id ? sessionStorage.setItem(RASC, JSON.stringify(r)) : localStorage.setItem(RASC, JSON.stringify({ ...r, t: Date.now() }))), larga = (tudo = true) => { const e = leDe(sessionStorage); caixa(() => sessionStorage.removeItem(RASC)); if (tudo && !e) caixa(() => localStorage.removeItem(RASC)); };
const local = (k, x) => { try { return x === undefined ? localStorage.getItem(k) : localStorage.setItem(k, x); } catch { return null; } };
const fala = (p, t) => `<div class="pv-f"><div class="pv-e">${estribo(p)}<p class="fala" aria-live="polite">${esc(t)}</p></div></div>`;
const lin = (a, b, c, { cl = '', href = '', d = '' } = {}) => `<${href ? `a href="${href}"` : 'div'} class="lin ${cl}"${d}><span>${a}</span><b>${b}</b><span class="num">${c}</span></${href ? 'a' : 'div'}>`;

// guia aberto na virada das 4 h: o dia que está escrito aqui já é ontem
const vira = (v, fim) => {
  if (!fim) return fim; const h = hojeK(), f = () => { if (!document.hidden && v.isConnected && hojeK() !== h && !document.querySelector('.modal')) { solta(); dispatchEvent(new HashChangeEvent('hashchange')); } }, r = setInterval(f, 30000), solta = () => { clearInterval(r); document.removeEventListener('visibilitychange', f); }; document.addEventListener('visibilitychange', f);
  return () => { solta(); fim(); };
};
export async function render(v, arg = '') {
  anotaRota(arg);
  const M = await modulos(); if (arg === 'novo:materias') await CATP; if (!v.isConnected) return null; let m;
  if (arg === 'novo' || arg.startsWith('novo:')) return criacao(v, M, arg.slice(5));
  const L = guias(), fim = passados(), acha = id => L.find(g => g.id === id);
  if ((m = /^(mudar|ajustar)(?::(.+))?$/.exec(arg))) { const g = acha(m[2]) || L[0]; if (!g) return vai('guia'); abreRasc(g); return vai('guia-novo:' + (m[1] === 'mudar' ? 'conferir' : 'ajuste')); }
  if (arg === 'fim' || arg.startsWith('fim:')) { const g = fim.find(x => x.id === arg.slice(4)) || fim[0]; return g ? depois(v, M, g) : vai('guia'); }
  if (!arg && fim.length) return depois(v, M, fim[0]);
  if (!L.length) return arg ? vai('guia') : criacao(v, M, 'data', true);
  if ((m = /^\d{4}-\d\d-\d\d$/.exec(arg))) return vira(v, dia(v, M, arg, L));
  if (!arg) { const r = remontou(); if (r) return vira(v, mudou(v, M, L, r)); }
  const g = arg ? acha(arg) : L[0]; return g ? vira(v, caminho(v, M, g, L)) : vai('guia');
}

// o guia que já existe vira rascunho: só muda ao salvar
const abreRasc = ({ id, nome, prova, mods, min, tipo, corte, ini }) => guarda({ id, nome, prova, mods, min, tipo, corte, ini, semData: !prova });

// ---------- criar e mudar ----------
const novo = M => { const f = S.st.settings.foco || [], mods = MATERIAS.filter(a => f.includes(a[0])).flatMap(a => modsDaMateria(M, a)); return { prova: '', mods, min: Array(7).fill(40), tipo: 'tp' }; };
const cfgDe = (r, M) => ({ nome: nomeDe(M, r), prova: r.prova, ini: r.ini && r.ini <= hojeK() ? r.ini : hojeK(), mods: r.mods, min: r.min, tipo: r.tipo, ...(r.id ? { re: hojeK() } : {}), ...(r.corte ? { corte: r.corte } : {}) }); // re: ao salvar, as fases contam de hoje (muda()); a prévia faz a mesma conta
const outros = r => guias().filter(g => g.id !== r.id);
let SIM = ['', null]; // a mesma conta é pedida por mais de uma parte da tela
const simula = (r, M) => { const k = JSON.stringify([r.id, cfgDe(r, M), S.st.updatedAt, temBanco()]); return SIM[0] === k ? SIM[1] : (SIM = [k, conta0(r, M)])[1]; }, conta0 = (r, M) => plano([{ id: r.id || 'gnovo', ...cfgDe(r, M) }, ...outros(r)].sort((a, b) => (a.prova || 'z') < (b.prova || 'z') ? -1 : 1), { hoje: null, so: r.id || 'gnovo' });
const aperta = (P, r) => P.estado === 'nao-cabe' || P.estado === 'unico' && P.fora.length > ((r.corte || {}).fora || []).length;
const livres = min => min.map((m, i) => m ? -1 : i).filter(i => i >= 0);
const textoDias = min => { const L = livres(min), on = 7 - L.length; return !L.length ? 'todos os dias' : on <= 3 ? 'só ' + lista(min.map((m, i) => m ? SEMANA[i] : '').filter(Boolean)) : `${lista(L.map(i => SEMANA[i]))} ${L.length > 1 ? 'livres' : 'livre'}`; };
const textoTempo = min => { const a = min.filter(Boolean), x = Math.min(...a), y = Math.max(...a); return !a.length ? 'nenhum minuto' : x === y ? tempo(x) : `de ${x} a ${y} minutos`; };
const TIPO = { t: ['Teórica', 'Resumos, cartões de texto e questões'], p: ['Prática', 'Fotos das peças, com o tempo de cada estação'], tp: ['As duas', 'Texto e peças, no mesmo guia'] };

function criacao(v, M, passo, aba = false) {
  let r = le(); if (!r || (aba && r.id)) r = novo(M); else if (!r.id && !r.escolheu) r.mods = novo(M).mods; // enquanto a pessoa não mexe na lista, valem os assuntos de 'Vendo agora'
  const edita = !!r.id; if (passo && !aba && guias().length && !le()) return vai('guia'); // Voltar do aparelho depois de montar: o rascunho acabou, e uma criação vazia parecia guia perdido
  if (!passo) passo = 'data'; if (![...PASSOS, 'ajuste', 'ordem'].includes(passo)) return vai('guia-novo');
  // endereço aberto no meio: volta ao primeiro passo que falta
  const falta = !r.prova && !r.semData ? 'data' : !r.mods.length ? 'materias' : ''; if (falta && PASSOS.indexOf(passo) !== PASSOS.indexOf(falta) && (PASSOS.indexOf(passo) > PASSOS.indexOf(falta) || passo.length < 7 && !PASSOS.includes(passo))) return vai('guia-novo:' + falta);
  if (passo === 'ajuste' && !aperta(simula(r, M), r)) return vai('guia-novo:tempo'); // já resolvido (Voltar ou recarregar): não há o que escolher aqui
  const d = fundo(aba); if (!aba) document.body.classList.add('visita', 'g-cri'); const T = TELA[passo](r, M);
  v.innerHTML = `<div class="pv cri p-${passo}${aba ? ' aba' : ''}">${fala(T.pose || 'oi', T.fala)}<div class="pv-t">${T.h ? `<h1>${T.h}</h1>` : `<h1 class="sr">${T.sr}</h1>`}${T.sub ? `<p class="mut">${T.sub}</p>` : ''}${T.corpo}<footer><button class="btn p lg" id="vai">${esc(T.bt)}</button><div>${aba ? '' : '<button class="btn g" id="vta">Voltar</button>'}${T.extra || ''}</div></footer></div></div>`;
  const f = $('.fala', v), diz = (t, p) => { if (t && f.textContent !== t) { f.textContent = t; f.classList.remove('nova'); f.offsetWidth; f.classList.add('nova'); } if (p) pose($('.pv-e .etb', v), p); }, X = { v, r, M, diz, bt: $('#vai', v), d, grava: () => guarda(r), segue: () => { guarda(r); location.hash = 'guia-novo:' + (edita && passo !== 'ajuste' ? aperta(simula(r, M), r) ? 'ajuste' : 'conferir' : T.prox()); } };
  $('#vta', v)?.addEventListener('click', () => { if (history.length > 1 && !(edita && passo === 'conferir')) return history.back(); larga(); aoGuia(d); }); // a edição entra com location.replace: antes dela pode haver qualquer tela
  $('#vai', v).onclick = () => (T.fim || X.segue)(X); const s = T.liga && T.liga(X); if (edita && !['conferir', 'ajuste'].includes(passo)) $('#vai', v).textContent = 'Pronto';
  return () => { document.body.classList.remove('g-cri'); s && s(); };
}

const TELA = {
  data: r => ({
    h: 'Quando é a prova?', fala: r.prova ? contaData(r.prova) : 'Diga o dia e eu monto o estudo até lá.', corpo: '<div class="mes"></div>', bt: 'Continuar', extra: '<button class="btn g" id="nsei">Ainda não sei a data</button>', prox: () => 'materias',
    liga(X) {
      const { v, r } = X, h = hojeK(), max = soma(h, 365), q = $('.mes', v); let foco = r.prova && r.prova >= h ? r.prova : h, mes = (foco === h && !r.prova ? soma(h, 7) : foco).slice(0, 7);
      const pinta = leva => {
        const [y, m] = mes.split('-').map(Number), n = new Date(y, m, 0).getDate(), a = new Date(y, m - 1, 1).getDay(), K = d => `${mes}-${String(d).padStart(2, '0')}`; if (foco.slice(0, 7) !== mes) foco = K(1) < h ? h : K(1);
        q.innerHTML = `<div class="mesn"><h2 id="mt">${Maius(MESES[m - 1])} de ${y}</h2><div><button class="btn g s" data-m="-1"${mes <= h.slice(0, 7) ? ' disabled' : ''}>${Maius(MESES[(m + 10) % 12])}</button><button class="btn g s" data-m="1"${mes >= max.slice(0, 7) ? ' disabled' : ''}>${Maius(MESES[m % 12])}</button></div></div><div class="cale" role="grid" aria-labelledby="mt"><div role="row">${SEM.map((s, i) => `<small role="columnheader" aria-label="${SEMANA[i]}">${s[0].toUpperCase()}</small>`).join('')}</div>${semanas(a, n).map(w => `<div role="row">${w.map(d => { if (!d) return '<span role="gridcell"></span>'; const k = K(d), x = k < h || k > max; return `<span role="gridcell"${k === r.prova ? ' aria-selected="true"' : ''}><button data-d="${k}" tabindex="${k === foco ? 0 : -1}" aria-pressed="${k === r.prova}" aria-label="${comSemana(k)}${k === h ? ', hoje' : ''}"${k === h ? ' class="ho"' : ''}${x ? ' disabled' : ''}>${d}</button></span>`; }).join('')}</div>`).join('')}</div>`;
        X.bt.disabled = !r.prova; X.bt.textContent = r.prova ? 'Continuar' : 'Escolha o dia'; if (leva) $(`[data-d="${foco}"]`, q)?.focus();
      };
      q.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { const [y, m] = mes.split('-').map(Number), d = new Date(y, m - 1 + +b.dataset.m, 1, 12); mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; const s = b.dataset.m; pinta(); const z = $(`[data-m="${s}"]`, q); (z.disabled ? $('[data-m]:not([disabled])', q) : z)?.focus(); return; } r.prova = foco = b.dataset.d; r.semData = false; delete r.corte; X.grava(); pinta(true); X.diz(contaData(r.prova)); };
      q.onkeydown = e => { const p = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, PageUp: -28, PageDown: 28 }[e.key]; if (!p || !e.target.dataset.d) return; e.preventDefault(); const k = soma(foco, p); foco = k < h ? h : k > max ? max : k; mes = foco.slice(0, 7); pinta(true); };
      $('#nsei', v).onclick = () => { r.prova = ''; r.semData = true; delete r.corte; X.segue(); }; pinta();
    }
  }),
  materias: (r, M) => ({
    h: 'O que cai na prova?', fala: contaMods(r, M), corpo: '<div class="regs" role="group" aria-label="Por região"></div><div id="lst"></div>', bt: 'Continuar', extra: `<button class="btn g" id="modo">${r.porResumo ? 'Escolher por matéria' : 'Escolher por resumo'}</button>`, prox: () => 'tipo',
    liga(X) {
      const { v, r, M } = X, sel = new Set(r.mods), ordem = [...r.mods], G = [...new Map(M.map(m => [m.cat, 1])).keys()];
      const poeM = (L, on) => { for (const i of L) if (on) { if (!sel.has(i)) { sel.add(i); ordem.push(i); } } else sel.delete(i); r.mods = ordem.filter((x, i) => sel.has(x) && ordem.indexOf(x) === i); r.escolheu = 1; delete r.corte; X.grava(); };
      const estado = L => { const n = L.filter(i => sel.has(i)).length; return n === L.length ? 'true' : n ? 'mixed' : 'false'; }, bt = (k, n, L, sub = '') => { const e = estado(L); return `<button data-k="${k}" aria-pressed="${e}"><span>${esc(n)}${e === 'mixed' ? `<small>${L.filter(i => sel.has(i)).length} de ${L.length} resumos</small>` : sub ? `<small>${sub}</small>` : ''}</span>${CHECK}</button>`; };
      const acha = k => k[0] === 'r' ? REGIOES.find(x => 'r' + x.id === k).mods : k[0] === 'a' ? modsDaMateria(M, MATERIAS.find(a => 'a' + a[0] === k)) : [k.slice(2)];
      const pinta = foco => {
        $('.regs', v).innerHTML = REGIOES.map(x => { const e = estado(x.mods); return `<button class="chip${e === 'true' ? ' on' : ''}" data-k="r${x.id}" aria-pressed="${e === 'true'}">${esc(x.n)}</button>`; }).join('');
        $('#lst', v).innerHTML = r.porResumo ? G.map(c => { const L = M.filter(m => m.cat === c); return `<h2>${esc(nomeCat(c))}</h2><div class="ass" role="group" aria-label="${esc(nomeCat(c))}">${L.map(m => bt('m:' + m.id, m.t, [m.id], m.min + ' min de leitura')).join('')}</div>`; }).join('') : `<div class="ass" role="group" aria-label="Matérias">${MATERIAS.map(a => bt('a' + a[0], a[1], modsDaMateria(M, a))).join('')}</div>`;
        X.bt.disabled = !r.mods.length; if (!r.mods.length) X.bt.textContent = r.porResumo ? 'Escolha um resumo' : 'Escolha uma matéria'; else X.bt.textContent = r.id ? 'Pronto' : 'Continuar'; if (foco) $(`[data-k="${foco}"]`, v)?.focus({ preventScroll: true });
      };
      let t = 0; v.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const L = acha(b.dataset.k), on = estado(L) !== 'true'; poeM(L, on); pinta(b.dataset.k); X.diz(contaMods(r, M), on ? 'festa' : null); clearTimeout(t); t = setTimeout(() => v.isConnected && X.diz('', 'oi'), 1500); });
      $('#modo', v).onclick = e => { r.porResumo = !r.porResumo; X.grava(); e.currentTarget.textContent = r.porResumo ? 'Escolher por matéria' : 'Escolher por resumo'; pinta(); scrollTo(0, 0); }; pinta(); return () => clearTimeout(t);
    }
  }),
  tipo: r => ({
    h: 'Como é a prova?', fala: 'Eu treino você do mesmo jeito que ela cobra.', corpo: radios('tipo', Object.entries(TIPO).map(([k, [t, s]]) => [k, t, s]), r.tipo), bt: 'Continuar', prox: () => 'tempo',
    liga: X => ligaRadios(X.v, k => { X.r.tipo = k; delete X.r.corte; X.grava(); })
  }),
  tempo: (r, M) => {
    const dif = r.porDia || new Set(r.min.filter(Boolean)).size > 1, O2 = outros(r); return {
      h: O2.length ? 'Quanto tempo para esta prova?' : 'Quanto tempo você tem?', fala: '', bt: 'Continuar', extra: `<button class="btn g" id="dif">${dif ? 'O mesmo tempo todo dia' : 'Tempo diferente em cada dia'}</button>`, prox: () => aperta(simula(r, M), r) ? 'ajuste' : 'conferir',
      corpo: `<div id="tp"></div>${O2.length ? '<p class="nota" id="sm" aria-live="polite"></p>' : ''}<div class="prv0"><div class="cx-c"></div><p><b>Hoje</b><span class="mut" id="cta" aria-live="polite"></span></p></div>`,
      liga(X) {
        const { v, r } = X, O = [1, 2, 3, 4, 5, 6, 0]; let tC = 0, base = Math.max(...r.min) || 40; const on = r.min.map(Boolean);
        const soma2 = () => { if (O2.length) $('#sm', v).textContent = somaProvas(r, O2); }, conta = () => { soma2(); const P = simula(r, M), b = X.bt; b.disabled = P.estado === 'sem-tempo'; $('#cta', v).textContent = P.estado === 'sem-tempo' ? '' : contaDias(P, r); X.diz(falaPlano(P, r), P.estado === 'nao-cabe' || P.estado === 'sem-tempo' ? 'aflito' : 'oi'); };
        // a conta do plano espera o dedo assentar: a régua nunca trava
        const muda1 = () => { delete r.corte; $('.prv0', v).classList.add('esp'); clearTimeout(tC); tC = setTimeout(() => { X.grava(); conta(); $('.prv0', v)?.classList.remove('esp'); }, 220); };
        const pinta = foco => {
          $('#tp', v).innerHTML = r.porDia ? `<div class="pdia">${O.map(i => `<div class="lin" role="group" aria-label="${SEMANA[i]}"><b>${Maius(SEMANA[i])}</b><button class="mm" data-i="${i}" data-p="-10" aria-label="Menos tempo"${r.min[i] ? '' : ' disabled'}>−</button><span class="num">${r.min[i] ? minu(r.min[i]) : 'livre'}</span><button class="mm" data-i="${i}" data-p="10" aria-label="Mais tempo"${r.min[i] >= 240 ? ' disabled' : ''}>+</button></div>`).join('')}</div>` : `<div class="gtp"><b class="num">${base}</b><span>minutos por dia</span></div><div class="reg"><button class="mm" data-t="-5" aria-label="Menos tempo">−</button><input class="range r2" type="range" min="10" max="180" step="5" value="${base}" aria-label="Minutos por dia" aria-valuetext="${base} minutos"><button class="mm" data-t="5" aria-label="Mais tempo">+</button></div><div class="dsem" role="group" aria-label="Dias de estudo">${O.map(i => `<button data-s="${i}" aria-pressed="${on[i]}" aria-label="${SEMANA[i]}">${CHECK}${SEM[i]}</button>`).join('')}</div>`;
          const g = $('.range', v); if (g) { const f = () => g.style.setProperty('--v', (base - 10) / 1.7 + '%'); f(); g.oninput = () => { base = +g.value; $('.gtp b', v).textContent = base; g.setAttribute('aria-valuetext', base + ' minutos'); f(); r.min = on.map(x => x ? base : 0); muda1(); }; } if (foco) $(foco, v)?.focus({ preventScroll: true });
        };
        if (dif) r.porDia = true; pinta(); conta();
        $('#tp', v).onclick = e => { const b = e.target.closest('button'); if (!b) return; const { t, s, i, p } = b.dataset; if (t) { base = Math.max(10, Math.min(180, base + +t)); r.min = on.map(x => x ? base : 0); pinta(`[data-t="${t}"]`); } else if (s) { on[s] = !on[s]; r.min = on.map(x => x ? base : 0); b.setAttribute('aria-pressed', on[s]); } else if (i) { r.min[i] = Math.max(0, Math.min(240, r.min[i] + +p)); pinta(`[data-i="${i}"][data-p="${p}"]:not([disabled]),[data-i="${i}"]:not([disabled])`); } muda1(); };
        $('#dif', v).onclick = e => { r.porDia = !r.porDia; if (!r.porDia) { base = Math.max(10, Math.min(180, Math.max(...r.min) || 40)); r.min.forEach((m, i) => { on[i] = !!m; }); r.min = on.map(x => x ? base : 0); } e.currentTarget.textContent = r.porDia ? 'O mesmo tempo todo dia' : 'Tempo diferente em cada dia'; pinta(); muda1(); };
        previa(v, r, M); return () => { if (tC) X.grava(); clearTimeout(tC); };
      }
    };
  },
  ajuste: (r, M) => {
    const P = simula(r, M), nome = i => (M.find(m => m.id === i) || {}).t || i, sai = P.fora.length ? `${pl(P.fora.length, 'resumo fica', 'resumos ficam')} de fora` : P.leves.length ? `${pl(P.leves.length, 'resumo vira', 'resumos viram')} leitura curta: ${P.leves.map(nome).join('; ')}` : ''; return {
      pose: 'aflito', fala: 'Do jeito que está, não cabe.', h: P.faltaMin > 0 ? `Falta${P.faltaMin === 1 || (P.faltaMin >= 60 && P.faltaMin < 120) ? '' : 'm'} ${tempo(P.faltaMin)} de estudo` : 'Não cabe tudo', sub: `${sai ? `Com ${textoTempo(r.min)}${new Set(r.min.filter(Boolean)).size > 1 ? '' : ' por dia'}, ${esc(sai)}. ` : ''}Escolha o que muda.`,
      corpo: '<div id="ops" aria-live="polite"><p class="mut fzc">Vendo o que dá para mudar…</p></div>', bt: 'Montar assim', extra: r.mods.length > 1 ? '<a class="btn g" href="#guia-novo:ordem">Trocar a ordem</a>' : '', prox: () => 'conferir',
      liga(X) { let O = [], k = ''; X.bt.disabled = true; opcoesAos({ id: r.id, ...cfgDe(r, M) }, respiro).then(L => { const c = $('#ops', X.v); if (!c || !c.isConnected) return; O = L; const x0 = O.find(o => o.cabe) || O[0]; k = x0 && x0.id; c.innerHTML = radios('op', O.map(o => [o.id, o.t.replace(/(\d+) minutos/, (_, n) => tempo(+n)), o.fora ? o.fora.map(nome).join('; ') : o.s]), k); ligaRadios(X.v, z => { k = z; }); X.bt.disabled = false; }); X.bt.onclick = () => { const o = O.find(z => z.id === k); Object.assign(X.r, o ? o.patch : {}); const Q = simula(X.r, M); if (aperta(Q, X.r)) X.r.corte = { ...(X.r.corte || {}), fora: Q.fora }; X.segue(); }; }
    };
  },
  // o que fica por último é o primeiro a sair quando falta tempo
  ordem: (r, M) => ({
    h: 'O que é mais importante?', sub: 'O guia começa por cima. Se faltar tempo, sai de baixo.', fala: 'Suba o que não pode faltar.', corpo: '<ol class="ord"></ol>', bt: 'Pronto', prox: () => aperta(simula(r, M), r) ? 'ajuste' : 'conferir',
    liga(X) {
      const { v, r } = X, pinta = f => { $('.ord', v).innerHTML = r.mods.map((id, i) => { const m = M.find(x => x.id === id); return `<li class="lin"><b>${esc(m ? m.t : id)}</b><button class="mm" data-i="${i}" data-p="-1" aria-label="Subir"${i ? '' : ' disabled'}>${SETA}</button><button class="mm d" data-i="${i}" data-p="1" aria-label="Descer"${i < r.mods.length - 1 ? '' : ' disabled'}>${SETA}</button></li>`; }).join(''); if (f) ($(f, v) || $('.ord button:not([disabled])', v))?.focus(); }; pinta();
      $('.ord', v).onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const i = +b.dataset.i, j = i + +b.dataset.p; [r.mods[i], r.mods[j]] = [r.mods[j], r.mods[i]]; delete r.corte; X.grava(); suave(() => pinta(`[data-i="${j}"][data-p="${b.dataset.p}"]:not([disabled])`)); };
    }
  }),
  conferir: (r, M) => {
    const P = simula(r, M), b = (t, p) => `<a href="#guia-novo:${p}">${esc(t)}</a>`, fora = (r.corte && r.corte.fora) || P.fora, aj = ajustes(M, P, r.mods), ed = !!r.id; return {
      sr: ed ? 'Mudar o guia' : 'Conferir o guia', pose: ed ? 'oi' : 'festa', fala: ed ? 'O que mudou?' : 'Confira antes de começar.', bt: ed ? 'Salvar' : 'Começar o guia', prox: () => 'conferir',
      corpo: `<p class="frase">${r.prova ? `A prova é ${b({ t: 'teórica', p: 'prática', tp: 'teórica e prática' }[r.tipo], 'tipo')}, em ${b(porExtenso(r.prova), 'data')}, de ` : `${b('Ainda sem data', 'data')}, a prova é ${b({ t: 'teórica', p: 'prática', tp: 'teórica e prática' }[r.tipo], 'tipo')}, de `}${lista(partesDe(M, r.mods).map(t => b(t, 'materias')))}. Estudo ${b(textoTempo(r.min), 'tempo')}, ${livres(r.min).length && livres(r.min).length < 4 ? 'com ' : ''}${b(textoDias(r.min), 'tempo')}.</p>${fora.length ? `<p class="nota">Fica${fora.length > 1 ? 'm' : ''} de fora: ${nomesDe(M, fora)}.</p>` : ''}${aj ? `<p class="nota">${aj}</p>` : ''}<div class="prv0"><div class="cx-c"></div><p><b>Hoje</b><span class="mut">${contaDias(P, r)}</span></p></div>${ed ? '<div class="enc-g"><button class="btn g" id="enc">Encerrar este guia</button></div>' : ''}`,
      extra: r.mods.length > 1 ? '<a class="btn g" href="#guia-novo:ordem">Trocar a ordem</a>' : '',
      liga(X) {
        previa(X.v, r, M); if (P.estado === 'sem-tempo') X.bt.disabled = true;
        const e = $('#enc', X.v); if (e) e.onclick = () => { const j = modal('<h2>Encerrar este guia?</h2><p class="mut">O plano sai do Início. Tudo o que você estudou continua nas revisões.</p><div class="row"><button class="btn g" data-close>Voltar</button><span class="sp"></span><button class="btn p" id="ok">Encerrar</button></div>'); $('#ok', j.el).onclick = () => { j.close(); apaga(r.id); larga(); toast('Guia encerrado'); aoGuia(X.d); }; };
      },
      fim(X) { const c = cfgDe(r, M); X.bt.disabled = true; if (ed) { muda(r.id, { ...c, corte: r.corte || undefined }); toast('Guia atualizado'); } else cria(c); larga(); aoGuia(X.d); }
    };
  }
};
// o que o plano apertou para caber, numa frase
const ajustes = (M, P, mods) => { const R = resumo(), tem = k => mods.some(i => (R[i] || {})[k] > 0), menosC = P.corte < 1 && tem('nt'), menosF = P.fotos < 1 && tem('fotos'), L = [P.leves.length ? `a leitura fica só na revisão final em ${nomesDe(M, P.leves)}` : '', menosC ? `entram só os cartões${menosF ? ' e as fotos' : ''} mais importantes` : menosF ? 'entram só as fotos mais importantes' : ''].filter(Boolean); return L.length ? `Para caber, ${lista(L)}.` : ''; };
const SETA = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14.500 6-6 6 6"/></svg>';
const semanas = (a, n) => { const L = [...Array(a).fill(0), ...Array.from({ length: n }, (_, i) => i + 1)]; while (L.length % 7) L.push(0); return Array.from({ length: L.length / 7 }, (_, i) => L.slice(i * 7, i * 7 + 7)); };
const contaData = k => { const n = entre(hojeK(), k); return n <= 0 ? 'É hoje.' : n === 1 ? 'É amanhã. Vamos ao que mais importa.' : `Dá ${n} dias, contando hoje.`; };
const contaMods = (r, M) => { if (!r.mods.length) return r.porResumo ? 'Marque os resumos que caem.' : 'Marque tudo o que cai.'; const n = r.mods.length, a = MATERIAS.filter(x => { const L = modsDaMateria(M, x); return L.some(i => r.mods.includes(i)); }).length; return `${pl(a, 'matéria', 'matérias')}, ${pl(n, 'resumo', 'resumos')}.`; };
const contaDias = (P, r) => { const { materia: a, revisao: b } = P.conta; return !r.prova ? 'São quatro semanas. Quando souber a data, o guia se ajusta.' : [a ? `${pl(a, 'dia', 'dias')} de matéria` : '', b ? `${b}${a ? '' : b === 1 ? ' dia' : ' dias'} de revisão` : ''].filter(Boolean).join(', '); };
// com outra prova marcada: quanto ela já ocupa e a quanto o dia chega com as duas
const somaProvas = (r, L) => { const de = i => L.reduce((a, g) => a + (g.min[i] || 0), 0), S0 = r.min.map((m, i) => m && de(i) ? m + de(i) : 0), x = Math.max(...S0), y = Math.min(...S0.filter(Boolean)), um = L.length === 1, m0 = L[0].min; return `${um ? `A outra prova já usa ${textoTempo(m0)}${new Set(m0.filter(Boolean)).size > 1 ? '' : ' por dia'}, ${textoDias(m0)}` : `As outras provas já usam até ${tempo(Math.max(...m0.map((_, i) => de(i))))} por dia`}. ${x ? `${S0.some((s, i) => !s && (r.min[i] || de(i))) ? 'Nos dias em que se encontram, são' : 'Somando, são'} ${x === y ? tempo(x) : `até ${tempo(x)}`}.` : um ? 'Os dias das duas não se encontram.' : 'Os dias não se encontram.'}`; };
const falaPlano = (P, r) => P.estado === 'sem-tempo' ? 'Escolha pelo menos um dia.' : P.estado === 'nao-cabe' || aperta(P, r) ? 'Assim não cabe tudo.' : P.estado === 'prova' ? 'É hoje. Só um aquecimento.' : P.estado === 'unico' || P.estado === 'vespera' ? 'Um dia só: vamos ao principal.' : P.corte < 1 || P.fotos < 1 || P.leves.length ? 'Cabe, com o que é mais importante.' : P.estado === 'justo' ? 'Cabe tudo, mas sem sobra.' : 'Cabe tudo, com folga para revisar.';
let CATS = null; const nomeCat = c => (CATS || {})[c] || c, CATP = load('data/modules.json').then(m => { CATS = Object.fromEntries(m.cats.map(c => [c.id, c.n])); }).catch(() => { }); // nomes dos sistemas, para escolher por resumo
const radios = (n, L, cur) => `<div class="op2" role="radiogroup" aria-labelledby="${n}">${L.map(([k, t, s]) => `<button class="lin" role="radio" data-r="${k}" aria-checked="${k === cur}" tabindex="${k === cur ? 0 : -1}"><b>${esc(t)}<small>${esc(s || '')}</small></b><i class="r"></i></button>`).join('')}</div>`;
function ligaRadios(v, ao) {
  const B = $$('[data-r]', v), g = $('.op2', v), h = $('h1', v); if (h) { h.id = 'rh'; g.setAttribute('aria-labelledby', 'rh'); } const marca = (b, f) => { B.forEach(x => { x.setAttribute('aria-checked', x === b); x.tabIndex = x === b ? 0 : -1; }); f && b.focus(); ao(b.dataset.r); };
  B.forEach((b, i) => { b.onclick = () => marca(b); b.onkeydown = e => { const p = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (p) { e.preventDefault(); marca(B[(i + p + B.length) % B.length], true); } }; });
}
// a coluna apagada, do começo do guia até a prova
function previa(v, r, M) { const c = $('.cx-c', v); if (!r.prova || entre(hojeK(), r.prova) < 1) { const p = $('.prv0', v); if (p) p.classList.add('vz'); return; } const d = colunaDe({ id: r.id || 'gnovo', ...cfgDe(r, M) }); if (d) poe(c, r.id ? d : { ...d, feitas: Array(24).fill(false), parte: 0, nome: 'O caminho de hoje até a prova' }); }

// ---------- o caminho ----------
// dia com matéria de duas provas: o título é o assunto da mais próxima; embaixo vai o da outra
const tambem = (M, d, L) => { const m = donoDoDia(d), a = d.itens.find(i => i.mods[0] === m && ['ler', 'novos', 'conf'].includes(i.tipo)); if (!a) return ''; for (const g of L) if (g.id !== a.g) { const o = donoDoDia({ itens: parteDe(d.itens, g.id) }); if (o) return `E ${minus(nomeDe(M, { mods: [o] }))}, da ${g.prova ? `prova de ${porExtenso(g.prova)}` : 'prova sem data'}`; } return ''; };
const RESTO = 16; // dias à vista; os outros ficam recolhidos por semana
function caminho(v, M, g, L) {
  const faz = []; let sig = '';
  const monta = () => {
    faz.splice(0).forEach(f => f()); const h = hojeK(), H = hoje(), P = plano(), n = g.prova ? entre(h, g.prova) : null, D = (g === L[0] ? P.dias : P.dias.map(d => { const u = P.por[g.id].dias.find(x => x.dia === d.dia), itens = parteDe(d.dia === h && H ? H.itens : d.itens, g.id); return { ...d, itens, fase: d.dia === h ? itens.length ? 'aprender' : 'folga' : u ? u.fase : 'folga', assunto: '' }; })).filter(d => !g.prova || d.dia <= g.prova), ds = L.length > 1; sig = JSON.stringify([P.dias, H]);
    const sobra = P.estado === 'nao-cabe' ? P.fora.filter(i => g.mods.includes(i) && !((g.corte || {}).fora || []).includes(i)) : [];
    const prim = g === L[0], pr = preparo(g), ja = [...estudou(g)].filter(d => d < h);
    const linha = d => { const hj = d.dia === h && prim, itens = hj && H ? H.itens : d.itens, prova = d.dia === g.prova, f = prova ? 'prova' : hj && H ? H.fase : d.fase, t = f === 'prova' ? 'Prova' : tituloDoDia(M, { ...d, fase: f, itens }), mi = itens.reduce((a, i) => a + i.min, 0); const dd = { ...d, itens, assunto: hj && H ? H.assunto : d.assunto }, sub = f === 'prova' ? '' : prim && ds && tambem(M, dd, L) || resumoDoDia(dd); return lin(diaCurto(d.dia), esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''), hj && H && H.pronto ? 'feito' : f === 'prova' || !mi ? '' : minu(mi), { cl: hj ? 'ag' : f === 'folga' || !itens.length && !prova ? 'fo' : prova ? 'pr' : '', href: itens.length && !prova ? '#guia-' + d.dia : '', d: ` data-dia="${d.dia}"` }); };
    // semanas de segunda a domingo
    const seg = k => soma(k, -(dataDe(k).getDay() + 6) % 7), S0 = seg(h), G = []; for (const d of D) { if (prim && d.dia === h) continue; const s = seg(d.dia); let x = G.find(y => y.s === s); if (!x) G.push(x = { s, d: [] }); x.d.push(d); }
    const tit = s => s === S0 ? 'Esta semana' : s === soma(S0, 7) ? 'Semana que vem' : `${dataDe(s).getDate()}${dataDe(s).getMonth() === dataDe(soma(s, 6)).getMonth() ? '' : ' de ' + MESES[dataDe(s).getMonth()]} a ${porExtenso(soma(s, 6))}`;
    let postos = 0; const semanasH = G.map(x => { const abre = D.length <= RESTO || postos < 2; postos++; const R = `<div class="dias">${x.d.map(linha).join('')}</div>`; return abre ? `<h2>${tit(x.s)}</h2>${R}` : `<details><summary>${tit(x.s)}</summary>${R}</details>`; }).join('');
    const antes = g.ini < h ? Array.from({ length: Math.min(60, entre(g.ini, h)) }, (_, i) => soma(h, -1 - i)) : [];
    const cai = g.mods.map(id => { const x = pr.mods.find(y => y.id === id) || { total: 0 }, m = M.find(y => y.id === id); return m && `<a class="lin seg-l${x.fora ? ' fo' : ''}" href="#teoria-${id}" style="--p:${x.total ? Math.round(100 * x.firme / x.total) : x.lido ? 100 : 0}%"><b>${esc(m.t)}</b><span class="num">${x.fora ? 'fora do guia' : x.total ? n !== null && n < 2 ? '' : x.firme ? `${x.firme} de ${x.total}` : pl(x.total, 'cartão', 'cartões') : x.lido ? 'lido' : 'a ler'}</span></a>`; }).filter(Boolean).join('');
    const amanha = H && H.pronto || H && H.folga ? P.dias.find(d => d.dia > h && d.itens.length && d.fase === 'aprender') : null, prox = H && H.itens.find(i => !i.ok), foi = H && H.itens.some(i => i.feito > 0);
    const bt = !prim ? '' : n === 0 ? H && H.itens.some(i => i.aq) ? '<a class="btn p lg" href="#flashcards-guia-aquece">Aquecer</a>' : '' : prox ? `<a class="btn p lg" href="${esc(prox.rota)}">${n === 1 && soRevisao(H) ? 'Revisão leve' : foi ? 'Continuar o dia' : 'Começar o dia'}</a>` : amanha ? `<a class="btn p lg" href="#guia-${amanha.dia}">${entre(h, amanha.dia) === 1 ? 'Adiantar amanhã' : `Adiantar ${SEMANA[dataDe(amanha.dia).getDay()]}`}</a>` : '';
    const A = prim && H ? acoes(M, L, H) : { html: '' };
    const seg1 = !g.prova && dataDe(h).getDay() === 1 && local('corpus-guia-data') !== h;
    v.innerHTML = `<div class="gui"><section class="gui-a">${prim ? '' : `<a class="volta" href="#guia">${ic('arrowl')}Guia</a>`}<h1>${n === null ? 'Prova sem data' : n === 0 ? 'Boa prova' : n === 1 ? 'Amanhã é <br>a prova' : `${n} dias para <br>a prova`}</h1><p>${esc(nomeDe(M, g))}. ${H && H.pronto && prim && n ? `O dia de hoje está feito. ${n === 1 ? '' : esc(oQueVem())}` : prim && H && H.folga ? `Hoje é folga. ${esc(oQueVem())}` : n === 0 ? '' : n === 1 && (!prim || !H || soRevisao(H)) ? 'Nada de matéria nova hoje.' : `${Maius(textoTempo(g.min))}${new Set(g.min.filter(Boolean)).size > 1 ? '' : ' por dia'}, ${textoDias(g.min)}.`}</p>${seg1 ? `<div class="av">${estribo('oi')}<div><b>Já sabe a data da prova?</b><span>Com ela, o guia divide o tempo até lá.</span><div class="row"><a class="btn s p" id="mdt" href="#guia-novo:data">Marcar</a><button class="btn g s" id="ndt">Ainda não</button></div></div></div>` : ''}${sobra.length ? `<p class="nota">${naoCabe(M, sobra)} <a href="#guia-ajustar:${g.id}">Ajustar</a></p>` : ''}<div class="gui-b">${bt}<a class="btn g" href="#guia-mudar:${g.id}">Mudar o guia</a></div>${prim && H && H.itens.length ? `<section class="hje" aria-label="Hoje"><h2>Hoje${H.pronto ? '' : foi ? `, ${H.faltam < 2 ? 'falta' : 'faltam'} ${tempo(H.faltam)}` : `, ${tempo(H.min)}`}</h2>${passos(M, H.itens)}${A.html}</section>` : ''}
      ${ds ? `<h2>Outras provas</h2><nav class="dias" aria-label="Outras provas">${L.filter(x => x !== g).map(x => lin(x.prova ? curta(x.prova) : 'Sem data', esc(nomeDe(M, x)), x.prova ? pl(entre(h, x.prova), 'dia', 'dias') : '', { href: x === L[0] ? '#guia' : '#guia-' + x.id })).join('')}</nav>` : ''}
      <div class="sems">${semanasH}</div>
      <h2>O que cai</h2><nav class="dias cai" aria-label="O que cai">${cai}</nav>${pr.mods.some(x => x.firme) && !(n !== null && n < 2) ? '<p class="mut leg">Cartões que você já fixou, do total de cada resumo.</p>' : ''}${pr.sim && pr.sim.n >= 20 ? `<p class="mut leg">Nas questões do guia, ${pr.sim.ok} certas de ${pr.sim.n}.</p>` : ''}
      ${antes.length ? `<details class="ant"><summary>Dias anteriores</summary><div class="dias">${antes.map(k => lin(diaCurto(k) + (dataDe(k).getMonth() === dataDe(h).getMonth() ? '' : ' ' + MESES[dataDe(k).getMonth()].slice(0, 3)), ja.includes(k) ? 'Estudou' : g.min[dataDe(k).getDay()] ? 'Sem estudo' : 'Folga', '', { cl: ja.includes(k) ? '' : 'fo' })).join('')}</div></details>` : ''}
      <p class="outra"><a class="btn g" href="#guia-novo" id="mais">Marcar outra prova</a></p></section><div class="gui-f" id="gf" data-peca="coluna"></div></div>`;
    $('#mais', v).onclick = () => larga(false); if (A.html) A.liga(v, () => suave(monta)); const nd = $('#ndt', v); if (nd) { nd.onclick = () => { local('corpus-guia-data', h); suave(monta); }; $('#mdt', v).onclick = () => { local('corpus-guia-data', h); abreRasc(g); }; }
    faz.push(figura($('#gf', v), M, g, H, P, prim));
  };
  monta(); const tam = () => monta(); largo.addEventListener('change', tam); let vivo = true;
  // o banco de cartões chega depois: se ele muda a conta, a tela acompanha
  buildBank().then(() => { if (vivo && v.isConnected && !document.querySelector('.modal') && JSON.stringify([plano().dias, hoje()]) !== sig) { const y = scrollY; monta(); scrollTo(0, y); } }).catch(() => { });
  return () => { vivo = false; largo.removeEventListener('change', tam); faz.forEach(f => f()); };
}
// a coluna: em pé no computador, deitada nas outras telas. Sem data, a peça do assunto de hoje
function figura(host, M, g, H, P, prim = true) {
  const d = colunaDe(g, Date.now(), prim ? H : null); if (!d) { const m = donoDoDia(H || { itens: [] }) || g.mods[0]; return peca3d(host, M, m); }
  const h = hojeK(), t = H && prim ? tituloDoDia(M, H) : '', festa = prim && H && H.pronto && !H.folga && local(FEZ) !== H.dia && d.faltam > 0; d.sub = t.length > 30 ? t.includes(':') && d0(H) ? t.split(':')[0] : t.replace(/,? (e )?[^,]*$/, '') : t; if (festa) d.parte = .92;
  const pe = largo.matches; if (pe) { d.sub = d.vert + (t ? `, ${minus(t)}` : ''); d.blocos = blocos(M, g, P, d); d.prova = Maius(comSemana(g.prova)); }
  const q = (pe ? painel : quadro)(host, d); if (festa) q.p.then(() => setTimeout(() => { if (!host.isConnected) return; q.completa(); local(FEZ, H.dia); }, 700));
  const raiz = host.closest('.gui'), passa = e => { const a = e.target.closest?.('[data-dia]'); q.marca(a && a.dataset.dia > h ? indiceDo(g, a.dataset.dia, d.porV) : -1); }; if (pe && raiz) { raiz.addEventListener('pointerover', passa); raiz.addEventListener('focusin', passa); }
  return () => q.solta();
}
const d0 = H => !!donoDoDia(H); // só o nome de um resumo se corta nos dois-pontos; 'Véspera: só revisão leve' fica inteiro
const naoCabe = (M, F) => `Não cabe tudo: ${F.length > 1 ? 'ficam' : 'fica'} de fora ${nomesDe(M, F)}.`;
const minus = t => /^[A-ZÀ-Ú]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
// as matérias na altura das suas vértebras: o que já foi lido, o que vem e a reta final
function blocos(M, g, P, d) {
  const mat = id => { const m = M.find(x => x.id === id), a = m && MATERIAS.find(z => z[2].includes(m.cat)); return a ? a[1] : ''; }, L = [], poeB = (i, n, k, foi) => { if (i < 0 || i > 23 || !n) return; const u = L[L.length - 1]; if (u && u.n === n && u.foi === foi) { u.ate = Math.max(u.ate, i); u.b = k; } else if (u && i <= u.ate) return; else L.push({ de: i, ate: i, n, a: k, b: k, foi }); };
  for (const [k, x] of Object.entries(S.st.guias || {}).filter(([k, x]) => k.startsWith(g.id + ':l:') && !x.off && x.dia < hojeK()).sort((a, b) => a[1].dia < b[1].dia ? -1 : 1)) poeB(indiceDo(g, x.dia, d.porV), mat(k.split(':')[2]), x.dia, true);
  for (const x of (P.por ? P.por[g.id] : P).dias) { if (x.dia >= g.prova || x.dia <= hojeK()) continue; const i = x.itens.length && x.fase === 'aprender' ? donoDoDia({ itens: x.itens.filter(y => y.g === g.id) }) : null; poeB(indiceDo(g, x.dia, d.porV), i ? mat(i) : ['consolidar', 'ensaio', 'vespera'].includes(x.fase) ? 'Reta final' : '', x.dia, false); }
  return L.slice(0, 9).map(b => ({ ...b, s: b.a === b.b ? curta(b.a) : `${dataDe(b.a).getMonth() === dataDe(b.b).getMonth() ? dataDe(b.a).getDate() : curta(b.a)} a ${curta(b.b)}` }));
}
// a peça do assunto, com a camada de imagem para enquanto o 3D não chega
function peca3d(host, M, id) {
  const m = M.find(x => x.id === id); if (!m) return () => { }; host.classList.add('peca'); const baixo = !largo.matches, C = new Map(); let cur = null;
  const base = {
    async mostra(q) { const F = await load('data/figuras.json'), f = F[q.slice(2)] || F.geral; if (cur) return; const e = document.createElement('div'); e.className = 'plc on'; e.innerHTML = `<img alt="" src="${f.img}">`; const im = e.firstChild; await im.decode(); host.prepend(e); cur = e; const R = f.w / f.h, pos = () => { const W = host.clientWidth, H = host.clientHeight, t = baixo ? 60 : 70, h = Math.min(H - t - 20, W * .8 / R); im.style.cssText = `position:absolute;max-width:none;height:${h}px;width:${h * R}px;left:${(W - h * R) / 2}px;top:${t + (H - t - h) / 2 - 6}px`; }; pos(); C.set(e, new ResizeObserver(pos)).get(e).observe(host); },
    limpa() { for (const [e, o] of C) { o.disconnect(); e.remove(); } C.clear(); cur = null; }, solta() { this.limpa(); }
  };
  const p = palco(host, { base, ...(baixo ? { topo: 66, fundo: 40 } : {}) }); p.mostra({ ...cenaDoIndice(m, baixo), q: 'f:' + m.cat }, !matchMedia('(prefers-reduced-motion: reduce)').matches); return () => p.solta();
}

// trocar o assunto só de hoje e "já sei": no Guia e no dia aberto
function acoes(M, L, H) {
  const dono = donoDoDia(H), it = dono && H.itens.find(i => i.mods[0] === dono && ['ler', 'novos', 'conf'].includes(i.tipo)), g = it && L.find(x => x.id === it.g), lendo = g && H.itens.find(i => i.mods[0] === dono && i.tipo === 'ler' && !i.ok); if (!lendo) return { html: '' };
  const lido = i => { const m = M.find(x => x.id === i); return !m || ((S.st.theory[i] || {}).p || 0) >= 90; }, testa = (resumo()[dono] || {}).q >= 10, outro = g.mods.some(i => i !== dono && !lido(i) && !((g.corte || {}).fora || []).includes(i) && !((S.st.guias[`${g.id}:s:${i}`] || {}).dia));
  return {
    html: `<div class="row alt">${outro ? '<button class="btn g" id="outro">Trocar o assunto de hoje</button>' : ''}<button class="btn g" id="sei">Já sei este assunto</button></div>`,
    liga(v, refaz) {
      const o = $('#outro', v); if (o) o.onclick = () => { if (!adia(g.id, Date.now(), dono)) return; const n = M.find(m => m.id === donoDoDia(hoje())); toast(n && n.id !== dono ? `Hoje ficou: ${n.t}` : 'Ficou para o próximo dia de estudo'); refaz(); }; // só hoje muda: a ordem de importância é outra escolha
      $('#sei', v).onclick = () => { const j = modal(`<div class="tr-a"><div class="tr-e">${estribo('le')}</div><div><h2>${testa ? 'Vamos conferir' : 'Já sabe este assunto?'}</h2><p class="mut">${esc(nomeDe(M, { mods: [dono] }))}. ${testa ? 'São cinco questões. Com quatro certas, a leitura sai do guia e ficam só as revisões.' : 'Este resumo não tem questões para conferir. A leitura sai do guia e ficam só as revisões.'}</p></div></div><div class="row"><button class="btn g" data-close>Agora não</button><span class="sp"></span>${testa ? `<a class="btn p" href="#simulados-guia:${dono}">Responder 5 questões</a>` : '<button class="btn p" id="tira">Tirar a leitura</button>'}</div>`); const z = $('#tira', j.el); if (z) z.onclick = () => { jaSei(g.id, dono); j.close(); toast('A leitura saiu do guia'); refaz(); }; j.el.querySelector('.btn.p').focus({ preventScroll: true }); };
    }
  };
}

// ---------- um dia ----------
const rotaDe = (i, k) => ({ ler: '#teoria-' + i.mods[0], novos: `#flashcards-guia-novos:${i.mods[0]}:${k}`, conf: '#simulados-guia:' + i.mods[0] })[i.tipo] || '';
function dia(v, M, k, L) {
  const h = hojeK(); if (k < h) return vai('guia'); const hj = k === h, P = plano(), H = hj ? hoje() : null, d = H || P.dias.find(x => x.dia === k); if (!d || !d.itens.length) return vai('guia');
  const itens = hj ? d.itens : d.itens.map(i => ({ ...i, feito: 0, ok: false, rota: rotaDe(i, k) })), dono = donoDoDia(d), t = tituloDoDia(M, d), min = itens.reduce((a, i) => a + i.min, 0), prox = itens.find(i => !i.ok && i.rota), varios = new Set(itens.filter(i => ['ler', 'novos', 'conf'].includes(i.tipo)).map(i => i.mods[0])).size > 1;
  const A = hj ? acoes(M, L, H) : { html: '' };
  v.innerHTML = `<div class="gui dia"><section class="gui-a"><a class="volta" href="#guia">${ic('arrowl')}Guia</a><h1${dono ? ' class="nome"' : ''}>${esc(t)}</h1><p>${hj ? H.pronto ? 'Hoje. Tudo feito.' : `Hoje, ${tempo(min)}.${itens.some(i => i.feito) ? ` ${H.faltam < 2 ? 'Falta' : 'Faltam'} ${tempo(Math.max(1, H.faltam))}.` : ''}` : `${Maius(comSemana(k))}. ${Maius(tempo(min))}.`}</p>${prox ? `<div class="gui-b"><a class="btn p lg" href="${esc(prox.rota)}">${esc(verbo(prox))}</a></div>` : ''}${passos(M, itens, { nomes: varios })}${A.html}</section><div class="gui-f" id="gf"></div></div>`;
  let solta = () => { }; const refaz = () => suave(() => { solta(); solta = dia(v, M, k, guias()) || (() => { }); });
  if (A.html) A.liga(v, refaz); if (!hj) itens.filter(i => i.tipo === 'ler' && i.leve).forEach(i => $$(`a[href="${i.rota}"]`, v).forEach(a => a.addEventListener('click', () => vaiAdiantar(i))));
  solta = dono ? peca3d($('#gf', v), M, dono) : figura($('#gf', v), M, guias()[0], H, P); let vivo = true; const sig = H && JSON.stringify(H);
  // o banco de cartões chega depois e diz o que já foi feito
  if (H) buildBank().then(() => { if (vivo && v.isConnected && !document.querySelector('.modal') && JSON.stringify(hoje()) !== sig) refaz(); }).catch(() => { });
  return () => { vivo = false; solta(); };
}
const verbo = i => ({ rev: `Revisar ${pl(i.n, 'cartão', 'cartões')}`, ler: i.leve ? 'Ler só a revisão final' : i.de > 0 || i.feito > 0 ? 'Continuar o resumo' : 'Ler o resumo', novos: `Ver ${novosT(i)}`, sim: 'Começar o simulado', prat: 'Começar a prova prática', conf: 'Responder 5 questões' })[i.tipo];

// ---------- faltou estudar: o que mudou ----------
function mudou(v, M, L, r) {
  const g = L[0], H = hoje(), f = r.faltou.map(k => SEMANA[dataDe(k).getDay()]), txt = f.length > 3 ? `${f.length} dias ficaram sem estudo.` : `${Maius(lista(f))} ${f.length > 1 ? 'ficaram' : 'ficou'} sem estudo.`, P = plano(), aperto = P.estado === 'nao-cabe';
  v.innerHTML = `<div class="gui mud"><section class="gui-a"><div class="av">${estribo('oi')}<div><h1>Remontei o guia</h1><span>${txt}${aperto ? '' : ' ' + (P.leves.length ? ajustes(M, P, L.flatMap(x => x.mods)) : 'Nada saiu da matéria.')}</span></div></div><div class="dias">${r.mudou.slice(0, 6).map(x => lin(diaCurto(x.dia), esc(tituloDoDia(M, { fase: 'aprender', itens: [x.item] })), x.era ? `era ${SEMANA[dataDe(x.era).getDay()]}` : 'novo')).join('')}</div>${aperto ? `<p>${naoCabe(M, P.fora)}</p><div class="gui-b"><a class="btn p lg" href="#guia-ajustar">Escolher o que muda</a><button class="btn g" id="ok">Deixar assim</button></div>` : '<div class="gui-b"><button class="btn p lg" id="ok">Está bom assim</button><a class="btn g" href="#guia-mudar">Mudar de outro jeito</a></div>'}</section><div class="gui-f" id="gf" data-peca="coluna"></div></div>`;
  $('.gui-b a', v).addEventListener('click', () => vistoAviso()); let solta = figura($('#gf', v), M, g, H, P); $('#ok', v).onclick = () => { vistoAviso(); suave(() => { solta(); solta = caminho(v, M, g, L); $('#view')?.focus({ preventScroll: true }); scrollTo(0, 0); }); }; let vivo = true; // com o banco, a conta de hoje pode ser outra
  buildBank().then(() => { const n = vivo && v.isConnected && $('.mud', v) && remontou(); if (n && JSON.stringify(n) !== JSON.stringify(r)) { solta(); solta = mudou(v, M, L, n); } }).catch(() => { }); return () => { vivo = false; solta(); };
}

// ---------- depois da prova ----------
function depois(v, M, g) {
  const sel = new Set(); let como = ''; document.body.classList.add('visita', 'g-cri');
  v.innerHTML = `<div class="pv cri p-fim">${fala('oi', 'E aí, como foi?')}<div class="pv-t"><h1>A prova passou</h1><p class="mut">${esc(nomeDe(M, g))}, ${porExtenso(g.prova)}.</p><div class="trio" role="group" aria-label="Como foi a prova">${[['bem', 'Fui bem'], ['medio', 'Mais ou menos'], ['mal', 'Fui mal']].map(([k, t]) => `<button class="btn" data-c="${k}" aria-pressed="false">${t}</button>`).join('')}</div><h2>O que caiu e você não esperava?</h2><p class="mut">Os cartões novos vão começar por aí.</p><div class="ass" role="group" aria-label="Matérias">${ASSUNTOS.map(([k, n]) => `<button data-k="${k}" aria-pressed="false"><span>${n}</span>${CHECK}</button>`).join('')}</div><footer><button class="btn p lg" id="ok">Fechar o guia</button><div><a class="btn g" href="#inicio">Agora não</a></div></footer></div></div>`;
  $('.trio', v).onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; como = b.dataset.c; $$('.trio button', v).forEach(x => x.setAttribute('aria-pressed', x === b)); pose($('.pv-e .etb', v), como === 'bem' ? 'festa' : 'oi'); $('.fala', v).textContent = { bem: 'Eu sabia!', medio: 'A próxima vai melhor.', mal: 'Acontece. A gente remonta.' }[como]; };
  $('.ass', v).onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, on = !sel.has(k); on ? sel.add(k) : sel.delete(k); b.setAttribute('aria-pressed', on); };
  $('#ok', v).onclick = () => { if (sel.size) { S.st.settings.foco = ASSUNTOS.map(a => a[0]).filter(k => sel.has(k)); save(); } encerra(g.id, como); toast('Guia fechado. As revisões continuam.'); if (location.hash === '#guia') { location.replace('#inicio'); } else location.replace('#guia'); };
  return () => document.body.classList.remove('g-cri');
}
