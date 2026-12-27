// Estado do estudante: progresso, repetição espaçada, histórico e metas.
// Persistência: navegador (sempre) + banco do artifact por usuário (quando a conta está disponível).
import { todayKey, uid, respiro } from './core.js';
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
function readLocal() { try { const t = localStorage.getItem(KEY); return t ? JSON.parse(t) : null; } catch { return null; } }
// gravar tudo a cada resposta pesa quando há milhares de cartões: junta as gravações e escreve quando a tela está livre; ao sair ou esconder o app, escreve na hora
let gravaT = 0, sujo = false; // sujo: só o relógio de estudo andou; espera a próxima gravação
// um só caractere fora do Latin-1 (uma seta, um travessão) dobra o tamanho do texto inteiro na memória e no disco: esses vão como \\uXXXX, que o JSON.parse lê igual
const leve = t => t.replace(/[^\x00-\xff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const texto = o => '{' + Object.keys(o).filter(k => o[k] !== undefined).map(k => JSON.stringify(k) + ':' + leve(JSON.stringify(o[k]))).join(',') + '}';
export function salvaJa(txt) { if (!gravaT && !sujo) return; clearTimeout(gravaT); gravaT = 0; sujo = false; try { localStorage.setItem(KEY, typeof txt === 'string' ? leve(txt) : texto(S.st)); } catch (e) { console.warn('Progresso não coube neste navegador', e); } }
function writeLocal(ja) { if (!gravaT) gravaT = setTimeout(() => (window.requestIdleCallback || (f => f()))(() => salvaJa(), { timeout: 600 }), 250); if (ja) salvaJa(); }
addEventListener('pagehide', () => salvaJa());
document.addEventListener('visibilitychange', () => { if (document.hidden) { salvaJa(); if (saveT) { clearTimeout(saveT); flush(); } } });
function fix(st) { const b = blank(); for (const k in b) if (st[k] === undefined) st[k] = b[k]; for (const k in b.settings) if (st.settings[k] === undefined) st.settings[k] = b.settings[k]; for (const k in b.goals) if (st.goals[k] === undefined) st.goals[k] = b.goals[k]; return st; }

export function initLocal() { S.cloud = cloudOn(); const l = readLocal(); if (l) S.st = fix(l); setAnt = setJ(); }
// outra aba do mesmo navegador salvou: junta aqui, para uma não desfazer a outra
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; try { S.st = fix(merge(fix(S.st), fix(JSON.parse(e.newValue)))); setAnt = setJ(); dispatchEvent(new Event('corpus-sync')); } catch { } });
export function mergeIn(remote) { S.st = fix(merge(fix(S.st), fix(remote))); setAnt = setJ(); S.st.updatedAt = Date.now(); writeLocal(true); scheduleSave(300); emit(); }
export function resetAll() { const { theme, cor } = S.st.settings; const b = blank(); Object.assign(b.settings, { theme, cor }); b.name = S.st.name; b.epoch = Date.now(); b.updatedAt = Date.now(); S.st = b; writeLocal(true); scheduleSave(300); emit(); }

let refs = null, saveT = 0, saveEm = 0, saving = false, again = false;
const lastSent = {}, visto = {}; // o último texto de cada documento e a forma em que ele está na conta (compactado ou não)
// um documento da conta tem tamanho máximo (256 KiB no Claude, 1 MiB no Firestore): com milhares de cartões vistos ele vai compactado, no campo z
const aperta = async t => { if (!window.CompressionStream) return null; const u = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let b = ''; for (let i = 0; i < u.length; i += 32768) b += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(b); };
const solta = z => new Response(new Blob([Uint8Array.from(atob(z), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
// O estado é dividido em três documentos (limite de 256 KiB por documento).
const parts = (st = S.st) => { const { srs, log, quizzes, ...rest } = st; return { estado: rest, srs: { srs }, log: { log: log.slice(0, 900) }, quiz: { quizzes } }; };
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
// Fora do Claude: login com Google (js/cloud.js). Ao entrar, mescla com a nuvem; ao sair, volta a salvar só no navegador.
async function connectCloud() {
  if (!cloudOn()) return;
  await watch(async (u, r) => {
    for (const k in lastSent) { delete lastSent[k]; delete visto[k]; }
    if (!u) { const saiu = S.uid || S.conta; refs = null; S.uid = null; S.me = null; S.mode = 'local'; conta(false); emit(); if (saiu) dispatchEvent(new Event('corpus-sync')); return; }
    const novo = !S.conta; S.uid = u.uid; S.me = { name: u.name, email: u.email }; refs = r; S.mode = 'conta'; conta(true);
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
    refs = { estado: col.doc('estado'), srs: col.doc('srs'), log: col.doc('log'), quiz: col.doc('quiz') };
    S.mode = 'conta';
    const mudou = await pull(true);
    startLoops(); emit(); return mudou;
  } catch (e) { console.warn('Banco indisponível, usando o navegador', e); S.mode = 'local'; }
  emit();
}
// Lê o que está na conta, mescla com o estado deste aparelho e devolve a mescla para a conta.
let pulling = false, iguais = 0;
async function pull(first) {
  if (!refs || pulling) return; pulling = true; let mudou = false;
  try {
    // o documento "estado" muda a cada gravação de qualquer aparelho: se já o lemos igual duas vezes, os outros três também não mudaram
    const cru = s => { const x = s.exists && s.data(); return x && (x.z || x.json) || ''; };
    const a = await withTimeout(refs.estado.get(), 10000);
    if (!first && a && cru(a) && cru(a) === visto.estado) { if (++iguais > 1) { pulling = false; return; } } else iguais = 0;
    const [b, c, d] = await Promise.all(['srs', 'log', 'quiz'].map(k => withTimeout(refs[k].get(), 10000)));
    if (!a || !b || !c || !d) throw new Error('sem resposta'); // leitura incompleta: não mescla nem grava por cima do que não foi lido
    const docs = { estado: a, srs: b, log: c, quiz: d }, novos = Object.keys(docs).filter(k => !visto[k] || cru(docs[k]) !== visto[k]);
    if (novos.length) { // nada diferente do que já foi lido ou enviado: não há o que mesclar
      const lido = {}, R = {};
      for (const k in docs) { const x = docs[k].exists && docs[k].data(), t = x && x.z ? await solta(x.z) : x && x.json || ''; R[k] = t ? JSON.parse(t) : null; if (t) lido[k] = t; await respiro(); }
      let depois = '';
      if (R.estado) {
        const remote = { ...R.estado, srs: (R.srs && R.srs.srs) || {}, log: (R.log && R.log.log) || [], quizzes: (R.quiz && R.quiz.quizzes) || [] }, antes = JSON.stringify(S.st);
        S.st = fix(merge(fix(S.st), fix(remote))); depois = JSON.stringify(S.st); mudou = depois !== antes;
        for (const k in docs) { delete lastSent[k]; delete visto[k]; if (lido[k]) { lastSent[k] = lido[k]; visto[k] = cru(docs[k]); } }
      }
      setAnt = setJ();
      if (mudou) { sujo = true; salvaJa(depois); if (!first) dispatchEvent(new Event('corpus-sync')); }
    }
    S.mode = 'conta';
    scheduleSave(first ? 300 : 800);
    S.sync = true;
  } catch (e) { S.sync = false; if (first) console.warn('Falha ao ler a conta', e); }
  pulling = false; emit(); return mudou;
}
export const syncNow = () => pull();
function withTimeout(p, ms) { return Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]); }

// vale o prazo mais curto pedido; progresso grande é enviado em intervalos maiores (cada envio são centenas de KB)
const prazo = () => (lastSent.srs || '').length + (lastSent.estado || '').length > 60000 ? 15000 : 1800;
function scheduleSave(ms = prazo()) { if (!refs) return; const em = Date.now() + ms; if (saveT && saveEm <= em) return; clearTimeout(saveT); saveEm = em; saveT = setTimeout(flush, ms); }
async function flush() {
  saveT = 0;
  if (!refs) return;
  if (saving) { again = true; return; }
  saving = true;
  try {
    for (const [k, v] of Object.entries(parts())) {
      const js = JSON.stringify(v);
      if (lastSent[k] === js) continue;
      const z = js.length > (S.cloud ? 700000 : 180000) ? await aperta(js) : null;
      await refs[k].set(z ? { z, json: '', updatedAt: S.st.updatedAt } : { json: js, updatedAt: S.st.updatedAt });
      lastSent[k] = js; visto[k] = z || js;
    }
    S.mode = 'conta';
  } catch (e) { console.warn('Falha ao salvar no banco', e); S.mode = 'local'; }
  saving = false; if (again) { again = false; scheduleSave(600); }
}

// as preferências têm carimbo próprio: só contam como novas quando mudam de verdade (o relógio de estudo de outro aparelho não as desfaz)
let setAnt = null; const setJ = () => JSON.stringify(S.st.settings);
export function save() { if (setAnt !== null && setJ() !== setAnt) S.st.settingsAt = Date.now(); setAnt = setJ(); S.st.updatedAt = Date.now(); writeLocal(); scheduleSave(); emit(); }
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
