"""Ícones de linha da Teoria (sistemas e módulos) gravados em data/modules.json: 'icones' {nome: miolo do SVG 48×48} e 'ic' em cada item.
Fontes: Healthicons (domínio público), Lucide (ISC) e desenhos próprios. Uso: python3 oficina/icones_teoria.py <pasta com node_modules>"""
import json, re, sys, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = sys.argv[1] + '/node_modules/'
H = json.load(open(P + '@iconify-json/healthicons/icons.json'))['icons']
hi = lambda n: H[n + '-outline']['body']
L = lambda d: f'<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{d}</g>'
def lu(n):
    s = open(P + f'lucide-static/icons/{n}.svg').read(); s = re.sub(r'<!--.*?-->|\n', '', s); m = re.search(r'<svg[^>]*>(.*)</svg>', s).group(1)
    return f'<g transform="translate(4.8 4.8) scale(1.6)" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">{re.sub(r"  +", " ", m.strip())}</g>'
SIS = {'geral': 'body', 'esqueletico': 'bone', 'articular': 'joints', 'cardiovascular': 'heart-organ', 'respiratorio': 'lungs', 'digestorio': 'stomach', 'urinario': 'kidneys', 'genital-masc': 'testicles',
  'genital-fem': 'female-reproductive-system', 'nervoso': 'nerve', 'endocrino': 'thyroid', 'linfatico': 'lymph-nodes', 'sentidos': 'eyes', 'neuroanatomia': 'neurology', 'muscular': '@biceps-flexed', 'topografica': '#topo', 'seccional': '#corte'}
MOD = {'esqueleto-geral': 'skeleton', 'ossos-ms': 'bone-long', 'ossos-mi': 'bone', 'coluna-torax': 'spine', 'cranio': 'skull', 'articulacoes': 'joints', 'musculos-ms': '@biceps-flexed', 'musculos-mi': 'leg', 'musculos-tronco': '#abdome',
  'musculos-cabeca': 'head', 'sn-organizacao': 'nerve', 'medula': '#medula', 'snp': '#plexo', 'nervos-mi': 'foot', 'meninges-vasc': '#meninge', 'tronco-cerebelo': '#tronco', 'diencefalo-telencefalo': 'neurology', 'gu-urinario': 'kidneys',
  'gu-masc': 'testicles', 'gu-fem': 'female-reproductive-system', 'cardio-coracao': 'heart-organ', 'cardio-vasos': 'blood-vessel', 'respiratorio': 'lungs', 'digestorio-tubo': 'stomach', 'digestorio-anexos': 'liver', 'dg-parede': '#parede',
  'dg-boca': 'tooth', 'dg-embrio': 'fetus', 'endocrino': 'thyroid', 'linfatico': 'lymph-nodes', 'sentidos-olho': 'eyes', 'sentidos-orelha': 'ear', 'topo-cabeca-pescoco': 'ear-nose-throat', 'topo-membros': 'arm', 'topo-tronco': 'xray', 'seccional': '#corte'}
MEUS = {
  '#topo': L('<path d="M6 14V8a2 2 0 0 1 2-2h6M34 6h6a2 2 0 0 1 2 2v6M42 34v6a2 2 0 0 1-2 2h-6M14 42H8a2 2 0 0 1-2-2v-6"/><circle cx="24" cy="15" r="4"/><path d="M14 24h20M24 24v7M24 31l-5 8M24 31l5 8"/>'),
  '#corte': L('<ellipse cx="24" cy="24" rx="19" ry="14"/><ellipse cx="24" cy="24" rx="14.5" ry="9.8"/><circle cx="24" cy="29" r="3"/><path d="M24 32v3M15 21c0-2 1.8-3.4 4-3.4s3.4 1.6 3 3.4-2 3.6-4 3.6-3-1.600-3-3.600ZM29 18.500h4"/>'),
  '#abdome': L('<path d="M13 6c1 6 1.500 10 1 15s-2 10-1 21M35 6c-1 6-1.500 10-1 15s2 10 1 21"/><path d="M24 9v29M19 12c-1 0-1.500.600-1.500 1.500v20c0 3 2.500 6 6.500 7.500 4-1.500 6.500-4.500 6.500-7.500v-20c0-.900-.500-1.500-1.500-1.500M17.500 19h13M17.500 26h13"/>'),
  '#parede': L('<path d="M12 6c1 6 1.500 10 1 15s-2 9-2 21M36 6c-1 6-1.500 10-1 15s2 9 2 21"/><circle cx="24" cy="21" r="1.500"/><path d="M12 30l10 9M36 30l-10 9M19 6c1.500 2 3 3 5 3s3.500-1 5-3"/>'),
  '#medula': L('<path d="M24 11c-9.500 0-17 5.500-17 13s7.500 13 17 13 17-5.500 17-13-7.500-13-17-13Z"/><path d="M24 22.500c-1.500 0-2-1.500-3.500-3.500s-4-3-5-2 .500 3.500 1 6-1.500 6-.500 7.500 4.500.500 6-1.500 1-3.500 2-3.500 .500 1.500 2 3.500 5 3 6 1.500-1-5-.500-7.500 2-5 1-6-3.500 0-5 2-2 3.500-3.500 3.500Z"/><path d="M24 11v4M24 33v4"/>'),
  '#plexo': L('<path d="M6 9h7l8 7M6 18h7l8-2M6 30h7l8 4M6 39h7l8-5M21 16h6l7-6h8M27 16l8 8h7M21 34h6l8-10M27 34l7 4h8"/>'),
  '#meninge': L('<path d="M7 33c0-13 7.500-22 17-22s17 9 17 22"/><path d="M12 33c0-10 5-17 12-17s12 7 12 17"/><path d="M24 22s4.500 5.200 4.500 8.500a4.500 4.500 0 0 1-9 0C19.500 27.200 24 22 24 22Z"/><path d="M7 39h34"/>'),
  '#tronco': L('<path d="M16 6c0 4 1 6 1 8M29 6c0 4-1 5-1 8"/><path d="M17 14c-4 1-6 3.500-6 7s2 6 6 7c0 5 1 9 1 14M28 14v28"/><path d="M28 17c4-3 10-2 12.500 2s1.500 9-2 11-8 1-10.500-2M28 23h12M29 19.500c3 1.500 6 1.500 9.500-.500M29 26.500c3-1.500 6-1 9 1"/>'),
}
def corpo(n):
    s = MEUS[n] if n[0] == '#' else lu(n[1:]) if n[0] == '@' else hi(n)
    return re.sub(r'(\.\d+?)0+(?=\D)', r'\1', s) if n[0] == '#' else s
f = R + '/data/modules.json'; d = json.load(open(f))
for x in d['cats']: x['ic'] = SIS[x['id']].strip('@#')
for x in d['mods']: x['ic'] = MOD[x['id']].strip('@#')
d['icones'] = {n.strip('@#'): corpo(n) for n in sorted({*SIS.values(), *MOD.values()})}
json.dump(d, open(f, 'w'), ensure_ascii=False, indent=0); print(len(d['icones']), 'ícones', sum(map(len, d['icones'].values())) // 1024, 'KB')
