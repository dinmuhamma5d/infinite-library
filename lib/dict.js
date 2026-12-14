// Word lookup for the reader: English definitions plus a translation.
//   Definitions: Free Dictionary API (dictionaryapi.dev, no key).
//   Translation: Claude when ANTHROPIC_API_KEY is set (uses the sentence for context),
//                otherwise MyMemory's free public API (daily limit per server; DICT_EMAIL raises it).
// Results are cached in memory so repeated words cost nothing.
'use strict';

const LANGS = { ru: 'Russian', uz: 'Uzbek', kk: 'Kazakh', en: 'English', de: 'German', fr: 'French', es: 'Spanish', tr: 'Turkish', uk: 'Ukrainian', zh: 'Chinese', ar: 'Arabic' };
const cache = new Map(); const MAX = 5000;
const remember = (k, v) => { cache.set(k, v); if (cache.size > MAX) cache.delete(cache.keys().next().value); return v; };
const timed = (url, opts = {}, ms = 6000) => fetch(url, { ...opts, signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'InfiniteLibrary/1.0 (reading app)', ...(opts.headers || {}) } });

// Very small English lemmatiser: enough to find "walked" under "walk" and "cities" under "city".
function candidates(w) {
  const out = [w];
  const add = x => { if (x && x.length > 1 && !out.includes(x)) out.push(x); };
  if (w.endsWith("'s")) add(w.slice(0, -2));
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('es')) add(w.slice(0, -2));
  if (w.endsWith('s') && !w.endsWith('ss')) add(w.slice(0, -1));
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ed')) { add(w.slice(0, -2)); add(w.slice(0, -1)); if (w.length > 4 && w.at(-3) === w.at(-4)) add(w.slice(0, -3)); }
  if (w.endsWith('ing')) { add(w.slice(0, -3)); add(w.slice(0, -3) + 'e'); if (w.length > 5 && w.at(-4) === w.at(-5)) add(w.slice(0, -4)); }
  if (w.endsWith('ly')) { add(w.slice(0, -2)); if (w.endsWith('ily')) add(w.slice(0, -3) + 'y'); }
  if (w.endsWith('er')) add(w.slice(0, -2)); if (w.endsWith('est')) add(w.slice(0, -3));
  return out.slice(0, 6);
}

async function definitions(word) {
  for (const c of candidates(word)) {
    try {
      const r = await timed('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(c));
      if (r.status === 404) continue; if (!r.ok) return null;
      const j = await r.json(); const e = j[0] || {};
      const audio = (e.phonetics || []).map(p => p.audio).find(Boolean) || '';
      const phonetic = e.phonetic || (e.phonetics || []).map(p => p.text).find(Boolean) || '';
      const meanings = [];
      for (const en of j) for (const m of en.meanings || []) {
        let g = meanings.find(x => x.pos === m.partOfSpeech); if (!g) meanings.push(g = { pos: m.partOfSpeech, defs: [] });
        for (const d of m.definitions || []) if (g.defs.length < 3) g.defs.push({ d: d.definition, ex: d.example || '' });
      }
      return { lemma: e.word || c, phonetic, audio, meanings: meanings.slice(0, 4) };
    } catch (_) { return null; }
  }
  return { lemma: word, phonetic: '', audio: '', meanings: [] };
}

async function viaClaude(word, lemma, ctx, from, to, key, model) {
  const prompt = `Translate the ${LANGS[from] || from} word "${word}"${lemma && lemma !== word ? ` (dictionary form "${lemma}")` : ''} into ${LANGS[to] || to}.` +
    (ctx ? `\nIt appears in this sentence from a book: "${ctx.slice(0, 600)}"` : '') +
    `\nReply with JSON only: {"translation": "<best translation for this sentence>", "alternatives": ["<up to 4 other common translations>"], "note": "<one short sentence in ${LANGS[to] || to} explaining the meaning here, or empty>"}`;
  const r = await timed('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: 300, messages: [{ role: 'user', content: prompt }] }) }, 12000);
  if (!r.ok) throw new Error('claude ' + r.status);
  const j = await r.json(); const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  const m = text.match(/\{[\s\S]*\}/); if (!m) throw new Error('claude: no json');
  const o = JSON.parse(m[0]);
  return { translation: String(o.translation || '').trim(), alternatives: (o.alternatives || []).map(String).filter(Boolean).slice(0, 4), note: String(o.note || '').trim(), source: 'claude' };
}

async function viaMyMemory(word, from, to) {
  const email = process.env.DICT_EMAIL ? '&de=' + encodeURIComponent(process.env.DICT_EMAIL) : '';
  const r = await timed(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=${from}|${to}${email}`);
  const j = await r.json().catch(() => null);
  const main = j && j.responseData && j.responseData.translatedText;
  if (!r.ok || !main || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(main)) throw new Error('mymemory ' + r.status);
  const seen = new Set([main.toLowerCase()]), alternatives = [];
  for (const m of (j.matches || []).sort((a, b) => (b.match || 0) - (a.match || 0))) {
    const t = String(m.translation || '').trim(); if (!t || t.length > 40 || seen.has(t.toLowerCase()) || /[<>{}]/.test(t)) continue;
    seen.add(t.toLowerCase()); alternatives.push(t); if (alternatives.length >= 4) break;
  }
  return { translation: main, alternatives, note: '', source: 'mymemory' };
}

async function lookup({ word, ctx = '', from = 'en', to = 'ru', key = '', model = '' }) {
  word = String(word || '').toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}]+|[^\p{L}']+$/gu, '').slice(0, 40);
  if (!word || !/^[\p{L}][\p{L}'\-]*$/u.test(word)) return { error: 'Not a word' };
  if (!LANGS[to]) to = 'ru';
  const k = [word, from, to].join('|');
  if (cache.has(k) && !ctx) return cache.get(k);
  const defs = from === 'en' ? await definitions(word) : { lemma: word, phonetic: '', audio: '', meanings: [] };
  let tr = null;
  if (to !== from) {
    if (key) { try { tr = await viaClaude(word, defs && defs.lemma, ctx, from, to, key, model); } catch (e) { console.warn('dict', e.message); } }
    if (!tr) { try { tr = await viaMyMemory(word, from, to); } catch (e) { console.warn('dict', e.message); } }
  }
  const out = { word, lemma: defs ? defs.lemma : word, phonetic: defs ? defs.phonetic : '', audio: defs ? defs.audio : '', meanings: defs ? defs.meanings : [],
    translation: tr ? tr.translation : '', alternatives: tr ? tr.alternatives : [], note: tr ? tr.note : '', source: tr ? tr.source : null, to, from };
  if (!ctx || !tr || tr.source !== 'claude') remember(k, out);
  return out;
}

module.exports = { lookup, LANGS };
