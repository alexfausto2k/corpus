"""Gera sw.js (app instalável e offline) com a lista de todos os arquivos do site e seus hashes.
Rode da raiz do repositório depois de qualquer mudança:  python3 oficina/construir_pwa.py
"""
import hashlib, os, json
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORA = {'.git', 'oficina', '.github'}
IGNORA = {'sw.js', 'README.md', 'CLAUDE.md', '.nojekyll', 'CORRECOES.md', 'data/lab_atlas.json', 'data/cards_atlas.json'}  # os dois json e img/aulas: imagens de atlas, só no artifact privado
files = {}
for d, ds, fs in os.walk(RAIZ):
    ds[:] = sorted(x for x in ds if x not in FORA and not x.startswith('.'))
    for f in sorted(fs):
        rel = os.path.relpath(os.path.join(d, f), RAIZ)
        if rel in IGNORA or f.startswith('.') or rel.startswith('img/aulas/') or '__pycache__' in rel: continue
        files[rel] = hashlib.sha1(open(os.path.join(d, f), 'rb').read()).hexdigest()[:10]
files = {'./': files['index.html'], **files}
cache = 'corpus-' + hashlib.sha1(json.dumps(files, sort_keys=True).encode()).hexdigest()[:10]
sw = f'''// Corpus · Anatomia: funciona sem internet depois da primeira abertura.
// Gerado por oficina/construir_pwa.py: não edite à mão.
const CACHE = "{cache}";
const FILES = {json.dumps(files, indent=0, ensure_ascii=False)};
const tell = m => self.clients.matchAll({{ includeUncontrolled: true }}).then(cs => cs.forEach(c => c.postMessage(m)));
self.addEventListener('install', e => e.waitUntil((async () => {{
  const c = await caches.open(CACHE); const old = await caches.keys(); const urls = Object.keys(FILES); let n = 0;
  for (const u of urls) {{
    let hit = null;
    for (const k of old) {{ if (k === CACHE) continue; const r = await (await caches.open(k)).match(u + '#' + FILES[u]); if (r) {{ hit = r; break; }} }}
    if (hit) await c.put(u + '#' + FILES[u], hit); else {{ const r = await fetch(u + '?v=' + FILES[u], {{ cache: 'no-cache' }}); if (!r.ok) throw new Error(u); await c.put(u + '#' + FILES[u], r); }}
    if (++n % 10 === 0) tell({{ t: 'progresso', p: Math.round(100 * n / urls.length) }});
  }}
  await self.skipWaiting();
}})()));
self.addEventListener('activate', e => e.waitUntil((async () => {{
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim(); tell({{ t: 'pronto' }});
}})()));
self.addEventListener('fetch', e => {{
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const base = new URL('./', self.registration.scope).pathname;
  let rel = decodeURIComponent(u.pathname.slice(base.length)) || './';
  if (e.request.mode === 'navigate') rel = './';
  if (!(rel in FILES)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(rel + '#' + FILES[rel])).then(r => r || fetch(e.request)));
}});
'''
open(os.path.join(RAIZ, 'sw.js'), 'w').write(sw)
print(len(files) - 1, 'arquivos ·', cache)
