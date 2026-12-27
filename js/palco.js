// Palco das telas de Praticar: uma peça grande que troca conforme o baralho em foco. Cada cena é montada uma vez e as trocas são só opacidade.
// Por cima delas entra o 3D (js/giro.js): a peça gira e o nome aparece; as imagens ficam enquanto ele não chega ou se o aparelho não tiver 3D.
//   const p = palco(host, { ao: região => …, passa: região|null => … });  p.mostra({ m: 'ms' }) · { o: 'cr' } · { f: 'cardiovascular' } · { img } · null apaga
// A Teoria traz a própria camada de imagem em `base`: { mostra(q) → promessa que espera a imagem, limpa(), solta() }; q vem na cena. As outras opções seguem para o giro.
import { load, peca, fonte } from './core.js';
import { corpo } from './corpo.js';
import { giro } from './giro.js';

export function palco(host, { ao = null, passa = null, base = null, ...motor } = {}) {
  const C = new Map(); let vez = 0, vivo = true, ult = null, tL = 0, detido = false; const G = giro(host, { ...motor, ao, aoCair: () => ult && P.mostra(ult) });
  // com o 3D no lugar, as imagens que ficaram por baixo saem da memória
  const solta1 = c => { c.fora = true; c.c && c.c.solta(); c.e._ro && c.e._ro.disconnect(); c.e.remove(); }, limpa = () => { clearTimeout(tL); tL = setTimeout(() => { if (vivo && host.classList.contains('com3d')) { C.forEach(solta1); C.clear(); base && base.limpa(); } }, 1200); };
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
  // põe a imagem da cena, já carregada; vale: esta ainda é a cena pedida
  const imagem = async (s, vale) => {
    if (base) { if (!s.q) return false; await base.mostra(s.q); return true; }
    const k = s.m !== undefined ? 'm' : s.o !== undefined ? 'o' : s.f ? 'f:' + s.f : s.img ? 'i:' + s.img : ''; if (!k) return false; const c = C.get(k) || cria(k);
    try { await c.vai; } catch (e) { C.delete(k); c.e.remove(); throw e; } // sem rede: fica a cena anterior
    if (!vale()) return false; const q = s.m !== undefined ? s.m : s.o;
    if (q !== undefined && c.c) { const L = [q].flat(); if (c.uma) c.c.vira(L.length > 1 ? 'f' : c.c.melhor(L[0])); c.c.acende(L.length > 1 ? Object.fromEntries(L.map(x => [x, s.n || .6])) : L); }
    for (const [, x] of C) x.e.classList.toggle('on', x === c); return true;
  };
  const P = {
    // tres = false: só a imagem, por enquanto. Nas trocas o que está na tela só sai quando o seguinte está pronto
    async mostra(s, tres = true) {
      if (!vivo) return; const my = ++vez, tem = host.classList.contains('com3d'); clearTimeout(tL); ult = s;
      if (!s) { G.some(); if (base) base.limpa(); else for (const [, x] of C) x.e.classList.remove('on'); return; }
      let ok = false; const quente = tres && G.quente(s), abre = () => G.mostra(s).then(x => { if (x && my === vez) { ok = true; host.classList.remove('vazia'); limpa(); } return x; }), vai = tres ? abre() : Promise.resolve(false), vale = () => my === vez && vivo && !ok; if (!tres && !tem) G.some();
      // modelo demorado: a imagem da cena nova entra no lugar do 3D da anterior, e o 3D volta quando chegar
      let demora = false; const espera = r => setTimeout(() => { if (detido && tem && vale()) return espera(r); demora = !ok; r(false); }, 1500); // em pausa (página rolando) o 3D não anda: não é demora
      if (tem || quente) { if (await Promise.race([vai, new Promise(espera)])) return; if (!vale()) return; }
      const deu = await imagem(s, vale).catch(() => false); if (!vale()) return; if (deu) host.classList.remove('vazia'); else if (tres) vai.then(x => { if (!x && my === vez && vivo && host.getBoundingClientRect().bottom > 0) host.classList.add('vazia'); }); /* nem 3D nem imagem: a abertura do celular se recolhe */ if (!tem) return;
      if (deu || !demora) { G.some(); if (demora) abre(); } else if (!await vai && vale()) G.some(); // sem imagem: espera o 3D; se ele também falhar, a peça de outra cena não fica
    },
    quente: s => G.quente(s), pausa(b) { detido = !!b; G.pausa(b); },
    solta() { vivo = false; clearTimeout(tL); G.solta(); C.forEach(solta1); base && base.solta(); }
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
