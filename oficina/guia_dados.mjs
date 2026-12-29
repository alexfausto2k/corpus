// Gera js/guia_dados.js: os 36 módulos com minutos de leitura e quantos cartões, fotos e questões cada um tem no Guia de estudos.
// Assim o Início monta o dia sem esperar o banco de cartões. Rode ao mudar cartões, fotos, questões, módulos ou as regras de js/guia.js:
//   node oficina/guia_dados.mjs   (construir_pwa.py já chama; ~3 s)     --confere: não grava, só diz se está em dia
import fs from 'node:fs';
import { srs, bank } from './testes/base.mjs';
const { conjuntos, modsDe, camada, escrita } = await import('../js/guia.js'), { generate } = await import('../js/quizgen.js'), R = new URL('../', import.meta.url);
const RF = JSON.parse(fs.readFileSync(new URL('guia_rf.json', import.meta.url))), MD = JSON.parse(fs.readFileSync(new URL('data/modules.json', R))).mods, O = MD.map(m => ({ id: m.id, t: m.t, min: m.min, cat: m.cat, nt: 0, np: 0, q: 0, lab: 0, rf: RF[m.id] || 0 })), por = new Map(O.map(m => [m.id, m]));
fs.writeFileSync(new URL('js/guia_dados.js', R), fs.readFileSync(new URL('js/guia_dados.js', R))); // falha cedo se não der para gravar
const { MODS } = await import('../js/guia_dados.js'); const atual = JSON.stringify(MODS);
MODS.length = 0; MODS.push(...O); // conjuntos() trabalha sobre a lista de módulos
const { X } = await conjuntos(bank), erros = []; for (const [id, x] of X) { por.get(id).nt = x.T.length; por.get(id).np = x.P.length; }
for (const c of bank) { const L = modsDe(c); if (!L.length || L.some(m => !por.has(m))) erros.push(c.id); if (/^(lab|prc):/.test(c.id)) for (const m of L) if (por.has(m)) por.get(m).lab++; }
for (const m of O) if (!m.lab) m.lab = bank.filter(c => c.img && camada(c) === 'a' && modsDe(c)[0] === m.id).length; // sem foto da turma, a estação usa as imagens do nosso Atlas (estacoes() em js/views/lab.js)
let s = 7; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const C = new Map(bank.map(c => [c.id, c])), vistas = new Set();
for (const q of await generate({ n: 1e6, types: ['mc', 'vf', 'clin'] })) {
  const L = /^g:|^gt/.test(q.id) ? modsDe(C.get(srs.cartoesDe(q, null)[0]) || { id: '', reg: '', cat: '', grp: '' }) : [escrita(q)].filter(Boolean); if (!L.length) { erros.push('questão ' + q.id); continue; }
  for (const m of L) { const k = m + srs.cartoesDe(q, null)[0]; if (q.id.startsWith('g:') && vistas.has(k)) continue; vistas.add(k); por.get(m).q++; } // a mesma pergunta em dois formatos conta uma vez
}
if (erros.length) { console.error('sem módulo:', erros.length, erros.slice(0, 10)); process.exit(1); }
if (process.argv.includes('--confere')) { const ok = JSON.stringify(O) === atual; console.log(ok ? 'guia_dados.js em dia' : 'guia_dados.js desatualizado: rode node oficina/guia_dados.mjs'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(new URL('js/guia_dados.js', R), `// Gerado por oficina/guia_dados.mjs: não edite. nt cartões de texto, np fotos (uma por estrutura), q questões, lab estações de prova prática, rf a revisão final do resumo (de, até, em %)\nexport const MODS = [\n${O.map(m => '  ' + JSON.stringify(m)).join(',\n')}\n];\n`);
console.log(O.map(m => `${m.id} ${m.nt}/${m.np}/${m.q}/${m.lab}`).join(' · ')); process.exit(0);
