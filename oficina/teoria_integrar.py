"""Liga em data/modules.json o campo doc de todo módulo que já tem data/teoria/<id>.html e passa em teoria_check.
Uso: python3 oficina/teoria_integrar.py"""
import json, os, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(R, 'data/modules.json'); d = json.load(open(p, encoding='utf-8'))
lig = []
for m in d['mods']:
    f = os.path.join(R, 'data/teoria', m['id'] + '.html')
    if os.path.exists(f) and subprocess.run([sys.executable, os.path.join(R, 'oficina/teoria_check.py'), m['id']], capture_output=True).returncode == 0:
        if m.get('doc') != f'data/teoria/{m["id"]}.html': m['doc'] = f'data/teoria/{m["id"]}.html'; lig.append(m['id'])
txt = open(p, encoding='utf-8').read()
json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('ligados:', lig)
