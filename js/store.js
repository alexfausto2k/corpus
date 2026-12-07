// Estado do estudante: progresso, repetição espaçada, histórico e metas.
// Persistência: navegador (sempre) + banco do artifact por usuário (quando a conta está disponível).
import { todayKey, uid } from './core.js';

const KEY = 'corpus-v1';
const blank = () => ({
  v: 1, updatedAt: 0, created: Date.now(), name: '',
  settings: { theme: 'auto', newPerDay: 20, side: 'open' },
  goals: { min: 300, cards: 150, quiz: 3 },
  srs: {}, log: [], days: {}, last: null, theory: {}, mastery: {},
  custom: { cards: [], decks: [] }, quizzes: [], challenges: [], labRuns: []
});

export const S = { st: blank(), db: null, user: null, uid: null, mode: 'local', canEdit: false, listeners: new Set(), dirty: false, me: null };

function readLocal() { try { const t = localStorage.getItem(KEY); return t ? JSON.parse(t) : null; } catch { return null; } }
function writeLocal() { try { localStorage.setItem(KEY, JSON.stringify(S.st)); } catch { } }
function fix(st) { const b = blank(); for (const k in b) if (st[k] === undefined) st[k] = b[k]; for (const k in b.settings) if (st.settings[k] === undefined) st.settings[k] = b.settings[k]; for (const k in b.goals) if (st.goals[k] === undefined) st.goals[k] = b.goals[k]; return st; }

export function initLocal() { const l = readLocal(); if (l) S.st = fix(l); }

let refs = null, saveT = null, saving = false, again = false;
const lastSent = {};
// O estado é dividido em três documentos (limite de 256 KiB por documento).
const parts = () => { const { srs, log, quizzes, ...rest } = S.st; return { estado: rest, srs: { srs }, log: { log: log.slice(0, 900) }, quiz: { quizzes } }; };
export async function connect() {
  if (!window.claude || !window.claude.use) { emit(); return; }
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
    const [a, b, c, d] = await Promise.all(['estado', 'srs', 'log', 'quiz'].map(k => withTimeout(refs[k].get(), 10000)));
    const rd = s => (s && s.exists && s.data() && s.data().json) ? JSON.parse(s.data().json) : null;
    const ra = rd(a), rb = rd(b), rc = rd(c), rq = rd(d);
    if (ra && (ra.updatedAt || 0) > (S.st.updatedAt || 0)) {
      S.st = fix({ ...ra, srs: (rb && rb.srs) || {}, log: (rc && rc.log) || [], quizzes: (rq && rq.quizzes) || [] }); writeLocal();
      for (const [k, v] of Object.entries(parts())) lastSent[k] = JSON.stringify(v);
    } else if (S.st.updatedAt) scheduleSave(300);
    S.mode = 'conta';
  } catch (e) { console.warn('Banco indisponível, usando o navegador', e); S.mode = 'local'; }
  emit();
}
function withTimeout(p, ms) { return Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]); }

function scheduleSave(ms = 1800) { clearTimeout(saveT); saveT = setTimeout(flush, ms); }
async function flush() {
  if (!refs) return;
  if (saving) { again = true; return; }
  saving = true;
  try {
    for (const [k, v] of Object.entries(parts())) {
      const js = JSON.stringify(v);
      if (lastSent[k] === js) continue;
      await refs[k].set({ json: js, updatedAt: S.st.updatedAt });
      lastSent[k] = js;
    }
    S.mode = 'conta';
  } catch (e) { console.warn('Falha ao salvar no banco', e); S.mode = 'local'; }
  saving = false; if (again) { again = false; scheduleSave(600); }
}

export function save() { S.st.updatedAt = Date.now(); writeLocal(); scheduleSave(); emit(); }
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
let lastAct = Date.now();
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, () => lastAct = Date.now(), { passive: true }));
setInterval(() => {
  if (document.visibilityState !== 'visible' || Date.now() - lastAct > 120000) return;
  const k = todayKey(); S.st.days[k] = (S.st.days[k] || 0) + 15;
  S.st.updatedAt = Date.now(); writeLocal(); scheduleSave(8000);
}, 15000);

export function totalTime() { return Object.values(S.st.days).reduce((a, b) => a + b, 0); }
export function streak() {
  let n = 0; const d = new Date();
  const active = k => (S.st.days[k] || 0) >= 60 || S.st.log.some(l => todayKey(new Date(l.t)) === k);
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
