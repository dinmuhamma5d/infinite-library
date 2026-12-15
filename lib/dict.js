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

function lookup(input) {
  const word = String(input || '').trim().toLowerCase().replace(/’/g, "'");
  if (!/^[a-z][a-z'-]{0,59}$/.test(word)) return { error: 'Select one English word.' };
  const found = fromWiktionary(word);
  if (!found) return { error: 'No local entry for this word.' };
  const {lemma, ipa, meanings, translation, alternatives} = found;
  return { word, lemma, phonetic: ipa, meaningsRu: meanings, translation, alternatives,
    meanings: [], source: 'wiktionary', from:'en', to:'ru' };
}
module.exports = { lookup, warm: wikt };
