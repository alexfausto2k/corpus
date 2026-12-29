"""Procura nomes nos resumos com o mesmo código do leitor (js/achar.js), num navegador sem tela.
mapa(nomes, so) → {nome: {módulo: [nota, peso, título da seção, trecho]}}. Usado por busca_termos.py, onde_resumo.py e testes/termos.py."""
import json, os
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
def mapa(pedidos):
    """pedidos: {chave: (nome, so, [módulos] ou None)}"""
    M = json.load(open(R + 'data/modules.json'))['mods']; docs = {m['id']: open(R + (m.get('doc') or m['html'])).read() for m in M if m.get('doc') or m.get('html')}
    with sync_playwright() as pw:
        b = pw.chromium.launch(); p = b.new_page()
        p.route('**/*', lambda r: r.abort()); p.set_content('<!doctype html><title>x</title>')
        r = p.evaluate('''async ([cod, docs, P]) => {
          const { acha, peso } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(cod)), O = {}, D = new DOMParser();
          for (const [m, h] of Object.entries(docs)) { const z = D.parseFromString(h, 'text/html').body;
            for (const [k, [n, so, onde]] of Object.entries(P)) { if (onde && !onde.includes(m)) continue; const { e, v, q } = acha(z, n, so); if (e) (O[k] ||= {})[m] = [v, peso(z, n), (e.closest('section')?.querySelector('h2')?.textContent || '').trim(), e.textContent.replace(/\\s+/g, ' ').trim().slice(0, 160), q]; } }
          return O; }''', [open(R + 'js/achar.js').read(), docs, pedidos]); b.close()
    return {k: r.get(k, {}) for k in pedidos}
