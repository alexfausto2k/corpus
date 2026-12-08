"""Gera o mockup estático (index.html) da direção "Sálvia & Obsidiana" para o Corpus · Anatomia.
Cada tela é escrita uma vez e emitida nos dois temas (data-theme=light|dark)."""
from pathlib import Path

OUT = Path(__file__).with_name('index.html')

# ---------------------------------------------------------------- ícones (linha, 24px)
I = {
 'home': '<path d="M3.5 10.2 12 3.5l8.5 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-4.5v-6h-5v6H5A1.5 1.5 0 0 1 3.5 19Z"/>',
 'book': '<path d="M5 19.5V4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5 1.5 1.5 0 0 0 6.5 21H19v-3"/><path d="M9 7.5h6"/>',
 'lab': '<path d="M9 3h6M10 3v6.2L4.6 18.6A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.4L14 9.2V3"/><path d="M7.2 15h9.6"/>',
 'cube': '<path d="M12 2.8 20.2 7.4v9.2L12 21.2l-8.2-4.6V7.4Z"/><path d="M3.8 7.4 12 12l8.2-4.6M12 12v9.2"/>',
 'cards': '<rect x="3.5" y="7" width="12.5" height="14" rx="2"/><path d="M8 3.5h10.5a2 2 0 0 1 2 2V17"/>',
 'exam': '<rect x="4.5" y="4" width="15" height="17" rx="2.2"/><path d="M9 4V2.8h6V4"/><path d="m8.8 12.8 2.2 2.2 4.2-4.4"/>',
 'chart': '<path d="M4 20V11M10 20V5M16 20v-6M21 20.5H3"/>',
 'library': '<rect x="3.5" y="4" width="4" height="16" rx="1"/><rect x="9.5" y="4" width="4" height="16" rx="1"/><path d="m15.6 5.2 3.6-.9 3 14.9-3.6.9Z"/>',
 'sliders': '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
 'search': '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
 'spark': '<path d="M11 3.5l1.7 4.3 4.3 1.7-4.3 1.7L11 15.5l-1.7-4.3L5 9.5l4.3-1.7Z"/><path d="M18 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"/>',
 'moon': '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7Z"/>',
 'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
 'play': '<path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2Z"/>',
 'check': '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 'clock': '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
 'flame': '<path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-4.3-3.6-6.4-4.4-10.3-2.6 1.6-4 4-3.8 6.7-1.2-.6-1.9-1.8-2-3.2C6.6 9.6 5.5 11.7 5.5 14.8 5.5 18.4 8.1 21 12 21Z"/>',
 'chev': '<path d="m9.5 6 6 6-6 6"/>',
 'chevl': '<path d="m14.5 6-6 6 6 6"/>',
 'plus': '<path d="M12 5v14M5 12h14"/>',
 'x': '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
 'target': '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>',
 'arrowl': '<path d="M19 12H5m6-6-6 6 6 6"/>',
 'flip': '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/>',
 'bookmark': '<path d="M7 3.5h10a1 1 0 0 1 1 1v16l-6-3.8-6 3.8v-16a1 1 0 0 1 1-1Z"/>',
 'calendar': '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 'info': '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>',
 'keyboard': '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h1M10.5 10h1M14.5 10h1M7 14h10"/>',
 'list': '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17.5" r="1"/>',
 'user': '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>',
 'trash': '<path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5"/>',
 'shield': '<path d="M12 3.2 19 6v5.5c0 4.4-3 7.8-7 9.3-4-1.5-7-4.9-7-9.3V6Z"/>',
 'pen': '<path d="M4 20h4L19.3 8.7a2.1 2.1 0 0 0-3-3L5 17v3Z"/>',
 'logo': '<path d="M12 3c-2.5 0-4 2-4 4.5 0 1.6.8 2.7 1.6 3.6-.9 1.4-1.6 3.2-1.6 5.4 0 2.6 1.6 4.5 4 4.5s4-1.9 4-4.5c0-2.2-.7-4-1.6-5.4.8-.9 1.6-2 1.6-3.6C16 5 14.5 3 12 3Z"/><path d="M12 11v10"/>',
 # sistemas
 'geral': '<circle cx="12" cy="4.8" r="2"/><path d="M6.5 9.5h11M12 9.5v5.5m0 0-3 6m3-6 3 6"/>',
 'esqueletico': '<path d="M15.5 9.5 9.5 15.5"/><path d="M15.5 9.5a2.3 2.3 0 1 0 1.3-4.2 2.3 2.3 0 1 0-4.2 1.3"/><path d="M9.5 15.5a2.3 2.3 0 1 0-1.3 4.2 2.3 2.3 0 1 0 4.2-1.3"/><path d="M12.6 6.6l2.9 2.9M8.5 14.5l2.9 2.9"/>',
 'articular': '<path d="M4 20l6-6M20 4l-6 6"/><circle cx="12" cy="12" r="3"/><path d="M8.2 9.3a5 5 0 0 1 1.1-1.1M15.8 14.7a5 5 0 0 1-1.1 1.1"/>',
 'muscular': '<path d="M12 2.5v2.8M12 18.7v2.8"/><path d="M12 5.3c-3.3 1.9-4.6 4.3-4.6 6.7s1.3 4.8 4.6 6.7c3.3-1.9 4.6-4.3 4.6-6.7s-1.3-4.8-4.6-6.7Z"/><path d="M10.2 9.3c.8 1.7.8 3.7 0 5.4M13.8 9.3c-.8 1.7-.8 3.7 0 5.4"/>',
 'cardiovascular': '<path d="M19 14c1.5-1.5 2.5-3.2 2.5-5.3A5 5 0 0 0 16.5 3.7c-1.8 0-3 .7-4.5 2.2-1.5-1.5-2.7-2.2-4.5-2.2a5 5 0 0 0-5 5c0 2.1 1 3.8 2.5 5.3l7 6.8Z"/><path d="M3.5 12h4l1.5-2.5 2.5 5 1.5-2.5h3"/>',
 'respiratorio': '<path d="M12 3v8m0 0-2.5 2M12 11l2.5 2"/><path d="M8.8 7.5C6.5 8 4 11.5 4 16.3c0 2 .9 3.2 2.4 3.2 2 0 3.6-1 3.6-3.4V9c0-1-.4-1.5-1.2-1.5ZM15.2 7.5C17.5 8 20 11.5 20 16.3c0 2-.9 3.2-2.4 3.2-2 0-3.6-1-3.6-3.4V9c0-1 .4-1.5 1.2-1.5Z"/>',
 'digestorio': '<path d="M9.5 3v3.5c0 1.8-3.5 3-3.5 7.2A6.2 6.2 0 0 0 12.2 20c4 0 6.8-2.6 6.8-5.8 0-2.4-1.9-3.9-3.8-3.9-2 0-3 1.2-3 3"/>',
 'urinario': '<path d="M14.8 4c-2.6 0-3.8 1.8-3.8 3.7 0 1.3 1 1.7 1 3.2s-1 2-1 3.5c0 2.4 1.5 5.1 4.2 5.1 2.9 0 4.8-3.3 4.8-7.8S17.8 4 14.8 4Z"/><path d="M11.3 11.3H8.5a2 2 0 0 0-2 2V21"/>',
 'genital': '<circle cx="10" cy="14" r="4.5"/><path d="M13.3 10.7 19 5M15 5h4v4"/>',
 'nervoso': '<path d="M12 3v18M12 7.5 7.5 4.5M12 7.5l4.5-3M12 12.5 6 14.5M12 12.5l6 2M12 17.5l-3.5 3M12 17.5l3.5 3"/>',
 'neuro': '<path d="M12 5.5a3 3 0 0 0-5.5-1.6A3 3 0 0 0 4 8.2a3.2 3.2 0 0 0 .2 5.2 3 3 0 0 0 2.6 4.4A3 3 0 0 0 12 19ZM12 5.5a3 3 0 0 1 5.5-1.6A3 3 0 0 1 20 8.2a3.2 3.2 0 0 1-.2 5.2 3 3 0 0 1-2.6 4.4A3 3 0 0 1 12 19Z"/><path d="M12 5.5V19M8 9.5c1 .3 1.8 1 2 2M16 9.5c-1 .3-1.8 1-2 2"/>',
 'endocrino': '<path d="M12 3.2s6 6.4 6 10.8a6 6 0 0 1-12 0c0-4.4 6-10.8 6-10.8Z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
 'linfatico': '<circle cx="7" cy="6.5" r="2.5"/><circle cx="17" cy="10" r="2.5"/><circle cx="9.5" cy="17.5" r="2.5"/><path d="M9.3 7.4l5.3 1.8M15.3 11.9l-4 3.8M8.2 8.9l.8 6.1"/>',
 'sentidos': '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
 'tegumentar': '<path d="M3 9c3-2.2 6 2.2 9 0s6-2.2 9 0M3 14h18M3 19h18M8 9V4.5M15 8.5V5"/>',
 'topografica': '<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20Z"/><path d="M9 4v13.5M15 6.5V20"/>',
 'seccional': '<path d="M4 8 12 4l8 4-8 4Z"/><path d="M4 12.5l8 4 8-4M4 16.5l8 4 8-4"/>',
}

def ic(n, cls='i'):
    fill = ' fill="currentColor" stroke="none"' if n == 'more' else ''
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true"{fill}>{I[n]}</svg>'

def tile(s, size='', icon=None):
    return f'<span class="tile s-{s} {size}">{ic(icon or s)}</span>'

def ring(p, size=72, stroke=7, label='', cls='ring'):
    r = (size - stroke) / 2; c = 2 * 3.14159 * r; off = c * (1 - p / 100)
    return (f'<span class="{cls}" style="width:{size}px;height:{size}px"><svg viewBox="0 0 {size} {size}"><circle cx="{size/2}" cy="{size/2}" r="{r}" class="rt" stroke-width="{stroke}"/>'
            f'<circle cx="{size/2}" cy="{size/2}" r="{r}" class="rf" stroke-width="{stroke}" stroke-dasharray="{c:.1f}" stroke-dashoffset="{off:.1f}" transform="rotate(-90 {size/2} {size/2})"/></svg><b>{label}</b></span>')

# ---------------------------------------------------------------- cores por sistema (fundo, traço) claro / escuro
SYS = {
 'geral': ('#e7ecea', '#3f5550', '#1f2b28', '#b4c6c0'),
 'esqueletico': ('#f3ecdc', '#7a5d1e', '#2c261a', '#e3c98f'),
 'articular': ('#e3edf3', '#2f5f7d', '#172a35', '#9cc7e2'),
 'muscular': ('#fbe4e4', '#a52a37', '#381a1d', '#f59aa3'),
 'cardiovascular': ('#fde3df', '#b42318', '#3a1712', '#ff9c8c'),
 'respiratorio': ('#e1f1f6', '#1f6680', '#132c35', '#8fd0e6'),
 'digestorio': ('#fbecd6', '#8c5200', '#35250f', '#f2bd6b'),
 'urinario': ('#f6f2cf', '#6e6200', '#2d2b10', '#e0d36a'),
 'genital': ('#f6e5f3', '#8e2f80', '#33182f', '#eba3df'),
 'nervoso': ('#fbf0c9', '#7a5a00', '#33290c', '#f4cf55'),
 'neuro': ('#ebe7fb', '#5640b8', '#221d3d', '#b9adf7'),
 'endocrino': ('#fde9dc', '#a2440c', '#3a2113', '#ffb084'),
 'linfatico': ('#e2f2e2', '#2f6f33', '#16301a', '#98d79b'),
 'sentidos': ('#dff2f1', '#0e6b66', '#102f2d', '#7fd6cf'),
 'tegumentar': ('#f7e8df', '#8a4b2c', '#33231b', '#e8b597'),
 'topografica': ('#e5efe9', '#356650', '#182c23', '#9fd0b6'),
 'seccional': ('#e6eaf6', '#3d55a0', '#1a2138', '#a9b9f0'),
}
sys_css = []
for k, (lb, lf, db, df) in SYS.items():
    sys_css.append(f'[data-theme=light] .s-{k}{{--tb:{lb};--tf:{lf}}}[data-theme=dark] .s-{k},.ondark .s-{k}{{--tb:{db};--tf:{df}}}.ondark .tc.now .s-{k}{{--tb:{lb};--tf:{lf}}}')

CSS = r"""
*{box-sizing:border-box;margin:0;padding:0;min-width:0}
html{-webkit-text-size-adjust:100%}
body{background:#c9d2ca;color:#14211b;font:450 15px/1.6 "Figtree",ui-sans-serif,system-ui,sans-serif;padding:56px 0 120px;-webkit-font-smoothing:antialiased}
.board{width:1440px;margin:0 auto}
.board>header{display:flex;align-items:flex-end;gap:24px;margin-bottom:8px}
.board>header h1{font:750 34px/1.1 "Figtree";letter-spacing:-.03em}
.board>header p{color:#33443c;max-width:70ch;margin-top:8px}
.cap{display:flex;align-items:baseline;gap:12px;margin:56px 0 14px;font:650 17px/1.3 "Figtree";color:#14211b}
.cap span{font-weight:500;font-size:14px;color:#3b4c44}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:0;border-radius:18px;overflow:hidden;box-shadow:0 40px 80px -40px rgba(10,30,20,.45)}

/* ---------- tokens ---------- */
[data-theme=light]{color-scheme:light;
--bg:#eef2ec;--sf:#ffffff;--sf2:#f6f9f5;--sf3:#e3eae1;--ink:#14211b;--ink2:#3b4c44;--mut:#5c6d65;--line:#dce4da;--line2:#c6d2c4;--field:#7f9288;
--pr:#1d6b4c;--pr-fill:#1d6b4c;--pr-on:#ffffff;--pr-soft:#dcefe3;--pr-ink:#13513a;--sage:#a9d2b0;--sage-ink:#14211b;--seg-on:#ffffff;--seg-on-ink:#14211b;
--ac:#b52f66;--ac-soft:#fbe7ef;--ac-ink:#9c2457;--info:#2e5ea6;--info-soft:#e4edfa;
--ok:#2b7a2f;--ok-soft:#e2f3df;--warn:#8f5b00;--warn-soft:#fcefd6;--bad:#c0331f;--bad-soft:#fde8e4;
--deep:#173f2f;--deep-ink:#eaf2ec;--deep-mut:#b5cfc0;--inv:#ffffff;--inv-ink:#14211b;--inv-mut:#5c6d65;
--e1:0 1px 2px rgba(20,40,30,.05),0 1px 1px rgba(20,40,30,.03);
--e2:0 1px 2px rgba(20,40,30,.05),0 10px 28px -8px rgba(20,40,30,.14);
--e3:0 2px 6px rgba(20,40,30,.06),0 28px 60px -16px rgba(20,40,30,.28);
--scrim:rgba(11,19,16,.42)}
[data-theme=dark]{color-scheme:dark;
--bg:#0b1310;--sf:#121c18;--sf2:#18241f;--sf3:#213029;--ink:#e5eee8;--ink2:#b7c6bd;--mut:#8b9d93;--line:#22302a;--line2:#30433a;--field:#5d7268;
--pr:#7ccf9f;--pr-fill:#2a7352;--pr-on:#ffffff;--pr-soft:#163527;--pr-ink:#a3e2bd;--sage:#3f6b5a;--sage-ink:#e5eee8;--seg-on:#3f6b5a;--seg-on-ink:#ffffff;
--ac:#f08bb3;--ac-soft:#3b1828;--ac-ink:#f6a9c7;--info:#8db3f2;--info-soft:#172538;
--ok:#93d77f;--ok-soft:#1a3319;--warn:#f0b75a;--warn-soft:#36270f;--bad:#ff8b7b;--bad-soft:#3d1913;
--deep:#132a20;--deep-ink:#e5eee8;--deep-mut:#a9bfb3;--inv:#eaf3ee;--inv-ink:#14211b;--inv-mut:#526259;
--e1:inset 0 1px 0 rgba(255,255,255,.035);
--e2:inset 0 1px 0 rgba(255,255,255,.045),0 10px 30px -10px rgba(0,0,0,.6);
--e3:inset 0 1px 0 rgba(255,255,255,.06),0 28px 64px -12px rgba(0,0,0,.75);
--scrim:rgba(0,0,0,.6)}
[data-theme]{background:var(--bg);color:var(--ink);font:450 15px/1.6 "Figtree",ui-sans-serif,system-ui,sans-serif;font-feature-settings:"ss01"}
[data-theme=dark]{font-weight:400}
SYSCSS

svg.i{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;flex:none}
.num{font-variant-numeric:tabular-nums}
.mut{color:var(--mut)}
.sp{flex:1}
.row{display:flex;align-items:center;gap:10px}
h1,h2,h3,h4{font-weight:700;letter-spacing:-.015em;text-wrap:balance}
.t-display{font:750 44px/48px "Figtree";letter-spacing:-.032em}
.t-h1{font:720 32px/38px "Figtree";letter-spacing:-.025em}
.t-h2{font:700 22px/28px "Figtree";letter-spacing:-.018em}
.t-h3{font:650 17px/24px "Figtree";letter-spacing:-.01em}
.t-h4{font:650 15px/22px "Figtree";letter-spacing:-.005em}
.t-sm{font-size:13px;line-height:20px}
.t-cap{font-size:12px;line-height:16px;font-weight:550;letter-spacing:.01em}
kbd{font:500 11.5px/1 "JetBrains Mono",ui-monospace,monospace;border:1px solid var(--line2);border-bottom-width:2px;border-radius:6px;padding:3px 6px;color:var(--mut);background:var(--sf)}

/* ---------- tiles por sistema ---------- */
.tile{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--tb);color:var(--tf);flex:none}
.tile svg.i{width:21px;height:21px;stroke-width:1.7}
.tile.xs{width:28px;height:28px;border-radius:8px}.tile.xs svg.i{width:16px;height:16px}
.tile.sm{width:34px;height:34px;border-radius:10px}.tile.sm svg.i{width:18px;height:18px}
.tile.lg{width:48px;height:48px;border-radius:14px}.tile.lg svg.i{width:24px;height:24px}

/* ---------- botões ---------- */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 18px;border-radius:12px;border:1px solid var(--line2);background:var(--sf);color:var(--ink);font:620 14.5px/1 "Figtree";white-space:nowrap;text-decoration:none;cursor:pointer}
.btn svg.i{width:18px;height:18px}
.btn.p{background:var(--pr-fill);border-color:var(--pr-fill);color:var(--pr-on)}
.btn.g{background:transparent;border-color:transparent;color:var(--ink2)}
.btn.bad{background:var(--bad);border-color:var(--bad);color:#fff}
[data-theme=dark] .btn.bad{color:#2a0d08}
.btn.s{height:34px;padding:0 13px;border-radius:10px;font-size:13.5px}
.btn.lg{height:52px;padding:0 24px;border-radius:14px;font-size:16px}
.btn.w{width:100%}
.ibtn{display:inline-grid;place-items:center;width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--sf);color:var(--ink2);flex:none}
.ibtn.s{width:34px;height:34px}.ibtn.s svg.i{width:18px;height:18px}
.ibtn.ghost{border-color:transparent;background:transparent}
.focus{outline:2px solid var(--pr);outline-offset:3px}

/* ---------- chips, segmentado, tags ---------- */
.chips{display:flex;gap:8px;flex-wrap:wrap}
.chip{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 14px 0 6px;border-radius:999px;border:1px solid var(--line2);background:var(--sf);font:560 13.5px/1 "Figtree";color:var(--ink2);white-space:nowrap}
.chip.txt{padding:0 14px}
.chip .tile.xs{width:24px;height:24px;border-radius:999px}.chip .tile.xs svg.i{width:14px;height:14px}
.chip.on{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.seg{display:inline-flex;padding:4px;gap:2px;border-radius:999px;background:var(--sf3)}
.seg b{white-space:nowrap;display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 16px;border-radius:999px;font:600 13.5px/1 "Figtree";color:var(--ink2)}
.seg b svg.i{width:16px;height:16px}
.seg b.on{background:var(--seg-on);color:var(--seg-on-ink);box-shadow:var(--e1)}
.tag{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:7px;font:620 12px/1 "Figtree";background:var(--sf3);color:var(--ink2);white-space:nowrap}
.tag svg.i{width:13px;height:13px;stroke-width:2.2}
.tag.pr{background:var(--pr-soft);color:var(--pr-ink)}.tag.ok{background:var(--ok-soft);color:var(--ok)}.tag.ac{background:var(--ac-soft);color:var(--ac-ink)}
.tag.warn{background:var(--warn-soft);color:var(--warn)}.tag.bad{background:var(--bad-soft);color:var(--bad)}.tag.info{background:var(--info-soft);color:var(--info)}
.cnt{display:inline-grid;place-items:center;min-width:24px;height:20px;padding:0 6px;border-radius:6px;background:var(--ink);color:var(--bg);font:700 11.5px/1 "Figtree";font-variant-numeric:tabular-nums}
.dot{width:8px;height:8px;border-radius:50%;display:inline-block;flex:none}

/* ---------- barras e anéis ---------- */
.bar{height:8px;border-radius:99px;background:var(--sf3);overflow:hidden;display:flex}
.bar>i{display:block;height:100%;background:var(--pr);border-radius:99px}
.bar.thin{height:6px}
.bar.stack>i{border-radius:0}.bar.stack>i+i{margin-left:2px}
.ring{position:relative;display:inline-grid;place-items:center;flex:none}
.ring svg{position:absolute;inset:0}
.ring .rt{fill:none;stroke:var(--sf3)}.ring .rf{fill:none;stroke:var(--pr);stroke-linecap:round}
.ring b{position:relative;font:750 17px/1 "Figtree";font-variant-numeric:tabular-nums;letter-spacing:-.02em}

/* ---------- cartões (superfícies) ---------- */
.card{background:var(--sf);border:1px solid var(--line);border-radius:20px;box-shadow:var(--e1)}
.pad{padding:22px 24px}
.ch{display:flex;align-items:center;gap:10px;margin-bottom:16px}
.ch .t-sm{color:var(--mut)}

/* ---------- casca: sidebar ---------- */
.frame{width:1440px;overflow:hidden;border-radius:18px;box-shadow:0 40px 80px -40px rgba(10,30,20,.45)}
.app{display:grid;grid-template-columns:248px minmax(0,1fr);min-height:900px}
.app.col{grid-template-columns:76px minmax(0,1fr)}
.side{background:var(--sf);border-right:1px solid var(--line);padding:18px 14px 16px;display:flex;flex-direction:column;gap:2px}
.brand{display:flex;align-items:center;gap:11px;padding:4px 8px 22px}
.brand .lg{width:36px;height:36px;border-radius:11px;background:var(--deep);color:#a9d2b0;display:grid;place-items:center}
.brand .lg svg.i{width:20px;height:20px}
.brand b{display:block;font:750 17px/1.1 "Figtree";letter-spacing:-.02em}
.brand small{display:block;font-size:12px;color:var(--mut);margin-top:2px}
.nav a{display:flex;align-items:center;gap:12px;height:42px;padding:0 12px;border-radius:12px;color:var(--ink2);font:550 14.5px/1 "Figtree";text-decoration:none}
.nav a.on{background:var(--sage);color:var(--sage-ink);font-weight:680}
.nav a .cnt{margin-left:auto}
.nav+.nav{margin-top:18px;padding-top:16px;border-top:1px solid var(--line)}
.sidefoot{margin-top:auto;display:flex;align-items:center;gap:10px;padding:12px 8px 0;border-top:1px solid var(--line)}
.av{width:38px;height:38px;border-radius:50%;background:var(--deep);color:#cfe6d6;display:grid;place-items:center;font:700 13.5px/1 "Figtree";flex:none}
.sidefoot b{display:block;font:650 13.5px/1.2 "Figtree"}.sidefoot span{font-size:12px;color:var(--mut)}
.app.col .side{padding:18px 12px}.app.col .brand{padding:4px 8px 22px}.app.col .nav a{justify-content:center;padding:0}

/* ---------- topo ---------- */
.main{display:flex;flex-direction:column;min-width:0}
.top{display:flex;align-items:center;gap:10px;height:72px;padding:0 32px}
.gsearch{display:flex;align-items:center;gap:10px;width:460px;height:44px;padding:0 10px 0 16px;border-radius:999px;background:var(--sf);border:1px solid var(--line);color:var(--mut);font-size:14.5px}
.gsearch span{flex:1}
.view{padding:8px 32px 40px}
.head{display:flex;align-items:flex-end;gap:24px;margin:10px 0 26px}
.head .t{flex:1}
.head p{color:var(--ink2);font-size:16px;line-height:24px;margin-top:8px;max-width:64ch}

/* ---------- dashboard ---------- */
.dash{display:grid;grid-template-columns:minmax(0,1.42fr) minmax(0,1fr);gap:20px}
.cont{position:relative;display:flex;flex-direction:column;background:var(--deep);color:var(--deep-ink);border-radius:28px;padding:26px 28px 22px;overflow:hidden;
 background-image:radial-gradient(120% 90% at 0% 0%,rgba(169,210,176,.14),transparent 55%),radial-gradient(90% 70% at 100% 100%,rgba(0,0,0,.18),transparent 60%)}
.cont .ctop{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:16px;align-items:center}
.cont .lbl{font-size:13px;color:var(--deep-mut)}
.cont h2{font:720 26px/32px "Figtree";letter-spacing:-.022em}
.cont .seg{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);margin-top:18px}
.cont .seg b{color:var(--deep-mut)}.cont .seg b.on{background:#3f6b5a;color:#fff;box-shadow:none}
.cont .ring .rt{stroke:rgba(255,255,255,.12)}.cont .ring .rf{stroke:#a9d2b0}
.cont .ring small{position:absolute;bottom:-20px;left:0;right:0;text-align:center;font-size:12px;color:var(--deep-mut)}
.trail{list-style:none;margin-top:20px;position:relative}
.trail li{display:grid;grid-template-columns:30px minmax(0,1fr);align-items:center;position:relative;padding-bottom:10px}
.trail li::before{content:"";position:absolute;left:14px;top:0;bottom:0;width:2px;background:rgba(255,255,255,.13)}
.trail li:first-child::before{top:50%}.trail li:last-child::before{bottom:50%}
.nd{position:relative;z-index:1;width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.3);background:var(--deep);margin-left:7px;display:grid;place-items:center}
.nd.done{background:#a9d2b0;border-color:#a9d2b0;color:#173f2f}.nd.done svg.i{width:11px;height:11px;stroke-width:3}
.nd.now{width:20px;height:20px;margin-left:5px;border:0;background:#fff;box-shadow:0 0 0 5px rgba(255,255,255,.14)}
.nd.now::after{content:"";width:8px;height:8px;border-radius:50%;background:#1d6b4c}
.tc{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:center;padding:11px 14px 11px 11px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09)}
.tc .tile{background:rgba(255,255,255,.08);color:var(--deep-mut)}
.tc b{display:block;font:640 15px/1.3 "Figtree"}
.tc .m{display:flex;gap:14px;font-size:12.5px;color:var(--deep-mut);margin-top:3px}
.tc .m span{display:inline-flex;align-items:center;gap:5px}.tc .m svg.i{width:14px;height:14px}
.tc>svg.i{color:var(--deep-mut)}
.tc.done b{color:var(--deep-mut);font-weight:560}
.tc.now{background:var(--inv);color:var(--inv-ink);border-color:transparent;box-shadow:0 12px 30px -12px rgba(0,0,0,.5);padding:14px 14px 14px 12px}
.tc.now .m{color:var(--inv-mut)}
.tc.now .tile{background:var(--tb);color:var(--tf)}
.gocirc{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#1d6b4c;color:#fff;flex:none}.gocirc svg.i{width:18px;height:18px}
.tc .m span{white-space:nowrap}
.tc.now .btn.p{background:#1d6b4c;border-color:#1d6b4c;color:#fff}
.cnext{margin-top:auto;display:flex;align-items:center;gap:14px;padding:16px 16px 16px 14px;border-radius:18px;background:rgba(0,0,0,.16);border:1px solid rgba(255,255,255,.08)}
.cnext b{display:block;font:650 14.5px/1.3 "Figtree"}.cnext span{font-size:13px;color:var(--deep-mut)}
.cnext .tile{background:rgba(255,255,255,.08);color:#a9d2b0}
.btn.on-deep{background:transparent;border-color:rgba(255,255,255,.28);color:var(--deep-ink)}
.cfoot{display:flex;align-items:center;gap:14px;margin:6px 0 18px;padding-left:30px;font-size:13.5px;color:var(--deep-mut)}
.cfoot a{color:var(--deep-ink);font-weight:620;text-decoration:none;display:inline-flex;align-items:center;gap:4px}
.cfoot a svg.i{width:16px;height:16px}

.hoje .big{display:flex;align-items:flex-end;gap:14px;margin:2px 0 14px}
.hoje .big strong{font:760 60px/0.9 "Figtree";letter-spacing:-.045em;font-variant-numeric:tabular-nums}
.hoje .big span{font-size:15px;line-height:20px;color:var(--ink2);padding-bottom:2px}
.hoje .big span b{display:block;color:var(--ink);font-weight:650}
.legend{display:flex;gap:16px;margin-top:10px;font-size:13px;color:var(--ink2)}
.legend span{display:inline-flex;align-items:center;gap:6px}.legend b{font-weight:680;color:var(--ink)}
.exam{display:flex;align-items:center;gap:12px;margin:18px 0 0;padding:12px 14px;border-radius:14px;background:var(--sf2);border:1px solid var(--line)}
.exam b{display:block;font:650 14px/1.3 "Figtree"}.exam span{font-size:12.5px;color:var(--mut)}
.plan{list-style:none;margin-top:6px}
.plan li{display:flex;align-items:center;gap:12px;padding:9px 0;font-size:14.5px;border-bottom:1px solid var(--line)}
.plan li:last-child{border-bottom:0}
.ck{width:22px;height:22px;border-radius:7px;border:1.5px solid var(--field);display:grid;place-items:center;flex:none}
.ck.on{background:var(--pr-fill);border-color:var(--pr-fill);color:#fff}.ck svg.i{width:14px;height:14px;stroke-width:2.6}
.plan li.done span{color:var(--mut)}
.streak{display:flex;align-items:center;gap:10px;margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}
.streak .fl{color:var(--ac)}
.wk{display:flex;gap:5px;margin-left:auto}
.wk i{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;font:650 11px/1 "Figtree";font-style:normal;background:var(--sf3);color:var(--mut)}
.wk i.on{background:var(--pr-soft);color:var(--pr-ink)}.wk i.today{background:var(--pr-fill);color:var(--pr-on)}

.dash2{display:grid;grid-template-columns:minmax(0,1.42fr) minmax(0,1fr);gap:20px;margin-top:20px}
.sysgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.systile{padding:14px;border-radius:16px;background:var(--sf2);border:1px solid var(--line)}
.systile b{display:block;font:650 14.5px/1.25 "Figtree";margin-top:12px}
.systile .m{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--mut);margin-top:2px}
.systile .pp{display:flex;align-items:center;gap:8px;height:18px;margin-top:10px;font-size:12.5px;color:var(--mut)}.systile .pp .bar{flex:1}
.weak{list-style:none}
.weak li{padding:9px 0}
.weak .row{font-size:14px}.weak .row .num{font-size:13px;color:var(--mut)}
.weak .bar{margin-top:7px}
.dash3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:20px}
.cols{display:flex;align-items:flex-end;gap:6px;height:118px}
.cols .b{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end}
.cols .b i{display:block;width:100%;max-width:22px;border-radius:6px 6px 3px 3px;background:var(--pr)}
.cols .b i.z{background:var(--sf3)}
.cols .b span{font-size:11px;color:var(--mut)}
.cols .b.today span{color:var(--ink);font-weight:700}
.goal{padding:8px 0}.goal .row{font-size:14px}.goal .bar{margin-top:7px}

/* ---------- teoria ---------- */
.teo{display:grid;grid-template-columns:236px minmax(0,1fr);gap:32px;align-items:start}
.rail{display:flex;flex-direction:column;gap:2px}
.rail a{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:10px;align-items:center;height:40px;padding:0 10px 0 6px;border-radius:12px;color:var(--ink2);font:550 14px/1.2 "Figtree";text-decoration:none}
.rail a .n{font-size:12.5px;color:var(--mut);font-variant-numeric:tabular-nums}
.rail a.on{background:var(--sage);color:var(--sage-ink);font-weight:680}.rail a.on .n{color:var(--sage-ink)}
.rail .all{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:var(--sf3)}
.rail .all svg.i{width:16px;height:16px}
.rail a.on .all{background:rgba(255,255,255,.45)}
[data-theme=dark] .rail a.on .all{background:rgba(255,255,255,.12)}
.grp{margin-bottom:28px}
.grp-h{display:flex;align-items:center;gap:14px;margin-bottom:12px}
.grp-h .t-sm{color:var(--mut)}
.grp-h .pct{display:flex;align-items:center;gap:10px;margin-left:auto;font-size:13px;color:var(--mut)}
.grp-h .pct .bar{width:120px}
.mlist{overflow:hidden}
.mrow{display:grid;grid-template-columns:30px minmax(0,1fr) 170px 20px;gap:16px;align-items:center;padding:14px 22px;border-bottom:1px solid var(--line)}
.mrow:last-child{border-bottom:0}
.mrow b{display:block;font:640 15.5px/1.3 "Figtree"}
.mrow .m{display:flex;gap:16px;margin-top:4px;font-size:12.5px;color:var(--mut)}
.mrow .m span{display:inline-flex;align-items:center;gap:5px}.mrow .m svg.i{width:14px;height:14px}
.mrow>svg.i{color:var(--mut)}
.mrow .pg{display:flex;align-items:center;gap:10px;font-size:12.5px;color:var(--mut)}
.mrow .pg .bar{flex:1}
.st{width:26px;height:26px;border-radius:50%;display:grid;place-items:center}
.st.done{background:var(--ok-soft);color:var(--ok)}.st.done svg.i{width:15px;height:15px;stroke-width:2.6}
.st.new{border:1.5px solid var(--field)}
.mrow.cur{background:var(--sf2)}

/* ---------- flashcards ---------- */
.study{max-width:780px;margin:0 auto;padding-top:8px}
.sbar{display:flex;align-items:center;gap:12px}
.sbar .deck{flex:1;text-align:center}
.sbar .deck b{display:block;font:650 15px/1.3 "Figtree"}.sbar .deck span{font-size:12.5px;color:var(--mut)}
.sprog{display:flex;align-items:center;gap:12px;margin-top:16px;font-size:13px;color:var(--mut)}
.sprog .bar{flex:1}
.srs{display:flex;gap:14px;font-size:12.5px;color:var(--ink2)}
.srs span{display:inline-flex;align-items:center;gap:6px}.srs b{font-weight:700;color:var(--ink)}
.fc{position:relative;margin-top:26px;margin-bottom:22px}
.fc::before,.fc::after{content:"";position:absolute;left:0;right:0;top:0;bottom:0;border-radius:28px;background:var(--sf);border:1px solid var(--line);z-index:0}
.fc::before,.fc::after{transform-origin:50% 100%}
.fc::before{transform:translateY(10px) scale(.96);opacity:.8}
.fc::after{transform:translateY(20px) scale(.92);opacity:.5;z-index:-1}
.face{position:relative;z-index:1;background:var(--sf);border:1px solid var(--line);border-radius:28px;box-shadow:var(--e2);padding:24px 32px 26px;min-height:380px;display:flex;flex-direction:column}
.fhead{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--mut)}
.fq{font:650 27px/35px "Figtree";letter-spacing:-.02em;margin-top:26px;max-width:28ch}
.fans{margin-top:22px;padding-top:22px;border-top:1px dashed var(--line2)}
.fans .a1{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;font:600 28px/36px "Source Serif 4",Georgia,serif;letter-spacing:-.01em}
.root{font:500 13px/1 "JetBrains Mono",ui-monospace,monospace;padding:5px 8px;border-radius:7px;background:var(--sf3);color:var(--ink2);letter-spacing:0}
.fans .a2{font:400 17.5px/29px "Source Serif 4",Georgia,serif;color:var(--ink2);margin-top:10px;max-width:62ch}
.fact{display:flex;gap:8px;margin-top:auto;padding-top:20px}
.fhint{margin-top:auto;display:flex;align-items:center;gap:8px;font-size:13px;color:var(--mut);padding-top:22px}
.grades{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.grades button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:68px;border-radius:16px;border:1px solid var(--line2);background:var(--sf);font:680 15.5px/1.1 "Figtree";cursor:pointer}
.grades button small{font:500 12.5px/1 "Figtree";color:var(--mut);font-variant-numeric:tabular-nums}
.grades button kbd{position:absolute;top:7px;right:8px;padding:2px 5px;font-size:10.5px}
.grades .g0{color:var(--bad)}.grades .g1{color:var(--warn)}.grades .g2{color:var(--pr)}.grades .g3{color:var(--ok)}
.grades .g2{border-color:var(--pr);box-shadow:0 0 0 3px var(--pr-soft)}
.keys{display:flex;justify-content:center;gap:16px;margin-top:14px;font-size:12.5px;color:var(--mut)}
.keys span{display:inline-flex;align-items:center;gap:6px}

/* ---------- celular ---------- */
.phones{display:flex;gap:36px;flex-wrap:wrap}
.phone{position:relative;width:390px;height:844px;border-radius:46px;overflow:hidden;box-shadow:0 0 0 10px #101814,0 0 0 11px #2a3530,0 40px 70px -30px rgba(10,30,20,.6);flex:none}
.pv{height:100%;overflow:hidden;padding:0 16px 120px}
.status{height:46px;display:flex;align-items:center;justify-content:space-between;padding:0 14px 0 18px;font:650 14px/1 "Figtree"}

.mtop{display:flex;align-items:center;gap:10px;padding:6px 0 14px}
.mtop .av{width:40px;height:40px}
.mtop h1{font:740 25px/30px "Figtree";letter-spacing:-.025em;flex:1}
.mtop p{font-size:13px;color:var(--mut);line-height:1.2}
.mnav{position:absolute;left:12px;right:12px;bottom:14px;height:68px;border-radius:24px;display:grid;grid-template-columns:repeat(5,1fr);align-items:center;padding:0 6px;
 background:color-mix(in oklab,var(--sf) 90%,transparent);backdrop-filter:blur(18px) saturate(1.4);border:1px solid var(--line);box-shadow:var(--e3);z-index:5}
.mnav a{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;font:620 11px/1 "Figtree";color:var(--mut);text-decoration:none}
.mnav a .pill{display:grid;place-items:center;width:56px;height:30px;border-radius:999px}
.mnav a svg.i{width:21px;height:21px}
.mnav a.on{color:var(--ink)}.mnav a.on .pill{background:var(--sage);color:var(--sage-ink)}
.mnav a .cnt{position:absolute;top:-6px;left:calc(50% + 6px);height:18px;min-width:22px;font-size:10.5px;background:var(--ac);color:#fff;border-radius:999px;border:2px solid var(--sf)}
[data-theme=dark] .mnav a .cnt{color:#2a0d18}
.mhome{position:absolute;left:50%;bottom:6px;width:134px;height:5px;border-radius:5px;background:var(--ink);opacity:.8;transform:translateX(-50%);z-index:6}
.mh .card.pad{padding:18px}
.mh .hoje .big strong{font-size:50px}
.mh .cont{border-radius:26px;padding:20px 18px 16px;margin-top:14px}
.mh .cont h2{font-size:21px;line-height:26px}
.mh .tc{padding:10px 12px 10px 10px;gap:12px}.mh .tc.now{padding:12px}
.mh .tc .m{gap:10px}
.mh .sec{display:flex;align-items:center;margin:22px 2px 12px}
.mh .sysgrid{grid-template-columns:1fr 1fr;gap:10px}
.mh .systile{background:var(--sf)}
.hscroll{display:flex;gap:8px;overflow:hidden;margin:0 -16px;padding:0 16px}.hscroll>*{flex:none}
.ask{list-style:none;margin:12px 0 16px}
.ask li{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line);font-size:14.5px}
.ask li:last-child{border-bottom:0}
.ask li .tile.sm{background:var(--pr-soft);color:var(--pr-ink)}
.ask li>span:not(.tile){flex:1}.ask li em{font-style:normal;font-size:13px;color:var(--mut)}
.mstudy .pv{padding-bottom:0;display:flex;flex-direction:column}
.mstudy .fc{margin-top:18px;margin-bottom:26px;flex:1;display:flex}
.mstudy .face{padding:20px 20px 18px;min-height:0;flex:1;border-radius:26px}
.mstudy .fc::before,.mstudy .fc::after{border-radius:26px}
.mstudy .fq{font-size:24px;line-height:31px;margin-top:22px}
.mstudy .fans .a1{font-size:24px;line-height:30px}
.mstudy .fans .a2{font-size:16px;line-height:26px}
.mstudy .grades{gap:8px}.mstudy .grades button{height:64px;font-size:14.5px}
.mstudy .bottom{padding:0 0 34px}

/* ---------- componentes ---------- */
.kit{padding:32px 36px 40px;display:flex;flex-direction:column;gap:26px}
.kit h3{font:650 13px/1 "Figtree";color:var(--mut);margin-bottom:12px;letter-spacing:.01em}
.opt{display:flex;align-items:center;gap:14px;width:100%;min-height:54px;padding:12px 16px;border-radius:16px;border:1.5px solid var(--line2);background:var(--sf);font:500 15px/1.4 "Figtree";text-align:left;color:var(--ink)}
.opt .L{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--sf3);font:700 13px/1 "Figtree";color:var(--ink2);flex:none}
.opt .r{margin-left:auto;display:inline-flex;align-items:center;gap:6px;font:650 13px/1 "Figtree"}
.opt.ok{border-color:var(--ok);background:var(--ok-soft)}.opt.ok .L{background:var(--ok);color:var(--sf)}.opt.ok .r{color:var(--ok)}
.opt.bad{border-color:var(--bad);background:var(--bad-soft)}.opt.bad .L{background:var(--bad);color:var(--sf)}.opt.bad .r{color:var(--bad)}
.opt.sel{border-color:var(--pr);background:var(--pr-soft)}.opt.sel .L{background:var(--pr-fill);color:var(--pr-on)}
.opts{display:flex;flex-direction:column;gap:8px}
.toast{white-space:nowrap;display:inline-flex;align-items:center;gap:12px;padding:12px 14px 12px 16px;border-radius:16px;background:var(--ink);color:var(--bg);font:560 14px/1.3 "Figtree";box-shadow:var(--e3)}
.toast .okc{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#a9d2b0;color:#14211b}.toast .okc svg.i{width:14px;height:14px;stroke-width:2.8}
.toast a{color:#a9d2b0;font-weight:700;text-decoration:none;margin-left:6px}
[data-theme=dark] .toast a{color:#1d6b4c}
[data-theme=dark] .toast .okc{background:#1d6b4c;color:#fff}
.modalwrap{position:relative;border-radius:20px;background:var(--scrim);padding:26px;display:grid;place-items:center}
.modal{width:100%;max-width:420px;background:var(--sf);border-radius:24px;box-shadow:var(--e3);padding:22px 22px 18px;border:1px solid var(--line)}
.modal .mh2{display:flex;align-items:flex-start;gap:12px}
.modal p{font-size:14.5px;color:var(--ink2);margin:10px 0 20px}
.modal .acts{display:flex;justify-content:flex-end;gap:8px}
.empty{display:flex;flex-direction:column;align-items:center;text-align:center;padding:26px 20px;border:1px dashed var(--line2);border-radius:20px}
.empty .tile{width:56px;height:56px;border-radius:18px;background:var(--pr-soft);color:var(--pr)}.empty .tile svg.i{width:26px;height:26px}
.empty b{font:650 16px/1.3 "Figtree";margin-top:14px}.empty p{font-size:14px;color:var(--mut);max-width:34ch;margin:6px 0 16px}
.field{display:flex;flex-direction:column;gap:6px;font:600 13px/1 "Figtree";color:var(--ink2)}
.field .in{height:46px;border-radius:12px;border:1px solid var(--field);background:var(--sf);display:flex;align-items:center;padding:0 14px;font:450 15px/1 "Figtree";color:var(--mut)}
.field .in.f{border-color:var(--pr);box-shadow:0 0 0 3px var(--pr-soft);color:var(--ink)}
.swatches{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}
.sw{border-radius:12px;padding:10px;border:1px solid var(--line);font:600 11.5px/1.3 "Figtree";min-height:58px;display:flex;flex-direction:column;justify-content:flex-end}
.sw code{font:500 10.5px/1.2 "JetBrains Mono";opacity:.85}
.systrip{display:grid;grid-template-columns:repeat(9,1fr);gap:8px}
.systrip div{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:11px;color:var(--ink2);text-align:center;line-height:1.15}
"""
CSS = CSS.replace('SYSCSS', '\n'.join(sys_css))

# ---------------------------------------------------------------- peças
NAV1 = [('home', 'Início', True, ''), ('book', 'Anatomia teórica', False, ''), ('lab', 'Laboratório prático', False, ''), ('cube', 'Atlas 3D', False, ''),
        ('cards', 'Flashcards', False, '34'), ('exam', 'Simulados', False, '')]
NAV2 = [('chart', 'Meu progresso'), ('library', 'Materiais e biblioteca'), ('sliders', 'Configurações')]

def side(active='Início', col=False):
    n1 = ''.join(f'<a class="{"on" if n == active else ""}" title="{n}">{ic(i)}{"" if col else f"<span>{n}</span>"}{f"<span class=cnt>{c}</span>" if c and not col else ""}</a>' for i, n, _, c in NAV1)
    n2 = ''.join(f'<a class="{"on" if n == active else ""}" title="{n}">{ic(i)}{"" if col else f"<span>{n}</span>"}</a>' for i, n in NAV2)
    brand = f'<div class="brand"><span class="lg">{ic("logo")}</span>{"" if col else "<div><b>Corpus</b><small>Anatomia humana</small></div>"}</div>'
    foot = '' if col else '<div class="sidefoot"><span class="av">AC</span><div style="flex:1"><b>Ana Clara</b><span>Progresso salvo na conta</span></div></div>'
    return f'<aside class="side">{brand}<nav class="nav">{n1}</nav><nav class="nav">{n2}</nav>{foot}</aside>'

def top(theme):
    return (f'<header class="top"><div class="gsearch">{ic("search")}<span>Buscar músculo, nervo, acidente ósseo…</span><kbd>/</kbd></div><span class="sp"></span>'
            f'<span class="ibtn" title="Assistente de estudos">{ic("spark")}</span><span class="ibtn" title="Alternar tema">{ic("sun" if theme == "dark" else "moon")}</span><span class="av">AC</span></header>')

def trail(mobile=False):
    items = [
        ('done', 'Toracoapendiculares anteriores', 'Seção 1', '7 min'),
        ('done', 'Escapuloumerais e manguito rotador', 'Seção 2', '8 min'),
        ('now', 'Compartimento anterior do braço', 'Seção 3 de 9', '6 min'),
        ('', 'Compartimento posterior do braço', 'Seção 4', '5 min'),
    ]
    if mobile: items = items[2:4]
    out = []
    for st, t, s, mn in items:
        node = f'<span class="nd done">{ic("check")}</span>' if st == 'done' else '<span class="nd now"></span>' if st == 'now' else '<span class="nd"></span>'
        if st == 'now':
            card = (f'<div class="tc now">{tile("muscular", "sm")}<div><b>{t}</b><div class="m"><span>{s}</span><span>{ic("clock")}{mn}</span>{"" if mobile else "<span>bíceps, braquial, coracobraquial</span>"}</div></div>'
                    f'{"<span class=gocirc title=Retomar>" + ic("play") + "</span>" if mobile else "<span class=\"btn p s\">" + ic("play") + "Retomar</span>"}</div>')
        else:
            card = f'<div class="tc {st}"><span class="tile sm">{ic("check" if st == "done" else "book")}</span><div><b>{t}</b><div class="m"><span>{s}</span><span>{ic("clock")}{mn}</span></div></div>{ic("chev")}</div>'
        out.append(f'<li>{node}{card}</li>')
    return '<ol class="trail">' + ''.join(out) + '</ol>'

def cont(mobile=False):
    return (f'<section class="cont ondark"><div class="ctop">{tile("muscular", "lg")}<div><div class="lbl">Você parou aqui há 2 horas</div><h2>Músculos do membro superior</h2></div>'
            f'{"" if mobile else ring(22, 70, 7, "22%")}</div>'
            f'<div class="seg"><b class="on">{ic("book")}{"Ler" if mobile else "Ler o módulo"}</b><b>{ic("cards")}{"Revisar 200" if mobile else "Revisar 200 cartões"}</b></div>'
            f'{trail(mobile)}'
            f'<div class="cfoot"><span>{"2 de 9 seções lidas" if mobile else "2 de 9 seções lidas, cerca de 35 min restantes"}</span><span class="sp"></span><a>Ver todas{ic("chev")}</a></div>'
            f'{"" if mobile else "<div class=cnext>" + tile("geral", "", "exam") + "<div style=flex:1><b>Ao terminar a leitura, teste o módulo</b><span>10 cartões de fixação que já entram na sua revisão</span></div><span class=\"btn s on-deep\">Testar módulo</span></div>"}</section>')

def hoje(mobile=False):
    plan = [('done', 'Revisar 20 cartões de osteologia'), ('done', 'Identificar 5 estruturas no laboratório'), ('', 'Terminar a seção 3 de Músculos do MS'), ('', 'Simulado curto: plexo braquial, 10 questões')]
    wk = ''.join(f'<i class="{c}">{d}</i>' for d, c in zip('STQQSSD', ['on', 'on', 'on', 'on', 'on', 'today', '']))
    planhtml = '' if mobile else (f'<div class="row" style="margin-top:20px"><h4 class="t-h4">Plano de hoje</h4><span class="sp"></span><span class="t-sm mut">2 de 4</span></div><ul class="plan">'
                                  + ''.join(f'<li class="{s}"><span class="ck {"on" if s else ""}">{ic("check") if s else ""}</span><span>{t}</span></li>' for s, t in plan) + '</ul>')
    exam = '' if mobile else f'<div class="exam">{tile("geral", "sm", "calendar")}<div style="flex:1"><div class="row" style="gap:8px"><b>Prova prática 2 em 9 dias</b><span class="sp"></span><span class="tag ok">{ic("check")}No ritmo</span></div><span>Faltam 3 baralhos; neste ritmo, você termina em 7 dias.</span></div></div>'
    return (f'<section class="card pad hoje"><div class="ch"><h3 class="t-h3">Hoje</h3><span class="sp"></span>{"<span class=\"tag ac\">" + ic("flame") + "6 dias seguidos</span>" if mobile else "<span class=t-sm>cerca de 14 min</span>"}</div>'
            f'<div class="big"><strong>34</strong><span><b>cartões para revisar</b>{"" if mobile else "Comece pelas revisões; os novos vêm depois."}</span></div>'
            f'<div class="bar stack" style="height:10px"><i style="width:55%;background:var(--ok)"></i><i style="width:9%;background:var(--ac)"></i><i style="width:36%;background:var(--info)"></i></div>'
            f'<div class="legend"><span><i class="dot" style="background:var(--ok)"></i>Revisar <b class="num">19</b></span><span><i class="dot" style="background:var(--ac)"></i>Aprendendo <b class="num">3</b></span><span><i class="dot" style="background:var(--info)"></i>Novos <b class="num">12</b></span></div>'
            f'<div class="row" style="margin-top:18px"><span class="btn p {"w" if mobile else ""}" style="flex:1">{ic("play")}Começar revisão</span>{"" if mobile else "<span class=btn>Escolher baralho</span>"}</div>'
            f'{exam}{planhtml}'
            f'{"" if mobile else "<div class=streak><span class=fl>" + ic("flame") + "</span><div><b class=t-h4 style=display:block>6 dias seguidos</b><span class=\"t-sm mut\">1 folga guardada</span></div><div class=wk>" + wk + "</div></div>"}</section>')

SYSDATA = [('esqueletico', 'Esquelético', 4, 60), ('articular', 'Articular', 1, 40), ('muscular', 'Muscular', 4, 6), ('nervoso', 'Nervoso', 3, 7),
           ('cardiovascular', 'Cardiovascular', 2, 10), ('respiratorio', 'Respiratório', 1, 0), ('digestorio', 'Digestório', 5, 0), ('neuro', 'Neuroanatomia', 4, 35)]

def systile(k, n, mods, p):
    prog = f'<div class="pp"><div class="bar thin"><i style="width:{p}%"></i></div><span class="num">{p}%</span></div>' if p else '<div class="pp"><span>Não iniciado</span></div>'
    return f'<div class="systile">{tile(k)}<b>{n}</b><div class="m">{mods} módulo{"s" if mods > 1 else ""}</div>{prog}</div>'

def dashboard(theme):
    weak = [('Plexo braquial: ramos terminais', 12, 25), ('Nervos cranianos: forames', 11, 20), ('Acidentes ósseos do úmero', 14, 23), ('Manguito rotador', 9, 14)]
    def wcol(p): return 'var(--bad)' if p < 50 else 'var(--warn)' if p < 70 else 'var(--ok)'
    weakhtml = ''.join(f'<li><div class="row"><span>{n}</span><span class="sp"></span><span class="num">{a} de {b}</span><b class="num" style="width:40px;text-align:right">{round(100*a/b)}%</b></div><div class="bar thin"><i style="width:{100*a/b:.0f}%;background:{wcol(100*a/b)}"></i></div></li>' for n, a, b in weak)
    mins = [25, 40, 0, 35, 50, 20, 0, 45, 30, 55, 40, 0, 35, 22]
    days = 'QQSSDSTQQSSDS'
    cols = ''.join(f'<div class="b {"today" if i == 13 else ""}"><i class="{"" if m else "z"}" style="height:{max(3, m/60*100):.0f}%"></i><span>{"hoje" if i == 13 else d}</span></div>' for i, (m, d) in enumerate(zip(mins, 'QSSDSTQQSSDSTQ')))
    sims = [(58, 'Osteo MS'), (64, 'Ombro'), (72, 'Braço'), (55, 'Plexo'), (80, 'Antebraço')]
    simcols = ''.join(f'<div class="b"><i style="height:{s}%;background:{wcol(s)}"></i><span class="num" style="color:var(--ink);font-weight:650">{s}</span></div>' for s, _ in sims)
    goals = [('Tempo de estudo', 205, 300, 'min'), ('Cartões revisados', 118, 150, 'cartões'), ('Simulados', 2, 3, 'simulados')]
    goalhtml = ''.join(f'<div class="goal"><div class="row"><span>{n}</span><span class="sp"></span><span class="num"><b>{a}</b> <span class="mut">de {b} {u}</span></span></div><div class="bar thin"><i style="width:{100*a/b:.0f}%"></i></div></div>' for n, a, b, u in goals)
    return f'''<div class="frame" data-theme="{theme}"><div class="app">{side()}<div class="main">{top(theme)}<main class="view">
  <div class="head"><div class="t"><h1 class="t-display">Boa tarde, Ana.</h1><p>Você tem 34 cartões para revisar e está há 6 dias seguidos estudando.</p></div>
   <span class="btn">{ic("chart")}Ver progresso</span></div>
  <div class="dash">{cont()}{hoje()}</div>
  <div class="dash2">
   <section class="card pad"><div class="ch"><h3 class="t-h3">Seus sistemas</h3><span class="t-sm">17 sistemas, 36 módulos</span><span class="sp"></span><span class="btn g s">Ver todos{ic("chev")}</span></div>
    <div class="sysgrid">{''.join(systile(*s) for s in SYSDATA)}</div></section>
   <section class="card pad"><div class="ch"><h3 class="t-h3">Precisa de revisão</h3><span class="sp"></span><span class="t-sm">acerto nos últimos 14 dias</span></div>
    <ul class="weak">{weakhtml}</ul><span class="btn s" style="margin-top:12px">{ic("target")}Treinar estes 4 temas</span></section>
  </div>
  <div class="dash3">
   <section class="card pad"><div class="ch"><h3 class="t-h4">Minutos por dia</h3><span class="sp"></span><span class="t-sm num">6 h 37 min em 14 dias</span></div><div class="cols">{cols}</div></section>
   <section class="card pad"><div class="ch"><h3 class="t-h4">Simulados</h3><span class="sp"></span><span class="t-sm">últimos 5, em %</span></div><div class="cols">{simcols}</div></section>
   <section class="card pad"><div class="ch"><h3 class="t-h4">Metas da semana</h3><span class="sp"></span><span class="btn g s">{ic("pen")}Editar</span></div>{goalhtml}</section>
  </div>
</main></div></div></div>'''

TEO = [
 ('esqueletico', 'Sistema esquelético', [('done', 'Ossos do membro superior', 'Moore, cap. 6', 35, 187, '7 de 7 seções'), ('done', 'Ossos do membro inferior', 'Moore, cap. 7', 35, 160, '7 de 7 seções'),
   (40, 'Coluna vertebral e tórax ósseo', 'Moore, cap. 4', 35, 96, '3 de 8 seções'), ('new', 'Crânio ósseo', 'Moore, cap. 8', 30, 120, '9 seções')]),
 ('muscular', 'Sistema muscular', [(22, 'Músculos do membro superior', 'Moore, cap. 6', 50, 200, '2 de 9 seções'), ('new', 'Músculos do membro inferior', 'Moore, cap. 7', 50, 208, '9 seções'),
   ('new', 'Músculos da parede do tórax, abdome e dorso', 'Moore, cap. 4 e 5', 40, 120, '8 seções'), ('new', 'Músculos da cabeça e do pescoço', 'Moore, cap. 8 e 9', 30, 184, '7 seções')]),
 ('nervoso', 'Sistema nervoso', [(20, 'Medula espinal e nervos espinais', 'Machado, cap. 3', 35, 64, '2 de 8 seções'), ('new', 'Sistema nervoso periférico e plexos', 'Moore, cap. 1', 40, 50, '10 seções'),
   ('new', 'Nervos do membro inferior', 'Moore, cap. 7', 30, 42, '6 seções')]),
]
RAIL = [('geral', 'Anatomia geral', 1), ('esqueletico', 'Esquelético', 4), ('articular', 'Articular', 1), ('muscular', 'Muscular', 4), ('cardiovascular', 'Cardiovascular', 2),
        ('respiratorio', 'Respiratório', 1), ('digestorio', 'Digestório', 5), ('urinario', 'Urinário', 1), ('genital', 'Genital masculino', 1), ('genital', 'Genital feminino', 1),
        ('nervoso', 'Nervoso', 3), ('neuro', 'Neuroanatomia', 4), ('endocrino', 'Endócrino', 1), ('linfatico', 'Linfático', 1), ('sentidos', 'Órgãos dos sentidos', 2),
        ('topografica', 'Topográfica', 3), ('seccional', 'Seccional', 1)]

def mrow(st, t, src, mn, cards, secs):
    if st == 'done': s, pg = f'<span class="st done">{ic("check")}</span>', f'<span class="tag ok">{ic("check")}Concluído</span>'
    elif st == 'new': s, pg = '<span class="st new"></span>', '<span class="mut">Não iniciado</span>'
    else: s, pg = f'<span class="st">{ring(st, 26, 3.5, "", "ring")}</span>', f'<div class="bar thin"><i style="width:{st}%"></i></div><span class="num">{st}%</span>'
    return (f'<div class="mrow {"cur" if st == 22 else ""}">{s}<div><b>{t}</b><div class="m"><span>{ic("list")}{secs}</span><span>{ic("clock")}{mn} min</span><span>{ic("cards")}{cards} cartões</span><span>{ic("book")}{src}</span></div></div>'
            f'<div class="pg">{pg}</div>{ic("chev")}</div>')

def teoria(theme):
    rail = f'<a class="on"><span class="all">{ic("list")}</span><span>Todos os sistemas</span><span class="n">36</span></a>' + ''.join(f'<a>{tile(k, "xs")}<span>{n}</span><span class="n">{c}</span></a>' for k, n, c in RAIL)
    grps = ''
    for k, n, mods in TEO:
        done = sum(1 for m in mods if m[0] == 'done'); p = round(sum(100 if m[0] == 'done' else 0 if m[0] == 'new' else m[0] for m in mods) / len(mods))
        grps += (f'<section class="grp"><div class="grp-h">{tile(k, "lg")}<div><h2 class="t-h2">{n}</h2><span class="t-sm">{len(mods)} módulos, {done} concluído{"s" if done != 1 else ""}</span></div>'
                 f'<div class="pct"><div class="bar thin"><i style="width:{p}%"></i></div><span class="num">{p}%</span></div></div><div class="card mlist">{"".join(mrow(*m) for m in mods)}</div></section>')
    return f'''<div class="frame" data-theme="{theme}"><div class="app">{side("Anatomia teórica")}<div class="main">{top(theme)}<main class="view">
  <div class="head"><div class="t"><h1 class="t-h1">Anatomia teórica</h1><p>36 módulos por sistema, conferidos com Moore, Machado e as aulas da UFC.</p></div>
   <div class="seg"><b class="on">Todos</b><b>Em andamento <span class="cnt" style="margin-left:2px">3</span></b><b>Concluídos</b></div></div>
  <div class="teo"><nav class="rail">{rail}</nav><div>{grps}</div></div>
</main></div></div></div>'''

def flashcard(theme):
    return f'''<div class="frame" data-theme="{theme}"><div class="app col">{side("Flashcards", True)}<div class="main">{top(theme)}<main class="view">
 <div class="study">
  <div class="sbar"><span class="btn g s">{ic("arrowl")}Baralhos</span><div class="deck"><b>Membro superior: músculos</b><span>Origem, inserção, inervação e ação</span></div><span class="tag num">12 de 34</span></div>
  <div class="sprog"><div class="bar thin stack"><i style="width:30%;background:var(--ok)"></i><i style="width:5%;background:var(--bad)"></i></div>
   <div class="srs"><span><i class="dot" style="background:var(--ok)"></i>Revisar <b class="num">9</b></span><span><i class="dot" style="background:var(--ac)"></i>Aprendendo <b class="num">2</b></span><span><i class="dot" style="background:var(--info)"></i>Novos <b class="num">11</b></span></div></div>
  <div class="fc"><div class="face">
   <div class="fhead">{tile("muscular", "sm")}<span>Braço, compartimento anterior</span><span class="sp"></span><span class="tag pr">Inervação</span><span class="ibtn s ghost" title="Marcar">{ic("bookmark")}</span></div>
   <div class="fq">Qual nervo inerva o m. bíceps braquial?</div>
   <div class="fans"><div class="a1">N. musculocutâneo <span class="root">C5–C7</span></div>
    <p class="a2">Ramo terminal do fascículo lateral do plexo braquial. Perfura o m. coracobraquial e desce entre o bíceps braquial e o braquial, inervando os músculos do compartimento anterior do braço.</p></div>
   <div class="fact"><span class="btn s">{ic("cube")}Ver no Atlas 3D</span><span class="btn g s">{ic("book")}Abrir na teoria</span></div>
  </div></div>
  <div class="grades"><button class="g0"><kbd>1</kbd>Errei<small>&lt; 1 min</small></button><button class="g1"><kbd>2</kbd>Difícil<small>2 dias</small></button><button class="g2"><kbd>3</kbd>Bom<small>4 dias</small></button><button class="g3"><kbd>4</kbd>Fácil<small>9 dias</small></button></div>
  <div class="keys"><span><kbd>Espaço</kbd>vira o cartão</span><span><kbd>1</kbd>a<kbd>4</kbd>avaliam</span><span><kbd>E</kbd>edita</span></div>
 </div>
</main></div></div></div>'''

# ---------------------------------------------------------------- celular
def mnav(active='Início', badge=True):
    items = [('home', 'Início', ''), ('book', 'Teoria', ''), ('lab', 'Lab', ''), ('cube', 'Atlas 3D', ''), ('cards', 'Flashcards', '34' if badge else '')]
    return '<nav class="mnav">' + ''.join(f'<a class="{"on" if n == active else ""}"><span class="pill">{ic(i)}</span>{n}{f"<span class=cnt>{c}</span>" if c else ""}</a>' for i, n, c in items) + '</nav><span class="mhome"></span>'

def status(): return '<div class="status"><span>14:32</span><svg width="64" height="12" viewBox="0 0 64 12" fill="currentColor"><rect x="0" y="7" width="3" height="5" rx="1"/><rect x="5" y="5" width="3" height="7" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="1" width="3" height="11" rx="1"/><rect x="38" y="1" width="22" height="10.5" rx="3" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"/><rect x="40" y="3" width="15" height="6.5" rx="1.5"/><rect x="61" y="4" width="2" height="4" rx="1" opacity=".5"/></svg></div>'

def mdash(theme):
    return f'''<div class="phone mh" data-theme="{theme}"><div class="pv">{status()}
  <div class="mtop"><span class="av">AC</span><div style="flex:1"><h1>Boa tarde, Ana.</h1><p>Segunda, 8 de dezembro</p></div><span class="ibtn s">{ic("search")}</span></div>
  {hoje(True)}{cont(True)}
  <div class="sec"><h3 class="t-h3">Seus sistemas</h3><span class="sp"></span><span class="btn g s">Ver todos</span></div>
  <div class="sysgrid">{''.join(systile(*s) for s in SYSDATA[:4])}</div>
 </div>{mnav()}</div>'''

def mfirst(theme):
    steps = [('now', 'Introdução e sistema esquelético', 'Passo 1', '25 min'), ('', 'Aprender 20 cartões de osteologia', 'Passo 2', '10 min'), ('', 'Simulado curto, 10 questões', 'Passo 3', '8 min')]
    items = ''
    for st, t, s, mn in steps:
        node = '<span class="nd now"></span>' if st else '<span class="nd"></span>'
        card = (f'<div class="tc now">{tile("geral", "sm")}<div><b>{t}</b><div class="m"><span>{s}</span><span>{ic("clock")}{mn}</span></div></div><span class="gocirc" title="Começar">{ic("play")}</span></div>' if st else
                f'<div class="tc"><span class="tile sm">{ic("cards" if "cartões" in t else "exam")}</span><div><b>{t}</b><div class="m"><span>{s}</span><span>{ic("clock")}{mn}</span></div></div>{ic("chev")}</div>')
        items += f'<li>{node}{card}</li>'
    return f'''<div class="phone mh" data-theme="{theme}"><div class="pv">{status()}
  <div class="mtop"><span class="av">{ic("user")}</span><div style="flex:1"><h1>Boas-vindas ao Corpus</h1><p>O painel se preenche com os seus resultados.</p></div></div>
  <section class="card pad"><h3 class="t-h3">Monte seu plano em 3 perguntas</h3>
   <ul class="ask"><li>{tile("geral", "sm", "book")}<span>O que você está estudando agora?</span><em>Membro superior</em></li>
    <li>{tile("geral", "sm", "calendar")}<span>Quando é a próxima prova?</span><em>17 de dez.</em></li>
    <li>{tile("geral", "sm", "clock")}<span>Quanto tempo por dia?</span><em>30 min</em></li></ul>
   <span class="btn p w">Montar meu plano</span></section>
  <section class="cont ondark"><div class="lbl">Ou comece direto por aqui</div><h2 style="margin-top:2px">Primeiros passos</h2><ol class="trail">{items}</ol></section>
  <div class="sec"><h3 class="t-h3">Escolha um sistema</h3><span class="sp"></span><span class="btn g s">Ver os 17</span></div>
  <div class="sysgrid">{''.join(systile(k, n, m, 0) for k, n, m, _ in SYSDATA[:4])}</div>
 </div>{mnav(badge=False)}</div>'''

def mteoria(theme):
    chips = f'<span class="chip txt on">Todos</span>' + ''.join(f'<span class="chip">{tile(k, "xs")}{n}</span>' for k, n, _ in RAIL[1:5])
    rows = ''.join(f'<div class="mrow" style="grid-template-columns:28px minmax(0,1fr) 18px;padding:13px 16px">{ "<span class=\"st done\">"+ic("check")+"</span>" if st=="done" else "<span class=\"st new\"></span>" if st=="new" else "<span class=st>"+ring(st,26,3.5,"","ring")+"</span>"}<div><b style="font-size:15px">{t}</b><div class="m"><span>{ic("clock")}{mn} min</span><span>{secs}</span></div></div>{ic("chev")}</div>' for st, t, src, mn, cards, secs in TEO[1][2])
    rows2 = ''.join(f'<div class="mrow" style="grid-template-columns:28px minmax(0,1fr) 18px;padding:13px 16px">{ "<span class=\"st done\">"+ic("check")+"</span>" if st=="done" else "<span class=\"st new\"></span>" if st=="new" else "<span class=st>"+ring(st,26,3.5,"","ring")+"</span>"}<div><b style="font-size:15px">{t}</b><div class="m"><span>{ic("clock")}{mn} min</span><span>{secs}</span></div></div>{ic("chev")}</div>' for st, t, src, mn, cards, secs in TEO[0][2][:3])
    return f'''<div class="phone mh" data-theme="{theme}"><div class="pv">{status()}
  <div class="mtop"><div style="flex:1"><h1>Anatomia teórica</h1><p>36 módulos por sistema</p></div><span class="ibtn s">{ic("search")}</span></div>
  <div class="hscroll">{chips}</div>
  <div class="grp-h" style="margin:22px 0 10px">{tile("muscular")}<div><h2 class="t-h3">Sistema muscular</h2><span class="t-sm">4 módulos, 1 em andamento</span></div></div>
  <div class="card mlist">{rows}</div>
  <div class="grp-h" style="margin:22px 0 10px">{tile("esqueletico")}<div><h2 class="t-h3">Sistema esquelético</h2><span class="t-sm">4 módulos, 2 concluídos</span></div></div>
  <div class="card mlist">{rows2}</div>
 </div>{mnav("Teoria")}</div>'''

def mstudy(theme, back):
    face_front = (f'<div class="fq">Qual nervo inerva o m. bíceps braquial?</div><div class="fhint">{ic("flip")}Toque no cartão para ver a resposta</div>')
    face_back = (f'<div class="fq" style="font-size:17px;line-height:24px;color:var(--mut);margin-top:16px">Qual nervo inerva o m. bíceps braquial?</div>'
                 f'<div class="fans" style="margin-top:16px;padding-top:16px"><div class="a1">N. musculocutâneo <span class="root">C5–C7</span></div><p class="a2">Ramo terminal do fascículo lateral. Perfura o m. coracobraquial e desce entre o bíceps e o braquial.</p></div>'
                 f'<div class="fact"><span class="btn s">{ic("cube")}Ver no Atlas 3D</span></div>')
    bottom = (f'<div class="grades"><button class="g0">Errei<small>&lt; 1 min</small></button><button class="g1">Difícil<small>2 dias</small></button><button class="g2">Bom<small>4 dias</small></button><button class="g3">Fácil<small>9 dias</small></button></div>' if back
              else f'<span class="btn p lg w">Mostrar resposta</span><div class="row" style="justify-content:center;margin-top:12px;font-size:13.5px;color:var(--ink2)"><span class="btn g s">{ic("keyboard")}Responder digitando</span></div>')
    return f'''<div class="phone mstudy" data-theme="{theme}"><div class="pv">{status()}
  <div class="sbar"><span class="ibtn s">{ic("x")}</span><div class="deck"><b>Membro superior: músculos</b><span>12 de 34</span></div><span class="ibtn s">{ic("bookmark")}</span></div>
  <div class="sprog" style="margin-top:12px"><div class="bar thin stack"><i style="width:30%;background:var(--ok)"></i><i style="width:5%;background:var(--bad)"></i></div></div>
  <div class="fc"><div class="face"><div class="fhead">{tile("muscular", "sm")}<span>Braço, compart. anterior</span><span class="sp"></span><span class="tag pr">Inervação</span></div>{face_back if back else face_front}</div></div>
  <div class="bottom">{bottom}</div>
 </div><span class="mhome"></span></div>'''

def kit(theme):
    sw = [('bg', 'var(--bg)', 'var(--ink)'), ('sf 1', 'var(--sf)', 'var(--ink)'), ('sf 2', 'var(--sf2)', 'var(--ink)'), ('sf 3', 'var(--sf3)', 'var(--ink)'), ('primária', 'var(--pr-fill)', 'var(--pr-on)'), ('sálvia', 'var(--sage)', 'var(--sage-ink)'),
          ('acento', 'var(--ac)', 'var(--sf)'), ('info', 'var(--info)', 'var(--sf)'), ('ok', 'var(--ok)', 'var(--sf)'), ('aviso', 'var(--warn)', 'var(--sf)'), ('erro', 'var(--bad)', 'var(--sf)'), ('painel', 'var(--deep)', 'var(--deep-ink)')]
    swh = ''.join(f'<div class="sw" style="background:{b};color:{c}">{n}</div>' for n, b, c in sw)
    sysh = ''.join(f'<div>{tile(k)}<span>{n}</span></div>' for k, n in [('esqueletico', 'Esquelético'), ('articular', 'Articular'), ('muscular', 'Muscular'), ('cardiovascular', 'Cardio&shy;vascular'), ('respiratorio', 'Respira&shy;tório'), ('digestorio', 'Digestório'), ('urinario', 'Urinário'), ('genital', 'Genital'), ('nervoso', 'Nervoso'),
                                                                        ('neuro', 'Neuro'), ('endocrino', 'Endócrino'), ('linfatico', 'Linfático'), ('sentidos', 'Sentidos'), ('tegumentar', 'Tegu&shy;mentar'), ('topografica', 'Topo&shy;gráfica'), ('seccional', 'Seccional'), ('geral', 'Geral')])
    return f'''<div data-theme="{theme}"><div class="kit">
 <div><h3>Cores</h3><div class="swatches">{swh}</div></div>
 <div><h3>Tiles por sistema</h3><div class="systrip">{sysh}</div></div>
 <div><h3>Botões</h3><div class="row" style="flex-wrap:wrap"><span class="btn p">{ic("play")}Começar revisão</span><span class="btn">Ver cartões</span><span class="btn g">Cancelar</span><span class="btn p s">Retomar</span><span class="ibtn">{ic("spark")}</span><span class="ibtn">{ic("moon")}</span><span class="btn focus">Foco visível</span></div></div>
 <div><h3>Chips, segmentado e etiquetas</h3><div class="chips"><span class="chip txt on">Todos</span><span class="chip">{tile("muscular", "xs")}Muscular</span><span class="chip">{tile("nervoso", "xs")}Nervoso</span><span class="chip">{tile("cardiovascular", "xs")}Cardiovascular</span></div>
  <div class="row" style="margin-top:12px;flex-wrap:wrap"><div class="seg"><b class="on">Ler</b><b>Revisar</b><b>Testar</b></div><span class="tag ok">{ic("check")}Concluído</span><span class="tag pr">40% lido</span><span class="tag ac">Aprendendo</span><span class="tag info">Novo</span><span class="tag warn">Variação</span></div></div>
 <div><h3>Progresso</h3><div class="row" style="gap:24px"><div style="flex:1"><div class="bar"><i style="width:62%"></i></div><div class="bar stack" style="margin-top:12px;height:10px"><i style="width:55%;background:var(--ok)"></i><i style="width:9%;background:var(--ac)"></i><i style="width:36%;background:var(--info)"></i></div></div>{ring(62, 64, 7, "62%")}</div></div>
 <div><h3>Campo</h3><div class="row" style="gap:12px;align-items:flex-end"><label class="field" style="flex:1">Sua resposta<span class="in">Escreva o nome da estrutura</span></label><label class="field" style="flex:1">Com foco<span class="in f">n. musculocutâneo</span></label></div></div>
 <div><h3>Questão de simulado</h3><p style="font:600 16.5px/1.45 Figtree;margin-bottom:12px">Na luxação anterior do ombro, a perda da abdução do braço indica lesão de qual nervo?</p><div class="opts">
  <div class="opt ok"><span class="L">A</span>N. axilar<span class="r">{ic("check")}Correta</span></div>
  <div class="opt bad"><span class="L">B</span>N. radial<span class="r">{ic("x")}Sua resposta</span></div>
  <div class="opt"><span class="L">C</span>N. musculocutâneo</div><div class="opt sel"><span class="L">D</span>N. supraescapular (selecionada, antes de conferir)</div></div></div>
 <div class="row" style="gap:16px;align-items:stretch">
  <div style="flex:1"><h3>Aviso (toast)</h3><div class="toast"><span class="okc">{ic("check")}</span>Cartão salvo em Meus cartões<a>Desfazer</a></div>
   <h3 style="margin-top:22px">Estado vazio</h3><div class="empty"><span class="tile">{ic("exam")}</span><b>Nenhum simulado ainda</b><p>Faça um simulado de 10 questões para ver a sua evolução aqui.</p><span class="btn p s">{ic("plus")}Criar simulado</span></div></div>
  <div style="flex:1.1"><h3>Diálogo</h3><div class="modalwrap"><div class="modal"><div class="mh2"><h3 class="t-h3" style="flex:1;color:var(--ink);margin:0;font-size:17px">Excluir o baralho “Plexo braquial”?</h3><span class="ibtn s ghost">{ic("x")}</span></div>
   <p>Os 24 cartões criados por você saem da revisão. O progresso dos cartões do banco anatômico continua salvo.</p><div class="acts"><span class="btn g">Cancelar</span><span class="btn bad">{ic("trash")}Excluir baralho</span></div></div></div></div>
 </div>
</div></div>'''

HTML = f'''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=1520">
<title>Corpus · Anatomia: direção visual Sálvia &amp; Obsidiana</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400..800&family=Source+Serif+4:opsz,wght@8..60,400..700&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
<style>{CSS}</style></head>
<body><div class="board">
<header><div style="flex:1"><h1>Corpus · Anatomia: Sálvia &amp; Obsidiana</h1><p>Proposta de interface. Cada tela aparece no tema claro e no escuro. Fontes: Figtree (interface), Source Serif 4 (leitura) e JetBrains Mono (atalhos e raízes nervosas).</p></div></header>

<div class="cap" id="dash">Início, computador <span>Estudante que já usa o app, tema claro</span></div>{dashboard("light")}
<div class="cap">Início, computador <span>tema escuro</span></div>{dashboard("dark")}

<div class="cap" id="mob">Início no celular <span>quem volta (claro e escuro) e a primeira visita</span></div>
<div class="phones">{mdash("light")}{mdash("dark")}{mfirst("light")}</div>

<div class="cap" id="teoria">Anatomia teórica, computador <span>trilho de sistemas à esquerda, módulos em lista</span></div>{teoria("light")}
<div class="cap">Anatomia teórica <span>tema escuro</span></div>{teoria("dark")}

<div class="cap" id="cards">Sessão de flashcards, computador <span>resposta aberta, menu recolhido para foco</span></div>{flashcard("light")}
<div class="cap">Sessão de flashcards <span>tema escuro</span></div>{flashcard("dark")}

<div class="cap" id="mob2">Celular <span>teoria (escuro), cartão fechado (claro) e aberto (escuro)</span></div>
<div class="phones">{mteoria("dark")}{mstudy("light", False)}{mstudy("dark", True)}</div>

<div class="cap" id="kit">Componentes <span>claro à esquerda, escuro à direita</span></div>
<div class="pair">{kit("light")}{kit("dark")}</div>
</div></body></html>'''

OUT.write_text(HTML, encoding='utf-8')
print('ok', OUT, len(HTML))
