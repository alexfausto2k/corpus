// Estado do estudante: progresso, repetição espaçada, histórico e metas.
// Persistência: navegador (sempre) + banco do artifact por usuário (quando a conta está disponível).
import { todayKey, uid, respiro, toast } from './core.js';
import { merge, ensureDev, sumDays } from './merge.js';
import { cloudOn, watch } from './cloud.js';

const KEY = 'corpus-v1';
const blank = () => ({
  v: 1, updatedAt: 0, created: Date.now(), name: '',
  settings: { theme: 'auto', cor: 'preto', newPerDay: 20, side: 'open' },
  goals: { min: 300, cards: 150, quiz: 3 },
  srs: {}, log: [], days: {}, daysDev: null, epoch: 0, last: null, theory: {}, mastery: {},
  custom: { cards: [], decks: [] }, quizzes: [], challenges: [], labRuns: []
});

export const S = { st: blank(), cloud: false, db: null, user: null, uid: null, mode: 'local', canEdit: false, listeners: new Set(), dirty: false, me: null };

const DEV = (() => { try { let d = localStorage.getItem('corpus-dev'); if (!d) { d = uid(); localStorage.setItem('corpus-dev', d); } return d; } catch { return 'dev'; } })();
function readLocal() { let t = null; try { t = localStorage.getItem(KEY); const o = t ? JSON.parse(t) : null; return o && typeof o === 'object' ? o : null; } catch { if (t) try { localStorage.setItem(KEY + '-ilegivel', t); } catch { } return null; } } // o que não se lê fica guardado à parte, não é apagado
// gravar tudo a cada resposta pesa quando há milhares de cartões: junta as gravações e escreve quando a tela está livre; ao sair ou esconder o app, escreve na hora
let gravaT = 0, sujo = false; // sujo: só o relógio de estudo andou; espera a próxima gravação
// um só caractere fora do Latin-1 (uma seta, um travessão) dobra o tamanho do texto inteiro na memória e no disco: esses vão como \\uXXXX, que o JSON.parse lê igual
const leve = t => t.replace(/[^\x00-\xff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const texto = o => '{' + Object.keys(o).filter(k => o[k] !== undefined).map(k => JSON.stringify(k) + ':' + leve(JSON.stringify(o[k]))).join(',') + '}';
// outra aba gravou e esta não viu (o navegador congela abas em segundo plano): junta o que está no disco antes de escrever por cima
const REV = 'corpus-rev', leRev = () => { try { return localStorage.getItem(REV); } catch { return null; } }; let rev = leRev();
function juntaDisco() { rev = leRev(); const l = readLocal(); if (!l) return false; const antes = fix(S.st); troca(merge(antes, fix(l))); if (igual(S.st, antes)) return false; setTimeout(() => dispatchEvent(new Event('corpus-sync')), 0); return true; }
export function salvaJa() { if (!gravaT && !sujo) return; clearTimeout(gravaT); gravaT = 0; sujo = false; if (leRev() !== rev) juntaDisco(); try { localStorage.setItem(KEY, texto(S.st)); localStorage.setItem(REV, rev = uid()); S.semEspaco = false; } catch (e) { sujo = true; if (!S.semEspaco) { S.semEspaco = true; console.warn('Progresso não coube neste navegador', e); if (S.mode !== 'conta') setTimeout(() => toast(`Este navegador não está guardando o progresso. ${S.cloud ? 'Entre com o Google ou salve' : 'Salve'} uma cópia em Configurações.`, 9000), 0); } } }
function writeLocal(ja) { if (!gravaT) gravaT = setTimeout(() => (window.requestIdleCallback || (f => f()))(() => salvaJa(), { timeout: 600 }), 250); if (ja) salvaJa(); }
addEventListener('pagehide', () => salvaJa());
document.addEventListener('visibilitychange', () => { if (document.hidden) { salvaJa(); if (saveT) { clearTimeout(saveT); flush(); } } });
function fix(st) { const b = blank(); for (const k in b) if (st[k] === undefined || st[k] === null && b[k]) st[k] = b[k]; for (const k of ['cards', 'decks']) if (!Array.isArray(st.custom[k])) st.custom[k] = []; for (const k in b.settings) if (st.settings[k] === undefined) st.settings[k] = b.settings[k]; for (const k in b.goals) if (st.goals[k] === undefined) st.goals[k] = b.goals[k]; return st; }

// cartões e baralhos próprios que já existiam: o que sumir da lista até o próximo save() foi excluído pelo estudante e fica anotado, para não voltar de outro aparelho
let proprios = [], setAnt = null; const setJ = () => JSON.stringify([S.st.settings, S.st.name]), ids = () => [...S.st.custom.cards, ...S.st.custom.decks].map(x => x.id);
const troca = st => { S.st = fix(st); setAnt = setJ(); proprios = ids(); };
export function initLocal() { S.cloud = cloudOn(); const l = readLocal(); troca(l || S.st); }
// outra aba do mesmo navegador salvou: junta aqui, para uma não desfazer a outra
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; try { rev = leRev(); const l = readLocal(); if (!l) return; troca(merge(fix(S.st), fix(l))); if (!igual(S.st, fix(l))) sujo = true; dispatchEvent(new Event('corpus-sync')); } catch { } }); // o que só esta aba tem vai para o disco ao esconder ou fechar
export function mergeIn(remote) { const f = S.st.custom.fora; fix(remote); if (f) for (const x of [...remote.custom.cards, ...remote.custom.decks]) if (f[x.id] > 0) f[x.id] = -Math.max(Date.now(), f[x.id] + 1); troca(merge(fix(S.st), remote)); S.st.updatedAt = Date.now(); writeLocal(true); scheduleSave(300); emit(); }
export function resetAll() { const { foco, ...pref } = S.st.settings, b = blank(); Object.assign(b.settings, pref); /* preferências não são progresso; só o assunto é perguntado de novo */ b.name = S.st.name; b.epoch = Math.max(Date.now(), (S.st.epoch || 0) + 1); b.updatedAt = Date.now(); b.settingsAt = S.st.settingsAt; troca(b); writeLocal(true); scheduleSave(300); emit(); }

let refs = null, saveT = 0, saveEm = 0, saving = false, again = false;
const lastSent = {}, visto = {}; // o último texto de cada documento e a forma em que ele está na conta (compactado ou não)
// um documento da conta tem tamanho máximo (256 KiB no Claude, 1 MiB no Firestore): com milhares de cartões vistos ele vai compactado, no campo z
const aperta = async t => { if (!window.CompressionStream) return null; const u = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let b = ''; for (let i = 0; i < u.length; i += 32768) b += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(b); };
const solta = z => new Response(new Blob([Uint8Array.from(atob(z), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
// O estado é dividido em três documentos (limite de 256 KiB por documento).
const parts = (st = S.st) => { const { srs, log, quizzes, ...rest } = st; return { estado: rest, srs: { srs }, log: { log: log.slice(0, 900) }, quiz: { quizzes } }; };
// cartões próprios com foto: quando "estado" passa do tamanho de um documento, cada foto vai para o seu (foto-<id>, gravado uma vez) e no lugar fica 'nuvem:<id>'
// foto que a conta não aceitou (regras do Firebase, tamanho): fica 'nuvem:!<id>', o resto do progresso segue e ela é tentada de novo
const FORA = 'nuvem:', naNuvem = new Set(), negada = new Map(), nomeFoto = id => 'foto-' + id.replace(/[^\w-]/g, '_');
async function semFotos(st, R) {
  for (const c of st.custom.cards) if (/^data:/.test(c.img || '') && !naNuvem.has(c.id) && (negada.get(c.id) || 0) < 3) try { await poe(R.avulso(nomeFoto(c.id)), { json: c.img, updatedAt: Date.now() }); naNuvem.add(c.id); negada.delete(c.id); } catch (e) { negada.set(c.id, (negada.get(c.id) || 0) + 1); console.warn('Foto de cartão não entrou na conta', e); }
  return JSON.stringify({ ...st, custom: { ...st.custom, cards: st.custom.cards.map(c => /^data:/.test(c.img || '') ? { ...c, img: FORA + (naNuvem.has(c.id) ? '' : '!') + c.id } : c) } });
}
async function comFotos(st, R) {
  const L = ((st.custom || {}).cards || []).filter(c => String(c.img || '').startsWith(FORA)), eu = new Map(S.st.custom.cards.map(c => [c.id, c.img]));
  const tem = []; // só entram em naNuvem depois da mescla: foto lida de cartão que ainda não está aqui não é foto de cartão excluído
  for (const c of L) {
    const i = eu.get(c.id), falta = c.img.startsWith(FORA + '!'); if (!falta) tem.push(c.id);
    if (i && !i.startsWith(FORA)) { c.img = i; continue; } if (falta || (S.st.custom.fora || {})[c.id] > 0) continue;
    let d; try { d = await withTimeout(R.avulso(nomeFoto(c.id)).get(), 15000); } catch (e) { if (e && e.code === 'permission-denied') continue; throw e; }
    if (!d) throw new Error('sem resposta'); if (cru(d)) c.img = cru(d);
  }
  return tem;
}
let loops = false;
function startLoops() {
  if (loops) return; loops = true;
  // sincronização contínua: ao voltar para a aba, ao reconectar e a cada minuto com a aba aberta
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  addEventListener('online', () => pull());
  setInterval(() => { if (document.visibilityState === 'visible') pull(); }, 60000);
}
// este aparelho já entrou com uma conta? (null: ainda não sabemos)
try { const c = localStorage.getItem('corpus-conta'); S.conta = c === null ? null : c === '1'; } catch { S.conta = null; }
function conta(v) { S.conta = v; try { localStorage.setItem('corpus-conta', v ? '1' : '0'); } catch { } }
// a conta com que o progresso deste aparelho já foi juntado ('' = nenhuma). Na primeira vez com uma conta, um "Apagar progresso" feito antes, na conta ou aqui, não apaga o outro lado
const juntado = v => { try { if (v === undefined) return localStorage.getItem('corpus-juntado'); localStorage.setItem('corpus-juntado', v); } catch { } return null; };
let estreia = false, chega = false; // chega: primeira leitura desta conta neste aparelho
// aparelho que chega à conta: as preferências e o nome que já estão nela valem, mesmo que aqui se tenha acabado de escolher o assunto na primeira visita; o que a conta nunca teve fica como está aqui
const doUso = st => { const b = blank().settings, s = st.settings || {}; return !!st.settingsAt || Object.keys(s).some(k => JSON.stringify(s[k]) !== JSON.stringify(b[k])); };
const herda = (aqui, deLa) => doUso(deLa) ? { ...aqui, settings: { ...aqui.settings, ...deLa.settings }, settingsAt: deLa.settingsAt || 0, name: deLa.name || aqui.name } : aqui;
// Fora do Claude: login com Google (js/cloud.js). Ao entrar, mescla com a nuvem; ao sair, volta a salvar só no navegador.
async function connectCloud() {
  if (!cloudOn()) return;
  await watch(async (u, r) => {
    for (const k in lastSent) { delete lastSent[k]; delete visto[k]; } naNuvem.clear(); negada.clear();
    if (!u) { const saiu = S.uid || S.conta; refs = null; S.uid = null; S.me = null; S.mode = 'local'; leu = estreia = chega = false; conta(false); juntado(''); emit(); if (saiu) dispatchEvent(new Event('corpus-sync')); return; }
    const novo = !S.conta, j = juntado(); estreia = j === null ? novo : j !== u.uid; chega = estreia; leu = false; iguais = 0; S.uid = u.uid; S.me = { name: u.name, email: u.email }; refs = r; S.mode = 'conta'; conta(true);
    const mudou = await pull(true); startLoops(); if (mudou || novo) dispatchEvent(new Event('corpus-sync'));
  });
}
// devolve true quando a conta trouxe algo que este aparelho não tinha
export async function connect() {
  if (!window.claude || !window.claude.use) return connectCloud();
  try {
    const user = await withTimeout(window.claude.use('user'), 15000);
    S.user = user || null;
    if (user) { try { S.canEdit = !!(await user.canEdit()); } catch { } try { S.uid = await user.id(); } catch { } try { S.me = await user.me(); } catch { } }
    const db = await withTimeout(window.claude.use('db'), 15000);
    if (!db) { emit(); return; }
    S.db = db;
    if (!S.uid) { emit(); return; }
    const col = db.collection('data/users/' + S.uid);
    refs = { estado: col.doc('estado'), srs: col.doc('srs'), log: col.doc('log'), quiz: col.doc('quiz'), avulso: k => col.doc(k) };
    S.mode = 'conta'; chega = juntado() !== S.uid;
    const mudou = await pull(true);
    startLoops(); emit(); return mudou;
  } catch (e) { console.warn('Banco indisponível, usando o navegador', e); S.mode = 'local'; }
  emit();
}
// Lê o que está na conta, mescla com o estado deste aparelho e devolve a mescla para a conta.
let pulling = null, iguais = 0, leu = false, leuEm = 0, deve = false; // leu: a conta já foi lida por inteiro nesta visita (antes disso nada é gravado nela); deve: um envio falhou
const cru = s => { const x = s && s.exists && s.data(); return x && (x.z || x.json) || ''; };
// os itens passam pela mescla como estão: comparar por referência antes de por valor custa bem menos que escrever tudo em texto
const igual = (a, b) => { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false; const k = Object.keys(a); if (k.length !== Object.keys(b).length) return false; for (const i of k) if (!igual(a[i], b[i])) return false; return true; };
// quem sai e entra de novo com uma leitura ainda no ar começa outra: a antiga é da sessão anterior e se descarta sozinha
const pull = first => { if (pulling && pulling.r === refs) return pulling; const p = puxa(first).finally(() => { if (pulling === p) pulling = null; }); p.r = refs; return pulling = p; };
async function puxa(first) {
  if (!refs) return; const R0 = refs; let mudou = false;
  try {
    // o documento "estado" muda a cada gravação de qualquer aparelho: se já o lemos igual duas vezes, os outros três também não mudaram
    const a = await withTimeout(refs.estado.get(), 10000);
    if (!first && leu && a && cru(a) && cru(a) === visto.estado) { if (++iguais > 1) { S.sync = true; leuEm = Date.now(); if (deve) scheduleSave(800); return; } } else iguais = 0;
    const [b, c, d] = await Promise.all(['srs', 'log', 'quiz'].map(k => withTimeout(R0[k].get(), 10000)));
    if (!a || !b || !c || !d) throw new Error('sem resposta'); // leitura incompleta: não mescla nem grava por cima do que não foi lido
    const docs = { estado: a, srs: b, log: c, quiz: d }, novos = Object.keys(docs).filter(k => !visto[k] || cru(docs[k]) !== visto[k]);
    if (novos.length) { // nada diferente do que já foi lido ou enviado: não há o que mesclar
      const lido = {}, R = {};
      for (const k in docs) { const x = docs[k].exists && docs[k].data(), t = x && x.z ? await solta(x.z) : x && x.json || ''; R[k] = t ? JSON.parse(t) : null; if (t) lido[k] = t; await respiro(); }
      if (refs !== R0) return; // saiu ou trocou de conta no meio da leitura
      if (R.estado || R.srs || R.log || R.quiz) {
        const remote = { ...R.estado, srs: (R.srs && R.srs.srs) || {}, log: (R.log && R.log.log) || [], quizzes: (R.quiz && R.quiz.quizzes) || [] }, antes = fix(S.st);
        const tem = await comFotos(remote, R0), tinha = ids(); if (refs !== R0) return;
        const deLa = { settings: { ...remote.settings }, settingsAt: remote.settingsAt, name: remote.name }; // antes de completar com o padrão
        if (estreia) { // o que é anterior a um "Apagar progresso" do outro lado também fica: os dias da ofensiva vão com a marca de trazidos (2), como os de uma cópia
          const ep = Math.max(antes.epoch || 0, remote.epoch || 0); for (const x of [antes, remote]) { if (x.acesos && (x.epoch || 0) < ep) x.acesos = Object.fromEntries(Object.keys(x.acesos).map(d => [d, 2])); for (const i in x.guias || {}) if (x.guias[i].t <= ep) x.guias[i] = { ...x.guias[i], t: ep + 1 }; x.epoch = ep; }
        }
        fix(remote); troca(merge(chega ? herda(antes, deLa) : antes, remote)); mudou = !igual(S.st, antes);
        // a versão antiga do app não junta os dias da ofensiva, os grifos nem os guias (fica com os do progresso mais novo): se faltam na conta ou estão velhos nela, este passa a ser o mais novo
        if (['acesos', 'grifos', 'guias'].some(c => Object.keys(S.st[c] || {}).some(d => { const a = S.st[c][d], b = (remote[c] || {})[d]; return !b || a.t > b.t; }))) S.st.updatedAt = Math.max(Date.now(), S.st.updatedAt + 1);
        { const ha = new Set(ids()); tem.forEach(i => ha.has(i) && naNuvem.add(i)); tinha.forEach(i => ha.has(i) || naNuvem.delete(i)); } // excluído em outro aparelho: é ele quem tira a foto da conta
        for (const k in docs) { delete lastSent[k]; delete visto[k]; if (lido[k]) { lastSent[k] = lido[k]; visto[k] = cru(docs[k]); } }
      } else for (const k in docs) { delete lastSent[k]; delete visto[k]; } // a conta foi esvaziada: sem isto a leitura e o envio esperavam um pelo outro para sempre
      if (mudou) { await respiro(); sujo = true; salvaJa(); if (!first) dispatchEvent(new Event('corpus-sync')); }
    }
    if (refs !== R0) return; leu = true; leuEm = Date.now(); estreia = chega = false; juntado(S.uid); S.mode = 'conta';
    scheduleSave(first ? 300 : 800);
    S.sync = true;
  } catch (e) { if (refs !== R0) return; S.sync = false; if (first) console.warn('Falha ao ler a conta', e); if (!leu && refs) scheduleSave(20000); }
  emit(); return mudou;
}
export const syncNow = () => pull();
// sem rede, o Firestore deixa a gravação esperando sem responder: depois de um minuto vale como falha, para não travar os próximos envios
const poe = (d, o) => withTimeout(Promise.resolve(d.set(o)).then(() => true), 60000).then(ok => { if (!ok) throw new Error('sem resposta'); });
function withTimeout(p, ms) { return Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]); }

// vale o prazo mais curto pedido; progresso grande é enviado em intervalos maiores (cada envio são centenas de KB)
const prazo = () => (lastSent.srs || '').length + (lastSent.estado || '').length > 60000 ? 15000 : 1800;
function scheduleSave(ms = prazo()) { if (!refs) return; const em = Date.now() + ms; if (saveT && saveEm <= em) return; clearTimeout(saveT); saveEm = em; saveT = setTimeout(flush, ms); }
async function flush() {
  saveT = 0;
  if (!refs) return;
  if (saving) { again = true; return; }
  saving = true; let R = refs, erro = null;
  try {
    if (pulling) { await pulling; R = refs; if (!R) { saving = false; return; } } // leitura em andamento: o que ela trouxer entra antes
    // antes de gravar, vê se outro aparelho gravou: se sim (ou se a conta ainda não foi lida), junta primeiro e o envio vem depois da mescla
    let junta = !leu; if (leu && !(document.hidden && S.sync !== false && Date.now() - leuEm < 90000)) { const a = await withTimeout(R.estado.get(), 10000); if (!a) throw new Error('sem resposta'); junta = cru(a) !== (visto.estado || ''); }
    if (junta) { saving = again = false; iguais = 0; await pull(); if (S.sync === false && refs) { deve = true; scheduleSave(20000); } return; }
    const P = parts(), J = {}; for (const k in P) J[k] = JSON.stringify(P[k]);
    // os outros aparelhos só percebem novidade pelo "estado": se só os outros documentos mudaram (envio refeito, mescla), ele ganha um carimbo novo
    if (lastSent.estado === J.estado && Object.keys(P).some(k => lastSent[k] !== J[k])) { P.estado.updatedAt = S.st.updatedAt = Math.max(Date.now(), S.st.updatedAt + 1); J.estado = JSON.stringify(P.estado); sujo = true; }
    for (const k in P) {
      const js = J[k]; if (R !== refs) break;
      if (lastSent[k] === js) continue;
      try {
        const cabe = S.cloud ? 700000 : 180000, tx = k === 'estado' && js.length > cabe ? await semFotos(P[k], R) : js, z = tx.length > cabe ? await aperta(tx) : null;
        if (R !== refs) break; if ((z || tx) !== visto[k]) await poe(R[k], z ? { z, json: '', updatedAt: S.st.updatedAt } : { json: tx, updatedAt: S.st.updatedAt });
        if (R === refs) { lastSent[k] = js; visto[k] = z || tx; }
        if (tx !== js && [...negada.values()].some(n => n < 3)) { delete lastSent[k]; scheduleSave(60000); }
        if (k === 'estado' && naNuvem.size) { const ha = new Set(S.st.custom.cards.map(c => c.id)); for (const id of [...naNuvem]) if (!ha.has(id)) { await poe(R.avulso(nomeFoto(id)), { json: '', updatedAt: Date.now() }); naNuvem.delete(id); } } // cartão excluído: a foto sai da conta
      } catch (e) { erro = e; } // um documento que não entrou não segura os outros
      await respiro();
    }
  } catch (e) { erro = e; }
  saving = false; if (R !== refs) return scheduleSave(300);
  deve = !!erro; S.mode = erro ? 'local' : 'conta'; if (erro) { S.sync = false; console.warn('Falha ao salvar na conta', erro); emit(); scheduleSave(60000); } else S.sync = true;
  if (again) { again = false; scheduleSave(600); }
}

// as preferências e o nome têm carimbo próprio: só contam como novos quando mudam de verdade (o relógio de estudo de outro aparelho não os desfaz)
export function save() {
  if (setAnt !== null && setJ() !== setAnt) S.st.settingsAt = Math.max(Date.now(), (S.st.settingsAt || 0) + 1); setAnt = setJ();
  if (proprios.length) { const ha = new Set(ids()); for (const id of proprios) if (!ha.has(id)) (S.st.custom.fora ||= {})[id] = Date.now(); } proprios = ids();
  S.st.updatedAt = Date.now(); writeLocal(); scheduleSave(); emit(); }
export function on(fn) { S.listeners.add(fn); return () => S.listeners.delete(fn); }
function emit() { S.listeners.forEach(f => { try { f(S) } catch (e) { console.error(e) } }); }

// ---------- registro de atividade ----------
export function log(k, data = {}) {
  S.st.log.unshift({ t: Date.now(), k, ...data });
  if (S.st.log.length > 900) S.st.log.length = 900;
  save();
}
export function setLast(route, title, sub) { S.st.last = { route, title, sub, t: Date.now() }; save(); }

// Domínio por estrutura (lab, 3D, flashcards, simulados). key: texto normalizado; meta: rótulos para relatórios.
export function master(key, ok, meta = {}) {
  if (!key) return;
  const m = S.st.mastery[key] || (S.st.mastery[key] = { ok: 0, n: 0, st: 0, ...meta });
  m.n++; if (ok) { m.ok++; m.st++; } else m.st = 0; m.last = Date.now();
  Object.assign(m, meta);
}
export const dominated = () => Object.values(S.st.mastery).filter(m => m.st >= 2 && m.ok / m.n >= .7).length;

// ---------- tempo de estudo (conta só com a aba visível e uso recente) ----------
let lastAct = Date.now(), tique = 0;
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, () => lastAct = Date.now(), { passive: true }));
setInterval(() => {
  if (document.visibilityState !== 'visible' || Date.now() - lastAct > 120000) return;
  const k = todayKey(); ensureDev(S.st); const dv = S.st.daysDev[DEV] || (S.st.daysDev[DEV] = {}); dv[k] = (dv[k] || 0) + 15; S.st.days = sumDays(S.st.daysDev);
  S.st.updatedAt = Date.now(); scheduleSave(60000);
  if (++tique % 4) sujo = true; else writeLocal(); // o progresso inteiro vai para o disco uma vez por minuto; ao sair ou esconder o app, na hora
}, 15000);

export function totalTime() { return Object.values(S.st.days).reduce((a, b) => a + b, 0); }
export function streak() {
  let n = 0; const d = new Date();
  const dias = new Set(S.st.log.map(l => todayKey(new Date(l.t)))), active = k => (S.st.days[k] || 0) >= 60 || dias.has(k);
  if (!active(todayKey(d))) d.setDate(d.getDate() - 1);
  while (active(todayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function weekStats() {
  const now = new Date(); const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const s = start.getTime();
  let sec = 0; for (const [k, v] of Object.entries(S.st.days)) { const [y, m, d] = k.split('-').map(Number); if (new Date(y, m - 1, d).getTime() >= s) sec += v; }
  const cards = S.st.log.filter(l => l.k === 'card' && l.t >= s).length;
  const quiz = S.st.quizzes.filter(q => q.t >= s).length;
  return { sec, cards, quiz };
}
export const newId = uid;
