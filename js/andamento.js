// Guarda um simulado ou uma prova prática em andamento neste aparelho, fora do estado principal do estudante.
const K = 'corpus-andamento-', VALE = 14 * 864e5;
export const andamento = nome => ({
  le() { try { const x = JSON.parse(localStorage.getItem(K + nome)); return x && Date.now() - x.t < VALE ? x : null; } catch { return null; } },
  grava(o) { try { localStorage.setItem(K + nome, JSON.stringify({ ...o, t: Date.now() })); } catch { } },
  apaga() { try { localStorage.removeItem(K + nome); } catch { } }
});
// Relógio que só anda com a tela à vista: ligação, troca de aba ou aparelho bloqueado não gastam o tempo da prova.
export function relogio(passa) {
  let ant = Date.now(); const volta = () => { ant = Date.now(); };
  const id = setInterval(() => { const agora = Date.now(), d = Math.min(2, (agora - ant) / 1000); ant = agora; if (!document.hidden) passa(d); }, 500);
  document.addEventListener('visibilitychange', volta);
  return () => { clearInterval(id); document.removeEventListener('visibilitychange', volta); };
}
export const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
