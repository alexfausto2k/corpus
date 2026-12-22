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
        if rel in IGNORA or f.startswith('.') or rel.startswith(('img/aulas/', 'img/cadaver/')) or '__pycache__' in rel: continue
        files[rel] = hashlib.sha1(open(os.path.join(d, f), 'rb').read()).hexdigest()[:10]
files = {'./': files['index.html'], **files}
cache = 'corpus-' + hashlib.sha1(json.dumps(files, sort_keys=True).encode()).hexdigest()[:10]
sw = f'''// Corpus · Anatomia: funciona sem internet depois da primeira abertura.
// Gerado por oficina/construir_pwa.py: não edite à mão.
const CACHE = "{cache}";
const EXTRA = 'corpus-cadaver-2'; // imagens da aba Cadáver: guardadas conforme o uso
const FILES = {json.dumps(files, indent=0, ensure_ascii=False)};
const tell = m => self.clients.matchAll({{ includeUncontrolled: true }}).then(cs => cs.forEach(c => c.postMessage(m)));
self.addEventListener('install', e => e.waitUntil((async () => {{
  // baixa em paralelo; um arquivo que falhar não trava a atualização (vai pela rede depois)
  const c = await caches.open(CACHE); const old = (await caches.keys()).filter(k => k !== CACHE && k !== EXTRA); const urls = Object.keys(FILES); let n = 0;
  const one = async u => {{
    try {{
      let hit = null;
      for (const k of old) {{ const r = await (await caches.open(k)).match(u + '#' + FILES[u]); if (r) {{ hit = r; break; }} }}
      if (hit) await c.put(u + '#' + FILES[u], hit); else {{ const r = await fetch(u + '?v=' + FILES[u], {{ cache: 'no-cache' }}); if (r.ok) await c.put(u + '#' + FILES[u], r); }}
    }} catch {{ }}
    if (++n % 10 === 0) tell({{ t: 'progresso', p: Math.round(100 * n / urls.length) }});
  }};
  // primeiro o essencial (página, código e dados), depois imagens e modelos 3D
  const essencial = urls.filter(u => u === './' || /\\.(html|js|css|json)$/.test(u)), resto = urls.filter(u => !essencial.includes(u));
  for (const lista of [essencial, resto]) for (let i = 0; i < lista.length; i += 6) await Promise.all(lista.slice(i, i + 6).map(one));
  await self.skipWaiting();
}})()));
self.addEventListener('activate', e => e.waitUntil((async () => {{
  for (const k of await caches.keys()) if (k !== CACHE && k !== EXTRA) await caches.delete(k);
  await self.clients.claim(); tell({{ t: 'pronto' }});
}})()));
self.addEventListener('fetch', e => {{
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const base = new URL('./', self.registration.scope).pathname;
  let rel = decodeURIComponent(u.pathname.slice(base.length)) || './';
  if (e.request.mode === 'navigate') rel = './';
  if (rel.startsWith('img/cadaver/')) {{
    e.respondWith((async () => {{ const c = await caches.open(EXTRA); const hit = await c.match(rel); const net = fetch(e.request).then(r => {{ if (r.ok) c.put(rel, r.clone()); return r; }}); if (hit) {{ net.catch(() => {{ }}); return hit; }} return net; }})());
    return;
  }}
  if (!(rel in FILES)) return;
  const key = rel + '#' + FILES[rel];
  // página, código e dados: rede primeiro (sempre a versão nova), cache se estiver sem internet
  if (rel === './' || /\\.(html|js|css|json)$/.test(rel)) {{
    e.respondWith((async () => {{
      try {{
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
        const r = await fetch(e.request, {{ cache: 'no-cache', signal: ctl.signal }}); clearTimeout(t);
        if (r.ok) return r;
      }} catch {{ }}
      const c = await (await caches.open(CACHE)).match(key); return c || fetch(e.request);
    }})());
    return;
  }}
  // imagens e modelos 3D: cache primeiro (são grandes e mudam pouco)
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(r => r || fetch(e.request)));
}});
'''
open(os.path.join(RAIZ, 'sw.js'), 'w').write(sw)
print(len(files) - 1, 'arquivos ·', cache)
