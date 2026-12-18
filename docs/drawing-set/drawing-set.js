/* Drawing-set page.
   This is the site homepage (docs/index.html). Projects, views and balloon notes come from
   content/index.json, which
   scripts/build-index.ps1 builds from the Markdown files in docs/content/projects
   (photo: and note: lines). Site-wide settings (revisions, profile, finishes,
   sheet formats) come from drawing-set.json in this folder. Routes:
     #/                       drawing register      #/?f=Design   filtered
     #/sheet/<id>             assembly sheet        #/sheet/<id>?v=2  second view
     #/sheet/<id>/<k>         detail sheet k (1-based) of that assembly
     #/profile                engineer profile
     #/contact?ref=KP-005.2   request for information                          */
(function () {
  'use strict';

  // ── Constants (were design-canvas options) ────────────
  const LOGO_STYLE = 'badge';      // 'badge' = white strokes on a block, 'stroke' = strokes only
  const TYPEFACE = 'plex';         // 'plex' | 'barlow' | 'inter' | 'archivo'
  const STANDARD = 'ANSI';         // 'ANSI' (ASME Y14.1) | 'ISO' (ISO 5457)
  // Author tool: "Redline this view" only shows with ?annotate=1 in the URL.
  const ANNOTATE = new URLSearchParams(location.search).get('annotate') === '1';

  const HERE = new URL('./', document.currentScript.src);   // docs/drawing-set/
  const SITE = new URL('../', HERE);                        // docs/
  const ROLES = ['mark', 'btn', 'mk', 'tag', 'tagB', 'dot', 'link', 'press'];
  const RAMP = ['#1a1a1a', '#4d4d4d', '#808080', '#b3b3b3', '#e6e6e6'];
  const FILTERS = ['All', 'Design', 'Personal', 'Code'];
  const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';                   // zone letters skip I and O
  const FONTS = {
    plex: ["'IBM Plex Sans', 'Helvetica Neue', Arial, sans-serif", ''],
    barlow: ["'Barlow', 'Helvetica Neue', Arial, sans-serif", 'Barlow:wght@400;500;600;700'],
    inter: ["'Inter Tight', 'Helvetica Neue', Arial, sans-serif", 'Inter+Tight:wght@400;500;600;700'],
    archivo: ["'Archivo', 'Helvetica Neue', Arial, sans-serif", 'Archivo:wght@400;500;600;700']
  };
  const MARK_PATH = 'M25 11.5 V72.5 M60 11.5 L31 42 L60 72.5 M74 72.5 V17 H87 A13.5 13.5 0 0 1 87 44 H74';
  const ICON = {
    index: 'M10 2h16l6 6v18H10z M26 2v6h6 M14 13h14 M14 17h14 M14 21h9',
    profile: 'M2 24h36 M8 24 L11 9 Q20 13 29 9 L32 24 M20 9 V5',
    contact: 'M4 4h22v20H4z M8 9h14 M8 13h14 M8 17h8 M29 14h9 M34 10l4 4-4 4',
    cv: 'M12 2h16v24H12z M20 7v10 M16 13l4 4 4-4 M16 21h8'
  };
  const BEAM_GLYPH = '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M8 10 V30 M8 18 H52 L56 20 L52 22 H8 M54 10 A10 10 0 0 1 54 30"></path></svg>';

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  const asset = p => (p ? new URL(p, SITE).href : '');
  const capital = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
  const letter = i => String.fromCharCode(65 + i);
  const viewsTxt = n => (n ? n + (n > 1 ? ' VIEWS' : ' VIEW') : 'NO VIEW');
  const copy = text => { try { return navigator.clipboard.writeText(text); } catch (e) { return Promise.reject(e); } };
  const tint = (hex, f) => {
    const n = parseInt(hex.slice(1), 16);
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (255 - v) * f).toString(16).padStart(2, '0')).join('');
  };

  let CFG = null, ROOTS = [], ALL = [];
  const BYPATH = {}, BYFILE = {}, MD = {};
  const st = {
    finish: store.get('drawingset.finish', 'stock'),
    picker: false,
    node: null, v: 0, note: null,
    annot: false, draft: '', msg: '', out: '',
    mine: store.get('drawingset.redlines', {}),
    form: { topic: '', ref: 'General', name: '', email: '' },
    slip: '', slipMsg: '',
    fmt: { label: STANDARD + ' C', w: 0, h: 0 }
  };

  // ── Data ──────────────────────────────────────────────
  function prepare(projects) {
    const walk = (list, parent) => list.forEach((n, i) => {
      n.parent = parent;
      n.siblings = list;
      n.index = i;
      n.no = n.no || (parent ? parent.no + '.' + (i + 1) : 'KP-' + String(i + 1).padStart(3, '0'));
      n.short = n.short || n.title;
      n.cat = capital(n.category || '');
      n.year = n.year == null ? '' : String(n.year);
      n.yr = n.year.replace(/\s*[–-]\s*present$/i, '–NOW').replace(/^(\d{4})\s*[–-]\s*\d{2}(\d{2})$/, '$1–$2');
      n.toolsText = Array.isArray(n.tools) ? n.tools.join(', ') : (n.tools || '');
      n.kids = n.children || [];
      n.views = (n.photos && n.photos.length)
        ? n.photos.map(p => ({ src: p.src, caption: p.caption || n.title, alt: p.alt || p.caption || n.title, notes: p.notes || [] }))
        : (n.image ? [{ src: n.image, caption: n.title, alt: n.title, notes: [] }] : []);
      BYPATH[n.path] = n;
      if (n.file) BYFILE[n.file] = n;
      ALL.push(n);
      walk(n.kids, n);
    });
    ROOTS = projects;
    walk(projects, null);
  }
  const finish = () => CFG.finishes.find(f => f.id === st.finish) || CFG.finishes[0];
  const assyOf = n => (n.parent && !n.kids.length ? n.parent : n);   // the sheet whose tabs we show
  const isDetail = n => !!n.parent;
  const field = (n, k) => n[k] || (n.parent ? field(n.parent, k) : '');

  // ── Routing ───────────────────────────────────────────
  function sheetHash(n, v) {
    const base = n.parent ? sheetHash(n.parent) + '/' + (n.index + 1) : '#/sheet/' + n.path;
    return base + (v ? '?v=' + (v + 1) : '');
  }
  function findSheet(rest) {
    rest = decodeURIComponent(rest).replace(/\/+$/, '');
    if (BYPATH[rest]) return BYPATH[rest];
    const seg = rest.split('/');
    let n = BYPATH[seg[0]];
    for (let i = 1; n && i < seg.length; i++) n = /^\d+$/.test(seg[i]) ? n.kids[+seg[i] - 1] : BYPATH[n.path + '/' + seg[i]];
    return n || null;
  }
  function parseRoute() {
    const raw = location.hash.replace(/^#/, '') || '/';
    const [p, q] = raw.split('?');
    const qs = new URLSearchParams(q || '');
    if (p.indexOf('/sheet/') === 0) {
      const n = findSheet(p.slice(7));
      if (n) return { view: 'sheet', node: n, v: Math.max(0, (parseInt(qs.get('v'), 10) || 1) - 1) };
    }
    if (p === '/profile') return { view: 'profile' };
    if (p === '/contact') return { view: 'contact', ref: qs.get('ref') };
    const f = qs.get('f');
    return { view: 'index', filter: FILTERS.indexOf(f) > 0 ? f : 'All' };
  }
  const go = hash => { if (location.hash === hash) render(true); else location.hash = hash; };

  // ── Sheet format and zones (§6.1) ─────────────────────
  function layoutSheet(force) {
    const el = $('sheet');
    const pw = Math.round(el.offsetWidth / 4) * 4, phh = Math.round(el.offsetHeight / 4) * 4;
    if (!pw || !phh || (!force && pw === st.fmt.w && phh === st.fmt.h)) return;
    const iso = STANDARD === 'ISO';
    const SH = CFG.sheetFormats[iso ? 'ISO' : 'ANSI'].sizes;
    const pxPerUnit = iso ? 96 / 25.4 : 96;
    const land = pw >= phh;
    const pShort = Math.min(pw, phh) / pxPerUnit, pLong = Math.max(pw, phh) / pxPerUnit;
    // Smallest sheet whose short side fits the page; a longer page becomes an elongated sheet with more zones of the same length.
    const base = SH.find(x => x[1] >= pShort) || SH[SH.length - 1];
    const fit = base[2] >= pLong;
    const zoneLen = base[2] / base[4];
    const longZones = fit ? base[4] : Math.min(24, Math.ceil(pLong / zoneLen));
    const nH = land ? longZones : base[3], nV = land ? base[3] : longZones;
    st.fmt = { w: pw, h: phh, label: (iso ? 'ISO ' : 'ANSI ') + base[0] + (fit ? '' : ' ELONG.'), nH, nV };

    let z = '';
    for (let i = 0; i < nH; i++) {
      const n = iso ? i + 1 : nH - i;
      const s = `left:calc(22px + ${i} * (100% - 44px) / ${nH});width:calc((100% - 44px) / ${nH})`;
      const tick = i > 0 ? ' tick' : '';
      z += `<span class="zx t${tick}" style="${s}">${n}</span><span class="zx b${tick}" style="${s}">${n}</span>`;
    }
    for (let j = 0; j < nV; j++) {
      const n = iso ? LET[j] : LET[nV - 1 - j];
      const s = `top:calc(22px + ${j} * (100% - 44px) / ${nV});height:calc((100% - 44px) / ${nV})`;
      const tick = j > 0 ? ' tick' : '';
      z += `<span class="zy l${tick}" style="${s}">${n}</span><span class="zy r${tick}" style="${s}">${n}</span>`;
    }
    $('zones').innerHTML = z;

    // Revision block hangs from the top frame line, snapped to zones: the second zone from
    // the right, widened leftwards by whole zones to at least 250 px; otherwise it sits in flow.
    const rev = $('rev');
    const zp = (pw - 44) / nH;
    const rk = Math.max(1, Math.ceil(250 / zp));
    const rs = nH - 1 - rk;
    if (nH >= 3 && rs >= 0 && rs * zp >= 380 && pw >= 760) {
      rev.className = 'rev hang';
      rev.style.left = `calc((100% + 4px) * ${rs} / ${nH} - 2px)`;
      rev.style.width = `calc((100% + 4px) * ${rk} / ${nH})`;
    } else {
      rev.className = 'rev flow';
      rev.style.left = rev.style.width = '';
    }
    const size = $('tb-size');
    if (size) size.textContent = st.fmt.label + ' · 1:1';
  }

  // ── Header: logo, QC strip, revision, finish picker ──
  function logoSvg(w, h, style, colour) {
    const badge = style === 'badge';
    return `<svg width="${w}" height="${h}" viewBox="0 0 124 84" role="img" aria-label="KP monogram, Khoi Pham">` +
      (badge ? `<rect width="124" height="84" rx="12" fill="${esc(colour)}"></rect>` : '') +
      `<path d="${MARK_PATH}" fill="none" stroke="${badge ? '#fff' : esc(colour)}" stroke-width="11" stroke-linejoin="round"></path></svg>`;
  }

  function applyFinish() {
    const t = finish();
    ROLES.forEach(r => document.documentElement.style.setProperty('--' + r, t[r]));
    $('logo').innerHTML = logoSvg(72, 49, LOGO_STYLE, t.mark);
    const row = t.sw.map(c => c.hex).concat(RAMP);
    $('qcgrid').innerHTML = row.concat(row.map(h => tint(h, 0.5)))
      .map((h, i) => `<span style="background:${esc(h)};--i:${i % 10}"></span>`).join('');
    $('qclabel').textContent = 'QC · ' + t.finish;
    $('qc').setAttribute('aria-label', 'Colour check for the ' + t.name + ' finish. Click twice, or press Enter, to choose another keycap set');
    const fin = document.querySelector('.finish');
    if (fin) fin.outerHTML = finishField();
    if (st.picker) renderPicker();
  }

  function renderRev() {
    const r = CFG.revisions[CFG.revisions.length - 1];
    const el = $('rev');
    el.dataset.opens = r.opens;
    el.setAttribute('aria-label', 'Latest revision ' + r.rev + ': ' + r.text + ', ' + r.from + ' to ' + r.to + '. Open its sheet');
    el.innerHTML = `<span class="r1"><span class="no">REV ${esc(r.rev)}</span><span>${esc(r.from)} – ${esc(r.to)}</span></span><span class="r2">${esc(r.text)}</span>`;
  }

  function renderPicker() {
    const t = finish();
    $('picker').innerHTML = `
      <div class="ph2"><span>FINISH · GMK KEYCAP SET</span><span class="muted">${esc(t.name)} · ${esc(t.by)}</span></div>
      <div class="sets" role="group" aria-label="Choose a finish">
        ${CFG.finishes.map(f => `<button type="button" class="key" data-finish="${esc(f.id)}" data-k="fin-${esc(f.id)}" aria-pressed="${f.id === t.id}">
            <span class="minisw">${f.sw.map(c => `<span style="background:${esc(c.hex)}"></span>`).join('')}</span>
            <span class="label" style="font-size:13px">${esc(f.short)}</span></button>`).join('')}
      </div>
      <div class="swatches">
        ${t.sw.map(c => `<div class="swatch"><span class="chip" style="background:${esc(c.hex)}"></span><span class="row"><span>${esc(c.role)}</span><span>${esc(c.hex)}</span></span></div>`).join('')}
      </div>
      <span class="muted" style="font-size:12px">${esc(t.note)}</span>`;
  }

  function setPicker(open) {
    st.picker = open;
    $('picker').hidden = !open;
    document.querySelectorAll('.qc, .finish').forEach(b => b.setAttribute('aria-expanded', String(open)));
    if (open) renderPicker();
  }

  // Two-stage opening: the first click arms the control, a second click within 2 s opens
  // the picker; closing takes one click. Enter/Space open it straight away.
  let armed = null, armTimer = 0;
  function finishClick(el, e) {
    if (e.detail === 0) return;                         // keyboard click: handled on keydown
    if (st.picker || armed === el) { clearTimeout(armTimer); armed = null; setPicker(!st.picker); return; }
    armed = el; clearTimeout(armTimer);
    armTimer = setTimeout(() => { armed = null; }, 2000);
  }

  // ── Nav keys, breadcrumb, title block ────────────────
  function navKey(href, icon, label, sub, on, attrs) {
    return `<a class="key" href="${esc(href)}" ${on ? 'aria-current="page"' : ''} ${attrs || ''}>
      <span class="top"><svg viewBox="0 0 40 28" aria-hidden="true"><path d="${icon}"></path></svg>${attrs ? '' : '<span class="dot"></span>'}</span>
      <span class="label">${esc(label)}</span><span class="sub">${esc(sub)}</span></a>`;
  }
  function renderNav(r) {
    $('navkeys').innerHTML =
      navKey('#/', ICON.index, 'Drawing register', ROOTS.length + ' sheets · click to open', r.view === 'index' || r.view === 'sheet') +
      navKey('#/profile', ICON.profile, 'Profile', 'skills · logotype', r.view === 'profile') +
      navKey('#/contact', ICON.contact, 'Contact', 'request for information', r.view === 'contact') +
      navKey(asset(CFG.cv), ICON.cv, 'CV', 'pdf ↗', false, 'target="_blank" rel="noopener"');
  }

  function titleInfo(r) {
    const total = ROOTS.length + 1;
    if (r.view === 'sheet') {
      const n = r.node;
      return isDetail(n)
        ? { title: n.title, no: n.no, sheet: (n.index + 1) + ' OF ' + n.siblings.length }
        : { title: n.short, no: n.no, sheet: (n.index + 2) + ' OF ' + total };
    }
    if (r.view === 'profile') return { title: 'Engineer profile', no: 'KP-PRF', sheet: 'REF' };
    if (r.view === 'contact') return { title: 'Request for information', no: 'KP-RFI', sheet: 'REF' };
    return { title: 'Drawing register', no: 'KP-000', sheet: '1 OF ' + total };
  }

  function renderCrumbs(r, tb) {
    let tail;
    if (r.view === 'index') tail = r.filter === 'All' ? 'All sheets' : esc(r.filter);
    else if (r.view === 'profile') tail = 'Engineer profile';
    else if (r.view === 'contact') tail = 'Request for information';
    else {
      const chain = [];
      for (let n = r.node; n; n = n.parent) chain.unshift(n);
      tail = chain.map((n, i) => {
        const label = esc(n.no) + ' · ' + esc(isDetail(n) ? n.title : n.short);
        return i < chain.length - 1 ? `<a href="${sheetHash(n)}">${label}</a>` : label;
      }).join(' / ');
    }
    $('crumbs').innerHTML = `<span><a href="#/">Drawing register</a> / ${tail}</span><span class="ref">${esc(tb.no)} · SHEET ${esc(tb.sheet)}</span>`;
  }

  function finishField() {
    const t = finish();
    return `<button type="button" class="finish" aria-expanded="${st.picker}" aria-controls="picker"
        aria-label="Finish: ${esc(t.name)}. Click twice, or press Enter, to choose another keycap colour set" title="Click twice to change the finish">
      <span class="lbl">FINISH</span>
      <span class="frow"><span class="fsw">${t.sw.map((c, i) => `<span style="background:${esc(c.hex)};--i:${i}"></span>`).join('')}</span><span class="fname">${esc(t.finish)}</span></span></button>`;
  }

  function renderTitleBlock(tb) {
    const t = finish();
    const rev = CFG.revisions[CFG.revisions.length - 1].rev;
    $('tblock').innerHTML = `
      <div class="gnotes">
        <ol><li><b>GENERAL NOTES</b></li>${CFG.generalNotes.map((g, i) => `<li>${i + 1}. ${esc(g)}</li>`).join('')}</ol>
        <svg width="58" height="30" viewBox="0 0 58 30" role="img" aria-label="Third-angle projection symbol"><path d="M2 8 L24 3 V27 L2 22 Z M2 15 H24"></path><circle cx="44" cy="15" r="12"></circle><circle cx="44" cy="15" r="5"></circle><path class="c" d="M30 15 H58 M44 1 V29"></path></svg>
      </div>
      <div class="tgrid">
        <div class="c-title"><span class="lbl">TITLE</span><b>${esc(tb.title)}</b></div>
        <div class="c-no"><span class="lbl">DWG NO.</span><span>${esc(tb.no)}</span></div>
        <div><span class="lbl">DRAWN BY</span><b>${esc(CFG.drawnBy)}</b></div>
        <div><span class="lbl">ISSUED TO</span><a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a></div>
        <div><span class="lbl">SHEET</span><span class="mono-v">${esc(tb.sheet)}</span></div>
        <div class="c-rev"><span class="lbl">REV (Last Worked)</span><span>${esc(rev)}</span></div>
        <div class="c-badge">${logoSvg(36, 24, 'badge', t.mark).replace('role="img" aria-label="KP monogram, Khoi Pham"', 'aria-hidden="true"')}<span>${CFG.school.map(esc).join('<br>')}</span></div>
        <div class="c-size"><span class="lbl">SIZE · SCALE</span><span class="mono-v" id="tb-size">${esc(st.fmt.label)} · 1:1</span></div>
        ${finishField()}
      </div>`;
  }

  // ── Register ──────────────────────────────────────────
  function viewIndex(r) {
    const total = ROOTS.length + 1;
    const list = ROOTS.filter(n => r.filter === 'All' || n.cat === r.filter);
    return `<div class="stack">
      <div class="listhead">
        <h1 tabindex="-1">${list.length} sheets on issue</h1>
        <div class="filters" role="group" aria-label="Filter by category">
          ${FILTERS.map(f => `<button type="button" class="kbtn" data-filter="${f}" data-k="f-${f}" aria-pressed="${r.filter === f}">${f}</button>`).join('')}
        </div>
      </div>
      <div class="grid">
        ${list.map(n => {
          const v = n.views[0], c = n.views.length;
          const count = (c ? viewsTxt(c) : 'SCHEMATIC') + (n.kids.length ? ' · ' + n.kids.length + ' SUB' : '');
          return `<button type="button" class="card" data-open="${esc(n.path)}" aria-label="Open sheet ${esc(n.no)}: ${esc(n.title)}">
            <span class="ctags"><span>${esc(n.no)}</span><span class="cat">${esc(n.cat.toUpperCase())}</span>${n.yr ? `<span class="yr" title="${esc(n.year)}">${esc(n.yr)}</span>` : ''}</span>
            <span class="cover">${v ? `<img src="${esc(asset(v.src))}" alt="${esc(v.alt)}" loading="lazy">` : BEAM_GLYPH}<span class="viewtag">VIEW A</span></span>
            <span class="title">${esc(n.title)}</span>
            <span class="summary">${esc(n.summary)}</span>
            <span class="foot"><span>SHEET ${n.index + 2} OF ${total}</span><span>${count}</span><span class="bar">Open sheet →</span></span>
          </button>`;
        }).join('') || '<p class="muted">No sheets in this category yet.</p>'}
      </div>
    </div>`;
  }

  // ── Assembly / detail sheet ───────────────────────────
  function sheetTabs(n) {
    const a = assyOf(n);
    const tab = (x, kind) => `<a class="stab" href="${sheetHash(x)}" ${x === n ? 'aria-current="page"' : ''}
        aria-label="${kind === 'ASSY' ? 'Assembly' : 'Detail'} sheet ${esc(x.no)}: ${esc(x.title)}">
        <span class="k">${kind} · ${esc(x.no)}</span><span class="t">${esc(kind === 'ASSY' ? x.short : x.title)}</span><span class="v">${viewsTxt(x.views.length)}</span></a>`;
    return `<nav class="sheettabs" aria-label="Sheets in this assembly">
      ${tab(a, a.parent ? 'DETAIL' : 'ASSY')}${a.kids.map(k => tab(k, 'DETAIL')).join('')}
      ${a.kids.length ? '' : '<span class="nosubs">NO SUB-ASSEMBLIES ON THIS SHEET</span>'}</nav>`;
  }

  function notesFor(n, vi) {
    const ph = n.views[vi];
    const mine = st.mine[n.path + ':' + vi] || [];
    return { ph, mine, all: ph ? ph.notes.concat(mine) : [] };
  }

  // Balloon pushed outward from the photo centre along the centre→point direction.
  function balloonAt(p) {
    const clamp = v => Math.max(5, Math.min(95, v));
    let dx = p.x - 50, dy = p.y - 50;
    if (Math.hypot(dx, dy) < 1) { dx = -1; dy = -1; }
    const l = Math.hypot(dx, dy);
    return { bx: Math.round(clamp(+p.x + dx / l * 12) * 10) / 10, by: Math.round(clamp(+p.y + dy / l * 14) * 10) / 10 };
  }

  function figureHtml(n) {
    if (!n.views.length) {
      if (isDetail(n)) {
        return `<div class="vframe"><div class="ph-blank" aria-hidden="true"><span class="n">${esc(n.no)}</span><span class="t">${esc(n.title)}</span><span class="s">VIEW TO FOLLOW · NO PHOTO ON FILE</span></div></div>
          <figcaption class="vcap"><span><span class="l">VIEW A</span> · no photo on file for this detail yet</span></figcaption>`;
      }
      return `<div class="vframe ph-schematic"><svg viewBox="0 0 320 180" role="img" aria-label="Placeholder view: a cantilever beam with a torque arrow"><path d="M40 40 V140 M34 50 L40 44 M34 70 L40 64 M34 90 L40 84 M34 110 L40 104 M34 130 L40 124 M40 82 H250 V98 H40" fill="none" stroke="#1a1a1a" stroke-width="2"></path><path d="M270 60 A30 30 0 1 1 270 120 M262 122 L270 120 L266 112" fill="none" stroke="var(--mk)" stroke-width="2.5"></path><text x="292" y="94" font-family="IBM Plex Mono, monospace" font-size="12" fill="var(--mk)">T</text></svg></div>
        <figcaption class="vcap"><span><span class="l">VIEW A</span> · schematic only, no photos on file yet</span></figcaption>`;
    }
    const vi = Math.min(st.v, n.views.length - 1);
    const { ph, mine, all } = notesFor(n, vi);
    const pos = all.map(balloonAt);
    const sel = st.note != null && all[st.note] ? st.note : null;
    const L = (p, b) => `M${+p.x} ${+p.y} L${b.bx} ${b.by}`;
    let html = `<div class="vframe"><div class="vbox">
        <img src="${esc(asset(ph.src))}" alt="${esc(ph.alt)}">
        <svg class="leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="${all.map((p, i) => L(p, pos[i])).join(' ')}"></path>${sel != null ? `<path class="on" d="${L(all[sel], pos[sel])}"></path>` : ''}</svg>
        ${ANNOTATE && st.annot ? '<button type="button" class="place" data-place="1" data-k="place" aria-label="Place a redline note on this view"></button>' : ''}
        ${all.map(p => `<span class="anchor" style="left:${+p.x}%;top:${+p.y}%"></span>`).join('')}
        ${all.map((p, i) => `<button type="button" class="balloon" data-note="${i}" data-k="pin-${i}" aria-pressed="${sel === i}"
            aria-label="Item ${i + 1}: ${esc(p.label)}" style="left:${pos[i].bx}%;top:${pos[i].by}%">${i + 1}</button>`).join('')}
      </div></div>
      <figcaption class="vcap"><span class="l">VIEW ${letter(vi)}</span><span class="muted">${esc(ph.caption)}</span></figcaption>`;
    if (n.views.length > 1) {
      html += `<div class="thumbs" role="group" aria-label="Views on this sheet">${n.views.map((p, i) =>
        `<button type="button" class="thumb" data-view="${i}" data-k="thumb-${i}" aria-pressed="${i === vi}" aria-label="Show view ${letter(i)}: ${esc(p.caption)}"><img src="${esc(asset(p.src))}" alt="" loading="lazy"><span>VIEW ${letter(i)}</span></button>`).join('')}</div>`;
    }
    if (all.length) {
      html += `<div class="parts"><div class="ph"><span>ITEM</span><span>PARTS LIST · VIEW ${letter(vi)}</span></div><ol>
        ${all.map((p, i) => `<li><button type="button" class="prow" data-note="${i}" data-k="row-${i}" aria-pressed="${sel === i}">
          <span class="b">${i + 1}</span><span class="t">${esc(p.label)}</span><span class="r">${i >= ph.notes.length ? 'REDLINE' : ''}</span></button></li>`).join('')}
      </ol></div>`;
    }
    if (ANNOTATE) {
      html += `<div class="redtools">
        <div class="bar">
          <button type="button" class="kbtn small redline" data-annot="1" data-k="annot" aria-pressed="${st.annot}">${st.annot ? 'Done redlining' : '+ Redline this view'}</button>
          ${mine.length ? `<button type="button" class="kbtn small" data-copy="1" data-k="copy">Copy redlines (for .md)</button>
            <button type="button" class="kbtn small" data-clear="1" data-k="clear">Clear my redlines</button>` : ''}
          <span class="mono muted" role="status">${esc(st.msg)}</span>
        </div>
        ${st.annot ? `<label class="field"><span>MARKUP TEXT, THEN CLICK THE VIEW TO PLACE IT</span>
          <input type="text" data-draft="1" data-k="draft" value="${esc(st.draft)}" placeholder="e.g. Weld access on the rear bulkhead"></label>
          <span class="mono muted">Redlines are kept in this browser only, until you paste them into ${esc(n.file ? 'docs/' + n.file : 'the project file')}.</span>` : ''}
        ${st.out ? `<pre class="out">${esc(st.out)}</pre>` : ''}
      </div>`;
    }
    return html;
  }

  function specRows(n) {
    if (isDetail(n)) {
      const p = n.parent;
      return [['Drawing no.', n.no], ['Used on', p.no + ' · ' + p.title], ['Detail', (n.index + 1) + ' of ' + n.siblings.length + ' sub-assemblies'],
        ['Years', field(n, 'year')], ['Role', field(n, 'role')], ['Tools / process', n.toolsText || field(p, 'toolsText')], ['Result', n.outcome],
        ['Sub-assemblies', n.kids.map(k => k.no).join(', ')]];
    }
    return [['Drawing no.', n.no], ['Category', n.cat], ['Years', n.year], ['Role', n.role], ['Tools / process', n.toolsText],
      ['Result', n.outcome], ['Sub-assemblies', n.kids.map(k => k.no).join(', ')]];
  }

  function viewSheet(n) {
    const tags = isDetail(n) ? ['DETAIL', field(n, 'year')] : [n.cat.toUpperCase(), n.year];
    const many = n.siblings.length > 1;
    return `${sheetTabs(n)}
      <div class="cols">
        <div class="textcol">
          <h1 tabindex="-1">${esc(n.title)}</h1>
          <span class="jtags"><span>${esc(n.no)}</span><span class="cat">${esc(tags[0])}</span>${tags[1] ? `<span>${esc(tags[1])}</span>` : ''}</span>
          <div class="actions">
            <a class="primary" href="#/contact?ref=${encodeURIComponent(n.no)}">Ask about this sheet →</a>
            ${many ? `<button type="button" class="kbtn sq" data-step="-1" data-k="prev" aria-label="${isDetail(n) ? 'Previous detail sheet' : 'Previous sheet'}">‹</button>
            <button type="button" class="kbtn sq" data-step="1" data-k="next" aria-label="${isDetail(n) ? 'Next detail sheet' : 'Next sheet'}">›</button>` : ''}
          </div>
          ${n.summary ? `<p class="lede">${esc(n.summary)}</p>` : ''}
          ${n.points && n.points.length ? `<ul class="points">${n.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
          ${n.hasBody && n.file ? `<article class="prose" id="writeup" aria-label="Write-up">${MD[n.file] || ''}</article>` : ''}
        </div>
        <figure class="viewcol" id="figure">${figureHtml(n)}</figure>
      </div>
      <div class="section">
        <span class="section-title">Specifications</span>
        <table class="kv">${specRows(n).filter(s => s[1]).map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
      </div>`;
  }

  // Markdown write-up: same rules as the rest of the site (/images/... is from docs/).
  async function loadWriteup(n) {
    if (MD[n.file] == null) {
      try {
        const res = await fetch(asset(n.file), { cache: 'no-cache' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const md = (await res.text()).replace(/^﻿?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(\r?\n|$)/, '');
        const box = document.createElement('div');
        if (window.marked) box.innerHTML = marked.parse(md); else box.textContent = md;
        const base = new URL(n.file, SITE);
        const isRel = v => v && !/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(v);
        const resolve = v => (v.charAt(0) === '/' ? new URL(v.replace(/^\/+/, ''), SITE) : new URL(v, base));
        box.querySelectorAll('img[src]').forEach(img => { const s = img.getAttribute('src'); if (isRel(s)) img.src = resolve(s).href; img.loading = 'lazy'; });
        box.querySelectorAll('a[href]').forEach(a => {
          const h = a.getAttribute('href');
          if (!isRel(h)) { if (/^https?:/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } return; }
          const target = BYFILE[decodeURIComponent(resolve(h).href.replace(SITE.href, '').split('#')[0])];
          a.href = target ? sheetHash(target) : resolve(h).href;
        });
        // Drop headings left with nothing under them (empty template sections).
        box.querySelectorAll('h2, h3').forEach(h => { const nx = h.nextElementSibling; if (!nx || /^H[23]$/.test(nx.tagName)) h.remove(); });
        MD[n.file] = box.innerHTML.trim();
      } catch (err) {
        MD[n.file] = `<p class="error">Couldn't load the write-up (${esc(err.message)}).</p>`;
      }
    }
    const el = $('writeup');
    if (el && st.node === n) el.innerHTML = MD[n.file];
  }

  // ── Profile ───────────────────────────────────────────
  function viewProfile() {
    const p = CFG.profile, t = finish();
    const grid = [];
    for (let v = -20; v <= 144; v += 5.5) grid.push('M' + v + ' -20 V104');
    for (let h = -20; h <= 104; h += 5.5) grid.push('M-20 ' + h + ' H144');
    return `<div class="cols">
        <div class="textcol ptext">
          <h1 tabindex="-1">${esc(CFG.name)}</h1>
          <span class="jtags">${p.tags.map((x, i) => `<span${i === 0 ? ' class="cat"' : ''}>${esc(x)}</span>`).join('')}</span>
          ${p.bio.map(b => `<p>${esc(b)}</p>`).join('')}
          <div class="plinks">
            <a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a>
            <a href="${esc(CFG.linkedin)}" target="_blank" rel="noopener">${esc(CFG.linkedin.replace(/^https?:\/\/(www\.)?/, ''))}</a>
          </div>
        </div>
        <table class="kv wide" style="flex:1 1 420px;min-width:0;width:auto">${CFG.profileSkills.map(s => `<tr><th scope="row">${esc(s.k)}</th><td>${esc(s.v)}</td></tr>`).join('')}</table>
      </div>
      <div class="logopanel">
        <figure>
          <svg class="construct" viewBox="-20 -20 164 124" role="img" aria-label="Construction of the KP mark on a grid, with clear space equal to one stroke width">
            <path d="${grid.join(' ')}" fill="none" stroke="#e2e2dc" stroke-width=".5"></path>
            <rect x="-11" y="-11" width="146" height="106" fill="none" stroke="var(--mk)" stroke-width=".8" stroke-dasharray="3 2"></rect>
            <rect x="0" y="0" width="124" height="84" fill="none" stroke="#1a1a1a" stroke-width=".6"></rect>
            <path d="${MARK_PATH}" fill="none" stroke="#1a1a1a" stroke-width="11" stroke-linejoin="round"></path>
            <path d="M19.5 79 H30.5 M19.5 76 V82 M30.5 76 V82" fill="none" stroke="var(--mk)" stroke-width=".8"></path>
            <text x="25" y="90" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="7" fill="var(--mk)">x</text>
            <rect x="-10" y="-19.5" width="52" height="8.5" fill="#fff"></rect><text x="-9" y="-13" font-family="IBM Plex Mono, monospace" font-size="6" fill="var(--mk)">CLEAR SPACE = x</text>
          </svg>
          <figcaption><b>1.1 MARK</b> · one stroke weight (x) throughout, rounded inside corners, flat ends. Clear space is x on every side.</figcaption>
        </figure>
        <figure>
          <div class="badges">
            ${logoSvg(112, 76, 'badge', t.mark).replace('KP monogram, Khoi Pham', 'KP mark as a solid badge')}
            ${logoSvg(112, 76, 'stroke', t.mark).replace('KP monogram, Khoi Pham', 'KP mark as a stroke mark')}
            ${logoSvg(56, 38, 'badge', '#1a1a1a').replace('KP monogram, Khoi Pham', 'KP mark at small size')}
          </div>
          <figcaption><b>1.2 BADGE AND STROKE</b> · badge on a solid block for headers and stamps, stroke version on paper, one colour from the current finish. Smallest use: 24 px tall.</figcaption>
        </figure>
      </div>`;
  }

  // ── Contact (RFI) ─────────────────────────────────────
  function viewContact() {
    const f = st.form;
    if (!f.topic) f.topic = CFG.topics[0];
    const opt = (v, label, sel) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(label)}</option>`;
    return `<form class="rfi" id="rfi" novalidate>
      <h1 tabindex="-1">Request for information</h1>
      <div class="rfi-grid">
        <label class="field"><span>REGARDING</span><select data-form="topic">${CFG.topics.map(x => opt(x, x, f.topic)).join('')}</select></label>
        <label class="field"><span>SHEET REFERENCE</span><select data-form="ref">${opt('General', 'General enquiry', f.ref)}${ALL.map(n => opt(n.no, n.no + ' · ' + n.title, f.ref)).join('')}</select></label>
        <label class="field"><span>REQUESTED BY</span><input type="text" data-form="name" autocomplete="name" value="${esc(f.name)}"></label>
        <label class="field"><span>REPLY ADDRESS</span><input type="email" data-form="email" autocomplete="email" value="${esc(f.email)}"></label>
      </div>
      <div class="bar">
        <button type="submit" class="primary">Prepare RFI →</button>
        <span class="hint">Nothing is sent from this page. It drafts an email to <a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a> that you send yourself.</span>
      </div>
      <div id="slip-out">${slipHtml()}</div>
    </form>`;
  }

  function rfiRef() { return ALL.find(n => n.no === st.form.ref); }
  function slipHtml() {
    if (!st.slip) return '';
    const f = st.form, ref = rfiRef();
    const subject = 'RFI · ' + f.topic + (ref ? ' · ' + ref.no + ' ' + ref.short : '');
    const mailto = 'mailto:' + CFG.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(st.slip);
    return `<div class="slip"><pre>${esc(st.slip)}</pre>
      <div class="bar"><a class="primary small" href="${esc(mailto)}">Open in email →</a>
        <button type="button" class="kbtn small" data-copyslip="1" data-k="copyslip">Copy text</button>
        <span class="mono muted" role="status">${esc(st.slipMsg)}</span></div></div>`;
  }
  function buildSlip() {
    const f = st.form, ref = rfiRef();
    st.slip = 'REQUEST FOR INFORMATION' +
      '\nRE        ' + f.topic +
      '\nSHEET     ' + (ref ? ref.no + ' ' + ref.title : 'General enquiry') +
      '\nFROM      ' + (f.name.trim() || '[your name]') +
      '\nREPLY TO  ' + (f.email.trim() || '[your email]') +
      '\nTO        ' + CFG.email +
      '\n\n[Write your question here.]';
    st.slipMsg = '';
    $('slip-out').innerHTML = slipHtml();
  }

  // ── Render ────────────────────────────────────────────
  function render(focusHeading) {
    const r = parseRoute();
    if (r.view === 'sheet') {
      if (st.node !== r.node) { st.node = r.node; st.annot = false; resetNotes(); }
      if (st.v !== r.v) { st.v = r.v; resetNotes(); }
    } else st.node = null;
    if (r.view === 'contact' && r.ref) { st.form.ref = r.ref; st.slip = ''; }

    const tb = titleInfo(r);
    renderNav(r);
    renderCrumbs(r, tb);
    renderTitleBlock(tb);
    const view = $('view');
    view.innerHTML = r.view === 'sheet' ? viewSheet(r.node)
      : r.view === 'profile' ? viewProfile()
      : r.view === 'contact' ? viewContact()
      : viewIndex(r);
    document.title = (r.view === 'index' ? 'Drawing register' : tb.no + ' · ' + tb.title) + ' — Khoi Pham';
    if (r.node && r.node.hasBody && r.node.file) loadWriteup(r.node);
    if (focusHeading) { const h = view.querySelector('h1'); if (h) h.focus({ preventScroll: false }); }
  }
  function resetNotes() { st.note = null; st.msg = ''; st.out = ''; }

  // Re-render the view figure, keeping keyboard focus on the same control.
  function refreshFigure() {
    const k = document.activeElement && document.activeElement.getAttribute('data-k');
    if (st.node) $('figure').innerHTML = figureHtml(st.node);
    if (k) { const el = document.querySelector('[data-k="' + k + '"]'); if (el) el.focus(); }
  }

  // ── Events ────────────────────────────────────────────
  function onClick(e) {
    const el = e.target.closest('button, a');
    if (!el) return;
    if (el.matches('.qc, .finish')) { finishClick(el, e); return; }
    if (el.id === 'rev') { go(sheetHash(BYPATH[el.dataset.opens] || ROOTS[0])); return; }
    const d = el.dataset;
    if (d.finish) {
      st.finish = d.finish; store.set('drawingset.finish', st.finish); applyFinish();
      const b = document.querySelector('[data-k="fin-' + d.finish + '"]'); if (b) b.focus();
      return;
    }
    if (d.filter) { go(d.filter === 'All' ? '#/' : '#/?f=' + d.filter); return; }
    if (d.open) { go(sheetHash(BYPATH[d.open])); return; }
    if (d.copyslip) {
      const done = m => { st.slipMsg = m; $('slip-out').innerHTML = slipHtml(); };
      copy(st.slip).then(() => done('Copied to clipboard'), () => done('Copy blocked: select the text above'));
      return;
    }
    const n = st.node;
    if (!n) return;
    if (d.step) { const s = n.siblings; go(sheetHash(s[(n.index + s.length + Number(d.step)) % s.length])); return; }
    if (d.view != null) {
      const v = Number(d.view);
      history.replaceState(null, '', sheetHash(n, v));
      st.v = v; resetNotes(); refreshFigure();
      return;
    }
    if (d.note != null) { const i = Number(d.note); st.note = st.note === i ? null : i; refreshFigure(); return; }
    if (!ANNOTATE) return;

    const vi = Math.min(st.v, n.views.length - 1);
    const key = n.path + ':' + vi;
    if (d.annot) { st.annot = !st.annot; st.msg = ''; refreshFigure(); return; }
    if (d.place) {
      const r = el.getBoundingClientRect();
      const x = Math.round(((e.clientX - r.left) / r.width) * 1000) / 10;
      const y = Math.round(((e.clientY - r.top) / r.height) * 1000) / 10;
      const { all } = notesFor(n, vi);
      const label = st.draft.trim() || 'Redline ' + (all.length + 1);
      st.mine[key] = (st.mine[key] || []).concat([{ x, y, label }]);
      const saved = store.set('drawingset.redlines', st.mine);
      st.draft = ''; st.note = all.length; st.out = '';
      st.msg = 'Placed item ' + (all.length + 1) + (saved ? '' : " (this browser won't keep it after a reload)");
      refreshFigure();
      const inp = document.querySelector('[data-k="draft"]'); if (inp) inp.focus();
      return;
    }
    if (d.copy) {
      const { ph, all } = notesFor(n, vi);
      const text = '# ' + (n.file ? 'docs/' + n.file : n.path) + ': replace the note: lines under\n# photo: /' + decodeURI(ph.src) + '\n' +
        all.map(x => 'note: ' + x.x + ', ' + x.y + ', ' + x.label).join('\n');
      const done = m => { st.msg = m; st.out = text; refreshFigure(); };
      copy(text).then(() => done('Copied: paste these into the .md file to add the redlines for good'),
        () => done('Copy blocked: select the text below'));
      return;
    }
    if (d.clear) { delete st.mine[key]; store.set('drawingset.redlines', st.mine); st.note = null; st.out = ''; st.msg = 'Your redlines on this view were cleared'; refreshFigure(); }
  }

  function onInput(e) {
    const t = e.target;
    if (t.dataset.draft) st.draft = t.value;
    if (t.dataset.form) { st.form[t.dataset.form] = t.value; if (st.slip) { st.slip = ''; $('slip-out').innerHTML = ''; } }
  }

  function onKeydown(e) {
    const el = e.target;
    if (el.matches && el.matches('.qc, .finish') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setPicker(!st.picker); }
  }

  // ── Start ─────────────────────────────────────────────
  async function start() {
    const view = $('view');
    try {
      const [idx, cfg] = await Promise.all([
        fetch(asset('content/index.json'), { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('content/index.json: HTTP ' + r.status); return r.json(); }),
        fetch(new URL('drawing-set.json', HERE), { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('drawing-set.json: HTTP ' + r.status); return r.json(); })
      ]);
      CFG = cfg;
      prepare(idx.projects || []);
    } catch (err) {
      view.innerHTML = `<div class="error"><strong>Couldn't load the drawing set.</strong> ${esc(err.message)}.
        If you opened this file directly, use the preview server instead: scripts/serve.ps1, then http://localhost:8000/</div>`;
      return;
    }
    const font = FONTS[TYPEFACE] || FONTS.plex;
    document.documentElement.style.setProperty('--sans', font[0]);
    if (font[1]) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + font[1] + '&display=swap';
      document.head.appendChild(l);
    }
    $('wordmark').textContent = CFG.wordmark;
    $('subline').textContent = CFG.subline;

    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onInput);
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('submit', e => { if (e.target.id === 'rfi') { e.preventDefault(); buildSlip(); } });
    window.addEventListener('hashchange', () => render(true));

    renderRev();
    render(false);
    applyFinish();
    layoutSheet(true);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => layoutSheet(false)).observe($('sheet'));
  }

  start();
})();
