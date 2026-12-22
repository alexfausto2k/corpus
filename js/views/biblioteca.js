// Materiais e Biblioteca: resumos, módulos, materiais enviados pela monitoria e arquivos pessoais.
import { $, $$, esc, toast, modal, uid, fmtAgo } from '../core.js';
import { S } from '../store.js';

const TIPOS = ['PDF', 'Resumo', 'Apostila', 'Atlas de imagens', 'Material de monitoria', 'Roteiro de aula prática', 'Material do professor'];
const SIST = ['Geral', 'Esquelético', 'Articular', 'Muscular', 'Nervoso', 'Cardiovascular', 'Respiratório', 'Digestório', 'Urinário', 'Genital masculino', 'Genital feminino', 'Endócrino', 'Linfático', 'Sentidos'];
const BUILT = [
  { t: 'Resumo · Sistema Genital Masculino', tipo: 'Resumo', sis: 'Genital masculino', reg: 'Pelve e períneo', url: 'docs/Resumo_Sistema_Genital_Masculino.pdf', d: 'PDF do seu Módulo Gênito-Urinário' },
  { t: 'Resumo · Sistema Urinário', tipo: 'Resumo', sis: 'Urinário', reg: 'Abdome e pelve', url: 'docs/Resumo_Sistema_Urinario.pdf', d: 'PDF do seu Módulo Gênito-Urinário' },
  { t: 'Resumo · Sistema Genital Feminino', tipo: 'Resumo', sis: 'Genital feminino', reg: 'Pelve e períneo', url: 'docs/Resumo_Sistema_Genital_Feminino.pdf', d: 'PDF do seu Módulo Gênito-Urinário' }
];

function idb() { return new Promise((res, rej) => { const r = indexedDB.open('corpus-bib', 1); r.onupgradeneeded = () => r.result.createObjectStore('m', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbAll() { try { const d = await idb(); return await new Promise(r => { const q = d.transaction('m').objectStore('m').getAll(); q.onsuccess = () => r(q.result || []); q.onerror = () => r([]); }); } catch { return []; } }
async function idbPut(o) { const d = await idb(); return new Promise((r, j) => { const t = d.transaction('m', 'readwrite'); t.objectStore('m').put(o); t.oncomplete = r; t.onerror = () => j(t.error); }); }
async function idbDel(id) { const d = await idb(); return new Promise(r => { const t = d.transaction('m', 'readwrite'); t.objectStore('m').delete(id); t.oncomplete = r; }); }

export async function render(v) {
  let shared = [];
  if (S.db) { try { const s = await Promise.race([S.db.collection('materiais').get(), new Promise(r => setTimeout(() => r(null), 8000))]); if (s) shared = s.docs.map(d => { const x = d.data() || {}; const url = String(x.url || ''); return { id: d.id, t: String(x.t || 'Material'), tipo: String(x.tipo || 'PDF'), sis: String(x.sis || 'Geral'), reg: String(x.reg || ''), assunto: String(x.assunto || ''), url: url.startsWith('/_blob/') || url.startsWith('https://') ? url : '', size: +x.size || 0, t0: +x.t0 || 0, src: 'db' }; }).filter(x => x.url); } catch (e) { console.warn(e); } }
  const local = (await idbAll()).map(x => ({ ...x, url: URL.createObjectURL(x.blob), src: 'local' }));
  const items = [...BUILT.map(b => ({ ...b, src: 'built' })), ...shared, ...local];
  v.innerHTML = `<h1>Biblioteca</h1>
  <div class="cab" style="margin:28px 0 24px"><input class="in" id="bq" type="search" placeholder="Buscar material" aria-label="Buscar material"><select class="in" id="bt" aria-label="Tipo"><option value="">Todos os tipos</option>${TIPOS.map(t => `<option>${t}</option>`).join('')}</select><select class="in" id="bs" aria-label="Sistema"><option value="">Todos os sistemas</option>${SIST.map(t => `<option>${t}</option>`).join('')}</select><button class="btn g" id="up">Enviar material</button></div>
  <div id="bl"></div>
  <h2 style="margin:56px 0 10px">Referências</h2>
  <ul class="refs"><li>Moore KL, Dalley AF, Agur AMR. <i>Anatomia Orientada para a Clínica</i>. 7ª ed. Guanabara Koogan.</li><li>Machado A, Haertel LM. <i>Neuroanatomia Funcional</i>. 4ª ed. Atheneu.</li><li>Sobotta. <i>Atlas de Anatomia Humana</i>, vol. 2. Guanabara Koogan.</li><li>Netter FH. <i>Atlas de Anatomia Humana</i>. 7ª ed. Elsevier (citado nas aulas).</li><li>Aulas de Anatomia Humana da Faculdade de Medicina da UFC (Profs. Erivan Façanha, Miguel Leitão, Delane Gondim e equipe).</li><li>BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japão (modelos do Atlas 3D).</li></ul><p class="mut sm">Os livros não são redistribuídos aqui; use seus exemplares.</p>`;
  const paint = () => {
    const q = $('#bq', v).value.toLowerCase(), t = $('#bt', v).value, s = $('#bs', v).value;
    const f = items.filter(x => (!q || (x.t + ' ' + (x.assunto || '') + ' ' + (x.reg || '')).toLowerCase().includes(q)) && (!t || x.tipo === t) && (!s || x.sis === s));
    $('#bl', v).innerHTML = f.length ? f.map(x => `<div class="dk"><a class="lin" href="${esc(x.url)}" target="_blank" rel="noopener"><b>${esc(x.t.replace(/^Resumo · /, ''))}</b><span>${esc(x.tipo)}${x.src === 'db' ? ', da monitoria' : x.src === 'local' ? ', só neste navegador' : ''}</span></a>${(x.src === 'db' && S.canEdit) || x.src === 'local' ? `<button class="btn g s" data-del="${esc(x.id)}" data-src="${x.src}" aria-label="Excluir ${esc(x.t)}">Excluir</button>` : ''}</div>`).join('') : '<p class="mut" style="margin:20px 0">Nenhum material com esses filtros.</p>';
    $$('[data-del]', v).forEach(b => b.onclick = async () => { try { if (b.dataset.src === 'db') await S.db.doc('materiais/' + b.dataset.del).delete(); else await idbDel(b.dataset.del); toast('Material removido'); render(v); } catch { toast('Não foi possível remover'); } });
  };
  ['bq', 'bt', 'bs'].forEach(id => $('#' + id, v).oninput = paint);
  paint();
  $('#up', v).onclick = () => upload(v);
}

async function upload(v) {
  let assets = null; try { assets = S.canEdit ? await Promise.race([window.claude?.use?.('assets'), new Promise(r => setTimeout(() => r(null), 8000))]) : null; } catch { }
  const shared = !!(assets && S.db && S.canEdit);
  const m = modal(`<h2>Enviar material</h2><p class="mut sm">${shared ? 'O arquivo ficará disponível para toda a turma.' : 'Sem permissão de monitor nesta visualização: o arquivo fica só neste navegador.'}</p><div class="grid" style="margin:14px 0">
  <label class="f">Arquivo<input type="file" class="in" id="mf" accept=".pdf,image/*,.md,.txt,.csv"></label>
  <label class="f">Título<input class="in" id="mt"></label>
  <div class="grid g2"><label class="f">Tipo<select class="in" id="mty">${TIPOS.map(t => `<option>${t}</option>`).join('')}</select></label><label class="f">Sistema<select class="in" id="ms">${SIST.map(t => `<option>${t}</option>`).join('')}</select></label></div>
  <div class="grid g2"><label class="f">Região<input class="in" id="mr" placeholder="Ex.: Membro superior"></label><label class="f">Assunto<input class="in" id="ma" placeholder="Ex.: Plexo braquial"></label></div></div>
  <div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="msv">Enviar</button></div>`);
  m.el.querySelector('#mf').onchange = e => { const f = e.target.files[0]; if (f && !m.el.querySelector('#mt').value) m.el.querySelector('#mt').value = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '); };
  m.el.querySelector('#msv').onclick = async () => {
    const f = m.el.querySelector('#mf').files[0]; if (!f) return toast('Escolha um arquivo');
    if (f.size > 20e6) return toast('Arquivo acima de 20 MB');
    const meta = { t: m.el.querySelector('#mt').value.trim() || f.name, tipo: m.el.querySelector('#mty').value, sis: m.el.querySelector('#ms').value, reg: m.el.querySelector('#mr').value.trim(), assunto: m.el.querySelector('#ma').value.trim(), size: f.size, t0: Date.now() };
    const b = m.el.querySelector('#msv'); b.disabled = true; b.innerHTML = '<span class="spin"></span>Enviando…';
    try {
      if (shared) { const a = await assets.upload(f); await S.db.collection('materiais').doc(uid()).set({ ...meta, url: '/_blob/' + a.id, assetId: a.id }); }
      else await idbPut({ ...meta, id: uid(), blob: f });
      toast('Material enviado'); m.close(); render(v);
    } catch (e) { console.error(e); toast('Falha no envio'); b.disabled = false; b.textContent = 'Enviar'; }
  };
}
