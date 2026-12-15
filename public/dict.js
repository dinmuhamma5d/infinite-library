// Infinite Library — word lookup card (dictionary + translation) for both readers.
// window.Dict.at(x, y, opts) finds the word under a point and opens the card.
// window.Dict.open({ word, ctx, from, rect, bookId }) opens it for a known word.
// App hooks: Dict.onSave(entry), Dict.isSaved(word) -> bool, Dict.onRemove(word).
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LANGS = { ru: 'Русский', uz: 'Oʻzbek', kk: 'Қазақ', uk: 'Українська', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', tr: 'Türkçe', zh: '中文', ar: 'العربية' };
  let to = ILPrivacy.device.getItem('il_dict_to') || ((navigator.language || 'ru').slice(0, 2) in LANGS && navigator.language.slice(0, 2) !== 'en' ? navigator.language.slice(0, 2) : 'ru');
  const cache = new Map();
  let card = null, cur = null, audio = null;

  // ---- find the word (and its sentence) under a screen point ----
  const isL = ch => /[\p{L}'’\-]/u.test(ch);
  function wordAt(x, y) {
    let node, off;
    if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); if (!p) return null; node = p.offsetNode; off = p.offset; }
    else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (!r) return null; node = r.startContainer; off = r.startOffset; }
    if (!node || node.nodeType !== 3) return null;
    const t = node.textContent; let a = off, b = off;
    if (a >= t.length || !isL(t[a])) { if (a > 0 && isL(t[a - 1])) a = b = a - 1; else return null; }
    while (a > 0 && isL(t[a - 1])) a--; while (b < t.length && isL(t[b])) b++;
    let word = t.slice(a, b).replace(/^['’\-]+|['’\-]+$/g, ''); if (!word || !/\p{L}/u.test(word)) return null;
    const range = document.createRange(); range.setStart(node, a); range.setEnd(node, b);
    const rect = range.getBoundingClientRect();
    // the sentence around the word, from the whole paragraph
    const para = (node.parentElement && node.parentElement.closest('p,li,blockquote,div')) || node.parentElement;
    const full = (para ? para.textContent : t).replace(/\s+/g, ' ');
    const idx = full.indexOf(word); let s0 = idx, s1 = idx;
    while (s0 > 0 && !/[.!?;]/.test(full[s0 - 1])) s0--; while (s1 < full.length && !/[.!?;]/.test(full[s1])) s1++;
    return { word, ctx: full.slice(s0, Math.min(full.length, s1 + 1)).trim().slice(0, 500), rect, range };
  }

  // ---- the card ----
  function ensure() {
    if (card) return card;
    card = document.createElement('div'); card.id = 'dictCard'; card.className = 'hidden'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Dictionary');
    document.body.appendChild(card);
    card.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'x') close();
      else if (a === 'say') say();
      else if (a === 'save' && cur && cur.data) { if (Dict.isSaved && Dict.isSaved(cur.data.lemma || cur.word)) { Dict.onRemove && Dict.onRemove(cur.data.lemma || cur.word); } else Dict.onSave && Dict.onSave({ word: cur.data.lemma || cur.word, form: cur.word, translation: cur.data.translation, alternatives: cur.data.alternatives, to, ctx: cur.ctx, bookId: cur.bookId, phonetic: cur.data.phonetic }); render(); }
    });
    card.addEventListener('change', e => { if (e.target.id === 'dictTo') { to = e.target.value; ILPrivacy.device.setItem('il_dict_to', to); if (cur) load(); } });
    addEventListener('keydown', e => { if (e.key === 'Escape' && card && !card.classList.contains('hidden')) { e.stopImmediatePropagation(); close(); } }, true);
    addEventListener('pointerdown', e => { if (card && !card.classList.contains('hidden') && !e.target.closest('#dictCard')) close(); }, true);
    return card;
  }
  function place() {
    const r = cur.rect, c = card, narrow = innerWidth < 640;
    c.classList.toggle('dsheet', narrow);
    if (narrow || !r) { c.style.left = c.style.top = ''; return; }
    const w = Math.min(380, innerWidth - 24), h = c.offsetHeight || 260;
    let left = Math.min(innerWidth - w - 12, Math.max(12, r.left + r.width / 2 - w / 2));
    let top = r.bottom + 10; if (top + h > innerHeight - 12) top = Math.max(12, r.top - h - 10);
    c.style.left = left + 'px'; c.style.top = top + 'px';
  }
  function render() {
    const d = cur.data, saved = d && Dict.isSaved && Dict.isSaved(d.lemma || cur.word);
    const langSel = `<select id="dictTo" aria-label="Translate into">${Object.entries(LANGS).filter(([k]) => k !== cur.from).map(([k, n]) => `<option value="${k}" ${k === to ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    let body;
    if (!d) body = `<p class="dict-wait">Looking up…</p>`;
    else if (d.error) body = `<p class="dict-wait">${esc(d.error)}</p>`;
    else {
      const tr = d.translation ? `<div class="dict-tr">${esc(d.translation)}</div>${d.alternatives && d.alternatives.length ? `<div class="dict-alt">${d.alternatives.map(esc).join(' · ')}</div>` : ''}${d.note ? `<p class="dict-note">${esc(d.note)}</p>` : ''}`
        : `<p class="dict-wait">${to === cur.from ? '' : 'Translation is unavailable right now. Try again later.'}</p>`;
      const list = ms => (ms || []).map(m => `<div class="dict-m"><i>${esc(m.pos)}</i><ol>${m.defs.map(x => `<li>${esc(x.d)}${x.ex ? `<em>“${esc(x.ex)}”</em>` : ''}</li>`).join('')}</ol></div>`).join('');
      const ru = list(d.meaningsRu), en = list(d.meanings);
      body = tr + (ru ? `<details class="dict-defs" open><summary>Значения</summary>${ru}</details>` : '') +
        (en ? `<details class="dict-defs" ${!ru && innerWidth >= 640 ? 'open' : ''}><summary>Meaning in English</summary>${en}</details>` : '');
    }
    card.innerHTML = `<div class="dict-h"><div><b>${esc(d && d.lemma && d.lemma !== cur.word.toLowerCase() ? d.lemma : cur.word)}</b>${d && d.phonetic ? `<span>${esc(d.phonetic)}</span>` : ''}</div>
      <div class="dict-hb"><button data-a="say" aria-label="Pronounce" title="Pronounce">🔊</button><button data-a="x" aria-label="Close">✕</button></div></div>
      ${body}
      <div class="dict-f">${langSel}<button data-a="save" class="${saved ? 'on' : ''}" ${!d || d.error ? 'disabled' : ''}>${saved ? '★ In my words' : '☆ Save word'}</button></div>
      ${d && d.source ? `<small class="dict-src">${{ claude: 'Translated by Claude, using the sentence', wiktionary: 'Перевод: Викисловарь (CC BY-SA)', mymemory: 'Translation: MyMemory' }[d.source] || ''} · English: Free Dictionary API</small>` : ''}`;
    place();
  }
  async function load() {
    const key = [cur.word.toLowerCase(), cur.from, to].join('|'); cur.data = null; render();
    const mine = cur;
    try {
      let d = cache.get(key);
      if (!d) {
        const r = await fetch(`/api/dict?w=${encodeURIComponent(cur.word)}&from=${cur.from}&to=${to}&ctx=${encodeURIComponent(cur.ctx || '')}`, { credentials: 'same-origin' });
        d = await r.json(); if (!r.ok) d = { error: d.error || 'Lookup failed.' }; else cache.set(key, d);
      }
      if (mine !== cur) return; cur.data = d;
    } catch (_) { if (mine !== cur) return; cur.data = { error: 'No connection. Try again.' }; }
    render();
  }
  function say() {
    const d = cur && cur.data; if (!cur) return;
    try { if (audio) audio.pause(); } catch (_) {}
    if (d && d.audio) { audio = new Audio(d.audio); audio.play().catch(() => speak()); } else speak();
    function speak() { if (!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(cur.word); u.lang = cur.from === 'en' ? 'en-GB' : cur.from; speechSynthesis.cancel(); speechSynthesis.speak(u); }
  }
  function open(o) {
    ensure(); cur = { word: o.word, ctx: o.ctx || '', from: (o.from || 'en').slice(0, 2), rect: o.rect, bookId: o.bookId };
    card.classList.remove('hidden'); load();
    if (o.range) { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(o.range); }
  }
  function close() { if (!card) return; card.classList.add('hidden'); cur = null; try { getSelection().removeAllRanges(); } catch (_) {} }
  function at(x, y, o = {}) { const w = wordAt(x, y); if (!w) return false; open({ ...o, ...w }); return true; }

  // Press-and-hold on any element: calls fn(x, y) after `ms` if the pointer barely moved.
  function holdToLookup(el, fn, ms = 450) {
    let t = null, sx = 0, sy = 0;
    el.addEventListener('pointerdown', e => { if (e.button > 0) return; sx = e.clientX; sy = e.clientY; clearTimeout(t); t = setTimeout(() => { t = null; fn(sx, sy); }, ms); });
    el.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 9) { clearTimeout(t); t = null; } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => el.addEventListener(n, () => { clearTimeout(t); t = null; }));
  }

  window.Dict = { at, open, close, wordAt, holdToLookup, get open_() { return card && !card.classList.contains('hidden'); }, LANGS, onSave: null, isSaved: null, onRemove: null };
})();
