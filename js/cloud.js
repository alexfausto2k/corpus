// Login com Google (Firebase) para o site fora do Claude: o progresso vai para users/{uid}/estado/{parte} no Firestore
// e é mesclado com o do aparelho pela mesma lógica da conta Claude (js/merge.js via store.js).
import { firebaseConfig } from './firebase-config.js';
const V = '10.12.2', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
let fb = null, abre = null, ouvindo = null;
export const cloudOn = () => !!firebaseConfig && !(window.claude && window.claude.use);
async function sdk() {
  if (fb) return fb; return abre ||= baixa().catch(e => { abre = null; throw e; });
}
async function baixa() {
  const [app, auth, fs] = await Promise.all([import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')]);
  const a = app.initializeApp(firebaseConfig);
  fb = { auth: auth.getAuth(a), A: auth, db: fs.getFirestore(a), F: fs };
  return fb;
}
// refs com a mesma forma que o banco do Claude usa em store.js: get() → {exists, data()}, set(obj)
function refsFor(uid) {
  const { db, F } = fb, mk = k => { const r = F.doc(db, 'users', uid, 'estado', k); return { get: async () => { const s = await F.getDoc(r); return { exists: s.exists(), data: () => s.data() }; }, set: o => F.setDoc(r, o) }; };
  return { estado: mk('estado'), srs: mk('srs'), log: mk('log'), quiz: mk('quiz'), avulso: mk };
}
// chama onUser(user|null, refs|null) sempre que o login muda
export async function watch(onUser) { ouvindo = onUser; }
// O login (uns 150 KB de fora do site) só é baixado depois que a tela abriu; quem nunca entrou espera mais, e com economia de dados só ao tocar em "Entrar".
let ligado = null;
export const preparaLogin = () => ligado ||= liga().then(ok => { if (!ok) ligado = null; });
async function liga() {
  if (!cloudOn() || !ouvindo) return false; const onUser = ouvindo;
  try { const { auth, A } = await sdk(); try { await A.getRedirectResult(auth); } catch { } A.onAuthStateChanged(auth, u => onUser(u ? { uid: u.uid, name: u.displayName || '', email: u.email || '' } : null, u ? refsFor(u.uid) : null)); return true; }
  catch (e) { console.warn('Login indisponível (sem internet?)', e); return false; }
}
export async function signIn() {
  await preparaLogin(); const { auth, A } = await sdk(); const p = new A.GoogleAuthProvider();
  try { await A.signInWithPopup(auth, p); } catch (e) {
    if (/closed-by-user|cancelled/.test(e.code || '')) return; // o estudante fechou a janela
    if (/popup|not-supported/i.test(e.code || '')) { try { localStorage.setItem('corpus-conta', '1'); localStorage.setItem('corpus-juntado', ''); } catch { } await A.signInWithRedirect(auth, p); } else throw e; }
}
export async function signOut() { const { auth, A } = await sdk(); await A.signOut(auth); }
