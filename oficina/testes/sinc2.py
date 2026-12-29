# Parte 2 de sinc.py (usa as funções de lá): cada caso é uma função c_<nome>. Só um: sinc.py <raiz> <porta> <nome>
fecha = lambda *G: [g.context.close() for g in G]
esp = lambda g, s: g.wait_for_timeout(int(s * 1000))
def atualiza(g): g.context.unroute(re.compile(r'/(js/.*\.js|css/app\.css|index\.html)(\?.*)?$')); g.reload(); esp(g, 3.5)
FOTOS = "s=>{for(let i=0;i<14;i++)s.S.st.custom.cards.push({id:'u:'+(Date.now()+i).toString(36)+'abcd'+i,f:'f'+i,b:'v',name:'n',k:'n',img:'data:image/jpeg;base64,'+Array.from({length:70000},()=>'ABCDEFGHIJKLMNOPabcdefghijklmnop0123456789'[Math.random()*42|0]).join('')});s.save()}"
BOAS = "s=>s.S.st.custom.cards.filter(c=>/^data:/.test(c.img||'')).length"
AG = lambda d=0: int((time.time() - d * 86400) * 1000)
rv = lambda t, r=2: {'s': 'rev', 'st': 2, 'i': 3, 'e': 2.5, 'r': r, 'l': 0, 'd': t + 864 * 10**5, 'last': t}
# responde de verdade, como a tela de cartões faz
RESP = "async s=>{const m=await import('/js/srs.js');window.__q=m.sessao([{id:'z1',k:'kz',name:'Z',cat:'fn',reg:'ms',sys:'muscular'},{id:'z2',k:'kz',name:'Z',cat:'fn',reg:'ms',sys:'muscular'}]);window.__q.nota(3);return s.S.st.srs.z1.r}"

def c_versoes():
    for ordem in ('nova antes', 'antiga antes'):
        zera(); V = ap('u1', velho=True); W = ap('u1'); L = [W, V] if ordem == 'nova antes' else [V, W]
        for n in range(2):
            for i, g in enumerate(L): est(g, f'{ordem[0]}{n}{i}'); ev(g, "s=>{s.log('card',{id:'%s',name:'Seta → e “aspas” %s'});s.master('k%s',true,{name:'x'})}" % (f'l{n}{i}', n, f'{n}{i}'))
            esp(W, 4); [sinc(g) for g in L * 2]
        esp(W, 3); [sinc(g) for g in L * 2]; T = sorted(f'{ordem[0]}{n}{i}' for n in range(2) for i in range(2)); ok(ids(V) == ids(W) == cards() == T, f'versões juntas ({ordem}): ninguém perde cartões', (ids(V), ids(W), cards()))
        ok(ev(V, "s=>s.S.st.log.length") == ev(W, "s=>s.S.st.log.length") == 4, f'versões juntas ({ordem}): histórico inteiro')
        atualiza(V); ok(ids(V) == T, f'({ordem}) a antiga se atualiza e continua inteira', ids(V)); fecha(V, W)

def c_versoes_apagar():
    zera(); V = ap('u1', velho=True); W = ap('u1'); est(V, 'a'); esp(V, 4); sinc(W); ev(W, "s=>s.resetAll()"); esp(W, 3); sinc(V); est(V, 'b'); esp(V, 4); sinc(W); ok(ids(V) == ids(W) == ['b'] == cards(), 'apagar no novo vale na versão antiga', (ids(V), ids(W), cards()))
    ev(V, "s=>s.resetAll()"); est(W, 'c'); esp(W, 5); sinc(V); sinc(W); sinc(V); ok(ids(W) == ['c'] and 'b' not in cards(), 'apagar na versão antiga vale no novo, sem levar o que ele estudou depois', (ids(V), ids(W), cards()))
    ev(W, RESP); esp(W, 4); sinc(V); ok('z1' in ids(V), 'a antiga recebeu a resposta'); W.evaluate("()=>window.__q.desfaz()"); esp(W, 4); est(V, 'd'); esp(V, 4); sinc(V); sinc(W); esp(W, 3); ok(ids(W) == ['c', 'd'], 'desfeita no novo não volta pela versão antiga', ids(W))
    atualiza(V); sinc(V); sinc(W); sinc(V); ok(ids(V) == ids(W) == cards() == ['c', 'd'], 'e some da antiga quando ela se atualiza', (ids(V), ids(W), cards())); fecha(V, W)

def c_versoes_fotos():
    zera(); V = ap('u1', velho=True); W = ap('u1'); ev(W, FOTOS); esp(W, 7); sinc(V); est(V, 'v1'); esp(V, 4); sinc(V); sinc(W); est(W, 'w1'); esp(W, 17); sinc(W); sinc(V); sinc(W)
    ok(ev(W, BOAS) == 14, 'fotos: a versão antiga não estraga as do aparelho que as criou', ev(W, BOAS)); ok(set(ids(W)) == {'v1', 'w1'}, 'fotos e cartões nas duas versões', ids(W))
    atualiza(V); sinc(V); ok(ev(V, BOAS) == 14, 'fotos: chegam ao aparelho antigo quando ele se atualiza', ev(V, BOAS)); fecha(V)
    # excluído no novo com o antigo ainda aberto
    V = ap('u1', velho=True); ev(W, "s=>{s.S.st.custom.cards=s.S.st.custom.cards.slice(1);s.save()}"); esp(W, 17); sinc(V); est(V, 'v2'); esp(V, 17); sinc(V); sinc(W); esp(W, 3); ok(ev(W, "s=>s.S.st.custom.cards.length") == 13 and ev(W, BOAS) == 13, 'excluído no novo não volta pela versão antiga', ev(W, "s=>s.S.st.custom.cards.length"))
    atualiza(V); sinc(V); sinc(W); sinc(V); ok(ev(V, "s=>s.S.st.custom.cards.length") == 13 == ev(V, BOAS), 'e some do antigo quando ele se atualiza', (ev(V, "s=>s.S.st.custom.cards.length"), ev(V, BOAS))); fecha(V, W)

def c_atualiza_no_meio():
    zera(); g = ap(None, velho=True); est(g, 'a'); ev(g, "s=>{s.S.st.name='João → ✓';s.S.st.custom.cards.push({id:'u:q',f:'é → “x” \\\\u2192 🫀',b:'b',k:'k',name:'n'});s.save()}"); est(g, 'b'); atualiza(g)
    ok(ids(g) == ['a', 'b'] and ev(g, "s=>s.S.st.name+s.S.st.custom.cards[0].f") == 'João → ✓é → “x” \\u2192 🫀', 'atualização no meio do estudo não perde a última resposta', ids(g))
    est(g, 'c'); g.reload(); esp(g, 2.5); ok(ids(g) == ['a', 'b', 'c'] and ev(g, "s=>s.S.st.name+s.S.st.custom.cards[0].f") == 'João → ✓é → “x” \\u2192 🫀', 'fechar logo depois de responder não perde nada; setas e emoji voltam iguais'); ok(g.evaluate("()=>!/[^\\x00-\\xff]/.test(localStorage['corpus-v1'])"), 'gravado em Latin-1')
    g.context.route(re.compile(r'/(js/.*\.js|css/app\.css|index\.html)(\?.*)?$'), antigo); g.reload(); esp(g, 3); ok(ids(g) == ['a', 'b', 'c'] and ev(g, "s=>s.S.st.custom.cards[0].f") == 'é → “x” \\u2192 🫀', 'a versão antiga lê o que a nova gravou', ids(g)); fecha(g)

def c_antigo_local():
    for n, st in (('só cartões e dias', {'v': 1, 'srs': {'a': rv(AG(200))}, 'log': [{'t': AG(200), 'k': 'card', 'id': 'a'}], 'days': {'2026-06-01': 600}}), ('sem listas', {'v': 1, 'updatedAt': 5, 'srs': {'a': rv(AG(200))}, 'settings': {'cor': 'verde'}, 'custom': {}, 'theory': None, 'mastery': {}, 'log': None})):
        zera(); g = ap(None, st, rota='#inicio'); ok(ids(g) == ['a'], f'progresso de versão velha ({n}) abre', ids(g)); est(g, 'b'); esp(g, 1); entra(g); esp(g, 3); ok(cards() == ['a', 'b'], f'e entra na conta ({n})', cards()); h = ap('u1'); ok(ids(h) == ['a', 'b'] and (n != 'só cartões e dias' or ev(h, "s=>s.S.st.days['2026-06-01']") == 600), f'e chega ao aparelho novo ({n})', ids(h)); fecha(g, h)

def c_abas():
    # a gravação de uma aba cruza com a da outra
    zera(); g = ap(None); h = g.context.new_page(); h.goto(f'http://localhost:{P}/index.html#configuracoes'); esp(h, 2.5); est(g, 'a'); est(h, 'b'); esp(g, 1.5); ok(ids(g) == ids(h) == ['a', 'b'], 'duas abas: as duas veem tudo', (ids(g), ids(h))); g.close(); h.close()
    g = ap(None, antes="try{if(sessionStorage.surda)addEventListener('storage',e=>e.stopImmediatePropagation(),true)}catch{}"); c = g.context; h = c.new_page(); h.goto(f'http://localhost:{P}/manifest.json'); h.evaluate("()=>{sessionStorage.surda=1}"); h.goto(f'http://localhost:{P}/index.html#configuracoes'); esp(h, 2.5)
    est(g, 'a'); esp(g, 1.5); est(h, 'b'); esp(h, 1.5); g.goto('about:blank'); g.close(); h.reload(); esp(h, 2.5); ok(ids(h) == ['a', 'b'], 'aba congelada que volta não grava por cima da outra', ids(h)); fecha(h)
    g = ap(None); h = g.context.new_page(); h.goto(f'http://localhost:{P}/index.html#configuracoes'); esp(h, 2.5)
    ev(g, "s=>{s.S.st.srs.a={s:'rev',i:1,r:1,last:Date.now(),d:1};s.save();s.salvaJa()}"); ev(h, "s=>{s.S.st.srs.b={s:'rev',i:1,r:1,last:Date.now(),d:1};s.save();s.salvaJa()}"); h.close(run_before_unload=False); g.goto('about:blank'); g.goto(f'http://localhost:{P}/index.html#configuracoes'); esp(g, 2.5); ok(ids(g) == ['a', 'b'], 'duas abas gravam juntas e fecham', ids(g)); fecha(g)
    # duas abas e a conta, com desfazer numa delas
    zera(); g = ap('u1'); h = g.context.new_page(); h.goto(f'http://localhost:{P}/index.html#configuracoes'); esp(h, 3); ev(g, RESP); esp(g, 4); ok(ids(h) == ['z1'], 'a outra aba recebe a resposta'); g.evaluate("()=>window.__q.desfaz()"); esp(g, 4); est(h, 'y'); esp(h, 5); sinc(g); ok(ids(g) == ids(h) == ['y'] == cards(), 'desfeita numa aba não volta pela outra', (ids(g), ids(h), cards())); fecha(g)

def c_desfazer():
    zera(); A = ap('u1'); C = ap('u1'); ok(ev(A, RESP) == 1, 'respondeu'); esp(A, 4); sinc(C); ok(ids(C) == ['z1'] == cards(), 'a resposta chegou à conta e ao outro aparelho', (ids(C), cards()))
    A.evaluate("()=>window.__q.desfaz()"); est(C, 'c'); esp(C, 5); sinc(A); esp(A, 4); sinc(C); sinc(A); ok(ids(A) == ids(C) == ['c'] == cards(), 'desfazer resposta já sincronizada vale na conta e no outro aparelho', (ids(A), ids(C), cards())); ok(not any(l.get('id') == 'z1' for l in doc('log')['log']) and 'kz' not in doc('estado')['mastery'], 'e sai do histórico e do domínio')
    ev(A, RESP); A.wait_for_timeout(5000); A.evaluate("()=>window.__q.desfaz()"); A.reload(); esp(A, 4); ok('z1' not in ids(A), 'desfazer e fechar logo: não volta ao abrir', ids(A))
    # o outro aparelho responde o mesmo cartão antes de o primeiro desfazer
    ev(A, RESP); esp(A, 4); sinc(C); est(C, 'z1'); esp(C, 4); sinc(A); A.evaluate("()=>window.__q.desfaz()"); esp(A, 4); sinc(C); sinc(A); ok(ev(A, "s=>(s.S.st.srs.z1||{}).r") == 2 == ev(C, "s=>(s.S.st.srs.z1||{}).r"), 'resposta que outro aparelho deu depois não é desfeita', ev(A, "s=>s.S.st.srs.z1"))
    fecha(A, C)

def c_foto_perdida():
    # a foto nova de outro aparelho não chega (rede ruim) e o app é escondido: a conta não pode perder a foto
    zera(); A = ap('u1'); C = ap('u1'); ev(A, FOTOS); esp(A, 7); MODO['falhaL'] = 'foto-'; est(C, 'c'); esp(C, 5)
    C.evaluate("()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}"); est(C, 'c2'); esp(C, 4); C.evaluate("()=>document.dispatchEvent(new Event('visibilitychange'))"); esp(C, 3)
    vaz = [k for k, v in DB.items() if 'foto-' in k and json.loads(v)['json'] == '']; ok(not vaz and len(doc('estado').get('custom', {}).get('cards', [])) == 14, 'leitura de foto que falhou não apaga a foto da conta', (len(vaz), len(doc('estado').get('custom', {}).get('cards', []))))
    MODO['falhaL'] = None; sinc(C); sinc(C); ok(ev(C, BOAS) == 14, 'e chega depois'); fecha(A, C)

def c_regras():
    # as regras publicadas no Firebase não aceitam os documentos das fotos: o resto continua sincronizando
    zera(); MODO.update(nega='foto-', negaL='foto-'); A = ap('u1'); C = ap('u1'); ev(A, FOTOS); est(A, 'a'); esp(A, 9); ok(cards() == ['a'] and len(doc('estado').get('custom', {}).get('cards', [])) == 14, 'foto recusada: o resto do progresso é salvo', (cards(), sorted(DB)))
    sinc(C); est(C, 'c'); esp(C, 17); sinc(A); est(A, 'a2'); esp(A, 17); sinc(C); sinc(A); ok(ids(A) == ids(C) == ['a', 'a2', 'c'] == cards(), 'foto recusada: os dois aparelhos seguem juntos', (ids(A), ids(C), cards())); ok(ev(A, BOAS) == 14 and ev(C, "s=>s.S.st.custom.cards.length") == 14, 'e as fotos continuam no aparelho que as criou', ev(A, BOAS))
    ESC.clear(); [(sinc(A), sinc(C)) for _ in range(4)]; esp(A, 17); ok(len(ESC) <= 1, 'e nada é regravado sem parar', ESC); MODO.update(nega=None, negaL=None); A.reload(); esp(A, 6); est(A, 'a3'); esp(A, 17); sinc(C); sinc(C); ok(ev(C, BOAS) == 14, 'publicadas as regras, as fotos chegam', ev(C, BOAS)); fecha(A, C)

def c_marca():
    # o envio do meio falha e é refeito depois que o outro aparelho já leu "estado": ele precisa perceber
    zera(); A = ap('u1'); C = ap('u1'); MODO['falha'] = '/srs'; ev(A, RESP); esp(A, 4); [sinc(C) for _ in range(4)]; ok(ids(C) == [], 'envio pela metade visto pelo outro'); MODO['falha'] = None; sinc(A); sinc(A); sinc(A); esp(A, 2); ok(cards() == ['z1'], 'envio refeito', cards()); [sinc(C) for _ in range(3)]; ok(ids(C) == ['z1'], 'o outro aparelho recebe o que foi reenviado', ids(C)); fecha(A)
    est(C, 'c'); esp(C, 4); ok(cards() == ['c', 'z1'], 'e não grava por cima', cards())
    # só a lista de cartões mudou (o carimbo da conta é mais novo que o do aparelho)
    A = ap('u1'); esp(A, 2); [sinc(C) for _ in range(4)]; ev(A, "s=>{s.S.st.srs.so={s:'rev',i:1,r:1,last:1,d:1}}"); sinc(A); esp(A, 3); [sinc(C) for _ in range(3)]; ok('so' in cards() and 'so' in ids(C), 'mudança só nos cartões também é percebida pelo outro', (cards(), ids(C))); fecha(A, C)

def c_pendura():
    # Firestore sem rede: a gravação fica esperando para sempre. Os envios seguintes não podem parar com ela
    zera(); A = ap('u1', antes="const T=window.setTimeout;window.setTimeout=(f,m,...a)=>T(f,m>=30000?m/12:m,...a)"); MODO['pendura'] = '/srs'; est(A, 'a'); esp(A, 4); MODO['pendura'] = None; est(A, 'b'); esp(A, 13); ok(cards() == ['a', 'b'], 'gravação que nunca responde não trava as próximas', cards()); fecha(A)

def c_offline_dias():
    zera(); A = ap('u1', {'v': 1, 'updatedAt': AG(9), 'srs': {'base': rv(AG(9))}, 'log': []}); esp(A, 2); fecha(A); MODO['fora'] = True
    A = ap('u1', {'v': 1, 'updatedAt': AG(1), 'srs': {'base': rv(AG(4), 5), 'x': rv(AG(3))}, 'log': [{'t': AG(3), 'k': 'card', 'id': 'x'}], 'daysDev': {'dA': {'2026-12-20': 300}}}); est(A, 'hoje'); esp(A, 2); MODO['fora'] = False
    C = ap('u1'); est(C, 'c'); esp(C, 4); MODO['fora'] = True; est(C, 'c2'); esp(C, 3); MODO['fora'] = False; A.evaluate("()=>dispatchEvent(new Event('online'))"); esp(A, 5); sinc(C); esp(C, 3); sinc(A); sinc(C)
    ok(ids(A) == ids(C) == cards() == ['base', 'c', 'c2', 'hoje', 'x'] and ev(C, "s=>s.S.st.srs.base.r") == 5, 'dias sem internet e volta: tudo se junta', (ids(A), ids(C), cards()))
    # apagar tudo com o outro sem internet; ele estudou antes e depois
    est(C, 'antes'); esp(C, 3); MODO['fora'] = True; est(C, 'antes2'); esp(C, 2); MODO['fora'] = False; ev(A, "s=>s.resetAll()"); esp(A, 3); MODO['fora'] = True; est(C, 'depois'); esp(C, 2); MODO['fora'] = False; sinc(C); esp(C, 3); sinc(A); ok(ids(A) == ids(C) == ['depois'] == cards(), 'apagar com o outro sem internet: fica só o que ele estudou depois', (ids(A), ids(C), cards())); fecha(A, C)

def c_parcial():
    zera(); A = ap('u1'); [est(A, i) for i in 'abc']; esp(A, 4); fecha(A)
    for k in ('srs', 'log', 'quiz', 'estado'):
        MODO['negaL'] = '/' + k + '$'; antes = dict(DB); C = ap('u1'); est(C, 'n' + k); esp(C, 5); C.evaluate("()=>dispatchEvent(new Event('pagehide'))"); ok(DB == antes, f'sem permissão para ler {k}: nada é gravado por cima'); MODO['negaL'] = None; sinc(C); esp(C, 3); ok({'a', 'b', 'c', 'n' + k} <= set(cards()), f'e tudo se junta quando a leitura volta ({k})', cards()); fecha(C)

def c_troca_conta():
    zera(); DB['users/u2/estado/estado'] = json.dumps({'json': json.dumps({'v': 1, 'updatedAt': 3, 'epoch': 0})}); DB['users/u2/estado/srs'] = json.dumps({'json': json.dumps({'srs': {'dois': rv(AG(2))}})})
    A = ap('u1'); est(A, 'um'); esp(A, 4); u2 = dict(DB); A.evaluate("import('/js/cloud.js').then(m=>m.signOut())"); esp(A, 1); est(A, 'sozinho'); esp(A, 3); ok(cards() == ['um'], 'depois de sair nada vai para a conta'); entra(A); esp(A, 3); ok(cards() == ['sozinho', 'um'], 'entrar de novo leva o que foi estudado fora dela', cards())
    # sair e entrar com a leitura antiga ainda no ar
    MODO['lento'] = True; A.evaluate("()=>{import('/js/store.js').then(s=>s.syncNow());return 1}"); A.evaluate("import('/js/cloud.js').then(m=>m.signOut())"); MODO['lento'] = False; entra(A, 'u1'); esp(A, 14); est(A, 'x'); esp(A, 4); ok('x' in cards() and cards('u2') == ['dois'], 'sair e entrar depressa', (cards(), cards('u2'))); fecha(A)

CLA = """window.claude={use:async n=>n==='user'?{id:async()=>'c1',me:async()=>({name:'A'}),canEdit:async()=>false}:n==='db'?{collection:p=>({doc:k=>({get:async()=>{const r=await window.__get('c/'+k);if(r==='!')throw new Error('x');return{exists:r!=null,data:()=>r?JSON.parse(r):undefined}},set:async o=>{const t=JSON.stringify(o);if(new Blob([t]).size>262144)throw new Error('document too large '+k);if(await window.__set('c/'+k,t)==='!')throw new Error('x')}})})}:null}"""
GRANDE = "s=>{const t=Date.now();for(let i=0;i<6000;i++){s.S.st.srs['cartão:comprido-número-'+i+':o']={s:'rev',st:2,i:3+i%90,e:2.5,r:3+i%7,l:0,d:t+i*1e6,last:t-i*4e5};s.S.st.mastery['estrutura-'+i%2500]={ok:2,n:3,st:1,name:'Músculo extensor '+i%2500,sys:'muscular',reg:'ms',src:'card',last:t-i}}for(let i=0;i<900;i++)s.S.st.log.push({t:t-i*1e4,k:'card',id:'cartão:'+i,g:2,nw:0,cat:'fn',reg:'ms',name:'Músculo → '+i});s.S.st.quizzes=Array.from({length:60},(_,i)=>({t:t-i*1e6,label:'Simulado',n:30,ok:20,items:Array.from({length:30},(_,j)=>({qid:'q'+i*j,q:'Pergunta comprida sobre a inervação do músculo '+(i*j),a:1,ok:j%2}))}));s.save()}"
def c_claude():
    zera(); A = ap(None, antes=CLA); C = ap(None, antes=CLA); ev(A, GRANDE); esp(A, 5); ok(ev(A, "s=>s.S.mode") == 'conta', 'Claude, 256 KiB por documento: progresso grande cabe', {k: len(v) for k, v in DB.items()}); sinc(C); ok(len(ids(C)) == 6000 and ev(C, "s=>s.S.st.quizzes.length") == 60, 'e chega inteiro ao outro aparelho', len(ids(C)))
    ev(A, FOTOS); esp(A, 20); sinc(C); ok(ev(C, BOAS) == 14, 'Claude: cartões com foto', (ev(C, BOAS), ev(A, "s=>s.S.mode")))
    # uma foto grande demais para um documento (veio de uma cópia antiga) não pode parar o resto
    ev(A, "s=>{s.S.st.custom.cards.push({id:'u:zz',f:'f',b:'b',k:'k',name:'n',img:'data:image/jpeg;base64,'+Array.from({length:300000},()=>'ABCDEFGHIJKLMNOPabcdefghijklmnop0123456789'[Math.random()*42|0]).join('')});s.S.st.srs.fim={s:'rev',i:1,r:1,last:Date.now(),d:1};s.save()}"); esp(A, 20); sinc(C); sinc(C); ok('fim' in ids(C) and ev(C, "s=>s.S.st.custom.cards.length") == 15, 'Claude: foto grande demais não segura o resto', ev(C, "s=>[s.S.st.custom.cards.length,!!s.S.st.srs.fim]")); fecha(A, C)

def c_preferencias():
    # a conta tem tema, limite e assunto; o aparelho novo escolhe o assunto na primeira visita e só depois entra
    pf = lambda g: ev(g, "s=>{const x=s.S.st.settings;return [x.theme,x.cor,x.newPerDay,(x.foco||['?']).join(),s.S.st.name].join('|')}")
    ESC = "()=>{const b=[...document.querySelectorAll('.pv .ass button')];b.find(x=>x.dataset.k==='uro').click();document.querySelector('.pv footer .btn.p').click()}"
    zera(); A = ap('u1'); ev(A, "s=>{Object.assign(s.S.st.settings,{theme:'dark',cor:'azul',newPerDay:35,foco:['ossos','resp']});s.S.st.name='Bia';s.save()}"); est(A, 'a'); esp(A, 4); Q = 'dark|azul|35|ossos,resp|Bia'
    C = ap(None, rota='#inicio'); C.evaluate(ESC); esp(C, 1.5); ok(pf(C) == 'auto|preto|20|uro|', 'primeira visita grava o assunto', pf(C)); entra(C); esp(C, 4); sinc(A); ok(pf(C) == Q == pf(A), 'aparelho novo que escolhe assunto e depois entra fica com as preferências da conta', (pf(C), pf(A))); ok(C.evaluate("()=>document.documentElement.dataset.cor") == 'azul', 'e o tema muda na tela')
    ev(C, "s=>{s.S.st.settings.newPerDay=12;s.save()}"); esp(C, 4); sinc(A); ok(pf(A) == 'dark|azul|12|ossos,resp|Bia', 'depois disso vale quem mexeu por último', pf(A)); fecha(C)
    # conta de antes desta novidade: sem carimbo nem assunto
    d = doc('estado'); d.pop('settingsAt', 0); d['settings'].pop('foco', 0); DB['users/u1/estado/estado'] = json.dumps({'json': json.dumps(d)}); fecha(A)
    C = ap(None, rota='#inicio'); C.evaluate(ESC); esp(C, 1.5); entra(C); esp(C, 4); ok(pf(C) == 'dark|azul|12|uro|Bia', 'conta antiga sem assunto: fica o escolhido aqui e o resto vem da conta', pf(C)); fecha(C)
    # conta nunca personalizada: o que o estudante escolheu neste aparelho sobe
    zera(); A = ap('u1'); est(A, 'a'); esp(A, 4); C = ap(None); ev(C, "s=>{Object.assign(s.S.st.settings,{theme:'light',foco:['dig']});s.save()}"); entra(C); esp(C, 4); sinc(A); ok(pf(A) == pf(C) == 'light|preto|20|dig|', 'conta sem preferências recebe as deste aparelho', (pf(A), pf(C))); fecha(A, C)
    # no Claude
    zera(); A = ap(None, antes=CLA); ev(A, "s=>{Object.assign(s.S.st.settings,{theme:'dark',cor:'azul',foco:['sent']});s.save()}"); est(A, 'a'); esp(A, 4); C = ap(None, {**B0(), 'updatedAt': AG(), 'settingsAt': AG(), 'settings': {'theme': 'auto', 'cor': 'preto', 'newPerDay': 20, 'side': 'open', 'foco': ['uro']}}, antes=CLA); ok(pf(C) == 'dark|azul|20|sent|', 'Claude: aparelho novo fica com as preferências da conta', pf(C)); ev(C, "s=>{s.S.st.settings.cor='vermelho';s.save()}"); esp(C, 4); C.reload(); esp(C, 4); ok(pf(C) == 'dark|vermelho|20|sent|', 'e a mudança feita nele depois fica', pf(C)); fecha(A, C)

DIAF = "(...n)=>Object.fromEntries(n.map(i=>{const d=new Date(Date.now()-4*36e5-i*864e5);return[d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),1]}))"
def c_grifos():
    # grifar num aparelho aparece no outro; tirar num tira no outro; a versão antiga não apaga
    zera(); A = ap('u1'); B = ap('u1'); V = ap('u1', velho='52c6bb3'); L = [A, B, V]; esp(A, 2)
    G = "s=>Object.entries(s.S.st.grifos||{}).filter(([k,g])=>g.x).map(([k])=>k).sort().join()"
    ev(A, "s=>{s.S.st.grifos={g1:{m:'a',s:'S',x:'um dois',a:'',t:Date.now()},g2:{m:'a',s:'S',x:'tres',a:'',t:Date.now()}};s.save()}"); esp(A, 3); [sinc(g) for g in L * 2]
    ok(ev(B, G) == 'g1,g2', 'grifo feito num aparelho chega ao outro', ev(B, G))
    ev(B, "s=>{s.S.st.grifos.g1={t:Date.now(),off:1};s.save()}"); esp(B, 3); [sinc(g) for g in L * 2]; ok(ev(A, G) == ev(B, G) == 'g2', 'tirar num tira no outro', (ev(A, G), ev(B, G)))
    est(V, 'velho1'); esp(V, 3); [sinc(g) for g in L * 3]; esp(A, 3); [sinc(g) for g in L * 2]; ok(ev(A, G) == ev(B, G) == 'g2' and 'g2' in doc('estado').get('grifos', {}), 'versão antiga estudando na mesma conta não apaga os grifos', (ev(A, G), ev(B, G)))
    fecha(*L)

def c_guia():
    # guia criado num aparelho aparece no outro; mudar e apagar valem nos dois; o dia congelado é o mesmo; a versão antiga não apaga nada
    M = "(async()=>{const G=await import('/js/guia.js');await (await import('/js/srs.js')).buildBank();"
    g_ = lambda g, f: g.evaluate(M + f + "})()"); D = "const dia=n=>{const d=new Date(Date.now()-4*36e5+n*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};"
    ver = lambda g: g_(g, "const L=G.guias();return L.map(x=>[x.nome,x.min[0],x.mods.length].join('/')).join()"); hj = lambda g: g_(g, "const h=G.hoje();return h&&h.itens.map(x=>x.id+x.n+':'+x.ok).join()")
    zera(); A = ap('u1'); B = ap('u1'); L = [A, B]; g_(A, D + "G.cria({nome:'P1',prova:dia(12),mods:['cardio-coracao','endocrino'],min:Array(7).fill(60),tipo:'t'});G.hoje()"); esp(A, 4); [sinc(g) for g in L * 2]
    ok(ver(B) == 'P1/60/2' and hj(A) == hj(B) != None, 'guia e dia de hoje chegam iguais ao outro aparelho', (ver(B), hj(A), hj(B)))
    ev(B, "s=>{s.S.st.theory['cardio-coracao']={p:100,t:Date.now()};s.save()}"); hj(B); esp(B, 4); [sinc(g) for g in L * 2]; ok(':true' in hj(A), 'passo feito num aparelho aparece feito no outro', hj(A))
    g_(B, "G.muda(G.guia().id,{min:Array(7).fill(90)});G.hoje()"); esp(B, 4); [sinc(g) for g in L * 2]; ok(ver(A) == ver(B) == 'P1/90/2' and hj(A) == hj(B), 'mudar o guia vale nos dois', (ver(A), hj(A), hj(B)))
    V = ap('u1', velho='18e0aa9'); est(V, 'v1'); esp(V, 4); [sinc(g) for g in [A, V, B] * 2]; g_(A, "G.muda(G.guia().id,{min:Array(7).fill(45)});G.hoje()"); esp(A, 3); est(V, 'v2'); esp(V, 4); [sinc(g) for g in [V, A, B, V, A, B]]; est(V, 'v3'); esp(V, 4); [sinc(g) for g in [V, A, B] * 2]; esp(A, 3); [sinc(g) for g in [V, A, B] * 2]
    ok(ver(A) == ver(B) == 'P1/45/2', 'a versão antiga estudando na mesma conta não apaga nem desfaz o guia', (ver(A), ver(B))); ESC.clear(); esp(A, 2); [(sinc(g), esp(g, 1)) for g in [A, B, V] * 3]; ok(len(ESC) < 5, 'e ninguém fica regravando', ESC); fecha(V)
    g_(A, "G.apaga(G.guia().id)"); esp(A, 4); [sinc(g) for g in L * 2]; ok(ver(A) == ver(B) == '', 'apagar o guia vale nos dois', (ver(A), ver(B))); fecha(*L)

def c_guia_apagar():
    G_ = "s=>Object.entries(s.S.st.guias||{}).filter(([k,x])=>!k.includes(':')&&!x.off).map(([k,x])=>x.nome).sort().join()"; N = "s=>{const t=Date.now();s.S.st.guias={...s.S.st.guias,g%s:{t,nome:'%s',ini:'2026-12-01',prova:'2030-01-01',mods:['cranio'],min:[60,60,60,60,60,60,60],tipo:'t'}};s.save()}"
    zera(); A = ap('u1'); B = ap('u1'); ev(A, N % ('a', 'A')); esp(A, 4); sinc(B); MODO['fora'] = True; ev(B, N % ('b', 'B')); esp(B, 1); MODO['fora'] = False; ok(ev(B, G_) == 'A,B', 'guia feito sem internet fica no aparelho', ev(B, G_)); sinc(B); sinc(A); ok(ev(A, G_) == 'A,B', 'e chega depois', ev(A, G_))
    ev(A, "s=>s.resetAll()"); esp(A, 4); [sinc(g) for g in (B, A) * 2]; ok(ev(A, G_) == ev(B, G_) == '', 'apagar progresso leva os guias nos dois aparelhos', (ev(A, G_), ev(B, G_)))
    # quem tinha guia sem conta e entra numa conta que já apagou o progresso não o perde
    C = ap(None); ev(C, "s=>{s.S.st.guias={gc:{t:Date.now()-864e5,nome:'C',ini:'2026-12-01',prova:'2030-01-01',mods:['cranio'],min:[60,60,60,60,60,60,60],tipo:'t'}};s.save()}"); entra(C); esp(C, 4); sinc(A); ok(ev(C, G_) == ev(A, G_) == 'C', 'entrar na conta leva o guia feito antes', (ev(C, G_), ev(A, G_)))
    # cópia salva antes de apagar
    ev(A, "s=>{window.__c=JSON.stringify(s.S.st);s.resetAll()}"); esp(A, 2); A.evaluate("async()=>{const s=await import('/js/store.js'),G=await import('/js/guia.js'),o=JSON.parse(window.__c);o.guias=G.limpaGuias(o.guias,s.S.st.epoch);o.epoch=s.S.st.epoch;s.mergeIn(o)}"); ok(ev(A, G_) == 'C', 'juntar uma cópia traz o guia de volta', ev(A, G_)); fecha(A, B, C)

def c_ofensiva():
    dia = lambda *n: sorted(time.strftime('%Y-%m-%d', time.localtime(time.time() - 4 * 3600 - i * 86400)) for i in n)
    ace = lambda g: ev(g, "s=>Object.keys(s.S.st.acesos||{}).sort()"); poe_ = lambda g, *n: ev(g, "s=>{s.S.st.acesos={...s.S.st.acesos,...(%s)(%s)};s.save()}" % (DIAF, ','.join(map(str, n))))
    vai = lambda g: (g.evaluate("()=>{location.hash='#configuracoes'}"), esp(g, .8), g.evaluate("()=>{location.hash='#inicio'}"), esp(g, 1.5))
    zera(); A = ap('u1', rota='#inicio'); C = ap('u1', rota='#inicio'); [est(g, 'x') for g in (A, C)]; poe_(A, 1, 2); esp(A, 4); sinc(C); poe_(C, 4, 3); esp(C, 4); sinc(A); ok(ace(A) == ace(C) == dia(1, 2, 3, 4) == sorted(doc('estado')['acesos']), 'dias da ofensiva vão para a conta e voltam', (ace(A), ace(C))); vai(C); ok(C.evaluate("()=>document.querySelector('.ofe-n')?.textContent") == '4', 'e o Início do outro aparelho mostra a sequência')
    esp(A, 125); [(sinc(g), esp(g, 1)) for g in (A, C) * 3]; ESC.clear(); # o relógio de estudo para depois de 2 minutos sem toque
    [(vai(g), sinc(g), esp(g, 1)) for g in (A, C) * 3]; ok(not ESC, 'aparelhos parados no Início não regravam', ESC); fecha(C)
    for v in (True, '52c6bb3'):
        V = ap('u1', velho=v); est(V, 'v'); esp(V, 4); sinc(A); poe_(A, 5 + (v != True)); est(V, 'v2'); esp(V, 4); sinc(A); esp(A, 2); sinc(V); est(V, 'v3'); esp(V, 4); sinc(A); esp(A, 3); sinc(V); T = dia(*range(1, 6 + (v != True))); ok(ace(A) == T == sorted(doc('estado')['acesos']), f'versão antiga ({v}) regravando a conta: nenhum dia se perde', (ace(A), sorted(doc('estado')['acesos'])))
        for _ in range(3): sinc(V); esp(V, 1.5); sinc(A); esp(A, 1.5)
        ESC.clear()
        for _ in range(3): sinc(V); esp(V, 1.5); sinc(A); esp(A, 1.5)
        ok(not ESC, f'e as duas não ficam regravando ({v})', ESC)
        if v is True: fecha(V)
    # apagar no novo com a antiga aberta
    ev(A, "s=>s.resetAll()"); esp(A, 3); vai(A); esp(A, 2); est(V, 'v4'); esp(V, 4); sinc(A); esp(A, 2); est(V, 'v5'); esp(V, 4); sinc(A); esp(A, 3); ok(ace(A) == [] and 'v5' in ids(A), 'apagar progresso: a antiga não traz a sequência de volta', (ace(A), ids(A))); fecha(A, V)
    N = ap('u1'); ok(ace(N) == [], 'nem num aparelho novo', ace(N)); fecha(N)

def c_ofensiva_entrar():
    # progresso apagado na conta; outro aparelho, que estudou dias seguidos sem entrar, entra depois
    zera(); A = ap('u1'); est(A, 'a'); ev(A, "s=>s.resetAll()"); esp(A, 4); C = ap(None); est(C, 'c'); ev(C, "s=>{s.S.st.acesos=(%s)(1,2,3);s.save()}" % DIAF); entra(C); esp(C, 4); sinc(A); esp(A, 2); sinc(C)
    N = "s=>Object.keys(s.S.st.acesos||{}).length"; ok(ev(C, N) == ev(A, N) == 3 and ids(A) == ['c'], 'entrar numa conta que já foi apagada mantém os dias da ofensiva deste aparelho', (ev(C, N), ev(A, N), ids(A)))
    ev(A, "s=>s.resetAll()"); esp(A, 4); sinc(C); esp(C, 2); sinc(A); ok(ev(C, N) == ev(A, N) == 0, 'e apagar depois disso vale para eles também', (ev(C, N), ev(A, N))); fecha(A, C)

def c_copia():
    # juntar uma cópia salva com a foto só na conta não tira a foto daqui
    zera(); g = ap(None); ev(g, "s=>{s.S.st.custom.cards.push({id:'u:q',f:'f',b:'b',k:'k',name:'n',img:'data:image/jpeg;base64,AAAA'});s.save();s.mergeIn({v:1,updatedAt:Date.now()+9,srs:{},custom:{cards:[{id:'u:q',f:'f',b:'b',k:'k',name:'n'}],decks:[]}})}"); ok(ev(g, BOAS) == 1, 'juntar cópia sem a foto não apaga a foto'); fecha(g)

for n_, f_ in [(k, v) for k, v in list(globals().items()) if k.startswith('c_') and callable(v)]:
    if SO in ('', '2', n_[2:]):
        print('--', n_[2:]);
        try: f_()
        except Exception as e: ok(False, n_ + ' parou', repr(e)[:400])
