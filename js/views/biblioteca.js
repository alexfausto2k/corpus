// Biblioteca: resumos em PDF, materiais da monitoria e arquivos guardados neste navegador.
import { $, $$, esc, toast, modal, uid, norm } from '../core.js';
import { S } from '../store.js';

const TIPOS = ['PDF', 'Resumo', 'Apostila', 'Atlas de imagens', 'Material de monitoria', 'Roteiro de aula prática', 'Material do professor'];
const SIST = ['Geral', 'Esquelético', 'Articular', 'Muscular', 'Nervoso', 'Cardiovascular', 'Respiratório', 'Digestório', 'Urinário', 'Genital masculino', 'Genital feminino', 'Endócrino', 'Linfático', 'Sentidos'];
const BUILT = [
  { t: 'Resumo · Sistema Genital Masculino', tipo: 'Resumo', sis: 'Genital masculino', reg: 'Pelve e períneo', url: 'docs/Resumo_Sistema_Genital_Masculino.pdf' },
  { t: 'Resumo · Sistema Urinário', tipo: 'Resumo', sis: 'Urinário', reg: 'Abdome e pelve', url: 'docs/Resumo_Sistema_Urinario.pdf' },
  { t: 'Resumo · Sistema Genital Feminino', tipo: 'Resumo', sis: 'Genital feminino', reg: 'Pelve e períneo', url: 'docs/Resumo_Sistema_Genital_Feminino.pdf' }
];

function idb() { return new Promise((res, rej) => { const r = indexedDB.open('corpus-bib', 1); r.onupgradeneeded = () => r.result.createObjectStore('m', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbAll() { try { const d = await idb(); return await new Promise(r => { const q = d.transaction('m').objectStore('m').getAll(); q.onsuccess = () => r(q.result || []); q.onerror = () => r([]); }); } catch { return []; } }
async function idbPut(o) { const d = await idb(); return new Promise((r, j) => { const t = d.transaction('m', 'readwrite'); t.objectStore('m').put(o); t.oncomplete = r; t.onerror = () => j(t.error); }); }
async function idbDel(id) { const d = await idb(); return new Promise(r => { const t = d.transaction('m', 'readwrite'); t.objectStore('m').delete(id); t.oncomplete = r; }); }

const LIVROS = [['Moore KL, Dalley AF, Agur AMR', 'Anatomia Orientada para a Clínica', '7ª ed. Guanabara Koogan'], ['Machado A, Haertel LM', 'Neuroanatomia Funcional', '4ª ed. Atheneu'], ['Sobotta', 'Atlas de Anatomia Humana', 'vol. 2. Guanabara Koogan'], ['Netter FH', 'Atlas de Anatomia Humana', '7ª ed. Elsevier (citado nas aulas)']];
async function daTurma() {
  if (!S.db) return [];
  try { const s = await Promise.race([S.db.collection('materiais').get(), new Promise(r => setTimeout(() => r(null), 8000))]); return s ? s.docs.map(d => { const x = d.data() || {}; const url = String(x.url || ''); return { id: d.id, t: String(x.t || 'Material'), tipo: String(x.tipo || 'PDF'), sis: String(x.sis || 'Geral'), reg: String(x.reg || ''), assunto: String(x.assunto || ''), url: url.startsWith('/_blob/') || url.startsWith('https://') ? url : '', src: 'db' }; }).filter(x => x.url) : []; } catch (e) { console.warn(e); return []; }
}
export async function render(v) {
  const urls = [], eu = v._bib = {}; let items = BUILT.map(b => ({ ...b, src: 'built' })), q = '', t = '', s = '';
  v.innerHTML = `<h1>Biblioteca</h1>
  <div class="bibl"><section class="dks" aria-label="Materiais"><div class="cab bib" id="bf"></div><div id="bl"></div><button class="btn" id="up" style="margin-top:20px">${S.canEdit ? 'Enviar para a turma' : 'Guardar um arquivo aqui'}</button></section>
  <aside><h2>Referências</h2>
  <ul class="refs">${LIVROS.map(([a, n, e]) => `<li><i>${n}</i>${a}. ${e}.</li>`).join('')}<li><i>Aulas de Anatomia Humana</i>Faculdade de Medicina da UFC (Profs. Erivan Façanha, Miguel Leitão, Delane Gondim e equipe).</li><li><i>BodyParts3D</i>© The Database Center for Life Science, CC BY-SA 2.1 Japão (modelos do Atlas 3D).</li></ul></aside></div>`;
  const paint = () => {
    const w = norm(q).split(' ').filter(Boolean), f = items.filter(x => w.every(p => norm([x.t, x.tipo, x.sis, x.assunto, x.reg].join(' ')).includes(p)) && (!t || x.tipo === t) && (!s || x.sis === s));
    $('#bl', v).className = items.length > 8 ? 'mt' : ''; $('#bl', v).innerHTML = f.length ? f.map(x => `<div class="dk"><a class="lin" href="${esc(x.url)}" target="_blank" rel="noopener"><b>${esc(x.t.replace(/^Resumo · /, ''))}</b><span>${esc(x.tipo)}${x.src === 'built' ? ' em PDF' : x.src === 'db' ? ', da monitoria' : ', só neste navegador'}</span></a>${(x.src === 'db' && S.canEdit) || x.src === 'local' ? `<button class="btn g s" data-del="${esc(x.id)}" aria-label="Excluir ${esc(x.t)}">Excluir</button>` : ''}</div>`).join('') : '<p class="mut" style="margin:20px 0">Nada encontrado. Tente outra palavra ou limpe os filtros.</p>';
    $$('[data-del]', v).forEach(b => b.onclick = () => exclui(v, items.find(x => x.id === b.dataset.del)));
  };
  // busca e filtros só quando a lista é longa, e só com as opções que existem
  const filtros = () => {
    const F = $('#bf', v), op = k => [...new Set(items.map(x => x[k]))].sort((a, b) => a.localeCompare(b, 'pt')); F.hidden = items.length < 7; if (F.hidden) return;
    F.innerHTML = `<input class="in" id="bq" type="search" placeholder="Buscar material" aria-label="Buscar material" value="${esc(q)}">${[['bt', 'tipo', 'Todos os tipos', t], ['bs', 'sis', 'Todos os sistemas', s]].map(([id, k, n, on]) => `<select class="in" id="${id}" aria-label="${n}"><option value="">${n}</option>${op(k).map(x => `<option ${x === on ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`).join('')}`;
    F.oninput = () => { q = $('#bq', v).value; t = $('#bt', v).value; s = $('#bs', v).value; paint(); };
  };
  filtros(); paint(); $('#up', v).onclick = () => upload(v);
  // os materiais da turma e os guardados aqui entram quando chegam, sem segurar a tela
  const entra = L => { if (v._bib !== eu || !v.isConnected || !L.length) return; items = [...items, ...L]; filtros(); paint(); };
  idbAll().then(L => entra(L.map(x => { const url = URL.createObjectURL(x.blob); urls.push(url); return { ...x, url, src: 'local' }; }))); daTurma().then(entra);
  return () => setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 60000);
}
function exclui(v, x) {
  const m = modal(`<h2>Excluir “${esc(x.t)}”?</h2><p class="mut">${x.src === 'db' ? 'O material some para toda a turma.' : 'O arquivo sai deste navegador.'} Não dá para desfazer.</p><div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn bad" id="go">Excluir</button></div>`);
  m.el.querySelector('#go').onclick = async () => { try { if (x.src === 'db') await S.db.doc('materiais/' + x.id).delete(); else await idbDel(x.id); m.close(); toast('Material excluído'); render(v); } catch { toast('Não foi possível excluir'); } };
  m.el.querySelector('[data-close]').focus();
}

async function upload(v) {
  let assets = null; try { assets = S.canEdit ? await Promise.race([window.claude?.use?.('assets'), new Promise(r => setTimeout(() => r(null), 8000))]) : null; } catch { }
  const shared = !!(assets && S.db && S.canEdit);
  const m = modal(`<h2>${shared ? 'Enviar para a turma' : 'Guardar um arquivo'}</h2><p class="mut sm">${shared ? 'Fica disponível para todos.' : 'Fica só neste navegador, inclusive sem internet.'}</p><div class="grid" style="margin:14px 0">
  <label class="f">Arquivo<input type="file" class="in" id="mf" accept=".pdf,image/*,.md,.txt,.csv"></label>
  <label class="f">Título<input class="in" id="mt"></label>
  <div class="grid g2"><label class="f">Tipo<select class="in" id="mty">${TIPOS.map(t => `<option>${t}</option>`).join('')}</select></label><label class="f">Sistema<select class="in" id="ms">${SIST.map(t => `<option>${t}</option>`).join('')}</select></label></div>
  <div class="grid g2"><label class="f">Região<input class="in" id="mr" placeholder="Ex.: Membro superior"></label><label class="f">Assunto<input class="in" id="ma" placeholder="Ex.: Plexo braquial"></label></div></div>
  <div class="row"><span class="sp"></span><button class="btn" data-close>Cancelar</button><button class="btn p" id="msv">${shared ? 'Enviar' : 'Guardar'}</button></div>`); m.el.querySelector('#mf').focus();
  m.el.querySelector('#mf').onchange = e => { const f = e.target.files[0]; if (f && !m.el.querySelector('#mt').value) m.el.querySelector('#mt').value = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '); };
  m.el.querySelector('#msv').onclick = async () => {
    const f = m.el.querySelector('#mf').files[0]; if (!f) return toast('Escolha um arquivo');
    if (f.size > 20e6) return toast('Arquivo acima de 20 MB');
    const meta = { t: m.el.querySelector('#mt').value.trim() || f.name, tipo: m.el.querySelector('#mty').value, sis: m.el.querySelector('#ms').value, reg: m.el.querySelector('#mr').value.trim(), assunto: m.el.querySelector('#ma').value.trim(), size: f.size, t0: Date.now() };
    const b = m.el.querySelector('#msv'); b.disabled = true; b.innerHTML = '<span class="spin"></span>Salvando…';
    try {
      if (shared) { const a = await assets.upload(f); await S.db.collection('materiais').doc(uid()).set({ ...meta, url: '/_blob/' + a.id, assetId: a.id }); }
      else await idbPut({ ...meta, id: uid(), blob: f });
      toast(shared ? 'Material enviado' : 'Arquivo guardado'); m.close(); render(v);
    } catch (e) { console.error(e); toast('Não foi possível salvar o arquivo'); b.disabled = false; b.textContent = 'Tentar de novo'; }
  };
}
