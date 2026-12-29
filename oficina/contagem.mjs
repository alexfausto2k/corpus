// Conta as questões que o gerador consegue montar, por sistema, região e formato: data/contagem.json, usado pelo montador de simulados.
// Rode de novo quando mudar o banco ou js/quizgen.js: node oficina/contagem.mjs (leva uns 10 s; fazer isso no aparelho travaria a tela).
import fs from 'fs';
process.chdir(new URL('..', import.meta.url).pathname);
globalThis.fetch = async p => ({ ok: fs.existsSync(p), status: 404, json: async () => JSON.parse(fs.readFileSync(p)), text: async () => fs.readFileSync(p, 'utf8') }); globalThis.document = { querySelector: () => null, addEventListener() { } }; globalThis.addEventListener = () => { }; // quizgen.js usa as regras de js/guia.js, que lê o estado do estudante
let s = 7; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; // mesmo resultado a cada vez
const { generate, REGIONS } = await import('../js/quizgen.js');
const C = {}, regs = {}, formato = q => q.id.startsWith('g:') ? (q.img ? 'img' : q.tipo) : q.tipo === 'mc' ? 'clin' : q.tipo;
for (const q of await generate({ n: 1e6, types: ['mc', 'vf', 'img', 'clin'] })) { const k = [q.sys, q.reg, formato(q)].join('|'); C[k] = (C[k] || 0) + 1; }
// a associação tem um sorteio próprio, dentro de cada região; as escritas (nervoso, esquelético) entram uma vez só
const vistas = new Set(); for (const r of ['ms', 'mi', 'tr', 'cp', 'neuro']) for (const q of await generate({ n: 1e6, regs: [r], types: ['assoc'] })) { if (vistas.has(q.id)) continue; vistas.add(q.id); const k = [q.sys, q.reg, 'assoc'].join('|'); C[k] = (C[k] || 0) + 1; }
// que regiões do banco cada região do montador abrange (a mesma regra do gerador, vista de fora)
for (const [r] of REGIONS) regs[r] = [...new Set((await generate({ n: 1e6, regs: [r], types: ['mc', 'vf', 'img', 'clin'] })).map(q => q.reg))];
fs.writeFileSync('data/contagem.json', JSON.stringify({ regs, q: Object.entries(C).map(([k, n]) => [...k.split('|'), n]) }));
console.log(Object.values(C).reduce((a, b) => a + b, 0), 'questões', regs); process.exit(0);
