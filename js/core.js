// Utilitários de interface, ícones, dados e normalização de respostas.
// navegador que bloqueia o armazenamento: o recado entre telas fica só na memória (sem isto Teoria e Flashcards não abriam)
try { sessionStorage.length; } catch { const m = new Map(); try { Object.defineProperty(window, 'sessionStorage', { configurable: true, value: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => void m.set(k, String(v)), removeItem: k => void m.delete(k) } }); } catch { } }
if (![].at) Object.defineProperty(Array.prototype, 'at', { configurable: true, writable: true, value(i) { return this[i < 0 ? this.length + i : i]; } }); // iPhone com iOS 15.0 a 15.3
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = (a, n) => shuffle(a).slice(0, n);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fmtMin = s => { const m = Math.round(s / 60); if (m < 60) return `${m} min`; const h = Math.floor(m / 60); return `${h} h ${String(m % 60).padStart(2, '0')}`; };
export const fmtAgo = t => { const s = (Date.now() - t) / 1000; if (s < 60) return 'agora'; if (s < 3600) return `há ${Math.round(s / 60)} min`; if (s < 86400) return `há ${Math.round(s / 3600)} h`; const d = Math.round(s / 86400); return d === 1 ? 'ontem' : `há ${d} dias`; };
export const pct = (a, b) => b ? Math.round(100 * a / b) : 0;

// Ícones (traço no estilo Lucide, desenhados aqui para não depender de rede)
const P = {
  // versões preenchidas, para a aba ativa do celular
  'home-c': '<path fill="currentColor" fill-rule="evenodd" d="M12 3.200 2.600 10.900 4.500 12.300V20a1 1 0 0 0 1 1H9.500v-6.500h5V21h4a1 1 0 0 0 1-1v-7.700l1.900-1.400Z"/>',
  'book-c': '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M6.500 2.200A3.300 3.300 0 0 0 3.200 5.500v14.800A3.200 3.200 0 0 0 6.400 23.500H20a.8.8 0 0 0 .8-.8V3a.8.8 0 0 0-.8-.8Zm0 16.600h12.700v3.100H6.400a1.550 1.550 0 0 1 .1-3.100Z"/>',
  'cards-c': '<rect x="3" y="6" width="14" height="15" rx="2" fill="currentColor"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  cranio: '<path fill="currentColor" stroke="none" opacity=".24" d="M8.200 2.300C6.800 5 6.900 8.500 9.500 11c.9.900 1.100 2.200 1.700 3.400.7 1.300 1.900 1.700 2.300 3l.5 4.200c-1.300-.5-2.500-1.300-3.500-2.400l-.9-3.300H8C5.200 15.500 3.100 12.700 3.100 9.300c0-3.200 2-5.900 5.100-7Z"/><path d="M11.300 1.700C16.500 1.700 20.700 4.900 20.700 9c0 .9-.2 1.600-.6 2.300v3.300c0 .7-.2 1.200-.6 1.700v5c0 .8-.6 1.300-1.400 1.200-3-.2-5.700-1.300-7.600-3.300l-.9-3.300H8C5.200 15.500 3.100 12.700 3.100 9.300 3.100 4.900 6.700 1.700 11.300 1.700Z"/><path fill="currentColor" stroke="none" d="M12.300 12.600c.1-1.500 1.100-2.200 2.700-2.200 1.500 0 2.100.8 2 2.200-.1 1.600-.9 2.400-2.400 2.400-1.400 0-2.400-.9-2.300-2.400ZM17.900 13.800c.8.500 1.100 1.400 1 2.500l-1.900.1c-.1-1 .2-1.900.9-2.600Z"/><path fill="currentColor" stroke="none" d="M18.500 11.300c.3-.5.8-.7 1.300-.7v3c-1 0-1.500-1-1.300-2.300Z"/><path stroke-width="1.300" d="M13.600 18.600h5.600M15.500 18.200v1.400M17.400 18.200v1.400"/>',
  'cranio-c': '<path fill="currentColor" stroke="none" opacity=".58" d="M8.900 1.200C7.300 4.300 7.300 8.700 9.800 11.300c.9.900 1.100 2.300 1.700 3.500.7 1.400 2.100 1.800 2.400 3.200l.5 4.600c-1.700-.6-3.300-1.600-4.500-2.900l-1-3.400H8C4.700 16.300 2.300 13.100 2.300 9.300c0-4 2.700-7.100 6.600-8.100Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M8.900 1.200C9.700 1 10.500.9 11.300.9 17 .9 21.500 4.500 21.500 9c0 1-.2 1.800-.6 2.500v3.100c0 .8-.2 1.400-.6 1.900v4.800c0 1.200-1 2.100-2.200 2-1.300-.1-2.500-.3-3.700-.7l-.5-4.600c-.3-1.400-1.700-1.800-2.400-3.200-.6-1.200-.8-2.600-1.700-3.500C7.300 8.700 7.300 4.300 8.900 1.200ZM12.300 12.600c.1-1.500 1.100-2.200 2.700-2.200 1.500 0 2.100.8 2 2.200-.1 1.600-.9 2.400-2.400 2.400-1.400 0-2.400-.9-2.300-2.400ZM19.200 11.300c.4-.6 1-.8 1.700-.7v3.200c-1.200.1-1.800-1-1.700-2.500ZM17.900 13.800c.8.500 1.100 1.400 1 2.500l-1.900.1c-.1-1 .2-1.900.9-2.600ZM14.300 17.900h6v.9h-.7v1.300h-.9v-1.300h-1v1.300h-.9v-1.300h-1v1.300h-.9v-1.300h-.6Z"/>',
  'cube-c': '<path fill="currentColor" stroke="none" d="M12 1.200 3.300 6l8.700 4.800L20.700 6ZM2.300 7.700v9.500a.8.8 0 0 0 .4.7l8.400 4.700V12.500ZM21.700 7.700v9.500a.8.8 0 0 1-.4.7l-8.400 4.700V12.500Z"/>',
  'chart-c': '<path d="M4 20V10M10 20V4M16 20v-7" stroke-width="3.600"/><path d="M22 20.800H2" stroke-width="1.700"/>',
  // a coluna do Guia: três vértebras de perfil, com o processo espinhoso
  coluna: '<path d="M13.200 3h5.300a1 1 0 0 1 1 1.100l-.2 2.400a1 1 0 0 1-1 .9h-5Z"/><path d="M12.200 9.800h5.700a1 1 0 0 1 1 1v2.400a1 1 0 0 1-1 1h-5.700Z"/><path d="M13.300 16.600h5a1 1 0 0 1 1 .9l.2 2.400a1 1 0 0 1-1 1.100h-5.300Z"/><path d="M13.300 5.200 6 7.900M12.200 12 4.700 14.300M13.300 18.800 6.300 21.200"/>',
  'coluna-c': '<g fill="currentColor"><path d="M13.200 3h5.300a1 1 0 0 1 1 1.100l-.2 2.400a1 1 0 0 1-1 .9h-5Z"/><path d="M12.200 9.800h5.700a1 1 0 0 1 1 1v2.400a1 1 0 0 1-1 1h-5.700Z"/><path d="M13.300 16.600h5a1 1 0 0 1 1 .9l.2 2.400a1 1 0 0 1-1 1.100h-5.300Z"/></g><path stroke-width="2.800" d="M13.300 5.200 6 7.900M12.200 12 4.700 14.300M13.300 18.800 6.300 21.200"/>',
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  lab: '<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7 15h10"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7Z"/><path d="m3 7 9 5 9-5"/><path d="M12 12v10"/>',
  cards: '<rect x="3" y="6" width="14" height="15" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  exam: '<path d="M9 4h6l1 2h3v15H5V6h3Z"/><path d="m9 13 2 2 4-4"/>',
  chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
  library: '<path d="M4 4h4v16H4z"/><path d="M10 4h4v16h-4z"/><path d="m16.5 4.5 3.8-1 3.2 15.5-3.8 1Z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  pausa: '<path d="M8.500 5v14M15.500 5v14"/>', play: '<path d="M7 4v16l13-8Z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', flame: '<path d="M12 22c4 0 7-2.7 7-7 0-4-3-6.5-4-10-2 2-3 4-3 6-1-1-2-2-2.5-3.5C7.5 10 5 12.5 5 15c0 4.3 3 7 7 7Z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', check: '<path d="m5 12 5 5 9-10"/>', sync: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v4h16v-4"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  zin: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>', zout: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>', reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  arrowr: '<path d="M5 12h14M13 6l6 6-6 6"/>', arrowl: '<path d="M19 12H5M11 6l-6 6 6 6"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/>', trophy: '<path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M17 5h3v2a4 4 0 0 1-4 4M7 5H4v2a4 4 0 0 0 4 4"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>', alert: '<path d="M12 3 2 21h20Z"/><path d="M12 10v5M12 18v.5"/>', file: '<path d="M14 3H6v18h12V7Z"/><path d="M14 3v4h4"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16Z"/>', pin: '<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/>', star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z"/>',
  sparkle: '<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4Z"/>', send: '<path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4Z"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1Z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  bone: '<path d="M17 10c.7.5 1.6.6 2.5.2a2.5 2.5 0 1 0-3.2-3.2 2.5 2.5 0 1 0-3.2 3.2L7 16.3a2.5 2.5 0 1 0-3.2 3.2 2.5 2.5 0 1 0 3.2 3.2c.4-.9.3-1.8-.2-2.5Z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>', shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  // sistemas do corpo (tiles coloridos) e extras da interface Sálvia
  'sys-geral': '<circle cx="12" cy="4.8" r="2"/><path d="M6.5 9.5h11M12 9.5v5.5m0 0-3 6m3-6 3 6"/>',
  'sys-esqueletico': '<path d="M15.5 9.5 9.5 15.5"/><path d="M15.5 9.5a2.3 2.3 0 1 0 1.3-4.2 2.3 2.3 0 1 0-4.2 1.3"/><path d="M9.5 15.5a2.3 2.3 0 1 0-1.3 4.2 2.3 2.3 0 1 0 4.2-1.3"/><path d="M12.6 6.6l2.9 2.9M8.5 14.5l2.9 2.9"/>',
  'sys-articular': '<path d="M4 20l6-6M20 4l-6 6"/><circle cx="12" cy="12" r="3"/><path d="M8.2 9.3a5 5 0 0 1 1.1-1.1M15.8 14.7a5 5 0 0 1-1.1 1.1"/>',
  'sys-muscular': '<path d="M12 2.5v2.8M12 18.7v2.8"/><path d="M12 5.3c-3.3 1.9-4.6 4.3-4.6 6.7s1.3 4.8 4.6 6.7c3.3-1.9 4.6-4.3 4.6-6.7s-1.3-4.8-4.6-6.7Z"/><path d="M10.2 9.3c.8 1.7.8 3.7 0 5.4M13.8 9.3c-.8 1.7-.8 3.7 0 5.4"/>',
  'sys-cardiovascular': '<path d="M19 14c1.5-1.5 2.5-3.2 2.5-5.3A5 5 0 0 0 16.5 3.7c-1.8 0-3 .7-4.5 2.2-1.5-1.5-2.7-2.2-4.5-2.2a5 5 0 0 0-5 5c0 2.1 1 3.8 2.5 5.3l7 6.8Z"/><path d="M3.5 12h4l1.5-2.5 2.5 5 1.5-2.5h3"/>',
  'sys-respiratorio': '<path d="M12 3v8m0 0-2.5 2M12 11l2.5 2"/><path d="M8.8 7.5C6.5 8 4 11.5 4 16.3c0 2 .9 3.2 2.4 3.2 2 0 3.6-1 3.6-3.4V9c0-1-.4-1.5-1.2-1.5ZM15.2 7.5C17.5 8 20 11.5 20 16.3c0 2-.9 3.2-2.4 3.2-2 0-3.6-1-3.6-3.4V9c0-1 .4-1.5 1.2-1.5Z"/>',
  'sys-digestorio': '<path d="M9.5 3v3.5c0 1.8-3.5 3-3.5 7.2A6.2 6.2 0 0 0 12.2 20c4 0 6.8-2.6 6.8-5.8 0-2.4-1.9-3.9-3.8-3.9-2 0-3 1.2-3 3"/>',
  'sys-urinario': '<path d="M14.8 4c-2.6 0-3.8 1.8-3.8 3.7 0 1.3 1 1.7 1 3.2s-1 2-1 3.5c0 2.4 1.5 5.1 4.2 5.1 2.9 0 4.8-3.3 4.8-7.8S17.8 4 14.8 4Z"/><path d="M11.3 11.3H8.5a2 2 0 0 0-2 2V21"/>',
  'sys-genital': '<circle cx="10" cy="14" r="4.5"/><path d="M13.3 10.7 19 5M15 5h4v4"/>',
  'sys-nervoso': '<path d="M12 3v18M12 7.5 7.5 4.5M12 7.5l4.5-3M12 12.5 6 14.5M12 12.5l6 2M12 17.5l-3.5 3M12 17.5l3.5 3"/>',
  'sys-neuro': '<path d="M12 5.5a3 3 0 0 0-5.5-1.6A3 3 0 0 0 4 8.2a3.2 3.2 0 0 0 .2 5.2 3 3 0 0 0 2.6 4.4A3 3 0 0 0 12 19ZM12 5.5a3 3 0 0 1 5.5-1.6A3 3 0 0 1 20 8.2a3.2 3.2 0 0 1-.2 5.2 3 3 0 0 1-2.6 4.4A3 3 0 0 1 12 19Z"/><path d="M12 5.5V19M8 9.5c1 .3 1.8 1 2 2M16 9.5c-1 .3-1.8 1-2 2"/>',
  'sys-endocrino': '<path d="M12 3.2s6 6.4 6 10.8a6 6 0 0 1-12 0c0-4.4 6-10.8 6-10.8Z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
  'sys-linfatico': '<circle cx="7" cy="6.5" r="2.5"/><circle cx="17" cy="10" r="2.5"/><circle cx="9.5" cy="17.5" r="2.5"/><path d="M9.3 7.4l5.3 1.8M15.3 11.9l-4 3.8M8.2 8.9l.8 6.1"/>',
  'sys-sentidos': '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  'sys-tegumentar': '<path d="M3 9c3-2.2 6 2.2 9 0s6-2.2 9 0M3 14h18M3 19h18M8 9V4.5M15 8.5V5"/>',
  'sys-topografica': '<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20Z"/><path d="M9 4v13.5M15 6.5V20"/>',
  'sys-seccional': '<path d="M4 8 12 4l8 4-8 4Z"/><path d="M4 12.5l8 4 8-4M4 16.5l8 4 8-4"/>',
  chev: '<path d="m9.5 6 6 6-6 6"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17.5" r="1"/>',
  bookmark: '<path d="M7 3.5h10a1 1 0 0 1 1 1v16l-6-3.8-6 3.8v-16a1 1 0 0 1 1-1Z"/>'
};
// seções de um módulo teórico (ordem do leitor)
export const SECS = [['intro', 'Introdução'], ['conceitos', 'Conceitos fundamentais'], ['classif', 'Classificações'], ['loc', 'Localização e relações'], ['morf', 'Características morfológicas'], ['irr', 'Irrigação arterial'], ['ven', 'Drenagem venosa'], ['linf', 'Drenagem linfática'], ['inerv', 'Inervação'], ['clin', 'Correlações clínicas'], ['tabelas', 'Tabelas comparativas'], ['imagens', 'Imagens e modelos 3D'], ['resumo', 'Resumo dos pontos mais importantes'], ['fix', 'Questões de fixação']];
export const secsOf = m => m.doc ? [['doc', 'Resumo completo'], ...SECS.filter(([k]) => ['tabelas', 'imagens', 'fix'].includes(k) && m[k])] : m.html ? [['doc', 'Resumo do módulo'], ['imagens', 'Fotos das peças'], ['fix', 'Questões de prova']] : SECS.filter(([k]) => m[k]);
// anel de progresso em SVG
export const ring = (p, size = 64, sw = 6, label = p + '%') => { const r = (size - sw) / 2, c = 2 * Math.PI * r, h = size / 2; return `<span class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${p}%"><svg viewBox="0 0 ${size} ${size}"><circle cx="${h}" cy="${h}" r="${r}" class="rt" stroke-width="${sw}"/><circle cx="${h}" cy="${h}" r="${r}" class="rf" stroke-width="${sw}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - p / 100)).toFixed(1)}" transform="rotate(-90 ${h} ${h})"/></svg>${label ? `<b>${label}</b>` : ''}</span>`; };
// ícone do sistema de um módulo (id da categoria em modules.json)
export const SYSIC = { 'genital-masc': 'sys-genital', 'genital-fem': 'sys-genital', neuroanatomia: 'sys-neuro' };
export const tile = (cat, size = '') => `<span class="tile s-${cat} ${size}">${ic(SYSIC[cat] || 'sys-' + cat)}</span>`;
export const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.info}</svg>`;

// Toast e modal
let tt;
export function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); }
export function modal(html, { wide = false, onClose } = {}) {
  const volta = document.activeElement, bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  const close = () => { bg.remove(); document.removeEventListener('keydown', k); removeEventListener('hashchange', close); if (volta && volta.isConnected) volta.focus({ preventScroll: true }); onClose && onClose(); };
  // o foco entra na janela, circula dentro dela e volta para o botão que a abriu
  const k = e => {
    if (bg !== [...document.querySelectorAll('.modal-bg')].pop()) return; if (e.key === 'Escape') return close(); if (e.key !== 'Tab') return;
    const f = [...bg.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex="0"]')].filter(x => !x.disabled && x.offsetWidth), i = f.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i < 0 || i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0]?.focus(); }
  };
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', k); addEventListener('hashchange', close);
  document.body.appendChild(bg); const cx = bg.firstElementChild, t = cx.querySelector('h1,h2'); if (t) cx.setAttribute('aria-label', t.textContent); cx.focus({ preventScroll: true });
  return { el: cx, close };
}

// Carregamento de dados JSON com cache
const cache = {};
export function load(path) {
  if (!cache[path]) cache[path] = fetch(path).then(r => { if (!r.ok) throw new Error(path + ' ' + r.status); return r.json(); });
  return cache[path];
}
export function loadText(path) { if (path.startsWith('pk:')) return fonte(path); // no artifact os resumos vêm em pacotes
  if (!cache[path]) cache[path] = fetch(path).then(r => { if (!r.ok) throw new Error(path + ' ' + r.status); return r.text(); });
  return cache[path];
}

// Normalização e comparação de respostas digitadas
export const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\(.*?\)/g, ' ').replace(/\b(m|mm|n|nn|a|aa|v|vv|lig|musculo|musculos|nervo|nervos|arteria|arterias|veia|veias|ligamento|osso|o|a|os|as|do|da|dos|das|de|e)\b\.?/g, ' ')
  .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
export function similar(answer, target, alts = []) {
  const a = norm(answer); if (!a) return false;
  return [target, ...alts].some(t => { const b = norm(t); if (!b) return false; if (a === b) return true; const d = lev(a, b); return d <= Math.max(1, Math.floor(b.length * 0.18)); });
}

// Datas
export const dayLabel = k => { const [y, m, d] = k.split('-').map(Number); return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][new Date(y, m - 1, d).getDay()]; };
export function lastDays(n) { const out = []; const d = new Date(); for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); out.push(todayKey(x)); } return out; }

// ---------- figuras em gesso e coral (data/figuras.json, feitas por oficina/figuras_ui.py) ----------
// Coloca a figura no painel e liga o nome à estrutura com uma linha, como numa prancha de atlas.
export async function peca(host, id, { nome = true, sub = '', href = '', topo = 0 } = {}) {
  const F = await load('data/figuras.json').catch(() => null); const f = F && (F[id] || F.muscular); if (!f || !host.isConnected) return;
  if (host._ro) host._ro.disconnect();
  host.innerHTML = `<img src="${f.img}" alt="" decoding="async">${nome && f.pt ? `<i class="ln"></i><i class="pt"></i><${href ? `a href="${href}"` : 'div'} class="nm"><b>${esc(f.n)}</b>${sub ? `<span>${sub}</span>` : ''}</${href ? 'a' : 'div'}>` : ''}`;
  const im = host.querySelector('img'), ln = host.querySelector('.ln'), pt = host.querySelector('.pt'), nm = host.querySelector('.nm');
  const pos = () => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return; const R = f.w / f.h, pad = W < 560 ? 20 : 48, eq = f.pt ? f.pt[0] <= .62 : true, rot = nm ? Math.min(nm.offsetWidth + 24, W * .34) : 0;
    let h, w, x, y;
    if (f.corte) { // figura que sangra pela borda do painel
      const [ct, cb] = f.corte; h = (H - topo) * (nome ? f.zoom || 1.25 : 1); w = h * R; if (nome && w > W * 1.25) { w = W * 1.25; h = w / R; }
      y = ct && cb ? Math.min(0, Math.max(H - h, H * .34 - (f.pt ? f.pt[1] : .4) * h)) : cb ? Math.max(topo + 12, H - h) : Math.min(0, H - h - 24); if (ct && cb && h < H) { h = H; w = h * R; y = 0; }
      const px = (f.pt ? f.pt[0] : .5) * w; x = nm ? (eq ? Math.max(W - w - 8, Math.min(W * .5 - px, Math.max(pad + rot - px * .4, (W - w) / 2 + rot * .35))) : Math.min(8, W * .5 - px)) : (W - w) / 2;
    } else { const mw = W - pad * 2 - rot * .8, mh = H - topo - pad * 1.6; h = Math.min(mh, mw / R); w = h * R; x = eq ? W - w - (W - w - rot * .8) / 2 : (W - w - rot * .8) / 2; if (!nm) x = (W - w) / 2; y = topo + (H - topo - h) / 2; }
    im.style.cssText = `width:${w}px;height:${h}px;left:${x}px;top:${y}px`;
    if (!nm) return; const px = x + f.pt[0] * w, py = Math.max(topo + 40, y + f.pt[1] * h), a = eq ? pad : W - pad;
    pt.style.cssText = `left:${px}px;top:${py}px`; ln.style.cssText = `left:${Math.min(a, px)}px;width:${Math.abs(px - a)}px;top:${py}px`;
    nm.style.cssText = `top:${py}px;${eq ? `left:${pad}px` : `right:${pad}px;text-align:right`}`;
  };
  pos(); host._ro = new ResizeObserver(pos); host._ro.observe(host); document.fonts?.ready.then(pos);
}
// abas da área Praticar
// item escolhido numa fileira que rola para o lado: aparece inteiro, sem mexer na rolagem da página
export const centra = e => { const p = e && e.parentElement; if (!p || p.scrollWidth <= p.clientWidth + 1) return; const a = e.getBoundingClientRect(), b = p.getBoundingClientRect(); p.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2; };
export const abas = cur => `<div class="abas" role="tablist">${[['flashcards', 'Flashcards'], ['laboratorio', 'Prova prática'], ['cadaver', 'Cadáver'], ['simulados', 'Simulados']].map(([k, n]) => `<a role="tab" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" href="#${k}">${n}${k === cur ? '<i></i>' : ''}</a>`).join('')}</div>`;
// dá a vez à tela: trabalho pesado é feito em fatias curtas, para o app nunca congelar
const canal = new MessageChannel(), fila = []; canal.port1.onmessage = () => { const f = fila.shift(); f && f(); };
export const respiro = () => new Promise(ok => { fila.push(ok); canal.port2.postMessage(0); });
export function fatias(ms = 10) { let t = performance.now(); return async () => { if (performance.now() - t < ms) return; await respiro(); t = performance.now(); }; }
// baixa um arquivo em base64 e decodifica aos pedaços, conforme chega (sem guardar cópias inteiras na memória)
export async function baixaB64(url, tam, anda, signal) {
  const r = await fetch(url, { signal }); if (!r.ok) throw new Error('Falha ao baixar o modelo'); const rd = r.body.getReader(), td = new TextDecoder('latin1'), pausa = fatias(); let out = new Uint8Array(Math.ceil((tam || 65536) * 3 / 4) + 3), n = 0, resto = '', got = 0;
  const poe = s => { const b = atob(s); if (n + b.length > out.length) { const m = new Uint8Array(Math.max(out.length * 2, n + b.length)); m.set(out); out = m; } for (let i = 0; i < b.length; i++) out[n++] = b.charCodeAt(i); };
  for (; ;) {
    const { done, value } = await rd.read(); if (done) break; got += value.length; const s = resto + td.decode(value).replace(/\s+/g, ''), k = s.length - s.length % 4;
    for (let i = 0; i < k; i += 131072) { poe(s.slice(i, Math.min(k, i + 131072))); await pausa(); } resto = s.slice(k); anda && anda(got);
  }
  if (resto) poe(resto); return n === out.length ? out.buffer : out.buffer.slice(0, n);
}
// troca de conteúdo dentro da mesma tela com um esmaecer curto
export function suave(fn) { if (!document.startViewTransition || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return fn(); document.documentElement.dataset.vai = 'fica'; const t = document.startViewTransition(fn); t.ready.catch(() => { }); t.finished.catch(() => { }).finally(() => delete document.documentElement.dataset.vai); }
export const sisNome = n => n.replace(/^Sistema /, '').replace(/^\w/, x => x.toUpperCase());

// no artifact as imagens das peças vêm em pacotes ("pk:arquivo:chave"); no site são arquivos comuns
const packs = {};
export const fonte = async u => { if (!u.startsWith('pk:')) return u; const [, f, k] = u.split(':'); try { return (await (packs[f] ||= fetch(f).then(r => r.json())))[k]; } catch (e) { delete packs[f]; throw e; } };
// render da estrutura de um cartão ou questão (ids m:, l:, vi:, n: e g:m:, g:l:), feito do nosso Atlas: {img, ap (só o gesso, sem a estrutura), pt}
export async function pecaDe(id) {
  const P = await load('data/pecas.json').catch(() => null); const [t, i] = String(id || '').replace(/^g:/, '').split(':'); return (P && (P[{ m: 'm', l: 'l', vi: 'v', n: 'n' }[t]] || {})[i]) || null;
}
