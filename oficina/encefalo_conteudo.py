"""Conteúdo do modo Neuroanatomia do Atlas 3D (data/encefalo.json): lobos, áreas funcionais, fichas dos giros e
dos sulcos, camadas e cortes clássicos. A geometria (linhas dos sulcos e âncoras dos rótulos) vem de oficina/sulcos.py.
Fonte: Machado, Neuroanatomia Funcional (4ª ed.), e Moore, Anatomia Orientada para a Clínica (irrigação arterial).
Rodar: python3 oficina/encefalo_conteudo.py   (preserva as chaves geradas por sulcos.py)
"""
import json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

LOBOS = {
    'frontal': dict(n='Lobo frontal', cor='#5b8fd6', ks=['giro-frontal-superior', 'giro-frontal-medio', 'giro-frontal-inferior', 'giro-pre-central', 'giros-orbitais'],
                    d='Adiante do sulco central e acima do sulco lateral. Motricidade voluntária (giro pré-central), planejamento motor, linguagem expressiva (área de Broca, no hemisfério dominante), funções executivas e comportamento (córtex pré-frontal).'),
    'parietal': dict(n='Lobo parietal', cor='#e2b04a', ks=['giro-pos-central', 'lobulo-parietal-superior', 'giro-supramarginal', 'giro-angular'],
                     d='Atrás do sulco central, acima do sulco lateral e adiante do sulco parieto-occipital. Sensibilidade somática (giro pós-central), esquema corporal, atenção espacial, praxia e, no hemisfério dominante, leitura, escrita e cálculo (lóbulo parietal inferior).'),
    'temporal': dict(n='Lobo temporal', cor='#4fae78', ks=['giro-temporal-superior', 'giro-temporal-medio', 'giro-temporal-inferior', 'giro-fusiforme'],
                     d='Abaixo do sulco lateral. Audição (giros temporais transversos), compreensão da linguagem (área de Wernicke, no hemisfério dominante), reconhecimento visual de objetos e faces (face inferior) e memória (face medial).'),
    'occipital': dict(n='Lobo occipital', cor='#d6625a', ks=['lobo-occipital'],
                      d='Atrás do sulco parieto-occipital (face medial) e da linha que vai dele à incisura pré-occipital (face lateral). Visão: área visual primária nos lábios do sulco calcarino e áreas de associação visual em volta.'),
    'insular': dict(n='Lobo da ínsula', cor='#9a6cc4', ks=['insula'],
                    d='No fundo do sulco lateral, coberta pelos opérculos frontal, parietal e temporal; contornada pelo sulco circular. Gustação, sensibilidade visceral (interocepção) e componentes afetivos da dor.'),
    'limbico': dict(n='Lobo límbico', cor='#e08aae', ks=['giro-do-cingulo', 'giro-para-hipocampal'],
                    d='Anel em volta do corpo caloso e do diencéfalo na face medial: giro do cíngulo, istmo e giro para-hipocampal com o úncus. Emoção, motivação e memória (com hipocampo, corpo amigdaloide e fórnice).'),
}

AREAS = [
    dict(id='motora', n='Área motora primária (4)', cor='#d9534f', ks=['giro-pre-central'], ref='area-motora-primaria'),
    dict(id='somestesica', n='Área somestésica primária (3, 1, 2)', cor='#4a8fe0', ks=['giro-pos-central'], ref='area-somestesica'),
    dict(id='prefrontal', n='Córtex pré-motor (6), campo ocular frontal (8) e pré-frontal (9, 10, 46)', cor='#e9cf86', ks=['giro-frontal-superior', 'giro-frontal-medio'], ref='cortex-pre-frontal'),
    dict(id='orbitofrontal', n='Córtex orbitofrontal (11, 12)', cor='#c9b26a', ks=['giros-orbitais'], ref='cortex-pre-frontal'),
    dict(id='broca', n='Giro frontal inferior: área de Broca (44 e parte da 45) no hemisfério dominante', cor='#f08a24', ks=['giro-frontal-inferior'], ref='area-broca'),
    dict(id='wernicke', n='Parte posterior do giro temporal superior: área de Wernicke (22) no dominante', cor='#1fae96', ks=[('giro-temporal-superior', 'Giro temporal superior, parte posterior (área de Wernicke)')], ref='area-wernicke'),
    dict(id='auditiva', n='Parte anterior do giro temporal superior (auditiva 41, 42 na face superior, e 22)', cor='#7fcf6a', ks=[('giro-temporal-superior', 'Giro temporal superior, parte anterior')], ref='area-auditiva'),
    dict(id='parietal-inf', n='Lóbulo parietal inferior: supramarginal (40) e angular (39)', cor='#7ec4e8', ks=['giro-supramarginal', 'giro-angular'], ref='lobulo-parietal-inferior'),
    dict(id='parietal-sup', n='Lóbulo parietal superior e pré-cúneo (5, 7)', cor='#a9b8e8', ks=['lobulo-parietal-superior'], ref='area-somestesica-secundaria'),
    dict(id='temporal-assoc', n='Associação temporal: giros temporais médio (21), inferior (20) e fusiforme (37)', cor='#b7d98b', ks=['giro-temporal-medio', 'giro-temporal-inferior', 'giro-fusiforme'], ref=None),
    dict(id='visual', n='Lobo occipital: visual primária (17) e de associação (18, 19)', cor='#8f5bc9', ks=['lobo-occipital'], ref='area-visual'),
    dict(id='insula', n='Ínsula: gustativa e visceral', cor='#c99fdc', ks=['insula'], ref='insula'),
    dict(id='limbica', n='Córtex límbico: cíngulo (23, 24) e para-hipocampal (entorrinal 28, 34; 35, 36)', cor='#e994b9', ks=['giro-do-cingulo', 'giro-para-hipocampal'], ref='giro-do-cingulo'),
]

# Fichas dos giros (o que a ficha do atlas mostra além de localização e função de data/neuro.json)
GIROS = {
    'giro-frontal-superior': dict(lobo='frontal', ba='6 (parte posterior; na face medial, área motora suplementar), 8, 9 e 10',
        d='Paralelo à margem superior do hemisfério, acima do sulco frontal superior; continua na face medial até o sulco do cíngulo (a parte medial é chamada de giro frontal medial na Terminologia Anatômica; Machado usa giro frontal superior para o conjunto).',
        irr='Artéria cerebral anterior (maior parte, inclusive a face medial); a borda lateral recebe ramos da cerebral média.'),
    'giro-frontal-medio': dict(lobo='frontal', ba='6 (parte posterior, pré-motora), 8 (campo ocular frontal), 9 e 46',
        d='Entre os sulcos frontal superior e frontal inferior.',
        irr='Artéria cerebral média.', cl='Lesão do campo ocular frontal: desvio conjugado do olhar para o lado da lesão.'),
    'giro-frontal-inferior': dict(lobo='frontal', ba='44 (parte opercular) e 45 (parte triangular): área de Broca no hemisfério dominante; 47 (parte orbital)',
        d='Abaixo do sulco frontal inferior; os ramos anterior e ascendente do sulco lateral o dividem nas partes orbital, triangular e opercular.',
        irr='Artéria cerebral média (divisão superior).', cl='Lesão no hemisfério dominante: afasia de expressão (de Broca), com fala não fluente e compreensão relativamente preservada.'),
    'giro-pre-central': dict(lobo='frontal', ba='4 (área motora primária, na parte posterior do giro; a parte anterior é a área 6)',
        d='Entre os sulcos pré-central e central. Somatotopia (homúnculo motor): face perto do sulco lateral, membro superior no meio, tronco e membro inferior em cima, continuando na face medial (lóbulo paracentral).',
        irr='Artéria cerebral média (face e membro superior) e artéria cerebral anterior (membro inferior, no lóbulo paracentral).'),
    'giro-pos-central': dict(lobo='parietal', ba='3, 1 e 2 (área somestésica primária; a 3 fica no fundo do sulco central)',
        d='Entre os sulcos central e pós-central, com a mesma somatotopia do giro pré-central (homúnculo sensitivo).',
        irr='Artéria cerebral média (face e membro superior) e artéria cerebral anterior (membro inferior).'),
    'lobulo-parietal-superior': dict(lobo='parietal', ba='5 e 7',
        d='Acima do sulco intraparietal; na face medial continua como pré-cúneo, entre o ramo marginal do sulco do cíngulo e o sulco parieto-occipital. No modelo, lóbulo parietal superior e pré-cúneo formam uma malha só.',
        irr='Artéria cerebral anterior (pré-cúneo e parte superior) e cerebral média (parte lateral).', cl='Área somestésica secundária (5 e parte da 7): lesão causa agnosia tátil. Também alterações do esquema corporal e da integração visuomotora (ataxia óptica).'),
    'giro-supramarginal': dict(lobo='parietal', ba='40',
        d='Parte anterior do lóbulo parietal inferior: arqueia-se em torno da extremidade do ramo posterior do sulco lateral.',
        irr='Artéria cerebral média.', cl='Lesão no hemisfério dominante: apraxia ideomotora e afasia de condução.'),
    'giro-angular': dict(lobo='parietal', ba='39',
        d='Parte posterior do lóbulo parietal inferior: contorna a extremidade posterior do sulco temporal superior.',
        irr='Artéria cerebral média.', cl='Lesão no hemisfério dominante: dislexia (dificuldade de ler) com disortografia; síndrome de Gerstmann (agrafia, acalculia, agnosia digital, confusão direita-esquerda; não consta em Machado). Lesão parietal posterior do lado direito: síndrome de negligência.'),
    'giro-temporal-superior': dict(lobo='temporal', ba='22 (a parte posterior é a área de Wernicke no hemisfério dominante); 41 e 42 (área auditiva primária) nos giros temporais transversos, na face superior',
        d='Entre o sulco lateral e o sulco temporal superior. O giro temporal transverso anterior (de Heschl), o mais evidente dos giros temporais transversos, fica no assoalho do sulco lateral, sobre a face superior escondida do giro, e não é separado no modelo. O modelo divide o giro em parte anterior e posterior.',
        irr='Artéria cerebral média.', cl='Lesão da área de Wernicke: afasia de compreensão (fluente, com parafasias e compreensão ruim).'),
    'giro-temporal-medio': dict(lobo='temporal', ba='21', d='Entre os sulcos temporal superior e temporal inferior.', irr='Artéria cerebral média.'),
    'giro-temporal-inferior': dict(lobo='temporal', ba='20', d='Abaixo do sulco temporal inferior; continua na face inferior até o sulco occipitotemporal.',
        irr='Artéria cerebral média (face lateral) e cerebral posterior (face inferior).'),
    'giro-fusiforme': dict(lobo='temporal', ba='37 (e parte das áreas 20 e 36)',
        d='Giro occipitotemporal lateral, na face inferior, entre o sulco occipitotemporal (lateral) e o sulco colateral (medial).',
        irr='Artéria cerebral posterior.', cl='Lesão bilateral: prosopagnosia (incapacidade de reconhecer faces conhecidas).'),
    'giro-para-hipocampal': dict(lobo='limbico', ba='Área entorrinal (28 e 34) na parte anterior; 35 e 36',
        d='Face inferior e medial do lobo temporal, medial ao sulco colateral; a parte anterior curva-se como úncus. Continua com o giro do cíngulo pelo istmo.',
        irr='Artéria cerebral posterior (e corióidea anterior no úncus).', cl='Porta de entrada do hipocampo: lesões contribuem para déficits de memória; a área entorrinal é das primeiras afetadas na doença de Alzheimer. Herniação do úncus comprime o nervo oculomotor e o mesencéfalo.'),
    'giro-do-cingulo': dict(lobo='limbico', ba='24, 32 e 33 (anterior); 23 e 31 (posterior)',
        d='Face medial, contornando o corpo caloso: entre o sulco do corpo caloso e o sulco do cíngulo (e o sulco subparietal atrás).',
        irr='Artéria cerebral anterior (ramos pericalosos e calosomarginais); a parte posterior e o istmo recebem ramos da cerebral posterior.', cl='Lesão anterior bilateral: apatia e mutismo acinético. O giro do cíngulo pode herniar sob a foice do cérebro (herniação subfalcina).'),
    'lobo-occipital': dict(lobo='occipital', ba='17 (visual primária, nos lábios do sulco calcarino), 18 e 19 (associação visual)',
        d='No modelo, o lobo occipital é uma malha única: cúneo, giro lingual e o sulco calcarino entre eles não são separados.',
        irr='Artéria cerebral posterior (ramo calcarino); o polo occipital pode receber ramos da cerebral média.', cl='Lesão da área 17: hemianopsia homônima contralateral; na oclusão da cerebral posterior a visão macular costuma ser preservada.'),
    'insula': dict(lobo='insular', ba='',
        d='Giros curtos (adiante) e giro longo (atrás), no fundo do sulco lateral, coberta pelos opérculos; contornada pelo sulco circular da ínsula. Para vê-la no atlas, oculte os giros frontal inferior, pré e pós-central, supramarginal e temporal superior, ou use um corte.',
        irr='Artéria cerebral média (ramos insulares, segmento M2).'),
    'giros-orbitais': dict(lobo='frontal', ba='11 e 12',
        d='Face inferior (orbital) do lobo frontal. O giro reto fica medial ao sulco olfatório, onde repousam o bulbo e o trato olfatórios. No modelo, giros orbitais e giro reto dos dois lados formam uma malha só.',
        irr='Artéria cerebral anterior (giro reto e parte medial) e cerebral média (parte lateral).', cl='Lesão orbitofrontal: desinibição, impulsividade e alteração do comportamento social. Meningioma do sulco olfatório: anosmia.'),
}

SULCOS = {
    'sulco-central': dict(d='Começa na margem superior do hemisfério (com um pequeno trecho na face medial, no lóbulo paracentral) e desce obliquamente para a frente, quase até o sulco lateral. Separa o lobo frontal do parietal: adiante o giro pré-central (motor), atrás o pós-central (sensitivo).',
        cl='Referência para localizar o córtex motor em neuroimagem e em neurocirurgia (mapeamento cortical).'),
    'sulco-pre-central': dict(d='Paralelo ao sulco central e adiante dele; limita o giro pré-central. Dele partem para a frente os sulcos frontais superior e inferior.'),
    'sulco-frontal-superior': dict(d='Parte do sulco pré-central para a frente, separando os giros frontais superior e médio.'),
    'sulco-frontal-inferior': dict(d='Parte do sulco pré-central para a frente, separando os giros frontais médio e inferior.'),
    'sulco-pos-central': dict(d='Paralelo ao sulco central e atrás dele; limita o giro pós-central. Costuma continuar com o sulco intraparietal.'),
    'sulco-intraparietal': dict(d='Corre para trás a partir do sulco pós-central e separa o lóbulo parietal superior do inferior (giros supramarginal e angular).'),
    'sulco-lateral': dict(d='Começa na face inferior e sobe para a face súpero-lateral, separando o lobo temporal (abaixo) dos lobos frontal e parietal (acima). Tem ramos anterior, ascendente e posterior; no seu fundo está a ínsula. No modelo a linha marca a fronteira entre o giro temporal superior e os opérculos.',
        cl='Por ele corre a artéria cerebral média (segmentos M1 e M2): referência em neurocirurgia vascular (aneurismas da bifurcação da cerebral média).'),
    'sulco-temporal-superior': dict(d='Paralelo ao sulco lateral, separa os giros temporais superior e médio; sua extremidade posterior termina no giro angular.'),
    'sulco-temporal-inferior': dict(d='Separa os giros temporais médio e inferior; frequentemente interrompido.'),
    'sulco-do-cingulo': dict(d='Na face medial, paralelo ao corpo caloso: separa o giro do cíngulo do giro frontal medial e do lóbulo paracentral. Atrás sobe para a margem superior como ramo marginal, que limita o pré-cúneo adiante.'),
    'sulco-subparietal': dict(d='Continuação posterior do sulco do cíngulo abaixo do pré-cúneo; separa o giro do cíngulo do pré-cúneo.'),
    'sulco-do-corpo-caloso': dict(d='Entre o corpo caloso e o giro do cíngulo; atrás contorna o esplênio e continua como sulco do hipocampo.'),
    'sulco-parieto-occipital': dict(d='Na face medial, desce da margem superior até encontrar o sulco calcarino (formando um Y); separa o pré-cúneo (lobo parietal) do cúneo (lobo occipital). No modelo é a fronteira medial entre o lóbulo parietal superior/pré-cúneo e o lobo occipital.'),
    'sulco-colateral': dict(d='Na face inferior, entre o sulco calcarino e o sulco do hipocampo: separa o giro para-hipocampal (medial) do giro occipitotemporal lateral (fusiforme) e, atrás, o giro lingual. Pode continuar adiante como sulco rinal, que separa a parte mais anterior do giro para-hipocampal do resto do lobo temporal (paleocórtex medial, neocórtex lateral). O sulco do hipocampo separa o giro para-hipocampal do úncus.'),
    'sulco-occipitotemporal': dict(d='Na face inferior, separa o giro occipitotemporal lateral (fusiforme) do giro temporal inferior.'),
    'sulco-circular-da-insula': dict(d='Contorna a ínsula e a separa dos opérculos frontal, parietal e temporal. Fica escondido no fundo do sulco lateral: para vê-lo, oculte os opérculos (ou deixe o córtex translúcido) ou use um corte coronal.'),
}

CAMADAS = [
    dict(id='cortex', n='Córtex (giros)', ks=['giro-frontal-superior', 'giro-frontal-medio', 'giro-frontal-inferior', 'giro-pre-central', 'giro-pos-central', 'lobulo-parietal-superior', 'giro-supramarginal', 'giro-angular', 'lobo-occipital', 'giro-temporal-superior', 'giro-temporal-medio', 'giro-temporal-inferior', 'giro-fusiforme', 'giro-para-hipocampal', 'giro-do-cingulo', 'insula', 'giros-orbitais']),
    dict(id='branca', n='Substância branca e cápsula interna', ks=['substancia-branca', 'capsula-interna']),
    dict(id='comissuras', n='Corpo caloso e comissuras', ks=['corpo-caloso', 'comissura-anterior', 'comissura-posterior', 'septo-pelucido', 'lamina-terminal']),
    dict(id='base', n='Núcleos da base', ks=['nucleo-caudado', 'putame', 'globo-palido']),
    dict(id='limbico', n='Hipocampo, amígdala e fórnice', ks=['hipocampo', 'corpo-amigdaloide', 'fornice', 'estria-terminal']),
    dict(id='diencefalo', n='Diencéfalo', ks=['talamo', 'hipotalamo', 'epitalamo', 'metatalamo', 'pineal']),
    dict(id='ventriculos', n='Ventrículos e plexo corioide', ks=['ventriculos', 'plexo-corioide', 'medula-espinal']),
    dict(id='tronco', n='Tronco encefálico', ks=['mesencefalo', 'ponte', 'bulbo']),
    dict(id='cerebelo', n='Cerebelo', ks=['cerebelo']),
    dict(id='optica', n='Vias ópticas', ks=['nervo-optico', 'quiasma-optico', 'trato-optico']),
]

# Cortes clássicos: posição tirada do centro de uma estrutura do modelo (ref) no eixo do corte
CORTES = [
    dict(id='mediano', n='Sagital mediano', eixo='x', ref=['corpo-caloso'], off=0, manter=-1,
         d='Face medial do hemisfério direito com corpo caloso, septo pelúcido, fórnice, tálamo, III ventrículo, aqueduto, tronco encefálico, IV ventrículo e cerebelo cortados ao meio.'),
    dict(id='parassagital', n='Sagital pelo putame', eixo='x', ref=['putame', 'D'], off=0, manter=1,
         d='Corte sagital que passa pelo putame direito, visto pelo lado lateral: putame e globo pálido, núcleo caudado, ventrículo lateral com o plexo corioide, hipocampo e corpo amigdaloide no lobo temporal, substância branca e os giros cortados em volta.'),
    dict(id='coronal-comissura', n='Coronal pela comissura anterior', eixo='z', ref=['comissura-anterior'], off=0, manter=-1,
         d='Cabeça do núcleo caudado, putame e globo pálido separados pela cápsula interna, cornos frontais dos ventrículos laterais, septo pelúcido, corpo caloso e lobo temporal com o corpo amigdaloide.'),
    dict(id='coronal-mamilar', n='Coronal pelos corpos mamilares', eixo='z', ref=['hipotalamo', 'Corpo mamilar'], off=0, manter=-1,
         d='Tálamo, III ventrículo, hipotálamo e corpos mamilares, núcleos da base, cápsula interna, corpo do ventrículo lateral e hipocampo no lobo temporal.'),
    dict(id='horizontal-base', n='Horizontal pelos núcleos da base', eixo='y', ref=['putame'], off=0, manter=-1,
         d='Núcleo caudado, putame e globo pálido, tálamo, III ventrículo, ventrículos laterais, fórnice, ínsula e corpo caloso. No encéfalo real a cápsula interna aparece em V aberto para fora (ramo anterior, joelho e ramo posterior); no modelo só o ramo anterior é uma peça própria.'),
    dict(id='horizontal-semioval', n='Horizontal acima do corpo caloso', eixo='y', ref=['corpo-caloso'], off='topo+8', manter=-1,
         d='Centro semioval: grande massa de substância branca do hemisfério, envolvida pelo córtex dos giros.'),
]

def main():
    fn = f'{R}/data/encefalo.json'
    cur = json.load(open(fn)) if os.path.exists(fn) else {}
    cur.update(fonte='Machado, Neuroanatomia Funcional; Moore, Anatomia Orientada para a Clínica. Linhas dos sulcos e áreas tiradas das malhas BodyParts3D (oficina/sulcos.py).',
               lobos=LOBOS, areas=AREAS, giros=GIROS, fichas_sulcos=SULCOS, camadas=CAMADAS, cortes=CORTES)
    json.dump(cur, open(fn, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('ok', len(GIROS), 'giros', len(SULCOS), 'sulcos')

if __name__ == '__main__':
    main()
