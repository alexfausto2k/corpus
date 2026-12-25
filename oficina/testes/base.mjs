// Carrega o banco de cartões fora do navegador, para os testes: node oficina/testes/<teste>.mjs
import fs from 'node:fs';
const R = new URL('../../', import.meta.url), m = {};
globalThis.addEventListener = globalThis.dispatchEvent = () => { };
globalThis.document = { addEventListener() { }, visibilityState: 'hidden' };
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } } });
globalThis.setInterval = () => 0;
globalThis.fetch = async f => { try { const t = fs.readFileSync(new URL(f, R), 'utf8'); return { ok: true, json: async () => JSON.parse(t) }; } catch { return { ok: false, status: 404 }; } };
export const srs = await import('../../js/srs.js'), store = await import('../../js/store.js'), ans = await import('../../js/answer.js');
export const bank = await srs.buildBank();
