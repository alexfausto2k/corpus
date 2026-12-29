// App instalável, uso sem internet e versões novas (só fora do Claude). O trabalho pesado fica no sw.js, gerado por oficina/construir_pwa.py.
// A versão nova baixa em silêncio e só entra em momento seguro: ao trocar de tela fora de sessão ou prova, ao voltar para o app depois de um tempo ou logo ao abrir.
import { salvaJa } from './store.js';

const sw = navigator.serviceWorker, rede = navigator.connection || {};
let reg = null, tinha = !!sw.controller, trocou = false, indo = false, mexeu = false, enchendo = false;
export const guardado = { falta: null, mb: 0, tudo: false, essencial: !!sw.controller }; // falta: nº de arquivos ainda não salvos
const avisa = () => dispatchEvent(new Event('corpus-offline'));
// sessão de cartões, prova, janela aberta ou texto sendo digitado: não é hora de recarregar
const ocupado = () => { const a = document.activeElement; return document.body.matches('.sess,.quiz,.travado') || !!document.querySelector('.modal-bg,.pop') || !!(a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.value && a.type !== 'range' && a.type !== 'checkbox'); };
export const temNova = () => !indo && (trocou || !!(reg && reg.waiting && tinha)) && !ocupado();
// troca para a versão nova; devolve false se não deu (a tela segue normal e tenta-se de novo depois)
export async function atualiza() {
  if (!temNova()) return false; indo = true; salvaJa();
  if (!trocou) { const ok = new Promise(r => { sw.addEventListener('controllerchange', () => r(true), { once: true }); setTimeout(() => r(false), 2500); }); reg.waiting.postMessage({ t: 'assume' }); if (!await ok) { indo = false; return false; } }
  salvaJa(); location.reload(); return true;
}
// outra aba já trocou de versão e esta seguiu na antiga (estava em sessão): a tela pedida vem do código novo e pode não combinar com o que já está na memória.
// Uma tela que não abriu nessa hora se resolve recarregando, uma vez só
export function recarrega() {
  if (indo) return true; if (!trocou) return false; try { if (Date.now() - sessionStorage.getItem('corpus-recarga') < 30000) return false; sessionStorage.setItem('corpus-recarga', Date.now()); } catch { return false; }
  indo = true; salvaJa(); location.reload(); return true;
}

const pede = m => new Promise(ok => { const w = reg && reg.active; if (!w) return ok(null); const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data); setTimeout(() => ok(null), 120000); w.postMessage(m, [c.port2]); });
const livre = () => new Promise(ok => (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => setTimeout(ok, 250), { timeout: 4000 }));
// Wi-Fi ou computador: guarda tudo aos poucos. Dados móveis ou rede desconhecida: só os resumos e figuras; fotos, Atlas e PDFs ficam salvos ao abrir.
const farta = () => rede.type ? /wifi|ethernet/.test(rede.type) : matchMedia('(hover:hover) and (pointer:fine)').matches;
export async function enche(pedido) {
  if (pedido) { guardado.pedido = true; try { navigator.storage?.persist?.().catch(() => { }); } catch { } }
  if (enchendo) return; enchendo = true; let vazio = 0;
  try {
    for (; ;) {
      const poupa = rede.saveData || /2g|3g/.test(rede.effectiveType || ''), tudo = guardado.pedido || (!poupa && farta());
      const r = await pede({ t: 'guarda', n: poupa && !guardado.pedido || document.hidden || !navigator.onLine || document.body.matches('.quiz') ? 0 : 4, tudo }); if (!r) break;
      Object.assign(guardado, { falta: r.falta, mb: r.mb, tudo: r.falta === 0, essencial: true, lotou: !!r.lotou }); if (r.lotou) guardado.pedido = false; avisa(); if (r.lotou) break;
      if (!r.resta || (poupa && !guardado.pedido) || reg.waiting) break; if (!r.fez && ++vazio > 20) break; if (r.fez) vazio = 0; else await new Promise(ok => setTimeout(ok, 15000));
      await livre();
    }
  } catch { }
  enchendo = false;
}

export async function liga() {
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { mexeu = true; }, { once: true, passive: true, capture: true });
  sw.addEventListener('controllerchange', () => { if (tinha) trocou = true; tinha = true; guardado.essencial = true; avisa(); setTimeout(enche, 3000); });
  try { reg = await sw.register('sw.js', { updateViaCache: 'none' }); } catch { } if (!reg) return;
  // versão que já esperava desde a última visita: entra agora, antes de o estudante começar
  if (reg.waiting && !mexeu && performance.now() < 8000 && await atualiza()) return;
  let visto = Date.now(), saiu = 0; const procura = () => { visto = Date.now(); reg.update().catch(() => { }); };
  setTimeout(procura, 4000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { saiu = Date.now(); return; }
    const fora = saiu ? Date.now() - saiu : 0; if (Date.now() - visto > 30 * 60000) procura();
    // só em telas sem leitura aberta, para não perder o lugar
    if (fora > 5 * 60000 && !/-/.test(location.hash) && location.hash !== '#atlas' && temNova()) atualiza(); else setTimeout(enche, 5000);
  });
  if (reg.active) setTimeout(enche, 8000);
}
