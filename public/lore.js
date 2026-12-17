// Infinite Library — the official story, found a page at a time.
// Fragments are placed in rooms (world.js, forbidden.js); discovering one shows it on an unfolding page and adds it to
// the Library Chronicles. Progress is one document ('lore') in the visitor's existing account storage (app.js Store):
// saved for signed-in readers, kept only for this tab for guests (the app stores nothing in the browser for guests).
(function () {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- the story ----------
  const CHAPTERS = [
    { id: 'prologue', n: 'Prologue', title: 'Before the First Page', area: 'Main Library' },
    { id: 'keepers', n: 'Chapter I', title: 'The Seven Keepers', area: 'Main Library' },
    { id: 'staircase', n: 'Chapter II', title: 'The Endless Staircase', area: 'Endless Staircase' },
    { id: 'forbidden', n: 'Chapter III', title: 'Forbidden', area: 'Forbidden' },
    { id: 'visitor', n: 'Chapter IV', title: 'The Visitor', area: 'Memory Hall' },
    { id: 'unfinished', n: 'Chapter V', title: 'The Unfinished Story', area: 'Hidden Vault and Final Archive' }
  ];
  // where: the room id the fragment lives in; place: shown once found; future: a location that does not exist yet
  const FRAGMENTS = [
    { id: 'p1', ch: 'prologue', kind: 'Ancient page', title: 'A Place Beyond the Known World', where: 'hall', place: 'On the librarian’s desk · Grand Hall',
      text: ['Before the first civilization was born, before anyone wrote the first word, there was a place beyond the boundaries of the known world.', 'A place without a beginning and without an end.', 'It was called the Infinite Library.'] },
    { id: 'p2', ch: 'prologue', kind: 'Forgotten manuscript', title: 'The First Book', where: 'hall', place: 'Tucked into a shelf on the first gallery · Grand Hall',
      text: ['At first, there was only one book.', 'No one knows who created it, where it came from, or what its pages contained. But after its appearance, something extraordinary happened.', 'More books began to appear.', 'Then came shelves, endless halls, enormous staircases, hidden rooms, and corridors stretching beyond imagination.'] },
    { id: 'p3', ch: 'prologue', kind: 'Ancient page', title: 'Every Possible Story', where: 'literature', place: 'Between two novels · Literature wing',
      text: ['Every book contained something different: a memory, a forgotten discovery, a dream, a story, or even an entire world.', 'Some books described events that had already happened.', 'Others described events that had not yet come to pass.', 'And some contained stories that no living person had ever imagined.', 'The Library was no longer simply a place where books were kept.', 'It became a place where every possible story could exist.'] },
    { id: 'k1', ch: 'keepers', kind: 'Keeper record', title: 'Seven Figures', where: 'history', place: 'Among the chronicles · History wing',
      text: ['As the Library continued to grow, seven mysterious figures appeared.', 'They became known as the Seven Keepers.', 'Each Keeper protected a different part of the Library and watched over its secrets.', 'They did not write the books. They did not decide which stories deserved to exist.', 'Their purpose was to preserve the balance of the Library.'] },
    { id: 'k2', ch: 'keepers', kind: 'Keeper record', title: 'Books Without Authors', where: 'science', place: 'In a case of observations · Science wing',
      text: ['For a long time, everything remained peaceful.', 'Until the Keepers discovered something unusual.', 'New books were appearing without titles, authors, or known origins.', 'Some contained memories of people who had never visited the Library.', 'Others described places that did not exist.', 'And a few contained events that had not happened yet.'] },
    { id: 'k3', ch: 'keepers', kind: 'Old letter', title: 'What They Did Not Say', where: 'philosophy', place: 'Slipped into a commentary · Philosophy wing',
      text: ['The Keepers realized that the Library was preserving something far greater than the history of the world.', 'But they never revealed everything they had discovered.'] },
    { id: 's1', ch: 'staircase', kind: 'Inscription', title: 'The Staircase at the Centre', where: 'hall', place: 'Carved round the central column · Endless Staircase',
      text: ['At the very center of the Library stood an enormous staircase.', 'It rose through countless floors, disappearing into darkness above.', 'No one knew where it ended.', 'The Keepers believed that the staircase led to the oldest part of the Library, perhaps even to the place where the first book had appeared.', 'For centuries, nobody reached its highest point.'] },
    { id: 's2', ch: 'staircase', kind: 'Inscription', title: 'A Portal Above the Stair', where: 'hall', place: 'Beside the portal · top of the Endless Staircase',
      text: ['Then, one day, something changed.', 'A mysterious portal appeared above the staircase.', 'Beyond it was a place that had been hidden from ordinary visitors.', 'A place known only through whispers and fragments of ancient records.', 'Its name was Forbidden.'] },
    { id: 'f1', ch: 'forbidden', kind: 'Mysterious symbols', title: 'A Sealed Archive', where: 'forbidden-room', place: 'The first standing stone · Forbidden',
      text: ['Forbidden was not another ordinary room.', 'It was a sealed archive containing knowledge that the Seven Keepers had decided to protect.'] },
    { id: 'f2', ch: 'forbidden', kind: 'Fragment of the original book', title: 'The Chained Book', where: 'forbidden-room', place: 'Beneath the seals of the ancient book · Forbidden',
      text: ['At its center stood an ancient book.', 'It was larger and older than any other book in the Library.', 'Heavy chains surrounded it, while seven mysterious seals protected its cover.', 'Around the book stood the statues of the Keepers.', 'Their faces were hidden, and their purpose remained unknown.'] },
    { id: 'f3', ch: 'forbidden', kind: 'Mysterious symbols', title: 'Seven Keys', where: 'forbidden-room', place: 'The second standing stone · Forbidden',
      text: ['The Keepers had left behind seven keys.', 'Each key represented a part of the Library’s forgotten history.', 'Together, the keys could open the seven seals.', 'But the Keepers never explained what would happen when the final seal disappeared.'] },
    { id: 'f4', ch: 'forbidden', kind: 'Forgotten manuscript', title: 'Two Records', where: 'forbidden', place: 'On the altar · Forbidden Archives wing',
      text: ['Some records suggest that the book contains the true origin of the Library.', 'Others claim that it contains something the Library itself has been trying to forget.', 'No one knows which story is true.'] },
    { id: 'v1', ch: 'visitor', kind: 'Old letter', title: 'The Library Seemed Alive', where: 'personal', place: 'By the fireside · Personal Library',
      text: ['Centuries passed.', 'The Library continued to change.', 'New rooms appeared. Old corridors disappeared. Forgotten books returned to the shelves.', 'Sometimes, visitors heard pages turning in empty rooms.', 'Sometimes, lights appeared in places where nobody had been.', 'The Library seemed to be alive.'] },
    { id: 'v2', ch: 'visitor', kind: 'Hidden story', title: 'A New Visitor', where: 'forbidden-room', place: 'In a floating book · Forbidden',
      text: ['Then a new visitor arrived.', 'At first, nothing seemed unusual.', 'They walked through the halls, explored the rooms, and discovered forgotten objects.', 'But something unexpected happened when they entered Forbidden.'] },
    { id: 'v3', ch: 'visitor', kind: 'Keeper record', title: 'The Seal That Woke', where: 'forbidden-room', place: 'The moment you entered Forbidden',
      text: ['One of the seven seals began to glow.', 'It had not reacted for centuries.', 'The Library had recognized someone.', 'But why?', 'And what made this visitor different?', 'Even the remaining records of the Keepers offered no answer.'] },
    { id: 'u1', ch: 'unfinished', kind: 'Forgotten manuscript', title: 'Seven Keys Remain', where: 'vault', future: 'Hidden Vault',
      text: ['The visitor’s journey had only begun.', 'Somewhere inside the Library, seven keys remain hidden.', 'Forgotten manuscripts contain pieces of the Keepers’ history.', 'Ancient objects preserve memories of events that nobody remembers.', 'And at the highest point of the Endless Staircase, a secret still waits to be discovered.'] },
    { id: 'u2', ch: 'unfinished', kind: 'Keeper record', title: 'Questions Without Answers', where: 'archive', future: 'Final Archive',
      text: ['The Library holds countless stories.', 'But its own story remains unfinished.', 'Who created the first book?', 'What happened to the Seven Keepers?', 'Why was Forbidden sealed?', 'And what will happen when the final seal is opened?'] },
    { id: 'u3', ch: 'unfinished', kind: 'Fragment of the original book', title: 'Somewhere Even Deeper', where: 'archive', future: 'Final Archive',
      text: ['Perhaps the answers are hidden inside the oldest book.', 'Perhaps they are hidden somewhere even deeper.', 'Or perhaps the Library is waiting for someone to write the next chapter.'] },
    { id: 'u4', ch: 'unfinished', kind: 'Final words', title: 'Your Story Begins Here', where: 'archive', future: 'Final Archive',
      text: ['Some stories are written.', 'Others are waiting to be discovered.', 'Welcome to the Infinite Library.', 'Your story begins here.'] }
  ];
  FRAGMENTS.forEach((f, i) => { f.n = i + 1; });
  const byId = new Map(FRAGMENTS.map(f => [f.id, f]));
  const chapterOf = f => CHAPTERS.find(c => c.id === f.ch);

  // ---------- progress, through the app's account storage ----------
  let A = { get: () => null, set: () => {}, mode: () => 'guest', sfx: () => {}, signIn: null, onChange: () => {} };
  const state = () => A.get('lore') || { type: 'lore', found: {} };
  const found = id => !!state().found[id];
  const foundIds = () => Object.keys(state().found).filter(id => byId.has(id));
  function remember(id) { const s = state(); if (s.found[id]) return false; A.set('lore', { type: 'lore', found: { ...s.found, [id]: Date.now() } }); return true; }

  // ---------- styles ----------
  const css = `
.lore-scrim{position:fixed;inset:0;z-index:130;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at 50% 45%,rgba(30,20,10,.55),rgba(6,4,3,.86));opacity:0;transition:opacity .35s}
.lore-scrim.on{opacity:1}
.lore-page{position:relative;width:min(520px,100%);max-height:calc(100dvh - 40px);overflow:auto;padding:34px 34px 24px;border-radius:6px;color:#2a1d10;
  background:radial-gradient(ellipse at 30% 20%,rgba(255,250,235,.55),transparent 60%),radial-gradient(ellipse at 80% 90%,rgba(120,80,30,.18),transparent 55%),linear-gradient(160deg,#efe1bf,#e3cfa2 55%,#d8c08c);
  box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px rgba(120,84,30,.35),inset 0 0 60px rgba(120,80,30,.22),0 0 90px rgba(212,168,87,.16);
  transform-origin:50% 0;transform:perspective(1200px) rotateX(-62deg) translateY(30px) scale(.94);opacity:0;transition:transform .9s cubic-bezier(.2,.8,.2,1),opacity .6s}
.lore-scrim.on .lore-page{transform:none;opacity:1}
.lore-page::before{content:"";position:absolute;inset:10px;border:1px solid rgba(140,98,36,.45);border-radius:3px;pointer-events:none}
.lore-page .lk{font:600 11.5px var(--disp,Georgia);letter-spacing:.18em;color:#8a5f1c;text-transform:uppercase;margin:0}
.lore-page h2{font:600 26px/1.15 var(--disp,Georgia);color:#3a2610;margin:10px 0 4px}
.lore-page .lkind{font:italic 15px var(--serif,Georgia);color:#7a5a2e;margin:0 0 16px}
.lore-page .ltext p{font:19px/1.55 var(--serif,Georgia);margin:0 0 10px;color:#2a1d10}
.lore-page .ltext p:first-child::first-letter{font:600 44px/0.9 var(--disp,Georgia);float:left;margin:4px 8px 0 0;color:#8a5f1c}
.lore-page .lfoot{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-top:18px;padding-top:12px;border-top:1px solid rgba(140,98,36,.35);font:14px var(--serif,Georgia);color:#6a4c22}
.lore-page .lnew{display:inline-block;margin:0 0 10px;font:600 11px var(--disp,Georgia);letter-spacing:.16em;color:#fff6dc;background:#8a5f1c;padding:5px 9px;border-radius:999px}
.lore-btns{display:flex;gap:8px;flex-wrap:wrap}
.lore-btns button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid rgba(120,84,30,.45);background:rgba(255,248,230,.5);color:#3a2610;font:15px var(--sans,system-ui);cursor:pointer}
.lore-btns button.pri{background:#3a2610;color:#f4e4bc;border-color:#3a2610}
.lore-btns button:focus-visible{outline:2px solid #8a5f1c;outline-offset:2px}
.lore-note{font:13px var(--sans,system-ui);color:#7a5a2e;margin:12px 0 0}
.lore-spark{position:fixed;inset:0;z-index:131;pointer-events:none}
.lore-chron{position:fixed;inset:0;z-index:129;display:grid;place-items:center;padding:16px;background:rgba(6,4,3,.78);opacity:0;transition:opacity .3s}
.lore-chron.on{opacity:1}
.lore-chron .lc{width:min(760px,100%);max-height:calc(100dvh - 32px);overflow:auto;background:#17120d;color:#efe6d4;border:1px solid rgba(212,168,87,.25);border-radius:16px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.lc-head{position:sticky;top:0;background:linear-gradient(#17120d 85%,rgba(23,18,13,0));padding:22px 24px 10px;display:flex;justify-content:space-between;gap:12px;align-items:flex-start;z-index:1}
.lc-head h2{font:600 24px var(--disp,Georgia);color:#ecd49b;margin:0}
.lc-head p{margin:4px 0 0;color:#a8987e;font:15px var(--serif,Georgia)}
.lc-x{width:44px;height:44px;border-radius:10px;border:1px solid rgba(212,168,87,.25);background:none;color:#cdbfa6;font-size:20px;cursor:pointer;flex:none}
.lc-body{padding:0 24px 24px}
.lc-bar{height:6px;border-radius:6px;background:rgba(212,168,87,.15);overflow:hidden;margin:6px 0 4px}.lc-bar i{display:block;height:100%;background:linear-gradient(90deg,#b8893c,#ecd49b);border-radius:6px}
.lc-ch{margin-top:20px}
.lc-ch h3{font:600 15px var(--disp,Georgia);letter-spacing:.08em;color:#d4a857;margin:0;display:flex;justify-content:space-between;gap:10px;align-items:baseline}
.lc-ch h3 small{font:13px var(--sans,system-ui);letter-spacing:0;color:#a8987e}
.lc-ch .lc-area{font:italic 14px var(--serif,Georgia);color:#8f8170;margin:2px 0 8px}
.lc-list{display:grid;gap:8px}
.lc-it{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:10px 12px;border-radius:10px;border:1px solid rgba(212,168,87,.16);background:rgba(255,240,210,.03);color:inherit;font:inherit;min-height:56px}
button.lc-it{cursor:pointer}button.lc-it:hover{border-color:rgba(212,168,87,.5)}
.lc-it .num{flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font:600 12px var(--disp,Georgia);border:1px solid rgba(212,168,87,.45);color:#ecd49b}
.lc-it b{display:block;font:600 17px var(--serif,Georgia);color:#efe6d4}
.lc-it small{display:block;font:13px var(--sans,system-ui);color:#a8987e;margin-top:2px}
.lc-it.locked{opacity:.62}.lc-it.locked .num{border-style:dashed;color:#8f8170}.lc-it.locked b{color:#a8987e;font-style:italic;font-weight:400}
.lc-guest{margin:6px 0 0;padding:10px 12px;border-radius:10px;border:1px dashed rgba(212,168,87,.3);color:#cdbfa6;font:14px var(--sans,system-ui)}
.lc-guest button{background:none;border:0;color:#ecd49b;text-decoration:underline;cursor:pointer;font:inherit;padding:0}
.lore-mini{display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:14px;border:1px solid var(--line,rgba(212,168,87,.2));background:var(--panel,#17120d);margin:6px 0 18px;cursor:pointer;width:100%;text-align:left;color:inherit;font:inherit}
.lore-mini:hover{border-color:var(--gold,#d4a857)}
.lore-mini b{font:600 17px var(--disp,Georgia)}.lore-mini small{display:block;color:var(--muted,#a8987e);font-size:13px;margin-top:2px}
.lore-mini .lc-bar{flex:1;min-width:80px;margin:0}
@media (prefers-reduced-motion:reduce){.lore-scrim,.lore-page,.lore-chron{transition:opacity .2s!important}.lore-page{transform:none!important}}
@media(max-width:560px){.lore-page{padding:26px 22px 18px}.lore-page h2{font-size:22px}.lore-page .ltext p{font-size:18px}.lc-head,.lc-body{padding-left:16px;padding-right:16px}}`;
  let styled = false;
  function style() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }

  // ---------- golden motes when a page is found (a short canvas burst, skipped for reduced motion) ----------
  function sparkle() {
    if (reduced.matches) return;
    const c = document.createElement('canvas'); c.className = 'lore-spark'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    const g = c.getContext('2d'), n = Math.min(70, Math.round(innerWidth / 14)), P = [];
    for (let i = 0; i < n; i++) P.push({ x: innerWidth / 2 + (Math.random() - .5) * Math.min(520, innerWidth * .8), y: innerHeight * (.45 + Math.random() * .3), vx: (Math.random() - .5) * 18, vy: -(14 + Math.random() * 40), r: .8 + Math.random() * 1.8, l: 1, d: .35 + Math.random() * .4 });
    let last = performance.now();
    const step = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; g.clearRect(0, 0, c.width, c.height); let alive = 0;
      for (const p of P) { if (p.l <= 0) continue; alive++; p.l -= dt * p.d; p.x += p.vx * dt; p.y += p.vy * dt; const a = Math.max(0, p.l);
        const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5); gr.addColorStop(0, `rgba(255,226,160,${a})`); gr.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * 5, 0, 7); g.fill(); }
      if (alive) requestAnimationFrame(step); else c.remove(); };
    requestAnimationFrame(step);
  }

  // ---------- the unfolding page ----------
  let pageEl = null, lastFocus = null;
  function closePage() { if (!pageEl) return; const el = pageEl; pageEl = null; el.classList.remove('on'); setTimeout(() => el.remove(), 350); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function showPage(f, isNew) {
    style(); closePage(); lastFocus = document.activeElement;
    const c = chapterOf(f), at = state().found[f.id];
    const el = document.createElement('div'); el.className = 'lore-scrim'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'loreT');
    el.innerHTML = `<article class="lore-page">${isNew ? '<span class="lnew">NEW DISCOVERY</span>' : ''}
      <p class="lk">Fragment ${String(f.n).padStart(2, '0')} · ${esc(c.n)} — ${esc(c.title)}</p>
      <h2 id="loreT">${esc(f.title)}</h2><p class="lkind">${esc(f.kind)}</p>
      <div class="ltext">${f.text.map(p => `<p>${esc(p)}</p>`).join('')}</div>
      <div class="lfoot"><span>Found: ${esc(f.place || f.future)}${at ? ' · ' + new Date(at).toLocaleDateString() : ''}</span>
        <div class="lore-btns"><button type="button" data-l="chron">Library Chronicles</button><button type="button" class="pri" data-l="close">Close</button></div></div>
      ${A.mode() !== 'db' && isNew ? `<p class="lore-note">${A.mode() === 'pending' ? 'Connecting to your account…' : 'You are exploring as a guest: this page stays in your Chronicles until you close the tab. Sign in to keep your discoveries.'}</p>` : ''}
    </article>`;
    el.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (e.target === el || (b && b.dataset.l === 'close')) closePage(); else if (b && b.dataset.l === 'chron') { closePage(); openChronicles(); } });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); closePage(); } if (e.key === 'Tab') { const fs = [...el.querySelectorAll('button')]; const i = fs.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); fs[fs.length - 1].focus(); } else if (!e.shiftKey && i === fs.length - 1) { e.preventDefault(); fs[0].focus(); } } });
    ['keydown', 'keyup'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation()));
    ['pointerdown', 'wheel', 'touchstart'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    document.body.appendChild(el); pageEl = el;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    setTimeout(() => { const b = el.querySelector('[data-l=close]'); b && b.focus({ preventScroll: true }); }, 60);
    A.sfx('page'); if (isNew) sparkle();
  }

  // ---------- Library Chronicles ----------
  function chroniclesHTML(compact) {
    const ids = new Set(foundIds()), total = FRAGMENTS.length, n = ids.size;
    const head = `<p>${n} of ${total} fragments found</p><div class="lc-bar" aria-hidden="true"><i style="width:${(n / total * 100).toFixed(1)}%"></i></div>`;
    const guest = A.mode() === 'db' ? '' : `<p class="lc-guest">${A.mode() === 'pending' ? 'Connecting to your account…' : `Exploring as a guest: discoveries stay until you close this tab. ${A.signIn ? '<button type="button" data-l="signin">Sign in</button> to keep them in your account.' : 'Sign in to keep them in your account.'}`}</p>`;
    const chapters = CHAPTERS.map(c => { const fs = FRAGMENTS.filter(f => f.ch === c.id), k = fs.filter(f => ids.has(f.id)).length;
      return `<section class="lc-ch"><h3>${esc(c.n)} · ${esc(c.title)} <small>${k} / ${fs.length}</small></h3><p class="lc-area">${esc(c.area)}</p><div class="lc-list">${fs.map(f => ids.has(f.id)
        ? `<button type="button" class="lc-it" data-read="${f.id}"><span class="num">${f.n}</span><span><b>${esc(f.title)}</b><small>${esc(f.kind)} · ${esc(f.place)}</small></span></button>`
        : `<div class="lc-it locked"><span class="num">${f.n}</span><span><b>${f.future ? 'A page that waits behind a closed door' : 'Undiscovered fragment'}</b><small>${f.future ? esc(f.future) + ' · not yet open' : 'Somewhere in ' + esc(areaOf(f))}</small></span></div>`).join('')}</div></section>`; }).join('');
    return { head, guest, chapters, n, total };
  }
  const areaOf = f => ({ hall: 'the Grand Hall', 'forbidden-room': 'Forbidden', forbidden: 'the Forbidden Archives', personal: 'the Personal Library' })[f.where] || 'the wings of the Main Library';
  let chronEl = null;
  function openChronicles() {
    style(); closeChronicles(true); lastFocus = document.activeElement;
    const el = document.createElement('div'); el.className = 'lore-chron'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'lcT');
    const render = () => { const h = chroniclesHTML(); el.innerHTML = `<div class="lc"><header class="lc-head"><div><h2 id="lcT">Library Chronicles</h2>${h.head}${h.guest}</div><button type="button" class="lc-x" data-l="x" aria-label="Close the Chronicles">✕</button></header><div class="lc-body">${h.chapters}</div></div>`; };
    render(); el._render = render;
    el.addEventListener('click', e => { const b = e.target.closest('[data-read],[data-l]'); if (e.target === el || (b && b.dataset.l === 'x')) return closeChronicles(); if (!b) return;
      if (b.dataset.read) showPage(byId.get(b.dataset.read), false); if (b.dataset.l === 'signin' && A.signIn) { closeChronicles(); A.signIn(); } });
    el.addEventListener('keydown', e => { if (e.key === 'Escape' && !pageEl) { e.preventDefault(); closeChronicles(); } });
    ['keydown', 'keyup'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation()));
    ['pointerdown', 'wheel', 'touchstart'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    document.body.appendChild(el); chronEl = el; requestAnimationFrame(() => el.classList.add('on'));
    setTimeout(() => { const x = el.querySelector('[data-l=x]'); x && x.focus({ preventScroll: true }); }, 50);
  }
  function closeChronicles(instant) { if (!chronEl) return; const el = chronEl; chronEl = null; if (instant) return el.remove(); el.classList.remove('on'); setTimeout(() => el.remove(), 300); }

  // a compact card for My Library that opens the Chronicles
  function miniHTML() { const ids = foundIds(), n = ids.length, t = FRAGMENTS.length;
    return `<button type="button" class="lore-mini" data-lore-open><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--gold,#d4a857);flex:none"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M10 8h5"/></svg><span style="flex:none"><b>Library Chronicles</b><small>${n ? `${n} of ${t} fragments of the Library’s story found` : 'The Library’s own story, hidden in its rooms. Nothing found yet.'}</small></span><span class="lc-bar" aria-hidden="true"><i style="width:${(n / t * 100).toFixed(1)}%"></i></span></button>`; }
  document.addEventListener('click', e => { if (e.target.closest('[data-lore-open]')) openChronicles(); });

  // ---------- public ----------
  window.Lore = {
    CHAPTERS, FRAGMENTS,
    init(bridge) { A = { ...A, ...bridge }; },
    found, foundIds,
    // a fragment met in the world: saved the first time, then always readable again
    discover(id) { const f = byId.get(id); if (!f || f.future) return false; const isNew = remember(id); showPage(f, isNew); A.onChange(); if (chronEl && chronEl._render) chronEl._render(); return isNew; },
    read(id) { const f = byId.get(id); if (f && found(id)) showPage(f, false); },
    open: openChronicles, close() { closePage(); closeChronicles(); }, miniHTML,
    get reading() { return !!(pageEl || chronEl); },
    refresh() { if (chronEl && chronEl._render) chronEl._render(); }
  };
})();
