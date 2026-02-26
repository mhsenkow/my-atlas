(function(){
  const $ = (s,c=document)=>c.querySelector(s);
  const $$ = (s,c=document)=>Array.from(c.querySelectorAll(s));
  const state = { tab: 'chapters', docs: {}, order: [], worlds: [], last: null, worldIndex: null, notes: {}, selection: null, railNotes: {} };

  const chapterFiles = [
    'manuscript/chapter_01.md','manuscript/chapter_02.md','manuscript/chapter_03.md','manuscript/chapter_04.md','manuscript/chapter_04b_interlude.md','manuscript/chapter_05.md','manuscript/chapter_06.md','manuscript/chapter_06b_interlude.md','manuscript/chapter_07.md','manuscript/chapter_08.md','manuscript/chapter_08b_interlude.md','manuscript/chapter_09.md','manuscript/chapter_10.md','manuscript/chapter_10b_interlude.md','manuscript/chapter_11.md','manuscript/chapter_12.md','manuscript/chapter_12b_interlude.md','manuscript/chapter_13.md','manuscript/chapter_14.md','manuscript/chapter_15.md','manuscript/chapter_16.md','manuscript/chapter_17.md','manuscript/chapter_18.md','manuscript/chapter_18b_interlude.md','manuscript/chapter_19.md','manuscript/chapter_20.md','manuscript/chapter_21.md','manuscript/chapter_22.md','manuscript/chapter_23.md','manuscript/epilogue.md'
  ];

  const worldDir = 'story_bible/worlds/';
  const baseRoot = location.origin + location.pathname.replace(/reader\/?$/,'');

  async function fetchText(path){
    const url = baseRoot + path;
    const res = await fetch(url);
    if(!res.ok) throw new Error('Failed to load '+url+' ('+res.status+')');
    return await res.text();
  }

  function mdToHtml(md){
    let html = md
      .replace(/^###\s(.+)$/gm,'<h3>$1</h3>')
      .replace(/^##\s(.+)$/gm,'<h2>$1</h2>')
      .replace(/^#\s(.+)$/gm,'<h1>$1</h1>')
      .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
      .replace(/`([^`]+)`/g,'<code>$1</code>')
      .replace(/^>\s(.+)$/gm,'<blockquote>$1</blockquote>')
      .replace(/\n\n/g,'</p><p>');
    return '<p>'+html+'</p>';
  }

  function setStatus(msg){ $('#status').textContent = msg }

  function save(key,val){ try{ localStorage.setItem(key, val) }catch(e){} }
  function load(key){ try{ return localStorage.getItem(key) }catch(e){ return null } }
  function saveJSON(key, obj){ save(key, JSON.stringify(obj)) }
  function loadJSON(key, fallback){ try{ const v = load(key); return v? JSON.parse(v): (fallback||null) }catch(e){ return fallback||null } }

  function renderTOC(){
    const toc = $('#toc');
    toc.innerHTML = '';
    const h = document.createElement('h3');
    h.textContent = state.tab==='chapters' ? 'Chapters' : 'Worlds';
    toc.appendChild(h);
    const list = document.createElement('div');
    const items = state.tab==='chapters' ? state.order : state.worlds;
    items.forEach((it)=>{
      const a = document.createElement('a');
      a.href = '#';
      a.textContent = it.title;
      a.onclick = (e)=>{e.preventDefault(); openDoc(it.path)};
      list.appendChild(a);
    });
    toc.appendChild(list);
  }

  // ---------- Notes model ----------
  function notesKeyForPath(path){ return 'atlas:notes:'+(path||'') }
  function loadNotesFor(path){
    const arr = loadJSON(notesKeyForPath(path), []);
    state.notes[path] = Array.isArray(arr)? arr : [];
    return state.notes[path];
  }
  function saveNotesFor(path){ saveJSON(notesKeyForPath(path), state.notes[path] || []) }
  function addNote(path, note){ const list = state.notes[path] || []; list.push(note); state.notes[path] = list; saveNotesFor(path) }
  function updateNote(path, id, patch){ const list = state.notes[path] || []; const idx = list.findIndex(n=>n.id===id); if(idx>=0){ list[idx] = Object.assign({}, list[idx], patch); saveNotesFor(path) } }
  function deleteNote(path, id){ const list = state.notes[path] || []; state.notes[path] = list.filter(n=>n.id!==id); saveNotesFor(path) }

  async function openDoc(path){
    setStatus('Loading…');
    $('#doc').innerHTML = '<p>Loading…</p>';
    try{
      const text = await fetchText(path);
      $('#doc').innerHTML = mdToHtml(text);
      state.last = path;
      save('atlas:last', path);
      if(isChapterPath(path)){
        state.lastChapter = path;
        save('atlas:lastChapter', path);
      }
      setStatus(path);
      $('#content').scrollTop = 0;
      updateProgress();
    }catch(e){
      $('#doc').innerHTML = `<p style=\"color:#f66\">${e.message}</p>`;
      setStatus('Error');
    }
  }

  function updateProgress(){
    const el = $('#content');
    const t = el.scrollTop/(el.scrollHeight - el.clientHeight || 1);
    $('#progressBar').style.width = Math.max(0,Math.min(1,t))*100+'%';
  }

  function navigate(delta){
    const list = state.tab==='chapters' ? state.order : state.worlds;
    if(!list || list.length===0) return;
    const current = state.last || load('atlas:last') || list[0].path;
    let idx = list.findIndex(it=>it.path===current);
    if(idx<0) idx = 0;
    const nextIdx = Math.max(0, Math.min(list.length-1, idx + delta));
    if(nextIdx !== idx){
      openDoc(list[nextIdx].path);
    }
  }

  function isChapterPath(p){
    return typeof p==='string' && p.indexOf('manuscript/')===0;
  }

  function navigateChapters(delta){
    const list = state.order;
    if(!list || list.length===0) return;
    const remembered = load('atlas:lastChapter');
    const current = isChapterPath(state.last) ? state.last : (remembered || list[0].path);
    let idx = list.findIndex(it=>it.path===current);
    if(idx<0) idx = 0;
    const nextIdx = Math.max(0, Math.min(list.length-1, idx + delta));
    if(nextIdx !== idx){
      openDoc(list[nextIdx].path);
    }
  }

  function onKeyDown(e){
    if(e.defaultPrevented) return;
    const target = e.target || document.activeElement;
    const tag = (target && target.tagName) ? target.tagName.toLowerCase() : '';
    if(tag==='select' || tag==='input' || tag==='textarea' || (target && target.isContentEditable)) return;
    if(e.key==='ArrowUp'){
      e.preventDefault();
      navigate(-1);
    } else if(e.key==='ArrowDown'){
      e.preventDefault();
      navigate(1);
    } else if(e.key==='ArrowLeft'){
      e.preventDefault();
      navigateChapters(-1);
    } else if(e.key==='ArrowRight'){
      e.preventDefault();
      navigateChapters(1);
    }
  }

  async function loadChapters(){
    state.order = chapterFiles.map((p)=>({ path:p, title:titleFromPath(p) }));
  }

  function titleFromPath(p){
    const name = p.split('/').pop().replace(/_/g,' ').replace(/\.md$/,'');
    if(name==='epilogue') return 'Epilogue';
    return name.replace(/^chapter\s(\d+)(.*)$/i, (m,n,s)=>`Chapter ${n}${s}`)
  }

  async function loadWorlds(){
    const worlds = [
      'proxima_centauri_b.md','gliese_581c.md','gliese_436b.md','trappist_1e.md','55_cancri_e.md','gj_1214b.md','lhs_1140b.md','hd_189733b.md','toi_700d.md','k2_18b.md','kepler_16b.md','hd_106906b.md','kic_8462852.md','ogle_2005_blg_390lb.md','tres_2b.md','hat_p_7b.md','hip_99770b.md','toi_4600c.md','kepler_186f.md','kepler_452b.md','psr_b1257_12.md','pds_70.md','echo_earth.md'
    ];
    state.worlds = worlds.map((w)=>({ path: worldDir+w, title: w.replace(/_/g,' ').replace(/\.md$/,'').toUpperCase() }));
    buildWorldPatterns();
  }

  function bindTabs(){
    $$('.tab').forEach(btn=>{
      btn.onclick = ()=>{
        $$('.tab').forEach(b=>b.classList.remove('active'));
        btn.classList.add('active');
        state.tab = btn.dataset.tab;
        renderTOC();
      };
    });
    $('#themeToggle').onclick = ()=>{
      const light = !document.documentElement.classList.contains('light');
      document.documentElement.classList.toggle('light', light);
      save('atlas:light', light? '1':'0');
    };
    const pdfBtn = $('#pdfDownload');
    if(pdfBtn){
      pdfBtn.onclick = (e)=>{ e.preventDefault(); window.print(); };
    }
    $('#menuToggle').onclick = ()=>{
      const layout = document.querySelector('.layout');
      const collapsed = layout.classList.toggle('collapsed');
      save('atlas:collapsed', collapsed? '1':'0');
    };
    $('#fontFamily').onchange = (e)=>{
      const v = e.target.value;
      let family = "ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,Cantarell,Noto Sans,sans-serif";
      if(v==='plex-sans') family = "'IBM Plex Sans', ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, sans-serif";
      if(v==='plex-serif') family = "'IBM Plex Serif', Georgia, 'Times New Roman', serif";
      if(v==='plex-mono') family = "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace";
      if(v==='serif') family = "Georgia, 'Times New Roman', serif";
      if(v==='mono') family = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace";
      document.documentElement.style.setProperty('--content-font', family);
      save('atlas:font', v);
    };
    $('#fontSize').onchange = (e)=>{
      const size = e.target.value+'px';
      document.documentElement.style.setProperty('--content-size', size);
      save('atlas:fontsize', e.target.value);
    };
  }

  function initTheme(){
    const light = load('atlas:light')==='1';
    document.documentElement.classList.toggle('light', light);
    const f = load('atlas:font')||'system';
    $('#fontFamily').value = f;
    $('#fontFamily').onchange({target:{value:f}});
    const fs = load('atlas:fontsize')||'16';
    $('#fontSize').value = fs;
    $('#fontSize').onchange({target:{value:fs}});
    const collapsed = load('atlas:collapsed')==='1';
    document.querySelector('.layout').classList.toggle('collapsed', collapsed);
  }

  async function init(){
    bindTabs();
    await loadChapters();
    await loadWorlds();
    initTheme();
    renderTOC();
    const last = load('atlas:last');
    if(last){ openDoc(last) } else { openDoc(state.order[0].path) }
    $('#content').addEventListener('scroll', updateProgress, {passive:true});
    document.addEventListener('keydown', onKeyDown);
    bindPlanetTooltipHandlers();
    bindRailNotesHandlers();
    bindTTSButton();
  }

  // ---------- Planet bubbles / tooltips ----------

  function buildWorldPatterns(){
    // Build name variants and a regex for planet detection
    const entries = [];
    const seen = new Set();
    state.worlds.forEach(w=>{
      const file = w.path.split('/').pop();
      const base = file.replace(/\.md$/,'');
      const parts = base.split('_');
      const first = parts[0];
      const rest = parts.slice(1);
      const variants = new Set();
      // Helper: title-case word
      const titleCase = (s)=>s.length<=3 ? s.toUpperCase() : (s[0].toUpperCase()+s.slice(1));
      // Base space form
      const spaceForm = parts.map(p=>/^[0-9]+$/.test(p)?p:titleCase(p)).join(' ');
      variants.add(spaceForm);
      // Hyphen form when second part starts with digits
      if(rest.length>0 && /^[0-9]/.test(rest[0])){
        const hyphenFirst = /^[a-z]+$/i.test(first) ? first.toUpperCase() : titleCase(first);
        const hyphenRest0 = rest[0];
        const hyphenTail = rest.slice(1).join('');
        variants.add(`${hyphenFirst}-${hyphenRest0}${hyphenTail}`);
        variants.add(`${hyphenFirst} ${hyphenRest0}${hyphenTail}`);
      }
      // Uppercase acronym first token variant
      if(/^[a-z]{1,5}$/i.test(first)){
        const up = first.toUpperCase();
        if(spaceForm.toUpperCase().indexOf(up)===0){
          variants.add(spaceForm.replace(new RegExp('^'+first.replace(/[-/\\^$*+?.()|[\]{}]/g,'\\$&'),'i'), up));
        }
      }
      // Add raw base with hyphens
      variants.add(base.replace(/_/g,'-').toUpperCase());
      variants.add(base.replace(/_/g,'-'));
      // Normalize and filter very short
      const cleaned = Array.from(variants).filter(v=>v.length>=3);
      const display = chooseDisplayName(cleaned);
      cleaned.forEach(name=>{
        const key = name.toLowerCase();
        if(!seen.has(key)){
          entries.push({ name, path: w.path, display });
          seen.add(key);
        }
      });
    });
    // Sort by length to prefer longest matches
    entries.sort((a,b)=>b.name.length - a.name.length);
    const pattern = entries.map(e=>escapeRegex(e.name)).join('|');
    const regex = new RegExp(`\\b(?:${pattern})\\b`, 'g');
    state.worldIndex = { entries, regex, cache: {} };
  }

  function chooseDisplayName(names){
    // Prefer hyphenated with uppercase prefix if present, else first
    const hyphened = names.find(n=>/-/.test(n));
    if(hyphened) return hyphened;
    return names[0];
  }

  function escapeRegex(s){
    return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  }

  async function openWorldAndSwitch(path){
    // Switch to Worlds tab visually
    const worldsBtn = $(`.tab[data-tab="worlds"]`);
    if(worldsBtn){
      $$('.tab').forEach(b=>b.classList.remove('active'));
      worldsBtn.classList.add('active');
      state.tab = 'worlds';
      renderTOC();
    }
    await openDoc(path);
  }

  function decoratePlanets(root){
    if(!state.worldIndex || !root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node){
        if(!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        if(!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName;
        if(p.classList && p.classList.contains('planet-bubble')) return NodeFilter.FILTER_REJECT;
        if(['SCRIPT','STYLE','CODE','PRE','BLOCKQUOTE'].includes(tag)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const matchesRe = state.worldIndex.regex;
    const entries = state.worldIndex.entries;
    const nameToEntry = new Map(entries.map(e=>[e.name.toLowerCase(), e]));
    const nodes = [];
    while(walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node=>{
      const text = node.nodeValue;
      matchesRe.lastIndex = 0;
      const parts = [];
      let lastIdx = 0, m;
      while((m = matchesRe.exec(text))){
        const start = m.index;
        const end = start + m[0].length;
        if(start>lastIdx) parts.push(document.createTextNode(text.slice(lastIdx,start)));
        const found = m[0];
        const entry = nameToEntry.get(found.toLowerCase());
        const bubble = document.createElement('span');
        bubble.className = 'planet-bubble';
        bubble.setAttribute('data-world-path', entry ? entry.path : '')
        bubble.setAttribute('tabindex','0');
        bubble.setAttribute('role','button');
        bubble.setAttribute('aria-label','Open world: '+(entry? entry.display : found));
        bubble.textContent = found;
        const tip = document.createElement('span');
        tip.className = 'planet-tooltip';
        tip.innerHTML = '<p>Loading…</p>';
        bubble.appendChild(tip);
        parts.push(bubble);
        lastIdx = end;
      }
      if(parts.length){
        if(lastIdx < text.length) parts.push(document.createTextNode(text.slice(lastIdx)));
        const frag = document.createDocumentFragment();
        parts.forEach(n=>frag.appendChild(n));
        node.parentNode.replaceChild(frag, node);
      }
    });
  }

  function bindPlanetTooltipHandlers(){
    const doc = $('#doc');
    if(!doc) return;
    doc.addEventListener('mouseover', (e)=>{
      const b = e.target && e.target.closest && e.target.closest('.planet-bubble');
      if(b && doc.contains(b)) ensureTooltip(b, true);
    });
    doc.addEventListener('focusin', (e)=>{
      const b = e.target && e.target.closest && e.target.closest('.planet-bubble');
      if(b && doc.contains(b)) ensureTooltip(b, true);
    });
    doc.addEventListener('mouseout', (e)=>{
      const b = e.target && e.target.closest && e.target.closest('.planet-bubble');
      if(b) b.classList.remove('show-tooltip');
    });
    doc.addEventListener('focusout', (e)=>{
      const b = e.target && e.target.closest && e.target.closest('.planet-bubble');
      if(b) b.classList.remove('show-tooltip');
    });
    doc.addEventListener('click', (e)=>{
      const b = e.target && e.target.closest && e.target.closest('.planet-bubble');
      if(b){
        e.preventDefault();
        const path = b.getAttribute('data-world-path');
        if(path) openWorldAndSwitch(path);
      }
    });
  }

  // ---------- Margin Note Rail ----------
  function bindRailNotesHandlers(){
    ensureNoteRail();
    const rail = $('#content .note-rail');
    if(!rail) return;
    rail.addEventListener('click', (e)=>{
      const content = $('#content');
      const rect = rail.getBoundingClientRect();
      const yPct = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      createRailNoteAt(yPct);
    });
    document.addEventListener('click', (e)=>{
      const popup = $('.note-popup');
      if(!popup) return;
      const dot = popup._dotRef;
      if(dot && (dot.contains(e.target) || popup.contains(e.target))) return;
      popup.remove();
    });
  }

  function ensureNoteRail(){
    const content = $('#content');
    if(!content) return;
    if(!$('#content .note-rail')){
      const rail = document.createElement('div');
      rail.className = 'note-rail';
      content.appendChild(rail);
    }
  }

  function railNotesKeyForPath(path){ return 'atlas:railnotes:'+(path||'') }
  function loadRailNotesFor(path){
    const arr = loadJSON(railNotesKeyForPath(path), []);
    state.railNotes[path] = Array.isArray(arr)? arr : [];
    return state.railNotes[path];
  }
  function saveRailNotesFor(path){ saveJSON(railNotesKeyForPath(path), state.railNotes[path] || []) }
  function addRailNote(path, note){ const list = state.railNotes[path] || []; list.push(note); state.railNotes[path] = list; saveRailNotesFor(path) }
  function updateRailNote(path, id, patch){ const list = state.railNotes[path] || []; const idx = list.findIndex(n=>n.id===id); if(idx>=0){ list[idx] = Object.assign({}, list[idx], patch); saveRailNotesFor(path) } }
  function deleteRailNote(path, id){ const list = state.railNotes[path] || []; state.railNotes[path] = list.filter(n=>n.id!==id); saveRailNotesFor(path) }

  function renderRailNotes(path){
    ensureNoteRail();
    const rail = $('#content .note-rail');
    if(!rail) return;
    // clear existing dots
    Array.from(rail.querySelectorAll('.note-dot')).forEach(n=>n.remove());
    const notes = state.railNotes[path] || [];
    notes.forEach(n=>{
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'note-dot';
      dot.style.top = (n.y*100)+'%';
      dot.setAttribute('data-note-id', n.id);
      dot.setAttribute('title','View note');
      dot.addEventListener('click', (e)=>{
        e.stopPropagation();
        const id = dot.getAttribute('data-note-id');
        const current = getRailNote(state.last, id);
        if(current) openDotPopup(dot, current);
      });
      rail.appendChild(dot);
    });
  }

  function createRailNoteAt(yPct){
    const path = state.last;
    ensureNoteRail();
    const rail = $('#content .note-rail');
    if(!rail || !path) return;
    const id = 'r_'+Date.now()+ '_' + Math.random().toString(36).slice(2,8);
    const note = { id, y: yPct, text: '' };
    addRailNote(path, note);
    renderRailNotes(path);
    const dot = rail.querySelector(`.note-dot[data-note-id="${id}"]`);
    if(dot) openDotPopup(dot, note, true);
  }

  function openDotPopup(dot, note, editing){
    const existing = $('.note-popup');
    if(existing) existing.remove();
    const content = $('#content');
    const popup = document.createElement('div');
    popup.className = 'note-popup';
    popup.style.top = `calc(${parseFloat(dot.style.top)||0}% - 0px)`;
    popup._dotRef = dot;
    if(editing || !note.text){
      popup.innerHTML = `<h3>Note</h3><textarea placeholder="Write a note...">${escapeHtml(note.text||'')}</textarea><div class="note-actions"><button data-action="save">Save</button><button data-action="delete" class="danger">Delete</button></div>`;
    } else {
      popup.innerHTML = `<h3>Note</h3><p>${escapeHtml(note.text)}</p><div class="note-actions"><button data-action="edit">Edit</button><button data-action="delete" class="danger">Delete</button></div>`;
    }
    content.appendChild(popup);
    popup.addEventListener('click', (e)=>{
      const act = e.target && e.target.getAttribute('data-action');
      if(!act) return;
      e.preventDefault();
      if(act==='save'){
        const text = popup.querySelector('textarea').value.trim();
        updateRailNote(state.last, note.id, { text });
        note.text = text; // keep in-memory reference up to date
        popup.innerHTML = `<h3>Note</h3><p>${escapeHtml(text)}</p><div class="note-actions"><button data-action="edit">Edit</button><button data-action="delete" class="danger">Delete</button></div>`;
      } else if(act==='edit'){
        popup.innerHTML = `<h3>Note</h3><textarea>${escapeHtml(note.text||'')}</textarea><div class="note-actions"><button data-action="save">Save</button><button data-action="delete" class="danger">Delete</button></div>`;
      } else if(act==='delete'){
        deleteRailNote(state.last, note.id);
        renderRailNotes(state.last);
        popup.remove();
      }
    });
  }

  function getRailNote(path, id){
    const list = state.railNotes[path] || [];
    return list.find(n=>n.id===id) || null;
  }

  // ---------- Notes UI ----------
  function bindNotesHandlers(){
    const content = $('#content');
    if(!content) return;
    content.addEventListener('mouseup', tryCreateNoteFromSelection, {passive:true});
    content.addEventListener('touchend', tryCreateNoteFromSelection, {passive:true});
    content.addEventListener('click', (e)=>{
      if(e.target && e.target.matches && e.target.matches('.note-bubble')){
        const highlight = e.target.closest('.note-highlight');
        if(highlight){ toggleNoteTooltip(highlight, true); }
      }
    });
  }

  function tryCreateNoteFromSelection(){
    const sel = window.getSelection();
    if(!sel || sel.isCollapsed) return;
    const range = sel.getRangeAt(0).cloneRange();
    if(!$('#doc').contains(range.commonAncestorContainer)) return;
    // Avoid notes inside restricted elements
    const invalid = (node)=>{
      const el = node.nodeType===1? node : node.parentElement;
      if(!el) return false;
      const tag = el.tagName;
      return ['H1','H2','H3','CODE','PRE','BLOCKQUOTE'].includes(tag) || el.closest('.planet-bubble');
    };
    if(invalid(range.startContainer) || invalid(range.endContainer)) return;
    try{ wrapRangeAsNote(range) }catch(_e){ /* ignore */ }
    sel.removeAllRanges();
  }

  function wrapRangeAsNote(range){
    const span = document.createElement('span');
    span.className = 'note-highlight';
    span.setAttribute('tabindex','0');
    const bubble = document.createElement('button');
    bubble.type = 'button';
    bubble.className = 'note-bubble';
    bubble.setAttribute('title','Add/View note');
    span.appendChild(bubble);
    const tip = document.createElement('div');
    tip.className = 'note-tooltip';
    tip.innerHTML = renderNoteEditor('');
    span.appendChild(tip);
    range.surroundContents(span);
    bindEditorEvents(span, null);
    span.classList.add('show-tooltip');
  }

  function renderNoteEditor(text){
    return `<h3>Note</h3><textarea placeholder="Write a note...">${escapeHtml(text||'')}</textarea><div class="note-actions"><button data-action="save">Save</button><button data-action="delete" class="danger">Delete</button></div>`;
  }

  function bindEditorEvents(highlight, note){
    const path = state.last;
    const tip = highlight.querySelector('.note-tooltip');
    const textarea = tip.querySelector('textarea');
    const onAction = (e)=>{
      const action = e.target && e.target.getAttribute('data-action');
      if(!action) return;
      e.preventDefault();
      if(action==='save'){
        const text = textarea.value.trim();
        if(!text){ toggleNoteTooltip(highlight,false); return; }
        const rect = serializeHighlight(highlight);
        if(note){ updateNote(path, note.id, { text, rect }); }
        else {
          const id = 'n_'+Date.now()+ '_' + Math.random().toString(36).slice(2,8);
          addNote(path, { id, text, rect });
          highlight.setAttribute('data-note-id', id);
        }
        // switch to view mode
        tip.innerHTML = `<h3>Note</h3><p>${escapeHtml(text)}</p><div class="note-actions"><button data-action="edit">Edit</button><button data-action="delete" class="danger">Delete</button></div>`;
        tip.addEventListener('click', (ev)=>{
          const act = ev.target && ev.target.getAttribute('data-action');
          if(!act) return;
          ev.preventDefault();
          if(act==='edit'){
            tip.innerHTML = renderNoteEditor(text);
            bindEditorEvents(highlight, { id: highlight.getAttribute('data-note-id')|| (note && note.id), text });
          } else if(act==='delete'){
            deleteNote(path, highlight.getAttribute('data-note-id')|| (note && note.id));
            const parent = highlight.parentNode;
            while(highlight.firstChild){ parent.insertBefore(highlight.firstChild, highlight); }
            parent.removeChild(highlight);
          }
        }, { once: true });
        toggleNoteTooltip(highlight,false);
      } else if(action==='delete'){
        if(note){ deleteNote(path, note.id); }
        const parent = highlight.parentNode;
        while(highlight.firstChild){ parent.insertBefore(highlight.firstChild, highlight); }
        parent.removeChild(highlight);
      }
    };
    tip.addEventListener('click', onAction, { once: true });
  }

  function toggleNoteTooltip(highlight, show){ if(show) highlight.classList.add('show-tooltip'); else highlight.classList.remove('show-tooltip') }

  function serializeHighlight(highlight){
    const container = $('#doc');
    const range = document.createRange();
    range.selectNodeContents(highlight);
    const text = range.toString();
    const sentence = extractSentence(container, highlight);
    return { text, sentence };
  }

  function extractSentence(root, el){
    const fullText = root.innerText || root.textContent || '';
    const target = el.innerText || el.textContent || '';
    const idx = fullText.indexOf(target);
    if(idx<0) return { before:'', target, after:'' };
    const beforeIdx = fullText.lastIndexOf('.', idx);
    const afterIdx = fullText.indexOf('.', idx + target.length);
    const before = fullText.slice(Math.max(0, beforeIdx-120), beforeIdx>=0? beforeIdx+1: 0).trim();
    const after = afterIdx>=0? fullText.slice(afterIdx+1, afterIdx+1+120).trim() : '';
    return { before, target, after };
  }

  function restoreNotes(root, path){
    const list = state.notes[path] || [];
    if(!list.length) return;
    list.forEach(note=>{ insertHighlightForNote(root, note) });
  }

  function insertHighlightForNote(root, note){
    try{
      const target = (note.rect && note.rect.text) || '';
      if(!target) return false;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      let node;
      while((node = walker.nextNode())){
        const i = node.nodeValue.indexOf(target);
        if(i>=0){
          const range = document.createRange();
          range.setStart(node, i);
          range.setEnd(node, i + target.length);
          const span = document.createElement('span');
          span.className = 'note-highlight';
          span.setAttribute('tabindex','0');
          span.setAttribute('data-note-id', note.id);
          const bubble = document.createElement('button');
          bubble.type = 'button';
          bubble.className = 'note-bubble';
          bubble.setAttribute('title','View note');
          span.appendChild(bubble);
          const tip = document.createElement('div');
          tip.className = 'note-tooltip';
          tip.innerHTML = `<h3>Note</h3><p>${escapeHtml(note.text)}</p><div class=\"note-actions\"><button data-action=\"edit\">Edit</button><button data-action=\"delete\" class=\"danger\">Delete</button></div>`;
          span.appendChild(tip);
          range.surroundContents(span);
          tip.addEventListener('click', (e)=>{
            const act = e.target && e.target.getAttribute('data-action');
            if(!act) return;
            e.preventDefault();
            if(act==='edit'){
              tip.innerHTML = renderNoteEditor(note.text);
              bindEditorEvents(span, note);
            } else if(act==='delete'){
              deleteNote(state.last, note.id);
              const parent = span.parentNode;
              while(span.firstChild){ parent.insertBefore(span.firstChild, span); }
              parent.removeChild(span);
            }
          });
          return true;
        }
      }
    }catch(_e){}
    return false;
  }

  async function ensureTooltip(bubble, show){
    if(show) bubble.classList.add('show-tooltip');
    const path = bubble.getAttribute('data-world-path');
    const tip = bubble.querySelector('.planet-tooltip');
    if(!path || !tip) return;
    if(bubble.getAttribute('data-tip-loaded')==='1') return;
    try{
      const summary = await getWorldSummary(path);
      tip.innerHTML = summary;
      bubble.setAttribute('data-tip-loaded','1');
    }catch(e){
      tip.innerHTML = `<p style="color:#f66">${e.message}</p>`;
    }
  }

  async function getWorldSummary(path){
    const cache = state.worldIndex && state.worldIndex.cache;
    if(cache && cache[path]) return cache[path];
    const md = await fetchText(path);
    const html = summarizeWorldMarkdown(md);
    if(cache) cache[path] = html;
    return html;
  }

  function summarizeWorldMarkdown(md){
    const lines = md.split(/\r?\n/);
    let title = '';
    for(let i=0;i<lines.length;i++){
      if(/^#\s+/.test(lines[i])){ title = lines[i].replace(/^#\s+/,''); break; }
    }
    // Collect first 3 informative lines after title, skipping empty and headings
    const body = [];
    let started = false;
    for(let i=0;i<lines.length && body.length<3;i++){
      const line = lines[i].trim();
      if(!started){ if(/^#\s+/.test(lines[i])){ started = true; } continue; }
      if(!line) continue;
      if(/^#|^---/.test(line)) break;
      body.push(line);
    }
    const bodyMd = body.join('\n');
    const bodyHtml = mdToHtml(bodyMd);
    return `<h3>${escapeHtml(title)}</h3>${bodyHtml}`;
  }

  function escapeHtml(s){
    return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  // decorate after every document load
  const _openDoc = openDoc;
  openDoc = async function(path){
    setStatus('Loading…');
    $('#doc').innerHTML = '<p>Loading…</p>';
    try{
      // Stop any ongoing speech when navigating
      stopSpeaking();
      const text = await fetchText(path);
      $('#doc').innerHTML = mdToHtml(text);
      decoratePlanets($('#doc'));
      loadRailNotesFor(path);
      renderRailNotes(path);
      state.last = path;
      save('atlas:last', path);
      if(isChapterPath(path)){
        state.lastChapter = path;
        save('atlas:lastChapter', path);
      }
      setStatus(path);
      $('#content').scrollTop = 0;
      updateProgress();
    }catch(e){
      $('#doc').innerHTML = `<p style="color:#f66">${e.message}</p>`;
      setStatus('Error');
    }
  };

  // ---------- Read Aloud (Text-to-Speech) ----------
  function supportsTTS(){ return typeof window!=='undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window }

  function setSpeakActive(active){
    const btn = $('#speakToggle');
    if(!btn) return;
    btn.setAttribute('aria-pressed', active? 'true':'false');
    if(active){ btn.classList.add('active'); btn.textContent = '⏹'; }
    else { btn.classList.remove('active'); btn.textContent = '🔊'; }
  }

  function bindTTSButton(){
    const btn = $('#speakToggle');
    if(!btn) return;
    if(!supportsTTS()){
      btn.disabled = true;
      btn.title = 'Read aloud not supported in this browser';
      return;
    }
    btn.onclick = async ()=>{
      const synth = window.speechSynthesis;
      if(synth.speaking || synth.pending){
        stopSpeaking();
        return;
      }
      await ensureVoicesLoaded();
      const root = $('#doc');
      const sentences = extractSpeakSentences(root);
      if(!sentences || !sentences.length) return;
      setSpeakActive(true);
      setStatus('Speaking…');
      const voice = selectPreferredVoice();
      if(voice) save('atlas:tts_voice', voice.name);
      speakSentences(sentences, voice);
    };
  }

  function stopSpeaking(){
    try{
      const synth = window.speechSynthesis;
      if(supportsTTS() && (synth.speaking || synth.pending)) synth.cancel();
    }catch(_e){}
    setSpeakActive(false);
  }

  function speakSentences(sentences, voice){
    if(!supportsTTS()) return;
    const synth = window.speechSynthesis;
    const groups = groupSentences(sentences, 500);
    let idx = 0;
    const speakNext = ()=>{
      if(idx >= groups.length){ setSpeakActive(false); setStatus(state.last || 'Ready'); return; }
      const part = groups[idx++];
      const u = new SpeechSynthesisUtterance(part);
      try{ u.rate = Math.max(.5, Math.min(2, parseFloat(load('atlas:tts_rate')||'1'))); }catch(_e){}
      try{ u.pitch = 1.0; }catch(_e){}
      try{ if(voice) u.voice = voice; }catch(_e){}
      u.onend = ()=>{ setTimeout(speakNext, 60); };
      u.onerror = ()=>{ setSpeakActive(false); setStatus('Speech error'); };
      synth.speak(u);
    };
    if(synth.speaking || synth.pending) synth.cancel();
    speakNext();
  }

  function groupSentences(sentences, maxLen){
    const groups = [];
    let buf = '';
    const push = ()=>{ const t = buf.trim(); if(t) groups.push(t); buf=''; };
    sentences.forEach(s=>{
      const seg = s.trim(); if(!seg) return;
      if((buf + ' ' + seg).length <= maxLen){ buf += (buf? ' ':'') + seg; }
      else if(seg.length <= maxLen){ push(); buf = seg; }
      else {
        // extremely long sentence; hard-split but keep near sentence boundary
        push();
        for(let i=0;i<seg.length;i+=maxLen){ groups.push(seg.slice(i,i+maxLen)); }
        buf='';
      }
    });
    push();
    return groups;
  }

  function extractSpeakSentences(root){
    if(!root) return [];
    const blocks = Array.from(root.querySelectorAll('p, h1, h2, h3, li'));
    const sentences = [];
    blocks.forEach(block=>{
      const text = extractCleanBlockText(block);
      if(!text) return;
      const parts = splitIntoSentences(text);
      parts.forEach(s=>{ const t=s.trim(); if(t) sentences.push(t); });
    });
    return sentences;
  }

  function extractCleanBlockText(el){
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(node){
        if(!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        if(!p) return NodeFilter.FILTER_REJECT;
        if(p.closest('.planet-tooltip, .note-tooltip, .note-popup, .note-rail')) return NodeFilter.FILTER_REJECT;
        if(p.classList && (p.classList.contains('note-bubble') || p.classList.contains('planet-bubble'))) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName;
        if(['SCRIPT','STYLE','CODE','PRE','BLOCKQUOTE'].includes(tag)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const pieces = [];
    while(walker.nextNode()) pieces.push(walker.currentNode.nodeValue);
    return pieces.join(' ').replace(/\s+/g,' ').trim();
  }

  function splitIntoSentences(text){
    // Basic sentence splitter: keeps punctuation at end
    const parts = text.match(/[^.!?\n]+[.!?]+(?:["')\]]+)?|[^.!?\n]+$/g);
    return parts || [text];
  }

  // Voice selection utilities
  function ensureVoicesLoaded(){
    if(!supportsTTS()) return Promise.resolve([]);
    const synth = window.speechSynthesis;
    const existing = synth.getVoices();
    if(existing && existing.length) return Promise.resolve(existing);
    return new Promise((resolve)=>{
      const onChange = ()=>{
        const v = synth.getVoices();
        if(v && v.length){ synth.removeEventListener('voiceschanged', onChange); resolve(v); }
      };
      synth.addEventListener('voiceschanged', onChange);
      // Fallback in case event never fires
      setTimeout(()=>{
        const v = synth.getVoices();
        if(v && v.length){ synth.removeEventListener('voiceschanged', onChange); resolve(v); }
      }, 1000);
    });
  }

  function selectPreferredVoice(){
    if(!supportsTTS()) return null;
    const synth = window.speechSynthesis;
    const voices = synth.getVoices() || [];
    if(!voices.length) return null;
    const saved = load('atlas:tts_voice');
    if(saved){
      const v = voices.find(v=>v.name===saved);
      if(v) return v;
    }
    const preferredNames = ['Daniel','Google UK English Male','Oliver','Arthur','Ryan'];
    const enGB = voices.filter(v=>/en-GB/i.test(v.lang));
    const byName = enGB.find(v=>preferredNames.some(n=>v.name.toLowerCase().includes(n.toLowerCase())));
    if(byName) return byName;
    if(enGB.length) return enGB[0];
    const en = voices.filter(v=>/^en/i.test(v.lang));
    const enMale = en.find(v=>/male/i.test(v.name));
    if(enMale) return enMale;
    return voices[0] || null;
  }

  init();
})();
