// Word lookup for the reader: English definitions plus a translation.
//   Definitions: Free Dictionary API (dictionaryapi.dev, no key).
//   Translation: Claude when ANTHROPIC_API_KEY is set (uses the sentence for context),
//                otherwise MyMemory's free public API (daily limit per server; DICT_EMAIL raises it).
// Results are cached in memory so repeated words cost nothing.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');

// Russian Wiktionary: English words with meanings in Russian (CC BY-SA, see data/README.md).
// Kept as raw strings and parsed per lookup to stay light on the free server's memory.
let WIKT = null;
function wikt() {
  if (WIKT) return WIKT; WIKT = new Map();
  try {
    const txt = zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '..', 'data', 'en-ru.tsv.gz'))).toString('utf8');
    let i = 0; while (i < txt.length) { const nl = txt.indexOf('\n', i), end = nl < 0 ? txt.length : nl, tab = txt.indexOf('\t', i); if (tab > i && tab < end) WIKT.set(txt.slice(i, tab), txt.slice(tab + 1, end)); i = end + 1; }
    console.log('dictionary: ' + WIKT.size + ' English words with Russian meanings');
  } catch (e) { console.warn('dictionary data missing', e.message); }
  return WIKT;
}
const POS_RU = { noun: 'сущ.', verb: 'гл.', adj: 'прил.', adv: 'нар.', pron: 'мест.', prep: 'предл.', conj: 'союз', intj: 'межд.', num: 'числ.', name: 'имя', particle: 'част.', phrase: 'фраза', det: 'опр.', article: 'артикль' };
function fromWiktionary(word) {
  const W = wikt();
  for (const c of candidates(word)) {
    const raw = W.get(c); if (!raw) continue;
    const [ipa, ms] = JSON.parse(raw);
    const meanings = ms.map(([pos, gl]) => ({ pos: POS_RU[pos] || pos, defs: gl.slice(0, 4).map(d => ({ d, ex: '' })) }));
    const firsts = ms.map(m => m[1][0]).filter(g => g && !/^\(/.test(g));
    const translation = (firsts[0] || ms[0][1][0] || '').split(/;\s*/)[0];
    const alternatives = [...new Set(firsts.flatMap(g => g.split(/[;,]\s*/)).map(x => x.trim()).filter(x => x && !translation.includes(x) && x.length < 30))].slice(0, 4);
    return { lemma: c, ipa, meanings, translation, alternatives };
  }
  return null;
}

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
      if (r.status === 404) continue; if (!r.ok) return { lemma: word, phonetic: '', audio: '', meanings: [], ok: false };
      const j = await r.json(); const e = j[0] || {};
      const audio = (e.phonetics || []).map(p => p.audio).find(Boolean) || '';
      const phonetic = e.phonetic || (e.phonetics || []).map(p => p.text).find(Boolean) || '';
      const meanings = [];
      for (const en of j) for (const m of en.meanings || []) {
        let g = meanings.find(x => x.pos === m.partOfSpeech); if (!g) meanings.push(g = { pos: m.partOfSpeech, defs: [] });
        for (const d of m.definitions || []) if (g.defs.length < 3) g.defs.push({ d: d.definition, ex: d.example || '' });
      }
      return { lemma: e.word || c, phonetic, audio, meanings: meanings.slice(0, 4) };
    } catch (_) { return { lemma: word, phonetic: '', audio: '', meanings: [], ok: false }; }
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
  let tr = null, ru = null;
  if (from === 'en' && to === 'ru') {
    ru = fromWiktionary(word);
    if (ru) tr = { translation: ru.translation, alternatives: ru.alternatives, note: '', source: 'wiktionary' };
  }
  if (to !== from && (key || !tr)) {
    if (key && ctx) { try { const c = await viaClaude(word, (ru && ru.lemma) || (defs && defs.lemma), ctx, from, to, key, model); if (c && c.translation) tr = c; } catch (e) { console.warn('dict', e.message); } }
    if (!tr) { try { tr = await viaMyMemory(word, from, to); } catch (e) { console.warn('dict', e.message); } }
  }
  const out = { word, lemma: (ru && ru.lemma) || (defs ? defs.lemma : word), phonetic: (defs && defs.phonetic) || (ru && ru.ipa) || '', audio: defs ? defs.audio : '', meanings: defs ? defs.meanings : [],
    meaningsRu: ru ? ru.meanings : [], translation: tr ? tr.translation : '', alternatives: tr ? tr.alternatives : [], note: tr ? tr.note : '', source: tr ? tr.source : null, to, from };
  // cache only complete answers, so a temporary network failure is retried next time
  if (defs && defs.ok !== false && tr && tr.source !== 'claude') remember(k, out);
  return out;
}

module.exports = { lookup, LANGS, warm: () => wikt() };
