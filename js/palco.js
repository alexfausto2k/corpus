// Palco das telas de Praticar: uma peça grande que troca conforme o baralho em foco. Cada cena é montada uma vez e as trocas são só opacidade.
// Por cima delas entra o 3D (js/giro.js): a peça gira e o nome aparece; as imagens ficam enquanto ele não chega ou se o aparelho não tiver 3D.
//   const p = palco(host, { ao: região => …, passa: região|null => … });  p.mostra({ m: 'ms' }) · { o: 'cr' } · { f: 'cardiovascular' } · { img }
import { load, peca, fonte } from './core.js';
import { corpo } from './corpo.js';
import { giro } from './giro.js';

export function palco(host, { ao = null, passa = null } = {}) {
  const C = new Map(); let vez = 0, vivo = true, ult = null, tL = 0; const G = giro(host, { ao, aoCair: () => ult && P.mostra(ult) });
  // com o 3D no lugar, as imagens que ficaram por baixo saem da memória
  const solta1 = c => { c.fora = true; c.c && c.c.solta(); c.e._ro && c.e._ro.disconnect(); c.e.remove(); }, limpa = () => { clearTimeout(tL); tL = setTimeout(() => { if (vivo && host.classList.contains('com3d')) { C.forEach(solta1); C.clear(); } }, 1200); };
  const camada = k => { const e = document.createElement('div'); e.className = 'plc'; e.dataset.k = k; host.append(e); return e; };
  const cria = k => {
    const e = camada(k), c = { e };
    if (k === 'm' || k === 'o') {
      // painel estreito e alto mostra uma vista só, a que tem mais da região; os outros mostram frente e costas
      const uma = host.clientWidth < host.clientHeight * .7; c.uma = uma;
      c.vai = corpo(e, { tipo: k, vistas: uma ? ['f'] : ['f', 'c'], folga: host.clientHeight < 420 ? 14 : 28, ao: ao && (g => ao(g, k)), passa: passa && (g => passa(g, k)) }).then(x => { c.c = x; if (c.fora && x) x.solta(); });
    } else if (k.startsWith('f:')) e.classList.add('peca'), c.vai = peca(e, k.slice(2), { nome: false }).then(() => e.querySelector('img')?.decode().catch(() => { }));
    else { e.classList.add('rnd'); const im = new Image(); im.alt = ''; im.decoding = 'async'; im.draggable = false; c.vai = fonte(k.slice(2)).then(u => { im.src = u; e.append(im); return im.decode(); }); }
    C.set(k, c); return c;
  };
  const P = {
    async mostra(s) {
      if (!s || !vivo) return; const my = ++vez, tem = host.classList.contains('com3d'), quente = G.quente(s), tres = G.mostra(s); ult = s; clearTimeout(tL); tres.then(ok => ok && limpa());
      if (tem || quente) { if (await tres) return; if (my !== vez || !vivo) return; if (tem) G.some(); }
      const k = s.m !== undefined ? 'm' : s.o !== undefined ? 'o' : s.f ? 'f:' + s.f : s.img ? 'i:' + s.img : ''; if (!k) return; const c = C.get(k) || cria(k);
      try { await c.vai; } catch { C.delete(k); c.e.remove(); return; } // sem rede: fica a cena anterior
      if (my !== vez || !vivo || host.classList.contains('com3d')) return; const q = s.m !== undefined ? s.m : s.o;
      if (q !== undefined && c.c) { const L = [q].flat(); if (c.uma) c.c.vira(L.length > 1 ? 'f' : c.c.melhor(L[0])); c.c.acende(L.length > 1 ? Object.fromEntries(L.map(x => [x, s.n || .6])) : L); }
      for (const [, x] of C) x.e.classList.toggle('on', x === c);
    },
    solta() { vivo = false; clearTimeout(tL); G.solta(); C.forEach(solta1); }
  }; return P;
}
// liga as linhas da lista à peça: passar o ponteiro ou focar uma linha põe o baralho dela em cena
export function ligaLista(v, muda) {
  const f = e => { const a = e.target.closest?.('[data-d]'); a && muda(a.dataset.d); };
  v.addEventListener('focusin', e => { if (e.target.matches?.('a:focus-visible')) f(e); });
  if (matchMedia('(hover:hover)').matches) { let t; v.addEventListener('pointerover', e => { clearTimeout(t); if (e.target.closest?.('[data-d]')) t = setTimeout(() => f(e), 60); }); } // atravessar a lista depressa não pisca a peça
}
// seletor em texto, para telas estreitas; mostra só a seção escolhida
export const seletor = (L, cur) => `<div class="assu" role="group" aria-label="Assunto">${L.map(([k, n, h]) => `<button data-a="${k}" aria-pressed="${k === cur}">${n}${h ? `<span>${h}</span>` : ''}</button>`).join('')}</div>`;
