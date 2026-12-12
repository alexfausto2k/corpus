"""Aplica as correções de neuroanatomia (lote neuro-conteudo, dez/2026) em data/neuro.json, data/structures.json e
data/questions.json. Idempotente (rodar de novo não duplica). Fontes de cada mudança: oficina/revisao/neuro-conteudo.md.
Rodar: python3 oficina/revisao/neuro_aplicar.py
"""
import json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')


def dump_neuro(d):
    parts = []
    for k, v in d.items():
        if isinstance(v, list):
            body = ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in v)
            parts.append(json.dumps(k) + ':[\n' + body + (']' if k == 'vesiculas' else '\n]'))
        else:
            parts.append(json.dumps(k) + ':' + json.dumps(v, ensure_ascii=False, separators=(',', ':')))
    return '{' + ',\n'.join(parts) + '}\n'


def dump_struct(d):
    parts = []
    for k, v in d.items():
        if k == 's':
            parts.append('"s":{\n' + ',\n'.join(json.dumps(a) + ':' + json.dumps(b, ensure_ascii=False, separators=(',', ':')) for a, b in v.items()) + '\n}')
        else:
            parts.append(json.dumps(k) + ':' + json.dumps(v, ensure_ascii=False, separators=(',', ':')))
    return '{' + ',\n'.join(parts) + '}\n'


# ---------- neuro.json ----------
fn = f'{R}/data/neuro.json'
N = json.load(open(fn))
P = {x['id']: x for x in N['p']}
NC = {x['n']: x for x in N['nc']}


def setp(i, **kw):
    P[i].update(kw)


setp('medula-espinal',
     loc='Do forame magno até L2 no adulto (cone medular; Moore: L1–L2, podendo ir de T12 a L3); filamento terminal até o cóccix. Intumescência cervical (segmentos C4–T1; as raízes C5–T1 formam o plexo braquial) e intumescência lombossacral (segmentos T11–S1; plexos lombar e sacral). Os segmentos lombares ficam atrás dos processos espinhosos de T11–T12 e os sacrais atrás de L1',
     var='Término da medula: Machado (cap. 4, itens 1 e 4) dá L2; Moore (cap. 4, Dorso) dá L1–L2. Segmentos das intumescências: Moore (cap. 4) C4–T1 e T11–S1; Machado não os delimita.')
setp('dura-mater',
     e='Mesoderma (mesênquima ao redor do tubo neural), segundo a embriologia clássica; a aracnoide e a pia-máter derivam em boa parte da crista neural',
     var='Machado (cap. 2, item 2.1) afirma que as meninges, inclusive a dura-máter e a aracnoide, também derivam da crista neural.',
     cl='Hematoma extradural (arterial, a. meníngea média, forma biconvexa; intervalo lúcido) e hematoma da margem dural, o "subdural" (venoso, em geral de uma veia cerebral superior ao entrar no seio sagital superior, forma em crescente, evolução mais lenta).')
setp('crista-neural',
     f=P['crista-neural']['f'].replace('também leptomeninges (pia-máter e aracnoide)', 'também meninges (pia-máter e aracnoide; Machado inclui a dura-máter)').replace('medula da suprarrenal e melanócitos', 'medula da suprarrenal, melanócitos e odontoblastos'))
setp('cerebelo',
     f='Coordena os movimentos (sinergia, precisão e força), mantém o equilíbrio e o tônus e participa da aprendizagem motora. Vestibulocerebelo (arquicerebelo, lobo floculonodular): equilíbrio e postura. Espinocerebelo (paleocerebelo: verme e zona intermédia dos hemisférios): tônus e coordenação, com a medula. Cerebrocerebelo (neocerebelo: zona lateral dos hemisférios): planejamento e coordenação fina, com o córtex cerebral')
setp('area-motora-primaria',
     loc='Parte posterior do giro pré-central (lobo frontal); a parte anterior do giro pertence à área 6',
     f='Comanda os movimentos voluntários do lado oposto do corpo; organizada em somatotopia (homúnculo motor: mão e face com grande representação, proporcional à delicadeza dos movimentos). Dá origem a grande parte das fibras dos tratos corticoespinal e corticonuclear')
setp('area-pre-motora',
     n='Áreas pré-motora e motora suplementar (área 6)',
     loc='Área 6: face lateral, adiante do giro pré-central (área pré-motora); face medial do giro frontal superior (área motora suplementar)',
     f='Planejamento motor, sobretudo de sequências complexas de movimentos; a pré-motora origina a via córtico-retículo-espinal que prepara a postura (musculatura proximal) e faz parte do sistema de neurônios-espelho. A decisão de agir vem do córtex pré-frontal; a execução, da área 4',
     cl='Lesão: apraxia (perda de gestos simples, sem paralisia) e paresia dos músculos proximais (tronco, raiz dos membros).')
setp('area-broca', n='Área de Broca (área 44 e parte da 45)')
setp('area-frontal-olhos',
     var='Machado (cap. 26, item 3.2.1) situa o campo ocular frontal dentro da área pré-motora (área 6); a numeração "8" é a de Brodmann (figura 26.1 mostra a 8 à frente da 6).')
setp('cortex-pre-frontal',
     f='Parte anterior não motora do lobo frontal; área terciária supramodal. Dorsolateral: funções executivas (planejamento, estratégia, tomada de decisão) e memória operacional. Orbitofrontal (ventromedial): emoções, controle de comportamentos socialmente indesejáveis e atenção. Liga-se ao núcleo dorsomedial do tálamo, ao neoestriado e à amígdala',
     cl='Lesões: desinibição, alteração de personalidade e de julgamento (caso clássico de Phineas Gage); a lobotomia pré-frontal (secção das conexões com o núcleo dorsomedial) causa "tamponamento psíquico".')
setp('area-auditiva',
     n='Área auditiva primária (áreas 41 e 42)',
     loc='Giro temporal transverso anterior (de Heschl), no assoalho do sulco lateral (giro temporal superior); a área auditiva secundária é a área 22',
     cl='Lesão unilateral causa déficit auditivo pequeno, pois a via auditiva não é totalmente cruzada; lesão bilateral causa surdez.')
setp('area-gustativa',
     loc='Parte anterior da ínsula e opérculo frontal adjacente, e parte inferior do giro pós-central (área 43); a área gustativa secundária fica na região orbitofrontal')
setp('area-somestesica',
     f='Recebe e percebe a sensibilidade somática (tato, pressão, dor, temperatura e propriocepção consciente) do lado oposto do corpo, em somatotopia (homúnculo sensitivo); a área 3 fica no fundo do sulco central e as áreas 1 e 2 na superfície do giro. Recebe radiações talâmicas dos núcleos ventral posterolateral e posteromedial')
setp('lobulo-parietal-inferior',
     f='Área parietal posterior (lóbulo parietal inferior, parte do superior e margens do sulco temporal superior): integra informações visuais, auditivas e somestésicas, percepção espacial e esquema corporal; leitura e escrita (o giro angular liga a informação visual à área de Wernicke)',
     cl='Lesão do giro angular dominante: dislexia (alexia) e disortografia (agrafia); síndrome de Gerstmann (agrafia, acalculia, agnosia digital e confusão direita-esquerda; não consta em Machado). Lesão do lado direito (hemisfério visuoespacial): síndrome de negligência (heminegligência) do lado esquerdo do corpo e do espaço.')
setp('giro-do-cingulo',
     f='Parte do sistema límbico (mesocórtex): o cíngulo anterior (primeiro terço) relaciona-se com as emoções e a parte posterior (dois terços) com a memória; também atenção e resposta à dor; integra o circuito de Papez')
setp('insula',
     f='Gustação (área gustativa primária na parte anterior), sensibilidade visceral (interocepção), termossensibilidade e dor, processamento vestibular e auditivo, funções autonômicas, empatia e componente emocional da tomada de decisões')
setp('corpo-amigdaloide',
     cl='Remoção bilateral das amígdalas (e do ápice temporal): síndrome de Klüver-Bucy (docilidade, perversões do apetite, tendência oral, perda do medo, hipersexualidade); a agnosia visual dessa síndrome vem de lesão das áreas visuais secundárias do lobo temporal.')
NC['XI'].update(orig='Bulbo (raiz craniana) e medula cervical (raiz espinal, cinco primeiros segmentos: C1–C5)',
                f='Músculos esternocleidomastóideo e trapézio (raiz espinal). A raiz craniana junta-se ao vago e inerva os músculos da laringe (nervo laríngeo recorrente) e vísceras torácicas')
NC['X'].update(f='Motor da faringe, laringe e palato mole (as fibras motoras da laringe vêm em grande parte da raiz craniana do acessório); parassimpático para vísceras torácicas e abdominais (até a flexura esquerda do colo); sensibilidade visceral')
for r in N['plexos']:
    for ramo in r['ramos']:
        if ramo[0] == 'Nervo dorsal da escápula':
            ramo[2] = 'Romboides (e, às vezes, o levantador da escápula)'
# área somestésica secundária (Machado, cap. 26, item 2.1.2): novo cartão
if 'area-somestesica-secundaria' not in P:
    i = [x['id'] for x in N['p']].index('area-somestesica') + 1
    N['p'].insert(i, dict(id='area-somestesica-secundaria', n='Área somestésica secundária (área 5 e parte da 7)', grp='Córtex',
                          loc='Lóbulo parietal superior, logo atrás da área somestésica primária', e='Telencéfalo',
                          f='Área de associação unimodal: interpreta e reconhece pelo tato as sensações registradas na área primária (S1)',
                          cl='Lesão: agnosia tátil (não reconhece objetos pelo tato, embora o faça pela visão).'))
open(fn, 'w').write(dump_neuro(N))

# ---------- structures.json ----------
fn = f'{R}/data/structures.json'
S = json.load(open(fn))
s = S['s']
s['comissura-anterior']['loc'] = 'Extremidade superior da lâmina terminal, adiante das colunas do fórnice (o rostro do corpo caloso termina nela)'
s['lobulo-parietal-superior'].update(fun='Integração somatossensitiva e visuoespacial; esquema corporal e orientação no espaço; contém a área somestésica secundária (5 e parte da 7), cuja lesão causa agnosia tátil', ref='area-somestesica-secundaria')
s['giro-frontal-medio']['nota'] = 'A área motora ocular frontal fica dentro da área pré-motora (Machado); o rótulo "área 8" segue Brodmann.'
s['giro-temporal-superior']['nota'] = 'O giro temporal transverso anterior (de Heschl), com as áreas auditivas 41 e 42, fica no assoalho do sulco lateral.'
open(fn, 'w').write(dump_struct(S))

# ---------- questions.json (c20: término da medula) ----------
fn = f'{R}/data/questions.json'
Q = json.load(open(fn))
for q in Q:
    if q['id'] == 'c20':
        q['c'] = 'O cone medular fica em L1–L2 (Moore; Machado dá L2). O saco dural vai até S2. A punção lombar é feita em L3–L4 ou L4–L5.'
json.dump(Q, open(fn, 'w'), ensure_ascii=False)
print('ok')
