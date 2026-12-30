// Início: a peça é o palco e o resto se pendura nela, tudo na primeira tela: uma ação, os passos do dia numa linha, a prova (a coluna) e o Estribo, em pé em cima do botão.
import { $, $$, esc, load, toast, todayKey, dayLabel, modal, suave } from '../core.js';
import { S, save } from '../store.js';
import { buildBank, allCards, novosHoje, queue, isDue, ASSUNTOS, focoAtual, sistemasDoFoco, foraDoGuia, ofensiva } from '../srs.js';
import { estribo, muda } from '../estribo.js';
import { vitrine } from '../vitrine.js';
import { guias, hoje as diaDoGuia, plano, passados, remontou, modsDe, folgas } from '../guia.js';
import { oQueVem, passos, passoT, CHECK, curta, poe as poeColuna, completa, molde, colunaDe, donoDoDia, soRevisao, porExtenso, dataDe, entre, tempo, pl, SEMANA } from '../guia_ui.js';

// O banco de cartões vem de uns 15 arquivos. Para a tela abrir sem esperar por ele, a conta de hoje sai do próprio progresso
// e do que foi anotado da última vez (total de cartões, respostas de cartões que não existem mais e peças do dia); quando o banco chega, confere.
const NOTA = 'corpus-inicio';
const nota = () => { try { return JSON.parse(localStorage.getItem(NOTA)) || {}; } catch { return {}; } };
const semBanco = () => allCards().length === S.st.custom.cards.length;
function conta(cs) {
  const st = S.st, now = Date.now(); let rv = 0, nw = 0;
  if (cs) for (const c of cs) { const s = st.srs[c.id]; if (!s) nw++; else if (isDue(s, now)) rv++; }
  if (!cs) { const A = nota(), orf = new Set(A.orf || []); let vistos = 0; for (const id in st.srs) if (!orf.has(id)) { vistos++; if (isDue(st.srs[id], now)) rv++; } nw = A.total ? Math.max(0, A.total + st.custom.cards.length - vistos) : Infinity; }
  const novos = Math.min(nw, novosHoje());
  return { n: rv + novos, min: Math.max(1, Math.round((rv * 11 + novos * 25) / 60)) };
}
// dia vencido: o que já está marcado para os próximos sete dias, numa linha (o dia de estudo vira às 4 h)
function proximos() {
  const orf = new Set(nota().orf || []), H = 4 * 36e5, D = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - H); d.setDate(d.getDate() + i + 1); return { k: todayKey(d), n: 0 }; }), por = Object.fromEntries(D.map(d => [d.k, d]));
  for (const id in S.st.srs) if (!orf.has(id)) { const d = por[todayKey(new Date(S.st.srs[id].d - H))]; if (d) d.n++; }
  const max = Math.max(...D.map(d => d.n)); if (!max) return { ol: '', am: 0 };
  return { am: D[0].n, ol: `<ol class="prox" aria-label="Revisões marcadas para os próximos dias"><li class="hoje"><i></i><b></b><span>hoje</span></li>${D.map(d => `<li${d.n ? '' : ' class="z"'}><i style="--k:${Math.sqrt(d.n / max).toFixed(2)}"></i><b class="num">${d.n || ''}</b><span>${dayLabel(d.k)}</span></li>`).join('')}</ol>` };
}
// a frase embaixo do número diz o tempo e de onde saem os cartões novos (é o que se pode trocar)
const chamada = ({ n, min }, px = n ? 0 : proximos()) => { const L = focoAtual(); return `<div class="hj-t"><h1>${n ? `${n} ${n === 1 ? 'cartão' : 'cartões'} <br>para hoje` : 'Tudo em dia'}</h1><p class="agr">${n ? `${min} ${min === 1 ? 'minuto' : 'minutos'}. ` : px.am ? `Amanhã, ${px.am} ${px.am === 1 ? 'cartão' : 'cartões'}. ` : ''}Novos de <button class="tro" id="foc" aria-label="Cartões novos de ${L.length ? esc(nomes(L)) : 'tudo um pouco'}. Trocar">${L.length ? esc(nomes(L)) : 'tudo um pouco'}</button></p></div>
    <div class="ini-b">${n ? `<a class="btn p lg" href="#flashcards-tudo">Revisar agora</a>${min > 14 ? '<a class="btn lg dez" href="#flashcards-dez">Só 10 minutos</a>' : ''}` : '<a class="btn p lg" href="#flashcards">Estudar mais</a>'}</div>${px ? px.ol : ''}`; };

// ---------- o que você está vendo na faculdade ----------
const lista = sel => `<div class="ass" role="group" aria-label="Assuntos">${ASSUNTOS.map(([k, n]) => `<button data-k="${k}" aria-pressed="${sel.has(k)}"><span>${n}</span>${CHECK}</button>`).join('')}</div>`;
const nomes = L => L.length > 2 ? `${L[0][1]} e mais ${L.length - 1}` : L.map(a => a[1]).join(', ');
// marca e desmarca, com o Estribo reagindo a cada escolha
function escolhe(raiz, sel, ao) {
  const bx = raiz.querySelector('.etb'); let t = 0;
  raiz.querySelectorAll('.ass button').forEach(b => b.onclick = () => { const k = b.dataset.k, on = !sel.has(k); on ? sel.add(k) : sel.delete(k); b.setAttribute('aria-pressed', on); ao(on && ASSUNTOS.find(a => a[0] === k)); if (on && bx) { muda(bx, 'festa'); clearTimeout(t); t = setTimeout(() => bx.isConnected && muda(bx, 'oi'), 1500); } });
}
const grava = sel => { S.st.settings.foco = ASSUNTOS.map(a => a[0]).filter(k => sel.has(k)); save(); };
const liga = e => { if (e) e.onclick = async () => { e.disabled = true; try { const { signIn } = await import('../cloud.js'); await signIn(); } catch (x) { toast('Não foi possível entrar: ' + (x.code || x.message || x)); } e.disabled = false; }; };
// ---------- com prova marcada, o Início é o dia do guia ----------
const FEZ = 'corpus-guia-fez', fezJa = d => { try { return localStorage.getItem(FEZ) === d; } catch { return true; } };
function tituloGuia(M, g, H, resto) {
  const f = g.prova ? entre(H.dia, g.prova) : 99, prox = H.itens.find(i => !i.ok), foi = H.itens.some(i => i.feito > 0), bt = (r, t) => `<a class="btn p lg" href="${r}">${t}</a>`;
  let h, s = '', b = prox ? bt(prox.rota, f === 0 ? 'Aquecer' : f === 1 && soRevisao(H) ? 'Revisão leve' : foi ? 'Continuar o dia' : 'Começar o dia') : '';
  if (prox) { const m = prox.mods && prox.mods.length === 1 && ['ler', 'novos', 'conf'].includes(prox.tipo) && M.find(x => x.id === prox.mods[0]); s = `<b>${esc(passoT(prox))}</b>${m ? ` <span>${esc(m.t)}</span>` : f < 2 ? ` <span>${tempo(foi ? H.faltam : H.min)}</span>` : ''}`; }
  h = f === 0 ? 'Boa prova' : f === 1 ? 'Amanhã é <br>a prova' : H.folga || !H.itens.length ? 'Hoje é folga' : H.pronto ? 'Dia feito' : foi ? `${H.faltam === 1 ? 'Falta' : 'Faltam'} <br>${tempo(H.faltam)}` : `${tempo(H.min)} <br>para hoje`;
  if (!prox && f > 1) { const d = plano().dias.find(x => x.dia > H.dia && x.itens.length && x.fase === 'aprender'); s = esc(oQueVem()); if (resto && H.folga) { b = bt('#flashcards-guia-resto', 'Só as revisões'); s += ` ${pl(resto, 'cartão', 'cartões')} de outras matérias.`; } else if (d) b = bt('#guia-' + d.dia, entre(H.dia, d.dia) === 1 ? 'Adiantar amanhã' : `Adiantar ${SEMANA[dataDe(d.dia).getDay()]}`); }
  return `<div class="hj-t"><h1>${h}</h1>${s ? `<p class="agr">${s}</p>` : ''}</div>${b ? `<div class="ini-b">${b}</div>` : ''}`;
}
// os passos do dia numa linha só: um ponto por passo, com o nome curto embaixo; com mais de uma prova, o nome é a prova. O toque abre a lista inteira.
const CURTO = { rev: 'Revisar', ler: 'Ler', novos: 'Novos', sim: 'Questões', prat: 'Fotos', conf: 'Conferir' };
function linha(H, gs, resto) {
  const I = H.itens; if (!I.length || I.length < 2 && !resto) return ''; const prox = I.findIndex(i => !i.ok), de = i => i.q ? i.tipo === 'rev' ? 'Revisar' : 'Todas' : i.g, varias = new Set(I.map(de).filter(k => k !== 'Revisar' && k !== 'Todas')).size > 1, ig = k => { const g = gs.find(x => x.id === k); return !g ? k : !g.prova ? 'Sem data' : gs.filter(x => x.prova === g.prova).length > 1 ? g.nome.split(/[,:]| e /)[0] : curta(g.prova); };
  const nos = I.map((i, n) => `<span class="st${i.ok ? ' ok' : ''}${n === prox ? ' prx' : ''}">${CHECK}<b>${!varias ? CURTO[i.tipo] || '' : n && de(I[n - 1]) === de(i) ? '' : esc(ig(de(i)))}</b>${varias ? '' : `<small class="num">${i.min < 60 ? `${Math.max(1, Math.round(i.min))} min` : tempo(i.min)}</small>`}</span>`).join(''), ok = I.filter(i => i.ok).length;
  return `<button class="tri" id="tri" aria-haspopup="dialog" aria-label="Passos do dia: ${ok} de ${I.length} ${ok === 1 ? 'feito' : 'feitos'}${resto && !H.folga ? ', e cartões de outras matérias' : ''}. Ver todos">${nos}${resto && !H.folga ? '<span class="st ot"><i>+</i><b>Outras</b></span>' : ''}<u>Ver<i> todos</i></u></button>`;
}
function verDia(M, H, resto, onClose) {
  const ok = H.itens.filter(i => i.ok).length;
  modal(`<div class="dia-m"><h2>Passos de hoje</h2><p class="mut">${H.pronto ? 'Tudo feito' : `${ok ? `${ok} de ${H.itens.length} ${ok === 1 ? 'feito' : 'feitos'}, ${H.faltam === 1 ? 'falta' : 'faltam'} ${tempo(H.faltam)}` : tempo(H.min)}`}</p>${passos(M, H.itens)}${resto && !H.folga ? `<a class="lin foc ot" href="#flashcards-guia-resto"><b>${pl(resto, 'cartão vencido', 'cartões vencidos')} de outras matérias</b><span class="num">Revisar</span></a>` : ''}</div><div class="row"><button class="btn g" data-close>Fechar</button><span class="sp"></span><a class="btn" href="#guia">Abrir o guia</a></div>`, { onClose });
}
const faixaGuia = (g, H, n) => { const f = g.prova ? entre(H.dia, g.prova) : -1, r = remontou(); return `<a class="fxa${g.prova ? '' : ' sd'}" href="#guia">${g.prova ? `<div class="cx-c" ${molde(colunaDe(g, Date.now(), H))}></div>` : ''}<p><b>${f < 0 ? 'Prova sem data' : f === 0 ? 'É hoje' : f === 1 ? 'Falta 1 dia para a prova' : `${f} dias para a prova`}</b><span${r ? ' class="rmt"' : ''}>${r ? 'Remontei o guia' : f < 0 ? 'Ver o guia' : n > 1 ? `e mais ${pl(n - 1, 'prova', 'provas')}` : porExtenso(g.prova)}</span></p></a>`; };
const corpoGuia = (gs, H, resto) => linha(H, gs, resto) + faixaGuia(gs[0], H, gs.length);
// ---------- ofensiva ----------
const poseDe = (o, h = new Date().getHours()) => o.livre && !o.aceso ? 'dorme' : o.parou > 1 ? 'desmonta' : !o.aceso && o.n && (h >= 18 || h < 4) ? 'aflito' : o.aceso && (h >= 21 || h < 4) ? 'dorme' : 'oi'; // o dia vira às 4 h: de madrugada ainda dá tempo
const cart = n => n === 1 ? '1 cartão' : n + ' cartões';
const titulo = o => o.n ? `<b class="ofe-n num">${o.n}</b> ${o.n === 1 ? 'dia<i> aceso</i>' : 'dias<i> seguidos</i>'}` : o.parou > 1 ? 'Desmontou<i>, mas tem conserto</i>' : '<i>Comece sua sequência</i>'; // no celular, em cima do Estribo, só o que está fora do <i>
const frase = o => o.livre && !o.aceso ? 'Folga do guia não quebra a sequência' : o.aceso ? o.voltou ? 'Remontado. Um dia de cada vez.' : 'Hoje já está aceso' : o.parou > 1 ? `${cart(o.falta)} ${o.falta === 1 ? 'remonta' : 'remontam'} o Estribo` : `${cart(o.falta)} ${o.falta === 1 ? 'acende' : 'acendem'} ${o.n ? 'hoje' : 'o primeiro dia'}`;
const semana = o => `<span class="sem" role="img" aria-label="Últimos sete dias: ${o.sem.filter(d => d.e === 's').length} dias acesos">${o.sem.map(d => `<span class="${d.e}${d.h ? ' h' : ''}">${CHECK}${d.l}</span>`).join('')}</span>`;
const antes = o => ({ ...o, aceso: false, n: o.voltou ? 0 : o.n - 1, parou: o.voltou ? 2 : 0, voltou: false, falta: 1, sem: o.sem.map(d => d.h ? { ...d, e: '' } : d) });
const bloco = o => `${estribo(poseDe(o))}<span class="ofe-t"><strong>${titulo(o)}</strong><span class="mut">${frase(o)}</span></span>${semana(o)}`;
// o botão inteiro é lido pelo nome: sem os números aqui, o leitor de tela só diria "Ofensiva"
const poeBloco = (b, o, mostra = o) => { b.innerHTML = bloco(mostra); b.classList.toggle('falta', !o.aceso); b.setAttribute('aria-label', `Ofensiva: ${titulo(o).replace(/<[^>]+>/g, '')}. ${frase(o)}. Ver detalhes`); };
const le = () => { const o = ofensiva(); if (o.novo) save(); o.livre = o.n > 0 && folgas()(o.hoje); return o; };
// ao voltar com a meta feita, o dia acende uma vez na frente do estudante
function acende(b, o) {
  poeBloco(b, o, antes(o));
  setTimeout(() => { if (!b.isConnected) return; try { localStorage.setItem('corpus-ofe', o.hoje); } catch { } const e = b.querySelector('.etb'), d = b.querySelector('.sem .h'), t = b.querySelector('.ofe-t'); t.innerHTML = `<strong>${titulo(o)}</strong><span class="mut">${frase(o)}</span>`; t.classList.add('sobe'); d.classList.add('s', 'agora'); muda(e, 'festa'); setTimeout(() => b.isConnected && muda(b.querySelector('.etb'), poseDe(o)), 3400); }, 900);
}
function verOfensiva(o, onClose) {
  modal(`<div class="ofe-m">${estribo(o.aceso ? 'festa' : poseDe(o))}<h2>${titulo(o)}</h2>${semana(o)}<p>${guias().length ? 'Terminar o dia do guia ou fazer 5 cartões acende o dia. As folgas do guia não quebram a sequência, e toda semana tem mais uma.' : '5 cartões acendem o dia. Toda semana tem uma folga: se você faltar um dia, a sequência continua.'}</p><dl><div><dt>Recorde</dt><dd class="num">${o.rec} ${o.rec === 1 ? 'dia' : 'dias'}</dd></div><div><dt>Folga desta semana</dt><dd>${o.folga ? 'Usada' : 'Disponível'}</dd></div></dl></div><div class="row"><button class="btn g" data-close>Fechar</button><span class="sp"></span>${o.aceso ? '' : `<a class="btn p" href="#flashcards-tudo">${o.falta === 1 ? 'Fazer 1 cartão' : `Fazer ${o.falta} cartões`}</a>`}</div>`, { onClose });
}
const estreia = () => !S.st.settings.foco && !guias().length && !Object.keys(S.st.srs).length && !Object.values(S.st.theory).some(t => t.p) && !S.st.quizzes.length && !S.st.labRuns.length;
const marcados = new Set(); // a tela pode ser refeita no meio (sincronização, volta ao app): o que foi marcado fica
function visita(v) {
  const sel = marcados; document.body.classList.add('visita');
  v.innerHTML = `<div class="pv"><div class="pv-f"><div class="pv-e">${estribo('oi')}<p class="fala" aria-live="polite">Oi, eu sou o Estribo.</p></div></div><div class="pv-t"><h1>O que você está vendo na faculdade?</h1><p class="mut">Os cartões novos saem daqui. Dá para trocar quando quiser.</p>${lista(sel)}<footer><button class="btn p lg" disabled>Escolha um assunto</button><div><button class="btn g" id="tudo">Quero ver de tudo</button>${S.cloud && !S.uid && !S.conta ? '<button class="btn g" id="entrar">Já tenho conta</button>' : ''}</div></footer></div></div>`;
  const b = $('footer .btn.p', v), f = $('.fala', v), diz = () => { const n = sel.size; b.disabled = !n; b.textContent = !n ? 'Escolha um assunto' : n === 1 ? 'Começar com este' : `Começar com estes ${n}`; return n; };
  // a escolha de um aparelho novo não é mudança de preferência: com o carimbo de agora, ao entrar na conta o tema e o limite de novos dela seriam trocados pelos de fábrica
  let foi = false; const fim = L => { if (foi) return; foi = true; const { settingsAt, updatedAt } = S.st; grava(L); if (!settingsAt) { S.st.settingsAt = 0; S.st.updatedAt = updatedAt; } marcados.clear(); suave(() => refaz(v)); };
  escolhe(v, sel, a => { const n = diz(); f.textContent = a ? n === 1 ? `${a[1]}? Boa!` : n === 2 ? 'Esses dois, então.' : 'Você está animado!' : n ? 'Sem problema.' : 'Escolha pelo menos um.'; f.classList.remove('nova'); f.offsetWidth; f.classList.add('nova'); });
  diz(); b.onclick = () => fim(new Set(sel)); $('#tudo', v).onclick = () => fim(new Set());
  liga($('#entrar', v));
}
// trocar depois: a mesma lista, numa folha; o Estribo confirma o que mudou
function troca(v, onClose) {
  const sel = new Set(focoAtual().map(a => a[0])), ordem = () => ASSUNTOS.map(a => a[0]).filter(k => sel.has(k)).join(), antes = ordem(), m = modal(`<div class="tr-a"><div class="tr-e">${estribo('oi')}</div><div><h2>Mudou de assunto?</h2><p class="mut">Os cartões novos passam a sair daqui. As revisões do que você já viu continuam.</p></div></div>${lista(sel)}<div class="row"><button class="btn g" data-close>Cancelar</button><span class="sp"></span><button class="btn p" id="ok">Pronto</button></div>`, { onClose }), r = m.el;
  escolhe(r, sel, () => { }); r.querySelector('#ok').onclick = () => { const mudou = ordem() !== antes; if (mudou) grava(sel); m.close(); if (!mudou) return; suave(() => refaz(v)); avisa(sel.size ? `Agora é ${nomes(focoAtual())}` : 'Agora é de tudo um pouco', 'As revisões continuam as mesmas'); };
}
function avisa(t, s) { document.querySelector('.eav')?.remove(); const e = document.createElement('div'); e.className = 'eav'; e.setAttribute('role', 'status'); e.innerHTML = `${estribo('festa')}<p><b>${esc(t)}</b><span>${esc(s)}</span></p>`; document.body.append(e); setTimeout(() => { e.classList.add('vai'); setTimeout(() => e.remove(), 400); }, 3600); }

// O Início também se refaz sozinho (fim da primeira visita, troca de assunto, virada do dia), sem passar pela casca:
// a limpeza que ela guarda (`para`) vale sempre para a montagem que está na tela, senão a vitrine antiga seguia rodando.
let limpa = null, vez = 0; const para = () => { const f = limpa; limpa = null; f && f(); };
export async function render(v) {
  const my = ++vez, f = await tela(v); if (!v.isConnected) { f && f(); return null; }
  if (my !== vez) f && f(); else limpa = f; return para;
}
async function refaz(v) {
  const a = document.activeElement, foco = v.contains(a) && (a.id || 'view'); await render(v);
  if (foco && v.isConnected && document.activeElement === document.body) (v.querySelector('#' + foco) || v).focus({ preventScroll: true });
}
async function tela(v) {
  if (estreia()) { para(); visita(v); return null; }
  const st = S.st, falta = semBanco(), [M, F] = await Promise.all([load('data/inicio.json').catch(() => load('data/modules.json')), load('data/figuras.json').catch(() => ({}))]);
  if (!v.isConnected) return null;
  let cs = falta ? null : allCards(), c = conta(cs), resto = 0;
  // leitura: o último módulo aberto, se não terminou, ou o próximo não lido
  const p = id => (st.theory[id] || {}).p || 0, ult = st.last && String(st.last.route).startsWith('teoria-') ? M.mods.find(m => 'teoria-' + m.id === st.last.route) : null;
  const sF = sistemasDoFoco(), and = M.mods.filter(m => p(m.id) > 0 && p(m.id) < 90).sort((a, b) => st.theory[b.id].t - st.theory[a.id].t), emAnd = and.find(m => sF.has(m.cat)) || and[0]; // com assunto escolhido, o que já foi começado dele
  const m = (ult && p(ult.id) < 90 && (!sF.size || sF.has(ult.cat)) && ult) || (!emAnd || !sF.size || sF.has(emAnd.cat) ? emAnd : null) || M.mods.find(m => sF.has(m.cat) && p(m.id) < 90) || M.mods.find(m => p(m.id) < 90) || M.mods[0];
  let gs = guias(), H = gs.length ? diaDoGuia() : null; const mG = H && M.mods.find(x => x.id === (donoDoDia(H) || gs[0].mods[0]));
  // vitrine: primeiro as peças que estão nos cartões de hoje, depois a do sistema em leitura, depois as outras
  const Z = F._vitrine || {}, doDia = () => new Set(queue(cs, { foco: true }).slice(0, Math.max(c.n, 1)).map(x => x.k)); let hoje = cs ? doDia() : new Set(nota().hoje || []);
  const doAssunto = k => !!cs && cs.some(x => x.k === k && modsDe(x).includes(mG.id)); // a mandíbula é osso, mas não é do membro superior
  const ordem = () => { const peso = i => mG ? doAssunto(Z[i].k) ? 0 : Z[i].sis === mG.cat ? 1 : hoje.has(Z[i].k) ? 2 : 3 : hoje.has(Z[i].k) ? 0 : Z[i].sis === m.cat ? 1 : 2; return Object.keys(Z).sort((a, b) => peso(a) - peso(b)); };
  let of = le();
  let abre = false; try { abre = !sessionStorage.getItem('corpus-abriu'); sessionStorage.setItem('corpus-abriu', 1); } catch { }
  para(); document.body.classList.remove('visita');
  const prova = passados()[0];
  v.innerHTML = `<div class="pal${abre ? ' chega' : ''}${H ? ' ini-g' : ''}"><div class="peca" id="pc"></div><div class="cnt" id="hj">${H ? tituloGuia(M.mods, gs[0], H, 0) : chamada(c)}</div>
    <button class="ofe" id="ofe"></button>
    ${H ? `<div class="cnt" id="gd">${corpoGuia(gs, H, 0)}</div>` : `<nav class="lista" aria-label="Seguir estudando">
      <a class="lin seg-l" href="#teoria-${m.id}"${p(m.id) ? ` style="--p:${p(m.id)}%"` : ''}><span>${p(m.id) ? 'Continuar' : 'Ler'}</span><b>${esc(m.t)}</b><span class="num">${p(m.id) ? p(m.id) + '%' : m.min + ' min'}</span></a>
      <a class="lin foc" href="#guia"><span>Prova</span><b>${prova ? 'Como foi?' : 'Montar um guia até o dia'}</b><span class="num">${prova ? 'Contar' : 'Marcar'}</span></a>
    </nav>`}</div>`;
  // com uma folha aberta a casca não refaz a tela quando a sincronização chega: fica para quando a folha fechar
  let adiado = false; const sinc = () => { adiado = !!document.querySelector('.modal'); }, fecha = () => { if (adiado && v.isConnected && /^#?(inicio)?$/.test(location.hash)) { adiado = false; refaz(v); } }; addEventListener('corpus-sync', sinc);
  const bO = $('#ofe', v); poeBloco(bO, of); v.firstChild.onclick = e => { if (e.target.closest('#foc')) troca(v, fecha); else if (e.target.closest('#tri')) verDia(M.mods, H, resto, fecha); }; // o título e os passos se refazem: quem ouve é a tela
  // a coluna entra depois do texto, no lugar já reservado; com o dia feito, a vértebra de hoje completa o coral uma vez
  const coluna = () => { const cx = $('.fxa .cx-c', v), d = H && colunaDe(gs[0], Date.now(), H); if (!cx || !d) return; d.nome = ''; const festa = H.pronto && !H.folga && d.faltam > 0 && !fezJa(H.dia); if (festa) d.parte = .92; poeColuna(cx, d).then(x => { if (x && festa) setTimeout(() => { if (!cx.isConnected) return; completa(cx); try { localStorage.setItem(FEZ, H.dia); } catch { } }, 700); }); }; coluna();
  // revisões de fora da prova: um ponto a mais na linha dos passos e uma linha na lista do dia
  const conferGuia = () => { gs = guias(); if (!gs.length) return refaz(v); resto = foraDoGuia(cs).length; H = diaDoGuia(); const A = JSON.stringify([H.itens, H.fase, resto]), gd = $('#gd', v); if (gd.dataset.h !== A) { const f = document.activeElement?.id === 'tri'; gd.dataset.h = A; gd.innerHTML = corpoGuia(gs, H, resto); coluna(); if (f) $('#tri', v)?.focus({ preventScroll: true }); } const t = tituloGuia(M.mods, gs[0], H, resto), hj = $('#hj', v); if (hj.dataset.h !== t) { hj.dataset.h = t; hj.innerHTML = t; } }; bO.onclick = () => verOfensiva(le(), fecha);
  let ja; try { ja = localStorage.getItem('corpus-ofe'); if (!of.aceso && ja === of.hoje) localStorage.removeItem('corpus-ofe'); } catch { ja = of.hoje; } if (of.aceso && ja !== of.hoje) acende(bO, of);
  // app aberto por horas: às 18 h, às 21 h e na virada das 4 h o que está escrito aqui muda
  const cara = o => [o.n, o.feitos, poseDe(o)].join(); let vista = cara(of);
  const confere = () => { if (document.hidden || !v.isConnected || document.querySelector('.modal')) return; const o = le(), virou = o.hoje !== of.hoje; of = o; if (virou) return refaz(v); if (cara(o) !== vista) { vista = cara(o); poeBloco(bO, o); } };
  const rel = setInterval(confere, 30000); document.addEventListener('visibilitychange', confere);
  const fimT = () => { clearInterval(rel); document.removeEventListener('visibilitychange', confere); removeEventListener('corpus-sync', sinc); };
  // o 3D (pesado) espera o banco: primeiro o que serve para estudar
  const banco = falta ? buildBank().catch(() => null) : null;
  const vt = await vitrine($('#pc', v), ordem(), q => mG && donoDoDia(H) && doAssunto(q.k) ? 'Assunto de hoje' : hoje.has(q.k) ? 'Está nos cartões de hoje' : 'Ver no Atlas', banco);
  const anota = () => { const ids = new Set(cs.map(x => x.id)); try { localStorage.setItem(NOTA, JSON.stringify({ total: cs.length - S.st.custom.cards.length, orf: Object.keys(S.st.srs).filter(i => !ids.has(i)), hoje: Object.values(Z).map(z => z.k).filter(k => hoje.has(k)) })); } catch { } };
  if (banco) banco.then(b => {
    if (!b || !v.isConnected) return; cs = allCards(); const era = c.n; c = conta(cs); hoje = doDia(); anota(); if (H) conferGuia(); else if (c.n !== era || !c.n) { const h = chamada(c), x = $('#hj', v); if (x.dataset.h !== h) { x.dataset.h = h; x.innerHTML = h; } }
    vt.ordena(ordem());
  });
  else { if (H) conferGuia(); (window.requestIdleCallback || setTimeout)(anota); }
  return () => { fimT(); vt(); };
}
