// Configurações: perfil, tema, ritmo de estudo, conta, dados e créditos.
import { $, esc, ic, toast, modal } from '../core.js';
import { seletor } from '../tema.js';
import { S, save, mergeIn, resetAll, syncNow } from '../store.js';

export async function render(v) {
  const st = S.st;
  v.innerHTML = `<h1>Configurações</h1>
  <div class="cfg">
    <section><h2>Perfil</h2><label class="f">Como quer ser chamado<input class="in" id="nm" value="${esc(st.name)}" placeholder="${esc(S.me && S.me.name ? S.me.name : 'Seu nome')}"></label></section>
    <section><h2>Aparência</h2><div id="tema"></div></section>
    <section><h2>Ritmo de estudo</h2><div class="grid">
      <label class="f">Flashcards novos por dia<input class="in" type="number" min="0" max="200" id="np" value="${st.settings.newPerDay}"></label>
      <button class="btn p" id="sv" style="justify-self:start">Salvar</button></div></section>
    <section><h2>Conta e acesso</h2><div class="kv">
      ${S.cloud ? `<div><b>Login</b>${S.uid ? `Conectado como ${esc((S.me && (S.me.email || S.me.name)) || 'você')}. O progresso deste aparelho é mesclado com o da nuvem (ao abrir, ao voltar para a aba e a cada minuto). <div class="row" style="margin-top:8px"><button class="btn" id="syn">Sincronizar agora</button><button class="btn g" id="lo">Sair</button></div>` : `Entre com o Google para ter o mesmo progresso no iPad, no computador e no celular. O que você já estudou neste aparelho é mantido e juntado à conta. <div style="margin-top:8px"><button class="btn p" id="li">Entrar com Google</button></div>`}</div>` : ''}
      <div><b>Onde seu progresso fica salvo</b>${S.cloud ? (S.uid ? 'Na nuvem, ligado ao seu login do Google, e uma cópia neste navegador.' : 'Só neste navegador, até você entrar com o Google.') : S.mode === 'conta' ? 'Na sua conta. Abra a plataforma pelo Claude com a mesma conta no iPad e no computador: o progresso é mesclado automaticamente (ao abrir, ao voltar para a aba e a cada minuto), então estudar nos dois não apaga nada. <button class="btn" id="syn" style="margin-top:8px">Sincronizar agora</button>' : 'Só neste navegador. Para ter o mesmo progresso no iPad e no computador, abra a plataforma pelo Claude com a mesma conta nos dois (sincroniza sozinho). Fora do Claude, use Copiar backup em um aparelho e Importar backup no outro: os dois progressos são mesclados.'}</div>
      <div><b>Perfil de acesso</b>${S.canEdit ? 'Monitor (dono ou editor): pode publicar peças no Laboratório e materiais na Biblioteca para toda a turma.' : 'Estudante: estuda e salva o próprio progresso. Envios de peças e materiais ficam só neste navegador.'}</div></div></section>
    <section><h2>Seus dados</h2><p class="sm mut">Exporte para guardar uma cópia ou para juntar o progresso de dois aparelhos que não estão na mesma conta.</p><div class="row"><button class="btn" id="ex">Copiar backup</button><button class="btn" id="im">Importar backup</button><button class="btn badl" id="rs">Apagar progresso</button></div></section>
    <section><h2>Sobre</h2><p class="sm">Corpus, plataforma de estudos de anatomia humana. Conteúdo conferido com Moore (7ª ed.), Machado (4ª ed.) e as aulas de Anatomia da UFC. O conteúdo do sistema gênito-urinário, as fotos das peças e as questões de prova vêm do seu Módulo Gênito-Urinário.</p><p class="xs mut">Atlas 3D: BodyParts3D, © The Database Center for Life Science, licença Creative Commons Atribuição-CompartilhaIgual 2.1 Japão. Mitsuhashi N et al. Nucleic Acids Res. 2009;37:D782-5. Malhas simplificadas e traduzidas para esta plataforma. Renderização com Three.js (MIT).</p></section>
  </div>`;
  seletor($('#tema', v));
  $('#sv', v).onclick = () => { S.st.name = $('#nm', v).value.trim(); S.st.settings.newPerDay = Math.min(200, Math.max(0, Math.round(+$('#np', v).value || 0))); save(); toast('Configurações salvas'); };
  const li = $('#li', v); if (li) li.onclick = async () => { try { const { signIn } = await import('../cloud.js'); await signIn(); } catch (e) { toast('Não foi possível entrar: ' + (e.code || e.message || e)); } };
  const lo = $('#lo', v); if (lo) lo.onclick = async () => { const { signOut } = await import('../cloud.js'); await signOut(); toast('Você saiu. O progresso continua neste navegador.'); };
  const sy = $('#syn', v); if (sy) sy.onclick = async () => { await syncNow(); toast('Progresso sincronizado'); };
  $('#nm', v).onchange = () => { S.st.name = $('#nm', v).value.trim(); save(); };
  $('#ex', v).onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(S.st)); toast('Backup copiado para a área de transferência'); } catch { const m = modal(`<h2>Backup</h2><p class="sm mut">Selecione e copie o texto abaixo.</p><textarea class="in" style="min-height:240px;font:12px var(--fm)">${esc(JSON.stringify(S.st))}</textarea><div class="row"><span class="sp"></span><button class="btn" data-close>Fechar</button></div>`, { wide: true }); } };
  $('#im', v).onclick = () => { const m = modal(`<h2>Importar backup</h2><p class="sm mut">Cole o texto do backup de outro aparelho. O progresso dos dois é mesclado: nada se perde, cada cartão e módulo fica com a versão mais recente.</p><textarea class="in" id="bk" style="min-height:200px;font:12px var(--fm)"></textarea><div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="go">Mesclar</button></div>`); m.el.querySelector('#go').onclick = () => { try { const o = JSON.parse(m.el.querySelector('#bk').value); if (!o || o.v !== 1 || typeof o.srs !== 'object') throw 0; mergeIn(o); m.close(); toast('Progresso mesclado'); render(v); } catch { toast('Texto de backup inválido'); } }; };
  $('#rs', v).onclick = () => { const m = modal(`<h2>Apagar todo o progresso?</h2><p class="mut">Flashcards, simulados, histórico e metas voltam ao zero. Não dá para desfazer.</p><div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn bad" id="go">Apagar</button></div>`); m.el.querySelector('#go').onclick = () => { resetAll(); m.close(); toast('Progresso apagado'); render(v); }; };
}
