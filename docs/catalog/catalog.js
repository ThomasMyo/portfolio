/* Catalog page.
   Projects come from ../content/index.json, which scripts/build-index.ps1 builds from the
   Markdown files in docs/content/projects. Site-wide settings (profile, skills, keycap sets,
   icons) come from catalog.json in this folder. Routes:
     #/            catalog grid        #/?f=Design   filtered grid
     #/p/<path>    project page        #/p/<path>?ph=1  second photo
     #/profile     profile             #/requisition?ref=KP-002  contact slip          */
(function () {
  'use strict';

  // Author tool: the "Annotate photo" key only shows with ?annotate=1 in the URL.
  // Change to `true` to always show it.
  const ANNOTATE = new URLSearchParams(location.search).get('annotate') === '1';

  const SITE = new URL('../', location.href);             // docs/
  const ROLES = ['btn', 'tag', 'tagB', 'dot', 'link', 'glow', 'press'];
  const GREYS = ['#1a1a1a', '#3c3c3c', '#5e5e5e', '#808080', '#a3a3a3', '#c6c6c6'];
  const FILTERS = ['All', 'Design', 'Personal', 'Code'];

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  const asset = p => (p ? new URL(p, SITE).href : '');
  const capital = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

  let CFG = null, ROOTS = [], ALL = [];
  const BYPATH = {}, BYFILE = {}, MD = {};
  const st = {
    set: store.get('catalog.set', 'stock'),
    picker: false,
    path: null, tab: 'specs', ph: 0, note: null,
    annot: false, draft: '', msg: '', text: '',
    mine: store.get('catalog.notes', {}),
    form: { topic: '', ref: 'General', name: '', email: '' },
    slip: '', mailto: ''
  };

  // ── Data ──────────────────────────────────────────────
  function prepare(projects) {
    const walk = (list, parent) => list.forEach((n, i) => {
      n.parent = parent;
      n.siblings = list;
      n.no = n.no || (parent ? parent.no + '.' + (i + 1) : 'KP-' + String(i + 1).padStart(3, '0'));
      n.short = n.short || n.title;
      n.cat = capital(n.category || '');
      n.year = n.year == null ? '' : String(n.year);
      n.toolsText = Array.isArray(n.tools) ? n.tools.join(', ') : (n.tools || '');
      n.kids = n.children || [];
      n.gallery = (n.photos && n.photos.length)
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

  function currentSet() {
    return CFG.keycapSets.find(s => s.id === st.set) || CFG.keycapSets[0];
  }

  // ── Routing ───────────────────────────────────────────
  function parseRoute() {
    const raw = location.hash.replace(/^#/, '') || '/';
    const [p, q] = raw.split('?');
    const qs = new URLSearchParams(q || '');
    if (p.indexOf('/p/') === 0) {
      const path = p.slice(3).replace(/\/+$/, '');
      if (BYPATH[path]) return { view: 'sheet', path, ph: Math.max(0, parseInt(qs.get('ph'), 10) || 0) };
    }
    if (p === '/profile') return { view: 'profile' };
    if (p === '/requisition') return { view: 'order', ref: qs.get('ref') };
    const f = qs.get('f');
    return { view: 'catalog', filter: FILTERS.indexOf(f) > 0 ? f : 'All' };
  }
  const go = hash => { if (location.hash === hash) render(); else location.hash = hash; };
  const sheetHash = (n, ph) => '#/p/' + n.path + (ph ? '?ph=' + ph : '');

  // ── Header: swatch strip, nav keys, picker ───────────
  function applySet() {
    const t = currentSet();
    ROLES.forEach(r => document.documentElement.style.setProperty('--' + r, t[r]));
    $('strip').innerHTML = t.sw.map(c => c.hex).concat(GREYS).map(h => `<span style="background:${esc(h)}"></span>`).join('');
    if (st.picker) renderPicker();
  }

  function renderPicker() {
    const t = currentSet();
    const el = $('picker');
    el.innerHTML = `
      <div class="rule-head"><span class="mono">ACCENT · GMK KEYCAP SET</span><span class="mono muted">${esc(t.name)} · ${esc(t.by)}</span></div>
      <div class="sets" role="group" aria-label="Choose a keycap set">
        ${CFG.keycapSets.map(s => `
          <button type="button" class="navkey" data-set="${esc(s.id)}" data-k="set-${esc(s.id)}" aria-pressed="${s.id === t.id}">
            <span class="minisw">${s.sw.map(c => `<span style="background:${esc(c.hex)}"></span>`).join('')}</span>
            <span class="label" style="font-size:13px">${esc(s.short)}</span>
          </button>`).join('')}
      </div>
      <div class="swatches">
        ${t.sw.map(c => `<div class="swatch"><span class="chip" style="background:${esc(c.hex)}"></span><span class="row"><span>${esc(c.role)}</span><span>${esc(c.hex)}</span></span></div>`).join('')}
      </div>
      <span class="muted" style="font-size:12px">${esc(t.note)}</span>`;
  }

  function togglePicker() {
    st.picker = !st.picker;
    $('strip').setAttribute('aria-expanded', String(st.picker));
    $('picker').hidden = !st.picker;
    if (st.picker) renderPicker();
  }

  function navKey(href, icon, label, sub, on, extra) {
    return `<a class="navkey" href="${esc(href)}" ${on ? 'aria-current="page"' : ''} ${extra || ''}>
      <span class="top"><svg viewBox="0 0 40 28" aria-hidden="true"><path d="${esc(icon)}"></path></svg>${extra ? '' : '<span class="dot"></span>'}</span>
      <span class="label">${esc(label)}</span>
      <span class="mono muted">${esc(sub)}</span></a>`;
  }

  function renderNav(r) {
    const I = CFG.navIcons;
    $('navkeys').innerHTML =
      navKey('#/', I.catalog, 'Catalog', ROOTS.length + ' projects · click to open', r.view === 'catalog' || r.view === 'sheet') +
      navKey('#/profile', I.profile, 'Profile', 'skills · education', r.view === 'profile') +
      navKey('#/requisition', I.order, 'Requisition', 'contact slip', r.view === 'order') +
      navKey(CFG.cv, I.cv, 'CV', 'pdf ↗', false, 'target="_blank" rel="noopener"');
  }

  function renderCrumbs(r) {
    let tail;
    if (r.view === 'catalog') tail = r.filter === 'All' ? 'All projects' : esc(r.filter);
    else if (r.view === 'profile') tail = 'Engineer profile';
    else if (r.view === 'order') tail = 'Requisition slip';
    else {
      const chain = [];
      for (let n = BYPATH[r.path]; n; n = n.parent) chain.unshift(n);
      tail = chain.map((n, i) => i < chain.length - 1
        ? `<a href="${sheetHash(n)}">${esc(n.no)} · ${esc(n.short)}</a>`
        : `${esc(n.no)} · ${esc(n.short)}`).join(' / ');
    }
    $('crumbs').innerHTML = `<a href="#/">Catalog</a> / ${tail}`;
  }

  // ── Catalog grid ──────────────────────────────────────
  const photoCount = n => { const c = n.gallery.length; return c ? c + (c > 1 ? ' photos' : ' photo') : 'no photos'; };
  const GLYPH = '<svg class="glyph" viewBox="0 0 64 40" aria-hidden="true"><path d="M8 10 V30 M8 18 H52 L56 20 L52 22 H8 M54 10 A10 10 0 0 1 54 30"></path></svg>';

  function tagRow(n, catFirst) {
    const cat = `<span class="tag cat">${esc(n.cat.toUpperCase())}</span>`;
    const no = `<span class="tag">${esc(n.no)}</span>`;
    const yr = n.year ? `<span class="tag">${esc(n.year)}</span>` : '';
    return `<span class="tags">${catFirst ? cat + no : no + cat}${yr}</span>`;
  }

  function viewCatalog(r) {
    const list = ROOTS.filter(n => r.filter === 'All' || n.cat === r.filter);
    return `<div class="stack">
      <div class="listhead">
        <h1 tabindex="-1">Projects, ${list.length} listed</h1>
        <div class="filters" role="group" aria-label="Filter by category">
          ${FILTERS.map(f => `<button type="button" class="kbtn" data-filter="${f}" data-k="f-${f}" aria-pressed="${r.filter === f}">${f}</button>`).join('')}
        </div>
      </div>
      <div class="grid">
        ${list.map(n => {
          const first = n.gallery[0];
          return `<button type="button" class="card" data-open="${esc(n.path)}" aria-label="Open project ${esc(n.no)}: ${esc(n.title)}">
            ${tagRow(n, false)}
            ${first ? `<img src="${esc(asset(first.src))}" alt="${esc(first.alt)}" loading="lazy">` : GLYPH}
            <span class="title">${esc(n.title)}</span>
            <span class="summary">${esc(n.summary)}</span>
            <span class="foot-row"><span class="chip-btn">Open project →</span><span class="mono muted">${photoCount(n)}</span></span>
          </button>`;
        }).join('') || '<p class="muted">Nothing in this category yet.</p>'}
      </div>
    </div>`;
  }

  // ── Project sheet ─────────────────────────────────────
  function notesFor(n, pi) {
    const ph = n.gallery[pi];
    const mine = st.mine[n.path + ':' + pi] || [];
    return { ph, mine, all: ph ? ph.notes.concat(mine) : [] };
  }

  function figureHtml(n) {
    const photos = n.gallery;
    if (!photos.length) {
      return `<div class="placeholder" aria-hidden="true"><span class="big">${esc(n.no)}</span><span class="big">--------</span><span class="name">${esc(n.short)}</span></div>
        <div class="figcap">FIG. ${esc(n.no)} · No photos on file yet</div>`;
    }
    const pi = Math.min(st.ph, photos.length - 1);
    const { ph, mine, all } = notesFor(n, pi);
    const letter = photos.length > 1 ? String.fromCharCode(65 + pi) : '';
    const pins = all.map((note, i) => `<button type="button" class="pin" data-note="${i}" data-k="pin-${i}" aria-pressed="${st.note === i}"
        aria-label="Note ${i + 1}: ${esc(note.label)}" style="left:${+note.x}%;top:${+note.y}%">${i + 1}</button>`).join('');
    let html = `<div class="photo">
        <img src="${esc(asset(ph.src))}" alt="${esc(ph.alt)}">
        ${ANNOTATE && st.annot ? '<button type="button" class="place" data-place="1" data-k="place" aria-label="Place a note on this photo"></button>' : ''}
        ${pins}
      </div>
      <figcaption>FIG. ${esc(n.no)}${letter} · ${esc(ph.caption)}</figcaption>`;
    if (photos.length > 1) {
      html += `<div class="thumbs" role="group" aria-label="Photos">${photos.map((p, i) =>
        `<button type="button" class="thumb" data-photo="${i}" data-k="thumb-${i}" aria-pressed="${i === pi}" aria-label="Show photo ${i + 1}: ${esc(p.caption)}"><img src="${esc(asset(p.src))}" alt="" loading="lazy"></button>`).join('')}</div>`;
    }
    if (all.length) {
      html += `<ol class="notes">${all.map((note, i) => `<li><button type="button" class="note-row" data-note="${i}" data-k="row-${i}" aria-pressed="${st.note === i}">
          <span class="badge">${i + 1}</span><span class="text">${esc(note.label)}</span><span class="mono muted">${i >= ph.notes.length ? 'yours' : ''}</span></button></li>`).join('')}</ol>`;
    }
    if (ANNOTATE) {
      html += `<div class="annot">
        <div class="bar">
          <button type="button" class="kbtn small toggle" data-annot="1" data-k="annot" aria-pressed="${st.annot}">${st.annot ? 'Done annotating' : '+ Annotate photo'}</button>
          ${mine.length ? `<button type="button" class="kbtn small" data-copy="1" data-k="copy">Copy notes (for .md)</button>
            <button type="button" class="kbtn small" data-clear="1" data-k="clear">Clear my notes</button>` : ''}
          <span class="mono muted" role="status">${esc(st.msg)}</span>
        </div>
        ${st.annot ? `<label class="field"><span>NOTE TEXT, THEN CLICK THE PHOTO TO PIN IT</span>
          <input type="text" data-draft="1" data-k="draft" value="${esc(st.draft)}" placeholder="e.g. Weld access on the rear bulkhead"></label>
          <span class="mono muted">Notes you add are kept in this browser only, until you paste them into ${esc(n.file ? 'docs/' + n.file : 'the project file')}.</span>` : ''}
        ${st.text ? `<pre class="terminal small">${esc(st.text)}</pre>` : ''}
      </div>`;
    }
    return html;
  }

  function readout(n) {
    return '> query ' + n.no +
      '\n  name      ' + n.title +
      '\n  category  ' + n.cat.toLowerCase() +
      (n.year ? '\n  years     ' + n.year : '') +
      (n.role ? '\n  role      ' + n.role : '') +
      (n.toolsText ? '\n  tools     ' + n.toolsText : '') +
      (n.outcome ? '\n  result    ' + n.outcome : '') +
      '\n  sub-asm   ' + n.kids.length + '\n> _';
  }

  function tabPanel(n) {
    if (st.tab === 'kids') {
      return `<div class="kids">${n.kids.map(k => `<a class="kid" href="${sheetHash(k)}">
          <span class="no">${esc(k.no)}</span><span class="t">${esc(k.title)}</span><span class="d">${esc(k.summary || '')}</span><span class="go">open →</span></a>`).join('')
        || '<div class="empty">No sub-assemblies on file for this project.</div>'}</div>`;
    }
    if (st.tab === 'read') return `<div class="terminal">${esc(readout(n))}</div>`;
    if (st.tab === 'write') return `<article class="prose" id="writeup">${MD[n.file] || '<p class="muted">Loading the write-up…</p>'}</article>`;
    const rows = [['Catalog no.', n.no], ['Category', n.cat], ['Years', n.year], ['Role', n.role],
      ['Tools / process', n.toolsText], ['Result', n.outcome]].filter(s => s[1]);
    return `<table class="kv">${rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`;
  }

  function viewSheet(n) {
    const tabs = [['specs', 'Specifications'], ['kids', 'Sub-assemblies'], ['read', 'Readout']];
    if (n.hasBody && n.file) tabs.push(['write', 'Write-up']);
    if (!tabs.some(t => t[0] === st.tab)) st.tab = 'specs';
    return `<div class="stack" style="gap:24px">
      <div class="two-col">
        <div class="col-text">
          <h1 tabindex="-1">${esc(n.title)}</h1>
          ${tagRow(n, true)}
          ${n.summary ? `<p class="lede">${esc(n.summary)}</p>` : ''}
          ${n.points && n.points.length ? `<ul class="points">${n.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
          <div class="actions">
            <a class="primary" href="#/requisition?ref=${encodeURIComponent(n.no)}">Ask about this project →</a>
            ${n.siblings.length > 1 ? `<button type="button" class="kbtn square" data-step="-1" data-k="prev" aria-label="Previous project">‹</button>
            <button type="button" class="kbtn square" data-step="1" data-k="next" aria-label="Next project">›</button>` : ''}
          </div>
        </div>
        <figure class="figure" id="figure">${figureHtml(n)}</figure>
      </div>
      <div class="specs">
        <span class="section-title">Specifications</span>
        <div class="tabs" role="tablist" aria-label="Datasheet sections">
          ${tabs.map(([id, label]) => `<button type="button" role="tab" class="kbtn" id="tab-${id}" data-tab="${id}" data-k="tab-${id}" aria-controls="tabpanel" aria-selected="${st.tab === id}" tabindex="${st.tab === id ? 0 : -1}">${label}</button>`).join('')}
        </div>
        <div id="tabpanel" role="tabpanel" aria-labelledby="tab-${st.tab}">${tabPanel(n)}</div>
      </div>
    </div>`;
  }

  // Markdown write-up: same rules as the rest of the site (/images/... is from docs/).
  async function loadWriteup(n) {
    if (MD[n.file] != null) return;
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
        const abs = resolve(h);
        const target = BYFILE[decodeURIComponent(abs.href.replace(SITE.href, '').split('#')[0])];
        a.href = target ? sheetHash(target) : abs.href;
      });
      MD[n.file] = box.innerHTML;
    } catch (err) {
      MD[n.file] = `<p class="error">Couldn't load the write-up (${esc(err.message)}).</p>`;
    }
    const el = $('writeup');
    if (el && st.path === n.path && st.tab === 'write') el.innerHTML = MD[n.file];
  }

  // ── Profile & requisition ─────────────────────────────
  function viewProfile() {
    const p = CFG.profile;
    return `<div class="two-col profile">
      <div class="col-text">
        <h1 tabindex="-1">${esc(CFG.name)}</h1>
        <span class="tags">${p.tags.map((t, i) => `<span class="tag${i === 0 ? ' cat' : ''}">${esc(t)}</span>`).join('')}</span>
        ${p.bio.map(b => `<p>${esc(b)}</p>`).join('')}
        <div class="links">
          <a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a>
          <a href="${esc(CFG.linkedin)}" target="_blank" rel="noopener">${esc(CFG.linkedin.replace(/^https?:\/\/(www\.)?/, ''))}</a>
        </div>
      </div>
      <table class="kv">${CFG.profileSkills.map(s => `<tr><th scope="row">${esc(s.k)}</th><td>${esc(s.v)}</td></tr>`).join('')}</table>
    </div>`;
  }

  function viewOrder() {
    const f = st.form;
    if (!f.topic) f.topic = CFG.topics[0];
    const opt = (v, label, sel) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(label)}</option>`;
    return `<form class="slip" id="slip" novalidate>
      <h1 class="section-title" tabindex="-1">Requisition slip</h1>
      <div class="slip-grid">
        <label class="field"><span>REGARDING</span><select data-form="topic">${CFG.topics.map(t => opt(t, t, f.topic)).join('')}</select></label>
        <label class="field"><span>PROJECT REFERENCE</span><select data-form="ref">${opt('General', 'General enquiry', f.ref)}${ALL.map(n => opt(n.no, n.no + ' · ' + n.title, f.ref)).join('')}</select></label>
        <label class="field"><span>REQUESTED BY</span><input type="text" data-form="name" autocomplete="name" value="${esc(f.name)}"></label>
        <label class="field"><span>REPLY ADDRESS</span><input type="email" data-form="email" autocomplete="email" value="${esc(f.email)}"></label>
      </div>
      <div class="bar">
        <button type="submit" class="primary">Prepare slip →</button>
        <span class="hint">Nothing is sent from this page. Copy the slip and email it to <a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a>.</span>
      </div>
      <div id="slip-out">${slipHtml()}</div>
    </form>`;
  }

  function slipHtml() {
    if (!st.slip) return '';
    return `<div class="terminal" role="status">${esc(st.slip)}</div>
      <p style="margin:8px 0 0"><a class="primary ghost" href="${esc(st.mailto)}">Open in email</a></p>`;
  }

  function buildSlip() {
    const f = st.form;
    const ref = ALL.find(n => n.no === f.ref);
    const text = 'REQUISITION · ' + f.topic.toUpperCase() +
      '\n  project   ' + (ref ? ref.no + ' ' + ref.title : 'general enquiry') +
      '\n  from      ' + (f.name.trim() || '[name]') +
      '\n  reply to  ' + (f.email.trim() || '[email]') +
      '\n  send to   ' + CFG.email;
    st.mailto = 'mailto:' + CFG.email + '?subject=' + encodeURIComponent(f.topic + (ref ? ' · ' + ref.no : '')) + '&body=' + encodeURIComponent(text);
    const done = m => { st.slip = text + '\n> ' + m; $('slip-out').innerHTML = slipHtml(); };
    copy(text).then(() => done('slip copied to clipboard'), () => done('copy blocked: select and copy this slip'));
  }

  function copy(text) {
    try { return navigator.clipboard.writeText(text); } catch (e) { return Promise.reject(e); }
  }

  // ── Render ────────────────────────────────────────────
  function render(focusHeading) {
    const r = parseRoute();
    if (r.view === 'sheet') {
      if (st.path !== r.path) { st.path = r.path; st.tab = 'specs'; st.annot = false; resetNotes(); }
      if (st.ph !== r.ph) { st.ph = r.ph; resetNotes(); }
    } else {
      st.path = null;
    }
    if (r.view === 'order' && r.ref) { st.form.ref = r.ref; st.slip = ''; }

    renderNav(r);
    renderCrumbs(r);
    const view = $('view');
    const n = r.view === 'sheet' ? BYPATH[r.path] : null;
    view.innerHTML = r.view === 'sheet' ? viewSheet(n)
      : r.view === 'profile' ? viewProfile()
      : r.view === 'order' ? viewOrder()
      : viewCatalog(r);
    document.title = (n ? n.no + ' · ' + n.title : r.view === 'profile' ? 'Profile' : r.view === 'order' ? 'Requisition' : 'Catalog') + ' — Khoi Pham';
    if (n && st.tab === 'write') loadWriteup(n);
    if (focusHeading) { const h = view.querySelector('h1'); if (h) h.focus(); }
  }

  function resetNotes() { st.note = null; st.msg = ''; st.text = ''; }

  // Re-render one part, keeping keyboard focus on the same control.
  function refresh(part) {
    const k = document.activeElement && document.activeElement.getAttribute('data-k');
    const n = BYPATH[st.path];
    if (part === 'figure' && n) $('figure').innerHTML = figureHtml(n);
    else render(false);
    if (k) { const el = document.querySelector('[data-k="' + k + '"]'); if (el) el.focus(); }
  }

  // ── Events ────────────────────────────────────────────
  function onClick(e) {
    const el = e.target.closest('button, a');
    if (!el) return;
    const d = el.dataset;
    const n = BYPATH[st.path];

    if (d.set) { st.set = d.set; store.set('catalog.set', st.set); applySet(); const b = document.querySelector('[data-k="set-' + d.set + '"]'); if (b) b.focus(); return; }
    if (d.filter) { go(d.filter === 'All' ? '#/' : '#/?f=' + d.filter); return; }
    if (d.open) { go(sheetHash(BYPATH[d.open])); return; }
    if (!n) return;

    if (d.step) {
      const sib = n.siblings, i = sib.indexOf(n);
      go(sheetHash(sib[(i + sib.length + Number(d.step)) % sib.length]));
      return;
    }
    if (d.tab) { st.tab = d.tab; refresh('all'); if (d.tab === 'write') loadWriteup(n); return; }
    if (d.photo != null) {
      const ph = Number(d.photo);
      history.replaceState(null, '', sheetHash(n, ph));
      st.ph = ph; resetNotes(); refresh('figure');
      return;
    }
    if (d.note != null) { const i = Number(d.note); st.note = st.note === i ? null : i; refresh('figure'); return; }
    if (!ANNOTATE) return;

    const key = n.path + ':' + Math.min(st.ph, n.gallery.length - 1);
    if (d.annot) { st.annot = !st.annot; st.msg = ''; refresh('figure'); return; }
    if (d.place) {
      const r = el.getBoundingClientRect();
      const x = Math.round(((e.clientX - r.left) / r.width) * 1000) / 10;
      const y = Math.round(((e.clientY - r.top) / r.height) * 1000) / 10;
      const { all } = notesFor(n, Math.min(st.ph, n.gallery.length - 1));
      const label = st.draft.trim() || 'Note ' + (all.length + 1);
      st.mine[key] = (st.mine[key] || []).concat([{ x, y, label }]);
      const saved = store.set('catalog.notes', st.mine);
      st.draft = ''; st.note = all.length; st.text = '';
      st.msg = 'Pinned note ' + (all.length + 1) + (saved ? '' : ' (this browser won\'t keep it after a reload)');
      refresh('figure');
      const inp = document.querySelector('[data-k="draft"]'); if (inp) inp.focus();
      return;
    }
    if (d.copy) {
      const pi = Math.min(st.ph, n.gallery.length - 1);
      const { ph, all } = notesFor(n, pi);
      const text = '# ' + (n.file ? 'docs/' + n.file : n.path) + ': replace the note: lines under\n# photo: /' + decodeURI(ph.src) + '\n' +
        all.map(x => 'note: ' + x.x + ', ' + x.y + ', ' + x.label).join('\n');
      const done = (m) => { st.msg = m; st.text = text; refresh('figure'); };
      copy(text).then(() => done('Copied: paste these into the .md file to publish them'),
        () => done('Copy blocked: select the text below'));
      return;
    }
    if (d.clear) { delete st.mine[key]; store.set('catalog.notes', st.mine); st.note = null; st.text = ''; st.msg = 'Your notes on this photo were cleared'; refresh('figure'); }
  }

  function onInput(e) {
    const t = e.target;
    if (t.dataset.draft) st.draft = t.value;
    if (t.dataset.form) { st.form[t.dataset.form] = t.value; if (st.slip) { st.slip = ''; $('slip-out').innerHTML = ''; } }
  }

  function onKeydown(e) {
    // Arrow keys move between tabs, as in a standard tablist.
    const tab = e.target.closest && e.target.closest('[role="tab"]');
    if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
      const next = tabs[(tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      e.preventDefault(); next.focus(); next.click();
    }
  }

  // ── Start ─────────────────────────────────────────────
  async function start() {
    const view = $('view');
    try {
      const [idx, cfg] = await Promise.all([
        fetch(asset('content/index.json'), { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('content/index.json: HTTP ' + r.status); return r.json(); }),
        fetch('catalog.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('catalog.json: HTTP ' + r.status); return r.json(); })
      ]);
      CFG = cfg;
      prepare(idx.projects || []);
    } catch (err) {
      view.innerHTML = `<div class="error"><strong>Couldn't load the catalog.</strong> ${esc(err.message)}.
        If you opened this file directly, use the preview server instead: scripts/serve.ps1, then http://localhost:8000/catalog/</div>`;
      return;
    }
    $('wordmark').textContent = CFG.wordmark;
    $('subline').textContent = CFG.subline;
    $('footer-text').textContent = CFG.footer;
    document.querySelector('.greys').innerHTML = GREYS.concat(['#e0e0e0', '#f4f4ef']).map(h => `<span style="background:${h}"></span>`).join('');

    const strip = $('strip');
    // Two-stage opening: the first click arms the strip, a second click within
    // 2 s opens the picker. Closing takes one click. Keyboard opens directly.
    let armTimer = 0;
    const disarm = () => { clearTimeout(armTimer); strip.classList.remove('armed'); };
    strip.addEventListener('click', e => {
      if (e.detail === 0) return;                       // keyboard click: handled on keydown
      if (st.picker || strip.classList.contains('armed')) { disarm(); togglePicker(); return; }
      strip.classList.add('armed');
      armTimer = setTimeout(disarm, 2000);
    });
    strip.addEventListener('mouseleave', () => { if (strip.classList.contains('armed')) armTimer = (clearTimeout(armTimer), setTimeout(disarm, 600)); });
    strip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePicker(); } });
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onInput);
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('submit', e => { if (e.target.id === 'slip') { e.preventDefault(); buildSlip(); } });
    window.addEventListener('hashchange', () => render(true));

    applySet();
    render(false);
  }

  start();
})();
