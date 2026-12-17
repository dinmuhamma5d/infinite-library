// Ask the Librarian: the floating ASK prompt near each room's interactive object, and the book-discovery window.
// Search goes to the existing server catalog (/api/search over the project's reviewed editions, filtered and paged on
// the server, never downloaded whole); the AI tab uses the existing /api/librarian when the server enables it.
// The app supplies its services through window.AppBridge (api, registerBook, openReader, covers, account state).
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const app = () => window.AppBridge || {};
  const PAGE = 24;
  const ROOMS = {
    hall: { where: 'At the librarian’s desk · Grand Hall', chips: ['Adventure', 'Detective', 'Love stories', 'Poetry', 'Science fiction'], seed: { curated: true } },
    science: { where: 'At the research desk · Science', chips: ['Astronomy', 'Evolution', 'Physics', 'Chemistry', 'Natural history'], seed: { wing: 'science', q: 'astronomy', field: 'subject' } },
    cs: { where: 'At the catalogue engine · Computer Science', chips: ['Computers', 'Logic', 'Machines', 'Calculating', 'Inventions'], seed: { wing: 'cs', q: 'machinery', field: 'subject' } },
    history: { where: 'At the map table · History', chips: ['Ancient Rome', 'Greece', 'Exploration', 'War', 'Biography'], seed: { wing: 'history', q: 'world history', field: 'subject' } },
    philosophy: { where: 'At the philosopher’s plinth · Philosophy', chips: ['Ethics', 'Stoics', 'Metaphysics', 'Plato', 'Political science'], seed: { wing: 'philosophy', q: 'philosophy', field: 'subject' } },
    literature: { where: 'At the writer’s bureau · Literature', chips: ['Novels', 'Short stories', 'Drama', 'Poetry', 'Fairy tales'], seed: { wing: 'literature', q: 'fiction', field: 'subject' } },
    math: { where: 'At the mathematician’s easel · Mathematics', chips: ['Geometry', 'Algebra', 'Arithmetic', 'Euclid', 'Probabilities'], seed: { wing: 'math', q: 'mathematics', field: 'subject' } },
    art: { where: 'At the illuminator’s stand · Art', chips: ['Painting', 'Architecture', 'Sculpture', 'Music', 'Illuminated manuscripts'], seed: { wing: 'art', q: 'painting', field: 'subject' } },
    personal: { where: 'At your desk · Personal Library', chips: ['Classics', 'Adventure', 'Philosophy', 'Short stories', 'Essays'], seed: { shelf: true } },
    forbidden: { where: 'Before the sealed book · Forbidden Archives', chips: ['Occultism', 'Gothic', 'Ghost stories', 'Horror', 'Alchemy'], seed: { wing: 'forbidden', q: 'occultism', field: 'subject' } },
    study: { where: 'At the reading lectern · Reading Study', chips: ['Classics', 'Novels', 'Essays', 'Letters', 'Travel'], seed: { similar: true } },
    hearth: { where: 'At the book trolley · Hearth Study', chips: ['Fairy tales', 'Ghost stories', 'Christmas', 'Folklore', 'Mystery'], seed: { similar: true } },
    tea: { where: 'At the tea table · Tea Room', chips: ['Japan', 'China', 'Haiku', 'Tea', 'Zen'], seed: { similar: true } },
    alpine: { where: 'At the explorer’s chest · Alpine Study', chips: ['Mountaineering', 'Alps', 'Polar regions', 'Exploration', 'Travel'], seed: { similar: true } },
    reef: { where: 'At the seashell pedestal · Underwater Study', chips: ['Ocean', 'Sea stories', 'Marine animals', 'Shipwrecks', 'Islands'], seed: { similar: true } },
    fireplace: { where: 'At the fireside bookstand · Fireplace Lounge', chips: ['Christmas', 'Ghost stories', 'Short stories', 'Poetry', 'Humor'], seed: { similar: true } },
    custom: { where: 'At your room’s desk', chips: ['Classics', 'Adventure', 'Mystery', 'Poetry', 'History'], seed: { similar: true } }
  };
  const S = { open: false, room: 'hall', tab: 'search', q: '', field: 'all', lang: 'en', offset: 0, total: 0, ids: new Set(), loading: false, done: false, ctl: null, t: 0, gen: 0, seed: null, msgs: [], busy: false, opener: null };

  // ---------- floating prompt ----------
  const P = { el: null, cur: null, src: null, x: 0, y: 0 };
  const tmpV = { a: null, b: null };
  function promptEl() {
    if (P.el) return P.el;
    const b = document.createElement('button'); b.id = 'askPrompt'; b.className = 'ask-prompt'; b.type = 'button'; b.setAttribute('aria-label', 'Ask the Librarian');
    b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5"/><path d="M9 8h6M9 12h4"/></svg><span class="askPT">Ask</span><kbd>Enter</kbd>';
    b.addEventListener('click', e => { e.stopPropagation(); act(P.cur); });
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    document.body.appendChild(b); P.el = b; return b;
  }
  // called by the 3D scenes every frame with the objects of the current room (usually one): cheap vector maths only
  function update(src, camera, canvas, entries) {
    if (S.open || (window.Lore && Lore.reading) || !camera || !canvas || !entries || !entries.length || document.hidden) return clear(src);
    const T = window.THREE; if (!tmpV.a) { tmpV.a = new T.Vector3(); tmpV.b = new T.Vector3(); }
    const cp = camera.getWorldPosition(tmpV.b), fwd = camera.getWorldDirection(tmpV.a).clone();
    let best = null, bestD = 1e9;
    for (const e of entries) {
      if (e.visible === false) continue;
      const d = Math.hypot(e.pos.x - cp.x, e.pos.z - cp.z);
      if (d > e.radius || Math.abs(e.pos.y - cp.y) > 4) continue; // not from a gallery or the top of the stair far above it
      const dir = e.pos.clone().sub(cp).normalize(), dot = dir.dot(fwd);
      if (dot < .2) continue; // behind or far to the side
      const score = d * (1.6 - dot); // nearer, and more in front of the eyes, wins
      if (score >= bestD) continue;
      best = e; bestD = score;
    }
    if (!best) return clear(src);
    const r = canvas.getBoundingClientRect(), v = best.pos.clone().project(camera);
    if (v.z > 1) return clear(src);
    const top = Math.max(r.top, 64) + 30, bottom = Math.min(r.bottom, innerHeight) - 150;
    const rawX = r.left + (v.x + 1) / 2 * r.width, x = Math.max(r.left + 70, Math.min(r.right - 70, rawX));
    // off to one side (common on narrow phone screens): stay at the edge and point toward the object
    const edge = rawX < r.left + 40 ? 'l' : rawX > r.right - 40 ? 'r' : '';
    const y = Math.max(top, Math.min(bottom, r.top + (1 - v.y) / 2 * r.height));
    const el = promptEl();
    if (P.cur !== best || P.src !== src) { P.cur = best; P.src = src; el.classList.remove('on'); void el.offsetWidth; el.title = best.title || 'Ask the Librarian'; el.setAttribute('aria-label', best.onOpen ? (best.label || 'Read') + ': ' + (best.title || '') : 'Ask the Librarian at ' + (best.title || 'this desk')); el.querySelector('.askPT').textContent = best.label || 'Ask'; }
    if (Math.abs(x - P.x) > .5 || Math.abs(y - P.y) > .5) { P.x = x; P.y = y; el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`; }
    el.classList.toggle('edge-l', edge === 'l'); el.classList.toggle('edge-r', edge === 'r');
    el.classList.add('on');
  }
  function clear(src) { if (!P.el || (src && P.src && P.src !== src)) return; P.el.classList.remove('on'); P.cur = null; P.src = null; }
  addEventListener('keydown', e => {
    if (e.key !== 'Enter' || S.open || !P.cur || !P.el || !P.el.classList.contains('on')) return;
    if (e.target.closest && e.target.closest('input,textarea,select,button,[contenteditable]')) return;
    e.preventDefault(); act(P.cur);
  });
  // the same prompt also offers other things found in a room (an entry with onOpen, e.g. a page of the Library's story)
  function act(e) { if (!e) return; if (e.onOpen) { clear(); e.onOpen(); } else open(e.id); }

  // ---------- window ----------
  let W = null;
  function build() {
    W = document.createElement('div'); W.id = 'askWin'; W.className = 'ask-win'; W.hidden = true;
    W.innerHTML = `<div class="ask-scrim" data-x="close"></div>
    <section class="ask-panel" role="dialog" aria-modal="true" aria-labelledby="askTitle">
      <header class="ask-head"><div><p class="ask-where" id="askWhere"></p><h2 id="askTitle">Ask the Librarian</h2><p class="ask-sub" id="askSub">Discover your next story in the catalog.</p></div><button class="ask-close" data-x="close" aria-label="Close">✕</button></header>
      <div class="ask-tabs" role="tablist"><button role="tab" id="askTabS" data-tab="search" aria-selected="true" aria-controls="askPaneS">Search the catalog</button><button role="tab" id="askTabA" data-tab="ai" aria-selected="false" aria-controls="askPaneA">AI librarian</button></div>
      <div class="ask-pane" id="askPaneS" role="tabpanel" aria-labelledby="askTabS">
        <form class="ask-search" id="askForm" role="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
          <input id="askQ" type="search" autocomplete="off" spellcheck="false" placeholder="Title, author, subject or genre…" aria-label="Search books by title, author, subject or genre"><button type="button" class="ask-clear" id="askClear" aria-label="Clear the search" hidden>✕</button></form>
        <div class="ask-filters"><div class="ask-seg" role="radiogroup" aria-label="Search in" id="askField">${[['all', 'Everything'], ['title', 'Title'], ['author', 'Author'], ['subject', 'Subject']].map(([v, l]) => `<button type="button" role="radio" data-f="${v}" aria-checked="${v === 'all'}">${l}</button>`).join('')}</div>
          <select id="askLang" aria-label="Language">${[['en', 'English'], ['all', 'All languages']].map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
        <div class="ask-chips" id="askChips"></div>
        <div class="ask-status" id="askStatus" role="status" aria-live="polite"></div>
        <ul class="ask-results" id="askResults"></ul>
        <div class="ask-foot" id="askFoot"></div>
      </div>
      <div class="ask-pane" id="askPaneA" role="tabpanel" aria-labelledby="askTabA" hidden></div>
    </section>`;
    document.body.appendChild(W);
    W.addEventListener('click', onClick);
    const q = $('#askQ', W);
    q.addEventListener('input', () => { S.q = q.value; $('#askClear', W).hidden = !q.value; schedule(); });
    $('#askForm', W).addEventListener('submit', e => { e.preventDefault(); clearTimeout(S.t); run(true); });
    $('#askLang', W).addEventListener('change', e => { S.lang = e.target.value; run(true); });
    W.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') { const f = [...W.querySelectorAll('button:not([hidden]):not([disabled]),input:not([hidden]),select,textarea,[href]')].filter(x => x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    // stop page/3D key handlers while typing in the window
    ['keydown', 'keyup'].forEach(ev => W.addEventListener(ev, e => e.stopPropagation()));
    ['pointerdown', 'wheel', 'touchstart'].forEach(ev => W.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && S.open && S.tab === 'search' && !S.loading && !S.done && S.ids.size) more(); }, { root: $('.ask-panel', W), rootMargin: '300px' });
    io.observe($('#askFoot', W));
  }
  function onClick(e) {
    if (e.target.closest('[data-chip-all]')) { const q = $('#askQ', W); q.value = S.q = ''; $('#askClear', W).hidden = true; S.room = 'hall'; return run(); }
    const t = e.target.closest('[data-x],[data-tab],[data-f],[data-chip],[data-read],[data-like],[data-ai],[data-more],[data-retry],[data-prompt],[data-signin],[data-guide]');
    if (!t) return;
    if (t.dataset.x === 'close') return close();
    if (t.dataset.tab) return setTab(t.dataset.tab);
    if (t.dataset.f) { S.field = t.dataset.f; W.querySelectorAll('#askField [data-f]').forEach(b => b.setAttribute('aria-checked', b === t)); return run(true); }
    if (t.dataset.chip != null) { const q = $('#askQ', W); q.value = S.q = t.dataset.chip; S.field = 'subject'; W.querySelectorAll('#askField [data-f]').forEach(b => b.setAttribute('aria-checked', b.dataset.f === 'subject')); $('#askClear', W).hidden = false; return run(true); }
    if (t.dataset.read) return read(t.dataset.read);
    if (t.dataset.like) return likeThis(t.dataset.like);
    if (t.dataset.ai) { setTab('ai'); const b = app().book && app().book(t.dataset.ai); if (b) send(`Find books in the catalog similar to [[${b.id}]] (${b.title} by ${b.author}), and say briefly why each one fits.`); return; }
    if (t.dataset.more != null) return more();
    if (t.dataset.retry != null) return S.ids.size ? more() : run(true);
    if (t.dataset.prompt != null) { const i = $('#askAiIn', W); i.value = t.dataset.prompt; i.focus(); i.setSelectionRange(i.value.length, i.value.length); if (t.dataset.go) send(i.value), i.value = ''; return; }
    if (t.dataset.signin != null) { close(); app().signIn && app().signIn(); }
    if (t.dataset.guide != null) { close(true); app().openGuide && app().openGuide(); }
  }
  function setTab(tab) {
    S.tab = tab; $('#askTabS', W).setAttribute('aria-selected', tab === 'search'); $('#askTabA', W).setAttribute('aria-selected', tab === 'ai');
    $('#askPaneS', W).hidden = tab !== 'search'; $('#askPaneA', W).hidden = tab !== 'ai';
    if (tab === 'ai') renderAI(); else $('#askQ', W).focus();
  }

  // ---------- catalog search ----------
  function item(b) {
    let subj = (b.subjects || []).concat(b.shelves || []).map(s => s.split(' -- ')[0]).filter((s, i, a) => s && a.indexOf(s) === i).slice(0, 2);
    if (!subj.length && b.concepts && b.concepts.length) subj = b.concepts.slice(0, 2).map(c => c[0].toUpperCase() + c.slice(1));
    const pub = b.year != null ? (b.year < 0 ? `c. ${-b.year} BC` : `first published ${b.year}`) : '';
    const lang = b.lang && b.lang !== 'en' ? ` · <span class="ask-lang">${esc(b.lang.toUpperCase())}</span>` : '';
    const ai = app().ai && app().ai() ? `<button class="ask-btn ghost" data-ai="${esc(b.id)}">Ask AI for similar</button>` : '';
    const age = b.age ? `<span class="ask-age${b.age >= 18 ? ' adult' : ''}" title="${b.age >= 18 ? 'Needs an account with confirmed adult age' : 'Age rating'}">${b.age}+</span>` : '';
    return `<li class="ask-item"><div class="ask-cov" data-id="${esc(b.id)}">${app().coverHTML ? app().coverHTML(b) : ''}${age}</div>
      <div class="ask-meta"><h3>${esc(b.title)}</h3><p class="ask-au">${esc(b.author || 'Unknown author')}${b.years ? ` <span>(${esc(b.years)})</span>` : ''}${pub ? ` <span>· ${esc(pub)}</span>` : ''}</p>${subj.length ? `<p class="ask-sj">${subj.map(esc).join(' · ')}${lang}</p>` : lang ? `<p class="ask-sj">${lang.slice(3)}</p>` : ''}
      <div class="ask-act"><button class="ask-btn" data-read="${esc(b.id)}">Read book</button>${subj.length ? `<button class="ask-btn ghost" data-like="${esc(b.id)}">More like this</button>` : ''}${ai}</div></div></li>`;
  }
  function fixCovers(root) {
    root.querySelectorAll('.ask-cov img:not([data-w])').forEach(img => {
      img.dataset.w = 1;
      const fallback = () => { const c = img.parentElement, b = app().book && app().book(c.dataset.id); c.innerHTML = b && app().coverHTML ? app().coverHTML(b) : ''; c.classList.add('gen'); };
      img.addEventListener('error', fallback, { once: true });
      img.addEventListener('load', () => { if (img.naturalWidth < 20) fallback(); }, { once: true });
    });
  }
  function status(html) { $('#askStatus', W).innerHTML = html; }
  function foot(html) { $('#askFoot', W).innerHTML = html; }
  function schedule() { clearTimeout(S.t); S.t = setTimeout(() => run(true), 320); }
  function reset() { if (S.ctl) S.ctl.abort(); S.gen++; S.offset = 0; S.total = 0; S.ids = new Set(); S.done = false; S.loading = false; $('#askResults', W).innerHTML = ''; foot(''); }
  function run() {
    reset();
    const q = S.q.trim();
    if (q.length < 2) return showSeed();
    status(''); more();
  }
  async function more() {
    if (S.loading || S.done) return;
    const q = S.q.trim(); if (q.length < 2) return;
    S.loading = true; const gen = S.gen; S.ctl = new AbortController();
    foot(`<div class="ask-loading">${'<div class="ask-skel"></div>'.repeat(S.ids.size ? 2 : 4)}</div>`);
    try {
      const get = query => app().api('/api/search?' + new URLSearchParams({ q: query, field: S.field, lang: S.lang, offset: S.offset, limit: PAGE }), { signal: S.ctl.signal });
      let r = await get(q), alt = null;
      if (!S.offset && !r.results.length && app().latin && (alt = app().latin(q))) { r = await get(alt); if (r.results.length) S.altQ = alt; }
      if (gen !== S.gen) return;
      S.total = r.total; S.offset += PAGE;
      const fresh = r.results.filter(b => !S.ids.has(b.id)); // the same book is never listed twice
      fresh.forEach(b => { S.ids.add(b.id); app().registerBook && app().registerBook(b); });
      const ul = $('#askResults', W); ul.insertAdjacentHTML('beforeend', fresh.map(item).join('')); fixCovers(ul);
      S.done = S.offset >= r.total || !r.results.length;
      if (!S.ids.size && r.author) { status(''); foot(`<div class="ask-empty"><b>Books by ${esc(r.author)} (“${esc(q)}”) are not in the library yet.</b><span>Every edition here is reviewed for rights and age before it is published, so the shelves are small. Russian and Uzbek names work too: try “Остин”, “Кэрролл”, “Darvin” or “Машина времени”.</span><button class="ask-btn ghost" data-chip-all>Show the whole collection</button></div>`); return; }
      if (!S.ids.size) { status(''); foot(`<div class="ask-empty"><b>No books found for “${esc(q)}”${S.field !== 'all' ? ` in ${S.field}s` : ''}.</b><span>Russian and Uzbek titles and names work too. Every edition here is reviewed for rights and age before it is published, so the shelves are small. Try another word, a theme from the chips above, or search “Everything”.</span>${S.field !== 'all' || S.lang !== 'all' ? `<button class="ask-btn ghost" data-f="all">Search everything</button>` : ''}</div>`); return; }
      status(`${r.total.toLocaleString()} book${r.total === 1 ? '' : 's'} found${S.altQ && alt ? ` for “${esc(alt)}”` : ''}`);
      foot(S.done ? `<p class="ask-end">That’s every match.</p>` : `<button class="ask-btn ghost wide" data-more>Show more books</button>`);
    } catch (e) {
      if (e.name === 'AbortError' || gen !== S.gen) return;
      foot(`<div class="ask-empty err"><b>The catalog could not be reached.</b><span>${esc(e.message || 'Network error')}. Check your connection and try again.</span><button class="ask-btn" data-retry>Try again</button></div>`);
    } finally { if (gen === S.gen) S.loading = false; }
  }
  async function showSeed() {
    const seed = ROOMS[S.room].seed || {}, gen = ++S.gen, ul = $('#askResults', W);
    let list = [], head = '';
    if (seed.curated && app().curated) { list = app().curated().slice(0, 12); head = 'The whole reviewed collection'; }
    else if (seed.wing && app().curated) { const all = app().curated(), here = all.filter(b => b.room === seed.wing); list = (here.length ? here : all).slice(0, 12); head = here.length ? `From the ${ROOMS[S.room].where.split(' · ').pop()} shelves` : 'Nothing is shelved in this wing yet · from the whole collection'; }
    else if (seed.shelf && app().shelf) { list = app().shelf().slice(0, 12); head = list.length ? 'From your shelf' : ''; if (!list.length) { status('Your shelf is empty. Search for a book and press “Read book”, or add books to your shelf from the catalog.'); return; } }
    else {
      let q = seed.q, field = seed.field || 'subject';
      if (seed.similar) { const cur = app().current && app().current(); const sub = cur && cur.subjects && cur.subjects[0]; if (sub) { q = sub.split(' -- ')[0].replace(/[,()]/g, ' ').replace(/\s+/g, ' ').trim(); head = `Similar to ${cur.title}`; } else { q = 'fiction'; } }
      head = head || `Suggested in ${ROOMS[S.room].where.split(' · ').pop()}`;
      status(`<span class="ask-dim">${esc(head)}…</span>`);
      try { const r = await app().api('/api/search?' + new URLSearchParams({ q, field, lang: 'en', limit: 12 })); if (gen !== S.gen) return; list = r.results; list.forEach(b => app().registerBook && app().registerBook(b)); }
      catch (e) { if (gen === S.gen) status('Suggestions could not be loaded. You can still search.'); return; }
    }
    if (gen !== S.gen) return;
    const cur = app().current && app().current();
    list = list.filter(b => !cur || b.id !== cur.id);
    // a small collection: if few books are similar, continue with the rest of the shelves
    if (seed.similar && list.length < 3 && app().curated) { const more = app().curated().filter(b => (!cur || b.id !== cur.id) && !list.some(x => x.id === b.id)); if (more.length) { list = list.concat(more).slice(0, 12); head = (head || 'Suggested') + ' · and more from the collection'; } }
    list.forEach(b => S.ids.add(b.id));
    status(head ? `<span class="ask-dim">${esc(head)}</span>` : ''); ul.innerHTML = list.map(item).join(''); fixCovers(ul); S.done = true;
  }
  function likeThis(id) {
    const b = app().book && app().book(id); if (!b) return;
    const sub = (b.subjects || [])[0] || (b.shelves || [])[0], idea = (b.concepts || [])[0]; if (!sub && !idea) return;
    const q = (sub || idea).split(' -- ')[0].replace(/[,()]/g, ' ').replace(/\s+/g, ' ').trim();
    $('#askQ', W).value = S.q = q; $('#askClear', W).hidden = false; S.field = sub ? 'subject' : 'all';
    W.querySelectorAll('#askField [data-f]').forEach(x => x.setAttribute('aria-checked', x.dataset.f === S.field));
    $('.ask-panel', W).scrollTop = 0; run(true);
  }
  function read(id) { close(true); app().openReader && app().openReader(id); }

  // ---------- AI librarian (existing /api/librarian) ----------
  function renderAI() {
    const p = $('#askPaneA', W), A = app();
    if (!A.ai || !A.ai()) { p.innerHTML = `<div class="ask-note"><b>The AI librarian is switched off in this library.</b><span>The local reading guide answers questions about the books on these shelves without sending anything to an outside service. The catalog search above always works.</span>${A.openGuide ? '<button class="ask-btn" data-guide>Open the reading guide</button>' : ''}</div>`; return; }
    if (!A.user || !A.user()) { p.innerHTML = `<div class="ask-note"><b>Sign in to talk with the AI librarian.</b><span>It answers from the same catalog you can search here, and can open books for you.</span><button class="ask-btn" data-signin>Sign in</button></div>`; return; }
    if ($('#askAiLog', p)) return;
    const cur = A.current && A.current(), name = cur ? cur.title : null;
    const prompts = [['Recommend books about…', 'Recommend books about '], ...(name ? [[`Books like “${name.slice(0, 32)}”`, `Find books in the catalog similar to [[${cur.id}]] (${name}).`, 1]] : []), ['Beginner-friendly books on…', 'Recommend beginner-friendly books on '], ['Compare two books', 'What is the difference between '], ['Suggest from my interests', 'Suggest books for me based on my reading interests.', 1]];
    p.innerHTML = `<div class="ask-chat"><div class="ask-log" id="askAiLog" aria-live="polite"><div class="ask-msg a">Good evening. Tell me what you are in the mood for, and I will look through the catalog for you. I only suggest books we actually hold.</div></div>
      <div class="ask-prompts">${prompts.map(([l, t, go]) => `<button class="ask-chip" data-prompt="${esc(t)}"${go ? ' data-go="1"' : ''}>${esc(l)}</button>`).join('')}</div>
      <form class="ask-aiform" id="askAiForm"><textarea id="askAiIn" rows="1" placeholder="Ask about books, authors or ideas…" aria-label="Your question for the librarian"></textarea><button class="ask-btn" id="askAiSend">Ask</button></form></div>`;
    $('#askAiForm', p).onsubmit = e => { e.preventDefault(); const i = $('#askAiIn', p), v = i.value.trim(); if (v) { i.value = ''; send(v); } };
    $('#askAiIn', p).onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#askAiForm', p).requestSubmit(); } };
    S.msgs.forEach(m => addMsg(m.role === 'user' ? 'u' : 'a', m.content));
  }
  function addMsg(who, text) { const log = $('#askAiLog', W); const d = document.createElement('div'); d.className = 'ask-msg ' + who; fill(d, text); log.appendChild(d); log.scrollTop = 1e9; return d; }
  function fill(d, text) {
    d.textContent = '';
    String(text).split(/\[\[(\d+)\]\]/).forEach((t, i) => {
      if (!(i % 2)) { d.appendChild(document.createTextNode(t.replace(/\*\*(.+?)\*\*/g, '$1'))); return; }
      const chip = document.createElement('button'); chip.className = 'ask-bref'; chip.dataset.read = t;
      const b = app().book && app().book(t); chip.textContent = b ? b.title : 'Book #' + t; chip.title = 'Read this book';
      if (!b) app().api('/api/book/' + t).then(x => { app().registerBook(x); chip.textContent = x.title; }).catch(() => { chip.replaceWith(document.createTextNode('(not in the catalog)')); });
      d.appendChild(chip);
    });
  }
  async function send(text) {
    if (S.busy) return; const A = app();
    if (!$('#askAiLog', W)) renderAI(); if (!$('#askAiLog', W)) return;
    addMsg('u', text); S.msgs.push({ role: 'user', content: text });
    const out = addMsg('a', 'Searching the stacks…'); S.busy = true; $('#askAiSend', W).disabled = true;
    try {
      const cur = A.current && A.current(), shelf = (A.shelf ? A.shelf() : []).slice(0, 12).map(b => `[[${b.id}]] ${b.title}`).join('; ');
      const ctx = `The person opened the Ask window ${ROOMS[S.room].where.toLowerCase()}. ${cur ? `They are reading [[${cur.id}]] ${cur.title} by ${cur.author}.` : 'They are not reading a book right now.'} ${shelf ? 'Their shelf: ' + shelf + '.' : ''}`;
      const res = await A.api('/api/librarian', { method: 'POST', body: JSON.stringify({ messages: S.msgs.slice(-12), context: ctx }) });
      fill(out, res.text || '(no answer)'); S.msgs.push({ role: 'assistant', content: res.text || '' });
      (res.actions || []).forEach(a => { if (a.type === 'open') read(a.bookId); });
    } catch (e) {
      fill(out, e.status === 401 ? 'Please sign in again to talk with the AI librarian.' : e.status === 429 ? 'The librarian has answered many questions this hour. Please wait a little and try again.' : e.body && e.body.demo ? 'The AI librarian is not switched on on this server.' : 'Something went wrong while answering (' + (e.message || 'error') + '). You can try again.');
      S.msgs.pop();
    } finally { S.busy = false; const b = $('#askAiSend', W); if (b) b.disabled = false; }
  }

  // theme chips come from the books that are actually published: this wing's books first, then the most common themes
  function chipsFor(roomId) {
    const all = app().curated ? app().curated() : [];
    if (!all.some(b => b.concepts && b.concepts.length)) return ROOMS[roomId].chips;
    const cur = app().current && app().current(), wing = ROOMS[roomId].seed.wing || (cur && (app().book(cur.id) || {}).room);
    const count = new Map(), add = (c, w) => { const k = c.toLowerCase(); count.set(k, (count.get(k) || 0) + w); };
    all.forEach(b => (b.concepts || []).forEach(c => add(c, b.room === wing ? 10 : 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([c]) => c[0].toUpperCase() + c.slice(1));
  }

  // ---------- on-screen keyboard: the window shrinks to the visible area so the field and results stay in view ----------
  const vv = window.visualViewport;
  function fit() {
    if (!W || !S.open) return;
    const h = vv ? vv.height : innerHeight, top = vv ? vv.offsetTop : 0, typing = W.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    W.style.top = top + 'px'; W.style.height = h + 'px';
    W.classList.toggle('short', h < 560); W.classList.toggle('typing', typing && h < 560); W.classList.toggle('tiny', typing && h < 360);
    if (typing && h < 560) { const f = document.activeElement.closest('form'), panel = $('.ask-panel', W); if (f && panel) panel.scrollTop = Math.max(0, f.offsetTop - 6); }
  }
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  addEventListener('resize', fit);
  document.addEventListener('focusin', () => setTimeout(fit, 60)); document.addEventListener('focusout', () => setTimeout(fit, 60));

  // ---------- open / close ----------
  function open(roomId, opts = {}) {
    if (!W) build();
    const changed = roomId !== S.room; S.room = ROOMS[roomId] ? roomId : 'hall';
    S.opener = document.activeElement;
    const A = app(), n = A.catalogSize ? A.catalogSize() : 0;
    $('#askWhere', W).textContent = ROOMS[S.room].where;
    $('#askSub', W).textContent = n >= 1000 ? `Discover your next story among ${(Math.floor(n / 1000) * 1000).toLocaleString()}+ books.` : n ? `Discover your next story among our ${n} reviewed edition${n === 1 ? '' : 's'}.` : 'Discover your next story in the catalog.';
    $('#askChips', W).innerHTML = chipsFor(S.room).map(c => `<button class="ask-chip" data-chip="${esc(c)}">${esc(c)}</button>`).join('');
    $('#askTabA', W).textContent = A.ai && A.ai() ? 'AI librarian' : 'AI librarian (off)';
    if (changed || !S.q) { $('#askQ', W).value = S.q = ''; $('#askClear', W).hidden = true; run(); }
    W.hidden = false; S.open = true; clear(); dispatchEvent(new Event('ask:open')); fit();
    requestAnimationFrame(() => W.classList.add('on'));
    document.documentElement.classList.add('ask-open');
    setTab(opts.tab || 'search');
    setTimeout(() => { if (S.tab === 'search' && matchMedia('(pointer:fine)').matches) $('#askQ', W).focus(); }, 60);
  }
  function close(keepFocus) {
    if (!W || !S.open) return; S.open = false; dispatchEvent(new Event('ask:close')); W.classList.remove('on'); document.documentElement.classList.remove('ask-open');
    setTimeout(() => { if (!S.open) W.hidden = true; }, 220);
    if (!keepFocus && S.opener && S.opener.focus && document.contains(S.opener)) try { S.opener.focus(); } catch (_) {}
  }
  document.addEventListener('click', e => { if (e.target.closest('#askClear')) { const q = $('#askQ', W); q.value = S.q = ''; e.target.closest('#askClear').hidden = true; q.focus(); run(); } });

  window.Ask = { update, clear, open, close, get isOpen() { return S.open; }, get prompt() { return P.cur ? P.cur.id : null; }, ROOMS };
})();
