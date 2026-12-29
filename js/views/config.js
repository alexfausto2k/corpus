// Configurações: perfil, tema, ritmo de estudo, conta, cópia do progresso e créditos. Tudo é salvo ao mudar.
import { $, esc, toast, modal, todayKey } from '../core.js';
import { seletor } from '../tema.js';
import { S, save, mergeIn, resetAll, syncNow } from '../store.js';
import { limpaGuias, guias } from '../guia.js';

// o arquivo pode ter vindo de outra pessoa: número é número, endereço de figura é figura e nenhum código entra pela cópia
const NUM = new Set('v updatedAt created settingsAt epoch t t0 last d i e r l st n ok nw p g score dur best min cards quiz newPerDay x y'.split(' '));
function limpa(o) {
  for (const k in o) {
    const x = o[k]; if (x && typeof x === 'object') { limpa(x); continue; } if (typeof x !== 'string') continue;
    if (/^img2?$/.test(k)) { if (!/^(img\/|pk:|data:image\/(jpeg|png|webp);)[^"'<>\s]*$/.test(x)) delete o[k]; }
    else if (NUM.has(k) && isFinite(x)) o[k] = +x;
    else if (/^(id|qid|k|tema|reg|sys|cat|cor|theme|side|route|st|p|dur|score|ok|newPerDay|min|cards|quiz)$/.test(k) && /[<>"]/.test(x) && !('qid' in o && k === 'cor')) o[k] = x.replace(/[<>"]/g, '');
  }
}
// recusa cedo o que não é uma cópia do Corpus, sem tocar no progresso atual
function leCopia(txt) {
  const o = JSON.parse(txt), obj = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!obj(o) || o.v !== 1 || !obj(o.srs)) throw 0;
  for (const k of ['theory', 'mastery', 'days', 'settings', 'goals']) if (o[k] !== undefined && !obj(o[k])) throw 0;
  for (const k of ['log', 'quizzes', 'challenges', 'labRuns']) if (o[k] !== undefined && !Array.isArray(o[k])) throw 0;
  for (const k of ['srs', 'theory', 'mastery', 'daysDev', 'acid3d', 'acidOff', 'acidRev', 'grifos', 'guias']) for (const i in o[k] || {}) if (!obj(o[k][i])) delete o[k][i];
  for (const k of ['log', 'quizzes', 'challenges', 'labRuns']) if (o[k]) o[k] = o[k].filter(obj);
  for (const k of ['quizzes', 'challenges', 'labRuns']) for (const x of o[k] || []) for (const n of ['n', 'ok', 'score', 'dur', 'best']) if (x[n] !== undefined) x[n] = +x[n] || 0;
  for (const q of o.quizzes || []) if (!Array.isArray(q.items)) delete q.items;
  const c = obj(o.custom) ? o.custom : {}, li = l => Array.isArray(l) ? l.filter(x => obj(x) && x.id && typeof x.id === 'string') : [], tx = (x, ...K) => Object.fromEntries(K.filter(k => x[k] !== undefined).map(k => [k, String(x[k])]));
  o.custom = { cards: li(c.cards).map(x => ({ x: '', ...tx(x, 'id', 'f', 'b', 'x', 'k', 'name', 'deck', 'catLabel', 'img') })).filter(x => x.f && x.b), decks: li(c.decks).map(x => ({ ...x, n: String(x.n || 'Baralho') })) };
  // dias da ofensiva: só datas de verdade (uma data solta no passado quebraria a conta da sequência), marcadas como vindas de uma cópia; assunto em estudo: só lista de nomes
  if (obj(o.acesos)) o.acesos = Object.fromEntries(Object.keys(o.acesos).filter(d => /^20[2-9]\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d)).map(d => [d, 2])); else delete o.acesos;
  if (o.settings && o.settings.foco !== undefined && !Array.isArray(o.settings.foco)) delete o.settings.foco;
  o.guias = limpaGuias(o.guias, S.st.epoch || 0); if (!o.guias) delete o.guias;
  limpa(o);
  delete o.desfeito; o.epoch = S.st.epoch || 0; // uma cópia feita antes de "Apagar progresso" também volta
  return o;
}
const vistos = () => Object.keys(S.st.srs).length;
const baixa = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.st)], { type: 'application/json' })); a.download = `corpus-${todayKey()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
const falha = e => ({ 'auth/network-request-failed': 'Sem conexão. Tente de novo com internet.', 'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere e tente de novo.' }[e && e.code] || (navigator.onLine === false ? 'Sem conexão. Tente de novo com internet.' : 'Não foi possível entrar. Tente de novo.'));

export async function render(v) {
  const st = S.st, conta = S.mode === 'conta';
  const onde = S.cloud ? (S.uid ? (conta ? 'Na sua conta do Google e neste aparelho. Tudo que você estuda em outro aparelho entra aqui sozinho.' : 'Só neste aparelho por enquanto. Sobe para a conta quando a conexão voltar.') : 'Só neste navegador. Entre com o Google para ter o mesmo progresso no celular, no iPad e no computador. O que você já estudou é mantido.')
    : conta ? 'Na sua conta do Claude. Abra o Corpus pelo Claude com a mesma conta em outro aparelho para continuar de onde parou.' : 'Só neste navegador. Para levar a outro aparelho, salve uma cópia aqui e junte lá.';
  v.innerHTML = `<h1>Configurações</h1>
  <div class="cfgt" id="tema"></div>
  <div class="cfg"><div>
    <section><h2>Estudo</h2><div class="grid" style="gap:20px"><label class="f">Como quer ser chamado<input class="in" id="nm" autocomplete="given-name" maxlength="60" value="${esc(st.name)}" placeholder="${esc(S.me && S.me.name ? S.me.name : 'Seu nome')}"></label><label class="f">Cartões novos por dia<input class="in" type="number" inputmode="numeric" min="0" max="200" id="np" value="${st.settings.newPerDay}"></label></div></section>
    <section><h2>Conta</h2>${S.cloud && S.uid ? `<p><b>${esc((S.me && (S.me.email || S.me.name)) || 'Conectado')}</b></p>` : ''}<p>${onde}</p>${S.canEdit ? '<p>Você é monitor: as peças e os materiais que enviar aparecem para toda a turma.</p>' : ''}
      ${S.cloud && !S.uid ? '<div class="row"><button class="btn p" id="li">Entrar com Google</button></div>' : S.uid ? `<div class="row"><button class="btn" id="syn">Sincronizar agora</button>${S.cloud ? '<button class="btn g" id="lo">Sair</button>' : ''}</div>` : ''}</section>
  </div><div>
    <section><h2>Seu progresso</h2><div class="row"><button class="btn" id="ex">Salvar uma cópia</button><button class="btn" id="im">Juntar uma cópia</button><button class="btn badl" id="rs">Apagar progresso</button></div></section>
    <section><h2>Sobre</h2><p class="sm">Conteúdo conferido com Moore (7ª ed.), Machado (4ª ed.) e as aulas de Anatomia da UFC. O sistema gênito-urinário, com fotos das peças e questões de prova, vem do Módulo Gênito-Urinário.</p><p class="xs mut">Atlas 3D: BodyParts3D, © The Database Center for Life Science, licença Creative Commons Atribuição-CompartilhaIgual 2.1 Japão. Mitsuhashi N et al. Nucleic Acids Res. 2009;37:D782-5. Malhas simplificadas e traduzidas para o Corpus.</p><p class="xs mut">Nervos, medula, vasos e dura-máter da Teoria: Z-Anatomy (Gauthier Kervyn, Marcin Zielinski), CC BY-SA 4.0, adaptado de BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japão; nervos cranianos com base em Cranial Nerves and Foramina, University of Dundee, CAHID, CC BY 4.0. Adaptação sob CC BY-SA 4.0.</p><p class="xs mut">Sistema genital feminino e mama: Human Reference Atlas / HuBMAP, CCF 3D Reference Object Library, Visible Human Female (v1.2; mama v1.3), CC BY 4.0. Modificado: reposicionado, escalado, simplificado e cortado.</p><p class="xs mut"> Renderização com Three.js (MIT).</p></section>
  </div></div>`;
  seletor($('#tema', v));
  const nm = $('#nm', v), np = $('#np', v);
  nm.oninput = () => { S.st.name = nm.value.trim(); save(); }; nm.onchange = () => toast('Salvo');
  const lim = () => np.value.trim() === '' || !isFinite(+np.value) ? null : Math.min(200, Math.max(0, Math.round(+np.value)));
  np.oninput = () => { const n = lim(); if (n !== null) { S.st.settings.newPerDay = n; save(); } }; // vazio não vira zero
  np.onchange = () => { np.value = S.st.settings.newPerDay; toast('Salvo'); };
  const ocupa = async (b, f) => { b.disabled = true; try { await f(); } finally { b.disabled = false; } };
  const li = $('#li', v); if (li) li.onclick = () => ocupa(li, async () => { try { const { signIn } = await import('../cloud.js'); await signIn(); } catch (e) { if (!/closed-by-user|cancelled/.test(e.code || '')) toast(falha(e)); } });
  const lo = $('#lo', v); if (lo) lo.onclick = async () => { try { const { signOut } = await import('../cloud.js'); await signOut(); toast('Você saiu. O progresso continua neste aparelho.'); } catch { toast('Não foi possível sair. Tente de novo.'); } };
  const sy = $('#syn', v); if (sy) sy.onclick = () => ocupa(sy, async () => { await syncNow(); toast(S.sync === false || navigator.onLine === false ? 'Sem conexão. O progresso está salvo neste aparelho.' : 'Progresso sincronizado'); });
  $('#ex', v).onclick = copia; $('#im', v).onclick = () => junta(v); $('#rs', v).onclick = () => apaga(v);
}

function copia() {
  const txt = JSON.stringify(S.st), m = modal(`<h2>Salvar uma cópia</h2><p class="mut">Guarde o arquivo ou cole o texto em outro aparelho.</p><textarea class="in bkp" readonly aria-label="Texto da cópia">${esc(txt)}</textarea><div class="row" style="margin-top:20px"><button class="btn g" data-close>Fechar</button><span class="sp"></span><button class="btn" id="cp">Copiar texto</button><button class="btn p" id="bx">Baixar arquivo</button></div>`), q = s => m.el.querySelector(s);
  q('#bx').onclick = () => { baixa(); toast('Arquivo salvo nos downloads'); };
  q('#cp').onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('Texto copiado'); } catch { q('.bkp').focus(); q('.bkp').select(); toast('Texto selecionado: copie com o teclado ou o menu'); } };
  q('#bx').focus();
}
function junta(v) {
  const m = modal(`<h2>Juntar uma cópia</h2><p class="mut">Nada do que está neste aparelho se perde: de cada cartão e módulo fica o estudo mais recente.</p><div class="grid" style="margin-top:20px"><label class="f">Arquivo<input class="in" type="file" id="ar" accept=".json,.txt,application/json,text/plain"></label><label class="f">Ou cole o texto<textarea class="in bkp" style="margin:0" id="bk"></textarea></label></div><p class="bad" role="alert" id="er"></p><div class="row" style="margin-top:20px"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="go">Juntar</button></div>`), q = s => m.el.querySelector(s);
  q('#ar').onchange = async e => { const f = e.target.files[0]; if (f) q('#bk').value = await f.text(); };
  q('#go').onclick = () => {
    if (!q('#bk').value.trim()) return void (q('#er').textContent = 'Escolha um arquivo ou cole o texto da cópia.');
    let o; const antes = vistos(); try { o = leCopia(q('#bk').value.trim()); mergeIn(o); } catch { return void (q('#er').textContent = 'Este texto não é uma cópia do Corpus, ou veio incompleto. Seu progresso não mudou.'); }
    m.close(); const n = vistos(), d = n - antes; toast(`Cópia juntada: ${n} ${n === 1 ? 'cartão visto' : 'cartões vistos'}${d ? `, ${d} a mais` : ''}`); render(v);
  };
  q('#ar').focus();
}
function apaga(v) {
  const meus = S.st.custom.cards.length, gs = guias().length, L = ['Cartões vistos', 'leitura', 'simulados', 'tempo de estudo', ...(gs ? [gs === 1 ? 'o guia da prova' : 'os guias das provas'] : []), ...(meus ? [meus === 1 ? 'o cartão que você criou' : `os ${meus} cartões que você criou`] : [])], lista = L.slice(0, -1).join(', ') + ' e ' + L.at(-1), m = modal(`<h2>Apagar todo o progresso?</h2><p class="mut">${lista} são apagados${S.uid ? ' em todos os aparelhos da sua conta' : ''}. Só voltam se você salvar uma cópia antes.</p><div class="row"><button class="btn g" id="cp">Salvar uma cópia</button><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn bad" id="go">Apagar</button></div>`), q = s => m.el.querySelector(s);
  q('#cp').onclick = () => { m.close(); copia(); };
  q('#go').onclick = () => { resetAll(); m.close(); toast('Progresso apagado'); render(v); };
  q('[data-close]').focus();
}
