// Assistente de estudos (capability `sample`): responde com base no banco anatômico da plataforma.
import { $, esc, ic, load, norm } from './core.js';
import { S } from './store.js';

let sample = null, ready = false, msgs = [], busy = false, ctrl = null;
const MODES = [
  ['Explicar', 'Explique a estrutura ou conceito a seguir para um estudante de Medicina, com localização, relações, irrigação, inervação e uma correlação clínica: '],
  ['Comparar', 'Compare as estruturas a seguir em uma tabela curta (origem, inserção ou localização, inervação, função) e diga como diferenciá-las na prova prática: '],
  ['Criar questões', 'Crie 3 questões de múltipla escolha (5 alternativas, uma correta) sobre o tema a seguir, com gabarito comentado explicando cada alternativa: '],
  ['Revisão', 'Faça uma revisão objetiva em tópicos, com o que mais cai em prova, sobre: '],
  ['Explicar meus erros', '']
];
const SYS = `Você é o assistente de estudos do Corpus, para estudantes de Medicina (anatomia humana), em português do Brasil.
Regras: baseie-se nos dados da plataforma (use a ferramenta consultar_banco para buscar músculos, acidentes ósseos, neuroanatomia e estruturas) e em referências consagradas (Moore, Gray's, Netter, Machado). Não invente dados anatômicos; quando houver variação entre autores ou incerteza, diga isso explicitamente. Responda de forma didática e organizada, sem exageros, em texto simples com listas curtas quando ajudar. Não use emojis.`;

async function search(q) {
  const [mu, la, ne, st, vi] = await Promise.all([load('data/muscles.json'), load('data/landmarks.json'), load('data/neuro.json'), load('data/structures.json'), load('data/visceras.json')]);
  const n = norm(q); const words = n.split(' ').filter(w => w.length > 2);
  const hit = s => { const x = norm(s); return x.includes(n) || (words.length && words.every(w => x.includes(w))); };
  const out = [];
  mu.m.filter(m => hit(m.n + ' ' + (m.lat || ''))).slice(0, 6).forEach(m => out.push({ tipo: 'músculo', ...m, grupo: mu.grupos[m.g] }));
  la.l.filter(l => hit(l.n + ' ' + l.osso)).slice(0, 5).forEach(l => out.push({ tipo: 'acidente ósseo', ...l }));
  ne.p.filter(p => hit(p.n)).slice(0, 5).forEach(p => out.push({ tipo: 'neuroanatomia', ...p }));
  ne.nc.filter(c => hit('nervo ' + c.nome + ' nc ' + c.n)).slice(0, 3).forEach(c => out.push({ tipo: 'nervo craniano', ...c }));
  vi.v.filter(x => hit(x.n)).slice(0, 4).forEach(x => out.push({ tipo: 'víscera ou vaso', ...x, grupo: vi.grupos[x.g] }));
  Object.entries(st.s).filter(([k, v]) => hit(v.n)).slice(0, 5).forEach(([k, v]) => out.push({ tipo: 'estrutura', id: k, ...v }));
  return out.length ? out : { aviso: 'Nada encontrado no banco para esse termo; responda com base nas referências e sinalize a incerteza.' };
}
const tools = [{ name: 'consultar_banco', description: 'Busca no banco anatômico do Corpus (músculos com origem, inserção, inervação e ação; acidentes ósseos; partes do sistema nervoso com embriologia e função; nervos cranianos; estruturas do atlas 3D; vísceras e grandes vasos com localização, irrigação, inervação, função e clínica). Use termos em português, ex.: "deltoide", "forame oval", "tálamo".', inputSchema: { type: 'object', properties: { termo: { type: 'string' } }, required: ['termo'] }, execute: async ({ termo }) => search(termo) }];

function errorsContext() {
  const wrong = [];
  for (const q of S.st.quizzes.slice(0, 5)) for (const it of q.items || []) if (!it.ok && it.q) wrong.push(`Questão: ${it.q}\nResposta marcada: ${it.ans || '—'}\nCorreta: ${it.cor || '—'}`);
  const cards = S.st.log.filter(l => l.k === 'card' && l.g === 0).slice(0, 10).map(l => `Flashcard errado: ${l.name || l.id}`);
  const lab = S.st.log.filter(l => l.k === 'lab' && !l.ok).slice(0, 8).map(l => `Laboratório: errou ${l.name}${l.ans ? ` (respondeu "${l.ans}")` : ''}`);
  return [...wrong.slice(0, 8), ...cards, ...lab].join('\n\n');
}

function paint() {
  const el = $('#ai'), txt = $('#aiin')?.value || '', foco = document.activeElement?.id === 'aiin';
  el.innerHTML = `<div class="hd"><h2 style="flex:1;font-size:17px">Assistente</h2><button class="btn g s" data-x>Fechar</button></div>
  <div class="bd" id="aibd" tabindex="0" role="log" aria-label="Conversa" aria-busy="${busy}">${msgs.length ? '' : `<div class="mut sm">Pergunte sobre qualquer estrutura. O assistente consulta o conteúdo do Corpus antes de responder.</div>`}${msgs.map(m => `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${esc(m.content)}</div>`).join('')}</div>
  <div class="ft"><div class="chips">${MODES.map((m, i) => `<button class="chip" data-m="${i}">${m[0]}</button>`).join('')}</div>
  <div class="row"><textarea class="in" id="aiin" aria-label="Sua pergunta" placeholder="Ex.: diferença entre m. braquial e braquiorradial"></textarea><button class="btn p" id="aisend" ${busy ? 'disabled' : ''}>Enviar</button></div>
  <div class="xs mut">${ready ? 'Respostas geradas por IA: confira nas referências.' : 'O assistente usa a IA do Claude; o primeiro uso pede sua autorização.'}</div></div>`;
  el.querySelector('[data-x]').onclick = fecha;
  const inp = $('#aiin'); inp.value = txt; if (foco) inp.focus({ preventScroll: true });
  $('#aisend').onclick = () => send(inp.value);
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(inp.value); } };
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    const [n, pre] = MODES[+b.dataset.m];
    if (n === 'Explicar meus erros') { const c = errorsContext(); send(c ? `Analise meus erros recentes, explique o raciocínio correto de cada um e diga o que revisar:\n\n${c}` : 'Ainda não registrei erros seus. Sugira como começar a estudar anatomia do membro superior de forma eficiente.'); return; }
    inp.value = pre; inp.focus();
  });
  const bd = $('#aibd'); bd.scrollTop = bd.scrollHeight;
}
async function send(text) {
  text = (text || '').trim(); if (!text || busy) return; if ($('#aiin')) $('#aiin').value = '';
  if (!sample) { sample = await window.claude?.use?.('sample').catch(() => null); }
  if (!sample) { msgs.push({ role: 'user', content: text }, { role: 'assistant', content: 'O assistente de IA não está disponível nesta visualização. Abra o Corpus pelo Claude para usá-lo.' }); paint(); return; }
  msgs.push({ role: 'user', content: text }); msgs.push({ role: 'assistant', content: 'Consultando o conteúdo…' }); busy = true; paint();
  const conv = msgs.slice(0, -1).slice(-10).map((m, i, a) => ({ role: m.role, content: i === a.length - 1 ? SYS + '\n\nPergunta: ' + m.content : m.content }));
  ctrl = new AbortController();
  try {
    const r = await sample(conv, { tools, cache: false, signal: ctrl.signal, onText: ({ text }) => { msgs[msgs.length - 1].content = text; const b = $('#aibd'); if (b && b.lastElementChild) { b.lastElementChild.textContent = text; b.scrollTop = b.scrollHeight; } } });
    msgs[msgs.length - 1].content = r.text || msgs[msgs.length - 1].content; ready = true;
  } catch (e) {
    msgs[msgs.length - 1].content = e && e.code === 'rate_limited' ? 'Muitas perguntas em sequência. Aguarde um pouco e tente de novo.' : e && e.code === 'not_granted' ? 'O uso do assistente não foi autorizado nesta visualização.' : 'Não foi possível obter a resposta agora.';
  }
  busy = false; paint();
}
let volta = null;
function abre() { const el = $('#ai'); if (!el.classList.contains('on')) { volta = document.activeElement; el.classList.add('on'); } paint(); if (matchMedia('(pointer:fine)').matches) $('#aiin').focus({ preventScroll: true }); else el.querySelector('[data-x]').focus({ preventScroll: true }); }
function fecha() { $('#ai').classList.remove('on'); if (volta && volta.isConnected) volta.focus({ preventScroll: true }); volta = null; }
$('#ai').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); fecha(); } });
export function toggleAI() { $('#ai').classList.contains('on') ? fecha() : abre(); }
export function openAI(prompt) { abre(); if (prompt) send(prompt); }
