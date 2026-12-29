"""Dois aparelhos com a mesma conta (login do Google simulado): conflito, rede que cai, conta nova, apagar, excluir.
Parte 2: um aparelho ainda na versão antiga, abas, foto recusada, desfazer, banco do Claude. Uso: sinc.py [raiz] [porta] [1|2|número do caso]"""
import subprocess, time, json, sys, os, atexit, re
from playwright.sync_api import sync_playwright
R = sys.argv[1] if len(sys.argv) > 1 else os.path.abspath(os.path.dirname(__file__) + '/../..'); P = sys.argv[2] if len(sys.argv) > 2 else '9445'
SO = sys.argv[3] if len(sys.argv) > 3 else ''; ANTIGA = 'e532209' # a versão que estava no ar antes desta rodada
s = subprocess.Popen(['python3', '-m', 'http.server', P], cwd=R, stdout=-3, stderr=-3); atexit.register(s.terminate); time.sleep(1); assert s.poll() is None, 'porta ocupada'
DB = {}; MODO = {'fora': False, 'lento': False, 'falha': None, 'nega': None, 'negaL': None, 'falhaL': None, 'pendura': None}; ESC = []
APP = "export const initializeApp=()=>({})"
AUTH = """let cb=[];const u=()=>{const i=localStorage.getItem('t-uid');return i?{uid:i,displayName:'Aluno',email:i+'@x'}:null};const av=()=>cb.forEach(f=>f(u()));
export const getAuth=()=>({});export const getRedirectResult=async()=>null;export const onAuthStateChanged=(a,f)=>{cb.push(f);setTimeout(()=>f(u()),50)};export class GoogleAuthProvider{};
export const signInWithPopup=async()=>{localStorage.setItem('t-uid',window.__quem||'u1');av()};export const signInWithRedirect=signInWithPopup;export const signOut=async()=>{localStorage.removeItem('t-uid');av()}"""
FS = """export const getFirestore=()=>({});export const doc=(d,...p)=>p.join('/');
export const getDoc=async k=>{const r=await window.__get(k);if(r==='!')throw new Error('client is offline');if(r==='#')throw Object.assign(new Error('Missing or insufficient permissions.'),{code:'permission-denied'});return{exists:()=>r!=null,data:()=>r?JSON.parse(r):undefined}};
export const setDoc=async(k,o)=>{const r=await window.__set(k,JSON.stringify(o));if(r==='!')throw new Error('falhou '+k);if(r==='#')throw Object.assign(new Error('Missing or insufficient permissions.'),{code:'permission-denied'});if(r==='~')await new Promise(()=>{})}"""
def get(k):
    if MODO['lento']: time.sleep(11)
    if MODO['negaL'] and re.search(MODO['negaL'], k): return '#'
    return '!' if MODO['fora'] or (MODO['falhaL'] and re.search(MODO['falhaL'], k)) else DB.get(k)
def poe(k, v):
    if MODO['fora'] or (MODO['falha'] and k.endswith(MODO['falha'])): return '!'
    if MODO['nega'] and re.search(MODO['nega'], k): return '#'
    if MODO['pendura'] and k.endswith(MODO['pendura']): return '~'
    if len(v.encode()) > 1048576: return '!'
    DB[k] = v; ESC.append(k)
def doc(k, u='u1'):
    import gzip, base64
    d = json.loads(DB.get(f'users/{u}/estado/{k}', '{"json":""}')); t = gzip.decompress(base64.b64decode(d['z'])).decode() if d.get('z') else d['json']; return json.loads(t) if t else {}
cards = lambda u='u1': sorted(doc('srs', u).get('srs', {}))
git = {}; COMMIT = [ANTIGA]
def antigo(r):
    f = r.request.url.split(f':{P}/')[1].split('?')[0]
    k = (COMMIT[0], f)
    if k not in git: git[k] = subprocess.run(['git', 'show', f'{COMMIT[0]}:{f}'], cwd=R, capture_output=True).stdout
    r.fulfill(body=git[k], content_type='text/javascript' if f.endswith('.js') else 'text/css' if f.endswith('.css') else 'text/html')
ruim = 0
def ok(c, t, x=''):
    global ruim; ruim += not c; print('ok     ' if c else 'FALHOU ', t, '' if c else x, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    def ap(uid=None, st=None, velho=False, antes=None, rota='#configuracoes'):
        c = b.new_context(service_workers='block', viewport={'width': 390, 'height': 844}); g = c.new_page(); g.on('pageerror', lambda e: print('ERRO', e))
        c.expose_function('__get', get); c.expose_function('__set', poe)
        for n, t in (('app', APP), ('auth', AUTH), ('firestore', FS)): c.route(f'**/firebase-{n}.js', lambda r, *, t=t: r.fulfill(body=t, content_type='text/javascript', headers={'access-control-allow-origin': '*'}))
        c.route('**/img/cadaver/bl/**', lambda r: r.abort())
        COMMIT[0] = velho if isinstance(velho, str) else ANTIGA # velho: True ou um commit
        if velho: c.route(re.compile(r'/(js/.*\.js|css/app\.css|index\.html)(\?.*)?$'), antigo)
        if antes: c.add_init_script(antes)
        g.goto(f'http://localhost:{P}/manifest.json'); g.evaluate("([u,s])=>{if(u){localStorage['t-uid']=u;localStorage['corpus-conta']='1'}if(s)localStorage['corpus-v1']=JSON.stringify(s)}", [uid, st]); g.goto(f'http://localhost:{P}/index.html{rota}'); g.wait_for_timeout(3500); return g
    J = "async f=>{const s=await import('/js/store.js');return await (new Function('s','return('+f+')(s)'))(s)}"
    ev = lambda g, f: g.evaluate(J, f)
    est = lambda g, i, dt=0: ev(g, "s=>{s.S.st.srs['%s']={s:'rev',st:2,i:3,e:2.5,r:(s.S.st.srs['%s']||{r:0}).r+1,l:0,d:Date.now(),last:Date.now()+%d};s.save()}" % (i, i, dt))
    ids = lambda g: ev(g, "s=>Object.keys(s.S.st.srs).sort()"); sinc = lambda g: (ev(g, "s=>s.syncNow()"), g.wait_for_timeout(1500))
    entra = lambda g, u='u1': (g.evaluate("async u=>{window.__quem=u;const m=await import('/js/cloud.js');await m.signIn()}", u), g.wait_for_timeout(2500))
    def zera(): [x.close() for x in list(b.contexts)]; DB.clear(); MODO.update(fora=False, lento=False, **{k: None for k in ('falha', 'nega', 'negaL', 'falhaL', 'pendura')}); ESC.clear()
    B0 = lambda **k: {'v': 1, 'updatedAt': 1, 'srs': {}, 'log': [], **k}
    if SO in ('', '1'):
        # 1. os dois respondem ao mesmo tempo
        A, C = ap('u1'), ap('u1'); est(A, 'a1'); est(C, 'c1'); A.wait_for_timeout(5000)
        ok(cards() == ['a1', 'c1'], 'gravação cruzada: a conta fica com os dois', cards()); sinc(A); sinc(C); ok(ids(A) == ids(C) == ['a1', 'c1'], 'os dois aparelhos ficam iguais', (ids(A), ids(C)))
        # 2. excluir cartão próprio num aparelho
        ev(A, "s=>{s.S.st.custom.cards.push({id:'u:x1',f:'<img src=x onerror=window.__xss=1>',b:'v',name:'n',k:'n'});s.save()}"); A.wait_for_timeout(2500); sinc(C); n = ev(C, "s=>s.S.st.custom.cards.length")
        ev(A, "s=>{s.S.st.custom.cards=[];s.save()}"); sinc(A); A.wait_for_timeout(2500); sinc(C); ok(n == 1 and ev(C, "s=>s.S.st.custom.cards.length") == 0 and ev(A, "s=>s.S.st.custom.cards.length") == 0, 'cartão excluído some nos dois')
        # 3. a rede cai no meio do envio
        MODO['falha'] = '/srs'; est(A, 'a2'); A.wait_for_timeout(3000); ok(ev(A, "s=>s.S.mode") == 'local', 'envio pela metade é avisado'); MODO['falha'] = None; sinc(A); sinc(A); sinc(A); A.wait_for_timeout(1500); ok('a2' in cards(), 'envio pela metade é refeito', cards())
        A.context.close(); C.context.close()
        # 4. aparelho novo, a leitura da conta falha e o aluno já responde: a conta não pode ser apagada
        antes = cards(); MODO['fora'] = True; D = ap('u1'); MODO['fora'] = False; est(D, 'd1'); D.wait_for_timeout(4000); ok(set(antes) <= set(cards()) and 'd1' in cards(), 'aparelho novo com leitura que falhou não apaga a conta', cards()); D.context.close()
        # 5. apagou na conta; outro aparelho com progresso feito sem entrar
        E = ap('u1'); ev(E, "s=>s.resetAll()"); E.wait_for_timeout(2500); ok(cards() == [], 'apagar limpa a conta'); F = ap(None, B0(srs={'f1': {'s': 'rev', 'i': 2, 'r': 2, 'd': 1, 'last': int(time.time() * 1000) - 864000000}})); entra(F); ok(ids(F) == ['f1'], 'entrar na conta mantém o que já estudou neste aparelho', ids(F)); F.wait_for_timeout(2500); sinc(E); ok(ids(E) == ['f1'], 'e chega ao outro', ids(E))
        # 6. apagar com a conta fechada não apaga a conta ao entrar de novo
        F.evaluate("import('/js/cloud.js').then(m=>m.signOut())"); F.wait_for_timeout(500); ok(ids(F) == ['f1'], 'sair mantém o progresso'); ev(F, "s=>s.resetAll()"); est(F, 'f2'); entra(F); F.wait_for_timeout(2500); ok(ids(F) == ['f1', 'f2'] == cards(), 'apagar sem conta e entrar de novo não apaga a conta', (ids(F), cards()))
        # 7. apagar num aparelho ligado apaga no outro ligado
        ev(E, "s=>s.resetAll()"); E.wait_for_timeout(2500); sinc(F); ok(ids(F) == [], 'apagar vale para os aparelhos da conta', ids(F))
        # 8. relógio um ano adiantado
        est(E, 'r', 365 * 864 * 10**5); E.wait_for_timeout(2500); sinc(F); est(F, 'r'); F.wait_for_timeout(2500); sinc(E); ok(ev(E, "s=>s.S.st.srs.r.r") == 2, 'relógio adiantado: a resposta nova vale nos dois')
        # 9. dois aparelhos parados não ficam regravando a conta um por cima do outro
        for _ in range(3): sinc(E); E.wait_for_timeout(1000); sinc(F); F.wait_for_timeout(1000)
        ESC.clear()
        for _ in range(4): sinc(E); E.wait_for_timeout(1000); sinc(F); F.wait_for_timeout(1000)
        ok(not ESC, 'aparelhos parados não regravam', ESC)
        # 10. cartões próprios com foto: passam do tamanho de um documento e mesmo assim chegam ao outro aparelho
        ev(E, "s=>{for(let i=0;i<20;i++)s.S.st.custom.cards.push({id:'u:'+(Date.now()+i).toString(36)+'abcd'+i,f:'f'+i,b:'v',name:'n',k:'n',img:'data:image/jpeg;base64,'+Array.from({length:70000},()=>'ABCDEFGHIJKLMNOPabcdefghijklmnop0123456789'[Math.random()*42|0]).join('')});s.S.st.theory.x={p:50,t:Date.now()};s.save()}"); E.wait_for_timeout(9000); sinc(F)
        H = "s=>s.S.st.custom.cards.map(c=>c.img.length+c.img.slice(0,5)+c.img.slice(-9)).sort().join()"; ok(ev(E, H) == ev(F, H) and '70023data:' in ev(F, H) and ev(F, "s=>!!s.S.st.theory.x"), 'cartões com foto chegam ao outro aparelho', ev(F, H)[:200])
        ev(F, "s=>{s.S.st.custom.cards=s.S.st.custom.cards.slice(1);s.save()}"); F.wait_for_timeout(17000); sinc(E); E.wait_for_timeout(3000); vaz = [k for k, v in DB.items() if 'foto-' in k and json.loads(v)['json'] == '']; ok(ev(E, "s=>s.S.st.custom.cards.length") == 19 and len(vaz) == 1, 'foto de cartão excluído sai da conta', (vaz, [ev(g, "s=>[s.S.st.custom.cards.length,s.S.mode,s.S.sync,JSON.stringify(s.S.st.custom.fora)]") for g in (E, F)]))
        # conta esvaziada com o app aberto: o progresso deste aparelho volta para ela, sem ficar relendo para sempre
        DB.clear(); ev(E, "s=>{s.S.st.theory.y={p:20,t:Date.now()};s.save()}"); [E.wait_for_timeout(2000) for _ in range(20) if not DB]; E.wait_for_timeout(1500); ok('users/u1/estado/estado' in DB and 'theory' in DB['users/u1/estado/estado'], 'conta esvaziada recebe o progresso de novo', list(DB))
        # 11. armazenamento cheio
        G = ap(None); G.evaluate("()=>{const p=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='corpus-v1')throw new DOMException('x','QuotaExceededError');return p.call(this,k,v)}}"); est(G, 'g'); G.wait_for_timeout(1500); ok('não está guardando' in G.inner_text('#toast'), 'navegador cheio é avisado', G.inner_text('#toast'))
    exec(open(os.path.dirname(os.path.abspath(__file__)) + '/sinc2.py').read())
    b.close()
print('com falhas' if ruim else 'tudo certo'); sys.exit(bool(ruim))
