"""Gera sw.js (app instalável e offline) com a lista dos arquivos do site e seus hashes, e data/inicio.json (o pouco de
modules.json que o Início usa). Rode da raiz do repositório depois de qualquer mudança:  python3 oficina/construir_pwa.py

Como o sw.js trata os arquivos (campo n de cada um):
  0 essencial: página, código, dados, fontes e ícones. Baixados na instalação; sem eles a versão nova não entra.
  1 leitura: resumos, figuras dos resumos e peças do Início. Guardados aos poucos quando o app está ocioso.
  2 pesado: malhas do Atlas, fotos e PDFs. Guardados ao abrir; aos poucos no Wi-Fi/computador ou quando o estudante pede (menu da conta).
img/cadaver/** não entra na lista (2.400 arquivos): é guardado ao abrir, com a versão da pasta.
Os arquivos ficam num cache só, com a chave "caminho?v=hash": o que não mudou nunca é baixado de novo. (Chave com "#hash" não serve: o cache ignora o fragmento.)
"""
import hashlib, os, json, re, subprocess
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORA = {'.git', 'oficina', '.github', 'shots'}
IGNORA = {'sw.js', 'firestore.rules', 'data/lab_atlas.json', 'data/cards_atlas.json'}  # os dois json e img/aulas: imagens de atlas, só no artifact privado
sha = lambda b: hashlib.sha1(b).hexdigest()[:10]
ler = lambda r: open(os.path.join(RAIZ, r), 'rb').read()

# contagens do Guia (js/guia_dados.js): saem do banco de cartões, das fotos e das questões
subprocess.run(['node', os.path.join(RAIZ, 'oficina/guia_dados.mjs')], check=True, stdout=subprocess.DEVNULL)
mods = json.loads(ler('data/modules.json'))['mods']
novo = json.dumps({'mods': [{k: m[k] for k in ('id', 't', 'min', 'cat') if k in m} for m in mods]}, ensure_ascii=False, separators=(',', ':')).encode()
alvo = os.path.join(RAIZ, 'data/inicio.json')
if not os.path.exists(alvo) or ler('data/inicio.json') != novo: open(alvo, 'wb').write(novo)

def nivel(r):
    if r.startswith(('data/teoria/', 'data/gu/', 'img/teoria/', 'img/gu/', 'img/fig/', 'img/tronco/', 'atlas/vitrine')) and not r.endswith('.css'): return 1
    if r.startswith('atlas/') and r.endswith('.txt') or r.startswith(('img/', 'docs/')): return 2
    return 0
files, pastas = {}, {}
for d, ds, fs in os.walk(RAIZ):
    ds[:] = sorted(x for x in ds if x not in FORA and not x.startswith('.') and x != '__pycache__')
    for f in sorted(fs):
        rel = os.path.relpath(os.path.join(d, f), RAIZ)
        if rel in IGNORA or f.startswith('.') or f.endswith(('.md', 'LICENSE.txt')) or rel.startswith('img/aulas/'): continue
        b = ler(rel)
        if rel.startswith('img/cadaver/'): pastas.setdefault(os.path.dirname(rel), []).append(f + sha(b)); continue
        files[rel] = [sha(b), nivel(rel), max(1, round(len(b) / 1024))]
files = {'./': files['index.html'], **files}
pastas = {p: sha(''.join(sorted(x)).encode()) for p, x in sorted(pastas.items())}
lista = '{\n' + ',\n'.join(f'{json.dumps(k, ensure_ascii=False)}:{json.dumps(v, separators=(",", ":"))}' for k, v in files.items()) + '\n}'
sw = '''// Corpus · Anatomia: funciona sem internet depois da primeira abertura.
// Gerado por oficina/construir_pwa.py: não edite à mão.
const F = @LISTA@; // caminho: [hash, n (0 essencial, 1 leitura, 2 pesado), KB]
const PASTAS = @PASTAS@; // aba Cadáver: versão de cada pasta de imagens
const NAO_HA = ['data/lab_atlas.json', 'data/cards_atlas.json']; // só existem na versão privada
const ARQ = 'corpus-arquivos', CAD = 'corpus-cadaver', velho = k => /^corpus-([0-9a-f]{10}|cadaver-\\d+)$/.test(k);
const ESC = self.registration.scope, chave = u => u + '?v=' + F[u][0], abs = k => new URL(k, ESC).href;
// o cache é aberto uma vez por vida do service worker, e o endereço de cada arquivo é montado uma vez só
const abertos = {}, abre = n => abertos[n] ||= caches.open(n).catch(e => { delete abertos[n]; throw e; }), ENDS = new Map(), fim = u => { let x = ENDS.get(u); if (!x) ENDS.set(u, x = abs(chave(u))); return x; };
const poupa = () => !!(self.navigator.connection && self.navigator.connection.saveData);
// na primeira visita a página acabou de baixar quase tudo: aproveita o que o navegador já tem, conferindo o hash, em vez de baixar outra vez
async function doNavegador(u) {
  try {
    const r = await fetch(u, { cache: 'only-if-cached', mode: 'same-origin' }); if (r.status !== 200) return null; const b = await r.arrayBuffer(), h = new Uint8Array(await crypto.subtle.digest('SHA-1', b));
    return [...h.slice(0, 5)].map(x => x.toString(16).padStart(2, '0')).join('') === F[u][0] ? new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } }) : null;
  } catch { return null; }
}
const baixa = async (c, u, op) => { const r = await doNavegador(u) || await fetch(chave(u), op); if (r.status === 200) await c.put(chave(u), r); return r.status; };
const cheio = e => !!e && e.name === 'QuotaExceededError';
// sai da fila em grupos de n
const aosPoucos = async (l, n, f) => { l = [...l]; await Promise.all(Array.from({ length: n }, async () => { while (l.length) await f(l.shift()); })); };

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(ARQ), tem = new Set(), antigas = new Set();
  for (const r of await c.keys()) { tem.add(r.url); antigas.add(r.url.split('?')[0]); }
  let falta = Object.keys(F).filter(u => !tem.has(abs(chave(u))));
  // versões antigas do app guardavam tudo em outro cache: aproveita o que é mesmo desta versão (o endereço da resposta diz qual era)
  for (const k of (await caches.keys()).filter(k => velho(k) && !k.includes('cadaver'))) {
    const v = await caches.open(k);
    await aosPoucos(falta, 6, async u => { const r = await v.match(u, { ignoreSearch: true }); if (!r) return; if (new URL(r.url || ESC).searchParams.get('v') === F[u][0]) { await c.put(chave(u), r); tem.add(abs(chave(u))); } else antigas.add(abs(u)); });
    falta = falta.filter(u => !tem.has(abs(chave(u))));
  }
  // essencial: se a rede cair no meio, a instalação falha e, na próxima vez, continua de onde parou
  const essencial = async u => { const s = await baixa(c, u, { cache: 'no-cache' }); if (s >= 500) throw new Error(u + ' ' + s); };
  const base = falta.filter(u => F[u][1] === 0);
  // aparelho sem espaço: solta as fotos do Cadáver e o que é pesado (voltam a ser baixados ao abrir), em vez de prender o estudante na versão antiga
  try { await aosPoucos(base, 6, essencial); } catch (e) {
    if (!cheio(e)) throw e; await caches.delete(CAD); const leve = new Set(Object.keys(F).filter(u => F[u][1] === 0).map(u => abs(u)));
    for (const r of await c.keys()) if (!leve.has(r.url.split('?')[0])) await c.delete(r);
    const tem2 = new Set((await c.keys()).map(r => r.url)); await aosPoucos(base.filter(u => !tem2.has(abs(chave(u)))), 3, essencial); return;
  }
  // quem já tinha guardado um arquivo que mudou continua com ele sem internet
  if (!poupa()) await aosPoucos(falta.filter(u => F[u][1] && antigas.has(abs(u))), 3, u => baixa(c, u, { priority: 'low' }).catch(() => { }));
  // não assume sozinho: quem estuda na versão anterior termina antes (js/offline.js avisa a hora)
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  await self.clients.claim();
  for (const k of await caches.keys()) if (velho(k) && !k.includes('cadaver')) await caches.delete(k);
  const c = await caches.open(ARQ), bom = new Set(Object.keys(F).map(u => abs(chave(u))));
  for (const r of await c.keys()) if (!bom.has(r.url)) await c.delete(r);
  // aba Cadáver: some a imagem antiga só quando a nova já está guardada (sem internet, a antiga ainda serve)
  const novas = new Set((await (await caches.open(CAD)).keys()).map(r => r.url)), atual = r => { const p = decodeURIComponent(r.url.split('?')[0].slice(ESC.length)); return abs(encodeURI(p) + '?v=' + PASTAS[p.slice(0, p.lastIndexOf('/'))]); };
  for (const k of (await caches.keys()).filter(k => k.startsWith('corpus-cadaver'))) { const v = await caches.open(k); for (const r of await v.keys()) if (novas.has(atual(r)) && r.url !== atual(r)) await v.delete(r); }
})()));
let fazendo = null, faltam = null; // faltam: arquivos ainda não guardados (o cache só é listado na primeira vez; são centenas de entradas)
self.addEventListener('message', e => {
  const m = e.data || {}, porta = e.ports[0];
  if (m.t === 'assume') return self.skipWaiting();
  // guarda mais n arquivos e diz quanto falta (quem dita o ritmo é a página: só com ela aberta e ociosa)
  if (m.t === 'guarda') e.waitUntil(fazendo = Promise.resolve(fazendo).catch(() => { }).then(async () => {
    const c = await abre(ARQ); if (!faltam) { const tem = new Set((await c.keys()).map(r => r.url)); faltam = new Set(Object.keys(F).filter(u => !tem.has(fim(u)))); }
    const falta = [...faltam], fila = falta.filter(u => F[u][1] < 2 || m.tudo).sort((a, b) => F[a][1] - F[b][1]);
    const vez = []; let kb = 0; for (const u of fila) { if (vez.length >= m.n || (vez.length && kb + F[u][2] > 3000)) break; vez.push(u); kb += F[u][2]; }
    let lotou = false; const foi = new Set(); await Promise.all(vez.map(u => baixa(c, u, { priority: 'low' }).then(s => { if (s === 200) foi.add(u); }).catch(e => { if (cheio(e)) lotou = true; })));
    foi.forEach(u => faltam.delete(u)); const resta = [...faltam];
    porta.postMessage({ lotou, fez: foi.size, falta: resta.length, mb: Math.max(1, Math.round(resta.reduce((a, u) => a + F[u][2], 0) / 1024)), resta: fila.length - foi.size });
  }));
});
// pedido de um trecho (leitor de PDF, vídeo): recorta do arquivo guardado
async function trecho(r, pedido) {
  const p = /bytes=(\\d*)-(\\d*)/.exec(pedido); if (!p) return r; const b = await r.blob(), T = b.size;
  const ini = p[1] ? +p[1] : Math.max(0, T - +p[2]), fim = p[1] && p[2] ? Math.min(+p[2], T - 1) : T - 1; if (ini >= T || ini > fim) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + T } });
  return new Response(b.slice(ini, fim + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || '', 'Content-Range': `bytes ${ini}-${fim}/${T}`, 'Content-Length': String(fim - ini + 1), 'Accept-Ranges': 'bytes' } });
}
async function serve(e, nome, k, baixar) {
  const c = await abre(nome), pede = e.request.headers.get('range'), hit = await c.match(k); if (hit) return pede ? trecho(hit, pede) : hit;
  if (pede) return fetch(e.request);
  const r = await fetch(baixar); if (r.status === 200) { const copia = r.clone(); e.waitUntil(c.put(k, copia).then(() => faltam && nome === ARQ && faltam.delete(k.slice(0, k.lastIndexOf('?v=')))).catch(() => { })); return r; }
  return fetch(e.request);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(ESC)) return;
  let rel; try { rel = decodeURIComponent(u.pathname.slice(new URL(ESC).pathname.length)) || './'; } catch { return; }
  if (rel in F) return e.respondWith(serve(e, ARQ, chave(rel), chave(rel)).catch(() => fetch(e.request)));
  if (NAO_HA.includes(rel)) return e.respondWith(new Response('', { status: 404 }));
  const pasta = PASTAS[rel.slice(0, rel.lastIndexOf('/'))];
  if (pasta) e.respondWith(serve(e, CAD, rel + '?v=' + pasta, rel + '?v=' + pasta).catch(() => caches.match(rel, { ignoreSearch: true }).then(r => r || Response.error()))); // sem internet serve a versão antiga
});
'''.replace('@LISTA@', lista).replace('@PASTAS@', json.dumps(pastas, ensure_ascii=False))
open(os.path.join(RAIZ, 'sw.js'), 'w').write(sw)
kb = [sum(v[2] for k, v in files.items() if v[1] == n and k != './') / 1024 for n in range(3)]
print(len(files) - 1, 'arquivos ·', sha(sw.encode()), '· essencial %.1f MB, leitura %.1f MB, pesado %.1f MB' % tuple(kb))
